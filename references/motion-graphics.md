# Motion graphics

Reference for the `motion-graphics` skill and for the front-end audit: the page motion budget, a catalog of 24 motion graphic types (MG-01 to MG-24), how to choose between them, the storyboard every main motion graphic needs, timing, and anti-patterns. Formats and companions are in `motion-formats.md`; the checks are in `motion-qa.md`.

A motion graphic is chosen by what it must communicate, not by what is in fashion. Every motion graphic can be described in three states:

1. the start state;
2. the change;
3. the end state the visitor understands.

If the end state is not clearer than the start state, the motion graphic is decoration: make it very light or remove it.

## Page motion budget

This is the one motion budget for a page. It covers motion graphics, scroll motion, and moving backgrounds together; `scroll-motion.md` and `backgrounds.md` add limits for their own effects but never a second budget. The brief may change it; record any deviation and its reason in `docs/motion.md`.

- **One main moment per page.** It is either a main motion graphic or a main scroll moment (a pin, a scrubbed timeline, a horizontal showcase), never one of each. On the home page it sits in the hero or one showcase section.
- **At most two supporting moments:** one supporting motion graphic that explains a process or a feature, and one moving background (see `backgrounds.md`). A moving background never replaces the main moment, and it is calm when the main moment is busy.
- **Micro-interactions and light reveals** (MG-15, MG-16, MG-17, MG-20) may repeat with one pattern and do not count as moments.
- The main moment and a supporting moment are never the largest thing in the same section.
- Motion ends in a clear end state. Loops are only for atmosphere, a status that really continues, or a character that is meant to feel alive.
- Dashboards, admin panels, checkout, long forms, and data tables get state feedback only (MG-15 where useful).

The brief's **Energy** line sets the ceiling:

| Energy | Main moment | Supporting moments |
|---|---|---|
| `calm` | None, or one explanatory motion graphic (MG-05, MG-06, MG-09) that plays once | Light reveals and micro-interactions; no moving background |
| `lively` | One main moment, light: plays on load or on entering the viewport | One supporting motion graphic; at most a light hero parallax as the moving background, and only if the main moment is quiet |
| `cinematic` | One main moment that may be scroll-driven, pinned, or a video | One supporting motion graphic, one ambient or parallax background in the hero, and page transitions (MG-19) |

Starting budget per kind of page:

| Page | Budget |
|---|---|
| Landing or home page | 1 main + 1 supporting |
| Portfolio or campaign | 1 cinematic main + controlled page transitions |
| Product or SaaS | 1 product proof (MG-10, MG-11, MG-13, MG-14) + 1 process (MG-05, MG-06, MG-07) |
| Local service | 1 light identity or process moment, usually MG-06 with real photos |
| Online store | A configurator or transformation (MG-13, MG-06) only where it helps choosing |
| Dashboard or form | State feedback only |

## Catalog

Each entry gives the goal, an example, the usual format (lightest first), the trigger, the static fallback, and the main risk.

### Brand identity

#### MG-01 Logo reveal

- **Goal**: introduce the identity in one to two seconds.
- **Example**: the logo's lines draw themselves, shapes join, then the brand name appears.
- **Format**: SVG and CSS, or GSAP.
- **Trigger**: first load, or entering the viewport.
- **Fallback**: the static logo, visible at once.
- **Risk**: blocks content when it becomes a long splash screen.

#### MG-02 Kinetic wordmark

- **Goal**: make the product or campaign name memorable.
- **Example**: letters arrive in order, one word changes, or the type moves to a rhythm.
- **Format**: CSS, GSAP SplitText, or SVG.
- **Trigger**: hero load or scroll.
- **Fallback**: the full headline as plain text.
- **Risk**: an unreadable headline, and broken text for assistive technology when the split is not handled.

#### MG-03 Living brand motif

