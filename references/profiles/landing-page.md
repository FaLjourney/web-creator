# Profile: Landing page

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

One page with one goal, for example sign-ups, selling one product, a launch, or an ad campaign.

## Additional brief questions

1. What single action should visitors take?
2. Where do visitors come from (ads, social media, email)? This sets the message at the top.
3. Where does form data go, and is conversion tracking needed?
4. Is there a deadline (launch date or end of a promotion)?

## Section structure (usual order)

1. Hero: main promise, subheading, CTA, product visual
2. The visitor's problem or need
3. Solution and benefits (3 to 5 points)
4. Proof: testimonials, client logos, numbers, reviews. Only real ones; until the user provides them, a clearly marked placeholder with `TODO(content)`, never an invented quote or number
5. How it works or product details
6. Pricing or offer (when there is one)
7. FAQ to answer objections
8. Closing CTA
9. A short footer with the privacy policy

## Features

- **MVP**: the sections above, one form or CTA button, conversion tracking when requested.
- **Later**: A/B tests of headlines, a countdown, page variants per ad source.

## Common integrations

| Need | Example services | Notes |
|---|---|---|
| Forms | Own backend, a form service, or email marketing | User consent for the data; only the fields needed (`<plugin>/references/privacy.md`) |
| Analytics and ad pixels | Analytics services and ad platforms | One event for the main CTA, cookieless tools first (`<plugin>/references/integrations/analytics.md`); ask for the user's approval, respect cookie rules |

## Characteristic UI components

Hero, FeatureGrid, Testimonial, LogoCloud, PricingCard, FAQAccordion, StickyCTA on mobile, LeadForm.

## SEO and performance

Loads very fast (hero image prioritized, minimal JavaScript), title and description matching the ad message, Open Graph for sharing.

## Additional review checklist

- [ ] The CTA is visible without scrolling on mobile.
- [ ] Only one main goal; no outbound links that pull attention away.
- [ ] The form submits and conversions are recorded (when used).

## Suitable stacks

Static HTML for a single page or up to about 3 pages; Astro when there are more pages or regular content; Next.js only when app features are planned or the user already works with React. The rule is in "Sites without a backend" in `<plugin>/references/stacks/README.md`.
