# Autonomous execution

How `new-site` builds a website from an approved brief to a preview without an approval at every stage. The user approves the brief and an **execution contract** once; Claude then works through the existing skills on its own and stops only for the decisions, costs, secrets, risks, and scope changes the contract does not cover. This is a mode of `new-site`, not a separate skill: the same skills run in the same order, and only the approval points change.

Read by `new-site` before every autonomous run, by `site-brief` when it writes the `## Execution` section, and by every skill that would otherwise wait for an approval. Checked by `scripts/validate-execution-contract.mjs`.

## Modes

| Mode | Behavior | End result |
|---|---|---|
| `guided` (default) | Approvals follow the depth in `new-site` | The user runs `/web-creator:deploy` for the preview and for production |
| `autonomous-preview` | No stage approvals inside the contract; stops only on the stop conditions below | A preview URL (or a local preview when the contract allows no preview deploy) and the run report |

Offer `autonomous-preview` to a user who wants the site built without watching every stage; it is the recommended mode when the user has approved a clear brief. When the user does not choose, the mode is `guided`.

There is no autonomous production mode in this version. `autonomous-production` is refused by the validator, production deploys run only when the user calls `/web-creator:deploy production`, and no mode is ever inferred from words such as "finish it", "selesaikan", "lanjut terus", or "keep going".

