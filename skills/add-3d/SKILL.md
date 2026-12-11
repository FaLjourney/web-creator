---
name: add-3d
description: Menambahkan elemen 3D opsional ke website, misalnya model produk yang bisa diputar, hero 3D, atau adegan interaktif, dari file model user (termasuk file .blend yang diekspor lewat Blender mode headless), Blender lewat MCP bila tersedia, atau aset berlisensi, lalu mengekspor ke GLB, mengecilkan ukurannya, dan menampilkannya di stack proyek dengan tampilan pengganti untuk perangkat lemah. Gunakan saat brief mencantumkan elemen 3D, atau user meminta model 3D di sebuah halaman.
argument-hint: "[elemen 3D dan halamannya]"
---

# Menambahkan elemen 3D

Permintaan: $ARGUMENTS (kosong = item 3D berikutnya yang belum selesai di bagian **Elemen 3D** pada `docs/site-brief.md`).

Baca `${CLAUDE_PLUGIN_ROOT}/references/integrations/3d.md` sebelum mulai. File itu berisi tingkat elemen 3D, sumber model, aturan Blender, perintah optimasi, patokan ukuran, cara tampil per stack, tampilan pengganti, dan checklist. Baca juga `docs/site-brief.md`, `docs/stack.md`, `docs/design-system.md`, dan `docs/3d.md` bila sudah ada.

## 1. Pastikan 3D memang perlu

Tanyakan atau ambil dari brief: di halaman mana, untuk apa, dan apa yang dilakukan pengunjung dengan elemen itu. Kalau tujuannya hanya hiasan, jelaskan sekali biayanya (unduhan lebih besar, HP cepat panas, baterai) dan tawarkan alternatif yang lebih ringan. Ikuti keputusan user.

Tentukan tingkatnya (A model tunggal, B adegan kustom, C pengalaman penuh) dan cara tampilnya sesuai stack di `docs/stack.md`. Jelaskan pilihan itu ke user dalam satu atau dua kalimat sederhana.

## 2. Dapatkan model

Ikuti urutan sumber di file rujukan:

1. File dari user. Minta user meletakkan file di folder proyek, bukan mengirim tautan ke layanan yang butuh login. Kalau filenya `.blend` atau format lain selain GLB dan Blender terpasang, konversi lewat mode headless sesuai bagian "Blender tanpa MCP (mode headless)", tanpa perlu MCP.
2. Blender lewat MCP, untuk membuat atau mengubah model. Periksa apakah ada tool Blender di sesi ini. Kalau tidak ada, beri tahu user bahwa jalur ini butuh MCP Blender yang dipasang sendiri (lihat README plugin), lalu tawarkan sumber lain. Jangan memasang MCP, add-on, atau paket sistem atas nama user. Kalau ada, ikuti bagian "Bekerja dengan Blender lewat MCP", termasuk meminta user menyimpan pekerjaannya dulu.
3. Sculta lewat MCP untuk benda geometris sederhana (kemasan, perabot, logo atau teks 3D), bila tool-nya ada di sesi. Ikuti bagian "Model dari kode dengan Sculta", termasuk larangan memasang paketnya ke website.
4. Pustaka aset atau layanan pembuat model, dengan sumber dan lisensi dicatat.

Hasil tahap ini: satu file GLB dan satu gambar poster.

## 3. Optimasi

1. Jalankan `inspect` dari glTF Transform dan catat ukuran awal, jumlah segitiga, dan ukuran tekstur.
2. Jalankan `optimize` dengan kompresi yang didukung cara tampil terpilih.
3. Bandingkan hasilnya dengan patokan di file rujukan. Kalau masih terlalu besar, laporkan ke user dengan pilihan perbaikannya. Jangan diam-diam menurunkan kualitas sampai bentuknya rusak.
4. Simpan file sumber dan file hasil di lokasi yang dicatat di `docs/stack.md`. Optimasi juga gambar poster dengan cara optimasi gambar di stack.

## 4. Tampilkan di halaman

- Pasang paket yang dibutuhkan dengan package manager di `docs/stack.md`, dengan versi yang dikunci. Baca dokumentasi resmi versi terpasang sebelum menulis kode.
- Buat satu komponen atau partial 3D yang bisa dipakai ulang, di lokasi komponen dari `docs/stack.md`, dan catat di `docs/design-system.md`.
- Terapkan semua aturan di bagian "Menampilkan di website", "Tampilan pengganti untuk perangkat lemah", dan "Aksesibilitas" pada file rujukan: poster dulu, dimuat lazy hanya di browser, pixel ratio dibatasi, `prefers-reduced-motion` dihormati, dan informasi penting tetap berupa teks HTML.
- Warna latar, pencahayaan, dan kontrol mengikuti token design system.

## 5. Uji

Jalankan pengujian di file rujukan: build dan lint, Lighthouse sebelum dan sesudah, mode mobile yang diperlambat, jalur pengganti, dan reduced motion. Kalau tersedia tool browser (misalnya MCP Playwright), buka halaman dan pastikan poster tampil, model termuat, dan halaman tetap bisa di-scroll di lebar 360 px.

## 6. Catat dan laporkan

1. Isi atau perbarui `docs/3d.md` dengan tabel dari file rujukan.
2. Ubah status item 3D di brief atau rencana build menjadi selesai.
3. Laporkan ke user dengan bahasa sederhana: ukuran sebelum dan sesudah, cara kerja tampilan pengganti, dan dampaknya ke skor performa.
