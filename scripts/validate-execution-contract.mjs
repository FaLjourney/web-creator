#!/usr/bin/env node
// Read-only check of a project's execution contract: the "## Execution" section of docs/site-brief.md,
// written by site-brief and used by new-site (references/autonomous-execution.md). Once an autonomous
// run has started it also checks docs/run-log.md, and it compares docs/experience-plan.md with the contract.
// Usage: node validate-execution-contract.mjs [project-root] [--json]
// Exit codes: 0 = no errors, 1 = errors found, 2 = nothing to check (no docs/site-brief.md or no ## Execution),
// 3 = could not run (unknown option, unreadable input).
// It prints a fingerprint of the contract (a short hash of every line except Approved). The run log records it
// when the run starts; a contract edited after that no longer matches ("Approval in this session" in the reference).
// Uses only the Node.js standard library (Node 18 or newer). Writes nothing and changes nothing.

import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { CAPABILITIES, parseYaml, yamlBlocks } from './validate-experience-plan.mjs';
import { cliArgs, runCli, leadingDate, startsWithWord } from './lib/cli.mjs';

// In autonomous-production the run ends production-ready and the production deploy itself runs only when the
// user asks for it in the conversation ("Production deploy on request" in references/autonomous-execution.md).
// The contract names the target, the backup, and the rollback; it never counts as the request.

export const MODES = ['guided', 'autonomous-preview', 'autonomous-production'];
export const FIELDS = ['Mode', 'Goal', 'Scope', 'Out of scope', 'Time budget', 'Cost budget', 'Performance budget',
  'Repair loop limit', 'Visual energy', 'Allowed capabilities', 'Forbidden capabilities', 'Companions', 'Network', 'Assets', 'Data',
  'Parallel work', 'Preview deploy', 'Production deploy', 'Stop conditions', 'Report', 'Approved'];
const PRODUCTION_FIELDS = ['Backup', 'Rollback'];
const OPTIONAL_AUTONOMOUS = ['Repair loop limit', 'Parallel work', 'Network'];
export const RUN_LOG_HEADINGS = ['Contract', 'Progress', 'Decisions', 'Checks and evidence', 'Interventions', 'Costs', 'Preview', 'Remaining issues'];
export const PRODUCTION_LOG_LINES = ['Requested', 'Backup', 'URL', 'Command', 'Checks', 'Rollback'];
const STAGES = ['Brief', 'Architecture', 'Scaffold', 'Design system', 'Pages and features', 'Review', 'Deploy'];
const ENERGIES = ['calm', 'lively', 'cinematic'];

// Everyday names for the capabilities in references/capability-registry.md.
const ALIASES = {
  background: 'background-system', backgrounds: 'background-system', 'moving-background': 'background-system', 'background-motion': 'background-system',
  scroll: 'scroll-motion', 'scroll-effects': 'scroll-motion', parallax: 'scroll-motion',
  motion: 'motion-graphics', 'motion-graphic': 'motion-graphics',
  '3d': 'add-3d', '3d-element': 'add-3d', '3d-elements': 'add-3d',
  video: 'video-motion', 'video-autoplay': 'video-motion',
  shader: 'shader-background', 'shader-backgrounds': 'shader-background', 'webgl-background': 'shader-background',
};

