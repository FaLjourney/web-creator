# Example: premium physical product with 3D

A desk lamp whose shape and material are the reasons to buy. Visitors need to turn the product, change its finish, and see details. An accurate model with a clear license exists.

```yaml
version: 1
page: home
profile: online-store
execution_mode: guided
energy: cinematic
primary_goal: "Let visitors inspect the product's shape and variants."

primary_moment:
  capability: add-3d
  recipe: "MG-13 configurator with the lamp model"
  section: hero
  purpose: "The product turns and changes material."
  reason: "Shape and material in space are the core of the buying decision."
  score: 96
  effort: heavy
  asset_ids:
    - lamp-model-01
    - lamp-poster-01

supporting:
  - capability: scroll-motion
    recipe: sticky
    section: product-details
    purpose: "Product details change with the explanation."
    limits: "One section; stacked blocks on mobile."
  - capability: motion-graphics
    recipe: "MG-06 Before and after"
    section: room-mood
    purpose: "The lamp off and on in a real room."
    limits: "Real photos; no large autoplay video."
    static_state: "The two photos side by side."
    asset_ids:
      - room-lamp-off-01
      - room-lamp-on-01

rejected:
  - capability: anatomy
    reason: "An isometric instrument style clashes with premium product photography."
  - capability: motion-graphics
    recipe: "MG-02 Kinetic wordmark"
    reason: "Moving type would compete with the 3D product."
  - capability: scroll-motion
    recipe: horizontal
    reason: "Variants must be compared directly in a grid."

section_plan:
  - section: hero
    intensity: 3
    background: "Quiet product stage"
    motion: "3D configurator"
  - section: variants
    intensity: 1
    background: "Plain"
    motion: "Choice state changes"
  - section: product-details
    intensity: 2
    background: "Material tint"
    motion: "Short sticky storytelling"
  - section: room-mood
    intensity: 2
    background: "Room photo"
    motion: "MG-06"
  - section: specifications
    intensity: 0
    background: "Plain"
    motion: "None"
  - section: faq
    intensity: 0
    background: "Plain"
    motion: "None"
  - section: final-cta
    intensity: 2
    background: "Echo of the hero stage"
    motion: "The best product poster"

budgets:
  primary_moments: 1
  supporting_moments: 2
  time: "Heavy: one 3D model and three materials, estimate agreed with the user."
  performance: "The poster shows first; 3D loads after the hero is visible; model size and frame rate recorded."
  assets: "A compressed model, responsive textures, and a poster."

fallbacks:
  mobile: "Poster and photo gallery; 3D only after a button is pressed."
  reduced_motion: "The product still, at its best angle."
  no_javascript: "Photos, variants, price, and the call to action stay available."
  no_webgl: "A photo gallery per variant, with the poster image first."

verification:
  - "The poster and the model have the same angle."
  - "The rotate control works with keyboard and touch."
  - "The material change is clearly visible."
  - "Price and call to action never wait for 3D."
  - "Frame rate and model size recorded."

downgrade_rules:
  - condition: "The 3D model is slow on mobile."
    action: "Make 3D opt-in and lead with the photo gallery."
  - condition: "The sticky section traps scrolling."
    action: "Turn it into normal detail blocks."
  - condition: "The model is not accurate to the product."
    action: "Stop the 3D and use real photos."

stop_conditions:
  - kind: cost
    condition: "Buying or commissioning a paid 3D model."
  - kind: license
    condition: "A texture or model license is unclear."
  - kind: message
    condition: "The product shown differs from the product sold."
```
