# Panduan stack

web-creator tidak terikat pada satu bahasa atau framework. Pengguna plugin memilih stack sendiri saat brief; rekomendasi hanya dipakai bila pengguna tidak punya preferensi. Hasil pilihan disimpan sebagai **kontrak stack** di `docs/stack.md` proyek: perintah (dev, build, lint, test, migrasi), lokasi file, cara SEO, cara backend, dan cara deploy. Semua skill mengambil informasi itu dari `docs/stack.md`, bukan dari asumsi.

## Lapisan stack yang ditanyakan saat brief

| Lapisan | Rekomendasi | Alternatif populer |
|---|---|---|
| Framework web (tampilan) | Next.js (React, TypeScript) | Astro, Nuxt (Vue), SvelteKit, Laravel (Blade, Livewire, atau Inertia), Django (template), HTML statis |
| Logic server | Next.js (Server Actions dan route handler) | Laravel (PHP), Django atau FastAPI (Python), NestJS atau Express (Node.js), Rust (Axum), Go |
| Database | Supabase (PostgreSQL) | PostgreSQL lain, MySQL, SQLite untuk prototipe |
| Login | Supabase Auth | Auth.js atau Better Auth, auth bawaan Laravel atau Django, layanan auth terkelola |
| Penyimpanan file | Supabase Storage | S3, Cloudflare R2, Vercel Blob |
| Pembayaran | Xendit (Indonesia), Stripe (internasional) | Midtrans, DOKU, PayPal |
| Hosting | Vercel + Supabase | Netlify, Cloudflare, Laravel Cloud, Render, Railway, Fly.io, VPS |

Untuk profil tanpa backend (landing page, portfolio, company profile sederhana), lapisan database, login, dan pembayaran tidak perlu ditanyakan.

## Panduan yang tersedia

| Stack | File | Cocok untuk |
|---|---|---|
| Next.js + Supabase | `nextjs-supabase.md` | Semua profil. **Rekomendasi default** |
| Next.js tanpa Supabase | `nextjs.md` | Situs tanpa backend, atau Next.js dengan database dan auth lain |
| Laravel (PHP) | `laravel.md` | Toko online, marketplace, web app, situs dengan panel admin |
| Django (Python) | `django.md` | Web app, marketplace, situs dengan banyak data |
| Astro | `astro.md` | Landing page, company profile, portfolio, blog |
| HTML, CSS, JS statis | `static-html.md` | Landing page dan portfolio kecil |
| Layanan Rust | `rust-service.md` | Layanan tambahan untuk komputasi berat, bukan seluruh website |

Integrasi lintas stack: `../integrations/payments.md` untuk lapisan pembayaran, `../integrations/3d.md` untuk elemen 3D, serta `../integrations/figma.md` dan `../integrations/figcraft.md` untuk membangun dari desain Figma atau FigCraft.

## Menghormati pilihan pengguna

1. Pilihan pengguna selalu didahulukan, termasuk stack yang tidak ada di tabel.
2. Kalau sebuah pilihan lemah untuk profilnya (misalnya HTML statis untuk marketplace), jelaskan risikonya **sekali** dengan alasan konkret, tawarkan alternatif, lalu ikuti keputusan pengguna.
3. Lapisan yang tidak disebut pengguna diisi dengan rekomendasi, dan dicatat sebagai asumsi di brief.
4. Kombinasi bebas diperbolehkan, misalnya Next.js untuk tampilan, layanan Rust untuk komputasi berat, dan Supabase untuk database.

## Membuat docs/stack.md

- **Kombinasi cocok dengan satu panduan**: salin panduannya ke `docs/stack.md`, lalu sesuaikan setelah scaffold dengan versi yang benar-benar terpasang (lihat lockfile atau `--version`).
- **Kombinasi beberapa panduan** (misalnya frontend Next.js dengan backend Laravel): gabungkan bagian yang relevan dari setiap panduan dan tambahkan bagian "Integrasi" (lihat di bawah).
- **Stack tanpa panduan** (misalnya Ruby on Rails, Go, Nuxt, SvelteKit, NestJS, ASP.NET Core, Spring Boot, FastAPI):
  1. Cari dokumentasi resmi versi terbaru dengan web search atau tool dokumentasi yang tersedia. Jangan mengandalkan ingatan.
  2. Isi `_template.md` selengkapnya menjadi `docs/stack.md`, dan cantumkan URL sumber untuk setiap perintah.
  3. Setelah scaffold, jalankan setiap perintah (minimal dev, build, dan test) untuk membuktikannya.
  4. Tandai yang belum terbukti dengan `BELUM DIVERIFIKASI` dan sebutkan ke pengguna.
  5. Bila stack itu akan sering dipakai, pemilik plugin bisa menyimpan hasil yang sudah terbukti sebagai panduan baru di folder ini.

## Stack dengan frontend dan backend terpisah

Isi `docs/stack.md` dengan dua bagian, satu untuk frontend dan satu untuk backend, masing-masing lengkap sesuai template. Tambahkan bagian "Integrasi" yang menjelaskan cara frontend memanggil API, autentikasi antar keduanya (cookie atau token), CORS, satu pemilik migrasi database, dan cara menjalankan keduanya bersamaan saat development.

## Prinsip untuk semua stack

- Versi framework berubah cepat. Sebelum menulis kode framework, baca dokumentasi resmi atau dokumentasi yang dibundel di paket terpasang.
- Jalankan generator resmi dengan `--help` dulu dan pakai flag yang tersedia.
- Validasi input dan cek otorisasi selalu di server.
- Rahasia hanya di environment variable, dengan `.env.example` berisi nama variabel tanpa nilai.
