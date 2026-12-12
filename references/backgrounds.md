# Backgrounds

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

Reference for the background system in the `design-system` skill, for `build-page`, `scroll-motion`, and the front-end audit. The goal is a background that feels designed from the product's identity: neither a plain page nor generic decoration pasted onto every section.

The background system is part of the design system, not a separate skill. `design-system` chooses the recipes and tokens, `build-page` applies them section by section, `scroll-motion` moves them only where it helps, and `audit-frontend` checks the rendered result.

## Principles

1. **The motif comes from the subject.** Every pattern, photo, shape, or texture can be explained by the product, the audience, or the brand.
2. **The hero is the stage; other sections give rest.** Visual weight is not spread evenly down the page.
3. **Text zones are always calm.** Headlines, calls to action, prices, and forms never compete with decoration.
4. **Lightest technique first.** CSS and SVG before images, images before canvas, canvas before a shader. This is the same order as `<plugin>/references/lean-code.md`.
5. **The background carries no required information.** Removing it loses no meaning and no action.
6. **Mobile is redesigned, not shrunk.** Motifs are cropped, moved, or reduced so the focal point and the call to action stay clear.

## Choosing recipes

Pick **one primary recipe** for the hero, **one supporting recipe** for textured sections, and **one closing echo** for the final call to action (usually a calmer or cropped variation of the primary). Also name the **forbidden recipes** for this project, so they do not come back in later revisions. Give each choice a one-sentence reason, for example:

> Primary recipe BG-08, because the algorithmic pattern is the product itself; the same motif is strong in the hero, very faint behind the features, and returns cropped in the closing call to action.

Order of work:

1. Read the subject, audience, brand assets, intended feel, motif source, and energy from the brief.
2. Choose the recipe family that comes from that subject (catalog below, and "Recipes by profile").
3. Set the intensity of each home page section.
4. Choose the lightest technique that produces the recipe.
5. Check the rendered result on phone and desktop, including text readability.

A motif that cannot be explained from the subject, product, or brand is replaced, not defended.

## Intensity scale

| Level | Name | Meaning | Typical use |
|---|---|---|---|
| 0 | Still | Base color, no decoration | FAQ, forms, dashboards, long text, pricing tables |
| 1 | Textured | Very faint pattern, grid, tint, or noise | Features, social proof, testimonials |
| 2 | Distinct | A clear motif or color field that does not compete with content | Showcase, categories, call to action |
| 3 | Stage | The background is part of the main experience | Hero, product launch, creative portfolio |

Home page rhythm:

- The hero is level 2 or 3.
- The section after the hero drops to 0 or 1.
- A showcase may rise again to 2 or 3.
- How it works, pricing, FAQ, and forms return to 0 or 1.
- The closing call to action echoes the hero at level 2 or 3.
- No two level 3 sections in a row, unless they are one deliberate visual sequence; record the reason.

The brief's **Energy** line sets the ceiling:

| Energy | Hero | Showcase | Closing echo | Background motion |
|---|---|---|---|---|
| `calm` | 1 to 2 | 0 to 1 | 1 to 2 | None |
| `lively` | 2 to 3 | up to 2 | 2 | At most a light hero parallax |
| `cinematic` | 3 | 2 to 3 | 2 to 3 | One ambient or parallax background, hero only |

A moving background is one of the two supporting moments in the page motion budget in `visual-director.md` in this folder, next to the page's main moment. When `docs/experience-plan.md` exists, its section plan sets each section's intensity within this ceiling.

Dashboards, admin panels, checkout, long forms, and data tables stay at level 0 or 1 whatever the energy: no gradients, parallax, or moving decoration. A request for a busy background there is declined with a one-sentence reason and recorded under Forbidden.

## Layers

A recipe is built from these layers; not every layer is needed.

