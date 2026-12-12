# Anatomy figures

Reference for using the third-party Anatomy skill as an optional companion: one detailed, interactive isometric figure that explains a system, an algorithm, a process, or a technical part as a real physical object. Read by `motion-graphics` when it considers an explanatory figure, and by `design-system`, `build-page`, and the front-end audit when the motion plan has one.

Anatomy is a companion, not part of web-creator, and not a replacement for `motion-graphics`. Logos, icons, backgrounds, transitions, mascots, and dashboards always take other paths. web-creator never installs it, never copies the whole repository into the plugin, and never runs its scripts unless the user installed it and the figure was chosen.

## Roles

| Part | Role |
|---|---|
| `site-brief` | The motion goal says whether explaining is the point |
| `motion-graphics` | Decides whether a figure fits, picks MG type and tier, writes the figure contract, records the format as `anatomy-figure` |
| Anatomy | Invents the object, builds the model, geometry, interaction, and its own checks |
| `design-system` | Fits the figure to the brand: paper, ink, accent, type, card, theme |
| `scroll-motion` | Only the trigger, when the figure is part of scroll storytelling |
| Background system | The page stage around the figure; the figure brings no background of its own |
| `build-page` | Places the figure in the layout with a placeholder of the same aspect ratio |
| `audit-frontend` | Checks the page: accessibility, performance, fallbacks |

Anatomy is responsible for one figure and its contract with the page, never for the site's visual direction.

## When to offer it

Offer a figure only when most of these are true:

- The thing to explain is a system, an algorithm, a process, or a mechanism.
- A physical object can map the concept one to one.
- The figure will be the main visual moment in the hero, a how-it-works section, documentation, or a showcase.
- The brand accepts a detailed, technical isometric style.
- Visitors gain from the interaction and a live readout.
- The schedule and performance budget accept a Figure or Hero tier.
- Real numbers or behavior exist to drive the figure's model.

Never offer it for: ambient backgrounds; logo reveals, kinetic type, or page transitions; icons and mascots; product photos or social proof; dashboards, checkout, forms, and tables; decoration that explains nothing; pages that need many small illustrations quickly; a local service whose proof is real photos (use MG-06 instead).

## Mapping to the motion graphics catalog

| Type | Fit |
|---|---|
| MG-05 Step-by-step process | Strong: a mechanism shows the order of steps |
| MG-07 Live flow diagram | Strong: the flow becomes pipes, cables, carriages, or a mechanism |
| MG-11 Interface in action | Partial: only when the interface can be drawn as a machine |
| MG-14 Generative result | Partial: only when the generative process has a physical metaphor |
| MG-09 Data story | Partial: readouts and gauges, never a replacement for a real chart |
| MG-03 Living brand motif | Weak: only when the brand motif is itself a technical object |
| MG-23 Ambient background | Not used |

In the storyboard, the Format line is `anatomy-figure`, and in the experience plan the capability is `anatomy`, so the page motion budget still counts it. A figure is the page's main moment or its supporting motion graphic, never an extra one.

## Questions

Asked by `motion-graphics` only after the offer gate passes, in one message, at most four at a time:

1. What should the visitor understand from the figure, and which real numbers, limits, or behavior must it show?
2. Which physical metaphors are liked or ruled out? (If the user has none, propose up to three object concepts, each with its concept-to-mechanism mapping.)
3. Should it be interactive, or a still state that feels alive? Light theme, dark, or both?
4. Which output is needed (a React component, a standalone HTML page, an SVG, a PNG poster), and which tier fits the time available?

When this stage waits for approval, the user picks the concept; when the user has said to keep going, or the execution contract is `autonomous-preview` and allows `anatomy`, pick the strongest concept and record the reason (in `docs/run-log.md` during an autonomous run). An Anatomy figure in a contract that does not allow `anatomy` is never started.

## Figure contract

Before any geometry, write this in `docs/motion.md` (or `docs/figures.md` when there is more than one):

```markdown
## Anatomy figure: <name>

- Section:
- Concept explained:
- Physical object:
- Concept to mechanism mapping:
- Model and real numbers:
- Interaction:
- Readout:
- Tier: Figure | Hero | Epic
- Theme: light | dark | both
- Output format:
- Stack adapter:
- Brand adaptation:
- Static fallback:
- Reduced motion:
- Performance budget:
- Asset IDs:
- Verification evidence:
```

The contract keeps the figure from becoming a random machine illustration that explains nothing about the product. `Asset IDs` names the figure's entries in the asset registry of `docs/content-assets.md` in backticks (`kind: anatomy`, with `figure_contract`, `fallback`, and `tier`); leave it empty at depth `quick`. The real numbers in "Model and real numbers" are claims: take them from the claims list, `verified` or `user-approved` only.

## Tiers and approval

Anatomy's own skill sizes every figure before work starts (see Version notes for the numbers it states):

| Tier | Use in web-creator | Approval |
|---|---|---|
| Figure | One explanatory mechanism | Can be built once the contract exists |
| Hero | The main visual moment of the home page or a showcase | Tell the user Anatomy's time estimate first; build when the brief names a main figure and its time budget, or the user agrees |
| Epic | A vehicle, building, plant, or many systems | Never started without the user's explicit choice, even when the user said to keep going or the contract is `autonomous-preview`; propose a Hero version first |

Sharing a figure to Anatomy's community gallery, uploading it anywhere, or sharing its assets happens only when the user asks for it explicitly, never as part of a build.

## Stack adapters

