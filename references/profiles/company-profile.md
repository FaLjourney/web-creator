# Profile: Company profile

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

An information site for a business or organization to build trust and bring in contacts.

## Additional brief questions

1. Which services or products need their own page?
2. Available trust signals: clients, testimonials, certifications, project portfolio, achievement numbers.
3. Main contact channel: form, WhatsApp, phone, email, office visits?
4. Who will update the content once the site is built?

## Pages

Home, about, services (list and detail), projects or case studies, clients or testimonials, team (optional), careers (optional), blog or news (optional, see `blog.md`), contact with a map, privacy policy, 404.

## Features

- **MVP**: the pages above, a contact form or WhatsApp button, a location map, local SEO.
- **Later**: a CMS for news and projects, multiple languages, a jobs page with an application form.

## Common integrations

| Need | Example services | Notes |
|---|---|---|
| Contact form | Own backend or a form service | Spam protection (honeypot or captcha) |
| Map | Map embed | Lazy load so it does not slow the page |
| WhatsApp | `wa.me` link | Prefilled opening message |

## Characteristic UI components

Hero, ServiceCard, LogoCloud (clients), Testimonial, StatStrip (achievement numbers), TeamCard, CTASection, ContactForm, MapEmbed.

## SEO and performance

`Organization` or `LocalBusiness` structured data (address, opening hours, contact), a title per service with local keywords, Open Graph, optimized images.

## Additional review checklist

- [ ] Name, address, and phone number are identical on every page and in the structured data.
- [ ] The contact form really submits and has spam protection.
- [ ] A contact button is visible on every page on mobile.

## Suitable stacks

Static HTML for small sites; Astro for more pages or news, with a CMS when non-coders edit often (options in `<plugin>/references/integrations/cms.md`); Next.js + Supabase only when the site must store form submissions or have sign-in. Laravel or Django when a custom CMS is needed. The rule is in "Sites without a backend" in `<plugin>/references/stacks/README.md`.
