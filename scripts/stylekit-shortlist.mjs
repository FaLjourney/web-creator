#!/usr/bin/env node
// stylekit-shortlist.mjs — deterministic StyleKit style shortlisting for web-creator.
//
// Reads a vendored style index (Markdown table), web-creator's own annotations
// (schema v2 YAML subset), and one brief constraints JSON file. Applies the
// hard gates and scoring from the integration design (sections 3.2-3.4, 4),
// and prints ranked visual candidates, separate layout candidates, relevant
// rejections with gate numbers, and warnings as JSON (or a Markdown table
// with --markdown). It never chooses the final direction, never assembles the
// three-direction shortlist, never relaxes a gate to produce a candidate, and
// never touches the network. No dependencies; Node built-ins only.
//
// Exit codes: 0 = at least one visual candidate; 2 = no visual candidate
// survived (a valid result: the direction is derived from the subject's own
// material); 1 = invalid input or data; 3 = the script could not run (an unknown option, an option
// without its value, or a failure of the script itself), as in scripts/lib/cli.mjs.
// --validate-data checks only the index and annotations: 0 = sound, 1 = not.
// --check-shortlist <slug,slug,...> checks the catalog directions the agent assembled, before one is
// chosen, with the same diversity rule check-project.mjs applies to the recorded shortlist:
// 0 = genuinely different; 2 = not (a valid result: replace one, or record the shortlist as not
// compliant); 1 = a slug that is not in the index or not annotated, or fewer than two slugs.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sameDirectionReasons } from './lib/stylekit.mjs';

const here = dirname(fileURLToPath(import.meta.url));

const PROFILES = ['booking', 'courses', 'events', 'marketplace-services', 'portfolio',
  'blog', 'company-profile', 'landing-page', 'marketplace', 'online-store', 'web-app'];
const ENUMS = {
  kind: ['visual', 'layout', 'brand-inspired'],
  category: ['expressive', 'modern', 'retro', 'minimal'],
  temperature: ['calm', 'precise', 'playful', 'premium', 'institutional', 'warm',
    'raw', 'nostalgic', 'futuristic', 'handcrafted'],
  energy: ['calm', 'lively', 'cinematic'],
  density: ['low', 'medium', 'high'],
  typography: ['serif-display', 'grotesque', 'geometric-sans', 'mono-led',
    'handwritten', 'display-condensed', 'system-neutral'],
  color_behavior: ['muted-paper', 'saturated-blocks', 'neon-dark', 'pastel-soft',
    'monochrome', 'gradient-led', 'brand-locked'],
  shape: ['sharp', 'soft-rounded', 'pill', 'organic', 'mixed'],
  texture: ['none', 'paper', 'grain', 'glass', 'clay', 'chrome', 'halftone',
    'pixel', 'material-photo'],
  forbidden_contexts: ['dashboard', 'checkout', 'data-table', 'long-form', 'admin',
    'payment', 'healthcare', 'government'],
  asset_dependency: ['identity', 'supporting', 'none'],
  asset_kind: ['photos', 'illustration', '3d', 'video', 'none'],
  structure_for: ['catalog', 'comparison', 'dashboard', 'gallery', 'reading',
    'schedule', 'showcase', 'timeline'],
  implementation_cost: ['low', 'medium', 'high'],
  a11y_risks: ['low-contrast', 'motion', 'small-type', 'color-only', 'busy-background'],
  a11y_downgradable: ['yes', 'partial', 'no'],
  font_license_risk: ['low', 'medium', 'high', 'unknown'],
  generic_risk: ['low', 'medium', 'high'],
  costume_risk: ['low', 'medium', 'high'],
  cliche_for: ['cafe', 'developer', 'fashion', 'fintech', 'gaming', 'kids', 'lamp',
    'saas', 'studio', 'wellness'],
};
const LIST_FIELDS = ['temperature', 'profiles_strong', 'profiles_ok', 'forbidden_contexts',
  'structure_for', 'a11y_risks', 'cliche_for'];
const BASE_FIELDS = ['slug', 'kind', 'category', 'family', 'temperature',
  'primary_temperature', 'energy', 'density', 'typography', 'color_behavior', 'shape',
  'texture', 'profiles_strong', 'profiles_ok', 'forbidden_contexts', 'asset_dependency',
  'asset_kind', 'asset_producible'];
const TAIL_FIELDS = ['implementation_cost', 'a11y_risks', 'a11y_downgradable',
  'font_license_risk', 'generic_risk', 'costume_risk', 'cliche_for', 'notes'];
const ENERGY_RANK = { calm: 0, lively: 1, cinematic: 2 };
const COST_RANK = { low: 0, medium: 1, high: 2 };
const MODES = ['guided', 'autonomous-preview', 'autonomous-production'];
const DEPTHS = ['quick', 'standard', 'full'];

