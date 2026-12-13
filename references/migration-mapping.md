# Migration inventory and mapping

Reference for the "Inventory source and target", "Map entities, fields, relations, and status", and "Transform and quarantine" steps of the `data-migration` skill: what to count before writing any script, how to map each entity, which transforms are allowed, and the manifest that `scripts/validate-data-migration.mjs` reads. The workflow is in `data-migration.md`, the dry run and cutover in `migration-cutover.md`.

## Inventory

Before any migration script, write the inventory under `## Inventory` in `docs/data-migration.md`: one row per entity.

| Entity | Source | Count | Relations | Risk |
|---|---|---:|---|---|
| Posts and pages | WordPress `wp_posts` | 184 | Authors, categories, media | Slugs and old HTML |
| Products | WooCommerce | 412 | Variants, categories, stock | Duplicate SKUs |
| Customers | Old database | 2,310 | Roles, orders | Passwords and privacy |
| Orders | Old database | 5,904 | Customers, items, payments | Money reconciliation |
| Media | `wp-content/uploads` | 3,120 files | Posts, products | Missing files and licenses |
| URLs | Sitemap and server logs | 640 | Redirects | SEO and external links |

For each entity, also record:

- who owns the data;
- the export format and where the export is kept (an ignored folder, never Git);
- the record count, taken from the source with a query or a file count, not estimated;
- required and optional fields;
- relations and foreign keys;
- the statuses in use, with their counts (a `GROUP BY status` on the source);
- data that will deliberately stay behind, and why;
- personal data and its retention;
- data quality: duplicates, empty required fields, orphans, and values that disagree.

Counts come from the source. A count that could not be taken is written as unknown with the reason, never guessed.

## Mapping rules

- The source ID is kept on the target record (a `source_id` or `legacy_id` column, or a mapping table), even when the target makes new IDs. Re-runs, verification, and rollback depend on it.
- A natural key (SKU, slug, email, order number) is not assumed unique: check it on the source first (`GROUP BY key HAVING count(*) > 1`) and put duplicates in quarantine.
- Money becomes an integer in minor units (or a decimal type), never a float. Rounding rules are written down and counted. The factor follows the currency's real number of decimals, and the entity names the currency (`currency: IDR`) so the validator can check it: IDR, JPY, and KRW use factor 1 (IDR has no minor unit in practice, so 450.000 rupiah is stored as 450000); USD and EUR use 100 (10.99 USD is 1099). A payment provider that wants another unit gets it from the adapter, not from the stored amount (`integrations/payments.md`, currency note).
- Dates and times carry an explicit time zone. A source that stores local time without a zone gets the zone named in the mapping.
- Every source status is mapped one by one. A status the mapping does not name goes to quarantine.
- A missing value is never filled with an invented one. The record goes to quarantine, or the field stays empty when it is optional.
- Data that does not move is listed with the reason.

## Transforms

Common transforms:

- normalize slugs, emails (lower case, trimmed), phone numbers (E.164), and country codes;
- deduplicate on the natural key the user approved;
- clean old HTML and shortcodes, or convert block editor content to Markdown or the target's format;
- map categories and tags;
- convert currency, tax, and units;
- split names, addresses, and variants into the target's fields;
- repair orphan relations, or quarantine them;
- mark incomplete records.

Cleaning never changes a business fact silently. Every rule that drops, merges, or changes records is written under `## Transform rules` with what it does and how many records it touched in the dry run. Rules that drop or merge records need the user's approval before the real run.

## Quarantine

A record the import cannot place safely goes to quarantine, not to the target and not to the bin. The table under `## Quarantine` has one row per record (or per group, when hundreds share one reason and one action):

| Source ID | Entity | Reason | Action | Status |
|---|---|---|---|---|
| 1873 | products | SKU `BAG-01` used by two products | Owner picks the right product | open |
| 552 | customers | No email | Left behind with the owner's approval | left-behind |

Columns:

| Column | Values |
|---|---|
| `Source ID` | The ID in the source system, never a name or an email |
| `Entity` | An entity `id` from the manifest |
| `Reason` | Why the import could not place it |
| `Action` | What a person must do, or what was done |
| `Status` | `open`, `migrated`, `dropped`, `left-behind` |

`migrated` means it was fixed and moved; `dropped` means it was deleted with the user's approval; `left-behind` means it stays in the source on purpose. Quarantine is not a place to lose data quietly: the final report names the count and the fate of every quarantined record, and a migration is not `done` while a row is `open`.

## Manifest format

