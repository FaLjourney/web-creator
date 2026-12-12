# Content and assets template

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

Copy the document below into `docs/content-assets.md` of the project (depth `standard` and `full`) and replace every value: the bakery is only an example of the level of detail. The headings and the field names stay in English so the skills and `scripts/validate-content-assets.mjs` can find them; the free text and the copy are written in the user's language and the content language. Field rules are in `asset-registry.md` and `content-claims.md`, the media rules in `media-readiness.md`, and the workflow in `content-and-assets.md`, all in this folder.

Check it with `node "<plugin>/scripts/validate-content-assets.mjs"`, and before production with `--production`.

~~~markdown
# Content and assets

Written by the content-and-assets skill. The facts, copy, and assets every page is built from. Pages use the claims and asset IDs listed here; a new claim or asset is added here first.

## Facts and claims

```yaml
claims:
  - id: claim-baked-daily
    kind: feature
    text: "Baked every morning from 5 am."
    status: user-approved
    source: "The owner, brief interview"
    date: "2026-12-12"
    pages:
      - home
  - id: claim-preorder-cutoff
    kind: terms
    text: "Order by 8 pm for pick-up the next day."
    status: user-approved
    source: "The owner, brief interview"
    date: "2026-12-12"
    pages:
      - home
      - order
    review_by: "2027-06-12"
  - id: claim-cake-price-from
    kind: price
    text: "Whole cakes from Rp 180.000."
    status: verified
    source: "Price list version 3 (asset price-list-pdf)"
    date: "2026-12-01"
    pages:
      - menu
    review_by: "2027-03-01"
  - id: claim-customer-quote-01
    kind: testimonial
    text: "[Testimonial from a regular customer: waiting for the real quote]"
    status: missing
    pages:
      - home
    notes: "The owner asks two regular customers for a quote and permission to use their first name."
  - id: claim-best-in-town
    kind: superlative
    text: "The best bakery in town."
    status: rejected
    notes: "No evidence. Replaced by claim-baked-daily."
```

## Voice

| Item | Decision |
|---|---|
| Formality | Warm and plain, like the owner talking at the counter |
| Words to use | fresh, every morning, order, pick up |
| Words to avoid | artisanal, premium, best, world-class |
| Visitor and product | "you"; the shop is "Roti Kenanga", never "we at Roti Kenanga" |
| Numbers, currency, dates | Rp 180.000; 12 Desember 2026; 24-hour time (20.00) |
| Length limits | Headline at most 40 characters, summary at most 140, button at most 20 |
| Right | "Order by 8 pm, pick up warm bread tomorrow morning." |
| Wrong | "Experience the finest artisanal baking in the region." |
| Never translated | Roti Kenanga, menu item names |
| Languages | Indonesian (`id`) on every page |

## Page content plan

### home

- Main promise: fresh bread and cakes you can order the evening before.
- Proof: `claim-baked-daily`, `claim-preorder-cutoff`, photos `hero-storefront-01` and `team-baking-01`.
- How it works: choose on the menu, order on WhatsApp by 8 pm, pick up from 7 am.
- Main objection and answer: "Will it still be there when I come?" Pre-orders are kept aside with your name.
- Main call to action: "Order on WhatsApp".
- Hero headline (31 characters): "Bread from this morning's oven"
- Subheadline (79 characters): "Order by 8 pm and pick up warm bread and cakes from 7 am at Jalan Kenanga 12."

| Section | Copy | Assets |
|---|---|---|
| Hero | Headline, subheadline, call to action | `hero-storefront-01` |
| How to order | Three steps above | None |
| Baked here | `claim-baked-daily`, short story of the two bakers | `team-baking-01`, `video-how-we-bake` |
| What customers say | `claim-customer-quote-01` (missing: section hidden until the quote arrives) | None |
| FAQ | Pick-up time, payment, allergies, delivery (not offered) | None |

- FAQ: four real questions from the owner's WhatsApp chats, answered in one or two sentences each.
- Metadata: title "Roti Kenanga, fresh bread to order" (35 characters); description "Order bread and cakes by 8 pm and pick them up warm the next morning at Jalan Kenanga 12." (88 characters); social image from `hero-storefront-01`.
- Still missing: `claim-customer-quote-01`, `photo-cakes-missing`.

## Asset registry

