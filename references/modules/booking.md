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
- `bookings`: resource, the resource's kind (copied, so the database can tell the two patterns apart), service, customer, `starts_at` and `ends_at` (stored in UTC), seats (1 for exclusive resources), status, hold expiry, price and duration copied at booking time, cancellation reason, and a unique booking reference. `ends_at` is the end of the blocked time: the service's duration **plus** its buffer, so the overlap checks keep the buffer free. The end shown to the customer is `starts_at` plus the copied duration. A booking whose `ends_at` leaves the buffer out lets the next one start inside it.
- `booking_events`: every status change with who or what caused it and when.

Slots are computed from the rules, exceptions, and existing bookings; they are not stored as rows for every possible time.

**No double bookings** is enforced by the database, not only by the code, with one pattern per kind of resource. In PostgreSQL (and Supabase):

~~~sql
create extension if not exists btree_gist;

create table public.resources (
  id bigint generated always as identity primary key,
  name text not null,
  kind text not null check (kind in ('exclusive', 'capacity')),
  capacity int not null default 1 check (capacity >= 1),
  check (kind = 'capacity' or capacity = 1),
  unique (id, kind)
);

create table public.bookings (
  id bigint generated always as identity primary key,
  resource_id bigint not null,
  resource_kind text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at), -- end of the blocked time: the service plus its buffer
  seats int not null default 1 check (seats >= 1),
  status text not null check (status in ('held', 'confirmed', 'expired', 'cancelled', 'completed', 'no_show')),
  hold_expires_at timestamptz,
  foreign key (resource_id, resource_kind) references public.resources (id, kind),
  check (resource_kind = 'capacity' or seats = 1),
  check (status <> 'held' or hold_expires_at is not null)
  -- plus service, customer, price, reference, and the other columns above
);

-- Exclusive resources: no two active bookings overlap.
alter table public.bookings add constraint no_overlap_exclusive
  exclude using gist (resource_id with =, tstzrange(starts_at, ends_at) with &&)
  where (resource_kind = 'exclusive' and status in ('held', 'confirmed'));

-- Capacity resources: lock the resource row, count the seats already taken, then insert a hold.
create or replace function public.book_capacity(
  p_resource bigint, p_starts timestamptz, p_ends timestamptz,
  p_seats int default 1, p_hold interval default interval '10 minutes')
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  cap int;
  taken int;
  new_id bigint;
begin
  if p_seats < 1 or p_ends <= p_starts or p_hold <= interval '0' then
    raise exception 'invalid booking request' using errcode = '22023';
  end if;
  -- The row lock makes concurrent bookings and reschedules of one resource wait for each other.
  select capacity into cap from public.resources where id = p_resource and kind = 'capacity' for update;
  if cap is null then
    raise exception 'resource % is not a capacity resource', p_resource;
  end if;
  -- A hold past its expiry stops counting at once, before the scheduled job marks it expired.
  select coalesce(sum(seats), 0) into taken from public.bookings
  where resource_id = p_resource
    and (status = 'confirmed' or (status = 'held' and hold_expires_at > now()))
    and tstzrange(starts_at, ends_at) && tstzrange(p_starts, p_ends);
  if taken + p_seats > cap then
    raise exception 'resource % is full for this time (% of % taken)', p_resource, taken, cap using errcode = 'P0001';
  end if;
  insert into public.bookings (resource_id, resource_kind, starts_at, ends_at, seats, status, hold_expires_at)
  values (p_resource, 'capacity', p_starts, p_ends, p_seats, 'held', now() + p_hold)
  returning id into new_id;
  return new_id;
end $$;

-- Reschedule: the same booking moves to a new time; it never counts against itself.
create or replace function public.reschedule_booking(p_booking bigint, p_starts timestamptz, p_ends timestamptz)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  res bigint;
  b public.bookings%rowtype;
  cap int;
  taken int;
begin
  if p_ends <= p_starts then
    raise exception 'invalid time range' using errcode = '22023';
  end if;
  select resource_id into res from public.bookings where id = p_booking;
  if res is null then
    raise exception 'booking % not found', p_booking using errcode = 'P0002';
  end if;
  -- Same lock order as book_capacity: the resource first, then the booking.
  select capacity into cap from public.resources where id = res for update;
  select * into b from public.bookings where id = p_booking for update;
  if b.status <> 'confirmed' or b.resource_id <> res then
    raise exception 'booking % cannot be rescheduled now', p_booking using errcode = 'P0001';
  end if;
  if b.resource_kind = 'capacity' then
    select coalesce(sum(seats), 0) into taken from public.bookings
    where resource_id = res and id <> p_booking
      and (status = 'confirmed' or (status = 'held' and hold_expires_at > now()))
      and tstzrange(starts_at, ends_at) && tstzrange(p_starts, p_ends);
    if taken + b.seats > cap then
      raise exception 'resource % is full for this time (% of % taken)', res, taken, cap using errcode = 'P0001';
    end if;
  end if;
  -- For an exclusive resource, no_overlap_exclusive checks the new time against every other booking.
  update public.bookings set starts_at = p_starts, ends_at = p_ends where id = p_booking;
end $$;

