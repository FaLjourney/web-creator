# Motion formats

Reference for the `motion-graphics` skill: which format to use for a motion graphic, lightest first, how to prepare its assets, and which optional companions help. The catalog is in `motion-graphics.md`; the page motion budget is in `visual-director.md`.

## Lightest format first

Start at the top and move down only when the storyboard needs it. Write the reason for anything below CSS and SVG in the storyboard's Format line.

| # | Format | Good for | Cost and cautions |
|---|---|---|---|
| 1 | CSS and SVG | Icons, lines, simple morphs, reveals, calls to action, a drawn logo | No added library; the easiest to give a fallback |
| 2 | DOM or SVG with GSAP | Timelines, split text, ordered shape changes, Flip layout changes, motion along a path | Adds the `gsap` package; load it only on pages that use it |
| 3 | GSAP ScrollTrigger | Motion driven by scroll: pins, scrubbing, horizontal showcase | Owned by `scroll-motion`; see `scroll-motion.md` |
| 4 | Lottie or dotLottie | Vector illustrations and icons that already exist as animation files | Adds a player runtime; check file size, layer count, and the still frame |
| 5 | Rive | Animation that reacts to state or input: characters, interactive icons, onboarding | Adds a runtime and a canvas; check the state machine, inputs, and a still image fallback |
| 6 | Canvas | Generative patterns, particles, light visualizations | Cap object count, pixel ratio, and frame rate; pause when off screen |
| 7 | Video | Complex visual stories, rendered launches and explainers | Large files; needs a poster, controls, a smaller file for mobile, and the information in text |
| 8 | Shader (WebGL) | GPU effects that are the main moment | Only for the main moment, with a static poster and a WebGL failure path |
| 9 | 3D (Three.js and similar) | Objects and scenes in 3D | Goes through the `add-3d` skill, never built inside `motion-graphics` |

A separate path, outside the ladder: `anatomy-figure`, one detailed isometric figure made with the Anatomy companion when the offer gate in `anatomy.md` passes. It sits between SVG and WebGL in weight, depending on its tier.

The page motion budget and the energy level still apply whatever the format. A heavier format does not buy a larger budget.

## Format notes

### CSS and SVG

- Animate `transform` and `opacity`; for SVG lines, `stroke-dashoffset`.
- Keyframes use the motion tokens (`--motion-duration-*`, `--motion-ease-*`) from `docs/design-system.md`.
- Put all motion inside `@media (prefers-reduced-motion: no-preference)`, or turn it off in a `reduce` block, so the default is the still end state.
- Same-document page transitions can use the View Transitions API (`document.startViewTransition`) and cross-document ones the `@view-transition` rule; both need a normal page change as the fallback (support in Version notes).

### GSAP

- Install `gsap` with the package manager from `docs/stack.md`. Register only the plugins in use.
- Use timelines for ordered steps, `gsap.matchMedia()` for desktop, mobile, and reduced-motion variants, and clean up on unmount (for React, `useGSAP` from `@gsap/react`).
- SplitText: its default `aria: "auto"` puts the full text in an `aria-label` on the split element and hides the pieces from assistive technology, which does not keep links or other nested elements. For text with links, use `aria: "hidden"` and a visually hidden copy of the text. Split by lines only after fonts have loaded, or use `autoSplit: true` and create the animation in `onSplit()`.
- Flip for layout changes (MG-06, MG-17, MG-19); MotionPath for flow diagrams and routes (MG-07, MG-08).

### Lottie and dotLottie

- The current web players from LottieFiles are `@lottiefiles/dotlottie-web` (with `@lottiefiles/dotlottie-wc` as a web component and `@lottiefiles/dotlottie-react` for React), MIT licensed. The older `lottie-web` player also exists. Check the current documentation before writing player code.
- Prefer a `.lottie` file over a large JSON file, and check the file size and layer count before adding it.
- Decide which still frame represents the end state; with reduced motion, the player does not autoplay and shows that frame or a static SVG or image.
- A decorative animation is hidden from assistive technology; an informative one has a text label or a caption next to it.
- Load it lazily when it is below the first screen.

### Rive

- Web runtimes from Rive are `@rive-app/canvas`, `@rive-app/webgl2`, and `@rive-app/react-canvas`, MIT licensed. Check the current documentation before writing runtime code.
- Record the state machine name and its inputs in the storyboard, so the code and the design file agree.
- Give the canvas a fixed size to avoid layout shift, and a still image fallback for no JavaScript and reduced motion.
- Interactive Rive elements still need keyboard access; a canvas alone is not a button.