class DataError extends Error {}
class UsageError extends Error {}
const fail = (msg) => { throw new DataError(msg); };
const round1 = (n) => Math.round(n * 10) / 10;

// ---------- index (Markdown table) ----------
// Accepts the repo index (Slug | Style | Category | Definition | Page) and the
// copied catalog (Slug | Style | <Chinese name> | Category | Definition | Page).
// Only the table whose header starts with "| Slug |" is read; other tables in
// the file (e.g. a category summary) are ignored.
function parseIndex(text, sourceName) {
  const lines = text.split(/\r?\n/);
  const styles = new Map();
  let headerCols = null;
  let categoryCol = -1;
  let definitionCol = -1;
  let nameCol = -1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (headerCols === null) {
      if (/^\|\s*Slug\s*\|/.test(line)) {
        const cols = splitRow(line);
        headerCols = cols.length;
        nameCol = cols.findIndex((c) => c === 'Style');
        categoryCol = cols.findIndex((c) => c === 'Category');
        definitionCol = cols.findIndex((c) => c === 'Definition');
        if (nameCol < 0 || categoryCol < 0 || definitionCol < 0) {
          fail(`${sourceName}:${i + 1}: index header must contain Style, Category, and Definition columns`);
        }
      }
      continue;
    }
    if (!line.startsWith('|')) break; // catalog table ended
    if (/^\|[\s:|-]+\|$/.test(line)) continue; // separator row
    const cols = splitRow(line);
    if (cols.length !== headerCols) {
      fail(`${sourceName}:${i + 1}: index row has ${cols.length} columns, header has ${headerCols}: ${line.slice(0, 80)}`);
    }
    const slug = cols[0];
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
      fail(`${sourceName}:${i + 1}: index slug "${slug}" is not a slug`);
    }
    if (styles.has(slug)) fail(`${sourceName}:${i + 1}: duplicate index slug "${slug}"`);
    const category = cols[categoryCol];
    if (!ENUMS.category.includes(category)) {
      fail(`${sourceName}:${i + 1}: index category "${category}" for ${slug} is not known`);
    }
    styles.set(slug, { slug, name: cols[nameCol], category, definition: cols[definitionCol] });
  }
  if (headerCols === null) fail(`${sourceName}: no index table found (header "| Slug | ...")`);
  if (styles.size === 0) fail(`${sourceName}: index table has no style rows`);
  return styles;
}
function splitRow(line) {
  return line.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim());
}

