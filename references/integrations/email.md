# Email and notifications

Sign-up confirmations, password resets, order receipts, and booking reminders are part of the product: when they land in spam or never leave, the feature is broken. This file sets the production email path. Check the chosen provider's current documentation before writing code; API names and limits change.

## Kinds of email

| Kind | Examples | Rules |
|---|---|---|
| Transactional | Sign-up confirmation, password reset, order receipt, booking reminder, payout notice | Sent because of the user's own action; no consent needed; must arrive within minutes |
| Marketing | Newsletter, promotions | Separate consent, an unsubscribe link in every message, one-click unsubscribe for bulk senders; send from a separate stream or subdomain so complaints do not hurt transactional mail |
| Internal notifications | New order to the owner, a new message to a seller | Same path as transactional; the recipient can choose email or another channel where the profile needs it |

## Choosing a provider

Pick one transactional email service with an HTTP API and SMTP, webhooks for bounces and complaints, a test mode or sandbox, and a region that fits `docs/privacy.md`. Examples: Resend, Postmark, Amazon SES, Brevo, Mailgun. Never a personal Gmail or Outlook account for a business site. Record the choice under **Other integrations** in the brief and in `docs/architecture.md` (Integrations), with the environment variable names.

**Supabase Auth:** the built-in email service only sends to members of the project's team, at 2 messages per hour, best effort, and Supabase urges custom SMTP for everything else. Before any real user signs up, connect the provider through custom SMTP in the Supabase dashboard (which raises the limit to 30 per hour, adjustable), and set the auth email templates and the site URL. In local development the Supabase CLI catches every auth email in Mailpit (`http://127.0.0.1:54324` by default; `npx supabase status` shows the URL).

## Domain setup

Send from the site's own domain, preferably a subdomain for mail (for example `mail.example.com` or `notify.example.com`), and add the DNS records the provider gives:

- **SPF**: which servers may send for the domain.
- **DKIM**: a signature that proves the message was not changed.
- **DMARC**: what receivers should do when SPF or DKIM fail, and where to send reports. Start with `p=none` and a report address, then move to `quarantine` once reports show only legitimate mail.

Gmail and Yahoo (since 2024) require SPF or DKIM from every sender, and SPF, DKIM, and DMARC aligned with the From domain, one-click unsubscribe for marketing mail, and a spam complaint rate below 0.3 % from bulk senders (about 5,000 or more messages a day to Gmail). Outlook.com has rejected mail from senders of more than 5,000 messages a day that fail SPF, DKIM, or DMARC since 5 May 2025. A small site meets all of this by setting up the three records from the start.

The user adds the records at their DNS provider; `deploy` shows them with the other DNS records. Verify by sending a message to a Gmail address and opening "Show original": SPF, DKIM, and DMARC all say PASS.

## Sending

- **Never block the user on email.** Send after the action is saved: from a queue or background job where the stack has one (Laravel queues, Django task queues, a Supabase Edge Function or database trigger), or from the server action with a short timeout and the failure logged, not shown as a failed order.
- **No duplicates.** A retry must not send the same receipt twice: keep an `email_log` or `notifications` record per message with a unique key (for example `order_id` + `kind`), or use the provider's idempotency key when it has one.
- **Retries with a limit**, and failures recorded where the owner can see them.
- **Secrets** (API keys, SMTP passwords) are server-side environment variables only.

## Templates

Every message has a plain-text part, the site name in the sender name, a clear subject, and the content language from the brief. Links use the production site URL (never `localhost`; see the deploy pre-checks). Put only the personal data the message needs; never passwords, and never full card or bank numbers. Preview templates in local development (Mailpit for Supabase, or the provider's test mode) before staging.

## Delivery failures

Register the provider's webhook for bounces and complaints. A hard bounce or a complaint marks the address as not deliverable, and the site stops sending marketing mail to it. For transactional mail, the owner sees the failure (for example on the order), and a site with accounts asks the user to correct their address. Keep the provider's message ID in the log so a "did not receive" report can be traced.

## Limits

Record the provider's sending limits (per second, per day, per month on the plan) in the Costs table of `docs/operations.md`. New domains build reputation slowly; send real traffic first and announcements later.

## Tests

- In development: every email is caught locally (Mailpit, or the provider's test mode); a test checks that the right template is queued once per action.
- In staging: send to the team's real inboxes at Gmail and Outlook and check the headers for PASS.
- After deploy: sign up and reset a password with a real address; "Verify after deploy" in `deploy` already asks for this.

## Version notes

Last checked: 2026-12-11.

- Supabase Auth SMTP docs: the default service sends only to team members, 2 messages per hour, best effort; custom SMTP set in the dashboard starts at 30 per hour; through the Management API it stays at 2 until `rate_limit_email_sent` is set.
- Supabase "Test auth flows" docs: local auth emails go to Mailpit at `http://127.0.0.1:54324` by default.
- Gmail and Yahoo sender requirements (2024), summarized by Bird's deliverability docs: bulk threshold about 5,000 a day to Gmail, SPF and DKIM pass, DMARC published and aligned, RFC 8058 one-click unsubscribe, complaints below 0.3 %.
- Microsoft Outlook high-volume sender requirements (Microsoft Tech Community, updated 29 April 2025): more than 5,000 messages a day, SPF and DKIM pass, DMARC at least `p=none` aligned; non-compliant mail rejected with `550 5.7.515` from 5 May 2025.
