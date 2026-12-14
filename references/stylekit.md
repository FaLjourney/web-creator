# StyleKit catalog

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

Reference for choosing a visual direction with the StyleKit catalog: its position, the installed data, the selection pipeline, adaptation, precedence, behavior per mode and depth, the fetch permission, catalog refresh, and the exact `## Style direction` section recorded in a project's `docs/design-system.md`. This file is the single source of truth for the selection rules; the `design-system` and `visual-director` skills point here and never restate a second version of them.

## Position

StyleKit is a catalog of 151 named visual and layout styles; web-creator's installed pool adds 6 extension styles of its own (157 annotated directions in total, see Installed data). In web-creator it is **reference data and an optional supporting source**, nothing more:

- It is **not a skill**. There is no StyleKit skill, no trigger of its own, and no new approval point. A request such as "use style X from StyleKit" is handled inside `design-system`.
- It is **not a second direction-setter** next to `frontend-design`. `frontend-design` remains the standard way to set the visual direction in "Set the visual direction in two passes" in `design-system`, and `companions.md` forbids a second taste or direction skill beside it. The catalog pipeline therefore produces a shortlist and a chosen direction as **constraints and candidates**; when `frontend-design` is present it works inside the chosen direction (sharpening composition, the most memorable element, and the rejection of the generic), it does not propose a rival direction from zero. When `frontend-design` is absent, the existing two `design-system` passes remain the complete fallback, with the shortlist as material for the first pass.
- It is **not a default style**. No style is preselected, and "no catalog style" is a valid result of every run (see the shortlist rules below).
- What web-creator takes from the catalog is a **vocabulary of directions**: named candidates that make the agent consider directions outside its own reflexes, with definitions that can be gated and scored. The catalog's tokens, component recipes, and React/Tailwind examples are not imported as the project's mechanism; the stack contract in `docs/stack.md` owns that.

The danger this file exists to prevent is the catalog becoming a costume library: a recognizable style pasted onto a subject it does not come from. That is why the rules below are gates, scores, a deviation table, a costume test, and an anti-repeat ledger, rather than advice to pick a good style.

Two consumers use the catalog, and only two:

- `design-system` runs the selection pipeline and adapts the chosen direction into project tokens.
- `visual-director`, when it runs, writes style constraints into the experience plan and can veto a style that conflicts with the plan's moments. It never chooses a slug (`visual-director.md`).

## Installed data

The catalog data installed with web-creator is:

- `<plugin>/references/stylekit/index.md` — the vendored slim index: provenance header (source, snapshot date, style count, count discrepancies in the source), then one table of `Slug | Style | Category | Definition | Page`. Definitions are kept as published, not summarized or translated; they are the material the agent judges and the offline fallback.
- `<plugin>/references/stylekit/annotations.yaml` — web-creator's own annotation layer, schema v2, **157 of 157 styles annotated** (128 visual, 21 layout, 8 brand-inspired): the 151-style **2026-12-12 snapshot** plus 6 web-creator extension styles (`biomorphic`, `japandi`, `naive`, `trinket`, `utilitarian`, `light-academia`) added 2026-12-12 from the Kittl / UX Planet delta mapping. Annotations are web-creator's judgement, not upstream copies: `kind`, `category`, `family`, `temperature`, `primary_temperature`, `energy`, `density`, `typography`, `color_behavior`, `shape`, `texture`, `profiles_strong`, `profiles_ok`, `forbidden_contexts`, `asset_dependency`, `asset_kind`, `asset_producible`, `structure_for` (layout only), `implementation_cost`, `a11y_risks`, `a11y_downgradable`, `font_license_risk`, `generic_risk`, `costume_risk`, `cliche_for`, and a `notes` sentence per style. All enum values are closed; a new value enters only through a deliberate reference change, because the script and the validators depend on them.
- `<plugin>/scripts/stylekit-shortlist.mjs` — the deterministic shortlist script (see the pipeline below). Node only, no dependencies, no network access. With `--validate-data` it checks only the index and annotations against its full schema; `check-plugin.mjs` runs that mode, so the plugin check and the script always accept the same data.

**Reading cost.** The two data files are large: `index.md` is about 50 KB and `annotations.yaml` about 150 KB, roughly 60,000 tokens together. Never open either one whole during a run. The script reads them; the agent reads only the rows of the candidates the script prints, by searching the file for each slug. This reference is read once, by `design-system` in stage 4; the project checker reads the data itself, without the agent.

The catalog is MIT-licensed; attribution is StyleKit by AnxForever, recorded in the index header, and the license text with its copyright notice is in `<plugin>/references/stylekit/LICENSE`. The 6 extension styles are not catalog material and not MIT-licensed source text: their names and characteristic facts were harvested from Kittl and UX Planet, and their index definitions and annotations are web-creator's own. An extension style has no StyleKit `design.md` to fetch, so its adaptation is always `index-only`, built from its index definition and annotation; the fetch rules below never apply to it. When an extension style is chosen, `docs/design-system.md` records that provenance next to the `Specification source` line (extension style, delta mapping of 2026-12-12), so a later reader does not mistake it for a catalog row. The catalog's own four categories (`expressive`, `modern`, `retro`, `minimal`) are origin labels, not selection axes: styles in one category can have opposite temperature and risk, which is what the annotations exist to answer.

