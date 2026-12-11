# Threat model and anti-abuse

Used by `architecture`, `audit-backend`, and `backend-auditor` for sites at depth `full`: anything with accounts, money, bookings or tickets, or content that users post. A configuration audit asks "is sign-in set up correctly?". A threat model asks "how would someone get money, data, or free goods out of this flow, or stop others from using it?", and makes sure each likely answer has a control and a test.

## How to write it

Add a `## Threats and abuse` section to `docs/architecture.md`. Keep it to the flows that matter; ten good rows beat fifty generic ones.

1. **What is worth taking or breaking**: money (payments, refunds, payouts, balances, promo codes), accounts (especially admin and seller accounts), personal data, limited stock or slots, the owner's costs (email, SMS, AI calls, storage), and the site's reputation (spam, fake reviews).
2. **Who might try**: an anonymous visitor, a bot, a signed-in customer, a seller or instructor, a former staff member, a customer and seller working together.
3. **For each core flow** in the build plan, ask the questions in the catalog below and write the likely ones as rows:

~~~markdown
## Threats and abuse
| Flow | Abuse | Likelihood | Impact | Control | Test |
|---|---|---|---|---|---|
| Sign-in | Credential stuffing from leaked password lists | High | Account takeover | Limit per IP and per account, generic error text, MFA for admins | 21st attempt in a minute answers 429 |
| Checkout | Card testing with many small payments | Medium | Fees, provider account at risk | Rate limit checkout per IP and session, provider fraud rules on | 6th failed payment in 10 minutes is refused |
| Payout | Attacker changes the seller's bank account | Low | Payout stolen | Re-authenticate to change, email the old address, hold payouts 72 hours after a change | Payout after a fresh bank change is held |
~~~

Likelihood and impact are `Low`, `Medium`, or `High`. Every `High` impact row needs a control in the build plan and a test in its Done when column. An accepted risk goes to `docs/decisions.md` with the reason.

## Catalog of common abuse

The names follow the OWASP Automated Threats to Web Applications list where one fits. Use the ones that match the profile; skip the rest.

### Accounts

- Credential stuffing and password guessing: rate limits per IP and per account, the same error for "wrong password" and "no such account", breached-password checks when the auth provider offers them, MFA for admin, seller, and staff accounts.
- Takeover through password reset or email change: single-use, short-lived tokens; re-authentication before changing email, password, or payout details; a notice to the old address.
- Fake account creation for promos, referrals, free trials, or reviews: email verification, one promo per verified payment method or phone, delayed referral rewards, limits per IP range.

### Money

- Card testing (many small payments with stolen cards): rate limits on checkout and payment creation, the provider's fraud tools turned on, sign-in or a challenge after repeated failures.
- Price or quantity tampering: the server computes every price, discount, shipping cost, and total; the client's numbers are ignored.
- Refund abuse: refunds only through the site's own flow, never more than was paid, one refund path per payment, and digital goods revoked on refund.
- Chargebacks after delivery: keep delivery evidence (tracking, download or access logs) with the order.
- Payout abuse in marketplaces: hold new sellers' payouts until the first orders are delivered, hold payouts after a bank account change, and pay only from the ledger balance.
- Collusion between buyer and seller (fake orders to farm reviews, move stolen money, or earn incentives): limits on new accounts, review only after a delivered order, and flags for repeated pairs.

### Stock, slots, and tickets

- Denial of inventory (holding slots or stock without paying): holds expire, a limit on open holds per customer or IP.
- Scalping (bots buying limited tickets or stock): limits per person and per payment method, a queue for big releases.

### Content and messages

- Spam in forms, reviews, comments, and messages: rate limits, a bot check on public forms, link limits for new accounts, a report button and a moderation queue.
- Steering buyers off the platform (sharing phone numbers to avoid fees): decide the rule with the owner; detection is optional.
- Harmful uploads: type and size checks, private buckets by default, SVG and HTML uploads rejected unless sanitized (see `integrations/file-storage.md`).

### Data

- Enumeration and scraping by changing IDs in URLs: random public IDs, and the permission check on every request (the main `audit-backend` check).
- Mass export by a signed-in user: pagination limits and rate limits on list endpoints.

### Costs

- SMS pumping (bots requesting one-time codes to expensive numbers): per-number and per-IP limits, only the countries the site serves, and email codes where possible.
- Expensive endpoints (AI calls, PDF generation, image processing, search): limits per user and per IP, a budget alert at the provider.

### Insiders

- Staff misuse: least privilege by role, an audit log of admin actions on money and personal data, and access removed the day someone leaves.

## Tests

Each control in the table gets one test from its Test column, run against the real database or a local server: rate limits with a fake clock or a light load test (`load-testing.md`), permission checks with two test accounts, holds and payout delays with an injected time source. A control without a test is written as "not tested" in the audit.

## Version notes

Written on 2026-12-11. This is a review method and a catalog, not a tested tool; its controls are checked in each project by the tests above and by `audit-backend`. The OWASP list is cited by name only; check its current version for definitions.
