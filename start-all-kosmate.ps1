param(
    [switch]$Rebuild,
    [switch]$RefreshDashboard,
    [switch]$NoBrowser,
    [switch]$StopOnly,
    [switch]$StopRunner
)

$ErrorActionPreference = "Continue"
$ProgressPreference = "SilentlyContinue"

$repoPath = $PSScriptRoot
Set-Location $repoPath

try {
    $kubeCfg = Join-Path $env:USERPROFILE ".kube\config"
    $fs = [System.IO.File]::OpenRead($kubeCfg)
    $fs.Close()
}
catch [System.UnauthorizedAccessException] {
    Write-Host "[ERROR] Akses ke .kube\config dibatasi environment sandbox. Jalankan skrip langsung di terminal Windows." -ForegroundColor Red
    exit 2
}
catch {}

function Write-Banner {
    param([string]$Text)
    Write-Host ""
    Write-Host "==================================================================" -ForegroundColor Cyan
    Write-Host "  $Text" -ForegroundColor Cyan
    Write-Host "==================================================================" -ForegroundColor Cyan
}

function Write-Step {
    param([string]$Step, [string]$Message)
    Write-Host "`n[$Step] $Message" -ForegroundColor Cyan
}

function Write-Ok {
    param([string]$Message)
    Write-Host "  [OK]   $Message" -ForegroundColor Green
}

function Write-Info {
    param([string]$Message)
    Write-Host "  [INFO] $Message" -ForegroundColor Gray
}

function Write-Warn {
    param([string]$Message)
    Write-Host "  [WARN] $Message" -ForegroundColor Yellow
}

function Test-LocalPort {
    param([int]$Port, [int]$TimeoutMs = 400)
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $iar = $client.BeginConnect("127.0.0.1", $Port, $null, $null)
        $connected = $iar.AsyncWaitHandle.WaitOne($TimeoutMs, $false)
        if ($connected -and $client.Connected) {
            $client.EndConnect($iar)
            return $true
        }
        return $false
    }
    catch {
        return $false
    }
    finally {
        $client.Close()
    }
}

function Test-HttpOk {
    param([string]$Url, [int]$TimeoutSec = 4)
    try {
        $resp = Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec $TimeoutSec -ErrorAction Stop
        return ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 400)
    }
    catch {
        return $false
    }
}

function Stop-KosmatePortForward {
    param([int]$Port)
    $marker = "KOSMATE_PF_$Port"
    $procs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {
        ($_.CommandLine -like "*$marker*") -or
        ($_.Name -eq "kubectl.exe" -and $_.CommandLine -like "*port-forward*${Port}:*")
    }
    foreach ($p in $procs) {
        Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
    }
}

function Start-KosmatePortForward {
    param(
        [int]$Port,
        [int]$TargetPort,
        [string]$Namespace,
        [string]$Service,
        [string]$Title,
        [string]$HealthUrl
    )

    if ((Test-LocalPort -Port $Port) -and (Test-HttpOk -Url $HealthUrl)) {
        Write-Ok "Port $Port ($Title) sudah aktif dan merespons HTTP 200."
        return
    }

    if (Test-LocalPort -Port $Port) {
        Write-Warn "Port $Port terbuka tetapi tunnel tidak merespons. Memuat ulang port-forward..."
        Stop-KosmatePortForward -Port $Port
        Start-Sleep -Seconds 1
    }

    $marker = "KOSMATE_PF_$Port"
    $loopCmd = "`$host.UI.RawUI.WindowTitle = '$Title'; Write-Host '[$marker] Menjaga koneksi port-forward localhost:$Port -> svc/$Service ($Namespace)...' -ForegroundColor Cyan; while (`$true) { kubectl port-forward service/$Service ${Port}:${TargetPort} -n $Namespace; Start-Sleep -Seconds 2 }"

    Start-Process -FilePath "powershell.exe" -WindowStyle Minimized -WorkingDirectory $repoPath -ArgumentList @(
        "-NoLogo",
        "-NoProfile",
        "-ExecutionPolicy", "Bypass",
        "-Command", $loopCmd
    ) | Out-Null

    $ready = $false
    for ($i = 0; $i -lt 25; $i++) {
        Start-Sleep -Seconds 1
        if ((Test-LocalPort -Port $Port) -and (Test-HttpOk -Url $HealthUrl)) {
            $ready = $true
            break
        }
    }

    if ($ready) {
        Write-Ok "Port-forward $Title siap di http://localhost:$Port"
    }
    else {
        Write-Warn "Port-forward $Title dijalankan di background, namun endpoint $HealthUrl masih pemanasan."
    }
}

