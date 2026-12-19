@echo off
title KosMate - GitHub Self-Hosted Runner

REM Cek apakah Runner.Listener.exe sudah berjalan agar tidak bentrok (double instance)
tasklist /FI "IMAGENAME eq Runner.Listener.exe" 2>NUL | find /I /N "Runner.Listener.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo [KosMate Runner] GitHub Actions Self-Hosted Runner sudah aktif berjalan!
    timeout /t 5 >NUL
    exit /b 0
)

if not exist "C:\actions-runner\run.cmd" (
    echo [ERROR] Folder C:\actions-runner tidak ditemukan!
    pause
    exit /b 1
)

echo ========================================================
echo   KosMate - Starting GitHub Self-Hosted Runner
echo   Runner akan otomatis berhenti saat laptop dimatikan.
echo ========================================================
cd /d "C:\actions-runner"
call run.cmd
