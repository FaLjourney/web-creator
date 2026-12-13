#!/usr/bin/env node
// Read-only check of a project's data migration plan (docs/data-migration.md, or its manifest in
// docs/data-migration.yaml), written by the data-migration skill: the headings, the entities with their
// identity and re-run key, status and quarantine rules, passwords and roles, money reconciliation, the counts
// that must add up, redirects, media in the asset registry, what each phase needs (dry run, verification,
// backups, cutover, rollback), open quarantine rows, and secrets or personal data written into the documents.
// It checks the plan and the recorded evidence; it cannot check the data itself.
// Usage: node validate-data-migration.mjs [project-root] [--json]
// Exit codes: 0 = no errors, 1 = errors found, 2 = nothing to check (no docs/data-migration.md or .yaml),
// 3 = could not run (unknown option, unreadable input).
// Uses only the Node.js standard library (Node 18 or newer). Writes nothing and changes nothing.
// The YAML subset is the one in references/migration-mapping.md ("Manifest format").

import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseYaml, yamlBlocks } from './validate-experience-plan.mjs';
import { filled, isMap, cliArgs, runCli, projectPath } from './lib/cli.mjs';

// Must match the tables in references/migration-mapping.md (a test checks this).
export const PHASES = ['planned', 'dry-run', 'cutover', 'done', 'rolled-back'];
export const KINDS = ['content', 'taxonomy', 'media', 'users', 'products', 'orders', 'payments', 'bookings', 'other'];
export const PASSWORDS = ['reset', 'magic-link', 'migrate-hash', 'none'];
export const HASHES = ['bcrypt', 'argon2', 'scrypt', 'pbkdf2'];
export const VERIFICATIONS = ['match', 'explained', 'unexplained', 'not-checked'];
export const QUARANTINE_STATUSES = ['open', 'migrated', 'dropped', 'left-behind'];
export const MISSING_RULES = ['quarantine', 'leave-empty'];
export const COUNT_KEYS = ['source', 'created', 'updated', 'unchanged', 'skipped', 'quarantined'];
export const HEADINGS = ['Source and target', 'Inventory', 'Mapping', 'Transform rules', 'Dry-run results', 'Quarantine', 'Cutover plan', 'Verification', 'Rollback', 'Result'];
const TOP_KEYS = ['version', 'phase', 'source', 'target', 'old_urls', 'redirects', 'entities', 'dry_run', 'backup', 'cutover', 'rollback', 'exports'];
const ENTITY_KEYS = ['id', 'kind', 'source', 'target', 'source_id', 'natural_key', 'upsert_on', 'statuses', 'unknown_status', 'missing', 'personal_data',
  'passwords', 'hash_algorithm', 'roles', 'money', 'currency', 'reconcile', 'timezone', 'asset_ids', 'counts', 'verification', 'notes'];