const SECRETS = [
  [/\b[sr]k_live_[A-Za-z0-9]{10,}/, 'live payment key'],
  [/whsec_[A-Za-z0-9]{16,}/, 'webhook signing secret'],
  [/xnd_production_[A-Za-z0-9]{10,}/, 'Xendit production key'],
  [/sb_secret_[A-Za-z0-9_-]{10,}/, 'Supabase secret key'],
  [/gh[pousr]_[A-Za-z0-9]{36,}/, 'GitHub token'],
  [/AKIA[0-9A-Z]{16}/, 'AWS access key ID'],
  [/-----BEGIN (?:RSA |EC |OPENSSH |DSA |)PRIVATE KEY-----/, 'private key'],
  [/\b(?:password|passwd|token|secret|api[ _-]?key|kata sandi)\s*[:=]\s*["']?(?=[^\s"'`]*\d)(?=[^\s"'`]*[A-Za-z])[A-Za-z0-9_\-./+=]{12,}/i, 'value after a password, token, secret, or key label'],
];

// ---------- Markdown helpers ----------

function fenceTracker() {
  let open = null;
  return (line) => {
    const f = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (!f) return open !== null;
    if (open === null) { open = f[1]; return true; }
    if (f[1][0] === open[0] && f[1].length >= open.length && line.trim() === f[1]) open = null;
    return true;
  };
}

export function sections(text) {
  const out = [];
  let cur = null;
  const inFence = fenceTracker();
  text.split(/\r?\n/).forEach((t, i) => {
    const h = !inFence(t) && t.match(/^##\s+(.*?)\s*$/);
    if (h) { cur = { title: h[1], line: i + 1, lines: [] }; out.push(cur); } else if (cur) cur.lines.push({ text: t, n: i + 1 });
  });
  return out;
}
const findSection = (secs, name) => secs.find((s) => startsWithWord(s.title.replace(/^\d+\.\s*/, ''), name));

const clean = (v) => String(v ?? '').replace(/[*`]/g, '').trim();
const isPlaceholder = (v) => /\s\|\s/.test(v) || /<[^>]+>/.test(v);
const isEmpty = (v) => { const c = clean(v); return !c || /^(-|—|tbd|todo|\.\.\.|…)$/i.test(c); };
// "none" is the whole value, or "none" followed by a reason ("none; the owner wants no effects"). "no 3D, no video"
// names two forbidden capabilities and is not "none". "none; add-3d" is a contradiction, never "none": the
// capability names after "none" are returned so the check can report them (capabilityList, "also").
const NONE_WHOLE = /^(none|no|nothing|-|tidak ada|tidak|tanpa|nihil)[.!]?$/i;
const NONE_LEAD = /^(none|nothing|tidak ada)\s*[,;:.]\s*/i;
const isNone = (v) => {
  const c = clean(v).replace(/\([^)]*\)/g, '').trim();
  return NONE_WHOLE.test(c) || NONE_LEAD.test(c);
};
// A leading "no", "without", "tanpa", or "tidak ada" in front of a capability name ("no 3D", "tanpa video").
const NEGATION = /^(?:no|not|without|tanpa|tidak ada|tidak pakai|tidak|bukan|jangan)\s+/i;
const isZero = (v) => /^(0|zero|none|nol|tidak ada|rp\s*0|\$\s*0|usd\s*0)\b/i.test(clean(v));

// "- Label: value" lines of the Execution section.
export function parseContract(sec) {
  const fields = new Map();
  const unknown = [];
  const dupes = [];
  const known = [...FIELDS, ...PRODUCTION_FIELDS];
  for (const l of sec.lines) {
    const m = l.text.match(/^\s*[-*]\s*\**([A-Za-z][A-Za-z ]*?)\**\s*:\s*(.*)$/);
    if (!m) continue;
    const label = known.find((f) => f.toLowerCase() === m[1].trim().toLowerCase());
    if (!label) { unknown.push({ label: m[1].trim(), n: l.n }); continue; }
    if (fields.has(label)) dupes.push({ label, n: l.n });
    else fields.set(label, { value: clean(m[2]), n: l.n });
  }
  return { fields, unknown, dupes };
}

const SPLIT = /[,;/]|\band\b|\bor\b|\bdan\b|\batau\b/;
const capabilityName = (item) => { const k = item.toLowerCase().replace(/\s+/g, '-'); return CAPABILITIES[k] ? k : ALIASES[k]; };

// A short hash of the contract lines in a fixed order, without Approved, so a changed target, budget, or
// permission changes it while re-approving the same contract does not.
export function contractFingerprint(fields) {
  const lines = [...FIELDS, ...PRODUCTION_FIELDS].filter((f) => f !== 'Approved' && fields.has(f))
    .map((f) => `${f.toLowerCase()}: ${fields.get(f).value.replace(/\s+/g, ' ').trim()}`);
  return createHash('sha256').update(lines.join('\n')).digest('hex').slice(0, 12);
}

