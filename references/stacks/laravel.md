# Stack: Laravel

## Identitas
- Bahasa: PHP
- Framework: Laravel, dengan Blade dan Livewire, atau Inertia dengan React atau Vue
- Package manager: Composer untuk PHP, npm untuk aset frontend (Vite)
- Dokumentasi resmi: https://laravel.com/docs (pilih versi yang terpasang)

## Prasyarat
| Tool | Perintah cek | Versi minimal |
|---|---|---|
| PHP | `php -v` | Sesuai syarat versi Laravel terbaru di dokumentasi |
| Composer | `composer -V` | 2.x |
| Laravel installer | `laravel --version` | Pasang dengan `composer global require laravel/installer` |
| Node.js dan npm | `node -v` | LTS |
| Database | PostgreSQL atau MySQL untuk proyek serius; SQLite cukup untuk prototipe | |

## Perintah
| Tujuan | Perintah |
|---|---|
| Buat proyek | `laravel new <nama>` (cek `laravel new --help` untuk opsi starter kit, testing, dan database secara non-interaktif). Alternatif: `composer create-project laravel/laravel <nama>` |
| Install dependency | `composer install` dan `npm install` |
| Dev server | `composer run dev` (menjalankan server, queue, Vite, dan log sekaligus), biasanya di http://localhost:8000 |
| Build aset | `npm run build` |
| Lint dan format | `./vendor/bin/pint` (cek saja: `./vendor/bin/pint --test`) |
| Analisis statis | Larastan (PHPStan) bila dipasang: `./vendor/bin/phpstan analyse` |
| Test | `php artisan test` |
| Migrasi database | `php artisan migrate` |
| Seed data | `php artisan db:seed` (reset penuh di lokal saja: `php artisan migrate:fresh --seed`) |
| Worker queue | `php artisan queue:work` |
| Scheduler | `php artisan schedule:work` di lokal; cron `php artisan schedule:run` tiap menit di server |

## Struktur folder
| Isi | Lokasi |
|---|---|
| Route halaman | `routes/web.php` |
| Route API | `routes/api.php` (aktifkan dengan `php artisan install:api` bila belum ada) |
| Controller | `app/Http/Controllers/` |
| Validasi | Form Request di `app/Http/Requests/` |
| Otorisasi | Policy di `app/Policies/` |
| Model | `app/Models/` |
| Logic bisnis | `app/Services/` atau `app/Actions/` |
| Migrasi, factory, seeder | `database/migrations/`, `database/factories/`, `database/seeders/` |
| View Blade dan komponen | `resources/views/`, `resources/views/components/` |
| Halaman Inertia (bila memakai React atau Vue) | `resources/js/pages/` |
| CSS dan JS | `resources/css/`, `resources/js/` |
| Aset statis | `public/` |
| Konfigurasi dan env | `config/`, `.env`, `.env.example` |
| Test | `tests/Feature/`, `tests/Unit/` |

## UI dan styling
- Pilih satu pendekatan bersama user: Blade dengan Livewire (paling sederhana untuk tim PHP), atau Inertia dengan React atau Vue (bila tim kuat di JavaScript).
- Tailwind CSS lewat Vite; starter kit resmi sudah menyertakannya.
- Komponen Blade: `resources/views/components/*.blade.php`, dipakai sebagai `<x-nama>`.
- Gambar: buat ukuran responsif saat upload (misalnya dengan paket pengolah gambar) dan pakai `srcset`, `loading="lazy"`, serta atribut `width`/`height`.

## SEO
- Title dan meta: layout Blade menerima prop atau section `title` dan `description`; untuk Inertia pakai komponen `<Head>`.
- Canonical dan Open Graph di layout, nilainya dari controller atau view.
- Sitemap: route yang menghasilkan XML, atau paket sitemap seperti `spatie/laravel-sitemap`. `robots.txt` di `public/`.
- 404: `resources/views/errors/404.blade.php`.
- Structured data: `<script type="application/ld+json">` di view.

## Data dan backend
- Database: Eloquent ORM dengan migrasi.
- Autentikasi: starter kit resmi Laravel (daftar, masuk, verifikasi email, reset password).
- Peran dan otorisasi: Gate dan Policy bawaan; untuk peran dinamis bisa memakai `spatie/laravel-permission`. Selalu cek kepemilikan di Policy.
- Validasi: Form Request.
- Queue: driver database atau Redis; Horizon untuk memantau queue Redis.
- Scheduler: `routes/console.php`.
- Email: Mailable yang dikirim lewat queue.
- File: `Storage` dengan disk `s3` (juga untuk R2 dan layanan kompatibel S3).
- Pembayaran: Laravel Cashier untuk langganan Stripe atau Paddle; untuk Midtrans, Xendit, dan gateway lain pakai SDK PHP resmi atau HTTP client Laravel. Rute webhook dikecualikan dari CSRF dan wajib verifikasi signature.

## Testing
- Feature test untuk alur HTTP dan otorisasi, memakai factory dan `RefreshDatabase`.
- End-to-end opsional: Laravel Dusk atau Playwright.

## Deploy
- Opsi: Laravel Cloud, Laravel Forge dengan VPS, VPS manual (Nginx dan PHP-FPM), atau Docker. Shared hosting hanya untuk situs tanpa queue dan scheduler.
- Langkah di server: `composer install --no-dev --optimize-autoloader`, `npm ci && npm run build`, `php artisan migrate --force`, `php artisan optimize`.
- Proses yang harus berjalan terus: web server, worker queue (dengan Supervisor atau fitur hosting), dan cron untuk scheduler.
- Env wajib: `APP_KEY`, `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, kredensial database, mail, storage, dan gateway.

## Catatan keamanan khas stack
- `APP_DEBUG=false` di production.
- Atur `$fillable` atau `$guarded` di setiap model untuk mencegah mass assignment.
- Jangan pernah meng-commit `.env`.
- Pakai Policy untuk setiap resource yang punya pemilik.
