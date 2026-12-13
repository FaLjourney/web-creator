// Tests for scripts/inspo-candidates.mjs and scripts/inspo-refresh.mjs.
// Run: node --test scripts/tests/inspo-candidates.test.mjs
// The candidate tests use a tiny fixture index in a temporary folder, so the filter rules are under test,
// not the real archive; one test checks that the vendored index itself passes the schema check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseIndex, validateIndex } from '../inspo-candidates.mjs';
import { buildIndex, COLUMNS } from '../inspo-refresh.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, '..', 'inspo-candidates.mjs');

const HEADER = [
  '# commit: 022f80977c1e84d86284b17c928ab4b29f37f3ed',
  '# snapshot: 2026-12-13',
  '# license: MIT (see references/inspo/LICENSE). Screenshots are not included and are not covered by it.',
  '# image_base: https://img.example/captures/',
  '# screen_page: https://inspo.example/screens/',
];
function row(slug, over = {}) {
  const r = {
    slug, site: '', title: slug, url: `https://${slug}.example`, page: 'landing', mode: 'light',
    industry: 'culture', vibe: 'calm,warm', macrostructure: 'photographic', paper: 'light', display: 'roman-serif',
    accent: 'warm', palette: '#112233,#ddeeff', fonts: 'Serif One', h1: '72/400/1.1', body_px: '17',
    space_max_px: '120', container_px: '1280', quality: '90', flags: '', hero_v: '1', mobile_v: '2', other_pages: '0',
    ...over,
  };
  return COLUMNS.map((c) => r[c]).join('\t');
}
function indexText(rows, { sites = rows.length, header = HEADER } = {}) {
  return [...header, `# sites: ${sites}`, COLUMNS.join('\t'), ...rows].join('\n') + '\n';
}
const ROWS = [
  row('museum-a', { vibe: 'calm,warm' }),
  row('museum-b', { vibe: 'calm' }),
  row('museum-c', { vibe: 'warm' }),
  row('school-d', { industry: 'education', macrostructure: 'long-document' }),
  row('saas-e', { industry: 'saas', macrostructure: 'feature-stack', mode: 'dark' }),
  row('studio-f', { industry: 'architecture', macrostructure: 'split-studio' }),
  row('studio-g', { industry: 'architecture,culture', macrostructure: 'split-studio' }),
];

