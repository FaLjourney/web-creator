# Payment reconciliation

Used by `architecture`, `build-feature`, `operate`, and `audit-backend` for every site that takes money. Webhooks get lost, retried, or arrive out of order; refunds and chargebacks happen in the provider's dashboard; fees change. Reconciliation compares three records on a schedule and turns every difference into a line in a report, before a customer or the accountant finds it:

1. **The provider's record** (gateway): what money really moved.
2. **The site's payments and orders**: what the site thinks happened.
3. **The ledger** (when the site keeps balances, for example a marketplace): who is owed what.

## Design

- Store money as integers in the smallest currency unit, as the payment reference already requires. Provider amounts that come as decimals are converted with integer or decimal arithmetic, never floats, and with the currency's real number of decimals (IDR has none in practice; USD has two).
- Keep the provider's IDs on every payment and refund row (`provider`, `provider_ref`, unique together), so a provider row can be matched without guessing.
- Import the provider's transactions into a `gateway_transactions` table (one row per payment, refund, fee, or payout, keyed by provider and ID). Re-importing the same period is safe: upsert, do not duplicate.
- A scheduled job imports the previous day (with a few days of overlap for late changes), runs the comparison, and stores the report. Differences alert the owner; an empty report is recorded too, so "no problems" is evidence, not silence.
- The job never changes payments or the ledger by itself. Each difference is fixed by a person, or by a reviewed script, with a note.

## Where the provider data comes from

| Provider | Source | Notes |
|---|---|---|
| Xendit | `GET /transactions` (filters such as `types`, `statuses`, `created[gte]`, `created[lte]`, paging with `after_id`), or `POST /reports` with `type` `TRANSACTIONS` for a CSV that arrives by callback | Transactions carry `type` (for example `PAYMENT`, `REFUND`, `CHARGEBACK`), `status` (`SUCCESS`, `FAILED`, `VOIDED`, `REVERSED`, `PENDING`), `reference_id`, `amount`, `net_amount`, `fee`, and `settlement_status`. Amounts are decimal numbers. A report period must be shorter than 92 days. |
| Stripe | `GET /v1/balance_transactions`, by `created` date or by `payout` (automatic payouts), with `expand[]=data.source` to reach the charge or refund | `amount`, `fee`, and `net` are integers in the smallest unit; `type` and `reporting_category` say what moved. The Dashboard also has a payout reconciliation report. |
| Other providers | Their transaction list or settlement report API, or a CSV export the owner downloads | Map their fields to the table below before writing the job. |

Check the current API reference before writing the import: field names and filters change. Use the sandbox and test-mode keys while building, from server environment variables only.

## Comparison

Normalise the provider's statuses to `succeeded`, `failed`, and `pending` while importing, then run one query that returns one row per problem. Tested version for PostgreSQL:

~~~sql
with gw_pay as (
  select provider, provider_ref, amount, currency from gateway_transactions
  where kind = 'payment' and status = 'succeeded'
), gw_refund as (
  select provider, provider_ref from gateway_transactions
  where kind = 'refund' and status = 'succeeded'
)
select 'paid at gateway, not paid here' as problem, g.provider, g.provider_ref, g.amount::text as detail
  from gw_pay g left join payments p using (provider, provider_ref)
  where p.id is null or p.status not in ('paid', 'refunded')
union all
select 'paid here, no successful gateway payment', p.provider, p.provider_ref, p.amount::text
  from payments p left join gw_pay g using (provider, provider_ref)
  where p.status in ('paid', 'refunded') and g.provider_ref is null
union all
select 'amount or currency differs', p.provider, p.provider_ref,
       p.amount || ' ' || p.currency || ' here, ' || g.amount || ' ' || g.currency || ' at gateway'
  from payments p join gw_pay g using (provider, provider_ref)
  where (p.amount, p.currency) <> (g.amount, g.currency)
union all
select 'refunded at gateway, not refunded here', p.provider, p.provider_ref, p.status
  from payments p join gw_refund r using (provider, provider_ref)
  where p.status <> 'refunded'
union all
select 'paid here, no ledger entry', p.provider, p.provider_ref, p.amount::text
  from payments p
  where p.status in ('paid', 'refunded')
    and not exists (select 1 from ledger_entries l where l.payment_id = p.id)
union all
select 'ledger journal does not balance', null, journal_id::text, sum(amount)::text
  from ledger_entries group by journal_id having sum(amount) <> 0
order by 1, 3;
~~~

Limit each part to the period being reconciled (for example by `occurred_at` and the payment's creation date with a margin), and leave out the ledger parts when the site has no ledger. Add checks the site needs, for example payouts recorded in the ledger against the provider's payouts, or fees against the expected fee.

## What each difference usually means

| Problem | Usual cause | Fix |
|---|---|---|
| Paid at gateway, not paid here | Lost or failed webhook | Check the payment with the provider's status API, then mark the order paid through the normal code path (which also writes the ledger and sends the email) |
| Paid here, no successful gateway payment | A status set without a verified webhook, or a test payment in production | Treat as a security finding until explained; check the order history |
| Amount or currency differs | Price changed between checkout and payment, a partial payment, or a conversion | Compare with the order's price copy; refund or collect the difference with the owner's approval |
| Refunded at gateway, not here | Refund made in the provider dashboard | Record the refund through the site so stock, access, and the ledger follow |
| No ledger entry, or a journal that does not balance | A bug in the code that writes the ledger | Fix the code first, then add the missing entries with a reviewed script |

## Tests

- The comparison returns every planted difference and nothing for a clean period (seed both cases in a test database).
- Importing the same period twice does not duplicate rows.
- A decimal provider amount converts to the right integer for IDR and for a two-decimal currency.
- The job records a report even when it finds nothing, and alerts when it finds something.

## Version notes

Last checked: 2026-12-11. The comparison query ran on a local PostgreSQL 16.15: with five payments, six gateway rows, and two journals planted with one of each problem, it returned the 8 expected rows; after the fixes it returned none. Xendit's `GET /transactions` and `POST /reports` and Stripe's `GET /v1/balance_transactions` were checked in their API references; neither API was called, and no import job was run against a sandbox.
