# Profil: Company profile

Situs informasi usaha atau organisasi untuk membangun kepercayaan dan mendatangkan kontak.

## Pertanyaan brief tambahan
1. Layanan atau produk apa saja yang perlu halaman sendiri?
2. Bukti kepercayaan yang tersedia: klien, testimoni, sertifikasi, portofolio proyek, angka pencapaian.
3. Kanal kontak utama: form, WhatsApp, telepon, email, kunjungan kantor?
4. Siapa yang akan memperbarui konten setelah situs jadi?

## Halaman
Beranda, tentang, layanan (daftar dan detail), proyek atau studi kasus, klien atau testimoni, tim (opsional), karier (opsional), blog atau berita (opsional, lihat `blog.md`), kontak dengan peta, kebijakan privasi, 404.

## Fitur
- **MVP**: halaman di atas, form kontak atau tombol WhatsApp, peta lokasi, SEO lokal.
- **Lanjutan**: CMS untuk berita dan proyek, multi-bahasa, halaman lowongan dengan form lamaran.

## Integrasi umum
| Kebutuhan | Contoh layanan | Catatan |
|---|---|---|
| Form kontak | Backend sendiri atau layanan form | Perlindungan spam (honeypot atau captcha) |
| Peta | Embed peta | Lazy load agar tidak memperlambat |
| WhatsApp | Tautan `wa.me` | Pesan pembuka terisi otomatis |

## Komponen UI khas
Hero, ServiceCard, LogoCloud (klien), Testimonial, StatStrip (angka pencapaian), TeamCard, CTASection, ContactForm, MapEmbed.

## SEO dan performa
Structured data `Organization` atau `LocalBusiness` (alamat, jam buka, kontak), title per layanan dengan kata kunci lokal, Open Graph, gambar teroptimasi.

## Checklist review tambahan
- [ ] Nama, alamat, dan nomor telepon sama di semua halaman dan structured data.
- [ ] Form kontak benar-benar terkirim dan punya perlindungan spam.
- [ ] Tombol kontak terlihat di setiap halaman pada mobile.

## Stack yang cocok
Next.js (rekomendasi umum; Supabase hanya bila butuh form tersimpan atau CMS), Astro, atau HTML statis untuk situs kecil. Laravel atau Django bila butuh CMS sendiri.
