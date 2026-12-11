---
name: build-feature
description: Membangun satu fitur aplikasi web dari ujung ke ujung (model dan migrasi, logic server, validasi, otorisasi, UI, dan test) sesuai docs/architecture.md, dalam stack apa pun. Contohnya login dan peran, kelola produk, katalog, keranjang, checkout, pembayaran, order, dashboard penjual, payout, atau booking. Gunakan untuk fitur yang melibatkan data, akun, atau integrasi, bukan halaman statis.
argument-hint: "[nama fitur]"
---

# Membangun fitur

Fitur yang diminta: $ARGUMENTS (kosong = item `fitur` berikutnya yang belum selesai di rencana build `docs/architecture.md`).

## Mode paralel

Fitur yang benar-benar terpisah (tidak berbagi tabel yang diubah, endpoint, atau komponen, dan tidak saling bergantung di kolom Bergantung pada rencana build) boleh dibangun bersamaan oleh agent `web-creator:feature-builder`. Contohnya ulasan produk dan halaman bantuan admin. Ikuti `${CLAUDE_PLUGIN_ROOT}/references/parallel.md`:

- Autentikasi, peran, dan inti pembayaran selalu dikerjakan berurutan di sesi utama.
- Sebelum batch, sesi utama membuat migrasi semua fitur di batch satu per satu dan menjalankannya, menyiapkan komponen bersama, dan meminta persetujuan rencana untuk fitur yang menyangkut uang, data pribadi, atau autentikasi.
- Luncurkan paling banyak 4 feature-builder dalam satu pesan, masing-masing dengan daftar file, migrasi yang sudah ada, rencana yang disetujui, dan kriteria selesai.
- Setelah batch, sesi utama menjalankan langkah 4 di bawah (verifikasi dan catat) untuk setiap fitur, termasuk seluruh test dan `audit-backend` untuk fitur yang menyentuh login, hak akses, uang, atau data pribadi.

## 1. Rencanakan

Baca item itu di `docs/architecture.md` (peran, model data, alur status, endpoint), bagian yang relevan di profil, dan `docs/stack.md`. Baca juga kode yang sudah ada di area yang sama (model, service, komponen, test) dan ikuti polanya. Ikuti `${CLAUDE_PLUGIN_ROOT}/references/lean-code.md`: cari semua tempat yang terkena perubahan, dan pilih perubahan terkecil yang lengkap. Sebelum memakai API library atau layanan, cek dokumentasi terbarunya (lewat MCP Context7 bila tersedia). Untuk stack Supabase, pakai skill `supabase-postgres-best-practices` bila tersedia saat merancang tabel, index, dan policy RLS. Tulis rencana singkat:

- Perubahan data: tabel, kolom, index, migrasi.
- Logic server: service atau action, endpoint, job queue.
- Otorisasi: siapa boleh apa, dan aturan kepemilikannya.
- UI: halaman dan komponen yang terlibat.
- Test: skenario yang akan diuji.
- Kasus tepi: input tidak valid, akses tanpa hak, permintaan ganda, kegagalan layanan pihak ketiga.

Untuk fitur yang menyangkut uang, data pribadi, atau autentikasi (pembayaran, payout, refund, login, perubahan rekening), tunjukkan rencananya ke user dengan bahasa sederhana dan minta persetujuan sebelum menulis kode. Fitur lain boleh langsung dikerjakan.

## 2. Bangun sebagai potongan vertikal

Kerjakan berurutan: migrasi dan model, logic server, UI, lalu test. Fitur dianggap selesai hanya jika semua lapisan jalan.

Untuk fitur yang menyangkut uang, data pribadi, atau autentikasi, tulis test akses ditolak dan test kasus tepi terpenting **sebelum** implementasi, jalankan, dan pastikan gagal karena fiturnya belum ada. Setelah implementasi, test yang sama harus lolos. Ini membuktikan test benar-benar menguji fiturnya.

Aturan wajib:

- Validasi semua input di server, dengan mekanisme validasi dari `docs/stack.md`.
- Cek otorisasi berdasarkan peran **dan** kepemilikan di setiap aksi dan query, bukan hanya di UI.
- Perubahan yang menyentuh beberapa baris atau tabel (checkout, stok, saldo) dijalankan dalam satu transaksi database.
- Uang disimpan sebagai bilangan bulat satuan terkecil atau decimal, tidak pernah float. Harga dan total dihitung ulang di server.
- Integrasi pihak ketiga memakai SDK atau API resmi dalam mode sandbox, dengan kunci dari environment variable. Cek dokumentasi terbaru layanan itu sebelum menulis kode.
- Fitur pembayaran, refund, dan payout mengikuti `${CLAUDE_PLUGIN_ROOT}/references/integrations/payments.md`: satu antarmuka penyedia, adapter per penyedia yang dipilih di brief, dan event standar. Logic order tidak boleh memanggil SDK penyedia secara langsung.
- Webhook: verifikasi signature, proses secara idempoten, catat event yang diterima, dan balas cepat lalu kerjakan proses berat di queue.
- Pekerjaan lambat (email, pengolahan gambar, sinkronisasi) dijalankan di queue.
- Perubahan status mengikuti alur di `docs/architecture.md` dan dicatat riwayatnya.
- Tambahkan data contoh ke seeder agar fitur bisa dicoba di lokal.
- Tambahkan environment variable baru ke `.env.example` tanpa nilai.
- Solusi sederhana yang punya batas ditandai `TODO(pintasan): <batasnya>; tingkatkan bila <kondisi>`.

## 3. Test

Minimal untuk setiap fitur:

- Satu test alur berhasil.
- Satu test akses ditolak (pengguna tanpa peran atau bukan pemilik data).
- Satu test kasus tepi terpenting (misalnya stok habis, webhook dikirim dua kali, input tidak valid).

Jalankan perintah test dari `docs/stack.md` sampai lolos.

## 4. Verifikasi dan catat

1. Perintah build, lint, dan test dari `docs/stack.md` lolos.
2. Coba alurnya di dev server bila tersedia tool browser (misalnya MCP Playwright), termasuk dengan dua akun uji berbeda untuk fitur yang punya kepemilikan data. Untuk alur inti profil (misalnya daftar, checkout, atau pemesanan), tambahkan satu test end-to-end dengan alat dari `docs/stack.md` (misalnya Playwright Test) bila stack sudah memakainya, atau tawarkan ke user untuk menambahkannya.
3. Untuk fitur yang menyentuh login, hak akses, uang, atau data pribadi, jalankan `web-creator:audit-backend` dengan cakupan fitur itu dan perbaiki temuan Kritis sebelum lanjut ke item berikutnya.
4. Ubah Status item di rencana build menjadi selesai. Kalau ada keputusan yang menyimpang dari `docs/architecture.md`, perbarui dokumen itu.
