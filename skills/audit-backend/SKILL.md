---
name: audit-backend
description: Mengaudit sisi back-end website dalam stack apa pun, yaitu login dan sesi, hak akses termasuk aturan akses per baris di database, validasi input, rahasia yang bocor, webhook dan alur pembayaran, integritas data dan migrasi, penanganan error dan log, rate limit, serta dependency, lalu melaporkan temuan dari yang paling parah dengan penjelasan awam tanpa mengubah kode. Gunakan sebelum rilis, setelah membangun fitur login, uang, atau data pribadi, atau saat user minta cek keamanan server.
argument-hint: "[fitur atau area, kosong = seluruh back-end]"
---

# Audit back-end

Cakupan: $ARGUMENTS (kosong = seluruh back-end).

Audit ini hanya membaca dan melapor. Jangan mengubah kode, menjalankan migrasi, mengubah data, atau mengirim request ke layanan production. Perbaikan dikerjakan setelah user melihat laporan dan memintanya, atau lewat skill `site-review`.

## 1. Baca konteks

Baca `docs/site-brief.md`, `docs/stack.md`, `docs/architecture.md` (peran, model data, alur status, route dan API, integrasi), dan file profil di `${CLAUDE_PLUGIN_ROOT}/references/profiles/` (atau `docs/profile.md`). Bila ada pembayaran, baca juga `${CLAUDE_PLUGIN_ROOT}/references/integrations/payments.md`. Semua perintah diambil dari `docs/stack.md`.

Situs tanpa backend (statis): audit tetap dijalankan dalam versi ringan, yaitu rahasia di repo, form yang mengirim data ke layanan luar, dan header keamanan dari hosting. Sebutkan di laporan bahwa bagian lain tidak berlaku.

## 2. Cek otomatis

Jalankan yang tersedia dan catat hasilnya apa adanya, termasuk yang gagal dijalankan:

- Seluruh test, terutama test akses ditolak dan kasus tepi dari `build-feature`.
- Pemeriksaan kerentanan dependency dengan alat ekosistemnya (misalnya `npm audit --omit=dev`, `composer audit`, `pip-audit`, atau `cargo audit`).
- Migrasi bisa dijalankan ulang dari nol di database lokal (misalnya `supabase db reset`, `php artisan migrate:fresh`, atau `python manage.py migrate` di database kosong). Jangan pernah menjalankannya terhadap database production.
- Untuk Supabase: advisor keamanan dan performa database lewat MCP Supabase bila terpasang (terhubung ke proyek development), CLI, atau dashboard, terutama tabel tanpa RLS. Advisor hanya dibaca; perbaikannya lewat migrasi di repo, bukan perubahan langsung di database.
- Kalau hook security-guidance aktif dan sempat memberi peringatan selama proyek dibangun, pastikan polanya sudah diperbaiki di kode.
- Pencarian rahasia di repo dan riwayat Git: file `.env` yang ter-commit (`git ls-files`), serta pola kunci seperti `sk_live_`, `xnd_production_`, `sb_secret_`, `service_role`, `whsec_`, dan `-----BEGIN`. Kalau alat pemindai rahasia seperti gitleaks sudah terpasang, pakai juga.

## 3. Review independen

Delegasikan pemeriksaan kode ke agent `web-creator:backend-auditor` agar penilaiannya tidak terpengaruh konteks pembuatan. Berikan path proyek, cakupan audit, dan hasil cek otomatis.

## 4. Checklist

