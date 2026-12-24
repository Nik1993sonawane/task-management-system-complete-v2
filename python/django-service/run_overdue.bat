@echo off
cd /d "C:\Users\User\OneDrive\Desktop\Task-Management-System\python\django-service"
"C:\Users\User\OneDrive\Desktop\Task-Management-System\python\django-service\venv\Scripts\python.exe" manage.py update_overdue >> overdue_scheduler.log 2>&1
