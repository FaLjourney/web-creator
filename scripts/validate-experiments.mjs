#!/usr/bin/env node
// Read-only check of a project's growth experiments (docs/experiments.md), written by the growth-experiments
// skill: the headings, the eligibility gate, the funnel events and their verification, and each experiment's
// hypothesis, one primary metric, guardrails, variants and split, sample size against its baseline and minimum
// effect, duration against the eligible traffic, stop rule, owner and dates, results (sample ratio, interval,
// guardrails) against the decision, cleanup, and experiments running on the same page and unit.
// It checks that the recorded numbers agree with each other; it cannot check that the data is right.
// Usage: node validate-experiments.mjs [project-root] [--today=YYYY-MM-DD] [--json]
// Exit codes: 0 = no errors, 1 = errors found, 2 = nothing to check (no docs/experiments.md), 3 = the check could
// not run (an unknown option, a --today that is not a real date, or input it could not read).
// Uses only the Node.js standard library (Node 18 or newer). Writes nothing and changes nothing.
// The YAML subset is the one in references/experiment-design.md ("Experiments format").

import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseYaml, yamlBlocks } from './validate-experience-plan.mjs';
import { filled, filledText, isDate, cliArgs, runCli, EXIT_COULD_NOT_RUN, startsWithWord } from './lib/cli.mjs';

// Must match the tables in references/experiment-design.md (a test checks this).
export const STATUSES = ['idea', 'ready', 'running', 'analyzing', 'decided', 'stopped'];
export const UNITS = ['user', 'account', 'session', 'device'];
export const DECISIONS = ['ship', 'iterate', 'kill', 'inconclusive'];
export const OUTCOMES = ['ok', 'harmed', 'not-measured'];
export const DIRECTIONS = ['increase', 'decrease'];
export const GATE = ['site_live', 'events_verified', 'conversion_defined', 'baseline_known', 'variants_safe', 'changes_a_decision', 'risks_guarded'];
export const HEADINGS = ['Funnel and instrumentation', 'Backlog', 'Active experiment', 'Results', 'Decisions and lessons'];
export const DEFAULT_MAX_DAYS = 42;
const TOP_KEYS = ['version', 'eligibility', 'funnel', 'experiments'];
const EXP_KEYS = ['id', 'status', 'page', 'hypothesis', 'variants', 'primary_metric', 'primary_metric_reason', 'direction', 'guardrails', 'diagnostics', 'segments',
  'unit', 'split', 'baseline_rate', 'mde', 'alpha', 'power', 'sample_per_variant', 'eligible_daily', 'min_days', 'max_days', 'max_days_reason', 'stop_rule',
  'exclusions', 'owner', 'start', 'analysis_date', 'flag', 'cleanup_by', 'overlap_note', 'result', 'decision', 'decision_reason', 'decided_by', 'cleanup',
  'stop_reason', 'lessons'];
const ID = /^EXP-\d{3,}$/;
const LATER = { idea: 0, ready: 1, running: 2, analyzing: 3, decided: 4, stopped: 2 };

const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const num = (v) => typeof v === 'number' && Number.isFinite(v);
const read = (p) => readFileSync(p, 'utf8');
const days = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

// ---------- Statistics (two-sided tests on proportions) ----------

