# Stack guides

web-creator is not tied to one language or framework. The plugin's user chooses the stack during the brief; recommendations are used only when the user has no preference. The choice is saved as the **stack contract** in the project's `docs/stack.md`: commands (dev, build, lint, test, migrations), file locations, how SEO works, how the backend works, and how to deploy. Every skill takes this information from `docs/stack.md`, never from assumptions.

## Stack layers asked about during the brief

| Layer | Recommendation | Popular alternatives |
|---|---|---|
| Web framework (interface) | Next.js (React, TypeScript) | Astro, Nuxt (Vue), SvelteKit, Laravel (Blade, Livewire, or Inertia), Django (templates), static HTML |
| Server logic | Next.js (Server Actions and route handlers) | Laravel (PHP), Django or FastAPI (Python), NestJS or Express (Node.js), Rust (Axum), Go |
| Database | Supabase (PostgreSQL) | Other PostgreSQL, MySQL, SQLite for prototypes |
| Sign-in | Supabase Auth | Auth.js or Better Auth, Laravel or Django built-in auth, a managed auth service |
| File storage | Supabase Storage | S3, Cloudflare R2, Vercel Blob |
| Payments | Xendit (Indonesia), Stripe (international) | Midtrans, DOKU, PayPal |
| Hosting | Vercel + Supabase | Netlify, Cloudflare, Laravel Cloud, Render, Railway, Fly.io, VPS |

For profiles without a backend (landing page, portfolio, simple company profile), the database, sign-in, and payment layers do not need to be asked about.

## Available guides

| Stack | File | Suits |
|---|---|---|
| Next.js + Supabase | `nextjs-supabase.md` | Every profile. **Default recommendation** |
| Next.js without Supabase | `nextjs.md` | Sites without a backend, or Next.js with another database and auth |
| Laravel (PHP) | `laravel.md` | Online stores, marketplaces, web apps, sites with an admin panel |
| Django (Python) | `django.md` | Web apps, marketplaces, data-heavy sites |
| Astro | `astro.md` | Landing pages, company profiles, portfolios, blogs |
| Static HTML, CSS, JS | `static-html.md` | Small landing pages and portfolios |
| Rust service | `rust-service.md` | An extra service for heavy computation, not the whole website |

Cross-stack integrations: `../integrations/payments.md` for the payment layer, `../integrations/3d.md` for 3D elements, and `../integrations/figma.md` and `../integrations/figcraft.md` for building from Figma or FigCraft designs.

## Respecting the user's choice

1. The user's choice always comes first, including stacks that are not in the table.
2. If a choice is weak for the profile (for example static HTML for a marketplace), explain the risk **once** with a concrete reason, offer an alternative, then follow the user's decision.
3. Layers the user does not mention are filled with the recommendation and recorded as assumptions in the brief.
4. Free combinations are allowed, for example Next.js for the interface, a Rust service for heavy computation, and Supabase for the database.

## Writing docs/stack.md

- **A combination that matches one guide**: copy the guide to `docs/stack.md`, then adjust it after the scaffold to the versions actually installed (see the lockfile or `--version`).
- **A combination of several guides** (for example a Next.js frontend with a Laravel backend): merge the relevant parts of each guide and add an "Integration" section (see below).
- **A stack without a guide** (for example Ruby on Rails, Go, Nuxt, SvelteKit, NestJS, ASP.NET Core, Spring Boot, FastAPI):
  1. Look up the latest official documentation with web search or an available documentation tool. Never rely on memory.
  2. Fill in `_template.md` completely as `docs/stack.md`, and give a source URL for every command.
  3. After the scaffold, run every command (at least dev, build, and test) to prove it.
  4. Mark anything not yet proven with `NOT VERIFIED` and tell the user.
  5. If the stack will be used often, the plugin owner can save the proven result as a new guide in this folder.

## Stacks with a separate frontend and backend

Fill `docs/stack.md` with two parts, one for the frontend and one for the backend, each complete according to the template. Add an "Integration" section that explains how the frontend calls the API, authentication between the two (cookies or tokens), CORS, a single owner of the database migrations, and how to run both together during development.

## Principles for every stack

- Framework versions change fast. Before writing framework code, read the official documentation or the documentation bundled in the installed package.
- Run official generators with `--help` first and use the flags that exist.
- Input validation and authorization checks always happen on the server.
- Secrets live only in environment variables, with `.env.example` holding variable names without values.
