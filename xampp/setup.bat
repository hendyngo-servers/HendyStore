@echo off
setlocal

for %%I in ("%~dp0..") do set "PROJECT_ROOT=%%~fI"
for %%I in ("%~dp0..\..\..") do set "XAMPP_ROOT=%%~fI"
set "PHP_EXE=%XAMPP_ROOT%\php\php.exe"

if not exist "%PHP_EXE%" (
  set "PHP_EXE="
  for /f "delims=" %%P in ('where php 2^>nul') do if not defined PHP_EXE set "PHP_EXE=%%P"
)

if not exist "%PHP_EXE%" (
  echo [ERROR] Khong tim thay PHP. Dat repository trong C:\xampp\htdocs\HendyStore
  echo         hoac them php.exe cua XAMPP vao PATH.
  pause
  exit /b 1
)

if not exist "%PROJECT_ROOT%\.env" (
  if not exist "%PROJECT_ROOT%\.env.xampp.example" (
    echo [ERROR] Khong tim thay .env.xampp.example
    pause
    exit /b 1
  )
  copy "%PROJECT_ROOT%\.env.xampp.example" "%PROJECT_ROOT%\.env" >nul
  if errorlevel 1 (
    echo [ERROR] Khong the tao .env
    pause
    exit /b 1
  )
  echo [OK] Da tao .env local. Hay dien ADMIN_EMAIL va ADMIN_PASSWORD.
) else (
  echo [INFO] Da co .env; khong ghi de file cau hinh hien tai.
)

if not exist "%XAMPP_ROOT%\var\HendyStore\database" mkdir "%XAMPP_ROOT%\var\HendyStore\database"
if not exist "%XAMPP_ROOT%\var\HendyStore\storage" mkdir "%XAMPP_ROOT%\var\HendyStore\storage"
if not exist "%XAMPP_ROOT%\var\HendyStore\objects" mkdir "%XAMPP_ROOT%\var\HendyStore\objects"

pushd "%PROJECT_ROOT%"
"%PHP_EXE%" "xampp\check.php"
set "RESULT=%ERRORLEVEL%"
popd

if not "%RESULT%"=="0" (
  echo.
  echo [WARN] Preflight chua dat. Xem docs\xampp-local-development.md
) else (
  echo.
  echo [OK] XAMPP + SQLite local da san sang.
  echo     Website: http://localhost/HendyStore/
  echo     Admin:   http://localhost/HendyStore/admin/
)
pause
exit /b %RESULT%
