---
name: motion-graphics
description: Plans and builds a motion graphic for a website in the lightest format that works (CSS and SVG, GSAP, Lottie, Rive, or video). Use when the brief or the user asks for a motion graphic, an animated logo or headline, an animated explainer or isometric figure, a product demo animation, an animated mascot or icon, or page transitions. Not for scroll effects such as parallax or pinned sections (use scroll-motion), 3D scenes (use add-3d), or simple hover and focus states (use build-page).
argument-hint: "[page or section] [motion goal, optional]"
---

# Motion graphics

Request: $ARGUMENTS

A motion graphic earns its place by making something clearer: who the brand is, how the product works, or what changed. This skill picks the type from the catalog, writes a storyboard, chooses the lightest format, builds the still end state first, adds the motion toward it, and checks the frames. Read `${CLAUDE_PLUGIN_ROOT}/references/motion-graphics.md` (catalog, storyboard) and the page motion budget in `${CLAUDE_PLUGIN_ROOT}/references/visual-director.md` before step 2, `${CLAUDE_PLUGIN_ROOT}/references/motion-formats.md` before step 4, and `${CLAUDE_PLUGIN_ROOT}/references/motion-qa.md` before step 6.

**Contract check on entry.** When `docs/site-brief.md` holds an autonomous `## Execution` contract that the user has not approved or re-confirmed in this session's conversation (a new session, a cloned project, this skill called directly), act on none of its permissions: show the summary and ask once, as in "Approval in this session" in `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`, and work `guided` until the user says yes.

## Boundaries

| Part | Owner |
|---|---|
| Visual direction and brand character | `design-system` (with `frontend-design` when present) |
| Motion tokens: durations, easing, distances | `design-system`, in `docs/design-system.md` |
| Type, storyboard, format, build, fallback, frame checks | `motion-graphics` |
| Scroll triggers, pins, scrubbing, parallax, horizontal scroll | `scroll-motion` |
| Background motif, intensity, and moving backgrounds | Background system in `design-system`, built by `scroll-motion` |
| 3D objects and scenes | `add-3d` |
| A detailed isometric explanatory figure | The Anatomy companion, through `${CLAUDE_PLUGIN_ROOT}/references/anatomy.md` |
| Final review | `audit-frontend` |

When a motion graphic is driven by scroll (MG-21, MG-22, or any scrubbed MG), this skill writes its content and storyboard, and `scroll-motion` builds the trigger and scroll behavior. Both follow the one page motion budget, which belongs to `visual-director`.

## 1. Read the brief, assets, and tokens

Read `docs/site-brief.md` (the **Energy**, **Motion goal**, **Motion assets**, and **Scroll effects** lines under Visual direction, the depth under Profile), `docs/design-system.md` (motion tokens and the Background system block), `docs/stack.md`, the page in question, and `docs/motion.md` if it exists. List the assets that really exist: logo SVG, illustrations, photos, product screenshots, Lottie or Rive files, video, 3D models. When `docs/content-assets.md` exists, take them from its asset registry by ID, and take every claim the motion shows (a feature, a number, a before and after) from its claims, `verified` or `user-approved` only.

When assets are missing, propose motion that can be built from what the project already has: the logo, the type, simple shapes, real screenshots, or product data. Never invent product screenshots or features.

When the page is a dashboard, admin panel, checkout, long form, or data table, offer only state feedback (MG-15 where it helps), say so in one sentence, and stop.

## 2. Goal, budget, and type

1. Name the goal in one phrase: identity, explanation, product proof, interaction, atmosphere, or campaign.
2. When `docs/experience-plan.md` exists, take this page's motion graphics, sections, and limits from it; a motion graphic that is not in the plan is added only after `visual-director` updates the plan. Without a plan, apply the page motion budget and the Energy ceiling in `${CLAUDE_PLUGIN_ROOT}/references/visual-director.md` and count what the page already has in `docs/motion.md`, including scroll moments, 3D, and a moving background: one main moment per page, at most two supporting moments from different capabilities.
3. Choose the type from the catalog with "Choosing by need", and write one sentence that ties it to the product or message. If nothing in the catalog makes the end state clearer than the start, recommend no motion graphic and record that decision.

## 3. Storyboard

Write the storyboard from the reference into `docs/motion.md` for every main and supporting motion graphic, with its row in the motion inventory table. Its `- Assets:` line names the registry IDs in backticks when the project has a registry, so the source and license live in one place. Nothing is coded before the storyboard exists. Micro-interactions that follow the component tokens need only an inventory row.

When this stage waits for approval ("Approval points" in the `new-site` skill), show the type, the storyboard, the format, and the budget before building; the user approves the direction, not every keyframe. In `quick` depth, when the user has said to keep going, or in an autonomous run (`autonomous-preview` or `autonomous-production`), record it (in `docs/run-log.md` for an autonomous run) and continue. In an autonomous run, build only when the contract allows `motion-graphics` (or `video-motion` for MG-24), use only the companions its `Companions` line allows (Lottie, Rive, or Remotion tooling counts), and stop on the unified stop conditions in `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`. In every mode, stop and ask when:

