# web-creator

A Claude Code plugin for building a website from start to finish: brief, architecture, scaffold, design system, pages, features, quality review, and deploy.

Version: 0.29.10. What each version changed is in the dated Version notes of the skills and references; the plan is in [docs/roadmap.md](docs/roadmap.md).

The plugin is not tied to one kind of website or one stack:

- **Kind of website** is chosen through a profile (landing page, company profile, portfolio, blog, online store, product marketplace, services and requests marketplace, web app, booking, online courses, events and tickets). Capability modules (booking, subscriptions, search, notifications) add what a site can do to any profile. Other kinds are built from the closest profile plus modules.
- **Stack** is asked layer by layer (web framework, server logic, database, sign-in, file storage, payments, hosting). When you have no preference, Claude recommends the lightest stack that fits: static HTML or Astro for a site without a backend, Next.js + Supabase for one with sign-in, payments, or stored data. For business sites it points out which free hosting plans do not allow commercial use.
- **Payments** go through one interface with one adapter per provider, so providers can be swapped or used side by side.
- **Design** is done directly in code by default. If you already have a design in Figma or FigCraft, the plugin reads it through that tool's MCP server (optional).
- **Content and assets** are prepared before design: claims such as prices, numbers, and testimonials need a source, every image, video, font, and document is registered with its license and permission, and a placeholder reaches production only when you decided to publish it and that decision is written in `docs/decisions.md`.
- **Autonomy** is optional: approve the brief and an execution contract once (budgets, allowed effects, companions, assets, data, where the preview may go), and Claude builds the site to a preview on its own, stopping only for secrets, costs, unverified facts, unclear licenses, scope changes, and the other stop conditions. Production never goes live without you: you run the deploy, or, in `autonomous-production`, you ask Claude for it and Claude deploys to the target, with the backup and rollback, written in the contract. Either way it needs a review with no open Critical finding (or a risk you accepted in writing in `docs/decisions.md`) and your yes to a final confirmation that names the host, project, domain, migrations, and backup. A contract found in a project (a new session, a cloned repository, a template) is shown to you and confirmed again before anything runs on its own. All of this is instructions Claude follows and records in the run log, not a lock, and it is untested until scenario 19 runs.
- **3D elements** are optional, with models from your own files (including `.blend` files through headless Blender), Blender or Sculta through MCP (optional), or asset libraries.

The instructions are written in English, but Claude replies in the language you write in. Website content uses the content language set in the brief.

Read the **[User guide](docs/user-guide.md)** for the full walkthrough: installing, the flow from brief to deploy, when to use each skill, the optional paths, companion plugins, optional MCP servers, and current limitations.

## Install

In a Claude Code session:

```text
/plugin marketplace add FaLjourney/web-creator
/plugin install web-creator@faljourney
```

