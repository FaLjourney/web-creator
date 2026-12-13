// Tests for scripts/validate-data-migration.mjs. Run: node --test scripts/tests/*.test.mjs
// The document in references/data-migration-template.md must pass. Each other test copies it into a
// temporary project, breaks one rule, and checks that the validator reports it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { PHASES, KINDS, PASSWORDS, HASHES, VERIFICATIONS, QUARANTINE_STATUSES, MISSING_RULES, HEADINGS } from '../validate-data-migration.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, '..', 'validate-data-migration.mjs');
const refs = join(here, '..', '..', 'references');
const TEMPLATE = readFileSync(join(refs, 'data-migration-template.md'), 'utf8').match(/~~~markdown\n([\s\S]*?)\n~~~/)[1] + '\n';
const REGISTRY = '# Content and assets\n\n```yaml\nversion: 1\ncommercial_site: true\nassets:\n  - id: photo-products-bulk\n    status: approved\n  - id: photo-parang-hero\n    status: pending\n  - id: photo-old-banner\n    status: rejected\n```\n';

function withProject(files, fn) {
  const dir = mkdtempSync(join(tmpdir(), 'wc-migration-'));
  try {
    for (const [name, text] of Object.entries({ 'docs/content-assets.md': REGISTRY, ...files })) {
      if (text === null) continue;
      mkdirSync(dirname(join(dir, name)), { recursive: true });
      writeFileSync(join(dir, name), text);
    }
    return fn(dir);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
function run(dir) {
  const r = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}
function edit(from, to, doc = TEMPLATE) {
  assert.ok(doc.includes(from), `fixture text not found: ${from}`);
  return doc.replace(from, to);
}
function breaks(from, to, expected, level = 'ERROR', doc = TEMPLATE) {
  withProject({ 'docs/data-migration.md': edit(from, to, doc) }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, level === 'ERROR' ? 1 : 0, out);
    assert.match(out, new RegExp(`${level} [^\\n]*${expected.source}`));
  });
}
const valuesIn = (field) => {
  const row = readFileSync(join(refs, 'migration-mapping.md'), 'utf8').split('\n').find((l) => l.startsWith(`| \`${field}\` |`));
  assert.ok(row, `no table row for ${field}`);
  return [...row.split('|')[2].matchAll(/`([^`]+)`/g)].map((m) => m[1]).sort();
};

test('the template passes with no error and no warning', () => {
  withProject({ 'docs/data-migration.md': TEMPLATE }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /Summary: phase cutover, 6 entities, 0 open quarantine row\(s\), 0 error\(s\), 0 warning\(s\)/);
  });
});

test('value lists match the reference tables and the template headings', () => {
  assert.deepEqual(valuesIn('phase'), [...PHASES].sort());
  assert.deepEqual(valuesIn('kind'), [...KINDS].sort());
  assert.deepEqual(valuesIn('passwords'), [...PASSWORDS].sort());
  assert.deepEqual(valuesIn('hash_algorithm'), [...HASHES].sort());
  assert.deepEqual(valuesIn('verification'), [...VERIFICATIONS].sort());
  assert.deepEqual(valuesIn('Status'), [...QUARANTINE_STATUSES].sort());
  assert.deepEqual(valuesIn('missing'), [...MISSING_RULES].sort());
  assert.deepEqual([...TEMPLATE.matchAll(/^## (.+)$/gm)].map((m) => m[1]), HEADINGS);
});

test('no plan means nothing to check (exit 2)', () => {
  withProject({}, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 2, out);
    assert.match(out, /No data migration plan/);
  });
});

test('counts that do not add up are a lost record', () => {
  breaks('      created: 405\n', '      created: 404\n', /entity "products": 411 records accounted for out of 412 in the source/);
});

test('statuses need a quarantine rule, and every entity needs an identity and a re-run key', () => {
  breaks('    unknown_status: quarantine\n    missing:\n', '    unknown_status: skip\n    missing:\n', /entity "products" has no quarantine rule for unknown statuses/);
  breaks('    upsert_on: source_id\n    statuses: {}\n    personal_data: false\n    counts:\n      source: 14\n', '    statuses: {}\n    personal_data: false\n    counts:\n      source: 14\n', /entity "categories" has no upsert_on/);
  breaks('      short_description: leave-empty\n', '      short_description: "Batik"\n', /missing value rule "Batik"/);
});

test('passwords are never copied as plaintext, and hashes move only with a safe algorithm', () => {
  breaks('    passwords: reset\n', '    passwords: plaintext\n', /passwords "plaintext" is not allowed/);
  breaks('    passwords: reset\n', '    passwords: migrate-hash\n    hash_algorithm: phpass\n', /hashes move only with a safe algorithm the target supports \("phpass" is not one\)/);
  withProject({ 'docs/data-migration.md': edit('    passwords: reset\n', '    passwords: migrate-hash\n    hash_algorithm: bcrypt\n') }, (dir) => {
    assert.equal(run(dir).code, 0);
  });
});

test('admin rights from a role mapping are a warning, and users are always personal data', () => {
  breaks('      administrator: skip\n', '      administrator: admin\n', /role "administrator" becomes "admin"/, 'WARN');
  const doc = edit('    personal_data: true\n    passwords: reset\n', '    personal_data: false\n    passwords: reset\n');
  withProject({ 'docs/data-migration.md': doc }, (dir) => assert.match(run(dir).out, /ERROR [^\n]*entity "customers" is users but personal_data is false/));
});

test('money needs a reconcile rule, and bookings need a time zone', () => {
  breaks('    money: true\n    currency: IDR\n    reconcile: "Per order', '    money: true\n    currency: IDR\n    notes: "Per order', /entity "orders" holds money but has no reconcile rule/);
  breaks('  - id: posts\n    kind: content\n', '  - id: posts\n    kind: bookings\n', /entity "posts" is bookings but has no timezone/);
});

test('each phase needs its evidence', () => {
  breaks('    verification: match\n  - id: products\n', '  - id: products\n', /entity "categories" has no verification in phase cutover/);
  breaks('backup:\n  source:', 'saved:\n  source:', /backup is missing/);
  breaks('      unchanged: 0\n      skipped: 0\n      quarantined: 0\n    verification: match\n', '      unchanged: 0\n      skipped: 0\n      quarantined: 0\n    verification: unexplained\n', /entity "categories" has an unexplained difference/);
  // In phase planned, counts and verification are not needed yet.
  const planned = TEMPLATE.replace('phase: cutover', 'phase: planned').replace(/\n {4}counts:\n(?: {6}\w+: \d+\n)+/g, '\n').replace(/\n {4}verification: \w+\n/g, '\n');
  withProject({ 'docs/data-migration.md': planned }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
  });
  withProject({ 'docs/data-migration.md': planned.replace('phase: planned', 'phase: dry-run') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR [^\n]*entity "orders" has no counts in phase dry-run/);
    assert.doesNotMatch(out, /has no verification/);
  });
});

test('a migration is not done while quarantine rows are open or the result is empty', () => {
  const open = edit('| Owner confirmed 1873 is the real product | migrated |', '| Owner confirmed 1873 is the real product | open |');
  withProject({ 'docs/data-migration.md': open }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.match(out, /WARN docs\/data-migration\.md:\d+: quarantine row 1873 is still open/);
  });
  withProject({ 'docs/data-migration.md': open.replace('phase: cutover', 'phase: done') }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/data-migration\.md:\d+: quarantine row 1873 is still open/);
    assert.match(out, /ERROR docs\/data-migration\.md:\d+: phase is done but ## Result is empty/);
  });
  breaks('| migrated |\n| 1874', '| fixed |\n| 1874', /quarantine row 1873: status "fixed" is not known/);
});

test('redirects: chains, duplicates, missing targets, and a CSV map', () => {
  breaks('    new: /products\n    code: 301\n', '    new: /product/batik-tulis-parang/\n    code: 301\n', /redirect chain: \/shop\/ goes to \/product\/batik-tulis-parang\//);
  breaks('  - old: /product-category/batik-tulis/\n', '  - old: /shop/\n', /old URL \/shop\/ appears twice/);
  breaks('    new: /journal/cara-merawat-batik-tulis\n', '', /\/blog\/cara-merawat-batik-tulis\/ has code 301 but no new URL/);
  breaks('  - old: /2019/05/promo-lebaran/\n    code: 410\n', '  - old: /2019/05/promo-lebaran/\n    new: /journal\n    code: 302\n', /uses a temporary redirect \(302\)/, 'WARN');
  const csvDoc = TEMPLATE.replace(/redirects:\n(?: {2}- old: .*\n(?: {4}.*\n)*)+/, 'redirects: docs/migration/redirects.csv\n');
  assert.ok(csvDoc.includes('redirects: docs/migration/redirects.csv'));
  withProject({ 'docs/data-migration.md': csvDoc, 'docs/migration/redirects.csv': 'old,new,code\n/shop/,/products,301\n/old-page/,,410\n' }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
  });
  withProject({ 'docs/data-migration.md': csvDoc, 'docs/migration/redirects.csv': 'old,new,code\n/shop/,/products,301\n/products,/catalog,301\n' }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR docs\/migration\/redirects\.csv:2: redirect chain: \/shop\/ goes to \/products/);
  });
  withProject({ 'docs/data-migration.md': csvDoc }, (dir) => assert.match(run(dir).out, /redirect map docs\/migration\/redirects\.csv does not exist/));
});

test('media asset IDs must be in the asset registry and not rejected', () => {
  breaks('      - photo-parang-hero\n', '      - photo-unknown\n', /entity "product-photos" uses asset "photo-unknown", which is not in the registry/);
  breaks('      - photo-parang-hero\n', '      - photo-old-banner\n', /uses asset "photo-old-banner", which is rejected/);
});

test('secrets are errors and email addresses are warnings in migration documents', () => {
  breaks('  export: "MySQL dump', '  export: "postgres://shop:hunter2@db.example.net/shop and MySQL dump', /possible connection string with a password/);
  breaks('| 2210 | products | No price |', '| 2210 | products | No price, asked budi.santoso@gmail.com |', /an email address in a migration document \(b\*\*\*@gmail\.com\)/, 'WARN');
});

test('an IDR amount is never multiplied by 100 (IDR has no minor unit in practice)', () => {
  const idr = 'price_minor equals regular_price in whole rupiah (IDR factor 1: no minor unit in practice) for every product';
  breaks(idr, 'price_minor equals regular_price times 100 for every product', /entity "products": the reconcile rule multiplies a IDR amount by 100/);
  // Without a currency line, rupiah named in the rule is enough to catch it, and the missing currency is a warning.
  const noCurrency = edit('    currency: IDR\n    reconcile: "price_minor', '    reconcile: "price_minor');
  breaks(idr, 'price_minor equals regular_price (rupiah) times 100 for every product', /multiplies a rupiah amount by 100/, 'ERROR', noCurrency);
  breaks('    currency: IDR\n    reconcile: "price_minor', '    reconcile: "price_minor', /entity "products" holds money but names no currency/, 'WARN');
  // USD keeps factor 100.
  withProject({ 'docs/data-migration.md': edit(idr, 'price_minor equals regular_price times 100 for every product', edit('    currency: IDR\n    reconcile: "price_minor', '    currency: USD\n    reconcile: "price_minor')) }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 0, out);
    assert.doesNotMatch(out, /multiplies/);
  });
  breaks('    currency: IDR\n    reconcile: "price_minor', '    currency: rupiah\n    reconcile: "price_minor', /currency "rupiah" is not an ISO 4217 code/);
});

test('a restore that was not tested is not filled in', () => {
  const line = TEMPLATE.match(/  restore_tested: .*\n/)[0];
  breaks(line, '  restore_tested: false\n', /backup.restore_tested is missing/);
});

test('a manifest that is not a map is an error, not a silent pass', () => {
  withProject({ 'docs/data-migration.md': null, 'docs/data-migration.yaml': '- version: 1\n- phase: planned\n' }, (dir) => {
    const { code, out } = run(dir);
    assert.equal(code, 1, out);
    assert.match(out, /ERROR [^\n]*the manifest is a list, not a map/);
  });
});

test('a redirect map outside the project is never read', () => {
  const withCsv = (path) => TEMPLATE.replace(/redirects:\n(?: {2}- old:.*\n(?: {4}\w+:.*\n)*)+/, `redirects: ${path}\n`);
  assert.notEqual(withCsv('x'), TEMPLATE, 'the fixture has an inline redirect list');
  withProject({ 'outside.csv': 'old,new,code\n/a,/b,301\n' }, (outer) => {
    withProject({ 'docs/data-migration.md': withCsv(`../${outer.split(/[\\/]/).pop()}/outside.csv`) }, (dir) => {
      const { code, out } = run(dir);
      assert.equal(code, 1, out);
      assert.match(out, /ERROR [^\n]*redirect map \.\.\/\S+ is outside the project/);
      assert.doesNotMatch(out, /\/a\b/);
    });
  });
});

test('an unknown option stops the check', () => {
  withProject({ 'docs/data-migration.md': TEMPLATE }, (dir) => {
    const r = spawnSync(process.execPath, [script, dir, '--strict'], { encoding: 'utf8' });
    assert.equal(r.status, 3, r.stdout + r.stderr);
  });
});
