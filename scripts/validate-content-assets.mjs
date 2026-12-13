#!/usr/bin/env node
// Read-only check of a project's content and assets (docs/content-assets.md and, for a large registry,
// docs/content-assets.yaml), written by the content-and-assets skill: claims with their status and source,
// the asset registry with sources, licenses, permissions, text alternatives, fallbacks, and size budgets,
// and the asset IDs used by the experience plan, docs/motion.md, docs/figures.md, and docs/3d.md.
// Usage: node validate-content-assets.mjs [project-root] [--production] [--json]
// With --production the production gate is strict: pending, missing, and placeholder assets, claims that are
// not verified or user-approved, and TODO(content) or lorem ipsum in the project files are errors.
// Exit codes: 0 = no errors, 1 = errors found, 2 = nothing to check (the folder does not exist, or it has no
// docs/content-assets.md or .yaml and --production was not given), 3 = the check could not run (an unknown
// option, or input it could not read). Paths in the registry that leave the project are errors and are never read.
// Uses only the Node.js standard library (Node 18 or newer). Writes nothing and changes nothing; in a Git
// repository it runs `git ls-files`, which only reads. The YAML subset is the one in references/asset-registry.md.

import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseYaml, yamlBlocks } from './validate-experience-plan.mjs';
import { filled, filledText, isDate, cliArgs, runCli, projectPath, listProjectFiles, redact, SECRETS } from './lib/cli.mjs';

// Must match the tables in references/asset-registry.md and references/content-claims.md (a test checks this).
export const KINDS = ['photo', 'screenshot', 'illustration', 'icon', 'logo', 'video', 'audio', 'font', 'motion', 'anatomy', 'model-3d', 'document'];
export const PURPOSES = ['evidence', 'explanation', 'atmosphere', 'decoration', 'identity'];
export const SOURCES = ['user', 'custom', 'generated', 'licensed', 'open', 'third-party', 'placeholder'];
export const STATUSES = ['approved', 'pending', 'missing', 'rejected'];
export const CLAIM_KINDS = ['feature', 'number', 'price', 'terms', 'hours', 'area', 'contact', 'testimonial', 'client-logo', 'case-study', 'award', 'superlative', 'comparison', 'other'];
export const CLAIM_STATUSES = ['verified', 'user-approved', 'draft', 'missing', 'rejected'];
export const HEADINGS = ['Facts and claims', 'Voice', 'Page content plan', 'Asset registry', 'Visual readiness', 'Missing content', 'Production readiness'];
const VISUAL = ['photo', 'screenshot', 'illustration', 'icon', 'logo', 'motion', 'anatomy', 'model-3d'];
const INFORMATIVE = ['evidence', 'explanation', 'identity'];
const NOT_PROOF = ['licensed', 'open', 'generated'];
const NEED_DATE = ['number', 'price', 'superlative', 'comparison', 'award'];
const NEED_PERMISSION = ['testimonial', 'client-logo', 'case-study'];
const RISKY = ['number', 'price', 'terms', 'testimonial', 'client-logo', 'case-study', 'award', 'superlative', 'comparison'];
const TOP_KEYS = ['version', 'commercial_site', 'budgets_kb', 'assets', 'claims'];
const UNCLEAR = /^(unknown|unclear|tbd|todo|\?+|n\/?a|none|-)$/i;
const NON_COMMERCIAL = /\bNC\b|non-?commercial|personal use only|editorial use only/i;
const ID = /^[a-z0-9][a-z0-9-]*$/;
const PATHLIKE = /^[\w@./-]+\.[A-Za-z0-9]{2,5}$/;
const SKIP_DIRS = new Set(['.git', 'node_modules', '.next', '.nuxt', '.svelte-kit', '.astro', '.vercel', '.turbo', '.cache',
  'dist', 'build', 'out', 'coverage', 'vendor', 'target', '.venv', 'venv', '__pycache__']);
const BINARY = /\.(png|jpe?g|gif|webp|avif|ico|svgz|woff2?|ttf|otf|eot|mp4|webm|mp3|wav|pdf|zip|gz|glb|gltf|bin|hdr|ktx2|lock)$/i;
const ROOT_DOCS = new Set(['CLAUDE.md', 'README.md', 'AGENTS.md', 'CHANGELOG.md']);

