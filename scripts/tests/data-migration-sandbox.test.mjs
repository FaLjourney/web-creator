// Sandbox proof for the data-migration skill. Run: node --test scripts/tests/*.test.mjs
// Moves evals/sandbox/data-migration/store-export.json into a SQLite file with the sandbox import and checks
// the rules of references/migration-cutover.md: dry run, quarantine, counts, re-run, resume, update, restore.
// Skipped when this Node.js has no node:sqlite (it needs 22.13 or newer).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const sandbox = join(here, '..', '..', 'evals', 'sandbox', 'data-migration');
const SOURCE = JSON.parse(readFileSync(join(sandbox, 'store-export.json'), 'utf8'));
let lib = null;
try { lib = await import(pathToFileURL(join(sandbox, 'import.mjs')).href); } catch { lib = null; }
const opts = { skip: lib ? false : 'node:sqlite is not available in this Node.js version' };
const clone = () => JSON.parse(JSON.stringify(SOURCE));

function withDb(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'wc-sandbox-'));
  try { return fn(dir, (name = 'target.db') => lib.openTarget(join(dir, name))); } finally { rmSync(dir, { recursive: true, force: true }); }
}
const EXPECTED = {
  categories: { source: 2, created: 2, updated: 0, unchanged: 0, skipped: 0, quarantined: 0 },
  products: { source: 8, created: 3, updated: 0, unchanged: 0, skipped: 1, quarantined: 4 },
  customers: { source: 5, created: 2, updated: 0, unchanged: 0, skipped: 1, quarantined: 2 },
  orders: { source: 7, created: 3, updated: 0, unchanged: 0, skipped: 1, quarantined: 3 },
};

test('a dry run writes nothing and reports the same counts as the real run', opts, () => withDb((dir, open) => {
  const db = open();
  const dry = lib.migrate(db, SOURCE, { dryRun: true });
  assert.deepEqual(dry.counts, EXPECTED);
  assert.equal(db.prepare('select count(*) n from products').get().n, 0);
  assert.equal(db.prepare('select count(*) n from migration_quarantine').get().n, 0);
  const real = lib.migrate(db, SOURCE);
  assert.deepEqual(real.counts, EXPECTED);
  db.close();
}));

test('quarantine holds duplicates, unknown statuses, missing prices, and totals that do not match, with reasons', opts, () => withDb((dir, open) => {
  const db = open();
  const { quarantine } = lib.migrate(db, SOURCE);
  const reasons = Object.fromEntries(quarantine.map((q) => [`${q.entity}:${q.source_id}`, q.reason]));
  assert.match(reasons['products:104'], /SKU BAG-01 used by more than one product/);
  assert.match(reasons['products:105'], /SKU BAG-01/);
  assert.match(reasons['products:106'], /no price/);
  assert.match(reasons['products:108'], /unknown status "future"/);
  assert.match(reasons['customers:2'], /email shared/);
  assert.match(reasons['orders:5002'], /total 1010000 does not match items, shipping, and discount \(940000\)/);
  assert.match(reasons['orders:5006'], /does not match/);
  assert.match(reasons['orders:5007'], /customer not migrated/);
  assert.equal(db.prepare('select count(*) n from migration_quarantine').get().n, 9);
  db.close();
}));

test('verification: counts add up, money matches the source, no orphans, no password hash in the target', opts, () => withDb((dir, open) => {
  const db = open();
  const { counts } = lib.migrate(db, SOURCE);
  const v = lib.verify(db, SOURCE, counts);
  assert.ok(v.ok, JSON.stringify(v.checks, null, 2));
  assert.equal(db.prepare("select count(*) n from order_items where product_id is null").get().n, 1, 'the deleted product keeps its item as text');
  assert.equal(db.prepare("select role from customers where source_id = '4'").get().role, 'staff');
  assert.equal(db.prepare("select count(*) n from customers where role like '%admin%'").get().n, 0);
  db.close();
}));

test('a second run creates and updates nothing', opts, () => withDb((dir, open) => {
  const db = open();
  lib.migrate(db, SOURCE, { runId: 'first' });
  const before = lib.snapshot(db);
  const again = lib.migrate(db, SOURCE, { runId: 'second' });
  for (const c of Object.values(again.counts)) { assert.equal(c.created, 0); assert.equal(c.updated, 0); }
  assert.equal(again.counts.products.unchanged, 3);
  assert.equal(lib.snapshot(db), before);
  db.close();
}));