| Layer | Purpose | Preferred technique |
|---|---|---|
| Base | Base color | Color token |
| Atmosphere | Gradient, light, or a large color field | CSS radial or linear gradient |
| Pattern | Grid, dots, lines, or a motif | Repeating CSS gradient, SVG pattern, mask |
| Texture | Noise, paper, fabric | Small SVG noise or a small optimized image |
| Focal | Photo, screenshot, illustration, product, or large pattern | Optimized responsive image, SVG, HTML |
| Transition | How a section joins the next one | Color field, curve, line, or a cropped motif |
| Motion | Slow movement or parallax, only when it helps | CSS, then IntersectionObserver, then GSAP ScrollTrigger, then canvas or shader |

Technique order, lightest first: (1) CSS and SVG, (2) optimized images, (3) IntersectionObserver for reveals, (4) GSAP ScrollTrigger for complex parallax, pins, or scrubbing, (5) canvas for light generative patterns, (6) a shader or WebGL only for a hero moment that justifies its cost. Moving up a step needs a reason recorded in `docs/design-system.md`.

## Recipe catalog

Each recipe lists what it fits, its intensity, layers, technique, mobile behavior, and main risk. Recipes are starting points; the motif inside them still comes from the subject.

### Calm and editorial

#### BG-01 Textured paper

- Fits: blogs, company profiles, consultants, education, premium services.
- Intensity: 1.
- Layers: warm white or cream base, very faint noise, fine divider lines.
- Technique: CSS gradient and a small SVG noise.
- Mobile: keep the texture, lower its contrast.
- Risk: looks dirty when the noise is too strong or the base turns yellowish.

#### BG-02 Editorial grid

- Fits: SaaS, agencies, portfolios, technology products.
- Intensity: 1 to 2.
- Layers: base color, a thin grid, one accent line or coordinate marker.
- Technique: repeating `linear-gradient` as a background image.
- Mobile: widen the grid spacing or drop the vertical lines.
- Risk: feels like a developer template when the grid appears in every section.

#### BG-03 Dots and rhythm

- Fits: creative products, communities, education, design tools.
- Intensity: 1 to 2.
- Layers: an uneven dot grid that fades near text, one group of dots in the brand color.
- Technique: repeating `radial-gradient` with a mask.
- Mobile: fewer dots over a smaller area.
- Risk: distracting when dots sit right behind paragraphs.

#### BG-04 Cut color field

- Fits: landing pages, services, consumer products, events.
- Intensity: 2 to 3.
- Layers: a calm base, a large brand-colored field cut diagonally or curved on one side, product or text on top.
- Technique: CSS `clip-path`, SVG, or a pseudo-element.
- Mobile: move the field below the product so text stays in the calm zone.
- Risk: a generic diagonal cut when it has no link to the brand.

#### BG-05 Giant type as background

- Fits: portfolios, agencies, fashion, events, creative launches.
- Intensity: 2 to 3.
- Layers: one keyword set very large, cut by the screen edge, low contrast; the real headline stays readable in front of it.
- Technique: HTML and CSS text or SVG, never an image of text.
- Mobile: show part of the word and reduce its relative size.
- Risk: the background word competes with the headline or is read as content. Mark it `aria-hidden`.

### Product and showcase

#### BG-06 Product stage

- Fits: online stores, apps, devices, digital products.
- Intensity: 2 to 3.
- Layers: a soft color field, a circle or hatching behind the product, a realistic shadow, a simple surface or plinth.
- Technique: CSS or SVG plus an optimized product image.
- Mobile: the product is the first focus; background decoration shrinks.
- Risk: a generic glow circle when there is no surface, shadow, or context.

#### BG-07 Screenshot in context

- Fits: SaaS, mobile apps, dashboards as a product, productivity tools.
- Intensity: 2.
- Layers: base color, a very faint pattern, a large screenshot cut by the edge, small cards showing a result or status.
- Technique: responsive images, light CSS transforms, token shadows.
- Mobile: one main screenshot, not a collage of unreadable small ones.
- Risk: fake screenshots, or screenshots too small to prove anything.

