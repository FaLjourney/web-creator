---
name: site-brief
description: Writes the website brief through a short interview and saves it to docs/site-brief.md and docs/stack.md. Use at the start of a website project, when the site's needs are unclear or have changed, when the user needs help choosing a stack or framework, or wants to change how Claude works (guided, or autonomous inside a contract). Not for the data model, roles, or build plan (use architecture) or for creating project files (use scaffold).
argument-hint: "[short description of the website]"
---

# Website brief

Starting input: $ARGUMENTS

Ask every question in the language the user writes in, in plain words. The template headings below stay in English so the other skills can find them; write the answers under them in the user's language.

## 1. Read what already exists

Read `docs/site-brief.md`, `docs/stack.md`, `README.md`, the project's dependency files (for example `package.json`, `composer.json`, `requirements.txt`, `pyproject.toml`, `Cargo.toml`, `go.mod`), and the conversation. Do not ask about anything already answered there. If the project already has code, its stack is already decided by that code; for a whole codebase without web-creator documents, use the `existing-site` skill instead.

## 2. Choose the website profile

Read `${CLAUDE_PLUGIN_ROOT}/references/profiles/README.md`, choose the best-fitting profile (or a combination), then read the profile file. For a kind of site that is not on the list, follow the "Kinds not on the list" section of that README. Then add the capability modules the request points to (booking, subscriptions, search, notifications) from `${CLAUDE_PLUGIN_ROOT}/references/modules/README.md`; a module adds a capability without changing the profile. Tell the user which profile and modules you chose and why, in one sentence.

## 3. Interview

Ask only what is still unknown, at most 4 questions per message, ordered from the most decisive. Every sub-question counts as a question: "What is the goal, who is it for, and what language?" is three. Use multiple choice when the answers can be predicted (the multiple-choice question tool when available), because it is easier for beginners. Combine:

