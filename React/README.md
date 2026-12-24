# Task Manager React Application

React + Vite front end for the Task Management System. It contains the Login page and the Admin and User portals in one repository. The Login Vite app imports the portal components from the sibling `Admin/frontend` and `User/frontend` folders; keep this repository layout intact.

## Current URLs

- Local front end: `http://localhost:5173`
- Local Laravel API base: `http://127.0.0.1:8000/api`
- Live front-end testing URL: **Not deployed yet**
- Live API URL: **Not deployed yet**

The local Vite server proxies `/api` requests to `http://127.0.0.1:8000`. The app can use a deployed API by setting `VITE_API_URL` to its API base URL (for example, `https://api.example.com/api`) before building. Configure CORS on Laravel for the hosted front-end origin.

## Run locally (Windows PowerShell)

1. Start the Laravel API and MySQL using the backend repository instructions.
2. Open a terminal in `React/Login/frontend`.
3. Run `Copy-Item .env.example .env.local` (optional for local use; keep `VITE_API_URL` empty to use the Vite proxy).
4. Run `npm install`, then `npm run dev`.
5. Open the URL Vite prints, normally `http://localhost:5173`.

## Build

From `React/Login/frontend`, run `npm run build`. Vite builds the login shell together with the Admin and User portal source in this repository.

## Local test accounts

These are development-only seeded credentials. In `backend/laravel-api/.env`, set `SEED_DEMO_USERS=true`, then run `php artisan db:seed`:

| Role | Username | Password |
| --- | --- | --- |
| Admin | `admin` | `TaskAdmin@2026!` |
| User | `aruna.demo` | `ArunaDemo@2026!` |
| User | `nikhil.demo` | `NikhilDemo@2026!` |

Change these credentials before any public deployment. User accounts start inactive and become active after their first successful login. Do not commit `.env` or `.env.local` files.

## Related repositories

- Laravel API: [task-management-laravel-api](https://github.com/Nik1993sonawane/task-management-laravel-api)
- Django overdue service: [task-management-django-overdue](https://github.com/Nik1993sonawane/task-management-django-overdue)
