# Website profiles

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

A profile holds the decisions that are usually right for one kind of website: additional brief questions, user roles, pages, core features, data model, integrations, characteristic UI components, and an additional review checklist. The `site-brief` skill chooses the profile, and the other skills read it.

## Profile list

| Profile | File | Main traits | Needs a backend |
|---|---|---|---|
| Landing page | `landing-page.md` | One page, one goal, a campaign or product | No (forms can go through a service) |
| Company profile | `company-profile.md` | 4 to 8 pages of business information | No, or minimal |
| Portfolio | `portfolio.md` | Work, profile, contact | No |
| Blog or content site | `blog.md` | Regular articles, categories, SEO | Optional (CMS) |
| Online store | `online-store.md` | One seller, catalog, cart, checkout | Yes |
| Goods marketplace | `marketplace.md` | Many sellers of physical or digital goods, commission, payouts | Yes |
| Services and requests marketplace | `marketplace-services.md` | Two sides: service providers and service seekers, offers, funds held until done | Yes |
| Web app or SaaS | `web-app.md` | Accounts, dashboard, user-owned data | Yes |
| Booking and appointments | `booking.md` | Services, availability, time slots, reminders, a staff calendar | Yes (or static with an outside booking link) |
| Online courses | `courses.md` | Courses and lessons, paid or subscribed access, progress | Yes |
| Events and tickets | `events.md` | Ticket types with capacity, registration or paid tickets, check-in | Yes (or static with an outside registration form) |

## Kinds not on the list

1. Choose the closest profile as the base. Examples:
   - Directories or listings (property, jobs, small businesses): `marketplace.md` without cart and checkout, plus the search module.
   - Freelance platforms, private tutoring, home services, or personal shopping services: `marketplace-services.md`.
   - Memberships or clubs: `web-app.md` plus the subscriptions module.
   - Restaurants with table reservations: `company-profile.md` plus the booking module.
2. Copy `_template.md` to `docs/profile.md` in the project, fill in the parts that differ from the base profile, and tell the user which base profile was used.
3. If that kind of site will be built often, the plugin owner can save it as a new profile in this folder and add it to the table above.

## Capability modules

Booking, subscriptions, search and filters, and notifications are modules in `<plugin>/references/modules/` that can be added to any profile that needs them, recorded on the brief's `- Modules:` line. Use a module before inventing a new profile: a dental practice whose site is mostly information is a company profile plus the booking module; when booking is the main purpose of the site, use the booking profile, which already includes the module.

## Combining profiles

One site may use one main profile plus parts of other profiles, for example a marketplace with a blog. Record it in the brief, for example: `Profile: marketplace (main), blog (content part)`.
