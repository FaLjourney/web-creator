---
name: build-page
description: Builds one page or section of a website from design system components, responsive, accessible, and with SEO metadata. Use when the user asks to create or change a page such as home, about, services, catalog, product detail, pricing, contact, or blog, or to build several pages at once. Not for features with data, accounts, or payments (use build-feature), 3D elements (use add-3d), or quality reviews (use audit-frontend).
argument-hint: "[page name or path]"
---

# Building a page

Requested page: $ARGUMENTS (empty = the next unfinished `page` item in the build plan in `docs/architecture.md`, or in the sitemap in `docs/site-brief.md` for sites without an architecture).

## Before writing code

1. Read the page's entry in the brief or architecture, `docs/design-system.md`, `docs/stack.md`, the relevant parts of the profile file (in `${CLAUDE_PLUGIN_ROOT}/references/profiles/`, or `docs/profile.md`), and the page's content pack in `docs/content-assets.md` when it exists (copy, claims, metadata, and asset IDs; at depth `quick`, the brief's Content and assets section).
2. Outline the sections from top to bottom with the purpose of each. For marketing pages, use the flow promise or problem, proof, details, then CTA. For application pages, decide the data shown, the actions available per role, and the loading, empty, and error states.
3. If the design source in the brief is Figma or FigCraft and this page has a frame, follow the "Page stage" section of `${CLAUDE_PLUGIN_ROOT}/references/integrations/figma.md` or `${CLAUDE_PLUGIN_ROOT}/references/integrations/figcraft.md`; the outline comes from the frame. If the source is images, use that page's image as the reference.
4. If this page has an element in the **3D elements** table of the brief, build the page first with a poster box as its placeholder, then build the element with the `add-3d` skill.
5. If `docs/design-system.md` has a Background system block, take each section's background from it: for the home page, the recipe, intensity, focal element, and transition from its row in the home page background plan; for other pages, the supporting recipe or plain, at intensity 0 or 1 unless the plan says otherwise. Use the background layer component and the background tokens. Headlines, calls to action, prices, and forms sit in the text-safe zones. Never invent a new background for one section; when a section needs something the plan lacks, update the plan in `docs/design-system.md` first.
6. If `docs/motion.md` has a row for this page, or the brief asks for motion here, build the page without it first, in its still end state, then add the motion with the right skill: `motion-graphics` for a motion graphic (logo reveal, explainer, product or interface in action, mascot, page transition, video), `scroll-motion` for scroll effects and moving backgrounds. Both follow `docs/experience-plan.md` when it exists (never add a moment it does not list, and never one it rejected) and otherwise the page motion budget in `${CLAUDE_PLUGIN_ROOT}/references/visual-director.md`, and check their result on rendered frames. An Anatomy figure gets a placeholder of the same aspect ratio until it is built, and is integrated with the stack adapter in `${CLAUDE_PLUGIN_ROOT}/references/anatomy.md`.
7. Companions when available (see `${CLAUDE_PLUGIN_ROOT}/references/companions.md`): `dashboard-design` for dashboard or admin panel pages, and `modern-web-guidance` before building interactive components such as dialogs, popovers, complex forms, or animation.
8. For the first page, show the outline to the user first, unless the same section outline was already approved with the design system plan, or the run is autonomous (`${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`); then say so in one line (in the run log for an autonomous run) and continue. Later pages can be built right away unless the user asks to review them.

## Parallel mode

If the user asks for several pages at once, or `$ARGUMENTS` names more than one page, pages that do not depend on each other may be built at the same time by the `web-creator:page-builder` agent. Follow `${CLAUDE_PLUGIN_ROOT}/references/parallel.md`:

1. Make sure the design system is done and the first page has passed the first-page visual loop, or the user has been told it could not be checked.
2. Map the files for each page. Shared components needed by more than one page are built first in the main session.
3. Ask for quota approval if it has not been given yet (in an autonomous run, the contract's `Parallel work: allowed` line is that approval; without it, build one page at a time), then launch at most 4 page-builders in one message, each with its file list and its completion criteria.
4. When all of them are done, the main session runs "After the page is done" for every page: build and lint, a browser check of the look, then the status.

Pages with 3D elements are built with a poster box; their 3D elements are built with `add-3d` in the main session after the batch.

## Implementation rules

- Put files where the Folder structure table in `docs/stack.md` says. Create and change them with the Write and Edit tools, not shell heredocs, `sed -i`, or `node -e`, so hooks, type checking, and the user's diff see every change.
- Follow `${CLAUDE_PLUGIN_ROOT}/references/lean-code.md`: use built-in HTML and CSS before JavaScript or a new library, do not add sections or features that are not in the brief, and mark shortcuts with `TODO(shortcut)`.
- Use existing components and tokens. New components that will be reused are added to the design system and recorded in `docs/design-system.md`.
- Mobile-first. Check at 360, 768, and 1280 px wide; there must be no horizontal scroll.
- One `<h1>` per page, headings in order without skipping levels, and the `header`, `nav`, `main`, `footer` landmarks.
- Images are optimized the way `docs/stack.md` describes, with explicit sizes, meaningful `alt` text (empty for decorative images), and load priority for images above the fold.
- Application pages have every state: loading, empty, error, no permission, very long text, and very large amounts of data. No dead ends without a next step.
- Withstand real conditions: submit buttons are disabled while processing so nothing is sent twice, images that fail to load have a fallback, very long names and titles do not break the layout, numbers, currency, and dates are formatted for the content language, and on multilingual sites longer translations still fit.
- Copy: buttons say what happens ("Save changes", not "Submit"); one action keeps the same name throughout a flow; error messages explain what went wrong and how to fix it; empty states invite the user to act; no filler words.
- Copy, metadata, and assets come from the page's content pack when `docs/content-assets.md` exists: claims only when they are `verified` or `user-approved`, images and media by their registry ID with its alt text, focal point, and budget (`${CLAUDE_PLUGIN_ROOT}/references/media-readiness.md`). A claim or asset the page needs and the document lacks is added there first, through the `content-and-assets` skill; a `missing` item gets an honest placeholder with a `TODO(content)` marker that names the item's ID.
- Text uses the user's real content. Values already in the brief (opening hours, address, phone number, prices, names) are copied exactly, and assumptions the user approved in the brief are not asked again. If there is no content yet, write a realistic draft that fits the brief and mark it with a `TODO(content)` comment. Never use lorem ipsum. Testimonials, ratings, customer counts, and other numbers that claim proof are never invented: use a clearly marked placeholder (for example "[Testimonial from a customer: waiting for the real quote]") with `TODO(content)`, or leave the section out until real ones exist.
- Pages that need sign-in check the session and role on the server, not only by hiding links.
- A page variant for an experiment in `docs/experiments.md` keeps one URL and the same canonical tag, renders without flicker or layout shift, matches the control in accessibility and performance, takes its copy and assets from the content pack, stays inside the page's experience plan, and carries `TODO(shortcut): experiment <ID>; remove by <date>` (`${CLAUDE_PLUGIN_ROOT}/references/experiment-design.md`).
- Dynamic data is fetched on the server when the page needs SEO (catalog, product detail, articles).
- External links that open a new tab get `rel="noopener noreferrer"`.
- Multilingual sites follow `${CLAUDE_PLUGIN_ROOT}/references/i18n.md`: UI text from translation files, `lang` and reciprocal `hreflang` per page, a switcher that keeps the visitor on the same page, formats per language, logical CSS properties when a language is right to left, and the longest language checked at 360 px.
- The main CTA fires the analytics event named in the brief's measure of success, once per action, through one small helper that does nothing when the analytics script is blocked, following `${CLAUDE_PLUGIN_ROOT}/references/integrations/analytics.md`. No tracker that sets cookies loads before consent where `docs/privacy.md` says consent is needed.
- Forms that collect personal data ask only for the fields the next step needs and say in one sentence what happens with the data; marketing consent is a separate unticked checkbox (`${CLAUDE_PLUGIN_ROOT}/references/privacy.md`). The privacy notice and terms pages are drafted from `docs/privacy.md` and marked `TODO(content): review by a legal adviser`.
- SEO per page the way `docs/stack.md` describes: a unique title (at most about 60 characters), a meta description (at most about 160 characters), canonical, Open Graph, and structured data when the profile asks for it. Pages behind sign-in get `noindex`.

## After the page is done

1. The build and lint commands from `docs/stack.md` pass.
2. Search the page's files for `lorem` and count `TODO(content)` markers. Pass: no lorem ipsum; every `TODO(content)` is listed in the report to the user. When `docs/content-assets.md` exists, run `node "${CLAUDE_PLUGIN_ROOT}/scripts/validate-content-assets.mjs"`; pass: exit code 0.
3. Look at the rendered page. For the **first page** of the site, run the full visual loop below; it is a gate, and no other page or parallel batch starts before it is done. For later pages, when a browser tool is available (for example the Playwright MCP, see `${CLAUDE_PLUGIN_ROOT}/references/companions.md`), take screenshots at 360, 768, and 1280 px (`quick` depth: 360 and 1280), check them against the visual gate below, and fix before moving on. For a Figma or FigCraft design source, compare with the frame image.
4. Check the item's Done when criteria in the build plan, when it has them. Pass: each one is met.
5. Set that page's Status in the build plan or sitemap to `done` and fill its Evidence in one line: the build and lint commands with their result, the widths checked, and the screenshot paths or "visual check not done: no browser tool". A page without evidence stays `in progress`. When every page and feature item is done, tick **Pages and features** in the Progress section of the brief.

## First-page visual loop

The first page tests the visual direction. Mistakes found here are fixed once in the tokens and components instead of being copied to every page.

**Hero first.** When the first page has a hero with a background recipe, build only the hero first, take screenshots at 360 and 1280 px, and judge four things: one clear focus, readable headline and call to action, the right busyness for the brief's energy, and whether the motif reads as this brand rather than any site. Fix the recipe or the background tokens, not the hero alone, then build the remaining sections following the intensity rhythm of the plan and continue with step 1. Without a browser tool, the hero is checked against the plan in the code only, and the note below applies.

1. Build and lint pass.
2. Open the page on the dev server with the browser tool at 360, 768, and 1280 px wide (`quick` depth: 360 and 1280). Take screenshots of the top of the page and of the main flow, and save them in `docs/screenshots/` with the page and width in the file name. Screenshots are not committed: add `docs/screenshots/` to `.gitignore` if it is not there yet.
3. Look at the screenshots yourself against the visual gate below.
4. Critique: when `ui-review` is available, run it on the rendered page. Merge its findings with yours and order them by impact. The critique always includes the **rendered costume test** from the paper-costume gate in `${CLAUDE_PLUGIN_ROOT}/references/stylekit.md`: run the swap-subject test on the screenshots — change the name and the subject, and if the same page still makes sense for a yoga studio, a bike workshop, and a lamp, it fails and the direction goes back to `design-system` before more pages are built — and list the generic signs actually found in the render, above all two or more of the gate's default-vocabulary signs appearing together (paper/cream + serif display + monospace labels, decorative column rules, identical step/feature cards, capsule/pill shapes, Archivo + mono, hard offset shadows with thick black borders, condensed-uppercase posters). The costume test written in `docs/design-system.md` is a document test and never substitutes for this rendered one.
5. Polish the most important findings with one polish tool at a time (see "Design combination" in `${CLAUDE_PLUGIN_ROOT}/references/companions.md`), or by hand without companions. Change tokens and components rather than this page alone, and add a line to `docs/design-system.md` saying what changed. `quick` depth: one polish round.
6. Take the screenshots again at the same widths and compare them with the first set. Pass: the findings you chose are fixed and the visual gate holds.
7. Show the user the final screenshots and the list of changes. This is an approval point in every depth, unless the user has said to keep going or the run is autonomous; then record the screenshots, the changes, and the critique in `docs/run-log.md` (or the design system notes) and continue. The loop itself is never skipped, and each polish round counts toward the contract's repair loop limit.
8. `standard` and `full` depth, when the stack uses Playwright Test (or the user agrees to add it): once the page is approved, add a visual regression test for it following `${CLAUDE_PLUGIN_ROOT}/references/visual-regression.md`, look at the new baseline images, and keep them next to the test so they are committed with the page (by the user, or by Claude when the user or the contract has agreed to commits). Later business pages (the main conversion page, checkout or sign-up) get one too.

**Without a browser or screenshot tool**, do steps 1 and 4 to 5 from the code only, then tell the user plainly: "The visual check was not done: this session has no browser or screenshot tool, so nobody has seen the page rendered." Write the same in the Evidence column and in the stage report. Never say the look passed. Mention once that the playwright plugin would make the check possible. In `guided` mode, continue only after the user has seen this message. In an autonomous run (`autonomous-preview` or `autonomous-production`), a missing browser tool is not a stop: write the same sentence under Checks and evidence and under Remaining issues in `docs/run-log.md`, put it first in the final report, and continue. The visual direction's status is then **unproven**: the page is not reported as visually finished, the visual gate below is not passed by review, and the rendered costume test is recorded as not run. Green documents and passing validators are not visual proof: the first real build with the StyleKit catalog had all of them and still rendered as a pasted-on costume.

When `docs/experience-plan.md` exists, the critique also uses the questions in "Critique and downgrade" of `${CLAUDE_PLUGIN_ROOT}/references/visual-director.md`, and a failing effect is downgraded in that order with the `visual-director` skill, which records the revision.

The same screenshots serve the content check in "Check in the real layout and before production" in the `content-and-assets` skill: a headline that wraps badly at 360 px, a button that is too long, proof pushed below the fold, or a crop that loses its focal point is fixed in the content pack first, then on the page.

**Visual gate.** A page passes when: the main action is found within a few seconds on phone and desktop; heading sizes and spacing follow the order of importance of the content; there is no horizontal scroll at the checked widths; long text, long names, and empty data do not break the layout; keyboard focus is always visible; text contrast meets WCAG 2.2 AA; motion respects `prefers-reduced-motion` and never carries information alone; backgrounds follow the intensity rhythm of the plan, text contrast holds at the lightest and darkest point of the background behind it, and on a phone the crop keeps the focal subject and the call to action in view; none of the generic signs from the "Avoid" list in the `design-system` skill appear unless the brief asks for them; the rendered costume test passed — the swap-subject test fails to make the page fit an unrelated subject, and fewer than two of the paper-costume gate's default-vocabulary signs appear together without a recorded artefact or brief/brand/PRD justification; and the final screenshots were looked at. Without screenshots the gate does not pass: the direction is unproven and the report says so plainly at the top.

## Gotchas

Each item is symptom, then cause, then fix.

- **The layout breaks on phones** → it was only checked at desktop width. → Check at 360, 768, and 1280 px; there must be no horizontal scroll.
- **The page looked right in the code but wrong in the browser** → the result was never rendered. → Look at the rendered page, or tell the user the look has not been seen.
- **Every page repeats the same visual mistake** → pages were built before the first one went through the visual loop. → Finish the first-page loop, fix tokens and components, then build the rest.
- **The hero looks great on desktop but the phone shows only decoration** → the background was shrunk instead of redesigned for mobile. → Crop or enlarge the motif, remove small decoration, and check that the call to action is on the first screen at 360 px.
- **Two page-builders edited the same file** → the batch file lists overlapped, usually on a shared component or layout. → Build shared files in the main session before the batch.
- **A signed-in page is visible by typing its URL** → access was only hidden in the navigation. → Check the session and role on the server for that route.
- **A design hook rewrote fonts or colors right after a page was written** → another plugin's hook reported findings and they were applied. → Show them to the user as suggestions; the approved design system wins until the user agrees to change it.
- **Search results show the wrong title or a duplicate description** → metadata was copied from another page. → Give each page a unique title and description.
