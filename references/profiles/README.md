# Profil jenis website

Profil berisi keputusan yang biasanya tepat untuk satu jenis website: pertanyaan brief tambahan, peran pengguna, halaman, fitur inti, model data, integrasi, komponen UI khas, dan checklist review tambahan. Skill `site-brief` memilih profil, dan skill lain membacanya.

## Daftar profil

| Profil | File | Ciri utama | Butuh backend |
|---|---|---|---|
| Landing page | `landing-page.md` | Satu halaman, satu tujuan, kampanye atau produk | Tidak (form bisa lewat layanan) |
| Company profile | `company-profile.md` | 4 sampai 8 halaman informasi usaha | Tidak atau minim |
| Portfolio | `portfolio.md` | Karya, profil, kontak | Tidak |
| Blog atau situs konten | `blog.md` | Artikel rutin, kategori, SEO | Opsional (CMS) |
| Toko online | `online-store.md` | Satu penjual, katalog, keranjang, checkout | Ya |
| Marketplace barang | `marketplace.md` | Banyak penjual barang fisik atau digital, komisi, payout | Ya |
| Marketplace jasa dan permintaan | `marketplace-services.md` | Dua sisi: penyedia jasa dan pencari jasa, penawaran, dana ditahan sampai selesai | Ya |
| Web app atau SaaS | `web-app.md` | Akun, dashboard, data milik pengguna | Ya |

## Jenis yang tidak ada di daftar

1. Pilih profil terdekat sebagai dasar. Contoh:
   - Booking atau reservasi: `web-app.md` ditambah bagian pembayaran dari `online-store.md`, dengan slot waktu sebagai pengganti stok.
   - Kursus online (LMS): `web-app.md` ditambah `blog.md` untuk materi.
   - Direktori atau listing (properti, lowongan, UMKM): `marketplace.md` tanpa keranjang dan checkout.
   - Platform freelance, les privat, jasa rumah, atau jasa titip beli: `marketplace-services.md`.
   - Event dan tiket: `online-store.md` dengan kuota tiket sebagai stok.
2. Salin `_template.md` menjadi `docs/profile.md` di proyek, isi bagian yang berbeda dari profil dasar, dan sebutkan ke user profil dasar yang dipakai.
3. Kalau jenis itu akan sering dibuat, pemilik plugin bisa menyimpannya sebagai profil baru di folder ini dan menambahkannya ke tabel di atas.

## Menggabungkan profil

Satu situs boleh memakai satu profil utama ditambah bagian dari profil lain, misalnya marketplace dengan blog. Catat di brief, contohnya: `Profil: marketplace (utama), blog (bagian konten)`.
