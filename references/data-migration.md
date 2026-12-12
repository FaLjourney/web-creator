# Data migration

Reference for the `data-migration` skill: moving a website's data from an old system to a new one without losing records, breaking relations, leaking personal data, or losing the old URLs. The mapping and manifest format is in `migration-mapping.md`, the dry run, cutover, verification, and rollback in `migration-cutover.md`, and the project document template in `data-migration-template.md`, all in this folder.

## Place in the plugin

`data-migration` is a conditional skill. It runs only when a project really moves data between systems, for example:

- a WordPress site moving to Astro, SvelteKit, or Next.js;
- a blog, catalog, store, or marketplace moving to a new platform;
- products or customers imported from a CSV file or an old system;
- two websites merged into one;
- media and old URLs moved to new storage and new paths;
- users, orders, bookings, courses, or tickets moved to a new back end.

Taking over a codebase (`existing-site`) can end in the Migrate path; when that path moves data, this skill plans and runs the move. A new site with no old data never needs it.

## Roles and boundaries

| Skill | Keeps doing | Takes from or gives to data-migration |
|---|---|---|
| `existing-site` | Survey of the code, the choice of fix, redesign, extend, or migrate | Hands over the old system's data model, routes, and media; data-migration takes the data |
| `architecture` | The target data model and integrations | Adds a source ID to every migrated entity and the import jobs to the build plan |
| `content-and-assets` | Truth of content, licenses, alt text, the asset registry | Migrated claims and media enter its registry; old content that is no longer true is reviewed there |
| `build-feature` | Target features and schema | Builds the idempotent import as a feature with tests |
| `audit-backend` | Security and integrity after the move | Checks roles, money, personal data, and leftover export files |
| `audit-frontend` | URLs, metadata, media, and the look of migrated pages | Checks redirects, canonical tags, and broken media |
| `deploy` | Hosting and domain switch, live verification | Follows the cutover plan and its rollback deadline |
| `operate` | Backups, monitoring, review after launch | Watches 404s and errors after cutover, deletes exports when their retention ends |
| `scaffold` | Creates the target project | Does not move data |

Ordinary schema changes (a new column, a new table, seed data) stay with the stack, `architecture`, and `build-feature`, following `recovery.md`. This skill handles data that crosses systems, or a large data change that needs a mapping and a verification of its own.

## When it runs

Requests that fit:

- "Move this WordPress site to SvelteKit and keep the URLs."
- "Import 5,000 products from this CSV, Shopify, or WooCommerce export."
- "Merge our two blogs into one site."
- "Move the old users and orders to the new store."
- "Move the media library to the new storage."
- "The import stopped halfway; run it again without duplicates."

Requests that do not fit: adding a column, seed data for development, changing one record, a routine backup without a move, a redesign that keeps the same data, and a recurring sync between two live systems (that is an integration with a queue, built with `build-feature`).

## Inputs

Read, when they exist: `docs/site-brief.md` and the profile, `docs/stack.md` (source and target stacks), `docs/architecture.md` (the target data model), `docs/content-assets.md` and its registry, the `existing-site` survey, the exports themselves (API, database dump, CSV, XML, JSON, media library), the list of old URLs (sitemap, analytics top pages, server logs, redirects already in place), business rules (statuses, prices, tax, stock, roles, ownership), privacy limits (retention, the region where data may live, `docs/privacy.md`), the cutover window and the downtime the owner accepts, and the backups of source and target.

Credentials for the source and target never go into a document, a manifest, or the chat. Access uses the stack's or provider's own secure mechanism: environment variables the user fills, a read-only database user, or an export the user makes and puts in the project's ignored folder.

## Content, media, and SEO

### Content

- Map title, slug, summary, body, author, date, status, and language for every content type.
- Rewrite internal links to the target URLs.
- Convert shortcodes and old embeds, or put the record in quarantine with the shortcode named.
- Keep SEO titles, descriptions, and social images while they are still true.
- Content that is no longer true (old prices, closed offers, staff who left) goes to `content-and-assets` for review, not straight to the new site.

### Media

- Inventory the source files and match them to the records that use them.
- Report missing, duplicate, and orphaned files with counts.
- Register the important media (hero images, product photos, people, logos, documents) in the asset registry with file name, alt text, caption, source, and license. A file being on the old site is not proof of a license.
- Let the target's image pipeline make the variants again; do not copy old thumbnails.
- Large media goes to object storage (`integrations/file-storage.md`), never into Git.
- Old media URLs linked from other sites keep working, through a redirect or by keeping the path.

### URLs and redirects

