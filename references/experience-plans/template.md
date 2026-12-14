# Experience plan template

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

Copy this into `docs/experience-plan.md` of the project and fill one `yaml` block per page. Field names and the listed values stay in English, like the brief's headings; the free text may be in any language. The fields and rules are in `../visual-director.md`, the capability names and recipe formats in `../capability-registry.md`. Check it with `node "<plugin>/scripts/validate-experience-plan.mjs"`.

```markdown
# Experience plan

Written by the visual-director skill. Every page's main moment, supporting moments, rejections, and limits. Other skills build only what is listed here; a new large moment needs a revision of this file first.

## Revisions

- <date>: first plan.

## Home
```

```yaml
version: 1
page: home
profile: landing-page
execution_mode: guided          # guided | autonomous-preview | autonomous-production; the same as the brief's Execution mode
energy: lively                  # calm | lively | cinematic, the same word as the brief
primary_goal: "One sentence: what the visitor must understand or do."
style_constraints:              # optional; written by visual-director for design-system's catalog choice ("style_constraints" in ../visual-director.md)
  temperatures: [warm, calm]
  energy_ceiling: lively        # never above energy
  forbidden_color_behavior: [neon-dark]
  forbidden_texture: [grain]
  conflicts: [busy-texture-vs-explanatory-moment]

primary_moment:
  capability: motion-graphics   # a capability from the registry, or none
  recipe: "MG-05 Step-by-step process"
  section: hero
  purpose: "What the visitor sees change, and what it means."
  reason: "Why this beats the other candidates."
  score: 80
  static_state: "What is visible without motion (explanatory motion graphics)."
  asset_ids:                    # IDs from the asset registry in docs/content-assets.md
    - hero-product-01

supporting:
  - capability: background-system
    recipe: "BG-08 Pattern from the product"
    section: hero
    purpose: "Light parallax on the pattern layer."
    limits: "Background layer only; off with reduced motion; reduced on mobile."

rejected:
  - capability: add-3d
    reason: "Why it was not chosen."

section_plan:
  - section: hero
    intensity: 3
    background: "BG-08"
    motion: "Main moment and light parallax"
  - section: features
    intensity: 1
    background: "Plain tint"
    motion: "Light reveals"
  - section: faq
    intensity: 0
    background: "Plain"
    motion: "None"

budgets:
  primary_moments: 1
  supporting_moments: 1
  time: "Effort and the time it is allowed to take."
  performance: "Critical hero assets, added JavaScript limit, WebGL or not, metrics compared."
  assets: "Assets that exist and will be used."

fallbacks:
  mobile: "What changes on a phone."
  reduced_motion: "What shows with reduced motion."
  no_javascript: "What shows without JavaScript."
  no_webgl: "What shows without WebGL, or why WebGL is not used."

verification:
  - "Start, middle, and end frames at 360 and 1280 px."

downgrade_rules:
  - condition: "The main moment delays the call to action."
    action: "Shorten it and show the end state sooner."

stop_conditions:
  - kind: cost
    condition: "A paid asset, service, or license is needed."
  - kind: license
    condition: "An asset's license is unclear."
```
