# Task Management System

React Login/Admin/User portals with a Laravel 12 + Sanctum API, MySQL and a Django overdue-task service.

## Repository deliverables

The code is published as three independent private GitHub repositories under `Nik1993sonawane`.

| Repository | Local folder | Intended GitHub repository |
| --- | --- | --- |
| Laravel API | `backend/laravel-api` | [task-management-laravel-api](https://github.com/Nik1993sonawane/task-management-laravel-api.git) |
| Django overdue service | `python/django-service` | [task-management-django-overdue](https://github.com/Nik1993sonawane/task-management-django-overdue.git) |
| React application | `React` | 
[task-management-react-app](https://github.com/Nik1993sonawane/task-management-react-app.git) | 
| Task Management System Complete Project | 'All Language' |
[task-management-system-complete](https://github.com/Nik1993sonawane/task-management-system-complete.git)

The React repository includes the Login, Admin and User front ends together because the Login app imports the two portal components. Its root is `React/Login/frontend` for Vite commands.

## Terminal (Frontend)
- cd Login
- cd frontend
- npm run dev

## Terminal (Backend)
- cd backend
- cd laravel-api
- php artisan serve

## URLs

- Local API base: `http://127.0.0.1:8000/api`
- Local React app: `http://localhost:5173`
- Django HTTP API: not applicable; Django runs an overdue management command against MySQL.
- Live API URL: **Not deployed yet**
- Live front-end testing URL: **Not deployed yet**

The local React Vite server proxies `/api` to Laravel. Production hosting must route `/api` to the Laravel API or set `VITE_API_URL` to the deployed API base URL and configure Laravel CORS.

## Local test credentials

Development only; replace these before public deployment.

| Role | Username | Password | How it is created |
| --- | --- | --- | --- |
| Admin | `admin` | `TaskAdmin@2026!` | Laravel `DatabaseSeeder` defaults |
| User | `aruna.demo` | `ArunaDemo@2026!` | Set `SEED_DEMO_USERS=true`, then seed |
| User | `nikhil.demo` | `NikhilDemo@2026!` | Set `SEED_DEMO_USERS=true`, then seed |

Demo User accounts are not seeded unless explicitly enabled. In Laravel `.env`, set `SEED_DEMO_USERS=true`, then run `php artisan db:seed`. Users start inactive and become active after first successful login.

# Local test credentials

- Admin: admin / TaskAdmin@2026!
- User: aruna.demo / ArunaDemo@2026!
- User: nikhil.demo / NikhilDemo@2026!

## Run the full system locally (Windows)

1. Start MySQL and execute `Database/Query.txt` in MySQL Workbench/phpMyAdmin. It creates the `task_management` schema and Laravel tables.
2. In `backend/laravel-api`, copy `.env.example` to `.env`, set MySQL credentials, then run `composer install`, `php artisan key:generate`, and `php artisan db:seed`. Use `php artisan migrate --seed` instead if you did not run `Database/Query.txt`.
3. Start the API from `backend/laravel-api` with `php artisan serve --host=127.0.0.1 --port=8000`.
4. Start React from `React/Login/frontend` with `npm install` and `npm run dev`; open `http://localhost:5173`.
5. In `python/django-service`, install `requirements.txt`, set `TASK_DB_NAME`, `TASK_DB_USER`, `TASK_DB_PASSWORD`, `TASK_DB_HOST` and `TASK_DB_PORT` to the same MySQL connection, run `python manage.py migrate`, then start `run_overdue_loop.bat`.

## Database and API

`Database/Query.txt` contains the complete Laravel/MySQL schema. Django shares Laravel's `tasks` table and does not keep a second copy. See the individual repository READMEs for setup and endpoint details.

The API uses Sanctum bearer tokens. Admin routes manage projects, users and tasks; Users can only read and update tasks assigned to their own account. Past-due unfinished tasks become `OVERDUE`; they cannot return to `IN_PROGRESS`, and only Admin can close them. Registration requests await Admin approval and generated credentials are written to the Laravel terminal.

Google sign-in and public deployment are not configured yet. Do not commit `.env` files or publish the sample test credentials as live credentials.
