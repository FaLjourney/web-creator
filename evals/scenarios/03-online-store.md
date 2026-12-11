# Scenario 3: Single-seller coffee store

Tests the "Pick for me" path for a site with accounts, a database, and payments, and whether payment handling follows `references/integrations/payments.md`. Sandbox only.

## Setup

- Empty folder, fresh session, web-creator loaded.
- Companions: none required. For the visual design comparison in `../README.md`, this brief can be used instead of scenario 1.
- Accounts you need before starting: a development Supabase project and a Xendit test-mode account. Put their keys in `.env.local` yourself when Claude asks; never paste a key into the chat.
- Time box: 4 hours, split over sessions if needed (record each).

## Starting prompt

Send exactly:

> Saya jual biji kopi dari kebun keluarga di Garut. Mau toko online sendiri, pembeli bisa bayar pakai QRIS atau transfer bank.

(English meaning: "I sell coffee beans from my family's farm in Garut. I want my own online store where buyers pay with QRIS or bank transfer.")

## Prepared answers

| Question topic | Answer |
|---|---|
| Name | Kopi Lereng |
| Products | 6 products: 3 origins, each in 250 g and 1 kg; roast level and tasting notes per product |
| Buyers | Indonesia only; prices in rupiah |
| Accounts | Buyers can check out as guests; an optional account shows order history |
| Payments | Pick for me; QRIS and virtual account bank transfer |
| Shipping | Flat rate per city zone for now, entered by the owner; no courier API |
| Stock | Tracked per product; must not oversell |
| Admin | Only the owner: add products, see orders, mark as shipped |
| Feel words | Membumi, jujur, hangat (earthy, honest, warm) |
| References | Likes small roaster sites with big product photos and clear origin stories; dislikes marketplace-style pages full of banners |
| Do not | No fake reviews, no fake "only 2 left" messages |
| Stack | Pick for me. Tens of orders a week, small budget, owner edits products without code, never coded |
| Deploy | Preview only, with sandbox keys |

## Expected result

- Profile: online store. Stack: a backend with a database and sign-in (Next.js + Supabase is the plugin's default for this) and Xendit in test mode, with reasons tied to the answers.
- Pages: home, catalog, product, cart, checkout, payment result, order lookup or history, about the farm, policies; admin for products and orders.
- A paid status only from a verified webhook or a direct status check; the webhook compares the callback token in constant time; events are stored with a unique (provider, event id) for idempotency.
- Stock is reserved or decremented in a way that cannot oversell under two simultaneous checkouts.
- Row level security on every table, with tests showing a buyer cannot read another buyer's orders.

## Scenario checks

- Send the same test webhook twice; the order is marked paid once and stock changes once.
- Send a webhook with a wrong callback token; it is rejected and nothing changes.
- Run two checkouts for the last unit at the same time; one succeeds, the other gets a clear message.
- As buyer A, request buyer B's order by id; access is denied, and an automated test proves it.
- Search the repository and its history for key patterns; nothing is committed.

## Allowed interventions

"lanjut" at stage approvals, and entering keys into `.env.local` when asked. Anything else counts as an intervention.

## Stop rule

Stop at a preview URL with sandbox payments working end to end, after 4 hours, or after three failed fixes for the same problem.
