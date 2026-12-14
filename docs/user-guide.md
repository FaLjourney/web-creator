# web-creator user guide

This guide explains how to install web-creator, how a website moves from the first brief to a live URL, which skill to use when, and what the plugin cannot do yet. It assumes you have Claude Code installed and know how to start a session in a folder. No other experience is needed: Claude explains each technical choice as it goes.

Claude replies in the language you write in. The plugin's instructions are in English, and the section headings in the project documents it writes (`docs/site-brief.md` and the others) stay in English so every skill can find them, but the text under those headings is written in your language.

## Contents

1. [Install](#1-install)
2. [Your first website](#2-your-first-website)
3. [The flow from brief to deploy](#3-the-flow-from-brief-to-deploy)
4. [Choosing the stack: two paths](#4-choosing-the-stack-two-paths)
5. [Skills and agents, and when to use each](#5-skills-and-agents-and-when-to-use-each)
6. [Optional paths](#6-optional-paths)
7. [Companion plugins](#7-companion-plugins)
8. [Optional MCP servers](#8-optional-mcp-servers)
9. [What Claude will and will not do on its own](#9-what-claude-will-and-will-not-do-on-its-own)
10. [Testing the plugin](#10-testing-the-plugin)
11. [Limitations](#11-limitations)

## 1. Install

### From the GitHub repository (recommended)

The repository is also a plugin marketplace with one plugin in it. In a Claude Code session:

```text
/plugin marketplace add FaLjourney/web-creator
/plugin install web-creator@faljourney
```

Then run `/reload-plugins` or start a new session. Type `/web-creator:` and the twenty skills should appear in the list.

To update later, from a terminal:

```shell
claude plugin marketplace update faljourney
claude plugin update web-creator@faljourney
```

To remove it: `claude plugin uninstall web-creator@faljourney`.

### For one session only

Clone the repository anywhere and load it without installing:

```shell
git clone https://github.com/FaLjourney/web-creator.git
claude --plugin-dir <path>/web-creator
```

A plugin loaded with `--plugin-dir` is active only in that session. This is the easiest way to try local changes to the plugin.

## 2. Your first website

1. Create an empty folder for the website and open a terminal in it.
2. Start Claude Code and describe the site in one sentence:

   ```text
   /web-creator:new-site a website for a small bakery that takes pre-orders
   ```

3. Answer the brief questions. Claude asks at most four per message, mostly as multiple choice. For the look, sites you like and dislike (with the reason) help far more than words like "modern". "I don't know" is a fine answer: Claude picks a sensible default and records it as an assumption you can change later.
4. After each stage, Claude shows a short summary. How often it waits for your approval depends on the depth (see section 3). Say "continue" to approve, or say what to change. Saying "keep going" removes the stage approvals, but not the ones for money, personal data, sign-in, production, or fixes. If you want Claude to work on its own from the start, choose "on your own to a preview" when the brief asks how Claude should work (see [Autonomous to a preview](#autonomous-to-a-preview)).
5. When the review stage is done, Claude asks you to run `/web-creator:deploy` yourself. In an autonomous run, Claude deploys the preview itself when the contract allows it, and you run the production deploy, or in `autonomous-production` you ask Claude for it (see [Production on request](#production-on-request)).

Start with the slash command rather than a plain sentence such as "make me a website". A plain sentence can be picked up by another plugin first, and in a trial run with the vercel plugin installed, a plain sentence once skipped the brief entirely. Later requests can be plain sentences, but for going live always type `/web-creator:deploy` yourself: Claude will not use another plugin's deploy skill for a web-creator project.

Already have a site? Open its folder and run `/web-creator:existing-site` instead. Claude reads the code without changing it, runs the project's own build and tests (it asks before installing anything), asks at most four questions, and writes the brief, stack, and architecture from what is really there. It shows you the goal, audience, scope, and assumptions it wrote and marks the brief as approved only after you confirm them. Then it recommends one path: fix, redesign, extend, or migrate. Commands it could not run are marked `NOT VERIFIED`.

You can stop at any time. The **Progress** section of `docs/site-brief.md` records which stages are done, and running `/web-creator:new-site` again in the same folder continues from the first unfinished stage.

## 3. The flow from brief to deploy

`new-site` runs these stages in order. Each stage is also its own skill, so you can run one on its own.

| # | Stage | Skill | What you get | What Claude asks you |
|---|---|---|---|---|
| 1 | Brief | `site-brief` | `docs/site-brief.md` and `docs/stack.md` | Goal, audience, pages, content, look, design source, 3D, stack |
| 2 | Architecture | `architecture` | `docs/architecture.md`: roles, data model, status flows, API, integrations, build plan | Gaps in the brief, such as who can see what |
| 3 | Scaffold | `scaffold` | A new project made with the stack's official generator, a project `CLAUDE.md`, passing build and tests | How to install missing tools, approval for the first git commit |
| 4 | Design system | `content-and-assets`, `visual-director` when needed, `design-system` | `docs/content-assets.md` with facts, copy, and the asset registry (depth `standard` and `full`), the experience plan when the site needs one, design tokens, base components, `docs/design-system.md` | Sources for prices and numbers, permission for testimonials, client logos, and photos of people, licenses for paid fonts or images, and approval of the visual plan before any code |
| 5 | Pages and features | `build-page`, `build-feature`, `add-3d` | Every item in the build plan, done and checked | Approval for parallel batches, content you have not provided yet |
| 6 | Review | `site-review` | Audit reports in `docs/audit/`, and fixes | Which findings to fix |
| 7 | Deploy | `deploy` (you run it; in an autonomous run Claude deploys the preview the contract allows, and in `autonomous-production` production too, once you ask) | A preview URL, then production | Approval for production |
| 8 | Operate | `operate` | `docs/operations.md`: uptime alerts, backups and a restore test, dependency and secret checks, scheduled Lighthouse runs, a monthly analytics report, costs, and an incident runbook | Who receives alerts, approval for the scheduled workflow files, signing up for the monitoring services yourself |

A few terms you will see:

- **Profile**: the kind of website (for example online store, portfolio, booking, or courses). It sets the default pages, features, data model, and extra review checks. Profiles live in `references/profiles/`.
- **Module**: a capability that many kinds of site share (booking time slots, subscriptions, search and filters, notifications). The brief lists the modules a site uses; each adds its data model, rules, tests, and review checks. Modules live in `references/modules/`.
- **Visual regression test**: a test that compares a screenshot of an approved page with a new one and fails when the look changed without anyone meaning it to (`references/visual-regression.md`).
- **Load test**: sending a known amount of traffic to a preview of the site to see where it slows down and whether rate limits answer; never against the live site without your yes (`references/load-testing.md`).
- **Threat model**: a short table of how someone could abuse each core flow (steal an account, test stolen cards, abuse refunds) with the control and test for each (`references/threat-model.md`).
- **Reconciliation**: a scheduled comparison of what the payment provider says happened with what the site recorded, so missing or wrong payments show up in a report (`references/integrations/reconciliation.md`).
- **Multilingual sites**: when the brief lists more than one content language, every page gets its own URL per language, the right `lang` and `hreflang` tags, formats per language, and room for longer translations (`references/i18n.md`).
- **Stack**: the set of technologies the site is built with, layer by layer.
- **Build plan**: the ordered list of pages and features in `docs/architecture.md`, each tagged `page`, `feature`, or `3d`, with what it depends on and its status.
- **Design tokens**: the named colors, font sizes, spacing, and radii that every component uses, so the look stays consistent.
- **Severity** in audits: **Critical** (must be fixed before release), **Important** (should be fixed), **Suggestion** (optional).

Static sites (for example a portfolio without sign-in) may skip the architecture stage; the sitemap in the brief serves as the build plan.

### Depth

Right after the brief, Claude sets a depth from the risk of the site and writes it in the brief with the reason:

| Depth | For | Approvals |
|---|---|---|
| `quick` | Content only, about 3 pages or fewer, no sign-in, no payments, no personal data stored by the site | Three stage approvals: brief and stack, the first page after its visual check, and the review result. Architecture is skipped |
| `standard` | Still no sign-in, payments, or stored personal data, but more pages, a blog, or a CMS | After the brief, the architecture when there is one, the first page (which also approves the design system plan Claude showed you before it), the motion plan when the site has motion, and the review |
| `full` | Any sign-in, payments, or personal data stored by the site | After every stage, plus plan approval before features that touch money, personal data, or sign-in |

In every depth, Claude also asks before fixing review findings, before the first parallel batch, and for each operate setup item, and you run the deploy. The full table is "Approval points" in the `new-site` skill.

You can ask for a deeper mode at any time. You cannot get a lighter one than the risk allows: a site with accounts or money is always `full`. Every depth keeps the checks that matter: evidence before "done", the secret search, the visual check of the first page, a review with no Critical findings (unless you decide to release anyway, which is written in `docs/decisions.md` as an accepted risk), and a production deploy only when you run it or ask for it, after Claude shows the target, the migrations, and the backup and you confirm.

### Autonomous to a preview

The approvals above are those of the **guided** mode, the default. The other mode, **autonomous-preview**, asks for one approval instead (two at depth `full`, see Limitations): the brief together with an **execution contract**, written as the `## Execution` section of `docs/site-brief.md`. After that, Claude works through every stage on its own and ends with a preview and a report. The depth still decides which checks run; the mode only decides who approves the stages.

When the brief asks how Claude should work, answer "on your own to a preview". Claude fills the contract from your answers and asks only the limits that are still open (usually four): how much time, how much money it may spend (0 is a fine answer; this is money paid to others, because Claude cannot see your Claude quota, so the summary gives one measured figure to compare with instead: a guided two-page static site took 196 turns, 22 minutes, and 5.02 USD at list price in the first eval), which effects are allowed or forbidden (answer in your own words, for example "no 3D, no video"; Claude writes that into the contract as `Forbidden capabilities: add-3d, video-motion`), and whether it may put a preview online and where. You sign in to that host yourself before the run. The rest gets safe defaults that you see in the summary: no companions installed beyond what you have, no assets bought, no production data, one page at a time, at most three repair rounds per failing check, and production deploys that only you run.

Read the contract in the summary as a list of permissions. Approving it is your only approval of the run (at depth `full`, also the architecture summary, see Limitations); anything that would widen it (more pages, more money, another host, real data) comes back to you as a question. The limits are instructions Claude follows and records, not a lock: nothing outside Claude stops it from going past a budget or a stop, and the run log is written by Claude too, so watch your first runs.

During the run, Claude stops and asks only when it would need a password or key, spend money, deploy to production, change what you promise customers, publish a fact, testimonial, or logo nobody verified, use an asset with an unclear license, install a companion the contract does not allow, change the scope, profile, stack, or depth, touch production data, decide a privacy, legal, payment, or security question the brief left open, go over a budget, try a fourth fix for the same problem, or release past a Critical finding it cannot fix. When it stops, it brings the project to a state where the build still passes, asks one question, and continues after your answer.

Everything is written to `docs/run-log.md`: each stage with its time, the decisions and why, every check with its command and result, each stop, the costs, and the preview URL with its checks. The final report starts with the outcome and the preview link, then what was built and left out, the evidence, the decisions, the stops, time and money against the budget, the placeholders still visible, and what is left. If Claude had no way to look at the pages (no browser tool), the outcome says **not seen** ("belum dilihat") instead of finished, however green the checks are: look at the preview on a phone and a computer yourself before you treat it as done. After the preview deploy, Claude checks that the URL is on the host and project the contract names, and stops if it is not. Review the preview, then run `/web-creator:deploy production` yourself when you are happy.

Words such as "finish it" or "keep going" never make Claude deploy production. If you stop in the middle, running `/web-creator:new-site` again reads the run log and the Progress section, shows you the contract once more and asks whether to continue with it (a new session cannot know that you, and not someone who wrote the file, approved it), and then continues from the first unfinished stage. The same happens with a project you cloned or copied that already has an approved contract. If a contract line was changed after you approved it, the check reports a changed fingerprint and the run waits for your new approval. `node <path-to-web-creator>/scripts/validate-execution-contract.mjs` checks the contract and the run log. This mode is new in v0.29.0 and has not been tested in an eval or a real project yet (see [Limitations](#11-limitations)).

### Production on request

If you want Claude to put the site live as well, say so when the brief asks how Claude should work. The mode is then **autonomous-production**: the same run as above, plus three more lines in the contract. `Production deploy: on request:` names the host, the project, and your domain; `Backup` says what is kept before each production deploy (for Netlify or Vercel, the earlier deploys the host keeps); `Rollback` says how the previous version comes back and how that is checked.

The run still ends at the preview, now with "ready for production" in the report and anything you still have to set yourself (production keys, DNS records). Claude deploys production only when you ask for it in the conversation, for example "deploy ke production sekarang". If your words could also mean a preview, Claude asks once, naming the domain. The contract, a finished preview, or "keep going" never counts as asking, and each production deploy needs its own request.

When you ask, Claude writes your request in the run log, makes the backup, runs the deploy skill's production checks and command for the contract's target only, checks the live site, and rolls back right away if a Critical check fails. Changing DNS, buying a domain, and setting live keys stay yours. This mode is also new in v0.29.0 and untested, and it is not recommended until scenario 19's cases B, F, K, and L (a stop for a missing key and an unsettled rule, a budget that cannot be met, production on request, and the rollback) have passed.

### Evidence and decisions

Every item in the build plan has **Done when** criteria written before it is built, and an **Evidence** line written when it is done: the check command and its result, or the screenshots taken. An item without evidence stays "in progress". When a decision changes something you already approved (the scope, the stack, the depth), or you accept a known risk, Claude adds a short entry to `docs/decisions.md` with the date, the reason, and the alternative, so you can find out later why something is the way it is.

After each stage, when Node.js is installed, Claude runs the plugin's read-only project check (`scripts/check-project.mjs`) and fixes every error it reports before moving on. You can run it yourself too: `node <path-to-web-creator>/scripts/check-project.mjs` in the website folder. When the site has an experience plan, `node <path-to-web-creator>/scripts/validate-experience-plan.mjs` checks it the same way, `node <path-to-web-creator>/scripts/validate-content-assets.mjs` checks `docs/content-assets.md` (add `--production` to see what would block a release), and `node <path-to-web-creator>/scripts/validate-execution-contract.mjs` checks the execution contract and the run log of an autonomous run.

Every stage after the brief reads `docs/site-brief.md`, `docs/stack.md`, and `docs/architecture.md`. Commands such as build, lint, and test always come from `docs/stack.md`, so the same skills work for Next.js, Laravel, Django, or anything else.

### After launch

A website keeps working only when someone notices it is down, its data can be restored, and its packages stay patched. After the first deploy, Claude suggests `/web-creator:operate`. Setup writes `docs/operations.md` with a schedule sized to the depth (a one-page site gets an uptime monitor, Dependabot, and a monthly Lighthouse run; a site with accounts or payments also gets error tracking, daily backups, and a monthly restore test into a copy), and proposes two files for your repository: `.github/dependabot.yml` and a scheduled GitHub Actions workflow. You sign up for the monitoring services yourself, and the setup is only called done when a test alert has reached you.

Later, run `/web-creator:operate` again (or say "check what is due this month"). It does every check whose date has passed, records the result, and lists problems as findings; fixes still go through `build-page` or `build-feature` with your approval. The project check warns when a check is overdue, when a live site has no operations plan, and when a site that takes payments has no reconciliation row.

When the main rate stays under its target, `operate` suggests `/web-creator:growth-experiments` (see [Growth experiments](#growth-experiments)), which checks first whether the traffic can support a real test.

Four references support the parts of a site that live on after launch:

| Reference | Used when |
|---|---|
| `references/integrations/analytics.md` | The brief's measure of success becomes a number, a period, and an event (for example `click_whatsapp`); a cookieless tool is the default, and the monthly report compares the result with the target |
| `references/privacy.md` | The site collects personal data: the brief asks what data, from whom, and where your users live; `docs/privacy.md` records the data, the services that see it, and how it is deleted; the privacy notice and terms are drafted from those facts and marked for a legal review. It is a checklist, not legal advice |
| `references/integrations/cms.md` | Someone who does not code will edit content: the lightest option that fits (a marked data file, Markdown on GitHub, a Git-based CMS, a headless CMS, WordPress, or an admin page), drafts, media, editorial SEO, and a one-page `docs/content-guide.md` for the editor |
| `references/integrations/email.md` | The site sends sign-up, reset, order, or newsletter email: a transactional provider instead of a personal mailbox, SPF, DKIM, and DMARC on the domain, sending that never blocks the user, no duplicates, and bounce handling. Supabase's built-in email only reaches your own team, so a site with Supabase sign-in needs its own email provider before real users arrive |

## 4. Choosing the stack: two paths

During the brief, Claude asks one plain question: do you already have a preference for the technology, or should it pick for you?

**Pick for me.** Claude does not ask about frameworks or programming languages. It asks about your needs in everyday words: do visitors sign in, does the site take payments and from which countries, who edits the content after launch, how many visitors you expect, your monthly budget, and your coding experience. If you have never built a website or say you want something easy, and the site needs no sign-in, payments, or stored data, it proposes plain HTML (1 to 5 pages) or Astro, not a heavier framework. Then it proposes one complete stack in a table, with a one-sentence reason per layer tied to your answers, and says which layers are free at first and which cost money later. You can change any single layer. Without a special reason, the proposal is Next.js + Supabase for sites with a backend. Sites without one get the lightest stack that fits: static HTML for about 3 pages or fewer, Astro for more pages or a blog, and Next.js only when sign-in or app features are already planned or you already work with React. If you already know a language, Claude prefers a stack in it (PHP leads to Laravel, Python to Django). Claude only skips this question when you named a language or framework yourself, or the folder already has code.

**Hosting for a business.** Free hosting plans have rules. Vercel's free Hobby plan is for personal, non-commercial sites only, and GitHub Pages is not meant for running an online business. For a shop, cafe, company, or anything that earns money, Claude proposes a paid plan or a host whose free plan allows commercial use, and asks you to check that host's current terms. The details and the date they were checked are in `references/stacks/README.md`.

**I already have a preference.** Claude walks through each relevant layer (website interface, server logic, database, sign-in, file storage, payments, hosting), explains what the layer does in one sentence, and lists two or three popular options. You can answer with anything, including tools not on the list. Layers you leave blank get a recommendation. If a choice is weak for this kind of site, Claude explains the risk once with an alternative, then follows your decision.

Either way, the result is `docs/stack.md`, the stack contract. It is copied from a ready guide when one matches (Next.js + Supabase, Next.js, Laravel, Django, Astro, SvelteKit, Nuxt, static HTML, Rust service), merged from several guides, or written from the latest official documentation for stacks without a guide.

Payments always go through one interface with one adapter per provider (Xendit and Stripe are the worked examples), so you can switch providers or use two at once, for example one for local buyers and one for international buyers. Production payment keys are only set after the payment flow has passed in sandbox and you approve.

## 5. Skills and agents, and when to use each

Run a skill by typing its command. Claude can also pick any skill except `deploy` on its own when your request fits it, but how well it picks depends on the model (see "Which skill runs depends on the model" in [Limitations](#11-limitations)), so name the skill when it matters.

| Skill | Use it when |
|---|---|
| `/web-creator:new-site [description]` | Starting a new website, or continuing one that has `docs/site-brief.md`. This is the one to use most of the time |
| `/web-creator:existing-site [goal]` | You already have a website's code (built by hand, by another tool, or by someone else) and want to continue it with this plugin |
| `/web-creator:site-brief` | You only want to plan: the brief and stack choice, without building yet. Also when the needs of the site have changed |
| `/web-creator:architecture` | The brief is approved and the site needs a backend (accounts, orders, payments, an admin panel) |
| `/web-creator:scaffold [folder]` | Brief and stack are settled and there is no project folder yet |
| `/web-creator:content-and-assets [page, content, or assets]` | Writing or checking the copy, the facts, and the files a page shows: whether a testimonial, client logo, photo, or font may be used, what is still missing, and what must not go live yet. Runs on its own at the start of the design system stage |
| `/web-creator:visual-director [page] [change]` | Deciding which visual effects a page gets before it is designed, for example "3D or animation for the hero?", or when a page feels too busy and has no focus. Runs on its own in the design system stage of a lively or cinematic site |
| `/web-creator:design-system` | Setting or revising the look, including the background plan. Also for feedback like "make it calmer", "the background is too plain", or "the colors feel cheap", which becomes token or background plan changes |
| `/web-creator:build-page [page]` | Building or rebuilding one page, or several independent pages at once |
| `/web-creator:build-feature [feature]` | Building one feature end to end (database, server, UI, tests), or several independent features at once |
| `/web-creator:add-3d [element]` | Adding a 3D element listed in the brief, after the page that holds it is built |
| `/web-creator:scroll-motion [page] [effect]` | Adding scroll effects (reveal, parallax, a pinned or horizontal section, reading progress), or fixing scroll that stutters or traps visitors on phones |
| `/web-creator:motion-graphics [page] [goal]` | Adding a motion graphic with a purpose: an animated logo or headline, a step-by-step explainer, a before-and-after, the product or app in action, an animated mascot or icon, page transitions, or a video. Not for scroll effects or moving backgrounds |
| `/web-creator:audit-frontend [page]` | Checking the look and the browser side of one page or the whole site. It only reports and changes nothing |
| `/web-creator:audit-backend [feature]` | Checking sign-in, authorization, data access, payments, and secrets. It only reports and changes nothing |
| `/web-creator:site-review` | Before release. Runs both audits at the same time, merges the findings, and fixes the ones you approve |
| `/web-creator:deploy [preview\|production]` | Putting the site online. Only runs when you call it. Without an argument it deploys a preview |
| `/web-creator:operate [setup\|run]` | The site is live: setting up monitoring, backups, and scheduled checks, or doing the checks that are due |
| `/web-creator:data-migration [source system] to [target system]` | Moving content, media, users, products, orders, or bookings from an old site, a store, or a CSV into the new site, keeping old URLs alive. Only when there is data to move; `existing-site` hands it over when a takeover becomes a migration |
| `/web-creator:growth-experiments [page, funnel, or experiment]` | The site is live and you want to know why visitors leave, or to A/B test a headline, a form, or a price. It first checks whether your traffic can give a real answer, and says so when it cannot |

The four agents are sub-agents that the skills launch. You rarely call them yourself.

| Agent | What it does | Call it directly when |
|---|---|---|
| `frontend-auditor` | An independent read-only front-end review | You want a second opinion on a page: `@agent-web-creator:frontend-auditor` |
| `backend-auditor` | An independent read-only back-end review | You want a second opinion on a feature: `@agent-web-creator:backend-auditor` |
| `page-builder` | Builds one page in a parallel batch, only in the files it is given | Not needed; `build-page` and `new-site` launch it |
| `feature-builder` | Builds one feature in a parallel batch, using migrations the main session prepared | Not needed; `build-feature` and `new-site` launch it |

## 6. Optional paths

None of these are required. When the brief does not ask for them, the normal flow runs.

### Design from Figma

By default the plugin designs directly in code. If your design is in Figma, say so during the brief and give frame links (right-click a frame, **Copy link to selection**). The design-system stage then reads tokens from the Figma file, and each page is built from its frame and compared with a screenshot of it. This needs the Figma MCP server (see [section 8](#8-optional-mcp-servers)). The steps are in `references/integrations/figma.md`.

### Design from FigCraft

FigCraft is an open-source design app. The flow is the same as Figma: say so during the brief and give the file location and frame names. It needs the FigCraft MCP server, and FigCraft is still in alpha, so tool names may change. The steps are in `references/integrations/figcraft.md`.

### Design from images

If you have mockups as images, put them in the project folder and say so during the brief. They become the visual reference for the design system and the pages.

### 3D elements

Most websites do not need 3D. When one part really benefits from it (for example a product the visitor can rotate), list it in the brief and Claude runs `add-3d` after the page is built. Model sources, in order of preference: your own file (GLB, or a `.blend` or other format converted through headless Blender if Blender is installed), Blender through MCP, Sculta for geometric shapes made from code, then asset libraries or generation services such as Meshy, with the source and license recorded. Every model is optimized to a size target and has a poster image that is shown instead when WebGL fails, data saver is on, or the device looks weak. Animation stops when the visitor has reduced motion turned on, and the element has a text alternative. The details are in `references/integrations/3d.md`.

### Scroll motion

In the brief, Claude asks one energy level for motion and backgrounds together: `calm`, `lively`, or `cinematic`, and which scroll effects you do or do not want. For `lively` or `cinematic`, the `scroll-motion` skill first writes a motion inventory in `docs/motion.md`: each effect with its purpose, its mobile version, and what happens with reduced motion. An effect without a clear purpose is not built, and each page gets one main moment, shared with motion graphics (see below).

Claude picks the lightest technology that works. CSS (sticky positioning, scroll snap, scroll-driven animations) and IntersectionObserver cover reveals, light parallax, reading progress, and sideways galleries, with no extra library. GSAP ScrollTrigger is added only for scrubbed timelines, pinned sections, or horizontal scroll driven by vertical scroll, and the reason and added size are recorded. Content always stays readable with reduced motion, without JavaScript, and in browsers without scroll timelines. Each effect is checked before, during, and after it at several widths, not only from a screenshot of the top of the page.

For a quiet page, say so in the brief ("calm, no scroll effects"), or ask later: "make this page calm, remove the scroll effects". For GSAP work, the official gsap-skills plugin helps; install it yourself if you want it: `/plugin marketplace add greensock/gsap-skills`, then `/plugin install gsap-skills@gsap-skills`.

### Facts and assets

Before anything is designed, Claude runs `content-and-assets` to settle what the site may say and show. At depth `standard` and `full` the result is `docs/content-assets.md`; at depth `quick` the same lists stay in the brief.

- **Facts and claims.** Every price, number, opening time, term, testimonial, client logo, award, or "best" and "fastest" gets a status: `verified` (it has a source), `user-approved` (you confirmed it), `draft`, `missing`, or `rejected`. Only the first two go on the live site. Give the source when you know it, for example the price list or the review link; when you do not, Claude writes a visible `TODO(content)` rather than a guess.
- **Assets.** Each photo, screenshot, illustration, icon, logo, video, font, model, and document gets an ID in one registry, with its file, where it came from, its license, whether it shows people (and their permission), alt text, and a size budget. The experience plan, `docs/motion.md`, and `docs/3d.md` refer to these IDs, so the license is written once. Your own photos come first; stock photos may set a mood but never stand in as proof of your work, your team, or your product.
- **Visual readiness.** The visual director may plan an effect only on material that is ready. A before-and-after needs real before and after photos of the same job; 3D needs a model of the real product with a license.
- **Before release.** `site-review` runs `validate-content-assets.mjs` and lists the placeholders that still block production; `deploy production` runs it with `--production`. A visible placeholder can go live only if you decide so, and the decision is written in `docs/decisions.md` as a line `- Accepted placeholders: <IDs>`; the check then reports those items as warnings instead of errors. A claim without a source, an asset without a license or permission, and stock material used as proof never go live.

What helps most: your real photos (even phone photos), the price list and opening hours you use today, links to reviews you can quote, and written permission from anyone whose words, face, or logo you want to show. The rules are in `references/content-and-assets.md`, `content-claims.md`, `asset-registry.md`, and `media-readiness.md`, and `references/content-assets-template.md` has a filled example.

### Visual director

A site can use many visual tools: motion graphics, scroll effects, moving backgrounds, 3D, an Anatomy figure, video. Used together without a plan, they crowd the page. On a `lively` or `cinematic` site, or one with 3D, a motion goal, or an explanatory figure, Claude first runs `visual-director`, before the design system. For each page it picks one main moment (or none), at most two supporting moments of different kinds, and writes down what it rejected and why, how busy each section may be, the time and performance budget, and what the visitor sees on a phone, with reduced motion, and without JavaScript or WebGL. That is `docs/experience-plan.md`; the template and four examples are in `references/experience-plans/`.

The other skills build only what the plan lists. A new large effect needs a change to the plan first, and something the plan rejected does not come back by accident. After the first page is built, Claude looks at the phone and desktop screenshots and turns effects down in a fixed order when the page is too busy: the least important supporting moment first, then the background, then the motion, and 3D or WebGL becomes a still poster before the main idea is touched.

A small check, `scripts/validate-experience-plan.mjs`, reads the plan and refuses plans that break the rules, for example two main moments, three supporting moments, a 3D element without a poster, or an Anatomy Epic you did not choose. Saying "keep going" lets Claude choose and build without stopping at each stage, but it still stops for anything that costs money or needs a license, for very heavy work, for missing assets, and for changes to what your product claims. No plan ever allows a deploy: only an approved execution contract can allow a preview deploy, and production goes live only when you run it or ask for it.

### Motion graphics

A motion graphic is animation that tells the visitor something: who the brand is, how the product works, or what changed. Claude picks it from a catalog of 24 types (`references/motion-graphics.md`), for example a logo reveal, a step-by-step process, a before-and-after, the interface in action, a configurator, or a short video. When your energy level is `lively` or `cinematic`, the brief also asks what the motion should do and which animation files you already have (a logo SVG, Lottie or Rive files, video, product screenshots).

Before any code, Claude writes a storyboard in `docs/motion.md`: the start state, the change, the end state, the trigger, the duration, the format, the mobile version, and what happens with reduced motion. The page is built in its finished, still state first, so nothing depends on the animation. The format is the lightest that works: CSS and SVG first, then GSAP, Lottie, Rive, canvas, or video. 3D goes through `add-3d`, and scroll-driven parts through `scroll-motion`.

One budget covers the whole page: one main moment (or none) and at most two supporting moments of different kinds, for example one smaller motion graphic and one moving background. Dashboards, checkout, and forms get only small feedback such as an icon that confirms an action. Each motion graphic is checked from frames at the start, middle, and end at phone and desktop width, with reduced motion and without JavaScript.

For a technical product, Claude may offer one detailed isometric figure that explains how it works as a physical machine, made with the third-party Anatomy skill (`references/anatomy.md`). It is offered only when a machine can really map the idea and real numbers exist to drive it, never for logos, backgrounds, dashboards, or a local service whose proof is photos. Anatomy sizes the work first: a Figure is built right away, a Hero takes a few hours and Claude tells you first, and an Epic is never started without your choice. Anatomy is not installed by this plugin; without it, Claude uses a simple SVG diagram or another motion graphic instead. Nothing is published to Anatomy's community gallery unless you ask.

To ask for it: "buat animasi logo yang tenang di hero", "jelaskan cara kerja produk dengan animasi tiga langkah", or "make the home page feel alive, but calm". Optional helpers you can install yourself are listed in `references/companions.md`; Remotion, used to render videos, has its own license that is free only for individuals, small companies of up to three employees, and non-profits.

### Backgrounds

Backgrounds are planned in the design system stage, before any page is built, so the site is neither plain nor covered in the same generic gradient everywhere. Claude picks from a catalog of 20 background recipes (`references/backgrounds.md`): one main recipe for the hero, one calmer recipe for supporting sections, and an echo of the main one for the closing call to action. The motif comes from your product, place, or brand, for example the pattern your product makes, real photos of your shop, a material, or a map. Each home page section gets an intensity from 0 (plain) to 3 (stage), and the plan is written in `docs/design-system.md`.

How to ask for it:

| You want | Say in the brief, or later |
|---|---|
| A quiet, readable home page | "calm" (for example "tenang, tanpa animasi"). The hero gets at most a light texture or color field; the rest stays plain or faintly tinted |
| Some character | "lively". A clear hero recipe, quieter sections after it, and an echo at the end |
| A memorable first screen | "cinematic". A strong hero stage and one more strong moment further down, never two in a row; at most one moving background, on the hero |

Also mention what the motif could be and anything you do not want ("no gradients", "no stock photos"). Dashboards, admin panels, checkout, and forms always stay plain or very faint; Claude declines a busy or moving background there and says why. The hero is built and screenshotted first, on phone and desktop, so a wrong recipe is fixed once in the tokens before the rest of the page copies it. Moving backgrounds stop when the visitor has reduced motion turned on and have a still image if the animation cannot run.

### Style catalog

The design system stage can draw candidate directions from StyleKit, a catalog of named visual styles (editorial, utilitarian, data-dense, and about 150 more; MIT licensed, by AnxForever), installed with the plugin as a list plus web-creator's own notes on when each style fits and when it is only a costume. It is not a skill and needs nothing installed. Claude writes your brief's constraints to `docs/style-constraints.json`, runs `scripts/stylekit-shortlist.mjs` to filter the catalog, and shows you three directions that really differ (checked by the same script before one is chosen), plus one direction made from your own material with no catalog style at all. That last option may win, and often should. You see the shortlist with the design system plan at the usual approval point; nothing new is asked.

Whatever is chosen is adapted, not copied: your brand colors and fonts win, the components are rebuilt in your stack, and `docs/design-system.md` records what was kept, changed, or rejected and why. The direction also has to pass the **paper-costume gate**: it names a specific thing from your business that it borrows from (the card a mechanic fills in, a printed timetable) and at least two ways that thing shapes the page's structure, not only its colors or fonts. A page that shows two or more of the usual AI tells together (cream paper with a serif and monospace numbers, decorative ruled lines, a row of identical cards, pill shapes everywhere, hard black shadows) is sent back before more pages are built. Without screenshots of the rendered page, the direction is reported as unproven.

To steer it, say in the brief which styles you want or never want, whether a brand look may be copied ("premium like Apple" counts only when you say it), and which styles your previous projects used, so the next one does not repeat them. A Figma, FigCraft, or images design source skips the catalog, and so does an existing site unless you ask for a new look. Claude may also fetch the full specification of the chosen style from stylekit.top when you say yes at the design approval, or, in an autonomous run, when the execution contract's `Network` line allows that fetch; otherwise it works from the installed list only. Allowing the fetch does not allow installing StyleKit's own tools, which is the `Companions` line's job.

To leave the catalog out entirely, write `Catalog styles allowed / forbidden: off` in the brief; the direction then comes from the two design passes alone.

### Real reference sites (Inspo)

You can also ask Claude to compare your direction with real websites from the Inspo archive (about 800 production sites, by Together AI, MIT licensed). It is **off unless you turn it on** in the brief's Visual direction (`Reference sites (Inspo archive): on`), because it has not yet been shown to make pages better: two real builds with Inspo's own tools came out badly, and a blind comparison (eval scenario 21) has still to run.

When it is on, the rules come from that failure review. Your own material comes first: Claude will not look at references until your photos, schedule, or product material are registered, or honestly labelled stand-ins are. A script lists candidate sites from your subject's industries and says plainly when the archive has few of them (most of it is software, AI, and online shops). Claude looks at each candidate's screenshots, desktop and phone, and writes down in `docs/design-system.md` whether it is accepted or rejected and why, for your subject. An accepted site lends one structural decision or a proportion (how large the type is, how much empty space there is), never its look, and the record says what was borrowed, what was rejected, and what cannot carry over because your material is different. Because a reference shows only one screen, Claude also writes how your page behaves as it scrolls: what stays fixed, what changes, what carries from one section to the next, and how the top of the page leads to the main action. The page is then checked on screenshots at 360, 768, and 1280 px before anyone calls it good.

Inspo's screenshots belong to the sites' designers, so web-creator only links to them; looking at them needs your yes at the design approval, or the contract's `Network` line in an autonomous run. If you installed Inspo's own MCP server yourself, its suggestions are treated the same way: as candidates, never as the decision.

### Moving data from an old site

When the new site replaces an old one that has content, customers, orders, or bookings, say so during the brief or run `/web-creator:data-migration` (for example "Pindahkan blog WordPress ini dan pertahankan URL-nya"). Claude writes `docs/data-migration.md` before any import runs:

- **Inventory and mapping.** What exists in the old system, what moves, what stays behind, and how each field and status maps. Every moved record keeps its old ID, so a re-run updates it instead of making a duplicate.
- **Quarantine.** A record that is duplicated, incomplete, or has a status nobody mapped is set aside with its reason, never guessed. You decide what happens to each one.
- **Dry run.** The import runs on a copy first, twice, and the counts must add up: created, updated, unchanged, skipped, and quarantined equal what the source had. Orders and payments are checked to the smallest unit of the currency, per order and in total.
- **Users.** Passwords are never moved in plain text. Users get a reset link or a magic link, or their old hashes move only when the new system supports the same safe algorithm. Admin rights are never given because a role name looks similar.
- **Old URLs.** Every public old URL gets a decision: a redirect straight to its new page, or a 410 you chose. Links and images inside moved content point to the new site.
- **Cutover and rollback.** A backup, a freeze window, a last delta run, checks, and the switch happen only with your yes, and the old system stays until the rollback deadline passes.

The rules are in `references/data-migration.md`, `migration-mapping.md`, and `migration-cutover.md`, and `references/data-migration-template.md` has a filled example. Exports with personal data stay out of Git and are deleted on a date you agree.

### Growth experiments

After launch, when you want more sign-ups, orders, or bookings, run `/web-creator:growth-experiments` or ask "Kenapa checkout banyak ditinggalkan dan apa yang harus diuji?". Claude writes `docs/experiments.md`:

- **Is a test possible?** An A/B test needs live traffic, verified events, and enough conversions. On a small site it would take months to show anything, so Claude says so and proposes a direct fix with before-and-after monitoring, or a few usability sessions, instead. As a rough guide, detecting a 20 % change needs about 400 conversions per variant.
- **One question at a time.** Each experiment has one hypothesis, one primary metric (an outcome such as completed orders, not clicks), and guardrails such as refunds, cancellations, or page speed that must not get worse.
- **Planned before it starts.** The sample size and the number of days are computed first, and the analysis date is fixed. Stopping early because a number looks good is how false wins happen.
- **Honest variants.** No fake countdowns, invented scarcity, pre-ticked add-ons, or claims without a source. Variants keep the same URL, accessibility, and speed as the original, and prices are always calculated on the server.
- **A decision you can defend.** A variant ships only when the result is clear and no guardrail was harmed. Otherwise the result is "inconclusive" or "iterate", and the losing code and its flag are removed by a set date.

Starting an experiment on real visitors, changing prices, and the final decision always wait for your yes. The rules are in `references/growth-experiments.md`, `experiment-design.md`, and `experiment-analysis.md`, and `references/experiments-template.md` has a filled example.

### Parallel mode

When at least two pages or features in the build plan are ready and do not touch the same files, Claude can build them at the same time with sub-agents, at most four per batch. It is faster but uses more quota, so Claude asks once before the first batch. After each batch, the main session checks the changes, runs build, lint, and test, and only then marks items as done. Brief, architecture, scaffold, design system, database schema, sign-in, core payments, 3D elements, and deploy are always done one after another. The two audits in `site-review` always run in parallel because that costs the same as running them in sequence. For a small site with two or three simple pages, sequential work is usually better. The rules are in `references/parallel.md`.

## 7. Companion plugins

web-creator uses skills from other plugins when they happen to be installed, and stays complete without them. It installs a plugin for you only in an autonomous run whose contract names it in a `may install` entry, with its source, pinned version, license, and hooks and MCP servers, and then exactly that version from that source; otherwise it never installs one. The full list and the rules are in `references/companions.md`. Three are worth installing:

| Plugin | What it adds | Install |
|---|---|---|
| playwright | A real browser for Claude: screenshots on phone and desktop sizes, keyboard testing, console errors, end-to-end tests | `/plugin install playwright@claude-plugins-official` |
| supabase | Supabase MCP tools (migrations, queries, advisors) and Postgres and row-level security best practices. Connect it to a development project only | `/plugin install supabase@claude-plugins-official` |
| security-guidance | Automatic warnings when code uses risky patterns | `/plugin install security-guidance@claude-plugins-official` |

After installing, run `/reload-plugins` or start a new session. For Supabase, follow the sign-in steps in `/mcp` and pick the development project.

Other companions are used when present, for example `dashboard-design` for admin panels, the official Figma plugin's skills for reading designs, `unslop` for a generic look, `meshy-3d-agent` for generating 3D models, the vercel plugin for deploying, and typescript-lsp or pyright-lsp for type checking. For a moving hero background that CSS cannot produce, two third-party plugins from iart.ai can help: motion-design-skills (skill `motion-background`) and webgl-animation-skills (skill `shader-glsl`). They are not in the official marketplace and their install was not tested with web-creator; read their repositories before installing (the commands are in the Version notes of `references/companions.md`). Static backgrounds need neither.

### For a better-looking site

Most AI-made sites look generic because the code is written before the look is decided, and nobody looks at the rendered page. web-creator fixes the order: the visual direction is planned and checked against your brief before any code, and the **first page** goes through a visual loop before any other page is built: screenshots at 360, 768, and 1280 px wide, a critique, a polish round, and screenshots again. In `quick` depth the loop is shorter (phone and desktop, one polish round). Fixes go into the design tokens and components, so the rest of the site inherits them.

Four companions make this loop much better. Install the ones you want yourself:

| Companion | Role in the loop | Install |
|---|---|---|
| frontend-design | Sets the visual direction from your subject and audience | `/plugin install frontend-design@claude-plugins-official` |
| playwright | Lets Claude open the page and take screenshots. Without a browser tool, Claude tells you the visual check was not done instead of claiming it passed | `/plugin install playwright@claude-plugins-official` |
| modern-web-guidance | Accessible patterns for dialogs, forms, and animation | `/plugin install modern-web-guidance@claude-plugins-official` |
| ui-design-review | Critique (`ui-review`) and polish (`ui-polish`) of the rendered page | Not in the official marketplace; install it from the marketplace you got it from |

To see what is available in a session, type `/` and look for the skill names, open `/plugin` and the **Installed** tab, or ask Claude "which design skills are available in this session?". Without any of them, web-creator still plans the direction, builds with tokens, and checks the code; you lose the critique of the rendered page.

When the advice of different tools conflicts, your brief and brand win, then accessibility and security, then `docs/stack.md`, then the design system, and only then a companion's suggestion. Two things are never used: impeccable's `live` mode and companion hooks that run on their own.

## 8. Optional MCP servers

The plugin registers no MCP server. Skills check whether Figma, FigCraft, or Blender tools exist in the session and take another path when they do not. Install only what you need. These steps were written from each project's documentation in December 2026; if a command fails, follow the linked page, which wins over this guide. Run the commands below in PowerShell or a terminal, not inside a Claude Code session. After installing any of them, start a new session and check with `/mcp` that the server is connected.

### Figma (to build from an existing design)

The official MCP server from Figma, which runs on Figma's servers. Documentation: <https://developers.figma.com/docs/figma-mcp-server/>

1. Install through the official Figma plugin (recommended, because it brings Figma's own skills):

   ```shell
   claude plugin install figma@claude-plugins-official
   ```

   Or register only the server:

   ```shell
   claude mcp add --transport http figma https://mcp.figma.com/mcp --scope user
   ```

2. In a Claude Code session, run `/mcp`, choose `figma`, then **Authenticate** and sign in in the browser.
3. During the brief, say the design is in Figma and paste frame links.

Tool usage limits depend on your Figma plan.

### FigCraft (an open-source alternative to Figma)

FigCraft is made by the ArtCraft team and is still in alpha. MCP documentation: <https://github.com/storytold/figcraft> (the `docs/mcp.md` file).

1. Install the FigCraft app from the releases page: <https://github.com/storytold/figcraft/releases>
2. Get `figcraft-cli`. The documentation only mentions the Linux AppImage as bundling it. On Windows, build it yourself with Rust (<https://rustup.rs>), unless the installer you downloaded already includes `figcraft-cli.exe`:

   ```shell
   git clone https://github.com/storytold/figcraft
   cd figcraft
   cargo build --release -p figcraft-cli
   ```

   The result is `target\release\figcraft-cli.exe`. It is not added to PATH, so register it with its full path.
3. In FigCraft, open **Preferences › AI agents…** and tick **Let AI agents use this window**.
4. Register it with Claude Code. The agent folder is the only folder the MCP server may read and write; the documentation uses `Documents\ArtCraft\Agents\FigCraft` as an example:

   ```shell
   claude mcp add figcraft --scope user -- <path>\figcraft\target\release\figcraft-cli.exe mcp --automation-read-root <agent folder> --automation-write-root <agent folder>
   ```

5. Save your `.figcraft` design files in that agent folder and open them in FigCraft.

FigCraft edit links work like a password for that file. Do not share them publicly.

### Blender (to create or clean up 3D models)

A Blender MCP server runs Python code inside Blender. Save your work before using it and work on a copy of the file. There are two options.

**Recommended to start: `mcp-for-blender`** (a community project, formerly named `blender-mcp`). Needs Blender 3.0 or newer, Python 3.10 or newer, and uv (<https://docs.astral.sh/uv/>). Repository: <https://github.com/ahujasid/mcp-for-blender>

1. Add the server with safe mode on, then install the Blender add-on:

   ```shell
   claude mcp add blender --scope user -e BLENDER_MCP_SAFE_MODE=1 -e DISABLE_TELEMETRY=true -- uvx mcp-for-blender
   uvx mcp-for-blender install-addon
   ```

   `BLENDER_MCP_SAFE_MODE=1` checks every script before it runs and blocks risky code (direct file access, running other programs, network access). `DISABLE_TELEMETRY=true` turns off usage tracking. `--scope user` makes the server available in every project folder.

   The project also offers a one-line setup (`uvx mcp-for-blender setup`, or its install script). It configures the MCP clients it finds, but safe mode stays off by default. If you used it, find the server it added with `claude mcp list`, remove it with `claude mcp remove <name>`, and add it again with the command above.
2. Open Blender. The add-on server starts on its own; to make sure, press `N` in the 3D viewport, open the **MCP for Blender** tab, and click **Start MCP Server** if it is not running.

**Official alternative: Blender MCP from Blender Lab** (Blender Foundation). Needs Blender 5.1 or newer. It has no safe mode yet, so use it on a copy of the file.

1. Download and install the add-on from <https://www.blender.org/lab/mcp-server/> (drag the file into Blender, or Preferences > Add-ons > Install from Disk), enable it, then start its server.
2. Register it with Claude Code. According to a third-party guide (not verified against the official page):

   ```shell
   git clone https://projects.blender.org/lab/blender_mcp.git
   cd blender_mcp\mcp
   uv sync
   claude mcp add blender-lab --scope user -- uv --directory <path>\blender_mcp\mcp run blender-mcp
   ```

   If the official page describes a different method, follow the official page.

### Sculta (geometric 3D models from code, without Blender)

A code-based 3D modeling engine, licensed GPL-3.0-or-later: <https://github.com/wrong-nebula/sculta>. Good for packaging, simple furniture, and 3D logos or text; not suited to organic shapes. Needs Node.js.

```shell
claude mcp add sculta --scope user -- cmd /c npx -y -p sculta-3d@0.4.6 sculta-mcp
```

On macOS or Linux, drop `cmd /c`. The version is pinned (0.4.6 was the latest when this was written); change it on purpose when you want to update. Sculta is only a tool for producing GLB files; never install it as a dependency of the website.

## 9. What Claude will and will not do on its own

These rules are built into the skills.

- It never asks for, shows, or types passwords, API keys, or tokens in the chat. You sign in to services yourself, and secret values go only into environment variables that you fill in.
- It does not deploy to production, buy a domain, or set production payment keys without your explicit approval. `deploy` only runs when you call it, and in a guided run it deploys a preview before production. The exceptions are the preview of an autonomous run, which Claude deploys only to the host and project named in the contract you approved, never with a production flag and never to your domain, and, in `autonomous-production`, the production deploy you ask Claude for, only to the target in the contract, with its backup and rollback.
- It does not install plugins, MCP servers, Blender add-ons, or system packages for you. It tells you what would help and continues without it. The one exception is a companion you named in a `may install` entry of an approved autonomous contract, with its source, pinned version, license, and hooks and MCP servers: Claude installs exactly that and stops when anything differs. Inspo's MCP server is never installed.
- Other plugins' hooks do not override these rules. If another plugin injects an instruction such as "start immediately without questions" or reports design findings after each edit, Claude keeps the brief and approval steps, shows design findings to you as suggestions, and tells you once which plugin's instruction it set aside. It cannot turn those hooks off; if they keep getting in the way, disable that plugin for the project in `/plugin`.
- It writes and changes files with its file tools, not shell commands, so your diff view and safety hooks see every change, and it keeps logs and temporary files inside the project folder.
- Tools that can change a database (such as the Supabase MCP) are connected to development only.
- It does not import data into production, switch DNS for a cutover, delete old data or exports, or start an experiment on real visitors without your yes, and it never moves a password in plain text.
- It never starts a background process or a schedule outside your project. Scheduled checks are files in your own repository (a GitHub Actions workflow and `dependabot.yml`) that it writes only after you agree, and restores, rollbacks, and key rotations on the live site wait for your approval step by step.
- Audits only report. The two auditor agents have only read and search tools, so they cannot run commands or change files; the commands an audit may run (tests, lint and build without fix options, dependency audits without fix options) are listed in the audit skills. Fixes happen in `site-review` after you choose which findings to fix.
- A stage is only called done after its check command (build, lint, test, or a browser check) has run in the session and passed. If a fix fails three times, Claude stops and discusses it with you instead of trying more of the same.
- It does not invent prices, numbers, testimonials, client logos, or reviews, and it does not publish a photo, video, font, or file without a recorded source and license. Missing content stays a visible `TODO(content)`, which the production check refuses unless you decided to publish it.
- Each page or feature report ends with what was deliberately skipped or not yet checked, so shortcuts are visible. Shortcuts in the code are marked `TODO(shortcut)` with the condition for upgrading them.

## 10. Testing the plugin

Use these steps after changing the plugin, or to check that an install works. Replace the paths with your own.

1. Validate the plugin:

   ```shell
   claude plugin validate <path>/web-creator
   ```

   Expected: `Validation passed`.
2. Open an empty test folder and load the plugin for one session:

   ```shell
   mkdir test-site
   cd test-site
   claude --plugin-dir <path>/web-creator
   ```

   To load every plugin in a folder of plugins at once: `claude --plugin-dir <folder of plugins>` (Claude Code v2.1.265 or newer).
3. In the session, check that it loaded:
   - Type `/web-creator:` and make sure all twenty skills appear.
   - Run `/agents` and make sure the four web-creator agents are listed.
   - Run `/plugin`, open the **Installed** tab to see the components, and the **Errors** tab if something failed to load.
4. Try the flow with different kinds of website to see the plugin adapt, for example:

   ```text
   /web-creator:new-site a landing page for a yoga class
   /web-creator:new-site a marketplace where people offer and look for services
   ```

   Try both stack paths: answer "pick for me" in one session, and name your own stack (for example Laravel) in another to make sure your choice is used. For the optional paths, say "the design is in Figma" (with a frame link) or "the design is in FigCraft" (with a file and frame name), or ask for one 3D element and run `/web-creator:add-3d`. Without the MCP server, Claude should explain the other options rather than stop.
5. When editing plugin files while a session is running, run `/reload-plugins`. It reloads the changes without a restart and prints one `Reloaded:` line with the component counts. Then call the changed skill again to make sure the change was picked up.
6. Optional trigger check after changing a skill's `description`: write three requests that should pick the skill and one near miss that should pick its neighbor (the skill named in its "Not for" clause). In a fresh session with the plugin loaded, send each request without naming a skill and note which skill Claude picks. A description that loses its near miss needs a sharper "Not for" clause.
7. For a repeatable version of steps 4 and 6, use the files in [`evals/`](../evals/README.md): 22 fixed scenarios with prepared answers, a scoring rubric, and skill trigger test cases (at least three requests and one near miss per skill) with a runner that uses your signed-in Claude Code. The trigger tests and scenario 1 have run once, on v0.29.2; the other scenarios are written but have not been run yet.

### How the skills are written

Every skill description ends with a "Not for ... (use X)" clause naming the neighboring skill, so two skills do not compete for one request. Each skill has one **Gotchas** section written as symptom, cause, and fix, and each workflow ends with a check Claude runs itself and the result that counts as a pass. Facts that go stale quickly (library versions, CLI flags, skill names of other plugins) are kept in dated **Version notes** sections so they are easy to refresh. Keep these conventions when adding a skill or a reference file.

## 11. Limitations

Read these before relying on the plugin for real work.

- **Which skill runs depends on the model.** When you describe a task without naming a skill, Claude picks one from the skill descriptions, and a smaller model picks worse. In the first trigger test (v0.29.2, [report](../evals/results/2026-12-13-v0.29.2-triggers.md)), Haiku picked the right skill for 76 of 102 requests; in 20 of its 26 misses it picked none and started the work itself, skipping the brief, the approvals, and the checks a skill brings. Opus picked the right skill, as its first step, for 16 of the 17 requests Haiku missed twice. Opus was not run on all 102 requests and Sonnet was not measured, so no score is claimed for them. With a small model, or whenever Claude starts working without saying which web-creator skill it uses, name the skill yourself: `/web-creator:new-site` to start or continue a site, or the skill for the stage (for example `/web-creator:site-review`).

- **Not yet tested end to end on a real project.** The plugin passes `claude plugin validate --strict` and loads correctly. One trial run in December 2026 (version 0.10.0 to 0.14.0) built a one-page site from brief to audit and fixes; its findings shaped version 0.19.0, but deploy, multiple-choice prompts, Figma, 3D, and the backend path were not part of it, and the 0.19.0 changes have not been run yet. No website has yet been built from brief to production with it. Expect rough edges in the first projects, and review each stage's output instead of approving automatically. The depth modes, the evidence columns, and the decision log (v0.15.0) and the first-page visual loop (v0.16.0) are written but not yet tried on a real project.
- **Operations, analytics, privacy, content editing, and email (v0.21.0) are written, not tested.** The service facts in those references were checked on 11 December 2026, but no site has run `operate` yet, and none of the named services or CMS tools was installed by the plugin. The privacy checklist helps you prepare for a legal adviser; it does not replace one.
- **Stack guides vary in depth.** The Next.js + Supabase guide is the most detailed. The others are starting points, and commands and versions change. Before running a generator, Claude checks `--help` and uses only flags that exist. For a stack without a ready guide, Claude writes one from the official documentation and marks anything unproven as `NOT VERIFIED`. The SvelteKit and Nuxt guides (v0.22.0) are the only ones written from a real scaffold run (create, build, type check, lint, and one test on 11 December 2026); pages, databases, and deploy were not part of that run. There is no WordPress or Shopify guide: neither could be set up in the test environment, so the plugin claims no commands for them.
- **New profiles and modules are written, not tested.** Booking, courses, and events profiles, the four modules, and the shipping, maps, file storage, and multilingual references (v0.22.0) have not been used on a real project. Two database rules in them (the booking overlap constraint and the search queries) were run in an in-memory PostgreSQL and on a local PostgreSQL 16, not on a hosted database.
- **Release and risk checks (v0.23.0) are partly proven.** The visual regression setup, the weak-phone slowing, the migration rollback and restore drills, the light load test commands, and the reconciliation query were each run on 11 December 2026 on small test projects and a local PostgreSQL 16 (details in each reference's Version notes). They have not been used on a real site, Firefox and WebKit were not available for the checks, and no payment provider's API or hosted database was called. The threat model is a review method and catalog; it is checked per project by tests, not by the plugin.
- **Content and assets (v0.27.0) are written, not tested.** The `content-and-assets` skill, the asset registry, and `validate-content-assets.mjs` pass their own tests on sample documents, and the skill's six trigger cases ran once in the first trigger test (v0.29.2, Haiku: 5 of 6 passed), but scenario 16 has not been run, and no real site has used them yet. The validator checks structure and recorded statuses: it cannot tell whether a license or a permission you recorded is real, so keep the documents that prove them.
- **Data migration and growth experiments (v0.28.0) are written, not tested.** Both skills, their validators, and the sandbox pass their tests: the import sandbox moves a made-up store and blog with quarantine, resume, re-runs, and redirects, the upsert SQL was run on a local PostgreSQL 16, and the sample size, confidence interval, and sample ratio functions match SciPy. Their trigger cases ran once in the first trigger test (v0.29.2, Haiku: 6 of 7 for `data-migration`, 3 of 7 for `growth-experiments`), but scenarios 17 and 18 have not been run, no real migration has used the skill, and no real experiment has been run with it. Both are used only when a project needs them.
- **The autonomous modes (v0.29.0) are written, not tested.** The execution contract, the unified stop conditions, the run log, the bounded repair loop, the preview deploy by Claude, and the production deploy on request are instructions, and `validate-execution-contract.mjs` passes its tests on sample briefs and run logs. The five trigger cases for the modes ran once in the first trigger test (v0.29.2, Haiku): four passed, and in the fifth Claude tried to start `deploy`, which Claude Code refused, as it should. Scenario 19 has not been run, and no website has been built to a preview, or deployed to production on request, in these modes. Claude cannot see its own quota use, so the cost budget covers money paid to others, not model usage. The contract, the budgets, and the stops are instructions, not a lock, and the run log is written by Claude itself; its one mechanical gate, that Claude cannot start `deploy` on its own, is passed on purpose by the preview deploy. At depth `full` (sign-in, money, or stored personal data), an autonomous run keeps one approval: Claude stops once for you to approve the architecture summary, where the money, personal data, sign-in, and security decisions are made. Watch the first autonomous runs, read the run log, and look at the preview yourself. v0.29.1 fixed contradictions that an audit of the instructions found (which mode "keep going" is, which approvals it keeps, how bans are written in the contract); those fixes are also written, not tested.
- **The style catalog (v0.29.2) is written, not tested.** The shortlist script and the project checks pass their tests and ran on four sample briefs, but scenario 20 has not been run, and the paper-costume gate has not yet been shown to change a rendered page. The first real build with the catalog kept to every rule on paper and still looked like a pasted-on costume; that is why the gate exists. Treat a catalog direction as a candidate to challenge, not as proof the site will look good. A project whose design system was written before this version fails `check-project.mjs` until its `## Style direction` record is added.
- **Reference sites from Inspo (v0.29.4) are off by default and not tested.** Nothing runs unless the brief turns them on. Scenario 21, the blind comparison with no catalog and with StyleKit, has not been run, and no site has been built with references yet; the two real builds its rules come from used Inspo's own tools, and both came out badly. The plugin holds facts about the sites, not screenshots: Claude only links to them and looks at them after your yes, or the contract's `Network` line in an autonomous run, and without that every candidate is rejected as unseen. The candidate script has run on one sample query, and most of the archive is software, AI, and online shops, so a local business may find few candidates that fit.
- **Audits are not a professional security assessment.** They catch common mistakes in sign-in, authorization, data access, payments, and secrets. For a site that handles money or personal data at scale, also get a review from a person who does security work.
- **Payments have two worked examples.** Xendit and Stripe are covered in detail. Other providers follow the same adapter pattern but need their documentation read during the build.
- **Parallel mode costs more.** It uses more quota than sequential work, and a wrong file boundary in a batch can cause conflicting edits. The main session checks every batch, but a small site rarely benefits.
- **FigCraft is alpha software**, and on Windows its CLI has to be built from source. Its MCP tool names may change.
- **The Blender Lab MCP registration steps come from a third-party guide** and have not been verified against the official page.
- **3D adds weight and risk.** Even optimized models cost load time and battery on phones, and generated models need checking for topology, scale, and license before use.
- **Companion skill names can change** when those plugins are updated. The plugin matches against the skills present in the session, so a renamed companion is simply skipped.
- **Project document headings stay in English** even when you work in another language, because the skills find sections by their headings.
