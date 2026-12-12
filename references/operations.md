# Operations after release

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

Used by the `operate` skill. A website keeps working after deploy only when someone notices it is down, its data can be restored, its dependencies stay patched, and its results are measured. This file holds the defaults per depth, the `docs/operations.md` template, the tools per job, the scheduled checks, and the incident runbook.

Tools named here are examples. Check each service's current plan limits and terms before the user signs up, because free plans and their commercial-use rules change.

## Principles

- **A backup that was never restored is a hope.** Every site with data the Git repository does not hold gets a restore test, into a copy, never into production.
- **Alerts reach a person who will act.** Every monitor names who receives it and through which channel (email, phone app). An alert nobody reads is the same as no monitor.
- **Checks run without anyone remembering.** Scheduled checks live in the project's own repository or services (a GitHub Actions schedule, Dependabot, the uptime service). `docs/operations.md` records what ran, when, and what is due next, and the project check warns about overdue rows.
- **The plugin owns nothing that runs in the background.** No plugin hooks, no plugin MCP, no global hooks. Schedules are files in the user's project that the user approved, and they can be read and removed like any other file.
- **Production stays the user's.** Rollbacks, restores, key rotation, and plan changes on a live site happen only after the user's approval, and the user signs in to every service themselves.

## Defaults by depth

Dates in `docs/operations.md` are `YYYY-MM-DD` so the project check can read them.

| Job | `quick` | `standard` | `full` |
|---|---|---|---|
| Uptime monitor | Home page, every 5 minutes | Home page and the most important page | Home page plus a health endpoint that touches the database |
| Error tracking | None (no server code) | Browser errors when the site has interactive features or a CMS | Server and browser errors, alerts on new error types |
| Backups | The Git repository is the backup; check it is pushed | Git, plus a content export when a CMS or form service holds content outside Git | Automatic daily database backups plus file storage copies |
| Restore test | None | Content export opened once after setup | Every month, and after any change to the backup setup |
| Dependency updates | Dependabot weekly, when the project has a package file | Dependabot weekly | Dependabot weekly, security updates reviewed within a week |
| Secret check | Monthly | Monthly | On every push where the host offers it, plus monthly |
| Accessibility and performance | Monthly scheduled Lighthouse run | Monthly scheduled Lighthouse run | Weekly scheduled Lighthouse run |
| Full audits (`audit-frontend`, `audit-backend`) | Twice a year | Every quarter | Every quarter, and before big releases |
| Analytics report | Monthly, when the brief has a measure of success | Monthly | Monthly |
| Cost review | Every quarter | Every quarter | Monthly |
| Domain and certificate | Renewal date recorded, reminder 30 days before | Same | Same |
| Privacy review | When the site starts collecting new data | Yearly | Yearly, and when data, processors, or laws change |
| Incident runbook | Three lines: who to call, how to roll back, where the backup is | Short runbook | Full runbook with roles |
| Payment reconciliation (sites that take payments) | None | Weekly, by hand from the provider's transaction report | Daily job against the provider (`integrations/reconciliation.md`), report reviewed weekly |
| Light load test | None | None | Before a launch, a campaign, or an expected spike (`load-testing.md`), against a preview |
| Content and license review | Prices, hours, and contact details checked twice a year | Every quarter: claims and assets whose `review_by` date has passed, licenses that end, and permissions that were withdrawn (`content-claims.md`, `asset-registry.md`) | Monthly, and before a campaign that repeats claims |

A user may choose a lighter schedule; record it in `docs/decisions.md` with the reason, the same as any accepted risk.

## docs/operations.md template

Headings stay in English so the project check and the skills can find them; the text under them is in the user's language.

~~~markdown
# Operations: <site name>

## Overview
- Production URL:
- Depth:
- Hosting and services (who owns each account):
- Alerts go to (name and channel):

## Schedule
| Check | Every | How | Last done | Next due | Result and evidence |
|---|---|---|---|---|---|
| Uptime monitor | continuous | <service>, home page every 5 minutes, alert to <person> | YYYY-MM-DD | YYYY-MM-DD | test alert received on YYYY-MM-DD |
| Restore test | month | <restore into a copy> | never | YYYY-MM-DD | |
| Dependency updates | week | Dependabot pull requests, reviewed by <person> | | | |
| Secret check | month | check-project.mjs and the host's secret scanning | | | |
| Lighthouse | month | scheduled workflow, production URL | | | |
| Full audits | quarter | audit-frontend and audit-backend | | | |
| Analytics report | month | <analytics tool>, see Reports | | | |
| Cost review | quarter | usage pages of every paid service | | | |
| Domain renewal | year | <registrar>, auto-renew <on/off> | | YYYY-MM-DD | |
| Payment reconciliation | week | daily job report, or the provider's transaction report by hand | | | |
| Content and license review | quarter | validate-content-assets.mjs, and the review_by dates in docs/content-assets.md | | | |

