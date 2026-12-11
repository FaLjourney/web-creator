# Stack: Next.js

## Identity

- Language: TypeScript (JavaScript also works)
- Framework: Next.js with the App Router, React
- Package manager: npm (pnpm, yarn, or bun also work; stick to one)
- Official documentation: <https://nextjs.org/docs>
- Recent Next.js versions ship version-matched documentation in `node_modules/next/dist/docs/`, and `next dev` can create an `AGENTS.md` that points there. Read the relevant parts before writing framework code, because the caching, routing, and configuration APIs often change between versions.

## Prerequisites

| Tool | Check command | Minimum version |
|---|---|---|
| Node.js | `node -v` | The LTS version named in the installed Next.js documentation |
| npm | `npm -v` | Bundled with Node.js |
| Git | `git --version` | Any |

## Commands

| Purpose | Command |
|---|---|
| Create project | `npx create-next-app@latest <name> --help` first, then create with TypeScript, Tailwind, a linter, App Router, a `src/` folder, alias `@/*` |
| Install dependencies | `npm install` |
| Dev server | `npm run dev`, usually at <http://localhost:3000> |
| Production build | `npm run build` |
| Run the build | `npm run start` |
| Lint | `npm run lint` (the script create-next-app creates) |
| Format | Prettier or Biome, as chosen at scaffold time |
| Type check | `npx tsc --noEmit` |
| Test | Vitest for unit tests, Playwright for end-to-end (follow the testing guide in the Next.js documentation) |
| Database migrations | Depends on the ORM, for example `npx drizzle-kit migrate` or `npx prisma migrate dev` |
| Seed data | The ORM's seed script |
| Queue worker | Depends on the chosen queue service |

## Folder structure

| Content | Location |
|---|---|
| Pages and routes | `src/app/**/page.tsx` |
| Layouts | `src/app/**/layout.tsx` |
| API endpoints and webhooks | `src/app/api/**/route.ts` |
| Server Actions | files with `"use server"`, for example `src/app/**/actions.ts` |
| Components | `src/components/ui/`, `src/components/sections/` |
| Server logic and data access | `src/server/` or `src/lib/` |
| Database schema and migrations | depends on the ORM, for example `src/db/` and `drizzle/` |
| Static assets | `public/` |
| Env | `.env.local` (not committed), `.env.example` |

## UI and styling

- React components. Server Components by default; add `"use client"` only to components that need state, events, or browser APIs.
- Tailwind CSS. Check its version in `package.json` for how to configure tokens.
- Images: `next/image` with `width`/`height` or `fill` plus `sizes`; `priority` or the equivalent option for the LCP image, according to the installed version's documentation.
- Fonts: `next/font`.

## SEO

- Title and meta: export `metadata` or `generateMetadata` from `page.tsx` and `layout.tsx`.
- Canonical and Open Graph: the `alternates.canonical` and `openGraph` fields in metadata; OG images can come from an `opengraph-image` file.
- `src/app/sitemap.ts` and `src/app/robots.ts`.
- 404: `src/app/not-found.tsx`.
- Structured data: a `<script type="application/ld+json">` element on the page.

## Data and backend

- Database: PostgreSQL with Drizzle ORM or Prisma.
- Authentication: Auth.js, Better Auth, or a managed auth service. Choose together with the user.
- Authorization: check the session and ownership in every Server Action, route handler, and server-side data fetch. Server Actions are public endpoints.
- Input validation: Zod on the server.
- Queues and scheduled jobs: Next.js has no built-in worker. On Vercel use Vercel Queues, Workflow, or Schedules; on your own server use a separate worker (for example BullMQ with Redis) or a managed job service.
- Email: a transactional email service through its SDK or SMTP.
- Files: object storage (Vercel Blob, S3, or R2) with direct uploads from the client for large files.
- Payments: the gateway's SDK or HTTP API from the server; webhooks at `src/app/api/webhooks/<gateway>/route.ts`.

## Testing

- Unit and component: Vitest with Testing Library.
- End-to-end: Playwright for important flows (sign-up, checkout).

## Deploy

- Default: Vercel. Connect the repo or use the Vercel CLI. The free Hobby plan is for personal, non-commercial use only; a business site needs Vercel Pro or another host ("Hosting for business sites" in the stacks README).
- Alternatives: your own Node server (`npm run build` then `npm run start`), Docker with `output: 'standalone'`, or a static export (`output: 'export'`) for sites without server features.
- Database migrations run as a separate step before the new version receives traffic.
- Required env: database URL, auth secret, gateway keys, email keys, site URL.

## Stack-specific security notes

- Variables with the `NEXT_PUBLIC_` prefix are sent to the browser. Never put secrets there.
- Never import server modules (database access, secrets) into client components; mark them with the `server-only` package when needed.
- Server Actions and route handlers must check authentication and authorization themselves.
