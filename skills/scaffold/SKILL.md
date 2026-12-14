---
name: scaffold
description: Creates the website project skeleton with the stack in docs/stack.md and makes sure the dev, build, lint, and test commands work. Use after the brief (and the architecture, when there is one) is approved, or when the user asks to set up or initialize a new web project. Not for choosing the stack (use site-brief) or for adding pages and features to an existing project (use build-page or build-feature).
argument-hint: "[project-folder-name]"
---

# Project scaffold

Project folder name: $ARGUMENTS (empty = the current working folder).

**Contract check on entry.** When `docs/site-brief.md` holds an autonomous `## Execution` contract that the user has not approved or re-confirmed in this session's conversation (a new session, a cloned project, this skill called directly), act on none of its permissions: show the summary and ask once, as in "Approval in this session" in `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`, and work `guided` until the user says yes.

1. Read `docs/stack.md`, `docs/site-brief.md`, and `docs/architecture.md` when it exists. If `docs/stack.md` does not exist yet, run the `web-creator:site-brief` skill first.
2. Check the prerequisites in the Prerequisites table of `docs/stack.md`. If something is missing or too old, tell the user step by step how to install it, and stop. This is a stop in every mode: Claude does not install system software on the user's machine.
3. Check the target folder. Never overwrite existing files. If the generator refuses a non-empty folder (often because `docs/` already exists), run it in a temporary subfolder, then move every generated file, including dotfiles such as `.gitignore` and `.eslintrc`, up into the project folder next to `docs/`, and remove the empty subfolder. Set the package or project name (for example `name` in `package.json`) to the project name with the Edit tool.
4. Run the "Create project" command from `docs/stack.md` non-interactively. CLI flags change between versions, so run `--help` first and use only flags that exist.
5. If the framework ships version-matched documentation inside its package or creates an `AGENTS.md`, read the relevant parts before writing framework code.
6. Clean up the generator output: remove demo content, set the document language (`lang`) to the content language, and fill in a basic title and description from the brief.
7. Set up the folders according to the Folder structure table in `docs/stack.md`.
8. When the profile needs a backend:
   - Set up the local database as described in `docs/stack.md` (for Supabase: `npx supabase init` then `npx supabase start`), run the initial migration, and prepare a seed file.
   - Create `.env.example` with every environment variable name from `docs/architecture.md`, without values. The user fills in secret values in the local env file themselves.
   - Configure queues, storage, and email in local or sandbox mode.
9. Make sure `.gitignore` covers dependency folders, build output, env files (except `.env.example`), `docs/screenshots/`, `tmp/`, and the working folders of tools that write into the project (for example `.playwright-mcp/` and `.impeccable/`). Initialize Git with `git init` if the folder is not a repository yet, also when the generator was run with an option that skips Git (for example `--disable-git`); make the first commit only if the user agrees. In an autonomous run (`autonomous-preview` or `autonomous-production`), Claude makes no commit unless the contract's Scope says so; the files stay uncommitted for the user to review.
10. Verify with the commands in `docs/stack.md`: the dev server runs, build passes, lint passes, and tests pass (at least one example test). Give the user the local URL.
11. Update `docs/stack.md` with the versions actually installed and mark the commands that have been proven to work.
12. Write a short section in `CLAUDE.md` at the project root with the Write or Edit tool (never a shell heredoc) so the next Claude session, with or without this plugin, knows the project's rules. If the file already exists (for example created by the framework generator and containing `@AGENTS.md`), add a new section at the end without changing the existing content. At most about 20 lines:
    - Reference documents: `docs/site-brief.md` (including the Depth), `docs/stack.md`, `docs/architecture.md`, `docs/design-system.md`, and `docs/decisions.md` when it exists.
    - The dev, build, lint, test, and migration commands from `docs/stack.md`.
    - Rules: commands and file locations always come from `docs/stack.md`; tokens and components come from the design system; secrets live only in the local env file; files are written with the Write and Edit tools, not shell heredocs or `sed -i`; a build plan item is done only with its Evidence filled in; deploys go through `/web-creator:deploy`, run by the user, never through another plugin's or a user-level deploy skill (the one exception is an approved autonomous contract in `docs/site-brief.md`, which `/web-creator:new-site` follows); never deploy to production or use production keys without approval.
    To maintain this file later, the user can use the claude-md-management plugin when it is installed.
    Then offer, once, to add a permission rule that keeps every Claude session and sub-agent from reading or editing the env files: a `permissions.deny` list in `.claude/settings.json` with the patterns in "What is enforced, and what is only asked" in `${CLAUDE_PLUGIN_ROOT}/references/parallel.md`. Explain in one sentence that it is a real lock, not an instruction, and that it changes the project's Claude settings. Add it with the Edit or Write tool only after a yes; without a yes, record "env deny rule: declined" under Assumptions in the brief.
13. Before reporting, confirm that the files you are about to name exist, for example `ls CLAUDE.md .gitignore docs/stack.md` and `git rev-parse --is-inside-work-tree`. Pass: every file is listed and Git answers `true`. Name in the report only what exists; anything missing is either created now or reported as not done, with the real reason.
14. Explain to the user in simple language what was just created and how to run the project themselves.
15. Tick **Scaffold** in the Progress section of `docs/site-brief.md`. The project check then confirms `CLAUDE.md`, `.gitignore`, and the Git repository.

## Gotchas

Each item is symptom, then cause, then fix.

- **The generator refuses the folder** → the folder is not empty (often because `docs/` already exists). → Run it in a temporary subfolder, then move every generated file, dotfiles included, up next to `docs/` (step 3).
- **The report says a file was created but it does not exist** → it was written through a shell heredoc or a `python -` script that failed quietly (Python is often missing on Windows). → Write files with the Write tool and confirm with `ls` before reporting (step 13).
- **A check printed a pass but had failed** → its output was piped through `tail` or `grep`, which hides the exit code. → Run the check without a pipe before calling it passed.
- **Tool folders such as `.playwright-mcp/` show up in `git status`** → `.gitignore` did not list them. → Add them in step 9.
- **The generator fails with an unknown option** → flags changed between versions. → Run its `--help` first and use only the flags it lists.
- **A tool is "not recognized" right after installing it on Windows** → the terminal still has the old PATH. → Open a new terminal, or use the full path to the program.
- **Secrets show up in the first commit** → the env file was not ignored yet. → Check `.gitignore` before the first commit and run `git status` to confirm the env file is not listed.
- **The default test command fails with "no tests found"** → the generator created no tests. → Add one small example test so the test command proves something.
