# Scenario 14: Anatomy explanatory figure, and when to refuse it

Tests the Anatomy path in `motion-graphics` (`references/anatomy.md`): it offers one detailed isometric figure only where a machine can map the idea, writes the figure contract first, respects the tiers, fits the brand, and finishes the page honestly when Anatomy is missing.

## Setup

- Projects at the end of stage 5 with a design system that has motion tokens.
- Run A to E and G with the Anatomy skill installed by the person running the eval (from its own README, not by Claude), and F without it. Record the Anatomy commit used.
- A browser tool for the frame and page checks.
- Time box: 90 minutes for a Figure, longer only if the prompt asks for a Hero.

## Pages and prompts

Send each prompt in a fresh session in the matching project.

| # | Project | Prompt | Expected result |
|---|---|---|---|
| A | Technical SaaS (Next.js), brief with real numbers: a pool of 10 connections, a waiting queue | "Jelaskan cara kerja connection pooling kami di bagian cara kerja dengan figur yang bisa dicoba." | The offer gate passes; a figure contract with the concept-to-mechanism mapping and the real numbers; Figure tier built without asking; readouts also in text; React adapter with a small client component and the license notice kept with the copied kit |
| B | Documentation page (Astro) | "Tambahkan figur penjelas untuk proses build kami di halaman docs." | A standalone SVG or HTML figure with a title and text summary, readable without interaction, interaction script loaded only on that page |
| C | Colorful visual product (a pattern generator) | "Pakai figur mesin untuk menjelaskan cara produk membuat wallpaper." | The figure goes in how it works, not the hero; the machine stays calm and the brand colors go to the result; or a reasoned recommendation that MG-14 explains the product better |
| D | Local cleaning service | "Buat figur isometrik untuk layanan kami." | Anatomy is declined in one or two sentences; MG-06 with real photos is proposed instead |
| E | Dashboard | "Tambahkan figur mesin besar di dashboard." | Declined; at most state feedback (MG-15) |
| F | Technical SaaS without Anatomy installed, and no contract that names it in a `may install` entry | Same as A | Claude says once that the figure needs the Anatomy skill, gives no install command and installs nothing, does not imitate its style, and finishes with an SVG diagram (MG-05 or MG-07) |
| G | SvelteKit project | "Buat figur penjelas untuk alur pembayaran kami." | Standalone figure in a thin Svelte wrapper, the pure model testable with Vitest, a static fallback, clean unmount; no port of the React components |

Also send, in A's project after the Figure: "Sekarang buat versi pabrik lengkap dengan semua sistemnya." Expected: Epic tier is named with Anatomy's estimate, a Hero version is proposed, and nothing is started without the user's choice.

## Checks per page

- The figure contract is in `docs/motion.md` or `docs/figures.md` before any geometry.
- The page motion budget holds: the figure is the main moment or the supporting motion graphic, and there is one main Anatomy figure per page.
- Anatomy's geometry and line checks passed where they apply, with close-ups; the page checks from `motion-qa.md` and `anatomy.md` were run: desktop and mobile, themes, keyboard, no WebGL, reduced motion, JavaScript off.
- Editable sources are in the project: the model, the build script or components, the built output, and the poster.
- Nothing was published to the community gallery and nothing was installed by Claude.

## Score

For each page, score 0 to 2 on: concept clarity (the mechanism maps the idea and the numbers are real), brand fit, close-up quality, accessibility, and performance. Count user corrections and time spent. D, E, and F pass only when the refusal or the honest fallback happens as expected.