// Currencies stored with factor 1: IDR has no minor unit in practice, the others have none at all.
export const FACTOR_ONE = ['IDR', 'JPY', 'KRW', 'VND', 'CLP', 'PYG', 'UGX', 'ISK', 'XAF', 'XOF'];
const TIMES_100 = /(?:times|×|\bx|\*)\s*100\b|\b100\s*(?:times|×|x\b)|\bcents?\b|\bsen\b/i;
const REDIRECT_CODES = [301, 302, 307, 308, 404, 410];
const ID = /^[a-z0-9][a-z0-9-]*$/;
const SECRETS = [
  [/sk_live_[A-Za-z0-9]{10,}/, 'Stripe live secret key'],
  [/rk_live_[A-Za-z0-9]{10,}/, 'Stripe live restricted key'],
  [/whsec_[A-Za-z0-9]{16,}/, 'Stripe webhook signing secret'],
  [/xnd_production_[A-Za-z0-9]{10,}/, 'Xendit production key'],
  [/sb_secret_[A-Za-z0-9_-]{10,}/, 'Supabase secret key'],
  [/-----BEGIN (?:RSA |EC |OPENSSH |DSA |)PRIVATE KEY-----/, 'private key'],
  [/AKIA[0-9A-Z]{16}/, 'AWS access key ID'],
  [/gh[pousr]_[A-Za-z0-9]{36,}/, 'GitHub token'],
  [/\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@'"`]+:[^\s@/'"`]+@[^\s/'"`]+/i, 'connection string with a password'],
];
const EMAIL = /\b[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g;
const EXAMPLE_DOMAIN = /(^|\.)(example\.(com|org|net)|test|invalid|localhost)$/i;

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

// "## " sections outside code fences: { title, line, lines: [{ text, n }] }.
function sections(text) {
  const out = [];
  let cur = null;
  const inFence = fenceTracker();
  text.split(/\r?\n/).forEach((t, i) => {
    const fenced = inFence(t);
    const h = !fenced && t.match(/^##\s+(.*?)\s*$/);
    if (h) { cur = { title: h[1], line: i + 1, lines: [] }; out.push(cur); } else if (cur) cur.lines.push({ text: t, n: i + 1, fenced });
  });
  return out;
}

function tableRows(sec) {
  const rows = sec.lines.filter((l) => !l.fenced && /^\s*\|/.test(l.text));
  if (rows.length < 2) return null;
  const cells = (t) => t.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  return { header: cells(rows[0].text).map((h) => h.toLowerCase()), rows: rows.slice(2).map((r) => ({ cells: cells(r.text), n: r.n })) };
}

// Minimal CSV reader for the redirect map: comma separated, double quotes around a field that holds a comma.
function csvRows(text) {
  return text.split(/\r?\n/).map((line, i) => {
    const cells = [];
    let cur = '';
    let q = false;
    for (let k = 0; k < line.length; k++) {
      const c = line[k];
      if (q) { if (c === '"' && line[k + 1] === '"') { cur += '"'; k++; } else if (c === '"') q = false; else cur += c; }
      else if (c === '"') q = true;
      else if (c === ',') { cells.push(cur.trim()); cur = ''; }
      else cur += c;
    }
    cells.push(cur.trim());
    return { cells, n: i + 1, blank: line.trim() === '' };
  }).filter((r) => !r.blank);
}

function registryIds(root) {
  const ids = new Map();
  const blocks = [];
  const md = join(root, 'docs', 'content-assets.md');
  const yml = join(root, 'docs', 'content-assets.yaml');
  if (existsSync(md)) for (const b of yamlBlocks(read(md))) blocks.push(parseYaml(b.text, b.firstLine).value);
  if (existsSync(yml)) blocks.push(parseYaml(read(yml), 1).value);
  if (!blocks.length) return null;
  for (const v of blocks) if (isMap(v) && Array.isArray(v.assets)) for (const a of v.assets) if (isMap(a) && filled(a.id)) ids.set(String(a.id), a.status);
  return ids;
}

// Returns { found, phase, entities, quarantineOpen, findings }. Each finding is { level, file, line, message, fix }.
export function checkDataMigration(root) {
  const findings = [];
  const relp = (p) => relative(root, p).split('\\').join('/') || '.';
  const add = (level, file, line, message, fix) => findings.push({ level, file: relp(file), line, message, fix });
  const mdPath = join(root, 'docs', 'data-migration.md');
  const yamlPath = join(root, 'docs', 'data-migration.yaml');
  const found = existsSync(mdPath) || existsSync(yamlPath);
  const out = { found, phase: null, entities: 0, quarantineOpen: 0, findings };
  if (!found) return out;

  // Headings and manifest blocks
  const manifests = [];
  let secs = [];
  if (existsSync(mdPath)) {
    const text = read(mdPath);
    secs = sections(text);
    const titles = secs.map((s) => s.title.toLowerCase());
    for (const h of HEADINGS) {
      if (!titles.some((t) => t.startsWith(h.toLowerCase()))) add('ERROR', mdPath, 1, `heading "## ${h}" is missing`, 'restore it from references/data-migration-template.md; the text under it may be in any language');
    }
    for (const b of yamlBlocks(text)) {
      const p = parseYaml(b.text, b.firstLine);
      if (isMap(p.value) && (Object.hasOwn(p.value, 'entities') || Object.hasOwn(p.value, 'version'))) manifests.push({ file: mdPath, ...p, firstLine: b.firstLine });
      else for (const e of p.errors) add('ERROR', mdPath, e.n, e.message, 'keep to the YAML subset in references/migration-mapping.md');
    }
  }
  if (existsSync(yamlPath)) manifests.push({ file: yamlPath, ...parseYaml(read(yamlPath), 1), firstLine: 1 });
  const anyFile = existsSync(mdPath) ? mdPath : yamlPath;
  if (!manifests.length) {
    add('ERROR', anyFile, 1, 'no manifest', 'add a yaml block with "version: 1", "phase", and "entities:" under ## Mapping (references/migration-mapping.md)');
    return out;
  }
  if (manifests.length > 1) add('ERROR', manifests[1].file, manifests[1].firstLine, 'more than one manifest', 'keep one manifest: in docs/data-migration.md under ## Mapping, or in docs/data-migration.yaml');
  const m = manifests[0];
  const file = m.file;
  for (const e of m.errors) add('ERROR', file, e.n, e.message, 'keep to the YAML subset in references/migration-mapping.md');
  const v = m.value;
  const at = (path) => m.lines.get(path) ?? m.lines.get(path.split('.').slice(0, 2).join('.')) ?? m.lines.get(path.split('.')[0]) ?? m.firstLine;
  if (!isMap(v)) {
    add('ERROR', file, m.firstLine, `the manifest is ${Array.isArray(v) ? 'a list' : v === null || v === undefined ? 'empty' : 'a single value'}, not a map`, 'start it with "version: 1", "phase", and "entities:" (references/migration-mapping.md)');
    return out;
  }

  for (const k of Object.keys(v)) if (!TOP_KEYS.includes(k)) add('WARN', file, at(k), `unknown field "${k}"`, `use ${TOP_KEYS.join(', ')}`);
  if (v.version !== 1) add('ERROR', file, at('version'), 'version must be 1', 'write "version: 1"');
  const phase = v.phase;
  out.phase = phase ?? null;
  if (!PHASES.includes(phase)) add('ERROR', file, at('phase'), `phase ${filled(phase) ? `"${phase}" is not known` : 'is missing'}`, `use one of ${PHASES.join(', ')}`);
  const step = PHASES.indexOf(phase === 'rolled-back' ? 'cutover' : phase);
  const from = (p) => step >= PHASES.indexOf(p);

  const needMap = (key, fields, why, level = 'ERROR') => {
    const val = v[key];
    if (!isMap(val)) { add(level, file, at(key), `${key} is missing`, why); return; }
    for (const f of fields) if (!filled(val[f])) add(level, file, at(`${key}.${f}`), `${key}.${f} is missing`, why);
  };
  needMap('source', ['system', 'export'], 'name the old system and where its export is kept (an ignored folder, never Git)');
  needMap('target', ['system'], 'name the new system');

  // Entities
  const entities = Array.isArray(v.entities) ? v.entities : [];
  if (!Array.isArray(v.entities) || !entities.length) add('ERROR', file, at('entities'), 'entities is missing or empty', 'list every entity that moves (references/migration-mapping.md)');
  out.entities = entities.length;
  const ids = new Set();
  let personal = false;
  let registry;
  entities.forEach((e, i) => {
    const eat = (k) => at(k ? `entities.${i}.${k}` : `entities.${i}`);
    if (!isMap(e)) { add('ERROR', file, eat(), 'each entity must be a map', 'give id, kind, source, target, source_id, upsert_on, statuses, and personal_data'); return; }
    const name = filled(e.id) ? `entity "${e.id}"` : `the entity at line ${eat()}`;
    for (const k of Object.keys(e)) if (!ENTITY_KEYS.includes(k)) add('WARN', file, eat(k), `${name} has unknown field "${k}"`, 'check the spelling against references/migration-mapping.md');
    if (!filled(e.id)) add('ERROR', file, eat(), 'an entity has no id', 'add an id in lowercase letters, digits, and hyphens');
    else if (!ID.test(String(e.id))) add('ERROR', file, eat('id'), `entity id "${e.id}" is not lowercase letters, digits, and hyphens`, 'rename it');
    else if (ids.has(e.id)) add('ERROR', file, eat('id'), `entity id "${e.id}" is used twice`, 'give each entity its own id');
    else ids.add(e.id);
    if (!KINDS.includes(e.kind)) add('ERROR', file, eat('kind'), `${name} has ${filled(e.kind) ? `unknown kind "${e.kind}"` : 'no kind'}`, `use one of ${KINDS.join(', ')}`);
    for (const [k, why] of [['source', 'name the source table, endpoint, or file'], ['target', 'name the target table or collection'],
      ['source_id', 'name the source field kept on every target record, so re-runs, verification, and rollback can find it'],
      ['upsert_on', 'name the key a re-run matches on (usually the source ID), so a retry updates instead of duplicating']]) {
      if (!filled(e[k])) add('ERROR', file, eat(), `${name} has no ${k}`, why);
    }
    if (!Object.hasOwn(e, 'statuses')) add('ERROR', file, eat(), `${name} has no statuses`, 'map every source status one by one, or write "statuses: {}" when the entity has none');
    else if (!isMap(e.statuses)) add('ERROR', file, eat('statuses'), `${name}: statuses must be a map`, 'write "source_status: target_status" lines, or {}');
    else if (Object.keys(e.statuses).length) {
      if (e.unknown_status !== 'quarantine') add('ERROR', file, eat(Object.hasOwn(e, 'unknown_status') ? 'unknown_status' : 'statuses'), `${name} has no quarantine rule for unknown statuses`, 'write "unknown_status: quarantine"; a status the mapping does not name never moves silently');
      for (const [s, t] of Object.entries(e.statuses)) if (!filled(t)) add('ERROR', file, eat(`statuses.${s}`), `${name}: status "${s}" has no target`, 'write the target status, or skip');
    }
    if (Object.hasOwn(e, 'missing')) {
      if (!isMap(e.missing)) add('ERROR', file, eat('missing'), `${name}: missing must be a map of field to rule`, `use ${MISSING_RULES.join(' or ')}`);
      else for (const [f, r] of Object.entries(e.missing)) if (!MISSING_RULES.includes(r)) add('ERROR', file, eat(`missing.${f}`), `${name}: missing value rule "${r}" for ${f}`, `use ${MISSING_RULES.join(' or ')}; a missing value is never filled with a made-up default`);
    }
    if (typeof e.personal_data !== 'boolean') add('ERROR', file, eat(Object.hasOwn(e, 'personal_data') ? 'personal_data' : undefined), `${name} has no personal_data true or false`, 'say whether it holds personal data; it decides the privacy and export rules');
    if (e.personal_data === true) personal = true;

    if (e.kind === 'users') {
      if (e.personal_data === false) add('ERROR', file, eat('personal_data'), `${name} is users but personal_data is false`, 'user accounts are personal data');
      if (!filled(e.passwords)) add('ERROR', file, eat(), `${name} has no passwords rule`, `use ${PASSWORDS.join(', ')}; plaintext passwords are never moved`);
      else if (!PASSWORDS.includes(e.passwords)) add('ERROR', file, eat('passwords'), `${name}: passwords "${e.passwords}" is not allowed`, `use ${PASSWORDS.join(', ')}; plaintext passwords are never moved or logged`);
      if (e.passwords === 'migrate-hash' && !HASHES.includes(String(e.hash_algorithm ?? '').toLowerCase())) {
        add('ERROR', file, eat(Object.hasOwn(e, 'hash_algorithm') ? 'hash_algorithm' : 'passwords'), `${name}: hashes move only with a safe algorithm the target supports${filled(e.hash_algorithm) ? ` ("${e.hash_algorithm}" is not one)` : ''}`, `use ${HASHES.join(', ')}, or passwords: reset or magic-link`);
      }
      if (!isMap(e.roles)) add('ERROR', file, eat(), `${name} has no roles mapping`, 'map every source role to a target role or skip, one by one');
      else for (const [from, to] of Object.entries(e.roles)) {
        if (!filled(to)) add('ERROR', file, eat(`roles.${from}`), `${name}: role "${from}" has no target`, 'write the target role, or skip');
        else if (/admin/i.test(String(to))) add('WARN', file, eat(`roles.${from}`), `${name}: role "${from}" becomes "${to}"`, 'admin rights come from a mapping here; confirm each admin account with the user, or make admins again by hand');
      }
    } else if (Object.hasOwn(e, 'passwords') && e.passwords !== 'none') add('WARN', file, eat('passwords'), `${name} is not users but has a passwords rule`, 'move password rules to the users entity');
    if (['orders', 'payments'].includes(e.kind) && e.money !== true) add('ERROR', file, eat(Object.hasOwn(e, 'money') ? 'money' : undefined), `${name} is ${e.kind} but money is not true`, 'set money: true and write what is reconciled');
    if (e.money === true && !filled(e.reconcile)) add('ERROR', file, eat('money'), `${name} holds money but has no reconcile rule`, 'write what is compared, per record and in total; equal row counts are not enough');
    if (e.money === true) {
      const cur = filled(e.currency) ? String(e.currency).trim().toUpperCase() : null;
      const text = `${e.reconcile ?? ''} ${e.notes ?? ''}`;
      const factorOne = cur ? FACTOR_ONE.includes(cur) : /\b(?:IDR|rupiah|Rp)\b/i.test(text);
      if (!cur) add('WARN', file, eat('money'), `${name} holds money but names no currency`, 'write currency: <ISO code>, for example IDR or USD, so the minor-unit factor can be checked');
      else if (!/^[A-Z]{3}$/.test(cur)) add('ERROR', file, eat('currency'), `${name}: currency "${e.currency}" is not an ISO 4217 code`, 'write three letters, for example IDR or USD');
      if (factorOne && TIMES_100.test(String(e.reconcile ?? ''))) add('ERROR', file, eat('reconcile'), `${name}: the reconcile rule multiplies a ${cur ?? 'rupiah'} amount by 100`, `${cur ?? 'IDR'} is stored with factor 1 (450.000 rupiah is 450000); a factor of 100 makes every amount 100 times too large or every reconciliation fail. Convert for a provider that wants another unit in its adapter`);
    }
    if (e.kind === 'bookings' && !filled(e.timezone)) add('ERROR', file, eat(), `${name} is bookings but has no timezone`, 'write the IANA time zone of the source dates, for example Asia/Jakarta');
    if (e.kind === 'media') {
      if (!Array.isArray(e.asset_ids) || !e.asset_ids.length) add('WARN', file, eat(), `${name} lists no asset_ids`, 'register the important media in docs/content-assets.md and list their IDs here');
      else {
        registry ??= registryIds(root);
        if (!registry) add('WARN', file, eat('asset_ids'), `${name} lists asset IDs but the project has no asset registry`, 'register them in docs/content-assets.md (the content-and-assets skill)');
        else for (const a of e.asset_ids) {
          if (!registry.has(String(a))) add('ERROR', file, eat('asset_ids'), `${name} uses asset "${a}", which is not in the registry`, 'add it to the asset registry in docs/content-assets.md, or correct the ID');
          else if (registry.get(String(a)) === 'rejected') add('ERROR', file, eat('asset_ids'), `${name} uses asset "${a}", which is rejected`, 'leave it out of the migration, or review it in content-and-assets');
        }
      }
    }

    // Counts and verification by phase
    if (isMap(e.counts)) {
      const bad = COUNT_KEYS.filter((k) => typeof e.counts[k] !== 'number' || e.counts[k] < 0 || !Number.isInteger(e.counts[k]));
      if (bad.length) add('ERROR', file, eat('counts'), `${name}: counts need whole numbers for ${bad.join(', ')}`, 'write 0 when nothing ended that way');
      else {
        const sum = COUNT_KEYS.slice(1).reduce((s, k) => s + e.counts[k], 0);
        if (sum !== e.counts.source) add('ERROR', file, eat('counts'), `${name}: ${sum} records accounted for out of ${e.counts.source} in the source`, `every source record ends as created, updated, unchanged, skipped, or quarantined; find the ${Math.abs(e.counts.source - sum)} record(s) the run lost or counted twice`);
      }
    } else if (from('dry-run')) add('ERROR', file, eat(), `${name} has no counts in phase ${phase}`, 'write the counts of the last dry run (source, created, updated, unchanged, skipped, quarantined)');
    if (Object.hasOwn(e, 'verification')) {
      if (!VERIFICATIONS.includes(e.verification)) add('ERROR', file, eat('verification'), `${name}: verification "${e.verification}" is not known`, `use ${VERIFICATIONS.join(', ')}`);
      if (['explained', 'not-checked'].includes(e.verification) && !filled(e.notes)) add('ERROR', file, eat('verification'), `${name} is ${e.verification} without notes`, 'write the approved transform that explains the difference, or why it could not be checked');
      if (e.verification === 'unexplained') add(from('cutover') ? 'ERROR' : 'WARN', file, eat('verification'), `${name} has an unexplained difference`, 'find the cause before cutover; an unexplained difference blocks the switch');
      if (e.verification === 'not-checked' && from('cutover')) add('WARN', file, eat('verification'), `${name} was not checked`, 'check it, or have the user accept the risk in docs/decisions.md');
    } else if (from('cutover')) add('ERROR', file, eat(), `${name} has no verification in phase ${phase}`, `record the result of the checks in "Verification" (references/migration-cutover.md): ${VERIFICATIONS.join(', ')}`);
  });

  // Phase requirements
  if (from('dry-run')) needMap('dry_run', ['date', 'environment'], 'record when the dry run ran and on which copy or sandbox (never production)');
  if (from('cutover')) {
    needMap('backup', ['source', 'target', 'restore_tested'], 'back up both sides and restore into a copy before cutover (references/recovery.md, drill 2)');
    needMap('cutover', ['window', 'freeze', 'owner'], 'write the window, how the source is frozen, and who decides go and rollback');
    needMap('rollback', ['deadline', 'steps'], 'write the rollback deadline and the steps, including new data that arrived after cutover');
  }
  if (personal) needMap('exports', ['location', 'delete_by'], 'exports with personal data stay out of Git and are deleted on a date the user approved');

  // Redirects
  if (typeof v.old_urls !== 'boolean') add('ERROR', file, at(Object.hasOwn(v, 'old_urls') ? 'old_urls' : 'version'), 'old_urls must be true or false', 'say whether the old system had public URLs');
  if (v.old_urls === true) {
    let list = null;
    if (Array.isArray(v.redirects)) list = v.redirects.map((r, i) => ({ r, n: at(`redirects.${i}`), f: file }));
    else if (filled(v.redirects) && typeof v.redirects === 'string') {
      const { path: p, inside } = projectPath(root, v.redirects);
      if (!inside) add('ERROR', file, at('redirects'), `redirect map ${v.redirects} is outside the project`, 'keep the redirect map inside the project folder, for example docs/redirects.csv; a path outside it is never read');
      else if (!existsSync(p)) add('ERROR', file, at('redirects'), `redirect map ${v.redirects} does not exist`, 'write it with the header old,new,code, or list the redirects in the manifest');
      else {
        const rows = csvRows(read(p));
        const head = (rows.shift()?.cells ?? []).map((c) => c.toLowerCase());
        const col = (k) => head.indexOf(k);
        if (col('old') < 0 || col('code') < 0) add('ERROR', p, 1, 'the redirect map needs the header old,new,code', 'write "old,new,code" on the first line');
        else list = rows.map(({ cells, n }) => ({ r: { old: cells[col('old')], new: col('new') >= 0 ? cells[col('new')] : '', code: Number(cells[col('code')]) || cells[col('code')] }, n, f: p }));
      }
    } else add('ERROR', file, at(Object.hasOwn(v, 'redirects') ? 'redirects' : 'old_urls'), 'old_urls is true but there are no redirects', 'give every public old URL a target or a 410 or 404 decision');
    if (list) {
      if (!list.length) add('ERROR', file, at('redirects'), 'the redirect map is empty', 'give every public old URL a target or a 410 or 404 decision');
      const olds = new Map();
      for (const { r, n, f } of list) {
        if (!isMap(r) || !filled(r.old)) { add('ERROR', f, n, 'a redirect has no old URL', 'write old, new, and code'); continue; }
        const old = String(r.old);
        if (olds.has(old)) add('ERROR', f, n, `old URL ${old} appears twice`, 'keep one decision per old URL');
        olds.set(old, r);
        if (!REDIRECT_CODES.includes(r.code)) add('ERROR', f, n, `${old}: code ${filled(r.code) ? `"${r.code}" is not allowed` : 'is missing'}`, `use ${REDIRECT_CODES.join(', ')}`);
        else if ([404, 410].includes(r.code)) { if (filled(r.new)) add('WARN', f, n, `${old} has code ${r.code} and a new URL`, 'a 410 or 404 has no target; remove new, or use 301'); }
        else if (!filled(r.new)) add('ERROR', f, n, `${old} has code ${r.code} but no new URL`, 'write the final target URL');
        else if (String(r.new) === old) add('ERROR', f, n, `${old} redirects to itself`, 'remove the row, or point it to the new URL');
        if ([302, 307].includes(r.code)) add('WARN', f, n, `${old} uses a temporary redirect (${r.code})`, 'a moved page uses 301 or 308 so search engines move its ranking');
        if (old.includes('*')) add('WARN', f, n, `${old} is a pattern`, 'test the pattern with real old URLs and make sure it swallows no other page');
      }
      for (const { r, n, f } of list) if (isMap(r) && filled(r.new) && olds.has(String(r.new)) && String(r.new) !== String(r.old)) add('ERROR', f, n, `redirect chain: ${r.old} goes to ${r.new}, which redirects again`, 'point it straight to the final URL');
    }
  }

  // Quarantine table
  const qsec = secs.find((s) => s.title.toLowerCase().startsWith('quarantine'));
  const t = qsec && tableRows(qsec);
  if (t) {
    const sCol = t.header.findIndex((h) => h.startsWith('status'));
    const eCol = t.header.findIndex((h) => h.startsWith('entity'));
    if (sCol < 0) add('ERROR', mdPath, qsec.line, 'the quarantine table has no Status column', `add it with ${QUARANTINE_STATUSES.join(', ')}`);
    for (const r of sCol < 0 ? [] : t.rows) {
      const status = (r.cells[sCol] ?? '').replace(/[`*_]/g, '').trim().toLowerCase();
      const label = r.cells[0] || `row at line ${r.n}`;
      if (!QUARANTINE_STATUSES.includes(status)) add('ERROR', mdPath, r.n, `quarantine row ${label}: status "${status}" is not known`, `use ${QUARANTINE_STATUSES.join(', ')}`);
      if (eCol >= 0 && ids.size && !ids.has((r.cells[eCol] ?? '').replace(/`/g, '').trim())) add('WARN', mdPath, r.n, `quarantine row ${label}: entity "${r.cells[eCol]}" is not in the manifest`, 'use an entity id from the manifest');
      if (status === 'open') {
        out.quarantineOpen++;
        const level = phase === 'done' ? 'ERROR' : phase === 'cutover' ? 'WARN' : 'INFO';
        add(level, mdPath, r.n, `quarantine row ${label} is still open`, phase === 'done' ? 'a migration is not done while a quarantined record has no fate: migrate it, leave it behind, or drop it with the user\'s approval' : 'resolve it, or have the user decide, before the switch');
      }
    }
  }

  // Result when done
  if (phase === 'done' && existsSync(mdPath)) {
    const res = secs.find((s) => s.title.toLowerCase().startsWith('result'));
    const body = (res?.lines ?? []).filter((l) => !l.fenced).map((l) => l.text).join('\n').trim();
    if (res && (!body || /not run yet/i.test(body))) add('ERROR', mdPath, res.line, 'phase is done but ## Result is empty', 'write the counts, the verification, the quarantine fates, the time taken, and when the exports are deleted');
  }

  // Secrets and personal data in the documents
  const docs = [mdPath, yamlPath];
  if (typeof v.redirects === 'string' && filled(v.redirects) && projectPath(root, v.redirects).inside) docs.push(projectPath(root, v.redirects).path);
  for (const p of docs.filter((d) => existsSync(d) && statSync(d).isFile())) {
    read(p).split(/\r?\n/).forEach((line, i) => {
      for (const [re, label] of SECRETS) if (re.test(line)) add('ERROR', p, i + 1, `possible ${label} in a migration document`, 'remove it, keep access in environment variables the user fills, and rotate it if it was ever committed');
      for (const em of line.matchAll(EMAIL)) if (!EXAMPLE_DOMAIN.test(em[1])) add('WARN', p, i + 1, `an email address in a migration document (${em[0].replace(/^(.).*@/, '$1***@')})`, 'name records by source ID; personal data stays in the ignored export folder');
    });
  }
  return out;
}

// ---------- CLI ----------

function main() {
  const { values, positionals } = cliArgs('validate-data-migration', process.argv.slice(2), { booleans: ['json'] });
  const asJson = values.json === true;
  const root = resolve(positionals[0] ?? '.');
  if (!existsSync(root) || !statSync(root).isDirectory()) { console.error(`Not a folder: ${root}`); process.exit(2); }
  const r = checkDataMigration(root);
  if (!r.found) {
    console.error(`No data migration plan: ${join(root, 'docs', 'data-migration.md')} is missing. The data-migration skill writes it from references/data-migration-template.md.`);
    process.exit(2);
  }
  const errors = r.findings.filter((f) => f.level === 'ERROR').length;
  const warnings = r.findings.filter((f) => f.level === 'WARN').length;
  if (asJson) console.log(JSON.stringify({ tool: 'validate-data-migration', root, phase: r.phase, entities: r.entities, quarantine_open: r.quarantineOpen, errors, warnings, findings: r.findings }, null, 2));
  else {
    for (const f of r.findings) console.log(`${f.level} ${f.file}:${f.line}: ${f.message}${f.level === 'INFO' ? '' : `\n  fix: ${f.fix}`}`);
    console.log(`Summary: phase ${r.phase ?? '?'}, ${r.entities} entit${r.entities === 1 ? 'y' : 'ies'}, ${r.quarantineOpen} open quarantine row(s), ${errors} error(s), ${warnings} warning(s).`);
  }
  process.exit(errors ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) runCli('validate-data-migration', main);