// ---------- annotations (YAML subset, schema v2) ----------
// Subset: top-level list of flat maps, two-space indent, flow lists [a, b],
// quoted or bare scalars, true/false, # comments. No anchors, no nested maps,
// no multi-line strings — same subset as the experience plan.
function parseScalar(raw, where) {
  const v = raw.trim();
  if (v.startsWith('[')) {
    if (!v.endsWith(']')) fail(`${where}: flow list is not closed: ${raw}`);
    const inner = v.slice(1, -1).trim();
    if (inner === '') return [];
    return inner.split(',').map((s) => {
      const item = s.trim().replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
      if (item === '') fail(`${where}: empty item in flow list: ${raw}`);
      return item;
    });
  }
  if (v.startsWith('"')) {
    try { return JSON.parse(v); } catch { fail(`${where}: quoted string does not parse: ${raw}`); }
  }
  if (v.startsWith("'") && v.endsWith("'")) return v.slice(1, -1);
  if (v === 'true') return true;
  if (v === 'false') return false;
  return v;
}
function parseAnnotations(text, sourceName) {
  const header = { coverage: null, snapshot: null };
  const entries = [];
  let current = null;
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const where = `${sourceName}:${i + 1}`;
    if (line.includes('\t')) fail(`${where}: tab character is not allowed in the YAML subset`);
    if (line.trim() === '') continue;
    if (line.startsWith('#')) {
      const cov = line.match(/Coverage:\s*(.+)/);
      if (cov) header.coverage = cov[1].trim();
      const snap = line.match(/Catalog snapshot:\s*([0-9-]+)/);
      if (snap) header.snapshot = snap[1];
      continue;
    }
    const start = line.match(/^- slug:\s*(.+)$/);
    if (start) {
      current = { slug: parseScalar(start[1], where), __line: i + 1 };
      entries.push(current);
      continue;
    }
    const field = line.match(/^  ([a-z0-9_]+):\s*(.*)$/);
    if (field && current) {
      const [, key, raw] = field;
      if (key in current) fail(`${where}: duplicate field "${key}" for ${current.slug}`);
      current[key] = parseScalar(raw, where);
      continue;
    }
    fail(`${where}: line does not fit the YAML subset: ${line.slice(0, 80)}`);
  }
  if (entries.length === 0) fail(`${sourceName}: no annotation entries found`);
  return { header, entries };
}
function validateAnnotations(entries, index, sourceName) {
  const seen = new Set();
  for (const e of entries) {
    const where = `${sourceName}:${e.__line} (${e.slug})`;
    if (seen.has(e.slug)) fail(`${where}: duplicate annotation slug`);
    seen.add(e.slug);
    const want = BASE_FIELDS.concat(e.kind === 'layout' ? ['structure_for'] : [], TAIL_FIELDS);
    for (const f of want) if (!(f in e)) fail(`${where}: missing field "${f}"`);
    for (const f of Object.keys(e)) {
      if (f !== '__line' && !want.includes(f)) fail(`${where}: unknown field "${f}"`);
    }
    const inIndex = index.get(e.slug);
    if (!inIndex) fail(`${where}: annotation slug is not in the index`);
    if (e.category !== inIndex.category) {
      fail(`${where}: category "${e.category}" does not match index category "${inIndex.category}"`);
    }
    for (const [field, allowed] of Object.entries(ENUMS)) {
      if (!(field in e)) continue;
      const vals = Array.isArray(e[field]) ? e[field] : [e[field]];
      for (const v of vals) {
        if (!allowed.includes(v)) fail(`${where}: ${field} value "${v}" is not known`);
      }
    }
    for (const f of LIST_FIELDS) {
      if (f in e && !Array.isArray(e[f])) fail(`${where}: ${f} must be a list`);
    }
    if (!e.temperature.includes(e.primary_temperature)) {
      fail(`${where}: primary_temperature "${e.primary_temperature}" is not in temperature`);
    }
    for (const f of ['profiles_strong', 'profiles_ok']) {
      for (const p of e[f]) if (!PROFILES.includes(p)) fail(`${where}: ${f} profile "${p}" is not known`);
    }
    const overlap = e.profiles_strong.filter((p) => e.profiles_ok.includes(p));
    if (overlap.length) fail(`${where}: profile in both strong and ok: ${overlap.join(', ')}`);
    if ((e.asset_dependency === 'none') !== (e.asset_kind === 'none')) {
      fail(`${where}: asset_dependency none must pair with asset_kind none`);
    }
    if (typeof e.asset_producible !== 'boolean') fail(`${where}: asset_producible must be true or false`);
    if (e.asset_dependency === 'none' && e.asset_producible) {
      fail(`${where}: asset_producible true with asset_dependency none`);
    }
    if (typeof e.notes !== 'string' || e.notes.trim() === '') fail(`${where}: notes must not be empty`);
    if (typeof e.family !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.family)) {
      fail(`${where}: family "${e.family}" is not a slug-like token`);
    }
  }
}

// ---------- constraints ----------
const CONSTRAINT_FIELDS = ['profile', 'energy', 'temperatures', 'subject_tags', 'contexts',
  'structure_needs', 'motif_keywords', 'brand_colors_locked', 'do_not_want_axes',
  'forbidden_slugs', 'brand_inspired_allowed', 'explicit_requested_slugs',
  'recently_used_slugs', 'assets_available', 'stack', 'mode', 'depth', 'limit'];
