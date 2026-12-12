# Data migration sandbox

A small proof that the import and URL rules in `references/migration-cutover.md` work together, run without any service: `store-export.json` is a made-up WooCommerce-style export (two categories, eight products, five customers, seven orders, with a duplicate SKU, a missing price, an unknown status, a duplicate email, an order whose total does not match its items, and an item whose product was deleted), and `import.mjs` moves it into SQLite through Node's built-in `node:sqlite`.

`scripts/tests/data-migration-sandbox.test.mjs` runs it and checks:

- a dry run writes nothing and reports the same counts as the real run;
- every source record ends as created, updated, unchanged, skipped, or quarantined, and the counts add up;
- duplicates, unknown statuses, missing prices, and totals that do not match go to quarantine with a reason;
- a second run creates and updates nothing;
- a run stopped in the middle of a batch resumes from its checkpoint and ends in the same state as a clean run;
- a changed source record is updated, not duplicated;
- a restore from the backup copy brings back the state before the run;
- money matches the source per order and in total, no order item is an orphan, and no password hash reaches the target.

`blog-export.json` is a made-up WordPress-style blog (two categories, seven posts, three media files) with an old slug, a gallery shortcode, a form shortcode, a media file missing from the export, a draft, a trashed post, and a post the owner chose to drop. `blog.mjs` turns it into new posts, media entries, and a redirect map, and the same test file checks:

- the counts add up, and an unknown shortcode or a missing media file sends the post to quarantine instead of moving it broken;
- every old public URL has one decision: a 301 straight to the final new URL (old slugs included, no chains) or the 410 the owner chose; drafts and trashed posts get none; the old URLs of quarantined posts stay listed as unresolved;
- the generated `redirects.csv` passes `validate-data-migration.mjs`;
- links and media URLs inside the content point to the new site, never to the old host or to a redirect.

The store tests are skipped on Node versions without `node:sqlite` (before 22.13); the blog tests run everywhere. It is a sandbox, not a template: a real project writes its import in its own stack, and runs it on a copy of its own database first.
