---
name: architecture
description: Designs the architecture of a website that needs a backend, covering roles and permissions, data model, status flows, routes and API, third-party integrations, non-functional needs, and build order, then saves it to docs/architecture.md. Use after the brief for an online store, marketplace, web app, or any site with sign-in, payments, or a database. Not for choosing the stack, pages, or look (use site-brief) or for writing feature code (use build-feature).
---

# Architecture

Read `docs/site-brief.md`, `docs/stack.md`, the profile file in `${CLAUDE_PLUGIN_ROOT}/references/profiles/` (or `docs/profile.md` for a custom profile), and every module named on the brief's Modules line in `${CLAUDE_PLUGIN_ROOT}/references/modules/`. Merge each module's data model, status flow, routes, and integrations into the design, and add its "Tests that prove it" to the Done when column of the items that implement it. The profile is a starting point, not the final answer: adapt it to the user's answers in the brief.

For a site without a backend (a static landing page, portfolio, company profile, or blog), write "Architecture: not needed" in the Progress section of the brief and skip this skill.

## Before writing

1. If the project already has code, explore it first: folder structure, existing models and migrations, the authentication pattern, and naming conventions. Note 5 to 10 key files to use as references. The new design follows the existing patterns unless there is a strong reason not to.
2. List the open questions that affect the design, for example where the MVP scope ends, what happens when a payment fails or is cancelled, who resolves disputes, which data is required and which is optional, and integrations whose details are still unclear. Ask the user in simple language and wait for the answers. Do not fill these gaps with silent assumptions.
3. If several separate things need research (for example several parts of the existing code, or the official documentation of payment, shipping, and email providers), that research may be done at the same time by several sub-agents, one topic each, launched in one message. Follow the "Read-only work" section of `${CLAUDE_PLUGIN_ROOT}/references/parallel.md`, including the quota approval. For one or two small topics, do the research directly without sub-agents.
4. For every major decision (for example the flow of funds, the role model, or how search works), choose one recommendation and name one main alternative with its trade-off in one sentence.

## Contents of docs/architecture.md

1. **Summary**: one paragraph on what is being built, the MVP scope, and the stack.
2. **Roles and permissions**: a matrix of roles against actions (view, create, update, delete, special actions) per entity. Write ownership rules explicitly, for example "a seller can only update products whose `store_id` they own".
3. **Data model**: a mermaid `erDiagram` with the important columns, types, relations, and indexes. Apply the profile's data model rules (money is never a float, a copy of the price on order items, a ledger for balances, soft delete). When the site replaces an old system whose data moves, every migrated entity keeps its source ID (a `source_id` column with a unique constraint, or a mapping table) and the import jobs become build plan items, planned with the `data-migration` skill (`${CLAUDE_PLUGIN_ROOT}/references/migration-mapping.md`).
4. **Status flows**: a mermaid `stateDiagram-v2` for every object that has a status (order, payment, payout, booking), with who or what triggers each transition.
5. **Routes and API**: a table of pages (path, role, data shown) and a table of endpoints or actions (method, path or name, role, input, output). Follow the conventions in `docs/stack.md`.
6. **Integrations**: a table of third-party services with purpose, sandbox mode, environment variable names (without values), and webhook endpoints. When there are payments, design the payment layer following `${CLAUDE_PLUGIN_ROOT}/references/integrations/payments.md`: the providers chosen in the brief, the provider selection rule, the flow-of-funds model, the `payments` and `payment_events` tables, and the scheduled reconciliation with the provider from `${CLAUDE_PLUGIN_ROOT}/references/integrations/reconciliation.md` (a `gateway_transactions` table and a daily job). Email follows `${CLAUDE_PLUGIN_ROOT}/references/integrations/email.md` (a transactional provider, the sending domain, a queue or background job, no duplicate sends, the bounce webhook; for Supabase Auth, custom SMTP before real users). Shipping, maps, and file uploads follow `${CLAUDE_PLUGIN_ROOT}/references/integrations/shipping.md`, `maps.md`, and `file-storage.md` in the same folder. A site with more than one content language follows `${CLAUDE_PLUGIN_ROOT}/references/i18n.md` for URLs and where translations are stored. Analytics events from the brief's measure of success follow `${CLAUDE_PLUGIN_ROOT}/references/integrations/analytics.md`. When people who do not code edit content, the editing path follows `${CLAUDE_PLUGIN_ROOT}/references/integrations/cms.md`.
7. **Non-functional**: authentication and session method, rate limits, file storage, queues and scheduled jobs, email, logging and error monitoring, database backups and what they do not hold (for example files in storage), expected load as numbers with the light load test target (`${CLAUDE_PLUGIN_ROOT}/references/load-testing.md`), and the migration rule: expand then contract, and a down script or a forward fix for every risky migration (`${CLAUDE_PLUGIN_ROOT}/references/recovery.md`). These feed the `operate` skill after launch.
8. **Threats and abuse** (depth `full`): a `## Threats and abuse` table of the likely abuse per core flow, with likelihood, impact, control, and test, written with `${CLAUDE_PLUGIN_ROOT}/references/threat-model.md`. Every High impact row adds its control to the build plan and its test to that item's Done when.
9. **Build plan**: an ordered list of vertical slices (each item is finished from the database to the UI and tests), starting with the foundation (authentication and roles), then the profile's core flow, then supporting features. Tag every item as `page` (built with `build-page`), `feature` (built with `build-feature`), or `3d` (an element from the 3D elements table in the brief, built with `add-3d` after the page that holds it). Use the columns `| # | Item | Tag | Depends on | Done when | Status | Evidence |`. **Depends on** lists the items that must be finished first and decides which items may be built at the same time. **Done when** holds the acceptance criteria: two to four checks someone else could repeat, for example "buyer A gets access denied on buyer B's order (test)" or "webhook sent twice marks the order paid once (test)". **Status** is `not started`, `in progress`, or `done`, in English so the project check can read it. **Evidence** stays empty until the item is done, then holds the check command and its result.