function validateConstraints(c, sourceName) {
  const where = sourceName;
  if (typeof c !== 'object' || c === null || Array.isArray(c)) fail(`${where}: constraints must be a JSON object`);
  for (const f of Object.keys(c)) {
    if (!CONSTRAINT_FIELDS.includes(f)) fail(`${where}: unknown constraints field "${f}"`);
  }
  // Every field a gate or score reads is explicit: unknown brief facts are
  // written as empty/false by the agent, never omitted, so no gate silently
  // loosens. limit (default 12, --limit overrides) and the audit-only stack and
  // depth may be omitted; when present they are still validated.
  const OPTIONAL = ['limit', 'stack', 'depth'];
  for (const f of CONSTRAINT_FIELDS) {
    if (!OPTIONAL.includes(f) && !(f in c)) fail(`${where}: missing constraints field "${f}" (write it explicitly, empty/false if unknown)`);
  }
  if (!PROFILES.includes(c.profile)) {
    fail(`${where}: profile "${c.profile}" is not known (known: ${PROFILES.join(', ')})`);
  }
  if (!ENUMS.energy.includes(c.energy)) fail(`${where}: energy "${c.energy}" is not known`);
  if (!MODES.includes(c.mode)) fail(`${where}: mode "${c.mode}" is not known`);
  if ('depth' in c && !DEPTHS.includes(c.depth)) fail(`${where}: depth "${c.depth}" is not known`);
  const listOf = (f, allowed) => {
    if (!Array.isArray(c[f]) || c[f].some((v) => typeof v !== 'string')) {
      fail(`${where}: ${f} must be a list of strings`);
    }
    if (allowed) for (const v of c[f]) {
      if (!allowed.includes(v)) fail(`${where}: ${f} value "${v}" is not known`);
    }
  };
  listOf('temperatures', ENUMS.temperature);
  if (c.temperatures.length === 0) fail(`${where}: temperatures must name at least one intended temperature`);
  listOf('subject_tags'); // unknown subject tags only warn: they match no cliche_for
  listOf('contexts', ENUMS.forbidden_contexts);
  listOf('structure_needs', ENUMS.structure_for);
  listOf('motif_keywords');
  listOf('forbidden_slugs');
  listOf('explicit_requested_slugs');
  listOf('recently_used_slugs');
  listOf('assets_available', ENUMS.asset_kind.filter((k) => k !== 'none'));
  for (const f of ['brand_colors_locked', 'brand_inspired_allowed']) {
    if (typeof c[f] !== 'boolean') fail(`${where}: ${f} must be true or false`);
  }
  if (typeof c.do_not_want_axes !== 'object' || c.do_not_want_axes === null || Array.isArray(c.do_not_want_axes)) {
    fail(`${where}: do_not_want_axes must be an object of axis -> forbidden values`);
  }
  for (const [axis, vals] of Object.entries(c.do_not_want_axes)) {
    if (![...BASE_FIELDS, ...TAIL_FIELDS].includes(axis) || axis === 'slug' || axis === 'notes') {
      fail(`${where}: do_not_want_axes axis "${axis}" is not an annotation axis`);
    }
    if (!Array.isArray(vals) || vals.some((v) => typeof v !== 'string')) {
      fail(`${where}: do_not_want_axes.${axis} must be a list of strings`);
    }
    if (ENUMS[axis]) for (const v of vals) {
      if (!ENUMS[axis].includes(v)) fail(`${where}: do_not_want_axes.${axis} value "${v}" is not known`);
    }
  }
  if ('stack' in c && (typeof c.stack !== 'object' || c.stack === null
      || typeof c.stack.tailwind !== 'boolean' || typeof c.stack.shadcn !== 'boolean')) {
    fail(`${where}: stack must be {"tailwind": bool, "shadcn": bool}`);
  }
  if ('limit' in c && (!Number.isInteger(c.limit) || c.limit < 1)) {
    fail(`${where}: limit must be a positive integer`);
  }
  return c;
}