- branded assets must be made or bought;
- the motion needs a video or 3D that changes the scope;
- a render service, an asset, or a license costs money (for example a Remotion Company License, see `motion-formats.md`);
- an Anatomy figure would be Epic tier, or Hero tier without a time budget in the brief;
- the motion would change the product's message in a material way;
- the motion cannot meet the performance budget.

## 4. Format

Take the lightest format from the ladder in `motion-formats.md` that can show the storyboard, and write the reason in the storyboard when it is not CSS and SVG. 3D goes to `add-3d`; scroll triggers go to `scroll-motion`; a moving background goes to the background system.

For an explanation of a system, algorithm, or mechanism (usually MG-05 or MG-07), check the offer gate in `${CLAUDE_PLUGIN_ROOT}/references/anatomy.md`. When it passes, the format is `anatomy-figure`: ask the figure questions from that file, write its figure contract, and follow its tiers (an Epic always waits for the user's choice) and its fallback when the Anatomy skill is not installed.

Companions when present (see `${CLAUDE_PLUGIN_ROOT}/references/companions.md`): `gsap-core`, `gsap-timeline`, `gsap-plugins`, and `gsap-react` from gsap-skills for GSAP work; `motion-design` from LottieFiles for timing and choreography; `rive` from Rive's plugin for Rive files; Remotion's skills for rendering a video. Without them, follow the reference files and check the library's current documentation before writing code. A missing companion never stops the page.

## 5. Build

Never skipped:

- Build the still end state first: headline, image, diagram, and call to action are complete and readable in the HTML. Script adds the start state only when the animation will run, so a failed script never hides content.
- Use the motion tokens from `docs/design-system.md`; no component invents its own duration or easing without a recorded reason.
- Animate `transform` and `opacity` where possible; for SVG lines, `stroke-dashoffset`.
- `prefers-reduced-motion: reduce` shows the end state or a static version.
- Text split for animation stays one readable sentence for assistive technology; decorative motion is hidden from it; informative motion has a label or a text summary.
- Hover-only motion gets a tap, state, or end-state version on touch screens, and the mobile storyboard has fewer moving parts.
- Explanatory motion can be replayed or stepped through; anything that moves for more than 5 seconds next to content can be paused.
- Timelines, observers, canvas loops, players, and listeners are cleaned up on unmount, and pause when off screen or when the tab is hidden, following the lifecycle rules in `docs/stack.md`.
- Assets below the first screen load lazily; record each asset's source and license in the asset registry of `docs/content-assets.md` (in the storyboard only at depth `quick`, where there is no registry).

## 6. Check the frames

Run the checks in `motion-qa.md`: start, middle, and end frames at 360 and 1280 px; JavaScript off; reduced motion; dark mode when the site has it; every trigger with the keyboard; repetition; performance before and after; the console. Judge the frames with the critique questions there.

Pass: every check in the table in `motion-qa.md` passes or its problem is fixed. Without a browser tool, check the code against the rules, tell the user plainly that the frame check was not done because this session cannot render the page, write the same in `docs/motion.md` and the item's Evidence, and never say the motion graphic passed.

## 7. Record

Write in `docs/motion.md` the frames and widths checked, the screenshot paths, problems found and fixes, added JavaScript and asset sizes, and any motion graphic that was dropped and why. Update the page's Evidence in the build plan or sitemap.

## Gotchas

Each item is symptom, then cause, then fix.

- **Content is missing when the script fails or loads late** → the start state (hidden, moved, or scaled to zero) was written in CSS or HTML. → Make the end state the default and let the script set the start state just before it animates.
- **The hero is busy and the headline is hard to read** → a main motion graphic, a moving background, and kinetic type all run in the same section. → Keep one main moment; make the background calm or still, and drop the kinetic type.
- **A screen reader reads the headline letter by letter, or skips it** → the text was split into spans without accessible text. → Use the splitting library's accessibility option (for GSAP SplitText the default `aria: "auto"`), or keep a visually hidden copy of the sentence.
- **Lines break oddly after fonts load** → text was split by lines before the web font arrived. → Split after `document.fonts.ready`, or use GSAP SplitText `autoSplit` with the animation created in `onSplit()`.
- **The page feels slower after the motion graphic was added** → a heavy player or file loads on the first screen, or a canvas keeps running off screen. → Load below-the-fold assets lazily, pause loops when hidden, and compare LCP and INP before and after.
- **The app demo shows buttons the product does not have** → the interface was drawn from imagination. → Use real screenshots, or label it an illustration and mark it `TODO(content)`.
- **The storyboard promises more than the product does** (a faster result, a feature that is planned) → the motion was written for effect, not from the claims. → Use only claims that are `verified` or `user-approved` in `docs/content-assets.md`; the motion never changes the product's promise.

## Version notes

Checked on 2026-12-11; see the Version notes in `${CLAUDE_PLUGIN_ROOT}/references/motion-formats.md` for runtime packages, licenses, and browser support, and in `${CLAUDE_PLUGIN_ROOT}/references/motion-qa.md` for the frame check. This skill has not yet been run in an eval scenario.
