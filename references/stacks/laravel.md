# Stack: Laravel

## Identity

- Language: PHP
- Framework: Laravel, with Blade and Livewire, or Inertia with React or Vue
- Package manager: Composer for PHP, npm for frontend assets (Vite)
- Official documentation: <https://laravel.com/docs> (choose the installed version)

## Prerequisites

| Tool | Check command | Minimum version |
|---|---|---|
| PHP | `php -v` | As required by the latest Laravel version in the documentation |
| Composer | `composer -V` | 2.x |
| Laravel installer | `laravel --version` | Install with `composer global require laravel/installer` |
| Node.js and npm | `node -v` | LTS |
| Database | PostgreSQL or MySQL for serious projects; SQLite is enough for prototypes | |

## Commands

| Purpose | Command |
|---|---|
| Create project | `laravel new <name>` (check `laravel new --help` for non-interactive starter kit, testing, and database options). Alternative: `composer create-project laravel/laravel <name>` |
| Install dependencies | `composer install` and `npm install` |
| Dev server | `composer run dev` (runs the server, queue, Vite, and logs together), usually at <http://localhost:8000> |
| Production build | `npm run build` (Vite builds the front-end assets; the PHP code needs no build step) |
| Lint and format | `./vendor/bin/pint` (check only: `./vendor/bin/pint --test`) |
| Static analysis | Larastan (PHPStan) when installed: `./vendor/bin/phpstan analyse` |
| Test | `php artisan test` |
| Database migrations | `php artisan migrate` |
| Seed data | `php artisan db:seed` (full reset locally only: `php artisan migrate:fresh --seed`) |
| Queue worker | `php artisan queue:work` |
| Scheduler | `php artisan schedule:work` locally; a cron running `php artisan schedule:run` every minute on the server |

## Folder structure

| Content | Location |
|---|---|
| Page routes | `routes/web.php` |
| API routes | `routes/api.php` (enable with `php artisan install:api` if missing) |
| Controllers | `app/Http/Controllers/` |
| Validation | Form Requests in `app/Http/Requests/` |
| Authorization | Policies in `app/Policies/` |
| Models | `app/Models/` |
| Business logic | `app/Services/` or `app/Actions/` |
| Migrations, factories, seeders | `database/migrations/`, `database/factories/`, `database/seeders/` |
| Blade views and components | `resources/views/`, `resources/views/components/` |
| Inertia pages (when using React or Vue) | `resources/js/pages/` |
| CSS and JS | `resources/css/`, `resources/js/` |
| Static assets | `public/` |
| Configuration and env | `config/`, `.env`, `.env.example` |
| Tests | `tests/Feature/`, `tests/Unit/` |

## UI and styling

- Choose one approach with the user: Blade with Livewire (simplest for PHP teams), or Inertia with React or Vue (when the team is strong in JavaScript).
- Tailwind CSS through Vite; the official starter kits include it.
- Blade components: `resources/views/components/*.blade.php`, used as `<x-name>`.
- Images: create responsive sizes on upload (for example with an image processing package) and use `srcset`, `loading="lazy"`, and `width`/`height` attributes.

## SEO

- Title and meta: the Blade layout takes a `title` and `description` prop or section; for Inertia use the `<Head>` component.
- Canonical and Open Graph in the layout, with values from the controller or view.
- Sitemap: a route that outputs XML, or a sitemap package such as `spatie/laravel-sitemap`. `robots.txt` in `public/`.
- 404: `resources/views/errors/404.blade.php`.
- Structured data: `<script type="application/ld+json">` in the view.

## Data and backend

- Database: Eloquent ORM with migrations.
- Authentication: Laravel's official starter kits (sign-up, sign-in, email verification, password reset).
- Roles and authorization: built-in Gates and Policies; for dynamic roles, `spatie/laravel-permission`. Always check ownership in Policies.
- Validation: Form Requests.
- Queues: the database or Redis driver; Horizon to monitor Redis queues.
- Scheduler: `routes/console.php`.
- Email: Mailables sent through the queue.
- Files: `Storage` with the `s3` disk (also for R2 and other S3-compatible services).
- Payments: Laravel Cashier for Stripe or Paddle subscriptions; for Midtrans, Xendit, and other gateways use the official PHP SDK or Laravel's HTTP client. Webhook routes are excluded from CSRF and must verify signatures.

## Testing

- Feature tests for HTTP flows and authorization, using factories and `RefreshDatabase`.
- End-to-end optional: Laravel Dusk or Playwright.

## Deploy

- Options: Laravel Cloud, Laravel Forge with a VPS, a manual VPS (Nginx and PHP-FPM), or Docker. Shared hosting only for sites without queues and a scheduler.
- Server steps: `composer install --no-dev --optimize-autoloader`, `npm ci && npm run build`, `php artisan migrate --force`, `php artisan optimize`.
- Long-running processes: the web server, the queue worker (with Supervisor or a hosting feature), and a cron for the scheduler.
- Required env: `APP_KEY`, `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, database, mail, storage, and gateway credentials.

## Stack-specific security notes

- `APP_DEBUG=false` in production.
- Set `$fillable` or `$guarded` on every model to prevent mass assignment.
- Never commit `.env`.
- Use a Policy for every resource that has an owner.
