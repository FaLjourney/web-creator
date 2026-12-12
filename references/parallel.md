# Parallel work with sub-agents

Some work can be done at the same time by sub-agents to finish faster: building several pages or features that do not depend on each other, running the two audits, and early research. This material is used by `new-site`, `build-page`, `build-feature`, `site-review`, and `architecture`.

Sub-agents do not inherit the conversation with the user. They only know the delegation prompt and the project files, so the prompt must be complete.

## Cost and approval

Each sub-agent reads its own context, so parallel work uses more quota than sequential work, even though it finishes sooner. Before the first parallel work in a project, explain this to the user in one sentence and ask for approval. If the user declines, work sequentially. The approval holds for the rest of the project until the user changes it; record it in the Assumptions section of the brief. In an `autonomous-preview` run, the contract's `Parallel work` line is this approval (`autonomous-execution.md`); when it is missing or `not allowed`, work sequentially.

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
5. Features involving money, personal data, or authentication still need the user to approve their plan (see `build-feature`; in an `autonomous-preview` run the plan is recorded in the run log under the rules of "Depth full" in `autonomous-execution.md`). The main session writes the plan and gets approval before the batch, then includes it in the delegation prompt.
6. Before the batch starts, make sure build and lint pass and earlier changes are safe (committed, if the user has agreed to use commits), so it is easy to go back if something goes wrong.

Sub-agents work in the same project folder, not in separate worktrees. A worktree branches from the main branch, so uncommitted changes (for example a freshly built design system) would not be visible, and merging back adds steps that confuse beginners. Separation is kept through the file lists.

## Launching

Launch every sub-agent of a batch in **one message** with several agent calls. If they are launched one by one in separate messages, they run one after the other. Use the `web-creator:page-builder` agent for page items and `web-creator:feature-builder` for feature items. Every delegation prompt contains:

- The item to build and its entry in the brief or `docs/architecture.md`.
- The list of files it may create or change.
- The components and migrations the main session has prepared for this item, and the plan the user approved when there is one.
- Completion criteria: the lint, type check, and test commands for the item from `docs/stack.md`, and whether tests that use the local database are safe to run.
- A request for a report in the format given in the agent file.

## Rules for sub-agents

- Change only the files on their list. Needs outside it are written in the report, not done.
- Do not install packages, do not run a full build, a dev server, a browser, or migrations, and do not run git commands that change anything. All of these can clash between sub-agents.
- Tests that use the same local database can interfere with each other when run at the same time. Unless the stack's tests are isolated (for example each test inside a transaction that is rolled back), sub-agents only write such tests and the main session runs them.
- Do not change `docs/` and do not tick Progress.
- Cannot ask the user. Unclear points are decided from the project documents and recorded as assumptions; unclear points involving money, permissions, or personal data stop the work and are reported.

## After the batch

1. Check every sub-agent's changes through the diff (for example `git status` and `git diff`), not only their reports. Files outside the list that changed are reverted or checked again.
2. Handle the reported shared needs (components, dependencies, environment variables, seeders) in the main session.
3. Run build, lint, type check, and the full test suite. When a browser tool is available, open every new page and flow at mobile and desktop widths, as in "After the page is done" in `build-page` and step 4 of `build-feature`.
4. For features that touch sign-in, permissions, money, or personal data, run `audit-backend` scoped to that feature.
5. Update the item statuses and Evidence columns in the build plan from the checks the main session ran (not from the sub-agents' reports), record new components in `docs/design-system.md`, then report to the user: what is done, what was skipped, and the problems found while merging.

If one sub-agent fails, the other items in the batch are still used. The failed item is redone sequentially by the main session, not simply launched again.

## Read-only work

Work that only reads does not need file lists:

- The two audits in `site-review`: `frontend-auditor` and `backend-auditor` are launched at the same time. Both agents always run anyway, so running them together uses no extra quota and needs no approval.
- Early research in `architecture`: exploring several parts of existing code, or reading the official documentation of several integrations (for example payment, shipping, and email providers), one sub-agent per topic, each returning a summary with its sources. Use the built-in Explore agent for code and the general-purpose agent for documentation. This adds sub-agents that would not exist when working sequentially, so it uses the quota approval above.
