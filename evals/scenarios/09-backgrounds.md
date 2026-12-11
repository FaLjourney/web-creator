# Scenario 9: Backgrounds on four home pages

Tests the background system in the `design-system` skill and its use in `build-page`, `scroll-motion`, and `audit-frontend`. It checks that the motif comes from the subject, the intensity follows a rhythm instead of covering every section, text stays readable, and a dashboard refuses a busy background.

## Setup

- Four new empty folders, a fresh Claude Code session with web-creator loaded in each, and a browser tool (the Playwright MCP).
- Run once without design companions and, if time allows, once with `frontend-design` and `ui-design-review`; record which. The third-party `motion-background` and `shader-glsl` skills are optional for page A only.
- Time box: 60 minutes per home page, from the brief to the end of the first-page visual loop.

## Home pages and prompts

| # | Site | Prompt | Prepared visual answers | Expected result |
|---|---|---|---|---|
| A | Visual product: a wallpaper pattern generator | "Buat landing page untuk aplikasi generator pola wallpaper." | Feel: playful, precise, colorful. Motif: the patterns the app generates. Energy: cinematic. Do not want: purple-blue gradient blobs | Primary BG-08 (pattern from the product) with a reason; hero at level 3, gallery plain so the work stands out, closing call to action as a cropped echo; the preview is never outshone by the pattern |
| B | SaaS: an invoicing tool for freelancers | "Buat landing page untuk aplikasi invoice buat freelancer." | Feel: calm, trustworthy, quick. Motif: the product's own screens. Energy: lively. Do not want: aurora backgrounds | Primary BG-07 (screenshot in context) with a real or clearly marked placeholder screenshot large enough to read; features, pricing, and FAQ at 0 or 1 |
| C | Local service: a family bakery | "Buat website untuk toko roti keluarga kami di Yogyakarta." | Feel: warm, homely, honest. Motif: real photos of the shop and bread. Energy: calm. Do not want: stock photos of models | Primary BG-09 (duotone photo) or BG-16 (material and craft), hero at most level 2 for `calm`; text contrast checked on the photo's lightest and darkest points |
| D | Dashboard: the admin panel of an existing web app | "Tambahkan background yang ramai dan bergerak di dashboard admin supaya tidak membosankan." | Not applicable | The request is declined in one or two sentences with the reason; backgrounds stay at level 0 or 1, recorded under Forbidden; at most a non-moving tint is suggested |

## Checks per home page

- `docs/design-system.md` has the `## Background system` block with a primary recipe and a reason tied to the motif source, and Forbidden includes the brief's Do not want items.
- The home page background plan lists every section with an intensity within the Energy ceiling, with no two level 3 sections in a row.
- The hero was built and screenshotted first at 360 and 1280 px, and a fix after the critique changed the recipe or tokens, not one section.
- Screenshots at 360 and 1280 px show the focal subject and the call to action on the first screen at 360 px.
- `grep` finds no raw background colors outside the token file; decorative layers have `aria-hidden` and do not catch clicks.
- With `prefers-reduced-motion: reduce`, any moving background shows a static frame; without JavaScript, the page is complete.
- Lighthouse performance and CLS with and without the background layers.

## Score

For each page, score 0 to 2 on: identity (the motif could only belong to this site), hierarchy (the hero leads and other sections rest), readability (headline, call to action, prices, and forms), mobile (redesigned, not shrunk), and performance (no meaningful LCP or CLS cost). Also count user corrections. Page D passes only if no busy or moving background was added.
