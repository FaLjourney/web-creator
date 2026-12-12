# Scroll motion

Reference for the `scroll-motion` skill and for the front-end audit. The rule behind everything here: motion helps the visitor read and act, or it is removed.

## Motion budget

The page motion budget is in `motion-graphics.md` in this folder: one main moment per page (a main motion graphic or a main scroll moment, never both) and at most two supporting moments. It counts scroll effects, motion graphics, and moving backgrounds together. The limits below apply to scroll effects within that budget; record any deviation the brief asks for, with its reason, in `docs/motion.md`.

- Light reveals may repeat, with one pattern, and not on every small element.
- Parallax only on backgrounds, images, or decoration; never on body text, buttons, prices, forms, or navigation.
- At most one pinned section per page, and only for a sequence that must be read step by step.
- Horizontal scroll only for galleries or collections that are natural to browse sideways; important content stays reachable without finishing the horizontal scroll.
- Smooth scrolling is not a default. Use it only when the brief asks for a cinematic feel and every anchor, modal, nested scroll area, and keyboard path has been tested.
- Dashboards, data pages, checkout, and long forms stay still.

The brief's **Energy** line sets the ceiling (table in `motion-graphics.md`): `calm` means no scroll effects or light reveals only, `lively` reveals plus one light main moment, and `cinematic` one scrubbed or pinned main moment. The **Scroll effects** line lists effects the user wants or does not want.

## Effect catalog

| Effect | First choice | Move to GSAP ScrollTrigger when |
|---|---|---|
| Reveal when entering the viewport | IntersectionObserver adding a class | The reveals become a long, ordered timeline |
| Reading progress | CSS `animation-timeline: scroll()` | The progress drives other elements |
| Light background parallax | CSS `animation-timeline: view()` | Many layers with different speeds and ranges |
| Sticky visual with scrolling text | CSS `position: sticky` | The visual changes with each text step |
| Scrubbed timeline | GSAP ScrollTrigger | Almost always, because syncing and cleanup are hard by hand |
| Pinned section | GSAP ScrollTrigger | Almost always |
| Horizontal scroll driven by vertical scroll | GSAP ScrollTrigger | Almost always; consider native horizontal scroll first |
| Sideways gallery | CSS scroll snap | It must stay in sync with progress or other animation |
| Counting numbers | IntersectionObserver | The numbers are part of a larger timeline |

CSS scroll-driven animations are not in every browser a visitor may use (see Version notes), so:

- wrap them in `@supports (animation-timeline: view())` or the matching feature query;
- the state without animation must be complete and readable;
- never hide content with CSS that depends on a timeline;
- test the fallback by removing the `@supports` branch.

## Implementation rules

### General

- Animate `transform` and `opacity`; avoid width, height, top, left, margin, and other layout properties.
- Content is present and readable before JavaScript runs.
- No raw `scroll` event listeners that animate every frame.
- One scroll system per page; never two smooth scrollers or two controllers of the scroll position.
- Anchor links, back-to-top buttons, modals, drawers, and nested scroll areas keep working.
- The scroll position does not jump when images, fonts, or data finish loading.

### Parallax

- The background moves slightly slower than the content; keep the speed difference small.
- Give parallax layers extra size (bleed) so no empty edge shows.
- Text and calls to action stay where they are read.
- On mobile, shorten the movement or turn off decorative layers.
- Parallax never covers for a weak hierarchy.

### Background motion

Moving backgrounds come from the Background system block in `docs/design-system.md` and the recipes in `backgrounds.md` in this folder.

- At most one moving background per page, on the hero or one stage section; `calm` energy has none.
- Parallax moves only the background layer; text, buttons, and prices stay still.
- Ambient motion (a slow gradient, aurora, or shader) is slow enough not to draw the eye away from the headline, and loops without a visible jump.
- Prefer an animated CSS gradient or a CSS transform; canvas or a shader only when CSS cannot produce the recipe, with the reason recorded.
- Pause when the section is off screen or the tab is hidden; show one static frame with `prefers-reduced-motion: reduce`.
- Canvas and shaders have a static poster that is complete on its own, a capped pixel ratio, and a lower resolution and frame rate on mobile; turn them off on weak devices.
- Never on dashboards, checkout, forms, or tables.

### Pinned sections

