# Profile: Web app or SaaS

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

An account-based application where users manage their own data through a dashboard, for example a booking system, a small CRM, an internal tool, or a subscription service.

## Additional brief questions

1. What main problem does it solve, and what are the three tasks users do most often?
2. Is data owned per user, per team or organization (multi-tenant), or shared by everyone?
3. What roles exist, and how do their permissions differ?
4. Are there payments or subscriptions? Which gateway?
5. Are notifications (email, WhatsApp, push), data export, or an API for third parties needed?
6. Expected number of users and amount of data within a year.

## Roles

| Role | Can do |
|---|---|
| Visitor | Landing page, pricing, sign up |
| Member | Core tasks inside their team or account |
| Team admin | Manage members, roles, team billing |
| Platform admin | Manage all tenants, support, reports |

## Pages

- Public: landing, features, pricing, FAQ, sign in, sign up, forgot password, terms and conditions, privacy policy
- Application: summary dashboard, list and detail pages for every main entity, create and edit forms, account settings, team and member settings, billing (when paid)
- Platform admin: users, tenants, activity log

## Features

- **MVP**: authentication, roles, CRUD for the core entities, a simple dashboard, transactional email, account settings.
- **Later**: team invitations, paid subscriptions, audit log, export and import, public API, real-time notifications, two-factor authentication.

## Core data model

`USER`, `ORGANIZATION` (when multi-tenant), `MEMBERSHIP` (user, organization, role), the domain's core entities with an `organization_id` column, `SUBSCRIPTION` and `INVOICE` (when paid), `AUDIT_LOG`.

## Status flows

Define them for the domain's core objects (for example a booking: `requested` → `confirmed` → `completed` or `cancelled`). For subscriptions: `trial` → `active` → `past_due` → `cancelled`.

## Common integrations

| Need | Example services | Notes |
|---|---|---|
| Subscriptions | Xendit (recurring), Stripe Billing, or others | Follow `<plugin>/references/integrations/payments.md`; subscription status comes from webhooks |
| Email | A transactional email service | Through a queue (`<plugin>/references/integrations/email.md`) |
| Files | Object storage | Signed URLs for private files |
| Error monitoring | An error tracking service | On from the first production release |

## Characteristic UI components

AppShell (sidebar and topbar), DataTable with sorting, filters, and pagination, Form with validation, confirmation Dialog, Toast, EmptyState, Skeleton, StatCard, Breadcrumb.

## Security and compliance

- Every query is limited to the tenant or data owner (prevent leaks between tenants).
- Authorization per action, not only by hiding buttons.
- Rate-limited authentication; a 2FA option for admins.
- Export and deletion of user data according to personal data protection rules.

## SEO and performance

Only public pages need SEO. Application pages get `noindex`. Performance focuses on dashboard load time and indexed queries.

## Additional review checklist

- [ ] Users of tenant A cannot access tenant B's data through the URL or the API.
- [ ] Every application page has loading, empty, and error states.
- [ ] Destructive actions ask for confirmation.
- [ ] The `## Threats and abuse` table covers account takeover, trial and sign-up abuse, mass export, and expensive endpoints (`<plugin>/references/threat-model.md`), each with a passing test.

## Common mistakes

- Forgetting to filter by `organization_id` in one query.
- Authorization only in the UI.

## Suitable stacks

Recommended: Next.js + Supabase. Alternatives: Laravel, Django, or a separate API backend with a SPA frontend.
