---
name: scroll-motion
description: Plans and builds scroll-driven motion for a website with the lightest technology that works. Use when the brief or the user asks for scroll effects, reveal on scroll, parallax, a moving background, pinned or horizontal sections, or scrollytelling, or when a scroll effect is janky, traps the visitor, or breaks on mobile. Not for ordinary hover, page-load, or component transitions (use build-page), 3D scenes (use add-3d), or a general visual redesign (use design-system).
argument-hint: "[page or section] [effect, optional]"
---

# Scroll motion

Request: $ARGUMENTS

Scroll is how visitors read and control a page, not a stage that must always move. Motion graphics (logo reveals, explainers, product or interface in action) belong to the `motion-graphics` skill; when one is driven by scroll, that skill writes its storyboard and this skill builds the trigger and scroll behavior. This skill decides whether a page needs scroll motion at all, which effect fits, the lightest technology for it, and proves the result does not get in the visitor's way. The catalog, budget, and detailed rules are in `${CLAUDE_PLUGIN_ROOT}/references/scroll-motion.md`; read it before step 2.

**Contract check on entry.** When `docs/site-brief.md` holds an autonomous `## Execution` contract that the user has not approved or re-confirmed in this session's conversation (a new session, a cloned project, this skill called directly), act on none of its permissions: show the summary and ask once, as in "Approval in this session" in `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`, and work `guided` until the user says yes.

## 1. Motion inventory

Read `docs/site-brief.md` (the **Energy** and **Scroll effects** lines under Visual direction, the depth under Profile), `docs/design-system.md` (motion tokens, and the Motion line of the Background system block), `docs/stack.md`, and the page in question. Then write or update `docs/motion.md` with one row per effect:

| Section | Purpose of the motion | Effect | Technology | Mobile | Reduced motion |
|---|---|---|---|---|---|

Each effect must answer three questions in the Purpose column: what information or feeling does it help, what is lost if it is removed, and can the visitor still read and act without it. If the first answer is unclear, the effect is not built. When `docs/experience-plan.md` exists, build only the scroll effects and moving backgrounds it lists for this page, within their limits; anything else waits for `visual-director` to update the plan. Without a plan, apply the page motion budget in `${CLAUDE_PLUGIN_ROOT}/references/visual-director.md`, which counts motion graphics, 3D, and moving backgrounds too: one main moment per page, so a pinned or scrubbed moment cannot sit next to a main motion graphic. Then the scroll limits in the reference file: parallax only on backgrounds and decoration, at most one pinned section, and none on dashboards, data pages, checkout, or long forms. A deviation the brief asks for is recorded with its reason.

Scroll motion follows the order of the approved content: when `docs/content-assets.md` exists, the steps of a sticky or pinned story are the steps in its content pack, the images are registered assets (by ID in `docs/motion.md`), and no effect reorders, hides, or changes the message to suit the animation.

Moving backgrounds (a parallax background layer, or ambient motion such as a slow aurora or a shader) are effects too and get their own row; follow "Background motion" in the reference file: at most one moving background per page, on the hero or one stage section only, never on dashboards, checkout, forms, or tables.

When this stage waits for approval ("Approval points" in the `new-site` skill), show the inventory to the user before writing code. In `quick` depth, when the user has said to keep going, or in an autonomous run (`autonomous-preview` or `autonomous-production`), record it (in `docs/run-log.md` for an autonomous run) and continue. In an autonomous run, build only effects whose capability the contract allows (`scroll-motion`, and `background-system` for a moving background), keep inside its performance budget, use only the companions its `Companions` line allows, and stop on the unified stop conditions in `${CLAUDE_PLUGIN_ROOT}/references/autonomous-execution.md`.

## 2. Choose the technology

Start from the lightest option in the catalog and move up only when the effect needs it: CSS (`position: sticky`, scroll snap, scroll-driven animations inside `@supports`), then IntersectionObserver, then GSAP ScrollTrigger. GSAP is added to the project only for scrubbed timelines, pins, horizontal scroll driven by vertical scroll, or many layered speeds; write the reason and the added JavaScript size in `docs/motion.md`, and install it with the package manager from `docs/stack.md`.

