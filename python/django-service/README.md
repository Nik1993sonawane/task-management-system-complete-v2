# Task Management Django Overdue Service

Small Django service that periodically marks past-due unfinished tasks `OVERDUE` in the Laravel application's shared MySQL `tasks` table. It is a scheduled management command, not a public HTTP API.

GitHub repository: [task-management-django-overdue](https://github.com/Nik1993sonawane/task-management-django-overdue)

## Current URLs

- Laravel API used by the system: `http://127.0.0.1:8000/api`
- Django HTTP API URL: **Not applicable; this service exposes no HTTP API**
- Live service URL: **Not deployed yet**
- Live front-end testing URL: **Not deployed yet**

## Setup (Windows PowerShell)

1. Set up the Laravel API repository first and run its `database/Query.txt` schema script. Laravel and Django must connect to the same `task_management` database.
2. In this folder, create and activate a Python virtual environment, then install dependencies:

   ```powershell
   py -m venv venv
   .\venv\Scripts\Activate.ps1
   python -m pip install -r requirements.txt
   ```
3. Set the database connection environment variables to the same MySQL connection used by Laravel:

   ```powershell
   $env:TASK_DB_NAME = "task_management"
   $env:TASK_DB_USER = "root"
   $env:TASK_DB_PASSWORD = ""
   $env:TASK_DB_HOST = "127.0.0.1"
   $env:TASK_DB_PORT = "3306"
   ```

4. Run `python manage.py migrate` and `python manage.py update_overdue` once.
5. For continuous local updates, run `run_overdue_loop.bat`. It repeats the update every minute; keep that terminal open while developing.

The update only changes past-due tasks that are not `DONE`, `CLOSED`, or already `OVERDUE`. Laravel enforces the status transition rules and Admin-only overdue closure.

## Deployment

Deploy/schedule this command against the same MySQL instance as Laravel. In production, use a process supervisor or scheduled task rather than a development terminal loop. This service and the frontend have not been deployed; there are no live testing URLs yet.

Do not commit virtual environments, database passwords, or production secrets.
