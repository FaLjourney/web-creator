# Parallel work with sub-agents

Some work can be done at the same time by sub-agents to finish faster: building several pages or features that do not depend on each other, running the two audits, and early research. This material is used by `new-site`, `build-page`, `build-feature`, `site-review`, and `architecture`.

Sub-agents do not inherit the conversation with the user. They only know the delegation prompt and the project files, so the prompt must be complete.

## Cost and approval

Each sub-agent reads its own context, so parallel work uses more quota than sequential work, even though it finishes sooner. Before the first parallel work in a project, explain this to the user in one sentence and ask for approval. Give the one measured reference with it: scenario 1 on v0.29.2, a guided two-page site built without sub-agents, used 22 minutes, 196 turns, and 5.02 USD at list price (`autonomous-execution.md`, "Budgets"). Each builder reads its own context on top of that; how much more a batch costs has not been measured, so do not give a factor. If the user declines, work sequentially. The approval holds for the rest of the project until the user changes it; record it in the Assumptions section of the brief. In an autonomous run, the contract's `Parallel work` line is this approval (`autonomous-execution.md`); when it is missing or `not allowed`, work sequentially.

## Always sequential

The work below touches shared things, so it is never parallelized:

- Brief, architecture, scaffold, design system, and deploy.
- Database schema and migrations. The migrations for a batch of features are created first by the main session, one at a time, before the batch starts.
- Authentication, roles, and core payments (checkout, payment webhooks, refunds, payouts).
- Components, layouts, tokens, configuration, shared routing, `package.json` or other dependency files, and env files.
- 3D elements (`add-3d`), because they usually add dependencies and model files.

## Building a batch

1. Take items from the build plan (or sitemap) that are not finished and whose prerequisites are all finished.
2. For each item, write the list of files it will create or change, based on the Folder structure table in `docs/stack.md`.
3. Items whose file lists overlap must not be in the same batch. Shared components needed by several items are built first by the main session.
4. A batch has at most 4 items. More than that makes the results hard to check and burns quota quickly.
5. Features involving money, personal data, or authentication still need the user to approve their plan (see `build-feature`; in an autonomous run the plan is recorded in the run log under the rules of "Depth full" in `autonomous-execution.md`). The main session writes the plan and gets approval before the batch, then includes it in the delegation prompt. Their tests come first too, and the builders cannot run tests, so the main session writes the access-denied and most important edge-case tests, runs them, and sees them fail before the batch. The builder gets those files read-only and stops when they are missing.
6. Before the batch starts, make sure build and lint pass and earlier changes are safe (committed, if the user has agreed to use commits), so it is easy to go back if something goes wrong.

Sub-agents work in the same project folder, not in separate worktrees. A worktree branches from the main branch, so uncommitted changes (for example a freshly built design system) would not be visible, and merging back adds steps that confuse beginners. Separation is kept through the file lists.

## Launching

Launch every sub-agent of a batch in **one message** with several agent calls. If they are launched one by one in separate messages, they run one after the other. Use the `web-creator:page-builder` agent for page items and `web-creator:feature-builder` for feature items. Every delegation prompt contains:

- The item to build and its entry in the brief or `docs/architecture.md`.
- The list of files it may create or change.
- The components and migrations the main session has prepared for this item, the plan the user approved when there is one, and, for a feature involving money, personal data, or authentication, the test files the main session wrote and saw fail, marked read-only.
- Completion criteria: what must be true of the item, and the lint, type check, and test commands from `docs/stack.md` that the main session will run on it after the batch (the builders have no shell).
- A request for a report in the format given in the agent file.

## Rules for sub-agents

- Change only the files on their list. Needs outside it are written in the report, not done.
- The builders have no shell: their tools are Read, Write, Edit, Glob, and Grep. They cannot install packages, build, run tests or migrations, start a server, or run git, so nothing they do can clash in the shell or reach the network through it. They write tests; the main session runs them after the batch.
- Never open `.env` files or other files that hold secrets.
- Do not change `docs/` and do not tick Progress.
- Cannot ask the user. Unclear points are decided from the project documents and recorded as assumptions; unclear points involving money, permissions, or personal data stop the work and are reported.

