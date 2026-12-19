@echo off
title KosMate - Menjalankan Semua Layanan (All-in-One Launcher)
cd /d "%~dp0"

echo ==================================================================
echo   KOSMATE ALL-IN-ONE LAUNCHER
echo   Menyalakan Docker, Kubernetes, Pod Aplikasi, HPA, Prometheus,
echo   Grafana 6-Panel, Port-Forward, dan GitHub Self-Hosted Runner...
echo ==================================================================

powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-all-kosmate.ps1" %*
set EXIT_CODE=%ERRORLEVEL%

echo.
if not "%EXIT_CODE%"=="0" (
    echo [ERROR] Terjadi kendala saat menjalankan skrip (Exit Code: %EXIT_CODE%^).
) else (
    echo [SELESAI] Seluruh sistem KosMate sudah berjalan penuh!
)
echo Tekan tombol apa saja untuk menutup jendela ringkasan ini (layanan tetap jalan di background^)...
pause >nul
exit /b %EXIT_CODE%