#### BG-08 Pattern from the product

- Fits: pattern generators, textiles, packaging, music, data, maps, architecture.
- Intensity: 2 to 3.
- Layers: a motif produced by the product or subject itself, large in the hero and very faint elsewhere.
- Technique: SVG, canvas, or an optimized generated image.
- Mobile: enlarge and crop the motif; never shrink it until it becomes noise.
- Risk: the motif outshines the product it should sell.
- Example: for a wallpaper generator, an algorithmic pattern is a valid background because the pattern is the product. For an accounting app, the same pattern is random decoration.

#### BG-09 Duotone photo

- Fits: tourism, food, property, communities, local services.
- Intensity: 2 to 3.
- Layers: a real photo, a brand-colored overlay, a text area with measured contrast, a transition into the base color.
- Technique: responsive images, a CSS overlay, a deliberate `object-position`.
- Mobile: choose the photo's focal point and never crop out the main subject.
- Risk: generic stock photos and text that is hard to read.

#### BG-10 Controlled collage

- Fits: portfolios, marketplaces, galleries, events, creative communities.
- Intensity: 2 to 3.
- Layers: several images or cards of different sizes, one dominant element, enough empty space.
- Technique: CSS grid and optimized images.
- Mobile: one main image plus a swipeable strip.
- Risk: busy with no focal point.

### Technology and data

#### BG-11 Brand mesh gradient

- Fits: SaaS, AI, fintech, modern digital products.
- Intensity: 2.
- Layers: two or three radial gradients from the brand colors, very faint noise, a calm text area.
- Technique: layered CSS `radial-gradient`.
- Mobile: fewer color points and lower saturation.
- Risk: the easiest recipe to make generic, especially purple-blue with floating blobs. Use it only when the colors and shapes are the brand's own.

#### BG-12 Slow aurora

- Fits: technology product heroes, sign-in pages, launches, campaign pages.
- Intensity: 3.
- Layers: soft color bands moving very slowly, faint noise, high-contrast text.
- Technique: animated CSS gradient first; canvas or a shader only when CSS cannot do it.
- Mobile: slower or off, at a lower resolution.
- Risk: battery, performance, and motion discomfort. Must stop with `prefers-reduced-motion`.

#### BG-13 Maps, networks, and data

- Fits: logistics, analytics, security, infrastructure, research.
- Intensity: 1 to 2.
- Layers: routes, nodes, contours, or a data grid taken from the product's domain; one path in the accent color.
- Technique: SVG or light canvas.
- Mobile: show part of the network and fewer labels.
- Risk: fake diagrams that look like real data.

#### BG-14 Real terminal and code

- Fits: developer tools, APIs, open source, infrastructure.
- Intensity: 1 to 2.
- Layers: a real code panel, a thin grid, status markers, or readable terminal output.
- Technique: HTML and CSS with real text.
- Mobile: the most important lines of code, not the whole panel shrunk.
- Risk: decorative code that is wrong or irrelevant destroys trust.

### Warm and human

#### BG-15 Illustrated scene

- Fits: education, health, communities, family services.
- Intensity: 2 to 3.
- Layers: a scene showing the people served and the result, simple background shapes, naturally diverse people and settings.
- Technique: SVG or an optimized illustration.
- Mobile: crop the scene to its main subject.
- Risk: stock illustrations unrelated to the service.

#### BG-16 Material and craft

- Fits: food, crafts, fashion, beauty, local products.
- Intensity: 1 to 2.
- Layers: a texture of paper, fabric, wood, clay, or the product's surface; macro photos as accents.
- Technique: a small repeating texture image or a responsive photo.
- Mobile: a finer texture so it does not disturb text.
- Risk: large files, and a texture that looks like cheap wallpaper.

#### BG-17 Organic shapes

