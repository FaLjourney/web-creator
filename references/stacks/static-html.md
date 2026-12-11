# Stack: HTML, CSS, dan JavaScript statis

## Identitas
- Bahasa: HTML, CSS, JavaScript tanpa framework
- Build step: tidak ada (opsional Tailwind CLI)
- Dokumentasi rujukan: https://developer.mozilla.org

Cocok untuk 1 sampai 5 halaman. Lebih dari itu, header dan footer yang diduplikasi di setiap file menjadi sulit dirawat; sarankan Astro.

## Prasyarat
Browser dan editor teks. Node.js atau Python hanya untuk server lokal dan alat cek.

## Perintah
| Tujuan | Perintah |
|---|---|
| Buat proyek | Buat struktur folder di bawah secara manual |
| Dev server | `npx serve .` atau `python -m http.server 8000` |
| Build production | Tidak ada; folder proyek adalah hasil akhirnya |
| Format | `npx prettier --write .` |
| Validasi HTML | `npx html-validate "**/*.html"` |
| Test | Cek manual di browser; Playwright opsional |

## Struktur folder
| Isi | Lokasi |
|---|---|
| Halaman | `index.html`, `tentang.html`, dan seterusnya di root |
| CSS | `css/style.css` (token di `:root` sebagai custom properties) |
| JavaScript | `js/main.js`, dimuat dengan `defer` |
| Gambar | `img/` |
| SEO | `robots.txt`, `sitemap.xml`, `404.html` di root |

## UI dan styling
- Token warna, tipografi, dan spacing sebagai CSS custom properties di `:root`.
- "Komponen" berupa pola HTML yang konsisten. Dokumentasikan polanya di `docs/design-system.md` dan salin persis di setiap halaman.
- Gambar: sediakan beberapa ukuran dengan `srcset` dan `sizes`, format WebP atau AVIF, `loading="lazy"` kecuali gambar hero, serta `width` dan `height`.
- Font: self-host dengan `font-display: swap` dan preload untuk font utama.

## SEO
- Title, meta description, canonical, dan Open Graph ditulis manual di `<head>` setiap halaman.
- `sitemap.xml` ditulis manual dan diperbarui setiap menambah halaman.
- `404.html` didukung kebanyakan hosting statis.
- Structured data dengan `<script type="application/ld+json">`.

## Data dan backend
Tidak ada. Form dikirim ke layanan form pihak ketiga (hanya dengan persetujuan user), ke backend terpisah, atau diganti tautan WhatsApp atau email.

## Deploy
GitHub Pages, Netlify, Cloudflare Pages, atau Vercel dengan mengunggah folder proyek.

## Catatan keamanan khas stack
- Jangan menaruh kunci API rahasia di JavaScript; semua yang ada di file statis bisa dibaca siapa pun.
- Tautan eksternal dengan `target="_blank"` diberi `rel="noopener noreferrer"`.
