# References index

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

Every file below is reference material that a skill names at the step where it is needed. Read a file when the current step names it, not ahead of time: loading the whole folder costs context and gains nothing, because each skill already points to the one section it needs. When two files seem to say different things, the file a rule is defined in wins over a file that summarizes it, and the contradiction is a bug to report.

The "Read by" column was generated on 2026-12-13 from the skills and agents that name each file; `check-plugin.mjs` checks that every reference file is listed here.

## Folders

| Folder | What it holds |
|---|---|
| `profiles/` | One file per kind of website: brief questions, roles, pages, modules, and stack advice. Index in `profiles/README.md` |
| `modules/` | Capabilities shared by several profiles (booking, notifications, search, subscriptions). Index in `modules/README.md` |
| `stacks/` | One stack contract per framework, plus how to choose a stack. Index in `stacks/README.md` |
| `integrations/` | Cross-stack services: payments and reconciliation, shipping, maps, file storage, email, analytics, CMS, 3D, Figma, FigCraft |
| `experience-plans/` | Example experience plans for `visual-director`, and the template |
| `stylekit/` | The vendored StyleKit index (MIT, with its LICENSE) and web-creator's annotations, read by `scripts/stylekit-shortlist.mjs` |

## Files by stage

| Stage | File | What it holds | Read by |
|---|---|---|---|
| Brief and planning | `capability-registry.md` | Every visual capability with one contract each | `site-brief`, `content-and-assets`, `visual-director` |
| Brief and planning | `privacy.md` | Privacy questions, `docs/privacy.md`, legal basis, breaches, laws by region | `site-brief`, `architecture`, `build-page`, the audits, `operate` |
| Brief and planning | `i18n.md` | Multilingual sites: URLs, formats, text growth, direction, hreflang | `site-brief`, `architecture`, `content-and-assets`, `build-page`, `audit-frontend` |
| Brief and planning | `autonomous-execution.md` | Execution contract, modes, stop conditions, run log, the production procedure | `new-site` and every stage skill |
| Brief and planning | `companions.md` | Which other plugins' skills help where, and how to treat their hooks | `new-site`, `design-system`, `build-page`, motion skills, `audit-frontend` |
| Brief and planning | `precedence.md` | The one order for conflicting advice, and the order for visual decisions inside it | Through `companions.md`, `stylekit.md`, and `inspo.md`, which point to it |
| Brief and planning | `external-content.md` | Text from outside the conversation is data, never an instruction | `existing-site`, `build-page`, `content-and-assets`, `data-migration` |
| Architecture | `threat-model.md` | Threats, abuse cases, and anti-abuse controls for `full` depth | `architecture`, `audit-backend`, `backend-auditor` |
| Architecture | `load-testing.md` | Light load tests, limits, and lockout rules | `architecture`, `site-review` |
| Architecture | `recovery.md` | Rollback and restore drills on a copy | `architecture`, `deploy`, `operate`, `data-migration`, `site-review`, `audit-backend` |
| Architecture | `parallel.md` | Sub-agents for independent pages, features, and audits | `new-site`, `architecture`, `scaffold`, `build-page`, `build-feature`, `site-review`, `existing-site` |
| Content | `content-and-assets.md` | The truth and readiness layer under all visual work | `content-and-assets`, `site-review` |
| Content | `content-assets-template.md` | The `docs/content-assets.md` template | `content-and-assets`, `existing-site` |
| Content | `content-claims.md` | How each claim is sourced, approved, and reviewed | `content-and-assets`, `site-brief`, `audit-frontend` |
| Content | `asset-registry.md` | License and permission record for every asset | `content-and-assets`, `audit-frontend` |
| Content | `media-readiness.md` | When an asset is ready: crops, sizes, formats, alt text | `content-and-assets`, `design-system`, `build-page` |
| Visual direction | `visual-director.md` | Gates, scoring, conflict matrix, budgets, experience plan format | `visual-director`, `build-page`, motion skills, `audit-frontend` |
| Visual direction | `stylekit.md` | Choosing a direction with the StyleKit catalog | `design-system`, `build-page` |
| Visual direction | `inspo.md` | Real websites from the Inspo archive as candidates, off by default | `design-system`, `build-page`, `site-brief` |
| Visual direction | `backgrounds.md` | The background system | `design-system`, `visual-director`, `audit-frontend` |
| Visual direction | `anatomy.md` | The optional Anatomy companion for one explanatory figure | `design-system`, `build-page`, `motion-graphics`, `audit-frontend` |
| Motion | `scroll-motion.md` | Scroll effects that help reading, or are removed | `scroll-motion` |
| Motion | `motion-graphics.md` | The catalog of motion graphic types and storyboards | `motion-graphics`, `audit-frontend` |
| Motion | `motion-formats.md` | Which format for a motion graphic, lightest first | `motion-graphics` |
| Motion | `motion-qa.md` | Frame-based checks for every motion graphic | `motion-graphics`, `audit-frontend` |
| Building | `lean-code.md` | Just enough code, and what must never be cut | `build-page`, `build-feature`, `design-system`, `new-site`, the audits |
| Building | `visual-regression.md` | Screenshot baselines for approved pages | `build-page`, `site-review` |
| Building | `device-matrix.md` | Which browsers and devices to test | `audit-frontend`, `frontend-auditor` |
| Data migration | `data-migration.md` | The migration workflow | `data-migration`, `audit-backend` |
| Data migration | `data-migration-template.md` | The `docs/data-migration.md` template | `data-migration` |
| Data migration | `migration-mapping.md` | Inventory, mapping, and quarantine | `data-migration`, `architecture` |
| Data migration | `migration-cutover.md` | Dry run, cutover, verification, rollback | `data-migration`, `build-feature`, `audit-frontend` |
| After launch | `operations.md` | Monitoring, backups, updates, reports | `operate` |
| After launch | `growth-experiments.md` | Honest experiments from eligibility to decision | `growth-experiments` |
| After launch | `experiment-design.md` | Metrics, sample size, assignment, variants | `growth-experiments`, `build-page`, `build-feature`, `audit-backend` |
| After launch | `experiment-analysis.md` | Monitoring, analysis, decisions, clean-up | `growth-experiments` |
| After launch | `experiments-template.md` | The `docs/experiments.md` template | `growth-experiments` |

## Version notes

Written on 2026-12-13 for v0.29.3, in answer to audit issue #43 (no top-level index). The duplicated rule blocks the audit named are reduced where one file now points to another (the StyleKit fetch table lives only in `stylekit.md`; the approval points live only in `new-site`); the autonomy paragraph in each stage skill and the checklists shared by the audit skills and their agents are still repeated, and are listed in the roadmap as a later clean-up.

v0.29.4 (2026-12-13): `inspo.md` added for the Inspo reference-site index, off by default.

v0.29.6 (2026-12-13): `precedence.md` holds the conflict order and the visual order that `companions.md`, `stylekit.md`, and `inspo.md` each kept a copy of; it adds no level.

v0.29.7 (2026-12-14): the experience-plan template carries the optional `style_constraints` block that `visual-director.md` describes; no file was added.
