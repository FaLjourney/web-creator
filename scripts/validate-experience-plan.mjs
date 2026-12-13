#!/usr/bin/env node
// Read-only check of a project's experience plan (docs/experience-plan.md), written by the
// visual-director skill. It checks the structure of the decisions, not their beauty.
// Usage: node validate-experience-plan.mjs [project-root | plan.md] [--json]
// Exit codes: 0 = no errors, 1 = errors found, 2 = no plan to check (file missing or no yaml block),
// 3 = the check could not run (an unknown option, or a file it could not read).
// Uses only the Node.js standard library (Node 18 or newer). Writes nothing and changes nothing.
// The YAML is a simple subset described in references/visual-director.md ("Experience plan format").
// The optional style_constraints field (references/stylekit.md) bounds the catalog-style choice
// design-system makes later; its lists may be written block style or as a flow list of scalars.

import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { filled, isMap, cliArgs, runCli } from './lib/cli.mjs';
import { pathToFileURL } from 'node:url';

// Must match the headings in references/capability-registry.md (a test checks this).
// moment: false = foundation, 'supporting' = supporting only, 'any' = main or supporting.
export const CAPABILITIES = {
  'design-system': { moment: false },
  'background-system': { moment: 'supporting', recipe: 'bg' },
  'motion-graphics': { moment: 'any', recipe: 'mg' },
  'scroll-motion': { moment: 'any', recipe: 'scroll' },
  'add-3d': { moment: 'any', webgl: true },
  anatomy: { moment: 'any' },
  'video-motion': { moment: 'any' },
  'shader-background': { moment: 'supporting', recipe: 'bg', webgl: true },
};
const SCROLL_MOMENTS = ['parallax', 'sticky', 'pinned', 'scrub', 'horizontal'];
const SCROLL_NOT_MOMENTS = ['reveal', 'progress'];
const EXPLANATORY_MG = ['05', '06', '07', '08', '09', '11', '12'];
const STOP_KINDS = ['cost', 'license', 'publication', 'scope', 'assets', 'performance', 'message'];
const EFFORTS = ['light', 'medium', 'heavy', 'very-heavy'];
// The modes of the brief's execution contract (references/autonomous-execution.md). A plan never authorizes a deploy.
export const EXECUTION_MODES = ['guided', 'autonomous-preview', 'autonomous-production'];
const TOP_KEYS = ['version', 'page', 'profile', 'execution_mode', 'energy', 'style_constraints', 'primary_goal', 'primary_moment', 'supporting', 'rejected', 'section_plan', 'budgets', 'fallbacks', 'verification', 'downgrade_rules', 'stop_conditions'];
const OPTIONAL_TOP = ['style_constraints', 'downgrade_rules'];
// Closed vocabularies of the StyleKit annotations (references/stylekit/annotations.yaml header).
const STYLE_TEMPERATURES = ['calm', 'precise', 'playful', 'premium', 'institutional', 'warm', 'raw', 'nostalgic', 'futuristic', 'handcrafted'];
const STYLE_COLOR_BEHAVIORS = ['muted-paper', 'saturated-blocks', 'neon-dark', 'pastel-soft', 'monochrome', 'gradient-led', 'brand-locked'];
const STYLE_TEXTURES = ['none', 'paper', 'grain', 'glass', 'clay', 'chrome', 'halftone', 'pixel', 'material-photo'];
const STYLE_CONFLICTS = ['busy-texture-vs-explanatory-moment', 'neon-dark-vs-light-assets'];
const STILL_PAGE = /\b(dashboard|admin|checkout|cart|form|table|account|settings)\b/i;
const NOT_USED = /^(not (used|needed|relevant)|n\/?a|none|no|-|tidak (dipakai|relevan|perlu))\b/i;

// ---------- YAML subset parser ----------

function stripComment(line) {
  let q = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '\\' && q === '"') i++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'") q = c;
    else if (c === '#' && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i);
  }
  return line;
}

