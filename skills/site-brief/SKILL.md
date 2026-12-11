---
name: site-brief
description: Menyusun brief website lewat wawancara singkat, yaitu memilih profil jenis website, menetapkan tujuan, audiens, halaman, konten, arah visual, sumber desain (kode, Figma, atau FigCraft), elemen 3D, stack (default Next.js + Supabase, atau bahasa dan framework pilihan user), dan target deploy, lalu menyimpannya ke docs/site-brief.md dan docs/stack.md. Gunakan di awal proyek website atau saat kebutuhan situs belum jelas.
argument-hint: "[deskripsi singkat website]"
---

# Brief website

Input awal: $ARGUMENTS

## 1. Baca yang sudah ada

Baca `docs/site-brief.md`, `docs/stack.md`, `README.md`, file dependency proyek (misalnya `package.json`, `composer.json`, `requirements.txt`, `pyproject.toml`, `Cargo.toml`, `go.mod`), dan isi percakapan. Jangan menanyakan hal yang sudah terjawab di sana. Kalau proyek sudah punya kode, stack-nya sudah ditentukan oleh kode itu.

## 2. Pilih profil jenis website

Baca `${CLAUDE_PLUGIN_ROOT}/references/profiles/README.md`, pilih profil yang paling cocok (atau gabungan), lalu baca file profilnya. Untuk jenis yang tidak ada di daftar, ikuti bagian "Jenis yang tidak ada di daftar" di README itu. Sebutkan ke user profil yang dipilih dan alasannya dalam satu kalimat.

## 3. Wawancara

Tanyakan hanya yang belum diketahui, maksimal 4 pertanyaan per pesan, diurutkan dari yang paling menentukan. Pakai pilihan ganda bila jawabannya bisa ditebak (tool pertanyaan pilihan ganda bila tersedia), karena lebih mudah dijawab pemula. Gabungkan:

- Pertanyaan umum: tujuan utama dan aksi yang paling diharapkan dari pengunjung, audiens dan bahasa konten, materi yang sudah ada (logo, warna, foto, teks, domain), contoh situs yang disukai dan tidak disukai.
- Bagian "Pertanyaan brief tambahan" dari profil.
- Sumber desain: "Apakah tampilan website sudah pernah didesain, misalnya di Figma, FigCraft, atau berupa gambar? Kalau belum, saya buatkan desainnya langsung sebagai kode." Jawaban yang mungkin: belum ada (default), Figma, FigCraft, atau gambar. Kalau Figma, minta link frame sesuai `${CLAUDE_PLUGIN_ROOT}/references/integrations/figma.md`. Kalau FigCraft, minta lokasi file dan nama frame sesuai `${CLAUDE_PLUGIN_ROOT}/references/integrations/figcraft.md`. Kalau gambar, minta user meletakkan filenya di folder proyek.
- Elemen 3D: "Apakah ada bagian yang perlu tampil 3D, misalnya produk yang bisa diputar? Kebanyakan website tidak butuh ini." Kalau ya, catat halaman, tujuan, dan apakah user sudah punya file modelnya. Detailnya dikerjakan skill `add-3d`.

Pertanyaan stack ditanyakan terpisah di langkah 4. Tulis pertanyaan dengan bahasa sederhana dan beri contoh jawaban, karena user bisa jadi pemula. Kalau user tidak tahu jawabannya, pakai default dari profil dan catat sebagai asumsi. Sisa pertanyaan boleh ditanyakan di pesan berikutnya.

## 4. Tentukan stack bersama user

Stack ditentukan dari jawaban user, bukan diasumsikan plugin. Banyak user tidak tahu istilah seperti stack, frontend, atau backend, jadi jangan memulai dengan pertanyaan teknis. Kalau stack sudah jelas dari kode yang ada atau dari percakapan, langsung ke langkah 4d.

Baca `${CLAUDE_PLUGIN_ROOT}/references/stacks/README.md` sebagai bahan, lalu ikuti jalur di bawah.

### 4a. Pertanyaan pembuka

Ajukan satu pertanyaan dengan bahasa sehari-hari, misalnya: "Untuk teknologi pembuatnya, kamu sudah punya pilihan (misalnya bahasa pemrograman atau framework tertentu), atau mau saya pilihkan yang paling cocok berdasarkan kebutuhanmu?"

Sediakan dua pilihan: **Pilihkan untuk saya** dan **Saya sudah punya pilihan**. Kalau tool pertanyaan pilihan ganda tersedia, pakai itu. Jawaban seperti "tidak tahu", "terserah", "bingung", atau "apa itu stack?" dianggap **Pilihkan untuk saya**.

### 4b. Jalur "Pilihkan untuk saya"

Jangan menanyakan frontend, backend, framework, database, atau bahasa pemrograman. Tanyakan kebutuhan dengan bahasa sehari-hari, hanya yang belum terjawab di langkah 3 (maksimal 6 pertanyaan, beri contoh jawaban):

1. Apakah pengunjung perlu membuat akun dan masuk?
2. Apakah website menerima pembayaran? Kalau ya, pembelinya dari negara mana saja?
3. Siapa yang akan mengubah isi website setelah jadi: kamu sendiri, tim yang tidak paham coding, atau developer?
4. Perkiraan pengunjung atau transaksi di awal: puluhan, ratusan, atau ribuan per hari?
5. Anggaran bulanan untuk hosting dan layanan: ingin gratis dulu, kecil, atau tidak masalah?
6. Pengalaman coding: belum pernah, pemula, atau sudah terbiasa? Kalau sudah, bahasa apa yang dikuasai?

