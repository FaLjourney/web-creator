# Experiment design

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

Reference for the "Prioritize hypotheses", "Design one experiment", and "Build and verify variants" steps of the `growth-experiments` skill: metrics, sample size and duration, assignment, building variants, the checks before launch, and the format of `docs/experiments.md` that `scripts/validate-experiments.mjs` reads. The workflow is in `growth-experiments.md`, the analysis in `experiment-analysis.md`.

## Metrics

Every experiment has:

- **one primary metric** that decides;
- guardrail metrics for the harm that must not happen;
- diagnostic metrics that explain behaviour;
- segments chosen before the start;
- an attribution window and how long to wait for late outcomes (a purchase a day after the visit).

| Goal | Primary metric | Guardrails |
|---|---|---|
| Sign-up | Completed sign-ups per eligible visitor | Activation, spam, unsubscribes |
| Sales | Net revenue per visitor | Refunds, margin, failed payments |
| Booking | Completed bookings per visitor | Cancellations, no-shows, complaints |
| Lead | Qualified leads per visitor | Lead quality, response time |
| Activation | Users who reach the first value | Retention, support load |
| Content | The main action after reading | Misleading bounce, load time |

A click on the call to action is rarely enough as the primary metric when the real goal is a purchase, a booking, or activation. A metric on money (revenue per visitor) needs more data than a rate; when traffic is limited, use the completed purchase rate as primary and revenue as a guardrail.

## Sample size and duration

Before the start, record the baseline rate, the minimum effect worth acting on (`mde`, relative), the significance level (`alpha`, default 0.05, two-sided) and power (default 0.8), the sample per variant, the eligible traffic per day, the minimum duration in whole weeks, and the stop rule.

Units per variant for two proportions, two-sided, with baseline rate `p1` and the target rate `p2 = p1 × (1 + mde)` for `direction: increase`, or `p2 = p1 × (1 − mde)` for `direction: decrease` (refunds, errors). The target must stay between 0 and 1, so a decrease is always below 100 %:

```text
n = ( z(1 − alpha/2) × √(2 × p̄ × (1 − p̄)) + z(power) × √(p1 × (1 − p1) + p2 × (1 − p2)) )² / (p2 − p1)²
p̄ = (p1 + p2) / 2
```

Compute it with the validator's function instead of by hand:

```bash
node --input-type=module -e "import { pathToFileURL } from 'node:url'; const { sampleSizePerVariant } = await import(pathToFileURL('<plugin>/scripts/validate-experiments.mjs').href); console.log(sampleSizePerVariant(0.042, 0.15))"
```

The arguments are `(baseline, mde, alpha, power, direction)`; for a decrease pass `'decrease'` last, for example `sampleSizePerVariant(0.05, 0.2, 0.05, 0.8, 'decrease')` gives 6,745 per variant for refunds falling from 5 % to 4 %.

**More than one variant.** Each variant is compared with the control, so with two or more variants the chance of a false win grows. Use `alpha` divided by the number of comparisons (Bonferroni) for the sample size and for every interval: with a control and two variants, 0.05 becomes 0.025. The validator applies this when it checks `sample_per_variant` and when it recomputes the intervals. Prefer one variant against the control; a second one needs the traffic for it.

Worked example: a baseline of 4.2 % and a minimum effect of 15 % (to 4.83 %) need 17,050 users per variant. With 2,600 eligible visitors a day split 50/50, that is 14 days. A baseline of 5 % and a minimum effect of 20 % need 8,158 per variant. Both numbers, the function, and the interval and sample ratio functions in `experiment-analysis.md` were checked against SciPy 1.18.1 on 2026-12-12.

Duration = the longer of the days to reach the sample (for each variant: sample ÷ (eligible per day × its share)) and the minimum days. Run whole weeks, at least 7 days and usually 14, so weekdays and weekends are both in. When the sample cannot be reached within about six weeks (`max_days`, default 42), do not force the test. Instead:

- test a larger, clearer change;
- fix a leak that is already proven;
- run qualitative or usability tests;
- collect evidence from interviews and session recordings the visitors consented to;
- roll out gradually with monitoring, and do not call it an A/B test.

## Assignment

Record:

- the unit: `user`, `account`, `session`, or `device`. Use the user or the account whenever the outcome comes later than one session (purchases, activation);
- how a unit keeps the same variant (a first-party cookie or the account ID, hashed with the experiment ID);
- the traffic split;
- targeting by device, language, region, or source, chosen before the start;
- how bots, staff, and internal traffic are excluded;
- what happens to returning users and to users who sign in on another device;
- interactions with other experiments on the same page.

Assignment happens on the server or at the edge when the page is rendered there, so there is no flicker and no layout shift. Never trust the browser for anything that changes a price or an entitlement: the server decides the variant and recalculates the price. Check the split while the experiment runs; a large imbalance is a sign of an assignment or tracking problem, not of growth (see "Sample ratio" in `experiment-analysis.md`).

## Building variants

Use the lightest safe way:

1. a content setting (a different headline from the CMS or a data file);
2. a feature flag the project already has;
3. a variant component;
4. a separate page for a campaign;
5. an external experimentation service, only when really needed and with the user's yes for its cost and its data.

Rules:

