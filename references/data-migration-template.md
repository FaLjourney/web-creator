# Data migration template

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

Copy the document below into `docs/data-migration.md` of the project and replace every value: the fabric store is only an example of the level of detail. The headings and the field names stay in English so the skills and `scripts/validate-data-migration.mjs` can find them; the free text is written in the user's language. The manifest rules are in `migration-mapping.md`, the dry run, cutover, verification, and rollback in `migration-cutover.md`, and the workflow in `data-migration.md`, all in this folder.

Check it with `node "<plugin>/scripts/validate-data-migration.mjs"`. A long redirect map can move to `docs/migration/redirects.csv` with the header `old,new,code`; the manifest then says `redirects: docs/migration/redirects.csv`.

~~~markdown
# Data migration

Written by the data-migration skill. The plan, the mapping, and the evidence for moving the shop from WooCommerce to the new site. No customer names, emails, or addresses appear here: records are named by their source ID.

## Source and target

| | Source | Target |
|---|---|---|
| System | WordPress 6.6 with WooCommerce 9.3 on shared hosting | Next.js with Supabase (`docs/stack.md`) |
| Access | Read-only MySQL user and an export the owner made | Supabase branch `migrate-test` for dry runs, production only at cutover |
| Export kept in | `migration-data/` (ignored by Git) and the owner's Drive folder "Migration" | |
| Public URLs | Yes: shop, products, categories, blog | New paths under `/products`, `/collections`, `/journal` |

## Inventory

| Entity | Source | Count | Relations | Risk |
|---|---|---:|---|---|
| Categories | `wp_terms` (product_cat) | 14 | Products | Slugs change |
| Products | `wp_posts` (product) and `wp_postmeta` | 412 | Categories, photos, variants | Duplicate SKUs, prices as text |
| Customers | `wp_users` and `wp_usermeta` | 2,310 | Orders, roles | Passwords (phpass), privacy |
| Orders | `wp_wc_orders` and order items | 5,904 | Customers, products, payments | Money reconciliation |
| Product photos | `wp-content/uploads` | 1,236 files | Products | Missing files, sizes up to 6 MB |
| Blog posts | `wp_posts` (post) | 38 | Categories, photos | Shortcodes, old promotions |

Stays behind, with the owner's approval: abandoned carts, plugin log tables, spam comments, and customer accounts with no order since 2021 (privacy: not needed by the new shop).

## Mapping

