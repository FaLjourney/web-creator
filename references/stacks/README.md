# Stack guides

web-creator is not tied to one language or framework. The plugin's user chooses the stack during the brief; recommendations are used only when the user has no preference. The choice is saved as the **stack contract** in the project's `docs/stack.md`: commands (dev, build, lint, test, migrations), file locations, how SEO works, how the backend works, and how to deploy. Every skill takes this information from `docs/stack.md`, never from assumptions.

## Stack layers asked about during the brief

| Layer | Recommendation | Popular alternatives |
|---|---|---|
| Web framework (interface) | Next.js (React, TypeScript) | Astro, Nuxt (Vue), SvelteKit (Svelte), Laravel (Blade, Livewire, or Inertia), Django (templates), static HTML |
| Server logic | Next.js (Server Actions and route handlers) | Laravel (PHP), Django or FastAPI (Python), NestJS or Express (Node.js), Rust (Axum), Go |
| Database | Supabase (PostgreSQL) | Other PostgreSQL, MySQL, SQLite for prototypes |
| Sign-in | Supabase Auth | Auth.js or Better Auth, Laravel or Django built-in auth, a managed auth service |
| File storage | Supabase Storage | S3, Cloudflare R2, Vercel Blob |
| Payments | Xendit (Indonesia), Stripe (international) | Midtrans, DOKU, PayPal |
| Hosting | Vercel + Supabase (a paid Vercel plan for business sites, see below) | Netlify, Cloudflare, Laravel Cloud, Render, Railway, Fly.io, VPS |

For profiles without a backend (landing page, portfolio, simple company profile), the database, sign-in, and payment layers do not need to be asked about.

## Sites without a backend

A site needs a backend when visitors sign in, the site takes payments, or the site itself stores data that visitors send. Without any of these, pick the lightest stack that fits, because every extra layer is something a beginner has to host, update, and pay for.

| Situation | Recommendation | Why |
|---|---|---|
| About 3 pages or fewer, content changes rarely, the owner does not code | Static HTML (`static-html.md`) | Nothing to build or update; any static host serves it for free |
| More pages, or regular content such as a blog, news, or many portfolio items | Astro (`astro.md`) with Markdown content | Pages are generated from content files; still static output |
| Content edited often by people who do not code | Astro with a headless CMS, or the user's preferred CMS | Editors get a form instead of files |
| Sign-in, a dashboard, or other app features are already planned under "Later" in the brief, or the user already works with React | Next.js (`nextjs.md`) | Avoids a rewrite when the app part arrives |

Contact forms do not need a backend: use a `mailto:` or WhatsApp link, or a form service, and record the service in the brief. If messages must be stored by the site itself, the site has a backend and the depth becomes `full`.

## Hosting for business sites

Free hosting plans have usage terms, and some exclude business use. Checked on 2026-12-11:

- **Vercel Hobby** (free): the Vercel Terms of Service, section 4, allow the Hobby plan "only" for "personal or non-commercial use". A shop, a cafe, a company, or any site that earns money needs Vercel Pro (paid) or another host.
- **GitHub Pages**: GitHub's usage limits say it is not intended or allowed as free hosting for an online business, an e-commerce site, or a site primarily directed at commercial transactions or SaaS. A promotional page for a business is a gray area; suggest another host.
- **Cloudflare Pages** and **Netlify** free plans: the Cloudflare Pages limits page states no commercial-use restriction, and Netlify support answered in 2021 that the free plan may be used for commercial projects. Terms change, so ask the user to read the host's current terms before relying on a free plan.

When the brief describes a business, write the hosting choice with its plan and this reason in `docs/stack.md`, and tell the user in one sentence. A personal portfolio or hobby site may use any free plan.

## Available guides