The manifest is one `yaml` block under `## Mapping` in `docs/data-migration.md` (or `docs/data-migration.yaml` when it is long). It uses the same YAML subset as the experience plan (`visual-director.md`, "Experience plan format"): maps, lists, plain or quoted strings, numbers, `true` and `false`, and empty `[]` or `{}`. Quote free text that contains a colon followed by a space.

### Top-level fields

| Field | Values | Rule |
|---|---|---|
| `version` | `1` | Required |
| `phase` | `planned`, `dry-run`, `cutover`, `done`, `rolled-back` | Required; moves forward as the work does |
| `source` | Map with `system` and `export` | Required: what the old system is and where its export is kept |
| `target` | Map with `system` | Required |
| `old_urls` | `true`, `false` | Required: whether the old system had public URLs |
| `redirects` | A list of `old`, `new`, `code` maps, or the path of a CSV file with the header `old,new,code` | Required when `old_urls` is `true` |
| `entities` | List of entities (below) | At least one |
| `dry_run` | Map with `date` and `environment` | Required from phase `dry-run` |
| `backup` | Map with `source`, `target`, and `restore_tested` | Required from phase `cutover` |
| `cutover` | Map with `window`, `freeze`, and `owner` | Required from phase `cutover` |
| `rollback` | Map with `deadline` and `steps` | Required from phase `cutover` |
| `exports` | Map with `location` and `delete_by` | Required when an entity has personal data |

### Entity fields

| Field | Values | Rule |
|---|---|---|
| `id` | Lowercase letters, digits, and hyphens | Required and unique |
| `kind` | `content`, `taxonomy`, `media`, `users`, `products`, `orders`, `payments`, `bookings`, `other` | Required |
| `source` | Text | Required: table, endpoint, or file |
| `target` | Text | Required: table or collection |
| `source_id` | Text | Required: the source field kept on the target record |
| `natural_key` | Text | Optional: checked for duplicates before use |
| `upsert_on` | Text | Required: the key a re-run matches on, usually the source ID |
| `statuses` | Map of source status to target status or `skip` | Use `{}` when the entity has no status |
| `unknown_status` | `quarantine` | Required when `statuses` is not empty |
| `missing` | Map of field to `quarantine` or `leave-empty` | Optional; never a made-up default |
| `personal_data` | `true`, `false` | Required |
| `passwords` | `reset`, `magic-link`, `migrate-hash`, `none` | Required for kind `users` |
| `hash_algorithm` | `bcrypt`, `argon2`, `scrypt`, `pbkdf2` | Required with `migrate-hash` |
| `roles` | Map of source role to target role | Required for kind `users` |
| `money` | `true`, `false` | `true` for anything with prices, totals, or balances |
| `reconcile` | Text | Required when `money` is `true`: what is compared, per record and in total |
| `currency` | ISO 4217 code, for example `IDR` or `USD` | Expected when `money` is `true`: the validator checks the minor-unit factor in `reconcile` against it (a factor of 100 for IDR is an error) |
| `timezone` | IANA zone, for example `Asia/Jakarta` | Required for kind `bookings` |
| `asset_ids` | List of asset IDs | For kind `media`: the important media, each in the asset registry of `docs/content-assets.md` |
| `counts` | Map with `source`, `created`, `updated`, `unchanged`, `skipped`, `quarantined` | Required from phase `dry-run`; the parts add up to `source` |
| `verification` | `match`, `explained`, `unexplained`, `not-checked` | Required from phase `cutover` |
| `notes` | Text | Required when `verification` is `explained` or `not-checked` |

`counts` describe the last run (the dry run until cutover, then the real run). Every source record ends exactly one way, so `created + updated + unchanged + skipped + quarantined` equals `source`; a gap is a lost record.

### Example entity

```yaml
entities:
  - id: products
    kind: products
    source: "woocommerce: wp_posts (post_type product) and wp_postmeta"
    target: products
    source_id: ID
    natural_key: sku
    upsert_on: source_id
    statuses:
      publish: active
      draft: draft
      private: draft
      trash: skip
    unknown_status: quarantine
    missing:
      sku: quarantine
      regular_price: quarantine
      short_description: leave-empty
    personal_data: false
    money: true
    currency: IDR
    reconcile: "price_minor equals regular_price in whole rupiah (IDR factor 1) for every product; count of active products equals count of published"
```

## Version notes

Written on 2026-12-12 for v0.28.0. The YAML subset and the parser are shared with `validate-experience-plan.mjs`. The field tables are checked against `scripts/validate-data-migration.mjs` by its tests.