- Fits: health, environment, food, consumer apps.
- Intensity: 2.
- Layers: large curves; leaves, waves, or fluid shapes taken from the brand identity; wide empty space.
- Technique: SVG paths or asymmetric CSS `border-radius`.
- Mobile: one main shape only.
- Risk: generic organic blobs when the shapes have no link to the subject.

### Bold and campaign

#### BG-18 Color block contrast

- Fits: events, campaigns, youth products, limited launches.
- Intensity: 3.
- Layers: two or three bold color blocks, large type, labels or stickers only where needed, firm borders.
- Technique: CSS and simple SVG.
- Mobile: stack the blocks vertically and use fewer labels.
- Risk: quickly feels noisy; the next section must be much calmer.

#### BG-19 Large repeating pattern

- Fits: fashion, music, festivals, brands with a strong motif.
- Intensity: 3.
- Layers: a large brand motif cut by the edges, one empty area for the headline and call to action.
- Technique: SVG pattern or an optimized image.
- Mobile: enlarge the motif instead of packing it tighter.
- Risk: the pattern competes with the product and the text.

#### BG-20 Generative shader

- Fits: creative products, AI, music, visualization, technology launches.
- Intensity: 3.
- Layers: a noise, plasma, or aurora shader in brand colors, an overlay for readability, a static poster as fallback.
- Technique: WebGL and GLSL, or canvas. The `shader-glsl` or `motion-background` companions help when installed (see `<plugin>/references/companions.md`).
- Mobile: lower resolution and frame rate; off on weak devices and with reduced motion.
- Risk: performance, battery, and a tech-demo look unrelated to the product.

## Recipes by profile

| Profile | Suggested primary recipes | Avoid |
|---|---|---|
| Product landing page | BG-06, BG-07, BG-08 | Decoration that does not show the product |
| SaaS or web app | BG-02, BG-07, a controlled BG-11 | Aurora in every section |
| Online store | BG-06, BG-09, BG-16 | Busy backgrounds in the catalog and checkout |
| Marketplace | BG-10, BG-09 | Collages with no focus and categories that are hard to scan |
| Blog or media | BG-01, BG-05 | Patterns behind articles |
| Company profile | BG-01, BG-04, BG-09 | Stock photos without context |
| Portfolio | BG-05, BG-10, BG-19 | A different background behind every piece of work |
| Restaurant or food | BG-09, BG-16 | Textures that make the menu hard to read |
| Education or community | BG-03, BG-15, BG-17 | Generic illustrations without real people or results |
| Developer tool | BG-02, BG-13, BG-14 | Fake code and grids everywhere |
| Dashboard or admin panel | BG-01 at level 0 to 1 | Gradients, parallax, and moving decoration |

## Example home page rhythms

Digital product:

| Section | Recipe | Intensity |
|---|---|---:|
| Hero | BG-07 Screenshot in context | 3 |
| Customer logos | Plain | 0 |
| Features | BG-02 Editorial grid | 1 |
| Workflow showcase | BG-11 Brand mesh gradient, or a soft color field | 2 |
| How it works | Plain with a step line | 0 |
| Testimonials | Brand tint | 1 |
| Pricing | Plain | 0 |
| FAQ | Plain | 0 |
| Closing call to action | Echo of BG-07 | 2 |

Visual or creative product:

| Section | Recipe | Intensity |
|---|---|---:|
| Hero | BG-08 Pattern from the product | 3 |
| Gallery | Plain, so the work stands out | 0 |
| Features | BG-03 Dots and rhythm | 1 |
| Large preview | BG-08, calm variation | 2 |
| How it works | Plain | 0 |
| FAQ | Plain | 0 |
| Closing call to action | BG-08, cropped large | 3 |

Local service:

| Section | Recipe | Intensity |
|---|---|---:|
| Hero | BG-09 Duotone photo | 3 |
| Services | BG-16 Material and craft | 1 |
| Results gallery | Plain | 0 |
| Testimonials | Warm tint | 1 |
| Location and hours | Plain with a map | 0 |
| Closing call to action | A different photo with the hero's overlay | 2 |

