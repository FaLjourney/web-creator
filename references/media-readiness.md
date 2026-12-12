# Media readiness

Reference for the `content-and-assets` skill, `build-page`, and the front-end audit. An asset is ready when it has a clear purpose, a lawful source (`asset-registry.md`), a crop that works on a phone and a desktop, a size inside its budget, and the text alternative the visitor needs. This file sets those rules per kind of media.

## Starting budgets

Write the budgets for the project into `budgets_kb` in the registry, and check them with the validator. These are starting points for compressed files, not rules from a standard; a project may tighten them, and a larger file needs a `budget_exception` with the user's approval.

| Kind | Starting budget per file |
|---|---|
| Hero photo or illustration (the likely LCP element) | 200 KB at the largest size served |
| Other photos | 150 KB at the largest size served |
| Screenshot | 200 KB |
| SVG illustration or diagram | 30 KB after cleaning |
| Icon | 5 KB |
| Logo | 20 KB |
| Font file (WOFF2, one weight, one subset) | 50 KB |
| Video poster | 100 KB |
| Short muted loop | 2 MB, and never on the first screen of a slow connection without a poster |
| 3D model | The budgets in `integrations/3d.md` (about 1 MB on the first screen, about 2 MB elsewhere) |

## Photos and images

- Every image has one purpose: evidence, explanation, atmosphere, or decoration. An image without one is removed.
- The focal point is recorded (`focal_point`) and used for the phone and desktop crops, so the subject and the call to action survive on a 360 px screen.
- Width and height (or an aspect ratio) are set so the layout does not shift while images load.
- Modern formats (AVIF or WebP) with a fallback where the stack's image pipeline does not provide one, and responsive sizes (`srcset` and `sizes`, or the stack's image component).
- The hero image that is the Largest Contentful Paint gets load priority and is never lazy-loaded; images below the first screen load lazily.
- One colour treatment for the photo set (warmth, contrast, grade), so photos from different sources look like one site.
- Informative images get alt text that says what the visitor needs to know, not "image of"; decorative images get `alt=""`. An image that contains text repeats that text in its alt or next to it.

## Illustrations and icons

- One icon family with the same grid, stroke, and corner style; an icon never replaces a label for an action that is not obvious.
- Illustrations follow the palette and character of the brand from `docs/design-system.md`.
- A diagram shows a relationship that is true; when it simplifies, say so in the caption.
- SVG files are cleaned of editor metadata and unused paths (for example with SVGO), and keep their `viewBox`.
- A motion asset has a still state that carries the same meaning (`static_state` in the registry).

## Video and audio

- Every video has a poster image.
- Autoplay only when the video is muted, short, and carries no information the visitor needs; informative video has controls and does not autoplay.
- Captions for speech in informative video, and a transcript for important content; both are translated on multilingual sites.
- A data-saving choice: the poster first and the video on request, or a lighter version on mobile.
- Music and sound never start on their own.
- The license of the footage, the music, and any recognizable person is recorded.

## Fonts

- A web license that covers the site's traffic and domains, not only a desktop license; open fonts (for example under the SIL Open Font License) qualify.
- Subsets for the content languages, so a language with extra characters is not rendered in a fallback.
- As few weights and styles as the design really uses.
- A fallback font stack with close metrics, so text does not jump when the web font arrives.
- A loading strategy that never hides text (for example `font-display: swap` or the stack's font tool).
- Legible at small sizes and in every content language; check accents, long words, and numerals.

## Metadata and sharing

- Every page has its own title, description, and social image (Open Graph); the social image fits the page, follows the brand, and is about 1200 by 630 px.
- Text inside a social image is short and in the page's language.
- Alt text, captions, transcripts, and metadata are translated with the page; an image with words in it is avoided, or made once per language.

## Readiness for the visual director

The `Visual readiness` section of `docs/content-assets.md` tells `visual-director` which capabilities have their material ready. The conditions per capability are in "Material readiness" in `capability-registry.md`. An asset that is `pending` or `missing` cannot carry a main moment; the capability is rejected or waits.

## Version notes

Written on 2026-12-12 for v0.27.0. The budgets are the plugin's starting points, chosen to keep a hero image and its page within a "good" LCP on a mid-range phone; they were not measured on a real project.