Lalu usulkan **satu** stack lengkap dalam tabel: setiap lapisan yang relevan (tampilan website, logic di server, database, login, penyimpanan file, pembayaran, hosting) dengan pilihan dan alasan satu kalimat yang dikaitkan dengan jawaban user. Contoh alasan: "Supabase untuk database dan login, karena kamu butuh akun pengguna tanpa harus mengurus server sendiri." Sebutkan secara umum lapisan mana yang punya paket gratis dan mana yang nanti berbayar, dan sarankan user mengecek harga terbaru. Minta konfirmasi. Kalau user ingin mengganti satu lapisan, ganti lapisan itu saja.

Dasar pemilihan:
- Tanpa alasan khusus: Next.js + Supabase (`nextjs-supabase.md`) untuk profil yang butuh backend, Next.js saja (`nextjs.md`) untuk situs tanpa backend.
- User sudah menguasai satu bahasa: utamakan stack di bahasa itu bila cocok untuk profilnya (misalnya PHP ke Laravel, Python ke Django).
- Isi website akan diubah orang yang tidak paham coding: sertakan cara mengelola konten (panel admin atau CMS).
- Pembayaran: penyedia yang mendukung negara pembeli dan negara usaha user. Ikuti `${CLAUDE_PLUGIN_ROOT}/references/integrations/payments.md`.
- Anggaran nol: pilih layanan dengan paket gratis dan sebutkan batasannya.

### 4c. Jalur "Saya sudah punya pilihan"

Tanyakan per lapisan yang relevan untuk profil ini (tampilan website atau framework, logic di server, database, login, penyimpanan file, pembayaran, hosting). Untuk setiap lapisan, beri satu kalimat penjelasan awam tentang fungsinya dan dua atau tiga contoh pilihan populer dari tabel "Lapisan stack". User boleh menjawab bebas, termasuk bahasa atau framework yang tidak ada di daftar.

- Pakai jawaban user apa adanya.
- Lapisan yang dijawab "tidak tahu" atau tidak dijawab diisi rekomendasi, dengan alasan satu kalimat, dan dicatat sebagai rekomendasi di brief.
- Kalau pilihan user lemah untuk profilnya, jelaskan risikonya sekali beserta alternatif, lalu ikuti keputusan user.

### 4d. Tulis docs/stack.md

- Kombinasi yang cocok dengan satu panduan: salin panduannya.
- Kombinasi beberapa panduan: gabungkan bagian yang relevan dan tambahkan bagian "Integrasi".
- Stack tanpa panduan: cari dokumentasi resmi terbaru, lalu isi `${CLAUDE_PLUGIN_ROOT}/references/stacks/_template.md` dengan sumber untuk setiap perintah.
- Bila ada pembayaran, baca `${CLAUDE_PLUGIN_ROOT}/references/integrations/payments.md` dan tanyakan pertanyaan di sana yang belum terjawab.

Setelah stack ditetapkan, isi tabel Stack di brief (termasuk kolom "Dipilih user atau rekomendasi") dan jelaskan ke user dalam dua atau tiga kalimat sederhana bagian mana mengerjakan apa.

## 5. Tulis docs/site-brief.md

Pakai template di bawah. Isi sitemap awal dari bagian "Halaman" di profil, lalu buang atau tambah sesuai jawaban user. Tunjukkan ringkasannya ke user dan minta konfirmasi sebelum tahap berikutnya.

~~~markdown
# Brief: <nama situs>

## Profil
- Profil utama:
- Bagian dari profil lain:
- Ruang lingkup: MVP | lengkap

## Tujuan
- Tujuan utama:
- Aksi utama pengunjung (CTA):
- Ukuran sukses:

## Audiens
- Siapa:
- Bahasa konten:
- Perangkat dominan:

## Peran pengguna (bila ada login)
| Peran | Bisa melakukan |
|---|---|

## Sitemap
| Halaman | Path | Isi utama | Peran yang bisa akses | Status |
|---|---|---|---|---|

## Fitur
- MVP:
- Lanjutan (setelah MVP):

## Konten dan aset
- Sudah tersedia:
- Perlu dibuat (sementara memakai draf bertanda TODO(konten)):

## Arah visual
- Kesan yang dituju (3 kata):
- Warna brand:
- Referensi disukai / tidak disukai:

## Sumber desain
- Sumber: kode langsung (default) | Figma | FigCraft | gambar
- Figma: link frame per halaman. FigCraft: lokasi file .figcraft dan nama frame per halaman. Gambar: lokasi file:

## Elemen 3D
| Elemen | Halaman | Tujuan | File model sudah ada? | Status |
|---|---|---|---|---|
(kosongkan bila tidak ada)

## Stack (dipilih user; detail di docs/stack.md)
| Lapisan | Pilihan | Dipilih user atau rekomendasi |
|---|---|---|
| Framework web | | |
| Logic server | | |
| Database | | |
| Login | | |
| Penyimpanan file | | |
| Pembayaran | | |
| Hosting | | |

## Integrasi lain
- Kurir, email, analitik, dan lainnya:
- Domain:

## Asumsi
-

## Progres
- [x] Brief
- [ ] Arsitektur (atau: tidak diperlukan)
- [ ] Scaffold
- [ ] Design system
- [ ] Halaman dan fitur
- [ ] Review
- [ ] Deploy
~~~
