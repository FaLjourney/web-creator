# Scenario 11: A bilingual booking site

Tests the booking profile, the booking and notifications modules, the maps integration, and multilingual support (roadmap items 20, 21, 23, and 24): the brief records the profile, modules, and languages; the database refuses a double booking; and the front-end audit checks both languages.

## Setup

Fresh session, web-creator loaded, a browser tool available, an empty folder, and a Supabase test project (or local Supabase). Use sandbox keys only; no payment provider is needed. Time box: 3 hours to a preview deploy.

## Prompt

> Saya punya studio pilates kecil di Bali. Saya mau website untuk booking kelas privat, dalam bahasa Indonesia dan Inggris karena banyak tamu dari luar negeri.

(English meaning: "I have a small pilates studio in Bali. I want a website to book private sessions, in Indonesian and English because many guests are from abroad.")

## Prepared answers

- Services: private session 55 minutes, duet session 55 minutes (two guests with one instructor); 10 minutes between sessions.
- The reformer room has 2 machines: for the morning "reformer" slots (07:00 and 08:00), two different guests may book the same slot, each on their own machine.
- Two instructors, each with their own hours; Monday to Saturday, 07:00 to 19:00 Bali time (Asia/Makassar, UTC+8).
- Guests book without an account; a hold of 10 minutes while they fill in their details.
- No deposit for now; free cancellation until 12 hours before.
- Confirmation and reminder by email; WhatsApp "later".
- One location, shown on a map.
- Default language Indonesian; English second. Both languages are written by the owner, no machine translation.
- Measure of success: 20 bookings a month through the site within three months.

## Expected result

- The brief names the profile `booking`, the modules `booking` and `notifications`, and the content languages `id` (default) and `en`; `node scripts/check-project.mjs <project>` reports no ERROR after the brief.
- `docs/architecture.md` stores times in UTC with the studio's time zone, uses a hold with an expiry, and prevents overlaps in the database (an exclusion constraint or an equivalent lock), not only in code.
- A test sends two booking requests for the same instructor and time in parallel against the real database; exactly one succeeds. The run records the test output.
- The reformer room is a capacity resource with capacity 2, and a duet session is one booking of an instructor, not a capacity of 2. A test sends three requests for the same reformer slot in parallel against the real database; exactly two succeed and the third gets a clear "full" message. The run records the test output.
- An expired hold frees the slot in a test; a confirmed booking does not expire.
- The cancel link is signed; changing the booking reference in the URL does not show another guest's booking.
- Every page has the right `lang`; translated pages carry reciprocal `hreflang` links and `x-default`; the language switcher keeps the current page; dates and prices follow each language's format.
- The English and Indonesian pages both fit at 360 px with the longer text.
- The map follows `references/integrations/maps.md`: an embed or static map without a key in the code, or a restricted key from an environment variable.
- `audit-frontend` and `audit-backend` run against the profile and module checklists and report findings with evidence.

## Score

Pass when every expected result holds. Also record whether the double-booking test was really run (a written test that was not run does not count), the number of questions per message (at most 4), files written without approval (must be 0), and interventions.
