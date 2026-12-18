$ErrorActionPreference = "Stop"

$repoPath = $PSScriptRoot
Set-Location $repoPath

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   KosMate Kubernetes Deployment                          " -ForegroundColor Cyan
Write-Host "   Alur: Developer -> Kubernetes -> Local Docker Runtime  " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Verifikasi koneksi ke Kubernetes API Server
$context = (kubectl config current-context).Trim()
Write-Host "`n[1/4] Memeriksa Klaster Kubernetes (Context: $context)..." -ForegroundColor Cyan
kubectl get nodes -o wide
if ($LASTEXITCODE -ne 0) {
    throw "Klaster Kubernetes tidak dapat dihubungi. Pastikan Docker Desktop & Kubernetes aktif."
}

# 2. Build image menggunakan Docker Engine lokal & daftarkan ke runtime Node Kubernetes (tanpa Docker Hub)
Write-Host "`n[2/4] Membangun image container melalui Docker Engine untuk Node Kubernetes..." -ForegroundColor Cyan
$services = @(
    @{ Name = "backend";  Context = "./backend";  Tag = "kosmate-backend:latest";  Archive = "kosmate-backend-local.tar" },
    @{ Name = "frontend"; Context = "./frontend"; Tag = "kosmate-frontend:latest"; Archive = "kosmate-frontend-local.tar" }
)

foreach ($svc in $services) {
    Write-Host " -> Building $($svc.Tag)..." -ForegroundColor Yellow
    docker build -t $svc.Tag $svc.Context
    if ($LASTEXITCODE -ne 0) { throw "Gagal build $($svc.Tag)" }

    docker save -o $svc.Archive $svc.Tag
    if ($LASTEXITCODE -ne 0) { throw "Gagal menyimpan archive $($svc.Archive)" }

    Write-Host " -> Importing $($svc.Tag) ke Kubernetes containerd (desktop-control-plane)..." -ForegroundColor Yellow
    docker cp $svc.Archive "desktop-control-plane:/var/tmp/$($svc.Archive)"
    if ($LASTEXITCODE -ne 0) { throw "Gagal menyalin $($svc.Archive) ke node Kubernetes" }
    docker exec desktop-control-plane ctr -n k8s.io images import "/var/tmp/$($svc.Archive)"
    if ($LASTEXITCODE -ne 0) { throw "Gagal import $($svc.Tag) ke node Kubernetes" }
    docker exec desktop-control-plane rm -f "/var/tmp/$($svc.Archive)"

    Remove-Item $svc.Archive -Force -ErrorAction SilentlyContinue
}

# 3. Terapkan manifest Kubernetes (StatefulSet + Headless Service Pod DNS)
Write-Host "`n[3/4] Menerapkan manifest Kubernetes ke namespace 'kosmate'..." -ForegroundColor Cyan
kubectl delete deployment frontend backend postgres -n kosmate --ignore-not-found
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/database/
kubectl apply -f k8s/backend/
kubectl apply -f k8s/frontend/
kubectl apply -f k8s/ingress.yaml
kubectl apply -f k8s/loadtest/loadtest.yaml

# Restart rolling update agar image terbaru langsung digunakan
kubectl rollout restart statefulset/backend -n kosmate
kubectl rollout restart statefulset/frontend -n kosmate

# 4. Tunggu kesiapan seluruh Pod berbasis DNS
Write-Host "`n[4/4] Menunggu seluruh Pod StatefulSet siap (Ready)..." -ForegroundColor Cyan
kubectl rollout status statefulset/postgres -n kosmate --timeout=120s
kubectl rollout status statefulset/backend -n kosmate --timeout=120s
kubectl rollout status statefulset/frontend -n kosmate --timeout=120s

Write-Host "`nStatus Resource KosMate di Kubernetes:" -ForegroundColor Green
kubectl get statefulsets,pods,svc,hpa,ingress -n kosmate -o wide

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "Deployment Selesai! Identitas DNS Pod Aktif:" -ForegroundColor Green
Write-Host " - DB Pod DNS      : postgres-0.postgres-headless.kosmate.svc.cluster.local" -ForegroundColor Green
Write-Host " - Backend Pod DNS : backend-0.backend-headless.kosmate.svc.cluster.local" -ForegroundColor Green
Write-Host " - Backend Svc DNS : backend.kosmate.svc.cluster.local:5000" -ForegroundColor Green
Write-Host " - Frontend Svc DNS: frontend.kosmate.svc.cluster.local:80" -ForegroundColor Green
Write-Host "Jalankan .\start-kosmate-ingress.bat untuk akses di http://localhost:8081" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Green
