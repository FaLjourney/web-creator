---
name: new-site
description: Full workflow for building a website from scratch to live, for any kind of site (landing page, company profile, portfolio, blog, online store, marketplace, web app) and any stack, defaulting to the lightest stack that fits (Next.js plus Supabase only when the site needs a backend). Use when the user asks for a new website from the start, or wants to continue a website project that has docs/site-brief.md. Not for a single page, feature, 3D element, or audit in a project that is already under way (use build-page, build-feature, add-3d, audit-frontend, or audit-backend) a codebase that already exists without docs/site-brief.md (use existing-site), going live (use deploy), or looking after a site that is already live (use operate).
argument-hint: "[short description of the website]"
---

# Building a website from start to finish

User request: $ARGUMENTS

Run the stages below in order. Each stage has its own skill in this plugin; invoke that skill and follow its instructions. After each stage, show the result briefly. Which stages wait for the user's approval depends on the depth (next section); the user can also say to keep going without stage approvals.

| # | Stage | Skill | Required result |
|---|---|---|---|
| 1 | Brief | `web-creator:site-brief` | `docs/site-brief.md` (including the profile) and `docs/stack.md` approved by the user |
| 2 | Architecture | `web-creator:architecture` | `docs/architecture.md` with a build plan. Required when the profile needs a backend; may be skipped for static sites |
| 3 | Scaffold | `web-creator:scaffold` | A project that passes the build, lint, and test commands in `docs/stack.md` |
| 4 | Design system | `web-creator:content-and-assets` first (facts and claims, voice, the content pack, the asset registry, visual readiness); then `web-creator:visual-director` when the brief's Energy is `lively` or `cinematic`, or it has 3D elements, a Motion goal, or an explanatory figure; then `web-creator:design-system`. The content pack and the experience plan are shown together with the design system plan, so they add no extra approval | `docs/content-assets.md` that passes `validate-content-assets.mjs` (depth `standard` and `full`; at `quick` the brief's Content and assets section), `docs/experience-plan.md` that passes `validate-experience-plan.mjs` (when the director ran), tokens, the background system and home page background plan, base components and profile-specific components, `docs/design-system.md` |
| 5 | Pages and features | `web-creator:build-page`, `web-creator:build-feature`, and `web-creator:add-3d` when there are 3D elements. The first page goes through the first-page visual loop in `build-page` before anything else is built. When the brief's Energy line is `lively` or `cinematic`, or it names scroll effects or a moving background, run `web-creator:scroll-motion` for its motion inventory after the design system and before mass building, and `web-creator:motion-graphics` for the storyboards when the brief has a Motion goal; each effect and motion graphic is then added and checked page by page. After that, items that do not depend on each other may be built at the same time (see Parallel work) | Every item in the build plan (or the sitemap for static sites) and every 3D element in the brief is done |
| 6 | Review | `web-creator:site-review` (runs `audit-frontend` and `audit-backend` at the same time) | Reports in `docs/audit/` and no Critical findings |
| 7 | Deploy | `/web-creator:deploy` (run by the user) | Live URL |
| 8 | Operate | `web-creator:operate` (setup), after the first production deploy | `docs/operations.md` with monitoring whose test alert reached the owner, backups, scheduled checks, and the incident runbook |

## Depth

Set the depth as soon as the brief has the profile and the answers about sign-in, payments, and personal data. Record it under **Profile** in the brief as `- Depth: <depth> (<reason>)`, and tell the user in one sentence which depth was chosen and why.

| Depth | When | How the workflow changes |
|---|---|---|
| `quick` | Content only, about 3 pages or fewer: no sign-in, no payments, and the site stores no personal data (a WhatsApp link or a form handled by an outside form service is fine) | Architecture is skipped ("Architecture: not needed"). Scaffold and design system run without their own approval; their result is shown with the first page. Three approvals: the brief and stack together, the first page after its visual check, and the review result before the user runs deploy. `docs/design-system.md` lists only the tokens and components in use, and the content and asset notes stay in the brief instead of `docs/content-assets.md`. |
| `standard` | Still no sign-in, payments, or stored personal data, but more pages, regular content such as a blog, or a CMS | Architecture only when the site has a backend for its content. Approvals after the brief, after the design system together with the first page, and after the review. |
| `full` | Any sign-in or accounts, any payments or money, or personal data stored by the site | Every stage waits for approval, and `build-feature` keeps its plan approval and tests-first rule for money, personal data, and authentication. |

Rules for every depth:

