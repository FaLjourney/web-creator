# Experiment monitoring, analysis, and decisions

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

Reference for the "Launch and monitor guardrails", "Analyze and decide", and "Clean up and record lessons" steps of the `growth-experiments` skill. The design rules and the document format are in `experiment-design.md`, the workflow in `growth-experiments.md`.

## While it runs

- Check errors, payments, and the guardrails, daily in the first days.
- Check the traffic split and missing events (see "Sample ratio").
- Do not change a variant in the middle of the run.
- Do not stop because an interim result looks good.
- Stop at once for harm to a guardrail, a bug, or a legal or privacy risk; set `status: stopped`, write `stop_reason`, switch the flag off, and clean up.
- Write down campaigns, holidays, outages, releases, and anything else that could move the result.

Looking at the result again and again and stopping the first time it is significant makes the conclusion untrustworthy: with daily looks over two weeks, the chance of a false win is several times the planned 5 %. The stop rule is written before the start, and the analysis happens on the analysis date, not before.

## Sample ratio

Before reading any result, compare the units per variant with the planned split. A chi-square test with a p-value below 0.001 means a sample ratio mismatch: something in assignment, redirects, bot filtering, or tracking is broken, and the result cannot be read until the cause is found. The validator runs this test on `result.units`. For example, 15,800 and 14,600 users in a 50/50 test give p ≈ 6 × 10⁻¹², a mismatch; 17,120 and 17,085 give p ≈ 0.85, fine.

## Analysis

The report under `## Results` contains:

- units per variant;
- the rate of the primary metric per variant, and the absolute and relative difference;
- the uncertainty interval of the difference;
- the guardrails, each `ok`, `harmed`, or `not-measured`;
- the segments chosen before the start;
- problems in instrumentation or the split;
- the outside context during the run;
- the decision and its reason.

For a rate, the 95 % interval of the difference (variant minus control) is (with more than one variant, replace 1.96 with z(1 − alpha / (2 × comparisons)), see "More than one variant" in `experiment-design.md`):

```text
difference = p2 − p1
se = √( p1 × (1 − p1) / n1 + p2 × (1 − p2) / n2 )
interval = difference ± 1.96 × se
```

Compute it with the validator's function:

```bash
node --input-type=module -e "import { pathToFileURL } from 'node:url'; const { differenceInterval } = await import(pathToFileURL('<plugin>/scripts/validate-experiments.mjs').href); console.log(differenceInterval(719, 17120, 830, 17085))"
```

For 719 of 17,120 against 830 of 17,085, the difference is +0.66 points (4.20 % to 4.86 %, +15.7 % relative), with an interval from +0.22 to +1.10 points: a win, because the whole interval is above zero. For revenue per visitor, use the analytics tool's or the data team's method (a t-test on revenue per user, or a bootstrap); record the method in `notes`.

The validator recomputes every difference and interval from `result.units` and `result.rates` and refuses one that does not match: an interval narrower than the data supports, or a difference the rates do not give. A method named in `result.method` never turns that off. When the primary metric is not a rate, record the method there and the data team's interval; the validator warns that it cannot recompute that interval, and refuses `ship` on it, because a win it cannot check from the data is not one it passes (the plan's `baseline_rate` is a rate, so this validator is built for rate metrics). Every variant has exactly one comparison with the control.

Segments found after looking at the results are new hypotheses, not proof of a win. A result that is not significant is never written as "almost won": it means the evidence is not enough for the planned decision.

## Decisions

| Decision | When |
|---|---|
| **ship** | The primary metric improved by a meaningful amount (the interval excludes zero in the wanted direction), every guardrail is `ok`, and every variant reached its planned sample |
| **iterate** | There is a clear signal or lesson for a next variant |
| **kill** | No benefit, harm to a guardrail, or the cost is higher than the value |
| **inconclusive** | The data or the instrumentation is not enough to decide |

The validator refuses `ship` when no interval excludes zero, when the winning interval cannot be recomputed from units and rates, when a guardrail was harmed, not measured, or has no recorded outcome, or when a variant has fewer units than planned.

Three more rules for `ship`:

- **A meaningful effect, not only a non-zero one.** The `mde` written before the start is the smallest change worth acting on. When the measured effect is smaller than that, the validator warns, and `decision_reason` says why the smaller effect still pays for the code and the attention it keeps.
- **Guardrails have limits written before the start.** Each guardrail says how much harm stops the experiment or blocks shipping, in the guardrail text or the `stop_rule` (for example "refunds within 14 days: no rise above 0.3 points"). `harmed` means a limit was crossed; a guardrail without a limit is judged by the owner before the result is read, never after. The validator checks the outcomes, not the numbers in the limits.
- **More than one variant.** Every interval uses the corrected alpha from `experiment-design.md`, and only a variant whose corrected interval excludes zero can ship.

After the decision:

- the winner becomes the default, and the loser is removed;
- the flag and the old code are removed (`cleanup`, by `cleanup_by`);
- the content pack, the asset registry, the experience plan, and the design system are updated when the winner changed them;
- the lesson is written under `## Decisions and lessons`, also when the variant lost;
- the next experiment is chosen from the backlog.

## Reporting to the user

In plain words and in the user's language: what was tested and why, how many people saw each version, what happened to the primary metric with its range ("between +0.2 and +1.1 points"), what happened to the guardrails, the decision, and what is next. No "statistically significant" without the range, and no percentages without the base rate.

## Version notes

Written on 2026-12-12 for v0.28.0. The interval is the normal approximation for two independent proportions (Wald, unpooled); it is reliable when each variant has at least about ten conversions and ten non-conversions, which every feasible experiment here has. `differenceInterval` and `srmPValue` in `scripts/validate-experiments.mjs` gave the same results as SciPy 1.18.1 (`scipy.stats.chisquare` and the same interval formula) on 2026-12-12.

v0.29.10 (2026-12-14), after the audit of v0.29.6 (issue #59): `result.method` no longer skips the recompute; a ship needs a recomputable winning interval, an outcome for every planned guardrail, and one comparison per variant; `alpha` or `power` written as text is an error instead of the default.
