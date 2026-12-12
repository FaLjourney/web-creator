# Module: search and filters

Visitors find things by typing words, choosing filters, and sorting: a catalog, a directory, a job board, a blog archive. This module starts with what the database already does and adds a search service only when a measured need appears.

## Brief questions

1. What is searched (products, listings, articles, people), and roughly how many items now and in a year?
2. Which filters matter to visitors (category, price range, location, date, availability), and which sort orders?
3. Which languages are searched? Do typos and synonyms need to match (for example "arabica" finding "arabika")?
4. Should search results pages appear in Google, or only category and item pages?

## Choosing the engine

| Situation | Choice |
|---|---|
| A static site with up to a few hundred pages | A search index built at build time and searched in the browser (for example Pagefind for Astro or static HTML); no backend |
| A site with a database and up to tens of thousands of items | The database: PostgreSQL full-text search (`tsvector`, `websearch_to_tsquery`) plus `pg_trgm` for typo-tolerant name matching. Supabase is PostgreSQL, so both work there |
| Large catalogs, instant search as you type across many fields, strong typo tolerance and synonyms in several languages, or search load that slows the main database | A search service: Meilisearch or Typesense (open source, self-hosted or cloud), or Algolia (hosted). Record the reason in `docs/decisions.md` |

A search service is a second copy of the data. It needs a sync path (index on create, update, and delete, through a queue or database webhooks), a full reindex command, and only public fields in the index. Keys that can write to the index stay on the server; the browser gets a search-only key.

## Database search, the default

~~~sql
create extension if not exists pg_trgm;
alter table products add column search tsvector
  generated always as (to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(description, ''))) stored;
create index on products using gin (search);
create index on products using gin (name gin_trgm_ops);

-- words, with quotes and minus signs working as visitors expect
select * from products where search @@ websearch_to_tsquery('simple', $1);
-- typo-tolerant match on names
select * from products where name % $1 order by similarity(name, $1) desc;
~~~

Pick the text search configuration for the content language when the host has it (`select cfgname from pg_ts_config;` lists them; `indonesian` stems Indonesian words); `simple` matches whole words in any language. Always pass the visitor's text as a parameter, never inside the SQL string.

## Filters, sorting, and pages in the URL

- Every filter, the sort order, and the page live in the URL query (`/products?category=kopi&max_price=100000&sort=newest&page=2`), so results can be shared, bookmarked, and opened with the back button.
- The server validates every parameter against an allowlist (known filter names, known sort orders, numeric ranges) and ignores the rest.
- Pagination has a maximum page size; large lists use keyset pagination (`where (created_at, id) < ($1, $2)`) instead of deep offsets.
- Facet counts (how many items per category) come from the same filtered query, and filters that would return nothing are shown as such, not hidden silently.
- An empty result says what was searched and offers a way out (remove a filter, browse categories).

## SEO

Search result pages with free text are `noindex` and not in the sitemap; category and filter pages that are real landing pages (one category, one city) get their own clean URL, title, and canonical. Facet combinations do not each become an indexed page.

## Tests that prove it

- A search for a known word returns the item; a search with a typo in a name returns it through trigram matching (when enabled).
- An unknown filter or sort parameter is ignored, and SQL in the search text has no effect (parameterized query).
- Items that are unpublished, deleted, or belong to another tenant never appear in results.
- Page 2 plus page 1 contain no duplicates and miss no items when sorted by a non-unique field (tie-breaker on ID).

## Review checklist

- [ ] Search text is passed as a parameter everywhere.
- [ ] The search index (database or service) contains only public fields.
- [ ] Filters and pages are in the URL and validated on the server.
- [ ] Free-text result pages are `noindex`.

## Common mistakes

- Adding a search service before the database search was measured to be too slow or too weak.
- `ILIKE '%word%'` on large tables without a trigram index, which scans every row.
- Filter state kept only in the browser, so the back button and shared links lose it.

## Version notes

Last checked: 2026-12-11. The SQL above ran in PGlite 0.6.3 (PostgreSQL 19.0) with `pg_trgm`: `websearch_to_tsquery('simple', 'kopi sangrai')` found "Kopi Arabika Gayo", and `name % 'kopi arabica'` matched it with similarity 0.48. The same queries gave the same results on a local PostgreSQL 16.15 server, which also lists `indonesian`; older versions may not, so check with the query above.
