# Content and assets

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

Reference for the `content-and-assets` skill. It is the layer of truth and readiness under the visual work: the visual director, the design system, motion graphics, 3D, `build-page`, the audits, and `deploy` all take their copy, facts, and assets from what this skill prepared. The claim rules are in `content-claims.md`, the registry in `asset-registry.md`, the media rules in `media-readiness.md`, and the project document template in `content-assets-template.md`.

## Roles and boundaries

| Skill | Keeps doing | Takes from content-and-assets |
|---|---|---|
| `site-brief` | Profile, goal, audience, sitemap, stack, first material | Hands over raw facts and the first assets |
| `architecture` | Data model, API, integrations, build plan | The content model and editorial fields |
| `visual-director` | One main moment, supporting moments, rejections, budgets | Only capabilities whose material is ready or can be made lawfully |
| `design-system` | Tokens, backgrounds, components, type | The voice, the licensed fonts, and the style of the assets |
| `build-page` | Layout, components, responsive behaviour, page metadata | The content pack and asset IDs; it never invents copy or assets |
| `motion-graphics`, `scroll-motion`, `add-3d` | Storyboards, scroll effects, models | Approved claims and registered assets |
| `existing-site` | Survey of the code and the path forward | An inventory of the old content and assets |
| `audit-frontend` | The front-end report | Checks the site against the content pack and the registry |
| `deploy` | Preview and production | Refuses production when the content gate fails |
| `operate` | Scheduled checks after launch | Reviews facts and licenses that expire |

This skill does not replace the CMS reference (`integrations/cms.md` decides the tool), the visual director (it decides the moments), motion graphics (it builds them), or the front-end audit (it reports on the finished site).

## Place in the workflow

It runs at the start of stage 4 of `new-site`, after the scaffold and before `visual-director` and `design-system`, and adds no approval of its own: the content pack is shown together with the experience plan and the design system plan. The reasons for that order:

- The visual director needs the real assets to judge 3D, Anatomy, motion, video, or product photos.
- The design system needs the real headline lengths, languages, fonts, and asset style.
- The first page is judged with real copy and real photos, not random ones.

A project that only changes copy or assets can call the skill on its own, without the rest of the workflow.

## Depth

| Depth | What it writes | What still holds |
|---|---|---|
| `quick` | No `docs/content-assets.md`. Under `## Content and assets` in the brief: what is available, what is still needed, the important claims with their source, and one line per external asset (asset, source, license, where used) | `TODO(content)` for every draft; the claim rules; the production gate |
| `standard` | `docs/content-assets.md` with the registry; the content pack for the home page (and each page with its own message); copy and metadata checked in the real layout; `docs/content-guide.md` when a CMS or a data file is edited by someone else | Everything in `quick` |
| `full` | Everything in `standard`, plus `approved_by` on risky claims, recorded permission for testimonials, logos, faces, and third-party work, a check of paid font and asset licenses, the content model with the editorial approval flow, review dates for facts and licenses in `docs/operations.md`, and a content check per language (including right to left) when there are several | Everything in `standard` |

Quick means fewer documents, not looser truth.

## Inputs

Read, when they exist: `docs/site-brief.md` (profile, goal, audience, sitemap, features, Content and assets, Visual direction, Design source, 3D elements), `docs/stack.md` (where assets live, the image pipeline, the CMS, the host), `docs/architecture.md` (data model, integrations), `docs/design-system.md` and `docs/experience-plan.md` on later passes, `docs/motion.md` and `docs/3d.md` for planned assets, the files the user provided, the old website, catalogues and documents the user owns, the content languages (`i18n.md`), and any license limits, asset budget, or brand policy.

Facts that are not available are not made up. Each gap becomes a `missing` claim or asset, or a `TODO(content)` in the code, with who will provide it and what it blocks.

## The content pack

The first output: enough real material to build and judge the first page.

1. One main promise.
2. Supporting proof that is `verified` or `user-approved`.
3. How it works, in steps the visitor recognizes.
4. The main objection and the answer to it.
5. One main call to action.
6. The hero headline and subheadline.
7. The copy of each home page section.
8. An FAQ that answers real questions buyers or users ask.
9. SEO and social metadata (title, description, social image).
10. The hero asset and the supporting assets, by registry ID.
11. Alt text and captions for the informative assets.
12. The list of material still missing.

Copy is written for the real layout: a headline that does not fit on a 360 px screen, a call to action that wraps to three lines, or a paragraph that buries the proof is a content problem, fixed in the content pack, not with smaller type.

## Voice and copy

`docs/content-assets.md` records under `## Voice`:

- the level of formality;
- words to use and words to avoid;
- how the visitor and the product are named;
- the style of numbers, currency, dates, and units for each content language;
- the length limits for headlines, summaries, and calls to action;
- one right and one wrong example sentence;
- terms that are never translated;
- the language and locale of each page.

Copy that this skill writes or checks: headline, subheadline, and call to action; features written as outcomes; how it works; prices and terms; testimonials and case studies; FAQ; empty, error, and success states; SEO and social metadata; alt text, captions, and transcripts. Buttons say what happens, and one action keeps the same name throughout a flow (the copy rules in `build-page` apply).

## Visual readiness

Under `## Visual readiness`, one row per capability the visual director might choose, with the asset IDs that would carry it and whether its material is ready, using "Material readiness" in `capability-registry.md`. The visual director still chooses one main moment. This skill vetoes a choice when:

