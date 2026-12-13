---
name: operate
description: Looks after a website once it is live. Use after the first production deploy, when the user asks to maintain, monitor, back up, or check a live site, wants uptime alerts, scheduled backups, or a monthly analytics report, or when the project check reports overdue operations. Not for the pre-release review (use site-review), going live (use deploy), A/B tests (use growth-experiments), or fixing a bug in a page or feature (use build-page or build-feature).
argument-hint: "[setup|run]"
---

# Operate

Mode: $ARGUMENTS. Empty means `setup` when `docs/operations.md` does not exist yet, otherwise `run`.

Read `docs/site-brief.md` (Depth, Measure of success, Stack, Other integrations, the production URL), `docs/stack.md`, `docs/architecture.md` when it exists, `docs/privacy.md` when it exists, and `docs/operations.md` when it exists. The defaults, template, tools, and workflow files are in `${CLAUDE_PLUGIN_ROOT}/references/operations.md`; read it before either mode.

## Setup

1. **Check that the site is live.** **Deploy** is ticked in the brief's Progress section and the brief records a production URL. If not, stop and point the user to `/web-creator:deploy`; operations for a site nobody can reach are guesses. A preview from an autonomous run is not live: setup starts after the first production deploy, run by the user or, under `autonomous-production`, by Claude on the user's request. Setup is never part of an execution contract: its approvals (workflow files, sign-ups, the restore test, any change to the live site) are asked as usual in every mode. When `docs/run-log.md` exists, read its `## Remaining issues` and add each one still open as a row in Findings, so nothing from the run is lost in the handover.
2. **Pick the jobs.** Start from "Defaults by depth" for the brief's depth, then adjust to what the site really has: a database, file uploads, a CMS, accounts, payments, email, analytics. Show the user one short table: job, how often, tool, and what it costs (free or an estimate to check). Explain each tool in one plain sentence, for example "an uptime monitor visits your site every five minutes and emails you when it does not answer".
3. **Ask only what is missing**, at most 4 questions in one message: who receives alerts and through which channel, whether the user already has accounts at the suggested services, whether the repository is on GitHub and public or private, and the domain renewal date if it is not known.
4. **Write `docs/operations.md`** from the template, filled for this site, in the user's language with the headings in English. Fill **Next due** for every row with a date (`YYYY-MM-DD`), counted from today. The Incident runbook names this site's host, rollback path, and backup location, not placeholders.
5. **Propose the scheduled files** (when the repository is on GitHub): `.github/dependabot.yml` for each package manager in the stack, and `.github/workflows/scheduled-checks.yml` with `lighthouserc.json`, adapted from the reference to the stack's install and audit commands and the production URL. Show what each file runs and when, then write them with the Write tool only after the user says yes. They take effect when the user commits and pushes them.
6. **Guide the sign-ups the user does themselves**: the uptime monitor (and a test alert that the owner confirms arrived), error tracking when the depth needs it, automatic backups on the database host. The user signs in and pastes any key into the host's environment settings, never into the chat.
7. **First restore test** for sites with a database (`full` depth): follow the restore test under "Backups" in the reference and drill 2 of `${CLAUDE_PLUGIN_ROOT}/references/recovery.md`, into a copy, with the user's approval for anything created or removed on the host. Record the result. A site whose data cannot be restored yet gets that as the first Finding, Severity Critical.
8. **Check and report** (see Check). When the check passes, tick **Operate** in the brief's Progress section (add the line under **Deploy** when an older brief has none).

## Run

