# Capability modules

A module is one capability that many kinds of website share: booking time slots, subscriptions, search and filters, notifications. A profile says what kind of site it is; modules add what it can do. A clinic site is a company profile plus the booking module; a course platform is a web app plus subscriptions; a directory is a marketplace without checkout plus search. Combining a profile with modules avoids copying a whole new profile for each combination.

## Module list

| Module | File | Adds | Needs a backend |
|---|---|---|---|
| Booking and time slots | `booking.md` | Availability, slots, holds, confirmation, cancellation, reminders, no double bookings | Yes |
| Subscriptions and access | `subscriptions.md` | Plans, recurring billing through the payment gateway, entitlements, trials, failed payments | Yes |
| Search and filters | `search.md` | Text search, filters and facets in the URL, sorting, pagination, when to add a search service | Usually (a small static site can search in the browser) |
| Notifications | `notifications.md` | In-app, email, WhatsApp, and push messages from one notification record, with preferences | Yes |

Content editing (a CMS) works like a module too; it lives in `../integrations/cms.md` because it is also used by sites without a backend.

## How a module is used

1. **Brief.** `site-brief` reads the module's "Brief questions" when the user's answers point to it (for example "customers book a time", "monthly membership", "visitors search the catalog"), asks the ones not yet answered within the four-questions-per-message limit, and records the module under **Profile** as `- Modules: booking, notifications`.
2. **Architecture.** `architecture` merges the module's data model, status flow, routes, and integrations into `docs/architecture.md`, and adds the module's acceptance tests to the **Done when** column of the build plan items that implement it.
3. **Build.** `build-feature` follows the module's rules; the module's tests are written first, as for any feature that touches money, personal data, or authentication.
4. **Review.** Both audits add the module's review checklist to the profile's.

A module never decides the stack. When a module needs something the chosen stack does not have (for example a database for booking on a static site), the depth and stack are revisited with the user and the change goes into `docs/decisions.md`.

## Writing a new module

Copy the structure of an existing module: when to use it, brief questions, data model, status flow, rules, routes and screens, integrations, tests that prove it, review checklist, and common mistakes. A module describes one capability; if it needs its own pages, roles, and audience, it is a profile instead.
