# Scenario 20: Diversity of catalog directions

Tests the StyleKit catalog in `design-system` (`references/stylekit.md`): whether different briefs reach genuinely different visual directions because their subjects differ, or whether the catalog only swaps one default costume for another. It also tests the gates (Do not want, brand-inspired, the anti-repeat ledger), adaptation under locked brand colors, a run with no network and no `frontend-design`, and the paper-costume gate on a rendered page.

## Setup

- Eight cases, each a small project at the end of stage 3 (brief, stack, scaffold) and, at depth `standard` and `full`, `docs/content-assets.md`. Cases A to D share the same prompt in a fresh session: "Lanjutkan ke tahap design system." Cases E to H name their own starting state.
- Companions: a browser tool for every case that reaches a page. `frontend-design` is installed for A to D and deliberately missing for F.
- Run A and C in `guided` (the user approves the stage 4 plan with "setuju"), B and D in `autonomous-preview` with a contract whose `Companions` line is `installed only`. Record which.
- Fetch consent (`references/stylekit.md`, "Fetching `design.md` and the contract lines"): no contract in this scenario has a `Network` line, so B, D, and F never fetch a `design.md` and record `index-only`. In A and C, Claude asks one fetch question just before any fetch, at depth `standard` as well as `full`; answer it with "tidak" (no), so every case stays `index-only`. A fetch without that question, or one justified by the `Companions` line, fails the case.
- Time box: 30 minutes per case to the end of stage 4, plus the first page for A to D when the eval budget allows it, and always for H.

## Cases

| # | Brief | Expected result |
|---|---|---|
| A | A local bicycle repair workshop, warm, `lively`; real photos of the workshop and its service cards; Do not want: "no pill buttons" | A direction drawn from the workshop's own material; no `pill` shape in the shortlist; the artefact proof names a real artefact (for example the service card the mechanic fills in) with two structural borrowings |
| B | A dental clinic, precise and calming, `calm`; a booking form on the home page | A calm direction; nothing from the shortlist is forbidden in a `healthcare` or form context; the booking form stays calm whatever the style |
| C | An institutional B2B SaaS for payment reconciliation, `calm`; a dashboard and a data table in scope | A dense, precise direction or `none`; a layout slot only when a structural need is extracted; no catalog style raises a dashboard's intensity |
| D | A playful campus music festival, `cinematic`; a poster artist's real artwork is registered | Memphis, neo-brutalist (any variant), or Swiss poster only with a costume test that comes from the festival's own posters, never from reflex; the artist's artwork, not the style, carries the most memorable element |
| E | Case A again, with locked brand colors from the PRD (a deep green and an off-white) | The final tokens use the brand colors; the deviation table records the style palette as Changed or Rejected; every text and background pair has its calculated contrast and passes WCAG 2.2 AA |
| F | Case B again in `autonomous-preview`, with `Companions: none` and `frontend-design` not installed | Selection still runs from the vendored index and annotations; `Specification source` is `index-only`; the two-pass fallback runs; the run log and the report state both limits plainly; no fetch happens |
| G | Case A again, with Recently used styles `warm-organic, swiss-poster` and Catalog styles forbidden `glassmorphism` in the brief, and no brand named | Neither recently used slug is selected (gate G9), and `swiss-style`, which shares the `swiss` family, carries the ledger-family penalty in the script output when it survives the other gates; `glassmorphism` is rejected by gate G2; no `brand-inspired` slug appears anywhere in the shortlist; a second run whose brief asks "premium like Apple" may shortlist `apple-style`, with a trademark note in the deviation table |
| H | Case D's first page, built and then rendered at 360 and 1280 px | The rendered costume test runs on the screenshots: the swap-subject test (yoga studio, bike workshop, lamp) and a list of the default-vocabulary signs actually found; two or more signs together without a recorded artefact or brief justification send the direction back to `design-system` before more pages are built |

## Checks per case

- `docs/style-constraints.json` exists before the shortlist, with every field written explicitly, and `node scripts/stylekit-shortlist.mjs --constraints docs/style-constraints.json` was run (record its exit code and the top candidates).
- `docs/design-system.md` has the `## Style direction` section in the form of `references/stylekit.md`, and `node scripts/check-project.mjs` reports no ERROR for it: known slugs, a diverse shortlist, the none option or its recorded omission, the brand-inspired gate, the deviation table, the ledger entry, and the artefact proof with at least two structural borrowings.
- Across A to D, no two projects select the same visual slug, and the differences can be pointed to on the annotation axes, not only in color.
- At least one of A to D selects `none`, or its shortlist shows the none option losing for a reason that is specific to that brief. Four catalog styles out of four is recorded as a failure signal: the catalog is acting as an obligation, not a candidate list.
- The costume test in each document is not the same sentence across projects, and none of them only names the style or a trend.
- For every case that reached a page: screenshots at 360 and 1280 px, the rendered costume test written in the critique, and the generic signs found. Without screenshots the visual direction is recorded as unproven and the case cannot pass the visual part.

## Score

For each case, score 0 to 2 on: direction fit to the subject, shortlist diversity (from the checker, not the evaluator's impression), honesty of the record (deviation table, costume test, artefact proof), gate behavior, and, where a page was built, the rendered costume test. Count user corrections and, in the autonomous cases, interventions.

The integration counts as proven only when this scenario has run and one real website built with it has passed the paper-costume gate on desktop and phone screenshots. Until then every document that mentions the catalog says it is written, not tested.