# ==================================================================
# MODE STOP ONLY (MATIKAN SEMUA PORT-FORWARD & BEBAN UJI)
# ==================================================================
if ($StopOnly) {
    Write-Banner "KOSMATE - MENGHENTIKAN BACKGROUND TUNNEL & LOAD GENERATOR"

    foreach ($p in @(8081, 3000, 9090)) {
        Stop-KosmatePortForward -Port $p
        Write-Ok "Port-forward localhost:$p dihentikan."
    }

    kubectl get nodes 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) {
        kubectl scale deployment/load-generator --replicas=0 -n kosmate 2>$null | Out-Null
        Write-Ok "Load generator diatur ke 0 replika."
    }

    if ($StopRunner) {
        Get-Process -Name "Runner.Listener", "Runner.Worker" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
        Write-Ok "GitHub Self-Hosted Runner dihentikan."
    }

    Write-Host "`nSelesai." -ForegroundColor Green
    exit 0
}

Write-Banner "KOSMATE ALL-IN-ONE LAUNCHER (KUBERNETES + MONITORING + CI/CD)"
Write-Host "  Workspace : $repoPath" -ForegroundColor Gray
Write-Host "  Waktu     : $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" -ForegroundColor Gray

# ==================================================================
# [1/7] DOCKER DESKTOP & KUBERNETES CLUSTER READINESS
# ==================================================================
Write-Step "1/7" "Memeriksa Docker Engine & Klaster Kubernetes..."

docker info 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
    $dockerCliPlugin = Join-Path $env:USERPROFILE ".docker\cli-plugins\docker-desktop.exe"
    $dockerCandidates = @(
        "$env:LOCALAPPDATA\Programs\DockerDesktop\Docker Desktop.exe",
        "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe"
    )
    $dockerExe = $dockerCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1

    $ddProc = Get-Process -Name "Docker Desktop" -ErrorAction SilentlyContinue
    if (-not $ddProc) {
        if (Test-Path $dockerCliPlugin) {
            Write-Info "Menyalakan Docker Desktop via 'docker desktop start'..."
            docker desktop start 2>$null | Out-Null
        }
        elseif ($dockerExe) {
            Write-Info "Menyalakan Docker Desktop secara otomatis ($dockerExe)..."
            Start-Process -FilePath $dockerExe | Out-Null
        }
        else {
            throw "Docker Desktop tidak ditemukan! Pastikan Docker Desktop sudah terinstal."
        }
    }
    else {
        Write-Info "Docker Desktop sedang proses booting, menunggu engine siap..."
    }

    $dockerReady = $false
    for ($sec = 0; $sec -lt 240; $sec += 4) {
        docker info 2>$null | Out-Null
        if ($LASTEXITCODE -eq 0) {
            $dockerReady = $true
            break
        }
        Write-Info "Menunggu Docker Engine aktif... ($($sec + 4) detik)"
        Start-Sleep -Seconds 4
    }

    if (-not $dockerReady) {
        throw "Waktu tunggu habis (240 detik): Docker Engine belum siap."
    }
}
Write-Ok "Docker Engine aktif."

$currentCtx = (kubectl config current-context 2>$null)
if ($currentCtx -and $currentCtx.Trim() -ne "docker-desktop") {
    Write-Info "Mengalihkan context Kubernetes ke 'docker-desktop'..."
    kubectl config use-context docker-desktop | Out-Null
}

