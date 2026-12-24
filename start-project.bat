@echo off
setlocal
pushd "%~dp0backend\laravel-api"
php artisan migrate --seed
if errorlevel 1 (
  echo Database setup failed. Start MySQL, create task_management, and check backend/laravel-api/.env.
  popd
  pause
  exit /b 1
)
start "Task Manager API" /D "%~dp0backend\laravel-api" cmd /k "php artisan serve --host=127.0.0.1 --port=8000"
popd
start "Task Manager Login" /D "%~dp0Login\frontend" cmd /k "npm run dev"
start "Task Overdue Worker" /D "%~dp0python\django-service" cmd /k "run_overdue_loop.bat"
echo Login page starts in the Vite terminal. Use the seeded Admin account from README.md.
endlocal
