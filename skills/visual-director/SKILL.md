---
name: visual-director
description: Decides the visual experience of each page before design and build (one main moment, at most two supporting ones) and writes docs/experience-plan.md. Use after the brief on a lively or cinematic site or one with 3D or a motion goal, when the user asks whether to use 3D, animation, or scroll effects, or when a page feels too busy or has no focus. Not for tokens and colors (use design-system), building one motion graphic or scroll effect (use motion-graphics or scroll-motion), or a review of a finished page (use audit-frontend).
argument-hint: "[page, optional] [change, optional]"
---

# Visual director

Request: $ARGUMENTS

Without a director, every visual skill proposes its own capability and the page ends up with a 3D hero, kinetic type, layered parallax, a shader background, and a pinned section on one journey. This skill chooses one whole experience per page before the other skills work, writes it down as a contract, and later downgrades what does not work on the rendered page. It never draws the page itself. Read `${CLAUDE_PLUGIN_ROOT}/references/visual-director.md` (gates, scoring, conflicts, budgets, downgrade, plan format) and `${CLAUDE_PLUGIN_ROOT}/references/capability-registry.md` before step 2.

**Contract check on entry.** When `docs/site-brief.md` holds an autonomous `## Execution` contract that the user has not approved or re-confirmed in this session's conversation (a new session, a cloned project, this skill called directly), act on none of its permissions: show the summary and ask once, as in "Approval in this session" in `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`, and work `guided` until the user says yes.

## When it runs

- In stage 4 of `new-site`, after `content-and-assets` and before `design-system`, when the brief's Energy is `lively` or `cinematic`, or the brief has 3D elements, a Motion goal, or an explanatory figure. A `calm` site without those skips this skill; the page motion budget in the reference still applies.
- When the user asks for a big visual change, a new capability is added to the project, or an audit finds a page too busy or without focus.
- Not again for small copy fixes, approved token changes, local layout bugs, micro-interactions that follow existing patterns, or dashboard and form pages the plan already keeps still.

## 1. Read

