$ErrorActionPreference = "Stop"

$namespace = "kosmate"
$generator = "load-generator"
$hpa = "backend-hpa"
$backend = "backend"

$phases = @(
    [pscustomobject]@{ Name = "Naik bertahap"; Replicas = 1; Seconds = 15 }
    [pscustomobject]@{ Name = "Ramai"; Replicas = 2; Seconds = 15 }
    [pscustomobject]@{ Name = "PUNCAK"; Replicas = 3; Seconds = 20 }
    [pscustomobject]@{ Name = "Turun"; Replicas = 2; Seconds = 15 }
    [pscustomobject]@{ Name = "Sepi"; Replicas = 1; Seconds = 15 }
    [pscustomobject]@{ Name = "Gelombang kedua"; Replicas = 2; Seconds = 15 }
    [pscustomobject]@{ Name = "Sepi kembali"; Replicas = 0; Seconds = 30 }
)

try {
    kubectl -n $namespace scale deployment/$generator --replicas=0
    if ($LASTEXITCODE -ne 0) {
        throw "Gagal mengatur generator ke 0."
    }

    foreach ($phase in $phases) {
        $name  = $phase.Name
        $users = [int]$phase.Replicas
        $secs  = [int]$phase.Seconds

        Write-Host ""
        Write-Host "[$(Get-Date -Format 'HH:mm:ss')] $name"
        Write-Host "Generator: $users Pod | Durasi: $secs detik"

        kubectl -n $namespace scale deployment/$generator --replicas=$users
        if ($LASTEXITCODE -ne 0) {
            throw "Gagal mengatur jumlah generator."
        }

        if ($users -gt 0) {
            kubectl -n $namespace rollout status deployment/$generator --timeout=60s
            if ($LASTEXITCODE -ne 0) {
                throw "Generator tidak siap."
            }
        }

        Start-Sleep -Seconds $secs

        Write-Host "`n--- Kondisi HPA ---"
        kubectl -n $namespace get hpa $hpa

        Write-Host "`n--- Replika StatefulSet Backend (Pod DNS) ---"
        kubectl -n $namespace get statefulset $backend
        kubectl -n $namespace get pods -l app=backend -o wide
    }
}
finally {
    Write-Host "`nMenghentikan seluruh generator..."
    kubectl -n $namespace scale deployment/$generator --replicas=0
    Write-Host "Generator diatur kembali ke 0."
}

Write-Host "`nPengujian selesai. Pantau HPA sampai StatefulSet backend kembali ke 2 replika (backend-0 & backend-1)."
