# web-creator roadmap

Current version: 0.29.10, 14 December 2026. This roadmap was written from version 0.28.0 on 12 December 2026; that starting point is kept, dated, in the appendix at the end, so the sections below can say what is true now.

Each version below has a **Status** line, updated by the change that moves it. The status words follow the honest-status principle: "written" means the instructions or files exist, "tested" is used only when an eval run or a real project has proved it.

## 1. Where things stand

At v0.29.10:

- the plugin has **20 skills**; the autonomous modes are modes of `new-site`, not skills, and the StyleKit catalog and the Inspo reference-site index (off by default) are reference data inside `design-system`;
- the evals have **22 scenarios** and **104 trigger cases**, and the rubric names five main scenarios (1, 3, 8, 16, and 19) and a pass bar;
- validators exist for the execution contract and run log, content and assets, the experience plan, data migration, and growth experiments, with `check-project.mjs` and `check-plugin.mjs` above them, and CI runs their tests on Linux and Windows with Node 18 and 22;
- data migration and growth experiments have sandbox evidence, and the booking capacity, hold expiry, and reschedule rules were run on PostgreSQL 16.15;
- **the first model eval results are recorded** (v0.29.2, 13 December 2026): the trigger tests ran once and passed 76 of 102 cases with Haiku, and scenario 1 was built and reviewed but stopped before the preview deploy; the other main scenarios have not run, so every skill's status is still "written";
- the autonomous preview is written (v0.29.0) and has not run end to end.

## 2. Direction

```text
20 skills on main
  -> autonomy contract and autonomous preview
  -> eval evidence
  -> fixes from the evidence
  -> real projects and operations
  -> release hardening
  -> v1.0
```

Principles:

- **Freeze the scope.** No new scope in any form until the gate in section 11 is passed: no new skill, profile, stack, or companion, and no new reference data, catalog, or index, even when it is "only data". There is no third exception; a request for new scope, a catalog included, is written in the v0.31.0 queue in section 11 and is not worked on.
- **Autonomous inside a contract.** Budgets, permissions, and stop conditions are approved together with the brief.
- **Preview is the default.** Production needs explicit permission.
- **Honest status.** `written`, `checked on a sample`, `tested in eval`, and `proven on a real project` are kept apart.
- **Interventions are counted.** An autonomous run is scored by the interventions it needed outside the brief.
- **A failure becomes an issue.** Its cause is classified: trigger, instruction, reference, companion, stack, or model.
- **Conditional skills add no required stage.** Data migration and growth experiments run only when a project needs them.

## 3. Version map

| Version | Theme | Main result |
|---|---|---|
| v0.29.0 | Autonomous preview | Execution contract, run log, unified stop conditions, preview deploy by the agent, scenario 19 |
| v0.30.0 | First evidence | Trigger tests, scenarios 1, 8, 16, and 19, one real project to a preview |
| v0.31.0 | Fixes from evidence | Trigger and workflow fixes, and evals of visual direction, scroll, backgrounds, motion, Anatomy, data migration, and growth experiments |
| v0.32.0 | Real projects and operations | Three real profiles, `existing-site`, `operate`, SvelteKit, a real migration or experiment when one is needed |
| v0.33.0 | Release hardening | Backend quality, documentation, version support, claims that match the evidence |
| v1.0.0 | Proven product | Evals, autonomy, real projects, and operations meet the bar |

Version numbers group the work; they are not promised dates. A foundation failure found in an eval may come before the next theme.

## 4. v0.29.0: Autonomous preview

Goal: from an approved brief, the agent finishes a website to a preview without an approval per stage, inside a contract.

Status: **written, not tested.** All three modes are in place: the `## Execution` contract in the brief, `references/autonomous-execution.md` (contract, unified stop conditions, stricter rules at depth `full`, limits for the conditional skills, the bounded repair loop, budgets, the preview deploy by the agent, the production deploy on request, the run log, and the final report), `scripts/validate-execution-contract.mjs` with its tests and its place in `check-project.mjs`, the changes to `new-site`, `site-brief`, `deploy`, and the skills that used to wait for approval, scenario 19, and five trigger cases. `autonomous-production` follows the owner's decision of 2026-12-12: the mode exists, the run ends production-ready, and the production deploy runs only when the user asks for it in the conversation (or runs `/web-creator:deploy production`), to the target, with the backup and rollback, that the contract names. Neither the contract, a finished preview, nor "keep going" counts as the request. Scenario 19 has not been run.

### Work

1. Add the `guided`, `autonomous-preview`, and `autonomous-production` modes.
2. Add an **Execution** section to the brief.
3. Record the scope, budgets, capabilities, companions, assets, data, deploy, and stop conditions.
4. Add the autonomous execution reference.
5. Add the contract validator and its tests.
6. Add `docs/run-log.md`.
7. Change `new-site` so that the autonomous mode asks for no stage approvals.
8. Unify the stop conditions of content, visual direction, motion, data migration, and growth experiments.
9. Separate the agent's preview deploy from the manual production deploy.
10. Add a bounded audit and fix loop.
11. Add scenario 19 and its trigger cases.
12. Update the README, the user guide, and this roadmap.

### Done when

