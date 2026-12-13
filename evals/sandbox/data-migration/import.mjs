// Sandbox import for the data-migration skill: a small, made-up WooCommerce-style export (store-export.json)
// moved into a SQLite target with Node's built-in node:sqlite (Node 22.13 or newer).
// It shows the rules of references/migration-cutover.md working together: the source ID kept on every
// record, upsert on it, statuses mapped one by one, unknown statuses and incomplete or duplicate records sent
// to quarantine, money in minor units, passwords never moved, a checkpoint per committed batch, resume after a
// failure, a dry run that writes nothing, counts that add up, and a verification of totals and relations.
// It is not part of the plugin's runtime: a real project writes its own scripts in its own stack.
// Used by scripts/tests/data-migration-sandbox.test.mjs.

import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
create table if not exists collections (id integer primary key, source_id text unique not null, name text, slug text);
create table if not exists products (id integer primary key, source_id text unique not null, sku text, name text, slug text,
  price_minor integer not null, status text not null, collection_id integer references collections(id));
create table if not exists customers (id integer primary key, source_id text unique not null, email text, role text not null);
create table if not exists orders (id integer primary key, source_id text unique not null, order_number text, customer_id integer references customers(id),
  status text not null, shipping_minor integer not null, discount_minor integer not null, total_minor integer not null);
create table if not exists order_items (id integer primary key, source_id text unique not null, order_id integer not null references orders(id),
  product_id integer references products(id), name text, qty integer not null, price_minor integer not null);