// ---------- gates and scoring (design 3.2-3.3) ----------
function assetAvailable(e, c) {
  if (e.asset_dependency === 'none') return true;
  if (e.asset_producible) return true;
  return c.assets_available.includes(e.asset_kind);
}
function gates(e, c, ledgerFamilies) {
  const failed = [];
  const explicit = c.explicit_requested_slugs.includes(e.slug);
  if (e.kind === 'brand-inspired' && !c.brand_inspired_allowed && !explicit) {
    failed.push({ gate: 'G1', reason: 'brand-inspired style without explicit permission' });
  }
  const axisHits = Object.entries(c.do_not_want_axes)
    .filter(([axis, vals]) => {
      const mine = Array.isArray(e[axis]) ? e[axis] : [e[axis]];
      return mine.some((v) => vals.includes(v));
    })
    .map(([axis]) => axis);
  if (c.forbidden_slugs.includes(e.slug) || axisHits.length) {
    failed.push({ gate: 'G2', reason: c.forbidden_slugs.includes(e.slug)
      ? 'slug is on the brief forbidden list'
      : `violates do-not-want axis: ${axisHits.join(', ')}` });
  }
  // G3 operationalisation (from the paper test): energy above the brief
  // ceiling fails, and so does zero temperature overlap with the intended
  // feel. Partial overlap is scored, not gated.
  if (ENERGY_RANK[e.energy] > ENERGY_RANK[c.energy]) {
    failed.push({ gate: 'G3', reason: `energy ${e.energy} exceeds brief ceiling ${c.energy}` });
  } else if (!e.temperature.some((t) => c.temperatures.includes(t))) {
    failed.push({ gate: 'G3', reason: `no temperature overlap with intended feel (${c.temperatures.join(', ')})` });
  }
  if (e.asset_dependency === 'identity' && !assetAvailable(e, c)) {
    failed.push({ gate: 'G4', reason: `identity rests on ${e.asset_kind} that are not available and not producible in-house` });
  }
  const contextHits = e.forbidden_contexts.filter((x) => c.contexts.includes(x) || x === c.profile);
  if (contextHits.length) {
    failed.push({ gate: 'G5', reason: `forbidden in this project's contexts: ${contextHits.join(', ')}` });
  }
  if (e.a11y_downgradable === 'no') {
    failed.push({ gate: 'G6', reason: 'accessibility risks cannot be downgraded to WCAG 2.2 AA without losing the style identity' });
  }
  if (e.font_license_risk === 'high' && c.mode !== 'guided') {
    failed.push({ gate: 'G7', reason: 'font_license_risk high: cost/license stop in autonomous mode, ask before using' });
  }
  if (c.recently_used_slugs.includes(e.slug) && !explicit) {
    failed.push({ gate: 'G9', reason: 'exact slug in the anti-repeat ledger' });
  }
  if (e.kind === 'layout') {
    if (c.structure_needs.length === 0) {
      failed.push({ gate: 'L', reason: 'brief declares no structure_needs, so no layout style enters the slot' });
    } else if (!e.structure_for.some((s) => c.structure_needs.includes(s))) {
      failed.push({ gate: 'L', reason: `structure_for (${e.structure_for.join(', ')}) does not intersect structure_needs (${c.structure_needs.join(', ')})` });
    }
  }
  return failed;
}
function score(e, indexEntry, c, ledgerFamilies) {
  const matchedTemps = e.temperature.filter((t) => c.temperatures.includes(t));
  const tempEnergy = 15 * (matchedTemps.length / c.temperatures.length)
    + (e.energy === c.energy ? 10 : 6);
  const profile = c.profile && e.profiles_strong.includes(c.profile) ? 20
    : e.profiles_ok.includes(c.profile) ? 12 : 4;
  // Motif: literal keyword hits in the index definition + annotation notes,
  // 4 points per distinct keyword, capped at the 20-point weight. The script
  // does not guess synonyms; the agent supplies English keywords (definitions
  // and notes are English, except two definitions published in Chinese).
  const haystack = `${indexEntry.definition} ${e.notes}`.toLowerCase();
  const motifHits = [...new Set(c.motif_keywords.map((k) => k.toLowerCase()))]
    .filter((k) => k !== '' && haystack.includes(k));
  const motif = Math.min(20, 4 * motifHits.length);
  const dep = e.asset_dependency;
  const asset = dep === 'none' ? 10
    : dep === 'supporting' ? (assetAvailable(e, c) ? 7 : 4)
    : 6; // identity, satisfied or producible (unsatisfied already gated out)
  const a11y = Math.max(0, 10 - 3 * e.a11y_risks.length
    - (e.a11y_downgradable === 'partial' ? 2 : 0));
  const cost = { low: 10, medium: 7, high: 4 }[e.implementation_cost];
  const fallback = { none: 5, supporting: 4, identity: 3 }[dep]
    - (e.texture === 'material-photo' ? 1 : 0);
  const parts = {
    temperature_energy: round1(tempEnergy), profile, motif, asset_readiness: asset,
    accessibility: a11y, implementation_cost: cost, fallback,
  };
  const base = round1(Object.values(parts).reduce((a, b) => a + b, 0));
  const penalties = [];
  if (e.generic_risk === 'high') penalties.push({ name: 'generic_risk high', points: -10 });
  if (e.costume_risk === 'high') penalties.push({ name: 'costume_risk high', points: -10 });
  const explicit = c.explicit_requested_slugs.includes(e.slug);
  if (!explicit && !c.recently_used_slugs.includes(e.slug) && ledgerFamilies.has(e.family)) {
    penalties.push({ name: `ledger family (${e.family})`, points: -15 });
  }
  const clicheHits = e.cliche_for.filter((t) => c.subject_tags.includes(t));
  if (clicheHits.length) {
    penalties.push({ name: `subject cliche (${clicheHits.join(', ')})`, points: -10 });
  }
  // Palette override: when brand colors are locked, every catalog palette is
  // replaced wholesale and only structure is borrowed, so the -5 applies to
  // all candidates equally (as in the paper test).
  if (c.brand_colors_locked) penalties.push({ name: 'palette overridden by locked brand colors', points: -5 });
  const final = round1(base + penalties.reduce((a, p) => a + p.points, 0));
  const reasons = [
    `temperature ${matchedTemps.join('+') || 'none'} of ${c.temperatures.join('+')}, energy ${e.energy}`,
    profile === 20 ? `strong profile fit (${c.profile})`
      : profile === 12 ? `ok profile fit (${c.profile})` : `weak profile fit (${c.profile})`,
  ];
  if (motifHits.length) reasons.push(`motif keywords matched: ${motifHits.join(', ')}`);
  if (dep === 'identity' && e.asset_producible) {
    reasons.push(`identity asset (${e.asset_kind}) producible in-house; must be registered in content-and-assets`);
  } else if (dep === 'supporting' && !assetAvailable(e, c)) {
    reasons.push(`supporting asset (${e.asset_kind}) missing; style survives, readiness lowered`);
  }
  if (explicit) reasons.push('explicitly requested by the user; ledger/brand gates overridden and recorded');
  return { parts, base, penalties, final, reasons, motifHits };
}
function candidateOut(e, indexEntry, s, warnings) {
  return {
    slug: e.slug,
    name: indexEntry.name,
    category: e.category,
    kind: e.kind,
    base_score: s.base,
    score_parts: s.parts,
    penalties: s.penalties,
    final_score: s.final,
    axes: {
      temperature: e.temperature,
      primary_temperature: e.primary_temperature,
      density: e.density,
      typography: e.typography,
      color_behavior: e.color_behavior,
      shape: e.shape,
      texture: e.texture,
      family: e.family,
      energy: e.energy,
      implementation_cost: e.implementation_cost,
      ...(e.kind === 'layout' ? { structure_for: e.structure_for } : {}),
    },
    reasons: s.reasons,
    ...(warnings.length ? { warnings } : {}),
  };
}
const byRank = (a, b) => b.s.final - a.s.final
  || COST_RANK[a.e.implementation_cost] - COST_RANK[b.e.implementation_cost]
  || (a.e.slug < b.e.slug ? -1 : 1);