### Canvas

- Cap `devicePixelRatio` at about 1.5 to 2, lower the object count and frame rate on mobile, and stop the loop when the canvas is off screen or the tab is hidden.
- The canvas is decorative unless it carries information; when it does, the same information is in text or a static chart.

### Video

- MP4 (H.264) for reach, WebM where it is smaller; a poster image; `preload="none"` or `metadata` below the first screen; a smaller file for mobile.
- Autoplay only when muted, short, not essential, and with a visible pause control; never autoplay with sound.
- Captions for speech, and a text summary of the information next to the video.
- Remotion can render motion graphics from React code into a video file. The website ships the rendered file; embedding the live `@remotion/player` adds React code to the page and is used only when the video must change with data. Remotion has its own license (see Version notes): check it with the user before using Remotion for a company.

### Shader and 3D

- A shader is for the main moment only, with a static poster that is complete on its own and a path for when WebGL fails. For backgrounds, follow `backgrounds.md` and `scroll-motion.md`.
- 3D goes through `add-3d`, which owns the model pipeline, the poster, and the fallbacks.

## Assets

- Logos and icons are clean SVG files with a `viewBox` and no embedded raster images.
- Product screenshots come from the real product. Until real ones exist, label them as illustrations and mark them `TODO(content)`.
- Name animation files by what they show, for example `hero-pattern-grow.lottie`, not `animation-final-2.json`.
- When a new animation is made, keep its editable source with the project: the SVG source, the Rive file, the Remotion project, or the design file.
- Record who made each asset and its license in the storyboard's Assets line. An animation downloaded from a marketplace keeps its license terms with it.

## Companions

All are optional. Without them, `motion-graphics` uses CSS, SVG, and the stack's own tools. Detect them in the session's skill list; never install them for the user (see `companions.md`).

| Companion | Source | Used for |
|---|---|---|
| `gsap-core`, `gsap-timeline`, `gsap-plugins`, `gsap-react`, `gsap-scrolltrigger` | gsap-skills plugin by GreenSock | Tweens, timelines, SplitText, Flip, MotionPath, React cleanup, and scroll-driven motion |
| `motion-design` | LottieFiles/motion-design-skill | Timing, easing, and choreography principles before writing animation code; it does not make Lottie files |
| `rive` | rive-app/skills plugin by Rive | Rive files, state machines, and runtimes |
| Remotion skills | remotion-dev/skills | Rendering a video motion graphic from React (MG-24) |
| `motion-background`, `shader-glsl` | iart-ai, third-party | Moving backgrounds only, through the background system |
| `anatomy` | wheresryan22/anatomy, third-party | One detailed isometric explanatory figure, through `anatomy.md` |

## Version notes

Checked on 2026-12-11.

- npm registry, latest versions and licenses on that date: `gsap` 3.15.1 (GreenSock standard no-charge license), `@lottiefiles/dotlottie-web` 0.83.2, `@lottiefiles/dotlottie-wc` 0.12.2, `@lottiefiles/dotlottie-react` 0.22.3, `lottie-web` 5.13.0, `@rive-app/canvas` 2.59.0, `@rive-app/webgl2` 2.59.0, `@rive-app/react-canvas` 4.43.0 (all MIT), and `remotion` and `@remotion/player` 4.0.549 (Remotion license).
- GSAP SplitText `aria` and `autoSplit` behavior is from the GSAP SplitText documentation.
- View Transitions, from MDN browser-compat-data: same-document `document.startViewTransition` in Chrome and Edge 111, Safari 18, Firefox 144; cross-document `@view-transition` in Chrome and Edge 126, Safari 18.2, and Firefox 162 (released 2026-12-08). Visitors on older browsers get a normal page change, so the fallback stays required.
- Remotion license (`LICENSE.md` in remotion-dev/remotion): free for individuals, for-profit organizations with up to 3 employees, non-profits, and evaluation; other companies need a paid Company License. It states that the license will change in Remotion 5.0. This is a summary, not legal advice; the user reads the license.
- Companion sources are in the Version notes of `companions.md`.
- No motion graphic from this catalog has yet been built in an eval run with these runtimes; the format order and notes are written guidance.
