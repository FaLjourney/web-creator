---
name: build-feature
description: Builds one web application feature end to end (migration, server logic, validation, authorization, UI, and tests) following docs/architecture.md. Use when the user asks for a feature with data, accounts, or integrations, such as sign-in and roles, product management, cart, checkout, payments, orders, payouts, or bookings. Not for content-only pages (use build-page), the overall data model (use architecture), or a security review (use audit-backend).
argument-hint: "[feature name]"
---

# Building a feature

Requested feature: $ARGUMENTS (empty = the next unfinished `feature` item in the build plan in `docs/architecture.md`).

**Contract check on entry.** When `docs/site-brief.md` holds an autonomous `## Execution` contract that the user has not approved or re-confirmed in this session's conversation (a new session, a cloned project, this skill called directly), act on none of its permissions: show the summary and ask once, as in "Approval in this session" in `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`, and work `guided` until the user says yes.

## Parallel mode

Truly separate features (they do not change the same tables, endpoints, or components, and do not depend on each other in the Depends on column of the build plan) may be built at the same time by the `web-creator:feature-builder` agent. For example product reviews and an admin help page. Follow `${CLAUDE_PLUGIN_ROOT}/references/parallel.md`:

- Authentication, roles, and core payments are always built sequentially in the main session.
- Before the batch, the main session creates the migrations for every feature in the batch one at a time and runs them, prepares shared components, and gets plan approval for features involving money, personal data, or authentication (in an autonomous run, the plans are recorded as in step 1, and parallel work needs the contract's `Parallel work: allowed`).
- The builders have no shell, so the tests-first rule of step 2 stays in the main session: for each feature involving money, personal data, or authentication, it writes the access-denied test and the most important edge-case test, runs them, and confirms they fail because the feature does not exist yet. Those test files go in the delegation prompt as read-only, not in the builder's file list.
- Launch at most 4 feature-builders in one message. Each delegation prompt holds the five items under "Launching" in `${CLAUDE_PLUGIN_ROOT}/references/parallel.md`: the item and its entry in `docs/architecture.md`, its file list, the prepared migrations and components with the approved plan and the read-only tests, the completion criteria with the commands the main session will run, and the request for a report in the agent's format.
- After the batch, the main session runs step 4 below (verify and record) for every feature, including the full test suite and `audit-backend` for features that touch sign-in, permissions, money, or personal data.

## 1. Plan

Read the item in `docs/architecture.md` (roles, data model, status flow, endpoints), the relevant parts of the profile, and `docs/stack.md`. Also read the existing code in the same area (models, services, components, tests) and follow its patterns. Follow `${CLAUDE_PLUGIN_ROOT}/references/lean-code.md`: find every place the change touches, and choose the smallest complete change. Before using a library or service API, check its latest documentation (through the Context7 MCP when available). For Supabase stacks, use the `supabase-postgres-best-practices` skill when available while designing tables, indexes, and RLS policies. Write a short plan:

- Data changes: tables, columns, indexes, migrations.
- Server logic: services or actions, endpoints, queue jobs.
- Authorization: who may do what, and the ownership rules.
- UI: the pages and components involved.
- Tests: the scenarios to test.
- Edge cases: invalid input, access without permission, duplicate requests, third-party service failures.

For features involving money, personal data, or authentication (payments, payouts, refunds, sign-in, bank account changes), show the plan to the user in simple language and get approval before writing code. Other features can be built right away.

In an autonomous run ("Depth full" in `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`), the plan for such a feature goes into `docs/run-log.md` instead of waiting, but only when every decision it relies on (provider, roles, ownership, retention, refunds) is already in the brief or `docs/architecture.md`; a decision that is not is an `undecided` stop. Tests still come first. Only sandbox or test keys and made-up data are used: a live key, a real payment, production personal data, or a secret the user has not set is a stop, never a workaround.

## 2. Build it as a vertical slice

Work in order: migration and model, server logic, UI, then tests. The feature is done only when every layer works. Create and change files with the Write and Edit tools, not shell heredocs, `sed -i`, or `node -e`, so the security hook and type checking see every change.

For features involving money, personal data, or authentication, write the access-denied test and the most important edge-case test **before** implementing, run them, and confirm they fail because the feature does not exist yet. After implementing, the same tests must pass. This proves the tests really test the feature.

Required rules:

- Validate all input on the server, with the validation mechanism from `docs/stack.md`.
- Check authorization by role **and** ownership in every action and query, not only in the UI.
- Changes that touch several rows or tables (checkout, stock, balances) run in one database transaction.
- Money is stored as an integer in the smallest unit or as a decimal, never as a float. Prices and totals are recalculated on the server.
- Third-party integrations use the official SDK or API in sandbox mode, with keys from environment variables. Check the service's latest documentation before writing code.
- Payment, refund, and payout features follow `${CLAUDE_PLUGIN_ROOT}/references/integrations/payments.md`: one provider interface, one adapter per provider chosen in the brief, and standard events. Order logic never calls a provider SDK directly. The payment slice includes the reconciliation import and comparison from `${CLAUDE_PLUGIN_ROOT}/references/integrations/reconciliation.md`, tested with planted differences and a clean period.
- Controls from the `## Threats and abuse` table of `docs/architecture.md` that belong to this feature are built with it, each with the test named in the table.
- Webhooks: verify the signature, process idempotently, record received events, and respond quickly, then do heavy work in a queue.
- Slow work (email, image processing, syncing) runs in a queue.
- An import of data from another system follows `docs/data-migration.md` and "Import scripts" in `${CLAUDE_PLUGIN_ROOT}/references/migration-cutover.md`: a dry-run mode, upsert on the source ID, batches in transactions with checkpoints and resume, quarantine with source IDs only, counts that add up, and no secrets or personal data in logs. Its tests include a second run that creates nothing and a resume after a stopped batch.
- Feature flags and experiment variants from `docs/experiments.md` follow "Assignment" and "Building variants" in `${CLAUDE_PLUGIN_ROOT}/references/experiment-design.md`: the variant is decided on the server or at the edge and stays the same for the unit, prices and entitlements are always recalculated on the server, events fire the same way in every variant, and the code carries `TODO(shortcut): experiment <ID>; remove by <date>`.
- Email follows `${CLAUDE_PLUGIN_ROOT}/references/integrations/email.md`: sent after the action is saved, never blocking the user, at most once per message (a unique key such as order and kind), through the provider chosen in `docs/architecture.md`, and caught locally in development (for Supabase, Mailpit).
- Features that store personal data match `docs/privacy.md`: only the fields listed there, the stated retention, and a working deletion path. Add a row there first when a feature needs new personal data, and tell the user.
- Server-side analytics events (for example `purchase` or `sign_up`) fire after the database change succeeds, without personal data in their properties.
- Status changes follow the flow in `docs/architecture.md` and their history is recorded.
- Add sample data to the seeder so the feature can be tried locally.
- Add new environment variables to `.env.example` without values.
- Simple solutions with a known limit are marked `TODO(shortcut): <the limit>; upgrade when <condition>`.

## 3. Tests

At minimum, for every feature:

- One success-path test.
- One access-denied test (a user without the role, or not the owner of the data).
- One test for the most important edge case (for example out of stock, a webhook sent twice, invalid input).

Behavior that depends on time (caches, expiry, scheduled jobs, rate limits) is tested with a fake clock or an injected time source, not by waiting in real time. When a check uses a local server, read the server's log as well as the HTTP status: a 200 response can hide a failed upstream request.

Run the test command from `docs/stack.md` until it passes.

## 4. Verify and record

1. The build, lint, and test commands from `docs/stack.md` pass. Pass: the test run exits with code 0 and its output lists the new success, access-denied, and edge-case tests.
2. Try the flow on the dev server when a browser tool is available (for example the Playwright MCP), including with two different test accounts for features with data ownership. For a feature with a user interface, run the first-page visual loop from the `build-page` skill on the feature's main flow, including its empty, loading, and error states: the full loop for the first feature of each kind of screen (the first form flow, the first table or dashboard), and screenshots at 360 and 1280 px with one polish round for later ones. Without a browser tool, say plainly that the visual check was not done, as `build-page` describes. Flows with sticky or step-by-step storytelling follow the `scroll-motion` skill and its scroll checks; forms, checkout, tables, and dashboards stay free of decorative scroll effects. For the profile's core flows (for example sign-up, checkout, or booking), add one end-to-end test with the tool from `docs/stack.md` (for example Playwright Test) when the stack already uses it, or offer to add it.
3. For features that touch sign-in, permissions, money, or personal data, run `web-creator:audit-backend` scoped to that feature and fix Critical findings before moving to the next item.
4. Check every Done when criterion of the item; each one needs a passing test or a recorded check.
5. Set the item's Status in the build plan to `done` and fill its Evidence in one line: the test command, the number of tests passed, and the names of the access-denied and edge-case tests. An item without evidence stays `in progress`. If any decision differs from `docs/architecture.md`, update that document and add an entry to `docs/decisions.md`.

## Gotchas

Each item is symptom, then cause, then fix.

- **A user can open another user's data by changing an ID in the URL** → the query checks the role but not ownership. → Filter by the owner in every query and action, and keep the access-denied test.
- **An order is marked paid twice, or a payment never updates the order** → the webhook is not idempotent, its signature is not verified, or it points to the wrong URL. → Verify the signature, record each event ID once, and test by sending the same webhook twice.
- **The access-denied test passes before the feature exists** → it tests the wrong thing, for example a route that does not exist yet. → Run it before implementing and confirm it fails for the right reason.
- **Migrations conflict after a parallel batch** → a feature-builder wrote its own migration. → The main session writes and runs all migrations before the batch.
- **Pressing the button twice creates two records** → no duplicate protection. → Disable the button while submitting and add a unique constraint or idempotency key on the server.