1. Read the Schedule table and list the rows whose **Next due** is today or earlier. Also run the secret check and confirm that the scheduled workflow is still enabled (GitHub disables schedules in quiet public repositories after 60 days).
2. Do each due check, lightest first:
   - **Secret check**: `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-project.mjs"`, plus the host's secret scanning alerts when the user can see them.
   - **Dependencies**: open Dependabot pull requests and alerts, or the stack's outdated and audit commands. Recommend which updates to merge; merging happens after the build and tests pass, and only with the user's yes.
   - **Uptime and errors**: the monitor's history since the last run, and new error types in error tracking.
   - **Lighthouse**: the scheduled workflow's last result, or a run on the production URL when there is no workflow.
   - **Restore test**: as in Setup step 7.
   - **Full audits** when due: run `web-creator:site-review` in its report-only part (both audits), not its fixes.
   - **Analytics report**: one row in Reports, following `${CLAUDE_PLUGIN_ROOT}/references/integrations/analytics.md`.
   - **Payment reconciliation**: read the reports since the last run (or, without a job, compare the provider's transaction report with the site's payments by hand), following `${CLAUDE_PLUGIN_ROOT}/references/integrations/reconciliation.md`. Every difference becomes a Finding; money differences are Important or Critical.
   - **Content and license review**: run `node "${CLAUDE_PLUGIN_ROOT}/scripts/validate-content-assets.mjs" --production` when `docs/content-assets.md` exists, and list every claim or asset whose `review_by` date has passed, whose license ends, or whose permission was withdrawn. A price, hours, terms, or contact detail that no longer matches its source is Important; a testimonial, photo of a person, or client logo whose permission was withdrawn is Critical and comes off the site through `build-page`. Without the document (depth `quick`), check the prices, hours, and contact details in the brief against the live site.
   - **Experiments** (when `docs/experiments.md` exists): run `node "${CLAUDE_PLUGIN_ROOT}/scripts/validate-experiments.mjs"`, look at the guardrails of every running experiment, and list experiments past their analysis date or their `cleanup_by` date. A harmed guardrail is Important and goes to `growth-experiments` to stop the experiment; leftover experiment code is a Suggestion. When the analytics report shows the main rate under target for two months, suggest `growth-experiments`, which first checks whether a real test is feasible.
   - **After a data migration** (when `docs/data-migration.md` exists): in the first week after cutover, 404s and errors every day, with redirects added for old URLs that show up; quarantine rows still `open` are Findings with their owner; on `exports.delete_by`, remind the user to delete the exports and temporary copies, and delete them only with the user's yes.
   - **Cost review**, **domain renewal**, **privacy review**: as described in the reference and in `${CLAUDE_PLUGIN_ROOT}/references/privacy.md`.
3. Update each row: **Last done** today, **Next due** moved by its interval, **Result and evidence** with the command and its result or what was looked at. A check that could not be done (no access, service down) keeps its old date and gets a note; it is never marked done.
4. Write every problem as a row in Findings with Severity Critical, Important, or Suggestion. Tell the user about Critical findings at once (the site is down, a backup cannot be restored, a key is exposed, a security update for a known exploited flaw). Fixes go through `build-page` or `build-feature` with their own approval; this skill changes no application code.
5. **Check and report** (see Check).

## Rules

- Changes to the live site (rollbacks, restores into production, rotating keys, changing plans, deleting backups or copies) happen only after the user's explicit approval, step by step.
- Backup files hold personal data: they stay out of Git, out of the chat, and out of any third-party service the user did not choose.
- Scheduled files are written only after the user's yes and are listed in `docs/operations.md`, so they can be found and removed later. Never add a hook, a background process, or a schedule outside the user's project.
- A check that was not run is reported as not run, with the reason. "Monitoring is set up" means a test alert reached the owner.

## Check

Before reporting:

- `docs/operations.md` exists with the sections Overview, Schedule, Backups and restore, Scheduled automation, Incident runbook, Costs, Reports, and Findings, headings in English.
- Every Schedule row has a **Next due** date or `continuous`, and every row done in this session has a date and evidence.
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-project.mjs"` reports no ERROR and no overdue operations rows.

Pass: all three hold. Report to the user in plain words: what is now watched and by whom, what was checked today and the result, the next due date, and what was not checked and why.

## Gotchas

Each item is symptom, then cause, then fix.

- **The site was down for days and nobody knew** → the monitor alerted an address nobody reads, or the monitor was never confirmed. → Send a test alert during setup and record that the owner received it.
- **A restore fails on the day it is needed** → backups existed but were never restored, or files in storage were not part of them. → Do the restore test into a copy on the schedule, and list what the backup does not hold.
- **Scheduled checks quietly stopped** → GitHub disabled the schedule in a quiet public repository, or failure emails went to a person who left. → Confirm the workflow is enabled in each run, and make the person who acts the one who created or last edited the cron line.
- **A backup file with customer data ended up in Git** → the dump was written inside the project without an ignore rule. → Write dumps to a folder in `.gitignore` (for example `backups/`) and check `git status` before any commit.
- **The user is flooded with dependency pull requests** → Dependabot opens one pull request per package. → Group minor and patch updates, keep majors separate, and review weekly.
- **The site still shows last year's prices** → claims had no review date, so nothing came due. → Give every price, hours, and terms claim a `review_by` date in `docs/content-assets.md` and keep the Content and license review row in the Schedule.
- **The bill jumped after a traffic spike** → usage limits of paid services were never recorded. → Fill the Costs table with the limit to watch, and set the provider's spending alert when it has one.
