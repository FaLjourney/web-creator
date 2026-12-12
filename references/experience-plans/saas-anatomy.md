# Example: infrastructure SaaS with an Anatomy figure

The product explains connection pooling. The concept is abstract, the audience is technical, and trust comes from a correct mechanism and real numbers. The Anatomy skill is installed in the session, and the brief names a figure in how it works.

```yaml
version: 1
page: home
profile: web-app
execution_mode: autonomous-preview
energy: lively
primary_goal: "Make connection pooling understood in one figure."

primary_moment:
  capability: anatomy
  recipe: "Isometric figure: a rack of connections, a request queue, and a usage gauge"
  section: how-it-works
  purpose: "Requests borrow a connection, give it back, and wait when the pool is full."
  reason: "A physical mechanism maps the abstract concept one to one."
  score: 94
  tier: Figure
  effort: medium
  static_state: "The pool full with a short queue, with a text summary under the figure."

supporting:
  - capability: motion-graphics
    recipe: "MG-11 Interface in action"
    section: hero
    purpose: "Real product screenshots show the result of using it."
    limits: "One short sequence; the final screenshot stays readable."
    static_state: "The final screenshot with captions for the steps."

rejected:
  - capability: add-3d
    reason: "Turning an object in space does not explain borrowing and queueing."
  - capability: scroll-motion
    recipe: pinned
    reason: "The Anatomy figure is already the main stage."
  - capability: shader-background
    recipe: "BG-20 Generative shader"
    reason: "A shader background would compete with a technical figure."

section_plan:
  - section: hero
    intensity: 2
    background: "Very thin technical grid"
    motion: "Short MG-11"
  - section: social-proof
    intensity: 0
    background: "Plain"
    motion: "None"
  - section: how-it-works
    intensity: 3
    background: "Quiet surface"
    motion: "Interactive Anatomy figure"
  - section: features
    intensity: 1
    background: "Soft tint"
    motion: "Light reveals in order"
  - section: pricing
    intensity: 0
    background: "Plain"
    motion: "None"
  - section: faq
    intensity: 0
    background: "Plain"
    motion: "None"
  - section: final-cta
    intensity: 2
    background: "Echo of the hero grid"
    motion: "No new moment"

budgets:
  primary_moments: 1
  supporting_moments: 1
  time: "Anatomy Figure tier, built once the figure contract exists."
  performance: "The figure loads lazily; no WebGL; LCP, CLS, and INP compared before and after."
  assets: "Interactive SVG, a static poster, and real product screenshots."

fallbacks:
  mobile: "The figure is larger; readouts move to text under the figure."
  reduced_motion: "The full pool and its queue show at once."
  no_javascript: "The figure's poster and a text summary of the mechanism."
  no_webgl: "Not used: the figure is SVG only."

verification:
  - "Anatomy's geometry and line-end checks pass."
  - "Close-ups of the joints and the gauge."
  - "Readout numbers match the model."
  - "The keyboard can change the request load."
  - "The text summary explains the concept without interaction."

downgrade_rules:
  - condition: "The figure goes past the Figure tier's time."
    action: "Simplify the mechanism or fall back to an SVG diagram."
  - condition: "The figure does not read on mobile."
    action: "Move readouts and controls under the figure."
  - condition: "The Anatomy skill is not available."
    action: "Use MG-07 Live flow diagram and tell the user once."

stop_conditions:
  - kind: scope
    condition: "The figure grows to Hero or Epic tier."
  - kind: publication
    condition: "Publishing the figure to Anatomy's community gallery."
  - kind: cost
    condition: "A paid asset or service."
  - kind: license
    condition: "Copying Anatomy's kit without its license notice."
```
