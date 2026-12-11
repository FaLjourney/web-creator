# Stack: Static HTML, CSS, and JavaScript

## Identity

- Language: HTML, CSS, JavaScript without a framework
- Build step: none (optionally the Tailwind CLI)
- Reference documentation: <https://developer.mozilla.org>

Suits 1 to 5 pages. Beyond that, headers and footers duplicated in every file become hard to maintain; suggest Astro.

## Prerequisites

A browser and a text editor. Node.js or Python only for a local server and check tools.

## Commands

| Purpose | Command |
|---|---|
| Create project | Create the folder structure below by hand |
| Dev server | `npx serve .` or `python -m http.server 8000` |
| Production build | None; the project folder is the final output |
| Format | `npx prettier --write .` |
| HTML validation | `npx html-validate "**/*.html"` |
| Test | Manual check in the browser; Playwright optional |

## Folder structure

| Content | Location |
|---|---|
| Pages | `index.html`, `about.html`, and so on at the root |
| CSS | `css/style.css` (tokens on `:root` as custom properties) |
| JavaScript | `js/main.js`, loaded with `defer` |
| Images | `img/` |
| SEO | `robots.txt`, `sitemap.xml`, `404.html` at the root |

## UI and styling

- Color, typography, and spacing tokens as CSS custom properties on `:root`.
- "Components" are consistent HTML patterns. Document the patterns in `docs/design-system.md` and copy them exactly on every page.
- Images: provide several sizes with `srcset` and `sizes`, WebP or AVIF formats, `loading="lazy"` except for the hero image, and `width` and `height`.
- Fonts: self-hosted with `font-display: swap` and a preload for the main font.

## SEO

- Title, meta description, canonical, and Open Graph written by hand in the `<head>` of every page.
- `sitemap.xml` written by hand and updated whenever a page is added.
- `404.html` is supported by most static hosts.
- Structured data with `<script type="application/ld+json">`.

## Data and backend

None. Forms are sent to a third-party form service (only with the user's approval), to a separate backend, or replaced with a WhatsApp or email link.

## Deploy

Netlify, Cloudflare Pages, Vercel, or GitHub Pages by uploading the project folder. For a business site, follow "Hosting for business sites" in the stacks README: Vercel's free Hobby plan and GitHub Pages are not for commercial use.

## Stack-specific security notes

- Never put secret API keys in JavaScript; everything in static files can be read by anyone.
- External links with `target="_blank"` get `rel="noopener noreferrer"`.
