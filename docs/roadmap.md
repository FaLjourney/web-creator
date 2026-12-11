# web-creator roadmap

Baseline reviewed: version 0.14.0, commit `58bac78`, December 2026. The **Status** column is updated by the change that moves an item; "written" means the instructions or files exist, "tested" is only used when a run or a real project has proved it.

## Goal

Turn web-creator from a sensible workflow outline into a plugin that is proven to produce finished, safe, maintainable websites, without claiming more kinds of websites or stacks before the core workflow is tested.

## Ordering principles

1. **Prove first, expand later.** Evals and real projects come before new profiles, stacks, and integrations.
2. **Lighten the user's load.** Small projects must not be forced through a marketplace-sized process.
3. **Machine-checkable gates.** Important checklists must not depend only on the agent's discipline.
4. **The website lives on after deploy.** Operations and maintenance are part of the product.
5. **Capability modules, not a profile explosion.** Booking, CMS, subscriptions, and search can be combined into many profiles.

Sizes are rough (S small, M medium, L large), not time promises. Version numbers in the headings are targets for each group; a release can carry items from a later group when they are ready earlier (v0.15.0 carries items 7 and 9 to 13, v0.16.0 the design combination, v0.17.0 the scroll-motion skill below, v0.18.0 item 8, v0.19.0 the fixes from the first trial run, v0.20.0 the background system, v0.21.0 items 14 to 19, v0.22.0 items 20 to 24, and v0.23.0 items 25 to 30).

## P0, v0.15: prove the workflow

Release goal: know, with evidence, where the workflow succeeds and fails.

| # | Work | Size | Done when | Status |
|---|---|---|---|---|
| 1 | Eval harness with 5 fixed scenarios: static landing page, blog or CMS, single-seller online store, SaaS with accounts, simple marketplace | L | Every scenario has a starting prompt, prepared brief answers, and the same scoring rubric | Written, not run: five scenarios in `evals/scenarios/`, each with a starting prompt, prepared answers, expected result, checks, and a stop rule |
| 2 | Result rubric: finished or not, build-lint-test, basic security, accessibility, responsiveness, visual quality, number of user corrections, and done claims without evidence | M | Results of each run can be compared across plugin versions | Written, not run: `evals/rubric.md`, the results template, and `evals/tools/responsive-check.mjs`; the rubric also defines the three-condition visual design comparison |
| 3 | Skill trigger tests: requests that must pick each skill, and near misses that must pick its neighbor | M | No skill triggers wrongly on the test set; failures are recorded as issues | Written, not run: at least three should cases and one near miss per skill in `evals/triggers.json` and the runner `evals/run-triggers.mjs`; CI checks the file structure only. A scored run needs a signed-in Claude Code |
| 4 | Repository CI: plugin validation, Markdown lint, internal link checks, and README inventories of skills, profiles, and stacks | S | CI fails when documents and repository contents drift apart | Done: `scripts/check-plugin.mjs`, its tests, Markdown lint, and `claude plugin validate --strict` run in `.github/workflows/check.yml` |
| 5 | Run all five scenarios end to end up to a preview deploy, then fix Critical and Important findings | L | At least 4 of 5 scenarios finish without intervention beyond the designed stage approvals | Not started |
| 6 | Publish a summary of eval results and the limits that still apply in the user guide | S | README claims match test results, not aspirations | Not started |

The marketplace scenario may use sandbox payments and manual payouts. The aim is to test the workflow, not to build a production marketplace inside an eval.

## P0/P1, v0.16: lighten and tidy the foundation

Release goal: comfortable for small projects and for existing codebases.

