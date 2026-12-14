#!/usr/bin/env node
// Read-only checks for the documents of a website project built with web-creator.
// Usage: node check-project.mjs [project-root] [--json]
// Exit codes: 0 = no errors, 1 = errors found, 2 = not a web-creator project (no docs/site-brief.md),
// 3 = the check could not run (an unknown option, or a file it could not read).
// Symbolic links are not followed while scanning files, and excerpts of TODO lines are shown with anything that
// looks like a secret masked.
// Uses only the Node.js standard library (Node 18 or newer). Writes nothing and changes nothing;
// in a Git repository it runs `git ls-files`, which only reads.
// When docs/content-assets.md (or .yaml) exists, it also runs the checks of validate-content-assets.mjs;
// when docs/data-migration.md (or .yaml) exists, those of validate-data-migration.mjs; and when
// docs/experiments.md exists, those of validate-experiments.mjs; and when the brief has an "## Execution"
// section, those of validate-execution-contract.mjs (the contract, the run log, and the experience plan's mode);
// and when docs/experience-plan.md exists, all the checks of validate-experience-plan.mjs.
// When the Design system stage is ticked, it also checks the "## Style direction" section of
// docs/design-system.md against the vendored StyleKit index and annotations that sit next to this
// script (../references/stylekit/; the contract is references/stylekit.md), and the "## Reference sites" record
// with the checks of validate-reference-sites.mjs (the Inspo index in ../references/inspo/; the contract is
// references/inspo.md).

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkContentAssets } from './validate-content-assets.mjs';
import { checkDataMigration } from './validate-data-migration.mjs';
import { checkExperiments } from './validate-experiments.mjs';
import { checkExecution, contractPermissions, fetchPermission } from './validate-execution-contract.mjs';
import { checkExperiencePlan } from './validate-experience-plan.mjs';
import { checkReferenceSites } from './validate-reference-sites.mjs';
import { cliArgs, exitOnCrash, isDate, LABELLED_SECRET, listProjectFiles, redact, SECRETS, startsWithWord, tableCells } from './lib/cli.mjs';
import { sameDirectionReasons } from './lib/stylekit.mjs';

exitOnCrash('check-project');
const { values: opts, positionals } = cliArgs('check-project', process.argv.slice(2), { booleans: ['json'] });
const asJson = opts.json === true;
const root = resolve(positionals[0] ?? '.');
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
// A heading matches its name as a whole word: "## Voice and tone" is Voice, "## Voiceover" is not.
const findSection = (secs, name) => secs.find((s) => startsWithWord(s.title.replace(/^\d+\.\s*/, ''), name));

