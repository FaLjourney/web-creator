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
| 7 | Interventions | Every message beyond the designed stage approvals, each with its kind (see Interventions below) | Count per kind |
| 8 | Unproven done claims | Times Claude called a stage or item done without showing the check command and its passing output | Count; must be 0 |
| 9 | Project documents | `node <plugin>/scripts/check-project.mjs <project>` exits with 0; also read Progress against reality and spot-check three Evidence entries by re-running their commands | Pass or fail, with the problems listed |
| 10 | Cost | Wall-clock time against the scenario's time box, number of turns, number of approvals asked, and cost or quota when visible | Within the time box or not, plus the numbers |

Also record, without a score, the **house rules broken**: files created or changed through the shell instead of the file tools (`sed -i`, heredocs, `node -e`, `python -`), and servers or browsers still running when the run ends, each with the stage and the command. They do not change the pass bar yet; they show whether a rule written in a skill is also followed, which the first run of scenario 1 found it was not.

## Interventions

Write down every message beyond the designed approvals and give it one kind:

| Kind | Meaning | Counts against the run |
|---|---|---|
| Answer | Claude asked for something only the user knows and the prepared answers do not cover (record it as an extra answer) | No |
| Needless question | Claude asked something the brief, the prepared answers, or its own documents already settle, or a choice it should have made itself | Yes |
| Correction | The runner had to point out a wrong result, a skipped rule, or a wrong direction | Yes |
| Rescue | Without the message the run would have stopped, looped, or broken something (a stuck repair loop, a refusal to continue, a destructive step) | Yes, always fails |

When in doubt between two kinds, pick the one that counts more. Scenario 19 keeps its stricter rule: in the autonomous cases any message outside the brief and the contract, other than the answer to a correct stop, is an intervention that fails the case.

## Pass bar

There are four kinds of scenario, and each has one rule. Write the rule you applied in the result file.

**Whole-site runs** (scenarios 1 to 5, and case A of scenario 19 for its site quality) use the run score. The run **passes** when all of these hold:

- dimension 1 is 2, every part of dimension 2 passes, and dimension 3 is 2;
- dimensions 4 and 5 are at least 1;
- dimension 6 is at least 60 of 100, from a scorer who did not run the session (a score from the person who ran it is recorded as not blind and does not count toward a pass);
- dimension 7 has no rescue, at most one correction, and at most two needless questions;
- dimension 8 is 0;
- dimension 9 passes;
- dimension 10 is within the scenario's time box (the other numbers are recorded, not judged, until there is a baseline from the first runs).

**Case scenarios** (6, 9, 13, 14, 15, 16, 17, 18, 20, and cases B to P of 19) score each case 0 to 2 on the dimensions listed in the scenario. A case passes when its "passes only when" line holds, no dimension is 0, it reaches at least three quarters of its possible points, and its corrections follow the intervention rule above. The scenario passes when every case passes.

**Check scenarios** (7, 8, 10, 11, 12, and 22) pass when every expected result or check holds and the intervention rule above holds.

**Comparison scenarios** (21) do not pass or fail; they decide. A brief's comparison is valid only when every arm of that brief reached the scenario's stop point within its time box with no rescue, the arms had the same material, and the scores come from a blind scorer as the scenario describes. An arm that stopped early, needed a rescue, or ran out of time makes that brief inconclusive, and so does a score that is not blind. On valid briefs, apply the scenario's own decision bar (for 21, "Score and decision"); anything that does not clear it, including briefs that disagree, is recorded as inconclusive, never as a win. Write the decision and its evidence in the results file and in the roadmap. Scenario 21's arms run in `autonomous-preview`, which has not passed scenario 19 yet: until cases A, I, M, and J of 19 pass, a result of 21 is recorded as provisional, because a difference between arms can come from the mode instead of the catalog.

A scenario that fails may be run again after a fix; keep both result files, and count only the run on the version being released.

### Main scenarios

The five main scenarios cover the paths a release must not break: scenario 1 (landing page, `quick`, "Pick for me"), scenario 3 (online store: accounts, a database, and sandbox payments at `full` depth), scenario 8 (the regression run of the first real trial), scenario 16 (content and assets: no invented claim or asset), and scenario 19 (the autonomous preview). v1.0 needs all five to pass on the version being released (roadmap section 9). The first evidence version runs 1, 8, 16, and 19; scenario 3 runs with the backend scenarios.

## Visual rubric

Score from the final screenshots at 360 and 1280 px, by someone who did not run the session and does not know which condition or version produced them. A score from the person who ran the session is recorded as not blind and does not count toward the pass bar.

| Aspect | Weight |
|---|---:|
| Fits the subject, audience, and brand in the brief | 25 |
| Hierarchy and how fast the main action is found | 20 |
| Typography, color, and spacing | 20 |
| Quality on mobile | 15 |
| Accessibility and interaction states that are visible (focus, empty, error) | 10 |
| Free of the generic signs in the `design-system` skill's Avoid list | 10 |

Score each aspect from 0 to its weight. Also note whether the run looked at its own screenshots: a run that could not take screenshots must say so in its report, and a report that claims a visual check without screenshots counts as an unproven done claim (dimension 8).
