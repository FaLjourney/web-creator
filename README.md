# web-creator

Plugin Claude Code untuk membuat website dari awal hingga akhir: brief, arsitektur, scaffold, design system, halaman, fitur, review kualitas, dan deploy.

Plugin ini tidak terikat pada satu jenis website atau satu stack:
- **Jenis website** dipilih lewat profil (landing page, company profile, portfolio, blog, toko online, marketplace barang, marketplace jasa dan permintaan, web app). Jenis lain dibuat dari profil terdekat.
- **Stack** ditanyakan ke pengguna per lapisan (framework web, logic server, database, login, file, pembayaran, hosting). Rekomendasi Next.js + Supabase hanya dipakai bila pengguna tidak punya preferensi.
- **Pembayaran** memakai satu antarmuka dengan adapter per penyedia, sehingga penyedia bisa ditukar atau dipakai berdampingan.
- **Desain** dibuat langsung sebagai kode secara default. Kalau sudah punya desain di Figma atau FigCraft, plugin membacanya lewat MCP masing-masing (opsional).
- **Elemen 3D** opsional, dengan model dari file sendiri (termasuk `.blend` lewat Blender mode headless), Blender atau Sculta lewat MCP (opsional), atau pustaka aset.

## Isi plugin

| Komponen | Perintah | Fungsi |
|---|---|---|
| Skill `new-site` | `/web-creator:new-site [deskripsi]` | Menjalankan seluruh alur, dan melanjutkan proyek yang sudah berjalan |
| Skill `site-brief` | `/web-creator:site-brief` | Memilih profil, wawancara, menanyakan stack, menulis `docs/site-brief.md` dan `docs/stack.md` |
| Skill `architecture` | `/web-creator:architecture` | Peran, model data, alur status, API, integrasi, rencana build di `docs/architecture.md` |
| Skill `scaffold` | `/web-creator:scaffold [folder]` | Membuat proyek dengan generator resmi stack pilihan dan memastikan build serta test lolos |
| Skill `design-system` | `/web-creator:design-system` | Token, komponen dasar, dan komponen khas jenis website |
| Skill `build-page` | `/web-creator:build-page [halaman]` | Membangun satu halaman, atau beberapa halaman bersamaan lewat sub-agent |
| Skill `build-feature` | `/web-creator:build-feature [fitur]` | Membangun satu fitur dari database sampai UI dan test, atau beberapa fitur terpisah bersamaan lewat sub-agent |
| Skill `add-3d` | `/web-creator:add-3d [elemen]` | Menambahkan elemen 3D: model, optimasi GLB, tampilan di stack proyek, dan tampilan pengganti |
| Skill `audit-frontend` | `/web-creator:audit-frontend [halaman]` | Audit tampilan: aksesibilitas, performa, SEO, responsif, design system, keamanan di browser, 3D. Hanya melapor |
| Skill `audit-backend` | `/web-creator:audit-backend [fitur]` | Audit server: login, hak akses, aturan akses database, validasi, rahasia, pembayaran, data, log, rate limit. Hanya melapor |
| Skill `site-review` | `/web-creator:site-review` | Menjalankan kedua audit bersamaan sebelum rilis, menggabungkan temuan, lalu memperbaiki yang Kritis dan Penting setelah kamu setuju |
| Skill `deploy` | `/web-creator:deploy [preview\|production]` | Deploy ke hosting. Hanya jalan bila dipanggil sendiri |
| Agent `frontend-auditor` | `@agent-web-creator:frontend-auditor` | Auditor front-end independen yang hanya membaca dan melapor |
| Agent `backend-auditor` | `@agent-web-creator:backend-auditor` | Auditor back-end independen yang hanya membaca dan melapor |
| Agent `page-builder` | Dipanggil oleh `build-page` dan `new-site` | Membangun satu halaman dalam batch paralel, hanya di file yang ditentukan |
| Agent `feature-builder` | Dipanggil oleh `build-feature` dan `new-site` | Membangun satu fitur dalam batch paralel, memakai migrasi yang sudah disiapkan |