// Standard normal quantile (Acklam's rational approximation, relative error below 1.2e-9).
export function normInv(p) {
  if (!(p > 0 && p < 1)) return NaN;
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const lo = 0.02425;
  let x;
  if (p < lo) { const q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  else if (p <= 1 - lo) { const q = p - 0.5; const r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  else { const q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  return x;
}

// Units per variant for a two-sided test of two proportions: baseline rate p1, relative minimum effect mde, in the
// wanted direction (a decrease of 20 % from 0.05 aims at 0.04). NaN when the target rate is not between 0 and 1.
export const targetRate = (p1, mde, direction = 'increase') => p1 * (direction === 'decrease' ? 1 - mde : 1 + mde);
export function sampleSizePerVariant(p1, mde, alpha = 0.05, power = 0.8, direction = 'increase') {
  const p2 = targetRate(p1, mde, direction);
  if (!(p2 > 0 && p2 < 1) || !(p1 > 0 && p1 < 1)) return NaN;
  const pBar = (p1 + p2) / 2;
  const za = normInv(1 - alpha / 2);
  const zb = normInv(power);
  const n = (za * Math.sqrt(2 * pBar * (1 - pBar)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2 / (p2 - p1) ** 2;
  return Math.ceil(n);
}

// Difference of two proportions (variant minus control) with its two-sided confidence interval (unpooled).
export function differenceInterval(x1, n1, x2, n2, alpha = 0.05) {
  const p1 = x1 / n1;
  const p2 = x2 / n2;
  const se = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
  const z = normInv(1 - alpha / 2);
  return { difference: p2 - p1, low: p2 - p1 - z * se, high: p2 - p1 + z * se };
}

// Regularized upper incomplete gamma Q(a, x) (Numerical Recipes gser and gcf).
function gammaQ(a, x) {
  if (x <= 0) return 1;
  const gln = lnGamma(a);
  if (x < a + 1) {
    let sum = 1 / a; let del = sum; let ap = a;
    for (let n = 0; n < 500; n++) { ap += 1; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-14) break; }
    return 1 - sum * Math.exp(-x + a * Math.log(x) - gln);
  }
  let b = x + 1 - a; let c = 1e300; let d = 1 / b; let h = d;
  for (let i = 1; i < 500; i++) {
    const an = -i * (i - a); b += 2;
    d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d; const del = d * c; h *= del;
    if (Math.abs(del - 1) < 1e-14) break;
  }
  return Math.exp(-x + a * Math.log(x) - gln) * h;
}
function lnGamma(z) {
  const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = z; const t = z + 5.5 - (z + 0.5) * Math.log(z + 5.5);
  let s = 1.000000000190015;
  for (const c of g) s += c / ++y;
  return -t + Math.log((2.5066282746310005 * s) / z);
}

// Sample ratio mismatch: chi-square test of the units per variant against the planned split (percentages).
export function srmPValue(units, split) {
  const total = units.reduce((s, u) => s + u, 0);
  const shares = split.reduce((s, x) => s + x, 0);
  const chi = units.reduce((s, u, i) => { const e = (total * split[i]) / shares; return s + ((u - e) ** 2) / e; }, 0);
  return gammaQ((units.length - 1) / 2, chi / 2);
}

// ---------- Checks ----------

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

// Returns { found, experiments, running, findings }. Each finding is { level, file, line, message, fix }.
export function checkExperiments(root, { today } = {}) {
  const day = today ?? new Date().toISOString().slice(0, 10);
  const findings = [];
  const relp = (p) => relative(root, p).split('\\').join('/') || '.';
  const add = (level, file, line, message, fix) => findings.push({ level, file: relp(file), line, message, fix });
  const path = join(root, 'docs', 'experiments.md');
  const out = { found: existsSync(path), experiments: 0, running: 0, findings };
  if (!out.found) return out;
  const text = read(path);
  const inFence = fenceTracker();
  const titles = text.split(/\r?\n/).filter((t) => !inFence(t)).map((t) => t.match(/^##\s+(.*?)\s*$/)?.[1]).filter(Boolean).map((h) => h.toLowerCase());
  for (const h of HEADINGS) if (!titles.some((t) => startsWithWord(t, h))) add('ERROR', path, 1, `heading "## ${h}" is missing`, 'restore it from references/experiments-template.md; the text under it may be in any language');

  let eligibility = null; let funnel = null;
  const exps = [];
  for (const b of yamlBlocks(text)) {
    const { value: v, lines, errors } = parseYaml(b.text, b.firstLine);
    for (const e of errors) add('ERROR', path, e.n, e.message, 'keep to the YAML subset in references/experiment-design.md');
    if (v === null) continue;
    const at = (p) => lines.get(p) ?? lines.get(p.split('.').slice(0, 3).join('.')) ?? lines.get(p.split('.').slice(0, 2).join('.')) ?? lines.get(p.split('.')[0]) ?? b.firstLine;
    if (!isMap(v)) { add('ERROR', path, b.firstLine, 'the yaml block is not a map of fields', 'start it with "eligibility:", "funnel:", or "experiments:"'); continue; }
    for (const k of Object.keys(v)) if (!TOP_KEYS.includes(k)) add('WARN', path, at(k), `unknown field "${k}"`, `use ${TOP_KEYS.join(', ')}`);
    if (Object.hasOwn(v, 'version') && v.version !== 1) add('ERROR', path, at('version'), 'version must be 1', 'write "version: 1"');
    if (Object.hasOwn(v, 'eligibility')) eligibility = { v: v.eligibility, at };
    if (Object.hasOwn(v, 'funnel')) funnel = { v: v.funnel, at };
    if (Object.hasOwn(v, 'experiments')) {
      if (!Array.isArray(v.experiments)) add('ERROR', path, at('experiments'), 'experiments must be a list', 'write one "- id: EXP-001" entry per experiment');
      else v.experiments.forEach((e, i) => exps.push({ e, at: (k) => at(k ? `experiments.${i}.${k}` : `experiments.${i}`) }));
    }
  }
  out.experiments = exps.length;
  const active = exps.filter(({ e }) => isMap(e) && ['ready', 'running', 'analyzing'].includes(e.status));

  // Eligibility gate and funnel
  if (!eligibility) { if (active.length) add('ERROR', path, 1, 'no eligibility block', 'check the gate in references/growth-experiments.md before any experiment is ready'); }
  else if (!isMap(eligibility.v)) add('ERROR', path, eligibility.at('eligibility'), 'eligibility must be a map', 'write the gate fields from the template');
  else {
    const g = eligibility.v;
    const failed = GATE.filter((k) => g[k] !== true);
    for (const k of GATE) if (typeof g[k] !== 'boolean') add('ERROR', path, eligibility.at(`eligibility.${k}`), `eligibility.${k} must be true or false`, 'answer each gate question with true or false');
    if (!filled(g.decision_owner)) add(active.length ? 'ERROR' : 'WARN', path, eligibility.at('eligibility'), 'eligibility.decision_owner is missing', 'name the person who decides ship, iterate, or kill');
    if (!filled(g.checked) || !isDate(g.checked)) add('WARN', path, eligibility.at('eligibility.checked'), 'eligibility.checked has no date', 'write the date the gate was checked (YYYY-MM-DD)');
    if (failed.length && active.length) add('ERROR', path, eligibility.at('eligibility'), `the eligibility gate fails (${failed.join(', ')}) but an experiment is ${active[0].e.status}`, 'fix the foundation first (instrumentation, copy, speed, the offer) and set the experiment back to idea; see "Low traffic" in references/growth-experiments.md');
    if (g.events_verified === true) {
      if (!Array.isArray(funnel?.v) || !funnel.v.length) add('ERROR', path, eligibility.at('eligibility.events_verified'), 'events_verified is true but there is no funnel', 'list the funnel steps with their events and how each was verified');
    }
  }
  if (funnel && Array.isArray(funnel.v)) {
    funnel.v.forEach((s, i) => {
      const at = (k) => funnel.at(k ? `funnel.${i}.${k}` : `funnel.${i}`);
      if (!isMap(s)) { add('ERROR', path, at(), 'each funnel step must be a map', 'give step, event, unit, and verified'); return; }
      const name = `funnel step "${s.step ?? i + 1}"`;
      if (!filled(s.event)) add('ERROR', path, at(), `${name} has no event`, 'name the event that counts this step');
      if (filled(s.unit) && !UNITS.includes(s.unit)) add('ERROR', path, at('unit'), `${name} has unknown unit "${s.unit}"`, `use ${UNITS.join(', ')}`);
      if (!filled(s.verified)) add(eligibility?.v?.events_verified === true ? 'ERROR' : 'WARN', path, at(), `${name} has no verification`, 'write the date and how the event was seen arriving (live view, network panel, or a database row)');
    });
  } else if (funnel) add('ERROR', path, funnel.at('funnel'), 'funnel must be a list of steps', 'write one "- step: ..." entry per step');

  // Experiments
  const seen = new Map();
  for (const { e, at } of exps) {
    if (!isMap(e)) { add('ERROR', path, at(), 'each experiment must be a map', 'give id, status, hypothesis, and primary_metric at least'); continue; }
    const name = filled(e.id) ? `experiment ${e.id}` : `the experiment at line ${at()}`;
    for (const k of Object.keys(e)) if (!EXP_KEYS.includes(k)) add('WARN', path, at(k), `${name} has unknown field "${k}"`, 'check the spelling against references/experiment-design.md');
    if (!filled(e.id) || !ID.test(String(e.id))) add('ERROR', path, at('id'), `${name}: id must look like EXP-001`, 'number experiments EXP-001, EXP-002, ...');
    else if (seen.has(e.id)) add('ERROR', path, at('id'), `${name} is listed twice`, 'keep one entry per experiment and update it');
    else seen.set(e.id, e);
    if (!STATUSES.includes(e.status)) { add('ERROR', path, at('status'), `${name}: status ${filled(e.status) ? `"${e.status}" is not known` : 'is missing'}`, `use ${STATUSES.join(', ')}`); continue; }
    const level = LATER[e.status];
    const TEXT = new Set(['hypothesis', 'primary_metric']);
    const need = (k, why, from = 1) => { if (level >= from && !(TEXT.has(k) ? filledText(e[k]) : filled(e[k]))) add('ERROR', path, at(), `${name} (${e.status}) has no ${k}`, why); };
    need('hypothesis', 'write "Because <evidence>, changing <one thing> for <audience> will increase <primary metric>, without hurting <guardrails>"', 0);
    if (Array.isArray(e.primary_metric)) add('ERROR', path, at('primary_metric'), `${name} has ${e.primary_metric.length} primary metrics`, 'choose one primary metric that decides; move the others to guardrails or diagnostics');
    else need('primary_metric', 'name the one metric that decides, for example "completed sign-ups per eligible visitor"', 0);
    if (typeof e.primary_metric === 'string' && /\bclick/i.test(e.primary_metric) && !filled(e.primary_metric_reason)) add('WARN', path, at('primary_metric'), `${name}: a click is rarely the outcome that matters`, 'use the completed action (sign-up, purchase, booking), or write why in primary_metric_reason');
    if (filled(e.direction) && !DIRECTIONS.includes(e.direction)) add('ERROR', path, at('direction'), `${name}: direction "${e.direction}" is not known`, `use ${DIRECTIONS.join(' or ')}`);
    if (level < 1) continue;

    // Design (ready and later)
    const variants = Array.isArray(e.variants) ? e.variants.filter(isMap) : [];
    if (variants.length < 2) add('ERROR', path, at('variants'), `${name} needs a control and at least one variant`, 'list variants with id and change; the first is the control');
    const vids = variants.map((x) => String(x.id ?? ''));
    const dupes = [...new Set(vids.filter((id, i) => id && vids.indexOf(id) !== i))];
    if (dupes.length) add('ERROR', path, at('variants'), `${name}: variant id ${dupes.map((d) => `"${d}"`).join(', ')} is used twice`, 'give each variant its own id; results are keyed by it');
    // More than one variant against the control: each comparison uses alpha divided by their number (Bonferroni).
    const comparisons = Math.max(1, variants.length - 1);
    const direction = e.direction === 'decrease' ? 'decrease' : 'increase';
    if (variants.some((x) => !filled(x.id) || !filled(x.change))) add('ERROR', path, at('variants'), `${name}: every variant needs id and change`, 'describe the one idea each variant changes');
    if (!Array.isArray(e.guardrails) || !e.guardrails.filter(filled).length) add('ERROR', path, at(), `${name} (${e.status}) has no guardrails`, 'name the harm that must not happen (refunds, activation, complaints, errors)');
    if (!UNITS.includes(e.unit)) add('ERROR', path, at('unit'), `${name}: unit ${filled(e.unit) ? `"${e.unit}" is not known` : 'is missing'}`, `use ${UNITS.join(', ')}`);
    for (const k of ['stop_rule', 'owner', 'exclusions']) need(k, { stop_rule: 'write when the analysis happens and the only reasons to stop early (harm, a bug, a legal or privacy risk)', owner: 'name who owns the experiment', exclusions: 'say how bots, staff, and internal traffic are excluded' }[k]);
    need('cleanup_by', 'set the date the losing variant and the flag are removed');
    if (filled(e.cleanup_by) && !isDate(e.cleanup_by)) add('ERROR', path, at('cleanup_by'), `${name}: cleanup_by "${e.cleanup_by}" is not a real date`, 'write YYYY-MM-DD');
    const split = Array.isArray(e.split) ? e.split : null;
    if (!split || !split.every(num) || split.length !== variants.length) add('ERROR', path, at('split'), `${name}: split must list one share per variant`, 'for example 50 and 50, in the order of the variants');
    else if (split.some((x) => x <= 0 || x >= 100)) add('ERROR', path, at('split'), `${name}: split ${split.join('/')} has a share that is not between 0 and 100`, 'give every variant a positive share; the shares add up to 100');
    else if (Math.abs(split.reduce((s, x) => s + x, 0) - 100) > 0.001) add('ERROR', path, at('split'), `${name}: split adds up to ${split.reduce((s, x) => s + x, 0)}, not 100`, 'write percentages that add up to 100');
    // A value that is written but not a number is an error, not a silent fall back to the default.
    for (const k of ['alpha', 'power']) if (filled(e[k]) && !num(e[k])) add('ERROR', path, at(k), `${name}: ${k} "${e[k]}" is not a number`, `write a number, or leave ${k} out for the default (${k === 'alpha' ? 0.05 : 0.8})`);
    const alpha = num(e.alpha) ? e.alpha : 0.05;
    const power = num(e.power) ? e.power : 0.8;
    if (!(alpha > 0 && alpha < 0.5)) add('ERROR', path, at('alpha'), `${name}: alpha ${e.alpha} is not between 0 and 0.5`, 'use 0.05 unless the owner chose otherwise');
    if (!(power > 0.5 && power < 1)) add('ERROR', path, at('power'), `${name}: power ${e.power} is not between 0.5 and 1`, 'use 0.8 unless the owner chose otherwise');
    const okRate = num(e.baseline_rate) && e.baseline_rate > 0 && e.baseline_rate < 1;
    const okMde = num(e.mde) && e.mde > 0;
    if (!okRate) add('ERROR', path, at('baseline_rate'), `${name}: baseline_rate must be a rate between 0 and 1`, 'measure the current rate of the primary metric first, for example 0.042');
    if (!okMde) add('ERROR', path, at('mde'), `${name}: mde must be a positive relative effect`, 'write the smallest change worth acting on, for example 0.15 for 15 %');
    if (!num(e.sample_per_variant) || e.sample_per_variant <= 0) add('ERROR', path, at('sample_per_variant'), `${name}: sample_per_variant is missing`, 'compute it with the formula in references/experiment-design.md');
    else if (okRate && okMde) {
      const target = targetRate(e.baseline_rate, e.mde, direction);
      if (!(target > 0 && target < 1)) add('ERROR', path, at('mde'), `${name}: a ${Math.round(e.mde * 1000) / 10} % ${direction} from ${e.baseline_rate} aims at a rate of ${Math.round(target * 10000) / 10000}, which is not between 0 and 1`, 'write the smallest relative change worth acting on; a decrease is below 1 (100 %)');
      else {
        const n = sampleSizePerVariant(e.baseline_rate, e.mde, alpha / comparisons, power, direction);
        const per = comparisons > 1 ? ` with alpha ${alpha}/${comparisons} for ${comparisons} comparisons` : '';
        if (e.sample_per_variant < n * 0.95) add('ERROR', path, at('sample_per_variant'), `${name}: ${e.sample_per_variant} per variant is too few to detect a ${Math.round(e.mde * 1000) / 10} % ${direction} from ${e.baseline_rate}${per} (about ${n} needed)`, 'record the computed sample, or test a bigger change');
      }
    }
    if (!num(e.eligible_daily) || e.eligible_daily <= 0) add('ERROR', path, at('eligible_daily'), `${name}: eligible_daily is missing`, 'write the eligible units per day for all variants together, from analytics');
    if (!num(e.min_days) || e.min_days <= 0) add('ERROR', path, at('min_days'), `${name}: min_days is missing`, 'run for whole weeks: at least 7 days, usually 14');
    else if (e.min_days < 7) add('WARN', path, at('min_days'), `${name} runs for ${e.min_days} days`, 'cover at least one full week, so weekdays and weekends are both in');
    const maxDays = num(e.max_days) ? e.max_days : DEFAULT_MAX_DAYS;
    if (num(e.max_days) && e.max_days > DEFAULT_MAX_DAYS && !filled(e.max_days_reason)) add('WARN', path, at('max_days'), `${name} allows ${e.max_days} days`, 'longer tests lose users to cleared cookies and outside changes; write max_days_reason');
    let needed = null;
    if (num(e.sample_per_variant) && num(e.eligible_daily) && e.eligible_daily > 0 && split && split.length === variants.length && split.every((x) => num(x) && x > 0)) {
      needed = Math.ceil(Math.max(...split.map((s) => e.sample_per_variant / (e.eligible_daily * s / 100))));
      if (needed > maxDays) add(['ready', 'running'].includes(e.status) ? 'ERROR' : 'WARN', path, at('eligible_daily'), `${name} needs about ${needed} days to reach its sample, more than ${maxDays}`, 'this is not a feasible A/B test: test a bigger change, fix a proven leak, or run usability tests; see "Low traffic" in references/growth-experiments.md');
    }

    // Running and later
    if (level >= 2) {
      for (const k of ['start', 'analysis_date']) {
        if (!filled(e[k]) || !isDate(e[k])) add('ERROR', path, at(k), `${name} (${e.status}) has no ${k} date, or it is not a real date`, 'write YYYY-MM-DD');
      }
      if (isDate(e.start) && isDate(e.analysis_date)) {
        const span = days(e.start, e.analysis_date);
        const want = Math.max(num(e.min_days) ? e.min_days : 0, needed ?? 0);
        if (span < want) add('ERROR', path, at('analysis_date'), `${name}: the analysis is ${span} days after the start, but the plan needs ${want}`, 'move the analysis date; reading early is peeking');
        if (e.status === 'running' && e.analysis_date < day) add('WARN', path, at('analysis_date'), `${name} is still running after its analysis date ${e.analysis_date}`, 'analyze it now and decide, or record why it was extended');
      }
      if (e.status === 'running') out.running++;
    }
    if (e.status === 'stopped') {
      need('stop_reason', 'write what went wrong (harm to a guardrail, a bug, a legal or privacy risk)', 2);
      if (!filled(e.cleanup)) add('ERROR', path, at(), `${name} was stopped but has no cleanup`, 'remove the variant and the flag, and write what was removed and where');
    }

    // Result and decision
    if (level >= 3 && e.status !== 'stopped') {
      const r = e.result;
      if (!isMap(r)) add('ERROR', path, at(), `${name} (${e.status}) has no result`, 'record units and rates per variant, the comparison with its interval, and the guardrails');
      else {
        const units = isMap(r.units) ? vids.map((id) => r.units[id]) : [];
        if (!isMap(r.units) || units.some((u) => !num(u) || u < 0)) add('ERROR', path, at('result.units'), `${name}: result.units needs a number for each variant (${vids.join(', ')})`, 'write the units assigned to each variant');
        else if (split && split.length === units.length && units.every((u) => u > 0)) {
          const p = srmPValue(units, split);
          if (p < 0.001) add('ERROR', path, at('result.units'), `${name}: sample ratio mismatch (p = ${p.toExponential(1)}): the units do not match the ${split.join('/')} split`, 'find the assignment or tracking problem before reading the result; see "Sample ratio" in references/experiment-analysis.md');
        }
        if (isMap(r.rates)) for (const [k, x] of Object.entries(r.rates)) if (!num(x) || x < 0 || x > 1) add('ERROR', path, at(`result.rates.${k}`), `${name}: rate for ${k} must be between 0 and 1`, 'write the rate, not a percentage');
        const comps = Array.isArray(r.comparisons) ? r.comparisons : [];
        if (!comps.length) add('ERROR', path, at('result'), `${name}: result has no comparisons`, 'write each variant against the control with difference, ci_low, and ci_high');
        else {
          // One comparison per variant against the control: a missing one hides a variant's result, and a second
          // one lets a decision pick the interval it likes.
          const named = comps.filter(isMap).map((c) => String(c.variant));
          for (const v of vids.slice(1)) {
            const n = named.filter((x) => x === v).length;
            if (n === 0) add('ERROR', path, at('result.comparisons'), `${name}: variant ${v} has no comparison with the control`, 'write one comparison per variant, also for a variant that lost');
            else if (n > 1) add('ERROR', path, at('result.comparisons'), `${name}: variant ${v} has ${n} comparisons`, 'keep one comparison per variant, computed once from the planned analysis');
          }
        }
        // Units and rates are the evidence; when they are written, every interval is recomputed from them, whatever
        // result.method says, so naming a method cannot carry an interval the data does not support.
        const recomputable = (v) => [r.units?.[vids[0]], r.units?.[v], r.rates?.[vids[0]], r.rates?.[v]].every(num);
        for (const c of comps) {
          if (!isMap(c) || !vids.slice(1).includes(String(c.variant))) { add('ERROR', path, at('result.comparisons'), `${name}: a comparison names no known variant`, `use one of ${vids.slice(1).join(', ')}`); continue; }
          if (![c.difference, c.ci_low, c.ci_high].every(num)) add('ERROR', path, at('result.comparisons'), `${name}: comparison ${c.variant} needs difference, ci_low, and ci_high as numbers`, 'write the absolute difference and its interval (references/experiment-analysis.md)');
          else if (!(c.ci_low <= c.difference && c.difference <= c.ci_high)) add('ERROR', path, at('result.comparisons'), `${name}: comparison ${c.variant} has its difference outside its interval`, 'recompute the interval');
          else {
            // Recompute the difference and its interval from the written units and rates, so an interval that is
            // narrower or shifted from what the data supports cannot carry a decision.
            const [n1, n2] = [r.units?.[vids[0]], r.units?.[String(c.variant)]];
            const [p1, p2] = [r.rates?.[vids[0]], r.rates?.[String(c.variant)]];
            if ([n1, n2, p1, p2].every(num) && n1 > 0 && n2 > 0 && [p1, p2].every((x) => x >= 0 && x <= 1)) {
              const ci = differenceInterval(p1 * n1, n1, p2 * n2, n2, alpha / comparisons);
              const width = ci.high - ci.low;
              const tol = Math.max(0.0015, width * 0.1);
              const round = (x) => Math.round(x * 10000) / 10000;
              const shown = `${round(ci.difference)} (${round(ci.low)} to ${round(ci.high)}${comparisons > 1 ? `, alpha ${alpha}/${comparisons}` : ''})`;
              if (Math.abs(c.difference - ci.difference) > tol) add('ERROR', path, at('result.comparisons'), `${name}: comparison ${c.variant} says ${c.difference}, but the units and rates give ${shown}`, 'recompute with differenceInterval in this script (references/experiment-analysis.md)');
              else if (c.ci_high - c.ci_low < width * 0.8 || Math.abs(c.ci_low - ci.low) > tol || Math.abs(c.ci_high - ci.high) > tol) add('ERROR', path, at('result.comparisons'), `${name}: comparison ${c.variant} has the interval ${c.ci_low} to ${c.ci_high}, but the units and rates give ${shown}`, 'recompute the interval; a narrower interval than the data supports is not evidence');
            } else add('WARN', path, at('result'), `${name}: comparison ${c.variant} cannot be recomputed`, 'write units and rates for the control and each variant; a method named in result.method does not replace them');
          }
        }
        const outcomes = Array.isArray(r.guardrails) ? r.guardrails.filter(isMap) : [];
        for (const g of outcomes) if (!OUTCOMES.includes(g.outcome)) add('ERROR', path, at('result.guardrails'), `${name}: guardrail "${g.metric ?? '?'}" has outcome "${g.outcome ?? ''}"`, `use ${OUTCOMES.join(', ')}`);
        const planned = Array.isArray(e.guardrails) ? e.guardrails.filter(filled).map(String) : [];
        const unreported = planned.filter((g) => !outcomes.some((o) => String(o.metric ?? '').trim() === g.trim()));
        const shipping = e.status === 'decided' && e.decision === 'ship';
        for (const g of unreported) add(shipping ? 'ERROR' : 'WARN', path, at('result.guardrails'), `${name}: guardrail "${g}" has no outcome${shipping ? ', and the experiment ships' : ''}`, shipping ? 'record ok, harmed, or not-measured for every planned guardrail before shipping; an unreported guardrail is not a safe one' : 'record ok, harmed, or not-measured for every planned guardrail');

        if (e.status === 'decided') {
          if (!DECISIONS.includes(e.decision)) add('ERROR', path, at('decision'), `${name}: decision ${filled(e.decision) ? `"${e.decision}" is not known` : 'is missing'}`, `use ${DECISIONS.join(', ')}`);
          for (const k of ['decision_reason', 'decided_by']) need(k, k === 'decided_by' ? 'name who decided' : 'write why, in one or two sentences', 4);
          if (e.decision === 'ship') {
            const up = (e.direction ?? 'increase') === 'increase';
            const wins = comps.filter((c) => isMap(c) && [c.ci_low, c.ci_high].every(num) && (up ? c.ci_low > 0 : c.ci_high < 0));
            if (comps.length && !wins.length) add('ERROR', path, at('decision'), `${name} ships, but no comparison's interval excludes zero in the wanted direction`, 'an interval that includes zero is not a win: decide inconclusive, iterate, or kill');
            for (const c of wins) if (!recomputable(String(c.variant))) add('ERROR', path, at('decision'), `${name} ships on comparison ${c.variant}, whose interval the units and rates cannot recompute`, 'write units and rates for the control and the variant; a win is checked from the data, never taken from result.method');
            const base = r.rates?.[vids[0]];
            for (const c of wins) {
              const rel = num(base) && base > 0 && num(c.difference) ? Math.abs(c.difference) / base : null;
              if (rel !== null && num(e.mde) && rel < e.mde) add('WARN', path, at('decision'), `${name}: ${c.variant} changed the primary metric by ${Math.round(rel * 1000) / 10} % relative, less than the ${Math.round(e.mde * 1000) / 10} % the plan called worth acting on`, 'say in decision_reason why the smaller effect is still worth shipping and keeping the code for');
            }
            if (outcomes.some((g) => g.outcome === 'harmed')) add('ERROR', path, at('decision'), `${name} ships although a guardrail was harmed`, 'kill or iterate, or have the owner accept the harm explicitly in docs/decisions.md and decide again');
            if (outcomes.some((g) => g.outcome === 'not-measured')) add('ERROR', path, at('decision'), `${name} ships with a guardrail that was not measured`, 'measure it, or do not ship');
            if (num(e.sample_per_variant) && isMap(r.units) && units.some((u) => num(u) && u < e.sample_per_variant)) add('ERROR', path, at('decision'), `${name} ships before every variant reached ${e.sample_per_variant} units`, 'wait for the planned sample; stopping when the result looks good makes it untrustworthy');
          }
        }
      }
    }
    if (e.status === 'decided') {
      if (!filled(e.cleanup) && !filled(e.cleanup_by)) add('ERROR', path, at(), `${name} is decided but has no cleanup`, 'remove the losing variant and the flag, or set cleanup_by');
      else if (!filled(e.cleanup) && isDate(e.cleanup_by) && e.cleanup_by < day) add('WARN', path, at('cleanup_by'), `${name}: experiment code was due for removal on ${e.cleanup_by}`, 'remove the losing variant and the flag, and write what was removed in cleanup');
      if (!filled(e.lessons)) add('WARN', path, at(), `${name} is decided but records no lesson`, 'write what was learned, also when it lost');
    }
  }

  // Experiments running on the same page and unit
  const live = exps.filter(({ e }) => isMap(e) && e.status === 'running');
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i].e; const b = live[j].e;
    if (filled(a.page) && String(a.page) === String(b.page) && a.unit === b.unit && !filled(a.overlap_note) && !filled(b.overlap_note)) {
      add('ERROR', path, live[j].at(), `experiments ${a.id} and ${b.id} both run on ${a.page} for the same ${a.unit}s`, 'run them one after the other, or write overlap_note on how they are kept apart');
    }
  }
  return out;
}

// ---------- CLI ----------

function main() {
  const { values, positionals } = cliArgs('validate-experiments', process.argv.slice(2), { booleans: ['json'], strings: ['today'] });
  const asJson = values.json === true;
  const today = values.today;
  if (today !== undefined && !isDate(today)) { console.error(`validate-experiments: --today "${today}" is not a real date (YYYY-MM-DD).`); process.exit(EXIT_COULD_NOT_RUN); }
  const root = resolve(positionals[0] ?? '.');
  if (!existsSync(root) || !statSync(root).isDirectory()) { console.error(`Not a folder: ${root}`); process.exit(2); }
  const r = checkExperiments(root, { today });
  if (!r.found) {
    console.error(`No experiments document: ${join(root, 'docs', 'experiments.md')} is missing. The growth-experiments skill writes it from references/experiments-template.md.`);
    process.exit(2);
  }
  const errors = r.findings.filter((f) => f.level === 'ERROR').length;
  const warnings = r.findings.filter((f) => f.level === 'WARN').length;
  if (asJson) console.log(JSON.stringify({ tool: 'validate-experiments', root, experiments: r.experiments, running: r.running, errors, warnings, findings: r.findings }, null, 2));
  else {
    for (const f of r.findings) console.log(`${f.level} ${f.file}:${f.line}: ${f.message}${f.level === 'INFO' ? '' : `\n  fix: ${f.fix}`}`);
    console.log(`Summary: ${r.experiments} experiment(s), ${r.running} running, ${errors} error(s), ${warnings} warning(s).`);
  }
  process.exit(errors ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) runCli('validate-experiments', main);
