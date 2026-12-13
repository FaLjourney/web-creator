# Migration dry run, cutover, verification, and rollback

Reference for the steps of the `data-migration` skill from "Dry run" to "Report and clean up". The workflow is in `data-migration.md`, the manifest in `migration-mapping.md`. Restoring a backup into a copy and rolling back a release follow `recovery.md`.

## Import scripts

The scripts live in the website project (for example `scripts/migrate/<entity>.ts` or a Django management command), in the stack's language, with the stack's database client. They are built and tested like a feature (`build-feature`). Every script:

- reads the export or the read-only source, never writes to the source;
- has a dry-run mode that writes nothing and prints what it would do;
- matches on the source ID (or the approved natural key) so a re-run updates instead of duplicating;
- works in batches, each in one transaction, and records a checkpoint after each batch;
- can resume from the last checkpoint after a failure;
- tells apart records that are already right (`unchanged`) from records that changed (`updated`);
- does not overwrite a target record that someone edited by hand after the import, unless the mapping says so and the user approved it;
- counts every record into exactly one of created, updated, unchanged, skipped, or quarantined, and prints the counts;
- writes quarantine rows with the source ID and the reason, never personal data;
- logs no passwords, tokens, or payment data.

The shape of one batch, in SQL (PostgreSQL syntax; follow the stack's client and migration tool):

```sql
-- products.source_id has a unique constraint, so a re-run updates instead of inserting twice.
insert into products (source_id, sku, name, slug, price_minor, status)
values ($1, $2, $3, $4, $5, $6)
on conflict (source_id) do update
  set sku = excluded.sku, name = excluded.name, slug = excluded.slug,
      price_minor = excluded.price_minor, status = excluded.status
  where (products.sku, products.name, products.slug, products.price_minor, products.status)
        is distinct from (excluded.sku, excluded.name, excluded.slug, excluded.price_minor, excluded.status)
returning (xmax = 0) as created;

-- After the batch commits, in the same transaction:
insert into migration_checkpoints (entity, last_source_id, run_id, at)
values ('products', $last, $run, now())
on conflict (entity, run_id) do update set last_source_id = excluded.last_source_id, at = excluded.at;
```

A row that returns nothing was unchanged; `created` tells a new row from an updated one. Large media files are copied with a manifest of source path, target key, size, and checksum, so a re-run skips files whose checksum already matches.

## Dry run

Before the real migration:

1. Run against a copy or sandbox of the target (a database branch, a local copy, a staging project), never production.
2. Count, per entity, what would be created, updated, unchanged, skipped, and quarantined, and write the counts into the manifest.
3. Show a sample transform for each entity and status: the source values next to the target values (masked when personal).
4. Check relations, slugs, media references, and money totals (see Verification).
5. Show the user the rules that drop or merge records, with their counts, and get approval before the real run.

Run the dry run twice. The second run must report zero created and zero updated (everything `unchanged`); otherwise the import is not idempotent. Then stop a run halfway on purpose and resume it: the counts after the resume must equal a clean run.

## Cutover

The cutover plan under `## Cutover plan` records:

1. the start and end of the window, in the site's time zone;
2. the freeze: the source becomes read-only, or new orders and bookings pause, or changes after a cut-off time are collected;
3. the initial migration (often days before);
4. the delta migration for records changed after the initial run, found by an updated-at column or by comparing checksums;
5. verification;
6. the switch of DNS, hosting, or the application;
7. monitoring of errors, 404s, and traffic for the first hours;
8. the rollback deadline: the time after which going back costs more than fixing forward;
9. the owner who decides go, no-go, and rollback.

| Approach | Fits | Risk |
|---|---|---|
| Big bang | Small sites where a short downtime is accepted | One large failure window |
| Staging, then delta | Active stores and booking sites | Keeping the delta complete |
| Entity by entity | Large catalogs | Relations that cross the steps for a while |
| Temporary dual write | Critical systems only | Very complex; only when nothing else works |

Dual write is never the default. Lower DNS TTLs a day before a DNS switch, and keep the old host running until the rollback deadline has passed.

## Verification

At minimum, after the dry run and again after the real run:

- record counts per entity: source, target, skipped, quarantined, and the sum check;
- a checksum or hash of the important fields, compared between source and target (for example the sum of `price_minor`, or a hash of ordered slugs);
- relation counts and orphans (items without an order, products without a category);
- a sample of records from every entity and every status, compared field by field;
- slugs and important redirects, requested with a real HTTP client (status and `Location`);
- media: every referenced file exists at its new location;
- money: order totals, payments, refunds, and the ledger, per order and in total;
- users per role;
- stock and future bookings;
- important pages open, and search and filters find migrated records;
- the front-end and back-end audits for Critical findings.

The verification report puts every difference in one of four groups, which become the entity's `verification` value:

| Value | Meaning |
|---|---|
| `match` | Source and target agree |
| `explained` | They differ because of an approved transform, written in `notes` |
| `unexplained` | They differ and nobody knows why; this blocks cutover |
| `not-checked` | It could not be checked, with the reason in `notes` |

## Rollback

Before cutover:

- back up the source and the target, and record where and when;
- restore the backup into a safe copy and compare counts, following drill 2 in `recovery.md`; record the result in `backup.restore_tested`;
- make sure the state before the migration can be brought back;
- make sure redirects and DNS can be switched back;
- make sure the records the migration created can be found (by `source_id` and the run ID);
- set the rollback deadline.

A rollback never silently deletes data that arrived after cutover. When new orders, bookings, or sign-ups came in on the new system, the plan says how they are carried back or kept.

## After cutover

- Watch 404s and errors daily for the first week; add redirects for old URLs that show up.
- Keep the quarantine table until every row is resolved.
- Delete the exports and temporary copies on the `delete_by` date the user approved, with the user's yes; `operate` keeps the date in its Schedule.
- Remove migration-only code and columns when the user agrees they are no longer needed (contract step, `recovery.md`).

## Version notes

Written on 2026-12-12 for v0.28.0.

- The SQL above was run on a local PostgreSQL 16 on 2026-12-12: the first insert returned `created = true`, the same row again returned no row (unchanged), a changed row returned `created = false` (updated), and the checkpoint upsert kept one row per entity and run.
- The same pattern (upsert on the source ID, a checkpoint per batch, quarantine, counts that add up, and a restore from a backup copy) was run in SQLite through Node's built-in `node:sqlite` on the fixtures in `evals/sandbox/data-migration/`; `scripts/tests/data-migration-sandbox.test.mjs` repeats it in CI.
- No hosted database, real export, or production migration was used.