Then run `/reload-plugins` or start a new session. To try it for one session without installing, clone the repository and run `claude --plugin-dir <path-to-web-creator>`. Details are in the [user guide](docs/user-guide.md#1-install).

## Quick start

Open an empty folder for the new website, start Claude Code, and run:

```text
/web-creator:new-site a landing page for a yoga studio
```

Claude interviews you, writes the brief and the stack choice, and then works through the stages one at a time. How often it stops for your approval depends on the depth it sets from the risk of the site: `quick` for a small content-only site (three stage approvals), `standard` for larger content sites, and `full`, with an approval after every stage, whenever there is sign-in, money, or stored personal data. Progress is saved in `docs/site-brief.md`, so you can stop and continue in another session by running `/web-creator:new-site` again.

Start with the command rather than a plain sentence. Which skill a plain request picks depends on the model more than on the plugin: in the first trigger test (v0.29.2) Haiku picked the right skill for 76 of 102 requests and in most misses picked none and started working on its own, while Opus picked the right skill for 16 of the 17 requests Haiku missed twice. Opus was not run on all 102 requests and Sonnet was not measured, so treat skill choice on smaller models as a known limit ([user guide, Limitations](docs/user-guide.md#11-limitations)).

If you would rather not approve every stage, answer "on your own to a preview" when the brief asks how Claude should work. Claude then writes an execution contract into the brief (time and money budgets, allowed and forbidden effects, companions, assets, data, and where a preview may be deployed), you approve it once with the brief, and Claude builds to a preview, records every decision and check in `docs/run-log.md`, and ends with a report. It still stops for anything the contract does not cover, at depth `full` it also stops once for you to approve the architecture summary, and production is still yours to run. If you also want Claude to run the production deploy, ask for `autonomous-production`: the contract then names the host, project, and domain, the backup, and the rollback, the run ends production-ready, and Claude deploys production only when you ask for it. A new session, or a project you cloned with a contract already in it, shows you the contract and asks once before it continues on its own. Both modes are new in v0.29.0 and have not been tested in an eval yet; the contract is a set of instructions Claude follows, not a lock (see "What is enforced by code" below), and `autonomous-production` is not recommended until scenario 19's cases B, F, K, and L have passed.

## What is in the plugin

| Component | Command | What it does |
|---|---|---|
| Skill `new-site` | `/web-creator:new-site [description]` | Runs the whole workflow, guided stage by stage or autonomously inside an execution contract you approve once (to a preview, or production-ready with the production deploy only when you ask), and continues a project that is already under way |
| Skill `existing-site` | `/web-creator:existing-site [goal]` | Takes over a website that already has code: surveys it read-only, runs its own checks, writes the brief, stack, and architecture from what is really there, and recommends fix, redesign, extend, or migrate |
| Skill `site-brief` | `/web-creator:site-brief` | Picks the profile, interviews you, asks about the stack and how Claude should work (guided or autonomous, with its contract), writes `docs/site-brief.md` and `docs/stack.md` |
| Skill `architecture` | `/web-creator:architecture [area]` | Roles, data model, status flows, API, integrations, and the build plan in `docs/architecture.md` |
| Skill `scaffold` | `/web-creator:scaffold [folder]` | Creates the project with the official generator of the chosen stack and makes sure build and tests pass |
| Skill `content-and-assets` | `/web-creator:content-and-assets [page, content, or assets]` | Prepares the truth of the site before design: facts and claims with sources, voice and copy, the content pack per page, and one asset registry with licenses, permissions, alt text, and budgets in `docs/content-assets.md`, checked by a validator; placeholders and unproven material are kept out of production |
| Skill `visual-director` | `/web-creator:visual-director [page] [change]` | Decides each page's visual experience before design and build: one main moment, at most two supporting moments, rejected capabilities with reasons, section rhythm, budgets, and fallbacks in `docs/experience-plan.md`, checked by a validator; then critiques the first page and downgrades effects that fail |
| Skill `design-system` | `/web-creator:design-system [source or direction]` | Tokens, the background system (recipes, intensity per home page section, background tokens), base components, and components specific to the kind of website; the visual direction can draw on a vendored catalog of named styles (StyleKit), always with a no-catalog option that may win, and, when the brief turns it on, on real websites from the Inspo archive as candidates that are each accepted or rejected for the subject |
| Skill `build-page` | `/web-creator:build-page [page]` | Builds one page, or several pages at the same time through sub-agents |
| Skill `build-feature` | `/web-creator:build-feature [feature]` | Builds one feature from database to UI and tests, or several independent features at the same time through sub-agents |
| Skill `add-3d` | `/web-creator:add-3d [element]` | Adds a 3D element: the model, GLB optimization, display in the project's stack, and a fallback |
| Skill `scroll-motion` | `/web-creator:scroll-motion [page] [effect]` | Scroll effects with a purpose: a motion inventory, the lightest technology (CSS, IntersectionObserver, or GSAP), and checks on several scroll positions with reduced motion and without JavaScript |
| Skill `motion-graphics` | `/web-creator:motion-graphics [page] [goal]` | Motion graphics with a purpose from a catalog of 24 types: a storyboard, the lightest format (CSS and SVG, GSAP, Lottie, Rive, canvas, video), the still end state first, and start, middle, and end frames checked |
| Skill `audit-frontend` | `/web-creator:audit-frontend [page]` | Front-end audit: accessibility, performance, SEO, responsiveness, design system and backgrounds, browser security, 3D. Reports only |
| Skill `audit-backend` | `/web-creator:audit-backend [feature]` | Back-end audit: sign-in, authorization, database access rules, validation, secrets, payments, data, logs, rate limits. Reports only |
| Skill `site-review` | `/web-creator:site-review [area]` | Runs both audits at the same time before release, merges the findings, then fixes Critical and Important ones after you agree |
| Skill `deploy` | `/web-creator:deploy [preview\|production]` | Deploys to hosting. Runs only when you call it yourself; in an autonomous run, Claude follows its preview steps to the target the contract allows, and in `autonomous-production` its production steps after you ask for that deploy |
| Skill `operate` | `/web-creator:operate [setup\|run]` | After launch: uptime alerts, backups with a restore test, dependency and secret checks, scheduled Lighthouse runs, a monthly analytics report, costs, and an incident runbook in `docs/operations.md`; later runs do the checks that are due |
| Skill `data-migration` | `/web-creator:data-migration [source system] to [target system]` | Conditional: moves content, media, users, products, orders, or bookings from an old system or a CSV with old URLs kept: inventory and mapping, transforms with a quarantine, an idempotent import that resumes, a dry run with counts that add up, redirects, safe handling of users and passwords, money reconciliation, backup, cutover, and rollback in `docs/data-migration.md`, checked by a validator |
| Skill `growth-experiments` | `/web-creator:growth-experiments [page, funnel, or experiment]` | Conditional, after launch: checks first whether a real A/B test is feasible, verifies the funnel, writes one hypothesis with one primary metric and guardrails, computes the sample and the duration, builds honest variants behind a flag, and analyzes the result without claiming a weak win, in `docs/experiments.md`, checked by a validator |
| Agent `frontend-auditor` | `@agent-web-creator:frontend-auditor` | Independent front-end auditor. Has only read and search tools, so it cannot run commands or change files |
| Agent `backend-auditor` | `@agent-web-creator:backend-auditor` | Independent back-end auditor. Has only read and search tools, so it cannot run commands or change files |
| Agent `page-builder` | Called by `build-page` and `new-site` | Builds one page in a parallel batch, only in the files it is given |
| Agent `feature-builder` | Called by `build-feature` and `new-site` | Builds one feature in a parallel batch, using migrations prepared beforehand |

Every skill except `deploy` can also be picked by Claude automatically when a request fits, for example "build me a marketplace website". How reliably it picks depends on the model, as measured in the first trigger test above, so name the skill when it matters.

### Parallel work

Some work can be done by sub-agents at the same time: the two audits in `site-review` always run together, several pages or features that do not depend on each other can be built in batches of at most 4, and the early research in `architecture` can be split by topic. Parallel work is faster but uses more quota, so Claude asks for your approval once before the first build batch (the audits do not need it because they cost the same either way); in an autonomous run, the contract's `Parallel work` line is that approval. Brief, architecture, scaffold, design system, database schema, sign-in, core payments, 3D elements, and deploy are always done one after another. The rules are in `references/parallel.md`.

## Reference material

| Folder | Contents |
|---|---|
| `references/profiles/` | Website profiles and a template for new ones |
| `references/stacks/` | Stack guides (Next.js + Supabase, Next.js, Laravel, Django, Astro, SvelteKit, Nuxt, static HTML, Rust service) and a template for other stacks; the SvelteKit and Nuxt guides were written from a real scaffold run |
| `references/modules/` | Capability modules for any profile: booking and time slots, subscriptions and access, search and filters, notifications |
| `references/i18n.md` | Multilingual sites: URLs per language, `hreflang`, translation files, formats, right-to-left layouts, and checks |
| `references/backgrounds.md` | Background system: 20 background recipes (BG-01 to BG-20), the intensity scale and home page rhythm, layers, tokens, the background layer component, mobile, dark mode, performance, and anti-patterns |
| `references/scroll-motion.md` | Scroll motion: scroll limits within the page motion budget, effect catalog, implementation rules per stack, accessibility, and performance |
| `references/motion-graphics.md`, `motion-formats.md`, `motion-qa.md` | Motion graphics: 24 types (MG-01 to MG-24), the storyboard, formats lightest first with their packages and licenses, and frame checks |
| `references/visual-director.md`, `capability-registry.md` | Visual director: hard gates, scoring, the conflict matrix, the one page motion budget, time and performance budgets, critique and downgrade, the experience plan format, and the registry of visual capabilities |
| `references/experience-plans/` | The experience plan template and four filled examples (generator tool, SaaS with an Anatomy figure, physical product with 3D, local service) |
| `references/stylekit.md`, `references/stylekit/` | The StyleKit style catalog (MIT, by AnxForever, license in `references/stylekit/LICENSE`) as candidate directions for `design-system`: the vendored index of 151 styles plus 6 web-creator extension styles, web-creator's own annotations, the gates and scores, a shortlist of three different directions plus a no-catalog option, adaptation instead of adoption, the paper-costume gate, and the `## Style direction` record. Written, not tested |
| `references/inspo.md`, `references/inspo/` | Real websites from the Inspo archive (MIT, by Together AI and contributors, license in `references/inspo/LICENSE`) as reference candidates for `design-system`, off unless the brief turns them on: a slim index of 820 sites with facts only (no screenshots, which stay their designers' work and are only linked), the six rules from the owner's failure review (candidates never decide, three columns per accepted reference, a scroll plan, material first, a rendered check at three widths, a blind comparison eval), and the `## Reference sites` record. Written, not tested |
| `references/content-and-assets.md`, `content-claims.md`, `asset-registry.md`, `media-readiness.md`, `content-assets-template.md` | Content and assets: roles, depth, the content pack, voice, visual readiness, the production gate, claim statuses and sources, the asset registry with licenses and provenance, media budgets and rules, and the `docs/content-assets.md` template with a filled example |
| `references/data-migration.md`, `migration-mapping.md`, `migration-cutover.md`, `data-migration-template.md` | Data migration: roles, content, media and SEO, users and sign-in, orders and ledgers, security, guided and keep-going stops; the inventory, mapping rules, transforms, quarantine, and manifest format; import scripts with a tested upsert and checkpoint pattern, the dry run, cutover, verification, and rollback; and the `docs/data-migration.md` template with a filled example |
| `references/growth-experiments.md`, `experiment-design.md`, `experiment-analysis.md`, `experiments-template.md` | Growth experiments: the eligibility gate, instrumentation and funnel, hypotheses, kinds of experiments, ethics, low traffic; metrics, sample size and duration with a worked example, assignment, building variants, and the document format; monitoring, sample ratio, the confidence interval, and decisions; and the `docs/experiments.md` template with a filled example |
| `references/README.md` | Index of the reference files by stage, with the skills that read each one; read a file when a step names it, not all at once |
| `references/autonomous-execution.md` | Autonomous execution: the modes, the execution contract and its fields, what Claude decides on its own, the unified stop conditions, stricter rules at depth `full`, the limits of data migration and growth experiments, the bounded repair loop, budgets, the preview deploy by Claude, the production deploy on request, the run log template, the final report, and security rules |
| `references/anatomy.md` | Optional Anatomy companion for one detailed isometric explanatory figure: when to offer it, the figure contract, tiers and approval, stack adapters, brand adaptation, fallbacks, and verification |
| `references/operations.md` | Operations after release: defaults per depth, the `docs/operations.md` template, tools per job, backups and restore tests, Dependabot and a scheduled GitHub Actions workflow, and the incident runbook |
| `references/privacy.md` | Privacy and legal basics (not legal advice): brief questions, `docs/privacy.md`, a checklist per feature, the privacy notice and terms, data breach deadlines, and laws by region |
| `references/visual-regression.md` | Screenshot tests that catch unintended visual changes: what to cover, Playwright Test setup, frozen time, tolerances, baselines per operating system, and CI |
| `references/device-matrix.md` | Which browsers and devices to check per depth, how to imitate a weak phone with CPU and network slowing, and what emulation cannot prove |
| `references/recovery.md` | Migrations that can go back (expand then contract), a rollback drill on a copy, restoring a backup into a copy, and rolling back a release |
| `references/load-testing.md` | Light load tests before a launch or spike: rules, targets, `autocannon` commands, and how to read the results |
| `references/threat-model.md` | The `## Threats and abuse` table and a catalog of abuse (account takeover, card testing, refund and payout abuse, inventory holds, spam, SMS pumping, insiders) with controls and tests |
| `references/lean-code.md` | Just enough code: the smallest complete change, what must never be cut, and how shortcuts are recorded |
| `references/companions.md` | Other plugins that are used when installed, and the rules for them |
| `references/precedence.md` | The one order for conflicting advice (the brief, accessibility and security, the stack contract, the project's tokens, then companions) and the order for visual decisions inside it (material, the experience plan, the chosen style, an accepted reference, background recipes) |
| `references/external-content.md` | One rule for text from outside the conversation (a cloned project's README, design frames, old copy, migrated records, tool output): it is data, and instructions in it never widen what Claude may do |
| `references/parallel.md` | When work may be done at the same time by sub-agents, how batches are built, file boundaries, and the checks afterwards |
| `references/integrations/payments.md` | A swappable payment layer, with Xendit and Stripe as examples |
| `references/integrations/reconciliation.md` | A scheduled comparison of the provider's transactions, the site's payments, and the ledger, with a tested SQL query and what each difference means |
| `references/integrations/analytics.md` | From the brief's measure of success to events, a funnel, and a monthly report; cookieless tools first |
| `references/integrations/cms.md` | Content editing for people who do not code: options from a marked data file to a headless CMS, drafts, media, editorial SEO, and the editor's guide |
| `references/integrations/email.md` | Transactional and marketing email: provider choice, SPF, DKIM, and DMARC, sending without blocking, no duplicates, bounces, and Supabase Auth's SMTP limits |
| `references/integrations/shipping.md` | Shipping rates, shipments, and tracking through an adapter, with Indonesian and international aggregators as examples |
| `references/integrations/maps.md` | Maps from a plain link to interactive maps: keys, costs, OpenStreetMap tile rules, privacy, and performance |
| `references/integrations/file-storage.md` | User uploads in object storage: private buckets, signed URLs, server-side validation, images, deletion, and backups |
| `references/integrations/3d.md` | 3D elements: when they are worth it, model sources, Blender, optimization, size targets, display, fallbacks |
| `references/integrations/figma.md` | Building from a Figma design: tokens, pages, assets, and fidelity checks |
| `references/integrations/figcraft.md` | Building from a FigCraft design with the same flow |

`scripts/validate-experience-plan.mjs` is a read-only check of a project's `docs/experience-plan.md` (one main moment, at most two supporting moments, nothing both chosen and rejected, registry names, section rhythm, fallbacks, poster for 3D, approval for an Anatomy Epic, static states, stop conditions, and budgets), run by `visual-director` and the front-end audit.

`scripts/validate-content-assets.mjs` is a read-only check of a project's `docs/content-assets.md` (and `docs/content-assets.yaml` when the registry is large): headings, asset IDs, sources and licenses, permissions, alt text, captions, transcripts, font web licenses, budgets, claims and their sources, review dates, and the asset IDs named by the experience plan, `docs/motion.md`, and `docs/3d.md`. With `--production` it also finds `TODO(content)` and lorem ipsum in the project and turns open placeholders into errors, except the ones named on an `- Accepted placeholders: <IDs>` line in `docs/decisions.md`, which stay warnings; `content-and-assets`, `build-page`, the audit, `site-review`, `deploy`, and `operate` run it.

`scripts/validate-data-migration.mjs` is a read-only check of a project's `docs/data-migration.md` (or its manifest in `docs/data-migration.yaml`): headings, entities with their source IDs, upsert keys, mapped statuses and a quarantine rule for unknown ones, counts that add up, users and passwords, money and bookings, media in the asset registry, redirects inline or in a CSV (codes, duplicates, chains), what each phase needs (dry run, backup, cutover, rollback, verification), open quarantine rows, and secrets or real emails in the documents. `data-migration`, `deploy`, `operate`, and `check-project.mjs` run it. The sandbox in `evals/sandbox/data-migration/` shows the import rules working on made-up data.

`scripts/validate-experiments.mjs` is a read-only check of a project's `docs/experiments.md`: the eligibility gate, funnel verification, required fields per status, one primary metric, the split, the sample size against the computed one, the days needed against the limit, analysis dates, results with the sample ratio check, guardrail outcomes, the ship rules, cleanup, and experiments that collide on one page. It exports the sample size, confidence interval, and sample ratio functions, checked against SciPy. `growth-experiments`, `operate`, and `check-project.mjs` run it.

`scripts/validate-execution-contract.mjs` is a read-only check of the brief's `## Execution` section: a known mode, goal, scope, budgets, allowed and forbidden capabilities that do not overlap, clear companion, asset, data, and deploy permissions (in `autonomous-production`, a production target with a domain, a backup, and a rollback), stop conditions, an approval date before the run starts, the run log's headings, no production command in its Preview section, and a production deploy only in `autonomous-production` with the user's request and the backup written first, experience plans that use the contract's mode and only allowed capabilities, and none of the known key patterns listed below in the Execution section or the run log. A capability name it cannot read, and a ban written in the allowed list, are errors. `new-site`, `site-brief`, and `check-project.mjs` run it.

`scripts/stylekit-shortlist.mjs` reads a project's `docs/style-constraints.json` with the vendored StyleKit index and annotations and prints the catalog styles that pass the hard gates (Do not want, energy and temperature, assets, contexts, accessibility, cost and license, brand-inspired styles, the anti-repeat ledger), scored and ranked, with the rejected ones and their gates. It never chooses the direction and never touches the network. Exit code 0 means at least one candidate, 2 means none passed (the direction then comes from the subject's own material), 1 means broken input. With `--check-shortlist slug-a,slug-b` it checks the directions Claude assembled, before one is chosen, with the same diversity rule `check-project.mjs` applies to the recorded shortlist: 0 when they really differ, 2 when two are too similar.

`scripts/inspo-candidates.mjs` reads a project's `docs/reference-query.json` with the vendored Inspo index and prints the sites that share the subject's industries, with their facts and screenshot links, plus how thin the archive is for that subject and how much of it is commercial software and shops. It refuses to run before the subject's material is registered, never prints the archive's layout labels, never pads the list with unrelated sites, and never touches the network. Exit code 0 means candidates, 2 means none (no reference from this archive), 1 means broken input or unregistered material. `scripts/validate-reference-sites.mjs` checks the `## Reference sites` record, and `scripts/inspo-refresh.mjs` rebuilds the index from a pinned upstream commit (maintenance only).

`scripts/check-project.mjs` is a read-only check of a website project's documents, run by the skills after each stage when Node.js is available: brief headings and depth, Progress against the documents that exist, a ticked Deploy without a ticked Review, a ticked Review while the newest audit report still counts open Critical findings, acceptance criteria and evidence for done items, the stack contract, `TODO(content)` and `TODO(shortcut)` locations, lorem ipsum, media and fonts loaded from hosts no document mentions, the content and asset checks when `docs/content-assets.md` exists, the data migration checks when `docs/data-migration.md` exists, the experiment checks when `docs/experiments.md` exists, the contract checks when the brief has an `## Execution` section, the `## Style direction` record once Design system is ticked (known slugs, a diverse shortlist, the brand-inspired gate, the deviation table, the ledger entry, and the artefact proof of the paper-costume gate), the `## Reference sites` record when the brief turns reference sites on or the record exists, key patterns, and document links. The key patterns are a short list of known formats (Stripe live keys and webhook secrets, Xendit production keys, Supabase secret keys, private keys, AWS access key IDs, GitHub tokens), searched in text files under 1 MB that Git does not ignore; it is a tripwire, not a secret scanner, so run a dedicated secret scanner before a repository goes public. Exit code 0 means no errors, 1 means errors, 2 means the folder is not a web-creator project. Run it yourself with `node <path-to-web-creator>/scripts/check-project.mjs <project-folder>`.

What is enforced by code and what is an instruction: the scripts above, the auditor and builder agents' tool lists, and `deploy` (which Claude cannot start on its own, `disable-model-invocation`) are mechanical. The rest of the safety rules are instructions that Claude follows and the evals measure: the audit skills reporting without changing code, `data-migration` waiting for approval before a production cutover, `growth-experiments` waiting before an experiment reaches real visitors, and `operate` asking before it adds scheduled workflows. A skill's `allowed-tools` field only pre-approves tools and would loosen these, so none is set; making these skills user-only would also stop them from being suggested when they fit, which the trigger tests in v0.30.0 have to weigh first.

The autonomous modes sit almost entirely on the instruction side. The contract's budgets, the stop conditions, the fingerprint, and the run log are written, counted, and reported by Claude itself, and `validate-execution-contract.mjs` checks those documents afterwards: a tidy run log shows that Claude wrote a tidy run log, not that it stopped when it should have. The `deploy` gate does not hold there either, by design: the autonomous preview reads that skill's steps and runs the host's preview command itself. Read the contract as what Claude is told to do, not what it cannot do, until scenario 19 has run.

To add a kind of website or a stack, copy the `_template.md` in the matching folder, fill it in, and add it to the table in that folder's `README.md`.

## Documents created in the website project

| File | Contents |
|---|---|
| `docs/site-brief.md` | Profile, goals, sitemap, stack choice per layer, the execution contract, assumptions, and Progress |
| `docs/stack.md` | The stack contract: commands, file locations, SEO approach, backend, deploy |
| `docs/architecture.md` | Roles, data model, status flows, API, integrations, build plan with acceptance criteria and evidence per item |
| `docs/content-assets.md` | Facts and claims with their sources, voice, the content plan per page, the asset registry with licenses and permissions, visual readiness, missing content, and production readiness (depth `standard` and `full`; at depth `quick` this stays in the brief) |
| `docs/design-system.md` | Visual direction with its `## Style direction` record (the catalog shortlist, the choice or `none`, the deviation table, the costume test, and the artefact proof), tokens, the background system and home page background plan, and components |
| `docs/style-constraints.json` | The constraints the catalog shortlist was run with, kept so the choice can be repeated and audited (not written when catalog selection is skipped, for example for a Figma design) |
| `docs/run-log.md` | The record of an autonomous run: the contract, progress per stage with times, decisions, checks and evidence, interventions, costs, the preview, the production deploy the user asked for, and remaining issues (only in the autonomous modes) |
| `docs/decisions.md` | Short log of decisions that changed the approved brief, architecture, stack, or depth, and risks you accepted (created on first use) |
| `docs/motion.md` | Scroll effects and moving backgrounds with their purpose, technology, mobile and reduced-motion behavior, and the scroll checks done (when the site has any) |
| `docs/audit/` | Front-end and back-end audit reports by date |
| `docs/operations.md` | After launch: the schedule of checks with due dates, backups and restore tests, scheduled automation, the incident runbook, costs, monthly analytics reports, and findings |
| `docs/privacy.md` | Personal data collected, the services that process it, cookies, how user requests and deletion work, and the breach plan (when the site collects personal data) |
| `docs/content-guide.md` | One page for the person who edits content: where to sign in, drafts, images, and how long a change takes to appear (when someone other than the developer edits) |
| `docs/3d.md` | 3D elements, model source and license, size before and after optimization (when there are any) |
| `docs/data-migration.md` | Source and target, inventory, the mapping with a manifest of entities, counts, and redirects, transform rules, dry-run results, quarantine, the cutover plan, verification, rollback, and the result (when data moves from an old system) |
| `docs/experiments.md` | The eligibility gate and the verified funnel, the backlog of hypotheses, the active experiment with its metrics, sample, and dates, results with decisions, and lessons (when the site runs growth experiments) |

## Companion plugins and optional MCP servers

web-creator uses skills from other plugins when they happen to be installed, and stays complete without them. The recommended ones are playwright (real browser checks), supabase (database tools, connected to a development project only), and security-guidance (warnings on risky code patterns). For the look, frontend-design, playwright, ui-design-review, and modern-web-guidance together power the first-page visual loop; without a browser tool, Claude reports that the visual check was not done. The plugin registers no MCP server of its own; Figma, FigCraft, Blender, and Sculta are optional. Install steps for all of them are in the [user guide](docs/user-guide.md#7-companion-plugins).

## Patterns taken from other plugins

These patterns were rewritten for web-creator, not copied. No source text or code is included, so the sources' license files and `NOTICE` files are not redistributed; the license column records what each source is published under, for attribution and for anyone who later wants to copy more than an idea. Licenses and links were checked on 2026-12-13.

| Pattern | Source | License | Used in |
|---|---|---|---|
| Two-step visual plan and a list of generic-looking design tells | frontend-design, in [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) | Apache-2.0 (repository license) | `design-system` |
| Copy rules (buttons, errors, empty states) | frontend-design, as above | Apache-2.0 (repository license) | `build-page` |
| Check every state, look at the rendered result, never claim something was checked from code alone | ui-design-review | Unknown: the plugin was used from a Claude Code session, and its source repository was not found on 2026-12-13 | `build-page`, `audit-frontend` |
| Evidence before claiming something is done | superpowers (verification-before-completion), [obra/superpowers](https://github.com/obra/superpowers) | MIT | `new-site` |
| Find the root cause, stop after three failed fixes | superpowers (systematic-debugging), as above | MIT | `new-site` |
| Tests first for risky features | superpowers (test-driven-development), as above | MIT | `build-feature` |
| Multiple-choice questions, a few per message | superpowers (brainstorming), as above | MIT | `site-brief` |
| Explore existing code and ask about gaps before designing | feature-dev, in [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) | Apache-2.0 (repository license) | `architecture`, `build-feature` |
| A project `CLAUDE.md` that points to the reference documents | claude-md-management, in [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) | Apache-2.0 (repository license) | `scaffold` |
| The official steps for reading a Figma design | figma (figma-design-to-code), [figma/mcp-server-guide](https://github.com/figma/mcp-server-guide) | No license file; use of the Figma MCP server is under the Figma Developer Terms | `references/integrations/figma.md` |
| Turning everyday visual feedback into token changes, and a list of real-world conditions a page must survive | impeccable, [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | Apache-2.0 | `design-system`, `build-page`, `audit-frontend` |
| Just enough code, a list of what must never be cut, shortcut notes, and reporting what was skipped | ponytail, [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | MIT | `references/lean-code.md`, `build-page`, `build-feature`, audits |
| Launching sub-agents for independent tasks in one message, complete delegation prompts, and checking results before merging | superpowers (dispatching-parallel-agents), [obra/superpowers](https://github.com/obra/superpowers) | MIT | `references/parallel.md`, `site-review` |
| Skill format: a "Not for ... (use X)" clause in every description, one Gotchas section written as symptom, cause, fix, a self-run check with a pass condition at the end of each workflow, and dated Version notes | awesome-gamedev-agent-skills, `docs/SKILL-FORMAT.md`, [gamedev-skills/awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | Apache-2.0 (with a `NOTICE` file) | every skill, `references/companions.md`, `references/stacks/_template.md` |
| Inspect a model before writing code, `optimize` flags that keep named parts, `validate` after optimizing, one shared decoder loader, the pixel-ratio budget, render on demand, GPU disposal, a browser smoke test with draw calls, triangles, and context loss, the order for diagnosing a black model, sRGB only for color textures, environment lighting and tone mapping, the Blender export checklist, and treating generated models like any other mesh | awesome-gamedev-agent-skills: `threejs-gltf-loading`, `threejs-scene-setup`, `threejs-materials-lighting`, `create-game-assets`, as above | Apache-2.0 (with a `NOTICE` file) | `references/integrations/3d.md`, `add-3d`, `audit-frontend` |

"Repository license" means the license at the root of the marketplace repository; the plugin folders were not checked for a license of their own. Vendored data that is included as-is, the StyleKit catalog, is listed in [NOTICE](NOTICE) with its own license.

Deliberately not taken: hooks that run when a session starts (they fail easily on Windows when a shell or Node is missing, and `new-site` already resumes from Progress), a `commands/` folder (skills can already be called as commands), a bundled LSP server (better installed as a separate LSP plugin), brightdata (web data collection is not needed to build a website), and from ponytail: the hook that injects rules into every session and edits `~/.claude/settings.json`, the lite, full, and ultra levels, and the benchmark scoreboard (web-creator's rules only need to apply inside its own skills, without changing global settings). From impeccable: its design detector and hooks (they download their own binary into the home folder, and the hook keeps running even when a command is refused), the `live` mode (it can run agent CLIs with approvals turned off), fetching the visual direction catalog from its website, and its critique, audit, and polish commands, which are already covered by frontend-design, ui-design-review, unslop, and the web-creator audits. From awesome-gamedev-agent-skills: its scripts (skill validator and trigger-eval runner), the router skill, `agents/openai.yaml` files, and all game-specific content. Its code examples target three.js r187, so web-creator keeps them as patterns with version notes instead of copying them, and the package is not used as a companion plugin.

## Developing the plugin

```shell
claude plugin validate <path-to-web-creator>
claude --plugin-dir <path-to-web-creator>
```

The first command should print `Validation passed`. The second loads the plugin for one session; after editing plugin files in a running session, run `/reload-plugins`. More testing steps are in the [user guide](docs/user-guide.md#10-testing-the-plugin).

Repository checks, which CI runs on every pull request (`.github/workflows/check.yml`; the script tests on Node.js 18 and 22, on Ubuntu and Windows) and which need only Node.js 18 or newer (the browser check in `evals/tools/responsive-check.mjs` needs Node.js 20 for Playwright). The check scripts exit with 0 when there is no error, 1 when they found errors, 2 when there is nothing to check, and 3 when they could not run (an unknown option, or input they could not read):

```shell
node scripts/check-plugin.mjs            # frontmatter, description length and trigger, links, anchors, plugin paths, inventories
node scripts/check-plugin.mjs <path> --no-exec   # the same for a plugin you do not trust: runs none of its scripts
node --test scripts/tests/*.test.mjs     # tests for the check scripts
npx markdownlint-cli2                    # Markdown lint, configured in .markdownlint-cli2.jsonc
node evals/run-triggers.mjs --check      # structure of the skill trigger tests
```

`check-plugin.mjs` runs two scripts from the folder it checks (`scripts/stylekit-shortlist.mjs` and `scripts/inspo-candidates.mjs`, with `--validate-data`), so the catalog data is checked by its real readers. That executes code from that folder; for a copy you do not trust, pass `--no-exec`, which skips both and says in a warning that the data had only the checker's own subset.

How the plugin itself is evaluated (21 fixed scenarios, a scoring rubric, and skill trigger tests) is in [evals/README.md](evals/README.md). The trigger tests and scenario 1 have run once, on v0.29.2; the other 20 scenarios have not. The results are in [evals/results](evals/results). Planned work and its status are in the [roadmap](docs/roadmap.md).

## License

MIT. See [LICENSE](LICENSE). Third-party material that keeps its own license is listed in [NOTICE](NOTICE).

The StyleKit catalog rows in `references/stylekit/index.md` are copied from StyleKit by AnxForever under its MIT license, kept with its copyright notice in [references/stylekit/LICENSE](references/stylekit/LICENSE). The six extension styles in that index take only names and facts from Kittl and UX Planet, whose texts are not MIT; their definitions and all the annotations are web-creator's own.

The Inspo index in `references/inspo/sites.tsv` is derived from the catalogue seed of Inspo by Together AI and contributors under its MIT license, kept with its copyright notice in [references/inspo/LICENSE](references/inspo/LICENSE). It holds facts only. Inspo's screenshots are not covered by that license, remain the work of each site's designers, and are not included; the index only links to them.
