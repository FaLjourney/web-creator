---
name: scaffold
description: Membuat kerangka proyek website dengan stack di docs/stack.md (bahasa dan framework apa pun, default Next.js + Supabase), menyiapkan database dan environment bila dibutuhkan, merapikan hasil generator, dan memastikan perintah dev, build, lint, dan test berjalan. Gunakan setelah brief (dan arsitektur bila ada) disetujui, atau saat user minta setup proyek web baru.
argument-hint: "[nama-folder-proyek]"
---

# Scaffold proyek

Nama folder proyek: $ARGUMENTS (kosong = folder kerja saat ini).

1. Baca `docs/stack.md`, `docs/site-brief.md`, dan `docs/architecture.md` bila ada. Kalau `docs/stack.md` belum ada, jalankan skill `web-creator:site-brief` dulu.
2. Cek prasyarat sesuai tabel Prasyarat di `docs/stack.md`. Kalau ada yang kurang atau versinya terlalu lama, beri tahu user cara memasangnya langkah demi langkah dan berhenti.
3. Cek folder target. Jangan menimpa file yang sudah ada. Kalau generator menolak folder yang tidak kosong, buat proyek di subfolder baru lalu pindahkan `docs/` ke dalamnya.
4. Jalankan perintah "Buat proyek" dari `docs/stack.md` secara non-interaktif. Flag CLI berubah antar versi, jadi jalankan `--help` dulu dan pakai flag yang memang tersedia.
5. Kalau framework menyertakan dokumentasi sesuai versinya di dalam paket atau membuat `AGENTS.md`, baca bagian yang relevan sebelum menulis kode framework.
6. Rapikan hasil generator: hapus konten demo, set bahasa dokumen (`lang`) sesuai bahasa konten, dan isi title serta description dasar dari brief.
7. Siapkan struktur folder sesuai tabel Struktur folder di `docs/stack.md`.
8. Bila profil butuh backend:
   - Siapkan database lokal sesuai `docs/stack.md` (untuk Supabase: `supabase init` lalu `supabase start`), jalankan migrasi awal, dan siapkan file seed.
   - Buat `.env.example` berisi semua nama environment variable dari `docs/architecture.md` tanpa nilai. Nilai rahasia diisi user sendiri di file env lokal.
   - Siapkan konfigurasi queue, storage, dan email ke mode lokal atau sandbox.
9. Pastikan `.gitignore` mencakup folder dependency, hasil build, dan file env (kecuali `.env.example`). Inisialisasi git bila belum ada; buat commit awal hanya jika user setuju.
10. Verifikasi dengan perintah di `docs/stack.md`: dev server berjalan, build lolos, lint lolos, dan test lolos (minimal satu test contoh). Sebutkan URL lokal ke user.
11. Perbarui `docs/stack.md` dengan versi yang benar-benar terpasang dan tandai perintah yang sudah terbukti jalan.
12. Tambahkan bagian singkat ke `CLAUDE.md` di root proyek agar sesi Claude berikutnya, dengan atau tanpa plugin ini, tahu aturan proyeknya. Kalau file itu sudah ada (misalnya dibuat generator framework dan berisi `@AGENTS.md`), tambahkan bagian baru di akhir tanpa mengubah isi lama. Isi maksimal sekitar 20 baris:
    - Dokumen acuan: `docs/site-brief.md`, `docs/stack.md`, `docs/architecture.md`, `docs/design-system.md`.
    - Perintah dev, build, lint, test, dan migrasi dari `docs/stack.md`.
    - Aturan: perintah dan lokasi file selalu dari `docs/stack.md`; token dan komponen dari design system; rahasia hanya di file env lokal; jangan deploy ke production atau memakai kunci production tanpa persetujuan.
    Untuk memelihara file ini nanti, user bisa memakai plugin claude-md-management bila terpasang.
13. Jelaskan ke user dengan bahasa sederhana apa saja yang baru dibuat dan cara menjalankan proyeknya sendiri.
14. Centang **Scaffold** di bagian Progres `docs/site-brief.md`.
