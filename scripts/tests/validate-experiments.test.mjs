// Tests for scripts/validate-experiments.mjs. Run: node --test scripts/tests/*.test.mjs
// The document in references/experiments-template.md must pass. Each other test copies it into a temporary
// project, breaks one rule, and checks that the validator reports it. The statistics are compared with values
// computed by SciPy 1.18.1 on 2026-12-12.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { STATUSES, UNITS, DECISIONS, OUTCOMES, DIRECTIONS, HEADINGS, sampleSizePerVariant, differenceInterval, srmPValue, normInv } from '../validate-experiments.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, '..', 'validate-experiments.mjs');
const refs = join(here, '..', '..', 'references');
const TEMPLATE = readFileSync(join(refs, 'experiments-template.md'), 'utf8').match(/~~~markdown\n([\s\S]*?)\n~~~/)[1] + '\n';
const TODAY = '--today=2026-12-12';

function withDoc(doc, fn) {
  const dir = mkdtempSync(join(tmpdir(), 'wc-experiments-'));
  try {
    if (doc !== null) { mkdirSync(join(dir, 'docs'), { recursive: true }); writeFileSync(join(dir, 'docs', 'experiments.md'), doc); }
    return fn(dir);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
function run(dir, today = TODAY) {
  const r = spawnSync(process.execPath, [script, dir, today], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}
function edit(from, to, doc = TEMPLATE) {
  assert.ok(doc.includes(from), `fixture text not found: ${from}`);
  return doc.replace(from, to);
}
function breaks(from, to, expected, level = 'ERROR', doc = TEMPLATE) {
  withDoc(edit(from, to, doc), (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, level === 'ERROR' ? 1 : 0, out);
    assert.match(out, new RegExp(`${level} [^\\n]*${expected.source}`));
  });
}
const valuesIn = (field) => {
  const row = readFileSync(join(refs, 'experiment-design.md'), 'utf8').split('\n').find((l) => l.startsWith(`| \`${field}\` |`));
  assert.ok(row, `no table row for ${field}`);
  return [...row.split('|')[2].matchAll(/`([^`]+)`/g)].map((m) => m[1]).sort();
};
const close = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('the template passes with no error and no warning', () => {
  withDoc(TEMPLATE, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /Summary: 2 experiment\(s\), 1 running, 0 error\(s\), 0 warning\(s\)/);
  });
});

test('value lists match the reference tables and the template headings', () => {
  assert.deepEqual(valuesIn('status'), [...STATUSES].sort());
  assert.deepEqual(valuesIn('unit'), [...UNITS].sort());
  assert.deepEqual(valuesIn('direction'), [...DIRECTIONS].sort());
  assert.deepEqual(valuesIn('decision'), [...DECISIONS].sort());
  assert.deepEqual(valuesIn('outcome'), [...OUTCOMES].sort());
  assert.deepEqual([...TEMPLATE.matchAll(/^## (.+)$/gm)].map((m) => m[1]), HEADINGS);
});

test('the statistics match SciPy', () => {
  close(normInv(0.975), 1.959963984540054, 1e-8);
  close(normInv(0.8), 0.8416212335729143, 1e-8);
  assert.equal(sampleSizePerVariant(0.042, 0.15), 17050);
  assert.equal(sampleSizePerVariant(0.05, 0.2), 8158);
  assert.equal(sampleSizePerVariant(0.10, 0.10), 14751);
  assert.equal(sampleSizePerVariant(0.02, 0.2), 21109);
  const d = differenceInterval(640, 15210, 742, 15180);
  close(d.difference, 0.006802524862725527, 1e-12);
  close(d.low, 0.002117975422950482, 1e-8);
  close(d.high, 0.011487074302500573, 1e-8);
  close(srmPValue([15210, 15180], [50, 50]), 0.8633666901875238, 1e-9);
  close(Math.log10(srmPValue([15800, 14600], [50, 50])), Math.log10(5.8822723238732975e-12), 1e-6);
  close(srmPValue([100, 100, 130], [34, 33, 33]), 0.046370806714908605, 1e-9);
});

test('no document means nothing to check (exit 2)', () => {
  withDoc(null, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 2, out);
    assert.match(out, /No experiments document/);
  });
});

test('an experiment cannot run while the eligibility gate fails', () => {
  breaks('  events_verified: true\n', '  events_verified: false\n', /the eligibility gate fails \(events_verified\) but an experiment is running/);
  breaks('    verified: "2026-10-27, Plausible realtime view"\n', '', /funnel step "Visit the home page" has no verification/);
});

test('one primary metric, and a click is rarely the outcome', () => {
  breaks('    primary_metric: "completed sign-ups per eligible visitor"\n', '    primary_metric:\n      - "completed sign-ups"\n      - "form starts"\n', /experiment EXP-001 has 2 primary metrics/);
  breaks('    primary_metric: "completed sign-ups per eligible visitor"\n', '    primary_metric: "clicks on the sign-up button"\n', /a click is rarely the outcome that matters/, 'WARN');
});

test('the sample must fit the baseline and the minimum effect, and the duration must be feasible', () => {
  breaks('    sample_per_variant: 23507\n', '    sample_per_variant: 12000\n', /12000 per variant is too few to detect a 20 % increase from 0\.018 \(about 23507 needed\)/);
  breaks('    eligible_daily: 4200\n', '    eligible_daily: 400\n', /experiment EXP-002 needs about 118 days to reach its sample, more than 42/);
  breaks('    analysis_date: "2026-12-21"\n    flag: exp_pricing', '    analysis_date: "2026-12-14"\n    flag: exp_pricing', /the analysis is 7 days after the start, but the plan needs 14/);
  breaks('    min_days: 14\n    stop_rule: "Analyze on 2026-12-21', '    min_days: 5\n    stop_rule: "Analyze on 2026-12-21', /runs for 5 days/, 'WARN');
  breaks('    guardrails:\n      - "refunds within 14 days"\n      - "support tickets tagged price"\n', '', /experiment EXP-002 \(running\) has no guardrails/);
  breaks('      - 50\n      - 50\n    baseline_rate: 0.018', '      - 60\n      - 50\n    baseline_rate: 0.018', /split adds up to 110, not 100/);
});

test('a running experiment past its analysis date is a warning', () => {
  withDoc(TEMPLATE, (dir) => {
    const { code, out } = run(dir, '--today=2026-12-28');
    assert.equal(code, 0, out);
    assert.match(out, /WARN [^\n]*experiment EXP-002 is still running after its analysis date 2026-12-21/);
  });
});

test('ship needs an interval above zero, safe guardrails, and the planned sample', () => {
  breaks('          ci_low: 0.0022\n', '          ci_low: -0.0004\n', /experiment EXP-001 ships, but no comparison's interval excludes zero/);
  breaks('          outcome: ok\n        - metric: "spam sign-ups"', '          outcome: harmed\n        - metric: "spam sign-ups"', /experiment EXP-001 ships although a guardrail was harmed/);
  breaks('        control: 17120\n        no-card: 17085\n', '        control: 9120\n        no-card: 9085\n', /experiment EXP-001 ships before every variant reached 17050 units/);
  breaks('          difference: 0.0066\n', '          difference: 0.02\n', /comparison no-card has its difference outside its interval/);
  // An honest interval that includes zero is allowed with decision inconclusive.
  const flat = edit('        no-card: 0.0486\n', '        no-card: 0.0432\n')
    .replace('          difference: 0.0066\n          ci_low: 0.0022\n          ci_high: 0.011\n', '          difference: 0.0012\n          ci_low: -0.0031\n          ci_high: 0.0055\n')
    .replace('    decision: ship\n', '    decision: inconclusive\n');
  withDoc(flat, (dir) => { const { code, out } = run(dir); assert.equal(code, 0, out); });
});

test('a sample ratio mismatch blocks the result', () => {
  breaks('        control: 17120\n        no-card: 17085\n', '        control: 18300\n        no-card: 17085\n', /experiment EXP-001: sample ratio mismatch \(p = [\d.]+e-\d+\): the units do not match the 50\/50 split/);
});

test('decided experiments need cleanup and a lesson', () => {
  breaks('    cleanup: "Flag exp_signup_no_card and the old form removed in the release of 2026-11-24"\n', '', /experiment EXP-001: experiment code was due for removal on 2026-11-30/, 'WARN');
  breaks('    cleanup_by: "2026-11-30"\n', '', /experiment EXP-001 \(decided\) has no cleanup_by/);
  breaks('    lessons: "Fear of a charge', '    notes_extra: "Fear of a charge', /experiment EXP-001 is decided but records no lesson/, 'WARN');
});

test('two running experiments on the same page and unit collide unless a note keeps them apart', () => {
  const second = TEMPLATE.replace('    cleanup_by: "2027-01-11"\n```', '    cleanup_by: "2027-01-11"\n' + TEMPLATE.match(/ {2}- id: EXP-002\n[\s\S]*? {4}cleanup_by: "2027-01-11"\n/)[0].replace('EXP-002', 'EXP-004') + '```');
  withDoc(second, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /experiments EXP-002 and EXP-004 both run on \/pricing for the same accounts/);
  });
  withDoc(second.replace('    page: /pricing\n', '    page: /pricing\n    overlap_note: "EXP-004 only on the annual toggle, assigned after EXP-002 by a separate hash"\n'), (dir) => {
    assert.equal(run(dir).code, 0);
  });
});

test('a number as hypothesis, an impossible date, a bad --today, and an unknown option are refused (#30)', () => {
  const firstHypothesis = TEMPLATE.match(/^ {4}hypothesis: .*$/m)[0];
  breaks(firstHypothesis, '    hypothesis: 0', /has no hypothesis/);
  breaks('    cleanup_by: "2027-01-11"', '    cleanup_by: "2027-02-30"', /cleanup_by "2027-02-30" is not a real date/);
  withDoc(TEMPLATE, (dir) => {
    const bad = run(dir, '--today=2026-13-01');
    assert.equal(bad.code, 3, bad.out);
    assert.match(bad.out, /--today "2026-13-01" is not a real date/);
    const typo = run(dir, '--todya=2026-12-12');
    assert.equal(typo.code, 3, typo.out);
    assert.match(typo.out, /Known options: --json, --today/);
  });
});

test('the result is recomputed from units and rates, and the design follows direction, split, and variant ids (#37)', () => {
  // A fabricated narrow interval, and a difference that the rates do not give.
  breaks('          ci_low: 0.0022\n          ci_high: 0.011\n', '          ci_low: 0.006\n          ci_high: 0.0072\n', /comparison no-card has the interval 0\.006 to 0\.0072, but the units and rates give 0\.0066 \(0\.0022 to 0\.011\)/);
  breaks('          difference: 0.0066\n          ci_low: 0.0022\n', '          difference: 0.0099\n          ci_low: 0.0022\n', /comparison no-card says 0\.0099, but the units and rates give 0\.0066/);
  // A negative share, and two variants with the same id.
  breaks('      - 50\n      - 50\n    baseline_rate: 0.018', '      - 150\n      - -50\n    baseline_rate: 0.018', /split 150\/-50 has a share that is not between 0 and 100/);
  breaks('      - id: yearly-first\n', '      - id: monthly-first\n', /variant id "monthly-first" is used twice/);
  // A decrease is sized for the lower target rate, and a decrease of 100 % or more is impossible.
  const down = (n, mde = '0.2') => edit('    baseline_rate: 0.018\n    mde: 0.2\n', `    direction: decrease\n    baseline_rate: 0.05\n    mde: ${mde}\n`).replace('    sample_per_variant: 23507\n', `    sample_per_variant: ${n}\n`);
  withDoc(down(6745), (dir) => { const { out } = run(dir); assert.doesNotMatch(out, /too few to detect/); });
  withDoc(down(6000), (dir) => { const { out } = run(dir); assert.match(out, /6000 per variant is too few to detect a 20 % decrease from 0\.05 \(about 6745 needed\)/); });
  withDoc(down(6745, '1.2'), (dir) => { const { out } = run(dir); assert.match(out, /a 120 % decrease from 0\.05 aims at a rate of -0\.01, which is not between 0 and 1/); });
});

test('a named method never skips the recompute, and a ship needs every guardrail and one comparison per variant (#59)', () => {
  // The fabricated narrow interval of #37, now with a method named: still recomputed from units and rates.
  const withMethod = (doc) => edit('      notes: "Sample ratio', '      method: bootstrap\n      notes: "Sample ratio', doc);
  breaks('          ci_low: 0.0022\n          ci_high: 0.011\n', '          ci_low: 0.006\n          ci_high: 0.0072\n',
    /comparison no-card has the interval 0\.006 to 0\.0072, but the units and rates give 0\.0066 \(0\.0022 to 0\.011\)/, 'ERROR', withMethod(TEMPLATE));
  // Without rates, a method cannot carry a ship decision.
  breaks('      rates:\n        control: 0.042\n        no-card: 0.0486\n', '', /EXP-001 ships on comparison no-card, whose interval the units and rates cannot recompute/, 'ERROR', withMethod(TEMPLATE));
  // A planned guardrail without its outcome blocks ship; it stays a warning for other decisions.
  const noSpam = (doc) => edit('        - metric: "spam sign-ups"\n          outcome: ok\n', '', doc);
  breaks('    decision: ship\n', '    decision: ship\n', /guardrail "spam sign-ups" has no outcome, and the experiment ships/, 'ERROR', noSpam(TEMPLATE));
  breaks('    decision: ship\n', '    decision: iterate\n', /guardrail "spam sign-ups" has no outcome/, 'WARN', noSpam(TEMPLATE));
  // A third variant without its comparison, and a variant compared twice.
  const three = edit('        change: "Note \'No credit card needed\' under the button, phone field removed"\n',
    '        change: "Note \'No credit card needed\' under the button, phone field removed"\n      - id: short-form\n        change: "Phone field removed, no note"\n')
    .replace('    split:\n      - 50\n      - 50\n    baseline_rate: 0.042', '    split:\n      - 34\n      - 33\n      - 33\n    baseline_rate: 0.042');
  withDoc(three, (dir) => assert.match(run(dir).out, /ERROR [^\n]*EXP-001: variant short-form has no comparison with the control/));
  const twice = '        - variant: no-card\n          difference: 0.0066\n          ci_low: 0.0022\n          ci_high: 0.011\n';
  breaks(twice, twice + twice, /EXP-001: variant no-card has 2 comparisons/);
  // alpha or power written as text is an error, not the default.
  breaks('    baseline_rate: 0.042\n', '    alpha: "0.05"\n    baseline_rate: 0.042\n', /EXP-001: alpha "0\.05" is not a number/);
  breaks('    baseline_rate: 0.042\n', '    power: high\n    baseline_rate: 0.042\n', /EXP-001: power "high" is not a number/);
});