```yaml
version: 1
phase: cutover
source:
  system: "WordPress 6.6 with WooCommerce 9.3"
  export: "MySQL dump and the uploads folder from 2026-12-10, in migration-data/ (ignored by Git)"
target:
  system: "Next.js with Supabase, see docs/stack.md"
old_urls: true
redirects:
  - old: /shop/
    new: /products
    code: 301
  - old: /product/batik-tulis-parang/
    new: /products/batik-tulis-parang
    code: 301
  - old: /product-category/batik-tulis/
    new: /collections/batik-tulis
    code: 301
  - old: /blog/cara-merawat-batik-tulis/
    new: /journal/cara-merawat-batik-tulis
    code: 301
  - old: /2019/05/promo-lebaran/
    code: 410
entities:
  - id: categories
    kind: taxonomy
    source: "wp_terms with wp_term_taxonomy (product_cat)"
    target: collections
    source_id: term_id
    natural_key: slug
    upsert_on: source_id
    statuses: {}
    personal_data: false
    counts:
      source: 14
      created: 14
      updated: 0
      unchanged: 0
      skipped: 0
      quarantined: 0
    verification: match
  - id: products
    kind: products
    source: "wp_posts (post_type product) and wp_postmeta"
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
    reconcile: "price_minor equals regular_price in whole rupiah (IDR factor 1: no minor unit in practice) for every product, and the sum of price_minor matches the source"
    counts:
      source: 412
      created: 405
      updated: 0
      unchanged: 0
      skipped: 4
      quarantined: 3
    verification: match
  - id: customers
    kind: users
    source: "wp_users with wp_usermeta, customers with at least one order since 2021"
    target: "auth.users and profiles"
    source_id: ID
    natural_key: user_email
    upsert_on: source_id
    statuses: {}
    personal_data: true
    passwords: reset
    roles:
      customer: buyer
      shop_manager: staff
      administrator: skip
    counts:
      source: 1640
      created: 1631
      updated: 0
      unchanged: 0
      skipped: 0
      quarantined: 9
    verification: explained
    notes: "9 accounts share an email with another account; the owner decides which to keep. The two administrator accounts are made again by hand on the new site."
  - id: orders
    kind: orders
    source: "wp_wc_orders, wp_wc_order_product_lookup, and order notes without customer text"
    target: "orders, order_items, payments"
    source_id: id
    natural_key: order_number
    upsert_on: source_id
    statuses:
      wc-completed: fulfilled
      wc-processing: paid
      wc-on-hold: awaiting_payment
      wc-cancelled: cancelled
      wc-refunded: refunded
      wc-failed: skip
      wc-pending: skip
    unknown_status: quarantine
    personal_data: true
    money: true
    currency: IDR
    reconcile: "Per order: sum of items plus shipping plus tax minus discount equals the total. In total: sum of paid and fulfilled totals per month equals the WooCommerce sales report. Refunds equal the refunds report."
    counts:
      source: 5904
      created: 5612
      updated: 0
      unchanged: 0
      skipped: 291
      quarantined: 1
    verification: explained
    notes: "Totals match per month. 291 failed or pending orders are skipped on purpose. Order 48211 has an item without a product (deleted in 2022) and waits in quarantine."
  - id: product-photos
    kind: media
    source: "wp-content/uploads attached to products"
    target: "Supabase Storage bucket product-photos"
    source_id: attachment ID
    upsert_on: "source path and checksum"
    statuses: {}
    personal_data: false
    asset_ids:
      - photo-products-bulk
      - photo-parang-hero
    counts:
      source: 1236
      created: 1229
      updated: 0
      unchanged: 0
      skipped: 0
      quarantined: 7
    verification: explained
    notes: "7 files are referenced but missing from the uploads folder; the owner photographs those products again."
  - id: posts
    kind: content
    source: "wp_posts (post_type post)"
    target: "content/journal Markdown files"
    source_id: ID
    natural_key: post_name
    upsert_on: source_id
    statuses:
      publish: published
      draft: draft
      private: skip
      trash: skip
    unknown_status: quarantine
    personal_data: false
    counts:
      source: 38
      created: 31
      updated: 0
      unchanged: 0
      skipped: 5
      quarantined: 2
    verification: match
dry_run:
  date: "2026-12-14"
  environment: "Supabase branch migrate-test with the new schema"
backup:
  source: "Full MySQL dump and the uploads folder on 2026-12-14, in the owner's Drive folder Migration"
  target: "Supabase backup taken before the real run, plus point-in-time recovery on the paid plan"
  restore_tested: "2026-12-14: the dump restored into a local MySQL; counts per table matched the source"
cutover:
  window: "2026-12-20 21:00 to 23:00 WIB"
  freeze: "WooCommerce switched to catalog mode at 21:00; orders placed after the initial run move in the delta"
  owner: "Laras, the shop owner"
rollback:
  deadline: "2026-12-22 21:00 WIB, 48 hours after the DNS switch"
  steps: "Point DNS back to the old host, switch WooCommerce back to selling, and enter any order placed on the new site into WooCommerce by hand from the orders export"
exports:
  location: "migration-data/ on the developer's laptop (ignored by Git) and the owner's Drive folder Migration"
  delete_by: "2027-01-31"
```

## Transform rules

