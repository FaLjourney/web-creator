# Stack: Next.js

## Identitas
- Bahasa: TypeScript (JavaScript juga bisa)
- Framework: Next.js dengan App Router, React
- Package manager: npm (pnpm, yarn, atau bun juga bisa; konsisten satu saja)
- Dokumentasi resmi: https://nextjs.org/docs
- Versi Next.js yang baru menyertakan dokumentasi sesuai versinya di `node_modules/next/dist/docs/`, dan `next dev` bisa membuat `AGENTS.md` yang menunjuk ke sana. Baca bagian yang relevan di situ sebelum menulis kode framework, karena API caching, routing, dan konfigurasi sering berubah antar versi.

## Prasyarat
| Tool | Perintah cek | Versi minimal |
|---|---|---|
| Node.js | `node -v` | Versi LTS yang disebut dokumentasi Next.js terpasang |
| npm | `npm -v` | Bawaan Node.js |
| Git | `git --version` | Bebas |

## Perintah
| Tujuan | Perintah |
|---|---|
| Buat proyek | `npx create-next-app@latest <nama> --help` dulu, lalu buat dengan TypeScript, Tailwind, linter, App Router, folder `src/`, alias `@/*` |
| Install dependency | `npm install` |
| Dev server | `npm run dev`, biasanya di http://localhost:3000 |
| Build production | `npm run build` |
| Jalankan hasil build | `npm run start` |
| Lint | `npm run lint` (skrip yang dibuat create-next-app) |
| Format | Prettier atau Biome, sesuai pilihan saat scaffold |
| Type check | `npx tsc --noEmit` |
| Test | Vitest untuk unit, Playwright untuk end-to-end (ikuti panduan testing di dokumentasi Next.js) |
| Migrasi database | Sesuai ORM, misalnya `npx drizzle-kit migrate` atau `npx prisma migrate dev` |
| Seed data | Skrip seed milik ORM |
| Worker queue | Tergantung layanan queue yang dipilih |

## Struktur folder
| Isi | Lokasi |
|---|---|
| Halaman dan route | `src/app/**/page.tsx` |
| Layout | `src/app/**/layout.tsx` |
| Endpoint API dan webhook | `src/app/api/**/route.ts` |
| Server Actions | file dengan `"use server"`, misalnya `src/app/**/actions.ts` |
| Komponen | `src/components/ui/`, `src/components/sections/` |
| Logic server dan akses data | `src/server/` atau `src/lib/` |
| Skema dan migrasi database | sesuai ORM, misalnya `src/db/` dan `drizzle/` |
| Aset statis | `public/` |
| Env | `.env.local` (tidak di-commit), `.env.example` |

## UI dan styling
- Komponen React. Server Component secara default; tambahkan `"use client"` hanya pada komponen yang butuh state, event, atau API browser.
- Tailwind CSS. Cek versinya di `package.json` untuk cara konfigurasi token.
- Gambar: `next/image` dengan `width`/`height` atau `fill` plus `sizes`; `priority` atau opsi setara untuk gambar LCP sesuai dokumentasi versi terpasang.
- Font: `next/font`.

## SEO
- Title dan meta: ekspor `metadata` atau `generateMetadata` dari `page.tsx` dan `layout.tsx`.
- Canonical dan Open Graph: field `alternates.canonical` dan `openGraph` di metadata; gambar OG bisa lewat file `opengraph-image`.
- `src/app/sitemap.ts` dan `src/app/robots.ts`.
- 404: `src/app/not-found.tsx`.
- Structured data: elemen `<script type="application/ld+json">` di halaman.

## Data dan backend
- Database: PostgreSQL dengan Drizzle ORM atau Prisma.
- Autentikasi: Auth.js, Better Auth, atau layanan auth terkelola. Pilih bersama user.
- Otorisasi: cek sesi dan kepemilikan di setiap Server Action, route handler, dan pengambilan data di server. Server Action adalah endpoint publik.
- Validasi input: Zod di server.
- Queue dan job terjadwal: Next.js tidak punya worker bawaan. Di Vercel pakai Vercel Queues, Workflow, atau Schedules; di server sendiri pakai worker terpisah (misalnya BullMQ dengan Redis) atau layanan job terkelola.
- Email: layanan email transaksional lewat SDK atau SMTP.
- File: object storage (Vercel Blob, S3, atau R2) dengan upload langsung dari klien untuk file besar.
- Pembayaran: SDK atau HTTP API gateway dari server; webhook di `src/app/api/webhooks/<gateway>/route.ts`.

## Testing
- Unit dan komponen: Vitest dengan Testing Library.
- End-to-end: Playwright untuk alur penting (daftar, checkout).

## Deploy
- Default: Vercel. Hubungkan repo atau pakai Vercel CLI.
- Alternatif: server Node sendiri (`npm run build` lalu `npm run start`), Docker dengan `output: 'standalone'`, atau ekspor statis (`output: 'export'`) untuk situs tanpa fitur server.
- Migrasi database dijalankan sebagai langkah terpisah sebelum versi baru menerima trafik.
- Env wajib: URL database, secret auth, kunci gateway, kunci email, URL situs.

## Catatan keamanan khas stack
- Variabel dengan awalan `NEXT_PUBLIC_` terkirim ke browser. Jangan menaruh rahasia di sana.
- Jangan mengimpor modul server (akses database, secret) ke komponen client; tandai dengan paket `server-only` bila perlu.
- Server Action dan route handler wajib memeriksa autentikasi dan otorisasi sendiri.
