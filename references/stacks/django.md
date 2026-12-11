# Stack: Django

## Identitas
- Bahasa: Python
- Framework: Django, dengan template Django (ditambah HTMX untuk interaktivitas) atau Django sebagai API untuk frontend terpisah
- Package manager: pip dengan virtualenv, atau uv
- Dokumentasi resmi: https://docs.djangoproject.com/ (pilih versi yang terpasang)

## Prasyarat
| Tool | Perintah cek | Versi minimal |
|---|---|---|
| Python | `python --version` | Sesuai syarat versi Django terbaru di dokumentasi |
| pip atau uv | `pip --version` atau `uv --version` | |
| Database | PostgreSQL untuk proyek serius; SQLite cukup untuk prototipe | |

## Perintah
| Tujuan | Perintah |
|---|---|
| Buat proyek | Buat virtualenv (`python -m venv .venv`, lalu aktifkan), `pip install django`, `django-admin startproject config .`, lalu `python manage.py startapp <nama_app>` per domain |
| Install dependency | `pip install -r requirements.txt` (atau `uv sync`) |
| Dev server | `python manage.py runserver`, biasanya di http://127.0.0.1:8000 |
| Buat migrasi | `python manage.py makemigrations` |
| Jalankan migrasi | `python manage.py migrate` |
| Admin pertama | `python manage.py createsuperuser` |
| Lint dan format | `ruff check .` dan `ruff format .` |
| Test | `python manage.py test` atau `pytest` dengan pytest-django |
| Aset statis untuk production | `python manage.py collectstatic` |
| Cek kesiapan production | `python manage.py check --deploy` |
| Worker queue | Sesuai pilihan, misalnya `celery -A config worker` |

## Struktur folder
| Isi | Lokasi |
|---|---|
| Pengaturan dan URL utama | `config/settings.py`, `config/urls.py` |
| App per domain | `<app>/models.py`, `views.py`, `urls.py`, `forms.py`, `admin.py` |
| Logic bisnis | `<app>/services.py` |
| Migrasi | `<app>/migrations/` |
| Template | `templates/` (layout dasar) dan `<app>/templates/<app>/` |
| Partial atau komponen template | `templates/components/` dipakai dengan `{% include %}` |
| Aset statis | `static/` |
| Test | `<app>/tests/` |
| Env | `.env` (dibaca dengan paket seperti `django-environ`), `.env.example` |

## UI dan styling
- Template Django dengan `{% extends %}`, `{% block %}`, dan `{% include %}` untuk komponen.
- Interaktivitas ringan: HTMX atau Alpine.js. Interaktivitas berat: frontend terpisah yang memanggil API.
- Tailwind lewat Tailwind CLI atau paket integrasi Django; tanpa Tailwind, pakai CSS custom properties untuk token.
- Gambar: buat beberapa ukuran saat upload dan pakai `srcset`, `loading="lazy"`, serta `width`/`height`.

## SEO
- Title dan meta: `{% block title %}` dan `{% block meta_description %}` di template dasar.
- Canonical dan Open Graph di template dasar, memakai `request.build_absolute_uri`.
- Sitemap: `django.contrib.sitemaps`. `robots.txt` lewat view template sederhana.
- 404: `templates/404.html` (tampil saat `DEBUG=False`).
- Structured data: `<script type="application/ld+json">` di template, data di-escape dengan filter `json_script`.

## Data dan backend
- Database: Django ORM dengan PostgreSQL.
- Autentikasi: `django.contrib.auth`; `django-allauth` untuk verifikasi email dan login sosial.
- Peran dan otorisasi: Group dan Permission bawaan, ditambah pengecekan kepemilikan dengan memfilter queryset berdasarkan `request.user`.
- Validasi: Form dan ModelForm; untuk API pakai Django REST Framework atau Django Ninja.
- Queue: Celery dengan Redis. Cek juga apakah versi Django terpasang sudah punya framework task bawaan beserta backend yang siap production.
- Scheduler: Celery Beat atau cron yang memanggil management command.
- Email: `django.core.mail` dengan SMTP atau paket penyedia email.
- File: `django-storages` dengan backend S3 (juga untuk R2).
- Pembayaran: SDK Python resmi atau HTTP API gateway; view webhook dikecualikan dari CSRF dan wajib verifikasi signature.

## Testing
- `TestCase` Django atau pytest-django untuk model, view, dan otorisasi.
- End-to-end opsional: Playwright.

## Deploy
- Opsi: VPS dengan Gunicorn (atau Uvicorn untuk ASGI) di belakang Nginx, Docker, atau PaaS seperti Render, Railway, atau Fly.io.
- Langkah: install dependency, `python manage.py migrate`, `python manage.py collectstatic --noinput`, jalankan `check --deploy`.
- Aset statis: WhiteNoise atau CDN.
- Proses yang harus berjalan terus: web, worker queue, dan scheduler.
- Env wajib: `SECRET_KEY`, `DEBUG=False`, `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, URL database, kredensial email, storage, dan gateway.

## Catatan keamanan khas stack
- `DEBUG=False` di production dan `SECRET_KEY` dari environment.
- Jangan memakai `|safe` atau `mark_safe` pada input pengguna.
- Semua query data milik pengguna difilter dengan pemiliknya, jangan hanya berdasarkan ID dari URL.
