#!/usr/bin/env node
// Read-only checks for the documents of a website project built with web-creator.
// Usage: node check-project.mjs [project-root] [--json]
// Exit codes: 0 = no errors, 1 = errors found, 2 = not a web-creator project (no docs/site-brief.md).
// Uses only the Node.js standard library (Node 18 or newer). Writes nothing and changes nothing;
// in a Git repository it runs `git ls-files`, which only reads.
// When docs/content-assets.md (or .yaml) exists, it also runs the checks of validate-content-assets.mjs;
// when docs/data-migration.md (or .yaml) exists, those of validate-data-migration.mjs; and when
// docs/experiments.md exists, those of validate-experiments.mjs; and when the brief has an "## Execution"
// section, those of validate-execution-contract.mjs (the contract, the run log, and the experience plan's mode).

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { checkContentAssets } from './validate-content-assets.mjs';
import { checkDataMigration } from './validate-data-migration.mjs';
import { checkExperiments } from './validate-experiments.mjs';
import { checkExecution } from './validate-execution-contract.mjs';

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const root = resolve(args.find((a) => !a.startsWith('--')) ?? '.');
const findings = [];
const rel = (p) => relative(root, p).split('\\').join('/') || '.';
const add = (level, file, line, message, fix) => findings.push({ level, file: rel(file), line, message, fix });
const read = (p) => readFileSync(p, 'utf8');

const briefPath = join(root, 'docs', 'site-brief.md');
if (!existsSync(briefPath)) {
  console.error(`Not a web-creator project: ${briefPath} is missing.`);
  process.exit(2);
}
const stackPath = join(root, 'docs', 'stack.md');
const archPath = join(root, 'docs', 'architecture.md');

// Fenced code blocks: a fence closes only with the same character and at least the same length.
function fenceTracker() {
  let open = null;
  return (line) => {
    const f = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (!f) return open !== null;
    if (open === null) { open = f[1]; return true; }
    if (f[1][0] === open[0] && f[1].length >= open.length && line.trim() === f[1]) { open = null; }
    return true;
  };
}