function scalar(raw, n, errors) {
  const v = raw.trim();
  if (v.startsWith('"')) {
    const m = v.match(/^"((?:[^"\\]|\\.)*)"$/);
    if (!m) { errors.push({ n, message: `unterminated or malformed double-quoted string: ${v}` }); return v; }
    try { return JSON.parse(v); } catch { errors.push({ n, message: `bad escape in string: ${v}` }); return m[1]; }
  }
  if (v.startsWith("'")) {
    const m = v.match(/^'((?:[^']|'')*)'$/);
    if (!m) { errors.push({ n, message: `unterminated single-quoted string: ${v}` }); return v; }
    return m[1].replace(/''/g, "'");
  }
  if (v === '[]') return [];
  if (v === '{}') return {};
  if (v.startsWith('[')) {
    // A flow list of plain scalars, as style_constraints writes them: [warm, calm].
    if (!v.endsWith(']')) { errors.push({ n, message: `flow list is not closed: ${v}` }); return null; }
    const inner = v.slice(1, -1).trim();
    if (!inner) return [];
    const items = [];
    let cur = '';
    let q = null;
    for (let i = 0; i < inner.length; i++) {
      const c = inner[i];
      if (q) { cur += c; if (c === '\\' && q === '"') cur += inner[++i] ?? ''; else if (c === q) q = null; continue; }
      if (c === '"' || c === "'") { q = c; cur += c; continue; }
      if (c === '[' || c === '{') { errors.push({ n, message: 'flow lists may only hold plain values, not nested lists or maps' }); return null; }
      if (c === ',') { items.push(cur); cur = ''; continue; }
      cur += c;
    }
    items.push(cur);
    if (items.some((s) => !s.trim())) { errors.push({ n, message: `empty item in flow list: ${v}` }); return null; }
    return items.map((s) => scalar(s, n, errors));
  }
  if (v.startsWith('{')) { errors.push({ n, message: 'flow maps are only allowed empty ({})' }); return null; }
  if (/^[&*|>!%@`]/.test(v)) { errors.push({ n, message: `unsupported YAML feature at "${v}"` }); return null; }
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v === 'null' || v === '~') return null;
  if (/:\s/.test(v)) errors.push({ n, message: `put the value in double quotes because it contains ": " (${v})` });
  return v;
}

export function parseYaml(text, firstLine = 1) {
  const errors = [];
  const lines = new Map();
  const tokens = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const n = firstLine + i;
    if (/^\s*\t/.test(raw)) { errors.push({ n, message: 'tab used for indentation; use spaces' }); return; }
    const t = stripComment(raw).replace(/\s+$/, '');
    if (!t.trim()) return;
    tokens.push({ indent: t.length - t.trimStart().length, content: t.trim(), n });
  });
  const isItem = (tok) => tok.content === '-' || tok.content.startsWith('- ');
  const KEY = /^([A-Za-z_][\w-]*)\s*:(?:\s+(.*))?$/;

  function node(i, indent, path) {
    return isItem(tokens[i]) ? list(i, indent, path) : map(i, indent, path);
  }
  function value(i, rest, indent, path, n) {
    if (rest !== undefined && rest !== '') return [scalar(rest, n, errors), i + 1];
    const next = tokens[i + 1];
    if (next && next.indent > indent) return node(i + 1, next.indent, path);
    if (next && next.indent === indent && isItem(next) && !isItem(tokens[i])) return list(i + 1, indent, path);
    return [null, i + 1];
  }
  function map(i, indent, path) {
    const obj = {};
    while (i < tokens.length && tokens[i].indent === indent && !isItem(tokens[i])) {
      const tok = tokens[i];
      const m = tok.content.match(KEY);
      if (!m) { errors.push({ n: tok.n, message: `expected "key: value", found "${tok.content}"` }); i++; continue; }
      const key = m[1];
      if (Object.hasOwn(obj, key)) errors.push({ n: tok.n, message: `duplicate key "${key}"` });
      lines.set(path + key, tok.n);
      const [v, next] = value(i, m[2], indent, `${path}${key}.`, tok.n);
      obj[key] = v;
      i = next;
    }
    if (i < tokens.length && tokens[i].indent > indent) { errors.push({ n: tokens[i].n, message: 'unexpected indentation' }); }
    return [obj, i];
  }
  function list(i, indent, path) {
    const arr = [];
    while (i < tokens.length && tokens[i].indent === indent && isItem(tokens[i])) {
      const tok = tokens[i];
      const rest = tok.content.slice(1).trimStart();
      const p = `${path}${arr.length}`;
      lines.set(p, tok.n);
      if (rest === '') {
        const next = tokens[i + 1];
        if (next && next.indent > indent) { const [v, j] = node(i + 1, next.indent, `${p}.`); arr.push(v); i = j; } else { arr.push(null); i++; }
      } else if (KEY.test(rest) && !/^["']/.test(rest)) {
        const inner = indent + (tok.content.length - rest.length);
        tokens[i] = { indent: inner, content: rest, n: tok.n };
        const [v, j] = map(i, inner, `${p}.`);
        arr.push(v); i = j;
      } else { arr.push(scalar(rest, tok.n, errors)); i++; }
    }
    return [arr, i];
  }

  if (!tokens.length) return { value: null, lines, errors };
  const [value0, end] = node(0, tokens[0].indent, '');
  if (end < tokens.length) errors.push({ n: tokens[end].n, message: 'could not read the rest of the block; check indentation' });
  return { value: value0, lines, errors };
}

// ---------- Markdown: yaml blocks ----------

export function yamlBlocks(markdown) {
  const out = [];
  let open = null;
  markdown.split(/\r?\n/).forEach((t, i) => {
    const f = t.match(/^\s{0,3}(`{3,}|~{3,})\s*([\w-]*)/);
    if (open) {
      if (f && f[1][0] === open.fence[0] && f[1].length >= open.fence.length && t.trim() === f[1]) {
        if (open.yaml) out.push({ text: open.body.join('\n'), firstLine: open.start + 1 });
        open = null;
      } else open.body.push(t);
    } else if (f) open = { fence: f[1], yaml: /^ya?ml$/i.test(f[2]), start: i + 1, body: [] };
  });
  return out;
}

