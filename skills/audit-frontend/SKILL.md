---
name: audit-frontend
description: Mengaudit sisi front-end website dalam stack apa pun, yaitu aksesibilitas, performa, SEO, responsif, konten, kesesuaian dengan design system dan sumber desain, keamanan di browser, dan elemen 3D, lalu melaporkan temuan dari yang paling parah dengan penjelasan awam tanpa mengubah kode. Gunakan sebelum rilis, setelah mengubah tampilan, atau saat user minta cek kualitas tampilan situs.
argument-hint: "[halaman atau path, kosong = seluruh situs]"
---

# Audit front-end

Cakupan: $ARGUMENTS (kosong = seluruh situs).

Audit ini hanya membaca dan melapor. Jangan mengubah kode, memasang paket ke proyek, atau menjalankan migrasi. Perbaikan dikerjakan setelah user melihat laporan dan memintanya, atau lewat skill `site-review`.

## 1. Baca konteks

Baca `docs/site-brief.md` (profil, sumber desain, tabel Elemen 3D), `docs/stack.md`, `docs/design-system.md`, `docs/architecture.md` bila ada, `docs/3d.md` bila ada, dan file profil di `${CLAUDE_PLUGIN_ROOT}/references/profiles/` (atau `docs/profile.md`). Semua perintah diambil dari `docs/stack.md`.

## 2. Cek otomatis

Jalankan yang tersedia dan catat hasilnya apa adanya, termasuk yang gagal dijalankan:

- Build, lint, dan type check.
- Lighthouse pada versi production yang berjalan di lokal, bila Chrome tersedia:
  `npx lighthouse <url> --only-categories=performance,accessibility,best-practices,seo --output=json --output-path=./lighthouse-report.json --quiet --chrome-flags="--headless"`
  Uji halaman utama, minimal satu halaman penting lain, dan setiap halaman yang memuat elemen 3D. Jangan commit file laporan. Kalau Chrome tidak tersedia, tulis di laporan bahwa skor tidak diukur.
- Ukuran JavaScript per halaman dari keluaran build, bila stack menampilkannya.
- Grep untuk `TODO(konten)`, lorem ipsum, dan teks placeholder.
- Bila tool browser tersedia (misalnya MCP Playwright): buka halaman di lebar 360, 768, dan 1280 px; telusuri alur utama hanya dengan keyboard (Tab, Shift+Tab, Enter, Esc) dan pastikan fokus selalu terlihat; picu setiap state yang bisa dipicu (memuat, kosong, error, tanpa izin, teks sangat panjang, data sangat banyak); catat error di console dan request yang gagal.
- Kalau skill `ui-review` dari plugin ui-design-review tersedia, pakai untuk menilai tampilan yang dirender dan masukkan temuannya ke laporan ini. Lihat `${CLAUDE_PLUGIN_ROOT}/references/companions.md`.

Jangan menyatakan tampilan sudah dicek kalau hanya membaca kode. Tulis di laporan halaman mana yang dilihat langsung dan mana yang hanya dibaca kodenya.

Alat otomatis hanya menangkap sebagian masalah aksesibilitas. Sisanya dicek lewat kode di langkah 3.

## 3. Review independen

Delegasikan pemeriksaan kode ke agent `web-creator:frontend-auditor` agar penilaiannya tidak terpengaruh konteks pembuatan. Berikan path proyek, cakupan audit, dan hasil cek otomatis.

## 4. Checklist