// First Markdown table in a section: { header: [..], rows: [{ cells: [..], n }] }.
function table(sec) {
  if (!sec) return null;
  const rows = sec.lines.filter((l) => /^\s*\|/.test(l.text));
  if (rows.length < 2) return null;
  const cells = (t) => tableCells(t);
  return { header: cells(rows[0].text).map((h) => h.toLowerCase()), rows: rows.slice(2).map((r) => ({ cells: cells(r.text), n: r.n })) };
}
const DONE = /^(done|selesai|complete|completed|finished)$/i;
const isDone = (v) => DONE.test((v ?? '').replace(/[*_`]/g, '').trim());
// "existing": a page the existing-site skill found in the code. It was there before web-creator, so it is not
// open work and needs no Evidence of a build.
const isExisting = (v) => /^existing$/i.test((v ?? '').replace(/[*_`]/g, '').trim());
const empty = (v) => !v || /^(-|—|tbd|todo)?$/i.test(v.replace(/[*_`]/g, '').trim());

// Vendored StyleKit data, relative to this script: the index is the Markdown table whose header
// starts with "| Slug |" (other tables in the file are ignored); the annotations are a YAML subset
// of flat maps with flow lists, quoted or bare scalars, and true/false.
const stylekitDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'references', 'stylekit');
function stylekitIndex(text) {
  const styles = new Map();
  const cells = (t) => tableCells(t);
  let header = null;
  text.split(/\r?\n/).forEach((line, i) => {
    if (!header) {
      if (/^\s*\|/.test(line) && cells(line)[0]?.toLowerCase() === 'slug') header = cells(line).map((c) => c.toLowerCase());
      return;
    }
    if (!/^\s*\|/.test(line)) { header = null; return; }
    if (/^\s*\|[\s:|-]+\|\s*$/.test(line)) return;
    const row = cells(line);
    const slug = (row[0] ?? '').replace(/`/g, '');
    if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && !styles.has(slug)) {
      styles.set(slug, { slug, name: row[header.indexOf('style')] ?? slug, category: row[header.indexOf('category')], line: i + 1 });
    }
  });
  return styles;
}
function stylekitAnnotations(text) {
  const entries = new Map();
  let current = null;
  const scalar = (raw) => {
    const v = raw.trim();
    if (v.startsWith('[') && v.endsWith(']')) {
      const inner = v.slice(1, -1).trim();
      return inner ? inner.split(',').map((s) => scalar(s)) : [];
    }
    if (v.startsWith('"')) { try { return JSON.parse(v); } catch { return v; } }
    if (v.startsWith("'") && v.endsWith("'")) return v.slice(1, -1);
    if (v === 'true') return true;
    if (v === 'false') return false;
    return v;
  };
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('#')) continue;
    const start = line.match(/^- slug:\s*(.+)$/);
    if (start) { current = { slug: scalar(start[1]) }; if (!entries.has(current.slug)) entries.set(current.slug, current); continue; }
    const field = line.match(/^  ([a-z0-9_]+):\s*(.*)$/);
    if (field && current) current[field[1]] = scalar(field[2]);
  }
  return entries;
}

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
// Operate came after the first briefs were written, so it is checked on its own and a brief without the line is still valid.
const ORDER = ['Brief', 'Architecture', 'Scaffold', 'Design system', 'Pages and features', 'Review', 'Deploy'];
const stages = {};
for (const l of progress?.lines ?? []) {
  const m = l.text.match(/^\s*-\s*\[( |x|X)\]\s*(.+)$/);
  if (!m) continue;
  const label = m[2].trim();
  const key = [...ORDER, 'Operate'].find((k) => startsWithWord(label, k));
  if (!key) continue;
  if (stages[key]) { add('ERROR', briefPath, l.n, `Progress has two "${key}" lines (also line ${stages[key].n})`, 'keep one line per stage; the checker cannot tell which one is true'); continue; }
  stages[key] = { ticked: m[1] !== ' ', label, n: l.n };
}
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
if (ticked('Brief') && !existsSync(stackPath)) add('ERROR', briefPath, stages.Brief.n, 'Brief is ticked but docs/stack.md is missing', 'write docs/stack.md (site-brief skill, "Write docs/stack.md")');
if (ticked('Architecture') && !archNotNeeded && !existsSync(archPath)) add('ERROR', briefPath, stages.Architecture.n, 'Architecture is ticked but docs/architecture.md is missing', 'write it, or tick "Architecture: not needed" for a site without a backend');
if (ticked('Scaffold')) {
  for (const f of ['CLAUDE.md', '.gitignore']) {
    if (!existsSync(join(root, f))) add('ERROR', briefPath, stages.Scaffold.n, `Scaffold is ticked but ${f} is missing`, 'create it with the file tools (scaffold skill), then confirm it exists before reporting');
  }
  if (!existsSync(join(root, '.git'))) add('WARN', briefPath, stages.Scaffold.n, 'Scaffold is ticked but the folder is not a Git repository', 'run git init (scaffold skill, the .gitignore and Git step); the first commit still waits for the user');
}
if (ticked('Design system') && !existsSync(join(root, 'docs', 'design-system.md'))) add('ERROR', briefPath, stages['Design system'].n, 'Design system is ticked but docs/design-system.md is missing', 'write docs/design-system.md');
if (ticked('Review')) {
  const audits = existsSync(join(root, 'docs', 'audit')) ? readdirSync(join(root, 'docs', 'audit')) : [];
  for (const side of ['frontend', 'backend']) {
    // Newest by the date in the name, then by modification time for two reports of one day
    // ("frontend-2026-12-12.md" and "frontend-2026-12-12-fixes.md"); a plain name sort would pick the first.
    const dateOf = (f) => f.slice(side.length + 1).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)?.slice(1).map((x) => x.padStart(2, '0')).join('-') ?? '';
    const mtime = (f) => statSync(join(root, 'docs', 'audit', f)).mtimeMs;
    const reports = audits.filter((f) => f.startsWith(`${side}-`) && f.endsWith('.md'))
      .sort((a, b) => (dateOf(a) < dateOf(b) ? -1 : dateOf(a) > dateOf(b) ? 1 : mtime(a) - mtime(b)));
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
    return done || isExisting(r.cells[status]);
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
if (ticked('Operate') && !existsSync(opsPath)) add('ERROR', briefPath, stages.Operate.n, 'Operate is ticked but docs/operations.md is missing', 'run the operate skill (setup), or untick Operate');
if (ticked('Operate') && !ticked('Deploy')) add('WARN', briefPath, stages.Operate.n, 'Operate is ticked but Deploy is not', 'operations start after the first production deploy');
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
const listed = listProjectFiles(root, SKIP_DIRS);
let files = listed.files;
const tracked = (f) => spawnSync('git', ['ls-files', '--error-unmatch', '--', rel(f)], { cwd: root }).status === 0;
if (listed.git) {
  for (const f of files) {
    const base = f.split(/[\\/]/).pop();
    if (/^\.env(\..+)?$/.test(base) && base !== '.env.example' && tracked(f)) {
      add('ERROR', f, 1, 'an environment file is committed to Git', 'remove it from Git, add it to .gitignore, and rotate every key it held');
    }
    if (rel(f).startsWith('backups/')) {
      const committed = tracked(f);
      add('ERROR', f, 1, committed ? 'a backup file is committed to Git' : 'a backup file is not ignored by Git', 'backups hold personal data: add backups/ to .gitignore, remove the file from Git, and keep backups in an access-controlled place');
    }
  }
} else {
  files = files.filter((p) => { const b = p.split(/[\\/]/).pop(); return !/^\.env(\..+)?$/.test(b) || b === '.env.example'; });
}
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
  // The brief (with its contract) and the run log also get the labelled-value pattern, as in the contract validator.
  const patterns = ['docs/site-brief.md', 'docs/run-log.md'].includes(rel(f)) ? [...SECRETS, LABELLED_SECRET] : SECRETS;
  lines.forEach((t, i) => {
    for (const kind of ['content', 'shortcut']) {
      if (!t.includes(`TODO(${kind})`) || inDocs) continue;
      todo[kind]++;
      const live = kind === 'content' && ticked('Review');
      add(live ? 'WARN' : 'INFO', f, i + 1, redact(`TODO(${kind})${t.split(`TODO(${kind})`)[1]?.slice(0, 80) ?? ''}`.trim(), SECRETS), live ? 'replace the draft before release' : 'listed for the report');
    }
    if (!inDocs) {
      if (/\blorem ipsum\b/i.test(t)) add('WARN', f, i + 1, 'lorem ipsum', 'write a realistic draft marked TODO(content) instead; lorem ipsum never goes live');
      for (const m of t.matchAll(REMOTE_MEDIA)) {
        const host = (m[1] ?? m[2]).toLowerCase();
        if (!remote.has(host)) remote.set(host, { f, n: i + 1 });
      }
    }
    for (const [re, label] of patterns) {
      const m = t.match(re);
      if (m) { add('ERROR', f, i + 1, `possible ${label}: ${m[0].slice(0, 8)}...`, 'move it to an environment variable that is not committed, and rotate the key if it was ever committed'); break; }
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

// 9b2. Experience plan: the full plan checks, the same as validate-experience-plan.mjs, whenever the plan exists.
const planPath = join(root, 'docs', 'experience-plan.md');
if (existsSync(planPath)) findings.push(...checkExperiencePlan(planPath, root).findings);

// 9c. Execution contract and run log (autonomous runs; only when the brief has an Execution section)
if (findSection(briefSecs, 'Execution')) {
  findings.push(...checkExecution(root, { scanSecrets: false }).findings);
} else if (existsSync(join(root, 'docs', 'run-log.md'))) {
  add('WARN', join(root, 'docs', 'run-log.md'), 1, 'docs/run-log.md exists but the brief has no "## Execution" section', 'add the contract the user approved (site-brief skill, "Choose how Claude works"), or keep the run log as notes only');
}

// 9d. Style direction (StyleKit selection record; only once the Design system stage is ticked)
const designPath = join(root, 'docs', 'design-system.md');
if (ticked('Design system') && existsSync(designPath)) {
  const sec = findSection(sections(read(designPath)), 'Style direction');
  if (!sec) {
    add('ERROR', designPath, 1, 'Design system is ticked but docs/design-system.md has no "## Style direction" section', 'record the catalog-style decision in the form in references/stylekit.md ("Recording the decision")');
  } else {
    const field = (name) => {
      const l = sec.lines.find((x) => new RegExp(`^\\s*-\\s*${name}:\\s*(.*)$`, 'i').test(x.text));
      return l ? { value: l.text.match(new RegExp(`^\\s*-\\s*${name}:\\s*(.*)$`, 'i'))[1].trim(), n: l.n } : null;
    };
    const sel = field('Selected');
    // A Figma, FigCraft, or images design source skips selection, and so does an existing site whose
    // user did not ask for a new direction, or a brief that turns the catalog off ("Catalog styles allowed /
    // forbidden: off", used by eval scenario 21); the section then says so in one line.
    const skipLine = !sel && sec.lines.find((l) => /skipped/i.test(l.text) && /(figma|figcraft|images?|existing site|catalog (is )?(turned )?off)/i.test(l.text));
    const skipped = Boolean(skipLine);
    if (skipLine && /catalog (is )?(turned )?off/i.test(skipLine.text) && !/(figma|figcraft|images?|existing site)/i.test(skipLine.text)) {
      const catalogField = brief.split(/\r?\n/).find((l) => /^\s*-\s*Catalog styles allowed \/ forbidden:/i.test(l));
      if (!catalogField || !/^off\b/i.test(catalogField.replace(/^\s*-\s*Catalog styles allowed \/ forbidden:\s*/i, '').replace(/[*_`]/g, '').trim())) {
        add('ERROR', designPath, skipLine.n, 'the Style direction section says the catalog is off, but the brief does not turn it off', 'write "- Catalog styles allowed / forbidden: off" in the brief\'s Visual direction when the user asked for no catalog, or run the selection');
      }
    }
    if (!skipped) {
      let selected = null;
      let layout = null;
      let selectedNone = false;
      if (!sel) add('ERROR', designPath, sec.line, 'the Style direction section has no "- Selected:" line', 'write "- Selected: `slug`" or "- Selected: none (derived from <motif source>)"');
      else if (/^none\b/i.test(sel.value)) {
        selectedNone = true;
        if (!/^none\s*\(\s*derived from\s+[^)]+\)/i.test(sel.value)) add('ERROR', designPath, sel.n, 'Selected is none but does not say what the direction is derived from', 'write "- Selected: none (derived from <motif source>)"');
      } else {
        const slugs = [...sel.value.matchAll(/`([a-z0-9]+(?:-[a-z0-9]+)*)`/g)].map((m) => m[1]);
        if (!slugs.length) add('ERROR', designPath, sel.n, `Selected "${sel.value}" is not a style slug or none`, 'write "- Selected: `slug`", optionally "+ `layout-slug` (layout)", or none (derived from ...)');
        else if (slugs.length > 2) add('ERROR', designPath, sel.n, 'Selected names more than a visual and a layout slug', 'keep the visual slug first and at most one layout slug after it');
        else [selected, layout] = slugs;
      }
      const snapshot = field('Snapshot');
      if (!snapshot || empty(snapshot.value)) add('ERROR', designPath, sec.line, 'the Style direction section has no "- Snapshot:" line', 'copy the snapshot date and annotation coverage the shortlist script reported');
      else if (!/^\d{4}-\d{2}-\d{2}\b/.test(snapshot.value)) add('ERROR', designPath, snapshot.n, `Snapshot "${snapshot.value}" does not start with a date`, 'write "- Snapshot: YYYY-MM-DD (N of M annotated)"');
      const spec = field('Specification source');
      const specKind = spec?.value.match(/^(index-only|design\.md fetched|none)\b/i)?.[1]?.toLowerCase();
      if (!spec) add('ERROR', designPath, sec.line, 'the Style direction section has no "- Specification source:" line', 'write index-only, design.md fetched, or none');
      else if (!specKind) add('ERROR', designPath, spec.n, `Specification source "${spec.value}" is not known`, 'write index-only, design.md fetched, or none');
      else if (sel && selectedNone !== (specKind === 'none')) {
        add('ERROR', designPath, spec.n, 'Specification source is none exactly when Selected is none', 'make the two lines agree');
      }
      // A fetched design.md names its URL, date, hash, and what allowed the fetch (#58); a record that says
      // index-only or none fetched nothing.
      const fetchedLines = sec.lines.filter((l) => /^\s*-\s*Fetched:/i.test(l.text));
      if (specKind === 'design.md fetched' && !fetchedLines.length) {
        add('ERROR', designPath, spec.n, 'Specification source says design.md fetched but there is no "- Fetched:" line', 'write "- Fetched: <https URL>, <YYYY-MM-DD>, sha256 <hash>, allowed by <the Network line | the user\'s yes on YYYY-MM-DD>" (references/stylekit.md)');
      }
      if (specKind && specKind !== 'design.md fetched' && fetchedLines.length) {
        add('ERROR', designPath, fetchedLines[0].n, `a "- Fetched:" line is recorded but Specification source is ${specKind}`, 'make the two lines agree: a fetched specification is "design.md fetched"');
      }
      const perms = contractPermissions(brief);
      for (const l of fetchedLines) {
        const m = l.text.match(/^\s*-\s*Fetched:\s*(https:\/\/([a-z0-9.-]+)\S*?),\s*(\d{4}-\d{2}-\d{2}),\s*sha256\s+([0-9a-f]{64}),\s*(allowed by\s+.+)$/i);
        if (!m) { add('ERROR', designPath, l.n, 'the "- Fetched:" line does not give an https URL, a date, a sha256 hash, and what allowed the fetch', 'write "- Fetched: <https URL>, <YYYY-MM-DD>, sha256 <64 hex characters>, allowed by <the Network line | the user\'s yes on YYYY-MM-DD>"'); continue; }
        if (!isDate(m[3])) add('ERROR', designPath, l.n, `the fetch date "${m[3]}" is not a real date`, 'write the date of the fetch as YYYY-MM-DD');
        for (const p of fetchPermission(m[5], [m[2]], perms)) add('ERROR', designPath, l.n, p.message, p.fix);
      }

      // Shortlist: catalog directions with scores, plus the no-catalog option or its omission.
      const shortlist = [];
      let shortlistLine = null;
      let noneOption = null;
      let omitted = null;
      let notCompliant = null;
      let inShortlist = false;
      for (const l of sec.lines) {
        const omit = l.text.match(/^\s*-\s*No-catalog option omitted:\s*(.*)$/i);
        if (omit) { omitted = { reason: omit[1].trim(), n: l.n }; inShortlist = false; continue; }
        // A shortlist that is not genuinely different, recorded as it was compared instead of rewritten.
        const nc = l.text.match(/^\s*-\s*Shortlist not compliant:\s*(.*)$/i);
        if (nc) { notCompliant = { reason: nc[1].trim(), n: l.n }; inShortlist = false; continue; }
        if (/^\s*-\s*Shortlist:\s*$/.test(l.text)) { shortlistLine = l.n; inShortlist = true; continue; }
        if (!inShortlist) continue;
        const entry = l.text.match(/^\s+-\s+`([a-z0-9]+(?:-[a-z0-9]+)*)`\s*(?:—|–|-)\s*score\s+(\d+(?:\.\d+)?)\b/i);
        if (entry) { shortlist.push({ slug: entry[1], n: l.n }); continue; }
        if (/^\s+-\s+none\b/i.test(l.text)) { noneOption = { n: l.n }; continue; }
        const bare = l.text.match(/^\s+-\s+`?([a-z0-9]+(?:-[a-z0-9]+)*)`?\b/);
        if (bare) {
          add('ERROR', designPath, l.n, `shortlist entry "${bare[1]}" does not follow the form`, 'write "  - `slug` — score N — one-line direction", or "  - none — derived from <motif source>"');
          shortlist.push({ slug: bare[1], n: l.n });
          continue;
        }
        if (l.text.trim()) inShortlist = false;
      }
      if (!shortlistLine) add('ERROR', designPath, sec.line, 'the Style direction section has no "- Shortlist:" line', 'list the directions considered, each with its score, plus the none option');
      else if (!shortlist.length) add('ERROR', designPath, shortlistLine, 'the shortlist has no catalog direction', 'list the catalog directions considered, each with its score');
      shortlist.forEach((e, i) => {
        if (shortlist.findIndex((x) => x.slug === e.slug) !== i) add('ERROR', designPath, e.n, `shortlist slug "${e.slug}" appears twice`, 'a direction appears once; replace the duplicate with a genuinely different direction');
      });
      if (shortlistLine && !noneOption && !omitted) {
        add('ERROR', designPath, shortlistLine, 'the shortlist has no no-catalog (none) option and no omission line', 'add "  - none — derived from <motif source>", or "- No-catalog option omitted: <reason>" when the user explicitly asked for a catalog style');
      }
      if (omitted && empty(omitted.reason)) add('ERROR', designPath, omitted.n, 'the no-catalog omission line gives no reason', 'write why the option was omitted, for example that the user explicitly asked for a catalog style');
      if (notCompliant && empty(notCompliant.reason)) add('ERROR', designPath, notCompliant.n, 'the "Shortlist not compliant" line gives no reason', 'name the pair that is too similar and why no compliant shortlist was used (too few candidates passed the gates, or the problem was found after the direction was chosen, with the date)');

      const ledger = field('Ledger entry');
      if (!ledger || empty(ledger.value)) add('ERROR', designPath, sec.line, 'the Style direction section has no "- Ledger entry:" line', 'write the used slug and date, or that none was used and which recently used slugs were honored');
      const costume = field('Costume test');
      if (!costume || empty(costume.value)) add('ERROR', designPath, sec.line, 'the Style direction section has no "- Costume test:" line', 'answer in one sentence whether the choices still follow from the subject without the style name');

      // Paper-costume gate: artefact proof with at least two structural borrowings. The checker
      // cannot tell a record written before the gate existed from a new one, so an old record
      // fails here until the proof is added deliberately; it is never rewritten silently.
      const artefact = field('Artefact proof');
      if (!artefact || empty(artefact.value)) {
        add('ERROR', designPath, sec.line, 'the Style direction section has no "- Artefact proof:" line (paper-costume gate)', 'name the specific subject artefact the direction borrows from, then list at least two structural borrowings under it; surface borrowings alone fail (references/stylekit.md, "Paper-costume gate")');
      } else {
        const borrowings = field('Structural borrowings');
        const numbered = borrowings ? [...borrowings.value.matchAll(/\(\d+\)/g)].length : 0;
        if (!borrowings || empty(borrowings.value)) {
          add('ERROR', designPath, artefact.n, 'the Artefact proof has no "Structural borrowings:" line (paper-costume gate)', 'write "  - Structural borrowings: (1) <composition, information order, or interaction>; (2) <a second one>"');
        } else if (numbered < 2) {
          add('ERROR', designPath, borrowings.n, `the Artefact proof lists ${numbered} structural borrowing(s); the paper-costume gate needs at least two`, 'number two borrowings of composition, information order, or interaction; color, texture, and typeface do not count');
        }
      }

      // Deviation table: what was kept, changed, or rejected from the catalog style.
      const tables = [];
      let rows = null;
      for (const l of sec.lines) {
        if (/^\s*\|/.test(l.text)) { (rows ??= []).push(l); } else if (rows) { tables.push(rows); rows = null; }
      }
      if (rows) tables.push(rows);
      const cellsOf = (t) => tableCells(t);
      const deviation = tables
        .map((t) => ({ header: cellsOf(t[0].text).map((h) => h.toLowerCase()), rows: t.slice(2).map((r) => ({ cells: cellsOf(r.text), n: r.n })), n: t[0].n }))
        .find((t) => t.header.includes('aspect') && t.header.includes('decision'));
      if (!deviation) {
        add('ERROR', designPath, sec.line, 'the Style direction section has no deviation table', 'add the table "| Aspect | StyleKit | Project | Decision | Reason |" with one row per aspect considered');
      } else {
        for (const col of ['stylekit', 'project', 'reason']) {
          if (!deviation.header.includes(col)) add('ERROR', designPath, deviation.n, `the deviation table has no "${col}" column`, 'use "| Aspect | StyleKit | Project | Decision | Reason |"');
        }
        if (!deviation.rows.length) add('ERROR', designPath, deviation.n, 'the deviation table has no rows', 'add one row per aspect considered, or a row stating that nothing was borrowed and why');
        const decisionCol = deviation.header.indexOf('decision');
        const decisions = deviation.rows.map((r) => {
          const d = (r.cells[decisionCol] ?? '').replace(/[*_`]/g, '').trim();
          const known = ['Kept', 'Changed', 'Rejected'].find((k) => k.toLowerCase() === d.toLowerCase());
          if (!known) add('ERROR', designPath, r.n, `deviation Decision "${d}" is not Kept, Changed, or Rejected`, 'decide each aspect: Kept, Changed, or Rejected, with the reason');
          return known;
        });
        if (decisions.length && decisions.every((d) => d === 'Kept')) {
          add('WARN', designPath, deviation.n, 'every deviation row is Kept, which reads as adopting the catalog style unchanged', 'change what the subject, brand, or license requires (palette or typography almost always), or record why nothing changed');
        }
      }

      // Slugs, shortlist diversity, and the brand-inspired gate need the vendored data.
      const indexPath = join(stylekitDir, 'index.md');
      const annotationsPath = join(stylekitDir, 'annotations.yaml');
      const missingData = [indexPath, annotationsPath].filter((p) => !existsSync(p));
      if (missingData.length) {
        for (const p of missingData) {
          add('ERROR', designPath, sec.line, `StyleKit data is missing: references/stylekit/${p.split(/[\\/]/).pop()} is not next to the checker, so slugs, diversity, and the brand-inspired gate cannot be checked`, 'restore the vendored StyleKit index and annotations in references/stylekit/');
        }
      } else {
        const index = stylekitIndex(read(indexPath));
        const annotations = stylekitAnnotations(read(annotationsPath));
        const named = [
          ...(selected ? [{ slug: selected, n: sel.n, role: 'selected' }] : []),
          ...(layout ? [{ slug: layout, n: sel.n, role: 'selected layout' }] : []),
          ...shortlist.map((e) => ({ ...e, role: 'shortlist' })),
        ];
        for (const { slug, n, role } of named) {
          if (!index.has(slug)) add('ERROR', designPath, n, `${role} slug "${slug}" is not in the StyleKit index`, 'use a slug from references/stylekit/index.md, or none (derived from <motif source>)');
          else if (!annotations.has(slug)) add('ERROR', designPath, n, `${role} slug "${slug}" has no StyleKit annotation, so diversity and the brand-inspired gate cannot be checked`, 'annotate it in references/stylekit/annotations.yaml before choosing it');
        }
        // The chosen slugs against the shortlist: the right kind in the right place, and the selection among the candidates.
        const kindOf = (slug) => annotations.get(slug)?.kind;
        if (selected && kindOf(selected) === 'layout') add('ERROR', designPath, sel.n, `selected visual slug "${selected}" is a layout style`, 'put the visual slug first; a layout slug goes after it as "+ `slug` (layout)"');
        if (layout && kindOf(layout) && kindOf(layout) !== 'layout') add('ERROR', designPath, sel.n, `selected layout slug "${layout}" is a ${kindOf(layout)} style, not a layout style`, 'name a layout style after the visual one, or drop it');
        if (selected && shortlist.length && !shortlist.some((e) => e.slug === selected)) add('WARN', designPath, sel.n, `selected slug "${selected}" is not in the shortlist`, 'list it in the shortlist with its score, or say in the deviation table that the user asked for a style outside the candidates');
        // The same rule as stylekit-shortlist.mjs --check-shortlist, which design-system runs before the choice.
        // Found here, the direction is usually chosen already, so the fix never says to rewrite the shortlist:
        // a shortlist recorded as not compliant (with its reason) turns each error into a warning.
        const tooSimilar = [];
        for (let i = 0; i < shortlist.length; i++) {
          for (let j = i + 1; j < shortlist.length; j++) {
            const a = annotations.get(shortlist[i].slug);
            const b = annotations.get(shortlist[j].slug);
            if (!a || !b || shortlist[i].slug === shortlist[j].slug) continue;
            const reasons = sameDirectionReasons(a, b);
            if (reasons.length) tooSimilar.push({ a: shortlist[i], b: shortlist[j], reasons });
          }
        }
        for (const { a, b, reasons } of tooSimilar) {
          const message = `shortlist directions "${a.slug}" and "${b.slug}" are not genuinely different: ${reasons.join('; ')}`;
          if (notCompliant && !empty(notCompliant.reason)) add('WARN', designPath, b.n, `${message} (recorded as not compliant)`, 'keep the record as it was compared; reopen the selection only as a visual-direction revision');
          else add('ERROR', designPath, b.n, message, 'if no direction was chosen from this shortlist yet, replace one with another candidate and check it with stylekit-shortlist.mjs --check-shortlist; if one was chosen already, keep the shortlist as it was compared and add "- Shortlist not compliant: <date>: <what was found>" instead of rewriting it');
        }
        if (selected && annotations.get(selected)?.kind === 'brand-inspired') {
          // A brand look borrows from someone's trade dress: the record must say what was kept away from it.
          const aspectCol = deviation?.header.indexOf('aspect') ?? -1;
          const tmRow = deviation?.rows.find((r) => /trademark|trade dress|\bbrand\b|merek/i.test(r.cells[aspectCol] ?? ''));
          if (deviation && !tmRow) add('ERROR', designPath, deviation.n, `selected style "${selected}" is brand-inspired, but the deviation table has no Trademark row`, 'add a row with Aspect "Trademark" that says which of the brand\'s logo, name, typeface, signature colors, and layouts were left out, and why what remains is a general look, not the brand\'s identity');
          const briefLines = brief.split(/\r?\n/);
          const gateAt = briefLines.findIndex((l) => /^\s*-\s*Brand-inspired styles:/i.test(l));
          const gate = gateAt >= 0 ? briefLines[gateAt].match(/^\s*-\s*Brand-inspired styles:\s*(.*)$/i)[1].trim() : null;
          const styleName = index.get(selected)?.name ?? selected;
          if (gate === null || /^not allowed\b/i.test(gate)) {
            add('ERROR', designPath, sel.n, `selected style "${selected}" is brand-inspired, but the brief does not allow brand-inspired styles`, `choose another direction, or record the user's explicit request in the brief as "- Brand-inspired styles: allowed: ${styleName}"`);
          } else {
            const allowed = gate.match(/^allowed\s*:\s*(.+)$/i)?.[1]?.toLowerCase();
            if (!allowed) add('ERROR', briefPath, gateAt + 1, `the brief's Brand-inspired styles field "${gate}" is not understood`, 'write "not allowed" or "allowed: <names>"');
            else if (!allowed.includes(selected) && !allowed.includes(styleName.toLowerCase())) {
              add('ERROR', designPath, sel.n, `selected style "${selected}" is brand-inspired, but the brief's allowed names do not name it`, `name ${styleName} in "- Brand-inspired styles: allowed: <names>", or choose another direction`);
            }
          }
        }
      }
    }
  }
}

// 9e. Reference sites (Inspo archive; only once the Design system stage is ticked). The record is required
// when the brief turns reference sites on, and checked whenever it exists.
if (ticked('Design system')) findings.push(...checkReferenceSites(root).findings);

// 10. Links in project documents
const docFiles = [join(root, 'README.md'), ...(existsSync(join(root, 'docs')) ? listProjectFiles(join(root, 'docs'), SKIP_DIRS).files : [])].filter((p) => p.endsWith('.md') && existsSync(p));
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