- Variants do not break SEO: one URL, the same canonical tag, no cloaking. A separate campaign page has `noindex` or a canonical to the main page.
- No flicker that moves the layout.
- Accessibility and performance are equal for every variant.
- Claims and assets in a variant go through `content-and-assets` first.
- Visual changes stay inside the experience plan and the design system.
- The price shown is the price charged.
- Experiment code has an owner, a flag name, and a cleanup date, and is marked `TODO(shortcut): experiment <ID>; remove by <date>`.

## Before launch

- The hypothesis and the primary metric are locked.
- Events are verified in every variant.
- Assignment and persistence are correct (check by opening the page as several new visitors and one returning one).
- The sample and the duration are recorded.
- Guardrails are watched.
- Accessibility, mobile, and performance are checked for every variant.
- Claims, prices, and terms are true.
- Privacy and consent follow the site's policy.
- The rollback is one switch (the flag off).
- The decision owner and the analysis date are set.

## Experiments format

`docs/experiments.md` has `yaml` blocks in the YAML subset of the experience plan (`visual-director.md`, "Experience plan format"): maps, lists, plain or quoted strings, numbers, `true` and `false`, and empty `[]` or `{}`. Quote free text that contains a colon followed by a space. The blocks may sit under different headings; the validator reads them all.

### Eligibility and funnel

| Field | Values | Rule |
|---|---|---|
| `eligibility` | Map with `site_live`, `events_verified`, `conversion_defined`, `baseline_known`, `variants_safe`, `changes_a_decision`, `risks_guarded` as `true` or `false`, plus `decision_owner` and `checked` | All `true` before an experiment is `ready` |
| `funnel` | List of steps with `step`, `event`, `unit`, and `verified` | `verified` says when and how the event was seen arriving |

### Experiment fields

| Field | Values | Rule |
|---|---|---|
| `id` | `EXP-001`, `EXP-002`, ... | Required and unique |
| `status` | `idea`, `ready`, `running`, `analyzing`, `decided`, `stopped` | Required |
| `page` | Path or flow | Used to find experiments that collide |
| `hypothesis` | Text | Required |
| `primary_metric` | One text | Required; never a list |
| `direction` | `increase`, `decrease` | Default `increase` (use `decrease` for refunds or errors) |
| `guardrails` | List of metrics | Required from `ready` |
| `diagnostics`, `segments` | Lists | Segments are chosen before the start |
| `variants` | List of `id` and `change` | From `ready`; the first is the control; every `id` is different |
| `unit` | `user`, `account`, `session`, `device` | From `ready` |
| `split` | List of percentages | One per variant, each more than 0 and less than 100, adding up to 100 |
| `baseline_rate` | Rate between 0 and 1 | From `ready` |
| `mde` | Relative effect, for example `0.15` | From `ready` |
| `alpha`, `power` | Numbers | Default 0.05 and 0.8 when left out; a value that is not a number is an error |
| `sample_per_variant` | Whole number | At least the computed sample |
| `eligible_daily` | Whole number | Eligible units per day for all variants together |
| `min_days` | Whole number | At least 7 |
| `max_days` | Whole number | Default 42; longer needs `max_days_reason` |
| `stop_rule`, `exclusions`, `owner`, `flag` | Text | `stop_rule`, `exclusions`, and `owner` from `ready` |
| `cleanup_by` | Date | From `ready` |
| `start`, `analysis_date` | Dates | From `running`; the analysis waits for the sample and the minimum days |
| `overlap_note` | Text | Needed when two running experiments share a page and a unit |
| `result` | Map (below) | From `analyzing` |
| `decision` | `ship`, `iterate`, `kill`, `inconclusive` | For `decided`, with `decision_reason` and `decided_by` |
| `stop_reason` | Text | For `stopped` |
| `cleanup` | Text | What was removed and where; required for `stopped` |
| `lessons` | Text | For `decided` |

### Result fields

| Field | Values | Rule |
|---|---|---|
| `units` | Map of variant ID to units | Checked against the split for a sample ratio mismatch |
| `rates` | Map of variant ID to rate | Between 0 and 1 |
| `comparisons` | List of `variant`, `difference`, `ci_low`, `ci_high` | Absolute difference against the control, with its interval; exactly one per variant |
| `outcome` | `ok`, `harmed`, `not-measured` | One entry per planned guardrail under `guardrails`, as `metric` and `outcome`; a missing one is a warning, and an error when the decision is `ship` |
| `method` | Text | The method used for the interval (t-test, bootstrap) when the primary metric is not a rate (revenue per visitor). It is a record, not a switch: the validator recomputes every difference and interval from `units` and `rates` whenever they are written, and refuses `ship` on an interval it cannot recompute |
| `notes` | Text | Context: campaigns, holidays, outages |

## Version notes

Written on 2026-12-12 for v0.28.0. The sample size formula is the usual two-sided test of two independent proportions, with the pooled variance under the null hypothesis and the separate variances under the alternative; the validator's `sampleSizePerVariant` gave the same numbers as the same formula in SciPy 1.18.1 (17,050; 8,158; 14,751; 21,109 for the four cases in `scripts/tests/validate-experiments.test.mjs`). Feature flag and experimentation services change often; read the current documentation of the one the project uses.