- **React and Next.js**: Anatomy's React path copies its `kit/` folder into the project, builds the static art in a server component, and keeps interaction in one small client component. Check the payload size and hydration. Keep the MIT license notice with the copied kit.
- **Static HTML, Astro, Hugo, and similar**: a Node build script writes a standalone HTML page or SVG. Keep the build script and the model as editable source; load the interaction script only on the page that shows the figure.
- **SvelteKit and Svelte**: Anatomy has no Svelte adapter. Build the figure as standalone SVG or HTML with the kit, wrap it in a thin Svelte component, keep the pure model separate so it can be tested with Vitest, and use the figure's own interaction only when its lifecycle and cleanup are clear. Never port the React components or the kit.
- **Vue, Nuxt, and other frameworks**: use the standalone SVG or HTML as the boundary; the framework wrapper only mounts, unmounts, and passes theme and size.

## Brand adaptation

Anatomy's default look never overrides the site's identity. `design-system` sets, from its tokens: paper (background) and ink colors, the one accent that lights the working part, whether brand colors appear as accent, material, or readout, the type for title, hint, and readout, the card radius, border, and shadow, the theme, and the level of detail that fits the page.

- Keep one main accent so the figure's hierarchy stays clear.
- Do not paint the brand color on every part of the machine. With a very colorful brand, color goes to the subject, the result, or the readout, and the machine structure stays calm.
- The figure brings no page background that clashes with the background system.

## Placement

- **Hero**: only when the figure is the explanation of the product itself. Headline and call to action stay in the calm zone; the figure is never a busy background behind text.
- **How it works**: the safest place. The text steps stay readable without interaction.
- **Showcase or documentation**: room for a larger figure, detailed readouts, and exploration.
- **Closing call to action**: usually no new figure; echo the main figure's end state in a calmer version.

One home page has one main Anatomy figure. A second figure only when documentation or a showcase is the main content of the page.

## Workflow

1. Check the offer gate, and the experience plan or the page motion budget in `visual-director.md`.
2. Pick the tier and the object concept; write the contract.
3. Check that the Anatomy skill is in this session's skill list. If it is not, follow "When Anatomy is not available".
4. Build the page's structure and copy first, with a placeholder of the same aspect ratio (a still state or a sized box, never a gap that shifts the layout).
5. Anatomy builds the real model, then the figure in its still state, then interaction, and WebGL only when needed.
6. Integrate it with the stack adapter and the layout.
7. Run Anatomy's own geometry and line checks, then the page checks below.
8. Record sources, assets, and evidence in the contract.

## When Anatomy is not available

1. Tell the user once that a detailed isometric figure needs the Anatomy skill, which they can install themselves (see `companions.md`).
2. Continue with an honest alternative: a simple SVG diagram (MG-05 or MG-07), real product screenshots, a Lottie file, or another motion graphic.
3. Never imitate Anatomy's style by hand without its kit and its checks.

## Sources and assets

The user's project keeps the figure's pure model, the build script or source components, the built SVG or HTML, a PNG poster for the fallback, the contract with its verification notes, and the license notice when the kit was copied in. A raster image alone is not enough when the interactive figure is an important part of the page. The registry entry for the figure points to the built file and its poster, and records the kit's MIT license when it was copied in.

## Accessibility

- An informative figure has a title and a text summary.
- Important readouts are also available as text, not only as numbers inside the SVG.
- Interaction works with the keyboard; focus is visible and the tab order makes sense.
- `prefers-reduced-motion: reduce` shows the end state or minimal motion.
- The figure still reads without WebGL and without JavaScript.
- An interaction hint is never the only explanation of the concept.
- Title, hint, readout, and accent contrast are checked in light and dark themes.

## Performance

- Load a figure below the first screen lazily.
- Check a large SVG's node count and its compressed size.
- WebGL only for what lines cannot draw (fire, water, light, steam); canvas stops when the figure is off screen; WebGL resolution is capped on mobile.
- Anatomy marks its 3D mode as beta; use it for one subject at most.
- Compare LCP, CLS, INP, JavaScript size, and scroll smoothness before and after adding the figure.
- Use the static poster when the interaction does not add value worth its cost.

## Verification

Anatomy checks the figure; `audit-frontend` checks the page. The minimum evidence:

- Anatomy's geometry audit passes when the figure has pipes, cables, or round parts, and its line-end check passes;
- screenshots at desktop and mobile width, and close-ups of joints and key parts;
- light and dark themes when both are supported;
- hover, click, and keyboard states;
- the fallback without WebGL, reduced motion, and the page without JavaScript still conveying the concept;
- performance and asset sizes recorded.

Visual findings are reported with screenshots, not only with script status.

## Version notes

Checked on 2026-12-11 by reading, as data, `README.md`, `SKILL.md`, and `LICENSE` of `wheresryan22/anatomy` at commit `1482e8469b0a9e0d8cc18ea2740a01423d29ae80` (2026-10-18). Nothing from the repository was installed or run.

- MIT license. It is a skill with a root `SKILL.md`, not a Claude Code plugin: no `.claude-plugin/marketplace.json` was found. Its README installs it with the third-party `skills` command-line tool (which copies the whole repository, about 10 MB) or by cloning it into a skills folder.
- Needs Node.js 20.10 or later; its checks start headless Chrome or Chromium. React output needs React 18 or later.
- Outputs it names: a standalone HTML page, a lone SVG file, or React and Next.js components; SVG, SVG with WebGL, and a 3D mode marked beta.
- Tiers in its `SKILL.md`: Figure (one mechanism, 40 to 80 parts, no time quote), Hero (80 to 150 parts, about 2 to 4 hours, said before building), and Epic (6 hours or more, not started until the user chooses it).
- Its community gallery publishing runs only when the user asks; its README says it shows what it will send and opens a pull request after the user's yes.
- No figure has been built with Anatomy in a web-creator project or eval yet.