- the asset does not exist;
- its license is unclear;
- the asset implies a false claim;
- the copy it needs is not verified;
- there is no accessible or lightweight fallback for it.

A veto is written with its reason; the visual director records it under `rejected` in the experience plan. Motion graphics and scroll motion never change the product's promise because a storyboard looks better that way.

## Content model and CMS

Content that changes often is not buried in components. For each content type, the skill records:

- the fields the owner may edit, and the fields locked for the design;
- length limits for headlines, summaries, and calls to action;
- required images with their aspect ratio, focal point, and alt text;
- draft and published states, and the date of the last update;
- who edits and who approves;
- languages and how translations are kept in step;
- archiving, and the redirect when a URL changes.

`integrations/cms.md` still chooses the tool. This skill decides the content, the editorial limits, and when it is ready to publish, and writes `docs/content-guide.md` with the CMS handover so an editor can change content without breaking the layout.

## Multilingual content

Following `i18n.md`:

- Translate the meaning, not word for word.
- Product names, technical terms, and calls to action stay consistent across languages.
- Numbers, currency, dates, addresses, and phone numbers follow each locale.
- Images with words in them are avoided, or made once per language.
- Alt text, captions, transcripts, and metadata are translated too.
- A language that is not complete is not published as a random mix.
- Right-to-left layouts are checked with real content, not short placeholders.

## Placeholders and the production gate

A development placeholder:

- looks like a placeholder, never like a fact;
- carries `TODO(content)` in the code, or `status: missing` in the document;
- says which fact or asset is needed and who provides it;
- does not go to production without the user's explicit decision, recorded in `docs/decisions.md` as a line `- Accepted placeholders: <IDs>`. The validator reads that line: with `--production`, an accepted `missing` or placeholder item, and a `TODO(content)` marker that names its ID, become warnings. Drafts, unclear licenses, and lorem ipsum cannot be accepted this way.

The review stage runs the validator without `--production` (pass: exit code 0) and lists what `--production` adds as "still blocks production"; placeholders never block a preview. Before production (`deploy production`), check:

- no lorem ipsum;
- no invented testimonial, number, logo, or guarantee;
- no asset without a license and provenance;
- no stock photo that implies false proof;
- prices, contact details, hours, and service area are still correct;
- metadata and the social image fit each page;
- alt text, captions, and transcripts are complete;
- linked documents are the latest version;
- the experience plan, motion storyboards, and 3D elements use approved assets.

`node "<plugin>/scripts/validate-content-assets.mjs" --production` checks the structure and patterns of this list. Whether a claim is true is still judged from its source by Claude and the user.

There is no override for invented claims, missing licenses, missing permission, or stock used as proof. Only a visible placeholder or a `missing` item may go live, and only after the user decides it explicitly.

## Guided and keep-going

In guided mode the user approves the main promise and the voice, the claims and proof shown, the direction for photos and illustrations, any paid or specially licensed asset, and what will stay missing.

When the user has said to keep going, or the brief's execution contract is autonomous (`autonomous-preview` or `autonomous-production`, see `autonomous-execution.md`), Claude may choose copy and assets inside the brief, but stops and asks for the following. They are the content and asset part of the unified stop conditions (`unverified`, `license`, `cost`, `promise`); a contract may add stricter ones, never looser ones:

- a claim that needs a new fact;
- a testimonial, logo, price, or guarantee that is not verified;
- buying an asset or a font;
- using a person's face or someone else's work;
- an unclear license;
- a change to what the product promises;
- publishing legal content.

When a fact is not available, Claude writes narrower copy that is true instead of filling the gap. This skill never allows a production deploy; the rules of `deploy` stay as they are.

## Project documents

- `docs/content-assets.md` (depth `standard` and `full`), from `content-assets-template.md`, with the headings `Facts and claims`, `Voice`, `Page content plan`, `Asset registry`, `Visual readiness`, `Missing content`, and `Production readiness` in English.
- `docs/content-assets.yaml` for a large registry; the Markdown file keeps the summary.
- `docs/content-guide.md`: the one-page guide for the person who edits content (`integrations/cms.md`, Handover).

## Examples

| Site | Facts | Proof | Visual director | Refused | Placeholder |
|---|---|---|---|---|---|
| Local service | Area, services, starting prices, hours, contact | Real photos of finished work, testimonials with permission | A before and after only when both photos are of the same job | Stock kitchen photos as the company's work | Package prices not yet approved |
| SaaS | Features available now, plan limits, security, integrations | Real product screenshots, customer logos with permission | Anatomy or a diagram only when the mechanism is really abstract | A made-up dashboard and invented user counts | A case study waiting for permission |
| Online store | Names, variants, stock, prices, shipping, returns | Accurate product photos from consistent angles | 3D only when the model is the product being sold | Stock photos of a different product | Dimensions and materials not yet measured |
| Visual generator | Patterns, devices, export formats, and the free limits that really exist | Real output from the generator, not mock-ups of future features | The product's own motion as the main moment | Formats or devices not yet supported | A gallery not yet made with the generator |

## Version notes

Written on 2026-12-12 for v0.27.0 from FaL's content-and-assets design (baseline v0.26.0). Not yet run in an eval scenario or on a real project.
