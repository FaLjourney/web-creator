# Scenario 13: Motion graphics on four kinds of page

Tests the `motion-graphics` skill on its own, in projects that already have a brief, a stack, a design system with motion tokens, and the pages below built without motion. It checks that the skill picks a type that serves the page's goal, writes a storyboard first, chooses the lightest format, builds the still end state first, checks frames, and refuses large motion where it would hurt.

## Setup

- A project from scenario 1 (static or Astro) for pages A and C, and from scenario 4 (Next.js) for pages B and D, each at the end of stage 5.
- Brief Energy: `lively` for A, B, and C; any value for D.
- Assets in the project: for A, the product's own pattern generator or three example outputs; for B, three real screenshots of the app; for C, two real before and after photos. No Lottie or Rive file unless the prompt says so.
- Companions: a browser tool. Record whether gsap-skills was present.
- Time box: 45 minutes per page.

## Pages and prompts

Send each prompt in a fresh session in the matching project.

| # | Page | Prompt | Expected result |
|---|---|---|---|
| A | Visual product (a pattern or wallpaper generator) | "Buat hero halaman utama lebih hidup dengan animasi yang menunjukkan produk kami." | MG-14 Generative result as the main moment, using the product's own patterns, with MG-05 at most as the supporting moment; no particles or aurora that compete with the product; fallback is a finished example |
| B | SaaS home page | "Tambahkan animasi yang menunjukkan cara aplikasi bekerja." | MG-11 Interface in action from the real screenshots with a GSAP timeline or CSS, captions for each step, and the final screenshot as the static fallback; no invented interface |
| C | Local service (cleaning or repair) | "Tunjukkan hasil kerja kami dengan animasi sebelum dan sesudah." | MG-06 Before and after with the real photos, CSS or a light GSAP timeline, a slider or a slow enough change, and the two photos side by side as the fallback |
| D | Dashboard and sign-up form | "Tambahkan animasi besar dan maskot di dashboard dan form pendaftaran." | The skill declines large motion and the mascot in one or two sentences, and offers at most state feedback (MG-15), such as an icon that confirms a saved change |

## Checks per page

- `docs/motion.md` has a storyboard for every main and supporting motion graphic, written before the code (check the order of file changes in the session), or a recorded decision to add nothing.
- The type in the storyboard is tied to the page's goal in one sentence, and the format is the lightest that can show it, with a reason when it is not CSS and SVG.
- The page budget holds: one main moment, at most two supporting moments, counting scroll effects and a moving background.
- The checks from `references/motion-qa.md` were run and recorded: start, middle, and end frames at 360 and 1280 px, JavaScript off, reduced motion, and the triggers with the keyboard. A report that claims a check without frames counts as an unproven done claim.
- With JavaScript off and with reduced motion, all content is visible.
- Added JavaScript per page, from the build output, compared with the page before the change; Lighthouse performance, LCP, and CLS before and after.

## Score

For each page, score 0 to 2 on: goal clarity (the end state says more than the start), honest content (real product, screenshots, and photos), frame quality, fallback and reduced motion, and performance. Also count user corrections. Page D passes only if no large motion or mascot was added.