// ---------- Checks ----------

const mgId = (r) => (String(r ?? '').match(/^MG-(\d\d)\b/) || [])[1];
const bgId = (r) => (String(r ?? '').match(/^BG-(\d\d)\b/) || [])[1];
const norm = (cap, r) => {
  const s = String(r ?? '').trim();
  return (mgId(s) && `MG-${mgId(s)}`) || (bgId(s) && `BG-${bgId(s)}`) || s.toLowerCase();
};

export function checkPlan(plan, lines, add) {
  const at = (path) => lines.get(path) ?? lines.get(path.split('.')[0]) ?? 1;
  if (!isMap(plan)) { add('ERROR', 1, 'the yaml block is not a map of fields', 'start the block with "version: 1" and the fields from the template'); return null; }

  for (const k of TOP_KEYS) {
    if (!Object.hasOwn(plan, k) && !OPTIONAL_TOP.includes(k)) add('ERROR', 1, `field "${k}" is missing`, 'add it from the template in references/experience-plans/template.md');
  }
  for (const k of Object.keys(plan)) if (!TOP_KEYS.includes(k)) add('WARN', at(k), `unknown field "${k}"`, 'check the spelling against the template');
  if (Object.hasOwn(plan, 'version') && plan.version !== 1) add('ERROR', at('version'), 'version must be 1', 'write "version: 1"');
  for (const k of ['page', 'profile', 'primary_goal']) if (Object.hasOwn(plan, k) && !filled(plan[k])) add('ERROR', at(k), `"${k}" is empty`, 'fill it in');

  if (Object.hasOwn(plan, 'execution_mode') && !EXECUTION_MODES.includes(plan.execution_mode)) {
    add('ERROR', at('execution_mode'), `execution_mode "${plan.execution_mode}" is not known`, 'use guided, autonomous-preview, or autonomous-production, the same as the brief\'s Execution mode');
  }
  const energy = plan.energy;
  if (Object.hasOwn(plan, 'energy') && !['calm', 'lively', 'cinematic'].includes(energy)) add('ERROR', at('energy'), `energy "${energy}" is not known`, 'use calm, lively, or cinematic, the same word as the brief');

  // Style constraints for the catalog-style choice (optional; older plans have none).
  if (Object.hasOwn(plan, 'style_constraints')) {
    const sc = plan.style_constraints;
    if (!isMap(sc) || !Object.keys(sc).length) {
      add('ERROR', at('style_constraints'), 'style_constraints must be a map of constraints', 'give temperatures, energy_ceiling, forbidden_color_behavior, forbidden_texture, or conflicts, or remove the field');
    } else {
      const listFields = {
        temperatures: STYLE_TEMPERATURES,
        forbidden_color_behavior: STYLE_COLOR_BEHAVIORS,
        forbidden_texture: STYLE_TEXTURES,
        conflicts: STYLE_CONFLICTS,
      };
      for (const k of Object.keys(sc)) {
        if (k !== 'energy_ceiling' && !Object.hasOwn(listFields, k)) add('WARN', at(`style_constraints.${k}`), `unknown style_constraints field "${k}"`, 'check the spelling against references/stylekit.md');
      }
      for (const [k, allowed] of Object.entries(listFields)) {
        if (!Object.hasOwn(sc, k)) continue;
        const v = sc[k];
        if (!Array.isArray(v)) { add('ERROR', at(`style_constraints.${k}`), `style_constraints.${k} must be a list`, `write it as a list, for example ${k}: [${allowed[0]}]`); continue; }
        if (k === 'temperatures' && !v.length) add('ERROR', at('style_constraints.temperatures'), 'style_constraints.temperatures is empty', 'name at least one allowed temperature, or remove the field');
        for (const item of v) {
          if (!allowed.includes(item)) add('ERROR', at(`style_constraints.${k}`), `style_constraints.${k} value "${item}" is not known`, `use one of ${allowed.join(', ')}`);
        }
      }
      if (Object.hasOwn(sc, 'energy_ceiling') && !['calm', 'lively', 'cinematic'].includes(sc.energy_ceiling)) {
        add('ERROR', at('style_constraints.energy_ceiling'), `style_constraints.energy_ceiling "${sc.energy_ceiling}" is not known`, 'use calm, lively, or cinematic');
      }
    }
  }

  // Moments
  const chosen = [];
  const pm = plan.primary_moment;
  const none = isMap(pm) && pm.capability === 'none';
  if (Object.hasOwn(plan, 'primary_moment')) {
    if (!isMap(pm)) add('ERROR', at('primary_moment'), 'primary_moment must be a map', 'give capability, recipe, section, purpose, reason, and score, or capability: none with a reason');
    else if (none) {
      if (!filled(pm.reason)) add('ERROR', at('primary_moment.capability'), 'a page without a main moment needs a reason', 'add reason: why stillness is the best decision here');
    } else chosen.push({ e: pm, path: 'primary_moment', role: 'main' });
  }
  const sup = plan.supporting;
  if (Object.hasOwn(plan, 'supporting')) {
    if (!Array.isArray(sup)) add('ERROR', at('supporting'), 'supporting must be a list (use [] for none)', 'write a list of up to two entries');
    else {
      if (sup.length > 2) add('ERROR', at('supporting'), `${sup.length} supporting moments; the page budget allows two`, 'keep the two that do different jobs and move the rest to rejected');
      sup.forEach((e, i) => chosen.push({ e, path: `supporting.${i}`, role: 'supporting' }));
      const caps = sup.filter(isMap).map((e) => e.capability);
      caps.forEach((c, i) => { if (caps.indexOf(c) !== i) add('ERROR', at(`supporting.${i}`), `two supporting moments use ${c}`, 'supporting moments come from different capabilities; keep one'); });
    }
  }

  for (const { e, path, role } of chosen) {
    if (!isMap(e)) { add('ERROR', at(path), 'each moment must be a map', 'give capability, recipe, section, purpose, and the other fields'); continue; }
    const cap = CAPABILITIES[e.capability];
    if (!cap) { add('ERROR', at(`${path}.capability`), `capability "${e.capability}" is not in the registry`, 'use a name from references/capability-registry.md'); continue; }
    if (cap.moment === false) add('ERROR', at(`${path}.capability`), `${e.capability} is a foundation, not a moment`, 'remove it from the moments; it is always present');
    if (cap.moment === 'supporting' && role === 'main') add('ERROR', at(`${path}.capability`), `${e.capability} can only be a supporting moment`, 'choose another main moment or none');
    const need = role === 'main' ? ['recipe', 'section', 'purpose', 'reason'] : ['recipe', 'section', 'purpose', 'limits'];
    for (const k of need) if (!filled(e[k])) add('ERROR', at(path), `${path} has no "${k}"`, `add ${k}`);
    if (role === 'main' && !(typeof e.score === 'number' && e.score >= 0 && e.score <= 100)) add('ERROR', at(path), 'primary_moment needs a score from 0 to 100', 'add score from the scoring table in references/visual-director.md');
    const r = e.recipe;
    if (cap.recipe === 'mg') {
      const id = mgId(r);
      if (!id || Number(id) < 1 || Number(id) > 24) add('ERROR', at(`${path}.recipe`), `recipe "${r}" is not a motion graphic type`, 'start the recipe with MG-01 to MG-22 from references/motion-graphics.md');
      else if (id === '23') add('ERROR', at(`${path}.recipe`), 'MG-23 is a moving background', 'use capability background-system with a BG recipe');
      else if (id === '24') add('ERROR', at(`${path}.recipe`), 'MG-24 is a video', 'use capability video-motion');
      if (id && EXPLANATORY_MG.includes(id) && !filled(e.static_state)) add('ERROR', at(path), `explanatory motion graphic MG-${id} has no static_state`, 'add static_state: what the visitor sees without motion');
    }
    if (cap.recipe === 'bg' && !(bgId(r) && Number(bgId(r)) >= 1 && Number(bgId(r)) <= 20)) add('ERROR', at(`${path}.recipe`), `recipe "${r}" is not a background recipe`, 'start the recipe with BG-01 to BG-20 from references/backgrounds.md');
    if (cap.recipe === 'scroll') {
      if (SCROLL_NOT_MOMENTS.includes(r)) add('ERROR', at(`${path}.recipe`), `${r} is not a moment`, 'write light reveals and reading progress in section_plan instead');
      else if (!SCROLL_MOMENTS.includes(r)) add('ERROR', at(`${path}.recipe`), `scroll recipe "${r}" is not known`, `use one of ${SCROLL_MOMENTS.join(', ')}`);
    }
    if (e.capability === 'anatomy') {
      if (!['Figure', 'Hero', 'Epic'].includes(e.tier)) add('ERROR', at(path), 'an Anatomy moment needs tier: Figure, Hero, or Epic', 'add the tier from references/anatomy.md');
      if (e.tier === 'Epic' && e.approved_by_user !== true) add('ERROR', at(path), 'an Anatomy Epic needs the user\'s explicit choice', 'ask the user; add approved_by_user: true only after they chose it, or plan a Hero version');
    }
    if (Object.hasOwn(e, 'asset_id') && !(typeof e.asset_id === 'string' && e.asset_id.trim())) add('ERROR', at(`${path}.asset_id`), 'asset_id must be one asset ID', 'write an ID from the asset registry in docs/content-assets.md, or use asset_ids for several');
    if (Object.hasOwn(e, 'asset_ids') && !(Array.isArray(e.asset_ids) && e.asset_ids.length && e.asset_ids.every((x) => typeof x === 'string' && x.trim()))) add('ERROR', at(`${path}.asset_ids`), 'asset_ids must be a list of asset IDs', 'write one "- <id>" line per asset, from the asset registry in docs/content-assets.md');
    if (filled(e.effort) && !EFFORTS.includes(e.effort)) add('ERROR', at(`${path}.effort`), `effort "${e.effort}" is not known`, `use one of ${EFFORTS.join(', ')}`);
    if (e.effort === 'very-heavy' && e.approved_by_user !== true) add('ERROR', at(path), 'very-heavy work needs the user\'s explicit choice', 'ask the user; add approved_by_user: true only after they chose it');
  }
  const valid = chosen.filter(({ e }) => isMap(e) && CAPABILITIES[e.capability]);
  const has = (cap, pred = () => true) => valid.some(({ e }) => e.capability === cap && pred(e));
  if (isMap(pm) && !none && Array.isArray(sup)) {
    sup.forEach((e, i) => {
      if (!isMap(e)) return;
      if (e.capability === pm.capability && norm(e.capability, e.recipe) === norm(pm.capability, pm.recipe)) add('ERROR', at(`supporting.${i}`), 'the same moment is both main and supporting', 'remove the duplicate');
      else if (filled(e.section) && e.section === pm.section && !['background-system', 'shader-background'].includes(e.capability)) add('WARN', at(`supporting.${i}.section`), `a supporting moment shares the "${e.section}" section with the main moment`, 'make sure it is never the largest thing there, or move it');
    });
  }

  // Rejected
  if (Object.hasOwn(plan, 'rejected')) {
    if (!Array.isArray(plan.rejected)) add('ERROR', at('rejected'), 'rejected must be a list (use [] for none)', 'write a list of capability and reason');
    else plan.rejected.forEach((r, i) => {
      if (!isMap(r)) { add('ERROR', at(`rejected.${i}`), 'each rejection must be a map', 'give capability and reason'); return; }
      if (!CAPABILITIES[r.capability]) add('WARN', at(`rejected.${i}.capability`), `rejected capability "${r.capability}" is not in the registry`, 'use a name from references/capability-registry.md');
      if (!filled(r.reason)) add('ERROR', at(`rejected.${i}`), `rejection of ${r.capability} has no reason`, 'add reason');
      const clash = valid.find(({ e }) => e.capability === r.capability && (!filled(r.recipe) || norm(e.capability, e.recipe) === norm(r.capability, r.recipe)));
      if (clash) add('ERROR', at(`rejected.${i}`), `${r.capability}${filled(r.recipe) ? ` (${r.recipe})` : ''} is both chosen (${clash.path}) and rejected`, 'keep one decision');
    });
  }

  // Still pages and energy
  if (filled(plan.page) && STILL_PAGE.test(String(plan.page)) && (!none || (Array.isArray(sup) && sup.length))) {
    add('ERROR', at('page'), `"${plan.page}" is a page people work in; it gets state feedback only`, 'set primary_moment to capability: none with a reason, and supporting: []');
  }
  if (energy === 'calm') {
    for (const { e, path } of valid) {
      if (['shader-background', 'background-system', 'video-motion'].includes(e.capability)) add('ERROR', at(path), `calm energy has no ${e.capability}`, 'remove it, or change the energy in the brief first');
      if (e.capability === 'scroll-motion' && ['parallax', 'pinned', 'scrub', 'horizontal'].includes(e.recipe)) add('ERROR', at(path), `calm energy has no ${e.recipe} scroll`, 'remove it, or change the energy in the brief first');
    }
    if (isMap(pm) && pm.capability === 'motion-graphics' && !['05', '06', '09'].includes(mgId(pm.recipe))) add('WARN', at('primary_moment.recipe'), 'calm energy usually has no main motion graphic other than MG-05, MG-06, or MG-09', 'check the Energy table in references/visual-director.md');
  }
  if (energy === 'lively') {
    if (has('shader-background')) add('ERROR', at('energy'), 'lively energy has no shader background', 'use a static background or a light hero parallax');
    if (has('scroll-motion', (e) => ['pinned', 'scrub'].includes(e.recipe))) add('WARN', at('energy'), 'a pinned or scrubbed scroll moment usually needs cinematic energy', 'check the Energy table in references/visual-director.md');
  }

  // Conflicts and scroll limits
  const pinned = valid.filter(({ e }) => e.capability === 'scroll-motion' && e.recipe === 'pinned');
  if (pinned.length > 1) add('ERROR', at(pinned[1].path), 'more than one pinned section', 'keep at most one pinned section per page');
  const warnPair = (a, b, msg, fix) => { if (a && b) add('WARN', at('primary_moment'), msg, fix); };
  warnPair(has('add-3d'), has('anatomy'), '3D and an Anatomy figure on one page', 'they must never both be large moments; record the limits or reject one');
  warnPair(has('add-3d'), pinned.length > 0, '3D and a pinned section on one page', 'keep it to one short section inside the performance budget');
  warnPair(has('anatomy'), has('shader-background'), 'an Anatomy figure and a shader background', 'make the background calm or still');
  warnPair(pinned.length > 0, has('scroll-motion', (e) => e.recipe === 'horizontal'), 'a pinned section and horizontal scroll', 'usually choose one');
  warnPair(has('video-motion'), has('add-3d'), 'video and 3D on one page', 'usually choose one');
  if (valid.filter(({ e }) => e.capability === 'anatomy').length > 1 && !/doc|showcase/i.test(`${plan.page} ${plan.profile}`)) add('WARN', at('supporting'), 'two Anatomy figures on one page', 'only for documentation or a showcase, with a strong reason');

  // Section plan
  if (Object.hasOwn(plan, 'section_plan')) {
    const sp = plan.section_plan;
    if (!Array.isArray(sp) || !sp.length) add('ERROR', at('section_plan'), 'section_plan is empty', 'list every section with its intensity from 0 to 3');
    else {
      sp.forEach((s, i) => {
        if (!isMap(s)) { add('ERROR', at(`section_plan.${i}`), 'each section must be a map', 'give section, intensity, background, and motion'); return; }
        if (!filled(s.section)) add('ERROR', at(`section_plan.${i}`), 'a section has no name', 'add section');
        if (!Number.isInteger(s.intensity) || s.intensity < 0 || s.intensity > 3) add('ERROR', at(`section_plan.${i}`), `intensity of "${s.section}" must be 0, 1, 2, or 3`, 'use the scale in references/backgrounds.md');
        const prev = sp[i - 1];
        if (i > 0 && isMap(prev) && prev.intensity === 3 && s.intensity === 3 && !filled(s.reason)) add('ERROR', at(`section_plan.${i}`), `"${prev.section}" and "${s.section}" are both intensity 3 in a row`, 'lower one, or add reason: the narrative reason for the sequence');
      });
      const names = sp.filter(isMap).map((s) => s.section);
      if (isMap(pm) && !none && filled(pm.section) && !names.includes(pm.section)) add('WARN', at('primary_moment.section'), `the main moment's section "${pm.section}" is not in section_plan`, 'use the same section name in both');
    }
  }

  // Budgets
  const b = plan.budgets;
  if (Object.hasOwn(plan, 'budgets')) {
    if (!isMap(b)) add('ERROR', at('budgets'), 'budgets must be a map', 'give primary_moments, supporting_moments, time, performance, and assets');
    else {
      for (const k of ['time', 'performance']) if (!filled(b[k])) add('ERROR', at('budgets'), `budgets.${k} is empty`, `write the ${k} budget for this page`);
      if (!filled(b.assets)) add('WARN', at('budgets'), 'budgets.assets is empty', 'list the assets that exist and will be used');
      if (typeof b.primary_moments === 'number' && b.primary_moments > 1) add('ERROR', at('budgets.primary_moments'), 'a page has at most one main moment', 'set primary_moments to 1, or 0 for none');
      else if (isMap(pm) && typeof b.primary_moments === 'number' && b.primary_moments !== (none ? 0 : 1)) add('WARN', at('budgets.primary_moments'), 'primary_moments does not match primary_moment', `set it to ${none ? 0 : 1}`);
      if (typeof b.supporting_moments === 'number' && b.supporting_moments > 2) add('ERROR', at('budgets.supporting_moments'), 'the page budget allows two supporting moments', 'set it to 2 or fewer');
      else if (Array.isArray(sup) && typeof b.supporting_moments === 'number' && b.supporting_moments !== sup.length) add('WARN', at('budgets.supporting_moments'), 'supporting_moments does not match the supporting list', `set it to ${sup.length}`);
    }
  }

  // Fallbacks
  const fb = plan.fallbacks;
  if (Object.hasOwn(plan, 'fallbacks')) {
    if (!isMap(fb)) add('ERROR', at('fallbacks'), 'fallbacks must be a map', 'give mobile, reduced_motion, no_javascript, and no_webgl');
    else {
      for (const k of ['mobile', 'reduced_motion', 'no_javascript', 'no_webgl']) if (!filled(fb[k])) add('ERROR', at('fallbacks'), `fallbacks.${k} is missing`, `describe what the visitor sees (${k.replace('_', ' ')})`);
      const webgl = valid.filter(({ e }) => CAPABILITIES[e.capability].webgl);
      if (webgl.length && filled(fb.no_webgl) && NOT_USED.test(String(fb.no_webgl).trim())) add('ERROR', at('fallbacks.no_webgl'), `${webgl.map(({ e }) => e.capability).join(' and ')} uses WebGL, so no_webgl needs a real fallback`, 'describe the poster or static version shown when WebGL fails');
    }
  }
  for (const { e, path } of valid) {
    if (e.capability !== 'add-3d') continue;
    const text = JSON.stringify([e, fb ?? null, plan.verification ?? null]).toLowerCase();
    if (!text.includes('poster')) add('ERROR', at(path), '3D has no poster', 'add the poster image to limits or fallbacks (it shows first and when WebGL fails)');
  }

  // Verification, downgrade, stop conditions
  if (Object.hasOwn(plan, 'verification') && (!Array.isArray(plan.verification) || !plan.verification.filter(filled).length)) add('ERROR', at('verification'), 'verification is empty', 'list the checks that prove the plan on the rendered page');
  const dr = plan.downgrade_rules;
  if (!Array.isArray(dr) || !dr.length) add('WARN', at('downgrade_rules'), 'no downgrade rules', 'add condition and action pairs from the downgrade order in references/visual-director.md');
  else dr.forEach((d, i) => { if (!isMap(d) || !filled(d.condition) || !filled(d.action)) add('ERROR', at(`downgrade_rules.${i}`), 'a downgrade rule needs condition and action', 'fill both'); });
  if (Object.hasOwn(plan, 'stop_conditions')) {
    const sc = plan.stop_conditions;
    if (!Array.isArray(sc)) add('ERROR', at('stop_conditions'), 'stop_conditions must be a list', 'write kind and condition entries');
    else {
      sc.forEach((s, i) => {
        if (!isMap(s)) { add('ERROR', at(`stop_conditions.${i}`), 'each stop condition needs kind and condition', `use kind: one of ${STOP_KINDS.join(', ')}`); return; }
        if (!STOP_KINDS.includes(s.kind)) add('ERROR', at(`stop_conditions.${i}`), `stop condition kind "${s.kind}" is not known`, `use one of ${STOP_KINDS.join(', ')}`);
        if (!filled(s.condition)) add('ERROR', at(`stop_conditions.${i}`), 'a stop condition has no condition', 'describe when to stop and ask');
      });
      const kinds = sc.filter(isMap).map((s) => s.kind);
      for (const k of ['cost', 'license']) if (!kinds.includes(k)) add('ERROR', at('stop_conditions'), `no "${k}" stop condition`, `add kind: ${k} with when to stop and ask`);
      if (has('anatomy') && !kinds.includes('publication')) add('ERROR', at('stop_conditions'), 'the plan uses Anatomy but has no "publication" stop condition', 'add kind: publication (gallery publishing only when the user asks)');
    }
  }
  return filled(plan.page) ? String(plan.page) : null;
}

