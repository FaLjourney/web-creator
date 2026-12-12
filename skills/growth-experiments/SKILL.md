---
name: growth-experiments
description: Plans, runs, and analyzes honest growth experiments for a live website, with funnel and instrumentation checks, hypotheses, primary and guardrail metrics, sample size and duration, variants, randomization, launch monitoring, analysis, and ship, iterate, kill, or inconclusive decisions. Use when the user asks to A/B test a headline, call to action, price, onboarding, form, checkout, or booking flow, improve conversion, or analyze experiment results. Not for building a new website (use new-site), routine analytics reports (use operate), writing claims or assets (use content-and-assets), or fixing clear bugs and accessibility problems (use build-page or audit-frontend).
argument-hint: "[page, funnel, or experiment]"
---

# Growth experiments

Request: $ARGUMENTS

A change to a live site should teach something. This skill turns "try a new headline" into a hypothesis, one primary metric, guardrails, a sample the traffic can reach, variants that stay honest and accessible, a stop rule written before the start, an analysis that does not claim a win from a weak result, and code that is removed afterwards. When the site cannot support a real test, it says so and plans the foundation work instead. Read `${CLAUDE_PLUGIN_ROOT}/references/growth-experiments.md` first, `${CLAUDE_PLUGIN_ROOT}/references/experiment-design.md` before step 4, and `${CLAUDE_PLUGIN_ROOT}/references/experiment-analysis.md` before step 6.

## When it runs

- On a live site whose analytics are verified, when the user wants to test a headline, call to action, price display, onboarding, form, checkout, or booking flow, raise a conversion, understand where a funnel leaks, analyze an experiment, or build an experiment backlog.
- From `operate` when the monthly report shows the main rate under its target for two months.
- In an autonomous run: the analysis, backlog, variants, and reports may be prepared on their own; prices and terms, new claims or social proof, new personal data, launching on production traffic, a ship decision that changes the offer, and paid services always wait for the user's yes ("Conditional skills" in `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`). An autonomous preview run of a new site never includes this skill, because the site is not live yet.
- Not for a site that is not live, analytics that are not verified, an obvious bug or accessibility problem (fix it), a redesign without a testable hypothesis, or anything that needs a dark pattern or a misleading price.

Everything is written in `docs/experiments.md` from `${CLAUDE_PLUGIN_ROOT}/references/experiments-template.md`, headings in English and the text in the user's language.

## 1. Check eligibility and instrumentation

Read `docs/site-brief.md` (goal, audience, Measure of success), `docs/operations.md` (the analytics reports and their rates), `docs/content-assets.md`, `docs/experience-plan.md`, `docs/architecture.md`, and `docs/privacy.md` when they exist. Fill the eligibility gate in "Eligibility gate" of the reference with evidence for each answer: live and stable, events verified, conversion defined, baseline known, a named decision owner, variants that can be built safely, a decision that depends on the result, and privacy, price, and claim risks in check. Ask the user only what the documents and the data cannot tell, at most 4 questions per message. When the gate fails, write the foundation plan (instrumentation, copy, speed, offer, usability tests) and stop there: no experiment is `ready` while the gate fails.

## 2. Map the funnel

Write `funnel` with three to six steps from arrival to the goal, each with its event, unit, and how it was verified (`${CLAUDE_PLUGIN_ROOT}/references/integrations/analytics.md`, "Verification"). An event that was not seen arriving is fixed through `build-page` or `build-feature` before any test; statistics never repair a wrong event. Find the step with the largest drop and the evidence for why (recordings the visitors consented to, support questions, interviews).

## 3. Prioritize hypotheses

Write the backlog under `## Backlog`: each hypothesis in the form "Because <evidence>, changing <one thing> for <audience> will increase <primary metric>, without hurting <guardrails>", scored on impact, evidence, effort, risk, speed of learning, and the traffic it needs. A bug, a speed problem, or an unclear offer is fixed, not tested. Pick one experiment with the user.

## 4. Design one experiment

Following `experiment-design.md`: one primary metric (the completed action, not a click), guardrails, diagnostics, segments chosen now, the unit and how it stays in its variant, the split, exclusions, the baseline rate, the minimum effect worth acting on, and the sample per variant computed with `sampleSizePerVariant` from the validator. Compute the duration from the eligible traffic in whole weeks; when it is longer than about six weeks, the test is not feasible: offer a bigger change, a fix for a proven leak, or usability tests, and do not call a before-and-after an A/B test. Write the stop rule and the analysis date. The user approves the hypothesis, the variants, any price or plan display, the split, and the stop rule.