// ---------- CLI ----------
const HELP = `stylekit-shortlist.mjs — deterministic StyleKit shortlisting for web-creator

Usage:
  node stylekit-shortlist.mjs --constraints <file.json> [options]
  node stylekit-shortlist.mjs --check-shortlist <slug,slug[,slug]> [--index <file>] [--annotations <file>]
  node stylekit-shortlist.mjs --validate-data [--index <file>] [--annotations <file>]

Options:
  --constraints <file>  Brief constraints JSON (required; see README for the format).
  --index <file>        Style index Markdown table.
  --annotations <file>  Annotations YAML (schema v2 subset).
  --limit <n>           Max visual/layout candidates each (default: constraints limit, else 12).
  --markdown            Print a Markdown table instead of JSON.
  --check-shortlist <slugs>
                        Check the catalog directions of an assembled shortlist
                        (comma-separated, without none) before one is chosen:
                        every pair must differ in category or primary
                        temperature, on at least three axes, and in family.
                        Prints JSON; no constraints needed.
  --validate-data       Only check the index and annotations against the schema
                        and print one line; no constraints needed.
  --help                This text.

Default data, relative to this script (scripts/ in the plugin layout):
  ../references/stylekit/index.md and ../references/stylekit/annotations.yaml
Pass --index/--annotations to override. No network, no dependencies.

Exit codes: 0 = at least one visual candidate; 2 = no visual candidate
survived the gates (valid result, direction derived from the subject's own
material); 1 = invalid input or data; 3 = the script could not run (an unknown
option, an option without its value, or a failure of the script itself). The script never relaxes a gate and
never chooses the final direction.
With --check-shortlist: 0 = the directions are genuinely different; 2 = they
are not (replace one from the candidates, or record the shortlist as not
compliant); 1 = an unknown or unannotated slug, or fewer than two slugs.`;

function parseArgs(argv) {
  const args = { markdown: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--markdown') args.markdown = true;
    else if (a === '--validate-data') args.validateData = true;
    else if (['--constraints', '--index', '--annotations', '--limit', '--check-shortlist'].includes(a)) {
      if (i + 1 >= argv.length) throw new UsageError(`option ${a} needs a value`);
      args[a.slice(2)] = argv[++i];
    } else throw new UsageError(`unknown option "${a}" (see --help)`);
  }
  return args;
}
function defaultDataFile(kind) {
  // Plugin layout: this script lives in scripts/, the vendored data in
  // references/stylekit/ beside it. No other location is searched, so an
  // installed copy never depends on files outside the plugin.
  const path = join(here, '..', 'references', 'stylekit',
    kind === 'index' ? 'index.md' : 'annotations.yaml');
  if (existsSync(path)) return path;
  fail(`no ${kind} file found (looked in ${path}); pass --${kind}`);
}
function readFileOrFail(path, what) {
  try { return readFileSync(path, 'utf8'); }
  catch (err) { fail(`cannot read ${what} file ${path}: ${err.code || err.message}`); }
}