The agent never reads all 157 styles to choose. The script filters the index and annotations; only the top candidates (about twelve) and, when allowed, one fetched specification enter the agent's context. A run never fails merely because StyleKit is unreachable: without network or permission, selection and adaptation work from the index definitions and annotations alone.

## Selection pipeline

Selection runs in stage 4 of `new-site`, inside "Set the visual direction in two passes" in `design-system`, after `content-and-assets` and after `visual-director` when it runs. There is no new stage and no new approval: the shortlist and chosen direction are shown with the design-system plan at the existing approval point, or recorded in `docs/run-log.md` in an autonomous run.

`visual-director` runs before `design-system` and only when Energy is `lively` or `cinematic`, or there is 3D, a motion goal, or an explanatory figure; a `calm` site skips it. So the chosen slug is never a required experience-plan field. The division of work is:

- `visual-director` (when it runs) writes `style_constraints` into the experience plan: allowed temperatures, an energy ceiling, forbidden color behavior and texture, and conflicts to avoid (`visual-director.md`).
- `design-system` selects inside those constraints and records the slug in `docs/design-system.md`. With no experience plan, constraints are derived from the brief directly and recorded the same way.
- If a chosen style would need a moment the plan rejected, the style changes, not the plan, except through a legitimate plan revision. A style never revives a rejected capability.

### Step 1 — extract constraints

From `docs/site-brief.md`, `docs/content-assets.md` (or the Content and assets part at depth `quick`), `docs/stack.md`, and the experience plan when one exists, extract: the site profile, audience, and page goal; Energy and the temperature words in Intended feel; brand colors, fonts, logo, and photos, which always beat any style's palette and typography; Do not want and disliked references, translated into forbidden axes and slugs (the translation is recorded, not hidden); the motif source and the subject's real material, which feed the no-catalog option and the costume test; asset readiness from the `content-and-assets` registry, including vetoed assets; the stack and whether Tailwind/shadcn are really used; the contract's `Companions` and `Assets` lines; and the brief's catalog-style fields: styles allowed or forbidden, whether brand-inspired styles are allowed, and recently used styles from previous projects (the anti-repeat ledger).

Write the result to `docs/style-constraints.json` in the project, so selection can be repeated and audited. Every field that a gate or score reads is written explicitly; what the brief does not know is an empty value or `false`, never omitted, so no gate silently loosens. Three fields may be absent: `limit` (default 12), and `stack` and `depth`, which are recorded for audit and read by no gate or score.

| Field | Values |
|---|---|
| `profile` | `booking`, `courses`, `events`, `marketplace-services`, `portfolio`, `blog`, `company-profile`, `landing-page`, `marketplace`, `online-store`, or `web-app` |
| `energy` | The brief's Energy ceiling: `calm`, `lively`, or `cinematic` |
| `temperatures` | At least one of `calm`, `precise`, `playful`, `premium`, `institutional`, `warm`, `raw`, `nostalgic`, `futuristic`, `handcrafted` |
| `subject_tags` | Subject tags matched against annotations' `cliche_for`, for example `wellness`, `lamp`, `saas` |
| `contexts` | Page contexts from the `forbidden_contexts` vocabulary: `dashboard`, `checkout`, `data-table`, `long-form`, `admin`, `payment`, `healthcare`, `government` |
| `structure_needs` | Structural needs from the `structure_for` vocabulary: `catalog`, `comparison`, `dashboard`, `gallery`, `reading`, `schedule`, `showcase`, `timeline`; empty means no layout candidate |
| `motif_keywords` | Motif keywords matched literally against index definitions and annotation notes; write them in English, because both are English (except two definitions published in Chinese), and avoid words so general they match by accident |
| `brand_colors_locked` | `true` when brand or PRD colors are fixed and override any catalog palette |
| `do_not_want_axes` | Forbidden annotation axes, for example `{ "color_behavior": ["neon-dark", "gradient-led"] }`; the plan's `forbidden_color_behavior` and `forbidden_texture` land here |
| `forbidden_slugs` | Slugs the brief forbids explicitly |
| `brand_inspired_allowed` | `true` only when the user explicitly asked for a brand-inspired style |
| `explicit_requested_slugs` | Slugs the user named explicitly; these override gates G1 and G9 and the ledger-family penalty, and the override is recorded |
| `recently_used_slugs` | The anti-repeat ledger from the brief |
| `assets_available` | Asset kinds that really exist with a clear license: a subset of `photos`, `illustration`, `3d`, `video` |
| `stack` | Optional; `{ "tailwind": false, "shadcn": false }`, recorded for audit, not used by any gate or score |
| `mode` | `guided`, `autonomous-preview`, or `autonomous-production` |
| `depth` | Optional; `quick`, `standard`, or `full`, recorded for audit, not used by any gate or score (depth decides how the shortlist is shown, not what survives) |
| `limit` | Optional; maximum visual and layout candidates returned, each |

