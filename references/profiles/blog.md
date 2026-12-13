# Profile: Blog or content site

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

A site that lives on articles or content published regularly: blogs, media, documentation, or learning centers.

## Additional brief questions

1. Who writes, and how often? Non-technical writers need a CMS.
2. Is content written as Markdown files in the repo, or through a CMS (headless or built in)?
3. Are categories, tags, authors, and search needed?
4. Is there a newsletter, comments, or ad monetization?

## Roles

| Role | Can do |
|---|---|
| Reader | Read, search, subscribe |
| Writer or editor | Write and publish (through a CMS or Git) |

## Pages

Home (latest and featured articles), article list with pagination, article detail, categories, tags, author pages, search, about, contact, RSS, 404.

## Features

- **MVP**: article list and detail, categories, complete SEO, RSS, sitemap.
- **Later**: CMS, search, newsletter, comments, related articles, multiple languages.

## Core data model

`POST` (title, slug, summary, body, cover image, published date, updated date, draft or published status), `CATEGORY`, `TAG`, `AUTHOR`.

## Common integrations

| Need | Example services | Notes |
|---|---|---|
| CMS | Markdown in the repo, or a headless CMS | Choose what suits the writers (`<plugin>/references/integrations/cms.md`) |
| Newsletter | An email marketing service | Form with consent, unsubscribe in every message (`<plugin>/references/integrations/email.md`) |
| Analytics | A web analytics service | Respect cookie and privacy rules (`<plugin>/references/integrations/analytics.md`) |

## Characteristic UI components

PostCard, PostMeta (author, date, reading time), Prose (article typography styles), TableOfContents, Pagination, TagList, AuthorBox, ShareButtons.

## SEO and performance

`Article` or `BlogPosting` structured data, Open Graph per article, canonical, a sitemap generated from the content, RSS, static rendering, optimized article images, comfortable reading typography (line length 60 to 75 characters).

## Additional review checklist

- [ ] Every article has a title, description, and Open Graph image.
- [ ] Draft articles do not appear and are not in the sitemap.
- [ ] RSS is valid.

## Common mistakes

- Slugs changed after publishing without a redirect.
- Article images not optimized.

## Suitable stacks

Astro with Markdown content (lightest for a pure blog), with a headless CMS when non-coders write posts; Next.js + Supabase only when comments, sign-in, or a custom CMS stored by the site are needed. Laravel or Django when a custom CMS is needed. The rule is in "Sites without a backend" in `<plugin>/references/stacks/README.md`.