create table if not exists migration_quarantine (entity text, source_id text, reason text, run_id text, primary key (entity, source_id));
create table if not exists migration_checkpoints (entity text, run_id text, last_source_id text, primary key (entity, run_id));
`;

const PRODUCT_STATUS = { publish: 'active', draft: 'draft', private: 'draft', trash: 'skip' };
const ORDER_STATUS = { 'wc-completed': 'fulfilled', 'wc-processing': 'paid', 'wc-on-hold': 'awaiting_payment', 'wc-cancelled': 'cancelled', 'wc-refunded': 'refunded', 'wc-failed': 'skip', 'wc-pending': 'skip' };
const ROLES = { customer: 'buyer', shop_manager: 'staff', administrator: 'skip' };
export const ENTITIES = ['categories', 'products', 'customers', 'orders'];
const TABLE = { categories: 'collections', products: 'products', customers: 'customers', orders: 'orders' };
// Records are processed in source-ID order, not export order, so a checkpoint means the same thing when the
// export is produced again in another order.
const bySourceId = (a, b) => {
  const [x, y] = [String(a.sid), String(b.sid)];
  return /^\d+$/.test(x) && /^\d+$/.test(y) ? Number(x) - Number(y) : (x < y ? -1 : x > y ? 1 : 0);
};

// "450.000" (rupiah with thousand dots) -> 450000. Anything else is not guessed.
export function rupiah(text) {
  const s = String(text ?? '').trim();
  if (!/^\d{1,3}(\.\d{3})*$|^\d+$/.test(s)) return null;
  return Number(s.replace(/\./g, ''));
}

export function openTarget(path) {
  const db = new DatabaseSync(path);
  db.exec('pragma foreign_keys = on;');
  db.exec(SCHEMA);
  return db;
}

const dupes = (rows, key) => {
  const seen = new Map();
  for (const r of rows) { const k = String(r[key] ?? '').trim().toLowerCase(); if (k) seen.set(k, (seen.get(k) ?? 0) + 1); }
  return (r) => (seen.get(String(r[key] ?? '').trim().toLowerCase()) ?? 0) > 1;
};

// Writes one record by its source ID: returns created, updated, or unchanged.
function upsert(db, table, row) {
  const cols = Object.keys(row);
  const old = db.prepare(`select ${cols.join(', ')} from ${table} where source_id = ?`).get(row.source_id);
  if (!old) {
    db.prepare(`insert into ${table} (${cols.join(', ')}) values (${cols.map(() => '?').join(', ')})`).run(...cols.map((c) => row[c]));
    return 'created';
  }
  if (cols.every((c) => old[c] === row[c])) return 'unchanged';
  db.prepare(`update ${table} set ${cols.filter((c) => c !== 'source_id').map((c) => `${c} = ?`).join(', ')} where source_id = ?`)
    .run(...cols.filter((c) => c !== 'source_id').map((c) => row[c]), row.source_id);
  return 'updated';
}
const idOf = (db, table, sourceId) => db.prepare(`select id from ${table} where source_id = ?`).get(String(sourceId))?.id ?? null;

// Each plan item returns { skip: reason } | { quarantine: reason } | { write: (db) => outcome }.
function plans(src) {
  const dupSku = dupes(src.products, 'sku');
  const dupEmail = dupes(src.customers, 'email');
  return {
    categories: src.categories.map((c) => ({ sid: c.term_id, run: () => ({ write: (db) => upsert(db, 'collections', { source_id: String(c.term_id), name: c.name, slug: c.slug }) }) })),
    products: src.products.map((p) => ({ sid: p.ID, run: () => {
      const status = PRODUCT_STATUS[p.status];
      if (status === undefined) return { quarantine: `unknown status "${p.status}"` };
      if (status === 'skip') return { skip: `status ${p.status}` };
      if (!String(p.sku ?? '').trim()) return { quarantine: 'no SKU' };
      if (dupSku(p)) return { quarantine: `SKU ${p.sku} used by more than one product` };
      const price = rupiah(p.regular_price);
      if (price === null) return { quarantine: 'no price, or a price that is not a whole rupiah amount' };
      return { write: (db) => upsert(db, 'products', { source_id: String(p.ID), sku: p.sku, name: p.title, slug: p.slug, price_minor: price, status, collection_id: idOf(db, 'collections', p.category) }) };
    } })),
    customers: src.customers.map((c) => ({ sid: c.ID, run: () => {
      const role = ROLES[c.role];
      if (role === undefined) return { quarantine: `unknown role "${c.role}"` };
      if (role === 'skip') return { skip: `role ${c.role} is made again by hand` };
      if (!String(c.email ?? '').trim()) return { quarantine: 'no email' };
      if (dupEmail(c)) return { quarantine: 'email shared with another account' };
      // The password hash is never read into the target: customers set a new password through a reset.
      return { write: (db) => upsert(db, 'customers', { source_id: String(c.ID), email: c.email.trim().toLowerCase(), role }) };
    } })),
    orders: src.orders.map((o) => ({ sid: o.id, run: (db) => {
      const status = ORDER_STATUS[o.status];
      if (status === undefined) return { quarantine: `unknown status "${o.status}"` };
      if (status === 'skip') return { skip: `status ${o.status}` };
      const customerId = idOf(db, 'customers', o.customer);
      if (customerId === null) return { quarantine: 'customer not migrated' };
      const money = [o.shipping, o.discount, o.total, ...o.items.map((i) => i.price)].map(rupiah);
      if (money.includes(null)) return { quarantine: 'an amount is not a whole rupiah amount' };
      const [shipping, discount, total] = money;
      const items = o.items.map((i, k) => ({ ...i, price_minor: money[3 + k] }));
      const sum = items.reduce((s, i) => s + i.qty * i.price_minor, 0) + shipping - discount;
      if (sum !== total) return { quarantine: `total ${total} does not match items, shipping, and discount (${sum})` };
      return { write: (db2) => {
        const outcome = upsert(db2, 'orders', { source_id: String(o.id), order_number: o.number, customer_id: customerId, status, shipping_minor: shipping, discount_minor: discount, total_minor: total });
        const orderId = idOf(db2, 'orders', o.id);
        let changed = false;
        items.forEach((i, k) => {
          const r = upsert(db2, 'order_items', { source_id: `${o.id}:${k}`, order_id: orderId, product_id: idOf(db2, 'products', i.product), name: i.name, qty: i.qty, price_minor: i.price_minor });
          if (r !== 'unchanged') changed = true;
        });
        return outcome === 'unchanged' && changed ? 'updated' : outcome;
      } };
    } })),
  };
}

// Runs the migration. Options: dryRun (write nothing), runId (checkpoints belong to a run), batchSize,
// failAfterBatches (throw in the middle of the next batch, after that many batches were committed: a crash).
export function migrate(db, src, { dryRun = false, runId = 'run-1', batchSize = 2, failAfterBatches = Infinity } = {}) {
  if (!Number.isInteger(batchSize) || batchSize < 1) throw new Error(`batchSize must be a whole number of 1 or more, not ${batchSize}`);
  const counts = {};
  const quarantine = [];
  const all = plans(src);
  let committed = 0;
  if (dryRun) db.exec('begin');
  try {
    for (const entity of ENTITIES) {
      const items = [...all[entity]].sort(bySourceId);
      const c = { source: items.length, created: 0, updated: 0, unchanged: 0, skipped: 0, quarantined: 0 };
      counts[entity] = c;
      const last = dryRun ? null : (db.prepare('select last_source_id from migration_checkpoints where entity = ? and run_id = ?').get(entity, runId)?.last_source_id ?? null);
      const done = last === null ? -1 : items.findIndex((item) => String(item.sid) === last);
      if (last !== null && done < 0) throw new Error(`the checkpoint for ${entity} names source ID ${last}, which is not in this export: the source changed since the interrupted run, so start a new run ID`);
      // Records up to the checkpoint were committed by an earlier, interrupted run with the same run ID. They are
      // classified again (read-only) and looked up, not assumed: a skipped or quarantined record keeps its
      // category, and a written one counts as unchanged only when its row is really in the target.
      for (const item of items.slice(0, done + 1)) {
        const plan = item.run(db);
        if (plan.skip) c.skipped++;
        else if (plan.quarantine) { c.quarantined++; quarantine.push({ entity, source_id: String(item.sid), reason: plan.quarantine }); }
        else if (idOf(db, TABLE[entity], item.sid) !== null) c.unchanged++;
        else throw new Error(`the checkpoint for ${entity} covers source ID ${item.sid}, but the target has no row for it: the target changed since the interrupted run, so start a new run ID`);
      }
      for (let start = done + 1; start < items.length; start += batchSize) {
        if (!dryRun) db.exec('begin');
        try {
          const batch = items.slice(start, start + batchSize);
          batch.forEach((item, k) => {
            if (!dryRun && committed >= failAfterBatches && k === 1) throw new Error(`simulated failure in ${entity} after ${committed} committed batch(es)`);
            const plan = item.run(db);
            if (plan.skip) c.skipped++;
            else if (plan.quarantine) {
              c.quarantined++;
              quarantine.push({ entity, source_id: String(item.sid), reason: plan.quarantine });
              db.prepare('insert into migration_quarantine (entity, source_id, reason, run_id) values (?, ?, ?, ?) on conflict (entity, source_id) do update set reason = excluded.reason, run_id = excluded.run_id')
                .run(entity, String(item.sid), plan.quarantine, runId);
            } else c[plan.write(db)]++;
          });
          if (!dryRun) {
            db.prepare('insert into migration_checkpoints (entity, run_id, last_source_id) values (?, ?, ?) on conflict (entity, run_id) do update set last_source_id = excluded.last_source_id')
              .run(entity, runId, String(batch[batch.length - 1].sid));
            db.exec('commit');
            committed++;
          }
        } catch (err) {
          if (!dryRun) db.exec('rollback');
          throw err;
        }
      }
    }
  } finally {
    if (dryRun) db.exec('rollback');
  }
  return { counts, quarantine };
}

// Checks after a run: counts add up, money matches the source, no orphans, no password hashes in the target.
export function verify(db, src, counts) {
  const checks = [];
  const check = (name, ok, detail) => checks.push({ name, ok, detail });
  for (const [entity, c] of Object.entries(counts)) {
    const sum = c.created + c.updated + c.unchanged + c.skipped + c.quarantined;
    check(`${entity}: counts add up`, sum === c.source, `${sum} of ${c.source}`);
  }
  const migrated = db.prepare('select source_id, price_minor from products').all();
  const sourceSum = migrated.reduce((s, r) => s + rupiah(src.products.find((p) => String(p.ID) === r.source_id).regular_price), 0);
  const targetSum = migrated.reduce((s, r) => s + r.price_minor, 0);
  check('products: sum of prices equals the source', sourceSum === targetSum, `${targetSum} vs ${sourceSum}`);
  const bad = db.prepare(`select o.source_id from orders o left join order_items i on i.order_id = o.id
    group by o.id having coalesce(sum(i.qty * i.price_minor), 0) + o.shipping_minor - o.discount_minor != o.total_minor`).all();
  check('orders: every total equals items plus shipping minus discount', bad.length === 0, bad.map((r) => r.source_id).join(', ') || 'none');
  const totals = db.prepare('select source_id, total_minor from orders').all();
  const mismatch = totals.filter((r) => rupiah(src.orders.find((o) => String(o.id) === r.source_id).total) !== r.total_minor);
  check('orders: every total equals the source total', mismatch.length === 0, mismatch.map((r) => r.source_id).join(', ') || 'none');
  const orphans = db.prepare('select count(*) n from order_items i left join orders o on o.id = i.order_id where o.id is null').get().n;
  check('order items: no orphans', orphans === 0, String(orphans));
  const leaked = src.customers.filter((c) => c.password_hash && snapshot(db).includes(c.password_hash)).length;
  check('customers: no password hash moved', leaked === 0, String(leaked));
  return { ok: checks.every((c) => c.ok), checks };
}

// A snapshot of the target for comparisons in tests: every table's rows without their generated IDs.
export function snapshot(db) {
  const out = {};
  for (const t of ['collections', 'products', 'customers', 'orders', 'order_items']) {
    out[t] = db.prepare(`select * from ${t} order by source_id`).all().map(({ id, ...rest }) => rest);
  }
  return JSON.stringify(out);
}
