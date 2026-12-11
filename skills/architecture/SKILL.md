---
name: architecture
description: Merancang arsitektur website yang butuh backend, yaitu peran dan hak akses, model data, alur status, route dan API, integrasi pihak ketiga, kebutuhan non-fungsional, dan urutan pembangunan, lalu menyimpannya ke docs/architecture.md. Gunakan setelah brief untuk toko online, marketplace, web app, atau situs dengan login, pembayaran, atau database.
---

# Arsitektur

Baca `docs/site-brief.md`, `docs/stack.md`, dan file profil di `${CLAUDE_PLUGIN_ROOT}/references/profiles/` (atau `docs/profile.md` untuk profil kustom). Profil adalah titik awal, bukan hasil akhir: sesuaikan dengan jawaban user di brief.

Untuk situs tanpa backend (landing page, portfolio, company profile atau blog statis), tulis "Arsitektur: tidak diperlukan" di Progres brief dan lewati skill ini.

## Sebelum menulis

1. Kalau proyek sudah punya kode, jelajahi dulu: struktur folder, model dan migrasi yang ada, pola autentikasi, dan konvensi penamaan. Catat 5 sampai 10 file kunci yang menjadi acuan. Rancangan baru mengikuti pola yang sudah ada kecuali ada alasan kuat.
2. Daftar pertanyaan terbuka yang memengaruhi rancangan, misalnya batas ruang lingkup MVP, apa yang terjadi bila pembayaran gagal atau dibatalkan, siapa yang menyelesaikan sengketa, data apa yang wajib dan apa yang opsional, dan integrasi yang detailnya belum jelas. Tanyakan ke user dengan bahasa sederhana dan tunggu jawabannya. Jangan mengisi celah ini dengan asumsi diam-diam.
3. Kalau ada beberapa hal terpisah yang perlu diriset (misalnya beberapa bagian kode yang sudah ada, atau dokumentasi resmi penyedia pembayaran, kurir, dan email), riset itu boleh dikerjakan bersamaan oleh beberapa sub-agent, masing-masing satu topik, diluncurkan dalam satu pesan. Ikuti bagian "Pekerjaan baca saja" di `${CLAUDE_PLUGIN_ROOT}/references/parallel.md`, termasuk persetujuan kuota. Untuk satu atau dua topik kecil, kerjakan langsung tanpa sub-agent.
4. Untuk setiap keputusan besar (misalnya aliran dana, model peran, atau cara pencarian), pilih satu rekomendasi dan sebutkan satu alternatif utama beserta untung ruginya dalam satu kalimat.

## Isi docs/architecture.md

1. **Ringkasan**: satu paragraf tentang apa yang dibangun, ruang lingkup MVP, dan stack.
2. **Peran dan hak akses**: matriks peran terhadap aksi (lihat, buat, ubah, hapus, aksi khusus) per entitas. Tulis aturan kepemilikan secara eksplisit, misalnya "penjual hanya bisa mengubah produk dengan `store_id` miliknya".
3. **Model data**: diagram mermaid `erDiagram` dengan kolom penting, tipe, relasi, dan index. Terapkan aturan model data dari profil (uang bukan float, salinan harga di item order, ledger untuk saldo, soft delete).
4. **Alur status**: diagram mermaid `stateDiagram-v2` untuk setiap objek yang punya status (order, pembayaran, payout, booking), beserta siapa atau apa yang memicu setiap transisi.
5. **Route dan API**: tabel halaman (path, peran, data yang ditampilkan) dan tabel endpoint atau action (method, path atau nama, peran, input, output). Sesuaikan dengan konvensi di `docs/stack.md`.
6. **Integrasi**: tabel layanan pihak ketiga dengan tujuan, mode sandbox, nama environment variable (tanpa nilai), dan endpoint webhook. Bila ada pembayaran, rancang lapisan pembayaran sesuai `${CLAUDE_PLUGIN_ROOT}/references/integrations/payments.md`: penyedia yang dipilih di brief, aturan pemilihan penyedia, model aliran dana, dan tabel `payments` serta `payment_events`.
7. **Non-fungsional**: metode autentikasi dan sesi, rate limit, penyimpanan file, queue dan job terjadwal, email, logging dan pemantauan error, backup database, perkiraan beban.
8. **Rencana build**: daftar berurutan potongan vertikal (setiap item selesai dari database sampai UI dan test), dimulai dari fondasi (autentikasi dan peran), lalu alur inti profil, lalu fitur pendukung. Tandai setiap item sebagai `halaman` (dikerjakan dengan `build-page`), `fitur` (dikerjakan dengan `build-feature`), atau `3d` (elemen dari tabel Elemen 3D di brief, dikerjakan dengan `add-3d` setelah halaman tempatnya). Beri kolom **Bergantung pada** (item yang harus selesai lebih dulu) dan **Status**. Kolom Bergantung pada dipakai untuk menentukan item mana yang boleh dikerjakan bersamaan.

Contoh awal rencana build untuk marketplace: autentikasi dan peran, onboarding toko, kelola produk, katalog dan pencarian, keranjang, checkout dan pembayaran (sandbox), order penjual dan pengiriman, ulasan, saldo dan payout, panel admin, halaman informasi.

## Setelah ditulis

1. Tunjukkan ringkasan (peran, entitas utama, alur status, dan rencana build) ke user dengan bahasa sederhana, dan jelaskan istilah seperti tabel, relasi, atau webhook saat pertama kali muncul. Minta persetujuan; bagian yang menyangkut uang dan data pribadi wajib disetujui eksplisit.
2. Tambahkan semua nama environment variable ke daftar yang nanti dipakai `scaffold` untuk `.env.example`.
3. Centang **Arsitektur** di bagian Progres brief.