- **Login dan sesi**: password di-hash oleh mekanisme bawaan framework atau layanan auth, cookie sesi `HttpOnly`, `Secure`, dan `SameSite`, token reset password berumur pendek dan sekali pakai, logout menghapus sesi, pengecekan login dilakukan di server (untuk Supabase: `getClaims()` atau `getUser()`, bukan hanya `getSession()`).
- **Hak akses**: setiap endpoint, server action, dan query memeriksa peran **dan** kepemilikan (tidak bisa membuka data orang lain dengan mengganti ID di URL), sesuai matriks di `docs/architecture.md`. Area admin dilindungi di server. Untuk database dengan aturan akses per baris (misalnya RLS di Supabase): aktif di setiap tabel, policy terpisah per aksi, `with check` pada insert dan update, policy storage untuk file privat, dan fungsi `security definer` dengan `search_path` yang dikunci.
- **Validasi input**: semua input divalidasi di server dengan skema; field yang boleh diisi dibatasi (tidak ada mass assignment); upload dicek tipe dan ukurannya; query memakai ORM atau parameter, bukan string gabungan; URL dari pengguna tidak dipakai untuk request server tanpa daftar tujuan yang diizinkan.
- **Rahasia**: kunci hanya di environment variable server, tidak di repo, tidak di kode klien, dan tidak memakai awalan variabel yang dikirim ke browser. `.env` di-ignore dan `.env.example` tanpa nilai. Kunci production tidak dipakai di lokal.
- **Pembayaran dan webhook** (bila ada): semua butir checklist di `payments.md`, terutama signature webhook diverifikasi, event diproses idempoten, jumlah dihitung ulang di server, status pembayaran hanya berubah dari webhook atau pengecekan server, dan refund atau payout dibatasi peran.
- **Integritas data dan migrasi**: semua perubahan skema lewat migrasi yang tersimpan di repo; foreign key, unique, not null, dan check constraint sesuai `docs/architecture.md`; uang sebagai integer atau decimal; perubahan stok, saldo, dan status order dalam transaksi; index untuk kolom filter dan relasi; seeder tidak berisi data pribadi asli.
- **Error dan log**: pengguna tidak melihat stack trace atau pesan database; mode debug mati di production; log tidak mencatat password, token, nomor kartu, atau data pribadi lengkap; ada pemantauan error.
- **Rate limit dan penyalahgunaan**: login, daftar, reset password, OTP, form publik, dan endpoint mahal dibatasi; daftar data memakai paginasi dengan batas maksimal; form publik punya perlindungan bot bila dibutuhkan.
- **Header, CORS, dan CSRF**: CORS tidak memakai `*` untuk request dengan kredensial; form berbasis cookie dilindungi CSRF; header keamanan (misalnya CSP, HSTS, `X-Content-Type-Options`, `frame-ancestors`) diatur di server atau hosting.
- **Job dan queue**: job idempoten, punya batas retry, dan kegagalannya tercatat.
- **Data pribadi**: hanya data yang perlu yang disimpan, akses ke data pribadi dibatasi peran, dan ada cara menghapus akun atau data bila diminta pengguna.
- **Kode secukupnya**: tanda kode berlebihan di `${CLAUDE_PLUGIN_ROOT}/references/lean-code.md`. Kumpulkan semua `TODO(pintasan)` di back-end; masukkan sebagai Penting bila kondisi peningkatannya sudah terpenuhi atau pintasannya menyentuh keamanan atau uang, selain itu sebagai Saran.
- **Khusus profil**: butir "Checklist review tambahan" pada profil yang berkaitan dengan server, data, dan uang.

## 5. Laporan

Tulis laporan ke `docs/audit/backend-<YYYY-MM-DD>.md`:

1. Ringkasan: cakupan, hasil cek otomatis, jumlah temuan per kategori, dan cek yang tidak bisa dijalankan.
2. Temuan, dikelompokkan dan diurutkan dari yang paling parah:
   - **Kritis**: bisa membocorkan data, mengambil alih akun, memanipulasi uang atau stok, atau merusak data.
   - **Penting**: celah yang butuh kondisi tertentu, atau masalah keandalan yang nyata (migrasi tidak bisa diulang, error tidak tercatat).
   - **Saran**: penguatan tambahan.
3. Setiap temuan berisi: lokasi (`path:baris`), masalahnya, skenario penyalahgunaan dalam bahasa sehari-hari (misalnya "pembeli lain bisa melihat alamat pembeli ini dengan mengganti angka di URL"), cara memperbaikinya, dan perkiraan usaha (kecil, sedang, besar).

Jangan pernah menulis nilai rahasia di laporan atau di chat; cukup lokasi dan beberapa karakter awalnya. Kalau ada kunci yang terlanjur bocor ke repo, temuan itu Kritis dan sarankan user mengganti (rotate) kunci tersebut di dashboard penyedianya, karena menghapus dari kode saja tidak cukup.

Tandai dugaan yang belum diverifikasi sebagai "perlu dicek manual". Lalu tunjukkan ringkasan ke user dan tanyakan temuan mana yang ingin diperbaiki. Kalau dipanggil dari `site-review`, kembalikan laporan ke alur itu.