## 5. Build and verify variants

Variants are built by `build-page` (content and layout) or `build-feature` (flags, assignment, flows), the lightest way first: a content setting, an existing flag, a variant component, a campaign page, and an external service only with the user's yes for its cost and data. Assignment is decided on the server or at the edge, sticky per unit, without flicker; prices and entitlements are always decided by the server. New copy, claims, and assets go through `content-and-assets` first; visual changes stay within the experience plan and the design system. Before launch, run the checks in "Before launch" of the design reference, including events seen in every variant and the front-end audit of every variant at 360 and 1280 px.

## 6. Launch and monitor guardrails

Production traffic only with the user's yes; set `status: running` with the start date. Check errors, payments, guardrails, and the split during the run as in `experiment-analysis.md`; never change a variant mid-run and never stop because an interim result looks good. Stop at once for harm, a bug, or a legal or privacy risk: flag off, `status: stopped`, `stop_reason`, cleanup. `operate` keeps the analysis date and the cleanup date on its schedule.

## 7. Analyze and decide

On the analysis date, check the sample ratio first, then write the result: units and rates per variant, the difference with its interval (`differenceInterval`), every guardrail as `ok`, `harmed`, or `not-measured`, the pre-chosen segments, and the context. Decide `ship`, `iterate`, `kill`, or `inconclusive` with the owner, following "Decisions" in the analysis reference. A result whose interval includes zero is not a win, and a segment found afterwards is a new hypothesis. Report to the user in plain words with the range, the guardrails, the decision, and what is next. A ship decision that changes the offer, a price, or a claim waits for the user's yes, also when the user said to keep going.

## 8. Clean up and record lessons

Make the winner the default and remove the loser, the flag, and the experiment code by `cleanup_by` through `build-page` or `build-feature`; update the content pack, the registry, the experience plan, or the design system when the winner changed them; write the lesson under `## Decisions and lessons`, also when the variant lost; pick the next item from the backlog.

Then run, when Node.js is available:

```bash
node ${CLAUDE_PLUGIN_ROOT}/scripts/validate-experiments.mjs
```

Pass: exit code 0 after every step that changes the document. Fix every ERROR; a WARN is fixed or answered in the document. Then `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-project.mjs"`; pass: no ERROR. Without Node.js, check the document against "Experiments format" by hand and say that the validator was not run. The validator checks that the recorded numbers agree with each other; whether the data is right comes from the event checks in steps 2 and 5.

## Gotchas

Each item is symptom, then cause, then fix.

- **"Variant B won" after three days** → the test was read early and stopped on a good-looking day. → Write the stop rule and the analysis date before the start; the validator refuses a ship before the planned sample.
- **More clicks, fewer purchases** → a click was the primary metric. → Use the completed action as primary and revenue, refunds, or activation as guardrails.
- **The split is 52/48 on a 50/50 test** → assignment, redirects, bot filtering, or tracking is broken. → Check the sample ratio first; a mismatch makes the result unreadable until its cause is fixed.
- **The test would need four months** → the site does not have the traffic for the effect it hopes to find. → Say so, test a bigger change, fix a proven leak, or run usability tests; never call a before-and-after an A/B test.
- **The variant shows a lower price than checkout charges** → the price was changed in the page, not on the server. → The server decides the variant and the price; the price shown is the price paid.
- **Old variants and flags pile up in the code** → nobody owned the cleanup. → Every experiment has `flag` and `cleanup_by`, `operate` keeps the date, and the validator warns when it passes.
- **The validator reports "put the value in double quotes"** → free text contains a colon followed by a space. → Quote free text, as in the template.

## Version notes

Written on 2026-12-12 for v0.28.0. `scripts/validate-experiments.mjs` has tests in `scripts/tests/validate-experiments.test.mjs`, the template passes it, and its sample size, interval, and sample ratio functions matched SciPy 1.18.1 on 2026-12-12. This skill has not yet been run in eval scenario 18 or on a live site, and its trigger tests have not been run with a model.