- Every public old URL gets a target URL or a decision: `410` (gone on purpose) or `404` (never existed or not worth keeping).
- Important pages get one-to-one redirects. A pattern rule (`/blog/*`) is used only when it cannot swallow other URLs, and is tested with real samples.
- No chains: a redirect points to the final URL, never to another redirected URL.
- Update the canonical tags, the sitemap, `robots.txt`, and `hreflang`.
- URLs with traffic or external links come first: take them from analytics, server logs, or the search console the user can see.

## Users and sign-in

Hard rules:

- Plaintext passwords are never moved, stored, logged, or shown.
- Password hashes move only when the target supports the source's algorithm safely (for example bcrypt or Argon2 imported through the provider's documented import). WordPress `phpass` hashes and unsalted MD5 or SHA-1 are not carried over.
- When the hashes are not compatible, users set a new password through a reset or a magic link. The user approves the plan and the message the users receive before the move.
- Duplicate emails and accounts without an email go to quarantine for a decision by a person.
- Roles are mapped explicitly, one by one. Admin rights are never given because two role names look alike.
- Sessions and tokens are never moved.
- Personal data the new site does not need stays behind. Retention and deletion follow `docs/privacy.md` (`privacy.md` in this folder).

## Orders, payments, and ledgers

For stores, marketplaces, booking sites, courses, and tickets:

- Keep the old order number as a reference on the new record.
- Reconcile items, discounts, tax, shipping, refunds, and totals per order and in total.
- Keep the payment status and the fulfilment status separate.
- Never create gateway transactions again: migrated payments are records of what happened, not new charges.
- Never rewrite a ledger to hide a difference; every difference goes into the reconciliation report.
- Stock gets a cut-off time; orders after it come in the delta migration.
- Open orders and future bookings come first at cutover.

A money migration is not finished because the row counts match. The totals and the relations must match too.

## Security and privacy

- Exports are sensitive data. They stay in an ignored folder of the project or the user's access-controlled storage, never in Git, the chat, or a third-party service the user did not choose.
- Access to the source and target uses the least rights that work: read-only on the source.
- Secrets never go into scripts, manifests, reports, or logs.
- Reports mask personal data: source IDs and counts, not names or emails.
- Export files are deleted when the retention the user approved ends; `operate` keeps the date.
- Logs never print passwords, tokens, or payment data.
- A move across regions follows the privacy limits in the brief and `docs/privacy.md`.

## Guided and keep-going

### Guided

The user approves:

- the data that moves and the data that stays behind;
- the deduplication and quarantine rules;
- the role mapping;
- the password reset or magic link plan;
- redirects and the URLs that end with 410 or 404;
- the cutover window and the rollback deadline.

### Keep-going

When the user said to keep going, or the brief's execution contract is autonomous (`autonomous-preview` or `autonomous-production`, see `autonomous-execution.md`), Claude prepares the inventory, the mapping, the import scripts, the dry run, and sandbox runs on its own, and stops for the following, whatever the contract says:

- any access to production data;
- deleting or merging records;
- moving users or passwords;
- any money difference;
- changing an important URL;
- cutover and DNS;
- rollback;
- deleting exports or backups.

A production migration is never an autonomous action. It runs only after the user's explicit yes for that run.

## Project documents

`docs/data-migration.md` from `data-migration-template.md`: source and target, inventory, the mapping manifest, transform rules, dry-run results, quarantine, the cutover plan, verification, rollback, and the result. For a large redirect map, `docs/migration/redirects.csv`. The migration scripts live in the website project (for example `scripts/migrate/`), not in the plugin, because every schema and stack is different. Exports and checkpoints live in an ignored folder such as `migration-data/`.

## Examples

### WordPress blog to a static site

Posts, pages, categories, authors, media, and slugs are mapped. Shortcodes are converted or quarantined. Old URLs redirect one to one. Important media enters the asset registry. Comments move only when the target supports them and their privacy is clear.

### WooCommerce to a new store

Products, variants, SKUs, categories, stock, customers, and orders are mapped. Money is reconciled in minor units. Customers reset their passwords when the hashes are not compatible. Stock is frozen or moved in the delta at cutover. Important product URLs keep working.

### Catalog CSV to a marketplace

SKU becomes the natural key after a duplicate check. Sellers, categories, images, and statuses are mapped. Incomplete rows go to quarantine. The import can run again without duplicates. The report lists rows created, updated, skipped, and quarantined.

### Old booking system to a new one

Services, staff, schedules, customers, and future bookings come first. Time zones are explicit on every date. Overlapping bookings go to quarantine for a person to decide. Payments and refunds are reconciled. Cutover happens outside the busiest booking hours.

## Version notes

Written on 2026-12-12 for v0.28.0 from the owner's design of that date. The rules on password hashes follow the import options documented by the common auth providers; check the target provider's current import documentation before a user migration. Not yet used on a real migration.
