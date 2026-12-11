# Example: algorithmic wallpaper generator

A free visual product without accounts. Visitors must see a pattern being made at once, pick their device, and understand the final result. The brand is colorful and the generated pattern is the star of the page. The important decision is not only choosing a motion graphic, but rejecting Anatomy and 3D explicitly so no later step adds them.

```yaml
version: 1
page: home
profile: landing-page
execution_mode: autonomous-preview
energy: lively
primary_goal: "Prove that a pattern can be generated and used as a wallpaper."

primary_moment:
  capability: motion-graphics
  recipe: "MG-14 Generative result"
  section: hero
  purpose: "A pattern grows, its colors change, then the result appears on a device."
  reason: "The product's own result is the most direct proof of its value."
  score: 91
  effort: medium

supporting:
  - capability: scroll-motion
    recipe: parallax
    section: hero and preview
    purpose: "Depth between the pattern layer and the device."
    limits: "Background and decoration only; off with reduced motion; reduced on mobile."
  - capability: motion-graphics
    recipe: "MG-05 Step-by-step process"
    section: how-it-works
    purpose: "Pick a device, a pattern, colors, then download."
    limits: "Plays once on entering the viewport."
    static_state: "A static diagram with all four steps visible."

rejected:
  - capability: anatomy
    reason: "An isometric machine would compete with the product's patterns and push aside the colorful identity."
  - capability: add-3d
    reason: "A wallpaper is a flat result; turning it in space adds no understanding."
  - capability: scroll-motion
    recipe: pinned
    reason: "How it works reads more clearly as normal steps."

section_plan:
  - section: hero
    intensity: 3
    background: "BG-08 Pattern from the product"
    motion: "MG-14 and light parallax"
  - section: studio
    intensity: 1
    background: "Quiet surface"
    motion: "Device and mode state changes"
  - section: gallery
    intensity: 1
    background: "Plain"
    motion: "Card hover and focus"
  - section: how-it-works
    intensity: 0
    background: "Plain"
    motion: "MG-05 once on entering the viewport"
  - section: preview
    intensity: 2
    background: "Quiet product pattern"
    motion: "Light parallax"
  - section: faq
    intensity: 0
    background: "Plain"
    motion: "None"
  - section: final-cta
    intensity: 3
    background: "Large cropped echo of the hero pattern"
    motion: "No new moment"

budgets:
  primary_moments: 1
  supporting_moments: 2
  time: "Medium: the motion uses the product's existing pattern engine."
  performance: "Canvas and SVG stop off screen; the call to action never waits for the animation; LCP and INP compared before and after."
  assets: "No video and no 3D model."

fallbacks:
  mobile: "The pattern is larger and cropped; the parallax decoration is removed."
  reduced_motion: "The final wallpaper shows at once."
  no_javascript: "An example wallpaper and the call to action stay visible."
  no_webgl: "Not used: the main path is SVG and 2D canvas."

verification:
  - "Start, middle, and end frames of the generative motion at 360 and 1280 px."
  - "The mobile hero shows the headline, the result, and the call to action."
  - "The gallery stays calm and easy to scan."
  - "Parallax only in the hero and preview."
  - "Reduced motion shows the final result."

downgrade_rules:
  - condition: "The hero motion delays or outshines the call to action."
    action: "Shorten the motion and show the final result sooner."
  - condition: "Parallax makes text hard to read."
    action: "Turn parallax off in that section."
  - condition: "The canvas is heavy on mobile."
    action: "Lower the resolution or use a static SVG."

stop_conditions:
  - kind: message
    condition: "A change to the color identity outside the brief."
  - kind: scope
    condition: "Adding Anatomy or 3D, which changes the scope."
  - kind: cost
    condition: "A paid font, asset, or service."
  - kind: license
    condition: "A pattern or image whose license is unclear."
```
