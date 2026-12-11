# Stack: Layanan Rust (tambahan)

Panduan ini untuk **layanan tambahan** yang ditulis dengan Rust di samping website utama, bukan untuk seluruh website.

## Kapan memakai Rust

Pakai bila ada kebutuhan yang jelas:
- Komputasi berat: pengolahan gambar atau video, pembuatan laporan besar, perhitungan harga atau rekomendasi yang kompleks.
- API dengan trafik sangat tinggi atau latensi sangat rendah.
- Layanan real-time yang menahan banyak koneksi.
- Modul WebAssembly yang dijalankan di browser.

Untuk halaman, CRUD biasa, login, dan checkout, Rust menambah bahasa kedua, waktu build, dan urusan deploy tanpa manfaat berarti. Jelaskan ini ke user dalam bahasa sederhana sebelum menambahkan layanan Rust.

## Identitas
- Bahasa: Rust (stable)
- Framework web: Axum di atas runtime Tokio
- Akses database: SQLx (PostgreSQL, termasuk database Supabase)
- Serialisasi: serde; logging: tracing
- Dokumentasi resmi: https://www.rust-lang.org/learn, https://docs.rs/axum, https://docs.rs/sqlx

## Prasyarat
| Tool | Perintah cek | Catatan |
|---|---|---|
| Rust | `rustc --version`, `cargo --version` | Pasang lewat rustup |
| Docker | `docker --version` | Untuk build image deploy |

## Perintah
| Tujuan | Perintah |
|---|---|
| Buat proyek | `cargo new <nama>` |
| Tambah dependency | `cargo add <crate>`; cek fitur yang dibutuhkan (misalnya fitur runtime Tokio dan driver Postgres SQLx) di dokumentasi crate |
| Dev | `cargo run` (opsional `cargo watch` untuk reload otomatis) |
| Build production | `cargo build --release` |
| Format | `cargo fmt` |
| Lint | `cargo clippy -- -D warnings` |
| Test | `cargo test` |
| Audit dependency | `cargo audit` (pasang `cargo-audit`) |

## Struktur folder
| Isi | Lokasi |
|---|---|
| Titik masuk dan router | `src/main.rs` |
| Handler per fitur | `src/routes/` |
| Akses database | `src/db.rs` atau `src/repo/` |
| Verifikasi token | `src/auth.rs` |
| Konfigurasi dari env | `src/config.rs` |
| Image deploy | `Dockerfile` (multi-stage) |

## Integrasi dengan website utama
- **Satu pemilik migrasi**: bila database dikelola Supabase, migrasi tetap ditulis di `supabase/migrations/`. Layanan Rust tidak menjalankan migrasinya sendiri.
- **Autentikasi**: website mengirim access token Supabase milik pengguna di header `Authorization: Bearer <token>`. Layanan Rust memverifikasi token dengan JWKS proyek (`https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json`), dengan issuer `https://<project-ref>.supabase.co/auth/v1` dan audience `authenticated`.
- **Otorisasi**: koneksi database langsung dari layanan tidak otomatis terkena RLS seperti request dari browser. Pakai role database khusus dengan hak minimum, dan periksa kepemilikan data di kode Rust.
- **Panggilan antar layanan** (misalnya dari job atau webhook): pakai secret bersama di environment variable, bukan token pengguna.

## Deploy
- Image Docker ke Fly.io, Railway, Render, atau VPS.
- Vercel juga mendukung runtime Rust untuk fungsi kecil; cek dokumentasi Vercel terbaru sebelum memilih opsi ini.
- Environment variable: URL database, project ref atau URL JWKS Supabase, secret antar layanan.

## Catatan keamanan khas stack
- Hindari `unwrap()` pada input dari luar; kembalikan error HTTP yang jelas.
- Batasi ukuran body request dan timeout.
- Query SQL selalu memakai parameter (SQLx `query!` atau `bind`), tidak pernah menyambung string.
