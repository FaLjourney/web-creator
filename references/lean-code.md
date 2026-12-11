# Kode secukupnya

Aturan untuk `build-page`, `build-feature`, dan audit. Tujuannya kode yang lebih sedikit, lebih mudah dirawat, dan lebih cepat dimuat, tanpa mengurangi keamanan atau kualitas.

## Sebelum menulis

Cari semua tempat yang terkena perubahan: pemanggil fungsi, komponen yang memakai, test, konfigurasi, migrasi, dan dokumen di `docs/`. Perubahan yang hanya mengenai sebagian tempat itu akan merusak bagian lain.

## Perubahan terkecil yang lengkap

Coba urutan ini dan berhenti di langkah pertama yang cukup:

1. Tidak perlu kode: fitur tidak diminta di brief atau rencana build, atau sudah ada di proyek.
2. Pakai ulang yang sudah ada: komponen design system, helper, service, atau query yang sudah ditulis.
3. Pakai bawaan platform atau framework: elemen HTML seperti `<dialog>`, `<details>`, dan `<input type="date">`, CSS sebelum JavaScript, validasi dan auth bawaan framework, fitur database seperti constraint dan RLS.
4. Pakai dependency yang sudah terpasang.
5. Tambah dependency baru hanya bila langkah di atas tidak cukup. Sebutkan ke user alasannya, ukurannya bila dikirim ke browser, dan apakah masih aktif dirawat.
6. Tulis kode baru seminimal mungkin yang menyelesaikan seluruh kebutuhan.

Fitur yang tidak diminta tidak ditambahkan. Kalau sebuah tambahan tampak berguna, tawarkan ke user dan catat sebagai fitur lanjutan di brief.

## Tidak boleh dikurangi

Hemat berlaku pada cara, bukan pada cakupan. Yang berikut tidak pernah dipangkas demi kode yang lebih pendek: validasi input di server, cek hak akses dan kepemilikan, perlindungan data (transaksi, backup, konfirmasi sebelum menghapus), keamanan, aksesibilitas, state memuat, kosong, dan error, serta apa pun yang diminta user.

## Mencatat pintasan

Kalau sengaja memilih solusi sederhana yang punya batas, tulis komentar di kode dengan format:

```
TODO(pintasan): <batasnya>; tingkatkan bila <kondisi>
```

Contoh: `TODO(pintasan): pencarian memakai pencocokan teks biasa; ganti ke full-text search bila produk lebih dari 10.000`. Pakai sintaks komentar bahasa yang bersangkutan.

Pintasan dikumpulkan oleh audit dan ditunjukkan ke user sebelum rilis, supaya keputusan menunda itu terlihat, bukan terlupakan.

## Melapor

Setiap selesai satu halaman atau fitur, akhiri laporan ke user dengan satu atau dua kalimat tentang apa yang sengaja dilewati atau belum dicek, beserta risikonya.

## Tanda kode berlebihan (untuk audit)

- Dependency yang tidak dipakai, atau library besar untuk kebutuhan yang bisa dipenuhi bawaan platform.
- Abstraksi (interface, factory, wrapper, hook kustom) yang hanya punya satu pemakai.
- Komponen atau fungsi yang hampir sama di beberapa tempat.
- Konfigurasi, flag, atau opsi yang tidak pernah dipakai.
- Kode mati: fungsi, route, file, atau style yang tidak dirujuk.

Kecuali: lapisan pembayaran dengan adapter per penyedia sengaja dibuat sebagai antarmuka walau baru ada satu penyedia, sesuai `references/integrations/payments.md`.