| Rule | What it does | Records touched in the dry run | Approved |
|---|---|---:|---|
| Price to minor units | `regular_price` text such as "450.000" becomes 450000 in rupiah, no decimals | 405 | Laras, 2026-12-13 |
| Slug clean-up | Lower case, spaces to hyphens, old numeric suffixes kept so URLs still match the redirects | 451 | Laras, 2026-12-13 |
| Shortcodes | `[gallery]` becomes a list of photo IDs; any other shortcode sends the post to quarantine | 9 | Laras, 2026-12-13 |
| Duplicate customer emails | Never merged automatically; every duplicate goes to quarantine | 9 | Laras, 2026-12-13 |
| Inactive customers | Accounts with no order since 2021 stay behind | 670 | Laras, 2026-12-13 |

## Dry-run results

| Run | Date | Result |
|---|---|---|
| First dry run | 2026-12-14 | Counts in the manifest; every entity adds up to its source count |
| Second dry run | 2026-12-14 | 0 created, 0 updated: the import is idempotent |
| Resume test | 2026-12-14 | Orders import stopped after batch 3 of 12 and resumed; counts equal a clean run |

## Quarantine

| Source ID | Entity | Reason | Action | Status |
|---|---|---|---|---|
| 1873 | products | SKU `BAG-01` used by two products | Owner confirmed 1873 is the real product | migrated |
| 1874 | products | Duplicate of 1873 | Deleted with the owner's approval on 2026-12-15 | dropped |
| 2210 | products | No price | Price added by the owner, moved in the second run | migrated |
| 9 accounts (list in migration-data/quarantine-customers.csv) | customers | Email shared with another account | Owner kept the account with the latest order; the others stay behind | left-behind |
| 48211 | orders | Item points to a product deleted in 2022 | Moved with the item name kept as text and no product link | migrated |
| 7 files (list in migration-data/missing-photos.csv) | product-photos | Referenced but missing from uploads | Owner photographs them again; products show the category image until then | left-behind |
| 812, 977 | posts | Unknown shortcode `[ultimate_slider]` | Rewritten by hand as two photos | migrated |

## Cutover plan

1. 2026-12-19: lower the DNS TTL to 300 seconds.
2. 2026-12-20 21:00 WIB: WooCommerce to catalog mode (the freeze).
3. 21:05: delta migration of orders and customers changed since the initial run.
4. 21:30: verification (the list below) on the production database.
5. 22:00: DNS points to the new host after the owner says go.
6. 22:00 to 23:00: watch errors, 404s, and the first orders.
7. Until the rollback deadline: the old host stays up in catalog mode.

## Verification

| Check | Result | Evidence |
|---|---|---|
| Counts per entity add up | Pass | Dry-run report of 2026-12-14 |
| Sum of product `price_minor` | Pass: equal to the source | Query on both sides, 2026-12-14 |
| Order totals per month | Pass: every month equal to the WooCommerce sales report | Spreadsheet in the owner's Drive folder |
| Orphans | Pass: 0 items without an order, 0 products without a collection | Queries, 2026-12-14 |
| Sample of 20 records per entity and status | Pass | Field-by-field comparison, masked |
| Redirects | Pass: every old URL in the map returns its code and one hop | `curl -sI` on the preview, 2026-12-15 |
| Media | Pass, except the 7 files in quarantine | Storage listing against the photo manifest |
| Users per role | Pass: buyers and staff as mapped, no administrator copied | Query, 2026-12-14 |

## Rollback

- Backups: listed in the manifest; the restore was tested on 2026-12-14.
- Records made by the migration carry `source_id` and the run ID, so they can be found and removed from a copy.
- DNS goes back by changing one record; the TTL is 300 seconds during the window.
- Orders placed on the new site before a rollback are exported and entered into WooCommerce by hand.
- After the deadline, problems are fixed forward on the new site.

## Result

Not run yet. After the real run: the counts per entity, the verification results, the quarantine rows still open with their owner, the time taken, the interventions, and the date the exports were deleted.
~~~

## Version notes

Written on 2026-12-12 for v0.28.0. The document passes `scripts/validate-data-migration.mjs` with no error and no warning when the project's `docs/content-assets.md` registers `photo-products-bulk` and `photo-parang-hero` (checked by `scripts/tests/validate-data-migration.test.mjs`).
