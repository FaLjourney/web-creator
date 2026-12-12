---
name: site-review
description: Pre-release check that runs audit-frontend and audit-backend at the same time, merges their findings into one list from most to least severe, then fixes Critical and Important findings after the user agrees, or inside an approved autonomous-preview contract with a bounded repair loop. Use before deploy, after big changes, or when the user asks to check the quality of the whole site. Not for checking only one side (use audit-frontend or audit-backend) or for going live (use deploy).
---

# Pre-release review

This skill is the Review stage of the `new-site` workflow. The checks are done by two audits:

| Audit | Covers | When it runs |
|---|---|---|
| `web-creator:audit-frontend` | Accessibility, performance, SEO, responsive layout, content, design system and design source, browser security, 3D elements | Always |
| `web-creator:audit-backend` | Sign-in and sessions, permissions and database access rules, input validation, secrets, payments and webhooks, data integrity and migrations, errors and logs, rate limits | Always. Runs in a light version for static sites |

If the user only wants to check one side, point them to the matching audit skill instead of this one.

## 1. Run both audits at the same time

Read `docs/site-brief.md` and `docs/stack.md`, then run `audit-frontend` and `audit-backend` for the whole site with both agents working at the same time:

1. Load `web-creator:audit-frontend` and `web-creator:audit-backend` with the Skill tool, so their full steps are in front of you, then do steps 1 and 2 (context and automated checks) of `audit-frontend`, then of `audit-backend`, in the main session. Automated checks are not run at the same time because they can clash, for example two builds at once.
2. Launch `web-creator:frontend-auditor` and `web-creator:backend-auditor` in **one message** with two agent calls. If they are called in separate messages, they run one after the other. Give each one the project path, the scope, and its automated check results.
3. When both are done, do steps 4 and 5 (checklist and report) of each audit. The result is two reports in `docs/audit/`.

Both agents always run anyway, so running them at the same time does not use extra quota. The full rules for parallel work are in `${CLAUDE_PLUGIN_ROOT}/references/parallel.md`.

## 2. Merge

Make one combined list from both reports: remove duplicate findings, then order them **Critical**, **Important**, and **Suggestion**. Show it to the user in simple language: the count per category, then each Critical and Important finding in one sentence about its impact.

## 3. Fix

1. Ask the user for approval to fix every Critical and Important finding, unless the user has already said to keep going. The user may exclude specific findings. In an `autonomous-preview` run, the approved contract is that approval: write the merged list in `docs/run-log.md` and fix inside the contract with the repair loop in `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`.
2. Fix them one at a time. For back-end findings, add a test that proves the hole is closed (for example an access-denied test).
3. Re-run the checks that failed and the parts of the audits related to the fix. After fixes that change the look or accessibility, run Lighthouse again and take new screenshots at 360, 768, and 1280 px, and test the keyboard path and mobile menu with the browser tool when one is available; scores and screenshots from before the fixes are not evidence for the fixed site.
4. In the report, separate fixes that were proven (with the command, score, test, or screenshot) from fixes that were only made in code and still need a check. A fix that only holds on one host (for example a site URL that falls back correctly only on Vercel) is reported with that limit.
5. Before a release at depth `standard` or `full`, also run what the project has set up: the visual regression tests (a failure is shown to the user with the expected and actual images before any baseline is updated, `${CLAUDE_PLUGIN_ROOT}/references/visual-regression.md`); and at depth `full`, the recovery drill for any risky migration in this release (`${CLAUDE_PLUGIN_ROOT}/references/recovery.md`) and, before a launch or an expected traffic spike, a light load test against a preview with the user's approval (`${CLAUDE_PLUGIN_ROOT}/references/load-testing.md`). Record each result as evidence or as "not run" with the reason.
6. Bound the loop. A failing check is fixed and re-run at most the contract's repair loop limit (3 rounds when there is no contract); a problem that three fixes did not solve, or a Critical finding that cannot be fixed inside the brief and contract, stops the loop. Report it with the before and after evidence, and do not tick Review. Never delete or skip a test, lower an accessibility or security standard, or move a finding to Suggestion to end the loop.
7. If a key has leaked, fixing the code is not enough. Ask the user to rotate that key in the provider's dashboard; never ask for the new key to be typed into the chat.

## 4. Close

- Tick **Review** in the Progress section of the brief only when no Critical findings remain.
- Content gate: when `docs/content-assets.md` exists, run `node "${CLAUDE_PLUGIN_ROOT}/scripts/validate-content-assets.mjs" --production`. Pass: no ERROR, except a visible placeholder or a `missing` item that the user decided to publish, with that decision recorded in `docs/decisions.md`. A claim without a source, an asset without a license or permission, and stock material used as proof have no such exception: the fix is to remove or replace them, and they are not a risk the user can accept in the Assumptions section. See "Placeholders and the production gate" in `${CLAUDE_PLUGIN_ROOT}/references/content-and-assets.md`.
- If the user decides to release with Critical findings anyway, do not tick Review. Record those findings in the Assumptions section of the brief as a risk the user accepted, with the date, and add an entry to `docs/decisions.md`.
- When Node.js is available, run `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-project.mjs"` after ticking Review. Pass: no ERROR. Leftover `TODO(content)` markers show as warnings; list them for the user.
- Report to the user what was fixed, the remaining Suggestion findings and their impact, the `TODO(shortcut)` items still present with the condition under which each should be upgraded, and where both reports are.

## Gotchas

Each item is symptom, then cause, then fix.

- **The two auditors ran one after the other** → they were launched in separate messages. → Launch both agents in one message.
- **The same problem appears twice in the merged list** → both audits found it from different sides. → Merge findings with the same location or cause into one.
- **A fix breaks something else** → checks were not re-run after the fix. → Run build, lint, and test after each fix, plus the audit part related to it.
- **Review is ticked while a testimonial has no permission** → the content gate was read as a warning. → Run the validator with `--production` before ticking; remove the testimonial or get the permission recorded.
- **The fix list never ends** → Suggestion findings were mixed in. → Fix the Critical and Important findings the user approved, and list the rest.
- **An autonomous run fixes the same Lighthouse failure again and again** → the repair loop had no limit. → Stop after the contract's limit or three failed fixes of the same problem, and report it as a remaining issue with the evidence.