- General questions: the main goal and the action you most want from visitors, the audience and content language, existing material (logo, colors, fonts, photos, text, domain).
- Facts and proof, because the pages are later built from them: the facts that must be exactly right (prices, hours, service area, terms), the proof the user can show (real photos of the product, place, team, or work; testimonials with the person's permission; client logos the client allows; numbers with a source), and where existing photos, fonts, and videos came from (their own, bought, a free download, made by someone else). What is not known yet is written as still needed, never invented; the `content-and-assets` skill checks the details later (`${CLAUDE_PLUGIN_ROOT}/references/content-claims.md`).
- The facts each planned section will show. Once the profile and the sitemap are clear, go through the sections and pages that will be built (the profile's section structure or Pages, as the answers changed them) and name the facts each one displays: every price in a pricing or offer section (a trial, the regular price, packages), the days and times of a schedule, the address or area of a location, the number or address behind a contact button. Compare that list with the answers so far. Ask what is missing in the next message, where it counts toward the limit of 4, or write it under Still needed in Content and assets; a fact a section needs is never discovered only when the page is built. The first eval run asked what a trial class costs, never the regular price, and the price section shipped with a placeholder the brief did not list.
- Visual questions, because references decide the look far better than words like "modern" or "premium". Ask each of these once; the answers feed the visual direction, the background system, scroll motion, and motion graphics together:
  1. Three words for the feel the site should have.
  2. Sites, images, or backgrounds the user likes and dislikes, each with the reason.
  3. The one thing visitors should remember.
  4. What from the product, the subject, or the brand could become a visual motif (for example a pattern the product makes, real photos of the place or team, a material, a map), with example answers.
  5. Anything the user explicitly does not want (for example gradients, stock photos of models, pop-ups, loud colors, animation).
  6. One energy level for motion and backgrounds together: calm, lively, or cinematic, plus any scroll effects wanted or not wanted (for example parallax, pinned sections, horizontal galleries).
     Only when the user picks lively or cinematic and the site is not in `quick` depth, follow up once, in the next message, with: what motion should do (show the brand, explain how it works, prove the product, or set a mood), and which animation assets already exist (logo SVG, illustrations, Lottie or Rive files, video, product screenshots). Things not wanted, such as video, particles, or text animation, belong in question 5.
  7. Whether the site needs a dark mode.

  For a small content-only site (likely `quick` depth, step 6), ask only 1, 2, and 5. Derive the motif from the subject, the energy from the feel words, and dark mode as not needed, and list them under Assumptions so the user can correct them in the summary. If the user has no references, propose a direction from the subject of the site, not from a template for the industry, and record it as an assumption.
- The "Additional brief questions" section of the profile, and the "Brief questions" of each chosen module.
- More than one content language: the brief questions in `${CLAUDE_PLUGIN_ROOT}/references/i18n.md`.
- Personal data, when the site will collect any (sign-up, orders, bookings, stored form submissions, newsletters, uploads, or analytics that sets cookies): the four questions in "Questions for the brief" of `${CLAUDE_PLUGIN_ROOT}/references/privacy.md` (what data and from whom, where the users live, which outside services see it, how long it must be kept). Ask them before any such feature is planned; they count toward the limit of 4 per message.
- The measure of success as a number, a period, and the action that counts it (for example "20 WhatsApp orders a week"), following `${CLAUDE_PLUGIN_ROOT}/references/integrations/analytics.md`. When the user has no number yet, propose one as an assumption.
- Design source and 3D are not questions. Add one plain sentence to a message instead, for example: "If you already have a design (in Figma, or as pictures) or want part of the site in 3D, just tell me; otherwise I design it directly in code." Only when the user says yes: for Figma, ask for frame links as described in `${CLAUDE_PLUGIN_ROOT}/references/integrations/figma.md`; for FigCraft, the file location and frame names as described in `${CLAUDE_PLUGIN_ROOT}/references/integrations/figcraft.md`; for images, ask the user to put the files in the project folder; for 3D, note the page, the purpose, and whether the user already has the model file (the details are handled by the `add-3d` skill).

The stack questions are asked separately in step 4. Write questions in simple language with example answers, because the user may be a beginner. If the user does not know an answer, use the profile's default and record it as an assumption. Remaining questions go in the next message. A question you said you would ask later is either asked or shown to the user in the summary as an assumption; it is never dropped silently.

## 4. Decide the stack together with the user

The stack comes from the user's answers, not from the plugin's assumptions. Many users do not know terms like stack, frontend, or backend, so do not open with technical questions. The stack is clear only when the project already has code, or the user has named a language or framework themselves ("use Laravel", "I know Python"); then go straight to step 4d. In every other case ask 4a, even when a stack seems obvious, and never propose a stack in the first message of the brief.

Read `${CLAUDE_PLUGIN_ROOT}/references/stacks/README.md` as material, then follow the paths below.

### 4a. Opening question

Ask one question in everyday language, for example: "For the technology to build it with, do you already have a preference (for example a particular programming language or framework), or should I pick what fits your needs best?"

Offer two options: **Pick for me** and **I already have a preference**. Use the multiple-choice question tool if it is available. Answers like "I don't know", "whatever works", "I'm confused", or "what is a stack?" count as **Pick for me**.

### 4b. The "Pick for me" path

Do not ask about frontend, backend, frameworks, databases, or programming languages. Ask about needs in everyday language, only what step 3 did not answer (at most 6 questions, with example answers):

1. Do visitors need to create an account and sign in?
2. Does the website take payments? If so, which countries are the buyers in?
3. Who will change the website's content once it is built: you, a team that does not code, or a developer?
4. Expected visitors or transactions at the start: tens, hundreds, or thousands per day?
5. Monthly budget for hosting and services: free at first, small, or not a concern?
6. Coding experience: never, beginner, or comfortable? If comfortable, which languages?

Then propose **one** complete stack in a table: every relevant layer (website interface, server logic, database, sign-in, file storage, payments, hosting) with the choice and a one-sentence reason tied to the user's answers. Example reason: "Supabase for the database and sign-in, because you need user accounts without running your own server." Say in general terms which layers have a free tier and which will cost money later, and suggest the user check current prices. Ask for confirmation. If the user wants to change one layer, change only that layer.

Basis for choosing:

- The site needs a backend (sign-in, payments, or data the site stores) and there is no special reason for another stack: Next.js + Supabase (`nextjs-supabase.md`).
- The user is a beginner (coding experience "never" or "beginner", or they ask for something easy) and the site needs no backend: static HTML for 1 to 5 pages, Astro for more pages or regular content. Never Next.js for this case unless app features are already planned under "Later".
- The site needs no backend: choose the lightest stack that fits, following "Sites without a backend" in the stacks README. Static HTML (`static-html.md`) for about 3 pages or fewer whose content rarely changes; Astro (`astro.md`) for more pages or regular content such as a blog or news; Next.js (`nextjs.md`) only when sign-in or app features are already planned under "Later", or the user already works with React. Do not propose a database, sign-in, or a server for a site that needs none.
- The user already knows a language: prefer a stack in that language when it suits the profile (for example PHP leads to Laravel, Python to Django).
- Content will be edited by people who do not code: include a way to manage content. For a site of one to a few pages where only a few values change (prices, opening hours, a phone number), first offer the simplest option, one clearly marked place to edit (a data file such as `content/menu.json` in Astro, or one commented block in `index.html` for static HTML), and say its weakness: the user edits a file and runs the deploy again. Offer an admin panel or a CMS when the user needs to edit without touching files, choosing from `${CLAUDE_PLUGIN_ROOT}/references/integrations/cms.md`. A solution without a guide in `${CLAUDE_PLUGIN_ROOT}/references/` (for example a spreadsheet as a data source) is marked "no guide" in `docs/stack.md` with a link to its official documentation.
- Payments: a provider that supports the buyers' countries and the user's business country. Follow `${CLAUDE_PLUGIN_ROOT}/references/integrations/payments.md`.
- Zero budget: choose services with a free tier and mention their limits.
- Hosting for a business site (a shop, a cafe, a company, anything that earns money): Vercel's free Hobby plan is for personal, non-commercial use only, and GitHub Pages does not allow sites that mainly serve commercial transactions. Propose a paid plan (for example Vercel Pro) or a host whose free plan allows commercial use, and ask the user to check that host's current terms. Details in "Hosting for business sites" in the stacks README.

### 4c. The "I already have a preference" path

Ask about each layer relevant to this profile (website interface or framework, server logic, database, sign-in, file storage, payments, hosting). For each layer, give one plain-language sentence about what it does and two or three popular choices from the "Stack layers" table. The user may answer freely, including languages or frameworks that are not on the list.

- Use the user's answer as given.
- Layers answered with "I don't know" or left blank get a recommendation with a one-sentence reason, recorded as a recommendation in the brief.
- If the user's choice is weak for the profile, explain the risk once with an alternative, then follow the user's decision.

### 4d. Write docs/stack.md

- A combination that matches one guide: copy that guide.
- A combination of several guides: merge the relevant parts and add an "Integration" section.
- A stack without a guide: look up the latest official documentation, then fill in `${CLAUDE_PLUGIN_ROOT}/references/stacks/_template.md` with a source for every command.
- When there are payments, read `${CLAUDE_PLUGIN_ROOT}/references/integrations/payments.md` and ask its questions that are still unanswered.

Once the stack is settled, fill in the Stack table in the brief (including the "Chosen by user or recommended" column) and explain to the user in two or three simple sentences which part does what.

## 5. Choose how Claude works

After the stack is settled, ask one multiple-choice question in plain words, for example: "Should I show you each stage and wait for your OK, or build the whole site on my own up to a preview you can review, inside limits we agree on now?" Add one sentence: going live (production) never happens without the user asking for it.

- **Step by step**, or no clear answer: `guided`. Write `- Mode: guided` in the `## Execution` section and leave its other lines empty.
- **On my own to a preview**: `autonomous-preview`. Read `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md` and fill the contract from what the brief already says. Ask only the limits that are still open, at most 4 per message, with example answers: the time budget, the money Claude may spend (default 0), the visual capabilities allowed and forbidden (proposed from the Energy and the Do not want answers; ask in everyday words, then write the two lines with the names in `${CLAUDE_PLUGIN_ROOT}/references/capability-registry.md` separated by commas, for example `add-3d, video-motion`, or `none` for an empty list: a ban is written in `Forbidden capabilities` as the name alone, never as "no 3D" and never in the allowed list), and whether Claude may deploy a preview and to which host (the user signs in to it themselves). Do not ask about the rest; write the safe defaults and list them in the summary so the user can change them: Companions `installed only` (when the user wants Claude to install a companion, write one `may install` entry per companion with its source, pinned version, license, and hooks and MCP servers, read from the companion's own repository and the Version notes of `${CLAUDE_PLUGIN_ROOT}/references/companions.md`; a companion without a license or a version that can be pinned is not offered), Assets `buying: not allowed`, Data `none` (or `sandbox only` when the site has a backend), Parallel work `not allowed`, Repair loop limit 3, Production deploy `user only`, Stop conditions the unified list.
- **On my own, and you deploy production when I ask**: `autonomous-production`, only when the user says they want Claude to run the production deploy too. Fill the contract as for `autonomous-preview` (Preview deploy is asked as above), then ask in one message for the production target (host, project, and domain), the backup, and the rollback, with example answers from the host in `docs/stack.md` (for Netlify or Vercel: the host keeps earlier deploys, and rollback publishes the previous one). Write `Production deploy: on request: <host, project, and domain>`. Tell the user in one sentence that the run ends production-ready and Claude deploys production only when they ask for it, never because of the contract, a finished preview, or "keep going".
- At depth `full`, Data is `sandbox only`. Tell the user in one sentence that the run keeps one approval — the architecture summary, where the money, personal-data, sign-in, and security decisions are approved — and stops for every such decision that summary does not settle.
- Offer `autonomous-production` only when the user asks for it. A wish such as "selesaikan sampai online" (finish it until it is live) without that choice gets `autonomous-preview`, with one sentence that production can be added to the contract later with a new approval.
- `Approved` stays `not yet` until the user approves the summary in step 7; then write the date, at the same time as ticking **Brief**.

## 6. Write docs/site-brief.md

Use the template below. In Visual direction, Recently used styles is the ledger that keeps a catalog style from repeating across the user's projects, and Catalog styles allowed / forbidden bounds that choice; fill both from what the user says and leave them empty rather than guessing. Brand-inspired styles stays `not allowed` unless the user explicitly names brands whose look may be referenced. Catalog styles allowed / forbidden takes `off` only when the user asks for no catalog style at all. Reference sites (Inspo archive) stays `off` unless the user asks to compare with real websites from that archive; when on, `design-system` follows `${CLAUDE_PLUGIN_ROOT}/references/inspo.md`, and the sites the user likes or dislikes stay in their own two fields. Leave **Brief** unticked until the user approves the summary in step 7. Fill the initial sitemap from the profile's "Pages" section, then remove or add pages according to the user's answers. Write Status values as `not started`, `in progress`, or `done` (or `existing` for pages found by the `existing-site` skill, which the check counts as finished without Evidence, because web-creator did not build them) in English, because the project check reads them; the Evidence column is filled when a page is done.

Choose the **Depth** from the answers: `full` when there is any sign-in, payment, or personal data stored by the site; `quick` for a content-only site of about 3 pages or fewer; otherwise `standard`. What each depth changes is in the Depth section of the `new-site` skill.

~~~markdown
# Brief: <site name>

## Profile
- Main profile:
- Parts from other profiles:
- Scope: MVP | full
- Depth: quick | standard | full (reason)
- Modules (from references/modules):

## Goal
- Main goal:
- Main visitor action (CTA):
- Measure of success (number, period, and the event that counts it):

## Audience
- Who:
- Content languages (default first):
- Main devices:
- Where the users live (decides which privacy rules apply):

## User roles (when there is sign-in)
| Role | Can do |
|---|---|

## Sitemap
| Page | Path | Main content | Roles with access | Status | Evidence |
|---|---|---|---|---|---|

## Features
- MVP:
- Later (after the MVP):
- Personal data collected (what, from whom; details in docs/privacy.md):

## Content and assets
- Already available:
- Still needed (drafts marked TODO(content) for now):
- Claims to publish (claim, source, date):
- Proof and permissions (real photos, testimonials, logos, and who allowed them):
- External assets (asset, source, license, where used):

## Visual direction
- Intended feel (3 words):
- Brand assets (logo, colors, fonts, photos):
- References liked, with reasons (sites, images, or backgrounds):
- References disliked, with reasons:
- The one thing visitors should remember:
- Motif source (from the product, subject, or brand):
- Do not want:
- Energy (motion and backgrounds): calm | lively | cinematic
- Motion goal (lively or cinematic only): brand | explain | product proof | mood
- Motion assets available:
- Scroll effects wanted; not wanted:
- Dark mode: not needed | yes | follows the device setting
- Catalog styles allowed / forbidden:
- Brand-inspired styles: not allowed | allowed: <names>
- Recently used styles (previous projects):
- Reference sites (Inspo archive): off | on

## Design source
- Source: code directly (default) | Figma | FigCraft | images
- Figma: frame link per page. FigCraft: location of the .figcraft file and frame name per page. Images: file locations:

## 3D elements
| Element | Page | Purpose | Model file exists? | Status |
|---|---|---|---|---|
(leave empty when there are none)

## Stack (chosen with the user; details in docs/stack.md)
| Layer | Choice | Chosen by user or recommended |
|---|---|---|
| Web framework | | |
| Server logic | | |
| Database | | |
| Sign-in | | |
| File storage | | |
| Payments | | |
| Hosting | | |

## Other integrations
- Analytics (tool and events):
- Email (provider and sending domain):
- Content editing (who edits, and how):
- Shipping and others:
- Domain:

## Execution
- Mode: guided | autonomous-preview | autonomous-production
- Goal:
- Scope:
- Out of scope:
- Time budget:
- Cost budget:
- Performance budget:
- Repair loop limit: 3
- Visual energy: calm | lively | cinematic
- Allowed capabilities:
- Forbidden capabilities:
- Companions: none | installed only | may install: <name> from <source> at <version>, license <id>, hooks <none>, mcp <none>
- Network: none | fetch: <host> for <purpose>
- Assets: <allowed sources>; buying: not allowed | allowed within the cost budget
- Data: none | sandbox only | production read-only
- Parallel work: not allowed | allowed
- Preview deploy: not allowed | allowed: <host and project>
- Production deploy: user only | on request: <host, project, and domain>
- Backup:
- Rollback:
- Stop conditions: the unified list (web-creator), plus:
- Report: summary, evidence, decisions, costs, and remaining issues
- Approved: not yet

## Assumptions
-

## Progress
- [ ] Brief
- [ ] Architecture (or: not needed)
- [ ] Scaffold
- [ ] Design system
- [ ] Pages and features
- [ ] Review
- [ ] Deploy
- [ ] Operate
~~~

## 7. Check and confirm

Check the files yourself before showing them:

- `grep -c '^## ' docs/site-brief.md` returns 15, one per template heading, and none of the headings was translated.
- The Depth line names `quick`, `standard`, or `full` with a reason, and it is `full` when the site has sign-in, payments, or stored personal data.
- Every row of the Stack table has a choice and says whether the user chose it or it was recommended.
- `docs/stack.md` has the Commands table filled in, with a source for every command that did not come from a ready guide.
- Every unanswered field is either filled with a default and listed under Assumptions, or left empty on purpose with a note.
- The Measure of success has a number, a period, and an event, or is listed under Assumptions as still open; when the site collects personal data, the Features and Audience lines for it are filled.
- Every fact that a planned section or page shows (its Main content in the Sitemap, and for a one-page site each section kept from the profile's section structure) is in the brief or listed under Still needed.
- The `## Execution` section names one mode. For an autonomous mode, `node "${CLAUDE_PLUGIN_ROOT}/scripts/validate-execution-contract.mjs"` reports no ERROR (an INFO that the contract is not approved yet is expected before step 7 ends).

When Node.js is available, also run `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-project.mjs"`; it checks the headings, the Depth line, and the links, and only reads files.

Pass: all eight hold and the project check reports no ERROR. Then show the user a summary and ask for confirmation before the next stage. For an autonomous mode, the summary includes the contract in plain words: what will be built, the budgets, what Claude may and may not do, where the preview goes, when it will stop and ask, that Claude cannot see or limit its own model quota (with the reference figure from "Budgets" in `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`), that the run follows these limits as instructions which the run log records, not as a lock, and for `autonomous-production` the production target, the backup, the rollback, and that production waits for the user's request; this is the one approval of the run, and at depth `full` the architecture summary is the only other. Only after the user approves, tick **Brief** in Progress (and, for a site without a backend, write `- [x] Architecture: not needed`), and for an autonomous mode write today's date in `Approved`.

## Gotchas

Each item is symptom, then cause, then fix.

- **Other skills cannot find a section of the brief** → the headings were translated into the user's language. → Keep the template headings in English; write the answers in the user's language.
- **A beginner gets stuck on technology questions** → frontend, backend, or framework terms were used. → Switch to the "Pick for me" path and ask about needs in everyday words.
- **The user stops answering** → too many questions in one message. → At most 4 per message, most decisive first, multiple choice where possible.
- **A brief from an older version has translated headings** (for example `## Progres`) → it was written before the headings were fixed in English. → Rename those headings to the English template headings without changing the text under them; the project check names each one.
- **A beginner who asked for "something easy" got Next.js** → the stack was proposed before step 4a, or the beginner rule in step 4b was skipped. → Ask 4a; for a beginner and a site without a backend, propose static HTML or Astro.
- **The stack changes after scaffolding** → the stack was assumed rather than confirmed. → Get explicit confirmation of the stack table before leaving this skill.
- **The user said "just finish it" and Claude planned a production deploy** → a mode was inferred from loose words. → Only the mode the user chose in step 5 counts. `autonomous-production` is written only when the user chose it, and even then production waits for the user's request after the preview.
- **A price or another fact first appears as a placeholder after the first page is built** → the interview asked about facts in general but never compared them with the sections the page will show. → Before the summary, list the facts each planned section displays and ask for the missing ones, or list them under Still needed.
- **The autonomous contract turned into a long questionnaire** → every field was asked. → Ask only the open limits (time, money, capabilities, preview target); write the safe defaults and show them in the summary.
