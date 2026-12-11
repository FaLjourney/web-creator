---
name: new-site
description: Alur lengkap membuat website dari nol sampai online untuk jenis website apa pun (landing page, company profile, portfolio, blog, toko online, marketplace, web app) dan stack apa pun, dengan default Next.js + Supabase. Gunakan saat user minta dibuatkan website baru dari awal, atau ingin melanjutkan proyek website yang punya docs/site-brief.md.
argument-hint: "[deskripsi singkat website]"
---

# Membuat website dari awal hingga akhir

Permintaan user: $ARGUMENTS

Jalankan tahap di bawah secara berurutan. Setiap tahap punya skill sendiri di plugin ini; panggil skill itu dan ikuti instruksinya. Di akhir setiap tahap, tunjukkan hasilnya secara singkat dan minta persetujuan user sebelum lanjut, kecuali user sudah bilang untuk jalan terus.

| # | Tahap | Skill | Hasil yang harus ada |
|---|---|---|---|
| 1 | Brief | `web-creator:site-brief` | `docs/site-brief.md` (termasuk profil) dan `docs/stack.md` disetujui user |
| 2 | Arsitektur | `web-creator:architecture` | `docs/architecture.md` dengan rencana build. Wajib bila profil butuh backend; boleh dilewati untuk situs statis |
| 3 | Scaffold | `web-creator:scaffold` | Proyek yang lolos perintah build, lint, dan test di `docs/stack.md` |
| 4 | Design system | `web-creator:design-system` | Token, komponen dasar dan komponen khas profil, `docs/design-system.md` |
| 5 | Halaman dan fitur | `web-creator:build-page`, `web-creator:build-feature`, dan `web-creator:add-3d` bila ada elemen 3D. Item yang tidak saling bergantung boleh dikerjakan bersamaan (lihat Kerja paralel) | Semua item di rencana build (atau sitemap untuk situs statis) dan semua elemen 3D di brief selesai |
| 6 | Review | `web-creator:site-review` (menjalankan `audit-frontend` dan `audit-backend` bersamaan) | Laporan di `docs/audit/` dan tidak ada temuan Kritis |
| 7 | Deploy | `/web-creator:deploy` (dipanggil user) | URL live |

## Sumber acuan

- Profil jenis website: `${CLAUDE_PLUGIN_ROOT}/references/profiles/`. Profil menentukan halaman, fitur, model data, dan checklist review tambahan.
- Panduan stack: `${CLAUDE_PLUGIN_ROOT}/references/stacks/`. Hasilnya disalin dan disesuaikan menjadi `docs/stack.md` di proyek. Default bila user tidak punya preferensi: Next.js + TypeScript + Tailwind + Supabase, deploy ke Vercel.
- Plugin pendamping: `${CLAUDE_PLUGIN_ROOT}/references/companions.md`. Kalau skill pendamping yang cocok ada di sesi (misalnya untuk arah visual, dashboard, atau Figma), pakai sesuai aturan di file itu. Tanpa pendamping, langkah web-creator tetap lengkap.
- Semua tahap setelah brief membaca `docs/site-brief.md`, `docs/stack.md`, dan bila ada `docs/architecture.md`. Perintah dan lokasi file selalu diambil dari `docs/stack.md`, jangan diasumsikan.

## Jalur opsional

Dua jalur ini hanya dipakai bila brief memintanya. Tanpa itu, alur di atas berjalan seperti biasa.

- **Desain dari Figma atau FigCraft**: default plugin ini mendesain langsung sebagai kode. Kalau bagian **Sumber desain** di brief berisi Figma, tahap 4 dan 5 membaca desain lewat MCP Figma sesuai `${CLAUDE_PLUGIN_ROOT}/references/integrations/figma.md`. Kalau berisi FigCraft, lewat MCP FigCraft sesuai `${CLAUDE_PLUGIN_ROOT}/references/integrations/figcraft.md`. Kalau berisi gambar, gambar itu dipakai sebagai acuan visual.
- **Elemen 3D**: kalau tabel **Elemen 3D** di brief terisi, kerjakan setiap elemen dengan `web-creator:add-3d` di tahap 5, setelah halaman tempatnya dibangun. MCP Blender bersifat opsional; tanpa itu, model diambil dari file user atau pustaka aset.

