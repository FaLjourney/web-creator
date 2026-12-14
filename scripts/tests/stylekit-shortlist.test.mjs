// Tests for scripts/stylekit-shortlist.mjs.
// Run: node --test scripts/tests/stylekit-shortlist.test.mjs
// Each test builds a small index/annotations/constraints fixture in a
// temporary directory, runs the script as a child process, and checks the
// exit code and JSON output. Fixtures are deliberately tiny: gates and
// scoring are what is under test, not the real 151-style catalog.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, '..', 'stylekit-shortlist.mjs');

function entry(slug, over = {}) {
  const e = {
    slug, kind: 'visual', category: 'minimal', family: slug,
    temperature: ['calm', 'warm'], primary_temperature: 'calm', energy: 'calm',
    density: 'low', typography: 'grotesque', color_behavior: 'muted-paper',
    shape: 'soft-rounded', texture: 'paper',
    profiles_strong: ['landing-page'], profiles_ok: ['blog'],
    forbidden_contexts: ['dashboard'],
    asset_dependency: 'none', asset_kind: 'none', asset_producible: false,
    implementation_cost: 'low', a11y_risks: [], a11y_downgradable: '"yes"',
    font_license_risk: 'low', generic_risk: 'low', costume_risk: 'low',
    cliche_for: [], notes: '"Benar untuk jadwal napas; bohong untuk dashboard."',
    ...over,
  };
  const order = ['slug', 'kind', 'category', 'family', 'temperature', 'primary_temperature',
    'energy', 'density', 'typography', 'color_behavior', 'shape', 'texture',
    'profiles_strong', 'profiles_ok', 'forbidden_contexts', 'asset_dependency',
    'asset_kind', 'asset_producible',
    ...(e.kind === 'layout' ? ['structure_for'] : []),
    'implementation_cost', 'a11y_risks', 'a11y_downgradable', 'font_license_risk',
    'generic_risk', 'costume_risk', 'cliche_for', 'notes'];
  return order.map((k, i) => {
    const v = Array.isArray(e[k]) ? `[${e[k].join(', ')}]` : e[k];
    return `${i === 0 ? '- ' : '  '}${k}: ${v}`;
  }).join('\n');
}
const ENTRIES = [
  entry('alpha-brand', { kind: 'brand-inspired', color_behavior: 'brand-locked' }),
  entry('beta-visual'),
  entry('gamma-visual', { family: 'beta-visual' }),
  entry('delta-layout', { kind: 'layout', structure_for: ['dashboard'] }),
  entry('epsilon-layout', { kind: 'layout', structure_for: ['gallery', 'schedule'] }),
  entry('zeta-identity', { asset_dependency: 'identity', asset_kind: 'photos' }),
  entry('eta-supporting', { asset_dependency: 'supporting', asset_kind: 'photos' }),
  entry('theta-producible', { asset_dependency: 'identity', asset_kind: 'illustration', asset_producible: true }),
  entry('iota-cliche', { cliche_for: ['wellness'] }),
  entry('kappa-tie-b'),
  entry('kappa-tie-a'),
  entry('lambda-font', { font_license_risk: 'high' }),
  entry('mu-a11y', { a11y_downgradable: '"no"', a11y_risks: ['low-contrast'] }),
];
const SLUGS = ['alpha-brand', 'beta-visual', 'gamma-visual', 'delta-layout', 'epsilon-layout',
  'zeta-identity', 'eta-supporting', 'theta-producible', 'iota-cliche', 'kappa-tie-a',
  'kappa-tie-b', 'lambda-font', 'mu-a11y', 'nu-unannotated'];
