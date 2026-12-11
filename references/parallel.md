# Kerja paralel dengan sub-agent

Beberapa pekerjaan bisa dikerjakan bersamaan oleh sub-agent agar lebih cepat: membangun beberapa halaman atau fitur yang tidak saling bergantung, menjalankan dua audit, dan riset awal. Bahan ini dipakai `new-site`, `build-page`, `build-feature`, `site-review`, dan `architecture`.

Sub-agent tidak mewarisi percakapan dengan user. Ia hanya tahu isi prompt delegasi dan file proyek, jadi prompt itu harus lengkap.

## Biaya dan persetujuan

Setiap sub-agent membaca konteksnya sendiri, jadi kerja paralel memakai kuota lebih banyak daripada kerja berurutan, walau selesai lebih cepat. Sebelum kerja paralel pertama dalam satu proyek, jelaskan ini ke user dalam satu kalimat dan minta persetujuan. Kalau user menolak, kerjakan berurutan. Persetujuan berlaku untuk sisa proyek sampai user mengubahnya; catat di bagian Asumsi brief.

## Yang selalu berurutan

Pekerjaan di bawah menyentuh hal yang dipakai bersama, jadi tidak pernah diparalelkan:

- Brief, arsitektur, scaffold, design system, dan deploy.
- Skema database dan migrasi. Migrasi untuk satu batch fitur dibuat lebih dulu oleh sesi utama, satu per satu, sebelum batch dimulai.
- Autentikasi, peran, dan inti pembayaran (checkout, webhook pembayaran, refund, payout).
- Komponen, layout, token, konfigurasi, routing bersama, `package.json` atau file dependency lain, dan file env.
- Elemen 3D (`add-3d`), karena biasanya menambah dependency dan file model.

## Menyusun batch

1. Ambil item dari rencana build (atau sitemap) yang belum selesai dan semua prasyaratnya sudah selesai.
2. Untuk setiap item, tulis daftar file yang akan dibuat atau diubah, berdasarkan tabel Struktur folder di `docs/stack.md`.
3. Item yang daftar filenya beririsan tidak boleh masuk batch yang sama. Komponen bersama yang dibutuhkan beberapa item dibuat dulu oleh sesi utama.
4. Satu batch berisi paling banyak 4 item. Lebih dari itu membuat hasilnya sulit diperiksa dan kuota cepat habis.
5. Fitur yang menyangkut uang, data pribadi, atau autentikasi tetap butuh persetujuan rencana dari user (lihat `build-feature`). Sesi utama membuat dan meminta persetujuan rencana itu sebelum batch, lalu menyertakannya di prompt delegasi.
6. Sebelum batch dimulai, pastikan build dan lint lolos dan perubahan sebelumnya sudah aman (di-commit bila user sudah setuju memakai commit), supaya mudah kembali bila ada yang salah.

Sub-agent bekerja di folder proyek yang sama, bukan di worktree terpisah. Worktree bercabang dari branch utama, jadi perubahan yang belum di-commit (misalnya design system yang baru dibuat) tidak akan terlihat, dan menggabungkannya kembali menambah langkah yang membingungkan pemula. Pemisahan dijaga lewat daftar file.

## Meluncurkan

Luncurkan semua sub-agent satu batch dalam **satu pesan** dengan beberapa pemanggilan agent sekaligus. Kalau diluncurkan satu per satu di pesan terpisah, mereka berjalan berurutan. Pakai agent `web-creator:page-builder` untuk item halaman dan `web-creator:feature-builder` untuk item fitur. Setiap prompt delegasi berisi:

- Item yang dikerjakan dan entrinya di brief atau `docs/architecture.md`.
- Daftar file yang boleh dibuat atau diubah.
- Komponen dan migrasi yang sudah disiapkan sesi utama untuk item ini, serta rencana yang sudah disetujui user bila ada.
- Kriteria selesai: perintah lint, type check, dan test untuk item itu dari `docs/stack.md`, dan apakah test yang memakai database lokal aman dijalankan.
- Permintaan laporan dengan format yang ada di file agent.

## Aturan untuk sub-agent

- Hanya mengubah file di daftarnya. Kebutuhan di luar itu ditulis di laporan, bukan dikerjakan.
- Tidak menginstal paket, tidak menjalankan build penuh, dev server, browser, atau migrasi, dan tidak menjalankan perintah git yang mengubah apa pun. Semua itu bisa bentrok antar sub-agent.
- Test yang memakai database lokal yang sama bisa saling ganggu bila jalan bersamaan. Kecuali test stack ini terisolasi (misalnya tiap test di dalam transaksi yang di-rollback), sub-agent hanya menulis test seperti itu dan sesi utama yang menjalankannya.
- Tidak mengubah `docs/` dan tidak mencentang Progres.
- Tidak bisa bertanya ke user. Hal yang tidak jelas dipilih menurut dokumen proyek dan dicatat sebagai asumsi; hal tidak jelas yang menyangkut uang, hak akses, atau data pribadi menghentikan pekerjaan dan dilaporkan.

## Setelah batch selesai

1. Periksa perubahan setiap sub-agent lewat diff (misalnya `git status` dan `git diff`), jangan hanya membaca laporannya. File di luar daftar yang ikut berubah dikembalikan atau diperiksa ulang.
2. Kerjakan kebutuhan bersama yang dilaporkan (komponen, dependency, environment variable, seeder) di sesi utama.
3. Jalankan build, lint, type check, dan seluruh test. Kalau tersedia tool browser, buka setiap halaman dan alur baru di lebar mobile dan desktop, seperti di langkah "Setelah halaman selesai" `build-page` dan langkah 4 `build-feature`.
4. Untuk fitur yang menyentuh login, hak akses, uang, atau data pribadi, jalankan `audit-backend` dengan cakupan fitur itu.
5. Ubah status item di rencana build, catat komponen baru di `docs/design-system.md`, lalu laporkan ke user: apa yang selesai, apa yang dilewati, dan masalah yang ditemukan saat penggabungan.

Kalau satu sub-agent gagal, item lain di batch itu tetap dipakai. Item yang gagal dikerjakan ulang oleh sesi utama secara berurutan, bukan diluncurkan ulang begitu saja.

## Pekerjaan baca saja

Pekerjaan yang hanya membaca tidak butuh daftar file:

- Dua audit di `site-review`: `frontend-auditor` dan `backend-auditor` diluncurkan bersamaan. Kedua agent ini memang selalu dijalankan, jadi menjalankannya bersamaan tidak menambah kuota dan tidak perlu persetujuan.
- Riset awal di `architecture`: menjelajah beberapa bagian kode yang sudah ada, atau membaca dokumentasi resmi beberapa integrasi (misalnya penyedia pembayaran, kurir, dan email), masing-masing oleh satu sub-agent yang mengembalikan ringkasan beserta sumbernya. Pakai agent bawaan Explore untuk kode, dan agent umum untuk dokumentasi. Ini menambah sub-agent yang tidak akan ada bila dikerjakan berurutan, jadi memakai persetujuan kuota di atas.
