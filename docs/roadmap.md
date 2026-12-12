# web-creator roadmap

Baseline: version 0.26.0, `main` commit `e03153a`, 12 December 2026. This roadmap replaces the one written after v0.14.0, whose version order had been overtaken by the releases; that earlier roadmap is kept in the Git history ([docs/roadmap.md at e03153a](https://github.com/FaLjourney/web-creator/blob/e03153ab648c1c34d090cfc5829d86141f1b6a8f/docs/roadmap.md)).

Each version below has a **Status** line, updated by the change that moves it. The status words follow principle 3: "written" means the instructions or files exist, "tested" is used only when an eval run or a real project has proved it.

## 1. Where things stand

`main` now holds the work that earlier lived only on branches:

- v0.23.0: quality and risk checks;
- v0.24.0: `motion-graphics`;
- v0.25.0: Anatomy as a conditional companion;
- v0.26.0: `visual-director`, the experience plan, and its validator.

Measured at v0.26.0, when this roadmap was written:

- 17 skills;
- 15 eval scenarios;
- 75 trigger cases;
- validators for the plugin, the project, and the experience plan;
- no model eval results yet;
- the main scenarios and the trigger tests are still marked as not run;
- no `content-and-assets` skill;
- no end-to-end autonomy contract;
- no preview deploy by the agent.

After v0.27.0: 18 skills, 16 eval scenarios, 82 trigger cases, and a content and asset validator; nothing else in this list has changed.

After v0.28.0: 20 skills, 18 eval scenarios, 96 trigger cases, validators for data migration and growth experiments, and a data migration sandbox. The two new skills are conditional (see section 6); the rest of this list has not changed.

## 2. Direction

web-creator already has almost all of its core abilities. The next work is not more coverage, but:

1. completing the last core skill, `content-and-assets`, and the two conditional skills the owner asked for, `data-migration` and `growth-experiments`;
2. freezing new skills, profiles, and stacks;
3. running the evals and trigger tests;
4. fixing failures based on evidence;
5. putting autonomy inside a contract;
6. proving real projects, `existing-site`, and `operate`;
7. releasing v1.0 only when the claims match the evidence.

## 3. Principles

- **Last skills before the freeze.** After `content-and-assets` (the last core skill) and the conditional `data-migration` and `growth-experiments` (v0.28.0, added at the owner's request), no new skill until the evidence gate is passed. A conditional skill runs only when a project needs it and adds no stage to the normal flow.
- **Evidence before coverage.** New profiles, stacks, companions, and visual abilities wait for eval results.
- **Honest status.** Each ability is `written`, `checked on a sample`, `tested in eval`, or `proven on a real project`.
- **Interventions are counted.** Evals record user corrections outside the designed approvals.
- **A failure becomes an issue.** Its cause is classified: trigger, instruction, reference, companion, stack, or model.
- **One asset registry.** The experience plan, motion, Anatomy, and 3D refer to the same asset IDs.
- **Autonomy has a contract.** The agent works on its own only inside an approved budget, permissions, and stop conditions.
- **Production stays the user's decision.** An autonomous preview does not mean an autonomous production deploy.

## 4. Version map

| Version | Theme | Main result |
|---|---|---|
| v0.27.0 | Content and assets | The 18th skill, the content pack, the asset registry, its validator, scenario 16 |
| v0.28.0 | Conditional skills | `data-migration` and `growth-experiments` with their references, templates, validators, a sandbox, scenarios 17 and 18 |
| v0.29.0 | First evidence | Model trigger tests, scenarios 1, 8, and 16, one real project up to a preview |
| v0.30.0 | Fixes from evidence | Trigger and workflow fixes, and evals for visuals, scroll, backgrounds, motion, and Anatomy |
| v0.31.0 | Autonomous preview | Execution contract, run log, stop conditions, preview deploy by the agent |
| v0.32.0 | Real projects and operations | Three real profiles, `existing-site`, `operate`, SvelteKit up to a preview |
| v0.33.0 | Release hardening | Back-end quality, documentation, version support, claims that match evidence |
| v1.0.0 | Proven product | Evals and real projects meet the release conditions |

Version numbers group the work; they are not date promises. When an eval finds a failure in the foundation, its fix can come before the next version's theme.

## 5. v0.27.0: Content and assets

Goal: make sure a website's content and assets are true, specific to the business, licensed, light, accessible, and ready for production.

**Status: written, not tested.** Released in v0.27.0; scenario 16 and the trigger cases for `content-and-assets` have not been run.

### Work

1. Add the `content-and-assets` skill.
2. Put it at the start of stage 4 of `new-site`: `content-and-assets`, then `visual-director`, then `design-system`.
3. Write the content pack before the first page.
4. Write `docs/content-assets.md` at depth `standard` and `full`.
5. Keep a single asset registry with stable IDs.
6. Link the experience plan, motion, Anatomy, and 3D to the registry.
7. Add a gate for facts and claims.
8. Add rules for copy, brand voice, metadata, alt text, captions, and transcripts.
9. Add the content model for a CMS and editorial field limits.
10. Add `validate-content-assets.mjs` with its tests.
11. Connect the validator to `check-project.mjs`, the audit, deploy, and operate.
12. Add eval scenario 16 and trigger cases.

### Done when

- The 18th skill is listed in the README and the user guide.
- Stage 4 runs content before visuals and design.
- The content pack exists before the first page.
- The experience plan, motion, and 3D use the registry.
- The validator and its tests pass.
- Placeholders and assets without provenance are detected.
- Depth `quick` stays light.
- The status says **written, not tested** until the evals are run.

### Not in this version

- Other skills.
- New profiles or stacks.
- New companions.
- Any claim that `content-and-assets` is proven.

## 6. v0.28.0: Conditional skills

Goal: give the two situations that the core flow does not cover a safe, checked path: moving data from an old system (`data-migration`), and improving a live site with honest experiments (`growth-experiments`). Both are conditional: they run only when a project has data to move, or a live site with traffic and verified events.

**Status: written, not tested.** Released in v0.28.0 at the owner's request, built from the owner's two design documents. The entry conditions in those designs were not met first: no eval had run, no real project had shown the need, and `operate` and analytics were not proven on a live site. The owner chose to build both skills now; that choice is why the freeze in principle 1 starts after v0.28.0 instead of after v0.27.0.

What has evidence, and what does not:

| Stage from the designs | `data-migration` | `growth-experiments` |
|---|---|---|
| 1. Foundation: skill, references, template, validator, links to other skills | Done | Done |
| 2. Sandbox proof | Done: the validator's tests; a made-up store moved into SQLite with dry run, quarantine, counts, re-run, resume from a checkpoint, an update, and a restore from backup; a made-up WordPress blog with redirects, old slugs, media, and links; the upsert and checkpoint SQL run on a local PostgreSQL 16 | Done: the validator's tests on win, loss, inconclusive, stopped, and colliding experiments; the sample size, confidence interval, and sample ratio functions compared with SciPy 1.18.1 |
| Eval scenario and trigger cases | Written (scenario 17, seven cases), not run | Written (scenario 18, seven cases), not run |
| 3. Real project | Not done: needs a real migration with the owner's approval; no hosted database was used | Not done: needs a live site with enough traffic and one low-risk experiment |

### Work

1. Add the `data-migration` skill with `references/data-migration.md`, `migration-mapping.md`, `migration-cutover.md`, and the `docs/data-migration.md` template.
2. Add `validate-data-migration.mjs` with its tests, and the sandbox in `evals/sandbox/data-migration/`.
3. Add the `growth-experiments` skill with `references/growth-experiments.md`, `experiment-design.md`, `experiment-analysis.md`, and the `docs/experiments.md` template.
4. Add `validate-experiments.mjs` with its tests and its statistics checked against SciPy.
5. Connect both to `existing-site`, `architecture`, `content-and-assets`, `build-page`, `build-feature`, `visual-director`, both audits, `deploy`, `operate`, the analytics reference, and `check-project.mjs`.
6. Add scenarios 17 and 18, and seven trigger cases for each skill.

### Done when

- Both skills are listed in the README and the user guide.
- The validators and their tests pass, and the sandbox tests pass.
- Neither skill adds a stage to the normal flow of a site that does not need it.
- The status says **written, not tested** until scenarios 17 and 18 and the trigger tests are run, and **proven** only after one real migration and one real experiment.

### Not in this version

- Any other skill, profile, stack, or companion.
- Any claim that either skill is proven.

## 7. v0.29.0: First evidence

Goal: find out whether the plugin picks the right skill and finishes a simple website without too much intervention.

**Status: not started.**

### Work

1. Run the model trigger tests for every skill, including the cases for `data-migration` and `growth-experiments`.
2. Run scenario 1: landing page.
3. Run scenario 8: the cafe trial regression.
4. Run scenario 16: content and assets.
5. Build one small real project up to a preview.
6. Record time, turns, cost or quota when available, interventions, and failures.
7. Score the results with the rubric.
8. Save the results in `evals/results/`.
9. Update the eval status, the README, the user guide, and this roadmap from the results.

### Done when

- The trigger test results are saved.
- The three scenarios each have a result report.
- The real project reaches a preview, or its failure is documented.
- Every failure has an issue and a cause classification.
- No public claim goes beyond the evidence.

### Not in this version

- New skills, profiles, stacks, or companions.
- Large fixes that did not come from the eval results, except clear bugs.

## 8. v0.30.0: Fixes from evidence

Goal: fix the foundation, and prove the visual abilities added in v0.20.0 to v0.27.0.

**Status: not started.**

### Work

1. Fix the descriptions of skills that trigger wrongly.
2. Fix the workflows that cause repeated interventions.
3. Fix references that conflict or are out of date.
4. Strengthen the validators for failures that really happened.
5. Run the failed scenarios again.
6. Run scenario 6: scroll motion.
7. Run scenario 9: backgrounds.
8. Run scenario 13: motion graphics.
9. Run scenario 14: Anatomy.
10. Run scenario 15: visual director.
11. Run scenarios 17 and 18: data migration and growth experiments, on made-up data.
12. Compare the visual loop in three conditions: no companions, `frontend-design` only, and the full combination.

### Done when

- The trigger tests have no unexplained failure.
- Scenarios 1, 8, and 16 pass, or their remaining failures are explicitly accepted.
- Dashboards and forms refuse busy backgrounds, scroll effects, and motion.
- The visual director picks one main moment and records its rejections.
- Keeping the visual loop is decided from the comparison results.
- `content-and-assets` prevents invented claims and assets in scenario 16.
- Scenario 17 ends without a lost or duplicated record, and scenario 18 refuses the fake test and the fake win.

## 9. v0.31.0: Autonomous preview

Goal: the agent can build from an approved brief up to a preview without approval at every stage, inside a clear contract.

**Status: not started.**

### Work

1. Formalize the `guided` and `autonomous-preview` modes, and the manual production decision.
2. Add an execution contract to the brief:
   - budgets for time, cost, and performance;
   - allowed and forbidden abilities;
   - companion permissions;
   - preview deploy permission;
   - stop conditions.
3. Separate a preview deploy the agent can call from the manual production deploy.
4. Add a run log and a limit on fix loops.
5. Formalize the stop conditions for secrets, cost, licenses, data, legal questions, scope changes, and repeated failures.
6. Connect `content-and-assets` and `visual-director` to the contract.
7. Make sure the agent does not invent facts when it works on its own.

### Evals

- A landing page reaches a preview without interventions beyond the brief.
- A SaaS run stops at secrets, cost, or data that need approval.
- The agent does not install a companion without permission.
- The agent does not use assets or claims that are not verified.
- The agent does not deploy to production without explicit permission.
- Repeated failures stop with a clear report.

### Done when

- One autonomous-preview run finishes inside its contract.
- Every stop condition is proven to work.
- The run log shows decisions, evidence, and interventions.

## 10. v0.32.0: Real projects and operations

Goal: prove the plugin on different profiles and situations.

**Status: not started.**

### Work

1. Build at least three real websites from different profiles.
2. Run `existing-site` on a real codebase.
3. Run `operate` on a live site, including a test alert and a backup restore.
4. Test SvelteKit from scaffold to a preview deploy.
5. Test the bilingual booking site with a sandbox or hosted database.
6. Test one project with a back end, accounts, and sandbox payments.
7. Test `content-and-assets` on a project with real assets and claims.
8. When a real project needs it, run `data-migration` on a real migration with the owner's approval, and one low-risk experiment with `growth-experiments` on a live site.
9. Publish case studies and the limits found.

### Done when

- Three real profiles pass review and deploy.
- `existing-site` joins the workflow without a new scaffold.
- `operate` proves alerts and restore.
- Quick mode is shown not to weigh down small projects.
- Stack and profile claims are updated from the evidence.

## 11. v0.33.0: Release hardening

Goal: close quality and documentation risks before v1.0.

**Status: not started.**

### Work

1. Run the remaining back-end scenarios: store, SaaS, marketplace, booking, release checks, and operations.
2. Prove visual regression, the device matrix, recovery, load, the threat model, and reconciliation on a real project or a relevant sandbox.
3. Check migration rollback and backup restore on a real or sandbox host.
4. Check payment reconciliation, the database, and the ledger.
5. Tidy the README, the user guide, this roadmap, the changelog, and the plugin description.
6. Set a version support policy and a policy for companion updates.
7. Document how to install, update, and roll back the plugin.
8. Remove or lower claims that are not proven.

### Done when

- The main back-end risks have evidence of being checked.
- The documentation claims no more than the eval results.
- A release can be installed, updated, and rolled back clearly.
- Every ability's status matches its level of evidence.

## 12. v1.0.0: Proven product

**Status: not started.**

v1.0 is released only when:

- the five main scenarios pass the rubric;
- the model trigger tests pass with no unexplained failure;
- scenario 16 proves that `content-and-assets` prevents invented claims and assets;
- `data-migration` and `growth-experiments` are proven by scenarios 17 and 18 and one real use each, or the README marks them as conditional and unproven;
- the visual director, motion, Anatomy, scroll, and background scenarios pass, or their limits are explicitly accepted;
- at least three real websites from different profiles pass review and deploy;
- `existing-site` is proven on a real codebase;
- quick mode is proven light;
- the validators and CI run on every change;
- `operate` proves monitoring and a backup restore;
- one autonomous-preview run finishes inside its contract;
- the README claims only profiles and stacks that were tested;
- the eval results and the limits that still apply are published.

## 13. Next issues, in order

1. Implement `content-and-assets` v0.27.0. (Written in v0.27.0.)
2. Add the asset registry and its validator. (Written in v0.27.0.)
3. Add scenario 16 and the trigger cases. (Written in v0.27.0, not run.)
4. Add `data-migration` and `growth-experiments` at the owner's request. (Written in v0.28.0 with their sandbox proof; scenarios 17 and 18 not run.)
5. Freeze new skills, profiles, stacks, and companions.
6. Run the model trigger tests.
7. Run scenario 1, landing page.
8. Run scenario 8, the trial regression.
9. Run scenario 16, content and assets.
10. Build one small real project up to a preview.
11. Publish the results and fix foundation failures.
12. Run scenarios 6, 9, 13, 14, 15, 17, and 18.
13. Formalize the autonomous preview and the preview deploy by the agent.
14. Test `existing-site` and `operate` on real projects, and `data-migration` and `growth-experiments` when a real project needs them.
15. Test SvelteKit up to a preview deploy.
16. Close back-end hardening and the release documentation.

## 14. Deliberately not added

Until the v0.30.0 gate is passed:

- new skills after `data-migration` and `growth-experiments`;
- new website profiles;
- new stacks;
- new companions;
- more 3D features;
- MCP servers or global hooks owned by the plugin;
- automatic production deploys without explicit permission.

After that gate, additions come only from a recorded user need, with an eval for the new ability.

## 15. Risks

| Risk | Mitigation |
|---|---|
| Coverage keeps growing before evidence | Freeze after v0.28.0; the two conditional skills were the last exception |
| New skills add wrong triggers | Near-miss cases and model trigger tests; seven cases each for the two conditional skills |
| A migration loses or duplicates data | Inventory and mapping first, two dry runs with counts that add up, upsert on the source ID, quarantine, backup and a rehearsed rollback, and the owner's yes at cutover |
| An experiment reports a false win | The eligibility gate, the sample and dates fixed before launch, guardrails, and a validator that blocks `ship` without a clear interval |
| The asset registry turns into paperwork | Depth `quick` stays light; the validator checks structure only |
| Evals cost too much | Small scenarios, sandboxes, a staged rubric |
| The visual director becomes a formality | Scenario 15 and the screenshot critique |
| Motion crowds the page | One main moment and the downgrade loop |
| Autonomy crosses its limits | An execution contract and tested stop conditions |
| Companions change | The capability registry, version notes, and fallbacks |
| README claims go beyond the evidence | Ability status and the v1.0 gate |

## 16. Summary

The right order after v0.26.0:

```text
Complete content-and-assets
  -> add the conditional data-migration and growth-experiments
  -> freeze coverage
  -> run the first evals
  -> fix from evidence
  -> prove the visual abilities
  -> formalize the autonomous preview
  -> prove real projects and operations
  -> harden the release
  -> v1.0
```

In that order, web-creator stops chasing the number of skills. It chases evidence that the 20 skills it has can work together to produce a website that is true, specific, safe, and maintainable.