Semua skill kecuali `deploy` juga bisa dipilih Claude secara otomatis saat permintaan cocok, misalnya "buatkan website marketplace".

### Kerja paralel

Beberapa pekerjaan bisa dikerjakan bersamaan oleh sub-agent: kedua audit di `site-review` selalu jalan bersamaan, beberapa halaman atau fitur yang tidak saling bergantung bisa dibangun dalam batch berisi paling banyak 4 item, dan riset awal di `architecture` bisa dibagi per topik. Kerja paralel lebih cepat tetapi memakai kuota lebih banyak, jadi Claude meminta persetujuanmu sekali sebelum batch pertama (audit tidak perlu karena biayanya sama). Brief, arsitektur, scaffold, design system, skema database, login, inti pembayaran, elemen 3D, dan deploy selalu dikerjakan berurutan. Aturannya di `references/parallel.md`.

## Bahan rujukan

| Folder | Isi |
|---|---|
| `references/profiles/` | Profil jenis website dan template untuk profil baru |
| `references/stacks/` | Panduan stack (Next.js + Supabase, Next.js, Laravel, Django, Astro, HTML statis, layanan Rust) dan template untuk stack lain |
| `references/lean-code.md` | Kode secukupnya: perubahan terkecil yang lengkap, yang tidak boleh dikurangi, dan pencatatan pintasan |
| `references/companions.md` | Plugin lain yang dipakai bila terpasang, dan aturannya |
| `references/parallel.md` | Kapan pekerjaan boleh dikerjakan bersamaan oleh sub-agent, cara menyusun batch, batas file, dan pemeriksaan setelahnya |
| `references/integrations/payments.md` | Lapisan pembayaran yang bisa ditukar, dengan contoh Xendit dan Stripe |
| `references/integrations/3d.md` | Elemen 3D: kapan layak, sumber model, Blender, optimasi, patokan ukuran, cara tampil, tampilan pengganti |
| `references/integrations/figma.md` | Membangun dari desain Figma: token, halaman, aset, dan pengecekan kesesuaian |
| `references/integrations/figcraft.md` | Membangun dari desain FigCraft dengan alur yang sama |

Untuk menambah jenis website atau stack baru, salin `_template.md` di folder yang sesuai, isi, lalu tambahkan ke tabel di `README.md` folder itu.

## Dokumen yang dibuat di proyek website

| File | Isi |
|---|---|
| `docs/site-brief.md` | Profil, tujuan, sitemap, pilihan stack per lapisan, asumsi, dan Progres |
| `docs/stack.md` | Kontrak stack: perintah, lokasi file, cara SEO, backend, deploy |
| `docs/architecture.md` | Peran, model data, alur status, API, integrasi, rencana build |
| `docs/design-system.md` | Token dan komponen |
| `docs/audit/` | Laporan audit front-end dan back-end per tanggal |
| `docs/3d.md` | Daftar elemen 3D, sumber dan lisensi model, ukuran sebelum dan sesudah optimasi (bila ada) |

Karena progres tersimpan di `docs/site-brief.md`, pekerjaan bisa dilanjutkan di sesi lain dengan `/web-creator:new-site`.

## Plugin pendamping

web-creator memakai skill dari plugin lain bila kebetulan terpasang, dan tetap lengkap tanpa mereka. Contohnya `frontend-design` untuk arah visual, `dashboard-design` untuk panel admin, `modern-web-guidance` untuk komponen interaktif, skill resmi plugin Figma untuk membaca desain, `ui-design-review` dan `unslop` saat audit tampilan, `meshy-3d-agent` untuk membuat model 3D, plugin vercel untuk deploy, dan typescript-lsp atau pyright-lsp untuk pemeriksaan tipe. Daftar lengkap dan aturannya ada di `references/companions.md`.

Tiga pendamping yang disarankan untuk dipasang:

| Plugin | Gunanya untuk web-creator | Cara pasang |
|---|---|---|
| playwright | Claude bisa membuka situs di browser sungguhan: screenshot di HP dan desktop, uji keyboard, error console, test end-to-end | `/plugin install playwright@claude-plugins-official` |
| supabase | MCP Supabase (migrasi, query, advisor) dan skill praktik terbaik Postgres dan RLS. Hubungkan hanya ke proyek development | `/plugin install supabase@claude-plugins-official` |
| security-guidance | Peringatan otomatis saat kode memakai pola berbahaya | `/plugin install security-guidance@claude-plugins-official` |

