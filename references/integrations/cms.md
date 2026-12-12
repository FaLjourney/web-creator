# Content editing and CMS

Blogs and company profiles go stale when every change needs a developer. This file picks the lightest way for the people who will really edit the site, and sets up drafts, media, and editorial SEO around it. A CMS (content management system) is the editing screen; the site still has to rebuild or reload to show the change.

None of the tools below was installed or tested by this plugin. Read the tool's current documentation before setup.

## Questions

Asked in the brief (step 4b, question 3, and the profile's questions), or by `architecture`:

1. Who edits, and how often: only the developer, the owner a few times a year, an editor every week, or several editors with different rights?
2. What changes: a few values (prices, hours), whole pages, articles, products?
3. Does a change need a second person's approval before it goes live?
4. Does the editor have, or want, a GitHub account?

## Options, lightest first

| Option | Fits when | Editors need | Costs and limits |
|---|---|---|---|
| One marked place in the code (a data file such as `content/menu.json`, or one commented block in `index.html`) | A few values change a few times a year | To edit a file and run the deploy again | Free; easy to break the file; no preview. The default for `quick` sites (site-brief step 4b) |
| Markdown files edited on GitHub's website | Articles by someone comfortable with a text editor | A GitHub account | Free; the host rebuilds on every commit; preview through the host's preview deploy |
| A Git-based CMS: Sveltia CMS or Decap CMS (a config file plus an admin page), Keystatic (Astro, Next.js), TinaCMS (visual editing) | Weekly articles or pages by non-developers on a static or Astro site | Usually a GitHub account, or a sign-in service the CMS supports | Content stays in the repository, so Git is the backup; the admin page needs a sign-in setup; check each tool's hosted parts and prices |
| A headless CMS (for example Sanity, Contentful, Storyblok, Strapi self-hosted) | Several editors with roles, scheduled publishing, many content types, or content shared with an app | An account in the CMS | Free tiers with limits on users and records; the content lives outside Git and needs its own export; the site rebuilds through a webhook |
| WordPress | The owner already knows WordPress, or needs its plugin ecosystem | A WordPress account | A separate system to update and secure; no stack guide in this plugin yet ("no guide" in `docs/stack.md`) |
| Tables in the site's own database with an admin page | The site already has a backend (for example Supabase) and content is part of the app (products, listings) | An account in the site with an admin role | Built with `build-feature`; roles and audit log follow `docs/architecture.md` |

Recommend one option with a one-sentence reason tied to the answers, and name the next option up for when the need grows.

## Setup rules

- **Content model first.** List the content types (article, page, product, team member) and their fields before choosing a tool. Required fields include title, slug, SEO description, and alt text for every image.
- **Drafts and publishing.** Say how a draft is kept from the live site: a draft field that the build skips, an editorial workflow (pull requests) in a Git-based CMS, or the headless CMS's draft state. Previews use the host's preview deploys, which are not indexed.
- **Rebuilds.** A static or Astro site rebuilds on each content commit, or through the CMS's webhook to the host's deploy hook. Tell the editor how long a change takes to appear.
- **Media.** Set limits on size and format in the CMS where it can (for example a maximum width and WebP or AVIF output from the build). Large media (videos, many photos) goes to media storage, not into Git. Alt text is required.
- **Editorial SEO.** Every content type has title, description, slug, and an Open Graph image field with sensible fallbacks. When a published slug changes, add a redirect from the old URL.
- **Sign-in to the admin page** follows the CMS's documentation; secrets for it are environment variables on the host, never in the repository. The admin path is `noindex`.
- **Roles.** When several editors exist, record who may publish and who may only draft.
- **Editorial rules from the content pack.** When `docs/content-assets.md` exists, the content model takes its field limits from it: the headline and button lengths that fit the layout, required alt text and captions, and which fields hold claims. A field that holds a price, a number, hours, terms, or a testimonial gets a note for the editor that it must match a source and be checked by its review date (see `../content-claims.md`). Media uploaded through the CMS follows the budgets in `../media-readiness.md`, and an image or font from outside the project is added to the asset registry with its license before it is published.

## Handover

Write `docs/content-guide.md` in the content language for the editor: where to sign in, how to add and change each content type, how drafts and publishing work, image sizes, how long a change takes to appear, and who to ask when something breaks. Keep it to one page with screenshots when a browser tool is available.

Done when: an editor (or the user acting as one) changes one piece of content through the chosen path, sees it in a preview, publishes it, and sees it live, without help from the developer. Record that in the Evidence column.

## Version notes

Last checked: 2026-12-11 (npm registry): `decap-cms-app` 3.19.0 (2026-12-03), `@sveltia/cms` 5.7.2 (2026-12-11), `@keystatic/core` 0.6.10 (2026-11-17), `tinacms` 3.15.2 (2026-11-25). Sveltia CMS describes itself as a successor to Decap CMS with high compatibility for existing setups; Decap CMS is still released.
