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

- `resources`: what can be booked (name, kind, capacity, active). The kind decides how double bookings are prevented:
  - **exclusive**: one booking at a time (one instructor, one treatment room, one court). Capacity is 1.
  - **capacity**: several bookings at the same time up to a number (a class with 12 mats, a room with 2 reformers, a restaurant section with 40 seats). A booking may take more than one seat.
  When it is unclear, ask: "Can two different customers book this at the same time?" A duet or couple session for one instructor is one booking of an exclusive resource, not a capacity of 2.
- `availability_rules`: weekly opening hours per resource (weekday, start time, end time), in the business time zone.
- `availability_exceptions`: days off, holidays, and one-off changes (date, closed or changed hours, reason).
- `services` (optional): what is booked on a resource, with duration, buffer, price, and deposit.
- `bookings`: resource, the resource's kind (copied, so the database can tell the two patterns apart), service, customer, `starts_at` and `ends_at` (stored in UTC), seats (1 for exclusive resources), status, hold expiry, price copied at booking time, cancellation reason, and a unique booking reference.
- `booking_events`: every status change with who or what caused it and when.

Slots are computed from the rules, exceptions, and existing bookings; they are not stored as rows for every possible time.

**No double bookings** is enforced by the database, not only by the code, with one pattern per kind of resource. In PostgreSQL (and Supabase):

~~~sql
create extension if not exists btree_gist;

create table resources (
  id bigint generated always as identity primary key,
  name text not null,
  kind text not null check (kind in ('exclusive', 'capacity')),
  capacity int not null default 1 check (capacity >= 1),
  check (kind = 'capacity' or capacity = 1),
  unique (id, kind)
);

create table bookings (
  id bigint generated always as identity primary key,
  resource_id bigint not null,
  resource_kind text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  seats int not null default 1 check (seats >= 1),
  status text not null check (status in ('held', 'confirmed', 'expired', 'cancelled', 'completed', 'no_show')),
  foreign key (resource_id, resource_kind) references resources (id, kind),
  check (resource_kind = 'capacity' or seats = 1)
  -- plus service, customer, hold expiry, price, reference, and the other columns above
);

-- Exclusive resources: no two active bookings overlap.
alter table bookings add constraint no_overlap_exclusive
  exclude using gist (resource_id with =, tstzrange(starts_at, ends_at) with &&)
  where (resource_kind = 'exclusive' and status in ('held', 'confirmed'));

-- Capacity resources: lock the resource row, count the seats already taken, then insert.
create or replace function book_capacity(p_resource bigint, p_starts timestamptz, p_ends timestamptz, p_seats int default 1)
returns bigint language plpgsql as $$
declare
  cap int;
  taken int;
  new_id bigint;
begin
  -- The row lock makes concurrent bookings of one resource wait for each other.
  select capacity into cap from resources where id = p_resource and kind = 'capacity' for update;
  if cap is null then
    raise exception 'resource % is not a capacity resource', p_resource;
  end if;
  select coalesce(sum(seats), 0) into taken from bookings
  where resource_id = p_resource and status in ('held', 'confirmed')
    and tstzrange(starts_at, ends_at) && tstzrange(p_starts, p_ends);
  if taken + p_seats > cap then
    raise exception 'resource % is full for this time (% of % taken)', p_resource, taken, cap using errcode = 'P0001';
  end if;
  insert into bookings (resource_id, resource_kind, starts_at, ends_at, seats, status)
  values (p_resource, 'capacity', p_starts, p_ends, p_seats, 'held')
  returning id into new_id;
  return new_id;
end $$;
~~~

Rules for the capacity pattern:

- Every booking of a capacity resource goes through this one function (or the same lock, count, and insert in one transaction in the server code). An insert that skips it is not protected: the exclusion constraint covers only exclusive resources. Keep insert rights on `bookings` from the client roles (row-level access rules in Supabase) so the function is the only way in.
- The count adds up every active booking that overlaps the requested time. That is exact when bookings use fixed slots (classes, seatings); with free start times it can refuse a booking that would fit, so use fixed slots for capacity resources, or count the peak within the range.
- Expired holds stop counting as soon as their status changes; the scheduled job that expires holds is what frees seats.

On databases without exclusion constraints, use the capacity pattern for exclusive resources too, with a capacity of 1: a row lock on the resource inside the transaction that checks and inserts the booking.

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

- Two requests for the same slot of an exclusive resource at the same time: exactly one succeeds (a test that runs both in parallel against the real database).
- For a capacity resource with capacity N, N + 1 parallel requests for the same slot: exactly N succeed, and the last one gets a clear "full" message.
- A hold that expires frees the slot; a confirmed booking does not expire.
- A booking across a daylight-saving change keeps its local time.
- Opening hours, exceptions, and buffers remove the right slots.
- A cancellation after the deadline is refused, or charged, as the rules say.
- A customer cannot see or cancel another customer's booking by changing the reference.

## Review checklist

- [ ] The database prevents overlapping bookings, not only the code: the exclusion constraint for exclusive resources, the locked count for capacity resources.
- [ ] Every booking of a capacity resource goes through the locked count; client roles cannot insert bookings directly.
- [ ] Holds expire through a scheduled job that is running in production.
- [ ] Times are stored in UTC and shown in the right time zone.
- [ ] Cancel and reschedule links are signed and single-purpose.
- [ ] Reminders are sent once, at the right time, in the content language.

## Common mistakes

- Checking availability and inserting the booking in two separate steps without a lock or constraint, so two customers book the same slot.
- Putting the exclusion constraint on a class or a room with several places, so the second customer is refused although there is room; or modelling a duet session as a capacity of 2, so two strangers can book the same instructor.
- Storing local times without a time zone.
- Generating a row for every future slot, which then has to be cleaned up and goes stale when hours change.

## Version notes

Last checked: 2026-12-11; the two patterns on 2026-12-13 for v0.29.3. On 2026-12-13 the schema and function above were run on a local PostgreSQL 16.15: an overlapping held booking of an exclusive resource was rejected by `no_overlap_exclusive`; three parallel calls of `book_capacity` for the same slot of a capacity-2 resource gave two bookings and one "full" error; the same three calls through a copy of the function without `for update` (and a short pause between count and insert) gave three bookings, which is the oversell the lock prevents; and calling `book_capacity` for an exclusive resource was refused. Earlier, the original exclusion constraint was run in PGlite 0.6.3 (PostgreSQL 19.0) with `btree_gist`: back-to-back slots, the same time on another resource, and a cancelled booking were accepted, and an overlapping held booking was rejected with "conflicting key value violates exclusion constraint". The same test gave the same results on a local PostgreSQL 16.15 server. It was not run on a hosted database; before relying on it, check that the host offers the extension with `select name from pg_available_extensions where name = 'btree_gist';` and enable it in a migration.
