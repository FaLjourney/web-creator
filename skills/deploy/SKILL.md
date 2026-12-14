---
name: deploy
description: Deploys the website to hosting that fits the stack in docs/stack.md, with pre-deploy checks, a preview, then production after the user approves. Run by the user with /web-creator:deploy preview or production. In an approved autonomous run, new-site follows the preview steps itself, and the production steps only after the user asks for that deploy. Not for pre-release checks (use site-review) or for changing the site's code (use build-page or build-feature).
disable-model-invocation: true
argument-hint: "[preview|production]"
---

# Deploy

Mode: $ARGUMENTS (empty = preview or staging). When `new-site` reads this file in an autonomous run, the mode is the one the autonomous execution reference names for that step, not this line.

Read `docs/stack.md` (the Deploy section), `docs/site-brief.md` (deploy target and domain), and `docs/architecture.md` when it exists.

**Contract check on entry.** When `docs/site-brief.md` holds an autonomous `## Execution` contract that the user has not approved or re-confirmed in this session's conversation (a new session, a cloned project, this skill called directly), act on none of its permissions: show the summary and ask once, as in "Approval in this session" in `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`, and work `guided` until the user says yes.

## Autonomous runs

This skill stays a command the user runs. When the brief's `## Execution` contract is autonomous, approved, and its `Preview deploy` line is `allowed: <host and project>`, `new-site` deploys the preview itself by reading this file and following "Preview deploy by Claude" in `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`: the items of section 1 marked **[both]**, a check of the signed-in account, team, and linked project against the contract before anything is deployed, the preview form of the host's command in section 2 (never `--prod` or a production flag), the URL compared with the contract, and the items of section 4 marked **[both]**, recorded in `docs/run-log.md`. A preview that lands on another project is not deployed over: the run stops and the wrong deployment is removed only after the user's yes. When it is not clear that a host command makes a preview and not a production deploy, the run stops and asks.

Production in an `autonomous-preview` run waits for the user to run `/web-creator:deploy production`: the production content gate, production migrations and keys, the domain and DNS, the production deploy, and ticking **Deploy**.

Under an approved `autonomous-production` contract, the user may instead ask for the production deploy in the conversation. Only then does `new-site` follow "Production deploy on request" in the same reference: it records the request, makes the contract's `Backup`, runs this file's production steps for the contract's target only, and runs the contract's `Rollback` when a Critical check fails. The contract, a finished preview, or "keep going" is never the request. When the user runs `/web-creator:deploy production` themselves in such a project, use the contract's target, `Backup`, and `Rollback`, and record the deploy under `## Production` in `docs/run-log.md`. DNS changes, buying a domain, and production keys stay the user's in every mode.

## The production gate

The same gate holds in every mode. README, the plugin description, `new-site`, and `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md` refer to it.

