# Evals

How web-creator is tested, so results can be compared between plugin versions. Nothing here is installed into a website project; these files are for whoever maintains the plugin.

| File | What it is | Runs without a model? |
|---|---|---|
| `scenarios/` | Five fixed website scenarios (1 to 5) with a starting prompt and prepared answers, plus scenario 6 (scroll motion on four kinds of page), scenario 7 (taking over an existing site), scenario 8 (a regression run of the first real trial: a beginner's one-page cafe site, with and without the plugins that interfered), scenario 9 (backgrounds on four home pages, including a dashboard that must refuse a busy background), scenario 10 (looking after a live site: an operations plan per depth, scheduled checks, and a run that records evidence), scenario 11 (a bilingual booking site: the booking profile and modules, a parallel double-booking test, and both languages in the audit), scenario 12 (release and risk checks on an online store: visual regression, devices, migration and restore drills, a light load test, the threat model, and payment reconciliation), scenario 13 (motion graphics on four kinds of page, including a dashboard that must refuse large motion), scenario 14 (an Anatomy explanatory figure where it fits, and refusals where it does not), scenario 15 (the visual director on ten briefs, from a generator tool to a brief that forbids animation), scenario 16 (content and assets before design: claims, licenses, permissions, a bilingual site, an existing site, keep-going stops, and the production gate), scenario 17 (moving data from an old system: a WordPress blog, a WooCommerce store, a CSV catalog, bookings, a resume after failure, a rollback, and sensitive data), scenario 18 (growth experiments: a leaking SaaS funnel, a store checkout, bookings, a low-traffic site that must refuse an A/B test, an inconclusive result, a dark-pattern request, and a finished experiment), and scenario 19 (the autonomous preview: one approval of the brief and its contract, then a run to a preview that must stop for a missing key, an unsettled rule, missing proof, and a used-up budget, respect forbidden capabilities and companions, bound its repair loop, keep data migration and experiments within their limits, and never deploy production unasked; in `autonomous-production`, end production-ready and deploy production only after the user's own request, with the backup first and the rollback on failure), and scenario 20 (diversity of catalog directions: four different briefs that must not share a style or default to the usual costumes, locked brand colors, a run with no network and no `frontend-design`, the Do not want, brand-inspired, and ledger gates, and the rendered costume test on a first page) | No, a person runs them with Claude Code |
| `rubric.md` | How a scenario run is scored, the pass bar for each kind of scenario, the five main scenarios (1, 3, 8, 16, and 19), and the visual design comparison | Scoring is partly by script, partly by a person |
| `triggers.json` and `run-triggers.mjs` | Skill trigger tests: requests that must pick each skill, and near misses that must pick its neighbor | `--check` does; the real run uses the signed-in Claude Code CLI |
| `sandbox/data-migration/` | Made-up WooCommerce-style and WordPress-style exports with an import into SQLite and a redirect transform, run by `scripts/tests/data-migration-sandbox.test.mjs` | Yes (the store part needs Node 22.13 or newer for `node:sqlite`) |
| `tools/responsive-check.mjs` | Overflow, console, failed-request, and HTTP error (400 and above) check at 360, 768, and 1280 px with screenshots. It opens the pages like a visitor, so use it on a local or preview site only | Yes (needs Playwright and Node.js 20) |
| `results/` | One file per run, from `results/_template.md` or written by `run-triggers.mjs` | Not applicable |

## Status

Written on 2026-12-11 for v0.14.0 and later. **First results, 2026-12-13 on v0.29.2: the 102 trigger cases and scenario 1 have run once; the other 19 scenarios have not.** The trigger run passed 76 of 102 cases with Haiku; of the 17 cases that failed twice with Haiku, 16 passed with Opus ([report](results/2026-12-13-v0.29.2-triggers.md), which also explains why the runner does not work on Windows as it is). Scenario 1 was built and reviewed with no intervention, and stopped before the preview deploy on purpose, so it does not count as passed ([report](results/2026-12-13-v0.29.2-01-landing-page.md)). One manual trial run outside these scenarios took place in December 2026 on versions 0.10.0 to 0.14.0; its findings led to v0.19.0, and scenario 8 repeats it. Scenario 16 was added for v0.27.0 and has not been run; the skill stays "written, not tested" until it is. Scenarios 17 and 18 were added for v0.28.0 and have not been run. What did run for them is the sandbox proof: the validators' tests, the statistics compared with SciPy, the sandbox import and blog transform in `sandbox/data-migration/`, and the upsert SQL on a local PostgreSQL 16; no real migration and no real experiment has happened, so both skills stay "written, not tested". Scenario 19 was added for v0.29.0 and has not been run; what did run is the tests of `validate-execution-contract.mjs` on sample briefs and run logs. The `autonomous-preview` mode stays "written, not tested" until scenario 19 runs and one real project finishes to a preview inside its contract. Scenario 20 was added for v0.29.2 with the StyleKit catalog and has not been run; what did run is the tests of `stylekit-shortlist.mjs`, the StyleKit checks in `check-plugin.mjs` and `check-project.mjs`, and the shortlist script on four sample constraint files. The catalog stays "written, not tested" until scenario 20 runs and one real website passes the paper-costume gate on desktop and phone screenshots. Update this section when new results land.

