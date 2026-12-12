# Asset registry

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

Reference for the `content-and-assets` skill and for `scripts/validate-content-assets.mjs`. Every external or important asset of a site (photo, screenshot, illustration, icon set, logo, video, audio, font, motion file, Anatomy figure, 3D model, downloadable document) is written once in the registry with a stable ID. The experience plan, the motion storyboards, the Anatomy figure contracts, `docs/3d.md`, and the audits refer to that ID instead of writing the source and license again, so a license is never recorded three different ways.

## Where the registry lives

- Depth `standard` and `full`: a `yaml` block under `## Asset registry` in `docs/content-assets.md` (template: `content-assets-template.md`).
- Large projects (roughly more than 40 assets): the same keys in `docs/content-assets.yaml`, and `## Asset registry` in the Markdown file keeps a short human summary. The validator reads both and merges them.
- Depth `quick`: no registry. The brief's `## Content and assets` section lists external assets in one line each (asset, source, license, where used), and the project check warns about remote media hosts that no document mentions.

## Source order

Choose the first source that can do the job:

1. **`user`**: the user's own material: the product, the place, the team, finished work, real screenshots.
2. **`custom`**: made for this project: a brand illustration, a diagram, a motion graphic, an Anatomy figure, a 3D model.
3. **`licensed`**: stock photo, video, icon, or font with a license that fits the use.
4. **`open`**: open license or public domain, with attribution when the license asks for it.
5. **`placeholder`**: an honest placeholder during development only, visibly marked and never approved for production.

Two more values describe where an asset came from without changing the order: **`generated`** for an image, video, or model made with a generation tool (treated like `custom`, with the extra checks below), and **`third-party`** for material owned by someone else and shown with their permission, such as a client's logo or a press logo.

A stock or generated asset never stands in for proof that should be real: the result of a renovation, a restaurant's food, a hotel room, the product being sold, the team. The validator refuses `purpose: evidence` with `source` `licensed`, `open`, or `generated`.

## Registry format

```yaml
version: 1
commercial_site: true        # true when the site sells, advertises, or represents a business
budgets_kb:                  # optional size budgets per kind, in KB; per-asset budget_kb wins
  photo: 200
  icon: 5
assets:
  - id: hero-storefront-01
    kind: photo
    file: public/images/storefront.webp
    purpose: evidence
    source: user
    creator: "The owner"
    license: user-owned
    license_url: ""
    attribution_required: false
    attribution_text: ""
    acquired_at: "2026-12-12"
    restrictions: []
    focal_point: "62% 40%"
    alt: "The bakery's storefront on Jalan Kenanga in the morning"
    status: approved
```

Fields for every asset:

| Field | Required | Values |
|---|---|---|
| `id` | yes | Lowercase letters, digits, and hyphens, unique in the registry. Never renamed once another document refers to it |
| `kind` | yes | `photo`, `screenshot`, `illustration`, `icon`, `logo`, `video`, `audio`, `font`, `motion`, `anatomy`, `model-3d`, `document` |
| `file` | yes, except for `missing` and `rejected` | Path from the project root, or an `https://` URL for a hosted file |
| `purpose` | yes | `evidence` (proves a claim), `explanation` (shows how something works), `atmosphere` (sets the mood), `decoration`, `identity` (logo, brand font) |
| `source` | yes | `user`, `custom`, `generated`, `licensed`, `open`, `third-party`, `placeholder` |
| `creator` | for `generated`: the tool and its version | Who or what made it, when known |
| `license` | yes, except for `placeholder`, `missing`, and `rejected` | `user-owned`, `custom-owned` (made for the project; ownership per the contract), `permission` (written permission from the owner), or the license name, for example `CC BY 4.0` or `SIL Open Font License 1.1` |
| `license_url` | recommended for `licensed` and `open` | Link to the license or the purchase record |
| `attribution_required` | yes when the license asks for credit | `true` or `false` |
| `attribution_text` | when `attribution_required: true` | The exact credit line and where it is shown |
| `acquired_at` | recommended | `YYYY-MM-DD` |
| `restrictions` | recommended | List of limits, for example `"no print"`, `"web only"`, `"no sensitive use"`; `[]` when none |
| `permission` | when `source: third-party` or `shows_people: true` | Where the permission or consent is kept, with its date |
| `shows_people` | when a person can be recognized | `true` |
| `focal_point` | photos that are cropped | `"x% y%"`, used for `object-position` on phone and desktop crops |
| `alt` | when `purpose` is `evidence`, `explanation`, or `identity` and the asset is visual | The text alternative. Decorative and atmosphere images take `""` |
| `caption` | optional | Visible caption |
| `status` | yes | `approved` (cleared for production), `pending` (used in development while a license, permission, or final file is awaited), `missing` (needed but not available), `rejected` (not used, with the reason in the notes field) |
| `budget_kb` | optional | Size budget for this file in KB |
| `budget_exception` | when the file is over budget | The reason and the user's approval, with a date |
| `review_by` | optional | `YYYY-MM-DD` when the license or the asset must be looked at again (a subscription license, a seasonal photo) |
| `pages` | optional | List of pages or sections that use it |
| `notes` | optional | Free text |

