// Tests for scripts/validate-content-assets.mjs. Run: node --test scripts/tests/*.test.mjs
// The document in references/content-assets-template.md must pass. Each other test copies it into a
// temporary project with the files it names, breaks one rule, and checks that the validator reports it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, statSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { KINDS, PURPOSES, SOURCES, STATUSES, CLAIM_KINDS, CLAIM_STATUSES, HEADINGS, checkContentAssets } from '../validate-content-assets.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, '..', 'validate-content-assets.mjs');
const refs = join(here, '..', '..', 'references');
const TEMPLATE = readFileSync(join(refs, 'content-assets-template.md'), 'utf8').match(/~~~markdown\n([\s\S]*?)\n~~~/)[1] + '\n';
const FILES = ['public/images/storefront.webp', 'public/images/team-baking.webp', 'public/images/flour-texture.webp', 'public/icons.svg',
  'public/fonts/heading-latin.woff2', 'public/video/how-we-bake.mp4', 'public/video/how-we-bake-poster.webp',
  'public/video/how-we-bake.id.vtt', 'public/files/price-list-v3.pdf'];
const BRIEF = '# Brief: Roti Kenanga\n\n## Profile\n- Main profile: landing page\n- Depth: standard (more pages, no accounts)\n';

function project(doc = TEMPLATE, extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'wc-content-'));
  const files = { 'docs/site-brief.md': BRIEF, 'docs/content-assets.md': doc, ...Object.fromEntries(FILES.map((f) => [f, 'x\n'])), ...extra };
  for (const [name, text] of Object.entries(files)) {
    if (text === null) continue;
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return dir;
}
function run(dir, ...flags) {
  const r = spawnSync(process.execPath, [script, dir, ...flags], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}
function withProject(doc, extra, fn) {
  const dir = project(doc, extra);
  try { return fn(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
}
function breaks(from, to, expected, extra = {}, doc = TEMPLATE) {
  assert.ok(doc.includes(from), `fixture text not found: ${from}`);
  withProject(doc.replace(from, to), extra, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, expected);
  });
}
// The template's video is pending, so its gaps are warnings; these tests need it approved.
const APPROVED_VIDEO = TEMPLATE.replace('    status: pending\n    notes: "Waiting for the final cut without background music."\n', '    status: approved\n');
const valuesIn = (file, field) => {
  const row = readFileSync(join(refs, file), 'utf8').split('\n').find((l) => l.startsWith(`| \`${field}\` |`));
  return [...row.split('|')[3].matchAll(/`([^`]+)`/g)].map((m) => m[1]).sort();
};

test('the template passes, and its pending and missing items are listed', () => {
  withProject(TEMPLATE, {}, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /0 error\(s\), 0 warning\(s\)/);
    assert.match(out, /INFO docs\/content-assets\.md:\d+: asset "video-how-we-bake" is still pending/);
  });
});

test('value lists match the reference tables and the template headings', () => {
  assert.deepEqual(valuesIn('asset-registry.md', 'kind'), [...KINDS].sort());
  assert.deepEqual(valuesIn('asset-registry.md', 'purpose'), [...PURPOSES].sort());
  assert.deepEqual(valuesIn('asset-registry.md', 'source'), [...SOURCES].sort());
  assert.deepEqual(valuesIn('asset-registry.md', 'status'), [...STATUSES].sort());
  assert.deepEqual(valuesIn('content-claims.md', 'kind'), [...CLAIM_KINDS].sort());
  assert.deepEqual(valuesIn('content-claims.md', 'status'), [...CLAIM_STATUSES].sort());
  const headings = [...TEMPLATE.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  assert.deepEqual(headings, HEADINGS);
});

test('the production gate refuses pending, missing, and placeholder material', () => {
  withProject(TEMPLATE, { 'index.html': '<p>Lorem ipsum dolor</p>\n<!-- TODO(content): customer quote -->\n' }, (dir) => {
    const { code, out } = run(dir, '--production');
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/content-assets\.md:\d+: asset "video-how-we-bake" is still pending/);
    assert.match(out, /asset "photo-cakes-missing" is missing/);
    assert.match(out, /claim "claim-customer-quote-01" is missing/);
    assert.match(out, /ERROR index\.html:1: lorem ipsum/);
    assert.match(out, /ERROR index\.html:2: TODO\(content\): customer quote/);
  });
});

test('a placeholder the user decided to publish is a warning in production, by its ID only', () => {
  const approved = APPROVED_VIDEO;
  const decisions = '# Decisions\n\n## 2026-12-12: Go live before the cake photos\n- Why: the opening is this week\n- Accepted placeholders: photo-cakes-missing, claim-customer-quote-01\n';
  const page = '<!-- TODO(content): claim-customer-quote-01 waiting for the real quote -->\n';
  withProject(approved, { 'index.html': page }, (dir) => {
    assert.equal(run(dir, '--production').code, 1);
  });
  withProject(approved, { 'index.html': page, 'docs/decisions.md': decisions }, (dir) => {
    const { code, out } = run(dir, '--production');
    assert.equal(code, 0, out);
    assert.match(out, /WARN docs\/content-assets\.md:\d+: asset "photo-cakes-missing" is missing.*\(accepted placeholder\)/);
    assert.match(out, /WARN index\.html:1: TODO\(content\): claim-customer-quote-01.*\(accepted placeholder\)/);
  });
  // Lorem ipsum, a marker without an accepted ID, and a draft claim stay errors.
  withProject(approved, { 'index.html': `${page}<p>Lorem ipsum</p>\n<!-- TODO(content): prices -->\n`, 'docs/decisions.md': decisions }, (dir) => {
    const { code, out } = run(dir, '--production');
    assert.equal(code, 1, out);
    assert.match(out, /ERROR index\.html:2: lorem ipsum/);
    assert.match(out, /ERROR index\.html:3: TODO\(content\): prices/);
  });
});

test('nothing to check exits with 2; --production still checks a quick project', () => {
  withProject(null, {}, (dir) => {
    assert.equal(run(dir).code, 2);
    writeFileSync(join(dir, 'docs', 'site-brief.md'), BRIEF.replace('standard (more pages, no accounts)', 'quick (one page)'));
    assert.equal(run(dir, '--production').code, 0);
    writeFileSync(join(dir, 'index.html'), '<!-- TODO(content): opening hours -->\n');
    assert.equal(run(dir, '--production').code, 1);
  });
  withProject(null, {}, (dir) => {
    const { code, out } = run(dir, '--production');
    assert.equal(code, 1, out);
    assert.match(out, /depth is standard but docs\/content-assets\.md is missing/);
  });
});

test('a missing heading, claims block, or commercial_site is an error', () => {
  breaks('## Voice', '## Suara', /heading "## Voice" is missing/);
  // A longer word that only starts the same way is not the heading (#44).
  breaks('## Voice', '## Voiceover', /heading "## Voice" is missing/);
  breaks('commercial_site: true\n', '', /commercial_site is missing/);
  withProject(TEMPLATE.replace(/```yaml\nclaims:[\s\S]*?```/, 'No claims yet.'), {}, (dir) => assert.match(run(dir).out, /no claims block/));
});

test('duplicate or malformed asset ids are errors', () => {
  breaks('  - id: team-baking-01', '  - id: hero-storefront-01', /asset id "hero-storefront-01" is used twice/);
  breaks('  - id: icons-ui', '  - id: Icons_UI', /asset id "Icons_UI" is not lowercase/);
});

test('a file that does not exist is an error for an approved asset', () => {
  breaks('file: public/images/storefront.webp', 'file: public/images/shop.webp', /file "public\/images\/shop\.webp" does not exist/);
  breaks('poster: public/video/how-we-bake-poster.webp', 'poster: public/video/poster.webp', /ERROR .*poster "public\/video\/poster\.webp" does not exist/, {}, APPROVED_VIDEO);
});

test('licenses: unclear, non-commercial, and attribution without text', () => {
  breaks('    license: user-owned\n    attribution_required: false\n    acquired_at', '    license: unknown\n    attribution_required: false\n    acquired_at', /approved but has no clear license/);
  breaks('license: "Stock standard license, commercial web use"', 'license: "CC BY-NC 4.0"', /non-commercial license on a commercial site/);
  breaks('    license: "ISC License"\n    attribution_required: false', '    license: "CC BY 4.0"\n    attribution_required: true', /requires attribution but has no attribution_text/);
});

test('stock, open, or generated material is never evidence', () => {
  breaks('    purpose: decoration\n    source: licensed', '    purpose: evidence\n    source: licensed', /is licensed but used as evidence/);
});

test('people and third-party material need permission; generated assets need their checks', () => {
  breaks('    permission: "Written consent from both bakers, 2026-12-10, kept by the owner"\n', '', /shows people and has no permission recorded/);
  breaks('    source: open\n    license: "ISC License"', '    source: third-party\n    license: permission', /belongs to someone else and has no permission recorded/);
  breaks('    source: licensed\n    creator: "Stock photographer, named in the purchase record"\n', '    source: generated\n', /is generated but has no creator[\s\S]*approved without a similarity_check/);
});

test('alt text: required when informative, empty when decorative', () => {
  breaks('    alt: "Two bakers shaping dough at the long wooden table"\n', '', /asset "team-baking-01" is informative but has no alt text/);
  withProject(TEMPLATE.replace('    alt: ""\n    status: approved\n  - id: icons-ui', '    alt: "Flour"\n    status: approved\n  - id: icons-ui'), {}, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /WARN .*asset "texture-flour-01" is decorative but has alt text/);
  });
});

test('video: poster, captions, transcript, and no autoplay with sound', () => {
  breaks('    captions: public/video/how-we-bake.id.vtt\n', '', /ERROR .*asset "video-how-we-bake" \(video\) has no captions/, {}, APPROVED_VIDEO);
  breaks('    duration: "45 s"\n', '    duration: "45 s"\n    autoplay: true\n', /autoplays with sound/);
  withProject(TEMPLATE.replace('    captions: public/video/how-we-bake.id.vtt\n', ''), {}, (dir) => {
    assert.match(run(dir).out, /WARN .*asset "video-how-we-bake" \(video\) has no captions/);
  });
});

test('fonts need a web license; motion, Anatomy, and 3D need fallbacks; documents need a version', () => {
  breaks('    web_license: true\n', '', /asset "font-heading" has no web license recorded/);
  const extra = `  - id: figure-pool-01
    kind: anatomy
    file: public/figures/pool.svg
    purpose: explanation
    source: custom
    license: custom-owned
    alt: "Connection pool figure"
    tier: Figure
    figure_contract: "docs/motion.md, Anatomy figure: pool"
    status: approved
  - id: product-model-01
    kind: model-3d
    file: public/models/product.glb
    purpose: explanation
    source: custom
    license: custom-owned
    alt: "The product, which can be rotated"
    status: approved
`;
  withProject(TEMPLATE.replace('  - id: photo-cakes-missing', `${extra}  - id: photo-cakes-missing`), { 'public/figures/pool.svg': '<svg/>', 'public/models/product.glb': 'x' }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /asset "figure-pool-01" \(anatomy\) has no fallback/);
    assert.match(out, /asset "product-model-01" \(model-3d\) has no poster/);
  });
  breaks('    version: "3"\n', '', /asset "price-list-pdf" \(document\) has no version/);
});

test('a file over its budget is an error unless an exception is recorded', () => {
  const big = 'x'.repeat(210 * 1024);
  breaks('budget_kb: 200', 'budget_kb: 200', /asset "hero-storefront-01" is 210 KB, over its 200 KB budget/, { 'public/images/storefront.webp': big });
  withProject(TEMPLATE.replace('budget_kb: 200', 'budget_kb: 200\n    budget_exception: "Approved by the owner on 2026-12-12 for the print-quality hero"'), { 'public/images/storefront.webp': big }, (dir) => {
    assert.equal(run(dir).code, 0);
  });
});

test('claims need a source, a date for prices, permission for testimonials, and pages', () => {
  breaks('    source: "Price list version 3 (asset price-list-pdf)"\n', '', /claim "claim-cake-price-from" is verified but has no source/);
  breaks('    date: "2026-12-01"\n    pages:\n      - menu', '    pages:\n      - menu', /claim "claim-cake-price-from" \(price\) has no date/);
  breaks('    text: "[Testimonial from a regular customer: waiting for the real quote]"\n    status: missing', '    text: "Always fresh."\n    status: user-approved\n    source: "Customer chat"', /\(testimonial\) has no permission recorded/);
  breaks('    pages:\n      - menu\n', '', /claim "claim-cake-price-from" has no pages/);
});

test('a draft claim is listed in development and refused in production', () => {
  const doc = TEMPLATE.replace('    status: user-approved\n    source: "The owner, brief interview"\n    date: "2026-12-12"\n    pages:\n      - home\n  - id: claim-preorder-cutoff', '    status: draft\n    pages:\n      - home\n  - id: claim-preorder-cutoff');
  withProject(doc, {}, (dir) => {
    assert.match(run(dir).out, /INFO .*claim "claim-baked-daily" is a draft/);
    assert.match(run(dir, '--production').out, /ERROR .*claim "claim-baked-daily" is a draft/);
  });
});

test('at depth full, risky claims need approved_by before production', () => {
  const brief = BRIEF.replace('standard (more pages, no accounts)', 'full (payments)');
  withProject(TEMPLATE, { 'docs/site-brief.md': brief }, (dir) => {
    const { out } = run(dir, '--production');
    assert.match(out, /ERROR .*claim "claim-cake-price-from" \(price\) has no approved_by at depth full/);
    assert.doesNotMatch(out, /claim "claim-baked-daily" .*approved_by/);
  });
});

test('asset ids used by the experience plan, motion storyboards, and docs/3d.md must be in the registry', () => {
  const plan = '# Experience plan\n\n```yaml\nversion: 1\npage: home\nprimary_moment:\n  capability: motion-graphics\n  asset_ids:\n    - hero-storefront-01\n    - hero-video-02\nsupporting: []\n```\n';
  withProject(TEMPLATE, { 'docs/experience-plan.md': plan }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/experience-plan\.md:\d+: the experience plan for "home" \(primary_moment\) uses asset "hero-video-02", which is not in the registry/);
    assert.doesNotMatch(out, /"hero-storefront-01", which/);
  });
  const motion = '# Motion\n\n## Motion graphic: steps\n\n- Assets: `icons-ui`, `step-icons-02`, `public/icons.svg`\n';
  withProject(TEMPLATE, { 'docs/motion.md': motion }, (dir) => {
    const { out } = run(dir);
    assert.match(out, /docs\/motion\.md:5: docs\/motion\.md uses asset "step-icons-02"/);
    assert.doesNotMatch(out, /"icons-ui", which|public\/icons\.svg/);
  });
  const three = '# 3D\n\n| Element | Asset ID | Poster |\n|---|---|---|\n| Cake | `cake-model-01` | yes |\n';
  withProject(TEMPLATE, { 'docs/3d.md': three }, (dir) => assert.match(run(dir).out, /docs\/3d\.md:5: docs\/3d\.md uses asset "cake-model-01"/));
  withProject(TEMPLATE.replace('    status: pending\n    notes: "Waiting', '    status: rejected\n    notes: "Waiting'), { 'docs/motion.md': '- Assets: `video-how-we-bake`\n' }, (dir) => {
    assert.match(run(dir).out, /uses asset "video-how-we-bake", which is rejected/);
  });
});

test('a large registry in docs/content-assets.yaml is merged with the Markdown file', () => {
  const yaml = 'assets:\n  - id: hero-storefront-01\n    kind: photo\n    file: public/images/storefront.webp\n    purpose: atmosphere\n    source: user\n    license: user-owned\n    alt: ""\n    status: approved\n';
  withProject(TEMPLATE, { 'docs/content-assets.yaml': yaml }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/content-assets\.yaml:2: asset id "hero-storefront-01" is used twice \(also at docs\/content-assets\.md:\d+\)/);
  });
});

test('a review date that has passed is a warning, and gate findings follow the requested level', () => {
  const dir = project(TEMPLATE.replace('review_by: "2027-06-12"', 'review_by: "2000-01-31"'));
  try {
    const r = checkContentAssets(dir, { gateLevel: 'WARN' });
    assert.ok(r.findings.some((f) => f.level === 'WARN' && /was due for review on 2000-01-31/.test(f.message)));
    assert.ok(r.findings.some((f) => f.level === 'WARN' && /"video-how-we-bake" is still pending/.test(f.message)));
    assert.ok(!r.findings.some((f) => f.level === 'ERROR'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the script changes no files', () => {
  withProject(TEMPLATE.replace('## Voice', '## Suara'), { 'index.html': '<!-- TODO(content): x -->\n' }, (dir) => {
    const snapshot = () => {
      const out = [];
      const walk = (d) => readdirSync(d).forEach((n) => {
        const p = join(d, n);
        const st = statSync(p);
        if (st.isDirectory()) walk(p); else out.push(`${p} ${st.mtimeMs} ${st.size}`);
      });
      walk(dir);
      return out.sort().join('\n');
    };
    const before = snapshot();
    run(dir);
    run(dir, '--production', '--json');
    assert.equal(snapshot(), before);
  });
});

test('alt: false, an impossible review date, and a path out of the project are errors (#30, #34)', () => {
  breaks(`    alt: "Roti Kenanga's storefront at 6 am, with the morning bread in the window"`, '    alt: false', /ERROR [^\n]*has no alt text|WARN [^\n]*has no alt text/);
  breaks('    review_by: "2027-06-12"', '    review_by: "2027-99-99"', /review_by "2027-99-99" is not a real date/);
  breaks('    file: public/images/storefront.webp', '    file: ../outside.webp', /file "\.\.\/outside\.webp" is outside the project/);
});

test('an asset that links out of the project is never read (#34)', { skip: process.platform === 'win32' && 'symlinks need extra rights on Windows' }, () => {
  const outside = mkdtempSync(join(tmpdir(), 'wc-outside-'));
  writeFileSync(join(outside, 'big.webp'), 'x'.repeat(4096));
  try {
    withProject(TEMPLATE, { 'public/images/storefront.webp': null }, (dir) => {
      symlinkSync(join(outside, 'big.webp'), join(dir, 'public/images/storefront.webp'));
      const { code, out } = run(dir);
      assert.equal(code, 1, out);
      assert.match(out, /file "public\/images\/storefront\.webp" is outside the project/);
    });
  } finally { rmSync(outside, { recursive: true, force: true }); }
});

test('a TODO(content) excerpt never prints a key, and an unknown option stops the check (#30, #34)', () => {
  withProject(TEMPLATE, { 'src/index.html': '<p>TODO(content) ask owner, test key sk_live_abcdefghijklmnop1234</p>\n' }, (dir) => {
    const { out } = run(dir, '--production');
    assert.match(out, /TODO\(content\) ask owner/);
    assert.doesNotMatch(out, /sk_live_abcdefghijklmnop1234/);
    const typo = run(dir, '--productionn');
    assert.equal(typo.code, 3, typo.out);
    assert.match(typo.out, /Known options: --json, --production/);
  });
});