- **Goal**: turn a brand pattern or shape into a recognizable visual signature.
- **Example**: a pattern that turns slowly, a wave that changes shape, geometric shapes that rearrange.
- **Format**: SVG, canvas, GSAP, or a light shader.
- **Trigger**: ambient in the hero, or hover.
- **Fallback**: the static motif.
- **Risk**: a moving wallpaper that competes with the text.

#### MG-04 Mascot in action

- **Goal**: give personality and guide attention.
- **Example**: a mascot waves, points to the call to action, or reacts when a button is pressed.
- **Format**: Rive or Lottie.
- **Trigger**: idle, hover, click, or a successful action.
- **Fallback**: the static mascot illustration.
- **Risk**: feels childish to an audience that needs formal trust.

### Explanation

#### MG-05 Step-by-step process

- **Goal**: explain how something works in three to five steps.
- **Example**: input goes in, is processed, a result comes out; each step lights up in turn.
- **Format**: SVG with CSS or GSAP, or Lottie.
- **Trigger**: entering the viewport, clicking a step, or scroll.
- **Fallback**: a static diagram with every step visible.
- **Risk**: the visitor must wait for the animation to learn basic information.

#### MG-06 Before and after

- **Goal**: show the change the product makes.
- **Example**: a messy document becomes tidy, a photo becomes a finished design, raw data becomes a report.
- **Format**: CSS, GSAP Flip or a timeline, or a short video.
- **Trigger**: entering the viewport, hover, or a slider.
- **Fallback**: the two images side by side.
- **Risk**: the change is too fast to see the difference.

#### MG-07 Live flow diagram

- **Goal**: explain how the parts of a system connect.
- **Example**: data points move from the user to the server and the database, then come back as a result.
- **Format**: SVG paths with CSS or GSAP MotionPath.
- **Trigger**: entering the viewport, or choosing a node.
- **Fallback**: a static labelled diagram.
- **Risk**: moving lines and dots without labels are only "tech" decoration.

#### MG-08 Map and route

- **Goal**: show a journey, coverage, or locations.
- **Example**: a route draws itself, markers appear, regions light up in turn.
- **Format**: SVG, canvas, or a map library.
- **Trigger**: scroll, or choosing a location.
- **Fallback**: a static map with a list of locations.
- **Risk**: a fake map, or animation that gets in the way of finding a real location.

#### MG-09 Data story

- **Goal**: make numbers and changes easy to understand.
- **Example**: bars grow, a trend line draws, a number counts up, one key value is highlighted.
- **Format**: SVG or canvas, GSAP, or a chart library.
- **Trigger**: entering the viewport, or choosing a period.
- **Fallback**: the static chart with final values.
- **Risk**: the animation distorts the scale of the data or hides the real values.

### Product

#### MG-10 Product opening or rotating

- **Goal**: show the shape and parts of a physical product.
- **Example**: a device opens, packaging turns, parts separate and come back together.
- **Format**: an image sequence, video, GSAP, or 3D through `add-3d`.
- **Trigger**: scroll, drag, or a rotate button.
- **Fallback**: the best product photo.
- **Risk**: large files and controls that are hard to use on mobile.

#### MG-11 Interface in action

- **Goal**: prove how an application works.
- **Example**: a cursor picks a menu, data fills in, the result appears, and the key step is highlighted.
- **Format**: real screenshots in sequence with GSAP, Lottie, or a short video.
- **Trigger**: entering the viewport, or choosing a feature.
- **Fallback**: the final screenshot with captions for the steps.
- **Risk**: a fake interface that does not match the real product.

#### MG-12 Rotating features

- **Goal**: show several capabilities on one visual stage.
- **Example**: the product panel changes with the active item in a feature list.
- **Format**: CSS or GSAP with responsive images.
- **Trigger**: click, hover on desktop, or scroll.
- **Fallback**: every feature can be chosen and read without animation.
- **Risk**: automatic rotation that is too fast to read.

#### MG-13 Visual configurator