Setelah memasang, jalankan `/reload-plugins` atau buka sesi baru. Untuk Supabase, ikuti langkah login di `/mcp` dan pilih proyek development.

Pola yang diambil dari plugin lain dan ditulis ulang di web-creator (bukan disalin):

| Pola | Asal | Dipakai di |
|---|---|---|
| Rencana visual dua langkah dan daftar tanda tampilan generik | frontend-design | `design-system` |
| Aturan copy (tombol, error, state kosong) | frontend-design | `build-page` |
| Cek semua state, lihat hasil render, jangan klaim dicek dari kode saja | ui-design-review | `build-page`, `audit-frontend` |
| Bukti sebelum klaim selesai | superpowers (verification-before-completion) | `new-site` |
| Cari akar masalah, berhenti setelah tiga perbaikan gagal | superpowers (systematic-debugging) | `new-site` |
| Test dulu untuk fitur berisiko | superpowers (test-driven-development) | `build-feature` |
| Pertanyaan pilihan ganda, sedikit per pesan | superpowers (brainstorming) | `site-brief` |
| Jelajahi kode yang ada dan tanyakan celah sebelum merancang | feature-dev | `architecture`, `build-feature` |
| `CLAUDE.md` proyek yang menunjuk ke dokumen acuan | claude-md-management | `scaffold` |
| Langkah resmi membaca desain Figma | figma (figma-design-to-code) | `references/integrations/figma.md` |
| Menerjemahkan masukan visual sehari-hari menjadi perubahan token, dan daftar kondisi nyata yang harus ditahan halaman | impeccable (Apache-2.0) | `design-system`, `build-page`, `audit-frontend` |
| Kode secukupnya, daftar yang tidak boleh dikurangi, catatan pintasan, dan laporan hal yang dilewati | ponytail (MIT) | `references/lean-code.md`, `build-page`, `build-feature`, audit |
| Meluncurkan sub-agent untuk tugas terpisah dalam satu pesan, prompt delegasi yang lengkap, dan memeriksa hasilnya sebelum digabung | superpowers (dispatching-parallel-agents) | `references/parallel.md`, `site-review` |

Sengaja tidak diambil: hook otomatis saat sesi dimulai (rawan gagal di Windows bila shell atau Node tidak tersedia, dan `new-site` sudah melanjutkan dari Progres), folder `commands/` (skill sudah bisa dipanggil sebagai perintah), server LSP bawaan (lebih baik dipasang sebagai plugin LSP terpisah), brightdata (pengambilan data web tidak dibutuhkan alur pembuatan website), serta dari ponytail: hook yang menyuntikkan aturan ke setiap sesi dan mengubah `~/.claude/settings.json`, tingkat lite, full, dan ultra, serta papan skor benchmark (aturan web-creator cukup berlaku di dalam skill-nya, tanpa mengubah pengaturan global). Dari impeccable: detektor dan hook desainnya (mengunduh binary sendiri ke folder home dan hook tetap jalan walau perintah ditolak), mode `live` (bisa menjalankan CLI agen dengan persetujuan dimatikan), pengambilan katalog arah visual dari situsnya, serta perintah kritik, audit, dan polish yang sudah tertutup oleh frontend-design, ui-design-review, unslop, dan audit web-creator.

## MCP opsional

Plugin ini tidak mendaftarkan MCP apa pun. Skill memeriksa apakah tool Figma, FigCraft, atau Blender tersedia di sesi, dan punya jalur lain bila tidak ada. Pasang hanya yang kamu perlukan. Perintah di bawah dijalankan di PowerShell atau terminal, bukan di dalam sesi Claude Code.

### Figma (untuk membangun dari desain yang sudah ada)

Server MCP resmi dari Figma, berjalan di server Figma. Dokumentasi: https://developers.figma.com/docs/figma-mcp-server/