When the site stores personal data, also write `docs/privacy.md` from the template in `${CLAUDE_PLUGIN_ROOT}/references/privacy.md`: every piece of personal data with its purpose, storage, access, retention, and deletion path, and every service that processes it. The build plan then includes the privacy notice page, the account or data deletion path, and consent where the brief's countries require it.

Example start of a build plan for a marketplace: authentication and roles, store onboarding, product management, catalog and search, cart, checkout and payment (sandbox), seller orders and shipping, reviews, balance and payouts, admin panel, information pages.

## After writing

1. Show the user a summary (roles, main entities, status flows, and the build plan) in simple language, and explain terms like table, relation, or webhook the first time they appear. Ask for approval; anything involving money or personal data must be approved explicitly.
2. Add every environment variable name to the list that `scaffold` will later use for `.env.example`.
3. Check the document yourself: every page in the sitemap of the brief appears in the Routes table; every build plan item has a tag (`page`, `feature`, or `3d`), a Depends on value, Done when criteria, and a Status; every role in the brief appears in the permissions matrix; every integration has its environment variable names; when personal data is stored, `docs/privacy.md` exists and every data row has a deletion path; at depth `full`, the threats table exists and every High impact row has a control and a test in the build plan. Pass: nothing is missing.
4. Tick **Architecture** in the Progress section of the brief. If the architecture changes the approved brief (for example a page or a feature moves to "Later"), update the brief and add an entry to `docs/decisions.md` as described in the `new-site` skill.

## Gotchas

Each item is symptom, then cause, then fix.

- **One user can see or change another user's data later** → ownership rules were left implicit. → Write the ownership rule per entity in the permissions matrix, for example "only rows where `buyer_id` is the signed-in user".
- **Orders or payments get stuck in a status** → the status flow has no path for failure, cancellation, or expiry. → Draw every transition, including the ones triggered by webhooks and scheduled jobs.
- **Nothing in the build plan can be built in parallel** → items were not split by the files and tables they touch. → Keep vertical slices small and fill in Depends on honestly.
- **An item is called done but nobody can say what was checked** → the build plan had no acceptance criteria. → Fill Done when for every item before building, and Evidence when it is done.
- **A design gap is discovered mid-build** → an open question was filled with a silent assumption. → Ask the user during "Before writing" and record the answer.
