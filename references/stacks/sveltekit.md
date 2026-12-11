# Stack: SvelteKit

Scaffold-tested on 2026-12-11 (see Version notes): create, install, build, type check, lint, unit test, and a static build all ran and passed. Pages, forms, a database, and deploy were not part of the test.

## Identity

- Language: TypeScript (or JavaScript with JSDoc), with `.svelte` components (Svelte 5 runes)
- Framework: SvelteKit 3 on Vite
- Package manager: npm
- Official documentation: <https://svelte.dev/docs/kit>

## Prerequisites

| Tool | Check command | Minimum version |
|---|---|---|
| Node.js | `node -v` | As the installed SvelteKit requires; tested with Node.js 22 |
| npm | `npm -v` | |

## Commands

| Purpose | Command |
|---|---|
| Create project | `npx sv@latest create <folder> --template minimal --types ts --add prettier eslint vitest="usages:unit" tailwindcss="plugins:none" --install npm` (run `npx sv@latest create --help` first; add-on names and options change) |
| Add a feature later | `npx sv add <add-on>`, for example `playwright`, `sveltekit-adapter`, `drizzle`, `better-auth`, `mdsvex`, `paraglide` |
| Install dependencies | `npm install` |
| Dev server | `npm run dev`, usually at <http://localhost:5173> |
| Production build | `npm run build` |
| Preview the build | `npm run preview` |
| Lint and format check | `npm run lint` (Prettier check, then ESLint) |
| Format | `npm run format` |
| Type check | `npm run check` (`svelte-kit sync` and `svelte-check`) |
| Test | `npm run test` (Vitest, single run) |
| Database migrations | Depends on the ORM chosen, for example Drizzle Kit through the `drizzle` add-on |

## Folder structure

| Content | Location |
|---|---|
| Pages (file-based routing) | `src/routes/` with `+page.svelte`, data loading in `+page.ts` or `+page.server.ts` |
| Layouts | `src/routes/+layout.svelte` (the scaffold imports `layout.css` there) |
| Components and shared code | `src/lib/`, imported as `#lib/...` |
| Server logic | `+page.server.ts` (load and form actions), `+server.ts` (endpoints), `src/hooks.server.ts` |
| Static assets | `static/` |
| Configuration | `vite.config.ts` (SvelteKit options are passed to the `sveltekit()` plugin there), `.env` |
| Tests | Next to the code as `*.spec.ts` or `*.test.ts`; component tests (`*.svelte.test.ts`) need the `vitest` add-on with its `component` usage |

## UI and styling

- Svelte 5 runes (`$state`, `$props`, `$derived`); the scaffold forces runes mode for project files.
- Tailwind CSS 4 through the `tailwindcss` add-on (`@tailwindcss/vite`), or plain CSS with custom properties.
- Images: the `enhanced-img` add-on, or sized images in `static/`.
- Fonts: self-hosted (for example Fontsource packages).

## SEO

- Title, meta, canonical, and Open Graph per page in `<svelte:head>`; a small shared component keeps them consistent.
- Static pages: `export const prerender = true` in `+layout.ts` (whole site) or in a page's `+page.ts`.
- `sitemap.xml`: a prerendered endpoint at `src/routes/sitemap.xml/+server.ts`; `robots.txt` in `static/` (the scaffold already has one).
- 404 and errors: `src/routes/+error.svelte`.
- Structured data: a `<script type="application/ld+json">` in `<svelte:head>` built with `JSON.stringify`.

## Data and backend

- Load data on the server in `+page.server.ts`; mutations through form actions, which also work without JavaScript.
- Database and auth: the `drizzle` and `better-auth` add-ons, or Supabase through its JavaScript client with server-side session handling in `hooks.server.ts`.
- Validation on the server with a schema library (for example Zod or Valibot) inside the action.
- Environment variables: `$env/static/private` and `$env/dynamic/private` stay on the server; only variables with the `PUBLIC_` prefix may be imported in browser code.

## Testing

- Unit: Vitest, set up by the `vitest` add-on in `vite.config.ts`.
- End to end: `npx sv add playwright`.

## Deploy

- Choose the adapter in `vite.config.ts`: `adapter-auto` detects some hosts; set a specific one with `npx sv add sveltekit-adapter` (static, node, vercel, cloudflare, netlify).
- A fully static site: `@sveltejs/adapter-static` plus `export const prerender = true`; the build writes `build/`, which any static host serves.
- For a business site, follow "Hosting for business sites" in the stacks README.

## Stack-specific security notes

- `{@html ...}` renders raw HTML; never use it with user content without sanitizing.
- Never import `$env/*/private` into code that runs in the browser; SvelteKit refuses it at build time, so treat that error as a real leak, not a nuisance.
- Form actions need the same role and ownership checks as any endpoint; hiding a button is not a check.

## Version notes

Last verified: 2026-12-11, in a clean folder with Node.js 22.

- `sv` 1.9.0 created the project with the command above. Installed: `@sveltejs/kit` 3.5.2, `svelte` 5.60.2, `vite` 8.4.2, `vitest` 5.1.2, `tailwindcss` 4.3.5, `@sveltejs/adapter-auto` 8.0.1.
- Passed: `npm run build`, `npm run check` (0 errors), `npm run lint`, `npx vitest run` (1 test). With `@sveltejs/adapter-static` 4.0.1 and `prerender = true`, `npm run build` wrote `build/index.html`.
- SvelteKit 3 no longer reads `svelte.config.js` (options go to `sveltekit()` in `vite.config.ts`) and no longer generates `$lib`: the scaffold declares `#lib` in the `imports` field of `package.json`, and imports need file extensions. Older tutorials and model memory use `svelte.config.js` and `$lib`; follow the installed version (migration guide: "Migrating to SvelteKit v3" in the SvelteKit docs).
- `adapter-auto` printed "Could not detect a supported production environment" in a plain build; that is expected outside a host and goes away once a specific adapter is set.