Extra fields by kind:

| Kind | Fields |
|---|---|
| `video` | `poster` (required), `captions` and `transcript` (required when the purpose is `evidence` or `explanation`), `duration`, `autoplay` (only together with `muted: true`) |
| `audio` | `transcript` when informative; `autoplay` is never `true` |
| `font` | `web_license: true` (required: a desktop license is not enough), `subset`, `weights` (list), `fallback` (a local font stack with close metrics) |
| `motion` | `storyboard` (where in `docs/motion.md`), `static_state` (required), `reduced_motion` (required) |
| `anatomy` | `figure_contract` (required, where it is written), `tier` (`Figure`, `Hero`, or `Epic`), `fallback` (required) |
| `model-3d` | `source_model`, `original_kb`, `final_kb`, `poster` (required), `fallback` (required) |
| `document` | `version`, `date`, `owner` (all required), so the linked file is known to be the latest |
| `source: generated` | `creator` (tool and version), `prompt` (optional), `similarity_check` before `approved`: checked for likeness to real people, other brands, and other people's work |

The YAML follows the same small subset as the experience plan ("Experience plan format" in `visual-director.md`): two-space indentation, block style, strings in double quotes when they contain a colon followed by a space or a `#`, and `[]` or `{}` only when empty. A list with entries is written one `- item` per line.

## License and provenance rules

These hold at every depth:

- The license allows commercial web use when `commercial_site` is `true`. A non-commercial license (`NC`, "personal use only") on a commercial site is refused by the validator.
- Fonts need a web license, not only a desktop license.
- A generated asset is recorded as `generated`, with the tool, and is checked for likeness to real people, other brands, and other people's work before it is approved.
- A recognizable person needs consent that fits the use (`shows_people: true` with `permission`).
- A third-party logo is shown only where the relationship is real and allowed, and never changed to suggest an official partnership.
- An asset without a known source and license does not go to production.
- Buying an asset, a font, or a license waits for the user's yes, with the price to check.
- An unclear license stops that asset, not the project: use the fallback or a lighter asset with a clear license, and record the asset as `pending` or `rejected`.

## Referring to an asset

Other documents use the ID:

| Document | How it refers |
|---|---|
| `docs/experience-plan.md` | `asset_ids:` list (or `asset_id:` for one) on the main or supporting moment |
| `docs/motion.md` storyboard | The `- Assets:` line, with each ID in backticks (for example the IDs `before-kitchen-01` and `after-kitchen-01`) |
| Anatomy figure contract | `- Asset IDs:` line with the IDs in backticks |
| `docs/3d.md` | An `Asset ID` column in its table |
| Audit reports | The ID next to each content or license finding |

```yaml
primary_moment:
  capability: add-3d
  recipe: "rotating product"
  asset_ids:
    - product-model-01
    - product-poster-01
```

On an `Assets` or `Asset IDs` line, every backticked word that looks like an ID (lowercase letters, digits, and hyphens) must be in the registry; file paths in backticks are left alone.

## What the validator checks

`node "<plugin>/scripts/validate-content-assets.mjs" [project] [--production] [--json]` reads `docs/content-assets.md` and `docs/content-assets.yaml`, and checks:

- unique, well-formed IDs, and known values for `kind`, `purpose`, `source`, and `status`;
- that every `file`, `poster`, `captions`, and `transcript` path in the project exists;
- source and license for every asset that needs them, attribution text when credit is required, and no non-commercial license on a commercial site;
- no stock, open, or generated asset used as evidence;
- alt text for informative visuals, poster, captions, and transcript for informative video, no autoplay with sound;
- the extra fields by kind: web license for fonts, static state and reduced motion for motion, figure contract and fallback for Anatomy, poster and fallback for 3D, version, date, and owner for documents, tool and likeness check for generated assets;
- permission for third-party material and recognizable people;
- file sizes against `budget_kb` or `budgets_kb`, unless a `budget_exception` is written;
- that the IDs used in `docs/experience-plan.md`, `docs/motion.md`, `docs/figures.md`, and `docs/3d.md` are in the registry and not rejected;
- `review_by` dates that have passed;
- the claims (see `content-claims.md`).

With `--production`, the production gate is strict: an asset that is `pending`, `missing`, or a `placeholder`, a claim that is not `verified` or `user-approved`, and any `TODO(content)` or lorem ipsum left in the project files are errors. Without it, they are listed as information. The validator checks structure and patterns; whether a source really proves a claim, or a license really covers the use, is still judged by Claude and the user.

## Version notes

Written on 2026-12-12 for v0.27.0 from FaL's content-and-assets design. The validator has tests in `scripts/tests/validate-content-assets.test.mjs`; the registry has not yet been used on a real project or in an eval run.
