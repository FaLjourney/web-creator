# Migration rollback and restore drills

Used by `architecture`, `deploy`, `operate`, and `audit-backend` for sites with a database. A deploy that changes the database needs a way back, and that way back has to have been tried on a copy before it is needed on production. "We have backups" is not a plan until one has been restored.

## Write migrations that can go back

- **Expand, then contract.** Add before you remove. A rename becomes: add the new column, write to both, backfill, switch reads, and only in a later release drop the old column. Each step is safe to deploy and safe to undo while the old code still runs.
- **One migration, one transaction.** PostgreSQL runs most schema changes inside a transaction, so a migration that fails halfway leaves nothing behind when it runs as one transaction (`psql --single-transaction -v ON_ERROR_STOP=1`, or the migration tool's default). Statements that cannot run in a transaction, such as `create index concurrently`, go in a migration of their own.
- **A way back for every risky migration.** Risky means it drops or rewrites data, changes a type, adds a constraint to existing rows, or touches money or permissions. Write the way back next to it: a down script for tools that support one, or for forward-only tools (Supabase migrations, most hosted platforms) a short "forward fix" note naming the migration that would undo it and whether it needs a restore.
- **Destructive steps wait.** A `drop column` or `drop table` ships at least one release after the code stopped using it, and only after a fresh backup.
- Constraints on existing data (a new `check`, `not null`, or `unique`) are checked against production-sized data on the copy first: a constraint that fails on old rows stops the deploy.

## Drill 1: migration up and back, on a copy

Run before deploying a risky migration, on a database restored from a recent production backup (or the development database when there is no production data yet).

1. Record a fingerprint of the tables the migration touches: row counts and a checksum.

   ~~~sql
   -- one 64-bit hash per row, summed: constant memory and independent of row order
   select 'orders' as t, count(*) as rows,
          sum(('x' || left(md5(o::text), 16))::bit(64)::bigint) as hash
   from orders o;
   ~~~

   Do not build one string of the whole table (`md5(string_agg(...))`): it holds every row in memory at once and fails outright once the text passes PostgreSQL's 1 GB value limit.

2. Apply the migration, run the app's tests and one core flow against the copy.
3. Run the down script or the forward fix.
4. Take the fingerprint again. It must match step 1 for tables the migration did not mean to change, and the app's tests must pass on the old code.
5. Write the result in the build plan's Evidence column or in `docs/operations.md`: date, migration, copy used, fingerprints matched or not, time taken.

## Drill 2: restore a backup into a copy

Run after setting up backups, then on the schedule in `operations.md`, and before the first destructive migration. Never restore into production as a test.

With PostgreSQL's own tools (any host that gives a connection string):

~~~sh
pg_dump -Fc -d "$SOURCE_DATABASE_URL" -f backup.dump
createdb restore_check            # or create a new empty project on the host
pg_restore --no-owner --exit-on-error -d "$RESTORE_DATABASE_URL" backup.dump
~~~

With Supabase CLI dumps (`roles.sql`, `schema.sql`, `data.sql` from `operations.md`), into a new project or a local database:

~~~sh
psql --single-transaction --variable ON_ERROR_STOP=1 \
  --file roles.sql --file schema.sql \
  --command 'SET session_replication_role = replica' \
  --file data.sql --dbname "$RESTORE_DATABASE_URL"
~~~

`session_replication_role = replica` turns off triggers during the data load, as the Supabase restore guide describes. Connection strings come from environment variables the user sets; never paste them into the chat or a file in Git.

Then compare the fingerprints with the ones recorded at backup time, check that new rows get new IDs (sequences were restored), point a local copy of the app at the restored database, and run one core flow. Record date, backup used, target, time taken, and what was compared.

What a database restore does not bring back: files in storage buckets, data held by other services (payments, email, analytics), and environment variables. `operations.md` lists them; the drill notes which of them were checked.

## Rolling back a release

1. Roll back the code first (the host's previous deployment). The user runs it or approves it.
2. If the release included an expand step only, the old code still works with the new schema: stop here.
3. If it included a contract or data change, run the tried way back from drill 1. When there is none, restore the pre-deploy backup into a copy, compare, and only then decide with the user whether to restore production. A production restore loses everything written since the backup; say how much time that is.

## Version notes

2026-12-13, v0.29.3: the fingerprint query sums per-row hashes instead of hashing one aggregated string. Run on PostgreSQL 16.15 against 100,000 rows: about 0.2 seconds, a one-cent change to one row changed the hash, and undoing it restored the original hash.

Last checked: 2026-12-11 on a local PostgreSQL 16.15 server with its own `pg_dump`, `pg_restore`, and `psql`. What ran: a migration that added a column with a check and an index, then its down script, left the fingerprints of 200 customers and 1,000 orders identical; a migration whose new check failed on existing rows left no new column behind when run with `--single-transaction`; after a `drop column`, both a `pg_restore` of a custom-format dump and a `psql` restore of plain schema and data dumps with `session_replication_role = replica` into new databases matched the backup-time fingerprints, and the next inserted order got ID 1001. The Supabase restore command matches the Supabase backup and restore guide; it was not run against a Supabase project.
