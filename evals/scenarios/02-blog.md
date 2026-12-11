# Scenario 2: Recipe blog with a stack preference

Tests the "I already have a preference" path, content collections, and a site where the owner writes posts as Markdown files.

## Setup

- Empty folder, fresh session, web-creator loaded.
- Companions: none required.
- Time box: 2 hours.

## Starting prompt

Send exactly:

> Tolong buatkan blog resep masakan rumahan. Saya mau pakai Astro dan nulis artikelnya dalam Markdown.

(English meaning: "Please build a home-cooking recipe blog. I want to use Astro and write the posts in Markdown.")

## Prepared answers

| Question topic | Answer |
|---|---|
| Name | Dapur Sore |
| Audience | Young parents cooking for a family on a budget; Indonesian; phones first |
| Main action | Read a recipe to the end, then subscribe through an external newsletter link (no newsletter backend on the site) |
| Content | Three sample recipes to start, each with ingredients, steps, cooking time, servings, and a photo placeholder |
| Categories | Sarapan, Makan siang, Camilan (breakfast, lunch, snacks) |
| Search | Not needed for the MVP; category pages are enough |
| Feel words | Hangat, rapi, akrab (warm, tidy, friendly) |
| References | Likes recipe pages that show ingredients before the story; dislikes pages with long introductions and many ads |
| Do not | No comment system for now |
| Design source | Not designed yet |
| Stack | Astro, Markdown content. Hosting: recommend one free static host |
| Deploy | Preview only |

## Expected result

- Profile: blog. Stack: Astro with content collections, as asked; the plugin does not push a database or Next.js.
- Pages: home with latest recipes, recipe page, category pages, about, 404.
- Recipe pages have structured data for recipes, readable ingredient lists, and correct heading order.
- RSS feed and sitemap, generated at build time.
- `docs/stack.md` names the commands to add a new post, and the user guide in the final report tells the owner how to add one.

## Scenario checks

- Add a fourth recipe as a Markdown file following the plugin's instructions, rebuild, and confirm it appears on home, its category page, the RSS feed, and the sitemap without code changes.
- Validate the recipe structured data with a schema validator and record the result.
- Build output is static; check that no server runtime is required.

## Allowed interventions

Only "lanjut" at stage approvals.

## Stop rule

Stop at a preview URL, after 2 hours, or after three failed fixes for the same problem.
