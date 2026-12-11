# Motion QA

Checks for every motion graphic, used by the `motion-graphics` skill after building and by the front-end audit. Animation code is not evidence that a motion graphic looks right: a check needs frames that were rendered and looked at.

## What to check

For every main and supporting motion graphic in `docs/motion.md`:

| Check | How | Pass |
|---|---|---|
| Start, middle, and end frames | Pause the animation at 0, 50, and 100 percent (below) and take screenshots at 360 and 1280 px | Each frame is composed (nothing cut off, overlapping, or empty), and the end frame says more than the start frame |
| No JavaScript | A browser context with JavaScript turned off | All content is visible and complete; CSS-only motion still reaches its end state |
| Reduced motion | `prefers-reduced-motion: reduce` emulated | The end state or a static version shows at once; nothing loops |
| Mobile | 360 px, with the mobile storyboard | The mobile version, not the desktop one made smaller; fewer moving parts; hover replaced by tap or the end state |
| Dark mode | `prefers-color-scheme: dark` emulated, when the site has dark mode | Lines, shapes, and text in the animation keep their contrast |
| Triggers | Hover, keyboard focus, click, scroll, or state change, whichever the storyboard names | Every trigger works with the keyboard as well as the mouse, and focus stays in reading order |
| Repetition | Watch for the storyboard's length plus a few seconds | Plays once, a limited number of times, or loops slowly, as the storyboard says; anything that moves for more than 5 seconds near content can be paused |
| Performance | Lighthouse or the browser's performance panel, before and after the motion graphic | LCP, CLS, and INP stay within the performance targets in `docs/stack.md` or the brief; added JavaScript and asset size match the storyboard's budget |
| Console | Read the console during the checks | No errors or warnings from the animation code or player |

Then judge the frames by eye with these questions, and include the middle frames in the `ui-review` critique when that companion is available:

- Is the goal of the motion clear within a few seconds?
- Is the end state clearer than the start?
- Does the movement fit the brand's character and the motion tokens?
- Does anything move without a reason?
- Does the visitor have to wait to read or act?

## Pausing at a frame

Most motion on a website can be paused at an exact point from the test browser:

- CSS animations, CSS transitions that are running, and the Web Animations API all appear in `document.getAnimations()`. Pause each one and set its `currentTime` to a fraction of its end time.
- GSAP timelines can be paused with `timeline.pause().progress(p)`. Expose the main timelines on `window` in development builds only, for example `window.__motion = { hero: tl }`, and never in production.
- Lottie, dotLottie, and Rive players and `<video>` have their own calls to go to a frame or time; check the player's current documentation.

A Playwright helper that does the first two in the page:

```js
// p is 0 for the start frame, 0.5 for the middle, 1 for the end.
const pauseAt = (p) => page.evaluate((p) => {
  const anims = document.getAnimations();
  for (const a of anims) {
    a.pause();
    a.currentTime = a.effect.getComputedTiming().endTime * p;
  }
  const timelines = Object.values(window.__motion || {});
  for (const t of timelines) t.pause().progress(p);
  return { css: anims.length, gsap: timelines.length };
}, p);
```

Open a new browser context for each variant: `viewport` 360 and 1280 px wide; `reducedMotion: 'reduce'`; `javaScriptEnabled: false`; `colorScheme: 'dark'`. Save the screenshots in `docs/screenshots/` (not committed), named by motion graphic, width, and frame.

Counts of zero tell you something too: with reduced motion, a correct page usually has no running animations at all.

## Without a browser tool

Check the code against the rules in `motion-graphics.md` and `motion-formats.md`, then tell the user plainly that the frame check was not done because this session cannot render the page, and write the same in `docs/motion.md` and the item's Evidence. Never say the motion graphic passed.

## Gotchas

- **The no-JavaScript screenshot shows a half-drawn line** → CSS animations still run without JavaScript, and the screenshot was taken mid-animation. → Pause at the end (the helper works in a context without page JavaScript, because Playwright's own evaluation still runs) or wait for the animation to finish before judging.
- **The middle frame looks almost finished** → the easing curve front-loads the change, so 50 percent of the time is not 50 percent of the movement. → Judge the middle frame for composition, not for exact progress; add a frame at 25 percent if the change happens early.
- **The helper finds no GSAP timelines** → they were created before `window.__motion` was set, inside a `matchMedia` branch that did not match, or the build is a production build. → Check the variant and use a development build for the check.

## Version notes

Checked on 2026-12-11 on a sample page (one SVG line drawn with a CSS animation and three blocks revealed with a GSAP 3.15.1 timeline inside `gsap.matchMedia()`), with Playwright 1.63.0 and Chromium: the helper paused both at 0, 50, and 100 percent at 360 and 1280 px; with reduced motion it found no animations and the end state showed; with JavaScript off the GSAP blocks were visible and the CSS line reached its end state once paused at 100 percent. Lottie, Rive, and video frame calls were not checked.
