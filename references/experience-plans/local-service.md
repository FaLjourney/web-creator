# Example: local renovation service

A kitchen renovation business. Trust comes from photos of real work, the service area, starting prices, and an easy way to get in touch. The brief's energy is calm, so there are no supporting moments: light reveals stay in the section plan.

```yaml
version: 1
page: home
profile: company-profile
execution_mode: autonomous-preview
energy: calm
primary_goal: "Prove the quality of real work and drive quote requests."

primary_moment:
  capability: motion-graphics
  recipe: "MG-06 Before and after"
  section: hero
  purpose: "An old kitchen becomes the renovated result."
  reason: "Real visual proof is more convincing than technology effects."
  score: 88
  effort: light
  static_state: "The before and after photos side by side."
  asset_ids:
    - before-kitchen-01
    - after-kitchen-01

supporting: []

rejected:
  - capability: add-3d
    reason: "A 3D model does not prove the quality of real work."
  - capability: anatomy
    reason: "A technical machine metaphor does not fit a home service."
  - capability: scroll-motion
    recipe: pinned
    reason: "Visitors need proof, prices, and contact quickly."
  - capability: background-system
    recipe: "BG-12 Slow aurora"
    reason: "An aurora or particles would hurt trust and warmth."

section_plan:
  - section: hero
    intensity: 2
    background: "Photo of finished work with a calm overlay"
    motion: "MG-06 slider"
  - section: social-proof
    intensity: 0
    background: "Plain"
    motion: "None"
  - section: services
    intensity: 1
    background: "Thin material texture"
    motion: "Light reveals"
  - section: gallery
    intensity: 0
    background: "Plain"
    motion: "Card hover and focus"
  - section: process
    intensity: 0
    background: "Plain"
    motion: "None"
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
    background: "A different photo of finished work"
    motion: "No new moment"

budgets:
  primary_moments: 1
  supporting_moments: 0
  time: "Light: uses the project photos that already exist."
  performance: "Two responsive hero photos; no WebGL; LCP compared before and after."
  assets: "Before and after photos from the same angle."

fallbacks:
  mobile: "A large touch slider, or the two photos stacked."
  reduced_motion: "The two photos side by side."
  no_javascript: "The after photo and a link to the gallery."
  no_webgl: "Not used."

verification:
  - "Before and after photos come from the same project and angle."
  - "The phone and WhatsApp call to action is visible without waiting for animation."
  - "The service area and starting prices are easy to find."
  - "The slider works with the keyboard."

downgrade_rules:
  - condition: "The before and after photos are not comparable."
    action: "Use a gallery of finished work without a transformation claim."
  - condition: "The slider is hard to use on mobile."
    action: "Show the two photos stacked."

stop_conditions:
  - kind: license
    condition: "Photos of finished work without permission to use them."
  - kind: message
    condition: "Price or warranty claims the owner has not approved."
  - kind: cost
    condition: "Paid stock photos or a paid photographer."
```
