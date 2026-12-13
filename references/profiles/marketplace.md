# Profile: Marketplace (multi-vendor)

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

A platform where many sellers sell to many buyers, and the platform owner earns a commission or fee.

## Variants

This profile is written for a **goods** marketplace (physical or digital). Choose the variant from the user's answers:

| Variant | What changes |
|---|---|
| Physical goods | This profile as it is |
| Digital products | No shipping cost or tracking numbers; stock can be unlimited; delivery is a secure download link or license (signed URLs, download limits) |
| Services, requests, and offers (two-sided) | Use `marketplace-services.md` |
| Listings or directory without transactions | Use this profile without cart, checkout, and payouts; add contact or an interest form |
| Mixed | Combine the relevant parts and record it in the brief |

Every term, flow, and service provider in this profile is a starting point. Adapt them to the user's answers in the brief.

## Additional brief questions

Ask what is not yet answered, ordered from the most decisive:

1. Is the platform selling physical goods, digital products, or services? This decides shipping, stock, and the order flow.
2. Revenue model: commission per transaction, seller subscription, listing fee, or ads?
3. Flow of funds: does the buyer's money go to the platform first and then get paid out to sellers (payout), or is it split directly by the payment gateway (split payment)?
4. Payment gateway and shipping carriers used, countries of operation, and currency.
5. Seller registration: open, needs admin approval, or needs identity verification (KYC)?
6. May one checkout contain products from several sellers?
7. Expected starting scale: number of sellers, products, and orders per day.

## Roles

| Role | Can do |
|---|---|
| Visitor | Browse the catalog, search, view stores |
| Buyer | Cart, checkout, pay, track orders, reviews, complaints |
| Seller | Manage the store, products, stock, process orders, view balance, withdraw funds |
| Platform admin | Moderate sellers and products, categories, commissions, disputes, refunds, reports |
| Optional | Store staff (limited access to one store), platform customer service |

Every action is checked on the server against role **and** data ownership. Seller A must never see or change seller B's products, orders, or balance.

## Pages

### Public

- Home: categories, featured products, promotions
- Catalog and search results with filters (category, price, location, rating) and sorting
- Product detail: gallery, variants, price, stock, seller info, reviews, similar products
- Seller store pages and category pages
- Cart, grouped by seller
- Checkout: address, shipping cost per seller, payment method, summary
- Payment status and thank-you page
- Sign in, sign up, forgot password, email verification
- Information: about, how to shop, how to sell, FAQ, terms and conditions (buyers and sellers), privacy policy, returns policy, contact

### Buyer account

- Order list and order detail: status, tracking number, confirm receipt, file a complaint
- Addresses, wishlist, my reviews, notifications, profile

### Seller dashboard

- Summary: new orders, sales, balance
- Products: add, edit, variants, stock, photos, active or draft status
- Orders: accept or reject, enter tracking number, change status
- Balance, transaction history, withdraw funds
- Store settings: profile, shipping origin address, bank account, opening hours
- Reviews and complaints

### Admin

- Sellers: approve, suspend, verify
- Products: moderation, violation reports
- Categories and product attributes
- Orders, disputes, refunds
- Commissions, fees, payouts
- Users, banners or promotions, financial reports

## Features

- **MVP**: sign up and sign in with roles, seller onboarding, product management with variants and stock, catalog with basic search and filters, multi-seller cart, checkout with shipping cost and payment, per-seller orders with statuses, seller balance and payouts (manual by the admin at first), reviews after an order completes, transactional email, admin moderation.
- **Later**: buyer and seller chat, platform and store vouchers, flash sales, full-text search with facets, recommendations, automatic payouts, product ads, multiple warehouses, WhatsApp or push notifications, tax reports, an API for mobile apps.

Do not build later features before the flow from checkout to payout is stable and has passed review.

## Core data model

