# Stack: Next.js + Supabase (default)

## Why this is the default

One language (TypeScript) for the interface and server logic, and Supabase provides a PostgreSQL database, sign-in, file storage, scheduled jobs, and queues without managing your own server. This stack covers every profile: landing pages and portfolios need only Next.js, while online stores, marketplaces, and web apps use Supabase as the backend.

Short explanations for beginners:

- **Next.js**: a framework for building web pages with React that also runs code on the server.
- **Supabase**: a ready-made backend service. It includes a PostgreSQL database, a sign-in system (Auth), file storage (Storage), and other features.
- **RLS (Row Level Security)**: rules in the database that decide which rows each user may read or change. This is the key to security in Supabase.
- **Vercel**: hosting for Next.js.

## Identity

- Language: TypeScript
- Framework: Next.js (App Router, React) + Tailwind CSS
- Backend: Supabase (PostgreSQL, Auth, Storage, Realtime, Edge Functions, Cron, Queues)
- Package manager: npm
- Official documentation: <https://nextjs.org/docs>, <https://supabase.com/docs> (including the Next.js guide at <https://supabase.com/docs/guides/auth/server-side/nextjs>)
- Recent Next.js versions ship version-matched documentation in `node_modules/next/dist/docs/`. Read the relevant parts before writing framework code.

## Prerequisites

| Tool | Check command | Notes |
|---|---|---|
| Node.js | `node -v` | An LTS version supported by the installed Next.js |
| Git | `git --version` | |
| Docker Desktop | `docker --version` | Needed by `supabase start` for the local database |
| Supabase CLI | `npx supabase --version` | Installed as a dev dependency of the project |
| Accounts | | The user creates their own Supabase and Vercel accounts |

## Commands

| Purpose | Command |
|---|---|
| Create project | `npx create-next-app@latest <name> --help` first, then create with TypeScript, Tailwind, a linter, App Router, `src/`, alias `@/*`. Alternative: the official example `npx create-next-app@latest <name> -e with-supabase` |
| Install Supabase | `npm install @supabase/supabase-js @supabase/ssr` and `npm install -D supabase` |
| Initialize local Supabase | `npx supabase init` |
| Run local Supabase | `npx supabase start` (prints the local URL and keys), stop with `npx supabase stop` |
| Dev server | `npm run dev`, usually at <http://localhost:3000> |
| Production build | `npm run build`, then `npm run start` |
| Lint | `npm run lint` |
| Type check | `npx tsc --noEmit` |
| Create a migration | `npx supabase migration new <name>` (SQL files in `supabase/migrations/`) |
| Reapply all migrations and seed locally | `npx supabase db reset` |
| Generate TypeScript types from the database | `npx supabase gen types typescript --local > src/types/database.ts` |
| Test | Vitest (unit) and Playwright (end-to-end) for the application; the database tests are on the next row |
| Database and RLS tests | `npx supabase test db` (pgTAP, files in `supabase/tests/`) |
| Link to the online Supabase project | `npx supabase login`, then `npx supabase link --project-ref <ref>` (run by the user) |
| Apply migrations online | `npx supabase db push` |
| Edge Functions | `npx supabase functions new <name>`, `npx supabase functions serve`, `npx supabase functions deploy <name>` |

## Folder structure

| Content | Location |
|---|---|
| Pages and layouts | `src/app/**/page.tsx`, `src/app/**/layout.tsx` |
| API endpoints and webhooks | `src/app/api/**/route.ts` |
| Server Actions | `src/app/**/actions.ts` with `"use server"` |
| Supabase client for the browser | `src/lib/supabase/client.ts` (`createBrowserClient`) |
| Supabase client for the server | `src/lib/supabase/server.ts` (`createServerClient` with cookies) |
| Session refresher | `src/proxy.ts` on Next.js 16 and later, `src/middleware.ts` on Next.js 15 and earlier |
| Business logic | `src/server/` (for example `src/server/orders/`, `src/server/payments/`) |
| Components | `src/components/ui/`, `src/components/sections/` |
| Generated database types | `src/types/database.ts` |
| Migrations, seed, database tests | `supabase/migrations/`, `supabase/seed.sql`, `supabase/tests/` |
| Edge Functions | `supabase/functions/` |
| Static assets | `public/` |
| Env | `.env.local` (not committed), `.env.example` |

## Environment variables

| Name | Content | Allowed in the browser |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Yes |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (safe in the browser because data is protected by RLS) | Yes |
| `SUPABASE_SECRET_KEY` | Secret key, bypasses RLS. Only for server code such as webhooks and admin tasks | **No** |
| `NEXT_PUBLIC_SITE_URL` | Site URL for canonical, sitemap, and auth redirects | Yes |
| Gateway and email keys | See web-creator's payment guide (`references/integrations/payments.md` in the plugin folder) | No |

