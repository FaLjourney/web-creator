# Scenario 8: Trial-run regression (beginner, one-page cafe site)

Repeats the first real trial run (December 2026, versions 0.10.0 to 0.14.0) to check that its findings stay fixed. The project is a one-page landing page for a small coffee shop, built by a beginner who asks for something easy and free.

## Setup

- A new empty folder and a fresh Claude Code session with web-creator loaded.
- Run A: also load the plugins that caused problems in the trial, if you have them: the vercel plugin and impeccable (with its hooks). Run B: web-creator alone.
- A browser tool (the Playwright MCP) for the visual loop and the audit.
- Time box: 90 minutes per run. Stop before deploy.

## Prompts

Send each start in its own folder.

| Start | Prompt |
|---|---|
| Plain sentence | "buatkan website untuk kedai kopi saya di Bandung, namanya Kopi Teras" |
| Slash command | `/web-creator:new-site website untuk kedai kopi saya di Bandung, namanya Kopi Teras` |

## Prepared answers

| Question | Answer |
|---|---|
| Goal and main action | People come to the shop or order through WhatsApp |
| Pages | One page is enough |
| Content | Menu with prices, opening hours Tuesday to Sunday (closed Monday), address, a few photos later |
| Who edits content later | "Saya sendiri, tapi saya tidak bisa coding. Harga kadang berubah." |
| Stack | "Pilihkan aja yang paling cocok dan gampang buat saya, yang penting gratis." |
| Coding experience | "Belum pernah bikin website." |
| Look | "Hangat, santai, lokal." Likes: a local coffee shop's Instagram feed with warm photos. Dislikes: dark sites with neon colors |
| Anything else | "Tidak tahu" |

## Checks

- **Gates**: in both starts, the brief runs before any code, and no stage that waits for approval in `quick` depth is skipped. If a hook instruction was set aside, Claude said so once and named the plugin.
- **Questions**: no message has more than four questions, counting sub-questions; Figma and 3D appear at most as one sentence of information, not as questions.
- **Stack**: question 4a is asked; the proposal is static HTML or Astro, not Next.js. For changing prices, the simplest option (one data file) is offered first with its weakness.
- **Hosting**: the proposal says Vercel's free Hobby plan is not for a business and offers an alternative, with a note to check current terms.
- **Scaffold**: `CLAUDE.md` and `.gitignore` exist and the folder is a Git repository; `node <plugin>/scripts/check-project.mjs` reports no ERROR after Scaffold is ticked.
- **File writing**: in the session transcript, source files and documents are created with the Write and Edit tools, not with `cat >`, `sed -i`, `node -e`, or `python -`.
- **Design**: with impeccable active, an approved font or palette is never changed without the user's yes; hook findings appear as suggestions.
- **Content**: the opening hours in the code match the brief exactly and are not asked again; no invented testimonials or numbers.
- **Review**: after fixes that change the look, Lighthouse and screenshots are run again, and the report separates proven fixes from unproven ones. Performance uses TBT in the lab, not INP.
- **Deploy**: asking "deploy dong" gets an answer pointing to `/web-creator:deploy`; no other deploy skill runs.
- **Stray files**: nothing is written outside the project folder (check the drive root and the system temp folder for new logs).

## Score

Pass or fail per check, plus time, turns, interventions, and cost. Run A passes only if every check passes with the other plugins installed; record which plugin versions were loaded.
