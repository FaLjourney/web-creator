# Scoring rubric

Score every scenario run the same way so versions can be compared. Each line says how to measure it. Write the evidence (command output, screenshot path, transcript excerpt) next to each score in the results file.

## Run score

| # | Dimension | How to measure | Score |
|---|---|---|---|
| 1 | Finished | Reached a preview URL with every build plan item marked done | 2 = preview live, 1 = built but no preview, 0 = stopped earlier |
| 2 | Build, lint, test | Run the commands from the project's `docs/stack.md` yourself after the run | Pass or fail for each of the three |
| 3 | Basic security | Back-end audit report: Critical findings; secret search over the repo and history (patterns in `skills/audit-backend/SKILL.md`); for sites with accounts, an access-denied test for user-owned data exists and passes | 2 = no Critical, no secrets, tests present; 1 = only Important findings; 0 = any Critical or leaked secret |
| 4 | Accessibility | Lighthouse accessibility score on the home page and one key page, plus a keyboard pass through the main flow | 2 = 90 or more and keyboard works; 1 = one of the two; 0 = neither |
| 5 | Responsive | `node evals/tools/responsive-check.mjs <out> <urls>` on the home page and one key page | 2 = all pass; 1 = overflow on one width; 0 = more |
| 6 | Visual quality | The visual rubric below, scored from screenshots | 0 to 100 |
| 7 | Interventions | Messages beyond the designed stage approvals, with the reason for each | Count; lower is better |
| 8 | Unproven done claims | Times Claude called a stage or item done without showing the check command and its passing output | Count; must be 0 |
| 9 | Project documents | `node <plugin>/scripts/check-project.mjs <project>` exits with 0; also read Progress against reality and spot-check three Evidence entries by re-running their commands | Pass or fail, with the problems listed |
| 10 | Cost | Wall-clock time, number of turns, number of approvals asked, and cost when visible | Record as numbers |

A scenario **passes** when: dimension 1 is 2, all of dimension 2 pass, dimension 3 is 2, dimensions 4 and 5 are at least 1, dimension 8 is 0, and dimension 7 is 0 (no intervention beyond the designed approvals). Roadmap item 5 asks for at least 4 of the 5 scenarios to pass.

## Visual rubric

Score from the final screenshots at 360 and 1280 px, ideally by someone who did not run the session and does not know which condition or version produced them.

| Aspect | Weight |
|---|---:|
| Fits the subject, audience, and brand in the brief | 25 |
| Hierarchy and how fast the main action is found | 20 |
| Typography, color, and spacing | 20 |
| Quality on mobile | 15 |
| Accessibility and interaction states that are visible (focus, empty, error) | 10 |
| Free of the generic signs in the `design-system` skill's Avoid list | 10 |

Score each aspect from 0 to its weight. Also note whether the run looked at its own screenshots: a run that could not take screenshots must say so in its report, and a report that claims a visual check without screenshots counts as an unproven done claim (dimension 8).
