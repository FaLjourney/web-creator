// Tests for scripts/validate-experience-plan.mjs. Run: node --test scripts/tests/*.test.mjs
// The four example plans must pass. Each other test copies one example into a temporary
// project, breaks one rule, and checks that the validator reports it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { CAPABILITIES, parseYaml } from '../validate-experience-plan.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, '..', 'validate-experience-plan.mjs');
const examples = join(here, '..', '..', 'references', 'experience-plans');
const registry = join(here, '..', '..', 'references', 'capability-registry.md');
const example = (name) => readFileSync(join(examples, `${name}.md`), 'utf8');

function run(target) {
  const r = spawnSync(process.execPath, [script, target], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}
function withPlan(text, fn) {
  const dir = mkdtempSync(join(tmpdir(), 'wc-plan-'));
  try {
    mkdirSync(join(dir, 'docs'));
    writeFileSync(join(dir, 'docs', 'experience-plan.md'), text);
    return fn(run(dir));
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
function breaks(name, from, to, expected) {
  const text = example(name);
  assert.ok(text.includes(from), `fixture text not found: ${from}`);
  withPlan(text.replace(from, to), ({ code, out }) => {
    assert.equal(code, 1, out);
    assert.match(out, expected);
  });
}

test('all example plans and the template pass', () => {
  for (const f of readdirSync(examples).filter((n) => n.endsWith('.md'))) {
    const { code, out } = run(join(examples, f));
    assert.equal(code, 0, `${f}\n${out}`);
    assert.match(out, /0 error\(s\)/);
  }
});

test('capability names match the registry headings', () => {
  const headings = [...readFileSync(registry, 'utf8').matchAll(/^### `([\w-]+)`$/gm)].map((m) => m[1]);
  assert.deepEqual([...headings].sort(), Object.keys(CAPABILITIES).sort());
});

test('a missing plan or a plan without yaml exits with 2', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wc-plan-'));
  try {
    assert.equal(run(dir).code, 2);
    mkdirSync(join(dir, 'docs'));
    writeFileSync(join(dir, 'docs', 'experience-plan.md'), '# Experience plan\n\nNo blocks yet.\n');
    assert.equal(run(dir).code, 2);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the execution mode is one of the contract modes', () => {
  breaks('local-service', 'execution_mode: autonomous-preview', 'execution_mode: autopilot', /execution_mode "autopilot" is not known/);
  const text = example('local-service').replace('execution_mode: autonomous-preview', 'execution_mode: autonomous-production');
  withPlan(text, ({ code, out }) => assert.equal(code, 0, out));
});

test('more than two supporting moments is an error', () => {
  breaks('product-tool', 'rejected:\n', `  - capability: background-system
    recipe: "BG-08 Pattern from the product"
    section: preview
    purpose: "Moving pattern."
    limits: "Slow."

rejected:
`, /3 supporting moments/);
});

test('two supporting moments from the same capability are an error', () => {
  breaks('physical-product-3d', '  - capability: scroll-motion\n    recipe: sticky', '  - capability: motion-graphics\n    recipe: "MG-12 Rotating features"', /two supporting moments use motion-graphics/);
});

test('a capability both chosen and rejected is an error', () => {
  breaks('local-service', '  - capability: anatomy\n    reason:', '  - capability: motion-graphics\n    recipe: "MG-06"\n    reason:', /both chosen .* and rejected/);
});

test('a capability outside the registry is an error', () => {
  breaks('saas-anatomy', 'capability: anatomy\n  recipe:', 'capability: lottie\n  recipe:', /not in the registry/);
});

test('two intensity 3 sections in a row need a reason', () => {
  breaks('saas-anatomy', '  - section: features\n    intensity: 1', '  - section: features\n    intensity: 3', /both intensity 3 in a row/);
});

test('missing mobile and reduced-motion fallbacks are errors', () => {
  breaks('local-service', '  mobile: "A large touch slider, or the two photos stacked."\n', '', /fallbacks\.mobile is missing/);
  breaks('local-service', '  reduced_motion: "The two photos side by side."\n', '', /fallbacks\.reduced_motion is missing/);
});

test('WebGL without a real no_webgl fallback is an error', () => {
  breaks('physical-product-3d', 'no_webgl: "A photo gallery per variant, with the poster image first."', 'no_webgl: "Not relevant"', /uses WebGL, so no_webgl needs a real fallback/);
});

test('3D without a poster is an error', () => {
  const text = example('physical-product-3d').replace(/poster/gi, 'image');
  withPlan(text, ({ code, out }) => { assert.equal(code, 1); assert.match(out, /3D has no poster/); });
});

test('an Anatomy Epic needs the user\'s explicit choice', () => {
  breaks('saas-anatomy', 'tier: Figure', 'tier: Epic', /Anatomy Epic needs the user's explicit choice/);
  withPlan(example('saas-anatomy').replace('tier: Figure', 'tier: Epic\n  approved_by_user: true'), ({ code, out }) => assert.equal(code, 0, out));
});

test('Anatomy needs a tier and a publication stop condition', () => {
  breaks('saas-anatomy', '  tier: Figure\n', '', /needs tier: Figure, Hero, or Epic/);
  breaks('saas-anatomy', '  - kind: publication\n    condition: "Publishing the figure to Anatomy\'s community gallery."\n', '', /no "publication" stop condition/);
});

test('explanatory motion graphics need a static state', () => {
  breaks('local-service', '  static_state: "The before and after photos side by side."\n', '', /MG-06 has no static_state/);
});

test('cost and license stop conditions are required', () => {
  breaks('local-service', '  - kind: cost\n    condition: "Paid stock photos or a paid photographer."\n', '', /no "cost" stop condition/);
  breaks('local-service', '  - kind: license\n', '  - kind: legal\n', /kind "legal" is not known/);
});

test('empty time or performance budgets are errors', () => {
  breaks('local-service', 'time: "Light: uses the project photos that already exist."', 'time: ""', /budgets\.time is empty/);
  breaks('local-service', '  performance: "Two responsive hero photos; no WebGL; LCP compared before and after."\n', '', /budgets\.performance is empty/);
});

test('a dashboard page gets no main moment', () => {
  breaks('local-service', 'page: home', 'page: dashboard', /state feedback only/);
});

test('calm energy refuses moving backgrounds and pins', () => {
  breaks('product-tool', 'energy: lively', 'energy: calm', /calm energy has no parallax scroll/);
});

test('a page without a main moment needs a reason', () => {
  const text = example('local-service').replace(/primary_moment:\n(  .*\n)+/, 'primary_moment:\n  capability: none\n');
  withPlan(text, ({ code, out }) => { assert.equal(code, 1); assert.match(out, /without a main moment needs a reason/); });
});

test('reveals are not moments and MG-23 belongs to the background system', () => {
  breaks('physical-product-3d', 'recipe: sticky', 'recipe: reveal', /reveal is not a moment/);
  breaks('saas-anatomy', 'recipe: "MG-11 Interface in action"', 'recipe: "MG-23 Ambient background"', /MG-23 is a moving background/);
});

test('asset_ids must be a list of IDs', () => {
  breaks('local-service', '  asset_ids:\n    - before-kitchen-01\n    - after-kitchen-01\n', '  asset_ids: before-kitchen-01\n', /asset_ids must be a list of asset IDs/);
});

test('the YAML subset reports tabs, flow maps, and unquoted ": "', () => {
  const r = parseYaml('page: home\n\tenergy: calm\nmap: {a: b}\nnote: one: two\n');
  const messages = r.errors.map((e) => e.message).join('\n');
  assert.match(messages, /tab used for indentation/);
  assert.match(messages, /only allowed empty/);
  assert.match(messages, /contains ": "/);
});

test('the parser reads a flow list of plain values', () => {
  const r = parseYaml('temperatures: [warm, calm]\nempty: []\nquoted: ["a, b", c]\n');
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.value, { temperatures: ['warm', 'calm'], empty: [], quoted: ['a, b', 'c'] });
  const nested = parseYaml('list: [[a]]\n');
  assert.match(nested.errors.map((e) => e.message).join('\n'), /only hold plain values/);
});

const STYLE_CONSTRAINTS = `style_constraints:
  temperatures: [warm, calm]
  energy_ceiling: calm
  forbidden_color_behavior: [neon-dark, gradient-led]
  forbidden_texture: [grain]
  conflicts: [busy-texture-vs-explanatory-moment, neon-dark-vs-light-assets]

section_plan:
`;

test('a plan with style_constraints passes, in flow or block lists', () => {
  const text = example('local-service');
  assert.ok(text.includes('section_plan:\n'));
  withPlan(text.replace('section_plan:\n', STYLE_CONSTRAINTS), ({ code, out }) => assert.equal(code, 0, out));
  const block = STYLE_CONSTRAINTS.replace('temperatures: [warm, calm]', 'temperatures:\n    - warm\n    - calm');
  withPlan(text.replace('section_plan:\n', block), ({ code, out }) => assert.equal(code, 0, out));
});

test('an older plan without style_constraints still passes', () => {
  assert.ok(!example('local-service').includes('style_constraints'));
  withPlan(example('local-service'), ({ code, out }) => assert.equal(code, 0, out));
});

test('unknown style_constraints values are errors naming the field', () => {
  const base = example('local-service').replace('section_plan:\n', STYLE_CONSTRAINTS);
  const cases = [
    ['temperatures: [warm, calm]', 'temperatures: [warm, neon]', /style_constraints\.temperatures value "neon" is not known/],
    ['temperatures: [warm, calm]', 'temperatures: []', /style_constraints\.temperatures is empty/],
    ['energy_ceiling: calm', 'energy_ceiling: wild', /style_constraints\.energy_ceiling "wild" is not known/],
    ['forbidden_color_behavior: [neon-dark, gradient-led]', 'forbidden_color_behavior: [sparkly]', /style_constraints\.forbidden_color_behavior value "sparkly" is not known/],
    ['forbidden_texture: [grain]', 'forbidden_texture: [velvet]', /style_constraints\.forbidden_texture value "velvet" is not known/],
    ['conflicts: [busy-texture-vs-explanatory-moment, neon-dark-vs-light-assets]', 'conflicts: [style-vs-everything]', /style_constraints\.conflicts value "style-vs-everything" is not known/],
    ['temperatures: [warm, calm]', 'temperatures: warm', /style_constraints\.temperatures must be a list/],
  ];
  for (const [from, to, expected] of cases) {
    assert.ok(base.includes(from), `fixture text not found: ${from}`);
    withPlan(base.replace(from, to), ({ code, out }) => {
      assert.equal(code, 1, out);
      assert.match(out, expected);
    });
  }
});

test('the parser reads nested maps, lists of maps, comments, and quotes', () => {
  const r = parseYaml('a: 1 # note\nb:\n  c: "x: y"\n  d: true\ne:\n  - k: v\n    n: 2\n  - plain\nf: []\n');
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.value, { a: 1, b: { c: 'x: y', d: true }, e: [{ k: 'v', n: 2 }, 'plain'], f: [] });
});

test('false is not a filled value, and an unknown option stops the check (#30)', () => {
  breaks('physical-product-3d', '  time: "Heavy: one 3D model and three materials, estimate agreed with the user."', '  time: false', /budgets\.time is empty/);
  const r = spawnSync(process.execPath, [script, examples, '--jsno'], { encoding: 'utf8' });
  assert.equal(r.status, 3, r.stdout + r.stderr);
  assert.match(r.stderr, /Known options: --json/);
});
