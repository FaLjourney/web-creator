# Module: subscriptions and access

Customers pay every month or year and get access while they pay: a membership, a course library, a SaaS plan, a box delivery. Used by the `courses` and `web-app` profiles and anywhere access depends on payment. Builds on `../integrations/payments.md`; read it first.

## When a simpler option is enough

One-time purchases (a course bought once, a ticket) do not need this module: a paid order that grants access is enough. Use the module when money is charged again automatically.

## Brief questions

1. What do people pay for, and what does each plan unlock (pages, features, limits such as number of projects)?
2. Monthly, yearly, or both? A free trial? A free plan?
3. Which payment gateway and countries (from the payments questions)? Does the gateway support automatic recurring charges for the buyers' payment methods? Many local methods (bank transfer, some e-wallets) cannot be charged automatically.
4. What happens when a payment fails: how many days of grace before access stops?
5. Can customers upgrade, downgrade, pause, or cancel themselves?

## Data model

- `plans`: name, price per interval in the smallest currency unit, interval, the gateway's price or plan ID, and active.
- `subscriptions`: customer, plan, status, the gateway's subscription ID, `current_period_end`, `cancel_at_period_end`, trial end.
- `entitlements`: what the customer may use now (feature keys or limits), derived from the subscription status and plan. The app checks entitlements, never the plan name.
- `payment_events`: from the payments layer; every subscription webhook is recorded once.

## Status flow

The gateway's subscription status is the truth; the site mirrors it from webhooks and grants access from it. A typical set (Stripe's names; other gateways map to them):

~~~mermaid
stateDiagram-v2
  [*] --> trialing: trial starts
  [*] --> active: first payment succeeds
  trialing --> active: first charge succeeds
  trialing --> canceled: trial ends without payment method
  active --> past_due: renewal charge fails
  past_due --> active: retry succeeds
  past_due --> canceled: grace period ends
  active --> canceled: customer cancels (at period end)
~~~

## Rules

- Use the gateway's subscription or recurring feature (for example Stripe Billing, Xendit's recurring plans); never store card data or charge on a home-made schedule.
- Access is granted and removed by webhooks, verified and processed once, as in the payments layer. The success page after checkout shows "processing" until the webhook arrives.
- Access is checked on the server for every protected page, file, and API call, from the entitlements.
- Cancelling keeps access until the end of the paid period, unless the user asks otherwise. Show the end date.
- Failed payments: email the customer (notifications module), keep access through the grace period, then remove it. Never delete the customer's data when access ends; keep it for the period in `docs/privacy.md`.
- Upgrades and downgrades use the gateway's proration rules; show the price difference before confirming.
- Self-service billing (update card, invoices, cancel) through the gateway's hosted customer portal when it has one, instead of building it.
- Prices shown on the site come from the same source as the gateway's prices, and taxes follow the user's accountant.

## Routes and screens

- Public: pricing page with plans and what each unlocks.
- Signed in: checkout for a plan, account billing page (current plan, next charge date, link to the customer portal), upgrade and cancel actions, a banner during the grace period.
- Server: webhook endpoint, entitlement check used by every protected route.

## Tests that prove it

- A subscription webhook sent twice changes the subscription once.
- A user without the entitlement gets access denied on a protected page, file URL, and API route (three tests).
- `past_due` keeps access during the grace period and removes it after; `canceled` with `cancel_at_period_end` keeps access until the period ends (with a fake clock).
- The success page alone, without a webhook, does not grant access.

## Review checklist

- [ ] Access comes from webhook-updated entitlements, checked on the server.
- [ ] Protected files are served through signed or checked URLs, not public links.
- [ ] Failed-payment emails and the grace period work in sandbox.
- [ ] Customers can cancel without contacting support.

## Common mistakes

- Granting access on the checkout success redirect, which anyone can open.
- Checking the plan name in code (`if plan === 'pro'`), so a new plan breaks access.
- Deleting data when a subscription lapses.
