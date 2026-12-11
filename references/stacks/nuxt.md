# Stack: Nuxt

Scaffold-tested on 2026-12-11 (see Version notes): create, install, build, static generate, type check, lint, and one component test ran and passed. Pages, forms, a database, and deploy were not part of the test.

## Identity

- Language: TypeScript, with Vue single-file components (`.vue`)
- Framework: Nuxt 4 (Vue 3, Nitro server, Vite)
- Package manager: npm
- Official documentation: <https://nuxt.com/docs>

## Prerequisites

| Tool | Check command | Minimum version |
|---|---|---|
| Node.js | `node -v` | As the installed Nuxt requires; tested with Node.js 22 |
| npm | `npm -v` | |

## Commands

| Purpose | Command |
|---|---|
| Create project | `npx create-nuxt@latest <folder> --template minimal --packageManager npm --no-gitInit` (run `--help` first). `git init` follows in the scaffold skill |
| Add a module | `npx nuxt module add <name>`. It looks the module up on `api.nuxt.com`; where that host is blocked, install the package with npm and add it to `modules` in `nuxt.config.ts` by hand |
| Install dependencies | `npm install` (runs `nuxt prepare` afterwards) |
| Dev server | `npm run dev`, usually at <http://localhost:3000> |
| Production build (server) | `npm run build` (output in `.output/`) |
| Static build | `npm run generate` (output in `.output/public/`) |
| Preview the build | `npm run preview` |
| Lint | `npx eslint .` after setting up `@nuxt/eslint` (below) |
| Type check | `npx nuxt typecheck` (needs `vue-tsc` and `typescript` as dev dependencies) |
| Test | `npx vitest run` after setting up `@nuxt/test-utils` (below) |

The minimal template has no lint or test setup. Add them right after creating the project:

- **ESLint**: `npm i -D @nuxt/eslint eslint`, add `modules: ['@nuxt/eslint']` to `nuxt.config.ts`, and create `eslint.config.mjs` with `import withNuxt from './.nuxt/eslint.config.mjs'` and `export default withNuxt()`. Run `npx nuxt prepare` once so the generated config exists.
- **Tests**: `npm i -D @nuxt/test-utils vitest @vue/test-utils happy-dom`, and a `vitest.config.ts` that exports `defineVitestConfig({ test: { environment: 'nuxt' } })` from `@nuxt/test-utils/config`. Component tests mount with `mountSuspended` from `@nuxt/test-utils/runtime`.
- Add `"lint": "eslint ."`, `"typecheck": "nuxt typecheck"`, and `"test": "vitest run"` to the `scripts` in `package.json`, so `docs/stack.md` can name `npm run` commands.

## Folder structure

| Content | Location |
|---|---|
| App entry | `app/app.vue` |
| Pages (file-based routing, once the folder exists) | `app/pages/` |
| Layouts | `app/layouts/` |
| Components (auto-imported) | `app/components/` |
| Composables | `app/composables/` |
| Server routes and API | `server/api/`, `server/routes/` |
| Static assets | `public/` |
| Configuration | `nuxt.config.ts`, `.env` |
| Tests | `test/` |

## UI and styling

- Vue 3 Composition API with `<script setup lang="ts">`.
- Tailwind CSS through its Nuxt module, or plain CSS with custom properties.
- Images: the `@nuxt/image` module.
- Fonts: the `@nuxt/fonts` module, or self-hosted files.

## SEO

- Title, meta, canonical, and Open Graph per page with `useSeoMeta()` and `useHead()`.
- Static pages: `npm run generate` prerenders the routes it can find; dynamic routes need `nitro.prerender.routes` or links to them.
- `robots.txt` in `public/` (the template has one); a sitemap through a sitemap module or a server route.
- 404 and errors: `app/error.vue`.

## Data and backend

- Server routes in `server/api/` run on Nitro; fetch data in pages with `useFetch()` or `useAsyncData()` so it is loaded on the server.
- Database and auth: Supabase through its Nuxt module or JavaScript client, or another ORM on the Nitro server.
- Validation on the server with a schema library (for example Zod) inside each route handler.
- Configuration: `runtimeConfig` in `nuxt.config.ts`. Keys at the top level stay on the server; only `runtimeConfig.public` reaches the browser. Environment variables override them as `NUXT_<KEY>` and `NUXT_PUBLIC_<KEY>`.

## Deploy

- Server rendering: Nitro builds for many hosts (Node.js, Vercel, Netlify, Cloudflare) through presets, usually detected on the host.
- Fully static: `npm run generate` and upload `.output/public/` to any static host.
- For a business site, follow "Hosting for business sites" in the stacks README.

## Stack-specific security notes

- `v-html` renders raw HTML; never use it with user content without sanitizing.
- Secrets never go under `runtimeConfig.public`.
- Server routes need the same role and ownership checks as any endpoint.

## Version notes

Last verified: 2026-12-11, in a clean folder with Node.js 22.

- `create-nuxt` 4.1.1 with the minimal template installed `nuxt` 4.7.1, `vue` 3.5.47, `nitropack` 2.14.0, `vite` 8.4.2.
- Passed: `npm run build`, `npm run generate` (wrote `.output/public/index.html`, `200.html`, `404.html`), `npx nuxt typecheck` with `vue-tsc` 3.4.1 and `typescript` 6.0.3, `npx eslint .` with `@nuxt/eslint` 1.17.0 and `eslint` 10.16.0 set up by hand, and `npx vitest run` (1 component test) with `@nuxt/test-utils` 4.5.0 and `vitest` 5.1.2.
- `npx nuxt module add eslint` could not reach `api.nuxt.com` in the test environment and stopped at a prompt; the manual setup above is what was tested.