export function capabilityList(value) {
  const names = [];
  const unknown = [];
  const negated = [];
  if (isNone(value)) {
    // The words after "none" are a reason, unless they name a capability that is not negated.
    const rest = clean(value).replace(/\([^)]*\)/g, '').trim().replace(NONE_LEAD, '');
    const also = NONE_WHOLE.test(rest) ? [] : rest.split(SPLIT).map((r) => r.trim().replace(/[.!]+$/, ''))
      .filter((r) => r && !NEGATION.test(r)).map(capabilityName).filter(Boolean);
    return { names, unknown, negated, none: true, also: [...new Set(also)] };
  }
  if (isEmpty(value)) return { names, unknown, negated, none: false, also: [] };
  for (const raw of clean(value).replace(/\([^)]*\)/g, '').split(SPLIT)) {
    let item = raw.trim().replace(/[.!]+$/, '');
    if (!item) continue;
    if (NEGATION.test(item)) { negated.push(item); item = item.replace(NEGATION, '').trim(); }
    if (!item) continue;
    const name = capabilityName(item);
    if (name) { if (!names.includes(name)) names.push(name); } else unknown.push(raw.trim());
  }
  return { names, unknown, negated, none: false, also: [] };
}

// ---------- Checks ----------

export function checkExecution(root, { scanSecrets = true } = {}) {
  const findings = [];
  const relp = (p) => relative(root, p).split('\\').join('/') || '.';
  const add = (level, file, line, message, fix) => findings.push({ level, file: relp(file), line, message, fix });
  const briefPath = join(root, 'docs', 'site-brief.md');
  if (!existsSync(briefPath)) return { found: false, mode: null, runStarted: false, findings };
  const briefSecs = sections(readFileSync(briefPath, 'utf8'));
  const sec = findSection(briefSecs, 'Execution');
  if (!sec) return { found: false, mode: null, runStarted: false, findings };

  const { fields, unknown, dupes } = parseContract(sec);
  const fingerprint = contractFingerprint(fields);
  const val = (f) => fields.get(f)?.value ?? '';
  const at = (f) => fields.get(f)?.n ?? sec.line;
  for (const u of unknown) add('WARN', briefPath, u.n, `unknown contract line "${u.label}"`, 'use the field names from references/autonomous-execution.md, in English');
  for (const d of dupes) add('ERROR', briefPath, d.n, `"${d.label}" appears twice in the contract`, 'keep one line per field');

  // Facts from the rest of the brief.
  const profile = findSection(briefSecs, 'Profile');
  const depth = profile?.lines.map((l) => l.text.match(/Depth\s*:\s*\**\s*(quick|standard|full)\b/i)?.[1]).find(Boolean)?.toLowerCase();
  const energyLine = findSection(briefSecs, 'Visual direction')?.lines.find((l) => /^\s*-\s*Energy\b[^:]*:/i.test(l.text));
  const energyValue = energyLine ? clean(energyLine.text.split(':').slice(1).join(':')) : '';
  const briefEnergy = !isPlaceholder(energyValue) ? energyValue.match(/^(calm|lively|cinematic)\b/i)?.[1]?.toLowerCase() : undefined;
  const ticked = new Set();
  for (const l of findSection(briefSecs, 'Progress')?.lines ?? []) {
    const m = l.text.match(/^\s*-\s*\[(x|X)\]\s*(.+)$/);
    const stage = m && STAGES.find((s) => startsWithWord(m[2], s));
    if (stage) ticked.add(stage);
  }
  const runLogPath = join(root, 'docs', 'run-log.md');
  const runLogExists = existsSync(runLogPath);

  // Mode
  const modeRaw = val('Mode');
  let mode = null;
  if (!fields.has('Mode') || isEmpty(modeRaw) || isPlaceholder(modeRaw)) {
    add('ERROR', briefPath, at('Mode'), 'the contract has no chosen Mode', 'write "- Mode: guided", "- Mode: autonomous-preview", or "- Mode: autonomous-production"');
  } else {
    const m = modeRaw.toLowerCase().match(/^[a-z-]+/)?.[0];
    if (!MODES.includes(m)) add('ERROR', briefPath, at('Mode'), `mode "${modeRaw}" is not known`, 'use guided, autonomous-preview, or autonomous-production');
    else mode = m;
  }
  const autonomous = mode === 'autonomous-preview' || mode === 'autonomous-production';
  const runStarted = runLogExists || STAGES.slice(1).some((s) => ticked.has(s));

  if (mode === 'guided') {
    const prod = val('Production deploy');
    if (!isEmpty(prod) && !isPlaceholder(prod) && !/^(user only|not allowed)\b/i.test(prod)) add('ERROR', briefPath, at('Production deploy'), 'in guided mode the user runs the production deploy', 'write "- Production deploy: user only"');
    const prev = val('Preview deploy');
    if (/^allowed\b/i.test(prev)) add('WARN', briefPath, at('Preview deploy'), 'in guided mode the user runs /web-creator:deploy, so this line has no effect', 'leave it empty, or switch to autonomous-preview with the user\'s approval');
    if (runLogExists) add('WARN', runLogPath, 1, 'docs/run-log.md exists but the contract mode is guided', 'set the mode the user approved, or keep the run log as notes only');
  }

  // Autonomous contract fields
  if (autonomous) {
    const required = [...FIELDS.filter((f) => f !== 'Mode' && !OPTIONAL_AUTONOMOUS.includes(f)), ...(mode === 'autonomous-production' ? PRODUCTION_FIELDS : [])];
    for (const f of required) {
      if (!fields.has(f)) add('ERROR', briefPath, sec.line, `the contract has no "${f}" line`, `add "- ${f}:" (references/autonomous-execution.md, The contract)`);
      else if (isEmpty(val(f)) || isPlaceholder(val(f))) add('ERROR', briefPath, at(f), `"${f}" is not filled in`, 'write the value the user approves; an autonomous run needs every limit written down');
    }

    // Network: separate from Companions, so an install permission is never read as permission to fetch.
    const net = val('Network');
    if (fields.has('Network') && !isEmpty(net) && !/^none\b/i.test(net)) {
      const fetches = /^fetch\s*:\s*(.*)$/i.exec(net)?.[1] ?? null;
      if (fetches === null) add('ERROR', briefPath, at('Network'), `"Network" is "${net}"`, 'write "none", or "fetch: <host> for <purpose>"');
      else for (const part of fetches.split(';').map((x) => x.trim()).filter(Boolean)) {
        if (!/^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?\s+for\s+\S/i.test(part)) add('ERROR', briefPath, at('Network'), `"Network" entry "${part}" does not name a host and a purpose`, 'write each entry as "<host> for <purpose>", for example "stylekit.top for the chosen style\'s design.md"');
      }
    }

    const loops = val('Repair loop limit');
    if (fields.has('Repair loop limit') && !isEmpty(loops)) {
      const n = Number(loops.match(/^\d+/)?.[0]);
      if (!Number.isInteger(n) || n < 1) add('ERROR', briefPath, at('Repair loop limit'), `repair loop limit "${loops}" is not a whole number of rounds`, 'write a number such as 3');
      else if (n > 5) add('WARN', briefPath, at('Repair loop limit'), `${n} repair rounds per check is a long loop`, 'three failed fixes of the same problem stop the run anyway; consider 3');
    }

    const energy = val('Visual energy').toLowerCase();
    if (fields.has('Visual energy') && !isEmpty(energy) && !isPlaceholder(energy)) {
      const e = energy.match(/^[a-z]+/)?.[0];
      if (!ENERGIES.includes(e)) add('ERROR', briefPath, at('Visual energy'), `visual energy "${val('Visual energy')}" is not known`, 'use calm, lively, or cinematic');
      else if (briefEnergy && e !== briefEnergy) add('ERROR', briefPath, at('Visual energy'), `the contract says ${e} but Visual direction says ${briefEnergy}`, 'use the same energy word in both places');
    }

    // Capabilities
    const allowed = capabilityList(val('Allowed capabilities'));
    const forbidden = capabilityList(val('Forbidden capabilities'));
    for (const [f, list] of [['Allowed capabilities', allowed], ['Forbidden capabilities', forbidden]]) {
      // An unknown name is an error: the plan check below can only enforce limits it can read.
      for (const u of list.unknown) add('ERROR', briefPath, at(f), `"${u}" is not a capability in the registry`, 'use the names in references/capability-registry.md, for example background-system, scroll-motion, motion-graphics, add-3d, anatomy, video-motion; write none when the list is empty');
    }
    for (const [f, list] of [['Allowed capabilities', allowed], ['Forbidden capabilities', forbidden]]) {
      if (list.also.length) add('ERROR', briefPath, at(f), `"${f}" says none but also names ${list.also.join(', ')}`, 'write either none or the list of capabilities, not both');
    }
    for (const n of allowed.negated) add('ERROR', briefPath, at('Allowed capabilities'), `"${n}" is a ban written in the allowed list`, 'list only what is allowed here, and move the ban to "Forbidden capabilities"');
    for (const c of allowed.names) if (forbidden.names.includes(c)) add('ERROR', briefPath, at('Forbidden capabilities'), `${c} is both allowed and forbidden`, 'keep one decision');
    if (forbidden.names.includes('design-system')) add('WARN', briefPath, at('Forbidden capabilities'), 'design-system is a foundation that every page has', 'remove it from the forbidden list');

    // Permissions
    const comp = val('Companions');
    if (!isEmpty(comp) && !isPlaceholder(comp)) {
      if (!/^(none|installed only|may install)\b/i.test(comp)) add('ERROR', briefPath, at('Companions'), `companion permission "${comp}" is not clear`, 'start with none, installed only, or may install: <names>');
      else if (/^may install\b/i.test(comp) && !/^may install\s*:\s*\S{2,}/i.test(comp)) add('ERROR', briefPath, at('Companions'), '"may install" names no companion', 'list the companions the user allows, for example may install: frontend-design');
    }
    const assets = val('Assets');
    if (!isEmpty(assets) && !isPlaceholder(assets)) {
      const buying = assets.match(/buying\s*:\s*(not allowed|allowed)\b/i)?.[1]?.toLowerCase();
      if (!buying) add('ERROR', briefPath, at('Assets'), 'the asset line does not say whether buying is allowed', 'end it with "buying: not allowed" or "buying: allowed within the cost budget"');
      else if (buying === 'allowed' && isZero(val('Cost budget'))) add('ERROR', briefPath, at('Assets'), 'buying is allowed but the cost budget is 0', 'set a cost budget, or write "buying: not allowed"');
    }
    const data = val('Data');
    if (!isEmpty(data) && !isPlaceholder(data)) {
      const d = data.match(/^(none|sandbox only|production read-only)\b/i)?.[1]?.toLowerCase();
      if (!d) add('ERROR', briefPath, at('Data'), `data permission "${data}" is not clear`, 'start with none, sandbox only, or production read-only');
      else if (d === 'production read-only' && depth === 'full') add('ERROR', briefPath, at('Data'), 'at depth full an autonomous run uses sandbox data only', 'write "sandbox only"; a step that truly needs production data gets the user\'s yes on its own');
      else if (d === 'production read-only') add('WARN', briefPath, at('Data'), 'the run may read production data', 'make sure the preview never shows it and nothing writes to it');
    }
    const par = val('Parallel work');
    if (fields.has('Parallel work') && !isEmpty(par) && !isPlaceholder(par) && !/^(not allowed|allowed)\b/i.test(par)) add('ERROR', briefPath, at('Parallel work'), `parallel work "${par}" is not clear`, 'write allowed or not allowed');

    // Deploys
    const prev = val('Preview deploy');
    const previewAllowed = /^allowed\b/i.test(prev);
    if (!isEmpty(prev) && !isPlaceholder(prev)) {
      if (previewAllowed && !/^allowed\s*:\s*\S{3,}/i.test(prev)) add('ERROR', briefPath, at('Preview deploy'), 'the preview deploy is allowed but names no target', 'write "allowed: <host and project>"');
      else if (previewAllowed && /--prod\b|--production\b/i.test(prev)) add('ERROR', briefPath, at('Preview deploy'), 'the preview target uses a production flag', 'a preview never uses --prod; production is the user\'s');
      else if (!previewAllowed && !/^not allowed\b/i.test(prev)) add('ERROR', briefPath, at('Preview deploy'), `preview deploy "${prev}" is not clear`, 'write "not allowed" or "allowed: <host and project>"');
    }
    const prod = val('Production deploy');
    if (!isEmpty(prod) && !isPlaceholder(prod)) {
      if (mode === 'autonomous-preview' && !/^(user only|not allowed)\b/i.test(prod)) add('ERROR', briefPath, at('Production deploy'), 'an autonomous-preview contract never allows a production deploy', 'write "- Production deploy: user only", or switch to autonomous-production with the user\'s approval');
      if (mode === 'autonomous-production') {
        if (/^(user only|not allowed)\b/i.test(prod)) add('ERROR', briefPath, at('Production deploy'), 'an autonomous-production contract with no production target is an autonomous-preview contract', 'write "on request: <host, project, and domain>", or use autonomous-preview');
        else if (!/^on request\s*:/i.test(prod)) add('ERROR', briefPath, at('Production deploy'), `production deploy "${prod}" is not clear: production runs only when the user asks for it`, 'write "on request: <host, project, and domain>"');
        else if (!/\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}\b/i.test(prod.replace(/^on request\s*:/i, ''))) add('ERROR', briefPath, at('Production deploy'), 'the production target names no domain', 'write the host, the project, and the production domain, for example "on request: Netlify site roti-bu-sri, rotibusri.id"');
        else if (/--prod\b|--production\b/i.test(prod)) add('WARN', briefPath, at('Production deploy'), 'the production line holds a command', 'name the target only; the command comes from the deploy skill when the user asks');
      }
    }
    if (mode !== 'autonomous-production') {
      for (const f of PRODUCTION_FIELDS) if (fields.has(f) && !isEmpty(val(f))) add('WARN', briefPath, at(f), `"${f}" is used only by autonomous-production`, 'remove the line, or switch the mode with the user\'s approval');
    }

    // Approval and the run log
    const approvedDate = leadingDate(val('Approved'));
    const approved = approvedDate !== null;
    if (fields.has('Approved') && !approved && /^\d{4}-\d{2}-\d{2}/.test(val('Approved'))) {
      add('ERROR', briefPath, at('Approved'), `"${val('Approved').slice(0, 10)}" is not a real date`, 'write the date the user approved the contract, as YYYY-MM-DD');
    } else if (fields.has('Approved') && !approved) {
      if (runStarted) add('ERROR', briefPath, at('Approved'), 'the autonomous run has started but the contract has no approval date', 'stop, show the contract to the user, and write the date of their approval');
      else if (ticked.has('Brief')) add('ERROR', briefPath, at('Approved'), 'Brief is ticked but the contract has no approval date', 'the contract is approved together with the brief; write the date');
      else add('INFO', briefPath, at('Approved'), 'the contract is not approved yet', 'it is approved together with the brief');
    }
    if (runStarted && !runLogExists) add('ERROR', briefPath, sec.line, 'the autonomous run has started but docs/run-log.md is missing', 'create it from the template in references/autonomous-execution.md and record the stages done so far');
    if (runLogExists) {
      const logSecs = sections(readFileSync(runLogPath, 'utf8'));
      for (const h of RUN_LOG_HEADINGS) if (!findSection(logSecs, h)) add('ERROR', runLogPath, 1, `the run log has no "## ${h}" section`, 'restore the heading from the template in references/autonomous-execution.md');
      const fpLine = findSection(logSecs, 'Contract')?.lines.find((l) => /^\s*-\s*Fingerprint\s*:/i.test(l.text));
      const logged = clean(fpLine?.text.split(':').slice(1).join(':')).match(/^[0-9a-f]{12}\b/i)?.[0]?.toLowerCase();
      if (!logged) add('WARN', runLogPath, fpLine?.n ?? 1, 'the run log does not record the contract fingerprint', `write "- Fingerprint: ${fingerprint}" under ## Contract once the user has approved this contract in the session`);
      else if (logged !== fingerprint) add('ERROR', runLogPath, fpLine.n, `the contract changed after the run started (fingerprint ${fingerprint}, the run log has ${logged})`, 'show the changed contract to the user; after their approval write the new date in Approved, the new fingerprint in the run log, and a docs/decisions.md entry');
      const preview = findSection(logSecs, 'Preview');
      for (const l of preview?.lines ?? []) {
        if (/--prod\b|--production\b/i.test(l.text)) add('ERROR', runLogPath, l.n, 'the Preview section records a production deploy command', 'a preview never uses --prod; a production deploy is recorded under ## Production, after the user asked for it');
        else if (/https?:\/\/\S+/.test(l.text) && !previewAllowed) add('WARN', runLogPath, l.n, 'a preview URL is recorded but the contract does not allow Claude to deploy a preview', 'check that the user deployed it, or ask for the contract to allow it');
      }
      const production = findSection(logSecs, 'Production');
      const logLine = (name) => production?.lines.find((l) => new RegExp(`^\\s*-\\s*${name}\\s*:`, 'i').test(l.text));
      const logValue = (name) => clean(logLine(name)?.text.split(':').slice(1).join(':'));
      const deployed = (production?.lines ?? []).some((l) => /--prod\b|--production\b/i.test(l.text)) || !isEmpty(logValue('URL')) || !isEmpty(logValue('Command'));
      if (mode === 'autonomous-production') {
        if (!production) add('ERROR', runLogPath, 1, 'the run log has no "## Production" section', 'restore it from the template in references/autonomous-execution.md');
        else {
          for (const name of PRODUCTION_LOG_LINES) if (!logLine(name)) add('ERROR', runLogPath, production.line, `the Production section has no "- ${name}:" line`, 'restore the line from the template');
          if (deployed && isEmpty(logValue('Requested'))) add('ERROR', runLogPath, logLine('Requested')?.n ?? production.line, 'a production deploy is recorded without the user\'s request', 'production runs only after the user asks in the conversation; write when and in which words they asked, or roll back and ask');
          if (deployed && isEmpty(logValue('Backup'))) add('ERROR', runLogPath, logLine('Backup')?.n ?? production.line, 'a production deploy is recorded without its backup', 'make and check the backup the contract names before every production deploy');
        }
      } else if (production && deployed) {
        add('ERROR', runLogPath, production.line, `the run log records a production deploy but the contract is ${mode}`, 'production deploys in this mode run only from /web-creator:deploy production; keep the run log to the preview');
      }
    }
  }

  // Experience plan against the contract
  const planPath = join(root, 'docs', 'experience-plan.md');
  if (mode && existsSync(planPath)) {
    const allowed = capabilityList(val('Allowed capabilities'));
    const forbidden = capabilityList(val('Forbidden capabilities'));
    const listed = allowed.names.length > 0 || allowed.none;
    for (const blk of yamlBlocks(readFileSync(planPath, 'utf8'))) {
      const { value: plan, lines } = parseYaml(blk.text, blk.firstLine);
      if (!plan || typeof plan !== 'object' || Array.isArray(plan)) continue;
      const page = plan.page ?? `block at line ${blk.firstLine}`;
      const ln = (k) => lines.get(k) ?? blk.firstLine;
      const pm = plan.execution_mode;
      if (autonomous && pm !== mode) add('ERROR', planPath, ln('execution_mode'), `the plan for "${page}" says execution_mode ${pm ?? '(missing)'} but the contract is ${mode}`, `set execution_mode: ${mode}`);
      if (mode === 'guided' && (pm === 'autonomous-preview' || pm === 'autonomous-production')) add('ERROR', planPath, ln('execution_mode'), `the plan for "${page}" is ${pm} but the contract is guided`, 'set execution_mode: guided; "keep going" does not change the mode, only an approved contract makes a run autonomous');
      if (!autonomous) continue;
      const moments = [['primary_moment', plan.primary_moment], ...(Array.isArray(plan.supporting) ? plan.supporting.map((e, i) => [`supporting.${i}`, e]) : [])];
      for (const [path, e] of moments) {
        const cap = e && typeof e === 'object' ? e.capability : null;
        if (!cap || cap === 'none') continue;
        // An unknown name is never skipped: a typo would otherwise pass the contract's limits unchecked.
        if (!CAPABILITIES[cap]) { add('ERROR', planPath, ln(`${path}.capability`), `the plan for "${page}" uses "${cap}", which is not a capability in the registry, so the contract cannot be checked against it`, 'use a name from references/capability-registry.md'); continue; }
        if (forbidden.names.includes(cap) || forbidden.also.includes(cap)) add('ERROR', planPath, ln(`${path}.capability`), `the plan for "${page}" uses ${cap}, which the contract forbids`, 'choose an allowed capability or none, and record the rejection');
        else if (listed && !allowed.names.includes(cap)) add('ERROR', planPath, ln(`${path}.capability`), `the plan for "${page}" uses ${cap}, which the contract does not allow`, 'choose an allowed capability, or ask the user to widen the contract');
      }
    }
  }

  // Secrets in the contract and the run log
  if (scanSecrets) {
    const scan = (file, items) => {
      for (const { text, n } of items) {
        for (const [re, label] of SECRETS) {
          const m = text.match(re);
          if (m) { add('ERROR', file, n, `possible ${label}: ${m[0].slice(0, 8)}...`, 'secrets never go into the brief or the run log; remove it and rotate the key'); break; }
        }
      }
    };
    scan(briefPath, sec.lines);
    if (runLogExists) scan(runLogPath, readFileSync(runLogPath, 'utf8').split(/\r?\n/).map((text, i) => ({ text, n: i + 1 })));
  }

  return { found: true, mode, depth: depth ?? null, runStarted, fingerprint, findings };
}