// Split a Markdown file into "## " sections: { title, line, lines: [{ text, n }] }.
function sections(text) {
  const out = [];
  let cur = null;
  const inFence = fenceTracker();
  text.split(/\r?\n/).forEach((t, i) => {
    const h = !inFence(t) && t.match(/^##\s+(.*?)\s*$/);
    if (h) { cur = { title: h[1], line: i + 1, lines: [] }; out.push(cur); } else if (cur) cur.lines.push({ text: t, n: i + 1 });
  });
  return out;
}
const findSection = (secs, name) => secs.find((s) => s.title.toLowerCase().replace(/^\d+\.\s*/, '').startsWith(name.toLowerCase()));

// First Markdown table in a section: { header: [..], rows: [{ cells: [..], n }] }.
function table(sec) {
  if (!sec) return null;
  const rows = sec.lines.filter((l) => /^\s*\|/.test(l.text));
  if (rows.length < 2) return null;
  const cells = (t) => t.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  return { header: cells(rows[0].text).map((h) => h.toLowerCase()), rows: rows.slice(2).map((r) => ({ cells: cells(r.text), n: r.n })) };
}
const DONE = /^(done|selesai|complete|completed|finished)$/i;
const isDone = (v) => DONE.test((v ?? '').replace(/[*_`]/g, '').trim());
const empty = (v) => !v || /^(-|—|tbd|todo)?$/i.test(v.replace(/[*_`]/g, '').trim());

// 1. Brief headings
const brief = read(briefPath);
const briefSecs = sections(brief);
const REQUIRED = ['Profile', 'Goal', 'Audience', 'User roles', 'Sitemap', 'Features', 'Content and assets',
  'Visual direction', 'Design source', '3D elements', 'Stack', 'Other integrations', 'Assumptions', 'Progress'];
const OPTIONAL = ['Execution'];
for (const name of REQUIRED) {
  if (!findSection(briefSecs, name)) add('ERROR', briefPath, 1, `heading "## ${name}" is missing`, 'restore the template heading in English; write the answers under it in any language');
}
for (const s of briefSecs) {
  if (![...REQUIRED, ...OPTIONAL].some((r) => s.title.toLowerCase().startsWith(r.toLowerCase()))) add('WARN', briefPath, s.line, `unknown heading "## ${s.title}"`, 'if it is a translated template heading, change it back to English');
}

// 2. Depth
const profile = findSection(briefSecs, 'Profile');
const depthLine = profile?.lines.find((l) => /^\s*-\s*Depth\s*:/i.test(l.text));
const depth = depthLine?.text.match(/Depth\s*:\s*\**\s*(quick|standard|full)\b/i)?.[1]?.toLowerCase();
if (!depthLine) add('WARN', briefPath, profile?.line ?? 1, 'no "- Depth:" line under ## Profile', 'add "- Depth: quick | standard | full" with the reason (see the new-site skill)');
else if (!depth) add('ERROR', briefPath, depthLine.n, 'Depth must be quick, standard, or full', 'write one of the three words after "Depth:"');
const stackTable = table(findSection(briefSecs, 'Stack'));
const NONE = /^(none|no|not needed|tidak ada|tidak perlu|tanpa)\b/i;
const usedLayers = (stackTable?.rows ?? []).filter((r) => !empty((r.cells[1] ?? '').trim()) && !NONE.test((r.cells[1] ?? '').trim()));
const takesPayments = usedLayers.some((r) => /payments/i.test(r.cells[0] ?? ''));
if (depth && depth !== 'full') {
  for (const r of usedLayers) {
    const layer = (r.cells[0] ?? '').toLowerCase();
    if (/sign-in|payments/.test(layer)) {
      add('WARN', briefPath, r.n, `depth is ${depth} but the ${layer} layer is "${r.cells[1].trim()}"`, 'sites with accounts or payments use depth full');
    }
  }
}

// 3. Progress
const progress = findSection(briefSecs, 'Progress');
const stages = {};
for (const l of progress?.lines ?? []) {
  const m = l.text.match(/^\s*-\s*\[( |x|X)\]\s*(.+)$/);
  if (!m) continue;
  const label = m[2].trim();
  const key = ['Brief', 'Architecture', 'Scaffold', 'Design system', 'Pages and features', 'Review', 'Deploy'].find((k) => label.toLowerCase().startsWith(k.toLowerCase()));
  if (key) stages[key] = { ticked: m[1] !== ' ', label, n: l.n };
}
const ORDER = ['Brief', 'Architecture', 'Scaffold', 'Design system', 'Pages and features', 'Review', 'Deploy'];
for (const k of ORDER) if (!stages[k]) add('ERROR', briefPath, progress?.line ?? 1, `Progress has no "${k}" line`, 'restore the Progress checklist from the template');
const ticked = (k) => stages[k]?.ticked;
const archNotNeeded = ticked('Architecture') && /not needed/i.test(stages.Architecture.label) && !/\(or: not needed\)/i.test(stages.Architecture.label);
ORDER.forEach((k, i) => {
  if (!ticked(k)) return;
  const gap = ORDER.slice(0, i).find((e) => !ticked(e));
  if (!gap) return;
  // Going live without a finished review is the one skipped stage that must be a recorded decision of the user.
  if (k === 'Deploy' && gap === 'Review') {
    const decisions = join(root, 'docs', 'decisions.md');
    const accepted = existsSync(decisions) && /^\s*[-*]\s*\**Accepted risk\**\s*:\s*\S/im.test(read(decisions));
    if (!accepted) add('ERROR', briefPath, stages[k].n, 'Deploy is ticked but Review is not, and no accepted risk is recorded', 'run the site-review skill; if the user chose to release anyway, add a docs/decisions.md entry with a "- Accepted risk:" line');
    else add('WARN', briefPath, stages[k].n, 'Deploy is ticked but Review is not: the user accepted the risk in docs/decisions.md', 'finish the review and tick Review when no Critical finding is left');
    return;
  }
  add('WARN', briefPath, stages[k].n, `"${k}" is ticked but the earlier stage "${gap}" is not`, 'tick stages in order, or write why one was skipped');
});
if (ticked('Brief') && !existsSync(stackPath)) add('ERROR', briefPath, stages.Brief.n, 'Brief is ticked but docs/stack.md is missing', 'write docs/stack.md (site-brief skill, step 4d)');
if (ticked('Architecture') && !archNotNeeded && !existsSync(archPath)) add('ERROR', briefPath, stages.Architecture.n, 'Architecture is ticked but docs/architecture.md is missing', 'write it, or tick "Architecture: not needed" for a site without a backend');
if (ticked('Scaffold')) {
  for (const f of ['CLAUDE.md', '.gitignore']) {
    if (!existsSync(join(root, f))) add('ERROR', briefPath, stages.Scaffold.n, `Scaffold is ticked but ${f} is missing`, 'create it with the file tools (scaffold skill), then confirm it exists before reporting');
  }
  if (!existsSync(join(root, '.git'))) add('WARN', briefPath, stages.Scaffold.n, 'Scaffold is ticked but the folder is not a Git repository', 'run git init (scaffold skill, step 9); the first commit still waits for the user');
}
if (ticked('Design system') && !existsSync(join(root, 'docs', 'design-system.md'))) add('ERROR', briefPath, stages['Design system'].n, 'Design system is ticked but docs/design-system.md is missing', 'write docs/design-system.md');
if (ticked('Review')) {
  const audits = existsSync(join(root, 'docs', 'audit')) ? readdirSync(join(root, 'docs', 'audit')) : [];
  for (const side of ['frontend', 'backend']) {
    const reports = audits.filter((f) => f.startsWith(`${side}-`) && f.endsWith('.md')).sort();
    if (!reports.length) { add('ERROR', briefPath, stages.Review.n, `Review is ticked but there is no docs/audit/${side}-<date>.md`, `run the audit-${side} skill`); continue; }
    // The newest report says how many Critical findings are still open; site-review updates the line after its fixes.
    const reportPath = join(root, 'docs', 'audit', reports[reports.length - 1]);
    const lines = read(reportPath).split(/\r?\n/);
    const i = lines.findIndex((l) => /^\s*(?:[-*]\s*)?\**Open Critical findings\**\s*:/i.test(l));
    if (i < 0) add('WARN', reportPath, 1, 'the report has no "Open Critical findings: <number>" line, so the review gate cannot be confirmed', 'add the line to the summary (audit skills, step 5) and keep it current after fixes');
    else {
      const n = Number(lines[i].split(':').slice(1).join(':').replace(/[*`]/g, '').trim().match(/^\d+/)?.[0] ?? NaN);
      if (Number.isNaN(n)) add('WARN', reportPath, i + 1, 'the "Open Critical findings" line has no number', 'write the number of Critical findings that are still open, for example 0');
      else if (n > 0) add('ERROR', reportPath, i + 1, `Review is ticked but the report still has ${n} open Critical finding(s)`, 'fix them and update the line, or untick Review and record the accepted risk in docs/decisions.md');
    }
  }
}

// 4. Build plan and sitemap: done rows need criteria and evidence
function checkPlan(file, sec, needCriteria, label) {
  const t = table(sec);
  if (!t) return null;
  const col = (name) => t.header.findIndex((h) => h.startsWith(name));
  const status = col('status');
  const criteria = col('done when');
  const evidence = col('evidence');
  if (status < 0) { add('WARN', file, sec.line, `${label} table has no Status column`, 'add a Status column'); return t.rows.map(() => false); }
  if (needCriteria && criteria < 0) add('ERROR', file, sec.line, `${label} table has no "Done when" column`, 'add the acceptance criteria column (architecture skill, Build plan)');
  if (evidence < 0) add(needCriteria ? 'ERROR' : 'WARN', file, sec.line, `${label} table has no Evidence column`, 'add an Evidence column for the check command and its result');
  return t.rows.map((r) => {
    const done = isDone(r.cells[status]);
    const name = r.cells[0] || `row at line ${r.n}`;
    if (needCriteria && criteria >= 0 && empty(r.cells[criteria])) add('ERROR', file, r.n, `"${name}" has no acceptance criteria`, 'fill in "Done when" with a check someone else can repeat');
    if (done && evidence >= 0 && empty(r.cells[evidence])) add('ERROR', file, r.n, `"${name}" is done but has no evidence`, 'write the check command and its result, or set the status back');
    return done;
  });
}
const sitemapDone = checkPlan(briefPath, findSection(briefSecs, 'Sitemap'), false, 'Sitemap');
const planSec = existsSync(archPath) ? findSection(sections(read(archPath)), 'Build plan') : null;
if (existsSync(archPath) && !planSec) add('ERROR', archPath, 1, 'no "## Build plan" section', 'add the build plan (architecture skill)');
if (depth === 'full' && existsSync(archPath) && !findSection(sections(read(archPath)), 'Threats and abuse')) {
  add('WARN', archPath, 1, 'depth is full but there is no "## Threats and abuse" section', 'write the abuse table per core flow (architecture skill, references/threat-model.md)');
}
const planDone = planSec ? checkPlan(archPath, planSec, true, 'Build plan') : null;
if (ticked('Pages and features')) {
  const rows = planDone ?? sitemapDone ?? [];
  const open = rows.filter((d) => !d).length;
  if (open) add('ERROR', planDone ? archPath : briefPath, (planSec ?? findSection(briefSecs, 'Sitemap'))?.line ?? 1, `Pages and features is ticked but ${open} item(s) are not done`, 'finish them or untick the stage');
}

// 5. Stack contract
if (existsSync(stackPath)) {
  const stackSecs = sections(read(stackPath));
  for (const name of ['Identity', 'Commands', 'Folder structure', 'Deploy']) {
    if (!findSection(stackSecs, name)) add('ERROR', stackPath, 1, `section "## ${name}" is missing`, 'copy it from the stack guide or the template');
  }
  const cmds = table(findSection(stackSecs, 'Commands'));
  for (const purpose of ['Dev server', 'Production build', 'Test']) {
    const row = cmds?.rows.find((r) => (r.cells[0] ?? '').toLowerCase().startsWith(purpose.toLowerCase()));
    if (cmds && (!row || empty(row.cells[1]))) add('ERROR', stackPath, row?.n ?? findSection(stackSecs, 'Commands').line, `Commands table has no "${purpose}" command`, 'fill it in, or write "None" with the reason');
  }
  read(stackPath).split(/\r?\n/).forEach((t, i) => {
    if (t.includes('NOT VERIFIED')) add('WARN', stackPath, i + 1, 'NOT VERIFIED', 'run the command after the scaffold and remove the mark when it works');
  });
}

// 6. Decision log
const decisionsPath = join(root, 'docs', 'decisions.md');
if (existsSync(decisionsPath)) {
  for (const s of sections(read(decisionsPath))) {
    if (!/^\d{4}-\d{2}-\d{2}\b/.test(s.title)) add('WARN', decisionsPath, s.line, `entry "${s.title}" does not start with a date`, 'start each entry heading with YYYY-MM-DD');
  }
}

// 7. Operations after release (operate skill): the plan exists once the site is live, and no check is overdue
const opsPath = join(root, 'docs', 'operations.md');
if (ticked('Deploy') && !existsSync(opsPath)) add('WARN', briefPath, stages.Deploy.n, 'Deploy is ticked but docs/operations.md is missing', 'run the operate skill (setup): monitoring, backups, and scheduled checks');
if (existsSync(opsPath)) {
  const opsSecs = sections(read(opsPath));
  const schedule = findSection(opsSecs, 'Schedule');
  if (!schedule) add('ERROR', opsPath, 1, 'no "## Schedule" section', 'restore the Schedule table from the template in references/operations.md');
  for (const name of ['Backups and restore', 'Incident runbook']) {
    if (!findSection(opsSecs, name)) add('WARN', opsPath, 1, `section "## ${name}" is missing`, 'add it from the template in references/operations.md');
  }
  const t = table(schedule);
  const due = t ? t.header.findIndex((h) => h.startsWith('next due')) : -1;
  if (t && due < 0) add('ERROR', opsPath, schedule.line, 'Schedule table has no "Next due" column', 'add the column; dates are written YYYY-MM-DD');
  if (t && takesPayments && !t.rows.some((r) => /^payment reconciliation/i.test((r.cells[0] ?? '').trim()))) {
    add('WARN', opsPath, schedule.line, 'the site takes payments but the Schedule has no "Payment reconciliation" row', 'add it (references/integrations/reconciliation.md)');
  }
  const today = new Date().toISOString().slice(0, 10);
  for (const r of due >= 0 ? t.rows : []) {
    const date = (r.cells[due] ?? '').match(/\b(\d{4}-\d{2}-\d{2})\b/)?.[1];
    if (date && date < today) add('WARN', opsPath, r.n, `"${r.cells[0]}" was due on ${date}`, 'run the operate skill (run), or move the date and write why');
  }
}

// 8. Project files: TODO markers and secret patterns
const SKIP_DIRS = new Set(['.git', 'node_modules', '.next', '.nuxt', '.svelte-kit', '.astro', '.vercel', '.turbo', '.cache',
  'dist', 'build', 'out', 'coverage', 'vendor', 'target', '.venv', 'venv', '__pycache__']);
const BINARY = /\.(png|jpe?g|gif|webp|avif|ico|svgz|woff2?|ttf|otf|eot|mp4|webm|mp3|wav|pdf|zip|gz|glb|gltf|bin|hdr|ktx2|lock)$/i;
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
let files;
const git = existsSync(join(root, '.git')) ? spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }) : null;
if (git && git.status === 0) {
  files = git.stdout.split('\0').filter(Boolean).map((f) => join(root, f)).filter((p) => existsSync(p) && !p.split(/[\\/]/).some((part) => SKIP_DIRS.has(part)));
  for (const f of files) {
    const base = f.split(/[\\/]/).pop();
    if (/^\.env(\..+)?$/.test(base) && base !== '.env.example' && spawnSync('git', ['ls-files', '--error-unmatch', rel(f)], { cwd: root }).status === 0) {
      add('ERROR', f, 1, 'an environment file is committed to Git', 'remove it from Git, add it to .gitignore, and rotate every key it held');
    }
    if (rel(f).startsWith('backups/')) {
      const committed = spawnSync('git', ['ls-files', '--error-unmatch', rel(f)], { cwd: root }).status === 0;
      add('ERROR', f, 1, committed ? 'a backup file is committed to Git' : 'a backup file is not ignored by Git', 'backups hold personal data: add backups/ to .gitignore, remove the file from Git, and keep backups in an access-controlled place');
    }
  }
} else {
  files = walk(root).filter((p) => { const b = p.split(/[\\/]/).pop(); return !/^\.env(\..+)?$/.test(b) || b === '.env.example'; });
}
const SECRETS = [
  [/sk_live_[A-Za-z0-9]{10,}/, 'Stripe live secret key'],
  [/rk_live_[A-Za-z0-9]{10,}/, 'Stripe live restricted key'],
  [/whsec_[A-Za-z0-9]{16,}/, 'Stripe webhook signing secret'],
  [/xnd_production_[A-Za-z0-9]{10,}/, 'Xendit production key'],
  [/sb_secret_[A-Za-z0-9_-]{10,}/, 'Supabase secret key'],
  [/-----BEGIN (?:RSA |EC |OPENSSH |DSA |)PRIVATE KEY-----/, 'private key'],
  [/AKIA[0-9A-Z]{16}/, 'AWS access key ID'],
  [/gh[pousr]_[A-Za-z0-9]{36,}/, 'GitHub token'],
];
const todo = { content: 0, shortcut: 0 };
// Media and fonts loaded from another host: each host should be mentioned in a project document.
const REMOTE_MEDIA = /https?:\/\/([a-z0-9.-]+\.[a-z]{2,})\/[^\s"'()<>]*?\.(?:png|jpe?g|gif|webp|avif|svg|mp4|webm|mov|mp3|wav|ogg|woff2?|ttf|otf|glb|gltf|riv|lottie)\b|https?:\/\/(fonts\.googleapis\.com|fonts\.bunny\.net|use\.typekit\.net|api\.fontshare\.com)\b/gi;
const remote = new Map();
for (const f of files) {
  if (BINARY.test(f)) continue;
  const st = statSync(f);
  if (st.size > 1_000_000) continue;
  const buf = readFileSync(f);
  if (buf.subarray(0, 8000).includes(0)) continue;
  const lines = buf.toString('utf8').split(/\r?\n/);
  const isExample = f.endsWith('.env.example');
  const inDocs = rel(f).startsWith('docs/');
  lines.forEach((t, i) => {
    for (const kind of ['content', 'shortcut']) {
      if (!t.includes(`TODO(${kind})`) || inDocs) continue;
      todo[kind]++;
      const live = kind === 'content' && ticked('Review');
      add(live ? 'WARN' : 'INFO', f, i + 1, `TODO(${kind})${t.split(`TODO(${kind})`)[1]?.slice(0, 80) ?? ''}`.trim(), live ? 'replace the draft before release' : 'listed for the report');
    }
    if (!inDocs) {
      if (/\blorem ipsum\b/i.test(t)) add('WARN', f, i + 1, 'lorem ipsum', 'write a realistic draft marked TODO(content) instead; lorem ipsum never goes live');
      for (const m of t.matchAll(REMOTE_MEDIA)) {
        const host = (m[1] ?? m[2]).toLowerCase();
        if (!remote.has(host)) remote.set(host, { f, n: i + 1 });
      }
    }
    for (const [re, label] of SECRETS) {
      const m = t.match(re);
      if (m) add('ERROR', f, i + 1, `possible ${label}: ${m[0].slice(0, 8)}...`, 'move it to an environment variable that is not committed, and rotate the key if it was ever committed');
    }
    for (const jwt of t.matchAll(/eyJ[A-Za-z0-9_-]{8,}\.(eyJ[A-Za-z0-9_-]{8,})\.[A-Za-z0-9_-]{8,}/g)) {
      let role = '';
      try { role = JSON.parse(Buffer.from(jwt[1], 'base64url').toString('utf8')).role ?? ''; } catch { continue; }
      if (role === 'service_role') add('ERROR', f, i + 1, `possible Supabase service_role key (legacy JWT): ${jwt[0].slice(0, 8)}...`, 'move it to a server-only environment variable that is not committed, and rotate the key');
    }
    if (isExample) {
      const kv = t.match(/^\s*([A-Z0-9_]+)\s*=\s*(\S.*)$/);
      if (kv && !/^(["']?)\1$/.test(kv[2]) && !/^#/.test(kv[2])) add('WARN', f, i + 1, `${kv[1]} has a value in .env.example`, '.env.example lists names only; make sure this is not a secret');
    }
  });
}

// 9. Content and assets (content-and-assets skill)
const contentMd = join(root, 'docs', 'content-assets.md');
const contentYaml = join(root, 'docs', 'content-assets.yaml');
const notes = [briefPath, stackPath, contentMd, contentYaml].filter((p) => existsSync(p)).map(read).join('\n').toLowerCase();
const SECOND_LEVEL = new Set(['co', 'com', 'net', 'org', 'ac', 'or', 'go', 'gov', 'edu', 'web', 'my', 'biz', 'sch']);
const ALIASES = { googleapis: 'google fonts', gstatic: 'google fonts', typekit: 'adobe fonts', bunny: 'bunny fonts' };
for (const [host, loc] of remote) {
  const parts = host.split('.').slice(0, -1);
  if (parts.length > 1 && SECOND_LEVEL.has(parts[parts.length - 1])) parts.pop();
  const label = parts[parts.length - 1] ?? host;
  const noted = notes.includes(host) || new RegExp(`\\b${label}\\b`).test(notes) || (ALIASES[label] && notes.includes(ALIASES[label]));
  if (!noted) add('WARN', loc.f, loc.n, `media or fonts loaded from ${host}, which no project document mentions`, 'record the source and license in the brief\'s Content and assets section (quick) or the asset registry in docs/content-assets.md');
}
if (existsSync(contentMd) || existsSync(contentYaml)) {
  findings.push(...checkContentAssets(root, { gateLevel: ticked('Review') ? 'WARN' : 'INFO' }).findings);
} else if ((depth === 'standard' || depth === 'full') && ticked('Design system')) {
  add('WARN', briefPath, stages['Design system'].n, `depth is ${depth} but docs/content-assets.md is missing`, 'run the content-and-assets skill: the content pack and the asset registry come before the first page');
}

// 9b. Data migration and growth experiments (conditional skills; only when their documents exist)
if (existsSync(join(root, 'docs', 'data-migration.md')) || existsSync(join(root, 'docs', 'data-migration.yaml'))) {
  findings.push(...checkDataMigration(root).findings);
}
if (existsSync(join(root, 'docs', 'experiments.md'))) {
  findings.push(...checkExperiments(root).findings);
}

// 9c. Execution contract and run log (autonomous runs; only when the brief has an Execution section)
if (findSection(briefSecs, 'Execution')) {
  findings.push(...checkExecution(root, { scanSecrets: false }).findings);
} else if (existsSync(join(root, 'docs', 'run-log.md'))) {
  add('WARN', join(root, 'docs', 'run-log.md'), 1, 'docs/run-log.md exists but the brief has no "## Execution" section', 'add the contract the user approved (site-brief skill, step 5), or keep the run log as notes only');
}

// 10. Links in project documents
const docFiles = [join(root, 'README.md'), ...(existsSync(join(root, 'docs')) ? walk(join(root, 'docs')) : [])].filter((p) => p.endsWith('.md') && existsSync(p));
for (const f of docFiles) {
  const inFence = fenceTracker();
  read(f).split(/\r?\n/).forEach((t, i) => {
    if (inFence(t)) return;
    for (const m of t.replace(/`[^`]*`/g, '').matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
      const target = m[1];
      if (/^([a-z]+:|#|\/)/i.test(target)) continue;
      let path;
      try { path = decodeURIComponent(target.split('#')[0]); } catch { add('ERROR', f, i + 1, `malformed link: ${target}`, 'escape a literal % as %25'); continue; }
      if (path && !existsSync(resolve(dirname(f), path))) add('ERROR', f, i + 1, `broken link: ${target}`, 'fix the path or remove the link');
    }
  });
}

// Report
const count = (l) => findings.filter((f) => f.level === l).length;
const errors = count('ERROR');
if (asJson) {
  console.log(JSON.stringify({ tool: 'check-project', root, depth: depth ?? null, errors, warnings: count('WARN'), todo, findings }, null, 2));
} else {
  for (const f of findings) console.log(`${f.level} ${f.file}:${f.line}: ${f.message}${f.level === 'INFO' ? '' : `\n  fix: ${f.fix}`}`);
  console.log(`Summary: ${errors} error(s), ${count('WARN')} warning(s), ${todo.content} TODO(content), ${todo.shortcut} TODO(shortcut).`);
}
process.exit(errors ? 1 : 0);