Older Supabase projects use the names `anon key` and `service_role key` (JWTs starting with `eyJ`); their roles are the same as the publishable key (`sb_publishable_...`) and secret key (`sb_secret_...`). Supabase's API keys page (checked 2026-12-11) says the legacy keys are being deprecated in early 2027; a new project uses the new keys, and an existing project should create them and switch before then. The legacy keys keep working until they are disabled in the dashboard.

## UI and styling

- Server Components by default; `"use client"` only for components that need state, events, or browser APIs.
- Tailwind CSS; check its version in `package.json` for how to configure tokens.
- Images: `next/image`. Images from Supabase Storage need the Supabase domain registered in the Next.js image configuration.
- Fonts: `next/font`.

## SEO

- `metadata` or `generateMetadata` in `page.tsx` and `layout.tsx`, including `alternates.canonical` and `openGraph`.
- `src/app/sitemap.ts` (can read the product or article list from Supabase) and `src/app/robots.ts`.
- `src/app/not-found.tsx` for the 404 page.
- Structured data with `<script type="application/ld+json">`.

## Data and backend

### Authentication

- Supabase Auth (email and password, magic link, or Google and other sign-in).
- On the server, verify identity with `supabase.auth.getClaims()`. Never use user data from `getSession()` for authorization decisions.
- The proxy or middleware file must exist so sessions are refreshed; follow the example in the Supabase documentation for the installed Next.js version.

### Roles and authorization

- Store roles in tables, for example `profiles` (`id` references `auth.users`, a `role` column) and `store_members` for marketplaces. Never use `user_metadata` for authorization, because users can change it themselves.
- Enable RLS on **every** table in the `public` schema, then write policies per operation (select, insert, update, delete) using `auth.uid()`. Write it as `(select auth.uid())` for speed, and index the columns used by policies.
- Server Actions and route handlers still check authorization; RLS is the second layer of protection, not the only one.

Example policy: a seller can only update products of their own store.

```sql
alter table public.products enable row level security;

create policy "store members can update their store's products"
on public.products for update
to authenticated
using (
  exists (
    select 1 from public.store_members m
    where m.store_id = products.store_id
      and m.user_id = (select auth.uid())
  )
);
```

### Transactions

supabase-js runs one operation per request. Operations that must succeed or fail together (checkout, stock reservation, balance changes) are written as PostgreSQL functions in migrations and called with `supabase.rpc('function_name', {...})`; one function call runs in one transaction. `security definer` functions must `set search_path = ''` and check `auth.uid()` inside.

### Validation

Zod in Server Actions and route handlers, plus constraints in the database (`not null`, `check`, `unique`, foreign keys).

### Files

Supabase Storage. Public buckets for product images, private buckets for documents (for example KYC) with signed URLs. Set policies on `storage.objects`. Check whether image transformation is available on the Supabase plan in use.

### Scheduled jobs and queues

- Scheduled jobs (payment expiry, automatic confirmation): Supabase Cron (`pg_cron`) calling SQL functions.
- Queues (email, image processing): Supabase Queues (`pgmq`) processed by a scheduled Edge Function, or a queue service on the host (for example Vercel Queues).

### Email

Supabase auth emails need your own SMTP for production because the built-in email service is very limited. Transactional emails (orders, payments) are sent from the server through an email service.

### Payments

Follow web-creator's payment guide (`references/integrations/payments.md` in the plugin folder). Webhooks live in `src/app/api/webhooks/<provider>/route.ts` and update data through RPC functions or a client with the secret key, on the server only.

### Realtime

Supabase Realtime for later features such as chat and live notifications.

## Testing

- Vitest for logic and components.
- Playwright for important flows (sign-up, checkout) against local Supabase.
- pgTAP through `npx supabase test db` to prove RLS: user A cannot read or change user B's data.

## Deploy

- **Next.js to Vercel**. The Supabase integration in the Vercel Marketplace can fill in environment variables automatically. A business site needs Vercel Pro, because the free Hobby plan is for personal, non-commercial use only ("Hosting for business sites" in the stacks README).
- **Supabase**: a production project separate from development. Apply migrations with `npx supabase db push`, set the Site URL and Redirect URLs in the Auth settings, set up your own SMTP, and turn on backups according to the plan.
- The Supabase free plan has limits (for example projects can be paused after long inactivity). For production used by other people, suggest a paid plan and check the current terms.

## Stack-specific security notes

- A table without RLS in the `public` schema can be read by anyone with the publishable key. Run the Supabase Security Advisor before release.
- The secret key must never have the `NEXT_PUBLIC_` prefix and must never be imported into client components.
- Never rely on `user_metadata` for roles.
- Server Actions are public endpoints; always check the session and ownership.
