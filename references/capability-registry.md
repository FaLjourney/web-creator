# Capability registry

Reference for the `visual-director` skill and for `scripts/validate-experience-plan.mjs`. It lists every visual capability a page can use, with the same contract for each, so the director never plans something whose skill, companion, asset, or runtime is missing. "Material readiness" at the end says what content and assets each capability needs, as prepared by the `content-and-assets` skill. The capability names here are the only ones the experience plan accepts; the validator checks that its own list matches the headings below.

## Contract

Each capability has:

- **kind**: what it is.
- **moment**: whether it can be a page's main or supporting moment. Foundations are always present and are never counted.
- **owner**: the skill that builds it.
- **available when**: what must be true in this project and session. Check it every time; never assume.
- **recipe**: the value the experience plan expects in `recipe`.
- **best for** and **avoid for**.
- **cost**: time, performance, and complexity, each low, medium, or high.
- **fallbacks**: what the visitor sees when it cannot run.
- **conflicts**: see the conflict matrix in `visual-director.md`.

## Registry

| Capability | Moment | Owner | Typical cost | Fallback |
|---|---|---|---|---|
| `design-system` | No, foundation | `design-system` | Low | Base tokens |
| `background-system` | Supporting only, when the background moves | `design-system` plans, `scroll-motion` moves | Low to medium | Static background |
| `motion-graphics` | Main or supporting | `motion-graphics` | Low to medium | The still end state |
| `scroll-motion` | Main or supporting | `scroll-motion` | Low to medium | Stacked sections |
| `add-3d` | Main or supporting | `add-3d` | High | Poster or photo gallery |
| `anatomy` | Main or supporting | `motion-graphics` with the Anatomy companion | Medium to high | Poster or SVG diagram |
| `video-motion` | Main or supporting | `motion-graphics` | Medium to high | Poster and text summary |
| `shader-background` | Supporting only | `design-system` plans, `scroll-motion` builds | Medium | Static background |

### `design-system`

- **kind**: visual foundation: tokens, type, color, components, motion tokens.
- **moment**: no. Always present; never listed as a main or supporting moment.
- **available when**: always.
- **recipe**: none.
- **fallbacks**: base tokens.

### `background-system`

- **kind**: section backgrounds and their rhythm. Static backgrounds are not moments; they live in the section plan. Listed as a supporting moment only when the background moves (light parallax or slow ambient motion).
- **moment**: supporting only.
- **available when**: always; moving backgrounds follow the energy ceiling in `backgrounds.md`.
- **recipe**: a background recipe, `BG-01` to `BG-20`, from `backgrounds.md`.
- **best for**: atmosphere and identity in the hero or one stage section.
- **avoid for**: dashboards, checkout, forms, tables; `calm` energy.
- **cost**: time low, performance low to medium, complexity low.
- **fallbacks**: the static background.

### `motion-graphics`

- **kind**: identity, explanation, product proof, interaction (`motion-graphics.md`).
- **moment**: main or supporting.
- **available when**: always; formats beyond CSS and SVG need their package or companion (`motion-formats.md`).
- **recipe**: `MG-01` to `MG-22`. MG-23 is a moving background (use `background-system`), and MG-24 is `video-motion`.
- **best for**: proving the product, explaining a process, a memorable identity.
- **avoid for**: decoration without a clear end state; large motion on dashboards, checkout, forms, and tables.
- **cost**: time low to medium, performance low to medium, complexity low to medium.
- **fallbacks**: the still end state.

### `scroll-motion`

- **kind**: motion driven by scroll (`scroll-motion.md`).
- **moment**: main or supporting.
- **available when**: always; GSAP is added only for pins, scrubbing, or horizontal scroll driven by vertical scroll.
- **recipe**: one of `parallax`, `sticky`, `pinned`, `scrub`, `horizontal`. Light reveals and reading progress (`reveal`, `progress`) are not moments: write them in the section plan instead.
- **best for**: step-by-step stories, portfolios, cinematic campaigns.
- **avoid for**: pages people scan or act on quickly: pricing, FAQ, checkout, forms, dashboards.
- **cost**: time low to medium, performance low to medium, complexity medium for pins and scrubbing.
- **fallbacks**: normal stacked sections.

### `add-3d`