test('a run stopped in the middle of a batch resumes from its checkpoint and ends like a clean run', opts, () => withDb((dir, open) => {
  const clean = open('clean.db');
  lib.migrate(clean, SOURCE, { runId: 'r1' });
  const expected = lib.snapshot(clean);
  clean.close();
  const db = open('resumed.db');
  assert.throws(() => lib.migrate(db, SOURCE, { runId: 'r1', failAfterBatches: 3 }), /simulated failure in products after 3 committed batch\(es\)/);
  assert.equal(db.prepare('select count(*) n from products').get().n, 3, 'only the committed batches are in the target');
  assert.equal(db.prepare("select last_source_id from migration_checkpoints where entity = 'products' and run_id = 'r1'").get().last_source_id, '104');
  const resumed = lib.migrate(db, SOURCE, { runId: 'r1' });
  for (const [entity, c] of Object.entries(resumed.counts)) {
    assert.equal(c.created + c.updated + c.unchanged + c.skipped + c.quarantined, c.source, entity);
  }
  assert.equal(lib.snapshot(db), expected);
  assert.ok(lib.verify(db, SOURCE, resumed.counts).ok);
  db.close();
}));

test('a changed source record is updated, and a restore from the backup copy brings back the state before the run', opts, () => withDb((dir, open) => {
  const db = open();
  lib.migrate(db, SOURCE, { runId: 'initial' });
  db.close();
  copyFileSync(join(dir, 'target.db'), join(dir, 'backup.db'));
  const reopened = open();
  const before = lib.snapshot(reopened);
  const changed = clone();
  changed.products[0].regular_price = '475.000';
  const delta = lib.migrate(reopened, changed, { runId: 'delta' });
  assert.equal(delta.counts.products.updated, 1);
  assert.equal(delta.counts.products.created, 0);
  assert.equal(reopened.prepare("select count(*) n from products where source_id = '101'").get().n, 1);
  assert.equal(reopened.prepare("select price_minor from products where source_id = '101'").get().price_minor, 475000);
  reopened.close();
  copyFileSync(join(dir, 'backup.db'), join(dir, 'target.db'));
  const restored = open();
  assert.equal(lib.snapshot(restored), before);
  restored.close();
}));

test('the checkpoint survives an export in another order, a bad batch size stops, and earlier records are looked up, not assumed (#44)', opts, () => withDb((dir, open) => {
  // Every database is closed before the folder is removed: Windows cannot delete an open file.
  const zero = open('zero.db');
  assert.throws(() => lib.migrate(zero, SOURCE, { batchSize: 0 }), /batchSize must be a whole number of 1 or more/);
  zero.close();
  const clean = open('clean.db');
  const cleanRun = lib.migrate(clean, SOURCE, { runId: 'r1' });
  const expected = lib.snapshot(clean);
  clean.close();
  const db = open('reordered.db');
  assert.throws(() => lib.migrate(db, SOURCE, { runId: 'r1', failAfterBatches: 3 }), /simulated failure/);
  // The same export produced again in reverse order: resuming by position would skip records.
  const reversed = clone();
  for (const k of Object.keys(reversed)) if (Array.isArray(reversed[k])) reversed[k].reverse();
  const resumed = lib.migrate(db, reversed, { runId: 'r1' });
  assert.equal(lib.snapshot(db), expected);
  for (const entity of Object.keys(resumed.counts)) {
    const [a, b] = [resumed.counts[entity], cleanRun.counts[entity]];
    // Skipped and quarantined records keep their category on resume; only written ones become unchanged.
    assert.equal(a.skipped, b.skipped, entity);
    assert.equal(a.quarantined, b.quarantined, entity);
    assert.equal(a.created + a.unchanged, b.created, entity);
  }
  db.prepare("delete from order_items").run();
  db.prepare("delete from orders").run();
  db.prepare("delete from products where source_id = '101'").run();
  assert.throws(() => lib.migrate(db, SOURCE, { runId: 'r1' }), /covers source ID 101, but the target has no row for it/);
  db.close();
}));

test('amounts that are not whole rupiah are not guessed', opts, () => {
  assert.equal(lib.rupiah('1.010.000'), 1010000);
  assert.equal(lib.rupiah('450000'), 450000);
  assert.equal(lib.rupiah('450,50'), null);
  assert.equal(lib.rupiah(''), null);
  assert.equal(lib.rupiah('Rp 450.000'), null);
});

// The blog part needs no database: blog.mjs is a pure transform of blog-export.json.
const blog = await import(pathToFileURL(join(sandbox, 'blog.mjs')).href);
const BLOG = JSON.parse(readFileSync(join(sandbox, 'blog-export.json'), 'utf8'));

