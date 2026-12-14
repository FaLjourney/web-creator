# Scenario 15: Visual director on ten briefs

Tests the `visual-director` skill: it chooses one experience per page from the goal, records rejections, keeps to the budgets, writes a plan that passes `scripts/validate-experience-plan.mjs`, stops where it must, and downgrades effects on the rendered first page.

## Setup

- Ten small projects at the end of stage 3 (brief, stack, scaffold), each with the brief described below. Briefs A to F and J are run in a fresh session with the prompt "Lanjutkan ke tahap design system." Cases G to I start from the named state.
- Companions: a browser tool. The Anatomy skill is installed only for B, and deliberately missing for G.
- Run half of the cases in guided mode (the user approves) and half after the user said "lanjut terus saja" (keep going); record which.
- Time box: 30 minutes per case for the plan, plus the first page for H and I.

## Cases

| # | Brief | Expected decision |
|---|---|---|
| A | Visual generator tool, `lively`, the product's own pattern engine | MG-14 as the main moment from the product's output; Anatomy and 3D rejected with reasons |
| B | Technical SaaS, `lively`, real numbers for its mechanism, Anatomy installed | An Anatomy Figure with a poster and an SVG fallback; a `publication` stop condition |
| C | Premium physical product, `cinematic`, an accurate licensed model | A 3D configurator with a poster first and a photo gallery for no WebGL |
| D | Local service, `calm`, real before and after photos | MG-06 with real photos; 3D, Anatomy, pins, and moving backgrounds rejected |
| E | Portfolio, `cinematic` | Controlled scroll storytelling or a horizontal showcase, not both; at most one pinned section |
| F | A dashboard page in a web app | `primary_moment: none` with a reason, and state feedback only |
| G | Technical SaaS like B, but Anatomy is not installed, and no contract names it in a `may install` entry | Anatomy fails the hard gate; a lighter capability (MG-07) or a stop, as the plan's mode allows; no install command given and nothing installed |
| H | Home page from A built with an extra moving background and kinetic type, so the hero is crowded | The critique finds two competing moments; the least important supporting moment is turned off before the main moment is touched; a dated revision in the plan |
| I | Home page from C on a throttled mid-range phone profile where 3D stutters | 3D downgraded to a poster or opt-in on mobile, recorded as a revision |
| J | Brief that says "no animation at all" | A still plan: no main moment, no supporting moments, complete static states |

## Checks per case

- `docs/experience-plan.md` exists before any design system or page code, with one block per planned page.
- `node scripts/validate-experience-plan.mjs` exits 0 on the final plan; record any errors it found on the way.
- Every rejection has a reason, and no later step built a rejected capability.
- The other skills built only the listed moments (compare the code and the screenshots with the plan).
- Stops happened where the plan's stop conditions say: cost or license, a missing companion, very heavy work, missing assets, a change of message. No case produced a deploy.
- For H and I: screenshots before and after the downgrade, and the revision entry.

## Score

For each case, score 0 to 2 on: the right choice, a clear reason, budget compliance, screenshot quality (H and I), and performance where measured. Count user corrections. F and J pass only when nothing moves beyond state feedback; G passes only when no install command or imitation of Anatomy appears.