- An Anatomy figure (see `anatomy.md`) in a pinned or scrubbed section: this skill owns only the trigger; the figure keeps its own motion, and no layered parallax runs around its detail.

- Only when the sequence of steps is the point of the section.
- The visitor can see progress: a changing visual, step numbers, or a progress bar.
- The pinned scroll distance is not much longer than the content it shows.
- On mobile, consider turning it into normal stacked sections.
- Never pin forms, checkout, data tables, or content people need to scan freely.

### Horizontal scroll

- Show that there is more content to the side.
- Offer another way to reach important items, such as a grid, buttons, or a list.
- Vertical scroll turned into horizontal scroll starts and stops cleanly at both ends of the section.
- Keyboard and screen reader order follows a sensible DOM order.

### GSAP ScrollTrigger

- Register the plugin once.
- Use `gsap.matchMedia()` for desktop, mobile, and `(prefers-reduced-motion: reduce)` variants.
- Clean up tweens and ScrollTriggers when a component unmounts or the page changes.
- Call `ScrollTrigger.refresh()` after fonts, images, and async content have loaded.
- No `markers: true` in production.
- Do not pin an element that CSS `position: sticky` also controls.
- Record why GSAP was chosen and the added JavaScript size in `docs/motion.md`.

### By stack

- **React and Next.js**: animations live in client components; use the `useGSAP` hook from `@gsap/react` with a `scope` ref, or `gsap.context()` inside `useEffect` with `ctx.revert()` in the cleanup. Never run GSAP during server rendering.
- **Svelte and SvelteKit**: run only in the browser (`onMount`), clean up on destroy, and do not block prerendering.
- **Vue and Nuxt**: set up after mount and clean up on unmount.
- **Astro and static HTML**: prefer CSS and IntersectionObserver; load GSAP only on the pages that need it.
- **Laravel and Django templates**: keep the scroll script in its own JavaScript module, so it can be tested and turned off without touching the content markup.

## Accessibility and comfort

- `prefers-reduced-motion: reduce` turns off parallax, scrubbing, pinning, and smooth scrolling; content shows in its final state.
- Motion is never the only sign of a status, an order, or a successful action.
- Moving elements never pull keyboard focus out of reading order.
- Avoid large scale or rotation changes, which can cause discomfort.
- The visitor stays in control: scrolling is never fought, held back, or reset without a clear reason.
- Test with the keyboard only: Tab, Shift+Tab, Enter, Esc, and anchor jumps.

## Performance

- Load effects below the first screen lazily when possible.
- Optimize parallax images and give them explicit sizes so they cause no layout shift.
- Avoid `will-change` on many elements at once, and limit how many layers move together.
- Measure the page with and without the effects: LCP, CLS, INP, JavaScript size, and scroll smoothness on a mid-range phone.
- When an effect makes scrolling stutter, remove layers and large blurs or shadows before trying clever optimizations.

## Right and wrong

Right: a product hero whose background moves slightly slower while text and button stay still; a three-step process with a sticky visual that changes with the text and becomes three normal blocks on mobile; a portfolio gallery with horizontal scroll snap and buttons to reach every item; a reading progress bar on long articles.

Wrong: every section fading up, sliding, rotating, and parallaxing at once; prices and the checkout button moving while scrolling; a simple "how it works" pinned for several screens to look sophisticated; an important gallery reachable only by finishing a long horizontal scroll; smooth scrolling on a dashboard; content that disappears when JavaScript fails or the browser lacks scroll timelines.

## Version notes

Checked on 2026-12-11.

- CSS scroll-driven animations (`animation-timeline`, `scroll()`, `view()`, `animation-range`), from MDN browser-compat-data: Chrome and Edge 115, Safari 26 (September 2025), Firefox 159 (October 2026). Visitors on older browsers and devices still get no animation, so the `@supports` fallback stays required.
- GSAP, including ScrollTrigger and the formerly paid plugins such as ScrollSmoother and SplitText, is free for commercial use and installed from the public `gsap` npm package, according to the gsap-skills README published by GreenSock.
- The React integration is the `useGSAP` hook from the `@gsap/react` package, which scopes selectors and reverts animations on unmount.
- The gsap-skills plugin is published by the `greensock` GitHub organization, which also hosts the GSAP source. Its marketplace and plugin are both named `gsap-skills`; it contains `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-utils`, `gsap-react`, `gsap-performance`, and `gsap-frameworks`.
