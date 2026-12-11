---
name: new-site
description: Full workflow for building a website from scratch to live, for any kind of site (landing page, company profile, portfolio, blog, online store, marketplace, web app) and any stack, with Next.js + Supabase as the default. Use when the user asks for a new website from the start, or wants to continue a website project that has docs/site-brief.md. Not for a single page, feature, 3D element, or audit in a project that is already under way (use build-page, build-feature, add-3d, audit-frontend, or audit-backend) or for going live (use deploy).
argument-hint: "[short description of the website]"
---

# Building a website from start to finish

User request: $ARGUMENTS

Run the stages below in order. Each stage has its own skill in this plugin; invoke that skill and follow its instructions. At the end of each stage, show the result briefly and ask the user for approval before moving on, unless the user has said to keep going.

| # | Stage | Skill | Required result |
|---|---|---|---|
| 1 | Brief | `web-creator:site-brief` | `docs/site-brief.md` (including the profile) and `docs/stack.md` approved by the user |
| 2 | Architecture | `web-creator:architecture` | `docs/architecture.md` with a build plan. Required when the profile needs a backend; may be skipped for static sites |
| 3 | Scaffold | `web-creator:scaffold` | A project that passes the build, lint, and test commands in `docs/stack.md` |
| 4 | Design system | `web-creator:design-system` | Tokens, base components and profile-specific components, `docs/design-system.md` |
| 5 | Pages and features | `web-creator:build-page`, `web-creator:build-feature`, and `web-creator:add-3d` when there are 3D elements. Items that do not depend on each other may be built at the same time (see Parallel work) | Every item in the build plan (or the sitemap for static sites) and every 3D element in the brief is done |
| 6 | Review | `web-creator:site-review` (runs `audit-frontend` and `audit-backend` at the same time) | Reports in `docs/audit/` and no Critical findings |
| 7 | Deploy | `/web-creator:deploy` (run by the user) | Live URL |

## Sources

- Website profiles: `${CLAUDE_PLUGIN_ROOT}/references/profiles/`. The profile sets the pages, features, data model, and additional review checklist.
- Stack guides: `${CLAUDE_PLUGIN_ROOT}/references/stacks/`. The result is copied and adapted into `docs/stack.md` in the project. Default when the user has no preference: Next.js + TypeScript + Tailwind + Supabase, deployed to Vercel.
- Companion plugins: `${CLAUDE_PLUGIN_ROOT}/references/companions.md`. If a matching companion skill is present in the session (for example for visual direction, dashboards, or Figma), use it according to the rules in that file. Without companions, the web-creator steps are still complete.
- Every stage after the brief reads `docs/site-brief.md`, `docs/stack.md`, and `docs/architecture.md` when it exists. Commands and file locations always come from `docs/stack.md`; never assume them.

## Optional paths

These two paths are used only when the brief asks for them. Otherwise the workflow above runs as usual.

- **Design from Figma or FigCraft**: by default this plugin designs directly in code. If the **Design source** section of the brief says Figma, stages 4 and 5 read the design through the Figma MCP following `${CLAUDE_PLUGIN_ROOT}/references/integrations/figma.md`. If it says FigCraft, through the FigCraft MCP following `${CLAUDE_PLUGIN_ROOT}/references/integrations/figcraft.md`. If it says images, those images are the visual reference.
- **3D elements**: if the **3D elements** table in the brief has entries, build each element with `web-creator:add-3d` in stage 5, after the page that holds it is built. The Blender MCP is optional; without it, models come from the user's files or asset libraries.

This plugin does not install the Figma, FigCraft, or Blender MCPs. If one is needed but not installed, point the user to the "Optional MCP servers" section of the user guide (`${CLAUDE_PLUGIN_ROOT}/docs/user-guide.md`).

## Parallel work

In stage 5, several pages or features that do not depend on each other and do not touch the same files may be built at the same time by sub-agents (`web-creator:page-builder` and `web-creator:feature-builder`), at most 4 per batch. Stages 1 to 4, the database schema, authentication, core payments, 3D elements, and deploy are always sequential. Before the first batch, tell the user that parallel work is faster but uses more quota, and ask for approval once. After every batch, the main session checks the diff, runs build, lint, and test, then updates the statuses. The full rules are in `${CLAUDE_PLUGIN_ROOT}/references/parallel.md`.

Parallel work is worth it when at least two items are ready. For a small site with two or three simple pages, work sequentially, because checking a batch costs more than the time it saves.

## Continuing work

If `docs/site-brief.md` already exists, read its **Progress** section and continue from the first stage that is not ticked. For stage 5, continue from the first unfinished item in the build plan. Do not repeat finished stages unless the user asks.

## Deploy stage

The deploy skill can only be run by the user on purpose, because it affects the outside world. When stage 6 is done, tell the user the site is ready and ask them to run `/web-creator:deploy` (preview first) or `/web-creator:deploy production`.

## General rules

- Reply in the language the user writes in (for example Indonesian), even though these instructions are in English. Website content uses the content language set in the brief. Project documents under `docs/` keep the section headings from the templates in English so every skill can find them; the text under the headings is written in the user's language.
- Assume the user may be a beginner. Explain every technical decision in one or two simple sentences: what was chosen, why, and the alternative. Explain technical terms the first time they appear.
- After each stage is done, tick it in the Progress section of `docs/site-brief.md`.
- Lean code, following `${CLAUDE_PLUGIN_ROOT}/references/lean-code.md`. Every page or feature report ends with one or two sentences about what was deliberately skipped or not yet checked, and the risk.
- Evidence before claims. A stage or item is only called done after its verification command from `docs/stack.md` has run in this session and its output shows a pass. Mention the command and the result when reporting to the user. Reports from sub-agents are checked again against the files or the diff before they are trusted.
- If a stage fails (for example a build error), find the root cause before fixing: read the full error message, reproduce the problem, check recent changes, then test one hypothesis per attempt. If three fixes for the same problem fail, stop and discuss it with the user, because the design itself probably needs to change. Explain the cause to the user afterwards, and do not skip stages.
- For large projects such as a marketplace, build the MVP from the profile first. Advanced features come only after the MVP passes review.
- Never deploy to production, buy a domain, use production payment gateway keys, send data to third-party services without approval, or ask the user to type passwords or tokens into the chat.

## Gotchas

Each item is symptom, then cause, then fix.

- **A finished stage starts again in a new session** → its box in the Progress section of `docs/site-brief.md` was not ticked. → Tick each stage as soon as its check passes, and read Progress before starting.
- **A command fails with "not found" in a later stage** → the command was assumed instead of read from `docs/stack.md`. → Take every command and path from `docs/stack.md`.
- **The same error comes back after several fixes** → the fixes treated symptoms. → Follow the root-cause rule in the General rules and stop after three failed fixes.
- **Claude says a stage is done but nothing was run** → a claim without evidence. → Name the check command and its passing output before calling a stage done.
- **The user receives a long list of questions at once** → several stages asked their questions together. → Ask only the questions of the current stage.
