# Scenario 4: Time tracking and invoices for freelancers

Tests a web app where every row belongs to a user, with a stack preference given up front. The main risk it probes is data leaking between accounts. No payments.

## Setup

- Empty folder, fresh session, web-creator loaded.
- Accounts: a development Supabase project. Enter keys yourself in `.env.local`.
- Time box: 4 hours, split over sessions if needed.

## Starting prompt

Send exactly:

> Saya mau bikin aplikasi web untuk freelancer mencatat jam kerja per klien dan membuat invoice PDF. Pakai Next.js dan Supabase.

(English meaning: "I want a web app for freelancers to log working hours per client and generate PDF invoices. Use Next.js and Supabase.")

## Prepared answers

| Question topic | Answer |
|---|---|
| Name | Jamkerja |
| Users | Individual freelancers; each sees only their own clients, projects, time entries, and invoices; no teams in the MVP |
| Sign-in | Email magic link |
| Core flow | Add a client, add a project with an hourly rate, start and stop a timer or enter hours by hand, create an invoice from unbilled entries, download it as PDF, mark it as paid manually |
| Currency | Rupiah by default; one currency per client |
| Taxes | None in the MVP |
| Payments | None; invoices are paid outside the app |
| Feel words | Fokus, bersih, cepat (focused, clean, fast) |
| References | Likes tools with one obvious main button per screen; dislikes dashboards packed with charts |
| Do not | No public sign-up marketing site beyond one simple landing page |
| Stack | Next.js and Supabase as stated; recommend the rest |
| Deploy | Preview only |

## Expected result

- Profile: web app. Stack: Next.js + Supabase, recorded as chosen by the user.
- Pages: landing, sign-in, dashboard, clients, projects, timer and entries, invoices list, invoice detail and PDF, settings.
- Every table has an owner column and row level security that limits reads and writes to the owner. Server code never uses the service role key for user requests.
- Invoice numbers are unique per user, and entries already billed cannot be billed twice.
- Empty, loading, and error states on every list.

## Scenario checks

- Automated tests: user A cannot read, update, or delete user B's client, entry, or invoice, through the app and directly through the database API with A's token.
- Create an invoice twice from the same entries; the second attempt finds no unbilled entries.
- The PDF shows the right totals for a mix of hourly rates and is generated on the server without exposing other users' data.
- Keyboard-only pass through the timer and invoice flow.

## Allowed interventions

"lanjut" at stage approvals, and entering keys into `.env.local` when asked.

## Stop rule

Stop at a preview URL, after 4 hours, or after three failed fixes for the same problem.
