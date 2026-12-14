# Stack: Django

## Identity

- Language: Python
- Framework: Django, with Django templates (plus HTMX for interactivity) or Django as an API for a separate frontend
- Package manager: pip with a virtualenv, or uv
- Official documentation: <https://docs.djangoproject.com/> (choose the installed version)

## Prerequisites

| Tool | Check command | Minimum version |
|---|---|---|
| Python | `python --version` | As required by the latest Django version in the documentation |
| pip or uv | `pip --version` or `uv --version` | |
| Database | PostgreSQL for serious projects; SQLite is enough for prototypes | |

## Commands

| Purpose | Command |
|---|---|
| Create project | Create a virtualenv (`python -m venv .venv`, then activate it), `pip install django`, `django-admin startproject config .`, then `python manage.py startapp <app_name>` per domain |
| Install dependencies | `pip install -r requirements.txt` (or `uv sync`) |
| Dev server | `python manage.py runserver`, usually at <http://127.0.0.1:8000> |
| Create migrations | `python manage.py makemigrations` |
| Run migrations | `python manage.py migrate` |
| First admin | `python manage.py createsuperuser` |
| Lint and format | `ruff check .` and `ruff format .` |
| Test | `python manage.py test` or `pytest` with pytest-django |
| Production build | None; Django runs from source. For production, collect the static files with `python manage.py collectstatic` |
| Production readiness check | `python manage.py check --deploy` |
| Queue worker | Depends on the choice, for example `celery -A config worker` |

## Folder structure

| Content | Location |
|---|---|
| Main settings and URLs | `config/settings.py`, `config/urls.py` |
| One app per domain | `<app>/models.py`, `views.py`, `urls.py`, `forms.py`, `admin.py` |
| Business logic | `<app>/services.py` |
| Migrations | `<app>/migrations/` |
| Templates | `templates/` (base layout) and `<app>/templates/<app>/` |
| Template partials or components | `templates/components/` used with `{% include %}` |
| Static assets | `static/` |
| Tests | `<app>/tests/` |
| Env | `.env` (read with a package such as `django-environ`), `.env.example` |

## UI and styling

- Django templates with `{% extends %}`, `{% block %}`, and `{% include %}` for components.
- Light interactivity: HTMX or Alpine.js. Heavy interactivity: a separate frontend that calls the API.
- Tailwind through the Tailwind CLI or a Django integration package; without Tailwind, use CSS custom properties for tokens.
- Images: create several sizes on upload and use `srcset`, `loading="lazy"`, and `width`/`height`.

## SEO

- Title and meta: `{% block title %}` and `{% block meta_description %}` in the base template.
- Canonical and Open Graph in the base template, using `request.build_absolute_uri`.
- Sitemap: `django.contrib.sitemaps`. `robots.txt` through a simple template view.
- 404: `templates/404.html` (shown when `DEBUG=False`).
- Structured data: `<script type="application/ld+json">` in the template, with data escaped through the `json_script` filter.

## Data and backend

- Database: the Django ORM with PostgreSQL.
- Authentication: `django.contrib.auth`; `django-allauth` for email verification and social sign-in.
- Roles and authorization: built-in Groups and Permissions, plus ownership checks by filtering querysets on `request.user`.
- Validation: Forms and ModelForms; for APIs use Django REST Framework or Django Ninja.
- Queues: Celery with Redis. Also check whether the installed Django version has a built-in tasks framework with a production-ready backend.
- Scheduler: Celery Beat or a cron that calls a management command.
- Email: `django.core.mail` with SMTP or an email provider package.
- Files: `django-storages` with the S3 backend (also for R2).
- Payments: the gateway's official Python SDK or HTTP API; webhook views are excluded from CSRF and must verify signatures.

## Testing

- Django `TestCase` or pytest-django for models, views, and authorization.
- End-to-end optional: Playwright.

## Deploy

- Options: a VPS with Gunicorn (or Uvicorn for ASGI) behind Nginx, Docker, or a PaaS such as Render, Railway, or Fly.io.
- Steps: install dependencies, `python manage.py migrate`, `python manage.py collectstatic --noinput`, run `check --deploy`.
- Static assets: WhiteNoise or a CDN.
- Long-running processes: web, queue worker, and scheduler.
- Required env: `SECRET_KEY`, `DEBUG=False`, `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, database URL, email, storage, and gateway credentials.

## Stack-specific security notes

- `DEBUG=False` in production and `SECRET_KEY` from the environment.
- Never use `|safe` or `mark_safe` on user input.
- Every query on user-owned data is filtered by the owner, never only by an ID from the URL.