| Stack | File | Suits |
|---|---|---|
| Next.js + Supabase | `nextjs-supabase.md` | Every profile. **Default recommendation** |
| Next.js without Supabase | `nextjs.md` | Sites without a backend that will soon need app features, or Next.js with another database and auth |
| Laravel (PHP) | `laravel.md` | Online stores, marketplaces, web apps, sites with an admin panel |
| Django (Python) | `django.md` | Web apps, marketplaces, data-heavy sites |
| Astro | `astro.md` | Landing pages, company profiles, portfolios, blogs. **Default for content sites without a backend** |
| SvelteKit | `sveltekit.md` | Users who prefer Svelte: content sites (static with adapter-static) and apps with form actions. Scaffold-tested |
| Nuxt | `nuxt.md` | Users who prefer Vue: content sites (`nuxt generate`) and apps with server routes. Scaffold-tested |
| Static HTML, CSS, JS | `static-html.md` | Small landing pages and portfolios. **Default for 3 pages or fewer without a backend** |
| Rust service | `rust-service.md` | An extra service for heavy computation, not the whole website |

Cross-stack integrations in `../integrations/`: `payments.md` with `reconciliation.md` for matching payments against the provider's records, `shipping.md`, `maps.md`, `file-storage.md`, `email.md`, `analytics.md`, `cms.md`, `3d.md`, and `figma.md` and `figcraft.md` for building from designs. Capabilities shared by many profiles (booking, subscriptions, search, notifications) are in `../modules/`, and multilingual sites follow `../i18n.md`.

## Hosted store builders and WordPress

Some owners are better served by a platform than by a built site: a single seller with a standard catalog and checkout who wants to manage everything alone can start on a hosted store builder (for example Shopify) faster and cheaper than with a custom online store, and an owner who already runs WordPress may want to keep it. Say so during the brief when it fits, with the trade-off (monthly fees and platform limits against building and maintaining a site).

web-creator has no tested guide for these yet: neither could be scaffolded in the plugin's test environment, so no commands are claimed. When the user chooses one, follow "A stack without a guide" below (official documentation, every command proven after setup, `NOT VERIFIED` until then). The profiles, modules, design system, audits, and `operate` still apply; the build stages change to the platform's theme or plugin work.

## Respecting the user's choice

1. The user's choice always comes first, including stacks that are not in the table.
2. If a choice is weak for the profile (for example static HTML for a marketplace), explain the risk **once** with a concrete reason, offer an alternative, then follow the user's decision.
3. Layers the user does not mention are filled with the recommendation and recorded as assumptions in the brief.
4. Free combinations are allowed, for example Next.js for the interface, a Rust service for heavy computation, and Supabase for the database.

## Writing docs/stack.md

- **A combination that matches one guide**: copy the guide to `docs/stack.md`, then adjust it after the scaffold to the versions actually installed (see the lockfile or `--version`).
- **A combination of several guides** (for example a Next.js frontend with a Laravel backend): merge the relevant parts of each guide and add an "Integration" section (see below).
- **A stack without a guide** (for example Ruby on Rails, Go, NestJS, ASP.NET Core, Spring Boot, FastAPI, WordPress):
  1. Look up the latest official documentation with web search or an available documentation tool. Never rely on memory.
  2. Fill in `_template.md` completely as `docs/stack.md`, and give a source URL for every command.
  3. After the scaffold, run every command (at least dev, build, and test) to prove it.
  4. Mark anything not yet proven with `NOT VERIFIED` and tell the user.
  5. If the stack will be used often, the plugin owner can save the proven result as a new guide in this folder.

Whatever the path, the Commands table keeps three rows under these names, because `check-project.mjs` reads them: `Dev server`, `Production build`, and `Test` (more words after the name are fine). A stack without such a step writes `None` with the reason, as the Django guide does for its build. Every guide in this folder follows this, and a test copies each one as `docs/stack.md` to keep it so.

## Stacks with a separate frontend and backend

Fill `docs/stack.md` with two parts, one for the frontend and one for the backend, each complete according to the template. Add an "Integration" section that explains how the frontend calls the API, authentication between the two (cookies or tokens), CORS, a single owner of the database migrations, and how to run both together during development.

## Principles for every stack

- Framework versions change fast. Before writing framework code, read the official documentation or the documentation bundled in the installed package.
- Run official generators with `--help` first and use the flags that exist.
- Input validation and authorization checks always happen on the server.
- Secrets live only in environment variables, with `.env.example` holding variable names without values.