-- Only the server may call them. In Supabase, anon and authenticated hold their own default grants.
-- On another PostgreSQL, revoke from public only and grant to the role the server connects with.
revoke execute on function public.book_capacity(bigint, timestamptz, timestamptz, int, interval) from public, anon, authenticated;
revoke execute on function public.reschedule_booking(bigint, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.book_capacity(bigint, timestamptz, timestamptz, int, interval) to service_role;
grant execute on function public.reschedule_booking(bigint, timestamptz, timestamptz) to service_role;
~~~

Rules for the capacity pattern:

- Every booking of a capacity resource goes through `book_capacity` (or the same lock, count, and insert in one transaction in the server code), and every change of time through `reschedule_booking`. An insert or update that skips them is not protected: the exclusion constraint covers only exclusive resources. Keep insert and update rights on `bookings` from the client roles (row-level access rules in Supabase, with no insert or update policy for them) so the functions are the only way in.
- The functions are `security definer`, so they can write where the caller cannot; that is why `search_path` is locked to `''`, every table is named with its schema, and execute is revoked from `public` and, in Supabase, from `anon` and `authenticated`, which receive their own grant on new functions by default. The server calls them with its own role (`service_role` in Supabase), after it has validated the input, applied the rate limit, and checked the signed link or the owner: the functions do not know who the customer is. If signed-in customers call `book_capacity` directly through RPC instead, grant it to `authenticated` only, and take the customer from `auth.uid()` inside the function, never from a parameter.
- The count adds up every active booking that overlaps the requested time. That is exact when bookings use fixed slots (classes, seatings); with free start times it can refuse a booking that would fit, so use fixed slots for capacity resources, or count the peak within the range.
- A hold stops counting for a capacity resource as soon as `hold_expires_at` passes. On an exclusive resource the constraint cannot read the clock, so a stale hold blocks its slot until the scheduled job marks it `expired`: run the job every minute, or expire that resource's stale holds in the same transaction before the insert.
- A reschedule moves the same booking: it excludes itself from the count, so a move to a time that overlaps its old one is not refused because of itself. The server records the change in `booking_events` in the same transaction.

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

- Hold a slot for a short time (for example 10 minutes) while the customer fills in details or pays; `book_capacity` sets `hold_expires_at`, and a scheduled job marks old holds `expired`. A hold becomes `confirmed` only while it is still valid (`update ... set status = 'confirmed' where id = ... and status = 'held' and hold_expires_at > now()`; no row updated means it expired and the customer picks again). With payment, the payment webhook confirms the booking, following `../integrations/payments.md`; a payment that arrives after the hold expired confirms only if the slot is still free (book it again through the same function), otherwise it is refunded under the payment rules.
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
- A hold that expires frees the slot; a confirmed booking does not expire; a hold cannot be confirmed after its expiry.
- A reschedule to a time that overlaps the booking's own old time succeeds when only the booking itself is there; a reschedule into a full slot is refused; a reschedule and a new booking racing for the last seat give exactly one success.
- A client role (in Supabase, `anon` and `authenticated`) cannot call the functions or insert a booking directly.
- A booking across a daylight-saving change keeps its local time.
- Opening hours, exceptions, and buffers remove the right slots.
- A cancellation after the deadline is refused, or charged, as the rules say.
- A customer cannot see or cancel another customer's booking by changing the reference.

## Review checklist

- [ ] The database prevents overlapping bookings, not only the code: the exclusion constraint for exclusive resources, the locked count for capacity resources.
- [ ] Every booking and reschedule of a capacity resource goes through the locked count, which excludes the booking being moved; client roles cannot insert or update bookings directly.
- [ ] The booking functions are `security definer` with `search_path` set to `''`, schema-qualified names, and execute revoked from `public` (and from `anon` and `authenticated` in Supabase), granted only to the role that needs it.
- [ ] Holds get an expiry when they are created, and `ends_at` includes the buffer.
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

Last checked: 2026-12-11; the two patterns on 2026-12-13 for v0.29.3. On 2026-12-13 the schema and function above were run on a local PostgreSQL 16.15: an overlapping held booking of an exclusive resource was rejected by `no_overlap_exclusive`; three parallel calls of `book_capacity` for the same slot of a capacity-2 resource gave two bookings and one "full" error; the same three calls through a copy of the function without `for update` (and a short pause between count and insert) gave three bookings, which is the oversell the lock prevents; and calling `book_capacity` for an exclusive resource was refused. Earlier, the original exclusion constraint was run in PGlite 0.6.3 (PostgreSQL 19.0) with `btree_gist`: back-to-back slots, the same time on another resource, and a cancelled booking were accepted, and an overlapping held booking was rejected with "conflicting key value violates exclusion constraint". The same test gave the same results on a local PostgreSQL 16.15 server. v0.29.10 (2026-12-14), after the audit of v0.29.6 (issue #65): holds get `hold_expires_at` when they are created, `reschedule_booking` was added, both functions are `security definer` with `search_path` set to `''` and execute only for the server role, and `ends_at` is stated to include the buffer. The SQL block above, as written here, was run on a local PostgreSQL 16.15 with `anon`, `authenticated`, and `service_role` created as in Supabase and row-level security on `bookings` with no policy: an overlapping exclusive booking was rejected; three parallel `book_capacity` calls for a capacity-2 slot gave two holds and one "full" error, each hold expiring 10 minutes later; a hold past its expiry did not count and could not be confirmed; a reschedule that overlapped only the booking's own old time succeeded, and one into a full slot was refused, for both kinds of resource; a reschedule and a new booking racing for the last seat gave exactly one success, while copies of both functions without `for update` (and a short pause before the write) gave three seats on a capacity of 2; `anon` and `authenticated` got "permission denied" for both functions and could not insert or update a booking; and the functions worked for `service_role` with a caller `search_path` that did not contain `public`. It was not run on a hosted database or in Supabase itself; before relying on it, check that the host offers the extension with `select name from pg_available_extensions where name = 'btree_gist';` and enable it in a migration.