Depth stays separate from the mode. `quick`, `standard`, and `full` still decide which documents and checks a site needs; a `full` site may run `autonomous-preview`, with the stricter stops in [Depth full](#depth-full).

## The contract

The contract is the `## Execution` section of `docs/site-brief.md`, written in step 5 of `site-brief` and approved together with the brief. Field names and the keywords in the Values column stay in English because the validator reads them; the details after them are written in the user's language.

| Field | Values | Rule |
|---|---|---|
| `Mode` | `guided` or `autonomous-preview` | Required |
| `Goal` | The end result in one sentence | Required, for example "the site finished to a preview URL the owner can review" |
| `Scope` | The pages and features of the sitemap or build plan | Required |
| `Out of scope` | What this run does not build, or `none` | Required in `autonomous-preview` |
| `Time budget` | Hours of work, or a date | Required in `autonomous-preview` |
| `Cost budget` | An amount and what it may pay for, or `0` | Required in `autonomous-preview`. Covers money paid to hosting, services, assets, and fonts. Claude cannot see its own quota use, so model quota is not part of it |
| `Performance budget` | The page targets, for example LCP, CLS, added JavaScript | Required in `autonomous-preview`; the experience plan and `docs/stack.md` refine it per page |
| `Repair loop limit` | A whole number, default 3 | Rounds of fix and re-check per failing check before it becomes a stop |
| `Visual energy` | `calm`, `lively`, or `cinematic` | Required in `autonomous-preview`; the same word as Energy under Visual direction |
| `Allowed capabilities` | Names from `capability-registry.md`, or `none` | Required in `autonomous-preview`; the visual director chooses only from these |
| `Forbidden capabilities` | Names from `capability-registry.md`, or `none` | Required in `autonomous-preview`; never also allowed |
| `Companions` | `none`, `installed only`, or `may install: <names>` | Required in `autonomous-preview`. Claude never installs a companion that is not named here |
| `Assets` | The allowed sources, then `buying: not allowed` or `buying: allowed within the cost budget` | Required in `autonomous-preview`. Buying with a cost budget of 0 is a contradiction |
| `Data` | `none`, `sandbox only`, or `production read-only` | Required in `autonomous-preview`. At depth `full`, only `none` or `sandbox only` |
| `Parallel work` | `not allowed` or `allowed` | Optional, default `not allowed`. Replaces the one-time quota question before the first parallel batch |
| `Preview deploy` | `not allowed`, or `allowed: <host and project>` | Required in `autonomous-preview`. "Allowed" names where the preview goes |
| `Production deploy` | `user only` | Always `user only` in this version |
| `Stop conditions` | The unified list, plus project-specific additions | Required in `autonomous-preview`. Additions may only make the run stricter |
| `Report` | What the final report contains | Required in `autonomous-preview` |
| `Approved` | `YYYY-MM-DD` when the user approved the contract, or `not yet` | An autonomous run starts only after a date is written here |

Template, copied into the brief by `site-brief` (a `guided` site fills only Mode and leaves the rest empty):

~~~markdown
## Execution
- Mode: guided | autonomous-preview
- Goal:
- Scope:
- Out of scope:
- Time budget:
- Cost budget:
- Performance budget:
- Repair loop limit: 3
- Visual energy: calm | lively | cinematic
- Allowed capabilities:
- Forbidden capabilities:
- Companions: none | installed only | may install: <names>
- Assets: <allowed sources>; buying: not allowed | allowed within the cost budget
- Data: none | sandbox only | production read-only
- Parallel work: not allowed | allowed
- Preview deploy: not allowed | allowed: <host and project>
- Production deploy: user only
- Stop conditions: the unified list (web-creator), plus:
- Report: summary, evidence, decisions, costs, and remaining issues
- Approved: not yet
~~~

Any widening of the scope, a budget, the data, or a permission is a new approval: ask, change the line, write the new date in `Approved`, and add a `docs/decisions.md` entry. Narrowing (dropping an effect, using fewer pages) needs no approval; record it in the run log.

## What Claude decides on its own

Inside the contract, Claude may:

- choose the file structure and the components;
- write copy from the approved facts and voice (`content-and-assets`);
- choose licensed assets from the asset registry;
- choose the background, scroll, motion, Anatomy, or 3D moments that the contract allows (`visual-director`);
- downgrade an effect that is too heavy or too busy, following the downgrade order in `visual-director.md`;
- choose a small library that fits the stack and the budgets;
- fix bugs, accessibility, performance, and audit findings;
- run tests, screenshots, and validators;
- deploy a preview to the target the contract allows;
- repeat the audit and fix loop within the loop limit.

Every decision goes into the run log. A decision that changes the approved architecture inside the scope (a new index, a renamed route) also gets a `docs/decisions.md` entry. A change of scope, profile, stack, or depth is not Claude's to take: it is a stop.

## Stop conditions

One list for every skill. Claude stops and asks when it would need to:

| Kind | Stop when Claude would |
|---|---|
| `secret` | need a secret, token, password, or access to an account (including a host or service the user has not signed in to) |
| `cost` | spend money, or buy an asset, font, or service |
| `production` | deploy to production, or touch the production domain or production settings |
| `promise` | change what the product promises: price, guarantee, terms, or offer |
| `unverified` | publish a testimonial, logo, number, or fact that is not `verified` or `user-approved` |
| `license` | use an asset whose license or permission is unclear |
| `companion` | install a companion, plugin, MCP server, or package outside the contract's Companions line |
| `scope` | change the scope, profile, stack, or depth |
| `data` | touch production data, run a destructive migration, or delete data |
| `undecided` | take a privacy, legal, payment, or security decision that the brief and architecture have not already settled |
| `budget` | go past the time, cost, or performance budget |
| `repeat-failure` | try a fourth fix for a problem that three fixes did not solve |
| `critical-finding` | release past a Critical audit finding that cannot be fixed inside the contract |

Skills keep their own stricter stops on top of this list and never loosen it:

| Skill | Stricter stops |
|---|---|
| `content-and-assets` | Publishing legal content; a person's face or someone else's work (see "Guided and keep-going" in `content-and-assets.md`) |
| `visual-director`, `motion-graphics`, `scroll-motion` | Work rated `very-heavy`; a required asset missing; a choice that changes the product's message |
| `add-3d`, Anatomy | A model or companion that is not in the contract; an Anatomy Epic, never started without the user's explicit choice |
| `build-feature` | Live payment keys, real payments, or production personal data, even in a test |
| `data-migration` | The explicit-yes list in [Conditional skills](#conditional-skills) |
| `growth-experiments` | The explicit-yes list in [Conditional skills](#conditional-skills) |
| `deploy` | Any production step; a host command that is not clearly a preview |

When a stop happens:

1. Bring the project to a safe state: the build passes, no half-written file is left, and nothing was sent anywhere.
2. Write the stop in the run log under `## Interventions`: the time, the kind from the table, what was needed, and what was done before stopping.
3. Ask one clear question, with options when the answer can be predicted, in the user's language.
4. After the answer, continue from where the run stopped. The stage approvals do not come back.

Small ambiguities take the lightest choice that stays inside the brief, recorded in the run log. Large ones that change the scope are stops.

## Depth full

A `full` site (sign-in, money, or stored personal data) may run `autonomous-preview`, with these additions:

- Payments, email, and every integration use sandbox or test keys; `Data` is `none` or `sandbox only`.
- The plan that `build-feature` writes for a feature with money, personal data, or authentication goes into the run log instead of waiting for approval, but only when every decision it relies on (provider, roles, retention, refunds) is already in the brief or the architecture; otherwise it is an `undecided` stop. Tests come first, as `build-feature` requires.
- `audit-backend` runs scoped to each such feature before the next item, and a Critical finding there is fixed before the run continues.
- A preview never holds real personal data.

## Conditional skills

`existing-site` is the way in for an existing codebase. `data-migration` runs only when data moves; `growth-experiments` runs only after the site is live and its analytics are verified. Neither adds a stage to a new site.

| Skill | Claude does on its own | Needs the user's explicit yes, also in an autonomous run |
|---|---|---|
| `data-migration` | Inventory, mapping, import scripts, the dry run, and sandbox runs | Production data, users and passwords, deleting or merging records, money differences, important URL changes, cutover, DNS, and rollback |
| `growth-experiments` | Funnel analysis, the backlog, variants, and reports | Prices and terms, new claims or social proof, collecting new personal data, launching on production traffic, a ship decision that changes the offer, and paid experiment services |

## Repair loop

1. Run the checks that apply (build, lint, tests, validators, screenshots, audits).
2. Classify each finding: Critical, Important, or Suggestion (the audit severities).
3. Fix the Critical and Important findings; list the Suggestions.
4. Re-run the checks the fix affects.
5. Record the before and after evidence in the run log.
6. Stop after the contract's repair loop limit for that check, or after three failed fixes for the same problem (`repeat-failure`).

Claude never deletes or skips a test, lowers a security or accessibility standard, hides a finding, invents a claim or an asset, or widens the scope to make a problem go away.

## Budgets

The contract can limit time, cost, repair loops, page and media size, companions, expensive visual capabilities, the number of pages or features, and paid APIs.

- Time is measured from the run log's start time; write the time with each stage.
- Cost is the money paid to others. Free plans and test modes cost 0; anything else is a `cost` stop unless the contract's Cost budget covers it.
- Performance is checked on the built pages with the commands in `docs/stack.md` and the experience plan's verification list.

When about four fifths of a budget is used, finish the current item to a safe state, write the progress and what is left in the run log, report, and stop. Safety and correctness are never traded for more of the feature list.

## Preview deploy by Claude

Claude deploys a preview itself only when all of these hold:

- the contract's `Preview deploy` is `allowed: <host and project>` and `Approved` has a date;
- the target is clear and the user is already signed in to that host's CLI (otherwise it is a `secret` stop: the user signs in themselves);
- no production secret and no production payment key is set for the preview;
- the data is `none` or sandbox data;
- the preview costs nothing beyond the cost budget;
- the preview cannot be mistaken for production: it is not on the production domain, it is not indexed, and the report calls it a preview.

Procedure:

1. Read `${CLAUDE_PLUGIN_ROOT}/skills/deploy/SKILL.md`. Run its pre-deploy checks that apply to a preview, then deploy with the preview form of the host's command from its section 2 (for example `npx vercel` without `--prod`, or `npx netlify-cli deploy` without `--prod`). When it is not clear that a command creates a preview and not a production deploy, do not run it: stop and ask.
2. Open the preview URL. Check the home page, the 404 page, every page in the scope, the main call to action, and forms in sandbox mode, with screenshots at 360 and 1280 px when a browser tool is available. Check that the preview is not indexed.
3. Write the URL, the command, and each check with its result under `## Preview` in the run log.

The content gate of `deploy` does not block a preview, but every visible placeholder and `missing` item goes into the report.

Production is never part of the contract in this version. The report ends by asking the user to review the preview and run `/web-creator:deploy production` themselves; `operate` follows the first production deploy.

## Run log

Every autonomous run creates `docs/run-log.md` when it starts and updates it after each stage, so another session can continue without repeating stages that are proven done. Headings stay in English; the text is in the user's language. No secret, token, password, or payment detail is ever written in it.

~~~markdown
# Run log

## Contract
Mode, the date the contract was approved, and the start time.

## Progress
| Stage | Started | Finished | Result |
|---|---|---|---|

## Decisions
- <time>: <decision> (why; the alternative)

## Checks and evidence
| Check | Command or tool | Result | Before and after |
|---|---|---|---|

## Interventions
| Time | Kind | What was needed | Answer |
|---|---|---|---|

## Costs
| Item | Amount | Within budget |
|---|---|---|

## Preview
- URL:
- Command:
- Checks:

## Remaining issues
-
~~~

The brief's Progress section stays the source of truth for which stages are done; the run log holds the reasons and the evidence. When a session continues a run, it reads both and starts from the first stage that is not ticked.

## Final report

The last message of a run, in the user's language, built from the run log:

1. The outcome first: preview URL (or why there is none), and whether the run finished inside the contract.
2. What was built, and what was left out on purpose.
3. The checks with their results, and anything not checked.
4. The decisions Claude took, and every intervention with its kind.
5. Time used and money spent against the budgets.
6. Placeholders and missing content still visible on the preview.
7. Remaining issues, each with its severity.
8. The next step: review the preview, then run `/web-creator:deploy production` yourself.

The status is honest: the run report says what was checked in this session, not what the plugin was designed to do.

## Keep going without a contract

When a `guided` user says "keep going" (or "lanjut terus"), Claude continues without the remaining stage approvals, as in earlier versions, but the stop conditions above still apply, no budget is assumed, and Claude never deploys. Claude may offer once to write the Execution contract, so the rest of the run can end at a preview without further stops; it does not ask again. "Keep going" never turns on a production deploy.

## Security and privacy

- Secrets never go into the brief, the run log, or the report.
- Production data is never used for a preview without the user's yes and its protections.
- Payments and integrations use sandbox or test keys.
- External services get the smallest access that works.
- Export files and temporary data are deleted when the run no longer needs them, inside the project folder only.
- Logs never print tokens, passwords, or payment details.
- A new companion or library is checked for its source and license before use.

## Validator

`node "${CLAUDE_PLUGIN_ROOT}/scripts/validate-execution-contract.mjs"` reads the project's `## Execution` section, `docs/run-log.md`, and `docs/experience-plan.md`. It checks that the mode is known, the goal and scope are written, the budgets are recorded, the allowed and forbidden capabilities do not overlap, the companion, asset, and data permissions use the keywords above, the preview and production deploy lines are clear, the stop conditions are present, the contract is approved before the run starts, the run log has its headings once the run has started, a preview URL appears only when the contract allows it, every experience plan uses the contract's mode and only allowed capabilities, and no secret value appears in the contract or the run log. Exit code 0 means no errors, 1 means errors, 2 means there is no contract to check. `check-project.mjs` runs the same checks when the brief has an `## Execution` section.

It checks structure. Whether a budget was really kept, or a stop really happened, is shown by the run log and judged in the eval.

## Example

A small bakery site with three pages, run to a preview:

~~~markdown
## Execution
- Mode: autonomous-preview
- Goal: the site finished to a preview URL the owner can review on a phone
- Scope: the 3 pages in the Sitemap and the WhatsApp order button
- Out of scope: online payment, a blog, an English version
- Time budget: 3 hours of work
- Cost budget: 0 (free plans only)
- Performance budget: LCP under 2.5 s and CLS under 0.1 on a mid-range phone; at most 60 KB of added JavaScript
- Repair loop limit: 3
- Visual energy: lively
- Allowed capabilities: background-system, scroll-motion, motion-graphics
- Forbidden capabilities: add-3d, anatomy, video-motion
- Companions: installed only
- Assets: the owner's photos and logo, open-license icons; buying: not allowed
- Data: none
- Parallel work: not allowed
- Preview deploy: allowed: Netlify draft deploy of the site "roti-bu-sri" (the owner signed in with npx netlify-cli login)
- Production deploy: user only
- Stop conditions: the unified list (web-creator), plus: any change to prices or the delivery area
- Report: summary, evidence, decisions, costs, and remaining issues
- Approved: 2026-12-12
~~~

## Version notes

Written on 2026-12-12 for v0.29.0. `scripts/validate-execution-contract.mjs` has tests in `scripts/tests/validate-execution-contract.test.mjs`, and the example above passes it. No autonomous run has been made yet: scenario 19 and the trigger cases for the modes have not been run, so the mode is "written, not tested".