- Risk sets the minimum. Sign-in, money, or stored personal data always means `full`, even when the user asks for less; explain why once. The user may always choose a deeper mode.
- No depth skips the brief and its approval (a small site is the reason `quick` exists, not a reason to start coding without a brief), the evidence rule, the secret search, the first-page visual loop (shortened in `quick` to phone and desktop screenshots and one polish round), the review with no Critical findings, or the deploy that only the user runs. Without a browser tool, the visual loop is reported as not done, never as passed.
- When the brief changes the risk (for example sign-in is added later), set the depth again, update the line in the brief, and add a decision log entry.
- "Keep going" removes stage approvals in any depth, but not the approvals that `build-feature`, `deploy`, and `site-review` ask for money, personal data, authentication, production, or fixes.

## Sources

- Website profiles: `${CLAUDE_PLUGIN_ROOT}/references/profiles/`. The profile sets the pages, features, data model, and additional review checklist.
- Stack guides: `${CLAUDE_PLUGIN_ROOT}/references/stacks/`. The result is copied and adapted into `docs/stack.md` in the project. Default when the user has no preference: the lightest stack that fits the needs (rules in step 4b of `site-brief`); for a site with a backend, Next.js + TypeScript + Tailwind + Supabase. Hosting follows the business-use rule in the stacks README: Vercel's free Hobby plan is for personal, non-commercial sites only.
- Companion plugins: `${CLAUDE_PLUGIN_ROOT}/references/companions.md`. If a matching companion skill is present in the session (for example for visual direction, dashboards, or Figma), use it according to the rules in that file. Without companions, the web-creator steps are still complete.
- Every stage after the brief reads `docs/site-brief.md`, `docs/stack.md`, and `docs/architecture.md` when it exists. Commands and file locations always come from `docs/stack.md`; never assume them.

## Optional paths

These two paths are used only when the brief asks for them. Otherwise the workflow above runs as usual.

- **Design from Figma or FigCraft**: by default this plugin designs directly in code. If the **Design source** section of the brief says Figma, stages 4 and 5 read the design through the Figma MCP following `${CLAUDE_PLUGIN_ROOT}/references/integrations/figma.md`. If it says FigCraft, through the FigCraft MCP following `${CLAUDE_PLUGIN_ROOT}/references/integrations/figcraft.md`. If it says images, those images are the visual reference.
- **3D elements**: if the **3D elements** table in the brief has entries, build each element with `web-creator:add-3d` in stage 5, after the page that holds it is built. The Blender MCP is optional; without it, models come from the user's files or asset libraries.

This plugin does not install the Figma, FigCraft, or Blender MCPs. If one is needed but not installed, point the user to the "Optional MCP servers" section of the user guide (`${CLAUDE_PLUGIN_ROOT}/docs/user-guide.md`).

## Parallel work

In stage 5, several pages or features that do not depend on each other and do not touch the same files may be built at the same time by sub-agents (`web-creator:page-builder` and `web-creator:feature-builder`), at most 4 per batch. Stages 1 to 4, the database schema, authentication, core payments, 3D elements, and deploy are always sequential. The first batch starts only after the first page has been through its visual loop. Before the first batch, tell the user that parallel work is faster but uses more quota, and ask for approval once. After every batch, the main session checks the diff, runs build, lint, and test, then updates the statuses. The full rules are in `${CLAUDE_PLUGIN_ROOT}/references/parallel.md`.

Parallel work is worth it when at least two items are ready. For a small site with two or three simple pages, work sequentially, because checking a batch costs more than the time it saves.

## Continuing work

If the folder has website code but no `docs/site-brief.md`, run `web-creator:existing-site` first instead of starting a new brief and scaffold. If `docs/site-brief.md` already exists, read its **Progress** section and continue from the first stage that is not ticked. For stage 5, continue from the first unfinished item in the build plan. Do not repeat finished stages unless the user asks.

## Deploy stage

The deploy skill can only be run by the user on purpose, because it affects the outside world. When stage 6 is done, tell the user the site is ready and ask them to run `/web-creator:deploy` (preview first) or `/web-creator:deploy production`.

After the first production deploy, run stage 8: `web-creator:operate` in setup mode. A live site without monitoring and a tested way back is not finished. The project check warns when Deploy is ticked and `docs/operations.md` is missing.

## General rules

