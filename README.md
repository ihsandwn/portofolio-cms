
# 🚀 CMS Portfolio (CMS Portofolio)

A modern, high-performance Content Management System & Personal Portfolio built with **Laravel 12**, **Livewire 4**, and **TailwindCSS**.  
Two portfolio designs with English and Indonesian pages, a matching CMS and four hands-on retail workflows in AI Lab.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Laravel](https://img.shields.io/badge/laravel-12.x-red.svg)
![Livewire](https://img.shields.io/badge/livewire-4.x-pink.svg)
![PHP](https://img.shields.io/badge/php-~8.3.36-777BB4.svg)

---

## ✨ Key Features

### 🎨 Premium UI/UX
-   **Design review** — Open [compare.html](design-review/compare.html) locally to compare both designs on desktop and mobile. The prototypes use local fixtures.
-   **Portfolio** — Filterable project cards, case studies, services, writing and separate hiring and project inquiries. Self-hosted fonts, keyboard navigation and reduced motion support extend through account pages and the CMS.
-   **[AI Lab](ai-mvps/README.md)** — Try public samples in the browser or request live access to four Next.js apps. A [server-to-server exchange](docs/ai-lab-auth.md) limits live sessions to two per tool and email per calendar month.
-   **CMS dashboard** — View [anonymous aggregate counts](ai-mvps/DATABASE_INTEGRATION.md) for sample completions, live starts and contact clicks over 7 or 30 days.

### Choose a design

Set one line in the Laravel root `.env`. It controls public pages, sign-in, accounts, the CMS and all four AI apps.

| Setting | Design |
| --- | --- |
| `TEMPLATE_TYPE=editorial` | A · Warm, project-first portfolio with an illustrated desk and a terracotta IDN seal. Default for missing or unknown values. |
| `TEMPLATE_TYPE=interactive` | B · Dark, demo-first workspace with a product viewer, tool previews and a geometric IDN mark. |

Edited CMS content stays in place. After changing a cached configuration run `php artisan config:cache` in production or `php artisan config:clear` locally. Reload open pages. Existing AI sessions may take up to 15 seconds to pick up the change on reload.

Build and deploy the updated Laravel assets and all four apps once. Later template changes require no asset rebuild or per-app environment variable.

### 📚 Content System
-   **Bilingual Support**: Full English & Indonesian localization for Blog Posts.
-   **Rich Content Builder**: Drag-and-drop support for Text, Galleries, Videos, and PDFs.
-   **Smart Storage**: Native CPanel compatibility mode (`/storage` route proxy) to bypass hosting restrictions.

### 🛠 Tech Stack
-   **Backend**: Laravel 12, Spatie Permission.
-   **Frontend**: Livewire 4, Volt, TailwindCSS, Alpine.js (v3).
-   **Database**: PostgreSQL / SQLite / MySQL.
-   **Storage**: Local Filesystem with PHP-based serving fallback.

---

## 🛠 Local Development Guide

### Option 1: Docker (Recommended)

1.  **Configure `.env`**
    ```env
    DB_CONNECTION=pgsql
    DB_HOST=host.docker.internal
    DB_PORT=5432
    REDIS_HOST=redis
    ```

2.  **Start Containers**
    ```bash
    docker-compose up -d
    ```

3.  **Access App**
    Open `http://localhost:8080`

### Option 2: Standard (No Docker)

1.  **Install Dependencies**
    ```bash
    composer install && npm install
    ```

2.  **Prepare the database** — Configure the local database and application key, then run `php artisan migrate`. Use `php artisan db:seed` only on a fresh database after verifying the administrator mailbox. Existing installations keep edited CMS content and legacy AI Lab URLs.

3.  **Run dev stack**
    ```bash
    composer dev
    ```
    Uses **`npm run watch`** so assets are built to `public/build` (same origin as Laravel). If you need Vite HMR on port 5173 instead, run **`composer dev:vite`** (may conflict with strict CSP — see `docs/CSP-TROUBLESHOOTING.md`).

    Or manually: `npm run watch` + `php artisan serve`, or `npm run dev` + `php artisan serve` for full Vite.

---

## 📦 Deployment

For an existing site, follow the [Hostinger update guide for File Manager and Terminal](CPANEL_DEPLOYMENT.md). See [production setup](docs/DEPLOYMENT-PRODUCTION.md) for Laravel, MySQL and the four Vercel projects, or [Docker deployment](DEPLOYMENT.md) for container hosting.

> [!NOTE]
> See **[DEPLOYMENT.md](DEPLOYMENT.md)** for Docker Production strategies, Nginx config, and Environment setup.

---

## 📂 Project Structure

```
├── app/
│   ├── Livewire/             # Full-page components & Actions
│   └── View/Components/      # Blade Components
├── docker/                   # Docker Utils (Nginx, Entrypoint)
├── resources/
│   ├── css/                  # Tailwind Entry
│   └── views/                # Blade Templates
├── docker-compose.yml        # Local Dev Config
└── docker-compose.prod.yml   # Production Overrides
```

---

**Built with ❤️ by Ichsan Dwi Nugraha**
