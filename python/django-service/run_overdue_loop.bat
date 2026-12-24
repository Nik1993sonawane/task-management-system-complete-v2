@echo off
cd /d "%~dp0"
:again
"%~dp0venv\Scripts\python.exe" manage.py update_overdue
timeout /t 60 /nobreak >nul
goto again
