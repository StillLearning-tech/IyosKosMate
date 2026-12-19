param(
    [switch]$Disable
)

$ErrorActionPreference = "Stop"

$startupDir = [Environment]::GetFolderPath("Startup")
$startupCmd = Join-Path $startupDir "KosMate-GitHub-Runner.cmd"
$runnerDir  = "C:\actions-runner"

if ($Disable) {
    if (Test-Path $startupCmd) {
        Remove-Item $startupCmd -Force
        Write-Host "[OK] Auto-start GitHub Runner berhasil dinonaktifkan dan dihapus dari Windows Startup." -ForegroundColor Yellow
    } else {
        Write-Host "[INFO] Auto-start GitHub Runner memang belum terpasang di Windows Startup." -ForegroundColor Cyan
    }
    exit 0
}

if (-not (Test-Path "$runnerDir\run.cmd")) {
    throw "Tidak ditemukan C:\actions-runner\run.cmd di laptop ini."
}

$cmdContent = @"
@echo off
REM Auto-start GitHub Actions Self-Hosted Runner (KosMate) saat laptop menyala
tasklist /FI "IMAGENAME eq Runner.Listener.exe" 2>NUL | find /I /N "Runner.Listener.exe">NUL
if "%ERRORLEVEL%"=="0" exit /b 0

start "KosMate - GitHub Self-Hosted Runner" /min cmd /c "cd /d C:\actions-runner && call run.cmd"
"@

Set-Content -Path $startupCmd -Value $cmdContent -Encoding ASCII

Write-Host "==========================================================" -ForegroundColor Green
Write-Host " [OK] Auto-Start GitHub Runner Berhasil Diaktifkan!       " -ForegroundColor Green
Write-Host " Lokasi Startup : $startupCmd" -ForegroundColor Cyan
Write-Host " - Saat laptop hidup/login : Runner otomatis nyala (minimized di taskbar)" -ForegroundColor Green
Write-Host " - Saat laptop dimatikan   : Runner otomatis ikut mati dengan aman" -ForegroundColor Green
Write-Host " - Untuk mematikan fitur ini setelah UAS selesai:" -ForegroundColor Yellow
Write-Host "   .\setup-runner-autostart.ps1 -Disable" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Green
