# Profil: Blog atau situs konten

Situs yang hidup dari artikel atau konten yang terbit rutin: blog, media, dokumentasi, atau pusat edukasi.

## Pertanyaan brief tambahan
1. Siapa yang menulis dan seberapa sering? Penulis non-teknis butuh CMS.
2. Konten ditulis sebagai file Markdown di repo, atau lewat CMS (headless atau bawaan)?
3. Kategori, tag, penulis, dan pencarian dibutuhkan?
4. Ada newsletter, komentar, atau monetisasi iklan?

## Peran
| Peran | Bisa melakukan |
|---|---|
| Pembaca | Membaca, mencari, berlangganan |
| Penulis atau editor | Menulis dan menerbitkan (lewat CMS atau Git) |

## Halaman
Beranda (artikel terbaru dan pilihan), daftar artikel dengan pagination, detail artikel, kategori, tag, halaman penulis, pencarian, tentang, kontak, RSS, 404.

## Fitur
- **MVP**: daftar dan detail artikel, kategori, SEO lengkap, RSS, sitemap.
- **Lanjutan**: CMS, pencarian, newsletter, komentar, artikel terkait, multi-bahasa.

## Model data inti
`POST` (judul, slug, ringkasan, isi, gambar sampul, tanggal terbit, tanggal ubah, status draf atau terbit), `CATEGORY`, `TAG`, `AUTHOR`.

## Integrasi umum
| Kebutuhan | Contoh layanan | Catatan |
|---|---|---|
| CMS | Markdown di repo, atau CMS headless | Pilih yang cocok untuk penulisnya |
| Newsletter | Layanan email marketing | Form dengan persetujuan |
| Analitik | Layanan analitik web | Hormati aturan cookie dan privasi |

## Komponen UI khas
PostCard, PostMeta (penulis, tanggal, waktu baca), Prose (gaya tipografi artikel), TableOfContents, Pagination, TagList, AuthorBox, ShareButtons.

## SEO dan performa
Structured data `Article` atau `BlogPosting`, Open Graph per artikel, canonical, sitemap otomatis dari konten, RSS, render statis, gambar artikel teroptimasi, tipografi nyaman dibaca (lebar baris 60 sampai 75 karakter).

## Checklist review tambahan
- [ ] Setiap artikel punya title, description, dan gambar Open Graph.
- [ ] Artikel draf tidak tampil dan tidak masuk sitemap.
- [ ] RSS valid.

## Kesalahan umum
- Slug berubah setelah terbit tanpa redirect.
- Gambar artikel tidak dioptimasi.

## Stack yang cocok
Next.js (rekomendasi umum, tambahkan Supabase bila butuh CMS atau komentar) atau Astro (paling ringan untuk blog murni). Laravel atau Django bila butuh CMS sendiri.
