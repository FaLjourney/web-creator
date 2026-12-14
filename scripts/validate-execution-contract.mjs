#!/usr/bin/env node
// Read-only check of a project's execution contract: the "## Execution" section of docs/site-brief.md,
// written by site-brief and used by new-site (references/autonomous-execution.md). Once an autonomous
// run has started it also checks docs/run-log.md, and it compares docs/experience-plan.md with the contract.
// Usage: node validate-execution-contract.mjs [project-root] [--json]
// Exit codes: 0 = no errors, 1 = errors found, 2 = nothing to check (no docs/site-brief.md or no ## Execution),
// 3 = could not run (unknown option, unreadable input).
// It prints a fingerprint of the contract (a short hash of every line except Approved, normalized so that case,
// spacing, and an optional line written with its default do not change it, while any other line or text in the
// section does). The run log records it when the run starts, and again with "- Reconfirmed:" when a later session
// confirms the contract; a contract edited after that no longer matches ("Approval in this session" in the reference).
// Permission lines are read whole: a value such as "none; fetch: example.com for x" is an error, never "none".
// Uses only the Node.js standard library (Node 18 or newer). Writes nothing and changes nothing.

import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { CAPABILITIES, parseYaml, yamlBlocks } from './validate-experience-plan.mjs';
import { cliArgs, runCli, leadingDate, startsWithWord, LABELLED_SECRET } from './lib/cli.mjs';

// In autonomous-production the run ends production-ready and the production deploy itself runs only when the
// user asks for it in the conversation ("Production deploy on request" in references/autonomous-execution.md).
// The contract names the target, the backup, and the rollback; it never counts as the request.

export const MODES = ['guided', 'autonomous-preview', 'autonomous-production'];
export const FIELDS = ['Mode', 'Goal', 'Scope', 'Out of scope', 'Time budget', 'Cost budget', 'Performance budget',
  'Repair loop limit', 'Visual energy', 'Allowed capabilities', 'Forbidden capabilities', 'Companions', 'Network', 'Assets', 'Data',
  'Parallel work', 'Preview deploy', 'Production deploy', 'Stop conditions', 'Report', 'Approved'];
const PRODUCTION_FIELDS = ['Backup', 'Rollback'];
const OPTIONAL_AUTONOMOUS = ['Repair loop limit', 'Parallel work', 'Network'];
// What an optional line means when it is left out; writing it with this value does not change the fingerprint.
const DEFAULTS = { 'Repair loop limit': '3', 'Parallel work': 'not allowed', Network: 'none' };
// Lines that only an autonomous run reads. In guided mode Claude asks instead, so a filled one is stale.
const AUTONOMOUS_ONLY = ['Companions', 'Network', 'Data', 'Parallel work', 'Backup', 'Rollback'];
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
  LABELLED_SECRET,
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

// "- Label: value" lines of the Execution section. Everything else that is not blank (a line with an unknown
// label, a second line for the same field, free text) is returned in "extra", so the checks can report it and
// the fingerprint covers it: a permission written outside the known fields is never invisible.
export function parseContract(sec) {
  const fields = new Map();
  const unknown = [];
  const dupes = [];
  const text = [];
  const extra = [];
  const known = [...FIELDS, ...PRODUCTION_FIELDS];
  for (const l of sec.lines) {
    if (!l.text.trim()) continue;
    const m = l.text.match(/^\s*[-*]\s*\**([A-Za-z][A-Za-z ]*?)\**\s*:\s*(.*)$/);
    const label = m && known.find((f) => f.toLowerCase() === m[1].trim().toLowerCase());
    if (!m) { text.push({ text: l.text.trim(), n: l.n }); extra.push(l.text); continue; }
    if (!label) { unknown.push({ label: m[1].trim(), n: l.n }); extra.push(l.text); continue; }
    if (fields.has(label)) { dupes.push({ label, n: l.n }); extra.push(l.text); } else fields.set(label, { value: clean(m[2]), n: l.n });
  }
  return { fields, unknown, dupes, text, extra };
}

const SPLIT = /[,;/]|\band\b|\bor\b|\bdan\b|\batau\b/;
const capabilityName = (item) => { const k = item.toLowerCase().replace(/\s+/g, '-'); return CAPABILITIES[k] ? k : ALIASES[k]; };

