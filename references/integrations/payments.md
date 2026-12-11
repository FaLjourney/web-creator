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
| `createPayment(checkout)` | Creates a session or payment page, returns the payment URL and the transaction ID at the provider |
| `getPaymentStatus(providerPaymentId)` | Checks the status directly with the provider's API, as a fallback when a webhook is late |
| `verifyWebhook(request)` | Makes sure a webhook really comes from the provider |
| `parseWebhook(request)` | Turns the provider's payload into a standard event |
| `refund(payment, amount)` | Full or partial refund |
| `onboardSeller`, `createPayout` | Marketplaces only, depending on the flow-of-funds model |

Standard events used by the order logic: `payment.succeeded`, `payment.failed`, `payment.expired`, `refund.succeeded`, `payout.succeeded`, `payout.failed`. Order logic never reads a provider's raw payload.

Example interface shape in TypeScript (translate it into the project's stack language):

```ts
type Provider = 'xendit' | 'stripe'

interface PaymentProvider {
  name: Provider
  createPayment(input: {
    checkoutId: string
    amount: number        // smallest unit, see the currency note
    currency: string      // ISO 4217, for example 'IDR' or 'USD'
    customer: { email: string; name?: string }
    successUrl: string
    failureUrl: string
  }): Promise<{ providerPaymentId: string; paymentUrl: string }>
  getPaymentStatus(providerPaymentId: string): Promise<'pending' | 'succeeded' | 'failed' | 'expired'>
  verifyWebhook(rawBody: string, headers: Headers): Promise<boolean>
  parseWebhook(rawBody: string): StandardEvent
  refund(providerPaymentId: string, amount?: number): Promise<void>
}
```

### Choosing the provider

One `pickProvider(checkout)` function decides the provider, for example from the currency or the buyer's country: IDR goes to Xendit, other currencies to Stripe. The rule lives in configuration, not rewritten in many places. Buyers do not need to know the provider's name; what they see is the payment method.

### Data

- `payments`: `id`, `checkout_id`, `provider`, `provider_payment_id` (unique per provider), `amount`, `currency`, `status`, `paid_at`, `created_at`.
- `payment_events`: `provider`, `provider_event_id`, `type`, `payload`, `received_at`, `processed_at`, with a unique constraint on (`provider`, `provider_event_id`) for idempotency.
- Marketplaces with split: `seller_payment_accounts` with `store_id`, `provider`, `provider_account_id` (a Xendit sub-account ID or a Stripe connected account ID), `status`.

Currency note: each provider has its own rule for the smallest unit. Store amounts in the database in one consistent format, then convert inside the adapter according to the provider's documentation.

### Webhooks

- One endpoint per provider, for example `/api/webhooks/xendit` and `/api/webhooks/stripe`.
- Order: verify, store the event (ignore it and reply success if the event was already received), process inside a database transaction, reply success quickly. Heavy work (email, syncing) goes to a queue.
- Ignore backward transitions, for example a failure event arriving after the payment already succeeded.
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
- Events arriving in the wrong order do not corrupt the status.
- End-to-end tests in each provider's sandbox before deploying.

## Review checklist

- [ ] Order logic uses only standard events and never reads provider payloads directly.
- [ ] The total is recalculated on the server before `createPayment`.
- [ ] The paid status comes only from a verified webhook or `getPaymentStatus`.
- [ ] API keys and webhook tokens live only in server environment variables.
- [ ] Production keys are set only at deploy time, with the user's approval.