- **Goal**: let the visitor try colors, patterns, sizes, or variants.
- **Example**: a product changes color, a pattern changes, a room changes style.
- **Format**: DOM, SVG, or canvas; Rive or 3D through `add-3d` only when needed.
- **Trigger**: user input.
- **Fallback**: variant choices with static images.
- **Risk**: many controls but an unclear change.

#### MG-14 Generative result

- **Goal**: show the product creating something live.
- **Example**: a pattern grows, an image forms, text becomes a design, music is visualized.
- **Format**: canvas, SVG, a shader, or the product's own engine.
- **Trigger**: load, a shuffle button, or user input.
- **Fallback**: an example of the final result.
- **Risk**: a slow process, or random output that does not represent the product's quality.

### Interaction

#### MG-15 Interactive icon

- **Goal**: give feedback and personality to small actions.
- **Example**: a menu icon turns into a cross, a heart fills, a bell rings once.
- **Format**: SVG and CSS, Lottie, or Rive.
- **Trigger**: hover, focus, click, or a state change.
- **Fallback**: a static icon with a clear label.
- **Risk**: the icon's meaning is only clear from the animation.

#### MG-16 Living call to action

- **Goal**: make the main action stand out without shouting.
- **Example**: an arrow slides, the button background sweeps, an icon changes on hover.
- **Format**: CSS.
- **Trigger**: hover and keyboard focus.
- **Fallback**: the normal high-contrast button state.
- **Risk**: a button that pulses forever and feels cheap.

#### MG-17 Responsive card

- **Goal**: show that a card can be chosen or opened.
- **Example**: the image grows slightly, details rise, the border lights up, the card flips.
- **Format**: CSS, or GSAP Flip.
- **Trigger**: hover, focus, or click.
- **Fallback**: all important information stays visible.
- **Risk**: important information appears only on hover and is lost on touch screens.

#### MG-18 Cursor and magnetism

- **Goal**: a premium feel on a portfolio or creative campaign.
- **Example**: the cursor grows over a work, a button is pulled slightly toward the cursor.
- **Format**: JavaScript and CSS.
- **Trigger**: mouse movement on desktop.
- **Fallback**: the normal cursor and buttons.
- **Risk**: hurts precision, does nothing on touch, and is often generic decoration.

### Transitions and navigation

#### MG-19 Page transition

- **Goal**: keep context while moving between pages.
- **Example**: a shared element moves to its new place, a panel sweeps, a title becomes the next page's title.
- **Format**: the View Transitions API, GSAP Flip, or the framework's transitions.
- **Trigger**: navigation.
- **Fallback**: a normal page change.
- **Risk**: slower navigation, and broken back button or focus.

#### MG-20 Content reveal

- **Goal**: set the order of attention as a section enters the screen.
- **Example**: heading, image, then call to action appear in order with short gaps.
- **Format**: CSS with IntersectionObserver, or GSAP.
- **Trigger**: entering the viewport.
- **Fallback**: the content is visible at once.
- **Risk**: every element fades up with the same pattern and the page feels like a template.

#### MG-21 Sticky storytelling

- **Goal**: one visual stays in place while the explanation changes.
- **Example**: the product stays on the right while features change on the left during scroll.
- **Format**: CSS `position: sticky`, or GSAP ScrollTrigger through `scroll-motion`.
- **Trigger**: scroll.
- **Fallback**: stacked blocks on mobile and with reduced motion.
- **Risk**: scrolling feels held back and the reading order is confusing.

#### MG-22 Horizontal showcase

- **Goal**: browse a collection of works or products sideways.
- **Example**: a gallery moves with vertical scroll or swipe.
- **Format**: CSS scroll snap, or GSAP ScrollTrigger through `scroll-motion`.
- **Trigger**: swipe, buttons, or scroll.
- **Fallback**: a grid or list that can be reached directly.
- **Risk**: important content hidden at the end of the horizontal journey.

### Atmosphere and video

#### MG-23 Ambient background

