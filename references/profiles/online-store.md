# Profile: Online store (single seller)

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

A store owned by one business that sells its own products. For many sellers, use `marketplace.md`.

## Additional brief questions

1. How many products, and are there variants (size, color)?
2. Physical goods, digital goods, or both?
3. Payment gateway, shipping carriers, countries, and currency.
4. Must buyers have an account, or may they check out as guests?
5. Are vouchers or discounts needed from the start?
6. Who manages products: the owner through an admin panel, or is it enough for a developer to fill them in?

## Roles

| Role | Can do |
|---|---|
| Visitor or guest | View the catalog, cart, guest checkout (when allowed) |
| Customer | Check out, order history, saved addresses |
| Store admin | Products, stock, orders, shipping, reports |

## Pages

- Home, catalog, categories, product detail, search
- Cart, checkout, payment status
- Account: sign in, sign up, order history and detail, addresses
- Admin panel: products, categories, stock, orders, customers, sales reports
- Information: about, FAQ, shipping, returns, terms and conditions, privacy policy, contact

## Features

- **MVP**: catalog with variants and stock, cart, checkout with shipping cost and payment, order status, transactional email, admin panel.
- **Later**: vouchers, reviews, wishlist, recommendations, loyalty program, multiple languages or currencies.

## Core data model

`PRODUCT`, `PRODUCT_VARIANT` (SKU, price, stock), `PRODUCT_IMAGE`, `CATEGORY`, `CUSTOMER`, `ADDRESS`, `CART_ITEM`, `ORDER`, `ORDER_ITEM` (copy of price and name), `PAYMENT`, `SHIPMENT`, `ORDER_STATUS_HISTORY`, optional `VOUCHER`.

## Order status flow

`awaiting_payment` → `paid` → `processing` → `shipped` → `completed`, with `expired`, `cancelled`, and `refunded` branches.

## Common integrations

| Need | Example services | Notes |
|---|---|---|
| Payments | Xendit (local), Stripe (international), or others | Follow `<plugin>/references/integrations/payments.md`; the paid status comes only from webhooks |
| Shipping cost | RajaOngkir, Biteship, or flat rate | Calculated on the server |
| Email | A transactional email service | Sent through a queue (`<plugin>/references/integrations/email.md`) |
| Images | Object storage | Not on the server's disk |

Alternative without building your own backend: a headless or hosted e-commerce platform (for example Shopify). Mention this option to the user when the team does not want to manage servers and payments.

## Characteristic UI components

ProductCard, Price, VariantPicker, QuantityStepper, CartDrawer, AddressForm, OrderStatusBadge, Pagination, EmptyState.

## Security and compliance

- Prices and totals are recalculated on the server.
- Webhooks are verified and idempotent.
- Stock is reduced with a conditional update inside a transaction.
- Privacy, returns, and terms and conditions policies are available.

## SEO and performance

`Product` and `Offer` structured data, canonical for variants, a product sitemap, optimized product images.

## Additional review checklist

- [ ] Guest checkout and account checkout both succeed (when both are allowed).
- [ ] The total cannot be manipulated from the client.
- [ ] Stock cannot go negative.
- [ ] The order confirmation email is sent.
- [ ] A scheduled reconciliation with the payment provider exists (`<plugin>/references/integrations/reconciliation.md`).
- [ ] The `## Threats and abuse` table covers card testing, price tampering, promo abuse, and refunds (`<plugin>/references/threat-model.md`).

## Common mistakes

- Orders marked as paid from the redirect page.
- Order prices following the latest product price instead of the price at purchase.

## Suitable stacks

Recommended: Next.js + Supabase. Alternatives: Laravel, Django, or a hosted e-commerce platform. Not suitable: static HTML.
