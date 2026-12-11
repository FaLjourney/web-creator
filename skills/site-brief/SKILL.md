---
name: site-brief
description: Writes the website brief through a short interview, choosing the website profile and setting the goal, audience, pages, content, visual direction, design source (code, Figma, or FigCraft), 3D elements, stack (default Next.js + Supabase, or the user's chosen language and framework), and deploy target, then saves it to docs/site-brief.md and docs/stack.md. Use at the start of a website project or when the site's needs are still unclear. Not for the data model, roles, or build plan (use architecture) or for creating project files (use scaffold).
argument-hint: "[short description of the website]"
---

# Website brief

Starting input: $ARGUMENTS

Ask every question in the language the user writes in, in plain words. The template headings below stay in English so the other skills can find them; write the answers under them in the user's language.

## 1. Read what already exists

Read `docs/site-brief.md`, `docs/stack.md`, `README.md`, the project's dependency files (for example `package.json`, `composer.json`, `requirements.txt`, `pyproject.toml`, `Cargo.toml`, `go.mod`), and the conversation. Do not ask about anything already answered there. If the project already has code, its stack is already decided by that code; for a whole codebase without web-creator documents, use the `existing-site` skill instead.

## 2. Choose the website profile

Read `${CLAUDE_PLUGIN_ROOT}/references/profiles/README.md`, choose the best-fitting profile (or a combination), then read the profile file. For a kind of site that is not on the list, follow the "Kinds not on the list" section of that README. Tell the user which profile you chose and why, in one sentence.

## 3. Interview

Ask only what is still unknown, at most 4 questions per message, ordered from the most decisive. Use multiple choice when the answers can be predicted (the multiple-choice question tool when available), because it is easier for beginners. Combine:

- General questions: the main goal and the action you most want from visitors, the audience and content language, existing material (logo, colors, fonts, photos, text, domain).
- Visual questions, because references decide the look far better than words like "modern" or "premium": three words for the feel the site should have; sites or images the user likes and dislikes, each with the reason; the one thing visitors should remember; anything the user explicitly does not want (for example pop-ups, stock photos of models, loud colors); and how much motion the site should have: calm, lively, or cinematic, with any scroll effects wanted or not wanted (for example parallax, pinned sections, horizontal galleries). If the user has no references, propose a direction from the subject of the site, not from a template for the industry, and record it as an assumption.
- The "Additional brief questions" section of the profile.
- Design source: "Has the look of the website been designed already, for example in Figma, FigCraft, or as images? If not, I will design it directly in code." Possible answers: not yet (default), Figma, FigCraft, or images. For Figma, ask for frame links as described in `${CLAUDE_PLUGIN_ROOT}/references/integrations/figma.md`. For FigCraft, ask for the file location and frame names as described in `${CLAUDE_PLUGIN_ROOT}/references/integrations/figcraft.md`. For images, ask the user to put the files in the project folder.
- 3D elements: "Is there a part that should be shown in 3D, for example a product you can rotate? Most websites do not need this." If yes, note the page, the purpose, and whether the user already has the model file. The details are handled by the `add-3d` skill.

The stack questions are asked separately in step 4. Write questions in simple language with example answers, because the user may be a beginner. If the user does not know an answer, use the profile's default and record it as an assumption. Remaining questions can go in the next message.

## 4. Decide the stack together with the user

The stack comes from the user's answers, not from the plugin's assumptions. Many users do not know terms like stack, frontend, or backend, so do not open with technical questions. If the stack is already clear from existing code or the conversation, go straight to step 4d.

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
- The site needs no backend: choose the lightest stack that fits, following "Sites without a backend" in the stacks README. Static HTML (`static-html.md`) for about 3 pages or fewer whose content rarely changes; Astro (`astro.md`) for more pages or regular content such as a blog or news; Next.js (`nextjs.md`) only when sign-in or app features are already planned under "Later", or the user already works with React. Do not propose a database, sign-in, or a server for a site that needs none.
- The user already knows a language: prefer a stack in that language when it suits the profile (for example PHP leads to Laravel, Python to Django).
- Content will be edited by people who do not code: include a way to manage content (an admin panel or a CMS).
- Payments: a provider that supports the buyers' countries and the user's business country. Follow `${CLAUDE_PLUGIN_ROOT}/references/integrations/payments.md`.
- Zero budget: choose services with a free tier and mention their limits.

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

## 5. Write docs/site-brief.md

Use the template below. Fill the initial sitemap from the profile's "Pages" section, then remove or add pages according to the user's answers. Write Status values as `not started`, `in progress`, or `done` (or `existing` for pages found by the `existing-site` skill) in English, because the project check reads them; the Evidence column is filled when a page is done.

Choose the **Depth** from the answers: `full` when there is any sign-in, payment, or personal data stored by the site; `quick` for a content-only site of about 3 pages or fewer; otherwise `standard`. What each depth changes is in the Depth section of the `new-site` skill.

~~~markdown
# Brief: <site name>

## Profile
- Main profile:
- Parts from other profiles:
- Scope: MVP | full
- Depth: quick | standard | full (reason)

## Goal
- Main goal:
- Main visitor action (CTA):
- Measure of success:

## Audience
- Who:
- Content language:
- Main devices:

## User roles (when there is sign-in)
| Role | Can do |
|---|---|

## Sitemap
| Page | Path | Main content | Roles with access | Status | Evidence |
|---|---|---|---|---|---|

## Features
- MVP:
- Later (after the MVP):

## Content and assets
- Already available:
- Still needed (drafts marked TODO(content) for now):

## Visual direction
- Intended feel (3 words):
- Brand assets (logo, colors, fonts, photos):
- References liked, with reasons:
- References disliked, with reasons:
- The one thing visitors should remember:
- Do not want:
- Motion: calm | lively | cinematic; effects wanted; effects not wanted:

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
- Shipping, email, analytics, and others:
- Domain:

## Assumptions
-

## Progress
- [x] Brief
- [ ] Architecture (or: not needed)
- [ ] Scaffold
- [ ] Design system
- [ ] Pages and features
- [ ] Review
- [ ] Deploy
~~~

## 6. Check and confirm

Check the files yourself before showing them:

- `grep -c '^## ' docs/site-brief.md` returns 14, one per template heading, and none of the headings was translated.
- The Depth line names `quick`, `standard`, or `full` with a reason, and it is `full` when the site has sign-in, payments, or stored personal data.
- Every row of the Stack table has a choice and says whether the user chose it or it was recommended.
- `docs/stack.md` has the Commands table filled in, with a source for every command that did not come from a ready guide.
- Every unanswered field is either filled with a default and listed under Assumptions, or left empty on purpose with a note.

When Node.js is available, also run `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-project.mjs"`; it checks the headings, the Depth line, and the links, and only reads files.

Pass: all five hold and the project check reports no ERROR. Then show the user a summary and ask for confirmation before the next stage.

## Gotchas

Each item is symptom, then cause, then fix.

- **Other skills cannot find a section of the brief** → the headings were translated into the user's language. → Keep the template headings in English; write the answers in the user's language.
- **A beginner gets stuck on technology questions** → frontend, backend, or framework terms were used. → Switch to the "Pick for me" path and ask about needs in everyday words.
- **The user stops answering** → too many questions in one message. → At most 4 per message, most decisive first, multiple choice where possible.
- **The stack changes after scaffolding** → the stack was assumed rather than confirmed. → Get explicit confirmation of the stack table before leaving this skill.