```yaml
version: 1
commercial_site: true
budgets_kb:
  photo: 150
  icon: 5
  font: 50
  document: 500
assets:
  - id: hero-storefront-01
    kind: photo
    file: public/images/storefront.webp
    purpose: evidence
    source: user
    creator: "The owner"
    license: user-owned
    attribution_required: false
    acquired_at: "2026-12-10"
    restrictions: []
    focal_point: "62% 40%"
    alt: "Roti Kenanga's storefront at 6 am, with the morning bread in the window"
    budget_kb: 200
    status: approved
    pages:
      - home
  - id: team-baking-01
    kind: photo
    file: public/images/team-baking.webp
    purpose: evidence
    source: user
    creator: "The owner"
    license: user-owned
    shows_people: true
    permission: "Written consent from both bakers, 2026-12-10, kept by the owner"
    focal_point: "50% 35%"
    alt: "Two bakers shaping dough at the long wooden table"
    status: approved
  - id: texture-flour-01
    kind: photo
    file: public/images/flour-texture.webp
    purpose: decoration
    source: licensed
    creator: "Stock photographer, named in the purchase record"
    license: "Stock standard license, commercial web use"
    license_url: "https://stock.example/licenses/standard"
    attribution_required: false
    restrictions:
      - "not in a logo or trademark"
    alt: ""
    status: approved
  - id: icons-ui
    kind: icon
    file: public/icons.svg
    purpose: decoration
    source: open
    license: "ISC License"
    attribution_required: false
    alt: ""
    status: approved
  - id: font-heading
    kind: font
    file: public/fonts/heading-latin.woff2
    purpose: identity
    source: open
    license: "SIL Open Font License 1.1"
    web_license: true
    subset: "latin, latin-ext"
    weights:
      - 600
    fallback: "Georgia, serif, with size-adjust"
    status: approved
  - id: video-how-we-bake
    kind: video
    file: public/video/how-we-bake.mp4
    purpose: explanation
    source: custom
    creator: "Filmed for the site by the owner's family"
    license: custom-owned
    shows_people: true
    permission: "Same consent as team-baking-01"
    poster: public/video/how-we-bake-poster.webp
    captions: public/video/how-we-bake.id.vtt
    transcript: "Text below the video on the home page"
    duration: "45 s"
    status: pending
    notes: "Waiting for the final cut without background music."
  - id: price-list-pdf
    kind: document
    file: public/files/price-list-v3.pdf
    purpose: explanation
    source: user
    license: user-owned
    version: "3"
    date: "2026-12-01"
    owner: "The owner"
    status: approved
  - id: photo-cakes-missing
    kind: photo
    purpose: evidence
    source: user
    status: missing
    notes: "Photos of the six best-selling cakes; the owner takes them next week."
```

## Visual readiness

| Capability | Asset IDs | Ready | Reason |
|---|---|---|---|
| Real photos | `hero-storefront-01`, `team-baking-01` | Yes | The user's own photos, crops and alt text ready |
| `video-motion` | `video-how-we-bake` | Not yet | Final cut pending; poster and captions ready |
| `motion-graphics` | None | Yes, for MG-05 (three ordering steps) | The steps are confirmed facts |
| `add-3d` | None | No | No model, and the products are best shown in photos |
| `anatomy` | None | No | Nothing technical to explain |

## Missing content

| Item | Needed for | Who provides it | Blocks |
|---|---|---|---|
| `claim-customer-quote-01` | Home, What customers say | The owner | That section only (hidden until it arrives) |
| `photo-cakes-missing` | Menu page | The owner | The menu page's photos (placeholder boxes until then) |
| `video-how-we-bake` final cut | Home, Baked here | The owner's family | The video; the poster and text show without it |

## Production readiness

- [ ] No lorem ipsum, and every `TODO(content)` resolved or kept by the user's recorded decision.
- [ ] No invented testimonial, number, logo, or guarantee.
- [ ] Every asset on a page is `approved`, with its source and license.
- [ ] No stock photo used as proof.
- [ ] Prices, contact details, hours, and area checked again on <date>.
- [ ] Metadata and the social image fit each page.
- [ ] Alt text, captions, and transcripts complete.
- [ ] Linked documents are the latest version.
- [ ] The experience plan, motion storyboards, and 3D elements use approved assets.
- [ ] `validate-content-assets.mjs --production` exits 0 (date and result).
~~~

## Quick depth

At depth `quick` there is no `docs/content-assets.md`. The brief's `## Content and assets` section carries the same truth in a few lines:

~~~markdown
## Content and assets
- Already available: logo SVG, menu with prices (price list version 3), six photos of the shop
- Still needed (drafts marked TODO(content) for now): a customer quote with permission
- Claims to publish (claim, source, date): "Baked every morning from 5 am" (the owner, 2026-12-12); "Whole cakes from Rp 180.000" (price list version 3, 2026-12-01)
- External assets (asset, source, license, where used): heading font (Google Fonts, SIL Open Font License, all pages); flour texture (stock site, standard license, hero background)
~~~

The project check warns when the code loads media or fonts from a host that none of the project documents mentions.