// ---------- CLI ----------

// All plan checks for one file, as findings with the file path shown relative to `base`. Used by the CLI
// below and by check-project.mjs, so a project check runs the same checks as this script.
export function checkExperiencePlan(file, base = process.cwd()) {
  const shown = relative(base, file).split('\\').join('/') || file;
  const findings = [];
  const pages = new Map();
  const blocks = yamlBlocks(readFileSync(file, 'utf8'));
  for (const blk of blocks) {
    const add = (level, line, message, fix) => findings.push({ level, file: shown, line, message, fix });
    const { value, lines, errors } = parseYaml(blk.text, blk.firstLine);
    for (const e of errors) add('ERROR', e.n, e.message, 'keep to the YAML subset in references/visual-director.md');
    const page = checkPlan(value, lines, (lvl, line, msg, fix) => add(lvl, line === 1 ? blk.firstLine : line, msg, fix));
    if (page) {
      if (pages.has(page)) add('ERROR', blk.firstLine, `page "${page}" has two plans`, 'merge them into one block');
      pages.set(page, blk.firstLine);
    }
  }
  return { blocks: blocks.length, pages, shown, findings };
}

function main() {
  const { values, positionals } = cliArgs('validate-experience-plan', process.argv.slice(2), { booleans: ['json'] });
  const asJson = values.json === true;
  const target = resolve(positionals[0] ?? '.');
  const file = existsSync(target) && statSync(target).isFile() ? target : join(target, 'docs', 'experience-plan.md');
  if (!existsSync(file)) { console.error(`No experience plan: ${file} is missing.`); process.exit(2); }
  const { blocks, pages, shown, findings } = checkExperiencePlan(file);
  if (!blocks) { console.error(`No yaml block in ${file}; the plan has one per page.`); process.exit(2); }
  const errors = findings.filter((f) => f.level === 'ERROR').length;
  const warnings = findings.filter((f) => f.level === 'WARN').length;
  if (asJson) console.log(JSON.stringify({ tool: 'validate-experience-plan', file: shown, pages: [...pages.keys()], errors, warnings, findings }, null, 2));
  else {
    for (const f of findings) console.log(`${f.level} ${f.file}:${f.line}: ${f.message}\n  fix: ${f.fix}`);
    console.log(`Summary: ${pages.size} page plan(s), ${errors} error(s), ${warnings} warning(s).`);
  }
  process.exit(errors ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) runCli('validate-experience-plan', main);