| # | Work | Size | Done when | Status |
|---|---|---|---|---|
| 7 | Depth modes `quick`, `standard`, `full`, chosen from risk: accounts, money, personal data, or content only | M | A simple landing page finishes with far fewer documents and approvals; sites that handle money keep the full gates | Written, not tested: depth section in `new-site`, Depth line in the brief, approvals per depth; accounts, money, or stored personal data force `full` |
| 8 | An `existing-site` skill: read an existing codebase, write the brief and `docs/stack.md` from what is really there, then offer fix, redesign, or migration paths | L | A project without web-creator documents can enter the workflow without a new scaffold | Written, not tested (v0.18.0): `skills/existing-site`, a read-only survey that writes the brief, stack, and architecture from the code, then recommends fix, redesign, extend, or migrate; eval scenario 7 |
| 9 | Acceptance criteria and test evidence for every build plan item | S | An item cannot be marked done without recorded criteria and check results | Written, not tested: Done when and Evidence columns in the build plan, Evidence in the sitemap; `build-page` and `build-feature` keep an item in progress without evidence; `check-project.mjs` reports done items without evidence |
| 10 | A light decision log for decisions that change the brief, architecture, or stack | S | The reason for an old decision can be found without reading the whole chat history | Written, not tested: `docs/decisions.md` format in `new-site`, used by `architecture`, `build-feature`, and `site-review` |
| 11 | A read-only validator for project documents: brief headings, progress, stack contract completeness, `TODO(content)`, `TODO(shortcut)`, secret patterns, and document links | M | The validator gives problem locations and clear exit codes, and changes no files | Done: `scripts/check-project.mjs` with exit codes 0, 1, 2 and `--json`; ten tests on sample projects, including one that proves it changes no files. Not yet run on a real project |
| 12 | Make the auditors truly read-only as far as the platform allows; separate the check commands they may run | S | An audit cannot change code, data, or configuration just because of an agent instruction | Written: both auditors have only Read, Grep, and Glob (kept that way by `check-plugin.mjs`), and the audit skills list the commands the main session may and may not run. The limit comes from the platform's agent `tools` field; it has not yet been observed in a live audit |
| 13 | Clearer stack recommendations without a backend: when static HTML or Astro is enough and when Next.js is really needed | S | Beginners are not steered to a heavy stack without a need | Written, not tested: "Sites without a backend" in the stacks README, the brief's Pick for me rule, and the four content profiles |

## P1, v0.17: look after the website after release