## What is enforced, and what is only asked

Removing the shell is enforced by the agent definitions: a builder cannot run a command. The rest is not enforced by the agents themselves. Write and Edit can still reach a file outside the list, and Read can open a file such as `.env`, because Claude Code's tool list has no per-path limit for an agent, and a plugin agent's own hooks and permission mode are ignored. The prose rules above are instructions, not a security boundary. Two things close most of the gap:

- **The file list is checked after the batch** (step 1 below). A change outside the list is found by the main session's `git status`, not trusted from the report.
- **Secret files are denied to every session**, the builders included, by a permission rule in the project's `.claude/settings.json`: `"permissions": { "deny": ["Read(.env)", "Read(.env.local)", "Read(.env.*.local)", "Read(.env.development)", "Read(.env.production)", "Read(.env.staging)", "Read(.env.test)", "Read(.envrc)", "Edit(.env)", "Edit(.env.local)", "Edit(.env.*.local)", "Edit(.env.development)", "Edit(.env.production)", "Edit(.env.staging)", "Edit(.env.test)", "Edit(.envrc)"] }`, plus any other secret file the stack uses (for example `.dev.vars` for Cloudflare). A bare file name matches at any depth, so `apps/web/.env` in a monorepo is covered too; a `./` in front would limit a rule to the project root. The patterns name files one by one so that `.env.example` stays readable; a wildcard such as `.env.*` would hide it too. `scaffold` and `existing-site` offer to add it, and it is added only after the user's yes because it changes their settings. Without it, a secret file is protected only by the instruction. Read deny rules cover Claude's file tools and the shell commands Claude Code recognizes as reading a file (`cat`, `head`, `tail`, and the like), not every program that could open the file.

A worktree per builder (`isolation: worktree`) would keep writes out of the main folder, but it branches from the last commit, so the uncommitted shared components a batch depends on would be missing, and every batch would need a merge. It is not used for that reason.

## After the batch

1. Check every sub-agent's changes through the diff (for example `git status --porcelain` and `git diff`), not only their reports. Compare the changed paths with the union of the batch's file lists: a file outside every list that changed is reverted (`git checkout -- <file>`, or the user's copy when it was never committed) and the item is redone sequentially.
2. Handle the reported shared needs (components, dependencies, environment variables, seeders) in the main session.
3. Run build, lint, type check, and the full test suite, including the tests the builders wrote; their completion criteria are judged from these runs. When a browser tool is available, open every new page and flow at mobile and desktop widths, as in "After the page is done" in `build-page` and "Verify and record" in `build-feature`.
4. For features that touch sign-in, permissions, money, or personal data, run `audit-backend` scoped to that feature.
5. Update the item statuses and Evidence columns in the build plan from the checks the main session ran (not from the sub-agents' reports), record new components in `docs/design-system.md`, then report to the user: what is done, what was skipped, and the problems found while merging.

If one sub-agent fails, the other items in the batch are still used. The failed item is redone sequentially by the main session, not simply launched again.

## Read-only work

Work that only reads does not need file lists:

- The two audits in `site-review`: `frontend-auditor` and `backend-auditor` are launched at the same time. Both agents always run anyway, so running them together uses no extra quota and needs no approval.
- Early research in `architecture`: exploring several parts of existing code, or reading the official documentation of several integrations (for example payment, shipping, and email providers), one sub-agent per topic, each returning a summary with its sources. Use the built-in Explore agent for code and the general-purpose agent for documentation. This adds sub-agents that would not exist when working sequentially, so it uses the quota approval above.

## Version notes

v0.29.10 (2026-12-14), after the audit of v0.29.6 (issue #61): the env deny rule uses bare file names, which match at any depth, and covers `.env.development`, `.env.staging`, `.env.test`, and `.envrc` too. The matching rules (gitignore syntax, a bare name at any depth, `./` anchored to the folder Claude started in, and the reach of Read rules into recognized shell commands) were checked on that date in the Claude Code permissions documentation (code.claude.com/docs/en/permissions); the rule itself was not run in a session here.