## Project record

`design-system` writes this block in `docs/design-system.md`. The values below are an example.

```markdown
## Background system
- Primary recipe: BG-08 Pattern from the product (reason)
- Supporting recipe: BG-03 Dots and rhythm (reason)
- Closing echo: BG-08, motif cropped large
- Forbidden: gradient blobs, glow, patterns behind paragraphs (from the brief's Do not want)
- Motif source: the patterns the product generates
- Energy: calm | lively | cinematic (from the brief)
- Text-safe zones: hero headline and call to action area, every text section
- Light mode: token values
- Dark mode: own token values, or "not needed"
- Mobile behavior: motif enlarged and cropped; small decoration removed
- Motion: light parallax on the hero; off with reduced motion (details in docs/motion.md)
- Asset budget: hero image and any texture files with their sizes
```

For a home page, add the plan per section before the page is built. Pages are built from this plan; no new background is invented per section while coding.

```markdown
### Home page background plan
| Section | Recipe | Intensity | Focal element | Transition |
|---|---|---:|---|---|
| Hero | BG-08 | 3 | Product preview | Fades into base |
| Social proof | Plain | 0 | Logos | Thin line |
| Features | BG-03 | 1 | Icons or cards | Tint |
| Showcase | BG-08 calm | 2 | Large preview | Color field |
| How it works | Plain | 0 | Steps | Step line |
| FAQ | Plain | 0 | Questions | None |
| Closing call to action | BG-08 echo | 3 | Headline and button | Cropped motif |
```

### Tokens

```css
:root {
  --bg-base: ...;           /* page background */
  --bg-raised: ...;         /* cards and raised surfaces */
  --bg-tint: ...;           /* level 1 sections */
  --bg-contrast: ...;       /* inverted or bold sections */
  --bg-pattern: ...;        /* faint pattern color, opacity included */
  --bg-pattern-strong: ...; /* hero pattern */
  --bg-overlay: ...;        /* overlay over photos and shaders for readable text */
  --bg-focal: ...;          /* field behind the focal element */
  --bg-transition: ...;     /* the color sections fade into */
}
```

- Colors come from the approved brand palette.
- Dark mode has its own values; it is not an inversion of light mode.
- Pattern and overlay opacity are part of the token or the recipe, not loose numbers in components.
- Text contrast is checked at the lightest and the darkest point of the background behind it, not its average color.
- Components never write raw background colors outside the tokens.

### Background layer component

One component or partial in the stack's mechanism, for example `BackgroundLayer`; the name may follow the project's conventions, the responsibilities may not change.

```text
BackgroundLayer
  recipe: primary | supporting | echo | plain
  intensity: 0 | 1 | 2 | 3
  focal: optional asset or component
  motion: none | parallax | ambient
  mobile: crop | simplify | hide-decoration
```

It must:

- render decorative layers with `aria-hidden="true"`;
- never catch clicks, focus, or text selection (`pointer-events: none` on decoration);
- keep the content above the background layers;
- apply the light and dark token values;
- simplify decoration on mobile;
- turn motion off with `prefers-reduced-motion: reduce`;
- show a static fallback when canvas or a shader fails or JavaScript does not run.

It never decides copy, section layout, or calls to action.

## Workflow

1. `site-brief` collects the feel, references, motif source, Do not want, energy, and dark mode, once, together with the other visual questions.
2. `design-system` picks the primary, supporting, echo, and forbidden recipes, writes the home page background plan, adds the tokens and the background layer component.
3. `build-page` builds the hero first, takes screenshots at 360 and 1280 px, critiques focus, readability, busyness, and identity, and fixes the recipe or tokens rather than patching one section.
4. The other sections follow the intensity rhythm of the plan; `scroll-motion` adds background motion only when the plan and the energy allow it.
5. `audit-frontend` checks the result against this file, with a screenshot for every background finding.

