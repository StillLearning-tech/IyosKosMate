@echo off
title KosMate - Mematikan Semua Port-Forward & Load Generator
cd /d "%~dp0"

powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-all-kosmate.ps1" -StopOnly %*

echo.
timeout /t 4 >nul
