---
name: deploy
description: Men-deploy website ke hosting yang sesuai stack di docs/stack.md (misalnya Vercel dan Supabase untuk Next.js, Laravel Cloud atau VPS untuk Laravel, PaaS atau VPS untuk Django, hosting statis untuk Astro dan HTML), dengan cek pra-deploy, preview, lalu production setelah user setuju. Dijalankan manual oleh user lewat /web-creator:deploy.
disable-model-invocation: true
argument-hint: "[preview|production]"
---

# Deploy

Mode: $ARGUMENTS (kosong = preview atau staging).

Baca `docs/stack.md` (bagian Deploy), `docs/site-brief.md` (target deploy dan domain), dan `docs/architecture.md` bila ada.

## 1. Pra-deploy

- Pastikan **Review** di bagian Progres brief sudah dicentang. Kalau belum, sarankan user menjalankan review dulu dan tanyakan apakah tetap mau lanjut.
- Perintah build dan test dari `docs/stack.md` lolos di mesin lokal.
- Daftar semua environment variable yang dipakai kode dan pastikan `.env.example` lengkap tanpa nilai rahasia.
- Bila deploy lewat Git, pastikan tidak ada perubahan yang belum di-commit.
- Bila ada backend: rencanakan migrasi database (urutan, dan cara mundur bila gagal), siapkan backup database production sebelum migrasi, dan pastikan worker queue serta job terjadwal ikut berjalan.

## 2. Deploy

Ikuti opsi hosting di `docs/stack.md`. Aturan untuk semua hosting:

- Login ke hosting dilakukan user sendiri. Jangan meminta, menampilkan, atau mengetikkan token dan password.
- Nilai rahasia environment variable diisi user sendiri, lewat dashboard atau perintah CLI yang meminta input.
- Deploy ke preview atau staging dulu dan laporkan URL-nya. Production hanya jika mode `production` diminta dan user sudah menyetujui hasil preview.
- Kunci production gateway pembayaran hanya dipasang dengan persetujuan eksplisit user, setelah alur pembayaran lolos di sandbox.

Kalau plugin hosting yang sesuai terpasang (misalnya skill `deploy` dan `env` dari plugin vercel), boleh dipakai untuk menjalankan perintahnya. Aturan di atas tetap berlaku.

Contoh untuk hosting yang umum:

- **Vercel** (frontend dan server Next.js): cek `vercel --version` (atau pakai `npx vercel`), user menjalankan `vercel login`, lalu `vercel` untuk preview dan `vercel --prod` untuk production. Environment variable lewat `vercel env add <NAMA> <environment>` atau dashboard.
- **Supabase** (database, auth, storage): buat proyek production terpisah dari proyek development. User menjalankan `supabase login`, lalu `supabase link --project-ref <ref>` dan `supabase db push` untuk menerapkan migrasi. Atur URL situs dan redirect URL auth di dashboard Supabase agar login dan email verifikasi mengarah ke domain production.
- **Netlify**: `npx netlify-cli deploy` untuk draft, tambahkan `--prod` untuk production.
- **Cloudflare Pages**: `npx wrangler pages deploy <folder-output-build>`.
- **Server sendiri atau PaaS** (umum untuk Laravel, Django, dan layanan Rust): ikuti langkah build di server, migrasi, dan proses yang harus berjalan terus di `docs/stack.md`.

## 3. Domain dan HTTPS

Kalau brief mencantumkan domain, tambahkan domain itu di hosting, lalu tunjukkan record DNS yang harus diatur user di registrar. Pastikan HTTPS aktif dan HTTP dialihkan ke HTTPS. Jangan membeli domain tanpa persetujuan eksplisit.

## 4. Verifikasi setelah deploy

- Buka URL hasil deploy. Cek halaman utama, halaman 404, `robots.txt`, sitemap, dan form.
- Bila ada backend: coba daftar dan masuk, satu alur inti (misalnya checkout di sandbox), dan pastikan email terkirim serta job berjalan.
- Pastikan URL preview tidak terindeks mesin pencari dan URL production terindeks.
- Pastikan pemantauan error dan backup database aktif bila ada backend.
- Catat URL production di `docs/site-brief.md`, centang **Deploy** di bagian Progres, dan jelaskan ke user cara melakukan update berikutnya.
