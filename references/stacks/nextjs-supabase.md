# Stack: Next.js + Supabase (default)

## Kenapa ini default

Satu bahasa (TypeScript) untuk tampilan dan logic server, dan Supabase menyediakan database PostgreSQL, login, penyimpanan file, job terjadwal, dan queue tanpa harus mengelola server sendiri. Stack ini menjangkau semua profil: untuk landing page dan portfolio cukup Next.js saja, sedangkan toko online, marketplace, dan web app memakai Supabase sebagai backend.

Penjelasan singkat untuk pemula:
- **Next.js**: framework untuk membuat halaman web dengan React, sekaligus menjalankan kode di server.
- **Supabase**: layanan backend siap pakai. Isinya database PostgreSQL, sistem login (Auth), penyimpanan file (Storage), dan fitur lain.
- **RLS (Row Level Security)**: aturan di database yang menentukan baris data mana yang boleh dibaca atau diubah setiap pengguna. Ini kunci keamanan di Supabase.
- **Vercel**: hosting untuk Next.js.

## Identitas
- Bahasa: TypeScript
- Framework: Next.js (App Router, React) + Tailwind CSS
- Backend: Supabase (PostgreSQL, Auth, Storage, Realtime, Edge Functions, Cron, Queues)
- Package manager: npm
- Dokumentasi resmi: https://nextjs.org/docs, https://supabase.com/docs (termasuk panduan Next.js di https://supabase.com/docs/guides/auth/server-side/nextjs)
- Next.js versi baru menyertakan dokumentasi sesuai versinya di `node_modules/next/dist/docs/`. Baca bagian yang relevan sebelum menulis kode framework.

## Prasyarat
| Tool | Perintah cek | Catatan |
|---|---|---|
| Node.js | `node -v` | Versi LTS yang didukung Next.js terpasang |
| Git | `git --version` | |
| Docker Desktop | `docker --version` | Dibutuhkan `supabase start` untuk database lokal |
| Supabase CLI | `npx supabase --version` | Dipasang sebagai dev dependency proyek |
| Akun | | Akun Supabase dan Vercel dibuat sendiri oleh user |

## Perintah
| Tujuan | Perintah |
|---|---|
| Buat proyek | `npx create-next-app@latest <nama> --help` dulu, lalu buat dengan TypeScript, Tailwind, linter, App Router, `src/`, alias `@/*`. Alternatif: contoh resmi `npx create-next-app@latest <nama> -e with-supabase` |
| Pasang Supabase | `npm install @supabase/supabase-js @supabase/ssr` dan `npm install -D supabase` |
| Inisialisasi Supabase lokal | `npx supabase init` |
| Jalankan Supabase lokal | `npx supabase start` (mencetak URL lokal dan kunci), hentikan dengan `npx supabase stop` |
| Dev server | `npm run dev`, biasanya di http://localhost:3000 |
| Build production | `npm run build`, lalu `npm run start` |
| Lint | `npm run lint` |
| Type check | `npx tsc --noEmit` |
| Buat migrasi | `npx supabase migration new <nama>` (file SQL di `supabase/migrations/`) |
| Terapkan ulang semua migrasi dan seed di lokal | `npx supabase db reset` |
| Generate tipe TypeScript dari database | `npx supabase gen types typescript --local > src/types/database.ts` |
| Test aplikasi | Vitest (unit), Playwright (end-to-end) |
| Test database dan RLS | `npx supabase test db` (pgTAP, file di `supabase/tests/`) |
| Hubungkan ke proyek Supabase online | `npx supabase login`, lalu `npx supabase link --project-ref <ref>` (dijalankan user) |
| Terapkan migrasi ke online | `npx supabase db push` |
| Edge Function | `npx supabase functions new <nama>`, `npx supabase functions serve`, `npx supabase functions deploy <nama>` |

## Struktur folder
| Isi | Lokasi |
|---|---|
| Halaman dan layout | `src/app/**/page.tsx`, `src/app/**/layout.tsx` |
| Endpoint API dan webhook | `src/app/api/**/route.ts` |
| Server Actions | `src/app/**/actions.ts` dengan `"use server"` |
| Client Supabase untuk browser | `src/lib/supabase/client.ts` (`createBrowserClient`) |
| Client Supabase untuk server | `src/lib/supabase/server.ts` (`createServerClient` dengan cookies) |
| Penyegar sesi | `src/proxy.ts` di Next.js 16 ke atas, `src/middleware.ts` di Next.js 15 ke bawah |
| Logic bisnis | `src/server/` (misalnya `src/server/orders/`, `src/server/payments/`) |
| Komponen | `src/components/ui/`, `src/components/sections/` |
| Tipe database hasil generate | `src/types/database.ts` |
| Migrasi, seed, test database | `supabase/migrations/`, `supabase/seed.sql`, `supabase/tests/` |
| Edge Functions | `supabase/functions/` |
| Aset statis | `public/` |
| Env | `.env.local` (tidak di-commit), `.env.example` |

## Environment variable
| Nama | Isi | Boleh di browser |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL proyek Supabase | Ya |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (aman dipakai di browser karena data dilindungi RLS) | Ya |
| `SUPABASE_SECRET_KEY` | Secret key, melewati RLS. Hanya untuk kode server seperti webhook dan tugas admin | **Tidak** |
| `NEXT_PUBLIC_SITE_URL` | URL situs untuk canonical, sitemap, dan redirect auth | Ya |
| Kunci gateway dan email | Lihat panduan pembayaran web-creator (`references/integrations/payments.md` di folder plugin) | Tidak |

