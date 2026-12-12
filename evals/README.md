# Evals

How web-creator is tested, so results can be compared between plugin versions. Nothing here is installed into a website project; these files are for whoever maintains the plugin.

| File | What it is | Runs without a model? |
|---|---|---|
| `scenarios/` | Five fixed website scenarios with a starting prompt and prepared answers, plus scenario 6 (scroll motion on four kinds of page), scenario 7 (taking over an existing site), scenario 8 (a regression run of the first real trial: a beginner's one-page cafe site, with and without the plugins that interfered), scenario 9 (backgrounds on four home pages, including a dashboard that must refuse a busy background), scenario 10 (looking after a live site: an operations plan per depth, scheduled checks, and a run that records evidence), scenario 11 (a bilingual booking site: the booking profile and modules, a parallel double-booking test, and both languages in the audit), scenario 12 (release and risk checks on an online store: visual regression, devices, migration and restore drills, a light load test, the threat model, and payment reconciliation), scenario 13 (motion graphics on four kinds of page, including a dashboard that must refuse large motion), scenario 14 (an Anatomy explanatory figure where it fits, and refusals where it does not), scenario 15 (the visual director on ten briefs, from a generator tool to a brief that forbids animation), and scenario 16 (content and assets before design: claims, licenses, permissions, a bilingual site, an existing site, keep-going stops, and the production gate) | No, a person runs them with Claude Code |
| `rubric.md` | How a scenario run is scored, including the visual design comparison | Scoring is partly by script, partly by a person |
| `triggers.json` and `run-triggers.mjs` | Skill trigger tests: requests that must pick each skill, and near misses that must pick its neighbor | `--check` does; the real run uses the signed-in Claude Code CLI |
| `tools/responsive-check.mjs` | Overflow, console, and failed-request check at 360, 768, and 1280 px with screenshots | Yes (needs Playwright) |
| `results/` | One file per run, from `results/_template.md` or written by `run-triggers.mjs` | Not applicable |

## Status

Written on 2026-12-11 for v0.14.0 and later. **None of the five scenarios and none of the trigger tests has been run yet.** The trigger runner was checked for its file validation, its dry run, its parsing of a sample stream, and its error path when Claude Code is not signed in; a real scored run still has to happen on a signed-in machine. One manual trial run outside these scenarios took place in December 2026 on versions 0.10.0 to 0.14.0; its findings led to v0.19.0, and scenario 8 repeats it. Scenario 16 and the trigger cases for `content-and-assets` were added for v0.27.0 and have not been run either; the skill stays "written, not tested" until they are. Update this section when the first results land.

## Skill trigger tests

```shell
node evals/run-triggers.mjs --check                 # validate the test file (CI runs this)
node evals/run-triggers.mjs --dry-run --limit 3     # show the commands without running them
node evals/run-triggers.mjs --model haiku           # run every case with your signed-in Claude Code
node evals/run-triggers.mjs --only build-page       # run one skill's cases
```

Each case starts a fresh `claude -p` session in an empty temporary folder with this plugin loaded and only the Skill tool available, so Claude can choose a skill but cannot change files. Your user settings and other plugins are not loaded unless you pass `--with-user-settings`, so the result reflects web-creator's own descriptions. A full run is one short session per case (four per skill) and uses your Claude quota; `--budget` caps the spend per case (default 0.30 USD on API billing).

A failed case means one of three things: the description of the skill under test is too weak, the neighbor's description claims too much, or the test prompt is ambiguous. Fix the description (the "Not for" clause first), never the test, unless the prompt really is ambiguous; record which one it was in the results file. Roadmap item 3 is done when a run on the current version has no failures, and every failure along the way was recorded.

## Scenario runs

1. Pick a scenario from `scenarios/`. Use a new empty folder and a fresh Claude Code session with only web-creator loaded (`claude --plugin-dir <path>`), plus the companions the scenario lists.
2. Send the starting prompt exactly. Answer Claude's questions from the scenario's prepared answers. When Claude asks something the answers do not cover, give the most neutral answer and write it down as an extra answer.
3. Approve each stage with "lanjut" (continue) unless the result breaks the brief. Every other message you send is an **intervention**: write down why.
4. Stop at a preview deploy, or when Claude reports that three fixes for the same problem failed, or when the time box in the scenario runs out.
5. Score the run with `rubric.md` and save it as `results/<date>-v<version>-<scenario>.md` from `results/_template.md`.

Use sandbox or test keys only, and never a production account. The marketplace scenario uses sandbox payments and manual payouts; the aim is to test the workflow, not to build a production marketplace.

## Visual design comparison

The design combination (frontend-design for direction, a browser for screenshots, ui-design-review for critique and polish) is only worth its extra turns if it clearly improves the result. Run the brief of scenario 1 or 3 in three conditions, in separate empty folders:

| Condition | Setup |
|---|---|
| A | web-creator only, no design companions, no browser tool |
| B | web-creator plus `frontend-design` |
| C | web-creator plus `frontend-design`, Playwright, `ui-design-review`, and `modern-web-guidance`, with the first-page visual loop |

Take the final screenshots at 360 and 1280 px, remove anything that reveals the condition, shuffle them, and have someone who did not run them score each set with the visual rubric in `rubric.md`. Record time, turns, and interventions per condition too. Keep the full combination as the default only if C beats A and B by a clear margin; if it does not, shorten the loop rather than keep the cost.