## Backups and restore
- What is backed up, where, how often, and for how long:
- What is not in the backup (for example files in storage buckets):
- Restore steps:
- Last restore test (date, target copy, time taken, what was compared):

## Scheduled automation
- Files: `.github/workflows/scheduled-checks.yml`, `.github/dependabot.yml`
- When they run (UTC) and who receives failure emails:

## Incident runbook
1. Confirm:
2. Tell:
3. Roll back:
4. Fix:
5. Record:

## Costs
| Service | Plan | Estimated monthly cost | Renews on | Limit to watch |
|---|---|---|---|---|

## Reports
| Month | Visitors | Main CTA events | CTA rate | Target | Note |
|---|---|---|---|---|---|

## Findings
| Date | From check | Finding | Severity | Status |
|---|---|---|---|---|
~~~

Rows of the Schedule table whose **Next due** date has passed are reported as WARN by `check-project.mjs`. Write `continuous` or leave the date empty for checks that do not come due.

## Tools by job

### Uptime

An outside service requests the URL every few minutes and alerts when it fails. Examples: UptimeRobot (its help page, dated September 2026, says the free plan may be used for commercial and business sites), Better Stack, or the host's own monitoring. For `full` depth, add a health endpoint (for example `/api/health`) that runs one cheap database query and returns `200` or `503`, with no data in the response. After setup, pause the site's monitor target or point a test monitor at a URL that returns 404 once, so the owner sees a real alert arrive.

### Error tracking

Examples: Sentry (has a free developer plan), the host's runtime logs (Vercel, Netlify, Cloudflare), or the framework's own logging with a notification channel (Laravel, Django). Rules: strip personal data from error context (emails, phone numbers, tokens, full request bodies), keep source maps private, and set an alert on new error types rather than on every event.

### Backups

| Where the data lives | What to do |
|---|---|
| Content in the Git repository (static HTML, Astro, Markdown, data files) | The pushed repository is the backup. Check that the default branch on the Git host matches the live site. |
| Supabase, Free plan | No automatic backups. Supabase recommends regular exports with the CLI; the user runs these (the CLI asks for the database password, which is never typed into the chat): `npx supabase db dump --remote -f backups/roles.sql --role-only`, `npx supabase db dump --remote -f backups/schema.sql`, `npx supabase db dump --remote -f backups/data.sql --data-only --use-copy`. Free projects are also paused after 7 days of low activity. |
| Supabase, Pro and higher | Daily backups (Pro keeps 7 days, Team 14, Enterprise up to 30), and point-in-time recovery as a paid add-on. Restoring replaces the current database, so a restore test goes to a new project (the "Restore to a new project" path in the Supabase backup docs). |
| Supabase Storage files | Not in the database backups. Copy buckets that hold files the business cannot recreate, or keep originals elsewhere. |
| A database on a VPS or PaaS (Laravel, Django, Rust service) | The provider's managed backups when available; otherwise a scheduled `pg_dump` or `mysqldump` with a copy kept off the server. |
| A CMS or form service | Its export function, on the schedule in the table above. |

Backup files hold personal data. They go to a folder listed in `.gitignore` (for example `backups/`), are never committed, and are kept encrypted or in an access-controlled place the user owns.

**Restore test:** restore the latest backup into a separate project or database, never production. Compare row counts of the key tables with production (or with the counts recorded at backup time), open the app against the copy and run one core flow, and record the date, the time the restore took, and what was compared. Remove the copy afterwards only with the user's approval. The commands and the fingerprint query are in drill 2 of `recovery.md`.

### Dependency updates

Dependabot alerts, security updates, and version updates are available on all GitHub plans for public and private repositories. A starting `.github/dependabot.yml` (one block per package manager the stack uses, for example `npm`, `composer`, `pip`, `cargo`):

~~~yaml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
    groups:
      minor-and-patch:
        update-types: ["minor", "patch"]
~~~

Each update pull request is merged only after the build and test commands from `docs/stack.md` pass. Major versions are read first (release notes, breaking changes) and get their own pull request. Without GitHub, run the stack's outdated and audit commands (for example `npm outdated` and `npm audit --omit=dev`) in each `operate run`.

### Secret check

GitHub secret scanning and push protection are free for public repositories. Private repositories need GitHub Secret Protection, which is sold for GitHub Team and Enterprise Cloud accounts. Every `operate run` also runs `node "<plugin>/scripts/check-project.mjs"`, which searches the project files for common key patterns. A found key is rotated at the provider first, then removed from the code; removing it from Git history alone does not make it safe.

### Scheduled checks in GitHub Actions

A workflow in the project runs the checks that need no Claude: the dependency audit and Lighthouse on the production URL. The deep audits stay in `operate run`, because they need judgment.

