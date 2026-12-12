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

## 2. Direction

web-creator already has almost all of its core abilities. The next work is not more coverage, but:

1. completing the last core skill, `content-and-assets`;
2. freezing new skills, profiles, and stacks;
3. running the evals and trigger tests;
4. fixing failures based on evidence;
5. putting autonomy inside a contract;
6. proving real projects, `existing-site`, and `operate`;
7. releasing v1.0 only when the claims match the evidence.

## 3. Principles

- **One last core skill.** After `content-and-assets`, no new skill until the evidence gate is passed.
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
| v0.28.0 | First evidence | Model trigger tests, scenarios 1, 8, and 16, one real project up to a preview |
| v0.29.0 | Fixes from evidence | Trigger and workflow fixes, and evals for visuals, scroll, backgrounds, motion, and Anatomy |
| v0.30.0 | Autonomous preview | Execution contract, run log, stop conditions, preview deploy by the agent |
| v0.31.0 | Real projects and operations | Three real profiles, `existing-site`, `operate`, SvelteKit up to a preview |
| v0.32.0 | Release hardening | Back-end quality, documentation, version support, claims that match evidence |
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

## 6. v0.28.0: First evidence

Goal: find out whether the plugin picks the right skill and finishes a simple website without too much intervention.

**Status: not started.**

### Work

1. Run the model trigger tests for every skill.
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

## 7. v0.29.0: Fixes from evidence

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
11. Compare the visual loop in three conditions: no companions, `frontend-design` only, and the full combination.

### Done when

- The trigger tests have no unexplained failure.
- Scenarios 1, 8, and 16 pass, or their remaining failures are explicitly accepted.
- Dashboards and forms refuse busy backgrounds, scroll effects, and motion.
- The visual director picks one main moment and records its rejections.
- Keeping the visual loop is decided from the comparison results.
- `content-and-assets` prevents invented claims and assets in scenario 16.

## 8. v0.30.0: Autonomous preview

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

## 9. v0.31.0: Real projects and operations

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
8. Publish case studies and the limits found.

### Done when

- Three real profiles pass review and deploy.
- `existing-site` joins the workflow without a new scaffold.
- `operate` proves alerts and restore.
- Quick mode is shown not to weigh down small projects.
- Stack and profile claims are updated from the evidence.

## 10. v0.32.0: Release hardening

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

## 11. v1.0.0: Proven product

**Status: not started.**

v1.0 is released only when:

- the five main scenarios pass the rubric;
- the model trigger tests pass with no unexplained failure;
- scenario 16 proves that `content-and-assets` prevents invented claims and assets;
- the visual director, motion, Anatomy, scroll, and background scenarios pass, or their limits are explicitly accepted;
- at least three real websites from different profiles pass review and deploy;
- `existing-site` is proven on a real codebase;
- quick mode is proven light;
- the validators and CI run on every change;
- `operate` proves monitoring and a backup restore;
- one autonomous-preview run finishes inside its contract;
- the README claims only profiles and stacks that were tested;
- the eval results and the limits that still apply are published.

## 12. Next issues, in order

1. Implement `content-and-assets` v0.27.0. (Written in v0.27.0.)
2. Add the asset registry and its validator. (Written in v0.27.0.)
3. Add scenario 16 and the trigger cases. (Written in v0.27.0, not run.)
4. Freeze new skills, profiles, stacks, and companions.
5. Run the model trigger tests.
6. Run scenario 1, landing page.
7. Run scenario 8, the trial regression.
8. Run scenario 16, content and assets.
9. Build one small real project up to a preview.
10. Publish the results and fix foundation failures.
11. Run scenarios 6, 9, 13, 14, and 15.
12. Formalize the autonomous preview and the preview deploy by the agent.
13. Test `existing-site` and `operate` on real projects.
14. Test SvelteKit up to a preview deploy.
15. Close back-end hardening and the release documentation.

## 13. Deliberately not added

Until the v0.29.0 gate is passed:

- new skills after `content-and-assets`;
- new website profiles;
- new stacks;
- new companions;
- more 3D features;
- MCP servers or global hooks owned by the plugin;
- automatic production deploys without explicit permission.

After that gate, additions come only from a recorded user need, with an eval for the new ability.

## 14. Risks

| Risk | Mitigation |
|---|---|
| Coverage keeps growing before evidence | Freeze after v0.27.0 |
| The 18th skill adds wrong triggers | Near-miss cases and model trigger tests |
| The asset registry turns into paperwork | Depth `quick` stays light; the validator checks structure only |
| Evals cost too much | Small scenarios, sandboxes, a staged rubric |
| The visual director becomes a formality | Scenario 15 and the screenshot critique |
| Motion crowds the page | One main moment and the downgrade loop |
| Autonomy crosses its limits | An execution contract and tested stop conditions |
| Companions change | The capability registry, version notes, and fallbacks |
| README claims go beyond the evidence | Ability status and the v1.0 gate |

## 15. Summary

The right order after v0.26.0:

```text
Complete content-and-assets
  -> freeze coverage
  -> run the first evals
  -> fix from evidence
  -> prove the visual abilities
  -> formalize the autonomous preview
  -> prove real projects and operations
  -> harden the release
  -> v1.0
```

In that order, web-creator stops chasing the number of skills. It chases evidence that the 18 skills it has can work together to produce a website that is true, specific, safe, and maintainable.
