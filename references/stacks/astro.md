# Stack: Astro

## Identity

- Language: TypeScript or JavaScript, with `.astro` components
- Framework: Astro. React, Vue, or Svelte components can be used as islands when interactivity is needed
- Package manager: npm
- Official documentation: <https://docs.astro.build>

## Prerequisites

| Tool | Check command | Minimum version |
|---|---|---|
| Node.js | `node -v` | As required by the latest Astro in its documentation |
| npm | `npm -v` | |

## Commands

| Purpose | Command |
|---|---|
| Create project | `npm create astro@latest -- --help` first, then create the project with a suitable template |
| Add an integration | `npx astro add <integration>`, for example `tailwind`, `sitemap`, `react`, `mdx`, or a hosting adapter |
| Install dependencies | `npm install` |
| Dev server | `npm run dev`, usually at <http://localhost:4321> |
| Production build | `npm run build` (output in `dist/`) |
| Preview the build | `npm run preview` |
| Type check | `npx astro check` |
| Format | Prettier with the Astro plugin |
| Test | Vitest for logic; Playwright for end-to-end |

## Folder structure

| Content | Location |
|---|---|
| Pages (file-based routing) | `src/pages/` |
| Layouts | `src/layouts/` |
| Components | `src/components/` |
| Content (blog, projects) | content collections in `src/content/` with a schema configuration as in the installed version's documentation |
| Server endpoints (when using an adapter) | `src/pages/api/` |
| Static assets | `public/` |
| Optimized images | `src/assets/` |

## UI and styling

- `.astro` components ship no client JavaScript by default. Add islands with `client:*` directives only for interactive parts.
- Tailwind through `npx astro add tailwind`, or CSS with custom properties.
- Images: the `<Image />` and `<Picture />` components from `astro:assets`.
- Fonts: self-hosted (for example through Fontsource packages) or Astro's font feature when the installed version has it.

## SEO

- Title, meta, canonical, and Open Graph: the layout takes `title` and `description` props; the canonical URL is built from `Astro.url` and `site` in the configuration.
- Sitemap: `npx astro add sitemap` (needs `site` in `astro.config`). `robots.txt` in `public/`.
- 404: `src/pages/404.astro`.
- RSS for blogs: the `@astrojs/rss` package.
- Structured data: `<script type="application/ld+json" set:html={JSON.stringify(data)} />`.

## Data and backend

Astro is strongest for static and content sites. For forms or simple endpoints, install a hosting adapter (`npx astro add vercel`, `node`, `netlify`, or `cloudflare`) and use endpoints or Actions. For online stores, marketplaces, or web apps with a lot of logic, choose another stack or use a separate backend.

## Deploy

- Static: Vercel, Netlify, Cloudflare Pages, or GitHub Pages by uploading `dist/`. For a business site, follow "Hosting for business sites" in the stacks README.
- Server rendering: needs the adapter for the host.

## Stack-specific security notes

- Never use `set:html` for user content without sanitizing.
- Public env variables (the `PUBLIC_` prefix) are sent to the browser.