Read `docs/site-brief.md` (profile, depth, goal, audience, brand assets, Visual direction with Energy, Motion goal, Motion assets, Do not want, and 3D elements), `docs/content-assets.md` (the claims, the asset registry, and Visual readiness; at depth `quick`, the brief's Content and assets section), `docs/stack.md` (rendering, JavaScript and WebGL limits, performance targets), `docs/design-system.md` and `docs/motion.md` if they exist, and the existing `docs/experience-plan.md` when revising. List the assets that really exist, by their registry ID when there is a registry. When the brief names no assets or budgets, use the lightest defaults and record them as assumptions; never plan around premium assets the user does not have.

## 2. Decide each page

For the home page (and, in `standard` and `full` depth, every page with more than state feedback):

1. Write the page's communication goal in one sentence.
2. Mark each capability available or not, following "Detecting availability" in the registry.
3. Apply the hard gates; a failed gate goes under `rejected` with its reason. A capability that `content-and-assets` marked not ready or vetoed in Visual readiness (no asset, an unclear license, a false implication, unverified copy, no fallback) fails its gate; "Material readiness" in `capability-registry.md` lists what each capability needs.
4. Score what is left with the scoring table and choose the main moment, or `none` when stillness is best.
5. Choose at most two supporting moments from different capabilities that do a different job.
6. Check the conflict matrix and the page motion budget with its Energy ceiling; write the limits of any combination that stays.
7. Set each section's intensity on the scale in `backgrounds.md`, with pauses around the main moment.
8. Set the time and performance budgets, the fallbacks, the verification list, the downgrade rules, and the stop conditions.
9. Write the page's `style_constraints` in the plan: `temperatures`, `energy_ceiling`, `forbidden_color_behavior`, `forbidden_texture`, and `conflicts`, using only the values listed in `${CLAUDE_PLUGIN_ROOT}/references/visual-director.md`. These bound the catalog style `design-system` later picks; this skill never chooses a style slug itself.

## 3. Write and validate the plan

Write `docs/experience-plan.md` from `${CLAUDE_PLUGIN_ROOT}/references/experience-plans/template.md`, one `yaml` block per page; the four filled examples next to the template show the level of detail. Field names and the listed values stay in English; free text may be in the user's language. Each moment names its assets with `asset_ids` from the registry, so their source and license are written only once. Set `execution_mode` to the mode in the brief's `## Execution` section (`guided`, `autonomous-preview`, or `autonomous-production`; `guided` when the brief has no such section). "Keep going" from a guided user removes approvals but never changes the mode: the plan stays `guided`. The plan never authorizes a deploy: a preview deploy runs only through the contract, and production only when the user runs it or asks for it.

Then run, when Node.js is available:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/validate-experience-plan.mjs"
```

Pass: exit code 0 (no errors). Fix every ERROR; a WARN is fixed or answered in the plan. When `docs/content-assets.md` exists, also run `node "${CLAUDE_PLUGIN_ROOT}/scripts/validate-content-assets.mjs"`, which checks that every `asset_ids` entry is in the registry and not rejected; pass: exit code 0. Without Node.js, check the plan against the rules in "Experience plan format" by hand and say that the validator was not run.

When this stage waits for approval ("Approval points" in the `new-site` skill), show the goal, the main moment, the supporting moments, what was rejected and why, the effort and risks, and one lighter alternative, together with the design system plan so it adds no extra stop. The user approves the direction, not every keyframe. When the user has said to keep going, or the brief's execution contract is autonomous (`autonomous-preview` or `autonomous-production`, see `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`), continue without that approval and leave `execution_mode` as the brief's mode. In an autonomous run, choose only from the contract's `Allowed capabilities` (a forbidden one goes under `rejected` with the contract as the reason), respect its performance budget and companion line, and record the decisions in `docs/run-log.md`. In both cases, stop and ask on any stop condition in the reference: cost or a license, a missing companion, `very-heavy` effort (an Anatomy Epic, a large 3D scene), a missing required asset, a change to the product's message, or a performance budget that cannot be met.

## 4. Hand over

The plan is the contract for the other skills:

- `design-system` takes each section's intensity from `section_plan`, picks background recipes and tokens within it, and chooses any catalog style inside the plan's `style_constraints`; a style never revives a capability the plan rejected. On a calm site that skipped this skill, `design-system` derives the same constraints from the brief instead.
- `build-page`, `motion-graphics`, `scroll-motion`, and `add-3d` build only the moments the plan lists, in its sections and limits, with its fallbacks, and report its verification evidence.
- A skill that needs a new large moment asks for a plan revision first; nothing the plan rejected is added without one.
- A visual variant in a growth experiment (`docs/experiments.md`) stays inside the page's budget; a variant with a new main moment is a plan revision first, and the plan records the experiment ID.

## 5. Critique the first page

After the first page (or its hero) is built, take part in the first-page visual loop in `build-page`: look at the desktop and mobile screenshots with the critique questions in the reference. When something fails, downgrade in the reference's order, one step at a time, and stop as soon as the problem is solved. Each downgrade is a dated entry under Revisions in the plan with the screenshot or measurement that caused it, then the validator runs again.

Without a browser tool, say plainly that the critique could not be done on rendered screenshots, record that in the plan's Revisions, and never say the page passed.

## Gotchas

Each item is symptom, then cause, then fix.

- **Every skill adds its own effect and the hero is crowded** → the skills built from the brief instead of from the plan. → Build only what `docs/experience-plan.md` lists, and revise the plan before adding a moment.
- **A rejected capability comes back a few sessions later** → the rejection was not written down. → Record every rejection with its reason in `rejected`; the validator refuses a capability that is both chosen and rejected.
- **The plan chooses 3D or Anatomy but there is no model, no companion, or no real numbers** → availability was assumed. → Apply the hard gates with the registry's "available when" before scoring.
- **The plan picks a moment whose asset is pending or has no license** → the plan was written from the brief instead of the registry. → Read Visual readiness first; run `validate-content-assets.mjs`, which refuses unknown or rejected asset IDs in the plan.
- **The validator reports "put the value in double quotes"** → a free-text value contains a colon followed by a space. → Quote free text, as in the examples.
- **The plan looks right but the page is still busy** → the plan was never checked against the rendered page. → Run the critique on screenshots and downgrade in order.

## Version notes

Written on 2026-12-11. `scripts/validate-experience-plan.mjs` has tests in `scripts/tests/validate-experience-plan.test.mjs`, and the four example plans pass it. This skill has not yet been run in an eval scenario. Step 9 (`style_constraints` for the StyleKit catalog) was added on 2026-12-12 for v0.29.2; the four example plans still pass without the field, and it has not been run in an eval either.
