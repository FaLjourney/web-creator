# Profil: Landing page

Satu halaman dengan satu tujuan, misalnya pendaftaran, penjualan satu produk, peluncuran, atau kampanye iklan.

## Pertanyaan brief tambahan
1. Satu aksi apa yang harus dilakukan pengunjung?
2. Dari mana pengunjung datang (iklan, media sosial, email)? Ini menentukan pesan di bagian atas.
3. Ke mana data form dikirim, dan perlu pelacakan konversi?
4. Ada tenggat (tanggal peluncuran atau akhir promo)?

## Struktur section (urutan umum)
1. Hero: janji utama, subjudul, CTA, visual produk
2. Masalah atau kebutuhan pengunjung
3. Solusi dan manfaat (3 sampai 5 poin)
4. Bukti: testimoni, logo klien, angka, ulasan
5. Cara kerja atau detail produk
6. Harga atau penawaran (bila ada)
7. FAQ untuk menjawab keberatan
8. CTA penutup
9. Footer singkat dengan kebijakan privasi

## Fitur
- **MVP**: section di atas, satu form atau tombol CTA, pelacakan konversi bila diminta.
- **Lanjutan**: A/B test judul, countdown, varian halaman per sumber iklan.

## Integrasi umum
| Kebutuhan | Contoh layanan | Catatan |
|---|---|---|
| Form | Backend sendiri, layanan form, atau email marketing | Persetujuan pengguna untuk data |
| Analitik dan piksel iklan | Layanan analitik dan platform iklan | Minta persetujuan user, hormati aturan cookie |

## Komponen UI khas
Hero, FeatureGrid, Testimonial, LogoCloud, PricingCard, FAQAccordion, StickyCTA di mobile, LeadForm.

## SEO dan performa
Muat sangat cepat (gambar hero diprioritaskan, JavaScript minimal), title dan description sesuai pesan iklan, Open Graph untuk dibagikan.

## Checklist review tambahan
- [ ] CTA terlihat tanpa scroll di mobile.
- [ ] Hanya satu tujuan utama; tidak ada tautan keluar yang mengalihkan perhatian.
- [ ] Form terkirim dan konversi tercatat (bila dipakai).

## Stack yang cocok
Next.js (rekomendasi umum, tanpa Supabase), Astro, atau HTML statis.
