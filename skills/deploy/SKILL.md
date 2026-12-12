---
name: deploy
description: Deploys the website to hosting that fits the stack in docs/stack.md (for example Vercel and Supabase for Next.js, Laravel Cloud or a VPS for Laravel, a PaaS or VPS for Django, static hosting for Astro and HTML), with pre-deploy checks, a preview, then production after the user approves. Run manually by the user with /web-creator:deploy; in an approved autonomous run, new-site follows its preview steps itself, and under an autonomous-production contract its production steps too, only after the user asks for that deploy. Not for pre-release checks (use site-review) or for changing the code of the site (use build-page or build-feature).
disable-model-invocation: true
argument-hint: "[preview|production]"
---

# Deploy

Mode: $ARGUMENTS (empty = preview or staging).

Read `docs/stack.md` (the Deploy section), `docs/site-brief.md` (deploy target and domain), and `docs/architecture.md` when it exists.

## Autonomous runs

This skill stays a command the user runs. When the brief's `## Execution` contract is autonomous, approved, and its `Preview deploy` line is `allowed: <host and project>`, `new-site` deploys the preview itself by reading this file and following "Preview deploy by Claude" in `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`: the checks of section 1 that apply to a preview, the preview form of the host's command in section 2 (never `--prod` or a production flag), and the checks of section 4 that apply to a preview, recorded in `docs/run-log.md`. When it is not clear that a host command makes a preview and not a production deploy, the run stops and asks.

Production in an `autonomous-preview` run waits for the user to run `/web-creator:deploy production`: the production content gate, production migrations and keys, the domain and DNS, the production deploy, and ticking **Deploy**.

Under an approved `autonomous-production` contract, the user may instead ask for the production deploy in the conversation. Only then does `new-site` follow "Production deploy on request" in the same reference: it records the request, makes the contract's `Backup`, runs this file's production steps for the contract's target only, and runs the contract's `Rollback` when a Critical check fails. The contract, a finished preview, or "keep going" is never the request. When the user runs `/web-creator:deploy production` themselves in such a project, use the contract's target, `Backup`, and `Rollback`, and record the deploy under `## Production` in `docs/run-log.md`. DNS changes, buying a domain, and production keys stay the user's in every mode.

## 1. Pre-deploy

- Make sure **Review** is ticked in the Progress section of the brief. If not, suggest the user run the review first and ask whether they still want to continue.
- The build and test commands from `docs/stack.md` pass on the local machine.
- List every environment variable the code uses and make sure `.env.example` is complete, without secret values.
- Build once with the production site URL set (for example `NEXT_PUBLIC_SITE_URL` or the stack's equivalent from `docs/stack.md`), then search the output for `localhost` in `robots.txt`, `sitemap.xml`, canonical links, and Open Graph URLs. Pass: no match. A fallback to `http://localhost` when the variable is empty is a bug on every host that does not set its own URL.
- When deploying through Git, make sure there are no uncommitted changes.
- Content gate, before production: run `node "${CLAUDE_PLUGIN_ROOT}/scripts/validate-content-assets.mjs" --production`. Pass: no ERROR. It finds `TODO(content)` and lorem ipsum in the project at every depth, and at depth `standard` or `full` it also checks the claims and assets in `docs/content-assets.md`. A visible placeholder or a `missing` item goes live only when the user decided so, with the decision recorded in `docs/decisions.md`. A claim without a source, an asset without a license or permission, and stock material used as proof are never published: stop production and tell the user what to remove or replace. Preview deploys are not blocked by this gate.
- When there is a backend: plan the database migrations (order, and how to roll back if one fails), prepare a backup of the production database before migrating, and make sure queue workers and scheduled jobs run too. A risky migration (drop, type change, new constraint on existing rows) goes to production only after its way back was tried on a copy, as in drill 1 of `${CLAUDE_PLUGIN_ROOT}/references/recovery.md`; without that, say so to the user and ask before continuing.
- Data migration cutover: when `docs/data-migration.md` exists and its phase is `cutover`, a production deploy that replaces the old system follows its Cutover plan. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/validate-data-migration.mjs"` (pass: no ERROR), confirm with the user that the backups, the freeze, the delta run, and the verification are done, switch DNS or hosting only after the owner says go, and keep the old host until the rollback deadline. Rolling back follows the Rollback section, step by step with the user's approval.
- Experiments: a deploy never starts an experiment on production traffic by itself. When `docs/experiments.md` has an experiment marked `ready`, its flag stays off until the user says yes to the launch; switching the flag off is its rollback.
- When the site sends email: the provider from `docs/architecture.md` is set up, and for Supabase Auth, custom SMTP is configured; the built-in email service only reaches the project's team members, 2 messages an hour (`${CLAUDE_PLUGIN_ROOT}/references/integrations/email.md`).

## 2. Deploy

Follow the hosting option in `docs/stack.md`. Rules for every host:

- The user signs in to the host themselves. Never ask for, show, or type tokens and passwords.
- The user fills in secret environment variable values themselves, through the dashboard or a CLI command that prompts for input.
- Deploy to preview or staging first and report the URL. Production only when the `production` mode is requested and the user has approved the preview; under an `autonomous-production` contract, the user's request for the production deploy is that approval.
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

- Open the deployed URL. Check the home page, the 404 page, `robots.txt`, the sitemap, and forms.
- When there is a backend: try signing up and signing in, one core flow (for example checkout in sandbox), and make sure emails are sent and jobs run.
- Make sure preview URLs are not indexed by search engines and the production URL is.
- Make sure error monitoring and database backups are on when there is a backend.
- Check from the terminal: `curl -sI <url>` returns `200` for the home page, `curl -sI <url>/a-page-that-does-not-exist` returns `404`, and `curl -sI http://<domain>` redirects to `https://`. Pass: all three hold.
- When the site sends email: a sign-up or password reset reaches a real Gmail address, and "Show original" shows SPF, DKIM, and DMARC as PASS.
- Record the production URL in `docs/site-brief.md`, tick **Deploy** in the Progress section, and explain to the user how to ship the next update.
- After the first production deploy, tell the user the next step is `/web-creator:operate`: monitoring with a test alert, backups, and scheduled checks. The project check warns until `docs/operations.md` exists.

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