function run(argv) {
  const args = parseArgs(argv);
  if (args.help) { console.log(HELP); return 0; }
  if (args.validateData) {
    const indexPath = args.index ? resolve(args.index) : defaultDataFile('index');
    const annPath = args.annotations ? resolve(args.annotations) : defaultDataFile('annotations');
    const index = parseIndex(readFileOrFail(indexPath, 'index'), indexPath);
    const { entries } = parseAnnotations(readFileOrFail(annPath, 'annotations'), annPath);
    validateAnnotations(entries, index, annPath);
    console.log(`StyleKit data OK: ${index.size} styles in the index, ${entries.length} annotated.`);
    return 0;
  }
  if (args['check-shortlist'] !== undefined) {
    if (args.constraints) fail('--check-shortlist and --constraints are separate runs; pass one of them');
    const indexPath = args.index ? resolve(args.index) : defaultDataFile('index');
    const annPath = args.annotations ? resolve(args.annotations) : defaultDataFile('annotations');
    const index = parseIndex(readFileOrFail(indexPath, 'index'), indexPath);
    const { entries } = parseAnnotations(readFileOrFail(annPath, 'annotations'), annPath);
    validateAnnotations(entries, index, annPath);
    return checkShortlist(args['check-shortlist'], index, new Map(entries.map((e) => [e.slug, e])));
  }
  if (!args.constraints) fail('--constraints <file.json> is required (see --help)');
  const indexPath = args.index ? resolve(args.index) : defaultDataFile('index');
  const annPath = args.annotations ? resolve(args.annotations) : defaultDataFile('annotations');
  const index = parseIndex(readFileOrFail(indexPath, 'index'), indexPath);
  const { header, entries } = parseAnnotations(readFileOrFail(annPath, 'annotations'), annPath);
  validateAnnotations(entries, index, annPath);
  let constraints;
  try { constraints = JSON.parse(readFileOrFail(resolve(args.constraints), 'constraints')); }
  catch (err) {
    if (err instanceof DataError) throw err;
    fail(`${args.constraints}: constraints JSON does not parse: ${err.message}`);
  }
  validateConstraints(constraints, args.constraints);
  const c = constraints;
  const limit = args.limit !== undefined ? Number(args.limit) : (c.limit ?? 12);
  if (!Number.isInteger(limit) || limit < 1) fail('--limit must be a positive integer');

  const bySlug = new Map(entries.map((e) => [e.slug, e]));
  const ledgerFamilies = new Set(c.recently_used_slugs
    .map((s) => bySlug.get(s)?.family).filter(Boolean));
  const warnings = [];
  for (const t of c.subject_tags) {
    if (!ENUMS.cliche_for.includes(t)) {
      warnings.push(`subject_tag "${t}" is outside the cliche_for vocabulary and matches nothing`);
    }
  }
  for (const s of [...c.forbidden_slugs, ...c.explicit_requested_slugs, ...c.recently_used_slugs]) {
    if (!index.has(s)) warnings.push(`constraints mention slug "${s}" which is not in the index`);
    else if (!bySlug.has(s)) warnings.push(`constraints mention slug "${s}" which is not annotated and can never be a candidate`);
  }
  if (c.structure_needs.length === 0) {
    warnings.push('structure_needs is empty: no layout candidate enters the slot');
  }

  const mentioned = new Set([...c.forbidden_slugs, ...c.explicit_requested_slugs,
    ...c.recently_used_slugs]);
  const visual = [];
  const layout = [];
  const rejectedAll = [];
  for (const e of entries) {
    const indexEntry = index.get(e.slug);
    const s = score(e, indexEntry, c, ledgerFamilies);
    const failed = gates(e, c, ledgerFamilies);
    if (failed.length) {
      rejectedAll.push({ e, s, failed });
      continue;
    }
    const candWarnings = [];
    if (e.font_license_risk === 'unknown') {
      candWarnings.push('font_license_risk unknown: replace the font or confirm its license before choosing');
    }
    if (e.font_license_risk === 'high') {
      candWarnings.push('font_license_risk high: guided mode keeps this candidate, but it is a cost/license stop before use');
    }
    (e.kind === 'layout' ? layout : visual).push({ e, indexEntry, s, candWarnings });
  }
  visual.sort(byRank);
  layout.sort(byRank);
  // Relevant rejections only: mentioned in constraints, or raw base score at
  // least the weakest surviving visual candidate's final score (top 8 of
  // those), so important rejections are recorded without flooding context.
  const floor = visual.length ? visual[Math.min(visual.length, limit) - 1].s.final : 0;
  const relevant = rejectedAll
    .filter((r) => mentioned.has(r.e.slug) || r.s.base >= floor)
    .sort((a, b) => b.s.base - a.s.base || (a.e.slug < b.e.slug ? -1 : 1));
  const mentionedRejected = relevant.filter((r) => mentioned.has(r.e.slug));
  const otherRejected = relevant.filter((r) => !mentioned.has(r.e.slug)).slice(0, 8);
  const rejected = [...mentionedRejected, ...otherRejected]
    .sort((a, b) => b.s.base - a.s.base || (a.e.slug < b.e.slug ? -1 : 1))
    .map((r) => ({
      slug: r.e.slug,
      name: index.get(r.e.slug).name,
      kind: r.e.kind,
      base_score: r.s.base,
      gates: r.failed,
    }));

  const out = {
    snapshot: header.snapshot,
    coverage: header.coverage,
    index_styles: index.size,
    annotated_styles: entries.length,
    unannotated_count: index.size - entries.length,
    profile: c.profile,
    mode: c.mode,
    depth: c.depth ?? null,
    candidates: visual.slice(0, limit).map((r) => candidateOut(r.e, r.indexEntry, r.s, r.candWarnings)),
    layout_candidates: layout.slice(0, limit).map((r) => candidateOut(r.e, r.indexEntry, r.s, r.candWarnings)),
    rejected,
    warnings,
    ...(visual.length === 0
      ? { note: 'No visual candidate survived the gates. This is a valid result: the direction is derived from the subject\'s own material (none), and the rejections above record why. Gates were not relaxed.' }
      : {}),
  };
  if (args.markdown) console.log(toMarkdown(out));
  else console.log(JSON.stringify(out, null, 2));
  return visual.length ? 0 : 2;
}
// The shortlist the agent assembled, checked before a direction is chosen from it. Only catalog
// slugs are passed; the no-catalog (none) option has no annotation and is never compared.
function checkShortlist(list, index, bySlug) {
  const shortlist = list.split(',').map((s) => s.trim().replace(/`/g, '')).filter(Boolean);
  if (shortlist.length < 2) fail('--check-shortlist needs at least two catalog slugs, separated by commas (leave out none)');
  for (const slug of shortlist) {
    if (!index.has(slug)) fail(`shortlist slug "${slug}" is not in the StyleKit index`);
    if (!bySlug.has(slug)) fail(`shortlist slug "${slug}" is not annotated, so it can never be a candidate`);
  }
  const problems = [];
  for (let i = 0; i < shortlist.length; i++) {
    for (let j = i + 1; j < shortlist.length; j++) {
      const [a, b] = [shortlist[i], shortlist[j]];
      const reasons = a === b ? ['the same slug appears twice'] : sameDirectionReasons(bySlug.get(a), bySlug.get(b));
      if (reasons.length) problems.push({ pair: [a, b], reasons });
    }
  }
  const compliant = problems.length === 0;
  console.log(JSON.stringify({
    shortlist,
    compliant,
    problems,
    next: compliant
      ? 'The directions are genuinely different: choose one of them or none, and record this shortlist as it is.'
      : 'Before choosing, replace one direction of each pair with another candidate and check again. When no compliant set exists among the candidates, keep this shortlist and record why on a "- Shortlist not compliant:" line; never rewrite a shortlist after a direction was chosen from it.',
  }, null, 2));
  return compliant ? 0 : 2;
}
function mdTable(rows) {
  if (!rows.length) return '_(none)_\n';
  const head = '| Slug | Style | Category | Base | Penalties | Final | Reasons |\n'
    + '| --- | --- | --- | ---: | --- | ---: | --- |\n';
  return head + rows.map((r) => `| ${r.slug} | ${r.name} | ${r.category} | ${r.base_score} | `
    + `${r.penalties.map((p) => `${p.name} ${p.points}`).join('; ') || '-'} | ${r.final_score} | `
    + `${r.reasons.join('; ')} |`).join('\n') + '\n';
}
function toMarkdown(out) {
  const lines = [
    `Snapshot: ${out.snapshot ?? 'unknown'}; coverage: ${out.coverage ?? 'unknown'}; `
      + `unannotated: ${out.unannotated_count} of ${out.index_styles}.`,
    '',
    '### Visual candidates',
    '',
    mdTable(out.candidates),
    '### Layout candidates',
    '',
    mdTable(out.layout_candidates),
    '### Relevant rejections',
    '',
  ];
  if (out.rejected.length) {
    lines.push('| Slug | Style | Base | Gates |', '| --- | --- | ---: | --- |');
    for (const r of out.rejected) {
      lines.push(`| ${r.slug} | ${r.name} | ${r.base_score} | `
        + `${r.gates.map((g) => `${g.gate}: ${g.reason}`).join('; ')} |`);
    }
    lines.push('');
  } else lines.push('_(none)_', '');
  if (out.warnings.length) {
    lines.push('Warnings:', ...out.warnings.map((w) => `- ${w}`), '');
  }
  if (out.note) lines.push(out.note, '');
  return lines.join('\n');
}

try {
  process.exitCode = run(process.argv.slice(2));
} catch (err) {
  if (err instanceof DataError) {
    console.error(`error: ${err.message}`);
    process.exitCode = 1;
  } else if (err instanceof UsageError) {
    console.error(`error: ${err.message}`);
    process.exitCode = 3;
  } else {
    console.error(`stylekit-shortlist could not finish: ${err?.message ?? err}. This is a problem with the script, not with the constraints.`);
    process.exitCode = 3;
  }
}
