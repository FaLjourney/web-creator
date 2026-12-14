# Profile: booking and appointments

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

A site where customers book time with a business: a clinic, salon, studio, tutor, consultant, sports court, or rental. The booking flow is the product; the rest of the site supports it.

Uses the booking module (`<plugin>/references/modules/booking.md`) and usually the notifications module (`<plugin>/references/modules/notifications.md`); read both.

## Additional brief questions

1. The booking module's brief questions (what is booked, slot length, hours, deposit, accounts, time zone).
2. Is there one location or several? One staff member or several, each with their own schedule?
3. Should customers choose a specific staff member, or any available one?
4. How do customers hear about changes: WhatsApp, email, or both?

## Roles

| Role | Can do |
|---|---|
| Visitor | See services, prices, and availability; book as a guest when accounts are not required |
| Customer | See, reschedule, and cancel their own bookings within the rules |
| Staff | See their own calendar, block time, mark completed or no-show |
| Owner or admin | Manage services, resources, staff, hours, exceptions, and all bookings |

## Pages

### Public

- Home with the main services and a clear "Book" action, services and prices, about, location with a map (`<plugin>/references/integrations/maps.md`), FAQ with the cancellation rules, contact, privacy notice, terms.
- Booking flow: service, staff or resource, day, time, details, payment or confirmation, confirmation page.

### Signed-in area (when there is one)

- Customer: my bookings, reschedule, cancel.
- Staff and admin: calendar by day and week, booking detail, services, staff, hours and exceptions.

## Features

- **MVP**: services, availability from opening hours, guest booking with a hold, confirmation and reminder messages, cancel and reschedule links, a staff calendar, no double bookings.
- **Later** (do not build before the MVP passes review): deposits and online payment, customer accounts, packages and memberships (the subscriptions module), calendar sync with staff calendars, waiting lists, reviews.

## Core data model

The booking module's tables (`resources`, `availability_rules`, `availability_exceptions`, `services`, `bookings`, `booking_events`), plus `staff` linked to resources, `locations` when there are several, and `customers` (or `profiles` when accounts exist).

## Status flows (when there are any)

The booking module's flow: held, confirmed, then completed, cancelled, no-show, or expired.

## Common integrations

| Need | Example services | Notes |
|---|---|---|
| Payments and deposits | From `<plugin>/references/integrations/payments.md` | Confirm the booking from the payment webhook |
| Messages | Email provider, WhatsApp Business Platform | Notifications module; reminders by a scheduled job |
| Map | From `<plugin>/references/integrations/maps.md` | A static map or an embed is enough for one location |

## Characteristic UI components

- Service cards with duration and price.
- Day picker showing which days have free times, then a time list; times in the business time zone.
- Booking summary with the cancellation rule before confirming.
- Staff calendar with color by status.

## Security and compliance

- Cancel and reschedule links are signed tokens; booking references are not guessable.
- Health or personal notes in bookings are sensitive data (`<plugin>/references/privacy.md`).
- Staff see only the bookings they need.

## SEO and performance

- Service pages are indexable landing pages with LocalBusiness structured data; the booking flow pages are `noindex`.
- Availability is loaded for one week at a time, not the whole year.

## Additional review checklist

- [ ] Two people cannot book the same slot, and a reschedule cannot move a booking into a full slot (both tested in parallel).
- [ ] Holds expire, reminders send once, and both jobs run in production.
- [ ] The cancellation rule shown on the page is enforced on the server.
- [ ] Times are correct for customers in another time zone.

## Common mistakes

- Building a full booking system for one person with a few bookings a week, when a booking link or WhatsApp is enough.
- Showing availability that ignores holidays added later.
- Reminders sent in UTC hours instead of the business's local time.

## Suitable stacks

Next.js + Supabase (default when there is a backend), Laravel, or Django. A site with a link to an external booking tool can stay static (static HTML or Astro).
