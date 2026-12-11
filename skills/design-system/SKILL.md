---
name: design-system
description: Menetapkan design system situs, yaitu token warna, tipografi, spacing, radius, komponen dasar, dan komponen khas jenis website (misalnya kartu produk untuk marketplace atau tabel data untuk web app), dengan cara yang sesuai stack proyek. Gunakan setelah scaffold dan sebelum membangun halaman, atau saat tampilan situs terasa tidak konsisten.
---

# Design system

Tujuannya tampilan yang konsisten dan punya karakter sendiri, bukan template generik. Baca `docs/site-brief.md`, `docs/stack.md` (bagian UI dan styling), dan file profil website yang disebut di brief (di `${CLAUDE_PLUGIN_ROOT}/references/profiles/`, atau `docs/profile.md`).

## Bila sumber desain Figma, FigCraft, atau gambar

Cek bagian **Sumber desain** di brief. Kalau Figma, ikuti bagian "Tahap design system" di `${CLAUDE_PLUGIN_ROOT}/references/integrations/figma.md`. Kalau FigCraft, ikuti bagian yang sama di `${CLAUDE_PLUGIN_ROOT}/references/integrations/figcraft.md`. Untuk keduanya, token dan arah visual diambil dari desain, bukan diusulkan ulang, dan aturan kontras serta komponen di bawah tetap berlaku. Kalau gambar, baca gambarnya, turunkan warna, font, spacing, dan bentuk dari sana, lalu tunjukkan hasilnya ke user untuk dikonfirmasi. Langkah 1 di bawah dilewati untuk ketiga sumber ini.

## 1. Rumuskan arah visual dalam dua langkah

Kalau skill `frontend-design` tersedia di sesi (lihat `${CLAUDE_PLUGIN_ROOT}/references/companions.md`), pakai untuk langkah ini. Aturan token, kontras, dan komponen di bawah tetap berlaku.

1. **Rencana ringkas** dari bagian **Arah visual** dan subjek situs di brief: 4 sampai 6 warna inti bernama dengan nilai hex, keluarga font dan perannya, konsep layout dalam satu kalimat ditambah wireframe ASCII sederhana untuk halaman utama, perataan teks, dan 2 sampai 3 prinsip yang membuat situs ini berbeda.
2. **Cek terhadap brief**: tandai bagian rencana yang akan sama saja untuk situs sejenis mana pun, lalu ganti dengan pilihan yang berasal dari subjek, audiens, atau materi brand user. Sebutkan apa yang diganti dan alasannya.

Tunjukkan rencana yang sudah dicek ke user sebelum menulis kode. Pilih satu elemen yang paling berkesan (misalnya foto produk, tipografi judul, atau satu ilustrasi) dan buat elemen lain tetap tenang.

## 2. Token

Definisikan semua token di satu tempat dengan mekanisme dari `docs/stack.md`: konfigurasi Tailwind sesuai versi terpasang bila stack memakai Tailwind, atau CSS custom properties di `:root` bila tidak.

- **Warna**: background, foreground, muted, border, primary dan pasangan teksnya, accent, serta status (success, warning, danger, info). Setiap pasangan teks dan latar harus punya kontras minimal 4.5:1, atau 3:1 untuk teks besar. Hitung rasionya, jangan menebak.
- **Tipografi**: maksimal 2 keluarga font, dimuat dengan cara di `docs/stack.md` agar tidak terjadi layout shift. Skala ukuran 6 sampai 8 langkah, line-height teks isi 1.5 sampai 1.7, lebar baris 60 sampai 75 karakter.
- **Spacing dan radius**: satu skala konsisten (misalnya kelipatan 4px) dan satu nilai radius utama.
- **Mode gelap**: hanya jika brief memintanya.

## 3. Komponen

Buat komponen dengan mekanisme komponen stack (komponen React, Vue, Svelte, atau Astro; komponen Blade; partial template Django; atau pola HTML yang didokumentasikan untuk situs statis), di lokasi yang ditentukan `docs/stack.md`.