Companions when present (see `${CLAUDE_PLUGIN_ROOT}/references/companions.md`): `gsap-skills:gsap-scrolltrigger`, `gsap-skills:gsap-core`, `gsap-skills:gsap-timeline`, and `gsap-skills:gsap-react` for GSAP work, `modern-web-guidance:modern-web-guidance` for CSS scroll-driven animations, and the third-party `motion-design-skills:motion-background` or `webgl-animation-skills:shader-glsl` skills only for a moving background that CSS cannot do. Without them, follow the reference file and check the current GSAP or MDN documentation before writing code.

## 3. Build

Follow the implementation rules in the reference file. The ones that are never skipped:

- Content exists and is readable before any script runs and when animations are not supported; motion only refines how it enters.
- Animate `transform` and `opacity` only. No raw `scroll` listeners driving every frame, and one scroll system per page.
- `prefers-reduced-motion: reduce` turns off parallax, scrubbing, pinning, and smooth scrolling and shows the final state.
- Anchor links, back-to-top, modals, drawers, nested scroll, and the keyboard keep working.
- Moving backgrounds pause when off screen or when the tab is hidden, show one static frame with reduced motion, and have a static poster when canvas or a shader fails; on mobile they run slower, at lower resolution, or not at all.
- GSAP effects are created in the framework's client-side lifecycle and cleaned up on unmount or navigation (for React, the `useGSAP` hook from `@gsap/react` or `gsap.context()` with `revert()`), with `gsap.matchMedia()` for desktop, mobile, and reduced motion, and no `markers` in production.

## 4. Check on several scroll positions

A screenshot of the top of the page says nothing about scroll motion. With a browser tool (see companions):

1. Open the page at 360, 768, and 1280 px (`quick` depth: 360 and 1280).
2. For each main effect, take screenshots before, in the middle, and after it, and save them in `docs/screenshots/` (not committed).
3. Scroll slowly and fast; look for jumps, empty edges, overlaps, and elements left behind.
4. Jump to each anchor in the navigation, including targets past a pin or parallax.
5. Resize the window and, on mobile emulation, rotate it (`quick` depth: skip rotation).
6. Emulate `prefers-reduced-motion: reduce` and check that every piece of content is visible in its final state.
7. Disable JavaScript (and, for CSS timelines, remove the `@supports` branch) and check the page is complete.
8. Read the console for errors and measure layout shift.
9. Judge by eye whether the motion makes order and hierarchy clearer or only adds noise; when `ui-design-review:ui-review` is available, include the mid-scroll screenshots in its critique.

Pass: no step finds a problem that was left unfixed. Without a browser tool, check the code against the rules, then tell the user plainly that the scroll check was not done because this session cannot render the page, and write the same in `docs/motion.md` and the item's Evidence. Never say the motion passed.

## 5. Record

Write in `docs/motion.md` the positions and widths checked, the screenshot paths, the problems found, and the fixes. Update the page's Evidence in the build plan or sitemap. If GSAP was added, record the reason and size; if an effect was dropped because it failed the purpose test or the checks, record that too.

## Gotchas

Each item is symptom, then cause, then fix.

- **Content is invisible with reduced motion, without JavaScript, or in a browser without scroll timelines** → the start state hides content and only the animation reveals it. → Make the visible state the default and let motion only refine it.
- **The page jumps after images load, or pins start in the wrong place** → image sizes were not reserved, or ScrollTrigger measured too early. → Give media explicit sizes and call `ScrollTrigger.refresh()` after fonts, images, and async content are ready.
- **A pin works on desktop but traps visitors on phones** → its scroll distance was never tested on a small viewport. → Use `gsap.matchMedia()` and fall back to normal stacked sections on mobile.
- **Animations multiply after navigating back and forth** → old ScrollTriggers were not cleaned up. → Create them in the lifecycle with cleanup, then test navigation both ways.
- **Anchors land in the wrong place** → pin spacing and the fixed header were not counted. → Test every anchor and set the scroll offset.
- **Scrolling feels heavy** → too many moving layers, large blurs or shadows, or many `will-change` hints. → Remove layers before adding optimizations, and animate only transform and opacity.

## Version notes

Checked on 2026-12-11; see the Version notes in `${CLAUDE_PLUGIN_ROOT}/references/scroll-motion.md` for browser support of CSS scroll-driven animations, GSAP licensing, and the gsap-skills plugin.
