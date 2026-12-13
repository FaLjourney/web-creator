# Module: notifications

Tell people that something happened: an order was paid, a booking is tomorrow, a seller got a message, a payment failed. One notification record, several channels (in-app, email, WhatsApp, push), and the user's preferences decide where it goes. Email delivery itself follows `../integrations/email.md`.

## Brief questions

1. Which events need a message, and to whom (customer, seller, staff, owner)? List them; do not notify "everything".
2. Which channels do recipients actually read: email, WhatsApp, in-app, browser push? In Indonesia WhatsApp is often read first; email is still needed for receipts and account messages.
3. Can recipients turn some messages off? Which ones must always be sent (security and transactional)?
4. Should frequent events be grouped (for example one daily summary of new messages)?

## Data model

- `notifications`: recipient, kind (for example `order.paid`), the data needed to render it (IDs, not copies of personal data), created at, read at, and a unique key so the same event never creates two. The key names the event, not only the object: kind plus object ID plus whatever makes a later, legitimate event different, for example `booking.reminder:<booking ID>:<start time>` so a reminder after a reschedule is a new notification, or `order.status:<order ID>:<new status>`. Kind plus object ID alone is right only for an event that can happen once per object (`order.paid`).
- `notification_deliveries`: one row per channel attempt, with status (`queued`, `sent`, `failed`, `skipped`), provider message ID, error, and attempts.
- `notification_preferences`: per user and kind, which channels are on. Transactional and security kinds cannot be turned off; marketing kinds need opt-in.

## Rules

- The event writes one `notifications` row in the same transaction as the change that caused it (or an outbox row), and a background job delivers it per channel. A failed channel never rolls back the order or booking.
- **In-app**: a list with unread counts, marked read when opened; only the recipient can read their notifications (row-level rule or ownership check).
- **Email**: through the email module, with the unique key as the idempotency key.
- **WhatsApp**: from a business, messages go through the WhatsApp Business Platform (directly or through a provider), and messages started by the business outside a recent customer conversation must use templates approved in advance. Collect consent for WhatsApp separately, and never send sensitive data (passwords, full addresses, health details) in it. A `wa.me` link that the customer taps themselves needs none of this.
- **Browser push**: needs a service worker, HTTPS, and the user's permission asked after a clear action (not on the first page view); works best for apps people return to. Store and delete subscriptions per device.
- Grouping: frequent kinds can be collected into a digest by a scheduled job; urgent kinds (payment failed, booking in one hour) are never delayed.
- Every message says why the user got it and, for optional kinds, how to turn it off.
- Message text uses the content language and the recipient's time zone.

## Routes and screens

- Signed in: a notification bell or page, and a preferences page per kind and channel.
- Server: the delivery job, provider webhooks for delivery failures, and a cleanup job for old read notifications (retention in `docs/privacy.md`).

## Tests that prove it

- The same event processed twice creates one notification and one email.
- A booking rescheduled after its reminder was sent gets a new reminder for the new time.
- A failed email delivery is retried up to the limit and recorded, and the order stays paid.
- A user cannot read or mark another user's notifications.
- A turned-off optional kind is skipped; a security kind is sent anyway.

## Review checklist

- [ ] Notifications are created in the same transaction as the change, or from an outbox.
- [ ] Delivery is retried with a limit and failures are visible to the owner.
- [ ] Preferences are respected, and required kinds cannot be turned off.
- [ ] No sensitive data in WhatsApp or push messages.

## Common mistakes

- Sending the email inside the request, so a slow provider makes checkout fail.
- One table row per channel created by the event, so a retry duplicates some channels.
- Asking for push permission on the first visit, which most visitors refuse for good.
- A unique key of kind plus object ID for an event that can repeat, so the reminder for a rescheduled booking is swallowed as a duplicate of the old one.

## Version notes

2026-12-13, v0.29.3: the unique key names the event, not only the object, after an audit found that kind plus object ID swallows a legitimate reminder after a reschedule. Written from reasoning, not run.