$k8sReady = $false
for ($sec = 0; $sec -lt 240; $sec += 4) {
    $nodesJsonRaw = kubectl get nodes -o json 2>$null
    if ($LASTEXITCODE -eq 0 -and $nodesJsonRaw) {
        try {
            $nodesObj = $nodesJsonRaw | ConvertFrom-Json
            foreach ($node in $nodesObj.items) {
                $readyCond = $node.status.conditions | Where-Object { $_.type -eq "Ready" -and $_.status -eq "True" }
                if ($readyCond) {
                    $k8sReady = $true
                    break
                }
            }
        }
        catch {}
    }
    if ($k8sReady) { break }
    Write-Info "Menunggu Node Kubernetes (desktop-control-plane) berstatus Ready... ($($sec + 4) detik)"
    Start-Sleep -Seconds 4
}

if (-not $k8sReady) {
    throw "Klaster Kubernetes belum Ready setelah 240 detik. Pastikan fitur Kubernetes dicentang di Docker Desktop."
}
Write-Ok "Node Kubernetes 'desktop-control-plane' berstatus Ready."

# ==================================================================
# [2/7] SELF-HEAL INFRASTRUKTUR (METRICS-SERVER & CLEANUP POD STUCK)
# ==================================================================
Write-Step "2/7" "Memulihkan Metrics-Server (HPA) & membersihkan Pod sisa..."

$nsKosmateExists = kubectl get namespace kosmate --ignore-not-found -o name 2>$null
if ($nsKosmateExists) {
    kubectl scale deployment/load-generator --replicas=0 -n kosmate 2>$null | Out-Null

    foreach ($ns in @("kosmate", "monitoring")) {
        $podsRaw = kubectl get pods -n $ns -o json 2>$null
        if ($LASTEXITCODE -eq 0 -and $podsRaw) {
            $podsObj = $podsRaw | ConvertFrom-Json
            foreach ($pod in $podsObj.items) {
                $podName = $pod.metadata.name
                $isTerminating = $null -ne $pod.metadata.deletionTimestamp
                $isFailed = $pod.status.phase -in @("Failed", "Unknown")
                if ($isTerminating -or $isFailed) {
                    Write-Info "Membersihkan Pod '$podName' ($ns) yang berstatus Terminating/Failed..."
                    kubectl delete pod $podName -n $ns --grace-period=0 --force 2>$null | Out-Null
                }
            }
        }
    }
}

$msRaw = kubectl get deployment metrics-server -n kube-system -o json 2>$null
if ($LASTEXITCODE -eq 0 -and $msRaw) {
    $msObj = $msRaw | ConvertFrom-Json
    $msContainer = $msObj.spec.template.spec.containers[0]
    $rTimeout = [int]($msContainer.readinessProbe.timeoutSeconds)
    $lTimeout = [int]($msContainer.livenessProbe.timeoutSeconds)

    if ($rTimeout -lt 5 -or $lTimeout -lt 5) {
        Write-Info "Memperkuat timeout probe metrics-server (1s -> 5s) agar HPA tidak <unknown>..."
        $msPatch = '[{"op":"add","path":"/spec/template/spec/containers/0/readinessProbe/timeoutSeconds","value":5},{"op":"add","path":"/spec/template/spec/containers/0/readinessProbe/periodSeconds","value":10},{"op":"add","path":"/spec/template/spec/containers/0/readinessProbe/failureThreshold","value":6},{"op":"add","path":"/spec/template/spec/containers/0/livenessProbe/timeoutSeconds","value":5},{"op":"add","path":"/spec/template/spec/containers/0/livenessProbe/periodSeconds","value":10},{"op":"add","path":"/spec/template/spec/containers/0/livenessProbe/failureThreshold","value":6}]'
        $msPatchFile = Join-Path $env:TEMP "kosmate-ms-patch.json"
        [System.IO.File]::WriteAllText($msPatchFile, $msPatch, [System.Text.Encoding]::ASCII)
        kubectl patch deployment metrics-server -n kube-system --type=json --patch-file $msPatchFile | Out-Null
        Remove-Item $msPatchFile -Force -ErrorAction SilentlyContinue
    }

    kubectl rollout status deployment/metrics-server -n kube-system --timeout=60s 2>$null | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Write-Warn "Merestart metrics-server agar pembacaan CPU HPA pulih..."
        kubectl rollout restart deployment/metrics-server -n kube-system | Out-Null
        kubectl rollout status deployment/metrics-server -n kube-system --timeout=90s | Out-Null
    }
    Write-Ok "Metrics-Server aktif (siap menyuplai metrik CPU ke HPA)."
}
else {
    Write-Warn "Deployment metrics-server tidak ditemukan di kube-system."
}