const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const read = (p) => readFileSync(p, 'utf8');

// Fenced code blocks: a fence closes only with the same character and at least the same length.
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

export function readDepth(root) {
  const brief = join(root, 'docs', 'site-brief.md');
  if (!existsSync(brief)) return null;
  return read(brief).match(/^\s*-\s*Depth\s*:\s*\**\s*(quick|standard|full)\b/im)?.[1]?.toLowerCase() ?? null;
}

const projectFiles = (root) => listProjectFiles(root, SKIP_DIRS).files;

// Returns { found, claims, assets, findings }. Each finding is { level, file, line, message, fix } with file
// relative to the project root. gateLevel is the level of production-gate findings when production is false.
export function checkContentAssets(root, { production = false, gateLevel, today } = {}) {
  const gate = production ? 'ERROR' : (gateLevel ?? 'INFO');
  const day = today ?? new Date().toISOString().slice(0, 10);
  const findings = [];
  const relp = (p) => relative(root, p).split('\\').join('/') || '.';
  const add = (level, file, line, message, fix) => findings.push({ level, file: relp(file), line, message, fix });
  const NO_EXCEPTION = 'production uses approved assets and confirmed claims only; there is no exception for this';
  const PLACEHOLDER = 'provide it or take it off the page; a visible placeholder goes live only by the user\'s explicit decision, recorded in docs/decisions.md as "- Accepted placeholders: <its ID>"';

  // Placeholders the user decided to publish: "- Accepted placeholders: <IDs>" lines in docs/decisions.md.
  // Only "missing" and placeholder items can be accepted this way; drafts, unclear licenses, and lorem ipsum cannot.
  const accepted = new Set();
  const decisionsPath = join(root, 'docs', 'decisions.md');
  if (existsSync(decisionsPath)) {
    for (const l of readFileSync(decisionsPath, 'utf8').split(/\r?\n/)) {
      const m = l.match(/^\s*[-*]\s*\**Accepted placeholders?\**\s*:\s*(.+)$/i);
      if (m) for (const id of m[1].replace(/[*`"']/g, '').split(/[,;\s]+/)) if (/^[A-Za-z0-9][\w-]{3,}$/.test(id)) accepted.add(id);
    }
  }
  const ACCEPTED = 'the user decided to publish this placeholder (docs/decisions.md); replace it when the real content arrives';
  const placeholder = (id, file, line, message) => {
    if (production && accepted.has(String(id ?? ''))) add('WARN', file, line, `${message} (accepted placeholder)`, ACCEPTED);
    else add(gate, file, line, message, PLACEHOLDER);
  };

  const mdPath = join(root, 'docs', 'content-assets.md');
  const yamlPath = join(root, 'docs', 'content-assets.yaml');
  const found = existsSync(mdPath) || existsSync(yamlPath);
  const depth = readDepth(root);
  const sources = [];

  if (existsSync(mdPath)) {
    const text = read(mdPath);
    const inFence = fenceTracker();
    const headings = text.split(/\r?\n/).filter((t) => !inFence(t)).map((t) => t.match(/^##\s+(.*?)\s*$/)?.[1]).filter(Boolean).map((h) => h.toLowerCase());
    for (const h of HEADINGS) {
      if (!headings.some((x) => x.startsWith(h.toLowerCase()))) add('ERROR', mdPath, 1, `heading "## ${h}" is missing`, 'restore it from references/content-assets-template.md; the text under it may be in any language');
    }
    for (const blk of yamlBlocks(text)) sources.push({ file: mdPath, firstLine: blk.firstLine, ...parseYaml(blk.text, blk.firstLine) });
  }
  if (existsSync(yamlPath)) sources.push({ file: yamlPath, firstLine: 1, ...parseYaml(read(yamlPath), 1) });
  if (!found && production && (depth === 'standard' || depth === 'full')) {
    add('ERROR', join(root, 'docs', 'site-brief.md'), 1, `depth is ${depth} but docs/content-assets.md is missing`, 'run the content-and-assets skill before release');
  }

  // Collect claims, assets, and settings from every block.
  const assets = [];
  const claims = [];
  let commercial;
  const budgets = {};
  for (const src of sources) {
    const at = (path) => src.lines.get(path) ?? src.lines.get(path.split('.').slice(0, 2).join('.')) ?? src.firstLine;
    for (const e of src.errors) add('ERROR', src.file, e.n, e.message, 'keep to the YAML subset in references/asset-registry.md');
    const v = src.value;
    if (v === null) continue;
    if (!isMap(v)) { add('ERROR', src.file, src.firstLine, 'the yaml block is not a map of fields', 'start it with "claims:", or with "version: 1" and "assets:"'); continue; }
    for (const k of Object.keys(v)) if (!TOP_KEYS.includes(k)) add('WARN', src.file, at(k), `unknown field "${k}"`, `use ${TOP_KEYS.join(', ')}`);
    if (Object.hasOwn(v, 'version') && v.version !== 1) add('ERROR', src.file, at('version'), 'version must be 1', 'write "version: 1"');
    if (Object.hasOwn(v, 'commercial_site')) {
      if (typeof v.commercial_site !== 'boolean') add('ERROR', src.file, at('commercial_site'), 'commercial_site must be true or false', 'true when the site sells, advertises, or represents a business');
      else commercial = v.commercial_site;
    }
    if (Object.hasOwn(v, 'budgets_kb')) {
      if (!isMap(v.budgets_kb)) add('ERROR', src.file, at('budgets_kb'), 'budgets_kb must be a map of kind to KB', 'for example "photo: 150"');
      else for (const [k, n] of Object.entries(v.budgets_kb)) {
        if (!KINDS.includes(k)) add('WARN', src.file, at(`budgets_kb.${k}`), `budget for unknown kind "${k}"`, `use one of ${KINDS.join(', ')}`);
        if (typeof n !== 'number' || n <= 0) add('ERROR', src.file, at(`budgets_kb.${k}`), `budget for ${k} must be a positive number of KB`, 'write a number, for example 150');
        else budgets[k] = n;
      }
    }
    for (const key of ['assets', 'claims']) {
      if (!Object.hasOwn(v, key)) continue;
      if (!Array.isArray(v[key])) { add('ERROR', src.file, at(key), `${key} must be a list`, 'write one "- id: ..." entry per item'); continue; }
      const into = key === 'assets' ? assets : claims;
      v[key].forEach((e, i) => into.push({ e, file: src.file, at: (k) => at(k ? `${key}.${i}.${k}` : `${key}.${i}`), line: at(`${key}.${i}`) }));
    }
  }
  if (found) {
    const anyFile = existsSync(mdPath) ? mdPath : yamlPath;
    if (!sources.some((s) => isMap(s.value) && Object.hasOwn(s.value, 'claims'))) add('ERROR', anyFile, 1, 'no claims block', 'add a yaml block with "claims:" under ## Facts and claims (references/content-claims.md)');
    if (!sources.some((s) => isMap(s.value) && Object.hasOwn(s.value, 'assets'))) add('ERROR', anyFile, 1, 'no asset registry', 'add a yaml block with "version: 1", "commercial_site", and "assets:" under ## Asset registry');
    else if (commercial === undefined) add('ERROR', anyFile, 1, 'commercial_site is missing from the registry', 'add "commercial_site: true" (the site sells, advertises, or represents a business) or false');
  }

  const pathCheck = (file, line, label, p, level) => {
    if (!filled(p) || /^https?:\/\//.test(String(p))) return;
    const { path, inside } = projectPath(root, String(p));
    if (!inside) add('ERROR', file, line, `${label} "${p}" is outside the project`, 'keep assets inside the project folder; the check never reads files outside it');
    else if (!existsSync(path)) add(level, file, line, `${label} "${p}" does not exist`, 'fix the path from the project root, or set the status to missing');
  };

  // Assets
  const ids = new Map();
  for (const { e, file, at, line } of assets) {
    if (!isMap(e)) { add('ERROR', file, line, 'each asset must be a map', 'give id, kind, file, purpose, source, license, and status'); continue; }
    const id = e.id;
    const name = filled(id) ? `asset "${id}"` : `the asset at line ${line}`;
    if (!filled(id)) add('ERROR', file, line, 'an asset has no id', 'add a stable id in lowercase letters, digits, and hyphens');
    else if (!ID.test(String(id))) add('ERROR', file, at('id'), `asset id "${id}" is not lowercase letters, digits, and hyphens`, 'rename it before other documents refer to it');
    else if (ids.has(id)) add('ERROR', file, at('id'), `asset id "${id}" is used twice (also at ${relp(ids.get(id).file)}:${ids.get(id).line})`, 'give each asset its own id');
    else ids.set(id, { e, file, line });
    for (const [k, list] of [['kind', KINDS], ['purpose', PURPOSES], ['source', SOURCES], ['status', STATUSES]]) {
      if (!filled(e[k])) add('ERROR', file, line, `${name} has no ${k}`, `use one of ${list.join(', ')}`);
      else if (!list.includes(e[k])) add('ERROR', file, at(k), `${name} has unknown ${k} "${e[k]}"`, `use one of ${list.join(', ')}`);
    }
    const status = e.status;
    const approved = status === 'approved';
    const soon = approved ? 'ERROR' : 'WARN';
    if (filled(e.review_by) && !isDate(e.review_by)) add('ERROR', file, at('review_by'), `${name}: review_by "${e.review_by}" is not a real date`, 'write YYYY-MM-DD');
    if (filled(e.review_by) && isDate(e.review_by) && String(e.review_by) < day) add('WARN', file, at('review_by'), `${name} was due for review on ${e.review_by}`, 'check its license and whether it is still right, then move the date');
    if (status === 'rejected') { if (!filled(e.notes)) add('WARN', file, line, `${name} is rejected without a reason`, 'write the reason in notes'); continue; }
    if (status === 'missing') { placeholder(e.id, file, line, `${name} is missing${filled(e.notes) ? `: ${String(e.notes).slice(0, 80)}` : ''}`); continue; }

    if (!filled(e.file)) add('ERROR', file, line, `${name} has no file`, 'give the path from the project root or an https URL, or set status: missing');
    else pathCheck(file, at('file'), `${name}: file`, e.file, soon);

    const restrictions = Array.isArray(e.restrictions) ? e.restrictions.join(' ') : String(e.restrictions ?? '');
    if (e.source === 'placeholder') {
      if (approved) add('ERROR', file, at('status'), `${name} is a placeholder and cannot be approved`, 'replace it with the real asset, or set status: pending');
      placeholder(e.id, file, line, `${name} is a placeholder`);
    } else {
      const unclear = !filled(e.license) || UNCLEAR.test(String(e.license).trim());
      if (unclear && approved) add('ERROR', file, at('license'), `${name} is approved but has no clear license`, 'record the license, or set status: pending and use a fallback with a clear license');
      else if (unclear) add(gate, file, line, `${name} has no clear license yet`, `record the license or replace the asset; ${NO_EXCEPTION}`);
      if (commercial === true && NON_COMMERCIAL.test(`${e.license ?? ''} ${restrictions}`)) add('ERROR', file, at('license'), `${name} has a non-commercial license on a commercial site`, 'replace it with an asset whose license allows commercial web use');
    }
    if (e.attribution_required === true && !filledText(e.attribution_text)) add('ERROR', file, at('attribution_required'), `${name} requires attribution but has no attribution_text`, 'write the exact credit line and where it is shown');
    if (e.purpose === 'evidence' && NOT_PROOF.includes(e.source)) add('ERROR', file, at('purpose'), `${name} is ${e.source} but used as evidence`, 'use the user\'s own or custom material as proof, or change the purpose and the copy so nothing implies proof');
    if (e.source === 'third-party' && !filledText(e.permission)) add(approved ? 'ERROR' : gate, file, line, `${name} belongs to someone else and has no permission recorded`, 'write where the owner\'s permission is kept, with its date');
    if (e.shows_people === true && !filledText(e.permission)) add(approved ? 'ERROR' : gate, file, line, `${name} shows people and has no permission recorded`, 'write where their consent is kept, with its date');
    if (e.source === 'generated') {
      if (!filled(e.creator)) add('ERROR', file, line, `${name} is generated but has no creator`, 'write the tool and its version in creator');
      if (approved && !filledText(e.similarity_check)) add('ERROR', file, line, `${name} is generated and approved without a similarity_check`, 'check it for likeness to real people, other brands, and other people\'s work, and write the result');
    }
    if (VISUAL.includes(e.kind) && INFORMATIVE.includes(e.purpose) && !filledText(e.alt)) add(soon, file, line, `${name} is informative but has no alt text`, 'write what the visitor needs to know from it');
    if (VISUAL.includes(e.kind) && e.purpose === 'decoration' && filled(e.alt)) add('WARN', file, at('alt'), `${name} is decorative but has alt text`, 'decorative images take alt: ""');

    const need = (k, why) => { if (!filled(e[k])) add(soon, file, line, `${name} (${e.kind}) has no ${k}`, why); };
    const informative = INFORMATIVE.includes(e.purpose);
    if (e.kind === 'video') {
      need('poster', 'add the poster image shown before and instead of the video');
      pathCheck(file, at('poster'), `${name}: poster`, e.poster, soon);
      if (informative) {
        need('captions', 'add captions for the speech in the video');
        need('transcript', 'add a transcript, or say where the text version is on the page');
      }
      for (const k of ['captions', 'transcript']) if (PATHLIKE.test(String(e[k] ?? ''))) pathCheck(file, at(k), `${name}: ${k}`, e[k], soon);
      if (e.autoplay === true && e.muted !== true) add('ERROR', file, at('autoplay'), `${name} autoplays with sound`, 'autoplay only muted, short, and without information the visitor needs');
    }
    if (e.kind === 'audio') {
      if (e.autoplay === true) add('ERROR', file, at('autoplay'), `${name} plays on its own`, 'music and sound never start on their own');
      if (informative) need('transcript', 'add a transcript');
    }
    if (e.kind === 'font') {
      if (e.web_license !== true) add(approved ? 'ERROR' : gate, file, line, `${name} has no web license recorded`, 'confirm the license covers web use (web_license: true); a desktop license is not enough');
      for (const k of ['subset', 'weights']) if (!filled(e[k])) add('WARN', file, line, `${name} has no ${k}`, 'record it so the font stays small (references/media-readiness.md)');
    }
    if (e.kind === 'motion') { need('static_state', 'describe what the visitor sees without motion'); need('reduced_motion', 'describe what shows with reduced motion'); }
    if (e.kind === 'anatomy') {
      need('figure_contract', 'name where the figure contract is written (docs/motion.md or docs/figures.md)');
      need('fallback', 'describe the poster or SVG fallback');
      if (!['Figure', 'Hero', 'Epic'].includes(e.tier)) add(soon, file, line, `${name} needs tier: Figure, Hero, or Epic`, 'add the tier from references/anatomy.md');
    }
    if (e.kind === 'model-3d') {
      need('poster', 'add the poster image shown first and when WebGL fails');
      pathCheck(file, at('poster'), `${name}: poster`, e.poster, soon);
      need('fallback', 'describe the photo or poster fallback');
    }
    if (e.kind === 'document') for (const k of ['version', 'date', 'owner']) need(k, 'record it so the linked file is known to be the latest');

    if (filled(e.file) && !/^https?:\/\//.test(String(e.file))) {
      const { path: p, inside } = projectPath(root, String(e.file));
      const budget = typeof e.budget_kb === 'number' ? e.budget_kb : budgets[e.kind];
      if (budget && inside && existsSync(p) && statSync(p).isFile()) {
        const kb = statSync(p).size / 1024;
        if (kb > budget && !filled(e.budget_exception)) add('ERROR', file, at('file'), `${name} is ${Math.ceil(kb)} KB, over its ${budget} KB budget`, 'optimize it, or record budget_exception with the reason and the user\'s approval');
      }
    }
    if (status === 'pending') add(gate, file, line, `${name} is still pending${filled(e.notes) ? `: ${String(e.notes).slice(0, 80)}` : ''}`, `clear its license, permission, or final file, or take it off the page; ${NO_EXCEPTION}`);
  }

  // Claims
  const cids = new Map();
  for (const { e, file, at, line } of claims) {
    if (!isMap(e)) { add('ERROR', file, line, 'each claim must be a map', 'give id, kind, text, status, source, and pages'); continue; }
    const id = e.id;
    const name = filled(id) ? `claim "${id}"` : `the claim at line ${line}`;
    if (!filled(id)) add('ERROR', file, line, 'a claim has no id', 'add an id in lowercase letters, digits, and hyphens');
    else if (!ID.test(String(id))) add('ERROR', file, at('id'), `claim id "${id}" is not lowercase letters, digits, and hyphens`, 'rename it');
    else if (cids.has(id)) add('ERROR', file, at('id'), `claim id "${id}" is used twice (also at ${relp(cids.get(id).file)}:${cids.get(id).line})`, 'give each claim its own id');
    else cids.set(id, { file, line });
    for (const [k, list] of [['kind', CLAIM_KINDS], ['status', CLAIM_STATUSES]]) {
      if (!filled(e[k])) add('ERROR', file, line, `${name} has no ${k}`, `use one of ${list.join(', ')}`);
      else if (!list.includes(e[k])) add('ERROR', file, at(k), `${name} has unknown ${k} "${e[k]}"`, `use one of ${list.join(', ')}`);
    }
    if (!filledText(e.text)) add('ERROR', file, line, `${name} has no text`, 'write the claim as it appears on the page');
    if (filled(e.review_by) && !isDate(e.review_by)) add('ERROR', file, at('review_by'), `${name}: review_by "${e.review_by}" is not a real date`, 'write YYYY-MM-DD');
    if (filled(e.review_by) && isDate(e.review_by) && String(e.review_by) < day) add('WARN', file, at('review_by'), `${name} was due for review on ${e.review_by}`, 'check it is still true, then move the date');
    const pages = Array.isArray(e.pages) ? e.pages.filter(filled) : [];
    if (e.status === 'rejected') {
      if (pages.length) add('WARN', file, at('pages'), `${name} is rejected but still lists pages`, 'remove it from the pages, or change its status');
      if (!filled(e.notes)) add('WARN', file, line, `${name} is rejected without a reason`, 'write the reason in notes');
      continue;
    }
    if (!pages.length) add('ERROR', file, line, `${name} has no pages`, 'list the pages or sections that show it');
    if (e.status === 'verified' || e.status === 'user-approved') {
      if (!filledText(e.source)) add('ERROR', file, line, `${name} is ${e.status} but has no source`, 'write where the proof is, or "the user, <how and when>"');
      if (NEED_DATE.includes(e.kind) && !filled(e.date)) add('ERROR', file, line, `${name} (${e.kind}) has no date`, 'write the date of its source');
      if (NEED_PERMISSION.includes(e.kind) && !filledText(e.permission)) add('ERROR', file, line, `${name} (${e.kind}) has no permission recorded`, 'write where the permission is kept, with its date');
      if (depth === 'full' && RISKY.includes(e.kind) && !filled(e.approved_by)) add(gate, file, line, `${name} (${e.kind}) has no approved_by at depth full`, `ask the user to approve publishing it and write who and when; ${NO_EXCEPTION}`);
    }
    if (e.status === 'draft') add(gate, file, line, `${name} is a draft`, `confirm it with the user or a source, narrow it, or take it off the page; ${NO_EXCEPTION}`);
    if (e.status === 'missing') placeholder(e.id, file, line, `${name} is missing`);
  }

  // Asset IDs used by other documents
  const checkRef = (ref, file, line, where) => {
    const a = ids.get(ref);
    if (!a) add('ERROR', file, line, `${where} uses asset "${ref}", which is not in the registry`, 'add it to the asset registry in docs/content-assets.md, or correct the ID');
    else if (a.e.status === 'rejected') add('ERROR', file, line, `${where} uses asset "${ref}", which is rejected`, 'choose another asset, or revise the plan');
  };
  if (found) {
    const planPath = join(root, 'docs', 'experience-plan.md');
    if (existsSync(planPath)) {
      for (const blk of yamlBlocks(read(planPath))) {
        const { value, lines } = parseYaml(blk.text, blk.firstLine);
        if (!isMap(value)) continue;
        const moments = [['primary_moment', value.primary_moment], ...(Array.isArray(value.supporting) ? value.supporting.map((m, i) => [`supporting.${i}`, m]) : [])];
        for (const [path, m] of moments) {
          if (!isMap(m)) continue;
          const refs = [...(filled(m.asset_id) ? [String(m.asset_id)] : []), ...(Array.isArray(m.asset_ids) ? m.asset_ids.filter(filled).map(String) : [])];
          const line = lines.get(`${path}.asset_ids`) ?? lines.get(`${path}.asset_id`) ?? lines.get(path) ?? blk.firstLine;
          for (const r of refs) checkRef(r, planPath, line, `the experience plan for "${value.page ?? '?'}" (${path})`);
        }
      }
    }
    for (const name of ['motion.md', 'figures.md']) {
      const p = join(root, 'docs', name);
      if (!existsSync(p)) continue;
      const inFence = fenceTracker();
      read(p).split(/\r?\n/).forEach((t, i) => {
        if (inFence(t)) return;
        const m = t.match(/^\s*-\s*(?:Assets|Asset IDs)\s*:(.*)$/i);
        if (!m) return;
        for (const c of m[1].matchAll(/`([^`]+)`/g)) if (ID.test(c[1])) checkRef(c[1], p, i + 1, `docs/${name}`);
      });
    }
    const p3d = join(root, 'docs', '3d.md');
    if (existsSync(p3d)) {
      let col = -1;
      read(p3d).split(/\r?\n/).forEach((t, i) => {
        if (!/^\s*\|/.test(t)) { col = -1; return; }
        const cells = t.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
        const h = cells.findIndex((c) => /^asset ids?$/i.test(c));
        if (h >= 0) { col = h; return; }
        if (col < 0 || /^[-:\s|]+$/.test(t.trim())) return;
        for (const tok of (cells[col] ?? '').replace(/`/g, '').split(/[,\s]+/)) if (ID.test(tok)) checkRef(tok, p3d, i + 1, 'docs/3d.md');
      });
    }
  }

  // Production: placeholders left in the project files
  if (production) {
    for (const f of projectFiles(root)) {
      const r = relp(f);
      if (r.startsWith('docs/') || ROOT_DOCS.has(r) || BINARY.test(f)) continue;
      const st = statSync(f);
      if (st.size > 1_000_000) continue;
      const buf = readFileSync(f);
      if (buf.subarray(0, 8000).includes(0)) continue;
      buf.toString('utf8').split(/\r?\n/).forEach((t, i) => {
        if (t.includes('TODO(content)')) {
          // A marker that names an accepted ID belongs to a placeholder the user decided to publish.
          const marker = redact(`TODO(content)${t.split('TODO(content)')[1]?.slice(0, 80) ?? ''}`.trim(), SECRETS);
          if ([...accepted].some((id) => t.includes(id))) add('WARN', f, i + 1, `${marker} (accepted placeholder)`, ACCEPTED);
          else add('ERROR', f, i + 1, marker, PLACEHOLDER);
        }
        if (/\blorem ipsum\b/i.test(t)) add('ERROR', f, i + 1, 'lorem ipsum', 'replace it with real content; lorem ipsum never goes to production');
      });
    }
  }
  return { found, depth, claims: claims.length, assets: assets.length, findings };
}

// ---------- CLI ----------

function main() {
  const { values, positionals } = cliArgs('validate-content-assets', process.argv.slice(2), { booleans: ['json', 'production'] });
  const asJson = values.json === true;
  const production = values.production === true;
  const root = resolve(positionals[0] ?? '.');
  if (!existsSync(root) || !statSync(root).isDirectory()) { console.error(`Not a folder: ${root}`); process.exit(2); }
  const r = checkContentAssets(root, { production });
  if (!r.found && !production) {
    console.error(`No content and assets document: ${join(root, 'docs', 'content-assets.md')} is missing. At depth quick the brief's "## Content and assets" section is used instead; run with --production to check the project files before release.`);
    process.exit(2);
  }
  const errors = r.findings.filter((f) => f.level === 'ERROR').length;
  const warnings = r.findings.filter((f) => f.level === 'WARN').length;
  if (asJson) console.log(JSON.stringify({ tool: 'validate-content-assets', root, production, depth: r.depth, claims: r.claims, assets: r.assets, errors, warnings, findings: r.findings }, null, 2));
  else {
    for (const f of r.findings) console.log(`${f.level} ${f.file}:${f.line}: ${f.message}${f.level === 'INFO' ? '' : `\n  fix: ${f.fix}`}`);
    console.log(`Summary: ${r.claims} claim(s), ${r.assets} asset(s), ${errors} error(s), ${warnings} warning(s)${production ? ', production gate' : ''}.`);
  }
  process.exit(errors ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) runCli('validate-content-assets', main);
