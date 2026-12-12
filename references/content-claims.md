# Facts and claims

Reference for the `content-and-assets` skill and for `scripts/validate-content-assets.mjs`. A website makes promises in its copy, its numbers, its testimonials, its logos, and its pictures. This file sets how each claim is recorded, what proof it needs, and what happens when the proof is missing. It is a checklist for honest content, not legal advice; advertising law differs by country, and claims about health, money, or the law are checked by a qualified person when the site makes them.

## Claim status

Every claim that matters to a visitor's decision gets one status:

| Status | Meaning | May go to production |
|---|---|---|
| `verified` | Backed by a recorded source (a document, a measurement, a public record, the product itself) | Yes |
| `user-approved` | Stated by the user and approved by them for publication; the source is the user, with the date | Yes |
| `draft` | Written but not yet confirmed; never presented as fact | No |
| `missing` | Needed for the page but not available yet; the page shows an honest placeholder | No, unless the user decides to release with the placeholder visible |
| `rejected` | Not used, because it is not true, not provable, or not relevant | Not on any page |

What counts as a claim: features, numbers (customers, years, speed, savings), prices and what they include, terms (guarantee, returns, delivery, cancellation), opening hours, service area, contact details, testimonials, client logos, case studies, awards and certifications, press mentions, superlatives ("best", "number one", "fastest"), and comparisons with competitors.

## Rules

- A feature is claimed only when it exists now. A planned feature is labelled as planned, or left out.
- A number has a source and a date ("1,200 orders in 2026, from the order system on 2026-12-01").
- A testimonial comes from a real person, in their own words (shortening is fine, changing the meaning is not), with their permission to publish their name, photo, or company.
- A client logo is shown only when the relationship is real and the client allows it.
- Prices, guarantees, service area, hours, and terms are the ones that apply today, with what is and is not included.
- A screenshot shows the product as it is. A future feature in a screenshot is labelled as a concept, or left out.
- A stock photo never implies work, products, places, people, or relationships that do not exist (see `asset-registry.md`).
- A superlative or a comparison needs evidence that a reasonable visitor would accept, or it is rewritten.
- Important conditions are not hidden behind the call to action: the price, the main limits, and the cost of cancelling are visible before the visitor commits.
- Legal pages (privacy notice, terms) are drafted from `docs/privacy.md` and marked `TODO(content): review by a legal adviser`; publishing them is the user's decision.

When the proof is missing, the copy is narrowed to what is true, or the section is removed. Never fill the gap with a made-up quote, number, or logo.

| Instead of | Write, until the proof exists |
|---|---|
| "Trusted by 500+ companies" | "Used by teams in logistics and retail" (when true), or nothing |
| "The best bakery in Bandung" | "Baked every morning from 5 am" (a fact the owner confirmed) |
| A five-star testimonial from "Sarah K." | `[Testimonial from a customer: waiting for the real quote]` with `TODO(content)`, or no testimonial section |
| A dashboard screenshot drawn from imagination | A real screenshot, or a simple diagram labelled as an illustration |
| "Guaranteed results in 7 days" | The real terms, or no guarantee |

## Claims format

In `docs/content-assets.md`, under `## Facts and claims`, one `yaml` block:

```yaml
claims:
  - id: claim-baked-daily
    kind: feature
    text: "Baked every morning from 5 am."
    status: user-approved
    source: "Owner, brief interview"
    date: "2026-12-12"
    pages:
      - home
```

| Field | Required | Values |
|---|---|---|
| `id` | yes | Lowercase letters, digits, and hyphens, unique among the claims |
| `kind` | yes | `feature`, `number`, `price`, `terms`, `hours`, `area`, `contact`, `testimonial`, `client-logo`, `case-study`, `award`, `superlative`, `comparison`, `other` |
| `text` | yes | The claim as it appears on the page, in the content language |
| `status` | yes | `verified`, `user-approved`, `draft`, `missing`, `rejected` |
| `source` | for `verified` and `user-approved` | Where the proof is: a document and its version, a system and the date of the export, or "the user, <how>" |
| `date` | for `number`, `price`, `superlative`, `comparison`, and `award` when `verified` or `user-approved` | `YYYY-MM-DD` of the source |
| `permission` | for `testimonial`, `client-logo`, and `case-study` when `verified` or `user-approved` | Where the permission is kept, with its date |
| `approved_by` | at depth `full`, for risky kinds (below) before production | Who approved publishing it, and when |
| `pages` | yes, except for `rejected` | The pages or sections that show it; empty for `rejected` |
| `review_by` | optional | `YYYY-MM-DD` when it must be checked again (prices, hours, seasonal offers) |
| `notes` | optional | The reason for `rejected`, or what is still needed for `missing` |

Risky kinds, which need an explicit `approved_by` at depth `full`: `number`, `price`, `terms`, `testimonial`, `client-logo`, `case-study`, `award`, `superlative`, and `comparison`.

## Who decides

- In guided mode the user approves the main promise, the claims shown, and every `missing` item that will stay a placeholder.
- When the user has said to keep going, or the brief's execution contract is autonomous (`autonomous-preview` or `autonomous-production`), Claude may write copy inside the approved brief, but it stops and asks before a claim that needs a new fact, a testimonial, logo, price, or guarantee that is not verified, a change to what the product promises, and the publication of legal content.
- Claude never upgrades a claim's status on its own: `draft` becomes `user-approved` only after the user says so, and `verified` only with a recorded source.

## Checks

The validator checks the structure: known values, a source where one is needed, dates for numbers and prices, permission for testimonials and logos, `approved_by` at depth `full`, pages listed, and, with `--production`, that every claim on a page is `verified` or `user-approved`. Whether a source really proves the claim is judged by Claude and the user, and the front-end audit compares the rendered copy with the claims list.

## Version notes

Written on 2026-12-12 for v0.27.0 from FaL's content-and-assets design. Not yet used on a real project or in an eval run.