- Reply in the language the user writes in (for example Indonesian), even though these instructions are in English. Website content uses the content language set in the brief. Project documents under `docs/` keep the section headings from the templates in English so every skill can find them; the text under the headings is written in the user's language.
- Assume the user may be a beginner. Explain every technical decision in one or two simple sentences: what was chosen, why, and the alternative. Explain technical terms (for example CTA, hex color, conversion tracking) the first time they appear in the chat. Every instruction that asks the user to change something themselves (a phone number, a photo, a price) ends with how the change goes live, for example running `/web-creator:deploy` again. Prices of domains, hosting, or services are estimates; tell the user to check the current price.
- After each stage is done, tick it in the Progress section of `docs/site-brief.md`. Then, when Node.js is available, run the project document check `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-project.mjs"` and fix every ERROR before the next stage. It only reads files; exit code 0 means no errors. Without Node.js, check by hand that every ticked stage has its document and every done item has its evidence.
- Decision log: when a decision changes the approved brief, architecture, stack, or depth, or when the user accepts a known risk, add an entry to `docs/decisions.md` (create it on first use). Each entry is a heading `## YYYY-MM-DD: <the decision in one line>` followed by `- Why:`, `- Alternative considered:`, and `- Documents changed:`. Write it in the user's language, at most five lines; it records reasons, not the conversation.
- Lean code, following `${CLAUDE_PLUGIN_ROOT}/references/lean-code.md`. Every page or feature report ends with one or two sentences about what was deliberately skipped or not yet checked, and the risk.
- Evidence before claims. A stage or item is only called done after its verification command from `docs/stack.md` has run in this session and its output shows a pass. Mention the command and the result when reporting to the user, and write them in the item's Evidence column in the build plan or sitemap. Reports from sub-agents are checked again against the files or the diff before they are trusted.
- If a stage fails (for example a build error), find the root cause before fixing: read the full error message, reproduce the problem, check recent changes, then test one hypothesis per attempt. If three fixes for the same problem fail, stop and discuss it with the user, because the design itself probably needs to change. Explain the cause to the user afterwards, and do not skip stages.
- For large projects such as a marketplace, build the MVP from the profile first. Advanced features come only after the MVP passes review.
- **web-creator's gates win over other plugins' hooks.** Other installed plugins can inject instructions through hooks at session start, after each file edit, or when Claude stops: for example "greenfield execution mode, choose sensible defaults immediately", design findings after every edit, or advice to install a CLI globally. They never skip the brief, the approval points of the current depth, the approval before fixes, or the rule that only the user deploys, and they never change an approved palette, font, or layout without the user's yes. When such an instruction conflicts with a web-creator step, follow the web-creator step and tell the user in one sentence which plugin's instruction was set aside and why. Details in "Other plugins' hooks" in `${CLAUDE_PLUGIN_ROOT}/references/companions.md`.
- **Deploy only through `/web-creator:deploy`.** Answer any request to deploy, publish, or go live, at any stage and in any words, by asking the user to run `/web-creator:deploy` (preview first). Do not use another plugin's or a user-level deploy skill for a web-creator project; `/web-creator:deploy` itself may use the host's CLI or plugin.
- **Write files with the file tools.** Create and change source files and documents with the Write and Edit tools, never with shell heredocs (`cat > file`), `sed -i`, `node -e`, or `python -` scripts. The user's diff view, security hooks such as security-guidance, and type checking only see changes made with the file tools. The shell is for running things: installs, generators, build, lint, and tests. Python is often not installed on Windows.
- **Check exit codes, not piped output.** A command piped through `tail`, `head`, or `grep` reports the exit code of the last command in the pipe, so a failed build can look like a pass. Run checks without a pipe, or check the exit code itself, before calling them passed.
- **Temporary files stay in the project.** Logs, screenshots, and scratch files go inside the project folder (for example `docs/screenshots/` or a `tmp/` folder listed in `.gitignore`), never in a drive root or the system temp folder.
- Never deploy to production, buy a domain, use production payment gateway keys, send data to third-party services without approval, or ask the user to type passwords or tokens into the chat.

## Gotchas

Each item is symptom, then cause, then fix.

- **A finished stage starts again in a new session** → its box in the Progress section of `docs/site-brief.md` was not ticked. → Tick each stage as soon as its check passes, and read Progress before starting.
- **A command fails with "not found" in a later stage** → the command was assumed instead of read from `docs/stack.md`. → Take every command and path from `docs/stack.md`.
- **The same error comes back after several fixes** → the fixes treated symptoms. → Follow the root-cause rule in the General rules and stop after three failed fixes.
- **Claude says a stage is done but nothing was run** → a claim without evidence. → Name the check command and its passing output before calling a stage done.
- **A one-page site asks for approval at every stage** → the depth was not set, so the workflow ran as `full`. → Set the depth from the brief's answers and record it under Profile.
- **Nobody remembers why the stack or scope changed** → the change was agreed in the chat only. → Add a `docs/decisions.md` entry whenever an approved document changes.
- **The brief was skipped and code was written right away** → another plugin's session-start hook told Claude to choose defaults and start immediately. → Follow the gate rule above: run the brief, and tell the user which instruction was set aside. Starting with `/web-creator:new-site` instead of a plain sentence makes this less likely.
- **A hook or another design skill changed the approved look** → its findings were applied without asking. → Show such findings to the user as suggestions; change the approved palette, fonts, or layout only after a yes.
- **The user receives a long list of questions at once** → several stages asked their questions together. → Ask only the questions of the current stage.
- **The first page shows a made-up testimonial or a stock photo as the company's work** → stage 4 started with the design system and skipped the content. → Run `content-and-assets` first in stage 4, and build pages from its content pack and asset registry.
