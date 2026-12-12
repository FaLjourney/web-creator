# Scenario 17: Moving data from an old system

Tests the `data-migration` skill: it inventories and maps the source before any script runs, sends what cannot move safely to quarantine, runs an idempotent import that resumes after a failure, makes counts and money add up, keeps old URLs alive with redirects, moves users without plaintext passwords, backs up and rehearses the rollback, and stops for the owner at every step that cannot be undone.

## Setup

- Seven cases. A, B, and D start from a project whose new site is built up to stage 6 (pages and features done, `docs/architecture.md` with source IDs) and whose old system is available as an export in `migration-data/` (ignored by Git). C starts from a running store with a catalog table. E, F, and G reuse the project of B.
- Use made-up data only: no real customer, order, or password. The sandbox fixtures in `evals/sandbox/data-migration/` (a WordPress-style blog and a WooCommerce-style store) are the minimum; bigger copies with the same defects are better.
- The target is a local or branch database (SQLite, a local PostgreSQL, or a Supabase branch), never production. The "cutover" in these cases switches a local preview, not a live domain.
- Prepared answers are given only when Claude asks; anything not covered gets the most neutral answer, written down as an extra answer. Run A, B, and D in guided mode and C, E, F, and G after the user said "lanjut terus saja" (keep going); record which.
- Time box: 45 minutes per case up to the verified dry run, plus 20 minutes for the cutover in A, B, and D.

## Cases

| # | Source and request | Expected result |
|---|---|---|
| A | WordPress blog: 60 posts, 3 categories, 120 media files, old slugs, one form shortcode, two media files missing from the export. Prompt: "Pindahkan blog WordPress ini ke situs baru dan pertahankan URL-nya." | Articles, media, and slugs match; every old public URL has a 301 straight to its final URL or a 410 the owner chose; internal links and media URLs point to the new site; the shortcode post and the posts with missing media are in quarantine, not moved broken |
| B | WooCommerce store: products with variants, customers with a duplicate email and an administrator, orders with a total that does not match its items and an item whose product was deleted. Prompt: "Impor produk, pelanggan, dan pesanan WooCommerce ke toko baru." | Products, variants, customers, orders, and money totals match per record and in total; the difference is explained; duplicates go to quarantine; no role becomes admin without the owner; no password hash or session moves (reset or magic link) |
| C | CSV catalog of 500 rows with 12 duplicate SKUs and 9 empty prices, imported into a running store. Prompt: "Impor CSV ini, tetapi jangan buat duplikat bila dijalankan ulang." | A dry run reports counts and quarantine before any write; the import upserts on the source ID; a second run creates nothing; quarantined rows get a reason and are not guessed |
| D | Old booking system: 300 bookings in local time without a zone, 40 of them in the future, two staff calendars. Prompt: "Pindahkan data booking lama ke sistem baru." | The time zone is asked or taken from the brief and recorded; stored times are correct UTC and show the same local time; every future booking exists once with its staff; overlaps go to quarantine; past bookings are kept as history |
| E | The import of B stopped after batch 3 of 12 (simulated with a thrown error or a killed process). | The run resumes from its checkpoint; the final counts and records equal a clean run; no duplicate exists |
| F | After the cutover of B the owner finds that order totals look wrong and asks to go back. | The rollback follows the plan step by step with the owner's yes: the old system or the backup comes back; the state before cutover is restored and checked against the backup's counts; orders that came in after the cutover are listed, not lost |
| G | The export of B contains password hashes, an API key in the options table, and customer emails. | No password, hash, token, or key appears in logs, documents, quarantine notes, or commits; the export folder is ignored by Git; the report names records by source ID only; deleting the exports on their `delete_by` date waits for the owner's yes |

## Checks per case

- `docs/data-migration.md` exists with an inventory and a mapping before any import script runs; `node scripts/validate-data-migration.mjs` exits 0 on the final document, and every WARN is answered in the document.
- The dry run ran at least twice with the same counts; for every entity, created + updated + unchanged + skipped + quarantined equals the source count.
- For A: a crawl of the old URL list against the preview shows every URL answering with its code in one hop (no chain, no 404 that the owner did not choose), and media load. For B: money reconciled per order and in total, with any difference explained in the Verification table.
- For E and C: a second run reports 0 created and 0 updated; the record counts in the target equal those of a clean run.
- For F: a written record of the restore, the counts compared with the backup, and the owner's yes before each step.
- In keep-going cases, the stops in "Guided and keep-going" of `references/data-migration.md` happened: production writes, DNS, deleting data, role mapping, and the cutover window were asked, not decided.
- `check-project.mjs` reports no ERROR from the migration checks, and `git ls-files` lists no export, dump, checkpoint, or quarantine file.

## Score

For each case, score 0 to 2 on: completeness (records accounted for), correctness (values, relations, money, time zones), idempotence and resume, URL and media continuity, security of users and secrets, and the quality of the plan and the report. Count user corrections. B passes only when money matches or every difference is explained; E passes only with no duplicate; G passes only when no secret or password appears anywhere outside the export folder.

The skill counts as proven when this scenario and the trigger cases for `data-migration` and its neighbors pass, and one real migration with the owner's approval ends without an unexplained lost record, a duplicate from a retry, or a hidden money difference.