~~~yaml
# .github/workflows/scheduled-checks.yml
name: Scheduled checks
on:
  schedule:
    - cron: "23 1 * * 1"   # Mondays 01:23 UTC; avoid minute 0, which is the busiest
  workflow_dispatch:
permissions:
  contents: read
jobs:
  checks:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
      - run: npm ci
      - name: Dependency audit (production dependencies)
        run: npm audit --omit=dev --audit-level=high
      - name: Lighthouse on the production site
        run: |
          npx -y @lhci/cli@0.17.0 collect --url="$SITE_URL" --numberOfRuns=3
          npx -y @lhci/cli@0.17.0 assert
        env:
          SITE_URL: https://example.com/
~~~

With a `lighthouserc.json` next to it that holds only the assertions:

~~~json
{
  "ci": {
    "assert": {
      "assertions": {
        "categories:accessibility": ["error", { "minScore": 0.9 }],
        "categories:performance": ["warn", { "minScore": 0.8 }],
        "categories:seo": ["warn", { "minScore": 0.9 }]
      }
    }
  }
}
~~~

Adapt the install and audit commands to the stack (`composer audit`, `pip-audit`, `cargo audit`); a static HTML site without a package file keeps only the Lighthouse step. No upload target is configured, so reports are not published anywhere. Facts that shape this workflow:

- In a public repository, GitHub disables scheduled workflows after 60 days without repository activity. A quiet site can reach that; each `operate run` checks that the workflow is still enabled, and when it is not, the user re-enables it in the Actions tab and it is noted in `docs/operations.md`.
- Failure emails for a scheduled workflow go to the person who created the workflow, or who last changed its cron line, or who re-enabled it. Make sure that is the person who will act.
- Cron times are UTC, and runs can start late when GitHub is busy.

Without GitHub, the same checks run in each `operate run`, and the dates in the Schedule table are the reminder.

### Analytics report

Follows `<plugin>/references/integrations/analytics.md`: one row per month in the Reports table, compared with the measure of success in the brief.

### Cost review

For every paid service, record the plan, the renewal date, and the usage limit that would raise the bill or stop the service (for example bandwidth, database size, emails per day, function time). Free plans have their own limits, such as Supabase pausing idle Free projects. Prices are estimates; the user checks current prices on each service.

### Domain and certificate

The registrar account belongs to the site owner, not to the developer. Auto-renew is on, the renewal date is in the Schedule table, and the contact email on the domain is one the owner reads. HTTPS certificates on modern hosts renew themselves; the uptime monitor catches an expired one.

## Incident runbook

Write it in `docs/operations.md` in the user's language, filled for this site:

1. **Confirm.** Open the site on another network (for example a phone without Wi-Fi), check the uptime monitor, and check the host's status page.
2. **Tell.** Who is told, and where (for example the owner by phone, customers through a banner or social media for long outages).
3. **Roll back.** The host's previous deployment (for example Vercel's instant rollback, Netlify's publish of an earlier deploy, Cloudflare Pages' rollback), run or approved by the user. Database changes roll back with the migration plan from `docs/architecture.md`, or by restoring a backup into a copy first.
4. **Fix.** Find the root cause, then fix through `build-feature` or `build-page` with tests, and deploy through `/web-creator:deploy`.
5. **Record.** One row in Findings: what happened, the cause, the fix, and what prevents it next time.

A leak of personal data has legal deadlines (for example 3 × 24 hours in Indonesia and 72 hours to the authority under the GDPR). Follow "Data breach" in `<plugin>/references/privacy.md` and involve a legal adviser.

## Version notes

Last checked: 2026-12-11. Facts above come from these sources on that date; none of the commands was run against a live project by the plugin.

- Supabase backups docs: Pro 7 days, Team 14 days, Enterprise up to 30 days of daily backups; PITR is an add-on for Pro and higher; backups do not include Storage API objects; Free projects are advised to export with `supabase db dump`.
- Supabase project pausing docs: Free projects paused after low activity over 7 days, resumable from the dashboard for up to a year.
- Supabase CLI 3.6.0 (`npx supabase db dump --help`): `--remote` targets the linked project; `--linked` is deprecated. `--role-only`, `--data-only`, `--use-copy`, and `-f` exist.
- GitHub docs: scheduled workflows in public repositories are disabled after 60 days without activity; notifications go to the workflow's creator or the last person to change the cron line or re-enable it; Dependabot alerts and updates are on all plans; secret scanning and push protection are free for public repositories, and private ones need GitHub Secret Protection (Team or Enterprise Cloud).
- UptimeRobot help center, September 2026: the free plan may be used for commercial and business sites.
- `@lhci/cli` 0.17.0 on npm; `lhci collect --url` and `lhci assert` with `categories:<id>` assertions from the Lighthouse CI configuration docs.
- `actions/checkout@v7` and `actions/setup-node@v7` are the versions this plugin's own CI runs on.