function withFixture({ index = indexText(ROWS), query, assets = '## Asset registry\n- id: dome-photo-01\n' } = {}, fn) {
  const dir = mkdtempSync(join(tmpdir(), 'wc-inspo-'));
  try {
    mkdirSync(join(dir, 'docs'), { recursive: true });
    writeFileSync(join(dir, 'sites.tsv'), index);
    if (assets !== null) writeFileSync(join(dir, 'docs', 'content-assets.md'), assets);
    if (query !== undefined) writeFileSync(join(dir, 'docs', 'reference-query.json'), typeof query === 'string' ? query : JSON.stringify(query));
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
function run(dir, extra = []) {
  const r = spawnSync(process.execPath, [script, '--index', join(dir, 'sites.tsv'), ...extra], { cwd: dir, encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr, json: r.status === 0 || r.status === 2 ? JSON.parse(r.stdout || 'null') : null };
}
const QUERY = { subject_industries: ['culture', 'education'], material: ['dome-photo-01'] };

test('the vendored index passes the schema check', () => {
  const r = spawnSync(process.execPath, [script, '--validate-data'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Inspo index sound: \d+ sites, snapshot \d{4}-\d{2}-\d{2}/);
});

test('validate-data rejects an unknown vocabulary value, a wrong site count, and a license line without the screenshot note', () => {
  withFixture({ index: indexText([row('a-site', { industry: 'astronomy' })]) }, (dir) => {
    const r = run(dir, ['--validate-data']);
    assert.equal(r.code, 1);
    assert.match(r.err, /industry value "astronomy" is not known/);
  });
  withFixture({ index: indexText(ROWS, { sites: 3 }) }, (dir) => {
    assert.match(run(dir, ['--validate-data']).err, /header says 3 sites but there are 7 rows/);
  });
  const header = HEADER.map((l) => (l.startsWith('# license') ? '# license: MIT' : l));
  withFixture({ index: indexText(ROWS, { header }) }, (dir) => {
    assert.match(run(dir, ['--validate-data']).err, /does not say that screenshots are not included/);
  });
});

test('no candidate is listed before the subject material is registered', () => {
  withFixture({ query: { ...QUERY, material: [] } }, (dir) => {
    const r = run(dir, ['--query', 'docs/reference-query.json']);
    assert.equal(r.code, 1);
    assert.match(r.err, /material is empty/);
  });
  withFixture({ query: { ...QUERY, material: ['sky-calendar'] } }, (dir) => {
    const r = run(dir, ['--query', 'docs/reference-query.json']);
    assert.equal(r.code, 1);
    assert.match(r.err, /material first: sky-calendar not found/);
  });
  withFixture({ query: QUERY, assets: null }, (dir) => {
    assert.match(run(dir, ['--query', 'docs/reference-query.json']).err, /material first: .*content-assets\.md does not exist/);
  });
  // An ID that only appears inside a longer ID is not registered.
  withFixture({ query: { ...QUERY, material: ['dome-photo'] } }, (dir) => {
    assert.match(run(dir, ['--query', 'docs/reference-query.json']).err, /dome-photo not found/);
  });
});

test('candidates come from the subject industries, without layout labels, at most two per label', () => {
  withFixture({ query: { ...QUERY, vibes: ['warm'] } }, (dir) => {
    const r = run(dir, ['--query', 'docs/reference-query.json']);
    assert.equal(r.code, 0, r.err);
    const slugs = r.json.candidates.map((c) => c.slug);
    // Three culture sites share "photographic"; only two may enter the list.
    assert.equal(slugs.filter((s) => s.startsWith('museum-')).length, 2);
    assert.ok(slugs.includes('school-d'));
    assert.ok(!slugs.includes('saas-e'), 'a site outside the subject industries is never padded in');
    for (const c of r.json.candidates) {
      assert.equal(c.macrostructure, undefined, 'the layout label is not printed per candidate');
      assert.equal(c.role, 'subject');
      assert.match(c.hero_image, /^https:\/\/img\.example\/captures\/.+\/hero\.png\?v=1$/);
      assert.match(c.screen, /^https:\/\/inspo\.example\/screens\//);
    }
    assert.deepEqual(r.json.structure_only, []);
    assert.equal(r.json.coverage.subject_sites, 5);
    assert.equal(r.json.coverage.thin, true);
    assert.equal(r.json.coverage.layout_labels_among_matches.counts.photographic, 3);
    assert.match(r.json.decide, /not a recommendation/);
  });
});

test('structure-only candidates come only from borrow industries and never repeat a subject site', () => {
  withFixture({ query: { ...QUERY, subject_industries: ['culture'], borrow_industries: ['architecture'] } }, (dir) => {
    const r = run(dir, ['--query', 'docs/reference-query.json']);
    assert.equal(r.code, 0, r.err);
    const borrowed = r.json.structure_only.map((c) => c.slug);
    assert.deepEqual(borrowed, ['studio-f'], 'studio-g is also culture, so it is a subject candidate, not structure-only');
    assert.ok(r.json.candidates.some((c) => c.slug === 'studio-g'));
    assert.equal(r.json.structure_only[0].role, 'structure-only');
  });
});

test('exclusions apply, and no matching industry is the valid empty result', () => {
  withFixture({ query: { ...QUERY, subject_industries: ['education'], exclude: ['school-d'] } }, (dir) => {
    const r = run(dir, ['--query', 'docs/reference-query.json']);
    assert.equal(r.code, 2, r.err);
    assert.deepEqual(r.json.candidates, []);
  });
  withFixture({ query: { ...QUERY, subject_industries: [] } }, (dir) => {
    assert.equal(run(dir, ['--query', 'docs/reference-query.json']).code, 2);
  });
});

test('a malformed query stops with exit 1', () => {
  withFixture({ query: { ...QUERY, recommend: true } }, (dir) => {
    assert.match(run(dir, ['--query', 'docs/reference-query.json']).err, /unknown query field "recommend"/);
  });
  withFixture({ query: { material: ['dome-photo-01'] } }, (dir) => {
    assert.match(run(dir, ['--query', 'docs/reference-query.json']).err, /subject_industries is required/);
  });
  withFixture({ query: { ...QUERY, borrow_industries: ['culture'] } }, (dir) => {
    assert.match(run(dir, ['--query', 'docs/reference-query.json']).err, /both subject and borrow-only: culture/);
  });
  withFixture({ query: '{not json' }, (dir) => {
    assert.equal(run(dir, ['--query', 'docs/reference-query.json']).code, 1);
  });
});

test('refresh keeps facts only, drops unusable captures, and prefers the landing page', () => {
  const base = 'https://0nme3pk5am3urwa9.public.blob.vercel-storage.com/captures/';
  const upstream = (slug, over = {}) => ({
    slug, siteSlug: slug.split('--')[0], title: 'Museum', sourceUrl: 'https://museum.example', capturedAt: '2026-05-01',
    pageType: 'landing', mode: 'light', palette: ['#112233', '#445566'], fonts: ['Serif One'],
    imageUrl: `${base}${slug}/hero.png?v=10`, mobileImageUrl: `${base}${slug}/mobile.png?v=11`,
    description: 'A long description that must not be copied', northstar: 'Not copied', autopsy: 'FOLD: "Their headline" not copied',
    qualityScore: 90, qualityFlags: [],
    tags: { industry: ['culture'], vibe: ['calm'], style: ['minimalism'], macrostructure: 'photographic', axes: { paperBand: 'light', displayClass: 'roman-serif', accentHue: 'warm' } },
    designSystem: { typeRamp: [{ role: 'h1', sizePx: 80, weight: 400, lineHeight: 1 }, { role: 'body', sizePx: 18 }], spacingScale: [8, 16, 120], containerWidth: 1200 },
    ...over,
  });
  const text = buildIndex([
    upstream('museum-x--about', { pageType: 'about', qualityScore: 99 }),
    upstream('museum-x'),
    upstream('broken-y', { qualityFlags: ['error-page'] }),
    upstream('low-z', { qualityScore: 30 }),
  ], { commit: 'abcdef1', snapshot: '2026-12-13' });
  const data = text.split('\n').filter((l) => !l.startsWith('#')).join('\n');
  assert.doesNotMatch(data, /long description|Not copied|Their headline|minimalism/);
  const parsed = parseIndex(text);
  assert.deepEqual(validateIndex(parsed), []);
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.rows[0].slug, 'museum-x', 'the landing page wins over a higher-scored about page');
  assert.equal(parsed.rows[0].other_pages, 1);
  assert.deepEqual(parsed.rows[0].h1, { px: 80, weight: 400, line_height: 1 });
  assert.equal(parsed.rows[0].space_max_px, 120);
  assert.equal(parsed.meta.usable_pages, '2');
  assert.equal(parsed.meta.upstream_pages, '4');
});