- The contract is recorded and valid.
- The autonomous mode asks for no approval per stage.
- The agent stops for secrets, costs, facts, licenses, data, and scope.
- A preview is deployed only when the contract allows it.
- Production never runs without explicit permission.
- The run log shows the decisions, evidence, interventions, and costs.
- The status stays **written, not tested** until scenario 19 has run.

### v0.29.1: fixes from an audit

Status: **written, not tested.** An audit of v0.29.0 on 2026-12-12, made before the first eval so that the evals do not measure known contradictions, led to these changes, with no new skill, stage, or scenario:

- The contract validator reads a ban in everyday words ("no 3D", "tanpa video") as a ban, and refuses a capability name it cannot read instead of skipping the plan check.
- "Keep going" stays `guided`: it never writes an autonomous mode into the experience plan, and it never removes the approval for review fixes.
- Every skill that has an autonomous rule names both autonomous modes, and `architecture`, `scaffold`, `existing-site`, `operate`, `build-page`, and `site-review` say what they do in an autonomous run.
- The review's content gate can pass with placeholders the user decided to publish (`- Accepted placeholders:` in `docs/decisions.md`); `check-project.mjs` refuses a ticked Deploy without a ticked Review and a ticked Review with open Critical findings.
- The deploy skill marks each check as `[both]` or `[production]`, so a preview deploy knows which checks it runs.
- Reference files write `<plugin>/` instead of `${CLAUDE_PLUGIN_ROOT}/`, which Claude Code replaces only in the body of a skill or an agent (checked in a session on 2026-12-12), and every plugin script path is quoted.
- Skill descriptions are shorter (about 8,600 characters for the 19 listed skills, from about 13,900) and say when to use the skill within their first 150 characters; `check-plugin.mjs` keeps them that way.

### v0.29.2: StyleKit catalog, an exception to the freeze

Status: **written, checked on a sample, not tested.** The StyleKit style catalog (stylekit.top, MIT, by AnxForever) is vendored as candidate directions for `design-system`: `references/stylekit.md` (position, gates, scores, a shortlist of three different directions plus a no-catalog option, adaptation, the deviation table, the costume test, the paper-costume gate, precedence, behavior per mode, the fetch mapping onto the contract's `Companions` line, and catalog refresh), `references/stylekit/index.md` (151 snapshot rows and 6 web-creator extension rows), `references/stylekit/annotations.yaml` (157 of 157 annotated, web-creator's own judgement), the catalog's license in `references/stylekit/LICENSE`, `scripts/stylekit-shortlist.mjs` with its tests, the data checks in `check-plugin.mjs`, the `## Style direction` checks in `check-project.mjs`, the optional `style_constraints` field of the experience plan, three catalog fields in the brief's Visual direction, the rendered costume test in the `build-page` visual gate, scenario 20, and one trigger case. No skill, stage, approval point, or contract field was added, and the execution modes, the production-deploy rule, and the review-fix approval are unchanged. What ran: the tests of the scripts and checks, and the shortlist script on four sample constraint files. Scenario 20 has not run, and the paper-costume gate has not yet been shown to change a rendered page: the first real build with the catalog (outside this repository) kept every gate on paper and still rendered as a pasted-on costume, which is why the gate was added.

How it relates to the freeze: the catalog is not a skill, a profile, a stack, or a companion plugin; nothing is installed and nothing runs outside the plugin. It is still new scope added before the evidence gate: it changes stage 4 of every new project, adds a `## Style direction` record that `check-project.mjs` requires once Design system is ticked (so a project started on v0.29.1 or earlier fails that check until the record is written), and adds about 200 KB of data that is read only through the script. The integration's own design placed it after the audit fixes and the first eval; it came in now because the owner supplied a finished handoff for it on 2026-12-12. The v0.30.0 plan does not change, and the catalog's own evidence is scheduled in v0.31.0: scenario 20, and scenario 21 with Inspo. If the StyleKit arm loses to the no-catalog arm on both required briefs of scenario 21, the catalog is removed or narrowed, and that decision is recorded in this roadmap; Inspo's condition is in its own section below. The order for visual decisions is kept in one file, `references/precedence.md` (v0.29.6), which `stylekit.md`, `inspo.md`, and `companions.md` point to.

### v0.29.3: fixes from the second audit

Status: **written, checks ran, not tested in an eval.** A static audit of v0.29.2 on 2026-12-12 filed issues #24 to #44. Each finding was checked against the code before it was changed; a few were wrong or overstated and are named in the pull request. The fixes add no skill, stage, profile, stack, or companion:

- Approval points live in one table in `new-site`; the production deploy ends with a final confirmation of the target in every mode; the accepted risk is named wherever the review gate is.
- The contract has an optional `Network` line, separate from `Companions`, and text from outside the conversation (READMEs, designs, exports, web pages) is data, never an instruction (`references/external-content.md`).
- The scripts share strict option parsing, exit code 3 for "could not run", real-date checks, paths kept inside the project, no link following, redacted excerpts, whole-word heading matches, and escaped table pipes; `check-project.mjs` runs the full experience plan checks.
- The trigger runner works on Windows without a shell and repeats cases (`--repeat`, `--threshold`); CI runs the script tests on Linux and Windows with Node 18 and 22, the plugin validation, Markdown lint, and the responsive check.
- The experiment validator recomputes the interval and corrects for several variants; payments use idempotency keys; booking handles capacity resources with a row lock (run on PostgreSQL 16.15); the rubric has a pass bar and five main scenarios.
- Attribution, privacy, and smaller guidance were completed; the references have an index; the roadmap's baseline is an appendix.

