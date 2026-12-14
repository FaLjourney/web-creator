# Payment layer

The goal is that payment providers can be swapped or used side by side, for example Xendit for local Indonesian payments and Stripe for international payments, without changing the checkout, order, and balance logic.

Always check the provider's latest documentation before writing code. API names, versions, and payment features change often.

## Questions for the user

1. Main and additional providers? The providers follow the user's choice. When the user has no preference, example recommendations: Xendit for Indonesian buyers, Stripe for international buyers.
2. Currencies and buyer countries.
3. Marketplaces only: are funds split by the provider (split), or held by the platform and then paid out to sellers (payout)?
4. Are recurring payments (subscriptions) needed?

## Design

### Provider interface

Create one `payments/` module in the server logic location from `docs/stack.md`. Every provider has an adapter with the same functions:

| Function | Job |
|---|---|
| `createPayment(checkout)` | Creates a session or payment page with an idempotency key, returns the payment URL and the transaction ID at the provider. The amount goes in as stored in the database; the adapter converts it |
| `getPaymentStatus(providerPaymentId)` | Checks the status, amount, and currency directly with the provider's API, as a fallback when a webhook is late; the caller compares amount and currency with the order |
| `verifyWebhook(request)` | Makes sure a webhook really comes from the provider |
| `parseWebhook(request)` | Turns the provider's payload into a standard event, with the amount converted back to the stored format and the currency in upper case |
| `refund(payment, amount, idempotencyKey)` | Full or partial refund with an idempotency key, the amount as stored in the database; returns the refund's ID, status, and amount in the stored format |
| `onboardSeller`, `createPayout` | Marketplaces only, depending on the flow-of-funds model |

Standard events used by the order logic: `payment.succeeded`, `payment.failed`, `payment.expired`, `refund.succeeded`, `payout.succeeded`, `payout.failed`. Every payment and refund event carries the provider's ID, the amount in the stored format, and the currency. Order logic never reads a provider's raw payload.

**One unit in, one unit out.** Every amount that crosses the interface, in either direction, is in the format the database stores (see the currency note). Only the adapter knows the provider's smallest unit. Converting before the call as well as inside the adapter sends 100 times the price.

