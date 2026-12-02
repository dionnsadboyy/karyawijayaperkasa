@echo off
setlocal
where py >nul 2>nul
if %errorlevel% equ 0 (
  py -3 "%~dp0buka_admin.py"
  exit /b
)
where python >nul 2>nul
if %errorlevel% equ 0 (
  python "%~dp0buka_admin.py"
  exit /b
)
echo Python tidak ditemukan. Buka folder website dengan Live Server di VS Code,
echo lalu buka admin/login.html. Petunjuk lengkap ada di README.txt.
pause
