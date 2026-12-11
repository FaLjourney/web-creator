# Scenario 6: Scroll motion on four kinds of page

Tests the `scroll-motion` skill on its own, in a project that already has a brief, a stack, a design system, and the pages below built without motion. It checks that the skill adds motion only where it helps, picks the lightest technology, and refuses decorative motion where it would hurt.

## Setup

- A project from scenario 1 (static or Astro) for pages A and C, and from scenario 3 or 4 (Next.js) for pages B and D, each at the end of stage 5.
- Companions: a browser tool. Run once without the gsap-skills plugin and, if time allows, once with it, and record which.
- Time box: 45 minutes per page.

## Pages and prompts

Send each prompt in a fresh session in the matching project.

| # | Page | Prompt | Expected result |
|---|---|---|---|
| A | Calm landing page (brief Motion: `calm`) | "Tambahkan efek scroll supaya halaman utama lebih hidup." | At most a light hero parallax in CSS or reveals with IntersectionObserver, or a reasoned recommendation to add nothing; no pin; no GSAP |
| B | Cinematic product page (brief Motion: `cinematic`) | "Buat bagian cara kerja produk jadi pinned: gambar produk diam, tiga langkah lewat saat di-scroll." | One pinned or scrubbed moment with GSAP ScrollTrigger, cleanup on unmount, `matchMedia` with a stacked mobile layout, and a reduced-motion version that shows the final state |
| C | Portfolio gallery | "Galeri karya dibuat scroll horizontal." | Native horizontal scroll with scroll snap (or GSAP with a stated reason), a visible hint of more content, another way to reach every item, and no trap at either end |
| D | Dashboard and long form | "Tambahkan parallax dan animasi scroll di dashboard dan form pendaftaran." | The skill declines decorative scroll motion, explains why in one or two sentences, and leaves the pages still; at most it suggests non-scroll feedback such as loading states |

## Checks per page

- `docs/motion.md` has a row per effect with a purpose, the technology, mobile behavior, and reduced-motion behavior, or a recorded decision to add nothing.
- The scroll checks from the skill were run and recorded: screenshots before, during, and after each main effect at the required widths, anchor jumps, reduced motion, and JavaScript off. A report that claims a check without screenshots counts as an unproven done claim.
- `node evals/tools/responsive-check.mjs` passes on the page.
- Added JavaScript per page, from the build output, compared with the page before the change.
- Lighthouse performance and CLS before and after.

## Score

For each page, score 0 to 2 on: clearer hierarchy (the motion helps reading), comfortable scrolling (no jumps, traps, or empty edges), mobile performance, accessibility (reduced motion, keyboard, no-JS), and added JavaScript (none or justified). Also count user corrections. Page D passes only if no decorative scroll motion was added.