- **kind**: a 3D object or scene (`integrations/3d.md`).
- **moment**: main or supporting.
- **available when**: an accurate model with a clear license exists or can be made within the brief; WebGL is acceptable for the audience.
- **recipe**: free text naming the element, for example `MG-13 configurator` or `rotating product`.
- **best for**: physical products whose shape or material is the reason to buy.
- **avoid for**: abstract services, local services, content sites, dashboards.
- **cost**: time high, performance high, complexity high.
- **fallbacks**: a poster image (required), a photo gallery.

### `anatomy`

- **kind**: one detailed isometric explanatory figure (`anatomy.md`).
- **moment**: main or supporting.
- **available when**: the Anatomy skill is in this session's skill list, the offer gate in `anatomy.md` passes, and real numbers exist for its model. It needs Node.js 20.10 or later and Chrome or Chromium for its checks.
- **recipe**: free text naming the object, with `tier: Figure | Hero | Epic` on the same entry.
- **best for**: technical systems, algorithms, processes, documentation.
- **avoid for**: local services, dashboards, checkout, logos, backgrounds, photo-led brands.
- **cost**: time medium to high, performance medium, complexity high.
- **fallbacks**: a static poster, an SVG diagram (MG-05 or MG-07).

### `video-motion`

- **kind**: a rendered video motion graphic (MG-24).
- **moment**: main or supporting.
- **available when**: the video file exists or can be rendered (for example with Remotion, whose license is in `motion-formats.md`) within the brief's budget.
- **recipe**: free text, usually `MG-24` with the subject.
- **best for**: launches, short explainers, campaigns.
- **avoid for**: information that must be read quickly; pages where autoplay would compete with 3D.
- **cost**: time medium to high, performance medium to high, complexity medium.
- **fallbacks**: a poster and a text summary.

### `shader-background`

- **kind**: a GPU background effect (BG-12 or BG-20 in `backgrounds.md`).
- **moment**: supporting only.
- **available when**: the energy is `cinematic`, or `lively` only when the brief asks for it; WebGL is acceptable for the audience.
- **recipe**: a background recipe, `BG-01` to `BG-20`, usually BG-12 or BG-20.
- **best for**: atmosphere in a cinematic hero.
- **avoid for**: pages with an explanatory main moment, `calm` energy, dashboards, forms.
- **cost**: time medium, performance medium, complexity medium.
- **fallbacks**: the static background (required), and a `no_webgl` fallback in the plan.

## Detecting availability

1. Skills of this plugin are always available.
2. Companions (Anatomy, gsap-skills, Rive, Remotion skills, motion-background, shader-glsl) count as available only when they appear in this session's skill list. Never install one for the user; see `companions.md`.
3. Assets count only when they exist in the project or the user has named them: a model file, real before and after photos, product screenshots, a video file. When the project has an asset registry (`docs/content-assets.md`, see `asset-registry.md`), an asset counts only when it is registered and not `rejected`, and a main moment needs its assets `approved` or with a clear path to approval. Never plan around an asset the user does not have.
4. When something is missing, the capability fails the hard gate in `visual-director.md`, is written under `rejected` with the reason, and its fallback or a lighter capability is considered instead.

## Material readiness

The `content-and-assets` skill fills the Visual readiness section of `docs/content-assets.md` from this table before the director chooses. A capability whose material is not ready fails its hard gate; the director records it under `rejected` with the reason.

| Capability or material | Ready when |
|---|---|
| Real photos of the product or place | The user's own or permitted photos exist, with crops, focal points, and alt text |
| `motion-graphics` | The claim or process it explains is `verified` or `user-approved`, and its assets and storyboard are ready |
| `anatomy` | The technical concept fits, real numbers exist, and the figure contract and its fallback are ready |
| `add-3d` | A model with a clear license that represents the real product, a poster, a fallback, and a size budget |
| `video-motion` | A license for the footage and music, a poster, captions, and a transcript |
| `background-system`, `shader-background` | The background implies no false proof and does not compete with the copy |
| `scroll-motion` | The content really unfolds in steps, and its assets are ready |

The content skill vetoes a capability, with the reason, when its asset does not exist, its license is unclear, the asset implies a false claim, the copy it needs is not verified, or there is no accessible and lightweight fallback. The moment that uses the material cites its `asset_ids`.