# ==================================================================
# [3/7] VERIFIKASI IMAGE CONTAINERD & STATEFULSET KOSMATE
# ==================================================================
Write-Step "3/7" "Memastikan Image Container & StatefulSet KosMate aktif..."

$ctrImages = docker exec desktop-control-plane ctr -n k8s.io images ls -q 2>$null
$hasBackendLatest  = [bool]($ctrImages | Where-Object { $_ -like "*kosmate-backend:latest*" })
$hasFrontendLatest = [bool]($ctrImages | Where-Object { $_ -like "*kosmate-frontend:latest*" })

if ($Rebuild -or (-not $hasBackendLatest) -or (-not $hasFrontendLatest)) {
    Write-Info "Membangun & mengimpor image lokal ke containerd Node Kubernetes (tanpa Docker Hub)..."
    $services = @(
        @{ Name = "backend";  Context = "./backend";  Tag = "kosmate-backend:latest";  Archive = "kosmate-backend-local.tar" },
        @{ Name = "frontend"; Context = "./frontend"; Tag = "kosmate-frontend:latest"; Archive = "kosmate-frontend-local.tar" }
    )

    foreach ($svc in $services) {
        Write-Info " -> docker build $($svc.Tag)..."
        docker build -t $svc.Tag $svc.Context
        if ($LASTEXITCODE -ne 0) { throw "Gagal build $($svc.Tag)" }

        docker save -o $svc.Archive $svc.Tag
        if ($LASTEXITCODE -ne 0) { throw "Gagal save $($svc.Archive)" }

        docker cp $svc.Archive "desktop-control-plane:/var/tmp/$($svc.Archive)"
        if ($LASTEXITCODE -ne 0) { throw "Gagal menyalin $($svc.Archive) ke desktop-control-plane" }

        docker exec desktop-control-plane ctr -n k8s.io images import "/var/tmp/$($svc.Archive)" | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "Gagal import $($svc.Tag) ke containerd k8s.io" }

        docker exec desktop-control-plane rm -f "/var/tmp/$($svc.Archive)" | Out-Null
        Remove-Item $svc.Archive -Force -ErrorAction SilentlyContinue
    }
    $ctrImages = docker exec desktop-control-plane ctr -n k8s.io images ls -q 2>$null
    Write-Ok "Image kosmate-backend & kosmate-frontend terdaftar di containerd Node Kubernetes."
}
else {
    Write-Ok "Image container KosMate sudah tersedia di containerd Node Kubernetes."
}

# Simpan image tag aktif saat ini (mis. tag commit SHA hasil CI/CD) agar tidak tertimpa :latest tanpa sengaja
$savedBackendImg  = (kubectl get statefulset backend -n kosmate -o jsonpath="{.spec.template.spec.containers[0].image}" 2>$null)
$savedFrontendImg = (kubectl get statefulset frontend -n kosmate -o jsonpath="{.spec.template.spec.containers[0].image}" 2>$null)

kubectl apply -f k8s/namespace.yaml | Out-Null
kubectl delete deployment frontend backend postgres -n kosmate --ignore-not-found 2>$null | Out-Null

