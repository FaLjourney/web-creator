---
name: build-page
description: Membangun satu halaman atau section website dari sitemap atau rencana build memakai komponen design system, responsif, aksesibel, dan lengkap dengan metadata SEO, dalam stack apa pun. Gunakan saat user minta membuat atau mengubah halaman seperti beranda, tentang, layanan, katalog, detail produk, harga, kontak, atau blog.
argument-hint: "[nama halaman atau path]"
---

# Membangun halaman

Halaman yang diminta: $ARGUMENTS (kosong = item `halaman` berikutnya yang belum selesai di rencana build `docs/architecture.md`, atau di sitemap `docs/site-brief.md` untuk situs tanpa arsitektur).

## Sebelum menulis kode

1. Baca entri halaman di brief atau arsitektur, `docs/design-system.md`, `docs/stack.md`, dan bagian yang relevan di file profil (di `${CLAUDE_PLUGIN_ROOT}/references/profiles/`, atau `docs/profile.md`).
2. Susun outline section dari atas ke bawah beserta tujuan tiap section. Untuk halaman pemasaran, pakai alur janji atau masalah, bukti, detail, lalu CTA. Untuk halaman aplikasi, tentukan data yang ditampilkan, aksi yang tersedia per peran, serta state loading, kosong, dan error.
3. Kalau sumber desain di brief adalah Figma atau FigCraft dan halaman ini punya frame, ikuti bagian "Tahap halaman" di `${CLAUDE_PLUGIN_ROOT}/references/integrations/figma.md` atau `${CLAUDE_PLUGIN_ROOT}/references/integrations/figcraft.md`; outline diambil dari frame. Kalau sumbernya gambar, pakai gambar halaman itu sebagai acuan.
4. Kalau halaman ini punya elemen di tabel **Elemen 3D** brief, bangun halamannya dulu dengan kotak poster sebagai tempatnya, lalu kerjakan elemen itu dengan skill `add-3d`.
5. Pendamping bila tersedia (lihat `${CLAUDE_PLUGIN_ROOT}/references/companions.md`): `dashboard-design` untuk halaman dashboard atau panel admin, dan `modern-web-guidance` sebelum membuat komponen interaktif seperti dialog, popover, form kompleks, atau animasi.
6. Untuk halaman pertama, tunjukkan outline ke user dulu. Halaman berikutnya boleh langsung dikerjakan kecuali user minta meninjau.

## Mode paralel

Kalau user minta beberapa halaman sekaligus, atau `$ARGUMENTS` berisi lebih dari satu halaman, halaman yang tidak saling bergantung boleh dibangun bersamaan oleh agent `web-creator:page-builder`. Ikuti `${CLAUDE_PLUGIN_ROOT}/references/parallel.md`:

1. Pastikan design system sudah selesai dan outline halaman pertama sudah ditunjukkan ke user (langkah 6 di atas).
2. Petakan file tiap halaman. Komponen bersama yang dibutuhkan lebih dari satu halaman dibuat dulu di sesi utama.
3. Minta persetujuan kuota bila belum pernah, lalu luncurkan paling banyak 4 page-builder dalam satu pesan, masing-masing dengan daftar file dan kriteria selesainya.
4. Setelah semua selesai, sesi utama menjalankan langkah "Setelah halaman selesai" untuk setiap halaman: build dan lint, cek tampilan di browser, lalu status.

Halaman dengan elemen 3D dibangun dengan kotak poster; elemen 3D-nya dikerjakan dengan `add-3d` di sesi utama setelah batch.

## Aturan implementasi

- Letakkan file sesuai tabel Struktur folder di `docs/stack.md`.
- Ikuti `${CLAUDE_PLUGIN_ROOT}/references/lean-code.md`: pakai bawaan HTML dan CSS sebelum JavaScript atau library baru, jangan menambah section atau fitur yang tidak ada di brief, dan tandai pintasan dengan `TODO(pintasan)`.
- Pakai komponen dan token yang sudah ada. Komponen baru yang akan dipakai ulang ditambahkan ke design system dan dicatat di `docs/design-system.md`.
- Mobile-first. Cek di lebar 360, 768, dan 1280 px; tidak boleh ada scroll horizontal.
- Satu `<h1>` per halaman, heading berurutan tanpa lompat level, dan landmark `header`, `nav`, `main`, `footer`.
- Gambar dioptimasi dengan cara di `docs/stack.md`, dengan ukuran yang jelas, `alt` yang bermakna (kosong untuk gambar dekoratif), dan prioritas muat untuk gambar di atas fold.
- Halaman aplikasi punya semua state: memuat, kosong, error, tanpa izin akses, teks sangat panjang, dan data sangat banyak. Tidak ada jalan buntu tanpa langkah berikutnya.
- Tahan kondisi nyata: tombol kirim dinonaktifkan selama proses agar tidak terkirim dua kali, gambar yang gagal dimuat punya pengganti, nama dan judul yang sangat panjang tidak merusak layout, angka, mata uang, dan tanggal diformat sesuai bahasa konten, dan bila situs multi-bahasa, teks terjemahan yang lebih panjang tetap muat.
- Copy: tombol menyebut apa yang terjadi ("Simpan perubahan", bukan "Submit"); satu aksi memakai nama yang sama di seluruh alur; pesan error menjelaskan apa yang salah dan cara memperbaikinya; state kosong mengajak pengguna bertindak; tanpa kata pengisi.
- Teks memakai konten asli dari user. Kalau belum ada, tulis draf realistis sesuai brief dan tandai dengan komentar `TODO(konten)`. Jangan memakai lorem ipsum.
- Halaman yang butuh login memeriksa sesi dan peran di server, bukan hanya menyembunyikan tautan.
- Data dinamis diambil di server bila halaman perlu SEO (katalog, detail produk, artikel).
- Link eksternal yang membuka tab baru diberi `rel="noopener noreferrer"`.
- SEO per halaman dengan cara di `docs/stack.md`: title unik (maksimal sekitar 60 karakter), meta description (maksimal sekitar 160 karakter), canonical, Open Graph, dan structured data bila profil memintanya. Halaman di area login diberi `noindex`.

## Setelah halaman selesai

1. Perintah build dan lint dari `docs/stack.md` lolos.
2. Kalau tersedia tool browser (misalnya MCP Playwright, lihat `${CLAUDE_PLUGIN_ROOT}/references/companions.md`), buka halaman di dev server, ambil screenshot di lebar mobile dan desktop, lalu nilai hasilnya seperti desainer: apakah aksi utama jelas, hierarki terbaca, dan tidak ada tanda tampilan generik dari daftar "Hindari" di design system. Perbaiki sebelum lanjut. Kalau tidak ada tool browser, katakan ke user bahwa tampilan belum dilihat langsung. Untuk sumber desain Figma atau FigCraft, bandingkan dengan gambar frame-nya.
3. Ubah Status halaman itu di rencana build atau sitemap menjadi selesai. Setelah semua item halaman dan fitur selesai, centang **Halaman dan fitur** di bagian Progres brief.