Approvals follow the depth in `new-site`. When the design stage waits for approval, the background plan is shown together with the visual direction plan. In `quick` depth, after the user says to keep going, or in an autonomous run, the plan is recorded and the build continues, but the hero screenshot, critique, and fix loop still runs; without a browser tool it is reported as not done.

## Home page behavior

- **Hero**: one main focal point (product, pattern, photo, illustration, or type). Headline and call to action sit in the calm zone. The motif may be cut by the screen edge for scale. The background never delays the headline and call to action. On mobile, the focal point and the call to action are visible without decoration taking the whole first screen.
- **Supporting sections**: tint, a faint pattern, or a color field to vary the rhythm. Do not repeat the hero motif at the same strength. Cards and tables need a stable, easy-to-scan surface.
- **Showcase**: the background helps the product be seen, never competes with it. Screenshots and photos are large enough to read or recognize. When the product is already busy, the background is calmer.
- **Closing call to action**: echoes the hero motif so the page feels finished. One headline, one main action, and enough space. No recipe that has not appeared before.

## Mobile, dark mode, and accessibility

Mobile:

- Motifs are enlarged and cropped, not packed tighter.
- Fewer layers.
- Parallax is shortened or turned off.
- Photos use a deliberate focal point.
- Decoration never pushes the call to action off the first screen.

Dark mode (when the brief asks for it):

- Recheck contrast, pattern saturation, overlays, and shadows.
- Noise and grids usually need a different opacity.
- A light gradient does not automatically make a good dark one.

Accessibility:

- Decorative backgrounds are hidden from assistive technology.
- Text meets WCAG 2.2 AA over every part of the background it crosses.
- Background motion stops with `prefers-reduced-motion: reduce`.
- No important information is carried by a background pattern or color alone.
- Keyboard focus stays visible over every background variant.

## Performance and asset budget

A starting budget that the brief may change:

- CSS and SVG backgrounds add no large requests.
- Hero images are optimized, responsive, and have explicit sizes.
- Repeating textures are small files or SVG; never a large photo only for texture.
- Canvas and shaders only in the hero, with a static poster or fallback, a capped pixel ratio, and a pause when off screen or when the tab is hidden.
- Large blurs and many transparent layers are limited to the hero.
- Backgrounds below the first screen are not loaded as critical assets.

Measure the page with and without moving backgrounds: LCP, CLS, INP, JavaScript size, and scroll smoothness on a phone.

## Anti-patterns

Avoid unless the brief explicitly asks for them:

- purple-blue gradients and floating blobs in every section;
- grid, noise, glow, glassmorphism, and a pattern all at once;
- dark photo backgrounds with white text and no measured overlay;
- small patterns behind long paragraphs;
- the exact same decoration in the hero, features, testimonials, FAQ, and call to action;
- product screenshots too small to read;
- fake code, charts, maps, or data as decoration;
- moving backgrounds on dashboards, checkout, forms, and tables;
- motifs that do not come from the brand, product, audience, or subject.

## Acceptance

A home page background passes when:

- its motif can be explained from the subject, product, or brand;
- the hero has one clear visual focus;
- supporting sections give rest and rhythm instead of repeating the hero's noise;
- the closing call to action echoes the hero without repeating all its decoration;
- headlines, calls to action, prices, and forms stay easy to read;
- mobile, dark mode (when present), reduced motion, and the fallback were checked;
- the background does not noticeably slow the page;
- removing the decoration would remove identity, not just noise.

## Version notes

Written on 2026-12-11 from the user's background system design and recipe catalog (BG-01 to BG-20). Not yet tested on a real site; scenario 9 in `evals/scenarios/` is the planned test. The companion plugins named in BG-20 were checked on that date; see the Version notes in `<plugin>/references/companions.md`.