| # | Work | Size | Done when | Status |
|---|---|---|---|---|
| 14 | An `operate` skill: monitoring, alerts, error tracking, backups, restore tests, dependency updates, cost review, and an incident runbook | L | Every site built with the plugin has a maintenance schedule and a way to prove backups restore | Written, not tested (v0.21.0): `skills/operate` (setup and run), `references/operations.md` with defaults per depth and the `docs/operations.md` template, stage 8 in `new-site`; `check-project.mjs` warns when a live site has no operations plan; eval scenario 10 |
| 15 | Analytics and success measurement: events for the main CTA, a simple funnel, and periodic reports | M | The "Measure of success" in the brief is connected to data after release | Written, not tested (v0.21.0): `references/integrations/analytics.md`; the brief writes the measure as a number, a period, and an event; `build-page` wires the CTA event; `operate` adds a monthly report row |
| 16 | Basic privacy and legal checklist per context: data collected, retention, account and data deletion, cookies and consent, terms of service | M | The brief asks about these before personal-data features are built; a checklist that points to an expert when needed, not legal advice | Written, not tested (v0.21.0): `references/privacy.md` with brief questions, the `docs/privacy.md` template, a checklist per feature, breach deadlines, and laws by region (Indonesia's GR 33/2026 checked from law-firm summaries); used by `site-brief`, `architecture`, `build-page`, `build-feature`, and both audits |
| 17 | CMS and content operations: who edits content, draft and publish, media, editorial SEO | M | Blogs and company profiles do not depend on a developer for routine changes | Written, not tested (v0.21.0): `references/integrations/cms.md` with options from a marked data file to a headless CMS, drafts, media, editorial SEO, and `docs/content-guide.md`; no CMS was installed by the plugin |
| 18 | Email and notifications: transactional email, queues, templates, delivery failures, sending limits | M | Account and order features have a clear production email path, including SMTP and domain setup | Written, not tested (v0.21.0): `references/integrations/email.md` (Supabase Auth's built-in limits, SPF, DKIM, DMARC, sender rules of Gmail, Yahoo, and Outlook), used by `architecture`, `build-feature`, `deploy`, and `audit-backend` |
| 19 | Scheduled audits for dependencies, secrets, accessibility, and performance | M | Old findings do not wait for the user to remember to run an audit | Written, not tested (v0.21.0): Dependabot and a scheduled GitHub Actions workflow (dependency audit and Lighthouse CI) proposed by `operate` and written only after approval; due dates in `docs/operations.md`, overdue rows reported by `check-project.mjs` |

## P1/P2, v0.18: expand with modules, not claims

| # | Work | Size | Done when | Status |
|---|---|---|---|---|
| 20 | Combinable capability modules: booking and time slots, subscriptions, search and filters, notifications, CMS | L | A module can be added to a relevant profile without copying a whole new profile | Written, not tested (v0.22.0): `references/modules/` with booking, subscriptions, search, and notifications (CMS stays in `integrations/cms.md`); the brief records `- Modules:`, `architecture` merges each module's model and tests, both audits add its checklist; `check-plugin.mjs` keeps the module list in step with the files. The booking overlap constraint and the search SQL were run in PGlite (PostgreSQL 19) and on a local PostgreSQL 16.15 |
| 21 | First-class profiles only when evals or users prove the need: booking, courses (LMS), events and tickets | M each | Each profile has its own brief questions, data model, status flows, and review checklist | Written, not tested (v0.22.0): `booking.md`, `courses.md`, and `events.md`, built on the modules. Added at the user's request before evals or user demand proved the need; scenario 11 is the planned test |
| 22 | More stack guides: SvelteKit, Nuxt, WordPress or a headless CMS, Shopify for stores | M each | Each guide is tested with a real scaffold; commands and versions are proven, not only written | Partly done (v0.22.0): `sveltekit.md` and `nuxt.md` written from a real scaffold run on 2026-12-11 (create, build, static build, type check, lint, one test passed; pages, database, and deploy not covered). WordPress and Shopify: not written, because neither could be scaffolded in the test environment (WordPress downloads blocked, Shopify needs a store account); the stacks README explains when to suggest them and to treat them as stacks without a guide. Headless CMSs are covered by `integrations/cms.md` |
| 23 | Common integration references: shipping and rates, maps, search, file storage | M | Integrations follow the same pattern as payments: sandbox, secrets, webhooks or queues where relevant, and tests | Written, not tested (v0.22.0): `integrations/shipping.md`, `maps.md`, `file-storage.md`; search is the search module. No provider API was called |
| 24 | Explicit i18n support: languages, date and money formats, RTL where relevant, translation length | M | The front-end audit checks these on multilingual sites | Written, not tested (v0.22.0): `references/i18n.md`; the brief lists content languages, `build-page` follows it, and `audit-frontend` and `frontend-auditor` check `lang`, `hreflang`, the switcher, formats, RTL, and the longest language at 360 px |

Stack order should follow real users. If early users are mostly in Indonesia and build static sites, SvelteKit and WordPress are probably worth more than another backend framework.

## P2, v0.19: deeper quality

| # | Work | Size | Done when | Status |
|---|---|---|---|---|
| 25 | Visual regression for important pages and components | M | Unintended visual changes show up before release | Written and checked on a sample (v0.23.0): `references/visual-regression.md`; `build-page` adds a baseline after a page is approved, `site-review` runs it before a release. Playwright Test 1.63.0 on a sample page: baselines written, stable over five runs with a frozen clock, a padding change and a button colour change caught at `threshold: 0.05`. Firefox and WebKit not available for the check; not used on a real site |
| 26 | Browser and device matrix, including weak devices | M | Responsive claims do not rest on three viewport widths alone | Written and checked on a sample (v0.23.0): `references/device-matrix.md` with a matrix per depth, weak-phone slowing through the Chrome DevTools Protocol (rate 4 made a fixed loop about 3 times slower), and the limits of emulation; `audit-frontend` and `frontend-auditor` name the browser, size, and slowing behind each claim. WebKit, Firefox, and real devices not checked |
| 27 | Migration rollback and backup restore tests for projects with a backend | M | A failed deploy has a way back that has been tried | Written and checked on a sample (v0.23.0): `references/recovery.md` (expand then contract, rollback drill, restore drill, release rollback); `architecture`, `deploy`, `operate`, and both back-end audits use it. On PostgreSQL 16.15: up and down migration left fingerprints identical, a failing migration left nothing behind in one transaction, and both `pg_restore` and the plain-SQL restore matched the backup fingerprints. Not run against Supabase or another host |
| 28 | Light load tests for critical flows and rate limits | M | Safe starting limits are known before promotion or a traffic spike | Written and checked on a sample (v0.23.0): `references/load-testing.md` with rules, targets, and `autocannon` 9.0.0 commands; a local sign-in limit answered 429 as designed. `architecture` records the target, `site-review` and `operate` run it before a launch or spike. k6 and Artillery not run; never run against a hosted site |
| 29 | Threat model and anti-abuse for marketplaces and SaaS: fraud, spam, account takeover, refund and payout abuse | L | The back-end audit checks abuse scenarios, not only configuration | Written, not tested (v0.23.0): `references/threat-model.md` with the `## Threats and abuse` table and an abuse catalog; `architecture` writes the table at depth `full`, `build-feature` builds the controls with their tests, both back-end audits check them, and `check-project.mjs` warns when a full-depth architecture has no such section. A review method: its proof is per project |
| 30 | Periodic payment reconciliation between the gateway, the database, and the ledger | M | Money mismatches are found as a report, not a user complaint | Written and checked on a sample (v0.23.0): `references/integrations/reconciliation.md`; the comparison query found all six kinds of planted difference and nothing in a clean period on PostgreSQL 16.15. Xendit and Stripe sources checked in their API references, not called; `operate` reviews the reports and `check-project.mjs` warns when a paying site has no reconciliation row |

## Added outside the original list

| Work | Done when | Status |
|---|---|---|
| Design combination: `frontend-design` as the standard direction step, a first-page visual loop (screenshots at 360, 768, and 1280 px, critique, polish, screenshots again) as a gate before other pages, tiers of design companions, and a priority order when their advice conflicts | The three-condition comparison in `evals/README.md` shows the full loop clearly beats no design companions and `frontend-design` alone | Written, not tested (v0.16.0). Without a browser tool the loop is reported as not done |
| `scroll-motion` skill: a motion inventory in `docs/motion.md`, a motion budget, the lightest technology first (CSS, IntersectionObserver, then GSAP ScrollTrigger), and checks on several scroll positions with reduced motion and without JavaScript | Scenario 6 in `evals/scenarios/` passes on all four pages, including the refusal on the dashboard and form | Written, not tested (v0.17.0). Added at the user's request before the evals ran |
| Fixes from the first real trial run (a one-page cafe site, December 2026, versions 0.10.0 to 0.14.0): web-creator's gates win over other plugins' hooks, deploy only through `/web-creator:deploy`, files written with the Write and Edit tools, the stack question always asked and a lighter stack for beginners, business-use limits of free hosting, at most four questions counting sub-questions, a file existence check in `scaffold` and `check-project`, re-verification after fixes, lab TBT instead of INP, direct search for dangerous patterns, and outdated references (Stripe, Supabase keys, Blender safe mode, `npx supabase`) | A second trial run on v0.19.0 with the same plugins installed shows the brief and approvals held, the stack question was asked, and no file was reported that does not exist | Written, not tested (v0.19.0). Hooks from other plugins cannot be turned off from web-creator; it only detects and reports them |
| Background system in `design-system`: a catalog of 20 recipes (BG-01 to BG-20) in `references/backgrounds.md`, an intensity scale with a home page rhythm, one energy level in the brief for motion and backgrounds, background tokens, one background layer component, the hero built and screenshotted first, background motion limits in `scroll-motion`, and background checks in the front-end audit | Scenario 9 in `evals/scenarios/` passes on all four home pages, including the refusal on the dashboard | Written, not tested (v0.20.0). Added at the user's request; the third-party `motion-background` and `shader-glsl` companions were checked to exist, but their install was not run |
| `motion-graphics` skill: a catalog of 24 motion graphic types (MG-01 to MG-24), one page motion budget shared with scroll motion and moving backgrounds, a storyboard in `docs/motion.md` before code, formats lightest first (CSS and SVG, GSAP, Lottie, Rive, canvas, video), the still end state built first, motion tokens in the design system, and start, middle, and end frame checks | Scenario 13 passes on all four pages | Written (v0.24.0); the frame check in `references/motion-qa.md` checked on a sample (CSS animation and a GSAP 3.15.1 timeline, Playwright 1.63.0); scenario 13 not run |
| Anatomy as an optional companion for one detailed isometric explanatory figure: an offer gate, MG mapping with the format `anatomy-figure`, a figure contract, tiers with approval (Epic always waits), stack adapters, brand adaptation, an honest fallback when it is not installed, and combined verification | Scenario 14 passes, including the refusals | Written, not tested (v0.25.0): `references/anatomy.md`; Anatomy itself was read at commit `1482e84`, not installed or run |
| `visual-director` skill: one main moment and at most two supporting moments per page chosen from a capability registry with hard gates, scoring, and a conflict matrix; the one page motion budget (moved from `motion-graphics.md` and `scroll-motion.md`); `docs/experience-plan.md` with four examples; a validator script with tests; a critique and downgrade loop on the first page; guided and keep-going modes, with no autonomous production mode | Scenario 15 passes on all ten cases | Written (v0.26.0); the validator checked with 23 tests and the four examples; scenario 15 not run |

## Conditions for v1.0

- The five main eval scenarios pass the published rubric.
- At least three real websites from different profiles were built with the plugin and went through review and deploy.
- Existing projects can enter through `existing-site` without a new scaffold.
- `quick` mode is proven not to burden small projects.
- The document validator and repository CI run on every change.
- Sites built with the plugin have an operations path: monitoring, tested backups, updates, and scheduled audits.
- The README only claims profiles and stacks whose guides have been tested.

## Deliberately not added yet

- New website profiles before the evals are done.
- More 3D features; their depth already exceeds what most websites need.
- MCP servers or global hooks owned by the plugin, because they add risk and install failures.
- Production deploy automation without the user's explicit approval.
- Stack guides that have not been tested with a real scaffold.

## Main risks of this roadmap

- **Evals get too expensive** if every run builds a full marketplace. Use sandboxes, small seed data, and a staged rubric.
- **Quick mode weakens security** if a site is misclassified. Accounts, money, or personal data must force a stricter mode.
- **The validator becomes a burden** with too many brittle rules. Start from checks that often fail in evals, not everything that could be checked.
- **Scope widens again** before the foundation is proven. Every new profile or stack must answer a recorded user need.