- **Goal**: add life without becoming the focus.
- **Example**: a slow mesh gradient, an aurora, fine particles, a breathing pattern.
- **Format**: CSS, canvas, or a shader; planned by the background system in `design-system` and built by `scroll-motion` (see `backgrounds.md`), not by `motion-graphics`.
- **Trigger**: ambient in the hero.
- **Fallback**: the static background.
- **Risk**: battery, performance, and text that is hard to read.

#### MG-24 Video motion graphic

- **Goal**: tell a visual story that is too complex for the DOM.
- **Example**: a product launch, a 20-second explainer, a brand animation, a visual testimonial.
- **Format**: MP4 or WebM, which can be rendered with Remotion (see the license note in `motion-formats.md`).
- **Trigger**: a play button; autoplay only when muted, short, and not essential.
- **Fallback**: a poster and a text summary.
- **Risk**: large files, visitors who do not watch, and information locked inside the video.

## Choosing by need

| Need | Main types | Supporting types |
|---|---|---|
| A memorable identity | MG-01, MG-02 | MG-03 |
| Explain how it works | MG-05, MG-06 | MG-07 |
| Prove an application | MG-11 | MG-12 |
| Sell a physical product | MG-10, MG-13 | MG-06 |
| Show a generative result | MG-14 | MG-03 |
| Explain data | MG-09 | MG-20 |
| Give personality | MG-04, MG-15 | MG-16 |
| Cinematic campaign | MG-21, MG-24 | MG-19 |
| A background that is not flat | MG-23 (background system) | MG-03 |
| Portfolio | MG-22, MG-19 | MG-18, only on desktop |
| Dashboard or form | MG-15 where useful | None |

Every choice is written with a reason that connects the type to the product or the message, not only the name of the effect.

## Storyboard

No main or supporting motion graphic is coded before its storyboard is in `docs/motion.md`:

```markdown
## Motion graphic: <name>

- Type: MG-06 Before and after
- Role: main | supporting
- Goal:
- Section:
- Start state:
- Change:
- End state:
- Trigger: load | viewport | hover | click | state | scroll | ambient
- Duration: (a motion token from docs/design-system.md)
- Repetition: once | limited | slow loop
- Format:
- Assets: (source files and who owns them)
- Static fallback:
- Reduced motion:
- Mobile:
- Size and performance budget:
- Evidence: start, middle, and end frames at 360 and 1280 px
```

A storyboard stops motion that has no start, no end, or no reason. Micro-interactions that follow the component tokens need only one line in the motion inventory table, not a full storyboard.

## Timing and feel

- Micro-interactions are quick and stop clearly.
- Reveals are short, in order, and never make the visitor wait for content.
- Explanatory motion is slow enough to follow, and can be replayed or stepped through.
- Ambient motion is very slow and low in contrast.
- Loops are only for atmosphere or a status that really continues.
- Easing follows the brand's character: calm, firm, playful, or cinematic. One page uses one easing family, from the motion tokens in `docs/design-system.md`.
- Duration follows the distance and importance of the change; large movement is never used for small information.

## Anti-patterns

- Every element fading up, floating, turning, and growing at once.
- A logo reveal that blocks the home page.
- A large autoplay video without a poster and without the information in text.
- A heavy Lottie icon for an action that a small SVG can do.
- Particles, an aurora, parallax, and kinetic type together in one hero.
- Animation that keeps repeating near a form or a price.
- A motion graphic that shows a feature the product does not have.
- An end state that differs from what the visitor can reach without animation.

## Acceptance

A motion graphic is done when:

- its goal and end state are clear;
- its format is the lightest one that does the job;
- the visitor never has to wait for animation to understand or act;
- the static fallback and the reduced-motion version exist;
- mobile gets its own version, not the desktop one made smaller;
- the start, middle, and end frames were checked (see `motion-qa.md`);
- it strengthens the identity or the explanation of the product instead of only adding movement.
