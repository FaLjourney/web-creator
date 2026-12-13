# Analytics and measuring success

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

The brief's **Measure of success** only means something when data after release can answer it. This file connects the brief to a few events, a simple funnel, and a monthly report. Check the chosen tool's current documentation (Context7 or the provider's site) before writing the code; the event function names below are examples.

## From the brief to events

Write the measure of success as a number, a period, and the event that counts it, for example: "20 WhatsApp orders per week (event `click_whatsapp`)" or "5 % of visitors to the pricing page start a trial (`view_pricing` then `start_trial`)". A measure without an event is rewritten with the user during the brief.

- Name events `verb_object` in lower case with underscores: `click_whatsapp`, `submit_contact_form`, `start_checkout`, `purchase`, `sign_up`.
- Start with at most five events: the main CTA, the steps of one funnel, and nothing "just in case". More can be added when a question needs them.
- Event properties never hold personal data: no names, emails, phone numbers, addresses, order notes, or full URLs with tokens or IDs. A product ID or a page section (`location: "hero"`) is fine.
- Record the events in `docs/architecture.md` (Integrations) or, for sites without one, under **Other integrations** in the brief: event, where it fires, and which measure it serves.

## Choosing a tool

| Need | Choice | Notes |
|---|---|---|
| Visits and top pages only, no cookies | Cloudflare Web Analytics, or the host's analytics | Cloudflare's is free and uses no cookies, but has no custom events (its FAQ, December 2026), so it cannot count CTA clicks |
| CTA events and a funnel, privacy-friendly | Plausible or Umami (cookieless, custom events; hosted as a paid service or self-hosted), or Vercel Web Analytics on a Pro or Enterprise plan | Cookieless is not the same as consent-free. Under the EU and UK rules, consent depends on whether the tool stores or reads anything on the visitor's device (cookies, local storage, fingerprinting), not on the word "cookie". Check what the chosen tool actually does, record the result in `docs/privacy.md`, and leave the banner out only when that check says no consent is needed; the privacy notice names the tool either way |
| Ads, remarketing, or a marketing team already on Google | Google Analytics 4 | Sets cookies: in the EU, the UK, and other places with consent rules it loads only after consent, and Google requires Consent Mode for EEA traffic in its ads features |

Default for a small business site: a cookieless tool with custom events. Choose GA4 only for a reason the user names. The user creates the account and the site; only the public site ID goes into the code or a public environment variable.

## Implementation

- One small helper, for example `track(name, props)`, wraps the provider's function. It does nothing when the provider's script is missing or blocked, so an ad blocker never breaks a button, and it logs to the console instead of sending in development.
- Load the script only on the production hostname, so previews and local runs do not count as visits. Exclude the owner's own visits with the provider's filter when it has one.
- Fire the event on the action itself (the click or the successful form submission), once. For links that leave the site (WhatsApp, a booking platform), use the provider's outbound-link support or a send method that survives navigation, so the page change does not cancel the request.
- Money and orders are counted from the database, not from analytics. Analytics shows where people drop off; the orders table says how much was sold.
- GA4 or any tool that sets cookies: no request to the provider before consent where consent is required (see `<plugin>/references/privacy.md`).

## Funnel

Three to five steps from arrival to the goal, each an event or a page view, for example:

- Landing page: `view_home` → `click_whatsapp`
- Store: `view_product` → `add_to_cart` → `start_checkout` → `purchase`
- SaaS: `view_pricing` → `start_trial` → `activate` (the first meaningful action)

A funnel that feeds a growth experiment must also meet "Instrumentation and funnel" in `<plugin>/references/growth-experiments.md`: every step verified, the same event names in every variant, and bot and internal traffic filtered.

## Verification

An event counts as done only when it was seen arriving: click the CTA on the production site (or a preview with tracking turned on for the test) and see the event in the provider's live or real-time view, or the request in the browser's network panel with a 2xx status. Record that in the Evidence column. Check also that the event fires once per action, not on page load.

## Monthly report

`operate run` adds one row to the Reports table in `docs/operations.md`: visitors, main CTA events, CTA rate (events divided by visitors), the target from the brief, and one sentence on what changed (for example "Instagram campaign from the 10th; rate up from 1.2 % to 2.0 %"). When the rate stays under target for two months, suggest one change to test (the hero copy, the CTA position, page speed) rather than a redesign, through the `growth-experiments` skill: it checks first whether the traffic can support a real A/B test and otherwise proposes a direct fix with before-and-after monitoring.

## Version notes

Last checked: 2026-12-11.

- Cloudflare Web Analytics: free, no cookies or local storage, a JavaScript beacon works without proxying the site; custom events "not yet" supported (Cloudflare analytics FAQ).
- Vercel Web Analytics: custom events with `track()` from `@vercel/analytics` 1.1.0 or later, on Pro and Enterprise plans.
- Plausible: cookie-free, open source and self-hostable (its cookieless analytics page).
- 2026-12-13, v0.29.3: the cookieless row no longer says such tools usually need no banner; the consent question is what the tool stores or reads on the device, checked per tool and recorded, and the final call belongs to the user's adviser.
- Google Consent Mode for EEA traffic: Google's consent settings help pages; rules for Google ads data changed again in June 2026, so read the current page before setting up GA4 with ads features.