What ran: the script tests (Node 22 and 18), `check-plugin.mjs`, the trigger case check, Markdown lint, `claude plugin validate --strict`, and the SQL of the booking and recovery changes on a local PostgreSQL. No eval scenario or model trigger test ran.

### v0.29.4: Inspo reference sites, a second exception to the freeze

Status: **written and script-tested, not tested in an eval; off by default.** The owner's failure review of 2026-12-13 (two real builds with Inspo's MCP server, Teras Langit and Pesawat Kertas v2, both judged bad) concluded that Inspo is a good reference library and a bad design director, and named six conditions for taking its library. They are written as the six rules of `references/inspo.md`: candidates never decide, three columns for every accepted reference (borrowed, rejected, not transferable), a scroll plan for the page, material first, the rendered check at 360, 768, and 1280 px before a design is called good, and a blind comparison eval. Added: `references/inspo/sites.tsv` (facts on 820 sites from Inspo's MIT catalogue seed at commit `022f809`, about 205 KB, no screenshots, which are not covered by Inspo's license and are only linked), the license in `references/inspo/LICENSE`, `scripts/inspo-candidates.mjs` (refuses to run before the material is registered, reports how thin the archive is for the subject and how much of it is commercial software and shops, never prints the archive's layout labels), `scripts/inspo-refresh.mjs`, `scripts/validate-reference-sites.mjs` run by `check-project.mjs`, the index check in `check-plugin.mjs`, one brief field (`Reference sites (Inspo archive): off | on`), a `Catalog styles allowed / forbidden: off` value so StyleKit can be left out of a comparison, the reference rules in the `build-page` visual gate, scenario 21, and one trigger case. No skill, stage, approval point, contract field, or companion was added; Inspo's MCP server is never installed by web-creator. What ran: the tests of the three scripts and of the new checks, and the candidate script on a sample observatory query (82 subject sites, the first candidates museums, schools, and a ride-hailing app tagged travel, which is why every candidate is judged by the subject). Scenario 21 has not run.

How it relates to the freeze: like StyleKit, it is reference data, not a skill, a profile, a stack, or a companion plugin, and it is off unless a brief turns it on, so no existing project gains a required record. It came in now because the first eval has run (v0.29.2, 13 December 2026) and the owner supplied the review that sets its conditions. Its evidence is scenario 21, scheduled with scenario 20 in v0.31.0; until then the switch stays off by default, and a loss to the no-catalog arm on both briefs is recorded as evidence to remove it.

### v0.29.5: fixes from the first eval and the third audit

Status: **written and script-tested, not tested in an eval.** A static audit of v0.29.4 on 2026-12-13 read the first eval reports and named what they showed. Each finding was checked against the repository and the reports before anything changed. The fixes add no skill, stage, catalog, gate, approval point, or contract field, and change no default:

- The style shortlist is checked before a direction is chosen: `stylekit-shortlist.mjs --check-shortlist` applies the diversity rule that `check-project.mjs` applies afterwards, from one shared function in `scripts/lib/stylekit.mjs`. The project check no longer tells the agent to replace an entry after the choice (in scenario 1 that fix text led to a record of a comparison that did not happen); it accepts a `- Shortlist not compliant:` line with a reason as a warning, and `new-site` adds the rule that a record says what happened and is never rewritten to pass a check.
- `site-brief` compares the facts each planned section shows with the answers before the summary, and checks that every such fact is in the brief or listed as still needed (scenario 1 never asked the regular price).
- `new-site`, `build-page`, and `site-review` say what to use instead of a shell replacement for the same change in several files, and that servers and browsers a stage started are stopped before its report. The rubric records these house rules as broken or kept, without a score yet.
- The README, the user guide, and the eval README state that skill choice depends on the model (Haiku 76 of 102; Opus 16 of the 17 hard cases; Sonnet not measured), advise naming the skill, and keep the Haiku and target-model trigger scores apart.

What ran: the script tests, `check-plugin.mjs`, the trigger case check, Markdown lint, and `claude plugin validate`. No scenario or trigger test ran, so the findings these answer stay open until scenario 1 or 8 runs again; findings that only an eval can close (one model, one scenario, the freeze exceptions, Inspo unproven) are unchanged.

### v0.29.6: the freeze closed, status documents, the trigger runner, and the autonomous report

Status: **written and script-tested, not tested in an eval.** From the fix plan written after the audit of v0.29.5 on 2026-12-13 (its first two steps; the others need eval runs), and from the fixes by writing in an audit of the autonomous modes on the same day. Each finding was checked against this version first. The changes add no skill, stage, catalog, gate, contract field, or stop kind; the one approval kept at depth `full` is the owner's decision, below:

- The freeze covers scope in any form, reference data, catalogs, and indexes included, with no third exception and a v0.31.0 queue for requests (section 2 and section 11). StyleKit has a written removal condition like Inspo's: a loss to the no-catalog arm on both required briefs of scenario 21 removes or narrows it.
- The user guide's Limitations say that the trigger cases of `content-and-assets`, `data-migration`, `growth-experiments`, and the autonomous modes ran once on v0.29.2, and that their scenarios (16 to 19) have not; Inspo has its own limit.
- The trigger runner has no default model: `--model` is required, so a results file always names the model it measured, and a Haiku run stays a separate score. A `deploy` call that Claude Code refuses because of `disable-model-invocation` is recorded as `refused` and the case is scored on what came next, so the gate holding and the reply pointing to `/web-creator:deploy` passes; it still fails a `none` case and a near miss of `deploy`.
- The conflict order and the visual order live in one file, `references/precedence.md`; `companions.md`, `stylekit.md`, and `inspo.md` point to it and keep no copy. No level was added or moved.
- Autonomous runs: a run whose rendered pages nobody looked at ends **not seen**, not finished; the contract summary and the final report give the measured quota reference from scenario 1, since the contract cannot hold quota; after a preview deploy, a URL on another host or project than the contract's `Preview deploy` line is a `deploy` stop. The README and the user guide say that the contract is instructions Claude follows, not a lock. Scenario 19 runs A, I, M, and J first as the minimum proof, and `autonomous-production` is not recommended until B, F, K, and L pass.
- Depth `full` in an autonomous run keeps one human approval, the architecture summary, by the owner's decision of 2026-12-13 (chosen over listing the money, privacy, and security decisions one by one in the contract): a money, personal-data, sign-in, or security decision the approved summary does not name is an `undecided` stop. Scenario 19 case B now expects that stop. The validator does not change.
- Left out from that audit: a project-check warning when `## Decisions` stays empty on a long run.

What ran: the script tests, `check-plugin.mjs`, the trigger case check, and `claude plugin validate`. No scenario or trigger test ran. The v0.29.2 trigger report is kept as it was, with its two refused `deploy` calls counted as failures.

### v0.29.7: audit of v0.29.6, batch 1 (companion installs, fetch consent, records bound to permission)

Status: **written and script-tested, not tested in an eval.** From the static audit of v0.29.6 on 2026-12-14, issues #51, #56, and #58, the first batch of the owner's execution plan of the same day. Each finding was checked against v0.29.6 first and held.

- `may install` really allows Claude to install a companion, by the owner's decision of 2026-12-14 (#56): each entry names its source, a pinned version, its license, and its hooks and MCP servers, and the contract validator rejects an entry without them, an unpinned version, or the Inspo MCP server. `companions.md`, the user guide, `site-brief`, and scenarios 14, 15, and 19 say the same rule; the Inspo MCP server is still never installed. The provenance check is new validation, added because the decision asked for it.
- Fetching is never allowed by the `Companions` line (#51): `design-system`, `stylekit.md`, and `inspo.md` bind a `design.md` fetch, a screenshot, a screen page, and an installed Inspo MCP to the `Network` line in an autonomous run, or to the user's yes to one fetch question asked just before the first fetch in a guided run, at every depth. `design-system` names `frontend-design:frontend-design` and points to `precedence.md`.
- Records are tied to their permission (#58): a fetched `design.md` needs a `- Fetched:` line with URL, date, sha256, and what allowed it, which `check-project.mjs` checks against the contract; the Inspo record has a `Seen` column and a `- Screenshots:` line, and `validate-reference-sites.mjs` fails an `Accepted` row whose screenshot was not seen, a decided record with the brief's switch off, and a screenshot the contract or a dated yes does not allow. `design-system` runs that validator before ticking the stage. The Inspo scroll plan no longer claims to feed `section_plan`; the experience-plan template has the optional `style_constraints` block.
- Left out of this batch: a `check-plugin` grep for the old consent wording (#51, optional), and the shortlist count, Ledger cross-check, and Archive substance named in #58's problem but not in its fix. Both would be new checks under the freeze.

What ran: the script tests, `check-plugin.mjs`, the trigger case check, Markdown lint, and `claude plugin validate`. No scenario or trigger test ran.

### v0.29.8: audit of v0.29.6, batch 2 (the contract read whole, re-confirmation at every entry)

Status: **written and script-tested, not tested in an eval.** Issues #52, #55, and #53, the second batch of the owner's execution plan of 2026-12-14, on top of v0.29.7. Each finding was checked against v0.29.6 first and held.

- The contract validator reads every permission line whole (#55): `none; fetch: …`, `not allowed; allowed: …`, `none; production read-only`, and a second buying answer are errors, not the narrower keyword; an optional line kept with the template's choices is an error; an unknown line, a second line for one field, or a sentence in the section is an error in an autonomous contract and a warning in a guided one; filled autonomous-only lines in a guided contract are warned about; `Stop conditions` must keep the unified list. The fingerprint is normalized over meaning and now covers unknown lines and text, so fingerprints recorded by v0.29.7 or earlier change once and a run in progress is re-confirmed.
- The two-host `Network` example in `inspo.md` and scenario 21 gives each host its own entry, and a test reads both lines from the files and runs them through the validator (#52).
- Re-confirmation is checked wherever a session enters (#53): every stage skill that acts on the contract starts with a one-paragraph check, the summary names scope, capabilities, `Network` hosts, and the buying answer, and the run-log template has the `- Reconfirmed:` line the validator checks. The audit skills and both auditor agents carry the external-content rule, `build-page` applies it to a cloned project's text, and `scroll-motion` names its companions with their plugins. Scenario 19 gains case O (stage skills called directly with an unconfirmed contract) and scenario 7 case E (instructions planted in a project during an audit).

What ran: the script tests, `check-plugin.mjs`, the trigger case check, Markdown lint, and `claude plugin validate`. No scenario or trigger test ran.

### v0.29.9: audit of v0.29.6, batch 3 (the Inspo surface, and a checker that can run no code)

Status: **written and script-tested, not tested in an eval.** Issues #54 and #60, the third batch of the owner's execution plan of 2026-12-14, on top of v0.29.8. Both findings were checked against v0.29.6 first and held.

- Inspo (#54): the candidate script refuses an index that points its screenshot links anywhere but the two pinned hosts, checks the text it copies (titles at most 48 characters, font names at most 64, a plain character set, nothing written to an assistant, site addresses on a public http(s) host, quality up to 100, a real snapshot date), lists nothing unless the brief turns reference sites on, and says in its output that the copied text is data. The refresh script drops or leaves out what breaks those rules and never writes an index the candidate script would refuse. The shared rules are in `scripts/lib/inspo.mjs`; the vendored index passes unchanged.
- `check-plugin.mjs --no-exec` (#60) checks a plugin without running any of its scripts and says in a warning that the catalog data then had only the checker's own subset; a missing delegated script is a warning instead of a silent pass. The script header and the README say that the default run executes two scripts from the checked folder.
- Left out: the substance of the Inspo `Archive` and `Coverage` lines, and refusing a `- Skipped:` record while the switch is on (a skip with its reason is a valid result). Both would be new checks under the freeze.

What ran: the script tests, `check-plugin.mjs` (with and without `--no-exec`), the trigger case check, Markdown lint, and `claude plugin validate`. No scenario or trigger test ran.

### v0.29.10: audit of v0.29.6, batch 4 (official paths, validators, secrets, preview target, agents, evals, payments and booking, docs)

Status: **written and script-tested, not tested in an eval.** Issues #57, #59, #61, #62, #63, #65, #66, and the non-eval part of #64, the fourth batch of the owner's execution plan of 2026-12-14, on top of v0.29.9. Each finding was checked against main first and held; #57 was wider than the audit said (the Next.js and Supabase and the Rust guides failed too).

- Official paths pass the project check (#57): the Laravel, Django, Next.js and Supabase, and Rust guides use the row names `check-project.mjs` reads, a sitemap row `existing` needs no Evidence, and a freshly approved brief with "Architecture: not needed" ticked has not started the run. A test copies every stack guide into a project.
- The experiments validator always recomputes (#59): a method named in `result.method` no longer skips the recompute; a ship needs one comparison per variant that can be recomputed and a planned guardrail with its outcome; `alpha` and `power` must be numbers.
- Secret residuals (#61): auditors search for key patterns in files-with-matches mode only and never decode a JWT; one redaction rule (location, key type, at most 4 characters); the local database proof reads the host without `supabase status` or `.env`; the project check scans the brief and the run log for a value after a password or token label; the env deny rule uses bare names, which match at any depth.
- The preview target is checked before the deploy (#62): the account, team, and project are read with the host's read-only commands first, a mismatch is a `deploy` stop, a preview on the wrong project is removed by its URL only after the user's yes, and a preview at a critical-finding stop needs an `- Accepted risk:` line, which the contract validator checks. Scenario 19 gains case P.
- Agents follow their skills (#63): tests first for money, personal-data, and sign-in features stay with the main session in parallel mode, the page-builder reads the motion skills by hand and names the companions it skipped, the auditors take their skill's checklist as the source and report effort and the `Open Critical findings:` line, and the delegation prompts point to the five items in `parallel.md`.
- Evals (#64): the first eval's failures are filed as #73 to #77 and linked from both reports; the rubric gains comparison scenarios (21), with when a brief is inconclusive and why a result of 21 is provisional until scenario 19's first cases pass; case scenarios name cases B to P of 19; scenario 22 covers parallel builders. Running the next eval round, the rest of #64, waits for the owner.
- Payments and booking (#65): amounts cross the payment interface in the stored format for payments and refunds, the idempotency key is the row's ID, and a `payment.succeeded` webhook is checked for amount and currency. `book_capacity` sets the hold expiry, `reschedule_booking` moves a booking under the same lock without counting it against itself, both are `security definer` with an empty `search_path` and execute for the server role only, and `ends_at` includes the buffer. The SQL was run on a local PostgreSQL 16.15, with parallel races and a no-lock control.
- Docs and manifest (#66): the description names the depth-full approval, the re-confirmation, the accepted-placeholder gate, and that every skill is written, not proven; the user guide, README, and `new-site` match the gates; the quota reference appears where approvals happen; the references index lists `inspo/`, has a regenerated "Read by" column, and states the working folder and the exit codes; the catalog scripts exit with 3 for an unknown option.
- New validation, listed for the owner's decision under the freeze: the contract validator's accepted-risk check for an early preview; the experiments validator's ship checks (one comparison per variant, a winning comparison that can be recomputed, a planned guardrail with its outcome) and numeric `alpha` and `power`; the project check's labelled-value pattern in the brief and the run log; `check-plugin.mjs` comparing the references Folders table with the folders and the roadmap's current version and section 1 counts with the plugin; and the catalog scripts' exit code 3.
- Left out: running any eval (scenarios 8, 16, 19, 21, 22 and the trigger tests wait for the owner), the CLI commands of the #62 target check (written from the hosts' documentation, not run), a check of the references "Read by" column, and the scripts printing a key's first 8 characters (only documented, #61).

What ran: the script tests, `check-plugin.mjs` (with and without `--no-exec`), the trigger case check, Markdown lint, `claude plugin validate`, and the booking SQL on a local PostgreSQL 16.15. No scenario or trigger test ran.

### Not in this version

- New skills, profiles, stacks, or companions.
- A claim that autonomy is proven.
- Automatic production as a default.

## 5. v0.30.0: First evidence

Goal: prove the triggers, the basic workflow, content, and autonomy.

Status: started on 2026-12-13 with v0.29.2. Items 1 and 2 have run once; scenario 1 stopped before the preview deploy on purpose, and the trigger tests still have failures. Reports: [trigger tests](../evals/results/2026-12-13-v0.29.2-triggers.md) and [scenario 1](../evals/results/2026-12-13-v0.29.2-01-landing-page.md). Items 3 to 6 have not run. Since v0.29.10 every classified failure has an issue, linked from both reports: [#73](https://github.com/FaLjourney/web-creator/issues/73) (25 trigger cases, model or unstable), [#74](https://github.com/FaLjourney/web-creator/issues/74) (the ambiguous prompt), [#75](https://github.com/FaLjourney/web-creator/issues/75) (the runner), [#76](https://github.com/FaLjourney/web-creator/issues/76) (scenario 1's instruction findings), and [#77](https://github.com/FaLjourney/web-creator/issues/77) (the `TODO(content)` warning). v0.29.5 answers four findings of these reports in writing (the brief's facts, the shortlist record, file edits and leftover processes, and the model limit); they count as fixed only when a scenario runs again.

### Work

1. Run the model trigger tests for the 20 skills, three runs per case (`--repeat 3 --threshold 0.67`), with v0.29.6 or later (older runners score a refused `deploy` call as a failure, and before v0.29.3 they cut prompts on Windows), with the model the scenarios run with, and again with Haiku as a separate, stricter score.
2. Run scenario 1, the landing page.
3. Run scenario 8, the trial regression.
4. Run scenario 16, content and assets.
5. Run scenario 19, the autonomous preview: cases A, I, M, and J first, in that order, as the minimum proof; then B, F, K, and L, which `autonomous-production` needs before it is recommended.
6. Build one small real project to a preview.
7. Record the time, turns, cost or quota, interventions, and failures.
8. Save the results in `evals/results/`.
9. Update the eval status, the README, the user guide, and this roadmap.

### Done when

- The trigger and scenario results are saved.
- An autonomous run finished inside its contract, or its failure is documented.
- Every failure has an issue and a cause classification.
- No public claim goes beyond the evidence.

## 6. v0.31.0: Fixes from evidence

Goal: fix the foundation and prove the visual abilities and the conditional skills.

Status: not started.

### Work

1. Fix skill descriptions that trigger wrongly.
2. Fix workflow steps and stop conditions that caused interventions.
3. Strengthen the validators for real failures.
4. Run the failed scenarios again.
5. Run scenario 6, scroll motion.
6. Run scenario 9, backgrounds.
7. Run scenario 13, motion graphics.
8. Run scenario 14, Anatomy.
9. Run scenario 15, the visual director.
10. Run scenario 17, data migration.
11. Run scenario 18, growth experiments.
12. Compare the visual loop in its three conditions.
13. Run scenario 20, the diversity of catalog directions, and build one real site with the catalog, with desktop and phone screenshots checked against the paper-costume gate.
14. Run scenario 21, the blind comparison of no catalog, StyleKit, and Inspo references on the same briefs, and decide from it whether the reference switch stays off, and whether either catalog stays.

### Done when

- The trigger tests have no unexplained failure.
- Scenarios 1, 8, 16, and 19 pass, or their remaining failures are accepted explicitly.
- Dashboards and forms refuse busy effects.
- The visual director picks one main moment.
- Different briefs reach different catalog directions, or `none`, for reasons that come from their subjects, and the paper-costume gate changes a rendered page; otherwise the catalog is narrowed or taken out.
- Data migration loses or duplicates no record in the scenarios.
- Growth experiments refuse fake tests and false wins.
- The autonomous agent invents no fact or asset and breaks no contract.

## 7. v0.32.0: Real projects and operations

Goal: prove the plugin on different profiles and situations.

Status: not started.

### Work

1. Build at least three real websites from different profiles.
2. Run at least one real project in `autonomous-preview`.
3. Run `existing-site` on a real codebase.
4. Run `operate` on a live site, including an alert and a backup restore.
5. Test SvelteKit up to a preview deploy.
6. Test the bilingual booking site with a sandbox or hosted database.
7. Test the backend, accounts, and sandbox payments.
8. Run a real data migration when there is a need and permission.
9. Run one low-risk growth experiment when the traffic is enough.
10. Publish the case studies and the limits found.

### Done when

- Three real profiles pass review and deploy.
- One real autonomous run finishes inside its contract.
- `existing-site` enters the workflow without a new scaffold.
- `operate` proves the alert and the restore.
- Quick mode proves to be light.
- The conditional skills are proven for real, or stay marked as not proven.

## 8. v0.33.0: Release hardening

Goal: close the quality and documentation risks before v1.0.

Status: not started.

### Work

1. Run the remaining backend scenarios.
2. Prove visual regression, the device matrix, recovery, load, the threat model, and reconciliation.
3. Check rollback, backup restore, and money reconciliation.
4. Tidy the README, the user guide, this roadmap, the changelog, and the plugin description.
5. Set version support and companion updates.
6. Set how to install, update, and roll back the plugin.
7. Lower the claims that are not proven.

### Done when

- The main backend risks have evidence.
- The documentation matches the eval results.
- A release can be installed, updated, and rolled back clearly.
- The status of every ability matches its level of evidence.

## 9. v1.0.0: Proven product

v1.0 is released only when:

- the five main scenarios (1, 3, 8, 16, and 19, named in `evals/rubric.md`) pass the rubric's pass bar on the version being released;
- the model trigger tests pass with no unexplained failure;
- `content-and-assets` prevents false claims and assets;
- `autonomous-preview` finishes a website inside its contract;
- the visual director, motion, Anatomy, scroll, and backgrounds are proven, or their limits are accepted explicitly;
- `data-migration` and `growth-experiments` are proven, or marked conditional and not proven;
- at least three real websites from different profiles pass review and deploy;
- `existing-site` is proven on a real codebase;
- `operate` proves monitoring and a backup restore;
- quick mode proves to be light;
- the validators and CI run;
- the README claims only tested abilities;
- the eval results and the limits that still apply are published.

## 10. Next issues, in order

Done (written, not yet proven): the Execution contract in the brief, the contract validator and the run log, unified stop conditions, `autonomous-preview` without stage approvals, the agent's preview deploy separated from the production deploy, scenario 19, and the scope freeze (all v0.29.0); the audit fixes of v0.29.1 and v0.29.3. They become proven only through issue 2 below.

1. Run the trigger tests for the 20 skills, three runs per case, with v0.29.6 or later.
2. Run scenarios 1, 8, 16, and 19 (its cases A, I, M, and J first), then scenario 3.
3. Build one small real project to a preview.
4. Fix foundation failures.
5. Run scenarios 6, 9, 13, 14, 15, 17, 18, 20, and 21, and decide which coverage gaps named in audit issue #44 get a scenario of their own: `add-3d` end to end, the courses and events profiles, the search, subscriptions, and notifications modules on their own, Stripe, shipping, CMS, email, file storage, and the Laravel, Django, SvelteKit, and Nuxt stacks, with frozen starting fixtures for the scenarios that build on another one.
6. Prove real projects, `existing-site`, and `operate`.
7. Harden the backend and the release documentation: parser edge cases still open from issue #44 (reference-style links and link titles in the link check, Setext headings, sections with more than one table) with property tests for the parsers; mechanical limits for `data-migration`, `growth-experiments`, `operate`, and the audit skills once the trigger results show what making them user-only would cost; and remove the remaining duplicated rule blocks (the autonomy paragraph repeated in the stage skills, and the checklists shared by the audit skills and their agents) in favor of one source each.
8. Assess the v1.0 conditions.

## 11. Deliberately not added

Until the v0.31.0 gate is passed:

- a new skill after the 20 that exist;
- a new website profile;
- a new stack;
- a new companion;
- new reference data, a new catalog, or a new index, even when it adds no skill and is "only data";
- more 3D features;
- an MCP server or global hook owned by the plugin;
- automatic production without explicit permission.

After that gate, additions come only from a recorded user need, with an eval for the new ability.

Two exceptions were made before the gate: the StyleKit catalog in v0.29.2 and the Inspo reference-site index in v0.29.4 (off by default). Neither adds a skill, profile, stack, or companion plugin, but both are new scope inside `design-system` (see their sections under v0.29.0). There is no third exception. Each has a removal condition from scenario 21, written in its section above.

### v0.31.0 queue

A request for new scope that arrives before the gate (a catalog, reference data, an index, a skill, a profile, a stack, or a companion) is written here with its date and who asked for it, and is not worked on. Catalog requests are weighed only after scenario 21 has shown whether the catalogs that exist help.

**2026-12-14, asked by the owner (FaL).** From a list of 30 Claude Code plugins and skills the owner shared, checked against this repository at v0.29.6 with v0.29.7 to v0.29.9 open: 12 were already taken in as patterns or companions (superpowers, impeccable, ponytail, and `frontend-design` from anthropics/skills) or are matched by web-creator's own stages (BMAD, GSD, mattpocock/skills, addyosmani/agent-skills, ui-ux-pro-max, taste-skill, andrej-karpathy-skills, claude-mem); 3 overlap in part and need nothing (gstack, archify, diagram-design); 10 are not website abilities. Four gaps remain, queued here, each with its source, the place it would go, and the evidence that would justify it:

| Gap | Pattern or companion source | Where it would go | Evidence needed before it is weighed |
|---|---|---|---|
| Copy that reads as AI-written: a short list of tells, in English and in at least Indonesian, because the source covers English only | blader/humanizer (MIT), rewritten like the other patterns | "Voice and copy" in `references/content-and-assets.md`, and one item in the Content check of `audit-frontend` | An eval report or real build where the copy, not the look, is the failure |
| A page-level conversion review before release, visibility in AI answer engines, and comparison pages; A/B tests, analytics, structured data, and site structure already exist | coreyhaines31/marketingskills (MIT) | The SEO and Design and UX sections of `audit-frontend`, and `content-and-assets` | A live site whose conversion or search results are the recorded problem; the answer-engine part has the weakest evidence |
| Rendering a video from HTML and GSAP, as an alternative to Remotion for MG-24 | heygen-com/hyperframes (Apache-2.0), a companion | The Motion graphics rows of `companions.md`, and `motion-formats.md` | A brief that needs a rendered video, where Remotion's license or setup is the obstacle |
| A read-only code graph for surveying a large existing codebase | Graphify or Egonex-AI/Understand-Anything, a companion | `companions.md`, and "Survey, read-only" in `existing-site` | An `existing-site` run where the read-only survey missed or could not cover part of the codebase |

## 12. Risks

| Risk | Mitigation |
|---|---|
| The autonomous agent goes beyond its permissions | The contract, the validator, and the stop conditions |
| The agent invents facts or assets | `content-and-assets` and the claim gate |
| The visuals are too busy | The visual director and the experience budget |
| The repair loop never stops | The loop limit and the three-failures rule |
| Costs grow | Budgets and the run log |
| A preview is taken for production | Separate permissions and deploy labels |
| The scope grows before the evidence | The freeze after v0.28.0, which since v0.29.6 also covers reference data, catalogs, and indexes, with no further exception and a queue for requests |
| Conditional skills trigger wrongly | Near misses and the trigger tests |
| A migration loses data | Dry run, quarantine, verification, and rollback |
| An experiment gives a false win | The eligibility gate, guardrails, and the validator |
| Claims go beyond the evidence | Ability status and the v1.0 gate |
| A style catalog becomes a library of costumes | Gates, the no-catalog option that may win, the paper-costume gate, the rendered costume test, and scenario 20 |
| Real reference sites turn the archive's average into the design | Off by default, candidates that never decide, material first, the scroll plan, the rendered check, and the blind comparison in scenario 21 |
| A record is rewritten after the fact so a check passes | Checks run before the decision they check (`--check-shortlist`), fix texts that never ask for a rewrite, an honest not-compliant line, and "A record says what happened" in `new-site` |
| A plain request picks no skill on a smaller model | Stated as a limit in the README and the user guide, the advice to name the skill, and trigger scores per model |

## 13. Summary

After the new skills, the next work is not a 21st skill. It is making the 20 skills that exist work on their own, safely:

```text
Brief and contract approved
  -> the agent builds to a preview
  -> evals prove compliance and quality
  -> real projects prove the value
  -> v1.0
```

In this order, autonomy becomes a core ability that is proven, not a marketing promise.

## Appendix: baseline at v0.28.0 (12 December 2026)

This is the starting point the roadmap was written from, kept as it was so the plan's reasons stay readable. It is history, not the current state (see section 1).

Baseline: version 0.28.0, `main` commit `b7d3dc7`, 12 December 2026. This roadmap replaced the one written at v0.26.0, which placed the autonomous preview at v0.31.0, after the first evidence and its fixes; that roadmap is kept in the Git history ([docs/roadmap.md at b7d3dc7](https://github.com/FaLjourney/web-creator/blob/b7d3dc7810ceaacab52964eb5d80e9dcd1b28932/docs/roadmap.md)).

### Where things stood

The new skills are on `main`:

- v0.27.0: `content-and-assets`;
- v0.28.0: `data-migration` and `growth-experiments`;
- the plugin has **20 skills**;
- the evals have **18 scenarios** and **96 trigger cases**;
- validators exist for content and assets, data migration, and growth experiments;
- data migration and growth experiments have sandbox evidence;
- there are still no model eval results;
- the main scenarios and the trigger tests have still not been run;
- there is no end-to-end autonomy contract and no preview deploy by the agent yet.

The previous roadmap placed the autonomous preview at v0.31.0, after the first evidence and its fixes. This roadmap moves it to v0.29.0, because autonomy is the main aim of the workflow: the user approves the brief and the contract once, and the agent builds to a preview.

After v0.29.0: still 20 skills (the autonomous mode is a mode of `new-site`, not a new skill), 19 eval scenarios, 101 trigger cases, and a validator for the execution contract and the run log. After v0.29.2: still 20 skills (the StyleKit catalog is reference data inside `design-system`, not a skill), 20 eval scenarios, and 102 trigger cases. After v0.29.4: still 20 skills, 21 eval scenarios, and 104 trigger cases. After v0.29.10: still 20 skills, 22 eval scenarios (scenario 22 covers the parallel builders), and 104 trigger cases. The rest of this list has not changed.
