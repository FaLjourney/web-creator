# Profile: Services and requests marketplace (two-sided)

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

A marketplace that connects **service providers** with **service seekers**, where what is traded is work or a service, not products with stock. Examples are freelancing, private tutoring, home services, personal shopping services, hiring experts, or consulting.

This profile is a variant of `marketplace.md`. Parts not covered here (general security, SEO, notifications, common mistakes) follow `marketplace.md`. Every example below is only an illustration; adapt terms and flows to the user's answers in the brief.

## Additional brief questions

1. Who starts a transaction: providers publish **offers or listings** and seekers book them, seekers post **requests** and providers bid, or both?
2. How is the price set: fixed per service, per hour or per unit, negotiated, or a service fee plus other costs (for example the price of goods bought on the seeker's behalf)?
3. When does the seeker pay: in full up front, a deposit, per stage (milestone), or after the work is done?
4. Do funds need to be held until the work is accepted?
5. How is the work delivered: online (files, video sessions), on site, or goods shipped?
6. Provider verification: open, identity, certificates or portfolio, or other proof?
7. Are transactions across cities or across countries (currency, tax, import rules)?

## Roles

| Role | Can do |
|---|---|
| Visitor | View listings, public requests, provider profiles |
| Service seeker | Post requests, book listings, choose offers, pay, chat, receive results, reviews, complaints |
| Service provider | Verification, create listings or availability, bid on requests, do and deliver the work, withdraw funds, reviews |
| Admin | Provider verification, moderation, categories, prohibited services, disputes, refunds, fund disbursement, reports |

One account may be both a seeker and a provider; the provider role becomes active once the verification requirements are met.

## Two main flows

**Listing flow** (the provider starts): the provider creates a listing with a description, price or pricing method, area or availability, then a seeker books and pays.

**Request flow** (the seeker starts): the seeker posts a request with needs, budget, and deadline; several providers send offers; the seeker chooses one offer and pays.

Both flows meet in the same **order** after payment.

## Pages

### Public

- Home: how it works, categories, featured providers
- Listing list with filters (category, location, price, rating, availability) and listing detail
- Public request list (without personal data) and request detail
- Provider profile: verification, rating, completed orders, portfolio, reviews
- How it works for seekers and providers, fees, FAQ, terms and conditions, privacy policy, refund and dispute policy, contact
- Sign in, sign up, forgot password

### Seeker area

- My requests and incoming offers
- My orders: status, delivered work, approving price or scope changes, confirming receipt, complaints
- Chat, notifications, reviews

### Provider area

- Verification
- My listings or availability
- Find requests and send offers
- Incoming orders: accept, update progress, deliver results, propose a price change
- Balance, history, withdraw funds

### Admin

- Verification queue, moderation of listings and requests, user reports
- Categories and the list of prohibited services
- Disputes, refunds, fund disbursement, platform fees, reports

## Features

- **MVP**: sign up and sign in, profiles, provider verification (manual by the admin), listings and/or requests with offers as the brief says, orders with payment held until completion (when chosen), work delivery and confirmation of receipt, two-way reviews, simple chat per order, disputes handled by the admin, disbursement processed by the admin.
- **Later**: real-time chat, an availability calendar, milestones, automatic disbursement, WhatsApp or push notifications, multiple currencies, a mobile app.

## Core data model

```mermaid
erDiagram
  USER ||--o| PROVIDER_PROFILE : can_become
  PROVIDER_PROFILE ||--o{ VERIFICATION : submits
  PROVIDER_PROFILE ||--o{ LISTING : creates
  USER ||--o{ SERVICE_REQUEST : creates
  SERVICE_REQUEST ||--o{ OFFER : receives
  PROVIDER_PROFILE ||--o{ OFFER : sends
  LISTING ||--o{ ORDER : booked_as
  OFFER ||--o| ORDER : becomes
  USER ||--o{ ORDER : places
  ORDER ||--o{ ORDER_CHANGE : changed_by
  ORDER ||--o{ DELIVERABLE : delivered_as
  ORDER ||--o{ PAYMENT : paid_by
  ORDER ||--o{ ORDER_STATUS_HISTORY : records
  ORDER ||--o{ MESSAGE : discussed_in
  ORDER ||--o{ REVIEW : reviewed_in
  ORDER ||--o{ DISPUTE : disputed_in
  PROVIDER_PROFILE ||--o{ LEDGER_ENTRY : balance
  PROVIDER_PROFILE ||--o{ PAYOUT : withdraws
```

Data model rules:

- The order stores a copy of the price, scope, and platform fee at the time of agreement. Later changes are recorded in `ORDER_CHANGE` (old value, new value, evidence, approval status) and never overwrite the original data.
- `REVIEW` is two-way, each side once per order.
- Verification documents are stored in private storage, accessible only to admins, and deleted according to the retention policy.
- When currencies differ: store the original currency, the exchange rate, the rate timestamp, and the converted amount on the order. The rate is never recalculated after payment.

## Order status flow (general)

```mermaid
stateDiagram-v2
  [*] --> awaiting_payment
  awaiting_payment --> paid: payment webhook
  awaiting_payment --> expired
  paid --> cancelled_refunded: cancelled before work starts
  paid --> in_progress: provider starts
  in_progress --> awaiting_change_approval: price or scope changes
  awaiting_change_approval --> in_progress: seeker approves
  awaiting_change_approval --> cancelled_refunded: seeker declines
  in_progress --> delivered: work delivered
  delivered --> accepted: seeker confirms or automatically after N days
  delivered --> disputed
  accepted --> completed: complaint period ends
  disputed --> cancelled_refunded
  disputed --> completed
  completed --> [*]
```

Adapt the names and number of statuses to the flow in the brief. For example, services that involve shipping goods add a `shipped` status with a tracking number, and scheduled services add `scheduled`.

## Payments and held funds

- The user chooses the payment providers in the brief; design following `<plugin>/references/integrations/payments.md`.
- When funds are held until the work is accepted: the payment goes into the platform's account or the payment provider's marketplace feature, then is disbursed to the service provider after the order completes. Balances are recorded in a ledger.
- **Always remind the user**: holding other people's funds may be an activity regulated by payment regulators in the country of operation. Before production, the user needs to ask their payment provider for the right product and check the licensing.
- Price changes after the order is created apply only after there is evidence and the seeker's approval, and are then charged or refunded as a separate transaction.

## Trust and safety

- Providers must meet the verification requirements before they can accept orders. Show the verification badge, rating, completed orders, and response time.
- Chat per order and per request. Before payment, mask phone numbers, emails, and bank account numbers in messages so transactions do not move off the platform. This is a very common problem in service marketplaces.
- Check for prohibited services when listings, requests, and offers are created, using category and keyword lists managed by the admin.
- Disputes: both sides upload evidence (work delivered, photos, chat content), and the admin decides on a full refund, a partial refund, or disbursement.
- Rate limits for creating requests, offers, and chat messages.

## When transactions cross borders

- Ask for the buyer's and provider's currencies; take exchange rates from one source through a scheduled job and show when they were last updated. State in the terms and conditions who bears exchange rate differences.
- When the service involves goods crossing a border, import duties, taxes, and prohibited goods differ per country and change often. Never write numbers or rules from memory; ask the user to verify them with the official authorities, store them as content the admin can edit, and show them as estimates with a disclaimer.

## Characteristic UI components

ListingCard, RequestCard, OfferCard, OfferCompare, ProviderBadge (verification, rating, completed orders), PriceBreakdown (service price, other costs, platform fee), ChangeRequestDialog, DeliverableUpload, OrderTimeline, ChatThread, DisputeForm, VerificationUploadForm, AvailabilityCalendar (when scheduled).

## SEO and performance

- Listing pages, provider profiles, and category or location pages are rendered on the server with unique titles and descriptions.
- Public requests show no personal data; completed requests get `noindex`.
- Seeker, provider, and admin areas get `noindex`.

## Additional review checklist

- [ ] Providers who do not meet the verification requirements cannot bid or accept orders.
- [ ] Funds do not enter the provider's balance before the order completes (when funds are held).
- [ ] Price or scope changes apply only after the seeker approves.
- [ ] Personal contacts in chat before payment are masked.
- [ ] Verification documents can be opened only by admins.
- [ ] Seeker A cannot see seeker B's orders or chats; provider A cannot see provider B's orders.
- [ ] The seeder contains at least 2 providers (one verified, one not), several listings or requests, and orders in various statuses.

## Common mistakes

- Forcing the online store model (stock, cart) onto services, leaving no place for offers, price changes, and work delivery.
- Disbursing funds before the seeker has accepted the work.
- No provider verification.
- Allowing contact exchange before payment.

## Suitable stacks

Same as `marketplace.md`: needs a backend, a relational database, private storage, scheduled jobs, and (for later stages) real-time features for chat. The final choice follows the user's answers in the brief.