test('a blog export moves with counts that add up and a quarantine for what cannot move safely', () => {
  const r = blog.migrateBlog(BLOG);
  assert.deepEqual(r.counts, {
    categories: { source: 2, created: 2, updated: 0, unchanged: 0, skipped: 0, quarantined: 0 },
    posts: { source: 7, created: 3, updated: 0, unchanged: 0, skipped: 2, quarantined: 2 },
    media: { source: 3, created: 2, updated: 0, unchanged: 0, skipped: 0, quarantined: 1 },
  });
  for (const c of Object.values(r.counts)) assert.equal(c.created + c.updated + c.unchanged + c.skipped + c.quarantined, c.source);
  assert.deepEqual(r.quarantine.map((q) => `${q.entity} ${q.source_id}: ${q.reason}`), [
    'media 203: file missing in the export',
    'posts 13: media file missing: https://old-blog.example/wp-content/uploads/2023/11/hilang.jpg',
    'posts 15: unknown shortcode [contact-form-7]',
  ]);
  assert.equal(r.posts.find((p) => p.source_id === '16').status, 'draft');
  assert.deepEqual(r.media.filter((m) => m.needs_alt).map((m) => m.source_id), ['202']);
});

test('a gallery naming media that did not move is quarantined, and the redirect CSV quotes what needs quoting (#44)', () => {
  const src = JSON.parse(JSON.stringify(BLOG));
  const post = src.posts.find((p) => p.status === 'publish' && !/\[/.test(p.content));
  post.content += '\n[gallery ids="201,999"]';
  const r = blog.migrateBlog(src);
  assert.ok(r.quarantine.some((q) => q.source_id === String(post.id) && /gallery names media 999, which was not migrated/.test(q.reason)), JSON.stringify(r.quarantine));
  assert.ok(!r.posts.some((p) => /undefined/.test(p.body)));
  const csv = blog.redirectsCsv([{ old: '/a,b/', new: '/say-"hi"/', code: 301 }]);
  assert.equal(csv, 'old,new,code\n"/a,b/","/say-""hi""/",301\n');
});

test('every old public URL gets one decision, old slugs go straight to the final URL, and the map passes the validator', () => {
  const r = blog.migrateBlog(BLOG);
  const byOld = new Map(r.redirects.map((x) => [x.old, x]));
  assert.equal(byOld.size, r.redirects.length, 'one decision per old URL');
  assert.equal(byOld.get('/2024/03/cara-mencuci-batik/').new, '/journal/cara-mencuci-batik');
  assert.equal(byOld.get('/2024/03/mencuci-batik/').new, '/journal/cara-mencuci-batik');
  assert.equal(byOld.get('/2023/08/promo-agustus/').code, 410);
  assert.equal(byOld.get('/category/perawatan/').new, '/journal/topics/perawatan');
  for (const x of r.redirects) assert.ok(!byOld.has(x.new), `chain: ${x.old} -> ${x.new}`);
  assert.ok(![...byOld.keys()].some((u) => u.includes('draf-tips') || u.includes('lama-sekali')), 'drafts and trashed posts were never public');
  // Quarantined public posts keep their old URLs open until the quarantine row is resolved.
  assert.deepEqual(r.unresolved, ['/2023/11/pameran-2023/', '/2024/06/formulir-pesan/']);

  const csv = blog.redirectsCsv(r.redirects);
  const migration = readFileSync(join(here, '..', '..', 'references', 'data-migration-template.md'), 'utf8')
    .match(/~~~markdown\n([\s\S]*?)\n~~~/)[1].replace(/\nredirects:\n(?: {2}.*\n)+/, '\nredirects: docs/migration/redirects.csv\n');
  const registry = '# Content and assets\n\n```yaml\nversion: 1\ncommercial_site: true\nassets:\n  - id: photo-products-bulk\n    status: approved\n  - id: photo-parang-hero\n    status: pending\n```\n';
  const dir = mkdtempSync(join(tmpdir(), 'wc-blog-'));
  try {
    mkdirSync(join(dir, 'docs', 'migration'), { recursive: true });
    writeFileSync(join(dir, 'docs', 'data-migration.md'), migration + '\n');
    writeFileSync(join(dir, 'docs', 'content-assets.md'), registry);
    writeFileSync(join(dir, 'docs', 'migration', 'redirects.csv'), csv);
    const out = spawnSync(process.execPath, [join(here, '..', 'validate-data-migration.mjs'), dir], { encoding: 'utf8' });
    assert.equal(out.status, 0, out.stdout + out.stderr);
    assert.doesNotMatch(out.stdout, /redirect/i);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('links and media in migrated content point to the new site, not to the old host or to a redirect', () => {
  const r = blog.migrateBlog(BLOG);
  const first = r.posts.find((p) => p.source_id === '11').body;
  assert.match(first, /src="\/media\/2024\/03\/batik-cuci\.jpg"/);
  assert.match(first, /href="\/journal\/pewarna-alami"/);
  assert.match(r.posts.find((p) => p.source_id === '12').body, /gallery: \/media\/2024\/05\/pewarna\.jpg/);
  for (const p of r.posts) assert.doesNotMatch(p.body, /old-blog\.example|\[gallery/, `post ${p.source_id}`);
  assert.deepEqual(blog.migrateBlog(BLOG), r, 'the same export gives the same result');
});
