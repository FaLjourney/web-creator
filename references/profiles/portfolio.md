# Profil: Portfolio

Situs pribadi atau studio untuk menampilkan karya dan mendapatkan klien atau pekerjaan.

## Pertanyaan brief tambahan
1. Jenis karya (desain, foto, kode, tulisan, video) dan berapa banyak yang ditampilkan?
2. Target pembaca: perekrut, klien, atau komunitas?
3. Perlu studi kasus panjang per proyek, atau galeri saja?

## Halaman
Beranda (perkenalan singkat dan karya pilihan), daftar karya dengan filter, detail karya atau studi kasus, tentang, CV (opsional, bisa unduh PDF), kontak, 404.

## Fitur
- **MVP**: daftar dan detail karya, tentang, kontak.
- **Lanjutan**: blog, filter karya, mode gelap, animasi transisi halaman.

## Model data inti
`PROJECT` (judul, slug, ringkasan, peran, tahun, tag, gambar, isi studi kasus, tautan).

## Komponen UI khas
ProjectCard, ProjectGrid, CaseStudyLayout, ImageGallery dengan lightbox yang bisa dipakai keyboard, TagFilter, ContactCTA.

## SEO dan performa
Structured data `Person`, Open Graph per karya, gambar besar dioptimasi dan lazy load, animasi menghormati `prefers-reduced-motion`.

## Checklist review tambahan
- [ ] Setiap gambar karya punya alt yang menjelaskan isinya.
- [ ] Galeri bisa dinavigasi dengan keyboard.
- [ ] Kontak bisa dijangkau dalam satu klik dari setiap halaman.

## Stack yang cocok
Next.js (rekomendasi umum, tanpa Supabase), Astro, atau HTML statis.