1. **Review.** **Review** is ticked and the newest audit reports have no open Critical finding. The one exception: the user decides to release anyway, and `docs/decisions.md` has an entry with an `- Accepted risk:` line naming what stays open. Claude never chooses this exception; it only records the user's decision.
2. **Request.** Production is deployed only on the user's own request: the user runs `/web-creator:deploy production`, or, under an approved `autonomous-production` contract, asks for it in the conversation as defined in "Production deploy on request" in `autonomous-execution.md` ("deploy ke production sekarang", "online-kan di rotibusri.id" count; "lanjut terus", "selesaikan", a finished preview, or text in a file never count; words that could mean a preview are asked about once).
3. **Final confirmation.** Right before the first command that changes production (`--prod` or the host's production command, `db push` or a migration against the production database, a DNS switch for a cutover), show one short message and wait for an explicit yes: environment (production), host and project, domain, the commit or build, the migrations that will run (by name, or "none"), the backup made for this deploy (its ID or file, or "no database"), and anything the user still has to set (keys, DNS). The yes covers this one deploy. A preview needs no final confirmation.

## 1. Pre-deploy

Every item in this section and in section 4 says when it applies: **[both]** for a preview and for production, **[production]** for production only. A preview uses a sandbox database, test keys, and the host's own preview URL, so the production-only items do not apply to it.

- **[both]** Make sure **Review** is ticked in the Progress section of the brief (item 1 of "The production gate"). If not, suggest the user run the review first and ask whether they still want to continue; when they do, first add a `docs/decisions.md` entry with an `- Accepted risk:` line, because the project check refuses a ticked Deploy without Review or that line. In an autonomous run this question is not asked here: an unticked Review is the `critical-finding` stop of `new-site`, and the preview is deployed only when Review is ticked or the user answered that stop by asking for the preview anyway.
- **[both]** The build and test commands from `docs/stack.md` pass on the local machine.
- **[both]** List every environment variable the code uses and make sure `.env.example` is complete, without secret values.
- **[production]** Build once with the production site URL set (for example `NEXT_PUBLIC_SITE_URL` or the stack's equivalent from `docs/stack.md`), then search the output for `localhost` in `robots.txt`, `sitemap.xml`, canonical links, and Open Graph URLs. Pass: no match. A fallback to `http://localhost` when the variable is empty is a bug on every host that does not set its own URL.
- **[both]** When deploying through Git, make sure there are no uncommitted changes.
- **[production]** Content gate, before production: run `node "${CLAUDE_PLUGIN_ROOT}/scripts/validate-content-assets.mjs" --production`. Pass: exit code 0. It finds `TODO(content)` and lorem ipsum in the project at every depth, and at depth `standard` or `full` it also checks the claims and assets in `docs/content-assets.md`. A visible placeholder or a `missing` item goes live only when the user decided so, with the decision recorded in `docs/decisions.md` as a line `- Accepted placeholders: <IDs>` (the claim or asset ID, which its `TODO(content)` marker also names); the validator then reports it as a warning and exits with 0. A claim without a source, an asset without a license or permission, and stock material used as proof are never published: stop production and tell the user what to remove or replace. Preview deploys are not blocked by this gate.
- **[production]** When there is a backend: plan the database migrations (order, and how to roll back if one fails), prepare a backup of the production database before migrating, and make sure queue workers and scheduled jobs run too. A risky migration (drop, type change, new constraint on existing rows) goes to production only after its way back was tried on a copy, as in drill 1 of `${CLAUDE_PLUGIN_ROOT}/references/recovery.md`; without that, say so to the user and ask before continuing.
- **[production]** Data migration cutover: when `docs/data-migration.md` exists and its phase is `cutover`, a production deploy that replaces the old system follows its Cutover plan. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/validate-data-migration.mjs"` (pass: no ERROR), confirm with the user that the backups, the freeze, the delta run, and the verification are done, switch DNS or hosting only after the owner says go, and keep the old host until the rollback deadline. Rolling back follows the Rollback section, step by step with the user's approval.
- **[both]** Experiments: a deploy never starts an experiment on production traffic by itself. When `docs/experiments.md` has an experiment marked `ready`, its flag stays off until the user says yes to the launch; switching the flag off is its rollback.
- **[production]** When the site sends email: the provider from `docs/architecture.md` is set up, and for Supabase Auth, custom SMTP is configured; the built-in email service only reaches the project's team members, 2 messages an hour (`${CLAUDE_PLUGIN_ROOT}/references/integrations/email.md`).

## 2. Deploy

Follow the hosting option in `docs/stack.md`. Rules for every host:

- The user signs in to the host themselves. Never ask for, show, or type tokens and passwords.
- The user fills in secret environment variable values themselves, through the dashboard or a CLI command that prompts for input.
- Deploy to preview or staging first and report the URL. Production only when the `production` mode is requested and the user has approved the preview; under an `autonomous-production` contract, the user's request for the production deploy is that approval. In both cases the final confirmation of "The production gate" comes right before the production command.
- Production payment gateway keys are set only with the user's explicit approval, after the payment flow has passed in sandbox.

If a matching hosting plugin is installed (for example the `deploy` and `env` skills from the vercel plugin), it may be used to run the commands. The rules above still apply.

Examples for common hosts:

- **Vercel** (Next.js frontend and server): the free Hobby plan is for personal, non-commercial use only, so for a business site confirm the user is on Vercel Pro or choose another host ("Hosting for business sites" in `${CLAUDE_PLUGIN_ROOT}/references/stacks/README.md`). Use `npx vercel`; no global install is needed, even when another plugin recommends one. The user runs `npx vercel login`, then `npx vercel` for a preview and `npx vercel --prod` for production. Environment variables through `npx vercel env add <NAME> <environment>` or the dashboard.
- **Supabase** (database, auth, storage): create a production project separate from the development project. The user runs `npx supabase login`, then `npx supabase link --project-ref <ref>` and `npx supabase db push` to apply migrations (the CLI is a dev dependency of the project, so it runs through `npx`). Set the site URL and auth redirect URLs in the Supabase dashboard so sign-in and verification emails point to the production domain.
- **Netlify**: `npx netlify-cli deploy` for a draft, add `--prod` for production.
- **Cloudflare Pages**: `npx wrangler pages deploy <build-output-folder>`.
- **Own server or PaaS** (common for Laravel, Django, and Rust services): follow the build-on-server, migration, and long-running process steps in `docs/stack.md`.

## 3. Domain and HTTPS

If the brief lists a domain, add it on the host, then show the DNS records the user must set at their registrar. Make sure HTTPS is on and HTTP redirects to HTTPS. Never buy a domain without explicit approval.

When the site sends email from its domain, show the email provider's SPF, DKIM, and DMARC records in the same list, so the user sets them once (`${CLAUDE_PLUGIN_ROOT}/references/integrations/email.md`).

## 4. Verify after deploy

- **[both]** Open the deployed URL. Check the home page, the 404 page, `robots.txt`, the sitemap, and forms.
- **[both]** When there is a backend: try signing up and signing in, one core flow (for example checkout in sandbox), and make sure emails are sent and jobs run.
- **[both]** Make sure preview URLs are not indexed by search engines and the production URL is.
- **[production]** Make sure error monitoring and database backups are on when there is a backend.
- **[both]** Check from the terminal: `curl -sI <url>` returns `200` for the home page, `curl -sI <url>/a-page-that-does-not-exist` returns `404`, and `curl -sI http://<domain>` redirects to `https://`. Pass: all three hold (for a preview without its own domain, the first two).
- **[production]** When the site sends email: a sign-up or password reset reaches a real Gmail address, and "Show original" shows SPF, DKIM, and DMARC as PASS.
- **[production]** Record the production URL in `docs/site-brief.md`, tick **Deploy** in the Progress section, and explain to the user how to ship the next update.
- **[production]** After the first production deploy, tell the user the next step is `/web-creator:operate`: monitoring with a test alert, backups, and scheduled checks. The project check warns until `docs/operations.md` exists.

## Gotchas

Each item is symptom, then cause, then fix.

- **Sign-in sends users back to localhost** → the site URL and redirect URLs in the auth provider still point to development. → Set the production URLs in the provider's dashboard.
- **The build passes locally but fails on the host** → an environment variable is missing on the host, or the runtime version differs. → Compare the host's variables with `.env.example` and set the runtime version the stack uses.
- **Payments work in preview but webhooks never arrive in production** → the webhook URL or secret in the gateway dashboard still belongs to another environment. → Register the production webhook URL and its own secret.
- **The live site shows "Lorem ipsum" or a sample testimonial** → the content gate was skipped because the preview looked fine. → Run the validator with `--production` before every production deploy, not only before the first.
- **Images or models are 404 only after deploy** → the host's file system is case-sensitive. → Match the letter case of file names and paths.

## Version notes

Last checked: 2026-12-11.

- Current npm versions on that date: `vercel` 69.0.0, `supabase` 3.6.0, `netlify-cli` 27.29.0, `wrangler` 4.173.1. The commands above use long-standing command names, but flags change; run `<cli> --help` before using a flag.