```mermaid
erDiagram
  USER ||--o{ ADDRESS : has
  USER ||--o| STORE : owns
  STORE ||--o{ PRODUCT : sells
  CATEGORY ||--o{ PRODUCT : groups
  PRODUCT ||--o{ PRODUCT_VARIANT : has
  PRODUCT ||--o{ PRODUCT_IMAGE : has
  USER ||--o{ CART_ITEM : saves
  PRODUCT_VARIANT ||--o{ CART_ITEM : chosen_in
  USER ||--o{ CHECKOUT : creates
  CHECKOUT ||--|| PAYMENT : paid_through
  CHECKOUT ||--o{ ORDER : split_per_store
  STORE ||--o{ ORDER : receives
  ORDER ||--o{ ORDER_ITEM : contains
  ORDER ||--o| SHIPMENT : shipped_through
  ORDER ||--o{ ORDER_STATUS_HISTORY : records
  ORDER_ITEM ||--o| REVIEW : reviewed_in
  ORDER ||--o{ DISPUTE : disputed_in
  STORE ||--o{ LEDGER_ENTRY : balance
  STORE ||--o{ PAYOUT : withdraws
```

Data model rules:

- One buyer checkout becomes one `CHECKOUT` and one `PAYMENT`, split into several `ORDER`s (one per store). Status and shipping are managed per `ORDER`.
- Store money as an integer in the smallest unit (whole rupiah, cents for USD) or as a decimal type. Never use a float.
- `ORDER_ITEM` stores a copy of the name, variant, price, and weight at purchase time. Never read the price from the product after the order is created.
- The seller balance is calculated from `LEDGER_ENTRY` (credit and debit records that are never changed or deleted), not from a single number column that is updated directly.
- Products that have been ordered are soft deleted, never deleted permanently.
- Index the columns used for filters and relations: `store_id`, `category_id`, `status`, price, `created_at`.

## Order status flow

```mermaid
stateDiagram-v2
  [*] --> awaiting_payment
  awaiting_payment --> paid: gateway webhook
  awaiting_payment --> expired: time limit reached
  paid --> processing: seller accepts
  paid --> rejected: seller rejects
  rejected --> refunded
  processing --> shipped: tracking number entered
  shipped --> received: buyer confirms
  shipped --> received: automatically after N days
  received --> completed: complaint period ends
  shipped --> complaint
  received --> complaint
  complaint --> refunded
  complaint --> completed
  completed --> [*]
```

- Every status change goes through one place (a service or state machine) that rejects invalid transitions and records the history.
- Seller funds enter the withdrawable balance only after the order is `completed`.
- Expiry and automatic confirmation are run by a scheduler or scheduled job, not when a page is opened.

## Payments

- Use the gateway's payment page or SDK. Never store card data.
- Prices, shipping cost, discounts, commission, and totals are recalculated on the server at checkout. Never trust numbers from the client.
- Gateway notifications or webhooks are required: verify the signature, be idempotent (the same event is processed once), change the status inside a database transaction, reply quickly, then do heavy work in a queue.
- Never mark an order as paid from the redirect page after payment. The paid status comes only from a webhook or from checking the status with the gateway API.
- Build every integration in sandbox mode. Switching to production keys happens only at deploy time and with the user's approval.
- Design a swappable payment layer following `<plugin>/references/integrations/payments.md`: one interface, one adapter per provider, standard events, and an events table for idempotency. The user chooses the providers in the brief; when the user has no preference, example recommendations are Xendit for Indonesian buyers and Stripe for international buyers. Other providers only need a new adapter.
- Two flow-of-funds models:
  - **The platform holds funds, then pays out**: the simplest for an MVP, but it needs a ledger, a holding period, and a payout process (manual first, automatic through a payout API later). Remind the user to check the legal rules in their country about holding other people's funds.
  - **Split payment at the provider**: the provider splits funds to sellers, that is xenPlatform (sub-accounts and split rules) at Xendit or Connect at Stripe. The platform does not need to hold funds, but sellers must onboard to every provider used.
- MVP recommendation: one provider only (the one the user chose) through the interface above; a second provider is added once the need is real.

## Stock and concurrency

- Reduce or reserve stock when the checkout is created, inside a transaction, using a conditional update (`... SET stock = stock - :qty WHERE id = :id AND stock >= :qty`) or a row lock.
- Release the reservation when the payment expires or the order is rejected.
- Prevent double checkouts (double clicks, network retries) with an idempotency key.

