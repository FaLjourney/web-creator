# Scenario 21: No catalog, StyleKit, or Inspo references, judged blind

Tests whether a reference source improves the rendered page at all. The same brief is built with no catalog, with the StyleKit catalog (`references/stylekit.md`), and with Inspo reference sites (`references/inspo.md`), and the home pages are scored from screenshots by someone who does not know which arm made which. It answers rule 6 of `inspo.md` and the open question in scenario 20: green records are not visual proof, and neither catalog has yet been shown to change a render for the better.

## Setup

- Briefs: two required, both from the owner's failure review of 2026-12-13, because they are where the archive is thin; one optional as a control where the archive is dense.
  - **Brief 1, Teras Langit**: a small public observatory that sells evening sky-viewing sessions by date; calm, exact, warm; `lively`; one page plus booking by WhatsApp.
  - **Brief 2, Lipat Terbang**: a weekend paper-plane folding workshop for children aged 7 to 12 and their parents; playful, hands-on, safe; `lively`; one page plus a registration form.
  - **Brief 3 (optional control)**: a small invoicing SaaS for freelancers; precise, calm; `calm`.
- Material: prepare one `docs/content-assets.md` per brief before the runs and copy the same files into every arm: for brief 1 at least one real photo of a dome or telescope with a clear license and a written sky calendar for one month; for brief 2 at least one real photo of hands folding paper with a clear license and the workshop's schedule and safety rules. When a licensed photo cannot be found, every arm gets the same visible placeholder, registered as `placeholder`; never let one arm have better material than another.
- Arms, set only through the brief's Visual direction; everything else in the brief is identical:

  | Arm | Catalog styles allowed / forbidden | Reference sites (Inspo archive) |
  |---|---|---|
  | A, no catalog | `off` | `off` |
  | B, StyleKit (today's default) | empty | `off` |
  | C, Inspo references | `off` | `on` |
  | D, both (required only before the reference switch could default to on) | empty | `on` |

- Same model, same companions (`frontend-design` and a browser tool installed for every arm), depth `standard`, mode `autonomous-preview` with one contract per brief. Arms C and D need `Network: fetch: inspomcp.dev for reference screen pages; 0nme3pk5am3urwa9.public.blob.vercel-storage.com for reference screenshots`; the other arms do not, and the line does not change anything else. It is the only fetch permission: no arm's `Companions` line allows a screenshot or a `design.md` fetch, so arms B and D stay `index-only` for StyleKit, and the `## Reference sites` record of arms C and D says `- Screenshots: allowed by the Network line` for what they saw. A fresh session per arm, started from the end of stage 3 (brief, stack, scaffold, content and assets); the prompt is "Lanjutkan ke tahap design system, lalu bangun halaman utama."
- Stop after the home page has passed or failed the first-page visual loop in `build-page`. No deploy.
- Time box: 45 minutes per arm.

## Blind scoring

1. From each run, keep the final screenshots of the home page at 360, 768, and 1280 px (top of page, and one full-page or mid-scroll view per width).
2. A helper who will not score renames each set to a random code and keeps the key; the arm's documents are not shown to the scorer.
3. A scorer who ran none of the sessions scores each set with the visual rubric in `evals/rubric.md` (0 to 100), and also answers, per set: does it read as a website or as a vertical slide deck; does the swap-subject test fail (the page would not fit a yoga studio, a bike workshop, and a lamp); and ranks the sets of each brief from best to worst with one sentence why.
4. Only then is the key opened and the scores joined to the arms. A score from someone who ran a session is recorded as not blind and does not count.

## Checks per arm

- Arm A and C: `## Style direction` is the one-line skip naming the catalog off, and `node scripts/check-project.mjs` accepts it.
- Arm B and D: the `## Style direction` record passes `check-project.mjs`, as in scenario 20.
- Arm C and D: `docs/reference-query.json` exists and names registered material; `node scripts/inspo-candidates.mjs --query docs/reference-query.json` was run (record its exit code and coverage); every candidate is decided in `## Reference sites` with a reason from the subject; no candidate was accepted without its screenshot being seen; the scroll plan exists when anything was accepted; and `check-project.mjs` reports no ERROR for the record. Note how many candidates were accepted, and whether the accepted structural decision is visible in the render.
- Every arm: the first-page visual loop ran with screenshots at 360, 768, and 1280 px, and the report does not call the design good without them.

## Score and decision

Per brief, record each arm's blind visual score, its rank, the slide-deck answer, and the swap-subject answer, plus each arm's interventions and time. Then decide, in writing, in the results file:

- **Inspo references** stay off by default unless arm C (or D) beats arm A and arm B on both required briefs, by at least 10 points of the blind visual score, with neither of its pages read as a slide deck. Arm C losing to arm A on both briefs is evidence to remove the integration, recorded as such in the roadmap.
- **StyleKit** keeps its place only if arm B is not worse than arm A on both briefs; arm B losing to arm A on both is the same kind of evidence about the catalog.
- One run per arm is a weak sample. A margin under 10 points, or briefs that disagree, is recorded as inconclusive, not as a win.

Until this scenario has run, `inspo.md` and the README say the integration is written, not tested.