$existingSecret = kubectl get secret postgres-secret -n kosmate --ignore-not-found -o name 2>$null
if (-not $existingSecret) {
    Write-Info "Membuat secret fallback postgres-secret..."
    kubectl create secret generic postgres-secret -n kosmate `
        --from-literal=POSTGRES_DB=kosmate_db `
        --from-literal=POSTGRES_USER=kosmate `
        --from-literal=POSTGRES_PASSWORD=kosmate_secret | Out-Null
}

kubectl apply -f k8s/database/ | Out-Null
kubectl apply -f k8s/backend/ | Out-Null
kubectl apply -f k8s/frontend/ | Out-Null
kubectl apply -f k8s/ingress.yaml | Out-Null
kubectl apply -f k8s/loadtest/loadtest.yaml | Out-Null
kubectl scale deployment/load-generator --replicas=0 -n kosmate 2>$null | Out-Null

if (-not $Rebuild) {
    if ($savedBackendImg -and $savedBackendImg -ne "kosmate-backend:latest") {
        $tagExists = [bool]($ctrImages | Where-Object { $_ -like "*$savedBackendImg*" })
        if ($tagExists) {
            kubectl set image statefulset/backend "backend=$savedBackendImg" -n kosmate 2>$null | Out-Null
        }
    }
    if ($savedFrontendImg -and $savedFrontendImg -ne "kosmate-frontend:latest") {
        $tagExists = [bool]($ctrImages | Where-Object { $_ -like "*$savedFrontendImg*" })
        if ($tagExists) {
            kubectl set image statefulset/frontend "frontend=$savedFrontendImg" -n kosmate 2>$null | Out-Null
        }
    }
}
else {
    kubectl rollout restart statefulset/backend -n kosmate | Out-Null
    kubectl rollout restart statefulset/frontend -n kosmate | Out-Null
}

Write-Info "Menunggu kesiapan Pod StatefulSet berbasis DNS (postgres, backend, frontend)..."
kubectl rollout status statefulset/postgres -n kosmate --timeout=180s | Out-Null
if ($LASTEXITCODE -ne 0) { throw "StatefulSet postgres gagal mencapai status Ready." }

kubectl rollout status statefulset/backend -n kosmate --timeout=180s | Out-Null
if ($LASTEXITCODE -ne 0) { throw "StatefulSet backend gagal mencapai status Ready." }

kubectl rollout status statefulset/frontend -n kosmate --timeout=180s | Out-Null
if ($LASTEXITCODE -ne 0) { throw "StatefulSet frontend gagal mencapai status Ready." }

Write-Ok "Seluruh Pod aplikasi KosMate (postgres, backend, frontend) berstatus Running & Ready!"

# ==================================================================
# [4/7] VERIFIKASI TRAEFIK INGRESS & STACK MONITORING (PROMETHEUS + GRAFANA)
# ==================================================================
Write-Step "4/7" "Memeriksa Traefik Ingress, Prometheus, dan Grafana..."

$traefikSvc = kubectl get svc traefik -n traefik --ignore-not-found -o name 2>$null
if (-not $traefikSvc -and (Get-Command helm -ErrorAction SilentlyContinue)) {
    Write-Info "Menginstal Traefik Ingress Controller via Helm..."
    helm repo add traefik https://traefik.github.io/charts 2>$null | Out-Null
    helm repo update 2>$null | Out-Null
    helm upgrade --install traefik traefik/traefik -n traefik --create-namespace | Out-Null
}
kubectl rollout status deployment/traefik -n traefik --timeout=120s | Out-Null
Write-Ok "Traefik Ingress Controller siap."

$promSvc = kubectl get svc prometheus-server -n monitoring --ignore-not-found -o name 2>$null
if (-not $promSvc -and (Get-Command helm -ErrorAction SilentlyContinue)) {
    Write-Info "Menginstal Prometheus Stack via Helm..."
    helm repo add prometheus-community https://prometheus-community.github.io/helm-charts 2>$null | Out-Null
    helm repo update 2>$null | Out-Null
    helm upgrade --install prometheus prometheus-community/prometheus -n monitoring --create-namespace -f prometheus-values.yaml | Out-Null
}

$grafSvc = kubectl get svc grafana -n monitoring --ignore-not-found -o name 2>$null
if (-not $grafSvc -and (Get-Command helm -ErrorAction SilentlyContinue)) {
    Write-Info "Menginstal Grafana via Helm..."
    helm repo add grafana https://grafana.github.io/helm-charts 2>$null | Out-Null
    helm repo update 2>$null | Out-Null
    helm upgrade --install grafana grafana/grafana -n monitoring --create-namespace -f grafana-values.yaml | Out-Null
}

$grafRaw = kubectl get deployment grafana -n monitoring -o json 2>$null
if ($LASTEXITCODE -eq 0 -and $grafRaw) {
    $grafObj = $grafRaw | ConvertFrom-Json
    $currStrategy = $grafObj.spec.strategy.type
    $currCpuLimit = $grafObj.spec.template.spec.containers[0].resources.limits.cpu
    if ($currStrategy -ne "Recreate" -or $currCpuLimit -ne "1000m") {
        Write-Info "Menyesuaikan strategi deployment Grafana (Recreate & CPU limit 1000m)..."
        $grafPatch = '{"spec":{"strategy":{"type":"Recreate","rollingUpdate":null},"template":{"spec":{"containers":[{"name":"grafana","resources":{"limits":{"cpu":"1000m","memory":"512Mi"}}}]}}}}'
        $grafPatchFile = Join-Path $env:TEMP "kosmate-grafana-patch.json"
        [System.IO.File]::WriteAllText($grafPatchFile, $grafPatch, [System.Text.Encoding]::ASCII)
        kubectl patch deployment grafana -n monitoring --type=strategic --patch-file $grafPatchFile | Out-Null
        Remove-Item $grafPatchFile -Force -ErrorAction SilentlyContinue
    }
}

kubectl rollout status deployment/prometheus-kube-state-metrics -n monitoring --timeout=120s | Out-Null
kubectl rollout status deployment/prometheus-server -n monitoring --timeout=180s | Out-Null
kubectl rollout status deployment/grafana -n monitoring --timeout=180s | Out-Null
Write-Ok "Prometheus Server, Kube-State-Metrics, dan Grafana berstatus Running & Ready!"

# ==================================================================
# [5/7] JALANKAN PORT-FORWARD OTOMATIS (:8081, :3000, :9090)
# ==================================================================
Write-Step "5/7" "Menyalakan jalur Port-Forward otomatis di background..."

Start-KosmatePortForward -Port 8081 -TargetPort 80 -Namespace "traefik"    -Service "traefik"           -Title "KosMate [8081] - Web Traefik Ingress" -HealthUrl "http://127.0.0.1:8081/health"
Start-KosmatePortForward -Port 3000 -TargetPort 80 -Namespace "monitoring" -Service "grafana"           -Title "KosMate [3000] - Grafana Monitoring"  -HealthUrl "http://127.0.0.1:3000/api/health"
Start-KosmatePortForward -Port 9090 -TargetPort 80 -Namespace "monitoring" -Service "prometheus-server" -Title "KosMate [9090] - Prometheus Server"   -HealthUrl "http://127.0.0.1:9090/-/healthy"

# ==================================================================
# [6/7] AUTO-PROVISION DATASOURCE & 6-PANEL DASHBOARD GRAFANA
# ==================================================================
Write-Step "6/7" "Memastikan Datasource Prometheus & Dashboard 6-Panel Grafana terpasang..."

$grafUser = "admin"
$grafPassB64 = (kubectl get secret grafana -n monitoring -o jsonpath="{.data.admin-password}" 2>$null)
$grafPass = ""
if ($grafPassB64) {
    $grafPass = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String($grafPassB64))
}

if ($grafPass -and (Test-HttpOk -Url "http://127.0.0.1:3000/api/health")) {
    $pair = "${grafUser}:${grafPass}"
    $basicAuth = [System.Convert]::ToBase64String([System.Text.Encoding]::ASCII.GetBytes($pair))
    $headers = @{
        Authorization = "Basic $basicAuth"
        Accept        = "application/json"
    }

    $targetDsUid = "dg68i9s4m90cge"
    $dsExists = $false
    try {
        $null = Invoke-RestMethod -Method Get -Uri "http://127.0.0.1:3000/api/datasources/uid/$targetDsUid" -Headers $headers -TimeoutSec 5 -ErrorAction Stop
        $dsExists = $true
    }
    catch {
        $dsExists = $false
    }

    if (-not $dsExists) {
        Write-Info "Mendaftarkan Datasource Prometheus ($targetDsUid) ke Grafana..."
        try {
            $allDs = Invoke-RestMethod -Method Get -Uri "http://127.0.0.1:3000/api/datasources" -Headers $headers -TimeoutSec 5 -ErrorAction SilentlyContinue
            foreach ($d in $allDs) {
                if ($d.name -eq "Prometheus" -and $d.uid -ne $targetDsUid) {
                    Invoke-RestMethod -Method Delete -Uri "http://127.0.0.1:3000/api/datasources/uid/$($d.uid)" -Headers $headers -TimeoutSec 5 -ErrorAction SilentlyContinue | Out-Null
                }
            }
        }
        catch {}

        $dsPayload = @{
            uid       = $targetDsUid
            name      = "Prometheus"
            type      = "prometheus"
            access    = "proxy"
            url       = "http://prometheus-server.monitoring.svc.cluster.local"
            isDefault = $true
            editable  = $true
        } | ConvertTo-Json -Depth 5

        try {
            Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:3000/api/datasources" -Headers $headers -ContentType "application/json; charset=utf-8" -Body ([System.Text.Encoding]::UTF8.GetBytes($dsPayload)) -TimeoutSec 10 -ErrorAction Stop | Out-Null
            Write-Ok "Datasource Prometheus terhubung ke Grafana."
        }
        catch {
            Write-Warn "Gagal menambahkan datasource Prometheus: $($_.Exception.Message)"
        }
    }
    else {
        Write-Ok "Datasource Prometheus ($targetDsUid) sudah terdaftar di Grafana."
    }

    $dashFile = Join-Path $repoPath "kosmate-grafana-dashboard-backup.json"
    $dashExists = $false
    try {
        $null = Invoke-RestMethod -Method Get -Uri "http://127.0.0.1:3000/api/dashboards/uid/adm76bb" -Headers $headers -TimeoutSec 5 -ErrorAction Stop
        $dashExists = $true
    }
    catch {
        $dashExists = $false
    }

    if ((-not $dashExists -or $RefreshDashboard) -and (Test-Path $dashFile)) {
        Write-Info "Mengimpor Dashboard 6-Panel 'KosMate Kubernetes Monitoring'..."
        $rawDashJson = [System.IO.File]::ReadAllText($dashFile, [System.Text.Encoding]::UTF8)
        $dashObj = $rawDashJson | ConvertFrom-Json
        $dashObj.id = $null

        $importPayload = @{
            dashboard = $dashObj
            folderId  = 0
            overwrite = $true
        } | ConvertTo-Json -Depth 30

        try {
            Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:3000/api/dashboards/db" -Headers $headers -ContentType "application/json; charset=utf-8" -Body ([System.Text.Encoding]::UTF8.GetBytes($importPayload)) -TimeoutSec 15 -ErrorAction Stop | Out-Null
            Write-Ok "Dashboard 6-Panel KosMate berhasil terpasang di Grafana!"
        }
        catch {
            Write-Warn "Gagal mengimpor dashboard Grafana: $($_.Exception.Message)"
        }
    }
    elseif ($dashExists) {
        Write-Ok "Dashboard 6-Panel 'KosMate Kubernetes Monitoring' sudah siap di Grafana."
    }
}
else {
    Write-Warn "Melewati auto-provision Grafana karena API Grafana belum merespons."
}

# ==================================================================
# [7/7] GITHUB SELF-HOSTED RUNNER & VERIFIKASI AKHIR
# ==================================================================
Write-Step "7/7" "Memastikan GitHub Actions Self-Hosted Runner aktif..."

$runnerProc = Get-Process -Name "Runner.Listener" -ErrorAction SilentlyContinue
if ($runnerProc) {
    Write-Ok "GitHub Self-Hosted Runner sudah aktif berjalan (PID: $($runnerProc[0].Id))."
}
elseif (Test-Path "C:\actions-runner\run.cmd") {
    Write-Info "Menyalakan GitHub Self-Hosted Runner di background..."
    Start-Process -FilePath (Join-Path $repoPath "start-kosmate-runner.bat") -WindowStyle Minimized | Out-Null
    Start-Sleep -Seconds 3
    $runnerProc = Get-Process -Name "Runner.Listener" -ErrorAction SilentlyContinue
    if ($runnerProc) {
        Write-Ok "GitHub Self-Hosted Runner berhasil aktif (Listening for Jobs)."
    }
    else {
        Write-Warn "Jendela GitHub Runner telah dipicu, tunggu beberapa detik hingga terhubung ke GitHub."
    }
}
else {
    Write-Warn "Folder C:\actions-runner tidak ditemukan; melewati aktivasi runner."
}

# Tunggu maksimal 20 detik bila HPA baru saja pemanasan agar angka CPU % tampil rapi
for ($w = 0; $w -lt 4; $w++) {
    $hpaTargets = (kubectl get hpa backend-hpa -n kosmate -o jsonpath="{.status.currentMetrics[0].resource.current.averageUtilization}" 2>$null)
    if ($hpaTargets) { break }
    Start-Sleep -Seconds 5
}

Write-Banner "SEMUA LAYANAN KOSMATE SUDAH AKTIF DAN SIAP DIGUNAKAN!"

Write-Host "`n--- Status Pod Namespace 'kosmate' ---" -ForegroundColor Yellow
kubectl get pods -n kosmate -o wide

Write-Host "`n--- Status Horizontal Pod Autoscaler (HPA) ---" -ForegroundColor Yellow
kubectl get hpa -n kosmate

$runnerStatusText = if (Get-Process -Name "Runner.Listener" -ErrorAction SilentlyContinue) { "AKTIF (Listening for Jobs)" } else { "BELUM AKTIF" }

Write-Host "`n==================================================================" -ForegroundColor Green
Write-Host "  RINGKASAN AKSES & KREDENSIAL KOSMATE" -ForegroundColor Green
Write-Host "==================================================================" -ForegroundColor Green
Write-Host "  1. Web Aplikasi KosMate : http://localhost:8081" -ForegroundColor White
Write-Host "  2. Health Check Pod DNS : http://localhost:8081/health" -ForegroundColor White
Write-Host "  3. Grafana 6-Panel      : http://localhost:3000/d/adm76bb/kosmate-kubernetes-monitoring" -ForegroundColor White
Write-Host "     - Username Grafana   : $grafUser" -ForegroundColor Cyan
Write-Host "     - Password Grafana   : $grafPass" -ForegroundColor Cyan
Write-Host "  4. Prometheus Server    : http://localhost:9090/targets" -ForegroundColor White
Write-Host "  5. GitHub CI/CD Runner  : $runnerStatusText" -ForegroundColor White
Write-Host "==================================================================" -ForegroundColor Green
Write-Host "  Tips: Untuk mematikan port-forward selesai pakai, klik MATIKAN_SEMUA_KOSMATE.bat" -ForegroundColor Gray
Write-Host ""

if (-not $NoBrowser) {
    Write-Info "Membuka Web KosMate & Dashboard Grafana di browser..."
    Start-Process "http://localhost:8081" | Out-Null
    Start-Process "http://localhost:3000/d/adm76bb/kosmate-kubernetes-monitoring" | Out-Null
}