function indexText(rows = SLUGS) {
  return ['# Fixture index', '',
    '| Slug | Style | Category | Definition | Page |',
    '| --- | --- | --- | --- | --- |',
    ...rows.map((s) => `| ${s} | ${s} | minimal | A calm schedule and breath style. | https://example.invalid/${s} |`),
    ''].join('\n');
}
function annotationsText(entries = ENTRIES) {
  return ['# Coverage: 13 of 14 annotated (fixture).',
    '# Catalog snapshot: 2026-12-12, fixture.', '', ...entries, ''].join('\n');
}
const CONSTRAINTS = {
  profile: 'landing-page', energy: 'calm', temperatures: ['calm', 'warm'],
  subject_tags: [], contexts: [], structure_needs: ['schedule'],
  motif_keywords: ['schedule', 'napas'], brand_colors_locked: false,
  do_not_want_axes: {}, forbidden_slugs: [], brand_inspired_allowed: false,
  explicit_requested_slugs: [], recently_used_slugs: [], assets_available: [],
  stack: { tailwind: false, shadcn: false }, mode: 'autonomous-preview',
  depth: 'standard', limit: 12,
};
function run({ constraints = {}, index = indexText(), annotations = annotationsText(), args = [] } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'wc-stylekit-'));
  try {
    writeFileSync(join(dir, 'index.md'), index);
    writeFileSync(join(dir, 'annotations.yaml'), annotations);
    writeFileSync(join(dir, 'constraints.json'),
      JSON.stringify({ ...CONSTRAINTS, ...constraints }, null, 2));
    const r = spawnSync(process.execPath, [script,
      '--constraints', join(dir, 'constraints.json'),
      '--index', join(dir, 'index.md'),
      '--annotations', join(dir, 'annotations.yaml'), ...args], { encoding: 'utf8' });
    let json = null;
    try { json = JSON.parse(r.stdout); } catch { /* markdown or error output */ }
    return { code: r.status, out: r.stdout, err: r.stderr, json };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const slugs = (rows) => rows.map((r) => r.slug);
const gatesOf = (json, slug) => json.rejected.find((r) => r.slug === slug)?.gates.map((g) => g.gate);

test('brand-inspired never appears without explicit permission, even when it would score highest', () => {
  const { code, json } = run();
  assert.equal(code, 0);
  assert.ok(!slugs(json.candidates).includes('alpha-brand'));
  assert.deepEqual(gatesOf(json, 'alpha-brand'), ['G1']);
  const allowed = run({ constraints: { brand_inspired_allowed: true } });
  assert.ok(slugs(allowed.json.candidates).includes('alpha-brand'));
  const explicit = run({ constraints: { explicit_requested_slugs: ['alpha-brand'] } });
  assert.ok(slugs(explicit.json.candidates).includes('alpha-brand'));
});

test('do-not-want axis and forbidden slug both remove candidates', () => {
  const { json } = run({ constraints: {
    do_not_want_axes: { color_behavior: ['muted-paper'] }, forbidden_slugs: ['iota-cliche'],
  } });
  assert.equal(json.candidates.length, 0);
  assert.ok(gatesOf(json, 'beta-visual').includes('G2'));
  assert.ok(gatesOf(json, 'iota-cliche').includes('G2'));
});

test('ledger: exact slug gates out, same family is penalised, explicit request overrides both', () => {
  const { json } = run({ constraints: { recently_used_slugs: ['beta-visual'] } });
  assert.ok(!slugs(json.candidates).includes('beta-visual'));
  assert.deepEqual(gatesOf(json, 'beta-visual'), ['G9']);
  const gamma = json.candidates.find((c) => c.slug === 'gamma-visual');
  assert.ok(gamma.penalties.some((p) => p.name.startsWith('ledger family') && p.points === -15));
  const explicit = run({ constraints: {
    recently_used_slugs: ['beta-visual'], explicit_requested_slugs: ['beta-visual'],
  } });
  const beta = explicit.json.candidates.find((c) => c.slug === 'beta-visual');
  assert.ok(beta, 'explicitly requested ledger slug is a candidate again');
  assert.ok(!beta.penalties.some((p) => p.name.startsWith('ledger')));
});

test('unannotated styles are never candidates and are counted', () => {
  const { json } = run();
  assert.equal(json.unannotated_count, 1);
  assert.ok(!slugs(json.candidates).includes('nu-unannotated'));
  assert.ok(!slugs(json.layout_candidates).includes('nu-unannotated'));
});

test('layout slot is separate and gated by structure_needs', () => {
  const { json } = run();
  assert.deepEqual(slugs(json.layout_candidates), ['epsilon-layout']);
  assert.ok(!slugs(json.candidates).includes('epsilon-layout'));
  assert.deepEqual(gatesOf(json, 'delta-layout'), ['L']);
  const empty = run({ constraints: { structure_needs: [] } });
  assert.equal(empty.json.layout_candidates.length, 0);
  assert.ok(empty.json.warnings.some((w) => w.includes('structure_needs is empty')));
});

test('deterministic output, ties broken by slug', () => {
  const a = run();
  const b = run();
  assert.deepEqual(a.json, b.json);
  const order = slugs(a.json.candidates);
  assert.ok(order.indexOf('kappa-tie-a') < order.indexOf('kappa-tie-b'),
    `tie order was ${order.join(', ')}`);
  const tieA = a.json.candidates.find((c) => c.slug === 'kappa-tie-a');
  const tieB = a.json.candidates.find((c) => c.slug === 'kappa-tie-b');
  assert.equal(tieA.final_score, tieB.final_score);
});

test('broken data exits 1: foreign enum, orphan slug, short index row, unknown profile', () => {
  const badEnum = run({ annotations: annotationsText(
    ENTRIES.map((e) => e.replace('generic_risk: low', 'generic_risk: extreme'))) });
  assert.equal(badEnum.code, 1, badEnum.err);
  assert.match(badEnum.err, /generic_risk value "extreme" is not known/);
  const orphan = run({ annotations: annotationsText([...ENTRIES, entry('orphan-style')]) });
  assert.equal(orphan.code, 1, orphan.err);
  assert.match(orphan.err, /annotation slug is not in the index/);
  const shortRow = run({ index: indexText().replace(
    '| beta-visual | beta-visual | minimal | A calm schedule and breath style. | https://example.invalid/beta-visual |',
    '| beta-visual | beta-visual | minimal |') });
  assert.equal(shortRow.code, 1, shortRow.err);
  assert.match(shortRow.err, /index row has 3 columns, header has 5/);
  const badProfile = run({ constraints: { profile: 'local-service' } });
  assert.equal(badProfile.code, 1, badProfile.err);
  assert.match(badProfile.err, /profile "local-service" is not known/);
  const missing = run({ constraints: { temperatures: undefined } });
  assert.equal(missing.code, 1, missing.err);
  assert.match(missing.err, /missing constraints field "temperatures"/);
});

test('no surviving visual candidate exits 2 with a JSON note, not an empty success', () => {
  const { code, json } = run({ constraints: { temperatures: ['futuristic'] } });
  assert.equal(code, 2);
  assert.equal(json.candidates.length, 0);
  assert.match(json.note, /No visual candidate survived/);
  assert.ok(json.rejected.length > 0);
});

test('subject cliche penalty applies only when the subject matches', () => {
  const plain = run();
  const iota = plain.json.candidates.find((c) => c.slug === 'iota-cliche');
  assert.ok(!iota.penalties.some((p) => p.name.startsWith('subject cliche')));
  const wellness = run({ constraints: { subject_tags: ['wellness'] } });
  const hit = wellness.json.candidates.find((c) => c.slug === 'iota-cliche');
  assert.ok(hit.penalties.some((p) => p.name.startsWith('subject cliche') && p.points === -10));
  assert.equal(hit.final_score, iota.final_score - 10);
});

test('asset gate: identity missing gates out, supporting survives lowered, producible survives with registry note', () => {
  const { json } = run();
  assert.ok(!slugs(json.candidates).includes('zeta-identity'));
  assert.deepEqual(gatesOf(json, 'zeta-identity'), ['G4']);
  const supporting = json.candidates.find((c) => c.slug === 'eta-supporting');
  assert.equal(supporting.score_parts.asset_readiness, 4);
  const producible = json.candidates.find((c) => c.slug === 'theta-producible');
  assert.ok(producible.reasons.some((r) => r.includes('must be registered in content-and-assets')));
  const withPhotos = run({ constraints: { assets_available: ['photos'] } });
  assert.ok(slugs(withPhotos.json.candidates).includes('zeta-identity'));
});

test('font license high gates in autonomous mode, warns in guided; a11y no gates', () => {
  const auto = run();
  assert.ok(!slugs(auto.json.candidates).includes('lambda-font'));
  assert.deepEqual(gatesOf(auto.json, 'lambda-font'), ['G7']);
  assert.deepEqual(gatesOf(auto.json, 'mu-a11y'), ['G6']);
  const guided = run({ constraints: { mode: 'guided' } });
  const lambda = guided.json.candidates.find((c) => c.slug === 'lambda-font');
  assert.ok(lambda, 'guided mode keeps the font-risk candidate');
  assert.ok(lambda.warnings.some((w) => w.includes('cost/license stop')));
});

test('motif keywords match literally in both languages and are capped', () => {
  const { json } = run({ constraints: {
    motif_keywords: ['schedule', 'napas', 'breath', 'jadwal', 'kertas', 'tenang'],
  } });
  const beta = json.candidates.find((c) => c.slug === 'beta-visual');
  // definition has schedule+breath, notes have jadwal+napas: 4 hits x 4 = 16.
  assert.equal(beta.score_parts.motif, 16);
  assert.ok(beta.reasons.some((r) => r.startsWith('motif keywords matched:')));
});

test('--markdown prints tables and --help exits 0', () => {
  const md = run({ args: ['--markdown'] });
  assert.equal(md.code, 0);
  assert.match(md.out, /### Visual candidates/);
  assert.match(md.out, /\| beta-visual \|/);
  assert.match(md.out, /### Relevant rejections/);
  const help = spawnSync(process.execPath, [script, '--help'], { encoding: 'utf8' });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Exit codes: 0/);
});

test('vendored 5-column index and original 6-column catalog parse identically', () => {
  // indexText() is the vendored layout: Slug | Style | Category | Definition
  // | Page. The upstream catalog inserts a Chinese-name column after Style;
  // both must yield the same styles, names, categories, and definitions.
  const five = run();
  assert.equal(five.code, 0, five.err);
  assert.equal(five.json.index_styles, SLUGS.length);
  const sixText = ['# Fixture catalog', '',
    '| Slug | Style | 中文名 | Category | Definition | Page |',
    '| --- | --- | --- | --- | --- | --- |',
    ...SLUGS.map((s) => `| ${s} | ${s} | 风格 | minimal | A calm schedule and breath style. | https://example.invalid/${s} |`),
    ''].join('\n');
  const six = run({ index: sixText });
  assert.equal(six.code, 0, six.err);
  assert.deepEqual(six.json, five.json);
});

test('default data lookup finds references/stylekit beside scripts/ with no flags', () => {
  // Mirror the installed plugin layout in a temp dir: the script copied into
  // scripts/, the data under references/stylekit/, constraints elsewhere.
  // Running without --index/--annotations must find the data relative to the
  // script itself, not the working directory.
  const dir = mkdtempSync(join(tmpdir(), 'wc-stylekit-layout-'));
  try {
    mkdirSync(join(dir, 'scripts', 'lib'), { recursive: true });
    mkdirSync(join(dir, 'references', 'stylekit'), { recursive: true });
    const copiedScript = join(dir, 'scripts', 'stylekit-shortlist.mjs');
    copyFileSync(script, copiedScript);
    // The shared diversity rule ships beside it, as in the plugin.
    copyFileSync(join(dirname(script), 'lib', 'stylekit.mjs'), join(dir, 'scripts', 'lib', 'stylekit.mjs'));
    writeFileSync(join(dir, 'references', 'stylekit', 'index.md'), indexText());
    writeFileSync(join(dir, 'references', 'stylekit', 'annotations.yaml'), annotationsText());
    writeFileSync(join(dir, 'constraints.json'), JSON.stringify(CONSTRAINTS, null, 2));
    const r = spawnSync(process.execPath,
      [copiedScript, '--constraints', join(dir, 'constraints.json')],
      { encoding: 'utf8', cwd: tmpdir() });
    assert.equal(r.status, 0, r.stderr);
    const json = JSON.parse(r.stdout);
    assert.equal(json.index_styles, SLUGS.length);
    assert.equal(json.unannotated_count, 1);
    assert.ok(slugs(json.candidates).includes('beta-visual'));
    const help = spawnSync(process.execPath, [copiedScript, '--help'], { encoding: 'utf8' });
    assert.equal(help.status, 0);
    assert.match(help.stdout, /\.\.\/references\/stylekit\/index\.md/);
    assert.match(help.stdout, /\.\.\/references\/stylekit\/annotations\.yaml/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('stack and depth may be omitted, are still validated when present, and gate nothing (#40)', () => {
  const withBoth = run();
  const without = run({ constraints: { stack: undefined, depth: undefined } });
  assert.equal(without.code, 0, without.err);
  assert.equal(without.json.depth, null);
  assert.deepEqual(slugs(without.json.candidates), slugs(withBoth.json.candidates));
  const badStack = run({ constraints: { stack: { tailwind: 'no' } } });
  assert.equal(badStack.code, 1, badStack.err);
  assert.match(badStack.err, /stack must be/);
  const badDepth = run({ constraints: { depth: 'deep' } });
  assert.equal(badDepth.code, 1, badDepth.err);
  assert.match(badDepth.err, /depth "deep" is not known/);
});

test('--validate-data checks the data alone: 0 when sound, 1 with the reason when not (#40)', () => {
  const ok = run({ args: ['--validate-data'] });
  assert.equal(ok.code, 0, ok.err);
  assert.match(ok.out, /^StyleKit data OK: \d+ styles in the index, \d+ annotated\./);
  const bad = run({ args: ['--validate-data'], annotations: annotationsText(
    ENTRIES.map((e) => e.replace('generic_risk: low', 'generic_risk: extreme'))) });
  assert.equal(bad.code, 1, bad.err);
  assert.match(bad.err, /generic_risk value "extreme" is not known/);
});

// --check-shortlist: the diversity rule of step 4, run on an assembled shortlist before a direction is chosen.
function checkRun(list, { index = indexText([...SLUGS, 'xi-loud']).replace('| xi-loud | xi-loud | minimal |', '| xi-loud | xi-loud | expressive |'), annotations = annotationsText([...ENTRIES, LOUD]) } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'wc-stylekit-check-'));
  try {
    writeFileSync(join(dir, 'index.md'), index);
    writeFileSync(join(dir, 'annotations.yaml'), annotations);
    const r = spawnSync(process.execPath, [script, '--check-shortlist', list,
      '--index', join(dir, 'index.md'), '--annotations', join(dir, 'annotations.yaml')], { encoding: 'utf8' });
    let json = null;
    try { json = JSON.parse(r.stdout); } catch { /* error output */ }
    return { code: r.status, out: r.stdout, err: r.stderr, json };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const LOUD = entry('xi-loud', {
  category: 'expressive', temperature: ['playful'], primary_temperature: 'playful', energy: 'lively',
  density: 'high', typography: 'display-condensed', color_behavior: 'saturated-blocks', shape: 'sharp', texture: 'none',
});

test('--check-shortlist passes genuinely different directions with exit 0, before any choice', () => {
  const r = checkRun('beta-visual,xi-loud');
  assert.equal(r.code, 0, r.err);
  assert.equal(r.json.compliant, true);
  assert.deepEqual(r.json.shortlist, ['beta-visual', 'xi-loud']);
  assert.deepEqual(r.json.problems, []);
});

test('--check-shortlist reports near-identical directions with exit 2 and the same reasons as check-project', () => {
  const r = checkRun('`beta-visual`, gamma-visual, xi-loud');
  assert.equal(r.code, 2, r.err);
  assert.equal(r.json.compliant, false);
  assert.equal(r.json.problems.length, 1);
  assert.deepEqual(r.json.problems[0].pair, ['beta-visual', 'gamma-visual']);
  assert.match(r.json.problems[0].reasons.join('; '), /share the family "beta-visual".*share category "minimal" and primary temperature "calm".*differ on only 0 of the axes/);
  assert.match(r.json.next, /never rewrite a shortlist after a direction was chosen/);
  const twice = checkRun('xi-loud,xi-loud');
  assert.equal(twice.code, 2, twice.err);
  assert.deepEqual(twice.json.problems[0].reasons, ['the same slug appears twice']);
});

test('--check-shortlist refuses unknown or unannotated slugs, a single slug, and constraints in the same run', () => {
  const unknown = checkRun('beta-visual,not-a-style');
  assert.equal(unknown.code, 1);
  assert.match(unknown.err, /shortlist slug "not-a-style" is not in the StyleKit index/);
  const unannotated = checkRun('beta-visual,nu-unannotated');
  assert.equal(unannotated.code, 1);
  assert.match(unannotated.err, /"nu-unannotated" is not annotated/);
  const single = checkRun('beta-visual');
  assert.equal(single.code, 1);
  assert.match(single.err, /needs at least two catalog slugs/);
  const both = run({ args: ['--check-shortlist', 'beta-visual,xi-loud'] });
  assert.equal(both.code, 1);
  assert.match(both.err, /separate runs/);
});

test('an unknown option or an option without its value means the script could not run: exit 3, as in lib/cli.mjs (#66)', () => {
  const unknown = spawnSync(process.execPath, [script, '--constraint', 'x.json'], { encoding: 'utf8' });
  assert.equal(unknown.status, 3, unknown.stderr);
  assert.match(unknown.stderr, /unknown option "--constraint"/);
  const missing = spawnSync(process.execPath, [script, '--constraints'], { encoding: 'utf8' });
  assert.equal(missing.status, 3, missing.stderr);
  assert.match(missing.stderr, /option --constraints needs a value/);
  // Broken input that was read is still 1.
  const broken = run({ args: ['--check-shortlist', 'beta-visual,xi-loud'] });
  assert.equal(broken.code, 1);
});
