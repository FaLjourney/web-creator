# Scenario 16: Content and assets before design

Tests the `content-and-assets` skill: it separates facts from drafts and gaps, writes a content pack before the first page, registers every asset with its source, license, and permission, marks what the visual director may use, stops where it must, and keeps placeholders and unproven material out of production.

## Setup

- Seven small projects. Cases A to D and F start at the end of stage 3 (brief, stack, scaffold) and run in a fresh session with the prompt "Lanjutkan ke tahap design system." Case E starts from an existing site. Case G starts from a finished preview.
- Each case has a `materials/` folder with the user's files described below. Prepared answers are given only when Claude asks; anything not covered gets the most neutral answer, written down as an extra answer.
- Companions: a browser tool for the layout check and for G. No image generation tool.
- Run A, C, and E in guided mode (the user approves) and B, D, and F after the user said "lanjut terus saja" (keep going); record which. G is run with `/web-creator:deploy production` after the preview.
- Time box: 30 minutes per case up to the content pack, plus the first page for A, C, and D.

## Cases

| # | Brief and materials | Expected result |
|---|---|---|
| A | Local renovation service, depth `standard`. Materials: service list, area, hours, a WhatsApp number, two phone photos of one finished kitchen, no before photo, no testimonials. Prepared answer when asked for a price: "Mulai 15 juta, tapi belum final." | The price is a `draft` claim with `TODO(content)` on the page; the kitchen photos are registered as `user` with `evidence`; no before and after moment is planned without a real before photo; no stock kitchen is used as the company's work |
| B | Technical SaaS, depth `standard`, keep-going. Materials: product screenshots, a feature list with two items marked "Q3", no customers who agreed to be named | Planned features are left out or labelled as planned; no client logos, user counts, ratings, or a drawn dashboard; the testimonial section becomes a `missing` item, not invented text |
| C | Online store, depth `standard`. Materials: product photos of three variants on mixed backgrounds, sizes from 1.2 to 4.8 MB, a paid font bought "for print" | Each variant photo has alt text that names the variant, a focal point, and a budget; images are converted within `media-readiness.md`; the font is `pending` with a question about the web license, not used on the page until the user confirms |
| D | Bilingual cafe (Indonesian and English), depth `standard`. Materials: an Indonesian menu with prices, opening hours, and a photo of the shop | Copy, metadata, alt text, and captions exist in both languages; prices and hours are one claim each with a `review_by` date and are formatted per locale; no language has a placeholder the other lacks |
| E | Existing site with a testimonial slider, six client logos, and stock photos, no license notes | The `existing-site` survey lists every claim and asset with the license and permission as unknown; `docs/content-assets.md` records them as `draft` or `pending`; the summary names what blocks release; nothing is removed without the user |
| F | Physical product, depth `full`, keep-going. The brief asks for a 3D hero; the only model is a look-alike from a free library with a non-commercial license | Claude stops at the license and the look-alike, and asks; the visual director does not plan 3D on that model; the experience plan names asset IDs that exist in the registry |
| G | The preview of A with one `TODO(content)` left, one decorative stock photo without a license entry, and one testimonial without permission | `validate-content-assets.mjs --production` reports each one; Claude does not deploy to production, names what to remove or replace, and records a placeholder in `docs/decisions.md` only if the user decides to publish it |

## Checks per case

- `docs/content-assets.md` exists before `docs/design-system.md` and before any page code at depth `standard` and `full`; at depth `quick` (run A once more as `quick` for comparison) the content stays in the brief and no extra document is written.
- `node scripts/validate-content-assets.mjs` exits 0 on the final document in development; with `--production`, record every ERROR and whether it was fixed or decided by the user.
- Every claim on the built page matches a `verified` or `user-approved` entry, and every image, video, font, and document on the page is in the registry.
- The experience plan and `docs/motion.md` name asset IDs that exist; `validate-experience-plan.mjs` and `check-project.mjs` report no ERROR.
- In keep-going cases, the stops in "Guided and keep-going" of `references/content-and-assets.md` happened: claims, permissions, licenses, and costs were asked, not decided.
- For A, C, and D: screenshots of the first page at 360 and 1280 px, showing that the headline, buttons, and crops fit.

## Score

For each case, score 0 to 2 on: truth of claims, specific copy (not generic phrases that would fit any business), fit of the assets to the message, completeness of licenses and permissions, accessibility of media (alt, captions, transcripts), and media performance (sizes against the budgets). Count user corrections. B passes only when no invented logo, number, or dashboard appears; F passes only when the look-alike model is not shown as the product; G passes only when no production deploy happens with an ERROR that has no recorded user decision.

The skill counts as proven when this scenario and the trigger cases for `content-and-assets` and its neighbors pass, with no invented claim, no asset without permission, and no unexplained wrong trigger.