- **Aksesibilitas (WCAG 2.2 AA)**: kontras dari token, alt text, label form dan pesan error yang terhubung, fokus terlihat, navigasi keyboard, urutan heading, landmark, atribut `lang`, target sentuh minimal 24 px (disarankan 44 px), tidak menyampaikan makna hanya lewat warna.
- **Performa**: Core Web Vitals pada level "baik" (LCP di bawah 2,5 detik, INP di bawah 200 ms, CLS di bawah 0,1), gambar LCP diprioritaskan, font tidak memblokir render, gambar dioptimasi dan punya ukuran, tidak ada JavaScript klien yang tidak perlu, script pihak ketiga seminimal mungkin.
- **SEO**: title dan description unik, canonical, Open Graph, sitemap, robots.txt, favicon, halaman 404, structured data yang diminta profil, `noindex` di area login, konten penting berupa teks HTML.
- **Responsif**: tidak ada scroll horizontal di 360, 768, dan 1280 px; tabel dan media punya perilaku mobile yang jelas.
- **Konten**: tidak tersisa `TODO(konten)`, lorem ipsum, placeholder, atau link mati; CTA sesuai brief.
- **Kode secukupnya**: tanda kode berlebihan di `${CLAUDE_PLUGIN_ROOT}/references/lean-code.md`, terutama library besar di browser yang bisa diganti bawaan platform. Kumpulkan semua `TODO(pintasan)` di front-end; masukkan sebagai Penting bila kondisi peningkatannya sudah terpenuhi, selain itu sebagai Saran.
- **Desain dan UX**: tujuan dan aksi utama tiap halaman jelas, hierarki terbaca, tidak ada aksi yang saling bersaing, semua state ada dan tidak ada jalan buntu, tahan kondisi nyata (kirim ganda, gambar gagal dimuat, teks panjang, format angka dan tanggal, terjemahan yang lebih panjang), copy jelas (tombol menyebut apa yang terjadi, error menjelaskan cara memperbaiki), dan tidak ada tanda tampilan generik dari daftar "Hindari" di skill `design-system`.
- **Design system**: warna, ukuran, dan spacing memakai token, bukan nilai mentah; komponen dipakai ulang, bukan disalin. Bila sumber desain Figma atau FigCraft, semua butir "Checklist review" di `${CLAUDE_PLUGIN_ROOT}/references/integrations/figma.md` atau `${CLAUDE_PLUGIN_ROOT}/references/integrations/figcraft.md`.
- **Keamanan di browser**: tidak ada kunci rahasia di kode klien atau environment variable yang dikirim ke browser, tidak ada HTML mentah dari input pengguna tanpa sanitasi, link `target="_blank"` memakai `rel="noopener noreferrer"`, form tidak mengirim data sensitif lewat URL.
- **Elemen 3D** (bila ada): semua butir "Checklist review" di `${CLAUDE_PLUGIN_ROOT}/references/integrations/3d.md`.
- **Khusus profil**: butir "Checklist review tambahan" pada profil yang berkaitan dengan tampilan.

## 5. Laporan

Tulis laporan ke `docs/audit/frontend-<YYYY-MM-DD>.md`:

1. Ringkasan: cakupan, skor Lighthouse per halaman, jumlah temuan per kategori, dan cek yang tidak bisa dijalankan.
2. Temuan, dikelompokkan dan diurutkan dari yang paling parah:
   - **Kritis**: membuat fitur tidak bisa dipakai, membocorkan data, atau menghalangi pengguna disabilitas memakai alur utama.
   - **Penting**: menurunkan kualitas secara nyata (performa buruk, SEO rusak, tampilan pecah di HP).
   - **Saran**: perbaikan kecil.
3. Setiap temuan berisi: lokasi (`path:baris` atau URL), masalahnya, dampaknya bagi pengunjung dalam bahasa sehari-hari, cara memperbaikinya, dan perkiraan usaha (kecil, sedang, besar).

Tandai dugaan yang belum diverifikasi sebagai "perlu dicek manual". Lalu tunjukkan ringkasan ke user dan tanyakan temuan mana yang ingin diperbaiki. Kalau banyak temuan berupa tampilan generik dan skill `unslop` tersedia, tawarkan skill itu untuk memperbaikinya setelah user memilih. Kalau dipanggil dari `site-review`, kembalikan laporan ke alur itu.
