---
name: site-review
description: Pemeriksaan sebelum rilis yang menjalankan audit-frontend dan audit-backend bersamaan, menggabungkan temuannya menjadi satu daftar dari yang paling parah, lalu memperbaiki temuan Kritis dan Penting setelah user setuju. Gunakan sebelum deploy, setelah perubahan besar, atau saat user minta cek kualitas seluruh situs.
---

# Review sebelum rilis

Skill ini adalah tahap Review di alur `new-site`. Pemeriksaannya dikerjakan oleh dua audit:

| Audit | Isi | Kapan dijalankan |
|---|---|---|
| `web-creator:audit-frontend` | Aksesibilitas, performa, SEO, responsif, konten, design system dan sumber desain, keamanan di browser, elemen 3D | Selalu |
| `web-creator:audit-backend` | Login dan sesi, hak akses dan aturan akses database, validasi input, rahasia, pembayaran dan webhook, integritas data dan migrasi, error dan log, rate limit | Selalu. Untuk situs statis berjalan dalam versi ringan |

Kalau user hanya ingin mengecek satu sisi, arahkan ke skill audit yang sesuai, bukan skill ini.

## 1. Jalankan kedua audit bersamaan

Baca `docs/site-brief.md` dan `docs/stack.md`, lalu jalankan `audit-frontend` dan `audit-backend` untuk seluruh situs dengan kedua agent bekerja bersamaan:

1. Kerjakan langkah 1 dan 2 (konteks dan cek otomatis) dari `audit-frontend`, lalu dari `audit-backend`, di sesi utama. Cek otomatis tidak dijalankan bersamaan karena bisa bentrok, misalnya dua build sekaligus.
2. Luncurkan `web-creator:frontend-auditor` dan `web-creator:backend-auditor` dalam **satu pesan** dengan dua pemanggilan agent sekaligus. Kalau dipanggil di pesan terpisah, keduanya berjalan berurutan. Masing-masing diberi path proyek, cakupan, dan hasil cek otomatisnya.
3. Setelah keduanya selesai, kerjakan langkah 4 dan 5 (checklist dan laporan) dari masing-masing audit. Hasilnya dua laporan di `docs/audit/`.

Kedua agent memang selalu dijalankan, jadi menjalankannya bersamaan tidak menambah kuota. Aturan lengkap kerja paralel ada di `${CLAUDE_PLUGIN_ROOT}/references/parallel.md`.

## 2. Gabungkan

Buat satu daftar gabungan dari kedua laporan: hapus temuan yang sama, lalu urutkan **Kritis**, **Penting**, dan **Saran**. Tunjukkan ke user dengan bahasa sederhana: jumlah per kategori, lalu setiap temuan Kritis dan Penting dalam satu kalimat tentang dampaknya.

## 3. Perbaiki

1. Minta persetujuan user untuk memperbaiki semua temuan Kritis dan Penting, kecuali user sudah bilang untuk jalan terus. User boleh mengecualikan temuan tertentu.
2. Perbaiki satu per satu. Untuk temuan back-end, tambahkan test yang membuktikan celahnya tertutup (misalnya test akses ditolak).
3. Jalankan ulang cek yang tadinya gagal dan bagian audit yang terkait dengan perbaikan.
4. Kalau ada kunci yang bocor, perbaikan kode tidak cukup. Minta user mengganti kunci itu di dashboard penyedianya; jangan meminta kunci baru diketik di chat.

## 4. Tutup

- Centang **Review** di bagian Progres brief hanya bila tidak ada temuan Kritis yang tersisa.
- Kalau user memutuskan tetap rilis dengan temuan Kritis, jangan centang Review. Catat temuan itu di bagian Asumsi brief sebagai risiko yang diterima user, beserta tanggalnya.
- Laporkan ke user apa yang diperbaiki, sisa temuan Saran beserta dampaknya, daftar `TODO(pintasan)` yang masih ada beserta kondisi kapan perlu ditingkatkan, dan lokasi kedua laporan.