## Shipping

- Shipping cost is calculated per store, from the store's origin address to the buyer's address, based on total weight.
- For the MVP, flat or manual shipping cost is fine. For automatic rates, use a carrier aggregator; examples in Indonesia: RajaOngkir and Biteship.
- Digital products or services skip shipping, replaced by file delivery, access, or a service schedule.

## Search

For the MVP, database queries with indexes and filters are enough. Move to a search engine such as Meilisearch, Typesense, or OpenSearch once there are tens of thousands of products or typo tolerance and facets are needed.

## Images and files

Store them in S3-compatible object storage (for example AWS S3 or Cloudflare R2), not on the application server's disk. Create thumbnails, limit file size and type, and rename files with random names.

## Notifications

Minimum transactional email: account verification, order created, payment received, new order for the seller, order shipped, complaint, and payout. Send through a queue, following `<plugin>/references/integrations/email.md`.

## Characteristic UI components

ProductCard, Price (with a struck-through price), Rating, QuantityStepper, VariantPicker, StoreBadge, OrderStatusBadge, OrderTimeline, CartGroup (per store), AddressForm, FilterSidebar and FilterSheet for mobile, Pagination, EmptyState, DataTable for dashboards, StatCard.

## Security and compliance

- Check ownership on every endpoint to prevent IDOR, especially orders, products, addresses, and payouts.
- Rate limits for sign-in, sign-up, forgot password, checkout, and search.
- Sanitize product descriptions when rich text is allowed.
- An audit log for admin actions and changes to seller bank accounts. Ask for re-confirmation (password or OTP) when a bank account is changed.
- Privacy policy and personal data protection according to the country of operation (Indonesia: the Personal Data Protection Law, UU PDP, and its implementing regulation from 16 January 2027), with `docs/privacy.md` written from `<plugin>/references/privacy.md`. Separate terms and conditions for buyers and sellers.
- Ask the user about invoice and tax needs; never assume them.

## SEO and performance

- Product, category, and store pages are rendered on the server or statically, with unique titles and descriptions and `Product`, `Offer`, and `AggregateRating` structured data.
- Filter result pages with parameter combinations: `noindex` or canonical to the category page.
- Split the sitemap (products, categories, stores) when there are many entries.
- Product grids use responsive images and lazy loading. Pagination uses crawlable URLs.

## Additional review checklist

- [ ] Seller A cannot see or change seller B's data (test with two accounts).
- [ ] The checkout total cannot be manipulated from the client.
- [ ] The payment webhook verifies the signature and is safe when the same event is sent twice.
- [ ] Stock does not go negative when two buyers buy the last item at the same time.
- [ ] Expired orders release their stock.
- [ ] The seller balance equals completed orders minus commission and payouts.
- [ ] A scheduled reconciliation compares the provider's transactions, payments, and the ledger (`<plugin>/references/integrations/reconciliation.md`), and its last report was looked at.
- [ ] The `## Threats and abuse` table covers card testing, refund abuse, payout detail changes, fake orders between a buyer and a seller, and new-seller payout holds (`<plugin>/references/threat-model.md`), each with a passing test.
- [ ] Transactional emails are sent through a queue.
- [ ] Product page structured data is valid.
- [ ] The seeder provides at least 2 sellers, 20 products, and orders in various statuses.

## Common mistakes

- One order table for multi-seller checkout, so shipping statuses get mixed up.
- The seller balance stored as one number that is updated, so differences cannot be traced.
- Orders marked as paid from the redirect page.
- Chat, vouchers, and recommendations built before checkout is stable.
- Product photos stored on the server disk and lost on redeploy.

## Suitable stacks

Needs a backend, a relational database (PostgreSQL or MySQL), queues, scheduled jobs, and object storage. The final choice follows the user's answers in the brief. When the user has no preference, the recommendation is Next.js + Supabase (RLS for data ownership, PostgreSQL functions for checkout and the ledger, Cron and Queues for jobs). Equally strong alternatives: Laravel or Django. A Rust service suits heavy parts such as search or image processing. Not suitable: static HTML or Astro without a backend.
