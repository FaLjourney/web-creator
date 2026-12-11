# Stack: Astro

## Identitas
- Bahasa: TypeScript atau JavaScript, dengan komponen `.astro`
- Framework: Astro. Komponen React, Vue, atau Svelte bisa dipakai sebagai island bila butuh interaktivitas
- Package manager: npm
- Dokumentasi resmi: https://docs.astro.build

## Prasyarat
| Tool | Perintah cek | Versi minimal |
|---|---|---|
| Node.js | `node -v` | Sesuai syarat Astro terbaru di dokumentasi |
| npm | `npm -v` | |

## Perintah
| Tujuan | Perintah |
|---|---|
| Buat proyek | `npm create astro@latest -- --help` dulu, lalu buat proyek dengan template yang sesuai |
| Tambah integrasi | `npx astro add <integrasi>`, misalnya `tailwind`, `sitemap`, `react`, `mdx`, atau adapter hosting |
| Install dependency | `npm install` |
| Dev server | `npm run dev`, biasanya di http://localhost:4321 |
| Build production | `npm run build` (hasil di `dist/`) |
| Pratinjau hasil build | `npm run preview` |
| Type check | `npx astro check` |
| Format | Prettier dengan plugin Astro |
| Test | Vitest untuk logic; Playwright untuk end-to-end |

## Struktur folder
| Isi | Lokasi |
|---|---|
| Halaman (routing berbasis file) | `src/pages/` |
| Layout | `src/layouts/` |
| Komponen | `src/components/` |
| Konten (blog, proyek) | content collections di `src/content/` dengan konfigurasi skema sesuai dokumentasi versi terpasang |
| Endpoint server (bila memakai adapter) | `src/pages/api/` |
| Aset statis | `public/` |
| Gambar yang dioptimasi | `src/assets/` |

## UI dan styling
- Komponen `.astro` tanpa JavaScript klien secara default. Tambahkan island dengan direktif `client:*` hanya untuk bagian interaktif.
- Tailwind lewat `npx astro add tailwind`, atau CSS dengan custom properties.
- Gambar: komponen `<Image />` dan `<Picture />` dari `astro:assets`.
- Font: self-host (misalnya lewat paket Fontsource) atau fitur font Astro bila tersedia di versi terpasang.

## SEO
- Title, meta, canonical, dan Open Graph: layout menerima props `title` dan `description`; canonical dibentuk dari `Astro.url` dan `site` di konfigurasi.
- Sitemap: `npx astro add sitemap` (butuh `site` di `astro.config`). `robots.txt` di `public/`.
- 404: `src/pages/404.astro`.
- RSS untuk blog: paket `@astrojs/rss`.
- Structured data: `<script type="application/ld+json" set:html={JSON.stringify(data)} />`.

## Data dan backend
Astro paling kuat untuk situs statis dan konten. Untuk form atau endpoint sederhana, pasang adapter hosting (`npx astro add vercel`, `node`, `netlify`, atau `cloudflare`) dan pakai endpoint atau Actions. Untuk toko online, marketplace, atau web app dengan banyak logic, pilih stack lain atau gunakan backend terpisah.

## Deploy
- Statis: Vercel, Netlify, Cloudflare Pages, atau GitHub Pages dengan mengunggah `dist/`.
- Server rendering: butuh adapter sesuai hosting.

## Catatan keamanan khas stack
- Jangan memakai `set:html` untuk konten dari pengguna tanpa sanitasi.
- Variabel env publik (awalan `PUBLIC_`) terkirim ke browser.
