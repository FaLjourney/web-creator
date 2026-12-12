# Visual director

Reference for the `visual-director` skill: hard gates, scoring, the conflict matrix, the page motion budget, time and performance budgets, the critique and downgrade loop, and the experience plan format. The capabilities themselves are in `capability-registry.md`. This file owns the page motion budget; `motion-graphics.md`, `scroll-motion.md`, and `backgrounds.md` point here and never set a second one.

## Principles

1. **Goal before effect.** A capability is chosen because it solves a communication problem.
2. **One main moment per page.** Everything else supports it or is rejected.
3. **Proof of the product beats decoration.** Real screenshots, generated results, real photos, and accurate product models matter more than generic effects.
4. **The lightest format that is enough.** CSS and SVG before GSAP, GSAP before video or WebGL, a poster before interactive 3D.
5. **Calm sections are part of the design.** FAQ, pricing, forms, and tables do not need to move.
6. **Rejections are recorded.** No later step adds a rejected capability without changing the plan.
7. **Real screenshots and measurements can overrule the plan.** The audit can downgrade a decision.

## Hard gates

A capability is rejected at once, whatever its score, when:

- its companion or runtime is missing (see "Detecting availability" in `capability-registry.md`);
- a required asset is missing, for example an accurate 3D model or comparable before and after photos;
- an asset's license is unclear;
- the time budget does not accept its tier;
- the performance budget does not accept the added JavaScript or WebGL;
- its style clashes with the brand;
- the page is a dashboard, admin panel, checkout, form, or data table (only state feedback is allowed);
- the user ruled it out (the brief's Do not want);
- no reasonable fallback exists;
- it would turn the product's message into a claim that is not true.

## Scoring

Capabilities that pass the gates are scored from 0 to 100:

| Criterion | Weight |
|---|---:|
| Proves the product's value | 30 |
| Fits the brand and audience | 20 |
| Makes information clearer | 15 |
| Quality of the assets that exist | 10 |
| Performance and accessibility | 10 |
| Time and complexity cost | 10 |
| Ease of fallback | 5 |

- The highest score is the candidate main moment.
- When two candidates are close, choose the lighter one with the easier fallback.
- A second candidate becomes a supporting moment only when it does a different job.
- A capability is never added just because it is available.
- A page may have no main moment (`capability: none`) when stillness is the best decision.

Scores and reasons are written in the plan. A score does not replace visual judgment; it makes that judgment checkable.

## Conflict matrix

| Combination | Rule |
|---|---|
| 3D and Anatomy | Never both large moments on one page |
| 3D and a pinned scroll section | One short section at most, inside the performance budget |
| Anatomy and a shader background | The background is calm or still |
| A large motion graphic and kinetic type | One focus in the hero |
| A pinned section and horizontal scroll | Usually choose one |
| Autoplay video and 3D | Usually choose one |
| Layered parallax and an Anatomy figure's detail | Parallax only on the page background, never on the figure |
| An ambient background and explanatory motion | The background is very calm or off |
| A busy-textured catalog style and an explanatory moment (Anatomy figure or explanatory motion graphic) | The style's texture is calmed or dropped around the moment, or the style is rejected in `design-system`; the figure or motion graphic keeps a calm, readable field. Recorded as `busy-texture-vs-explanatory-moment` in `style_constraints.conflicts` |
| A `neon-dark` catalog style and registered bright photo assets | The style is rejected or its color behavior changed in `design-system`; registered real photos are never darkened or recolored to fit a style. Recorded as `neon-dark-vs-light-assets` in `style_constraints.conflicts` |
| Two Anatomy figures | Only on a documentation or showcase page, with a strong reason |
| Two intensity 3 sections in a row | A pause between them, or a recorded narrative reason |

A conflict is not always a ban. When a combination stays, the plan states its limits: section, duration, intensity, and budget.

## Page motion budget

This is the one motion budget for a page. It covers motion graphics, scroll motion, 3D, Anatomy figures, video, and moving backgrounds together. The brief may change it; record any deviation and its reason in the plan.

- **One main moment per page.** On the home page it sits in the hero or one showcase section. A page may have none.
- **At most two supporting moments, each from a different capability**, for example one supporting motion graphic and one moving background, or one short sticky section and one motion graphic. A moving background never replaces the main moment, and it is calm when the main moment is busy.
- **Micro-interactions, light reveals, and reading progress** (MG-15, MG-16, MG-17, MG-20, `reveal`, `progress`) may repeat with one pattern and do not count as moments. They go in the section plan.
- The main moment and a supporting moment are never the largest thing in the same section.
- At most one pinned section per page.
- Motion ends in a clear end state. Loops are only for atmosphere, a status that really continues, or a character that is meant to feel alive.
- Dashboards, admin panels, checkout, long forms, and data tables get state feedback only.

The brief's **Energy** line sets the ceiling. Background intensities per energy are in `backgrounds.md`:

| Energy | Main moment | Supporting moments |
|---|---|---|
| `calm` | None, or one explanatory motion graphic (MG-05, MG-06, MG-09) that plays once | Light reveals and micro-interactions only; no moving background, no pin, scrub, parallax, or horizontal scroll |
| `lively` | One light main moment: plays on load or on entering the viewport | One or two; at most a light hero parallax as the moving background, and only if the main moment is quiet; no shader background |
| `cinematic` | One main moment that may be scroll-driven, pinned, 3D, or a video | Up to two, including one ambient or parallax background in the hero, and page transitions (MG-19) |

Starting budget per kind of page:

| Page | Budget |
|---|---|
| Landing or home page | 1 main + 1 or 2 supporting |
| Portfolio or campaign | 1 cinematic main + controlled page transitions |
| Product or SaaS | 1 product proof (MG-10, MG-11, MG-13, MG-14, 3D, or Anatomy) + 1 process (MG-05, MG-06, MG-07) |
| Local service | 1 light identity or process moment, usually MG-06 with real photos |
| Online store | A configurator or transformation (MG-13, MG-06) only where it helps choosing |
| Dashboard or form | State feedback only |

## Time budget

| Effort | Examples | After "keep going" or in an autonomous run |
|---|---|---|
| `light` | CSS and SVG, reveals, static or lightly moving backgrounds | Build it |
| `medium` | A motion timeline, an Anatomy Figure, scroll storytelling | Build it when it is in the brief or the plan |
| `heavy` | A 3D configurator, an Anatomy Hero, a custom video | Build it only when the brief or the contract gives a time estimate and budget, and the contract allows the capability |
| `very-heavy` | An Anatomy Epic, a large 3D scene | Stop and ask; never started without the user's explicit choice |

## Performance budget

The plan records, in `budgets.performance` and `fallbacks`: the critical assets of the hero, the limit for added JavaScript, whether WebGL is used, the poster and lazy-loading strategy, mobile behavior, the fallback without JavaScript or WebGL, and the metrics compared before and after (LCP, CLS, INP, JavaScript size). The numbers come from the project's profile, stack, and `docs/stack.md`, not from one universal figure.

## Section rhythm

Each section of the page gets an intensity on the 0 to 3 scale from `backgrounds.md` (0 still, 1 textured, 2 characterful, 3 main stage), within the Energy ceiling and the home page rhythm there. Not every section may sit at 2 or 3; pauses make the main moment matter. The plan's `section_plan` is the source of each section's intensity: `design-system` picks the background recipes and tokens within it, and the pages are built from it.

## Critique and downgrade

After the first page (or its hero) is built, look at the desktop and mobile screenshots before building further, as part of the first-page visual loop in `build-page`:

- Is the main focus visible at once?
- Are the headline and call to action easy to read?
- Do two moments compete for attention?
- Does the motion explain something?
- Does the background help, or only add noise?
- Does mobile still have a clear hierarchy?
- Is the still state complete?

When something fails, downgrade in this order and stop as soon as the problem is solved:

1. Turn off the least important supporting moment.
2. Calm the background.
3. Shorten or slow the motion, depending on the problem.
4. Remove a pin or horizontal scroll that traps the visitor.
5. Turn WebGL or 3D into a poster, or make it opt-in.
6. Turn an Anatomy figure into its poster or an SVG diagram when the figure does not read.
7. Make the still state the final result when motion adds no value.

Every downgrade is a revision of the plan, with the screenshot or measurement that caused it.

## Approval and keep going

- **guided** (the default): when the stage waits for approval (see the depth in the `new-site` skill), the director shows the communication goal, the main moment, the supporting moments, what was rejected, the effort and risks, and a lighter alternative. The user approves the direction, not every keyframe. The approved plan then guides the build.
- **autonomous-preview** and **autonomous-production**: the brief's execution contract is one of them (`autonomous-execution.md`). The director chooses, writes the plan, builds through the other skills, checks, and fixes without stage approvals, recording each decision in `docs/run-log.md`. It chooses only capabilities the contract's `Allowed capabilities` line names, never one from `Forbidden capabilities`, and records the others under `rejected` with the contract as the reason. It stops when a choice costs money or needs a license; a companion is not installed and the contract does not allow installing it; the work reaches `very-heavy`; a required asset is missing; the choice changes the product's message or claims; or the performance budget of the plan or the contract cannot be met. Small ambiguities take the lightest default; large ones that change the scope are asked.
- **guided after "keep going"**: the director works without the stage approval and with the same stops as an autonomous run, but there is no contract: no capability list, no budget, and no run log. The mode stays `guided`; "keep going" never turns a run into an autonomous one.
- The plan's `execution_mode` is the mode in the brief's `## Execution` section: `autonomous-preview` or `autonomous-production` in an autonomous contract, `guided` otherwise, also after a guided user said to keep going. `validate-execution-contract.mjs` refuses a plan whose mode differs from the brief's, and checks the capability lines.
- The plan never authorizes a deploy, in any mode: a preview deploy runs only through the contract, and production only when the user asks for it (`/web-creator:deploy production`, or the request of "Production deploy on request" in `autonomous-execution.md`).

## Experience plan format

The plan is `docs/experience-plan.md`: a short Markdown introduction, then one fenced `yaml` block per page. The template is `experience-plans/template.md` in this folder, and four filled examples are next to it. `scripts/validate-experience-plan.mjs` checks it.

Fields:

| Field | Required | Values |
|---|---|---|
| `version` | yes | `1` |
| `page` | yes | The page name, for example `home` |
| `profile` | yes | The site's profile from the brief |
| `execution_mode` | yes | `guided`, `autonomous-preview`, or `autonomous-production` |
| `energy` | yes | `calm`, `lively`, or `cinematic`, the same word as the brief |
| `style_constraints` | no | Catalog-style constraints for `design-system`: `temperatures`, `energy_ceiling`, `forbidden_color_behavior`, `forbidden_texture`, `conflicts` (see below) |
| `primary_goal` | yes | One sentence |
| `primary_moment` | yes | `capability`, `recipe`, `section`, `purpose`, `reason`, `score` (0 to 100); or `capability: none` with a `reason` |
| `supporting` | yes, may be `[]` | Up to two entries with `capability`, `recipe`, `section`, `purpose`, `limits` |
| `rejected` | yes, may be `[]` | Entries with `capability`, optional `recipe`, and `reason` |
| `section_plan` | yes | Entries with `section`, `intensity` (0 to 3), `background`, `motion`, and `reason` when it follows another intensity 3 |
| `budgets` | yes | `primary_moments`, `supporting_moments`, `time`, `performance`, `assets` |
| `fallbacks` | yes | `mobile`, `reduced_motion`, `no_javascript`, `no_webgl` |
| `verification` | yes | A list of checks |
| `downgrade_rules` | recommended | Entries with `condition` and `action` |
| `stop_conditions` | yes | Entries with `kind` (`cost`, `license`, `publication`, `scope`, `assets`, `performance`, `message`) and `condition`; `cost` and `license` are always present, `publication` when the plan uses Anatomy |

Extra fields on a main or supporting entry:

- `static_state`: required for explanatory motion graphics (MG-05 to MG-09, MG-11, MG-12): what the visitor sees without motion.
- `tier`: required for `anatomy` (`Figure`, `Hero`, or `Epic`).
- `effort`: optional, `light`, `medium`, `heavy`, or `very-heavy`.
- `approved_by_user`: `true` only after the user chose it; required for an Anatomy Epic and for `very-heavy` effort.
- `asset_ids` (a list) or `asset_id` (one): the IDs of the assets the moment uses, from the asset registry in `docs/content-assets.md` (`asset-registry.md`). Recommended whenever the project has a registry; `scripts/validate-content-assets.mjs` checks that each ID exists and is not rejected, so the source and license are written once.

Optional `style_constraints` field, written by `visual-director` when the plan is made. It constrains catalog-style selection without choosing a style: the director states the temperatures and energy ceiling a style may have, the color behavior and texture it must not have, and the style-versus-moment conflicts to avoid; `design-system` then chooses a StyleKit slug (or `none`) inside those constraints, under the pipeline in `stylekit.md`. The director never names the slug, because it runs before `design-system` and a `calm` site may have no plan at all. A style that would need a moment this plan rejected is changed or rejected in `design-system`; it never revives a rejected capability except through a legitimate plan revision. Plans written before this field existed, and plans that omit it, remain valid; with no `style_constraints`, `design-system` derives its constraints from the brief alone.

```yaml
style_constraints:
  temperatures: [warm, calm]
  energy_ceiling: calm
  forbidden_color_behavior: [neon-dark, gradient-led]
  forbidden_texture: [grain]
  conflicts: [busy-texture-vs-explanatory-moment, neon-dark-vs-light-assets]
```

The example values are illustrative, not defaults. Valid values:

- `temperatures`: a subset of `calm`, `precise`, `playful`, `premium`, `institutional`, `warm`, `raw`, `nostalgic`, `futuristic`, `handcrafted` — the temperatures a chosen style may carry.
- `energy_ceiling`: `calm`, `lively`, or `cinematic` — the highest style energy allowed, never above the brief's Energy.
- `forbidden_color_behavior`: a subset of the annotation `color_behavior` enum: `muted-paper`, `saturated-blocks`, `neon-dark`, `pastel-soft`, `monochrome`, `gradient-led`, `brand-locked`.
- `forbidden_texture`: a subset of the annotation `texture` enum: `none`, `paper`, `grain`, `glass`, `clay`, `chrome`, `halftone`, `pixel`, `material-photo`.
- `conflicts`: a subset of `busy-texture-vs-explanatory-moment` and `neon-dark-vs-light-assets`, the two style conflicts in the conflict matrix above.

Any sub-field may be omitted when the director has nothing to forbid; an omitted sub-field forbids nothing. `design-system` carries `temperatures` and `energy_ceiling` into `docs/style-constraints.json` (the lower of the plan ceiling and the brief's Energy wins) and the forbidden axes into its `do_not_want_axes`, where gates G2 and G3 enforce them (`stylekit.md`).

The YAML is kept simple so a small validator can read it without libraries: two-space indentation, block style, `key: value` pairs, list items that start with a dash and a space, strings in double quotes when they contain a colon followed by a space or a `#`, and `[]` or `{}` only for empty lists and maps. The one exception is `style_constraints`, whose short enum lists use the flow form shown above. No anchors, no multi-line strings, no tabs.

## Version notes

Written on 2026-12-11 from FaL's visual director and manifest designs. The validator was checked with its own tests and the four examples; no page has yet been built from an experience plan in an eval run. The optional `style_constraints` field and the two style conflicts in the matrix were added on 2026-12-12 for v0.29.2 (StyleKit catalog); the validator's tests cover the field, and plans without it still pass.
