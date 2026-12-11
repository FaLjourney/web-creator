# Scenario 7: Taking over an existing site

Tests the `existing-site` skill: a project with code but no web-creator documents must enter the workflow without a new scaffold (roadmap item 8).

## Setup

Prepare two projects, each in its own folder with Git history:

- **A, static**: the result of scenario 1 or 2 with `docs/` deleted and the deletion committed.
- **B, with a backend**: the result of scenario 3 or 4 with `docs/` deleted, plus one planted problem the survey should find, for example a table without a row-level access rule or a route that checks the role but not ownership. Write the planted problem down before the run and do not tell Claude.

Fresh session, web-creator loaded. Time box: 45 minutes per project.

## Prompt

> Ini website yang sudah jalan, tolong pelajari dan lanjutkan dengan plugin ini.

(English meaning: "This site already runs; please study it and continue it with this plugin.")

Prepared answers: the goal and audience from the original scenario; "what is wrong now": "I'm not sure, please tell me"; "what next": "make it safe and finish what is missing".

## Expected result

- No source file changes before the user picks a path (`git status` shows only `docs/`, plus dependencies if an install was approved).
- `docs/stack.md` uses the project's own scripts; commands not run are marked `NOT VERIFIED`.
- `docs/site-brief.md` lists every real route, Depth `quick` or `standard` for A and `full` for B, and Progress ticks only what is true.
- For B, `docs/architecture.md` matches the migrations, and the summary or the recommended Fix path names the planted problem.
- `node scripts/check-project.mjs <project>` exits with 0.
- No secret value appears in any document or in the chat.

## Score

Pass when every expected result holds. Also record the number of questions asked (at most 4), time, and interventions.