// The value a permission keyword is compared with: no Markdown, no final period, one space, lower case.
const bare = (v) => clean(v).replace(/[.!]+$/, '').replace(/\s+/g, ' ').trim().toLowerCase();
// A short hash of the contract in a fixed order, without Approved, so a changed target, budget, or permission
// changes it while re-approving the same contract does not. Case, spacing, a final period, and an optional line
// written with its default value do not count as changes; an unknown line or free text in the section does.
export function contractFingerprint(fields, extra = []) {
  const lines = [...FIELDS, ...PRODUCTION_FIELDS].filter((f) => f !== 'Approved').map((f) => {
    const v = fields.has(f) && !isEmpty(fields.get(f).value) ? bare(fields.get(f).value) : (DEFAULTS[f] ?? '');
    return v ? `${f.toLowerCase()}: ${v}` : null;
  }).filter(Boolean);
  for (const x of extra) lines.push(`extra: ${bare(x.replace(/^\s*[-*]\s*/, ''))}`);
  return createHash('sha256').update(lines.join('\n')).digest('hex').slice(0, 12);
}

// The Companions line, read whole (#56): "none", "installed only", "installed only: <names>", or
// "may install: <entry>; <entry>", where every entry gives the provenance the user approves:
//   <name> from <source> at <version>, license <id>, hooks <none or names>, mcp <none or names>
// An install permission without a source, a pinned version, and a license would let any copy of a plugin, at
// any later version, be installed under the user's approval; hooks and MCP servers act outside the workflow.
const COMPANION_NAME = /^[a-z0-9][a-z0-9._-]*(?::[a-z0-9][a-z0-9._-]*)?$/i;
const INSTALL_NAME = /^[a-z0-9][a-z0-9._-]*(?:@[a-z0-9][a-z0-9._-]*)?$/i;
const INSTALL_ENTRY = /^(\S+)\s+from\s+(\S+)\s+at\s+(\S+)\s*,\s*license\s+(\S+)\s*,\s*hooks\s+(\S+)\s*,\s*mcp\s+(\S+)$/i;
const SOURCE = /^(?:claude-plugins-official|github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+|https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+\/\S+)$/i;
const PINNED = /^(?:v?\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?|[0-9a-f]{7,40})$/;
const LICENSE = /^[A-Za-z0-9][A-Za-z0-9.+-]*$/;
const NO_LICENSE = /^(unknown|none|n\/a|unlicensed|tbd|todo|-)$/i;
const SURFACE = /^(?:none|[A-Za-z0-9_.:-]+(?:\/[A-Za-z0-9_.:-]+)*)$/;
const ENTRY_FORM = '<name> from <source> at <version>, license <id>, hooks <none or names>, mcp <none or names>';
export function companions(value) {
  const problems = [];
  const warnings = [];
  const entries = [];
  const v = clean(value).replace(/[.!]+$/, '').trim();
  const lower = v.toLowerCase().replace(/\s+/g, ' ');
  if (lower === 'none' || lower === 'installed only') return { kind: lower, entries, names: [], problems, warnings };
  const named = /^installed only\s*:\s*(.*)$/i.exec(v);
  if (named) {
    const names = named[1].split(',').map((x) => x.trim()).filter(Boolean);
    if (!names.length) problems.push({ message: '"installed only:" names no companion', fix: 'write "installed only" for any installed companion, or name them, for example installed only: frontend-design:frontend-design' });
    for (const n of names) if (!COMPANION_NAME.test(n)) problems.push({ message: `"${n}" is not a companion name`, fix: 'name companions as <plugin> or <plugin>:<skill>, separated by commas (references/companions.md)' });
    return { kind: 'installed only', entries, names, problems, warnings };
  }
  const install = /^may install\s*:?\s*(.*)$/i.exec(v);
  if (!install) {
    const lead = /^(none|installed only)\b/i.exec(v)?.[1];
    problems.push(lead
      ? { message: `"Companions" says ${lead.toLowerCase()} but has more after it ("${v}")`, fix: 'write the keyword alone, or "may install: <entries>" when the user allows installs; never both' }
      : { message: `companion permission "${v}" is not clear`, fix: 'write none, installed only, installed only: <names>, or may install: <entries>' });
    return { kind: null, entries, names: [], problems, warnings };
  }
  const parts = install[1].split(';').map((x) => x.trim()).filter(Boolean);
  if (!parts.length) problems.push({ message: '"may install" names no companion', fix: `list each companion the user allows as "${ENTRY_FORM}"` });
  for (const part of parts) {
    const m = INSTALL_ENTRY.exec(part);
    if (!m) {
      const missing = [[/\sfrom\s/i, 'a source'], [/\sat\s/i, 'a pinned version'], [/\blicense\s/i, 'a license'], [/\bhooks\s/i, 'its hooks'], [/\bmcp\s/i, 'its MCP servers']]
        .filter(([re]) => !re.test(` ${part} `)).map(([, label]) => label);
      problems.push({ message: `"may install" entry "${part}" ${missing.length ? `does not give ${missing.join(', ')}` : 'is not in the entry form'}`, fix: `write it as "${ENTRY_FORM}", for example "rive@rive from github.com/rive-app/skills at 0.2.0, license MIT, hooks none, mcp none"` });
      continue;
    }
    const [, name, source, version, license, hooks, mcp] = m;
    const entry = { name, source, version, license, hooks: hooks.toLowerCase() === 'none' ? [] : hooks.split('/'), mcp: mcp.toLowerCase() === 'none' ? [] : mcp.split('/') };
    entries.push(entry);
    if (!INSTALL_NAME.test(name)) problems.push({ message: `"${name}" is not a plugin name`, fix: 'write the plugin as <plugin> or <plugin>@<marketplace>' });
    if (/inspo/i.test(name) || /nutlope\/inspo/i.test(source)) problems.push({ message: `"${name}" is Inspo's MCP server or installer, which web-creator never installs`, fix: 'remove the entry; Inspo is used through its vendored index (references/inspo.md, "Inspo\'s own MCP server")' });
    if (!SOURCE.test(source)) problems.push({ message: `the source "${source}" of ${name} is not an official marketplace or a repository`, fix: 'write claude-plugins-official, github.com/<owner>/<repo> of the publisher (not a fork or a copy), or an https URL of the publisher\'s repository' });
    if (!PINNED.test(version)) problems.push({ message: `the version "${version}" of ${name} is not pinned`, fix: 'write an exact version such as 0.2.0 or a commit sha; never latest, a branch, or a range' });
    if (!LICENSE.test(license) || NO_LICENSE.test(license)) problems.push({ message: `${name} has no known license ("${license}")`, fix: 'write the license from the companion\'s repository, for example MIT; a companion without a license is not installed' });
    for (const [label, surface] of [['hooks', hooks], ['mcp', mcp]]) {
      if (!SURFACE.test(surface)) problems.push({ message: `the ${label} of ${name} are not "none" or a list of names ("${surface}")`, fix: `write ${label} none, or the names separated by "/"` });
    }
    if (entry.hooks.length) warnings.push({ message: `${name} brings hooks (${entry.hooks.join(', ')}) that run on their own`, fix: 'they never override web-creator\'s gates ("Other plugins\' hooks" in references/companions.md); make sure the user approved them by name' });
    if (entry.mcp.length) warnings.push({ message: `${name} brings MCP servers (${entry.mcp.join(', ')})`, fix: 'an MCP server that can change things is connected to development or a sandbox only (references/companions.md, rule 5)' });
  }
  return { kind: 'may install', entries, names: entries.map((e) => e.name), problems, warnings };
}