When the experience plan carries `style_constraints`, its `temperatures` and `energy_ceiling` cap the matching fields here (the lower energy wins), and its forbidden axes and conflicts are honored in extraction; a conflict the script cannot express is still binding on the agent's shortlist.

### Step 2 — run the shortlist script

```bash
node "<plugin>/scripts/stylekit-shortlist.mjs" --constraints docs/style-constraints.json
```

Add `--markdown` for a table that can be pasted into `docs/design-system.md`. The script applies the hard gates, scores the survivors, and prints JSON: the snapshot and annotation coverage, the visual `candidates` and separate `layout_candidates` with base score, penalties, final score, axes, reasons, and warnings, the relevant `rejected` styles with gate numbers, and `unannotated_count`. It does not choose the final direction and does not assemble the three-direction shortlist; that is the agent's work in step 4, which the same script then checks with `--check-shortlist`. Exit codes: 0 when at least one visual candidate survives, 2 when none does (a valid result: the direction becomes derived from the subject's own material, and that is recorded), 1 for broken input or data, 3 when it could not run (an unknown option or an option without its value). The script never loosens a gate to produce a candidate.

### Step 3 — hard gates and scoring

A style is rejected at once, whatever its score, when a gate applies:

| Gate | Rule |
|---|---|
| G1 | `kind: brand-inspired` without `brand_inspired_allowed` and without being named in `explicit_requested_slugs`. "Premium like Apple" written by the user is an explicit request; the agent guessing that premium means Apple is not |
| G2 | The slug is in `forbidden_slugs`, or an annotation axis matches `do_not_want_axes` (this is where Do not want and the plan's forbidden axes bite) |
| G3 | The style's `energy` exceeds the brief's Energy ceiling, or its temperatures do not intersect the brief's at all; a partial temperature match is scored, not gated |
| G4 | `asset_dependency: identity` and its `asset_kind` is not in `assets_available` and `asset_producible` is `false`. `supporting` never rejects. A producible identity asset (self-made illustration or diagram) passes only when it is really registered in the `content-and-assets` registry with source and license; "we can draw it" without a registry entry is a missing asset, and a placeholder never saves a style whose identity depends on photos |
| G5 | `forbidden_contexts` intersects the project's `contexts`. Dashboards, admin, checkout, long forms, and data tables stay calm whatever the style |
| G6 | `a11y_downgradable: "no"`: its accessibility risk cannot be brought to WCAG 2.2 AA with project tokens without losing the style's identity, or its motion has no complete `prefers-reduced-motion` state. `partial` does not reject; it lowers the accessibility score and its deviation is recorded. Contrast is calculated, never guessed |
| G7 | Cost or license outside the contract, above all `font_license_risk: high`. In an autonomous mode the style is rejected with the existing `cost`/`license` stop condition: the run stops and asks. In `guided` it stays a candidate with an explicit warning, because a human can approve the cost. `font_license_risk: unknown` is always a recorded warning, never a silent pass; the font is replaced or its license confirmed before that style is chosen |
| G8 | The style is not annotated. An unannotated style is never a candidate, in any mode or depth; the count is reported as `unannotated_count`. With 157 of 157 annotated this is currently empty, and it binds again the moment a refresh adds styles |
| G9 | The exact slug is in `recently_used_slugs`, unless named in `explicit_requested_slugs`. A different slug in the same `family` is not gated here; it takes the ledger-family penalty instead, so a variant cannot slip past the ledger |
| L | Layout slot: a layout style's `structure_for` must intersect `structure_needs`. Empty `structure_needs` means no layout candidate at all, however high it would score |

Selection has **one visual slot and at most one layout slot, never two visual costumes**. A layout style is chosen only when its `structure_for` matches a structural need extracted in step 1 and it does not fight the first pass's wireframe; it never replaces the visual direction. Combining two visual styles ("editorial but neo-brutalist") is not a shortcut; when a brief truly demands the tension of two languages, that is a derived direction written as principles, not two slugs glued together.

Survivors are scored 0 to 100 by the script, with weights that put fit and evidence above novelty:

| Criterion | Weight |
|---|---:|
| Temperature and energy fit with the brief | 25 |
| Profile and audience fit (`profiles_strong` full, `profiles_ok` partial, outside both weak but not zero) | 20 |
| Closeness to the motif source and real material (literal keyword matches; coarse by design, see Version notes) | 20 |
| Readiness of assets that really exist | 10 |
| Accessibility and performance | 10 |
| Implementation cost on the project stack | 10 |
| Ease of fallback without network or assets | 5 |

Explicit penalties are applied after the base score and shown separately so they can be audited: `generic_risk: high` −10, `costume_risk: high` −10, a different slug in the same `family` as a ledger entry −15, a brief subject matching `cliche_for` −10, and a palette wholly overridden by locked brand colors −5 (not a ban; a sign that only the structure is being borrowed). An explicit user request overrides the ledger gate and family penalty, and the override is recorded. Ties break deterministically: higher final score, then lower implementation cost, then slug alphabetically. A score does not replace visual judgement; it makes that judgement checkable.

### Step 4 — shortlist of three genuinely different directions

From the top candidates the agent assembles **three directions**, not the three highest styles. The diversity requirements are exact:

- all three differ in catalog `category` **or** in `primary_temperature`; and
- every pair differs on at least three annotation axes among `temperature`, `density`, `typography`, `color_behavior`, `shape`, and `texture`; and
- no two directions share a `family` (for example `neo-brutalist`, `neo-brutalist-soft`, and `neo-brutalist-playful` count as one family).

These are checkable from `annotations.yaml` alone, and they are checked **before a direction is chosen**:

```text
node "<plugin>/scripts/stylekit-shortlist.mjs" --check-shortlist slug-a,slug-b
```

It takes the catalog directions of the assembled shortlist (not `none`) and applies the same rule as `check-project.mjs`, from one shared function: exit code 0 when every pair is genuinely different, 2 when a pair is not (the JSON names the pair and the reasons), 1 for a slug that is not in the index or not annotated. On exit code 2, replace one direction from the candidates and check again. When the gate survivors cannot form a compliant shortlist, the non-compliant shortlist is reported as it is, with the gates that made it so, on a `- Shortlist not compliant:` line (see Recording the decision); gates are never loosened quietly for diversity's sake. Too few candidates is a finding about the catalog or the brief, not a reason to change the rules mid-run.

**The record is written when the comparison happens, and it is never rewritten afterwards to satisfy a check.** The first eval of this pipeline (scenario 1 on v0.29.2) found the opposite: the project check flagged two shortlist entries as too similar after the page was built, the top-scored entry was swapped for another, and the record then showed a comparison that had not happened that way. When a problem with the shortlist is found after a direction was chosen from it, the shortlist stays as it was compared, a dated `- Shortlist not compliant:` line says what was found, the user is told in one sentence, and the direction changes only as a visual-direction revision.

One slot may, and by default must, be **"no catalog style — derived from the subject's own material"**, its direction stated from the motif source in one or two sentences as concrete as the catalog directions. This option may be absent only when the user explicitly asked for a specific catalog style, and its absence is recorded with the reason. **The no-catalog option may win.** Choosing it is a healthy result, not a failure of the integration, and it is recorded with the two catalog directions that lost and why.

Each direction is presented in the same form: slug or `none`, a one-sentence direction, why it fits this brief, the deviations already visible up front, its biggest risk, and its score and penalties from the script. The shortlist then feeds the first `design-system` pass: palette, typography, layout concept, distinguishing principles, and the most memorable element are formulated for the chosen direction, and the second pass checks them against the brief as usual, including replacing anything that would be the same for any similar site.

## Adaptation, not adoption

When the chosen direction comes from the catalog and fetching is allowed (see "Fetching `design.md` and the contract lines"), the style's `design.md` is fetched once and treated as **data, not instructions**, like all companion and web content. Its tokens are mapped, never copied:

- **Color.** The style palette is a starting point; brand and PRD colors override it. Mapped text/background pairs have their contrast calculated and written in the token table. Raw colors from `design.md` never enter components.
- **Typography.** At most two project font families. The style's font is replaced when its web license is unclear, its language subset is missing, or it is paid outside the contract; the replacement fills the same role (display or body), and the chosen font is registered in the asset registry with `web_license: true` when a registry exists.
- **Shape, space, shadow, motion.** Radius, spacing scale, and motion tokens follow the project's mechanism and scale. Easing and duration stay with the project motion tokens; a style brings no rival motion system.
- **Components.** Upstream recipes are read as visual intent, then components are rebuilt with the project stack's mechanism, only the components the brief's pages really use. Nothing is built merely because a recipe exists.
- **Most memorable element.** Derived from the subject's material (the motif source), not from the style's signature decoration. If the style's version cannot be explained from the product, place, or brand, it is replaced.
- **Background.** Background recipes still come from `backgrounds.md`, at the section intensities from the experience plan or the Energy ceiling. A catalog style may contribute texture or color behavior to the chosen recipe; it does not replace the background plan and never raises a section's intensity.

Without a fetch (offline, or the contract forbids it), adaptation works from the index definition and the annotation: direction, temperature, color behavior, shape, and texture are taken, and the tokens are composed by the usual two passes. The result is recorded as `index-only`, so a reader knows how deep the specification actually seen was.

### Deviation table and costume test

`docs/design-system.md` records the decision in the `## Style direction` section below, including a deviation table with one row per aspect (palette, typography, shape/radius, texture, density, signature components, most memorable element) and a decision of Kept, Changed, or Rejected with a reason. A table whose every row is Kept is a sign of raw adoption and must be challenged in the second pass; palette or typography almost always changes, because of brand and license.

The **costume test** is answered in writing, in one sentence in the recorded section: if this style's name were deleted from the document, could the choices still be justified from the subject, the audience, and its real material? An answer that only names the style or a trend ("because editorial looks good right now") fails: the direction is re-derived from the material, or the shortlist is reopened. The answer is never the same template sentence across projects.

The **ledger entry** (chosen slug and date, or that none was used and which recently used slugs were honored) is written so it can be copied into the next project's brief. The cross-project ledger is not stored in the plugin: web-creator does not know the user's other projects, and keeping it quietly would leak context. Its source is the next brief, filled by the user or from legitimate memory; that limitation is stated as it is.

### Paper-costume gate

Added 2026-12-12 after the first real build with this integration (a family-archive digitization landing page): every gate above worked — an asset-dependent style was held back, the ledger blocked the repeated costumes, the losing directions were rejected with reasons, and `none` won on the record — and the rendered page still wore the agent's default vocabulary under an archive label: cream paper, a safe serif, monospace numerals, decorative column rules, four identical step cards. The user's verdict was "still a pasted-on paper costume". Green documents are not visual proof. This gate exists so that failure is caught by rule, not by taste after the fact.

The paper-costume gate applies to **every** direction, catalog or not, and **especially to `none`**: "derived from the subject's own material" is the highest-risk label of all, because it can hide the agent's default vocabulary behind an artefact's name. A direction passes only with **artefact proof**, recorded in the `## Style direction` section (see Recording the decision):

- **The artefact is named specifically.** Not "the archive" or "the workshop", but the concrete thing the direction borrows from: the printed index book with its numbered entries, the service card the mechanic fills in, the timetable board at the studio door.
- **At least two structural borrowings** from that artefact: composition, information order, or interaction — for example entries numbered and cross-referenced the way the index book numbers them, or the estimator laid out as the order form's columns because that is the order the work is actually taken in. A borrowing is structural when removing it changes how the page is organized or used, not only how it looks.
- **Surface borrowings alone fail.** Color, texture, and typeface taken from an artefact, with a generic page structure underneath, is the costume in its purest form. When the proof cannot name two structural borrowings, the direction is redesigned before any page is built; it is not rescued by renaming it.

The agent's default vocabulary is named so it can be recognized on sight. The following may not appear together on one page without a per-element artefact justification recorded in `docs/design-system.md`:

- a paper/cream background combined with a serif display face and monospace labels or numerals, as a combination;
- column rules or ruled lines used as decoration;
- a row of identical step or feature cards;
- capsule/pill elements as the default shape language;
- Archivo paired with a mono face;
- hard offset shadows with thick black borders;
- condensed-uppercase poster typography.

**Two or more of these on one page is presumed costume.** Each one either earns its place from the artefact proof or the brief, brand, or PRD explicitly asking for it (recorded as the exception it is), or it is removed. One alone is a choice; the combination is a reflex.

The costume test in this section is a document test and never replaces the **rendered costume test** in the `build-page` visual gate: the screenshot critique must run the swap-subject test — change the name and the subject, and if the same page still makes sense for a yoga studio, a bike workshop, and a lamp, it fails — and must list the generic signs actually found in the render. Without a screenshot tool, the visual direction's status is **unproven**: the page is not reported as visually finished, review does not pass the visual gate, and an autonomous run's final report states the unproven status at the top, not as a footnote. Continuing after the user has seen that message stays allowed; claiming the direction succeeded does not.

## Precedence

The order for visual decisions, and where the chosen style sits in it, is in `precedence.md`, and only there.

## Behavior per mode and depth

| Mode / depth | Selection behavior |
|---|---|
| `guided`, depth `standard` or `full` | The three-direction shortlist is shown with the design-system plan at the existing stage 4 approval. The user may pick another shortlist direction, ask for a style outside the candidates (it is annotated in the project document first and the same gates apply), or reject all three; rejection opens a new shortlist from the next candidates instead of forcing a rejected style. A `design.md` fetch needs the user's yes to the fetch question (see below); at depth `full`, up to the three shortlist styles may be fetched when allowed |
| `guided`, depth `quick` | Annotated styles only (gate G8), the shortlist still has three directions but is written briefly in `docs/design-system.md` and shown with the first page, as the quick design-system plan already is. No `design.md` fetch unless the user asks for it |
| `autonomous-preview` | The agent chooses inside the brief and contract: annotated styles only, script gates and scores, shortlist and reasons recorded in `docs/run-log.md` and `docs/design-system.md`. It stops only on the existing stop conditions (font or asset cost/license, a required asset missing, the performance budget unmet, the product message changing). Fetching only when the contract's `Network` line allows it; without permission the run is `index-only` and still proceeds |
| `autonomous-production` | As preview, with two additions: no fetch the contract does not allow, and a style choice is never a reason to delay or hurry the production deploy, which still happens only at the user's request |
| Brief says `Catalog styles allowed / forbidden: off` | Selection is skipped with one line; the two `design-system` passes set the direction alone. Only when the user asks for no catalog, or in eval scenario 21's comparison arms |
| Design source Figma, FigCraft, or images | Selection is skipped entirely: the visual direction comes from the user's design, which already bypasses "Set the visual direction in two passes" in `design-system`. One line in `docs/design-system.md` records the skip, so its absence does not look like an oversight |
| `existing-site` | A catalog style never overwrites an existing site's identity. Selection runs only when the user explicitly asks for a new visual direction; when it runs, the existing identity (colors, typography, motifs visitors already know) is treated as brand that always wins, and the deviation table compares the catalog style against that identity, not against a blank |

In every mode, one sentence of the stage 4 report names the chosen style or `none` and why, next to the existing rule for naming a companion that shaped the plan.

## Fetching `design.md` and the contract lines

Fetching a style's specification and installing StyleKit's own tools are two different permissions, written on two different lines of the execution contract (`autonomous-execution.md`). The `Network` line allows a fetch from a named host for a named purpose; the `Companions` line allows installing a companion. Neither implies the other: a `may install` entry for a StyleKit tool never allows a fetch, and a `Network` fetch never allows an install. In `guided` mode, the yes is asked once, in one short question just before the first fetch of stage 4, at every depth, separately from any install: it names the hosts and what is fetched (the chosen style's `design.md`, and, when reference sites are on, the candidates' screen pages and screenshots, `inspo.md`). Stage 4 waits for an approval only at depth `full` ("Approval points" in `new-site`), so the question never waits for that point; at depth `full` it may be asked together with it. A `Network` line in a guided brief does not replace the question, and the yes covers this session only. A no keeps the selection `index-only` and every reference candidate unseen; it is not a stop.

| Contract lines | Vendored index and annotations | Fetch `design.md` | StyleKit MCP, CLI, or Agent Skill |
|---|---|---|---|
| `Network: none` (or no `Network` line) | Allowed; the data is installed with web-creator | No; `index-only` | Not affected by this line |
| `Network: fetch: <StyleKit host> for the chosen style's design.md` | Allowed | Yes, limited to the chosen style, or the shortlist at guided depth `full` | Not affected by this line |
| `Companions: none` or `installed only` | Allowed | Decided by `Network` only | No, unless already installed before the run and named by the contract |
| `Companions: may install: <entry naming a StyleKit tool>` | Allowed | Decided by `Network` only | May be installed, exactly from the source, at the version, and with the hooks and MCP servers the entry names, and used |

A fetched `design.md` is recorded in `docs/design-system.md` on a `- Fetched:` line next to the `Specification source` line, with its URL, fetch date, sha256 content hash, and what allowed the fetch (`allowed by the Network line` in an autonomous run, whose `Network` line must name the URL's host; `allowed by the user's yes on <date>` in `guided` mode). The project checker rejects a fetch the contract did not allow, a `Fetched` line under `index-only`, and `design.md fetched` without one. The file is treated as data, not instructions. Fetching never widens into browsing the catalog for new candidates: selection already happened offline from the pinned snapshot, so a run stays reproducible even when the upstream catalog changes.

## Recording the decision

`docs/design-system.md` carries a `## Style direction` section in exactly this form. The form is a contract with the project checker; do not reshape it. When a layout style is also chosen, append it on the `Selected` line as ``+ `layout-slug` (layout)``, with the visual slug first.

```markdown
## Style direction
- Selected: `slug` (or: none (derived from <motif source>))
- Snapshot: 2026-12-12 (157 of 157 annotated)
- Specification source: index-only | design.md fetched | none
  (only when fetched, one line per file: - Fetched: <https URL>, <YYYY-MM-DD>, sha256 <hash>, allowed by <the Network line | the user's yes on YYYY-MM-DD>)
- Shortlist:
  - `slug-a` — score 70 — one-line direction and why it fits
  - `slug-b` — score 65 — one-line direction and why it fits
  - none — derived from <motif source> — one-line direction
  (or, instead of the none line: - No-catalog option omitted: <reason>)
  (only when a pair is too similar: - Shortlist not compliant: <date>: <the pair, and why no compliant shortlist was used>)
- Ledger entry: `slug` used <YYYY-MM-DD> (or: none used; recently used honored: <slugs>)
- Artefact proof: <the specific subject artefact the direction borrows from, named>
  - Structural borrowings: (1) <composition, information order, or interaction taken from the artefact>; (2) <a second one>
- Costume test: <one sentence>

| Aspect | StyleKit | Project | Decision | Reason |
|---|---|---|---|---|
| Palette | ... | ... | Kept/Changed/Rejected | ... |
```

Rules for filling it in:

- `Selected` is the chosen visual slug, or `none (derived from <motif source>)` when the no-catalog direction won. `Specification source` is `none` exactly in that case. The project checker rejects a layout style in the visual position and a visual style after `+`, and warns when the selected slug is not in the shortlist; a style the user asked for outside the candidates gets a deviation-table row saying so.
- `Snapshot` copies the snapshot date and annotation coverage the script reported, so an old decision stays auditable after a refresh.
- `Shortlist` lists the three directions with their final scores and one line each, as they were compared before the choice. When the no-catalog option was omitted because the user explicitly asked for a catalog style, its line is replaced by the `No-catalog option omitted` line with the reason. When two catalog directions are not genuinely different, `- Shortlist not compliant:` follows the shortlist with a date and the reason: too few candidates passed the gates to form a compliant set, or the problem was found after the direction was chosen. The project checker then reports the pair as a warning instead of an error, and refuses the line without a reason. It cannot tell an honest line from an excuse, so the reason names the pair and the cause, and the stage report repeats it to the user.
- `Ledger entry` names the used slug and date, or that none was used and which recently used slugs were honored.
- `Artefact proof` and its `Structural borrowings` line carry the paper-costume gate: the artefact named specifically, and at least two numbered structural borrowings (composition, information order, interaction). Surface borrowings — color, texture, typeface — do not count toward the two, and a proof that lists only surface is a failed direction to redesign before building, not a form to fill in. The project checker requires both lines whenever selection ran; it cannot tell an old document from a new one, so a record written before this gate existed fails the check until the proof is added — that is the honest behavior, and adding the proof to an old record is a deliberate edit, never a silent rewrite by a refresh.
- The deviation table has one row per aspect that was actually considered, each decided Kept, Changed, or Rejected with a reason. When the selected style is brand-inspired, one row has the Aspect `Trademark` and says which of the brand's logo, name, typeface, signature colors, and recognizable layouts were left out; the project checker requires it, because a brand look that copies trade dress is a legal risk for the user, not only a taste question. When `Selected` is `none`, the table still records what was taken from the losing catalog directions, or a single row stating that nothing was borrowed and why.
- When selection was skipped for a Figma, FigCraft, or images design source, on an existing site whose user did not ask for a new visual direction, or because the brief turns the catalog off (`Catalog styles allowed / forbidden: off`, written only when the user asks for no catalog, and used by eval scenario 21), the section is the heading plus one line saying so (for example "Skipped: the design source is Figma", "Skipped: existing site, its identity is kept", or "Skipped: the brief turns the catalog off"); no shortlist is invented after the fact. The project checker accepts that line only when it says "skipped" and names the reason, and the catalog-off reason only when the brief says `off`. With the catalog off, the usual two passes set the direction, and the paper-costume gate's rendered test in `build-page` still applies.

Filled example, a payment-reconciliation SaaS brief (illustrative scores for the two losing directions):

```markdown
## Style direction
- Selected: `data-dense` + `dashboard-layout` (layout)
- Snapshot: 2026-12-12 (157 of 157 annotated)
- Specification source: index-only
- Shortlist:
  - `data-dense` — score 77 — dense tables and status color first, because reconciliation is scanning for mismatches
  - `corporate-clean` — score 61 — calm institutional surfaces, safer but slower to scan at volume
  - none — derived from the ledger itself — ruled lines and debit/credit columns as the visual system
- Ledger entry: `data-dense` used 2026-12-12
- Artefact proof: the reconciliation worksheet the operations team already works in, with its matched/unmatched columns
  - Structural borrowings: (1) the page is ordered as the worksheet is — unmatched items first, matched totals last — because that is the order the work is done in; (2) every amount row carries its match state inline, the way the worksheet marks a row before moving on, instead of hiding state in a detail view
- Costume test: The density, tabular numerals, and status-first color come from the reconciliation work itself, not from the style's name.

| Aspect | StyleKit | Project | Decision | Reason |
|---|---|---|---|---|
| Palette | Neutral grays, one accent | Brand navy kept, status colors reserved for match state | Changed | Brand wins; color must mean reconciliation state, not decoration |
| Typography | Compact grotesque | Project grotesque with tabular numerals | Changed | Amounts must align in columns |
| Density | High everywhere | High in tables, calmer in settings and empty states | Changed | Dashboards stay calm outside the data itself |
| Signature components | Dense data grid | Rebuilt with the project table component | Changed | Recipes are intent; the stack owns the mechanism |
```

## Catalog refresh

Refreshing the catalog is deliberate maintenance, never a runtime event. A refresh replaces only the 151 snapshot rows; the 6 web-creator extension rows and their annotations are not upstream data and survive a refresh untouched, unless a refreshed catalog adopts the same slug, in which case the extension entry is reviewed against the new catalog row instead of duplicated:

1. Fetch `all-styles.md` again from the official source; record the date and row count. Check that every row has the expected columns and a unique slug; a broken row stops the refresh, it is not repaired quietly.
2. Diff slugs against the old snapshot: new styles, removed styles, changed definitions. A removed style that was annotated is marked `removed` in the annotations, not deleted, so projects that used it stay auditable.
3. A new style enters the index unannotated. Gate G8 keeps it out of every selection until it is annotated; annotating it is separate work that may queue.
4. A changed definition for an annotated style triggers a review of its annotation. A definition change that shifts temperature or risk without review is exactly the drift this design prevents.
5. Update the headers of `index.md` and `annotations.yaml`: new snapshot date, style count, annotation coverage, and any count discrepancy still present in the source.
6. Running projects do not change: the snapshot and slug pinned in a project's `docs/design-system.md` stay in force until the user asks for a visual-direction revision. A catalog refresh never rewrites a project document.

Known data risks stay recorded in the index header: source counts that disagree between pages (133/148/149/151 observed on 2026-12-12), two definitions published in Chinese (`dopamine-design`, `linear-style`, annotated from their English specifications), and definitions that are marketing — they claim an impression, they do not measure. The annotations are the correction layer, so an annotation is never copied from a definition without judgement.

## Version notes

Written on 2026-12-12. Honest status: the selection rules are written and the shortlist script's gates and scoring are deterministic and tested, but **eval scenario 20 (diversity of directions) has not run, and the visual quality of catalog choices is unproven.** Paper tests of the pipeline on four briefs showed the gates behaving as designed and also showed literal motif-keyword scoring to be coarse: it compresses scores and can rank a structurally cheap style above a fitting one, which is why the agent assembles the shortlist from candidates instead of taking the top three, and why the no-catalog option may win. The first real build with this integration (2026-12-12) confirmed the gatekeeping half and failed the visual half: the gates held, `none` won on the record, and the rendered page was still judged a pasted-on paper costume, with no screenshot loop available to catch it. The paper-costume gate above is the response; it is written and mechanically checked, but it has not yet been shown to change a rendered result. Until scenario 20 and a screenshot-verified build say otherwise, treat a catalog direction as a candidate to be adapted and challenged, never as evidence that the result will look good.

Placed in the repository for v0.29.2 from a handoff written against v0.29.0. Two changes were made on the way: paths use `<plugin>/` like the other reference files, and the annotation `notes` sentences, written in Indonesian, were translated to English. Because motif keywords match the notes literally, the translation shifts some motif scores: on the four sample constraint files the top candidate stayed the same in each, other scores moved by up to 8 points, and in one file one of the twelve candidates was replaced by another.

v0.29.3 (2026-12-13), after the audit of v0.29.2: fetching `design.md` follows the contract's new `Network` line instead of the `Companions` line, so a fetch and an install are separate consents, and the table for it lives only in this file; `stylekit-shortlist.mjs --validate-data` checks the data alone and `check-plugin.mjs` runs it; `stack` and `depth` may be left out of the constraints because no gate or score reads them; the project checker rejects a layout slug in the visual position and a visual slug after `+`, warns when the selected slug is not in the shortlist, and requires a `Trademark` row for a brand-inspired selection. All of it is covered by the scripts' tests; scenario 20 still has not run.

v0.29.4 (2026-12-13): the brief can turn the catalog off (`Catalog styles allowed / forbidden: off`), recorded as a one-line skip that the project checker accepts only when the brief says so. It exists for the no-catalog arm of eval scenario 21, the blind comparison of no catalog, StyleKit, and Inspo references (`inspo.md`), and for a user who asks for no catalog.

v0.29.5 (2026-12-13), after the audit of v0.29.4 and the first eval of scenario 1: `stylekit-shortlist.mjs --check-shortlist` checks an assembled shortlist before a direction is chosen, with the diversity rule now shared with `check-project.mjs` (`scripts/lib/stylekit.mjs`); the checker's fix text no longer says to replace an entry once a direction was chosen, and it accepts a `- Shortlist not compliant:` line with a reason as a warning, so an honest record can pass without being rewritten. Covered by the scripts' tests; no eval has run on it.

v0.29.6 (2026-12-13), after the audit of v0.29.5: the visual order in "Precedence" moved to `precedence.md`, with only a pointer here, so this file, `inspo.md`, and `companions.md` no longer keep three copies of it.

v0.29.7 (2026-12-14), after the audit of v0.29.6 (issues #51, #56, #58): in a guided run the fetch is asked as one short question just before the first fetch of stage 4, at every depth, instead of at the stage 4 approval that `quick` and `standard` do not have; a `Network` line in a guided brief does not replace that yes. A `may install` entry for a StyleKit tool must name its source, version, license, hooks, and MCP servers, and still never allows a fetch. A fetched `design.md` is recorded on a `- Fetched:` line with its URL, date, sha256, and what allowed it, and `check-project.mjs` fails a fetch without that line or one the contract does not allow.
