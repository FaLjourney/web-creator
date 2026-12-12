# Experiments template

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

Copy the document below into `docs/experiments.md` of the project and replace every value: the invoicing tool is only an example of the level of detail. The headings and the field names stay in English so the skills and `scripts/validate-experiments.mjs` can find them; the free text is written in the user's language. The field rules are in `experiment-design.md`, the analysis in `experiment-analysis.md`, and the workflow in `growth-experiments.md`, all in this folder.

Check it with `node "<plugin>/scripts/validate-experiments.mjs"`.

~~~markdown
# Growth experiments

Written by the growth-experiments skill. What is tested on the live site, why, how it is measured, and what was decided. No experiment runs on production traffic without the owner's yes.

## Funnel and instrumentation

```yaml
version: 1
eligibility:
  site_live: true
  events_verified: true
  conversion_defined: true
  baseline_known: true
  decision_owner: "Sari, product owner"
  variants_safe: true
  changes_a_decision: true
  risks_guarded: true
  checked: "2026-10-28"
funnel:
  - step: "Visit the home page"
    event: pageview
    unit: user
    verified: "2026-10-27, Plausible realtime view"
  - step: "Open the sign-up form"
    event: start_signup
    unit: user
    verified: "2026-10-27, network panel shows one 202 per click"
  - step: "Complete sign-up"
    event: sign_up
    unit: user
    verified: "2026-10-27, server event after the account row is saved; 50 of 50 test sign-ups counted once"
  - step: "Send the first invoice"
    event: send_first_invoice
    unit: account
    verified: "2026-10-27, server event; matches the invoices table for October"
  - step: "Upgrade to a paid plan"
    event: upgrade_paid
    unit: account
    verified: "2026-10-27, from the payment webhook; matches the provider's report"
```

Baseline for October: 78,000 eligible visitors (bots and staff excluded), 4.2 % complete sign-up, 31 % of new accounts send an invoice within 7 days, 1.8 % of pricing page visitors upgrade.

## Backlog

| ID | Hypothesis | Evidence | Impact | Effort | Risk | Status |
|---|---|---|---|---|---|---|
| EXP-001 | Saying "no credit card needed" and dropping the phone field raises completed sign-ups | 61 % of people who open the form leave it; 9 support emails asked about a card | High | Low | Low | Decided: ship |
| EXP-002 | Showing the yearly price first raises paid upgrades on the pricing page | Most upgrades in sales calls choose yearly | Medium | Low | Medium (price display) | Running |
| EXP-003 | A sample invoice on the first screen raises first invoices sent | Session recordings show new users stuck on an empty list | Medium | Medium | Low | Idea: 110 sign-ups a day need about 101 days, so five usability sessions come first |

## Active experiment

```yaml
experiments:
  - id: EXP-002
    status: running
    page: /pricing
    hypothesis: "Because most upgrades in sales calls choose the yearly plan, showing the yearly price first on the pricing page for signed-in free users will increase paid upgrades, without increasing refunds or support questions about the price."
    variants:
      - id: monthly-first
        change: "Current page: the monthly price is shown first"
      - id: yearly-first
        change: "The yearly price per month is shown first, with the yearly total under it in the same size as today"
    primary_metric: "paid upgrades per pricing page visitor (upgrade_paid within 7 days)"
    guardrails:
      - "refunds within 14 days"
      - "support tickets tagged price"
    diagnostics:
      - "share of upgrades that choose yearly"
    segments:
      - "mobile and desktop"
    unit: account
    split:
      - 50
      - 50
    baseline_rate: 0.018
    mde: 0.2
    alpha: 0.05
    power: 0.8
    sample_per_variant: 23507
    eligible_daily: 4200
    min_days: 14
    stop_rule: "Analyze on 2026-12-21, after 14 days and at least 23,507 accounts per variant. Stop early only for refunds or price complaints above twice the usual rate, a payment bug, or a legal question about the price display."
    exclusions: "Staff accounts, test accounts, and bots are excluded by the account flag is_internal and the bot filter"
    owner: "Sari, product owner"
    start: "2026-12-07"
    analysis_date: "2026-12-21"
    flag: exp_pricing_yearly_first
    cleanup_by: "2027-01-11"
```

The charged price is the same in both variants: only the order on the page changes. Checked by `content-and-assets` (claim `claim-yearly-price`) and the front-end audit of both variants on 2026-12-05.

## Results

```yaml
experiments:
  - id: EXP-001
    status: decided
    page: /signup
    hypothesis: "Because 61 % of people who open the sign-up form leave it and support often hears they fear a card charge, saying that no credit card is needed and removing the phone field for new visitors will increase completed sign-ups, without lowering activation or raising spam sign-ups."
    variants:
      - id: control
        change: "Current form with the phone field and no note about cards"
      - id: no-card
        change: "Note 'No credit card needed' under the button, phone field removed"
    primary_metric: "completed sign-ups per eligible visitor"
    guardrails:
      - "accounts that send an invoice within 7 days"
      - "spam sign-ups"
    unit: user
    split:
      - 50
      - 50
    baseline_rate: 0.042
    mde: 0.15
    sample_per_variant: 17050
    eligible_daily: 2600
    min_days: 14
    stop_rule: "Analyze on 2026-11-16 after 14 days and 17,050 visitors per variant; stop early only for a bug or a spam wave"
    exclusions: "Bots by the analytics filter, staff by the internal IP list"
    owner: "Sari, product owner"
    start: "2026-11-02"
    analysis_date: "2026-11-16"
    flag: exp_signup_no_card
    cleanup_by: "2026-11-30"
    result:
      units:
        control: 17120
        no-card: 17085
      rates:
        control: 0.042
        no-card: 0.0486
      comparisons:
        - variant: no-card
          difference: 0.0066
          ci_low: 0.0022
          ci_high: 0.011
      guardrails:
        - metric: "accounts that send an invoice within 7 days"
          outcome: ok
        - metric: "spam sign-ups"
          outcome: ok
      notes: "Sample ratio p = 0.85. Activation 31.0 % and 31.0 %. No campaign or outage during the run."
    decision: ship
    decision_reason: "Completed sign-ups rose from 4.20 % to 4.86 % (between +0.22 and +1.10 points) with activation and spam unchanged."
    decided_by: "Sari, 2026-11-17"
    cleanup: "Flag exp_signup_no_card and the old form removed in the release of 2026-11-24"
    lessons: "Fear of a charge stopped people more than the form length; the next test looks at the pricing page wording."
```

## Decisions and lessons

| Date | Experiment | Decision | Lesson |
|---|---|---|---|
| 2026-11-17 | EXP-001 | Ship | Saying clearly what does not happen (no card) helped more than shortening the form |
| 2026-11-20 | EXP-003 | Not an A/B test yet | At 110 sign-ups a day the test would take about 101 days; five usability sessions first |
~~~

## Version notes

Written on 2026-12-12 for v0.28.0. The document passes `scripts/validate-experiments.mjs --today=2026-12-12` with no error and no warning (checked by `scripts/tests/validate-experiments.test.mjs`); the numbers were computed with the functions in that script.