Example interface shape in TypeScript (translate it into the project's stack language):

```ts
type Provider = 'xendit' | 'stripe'

interface PaymentProvider {
  name: Provider
  createPayment(input: {
    checkoutId: string
    idempotencyKey: string // the payments row's ID, stored before the call; a retry reuses it
    amount: number        // as stored in the database; the adapter converts it to the provider's unit
    currency: string      // ISO 4217, for example 'IDR' or 'USD'
    customer: { email: string; name?: string }
    successUrl: string
    failureUrl: string
  }): Promise<{ providerPaymentId: string; paymentUrl: string }>
  getPaymentStatus(providerPaymentId: string): Promise<{
    status: 'pending' | 'succeeded' | 'failed' | 'expired'
    amount: number        // as the provider charged it, converted back to the stored format
    currency: string
  }>
  verifyWebhook(rawBody: string, headers: Headers): Promise<boolean>
  parseWebhook(rawBody: string): StandardEvent
  refund(input: {
    providerPaymentId: string
    amount?: number       // as stored in the database, omitted for a full refund; the adapter converts it
    idempotencyKey: string // stable per refund request, stored before the call, for example the refunds row ID
  }): Promise<{ providerRefundId: string; status: 'pending' | 'succeeded' | 'failed'; amount: number; currency: string }> // amount converted back to the stored format
}
```

### Idempotency: one payment and one refund per request

A network error after the request was sent does not mean the provider did nothing. Retrying `createPayment` without a key can open two payment sessions for one order, and retrying `refund` can return the money twice.

- Store the request first (a `payments` or `refunds` row with its idempotency key and status `requested`), then call the provider with that key, then store the provider's ID. A retry reuses the same key, never a new one. The row's own ID is the safest key, because it exists before the call and does not change. A key built from a counter, such as `pay_${checkoutId}_${attempt}`, gives a retry a new key whenever the counter moves between the two tries, and the provider then opens a second payment. A new payment after a failed or expired one is a new row with a new key.
- **Stripe**: send the key in the `Idempotency-Key` header (the official SDKs take it as an option, for example `{ idempotencyKey }` in Node.js). Stripe returns the first result for a repeated key; keys can be removed after 24 hours, so a retry after that first looks the object up.
- **Xendit**: the payment request and refund pages read on 2026-12-13 name no idempotency header for those calls, so send a unique `reference_id` (the order or refund row ID) and, before any retry, look the payment or refund up by that reference; retry only when it does not exist. Check the current documentation of the API you use, because some Xendit APIs take an idempotency header.
- A refund is final only when the provider reports it as succeeded (`refund.succeeded` from a verified webhook, or the status returned by `refund`); store `pending` until then.
- An order is marked paid only when the status is `succeeded` and the amount and currency equal the order's, whichever way the status arrived: a `payment.succeeded` event from a verified webhook or `getPaymentStatus` as the fallback. A difference is a finding for reconciliation, not a paid order. A valid signature proves who sent the event, not that the buyer paid the full price.

### Choosing the provider

One `pickProvider(checkout)` function decides the provider, for example from the currency or the buyer's country: IDR goes to Xendit, other currencies to Stripe. The rule lives in configuration, not rewritten in many places. Buyers do not need to know the provider's name; what they see is the payment method.

### Data

- `payments`: `id`, `checkout_id`, `provider`, `provider_payment_id` (unique per provider), `idempotency_key` (unique), `amount`, `currency`, `status`, `paid_at`, `created_at`.
- `refunds`: `id`, `payment_id`, `provider_refund_id` (unique per provider), `idempotency_key` (unique), `amount`, `currency`, `status`, `requested_by`, `created_at`.
- `payment_events`: `provider`, `provider_event_id`, `type`, `payload`, `received_at`, `processed_at`, with a unique constraint on (`provider`, `provider_event_id`) for idempotency.
- Marketplaces with split: `seller_payment_accounts` with `store_id`, `provider`, `provider_account_id` (a Xendit sub-account ID or a Stripe connected account ID), `status`.

Currency note: each provider has its own rule for the smallest unit. Store amounts in the database in one consistent format, then convert inside the adapter according to the provider's documentation. Rupiah is the usual trap: stored as whole rupiah (factor 1, as in `migration-mapping.md`), Stripe still wants IDR as a two-decimal currency, so the Stripe adapter multiplies by 100 (Rp 150.000 is sent as 15000000), while Xendit takes whole rupiah. Convert back the same way when reading amounts from the provider.

### Webhooks

- One endpoint per provider, for example `/api/webhooks/xendit` and `/api/webhooks/stripe`.
- Order: verify, store the event (ignore it and reply success if the event was already received), process inside a database transaction, reply success quickly. Heavy work (email, syncing) goes to a queue.
- Ignore backward transitions, for example a failure event arriving after the payment already succeeded.
- Before `payment.succeeded` marks an order paid, compare the event's amount and currency with the order's, as in "Idempotency" above. A mismatch leaves the order unpaid, is stored with the event, and is reported for reconciliation. The provider's payload has the fields for it (Stripe's Checkout Session: `amount_total` and `currency`, in lower case; Xendit's `payment.capture` and `payment_session.completed`: `currency` and the amount, in whole rupiah for IDR). When prices can be shown in the buyer's currency (for example Stripe's Adaptive Pricing), check which fields hold the currency the order was priced in before comparing.
- **Xendit**: compare the `x-callback-token` header with the webhook verification token from the Xendit dashboard (stored in an environment variable), using a constant-time comparison.
- **Stripe**: verify the `Stripe-Signature` header with the verification function in the official SDK (for example `stripe.webhooks.constructEvent`), using the raw request body and the endpoint's signing secret. Do not parse JSON before verifying.

## Example provider: Xendit

- Official SDKs exist for several languages (including Node.js, PHP, Go) as well as a REST API.
- Xendit has several APIs for accepting payments (including Payment Sessions, Payment Request, and Invoice). Check the latest documentation for the current recommendation. For beginners, a payment page hosted by Xendit is the simplest and safest.
- **Marketplace (xenPlatform)**: every seller becomes a sub-account. Transactions are created on behalf of the sub-account with the `for-user-id` header, and the platform commission is deducted automatically with a split rule (create it with `POST /split_rules`, then send its ID in the `with-split-rule` header). xenPlatform must be enabled on the Xendit account.
- Payments to sellers' or other parties' bank accounts go through Xendit's payout API.
- Development uses test-mode API keys and the payment simulation feature in the dashboard.

## Example provider: Stripe

- Use the Checkout Sessions API for every case: a payment page hosted by Stripe is the simplest, and when the payment form must be on the site, use Checkout Sessions with `ui_mode: "elements"` and the Payment Element. Stripe's comparison page (checked 2026-12-11) recommends Checkout Sessions over Payment Intents for most integrations, because Payment Intents need much more code for tax, discounts, and currency conversion. Use Payment Intents only when the user explicitly asks for them.
- **Marketplace (Stripe Connect)**: sellers become connected accounts. Choose the charge type that fits the flow of funds (destination charges, or separate charges and transfers) and take the commission with an application fee.
- **Availability**: before designing, check on Stripe's site whether a Stripe account can be opened for a business in your country and whether Connect supports your sellers' countries. If not, consider international card payments through Xendit or another provider.
- Test webhooks locally with the Stripe CLI: `stripe listen --forward-to localhost:<port>/api/webhooks/stripe`.

## Other providers

For other providers (for example Midtrans, DOKU, PayPal, or providers in other countries), read the official documentation, then write an adapter with the same interface: how to create a payment, how to verify webhooks, marketplace or split features, refunds, and payouts.

## Marketplaces with two providers

Sellers must be registered with every provider used to split funds to them. Options:

1. **The platform holds the funds**: both providers pay into the platform's account, seller balances are recorded in a ledger, and payouts go through one provider. The simplest for an MVP, but remind the user to check the legal rules about holding other people's funds.
2. **Split per provider**: sellers must onboard to the main provider's marketplace feature (for example xenPlatform at Xendit); onboarding to the second provider (for example Stripe Connect) only for sellers who need it. Stores without an account at the second provider do not offer that provider's payment methods.

Recommendation: the MVP uses one provider (the one the user chose) with the interface above. Add a second provider once the need is real; because the interface is the same, the order logic does not change. Whatever the providers, the ledger stays the source of truth for seller balances.

## Tests

- Test every adapter with sample payloads from the provider's documentation.
- Webhooks with a wrong signature or token are rejected.
- The same event sent twice is processed only once.
- `createPayment` and `refund` retried with the same key after a simulated timeout create one payment and one refund.
- A `payment.succeeded` webhook or a `getPaymentStatus` result with an amount or currency that differs from the order does not mark it paid.
- An IDR order of Rp 150.000 reaches Stripe as 15000000 and Xendit as 150000, and a partial refund of Rp 50.000 is stored as 50000 and sent the same way: one test per adapter for the conversion in both directions.
- Events arriving in the wrong order do not corrupt the status.
- End-to-end tests in each provider's sandbox before deploying.

## Review checklist

- [ ] Order logic uses only standard events and never reads provider payloads directly.
- [ ] The total is recalculated on the server before `createPayment`.
- [ ] The paid status comes only from a verified webhook or `getPaymentStatus`, and both compare amount and currency with the order before marking it paid.
- [ ] Amounts cross the interface in the stored format only, for payments and refunds; only the adapter converts to the provider's unit.
- [ ] `createPayment` and `refund` send an idempotency key (or, where the provider has none, a unique reference that is looked up before a retry), stored before the call.
- [ ] Refunds are stored with the provider's refund ID and status; a refund is final only when the provider says it succeeded.
- [ ] API keys and webhook tokens live only in server environment variables.
- [ ] Production keys are set only at deploy time, with the user's approval.

## Version notes

First written on 2026-12-11 for v0.11.0; the idempotency, refund result, status fallback, and rupiah sections were added on 2026-12-13 for v0.29.3 after the audit of v0.29.2. Checked on that date in the providers' documentation: Stripe's `Idempotency-Key` header and its list of zero-decimal currencies (IDR is not in it, so Stripe amounts in IDR are multiplied by 100), and Xendit's payment request and refund pages, which name a `reference_id` but no idempotency header. v0.29.10 (2026-12-14), after the audit of v0.29.6 (issue #65): amounts cross the interface in the stored format for payments and refunds, the key is the row's ID instead of a counter, and a `payment.succeeded` webhook is checked for amount and currency like the fallback. The webhook fields were checked on that date in Stripe's Checkout Session documentation and Xendit's payment and payment session webhook documentation. Nothing here has been run against a provider's sandbox in this repository. API names, versions, and features change often: read the provider's current documentation before writing code.