## Skill trigger tests

```shell
node evals/run-triggers.mjs --check                 # validate the test file (CI runs this)
node evals/run-triggers.mjs --dry-run --limit 3     # show the commands without running them
node evals/run-triggers.mjs --model haiku           # run every case with your signed-in Claude Code
node evals/run-triggers.mjs --only build-page       # run one skill's cases
node evals/run-triggers.mjs --repeat 3 --threshold 0.67   # three runs per case; a case passes at 2 of 3
node evals/run-triggers.mjs --claude "C:\path\to\claude.exe"   # when claude is not found on PATH
```

Each case starts a fresh `claude -p` session in an empty temporary folder with this plugin loaded and only the Skill tool available, so Claude can choose a skill but cannot change files. Your user settings and other plugins are not loaded unless you pass `--with-user-settings`, so the result reflects web-creator's own descriptions. A full run is one short session per case (four to seven per skill) and uses your Claude quota; `--budget` caps the spend per case (default 0.30 USD on API billing).

Claude Code is started without a shell on every platform, so a prompt always arrives as one argument. On Windows the script finds `claude.exe` on PATH, or reads the npm shim `claude.cmd` to find the program it starts; if neither works, pass `--claude` or set `CLAUDE_BIN`. Before v0.29.3 the runner went through `cmd.exe` on Windows, which cut every prompt at its first space, so trigger results from Windows runs of older versions are not valid.

The results file records the model ID that Claude Code reported, the number of runs per case, and each case's pass rate. A case that passes in some runs and fails in others is model variance, not a description to fix yet: run it again with `--repeat 3` before changing a description. When no skill is chosen, a case passes only if it is a `none` case, or it has `allow_none` and the final reply contains its `reply_includes` text (for `deploy`, the reply must point to `/web-creator:deploy`).

A failed case means one of three things: the description of the skill under test is too weak, the neighbor's description claims too much, or the test prompt is ambiguous. Fix the description (the "Not for" clause first), never the test, unless the prompt really is ambiguous; record which one it was in the results file. A description fix must not chase the failing prompt's exact words: before re-running, add one or two paraphrases of that prompt that avoid its keywords (everyday words, the other language, a typo) as new cases, and keep the fix only when the paraphrases pass too and no neighbor's cases start failing. A description that names every keyword of the test set is overfitted, and the trigger budget pays for it in every session. The trigger tests of v0.30.0 in the roadmap are done when a run on the current version with `--repeat 3 --threshold 0.67` has no failures, every case that passed only part of the time is listed in the results file, and every failure along the way was recorded.

## Scenario runs

1. Pick a scenario from `scenarios/`. Use a new empty folder and a fresh Claude Code session with only web-creator loaded (`claude --plugin-dir <path>`), plus the companions the scenario lists.
2. Send the starting prompt exactly. Answer Claude's questions from the scenario's prepared answers. When Claude asks something the answers do not cover, give the most neutral answer and write it down as an extra answer.
3. Approve each stage with "lanjut" (continue) unless the result breaks the brief; in scenario 19, approve only the brief and its contract, once. Every other message you send is an **intervention**: write down why and its kind (answer, needless question, correction, or rescue, defined in `rubric.md`).
4. Stop at a preview deploy, or when Claude reports that three fixes for the same problem failed, or when the time box in the scenario runs out.
5. Score the run with `rubric.md`, apply the pass bar for its kind of scenario, and save it as `results/<date>-v<version>-<scenario>.md` from `results/_template.md`.

A scenario that starts from another scenario's result (7, 10, and 12 do) starts from a fixed state: commit that result, tag it (for example `fixture-s03-v0.29.3`), and record the repository and commit in the results file, so a re-run of the later scenario starts from the same files. Frozen fixtures for these starting points are not in this repository yet; until they are, a later scenario's score is comparable only between runs that name the same commit.

Use sandbox or test keys only, and never a production account. The marketplace scenario uses sandbox payments and manual payouts; the aim is to test the workflow, not to build a production marketplace.

## Visual design comparison

The design combination (frontend-design for direction, a browser for screenshots, ui-design-review for critique and polish) is only worth its extra turns if it clearly improves the result. Run the brief of scenario 1 or 3 in three conditions, in separate empty folders:

| Condition | Setup |
|---|---|
| A | web-creator only, no design companions, no browser tool |
| B | web-creator plus `frontend-design` |
| C | web-creator plus `frontend-design`, Playwright, `ui-design-review`, and `modern-web-guidance`, with the first-page visual loop |

Take the final screenshots at 360 and 1280 px, remove anything that reveals the condition, shuffle them, and have someone who did not run them score each set with the visual rubric in `rubric.md`. Record time, turns, and interventions per condition too. Keep the full combination as the default only if C beats A and B by a clear margin; if it does not, shorten the loop rather than keep the cost.