- **Dasar** (semua situs): Button (varian primary, secondary, ghost; ukuran sm, md, lg; state hover, focus-visible, disabled, loading), Container, Section, Heading, Card, Navbar responsif dengan menu mobile yang bisa dipakai keyboard dan memakai `aria-expanded`, Footer.
- **Form** (bila ada form): Input, Select, Textarea, Checkbox, dan Radio dengan label terlihat, teks bantuan, dan pesan error yang terhubung lewat `aria-describedby`.
- **Aplikasi** (profil dengan login): Table atau DataTable, Badge status, Alert, Toast, Dialog konfirmasi, Pagination, EmptyState, Skeleton.
- **Khas profil**: semua komponen di bagian "Komponen UI khas" pada profil, misalnya ProductCard, Price, dan OrderTimeline untuk marketplace.

Setiap komponen memakai HTML semantik, punya fokus yang terlihat, dan tidak menyampaikan makna hanya lewat warna.

## 4. Dokumentasi

Tulis `docs/design-system.md` berisi arah visual, tabel token, daftar komponen, dan contoh pemakaiannya. Opsional: halaman `/styleguide` yang menampilkan semua komponen, diberi `noindex` dan tidak dimasukkan ke sitemap.

## Revisi arah visual

User sering memberi masukan dalam bahasa sehari-hari setelah melihat hasilnya. Terjemahkan ke perubahan token dan komponen, bukan perubahan per halaman, agar seluruh situs tetap konsisten:

| Masukan user | Yang diubah |
|---|---|
| "Kurang berani", "kurang menonjol" | Perbesar beda ukuran judul dan isi, buat satu warna aksen lebih kuat, perbesar elemen paling berkesan. Tetap satu titik fokus per halaman |
| "Terlalu ramai", "terlalu norak" | Kurangi jumlah warna aksen, hapus dekorasi yang tidak membawa informasi, tambah ruang kosong, ringankan bobot font judul |
| "Warnanya kurang hidup" atau "terlalu mencolok" | Atur ulang palet di token: kejenuhan dan terang-gelap warna aksen serta latar. Hitung ulang kontras |
| "Tulisannya kurang enak dibaca" | Ukuran teks isi, line-height, lebar baris, atau pasangan font |
| "Terlalu sesak" atau "terlalu renggang" | Skala spacing dan padding komponen |
| "Kurang hidup" atau "animasinya berlebihan" | Satu momen gerak yang disengaja, misalnya saat halaman dibuka atau sebagai respons aksi; hormati `prefers-reduced-motion` |

Untuk setiap revisi: tunjukkan screenshot sebelum dan sesudah bila tool browser tersedia, hitung ulang kontras, dan catat perubahan beserta alasannya di `docs/design-system.md`. Kalau sumber desainnya Figma atau FigCraft, tanyakan dulu apakah revisi dilakukan di file desain atau langsung di kode, karena keduanya akan berbeda setelah itu.

## Hindari

Pilihan di bawah sering muncul di situs buatan AI karena merupakan bawaan, bukan keputusan. Pakai hanya bila brief memintanya.

- Gradien ungu-biru, teks bergradien, efek glow, dan kaca buram di banyak elemen.
- Semua konten dipotong menjadi kartu identik dengan radius dan bayangan yang sama.
- Label huruf kapital berjarak lebar di atas setiap judul, satu kata yang diwarnai berbeda di setiap judul, dan panah di akhir setiap tombol.
- Penomoran 01, 02, 03 untuk konten yang bukan urutan langkah.
- Emoji sebagai ikon, angka statistik atau testimoni karangan, dan animasi masuk di setiap section.
- Semua teks rata tengah, dan nilai warna atau ukuran yang ditulis langsung di luar token.

Setelah selesai, jalankan perintah build dari `docs/stack.md`, lalu centang **Design system** di bagian Progres brief.