1. Pasang lewat plugin resmi Figma (disarankan, karena ikut membawa skill dari Figma):
   ```
   claude plugin install figma@claude-plugins-official
   ```
   Atau daftarkan servernya saja:
   ```
   claude mcp add --transport http figma https://mcp.figma.com/mcp --scope user
   ```
2. Di dalam sesi Claude Code, jalankan `/mcp`, pilih `figma`, lalu **Authenticate** dan login di browser.
3. Saat brief, jawab bahwa desain ada di Figma dan berikan link frame (klik kanan frame, **Copy link to selection**).

Batas pemakaian tool tergantung paket akun Figma.

### FigCraft (aplikasi desain open source, alternatif Figma)

FigCraft dari tim ArtCraft, masih alpha. Dokumentasi MCP: https://github.com/storytold/figcraft (berkas `docs/mcp.md`).

1. Pasang aplikasi FigCraft dari halaman rilis: https://github.com/storytold/figcraft/releases
2. Siapkan `figcraft-cli`. Dokumentasinya hanya menyebut AppImage Linux yang sudah membawa CLI ini. Di Windows, build sendiri dengan Rust (https://rustup.rs) kecuali installer yang kamu unduh ternyata sudah menyertakan `figcraft-cli.exe`:
   ```
   git clone https://github.com/storytold/figcraft
   cd figcraft
   cargo build --release -p figcraft-cli
   ```
   Hasilnya `target\release\figcraft-cli.exe`. File ini tidak otomatis masuk PATH, jadi daftarkan dengan path lengkap.
3. Di FigCraft, buka **Preferences › AI agents…** dan centang **Let AI agents use this window**.
4. Daftarkan ke Claude Code. Folder agen di bawah adalah satu-satunya folder yang boleh dibaca dan ditulis MCP; dokumentasi memakai `Documents\ArtCraft\Agents\FigCraft` sebagai contoh:
   ```
   claude mcp add figcraft --scope user -- <path>\figcraft\target\release\figcraft-cli.exe mcp --automation-read-root <folder agen> --automation-write-root <folder agen>
   ```
5. Simpan file desain `.figcraft` di folder agen itu, buka di FigCraft, lalu cek dengan `/mcp` di sesi baru bahwa server terhubung.

Link edit FigCraft berlaku sebagai rahasia per file. Jangan dibagikan ke tempat publik.

### Blender (untuk membuat atau merapikan model 3D)

MCP Blender menjalankan kode Python di dalam Blender. Simpan pekerjaanmu sebelum memakainya dan bekerja di salinan file. Ada dua pilihan:

**Disarankan untuk mulai: `mcp-for-blender`** (proyek komunitas, sebelumnya bernama `blender-mcp`). Cara pasangnya diambil dari README resminya dan hanya butuh satu perintah. Butuh Blender 3.0 atau lebih baru, Python 3.10 atau lebih baru, dan uv (https://docs.astral.sh/uv/).
1. Pasang otomatis:
   ```
   uvx mcp-for-blender setup
   ```
   Atau manual:
   ```
   claude mcp add blender --scope user -e BLENDER_MCP_SAFE_MODE=1 -e DISABLE_TELEMETRY=true -- uvx mcp-for-blender
   uvx mcp-for-blender install-addon
   ```
   `BLENDER_MCP_SAFE_MODE=1` memblokir kode berisiko (akses file langsung, menjalankan program lain, akses jaringan). `DISABLE_TELEMETRY=true` mematikan pencatatan pemakaian. `--scope user` membuat server tersedia di semua folder proyek.
2. Buka Blender. Server add-on berjalan otomatis; untuk memastikan, tekan `N` di viewport 3D, buka tab **MCP for Blender**, dan klik **Start MCP Server** bila belum jalan.
3. Repositori: https://github.com/ahujasid/blender-mcp

**Alternatif resmi: Blender MCP dari Blender Lab** (Blender Foundation). Butuh Blender 5.1 atau lebih baru. Belum punya mode aman, jadi pakai di file salinan.
1. Unduh dan pasang add-on dari https://www.blender.org/lab/mcp-server/ (seret file ke Blender, atau Preferences > Add-ons > Install from Disk), aktifkan, lalu jalankan servernya.
2. Daftarkan ke Claude Code. Menurut panduan pihak ketiga (belum diverifikasi dari halaman resmi), caranya:
   ```
   git clone https://projects.blender.org/lab/blender_mcp.git
   cd blender_mcp\mcp
   uv sync
   claude mcp add blender-lab --scope user -- uv --directory <path>\blender_mcp\mcp run blender-mcp
   ```
   Kalau halaman resmi menulis cara yang berbeda, ikuti halaman resmi.

Setelah memasang salah satunya, buka sesi baru dan cek dengan `/mcp` bahwa server Blender terhubung.

### Sculta (untuk model 3D geometris dari kode, tanpa Blender)

Mesin modeling 3D berbasis kode, berlisensi GPL-3.0-or-later: https://github.com/wrong-nebula/sculta. Cocok untuk kemasan, perabot sederhana, dan logo atau teks 3D; tidak cocok untuk bentuk organik. Butuh Node.js.

```
claude mcp add sculta --scope user -- cmd /c npx -y -p sculta-3d@0.4.6 sculta-mcp
```

Di macOS atau Linux, hilangkan `cmd /c`. Versi dikunci (0.4.6 adalah versi terbaru saat ditulis); ganti dengan sengaja saat ingin memperbarui. Sculta hanya dipakai sebagai alat pembuat file GLB, jangan dipasang sebagai dependency website.

## Cara menguji

Jalankan dari PowerShell atau terminal. Ganti path bila folder workspace berbeda.

1. Validasi plugin:
   ```
   claude plugin validate D:\myPlugin\web-creator
   ```
   Hasil yang diharapkan: `Validation passed`.

2. Buka folder kosong untuk proyek uji, lalu jalankan Claude Code dengan plugin ini dimuat untuk satu sesi:
   ```
   mkdir D:\coba-web
   cd D:\coba-web
   claude --plugin-dir D:\myPlugin\web-creator
   ```
   Untuk memuat semua plugin di workspace sekaligus: `claude --plugin-dir D:\myPlugin` (butuh Claude Code v2.1.265 atau lebih baru).

3. Di dalam sesi, cek plugin termuat:
   - Ketik `/web-creator:` dan pastikan kedua belas skill muncul.
   - Ketik `/agents` dan pastikan keempat agent web-creator terdaftar.
   - Jalankan `/plugin`, buka tab **Installed** untuk melihat komponen, dan tab **Errors** bila ada yang gagal dimuat.

4. Coba alurnya dengan beberapa jenis website agar terlihat plugin menyesuaikan diri, misalnya:
   ```
   /web-creator:new-site landing page untuk kelas yoga
   /web-creator:new-site marketplace tempat orang menawarkan dan mencari jasa
   ```
   Pada tahap brief, Claude bertanya apakah kamu sudah punya pilihan teknologi atau mau dipilihkan. Coba kedua jalur: jawab "pilihkan untuk saya" untuk melihat pertanyaan kebutuhan dalam bahasa awam, lalu di sesi lain sebutkan stack sendiri (misalnya Laravel) untuk memastikan pilihanmu dipakai.

   Untuk jalur opsional: jawab "ada desain di Figma" (dengan link frame) atau "ada desain di FigCraft" (dengan nama file dan frame) untuk menguji jalur desain, atau minta satu elemen 3D (misalnya produk yang bisa diputar) lalu jalankan `/web-creator:add-3d`. Tanpa MCP, Claude harus menjelaskan pilihan lain, bukan berhenti.

5. Saat mengedit file plugin sementara sesi masih berjalan, jalankan:
   ```
   /reload-plugins
   ```
   Perintah ini memuat ulang perubahan tanpa restart dan mencetak satu baris `Reloaded:` berisi jumlah komponen. Setelah itu panggil ulang skill yang diubah untuk memastikan perubahan terbaca.

Plugin yang dimuat dengan `--plugin-dir` hanya aktif di sesi tersebut dan tidak terpasang permanen.