// ---------- CLI ----------

function main() {
  const { values, positionals } = cliArgs('validate-execution-contract', process.argv.slice(2), { booleans: ['json'] });
  const asJson = values.json === true;
  const root = resolve(positionals[0] ?? '.');
  if (!existsSync(root) || !statSync(root).isDirectory()) { console.error(`Not a folder: ${root}`); process.exit(2); }
  const r = checkExecution(root);
  if (!r.found) {
    console.error(`No execution contract: ${join(root, 'docs', 'site-brief.md')} is missing or has no "## Execution" section. The site-brief skill writes it.`);
    process.exit(2);
  }
  const errors = r.findings.filter((f) => f.level === 'ERROR').length;
  const warnings = r.findings.filter((f) => f.level === 'WARN').length;
  if (asJson) console.log(JSON.stringify({ tool: 'validate-execution-contract', root, mode: r.mode, run_started: r.runStarted, fingerprint: r.fingerprint, errors, warnings, findings: r.findings }, null, 2));
  else {
    for (const f of r.findings) console.log(`${f.level} ${f.file}:${f.line}: ${f.message}${f.level === 'INFO' ? '' : `\n  fix: ${f.fix}`}`);
    console.log(`Contract fingerprint: ${r.fingerprint}`);
    console.log(`Summary: mode ${r.mode ?? 'unknown'}, run ${r.runStarted ? 'started' : 'not started'}, ${errors} error(s), ${warnings} warning(s).`);
  }
  process.exit(errors ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) runCli('validate-execution-contract', main);