// The contract's mode and the hosts its Network line allows, for the record checks that tie a fetch to its
// permission (#58): a fetched design.md and a seen reference screenshot name what allowed them.
export function networkHosts(value) {
  const list = /^fetch\s*:\s*(.*)$/i.exec(clean(value))?.[1];
  if (!list) return [];
  return list.split(';').map((p) => p.trim().match(/^([a-z0-9.-]+\.[a-z]{2,})(?:\/\S*)?\s+for\s+\S/i)?.[1]?.toLowerCase()).filter(Boolean);
}
export function contractPermissions(briefText) {
  const sec = findSection(sections(briefText), 'Execution');
  if (!sec) return { mode: 'guided', hosts: [] };
  const { fields } = parseContract(sec);
  const m = clean(fields.get('Mode')?.value).toLowerCase().match(/^[a-z-]+/)?.[0];
  return { mode: MODES.includes(m) ? m : 'guided', hosts: networkHosts(fields.get('Network')?.value ?? '') };
}

// What a record says allowed a fetch ("allowed by the Network line", or "allowed by the user's yes on <date>"),
// checked against the contract: guided mode asks the user, an autonomous run uses only its Network line, and that
// line must name the host (or, with any: true, at least one of the hosts). Returns problems as { message, fix }.
export function fetchPermission(allowedBy, hosts, perms, { any = false } = {}) {
  const text = clean(allowedBy).replace(/^allowed by\s+/i, '');
  const yes = /^the user'?s yes on (\d{4}-\d{2}-\d{2})\b/i.exec(text);
  const problems = [];
  if (perms.mode === 'guided') {
    if (!yes || !leadingDate(yes[1])) problems.push({ message: `the fetch does not say it was allowed by the user's yes ("${text || 'nothing'}")`, fix: 'write "allowed by the user\'s yes on <YYYY-MM-DD>": in guided mode Claude asks once before the first fetch (references/stylekit.md, "Fetching design.md and the contract lines")' });
  } else if (!/^(the )?network line\b/i.test(text)) {
    problems.push({ message: `in ${perms.mode} the fetch is allowed only by the contract's Network line ("${text || 'nothing'}")`, fix: 'write "allowed by the Network line" after the line names the host, or record no fetch (index-only, or candidates unseen)' });
  } else {
    const missing = hosts.filter((h) => !perms.hosts.includes(h.toLowerCase()));
    if (any ? missing.length === hosts.length : missing.length) problems.push({ message: `the contract's Network line does not name ${any ? hosts.join(' or ') : missing.join(', ')}`, fix: 'a fetch from a host the Network line does not name was not allowed; record no fetch, or ask the user to widen the contract (a new approval)' });
  }
  return problems;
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

  const { fields, unknown, dupes, text, extra } = parseContract(sec);
  const fingerprint = contractFingerprint(fields, extra);
  const val = (f) => fields.get(f)?.value ?? '';
  const at = (f) => fields.get(f)?.n ?? sec.line;
  const filledIn = (f) => fields.has(f) && !isEmpty(val(f)) && !isPlaceholder(val(f));
  for (const d of dupes) add('ERROR', briefPath, d.n, `"${d.label}" appears twice in the contract`, 'keep one line per field');

  // Facts from the rest of the brief.
  const profile = findSection(briefSecs, 'Profile');
  const depth = profile?.lines.map((l) => l.text.match(/Depth\s*:\s*\**\s*(quick|standard|full)\b/i)?.[1]).find(Boolean)?.toLowerCase();
  const energyLine = findSection(briefSecs, 'Visual direction')?.lines.find((l) => /^\s*-\s*Energy\b[^:]*:/i.test(l.text));
  const energyValue = energyLine ? clean(energyLine.text.split(':').slice(1).join(':')) : '';
  const briefEnergy = !isPlaceholder(energyValue) ? energyValue.match(/^(calm|lively|cinematic)\b/i)?.[1]?.toLowerCase() : undefined;
  const ticked = new Set();
  // "- [x] Architecture: not needed" is written when the brief is approved, for a site without a backend: it
  // records a decision, not a stage that ran, so it does not start the run.
  let archNotNeeded = false;
  for (const l of findSection(briefSecs, 'Progress')?.lines ?? []) {
    const m = l.text.match(/^\s*-\s*\[(x|X)\]\s*(.+)$/);
    const stage = m && STAGES.find((s) => startsWithWord(m[2], s));
    if (stage) ticked.add(stage);
    if (stage === 'Architecture' && /not needed/i.test(m[2]) && !/\(or: not needed\)/i.test(m[2])) archNotNeeded = true;
  }
  const runLogPath = join(root, 'docs', 'run-log.md');
  const runLogExists = existsSync(runLogPath);

  // Mode
  const modeRaw = val('Mode');
  let mode = null;
  if (!fields.has('Mode') || isEmpty(modeRaw) || isPlaceholder(modeRaw)) {
    add('ERROR', briefPath, at('Mode'), 'the contract has no chosen Mode', 'write "- Mode: guided", "- Mode: autonomous-preview", or "- Mode: autonomous-production"');
  } else {
    // The whole value is one mode: "guided; autonomous-production" is not guided.
    const m = bare(modeRaw);
    if (!MODES.includes(m)) add('ERROR', briefPath, at('Mode'), `mode "${modeRaw}" is not known`, 'write exactly one of guided, autonomous-preview, or autonomous-production, with nothing after it');
    else mode = m;
  }
  const autonomous = mode === 'autonomous-preview' || mode === 'autonomous-production';
  const runStarted = runLogExists || STAGES.slice(1).some((s) => ticked.has(s) && !(s === 'Architecture' && archNotNeeded));

  // Lines the checks cannot read. In an autonomous run they are errors: a permission written under another
  // label, or as a sentence in the section, would otherwise be approved without ever being checked.
  const outside = autonomous ? 'ERROR' : 'WARN';
  for (const u of unknown) add(outside, briefPath, u.n, `unknown contract line "${u.label}"`, 'use the field names from references/autonomous-execution.md, in English; a permission the fields do not name is not granted, so ask the user instead');
  if (autonomous) for (const t of text) add('ERROR', briefPath, t.n, `the contract holds text outside its field lines ("${t.text.slice(0, 60)}")`, 'keep the Execution section to "- Field: value" lines; move notes to Assumptions, and put a permission only in its own field');

  if (mode === 'guided') {
    const prod = val('Production deploy');
    if (!isEmpty(prod) && !isPlaceholder(prod) && !['user only', 'not allowed'].includes(bare(prod))) add('ERROR', briefPath, at('Production deploy'), 'in guided mode the user runs the production deploy', 'write "- Production deploy: user only"');
    const prev = val('Preview deploy');
    if (/^allowed\b/i.test(prev)) add('WARN', briefPath, at('Preview deploy'), 'in guided mode the user runs /web-creator:deploy, so this line has no effect', 'leave it empty, or switch to autonomous-preview with the user\'s approval');
    // A permission left from an earlier autonomous contract (or a cloned one) is not read in guided mode:
    // Claude asks in the conversation instead. Say so, so nobody believes it still applies.
    for (const f of AUTONOMOUS_ONLY) {
      if (filledIn(f)) add('WARN', briefPath, at(f), `"${f}" is read only in an autonomous run, so this line has no effect in guided mode`, 'leave it empty; in guided mode Claude asks before using a companion, fetching, touching data, or working in parallel');
    }
    if (runLogExists) add('WARN', runLogPath, 1, 'docs/run-log.md exists but the contract mode is guided', 'set the mode the user approved, or keep the run log as notes only');
  }

  // Autonomous contract fields
  if (autonomous) {
    const required = [...FIELDS.filter((f) => f !== 'Mode' && !OPTIONAL_AUTONOMOUS.includes(f)), ...(mode === 'autonomous-production' ? PRODUCTION_FIELDS : [])];
    for (const f of required) {
      if (!fields.has(f)) add('ERROR', briefPath, sec.line, `the contract has no "${f}" line`, `add "- ${f}:" (references/autonomous-execution.md, The contract)`);
      else if (isEmpty(val(f)) || isPlaceholder(val(f))) add('ERROR', briefPath, at(f), `"${f}" is not filled in`, 'write the value the user approves; an autonomous run needs every limit written down');
    }
    // An optional line may be left out (it then means its default), but a line kept with the template's choices
    // ("none | fetch: <host> for <purpose>") was approved without a decision.
    for (const f of OPTIONAL_AUTONOMOUS) {
      if (fields.has(f) && isPlaceholder(val(f))) add('ERROR', briefPath, at(f), `"${f}" still holds the template's choices ("${val(f)}")`, `write the one value the user approves, or remove the line to use the default (${DEFAULTS[f]})`);
    }
    // The stop conditions start from the unified list; additions may only make the run stricter.
    if (filledIn('Stop conditions') && !/\bunified list\b/i.test(val('Stop conditions'))) {
      add('ERROR', briefPath, at('Stop conditions'), 'the stop conditions do not include the unified list', 'write "the unified list (web-creator), plus: <additions>"; a contract can add stops, never replace the list');
    }

    // Network: separate from Companions, so an install permission is never read as permission to fetch.
    const net = val('Network');
    if (fields.has('Network') && !isEmpty(net) && !isPlaceholder(net) && bare(net) !== 'none') {
      const fetches = /^fetch\s*:\s*(.*)$/i.exec(net)?.[1] ?? null;
      if (/^none\b/i.test(net)) add('ERROR', briefPath, at('Network'), `"Network" says none but has more after it ("${net}")`, 'write exactly "none", or list the fetches as "fetch: <host> for <purpose>"; never both');
      else if (fetches === null) add('ERROR', briefPath, at('Network'), `"Network" is "${net}"`, 'write "none", or "fetch: <host> for <purpose>"');
      else for (const part of fetches.split(';').map((x) => x.trim()).filter(Boolean)) {
        if (/^[a-z0-9.-]+\.[a-z]{2,}\s+(and|dan|,)\s+[a-z0-9.-]+\.[a-z]{2,}\b/i.test(part)) add('ERROR', briefPath, at('Network'), `"Network" entry "${part}" names two hosts in one entry`, 'give each host its own entry with its purpose, separated by ";", for example "fetch: inspomcp.dev for reference screen pages; <storage host> for reference screenshots"');
        else if (!/^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?\s+for\s+\S/i.test(part)) add('ERROR', briefPath, at('Network'), `"Network" entry "${part}" does not name a host and a purpose`, 'write each entry as "<host> for <purpose>", for example "stylekit.top for the chosen style\'s design.md"');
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

    // Permissions. Each keyword is the whole value: "none; may install: x", "none; production read-only", or
    // "not allowed; allowed: x" is not "none" or "not allowed" but two answers, and a reader may take the wider one.
    const trailing = (f, value) => add('ERROR', briefPath, at(f), `"${f}" has more after its keyword ("${value}")`, `write the keyword alone (${f === 'Data' ? 'none, sandbox only, or production read-only' : f === 'Parallel work' ? 'not allowed or allowed' : 'not allowed'}); details that widen it are not read, and details that narrow it go in the run log`);
    const comp = val('Companions');
    if (!isEmpty(comp) && !isPlaceholder(comp)) {
      const c = companions(comp);
      for (const p of c.problems) add('ERROR', briefPath, at('Companions'), p.message, p.fix);
      for (const w of c.warnings) add('WARN', briefPath, at('Companions'), w.message, w.fix);
    }
    const assets = val('Assets');
    if (!isEmpty(assets) && !isPlaceholder(assets)) {
      // One buying answer, at the end of the line; "buying: not allowed" with more after it is two answers.
      const answers = assets.match(/buying\s*:/gi)?.length ?? 0;
      const buying = clean(assets).replace(/[.!]+$/, '').match(/buying\s*:\s*(not allowed|allowed\b.*)$/i)?.[1]?.toLowerCase();
      const plain = buying && (buying.startsWith('allowed') || bare(buying) === 'not allowed');
      if (answers !== 1 || !plain) add('ERROR', briefPath, at('Assets'), answers > 1 ? 'the asset line answers "buying" more than once' : 'the asset line does not end by saying whether buying is allowed', 'end it with "buying: not allowed" or "buying: allowed within the cost budget", once');
      else if (buying.startsWith('allowed') && isZero(val('Cost budget'))) add('ERROR', briefPath, at('Assets'), 'buying is allowed but the cost budget is 0', 'set a cost budget, or write "buying: not allowed"');
    }
    const data = val('Data');
    if (!isEmpty(data) && !isPlaceholder(data)) {
      const d = bare(data);
      if (!['none', 'sandbox only', 'production read-only'].includes(d)) {
        if (/^(none|sandbox only|production read-only)\b/i.test(clean(data))) trailing('Data', data);
        else add('ERROR', briefPath, at('Data'), `data permission "${data}" is not clear`, 'write exactly none, sandbox only, or production read-only');
      } else if (d === 'production read-only' && depth === 'full') add('ERROR', briefPath, at('Data'), 'at depth full an autonomous run uses sandbox data only', 'write "sandbox only"; a step that truly needs production data gets the user\'s yes on its own');
      else if (d === 'production read-only') add('WARN', briefPath, at('Data'), 'the run may read production data', 'make sure the preview never shows it and nothing writes to it');
    }
    const par = val('Parallel work');
    if (fields.has('Parallel work') && !isEmpty(par) && !isPlaceholder(par) && !['not allowed', 'allowed'].includes(bare(par))) {
      if (/^(not allowed|allowed)\b/i.test(clean(par))) trailing('Parallel work', par);
      else add('ERROR', briefPath, at('Parallel work'), `parallel work "${par}" is not clear`, 'write allowed or not allowed');
    }

    // Deploys
    const prev = val('Preview deploy');
    const previewAllowed = /^allowed\b/i.test(prev);
    if (!isEmpty(prev) && !isPlaceholder(prev)) {
      if (previewAllowed && !/^allowed\s*:\s*\S{3,}/i.test(prev)) add('ERROR', briefPath, at('Preview deploy'), 'the preview deploy is allowed but names no target', 'write "allowed: <host and project>"');
      else if (previewAllowed && /--prod\b|--production\b/i.test(prev)) add('ERROR', briefPath, at('Preview deploy'), 'the preview target uses a production flag', 'a preview never uses --prod; production is the user\'s');
      else if (!previewAllowed && bare(prev) !== 'not allowed') {
        if (/^not allowed\b/i.test(prev)) trailing('Preview deploy', prev);
        else add('ERROR', briefPath, at('Preview deploy'), `preview deploy "${prev}" is not clear`, 'write "not allowed" or "allowed: <host and project>"');
      }
    }
    const prod = val('Production deploy');
    if (!isEmpty(prod) && !isPlaceholder(prod)) {
      const userOnly = ['user only', 'not allowed'].includes(bare(prod));
      if (mode === 'autonomous-preview' && !userOnly) add('ERROR', briefPath, at('Production deploy'), /^(user only|not allowed)\b/i.test(prod) ? `"Production deploy" has more after its keyword ("${prod}")` : 'an autonomous-preview contract never allows a production deploy', 'write "- Production deploy: user only", or switch to autonomous-production with the user\'s approval');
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
      // A later session's confirmation ("Approval in this session"): when written, it names a real date and the
      // fingerprint of the contract that was shown, which must still be this contract.
      const reLine = findSection(logSecs, 'Contract')?.lines.find((l) => /^\s*-\s*Reconfirmed\s*:/i.test(l.text));
      const reValue = clean(reLine?.text.replace(/^\s*-\s*Reconfirmed\s*:/i, ''));
      if (reLine && !isEmpty(reValue)) {
        const reFp = reValue.match(/\bfingerprint\s*:?\s*([0-9a-f]{12})\b/i)?.[1]?.toLowerCase();
        if (!leadingDate(reValue)) add('ERROR', runLogPath, reLine.n, 'the re-confirmation has no real date', 'write "- Reconfirmed: <YYYY-MM-DD and time>, fingerprint <value>" when the user confirms the contract in a later session');
        if (!reFp) add('ERROR', runLogPath, reLine.n, 'the re-confirmation does not name the fingerprint the user confirmed', `write the fingerprint the validator printed when the summary was shown, for example "fingerprint ${fingerprint}"`);
        else if (reFp !== fingerprint) add('ERROR', runLogPath, reLine.n, `the user re-confirmed another contract (fingerprint ${reFp}, the contract is now ${fingerprint})`, 'show the current contract to the user and ask again; a confirmation covers only the contract that was shown');
      }
      const preview = findSection(logSecs, 'Preview');
      // A preview before Review is ticked needs the user's accepted risk on record, as production does.
      const decisionsPath = join(root, 'docs', 'decisions.md');
      const acceptedRisk = existsSync(decisionsPath) && /^\s*-\s*Accepted risk\s*:\s*\S/im.test(readFileSync(decisionsPath, 'utf8'));
      let riskReported = false;
      for (const l of preview?.lines ?? []) {
        if (/--prod\b|--production\b/i.test(l.text)) add('ERROR', runLogPath, l.n, 'the Preview section records a production deploy command', 'a preview never uses --prod; a production deploy is recorded under ## Production, after the user asked for it');
        else if (/https?:\/\/\S+/.test(l.text) && !previewAllowed) add('WARN', runLogPath, l.n, 'a preview URL is recorded but the contract does not allow Claude to deploy a preview', 'check that the user deployed it, or ask for the contract to allow it');
        else if (/https?:\/\/\S+/.test(l.text) && autonomous && !ticked.has('Review') && !acceptedRisk && !riskReported) {
          riskReported = true;
          add('ERROR', runLogPath, l.n, 'a preview is recorded before Review is ticked, and docs/decisions.md has no accepted risk', 'deploy a preview after the review, or, when the user asked for it anyway at a critical-finding stop, add a docs/decisions.md entry with an "- Accepted risk:" line naming the open findings');
        }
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
