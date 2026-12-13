# Profile: events and tickets

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

A site for one event or a small series (a concert, workshop, conference, run, or community meetup) where people register or buy tickets, and the organizer checks them in at the door.

Uses the notifications module (`<plugin>/references/modules/notifications.md`); paid tickets use `<plugin>/references/integrations/payments.md`.

## Additional brief questions

1. Free registration or paid tickets? Several ticket types (early bird, VIP, group)?
2. Capacity per ticket type and in total? A waiting list when sold out?
3. One event, or a recurring series with several dates?
4. How are tickets checked at the door: a QR code scanned by staff, a name list, or nothing?
5. What information is needed from attendees (name, email, phone, company, dietary needs, shirt size)?
6. Refund and transfer rules?

## Roles

| Role | Can do |
|---|---|
| Visitor | See the event, schedule, speakers, venue, ticket types and availability |
| Attendee | Buy or register, receive tickets, see their own tickets, transfer or cancel within the rules |
| Door staff | Scan or search tickets and check people in |
| Organizer | Manage events, ticket types, capacity, attendees, check-in, refunds, exports |

## Pages

### Public

- Event page (what, when, where with a map, who, agenda, ticket types with remaining availability, FAQ), checkout or registration form, confirmation page, privacy notice, terms with the refund rules.

### Signed-in area (when there is one)

- Attendee: my tickets with QR codes.
- Staff: check-in screen that works on a phone, with search by name.
- Organizer: dashboard with sales by type, attendee list and export, refunds.

## Features

- **MVP**: event page, ticket types with capacity, registration or paid checkout, ticket email with a QR code, check-in screen, attendee export.
- **Later** (do not build before the MVP passes review): discount codes, waiting list, ticket transfer, multiple dates, seating maps, badges.

## Core data model

`events`, `ticket_types` (price in the smallest currency unit, capacity, sales window), `orders` and `order_items` (price copied at purchase), `tickets` (one per attendee, unguessable code, attendee details, status), `check_ins` (ticket, staff, time). Capacity is enforced in the transaction that creates tickets (a counter updated with a row lock, or a count inside the transaction with the ticket type row locked), so the last ticket cannot be sold twice.

## Status flows (when there are any)

~~~mermaid
stateDiagram-v2
  [*] --> reserved: checkout starts (capacity held for a few minutes)
  reserved --> issued: payment webhook or free registration
  reserved --> released: hold expires
  issued --> checked_in: scanned at the door
  issued --> refunded: refund within the rules
  issued --> transferred: new attendee details, new code
~~~

## Common integrations

| Need | Example services | Notes |
|---|---|---|
| Payments | From `<plugin>/references/integrations/payments.md` | Tickets are issued by the webhook, never by the success page |
| Email and WhatsApp | From `<plugin>/references/integrations/email.md` and the notifications module | Ticket with QR code, reminder the day before |
| Map | From `<plugin>/references/integrations/maps.md` | Venue location and directions |
| Calendar | An `.ics` file in the confirmation | Lets attendees save the date |

## Characteristic UI components

- Ticket type cards with remaining count and sales end date.
- Countdown to the event or to the end of early-bird pricing (only when real).
- Mobile ticket with a large QR code and the attendee name.
- Check-in screen with a big result: valid, already checked in, or not found.

## Security and compliance

- Ticket codes are random and long enough not to be guessed; a scanned code is checked on the server and can be used once.
- Attendee data is personal data; collect only what the event needs (`<plugin>/references/privacy.md`).
- The check-in screen requires a staff account.

## SEO and performance

- The event page uses Event structured data (date, place, offers, availability) and is shareable with a good Open Graph image.
- Expect a traffic spike when tickets open: cache the event page, and keep checkout and capacity checks on the server.

## Additional review checklist

- [ ] Capacity cannot be exceeded when two people buy the last ticket at the same time (tested in parallel).
- [ ] A ticket code works once at check-in, and a second scan shows "already checked in".
- [ ] Paid tickets are issued only by the payment webhook.
- [ ] The check-in screen works on a phone with a weak connection (search by name as a fallback).

## Common mistakes

- Checking capacity before payment and issuing after it without holding the seat, so the event oversells.
- Sequential ticket numbers used as the QR code.
- Fake urgency (a countdown or "only 3 left" that is not real).

## Suitable stacks

Next.js + Supabase (default when tickets are sold on the site), Laravel, or Django. A free community event with an outside registration form can stay static (static HTML or Astro).
