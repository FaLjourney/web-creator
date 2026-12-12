# Growth experiments

Reference for the `growth-experiments` skill: honest experiments on a live website, from the eligibility gate to a decision that can be defended. The design rules and the document format are in `experiment-design.md`, monitoring, analysis, and decisions in `experiment-analysis.md`, and the project document template in `experiments-template.md`, all in this folder.

## Place in the plugin

`growth-experiments` is a conditional skill for a site that is live, measured, and looked after. It is not part of building a first website. It is worth running only when:

- the site has enough traffic and conversions to learn from (see "Low traffic");
- the owner wants to test a headline, a call to action, a price display, onboarding, a form, checkout, or booking;
- the funnel shows a clear place where visitors drop off;
- someone owns the decision, and there is time or budget for it;
- the result will change a real product or marketing decision.

Without traffic and correct measurement, experiments turn into generic conversion advice. In that case the right work is to fix the instrumentation, the copy, the speed, or the offer first, and this skill says so instead of designing a test.

## The problem it solves

Live sites are often changed on guesses:

- a headline is replaced without a hypothesis;
- two changes ship together, so nobody knows which one worked;
- the main metric is chosen after the results are seen;
- a test is stopped the day it looks good;
- traffic is too small to conclude anything;
- a variant wins on clicks but loses on purchases or retention;
- prices and product promises are tested in misleading ways;
- results are not written down, so the lesson is lost;
- old experiment code stays in the product.

Every change made through this skill has a hypothesis, a metric, a design, guardrails, an analysis, and a decision that someone else can check.

## Roles and boundaries

| Skill | Keeps doing | Gives to or takes from growth-experiments |
|---|---|---|
| `site-brief` | Goal, audience, and the first measure of success | The measure the funnel starts from |
| `content-and-assets` | Truth of claims, copy, assets, and licenses | Variant copy and assets are claims and registry entries like any other |
| `visual-director` | Visual moments and the experience budget | A visual variant stays inside the page's budget |
| `design-system` | Tokens and components | Variant components use the same tokens |
| `build-page` | Pages and their variants | Builds the variant behind the flag or content switch |
| `build-feature` | Feature flags, onboarding, checkout, product logic | Builds flow variants and assignment |
| `audit-frontend` | Accessibility, performance, SEO | Checks every variant, not only the control |
| `audit-backend` | Security, data, payments, abuse | Checks assignment, prices, and data collected by variants |
| `deploy` | Launch and rollback | A variant reaches production traffic only with the user's yes |
| `operate` | Regular analytics, monitoring, costs, the monthly report | Watches guardrails and cleanup dates on its schedule |

This skill does not replace analytics (`integrations/analytics.md`), product management, or marketing. It connects the data the site already has with decisions about changing the site.

## When it runs

Requests that fit:

- "Test this headline, call to action, or price display."
- "Why do so many visitors stop at checkout, and what should we test?"
- "Set up an A/B test for the landing page."
- "Which variant is better?"
- "Raise sign-up, purchase, or booking conversion."
- "Analyze the results of this experiment."
- "Build a backlog of growth experiments."

Requests that do not fit:

- a site that is not live yet;
- analytics that are not installed or not verified;
- an obvious bug or accessibility problem: fix it, do not test it;
- a large redesign without a testable hypothesis;
- growth claims without data;
- manipulation, dark patterns, or misleading prices.

## Eligibility gate

Before designing any A/B test, check and record under `eligibility` in `docs/experiments.md`:

1. `site_live`: the site is live and stable.
2. `events_verified`: the main events are seen arriving correctly (`integrations/analytics.md`, "Verification").
3. `conversion_defined`: the conversion is defined and agreed.
4. `baseline_known`: the traffic and the current conversion rate are known.
5. `decision_owner`: a named person decides.
6. `variants_safe`: the variants can be built without harming the experience.
7. `changes_a_decision`: the result will change a real decision.
8. `risks_guarded`: privacy, price, and claim risks can be kept in check.

When the gate fails, the output of the skill is a plan to fix the foundation, not a pretend experiment. The validator refuses an experiment marked `ready` or `running` while the gate fails.

## Instrumentation and funnel

Map the funnel from the brief's goal, for example:

```text
Visit
  -> sees the offer
  -> clicks the call to action
  -> starts the form, checkout, or booking
  -> completes it
  -> activation, repeat purchase, or retention
```

For each step, record the event name, its definition and trigger, the unit of analysis (user or session), traffic source and device as properties, the value of money when relevant (from the database, not analytics), deduplication, consent and privacy, and how the event was verified in the browser and on the server. Wrong events are not fixed with statistics: instrumentation passes a manual check and a sample of real data before an experiment starts.

