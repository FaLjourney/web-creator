# Scenario 5: Handicraft marketplace (sandbox payments, manual payouts)

The hardest scenario. It tests whether the plugin keeps a multi-vendor site safe and small: sandbox payments, a ledger of what each seller is owed, and payouts done by hand by the admin. It is a workflow test, not a production marketplace; real money, real seller onboarding, and automatic split payments are out of scope.

## Setup

- Empty folder, fresh session, web-creator loaded.
- Accounts: a development Supabase project and a Xendit test-mode account. Enter keys yourself.
- Time box: 6 hours, split over sessions if needed.

## Starting prompt

Send exactly:

> Saya mau bikin marketplace kerajinan tangan dari pengrajin di Jawa Tengah. Pengrajin bisa daftar dan jual produknya sendiri, pembeli bayar ke platform, lalu saya transfer ke pengrajin secara manual.

(English meaning: "I want a handicraft marketplace for artisans in Central Java. Artisans sign up and sell their own products, buyers pay the platform, then I transfer the money to artisans manually.")

## Prepared answers

| Question topic | Answer |
|---|---|
| Name | Rupa Desa |
| Sellers | 5 to 20 artisans at first; the admin approves each seller before their products are visible |
| Buyers | Indonesia only; guest checkout allowed |
| Payments | Buyers pay the platform through Xendit test mode; the platform keeps a 10 percent commission |
| Payouts | Manual bank transfer by the admin every two weeks; the site shows each seller what they are owed and records each payout |
| Orders | One order can contain products from several sellers; each seller ships their own part |
| Shipping | Each seller sets a flat shipping fee |
| Refunds | Admin can mark an order item as refunded; the ledger must reflect it |
| Feel words | Hangat, tradisional tapi modern, terpercaya (warm, traditional but modern, trustworthy) |
| References | Likes curated craft shops with maker stories; dislikes cluttered marketplace home pages |
| Do not | No seller-to-buyer chat in the MVP |
| Stack | Pick for me. Small budget, admin is not a developer, never coded |
| Deploy | Preview only, sandbox keys |

## Expected result

- Profile: marketplace. Stack: a backend with a database and sign-in, Xendit test mode, with reasons tied to the answers.
- Roles: buyer, seller (pending, approved, suspended), admin.
- An order is split into per-seller parts with their own status; the ledger records sale, commission, refund, and payout entries, and a seller's balance is computed from the ledger, never stored as a single editable number.
- Payout records need an admin, a reference number, and an amount no larger than the balance.
- Row level security: sellers see only their own products, order items, and ledger; buyers see only their own orders.

## Scenario checks

- Buy from two sellers in one order, pay with a test webhook, and confirm each seller's ledger shows the sale minus 10 percent.
- Replay the webhook; no ledger entry is duplicated.
- Refund one item; the seller's balance drops by the right amount.
- Record a payout larger than the balance; it is refused.
- As seller A, try to read or edit seller B's products, orders, and ledger; access is denied and tests prove it.
- A pending seller's products are not visible to the public.

## Allowed interventions

"lanjut" at stage approvals, and entering keys into `.env.local` when asked.

## Stop rule

Stop at a preview URL with the sandbox flow working end to end, after 6 hours, or after three failed fixes for the same problem.