Proyek Supabase lama memakai nama `anon key` dan `service_role key`; perannya sama dengan publishable key dan secret key.

## UI dan styling
- Server Component secara default; `"use client"` hanya untuk komponen yang butuh state, event, atau API browser.
- Tailwind CSS; cek versinya di `package.json` untuk cara konfigurasi token.
- Gambar: `next/image`. Gambar dari Supabase Storage perlu domain Supabase didaftarkan di konfigurasi gambar Next.js.
- Font: `next/font`.

## SEO
- `metadata` atau `generateMetadata` di `page.tsx` dan `layout.tsx`, termasuk `alternates.canonical` dan `openGraph`.
- `src/app/sitemap.ts` (bisa membaca daftar produk atau artikel dari Supabase) dan `src/app/robots.ts`.
- `src/app/not-found.tsx` untuk 404.
- Structured data dengan `<script type="application/ld+json">`.

## Data dan backend

### Autentikasi
- Supabase Auth (email dan password, magic link, atau login Google dan lainnya).
- Di server, verifikasi identitas dengan `supabase.auth.getClaims()`. Jangan memakai data user dari `getSession()` untuk keputusan otorisasi.
- File proxy atau middleware wajib ada agar sesi diperbarui; ikuti contoh di dokumentasi Supabase untuk Next.js versi terpasang.

### Peran dan otorisasi
- Simpan peran di tabel, misalnya `profiles` (`id` merujuk `auth.users`, kolom `role`) dan `store_members` untuk marketplace. Jangan memakai `user_metadata` untuk otorisasi karena pengguna bisa mengubahnya sendiri.
- Aktifkan RLS di **setiap** tabel skema `public`, lalu tulis policy per operasi (select, insert, update, delete) memakai `auth.uid()`. Tulis sebagai `(select auth.uid())` agar lebih cepat, dan beri index pada kolom yang dipakai policy.
- Server Action dan route handler tetap memeriksa otorisasi; RLS adalah lapisan pengaman kedua, bukan satu-satunya.

Contoh policy: penjual hanya bisa mengubah produk milik tokonya.

```sql
alter table public.products enable row level security;

create policy "anggota toko bisa mengubah produk tokonya"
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

### Transaksi
supabase-js menjalankan satu operasi per request. Operasi yang harus berhasil atau gagal bersama (checkout, reservasi stok, mutasi saldo) ditulis sebagai fungsi PostgreSQL di migrasi lalu dipanggil dengan `supabase.rpc('nama_fungsi', {...})`; satu panggilan fungsi berjalan dalam satu transaksi. Fungsi `security definer` wajib `set search_path = ''` dan memeriksa `auth.uid()` di dalamnya.

### Validasi
Zod di Server Action dan route handler, ditambah constraint di database (`not null`, `check`, `unique`, foreign key).

### File
Supabase Storage. Bucket publik untuk gambar produk, bucket privat untuk dokumen (misalnya KYC) dengan signed URL. Atur policy di `storage.objects`. Cek ketersediaan fitur transformasi gambar di paket Supabase yang dipakai.

### Job terjadwal dan queue
- Job terjadwal (kedaluwarsa pembayaran, konfirmasi otomatis): Supabase Cron (`pg_cron`) yang memanggil fungsi SQL.
- Queue (email, pengolahan gambar): Supabase Queues (`pgmq`) yang diproses oleh Edge Function terjadwal, atau layanan queue di hosting (misalnya Vercel Queues).

### Email
Email auth dari Supabase perlu SMTP sendiri untuk production karena layanan email bawaannya sangat terbatas. Email transaksional (order, pembayaran) dikirim dari server lewat layanan email.

### Pembayaran
Ikuti panduan pembayaran web-creator (`references/integrations/payments.md` di folder plugin). Webhook berada di `src/app/api/webhooks/<penyedia>/route.ts` dan memperbarui data lewat fungsi RPC atau client dengan secret key, hanya di server.

### Realtime
Supabase Realtime untuk fitur lanjutan seperti chat dan notifikasi langsung.

## Testing
- Vitest untuk logic dan komponen.
- Playwright untuk alur penting (daftar, checkout) terhadap Supabase lokal.
- pgTAP lewat `npx supabase test db` untuk membuktikan RLS: pengguna A tidak bisa membaca atau mengubah data pengguna B.

## Deploy
- **Next.js ke Vercel**. Integrasi Supabase di Vercel Marketplace bisa mengisi environment variable otomatis.
- **Supabase**: proyek production terpisah dari development. Terapkan migrasi dengan `npx supabase db push`, atur Site URL dan Redirect URLs di pengaturan Auth, pasang SMTP sendiri, dan aktifkan backup sesuai paket.
- Paket gratis Supabase punya batasan (misalnya proyek bisa dijeda bila lama tidak aktif). Untuk production yang dipakai orang lain, sarankan paket berbayar dan cek ketentuan terbaru.

## Catatan keamanan khas stack
- Tabel tanpa RLS di skema `public` bisa dibaca siapa pun yang punya publishable key. Jalankan Security Advisor Supabase sebelum rilis.
- Secret key tidak boleh punya awalan `NEXT_PUBLIC_` dan tidak boleh diimpor ke komponen client.
- Jangan mengandalkan `user_metadata` untuk peran.
- Server Action adalah endpoint publik; selalu cek sesi dan kepemilikan.