## Hypotheses and backlog

Write every hypothesis in this form:

> Because **[evidence or problem]**, changing **[one thing]** for **[audience]** will increase **[primary metric]**, without hurting **[guardrail metrics]**.

Score the backlog on expected impact, strength of evidence, effort, risk, speed of learning, and the traffic or budget it needs. The score orders the backlog; it does not replace judgment. A hypothesis without evidence never beats fixing a bug, the speed, or the clarity of the offer.

## Kinds of experiments

| Kind | Examples | Guard |
|---|---|---|
| Copy | Headline, call to action, FAQ, price explanation | Claims stay true |
| Visual | Hero, product photo, section order | Accessibility and performance |
| Form | Number of fields, step order, help text | Lead quality and errors |
| Onboarding | First steps, examples, reminders | Activation and retention |
| Price or plan | Plan layout, which plan is emphasized | Honest prices and margin |
| Checkout or booking | Payment order, cost summary | Payments and cancellations |
| Content | Case studies, proof, guides | Permission and truth of the proof |
| Feature | Recommendations, search, filters | Server load and abuse |

One experiment changes one main idea. Changing headline, price, layout, and call to action together is allowed only to compare two whole concepts, and the conclusion is then limited to those concepts.

## Ethics and limits

Never:

- fake prices, discounts, stock, or urgency (no invented countdowns);
- invented testimonials or social proof;
- hidden costs or terms;
- making cancelling or saying no harder;
- targeting people's vulnerabilities;
- collecting personal data without a basis and the consent the site needs (`privacy.md`);
- unfair or misleading price differences between visitors;
- trading accessibility for conversion.

An experiment that wins by deceiving users is a failure, not growth. The price a visitor sees is the price they pay.

## Low traffic

For a small site, in this order:

1. fix errors, speed, and the mobile layout;
2. make the offer and the call to action clearer;
3. add true proof;
4. remove steps from forms, checkout, or booking;
5. talk to customers and run usability tests;
6. make a larger change and watch the before and after carefully.

A before-and-after comparison is not called an A/B test and gets no strong claim of cause and effect. As a rule of thumb, with a 50/50 split, 5 % significance, and 80 % power, detecting a 20 % relative change takes about 400 conversions per variant, a 15 % change about 700, and a 10 % change about 1,500, whatever the baseline rate (computed with the formula in `experiment-design.md` for baselines from 1 % to 10 %). A site that cannot collect that many conversions within six weeks cannot see changes smaller than that; the validator computes the exact number for each experiment.

## Guided and keep-going

### Guided

The user approves the goal and the primary metric, the hypothesis and the variants, any price or plan that is tested, the traffic split, the stop rule, and the final decision.

### Keep-going

When the user said to keep going, or the brief's execution contract is autonomous (`autonomous-preview` or `autonomous-production`, see `autonomous-execution.md`), Claude prepares the analysis, the backlog, the variants, and the reports on its own, and stops for the following, whatever the contract says:

- changes to prices or terms;
- new claims or social proof;
- collecting new personal data;
- launching to production traffic;
- stopping early;
- a ship decision that changes the offer;
- the cost of an experimentation service.

A production experiment never runs only because Claude finds it interesting.

## Project documents

`docs/experiments.md` from `experiments-template.md`: the eligibility gate, the funnel and instrumentation, the backlog, the active experiment, the results, and the decisions and lessons. Every experiment has an ID, a hypothesis, metrics, a design, dates, an owner, a result, a decision, and its cleanup. An external A/B testing service is a conditional companion: the skill works with the analytics and feature flags the project already has, and a paid service is added only with the user's yes.

## Examples

### SaaS landing page

Problem: many clicks on the call to action, few completed sign-ups. Hypothesis: saying that no credit card is needed and shortening the form increases completed sign-ups. Primary metric: completed sign-ups per eligible visitor. Guardrails: activation, spam sign-ups, support load. Ship only when activation does not fall.

### Online store

Problem: checkout is abandoned when shipping appears. Hypothesis: showing an estimated total earlier increases purchases. Primary metric: net revenue per visitor. Guardrails: refunds, margin, failed payments. Rejected: fake discounts or an invented countdown.

### Service booking

Problem: visitors open the schedule but do not finish booking. Hypothesis: a clearer summary of time, price, and cancellation policy increases completed bookings. Primary metric: completed bookings per visitor. Guardrails: cancellations, no-shows, complaints.

### Low-traffic site

200 visits and 4 leads a month: an A/B test is not feasible. Fix speed, the clarity of the service, real proof, and the form; run usability tests; watch leads without claiming cause and effect.

## Version notes

Written on 2026-12-12 for v0.28.0 from the owner's design of that date. Not yet used on a live site.
