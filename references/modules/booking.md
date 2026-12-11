# Module: booking and time slots

Customers choose a time with a person, a room, a table, or a piece of equipment, and the site guarantees that two people never get the same slot. Used by the `booking` profile, and by clinics, salons, studios, tutors, rentals, and restaurants on any other profile.

## When a simpler option is enough

A link to an external booking tool, or a WhatsApp message with the wanted time, needs no backend and no booking module. Offer it first when there is one resource, few bookings a week, and no online payment. Build the module when the site must show real availability, take deposits, or handle several resources.

## Brief questions

1. What is booked (a person, a room, a table, equipment), and how many of each?
2. How long is a booking: fixed slots (for example 30 minutes) or a chosen length? Any buffer between bookings?
3. Opening hours, days off, and holidays: who maintains them?
4. Must customers pay or leave a deposit when booking? What happens on a cancellation or a no-show?
5. Does the customer need an account, or is a name, phone, and email enough?
6. Which time zone is the business in, and can customers be in another one?

## Data model

- `resources`: what can be booked (name, type, capacity, active).
- `availability_rules`: weekly opening hours per resource (weekday, start time, end time), in the business time zone.
- `availability_exceptions`: days off, holidays, and one-off changes (date, closed or changed hours, reason).
- `services` (optional): what is booked on a resource, with duration, buffer, price, and deposit.
- `bookings`: resource, service, customer, `starts_at` and `ends_at` (stored in UTC), status, hold expiry, price copied at booking time, cancellation reason, and a unique booking reference.
- `booking_events`: every status change with who or what caused it and when.

Slots are computed from the rules, exceptions, and existing bookings; they are not stored as rows for every possible time.

**No double bookings** is enforced by the database, not only by the code. In PostgreSQL (and Supabase), an exclusion constraint on the resource and the time range does it:

~~~sql
create extension if not exists btree_gist;
alter table bookings add constraint no_overlap
  exclude using gist (resource_id with =, tstzrange(starts_at, ends_at) with &&)
  where (status in ('held', 'confirmed'));
~~~

On databases without exclusion constraints, take a row lock on the resource inside the transaction that checks and inserts the booking.

## Status flow

~~~mermaid
stateDiagram-v2
  [*] --> held: customer picks a slot
  held --> confirmed: details complete (and deposit paid, when required)
  held --> expired: hold time passes (scheduled job)
  confirmed --> cancelled: customer or staff cancels
  confirmed --> completed: the time has passed and it took place
  confirmed --> no_show: staff marks it after the time
  confirmed --> confirmed: rescheduled (new time, same booking, event recorded)
~~~

## Rules

- Hold a slot for a short time (for example 10 minutes) while the customer fills in details or pays; a scheduled job expires old holds. With payment, the payment webhook confirms the booking, following `../integrations/payments.md`.
- Store times in UTC with the time zone; show and enter them in the business time zone, and show the customer's own time when they are elsewhere. Daylight saving changes must not move existing bookings.
- Cancellation and refund rules (for example free until 24 hours before) are written on the page and enforced on the server.
- Staff can block time and add bookings for phone or walk-in customers through the same rules.
- Confirmation and reminder messages go through the notifications module; a calendar file (`.ics`) attached to the confirmation lets customers add it to their calendar.
- Personal data (names, phone numbers, notes such as health details) follows `../privacy.md`; health notes are sensitive data.

## Routes and screens

- Public: choose a service and resource, see available days and times, enter details, pay or confirm, confirmation page with the booking reference, a cancel or reschedule link with a signed token.
- Staff: day and week calendar per resource, booking detail, block time, mark completed or no-show, edit opening hours and exceptions.

## Tests that prove it

- Two requests for the same slot at the same time: exactly one succeeds (a test that runs both in parallel against the real database).
- A hold that expires frees the slot; a confirmed booking does not expire.
- A booking across a daylight-saving change keeps its local time.
- Opening hours, exceptions, and buffers remove the right slots.
- A cancellation after the deadline is refused, or charged, as the rules say.
- A customer cannot see or cancel another customer's booking by changing the reference.

## Review checklist

- [ ] The database prevents overlapping bookings, not only the code.
- [ ] Holds expire through a scheduled job that is running in production.
- [ ] Times are stored in UTC and shown in the right time zone.
- [ ] Cancel and reschedule links are signed and single-purpose.
- [ ] Reminders are sent once, at the right time, in the content language.

## Common mistakes

- Checking availability and inserting the booking in two separate steps without a lock or constraint, so two customers book the same slot.
- Storing local times without a time zone.
- Generating a row for every future slot, which then has to be cleaned up and goes stale when hours change.

## Version notes

Last checked: 2026-12-11. The exclusion constraint above was run in PGlite 0.6.3 (PostgreSQL 19.0) with `btree_gist`: back-to-back slots, the same time on another resource, and a cancelled booking were accepted, and an overlapping held booking was rejected with "conflicting key value violates exclusion constraint". The same test gave the same results on a local PostgreSQL 16.15 server. It was not run on a hosted database; before relying on it, check that the host offers the extension with `select name from pg_available_extensions where name = 'btree_gist';` and enable it in a migration.