MCP Figma, FigCraft, dan Blender tidak dipasang oleh plugin ini. Kalau dibutuhkan tetapi belum terpasang, arahkan user ke bagian "MCP opsional" di README plugin.

## Kerja paralel

Di tahap 5, beberapa halaman atau fitur yang tidak saling bergantung dan tidak menyentuh file yang sama boleh dibangun bersamaan oleh sub-agent (`web-creator:page-builder` dan `web-creator:feature-builder`), paling banyak 4 per batch. Tahap 1 sampai 4, skema database, autentikasi, inti pembayaran, elemen 3D, dan deploy selalu berurutan. Sebelum batch pertama, beri tahu user bahwa kerja paralel lebih cepat tetapi memakai kuota lebih banyak, dan minta persetujuan sekali. Setelah setiap batch, sesi utama memeriksa diff, menjalankan build, lint, dan test, lalu memperbarui status. Aturan lengkapnya di `${CLAUDE_PLUGIN_ROOT}/references/parallel.md`.

Kerja paralel layak dipakai bila ada minimal dua item yang siap dikerjakan. Untuk situs kecil dengan dua atau tiga halaman sederhana, kerjakan berurutan saja karena biaya pemeriksaan setelah batch lebih besar daripada waktu yang dihemat.

## Melanjutkan pekerjaan

Kalau `docs/site-brief.md` sudah ada, baca bagian **Progres** di file itu dan lanjutkan dari tahap pertama yang belum dicentang. Untuk tahap 5, lanjutkan dari item pertama di rencana build yang belum selesai. Jangan mengulang tahap yang sudah selesai kecuali user memintanya.

## Tahap deploy

Skill deploy sengaja hanya bisa dijalankan oleh user karena berdampak ke luar. Setelah tahap 6 selesai, beri tahu user bahwa situs siap dan minta mereka menjalankan `/web-creator:deploy` (preview dulu) atau `/web-creator:deploy production`.

## Aturan umum

- Jawab dalam bahasa user. Konten website memakai bahasa yang ditetapkan di brief.
- Anggap user bisa jadi pemula. Setiap keputusan teknis dijelaskan dalam satu atau dua kalimat sederhana: apa yang dipilih, kenapa, dan alternatifnya. Istilah teknis dijelaskan saat pertama kali muncul.
- Setelah tiap tahap selesai, centang tahap itu di bagian Progres `docs/site-brief.md`.
- Kode secukupnya sesuai `${CLAUDE_PLUGIN_ROOT}/references/lean-code.md`. Setiap laporan halaman atau fitur diakhiri satu atau dua kalimat tentang yang sengaja dilewati atau belum dicek beserta risikonya.
- Bukti sebelum klaim. Sebuah tahap atau item hanya dinyatakan selesai setelah perintah verifikasinya dari `docs/stack.md` dijalankan di sesi ini dan outputnya terlihat lolos. Sebutkan perintah dan hasilnya saat melapor ke user. Laporan dari subagent dicek ulang lewat file atau diff sebelum dipercaya.
- Kalau sebuah tahap gagal (misalnya build error), cari akar masalahnya sebelum memperbaiki: baca pesan error lengkap, ulangi masalahnya, cek perubahan terakhir, lalu uji satu dugaan per percobaan. Kalau tiga perbaikan untuk masalah yang sama gagal, berhenti dan diskusikan dengan user karena kemungkinan rancangannya yang perlu diubah. Jelaskan penyebabnya ke user setelah selesai, dan jangan melompati tahap.
- Untuk proyek besar seperti marketplace, bangun MVP dari profil dulu. Fitur lanjutan baru dikerjakan setelah MVP lolos review.
- Jangan deploy ke production, membeli domain, memakai kunci production gateway pembayaran, mengirim data ke layanan pihak ketiga tanpa persetujuan, atau meminta user mengetik password dan token ke dalam chat.
