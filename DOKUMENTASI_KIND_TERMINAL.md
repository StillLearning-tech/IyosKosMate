# Dokumentasi Menjalankan Project KosMate Menggunakan Kind (Awal Sampai Selesai)

Dokumen ini mencatat seluruh urutan perintah terminal (**Windows PowerShell** / **Git Bash**) dari awal hingga akhir untuk menjalankan project **KosMate** di atas **Kind (Kubernetes in Docker)** sampai dapat mengakses **Frontend**, **Grafana (6-panel dashboard)**, **Prometheus**, menguji **Fake Traffic**, memverifikasi **HPA (Horizontal Pod Autoscaler)**, hingga menjalankan pipeline **CI/CD** lokal.

---

## Cara Cepat (1 Command per Tahap dengan `kosmate.sh`)

Untuk penggunaan harian (di **Git Bash** / WSL / Linux / macOS), gunakan script [kosmate.sh](kosmate.sh) agar cukup 1 perintah untuk menjalankan 1 tahap penuh:

```bash
# Beri izin eksekusi (sekali saja di Linux/WSL/macOS)
chmod +x kosmate.sh

# 1. Tahap Deploy (buat cluster Kind, build & load image, apply manifest + Traefik -> langsung akses http://localhost:8081)
./kosmate.sh deploy

# 2. Tahap Metrics & Monitoring (metrics-server + Prometheus :9090 + Grafana :3000 + auto-import dashboard 6-panel)
./kosmate.sh metrics

# 3. Tahap Tes Fake Traffic & HPA (naik bertahap 5 -> 8 pod, tahan 30 detik, lalu otomatis turun kembali ke 5 pod normal)
./kosmate.sh hpa
# Atau mode hold (tetap menyala di puncak 8 pod sampai kamu matikan manual):
./kosmate.sh hpa hold
./kosmate.sh hpa-stop

# 4. Tahap CI/CD Rolling Update (setelah ubah kode -> commit & push ke GitHub -> GitHub Actions selesai)
./kosmate.sh cicd             # Cek status GitHub Actions -> build & rolling update backend + frontend ke Commit SHA terbaru
./kosmate.sh cicd frontend    # Khusus rolling update frontend saja (lebih cepat saat cuma ubah frontend)
./kosmate.sh cicd backend     # Khusus rolling update backend saja
./kosmate.sh cicd --with-test # Jika ingin sekalian jalankan npm test lokal juga

# --- Utilitas tambahan ---
./kosmate.sh all       # Jalankan berurutan: deploy -> metrics -> hpa
./kosmate.sh status    # Cek ringkasan node, pod, HPA, health endpoint & login Grafana
./kosmate.sh destroy   # Hapus cluster Kind "kosmate"
```

> **Menjalankan dari Windows PowerShell:**
> ```powershell
> & "C:\Program Files\Git\bin\bash.exe" ./kosmate.sh deploy
> & "C:\Program Files\Git\bin\bash.exe" ./kosmate.sh metrics
> & "C:\Program Files\Git\bin\bash.exe" ./kosmate.sh hpa
> & "C:\Program Files\Git\bin\bash.exe" ./kosmate.sh cicd
> ```

---

## Ringkasan Akses Layanan

Karena cluster `kind` dibuat dengan `extraPortMappings` pada [kind-config.yaml](kind-config.yaml), seluruh layanan langsung dapat diakses di `localhost` **tanpa perlu membuka terminal `kubectl port-forward`**:

| Layanan | URL Akses | Service & NodePort di Cluster |
| :--- | :--- | :--- |
| **Frontend KosMate (via Traefik)** | `http://localhost:8081` | `traefik/traefik` (`80:30080`) |
| **Backend Health & Ready** | `http://localhost:8081/health` & `/ready` | Proxy Nginx -> `kosmate/backend:5000` |
| **Backend API Stats** | `http://localhost:8081/api/dashboard/stats` | Proxy Nginx -> `kosmate/backend:5000` |
| **Grafana Monitoring UI** | `http://localhost:3000` | `monitoring/grafana` (`80:30300`) |
| **Dashboard 6-Panel KosMate** | `http://localhost:3000/d/adm76bb/kosmate-kubernetes-monitoring` | Auto-provisioned dari `kosmate-grafana-dashboard-backup.json` |
| **Prometheus Server** | `http://localhost:9090` | `monitoring/prometheus-server` (`80:30090`) |

---

## Tahap 1 — Cek Prasyarat & Instalasi Kind

Pastikan Docker Desktop sedang berjalan dan `kubectl` tersedia. Jika `kind` belum terinstal, instal menggunakan `winget`:

```powershell
# 1. Cek Docker & kubectl
docker --version
docker info --format "{{.ServerVersion}}"
kubectl version --client

# 2. Instal Kind via winget (jika belum terinstal)
winget install --id Kubernetes.kind -e --accept-package-agreements --accept-source-agreements

# 3. (Opsional) Restart terminal agar PATH terbaru terbaca, lalu cek versi kind
kind version
```

> **Catatan Windows:** Jika `kind` belum langsung dikenali di sesi terminal yang sama setelah instalasi, gunakan path lengkapnya atau buka terminal PowerShell baru:
> ```powershell
> $kindExe = "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\Kubernetes.kind_Microsoft.Winget.Source_8wekyb3d8bbwe\kind.exe"
> & $kindExe version
> ```

---

## Tahap 2 — Buat Konfigurasi & Cluster Kind

File [kind-config.yaml](kind-config.yaml) di root project memetakan NodePort cluster ke port lokal host (`8081`, `3000`, `9090`):

```yaml
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
name: kosmate
nodes:
  - role: control-plane
    kubeadmConfigPatches:
      - |
        kind: InitConfiguration
        nodeRegistration:
          kubeletExtraArgs:
            node-labels: "ingress-ready=true"
    extraPortMappings:
      - containerPort: 30080
        hostPort: 8081
        protocol: TCP
      - containerPort: 30300
        hostPort: 3000
        protocol: TCP
      - containerPort: 30090
        hostPort: 9090
        protocol: TCP
```

Jalankan perintah berikut dari root folder project (`d:\jos\IyosKosMate`):

```powershell
# Buat cluster kind bernama "kosmate"
kind create cluster --config kind-config.yaml

# Pastikan context aktif adalah "kind-kosmate" dan node berstatus Ready
kubectl config current-context
kubectl get nodes -o wide
kubectl get storageclass
```

---

## Tahap 3 — Build Image Lokal & Load ke Cluster Kind

Build image `backend` dan `frontend` di Docker Engine lokal, lalu muat langsung ke dalam node `kind` (tanpa push ke Docker Hub):

```powershell
# 1. Build image backend & frontend
docker build -t kosmate-backend:latest ./backend
docker build -t kosmate-frontend:latest ./frontend

# 2. Load kedua image ke node cluster kind "kosmate"
kind load docker-image kosmate-backend:latest kosmate-frontend:latest --name kosmate
```

---

## Tahap 4 — Deploy Manifest Aplikasi KosMate

Terapkan `namespace`, `secret` PostgreSQL, `database`, `backend` (beserta `backend-hpa`), `frontend`, `ingress`, dan `load-generator`:

```powershell
# 1. Buat namespace kosmate
kubectl apply -f k8s/namespace.yaml

# 2. Buat Secret database PostgreSQL
kubectl create secret generic postgres-secret -n kosmate `
  --from-literal=POSTGRES_DB=kosmate_db `
  --from-literal=POSTGRES_USER=kosmate `
  --from-literal=POSTGRES_PASSWORD=kosmate_secret `
  --dry-run=client -o yaml | kubectl apply -f -

# 3. Apply seluruh manifest Kubernetes KosMate
kubectl apply -f k8s/database/
kubectl apply -f k8s/backend/
kubectl apply -f k8s/frontend/
kubectl apply -f k8s/ingress.yaml
kubectl apply -f k8s/loadtest/loadtest.yaml

# 4. Tunggu seluruh StatefulSet siap (Running & Ready)
kubectl rollout status statefulset/postgres -n kosmate --timeout=240s
kubectl rollout status statefulset/backend -n kosmate --timeout=180s
kubectl rollout status statefulset/frontend -n kosmate --timeout=180s

# 5. Verifikasi pod & resource
kubectl get pods,svc,hpa,ingress,pvc -n kosmate -o wide
```

---

## Tahap 5 — Instalasi Metrics Server (Wajib untuk HPA di Kind)

Kind belum menyertakan `metrics-server` secara default, dan kubelet di Kind memakai sertifikat self-signed sehingga perlu flag `--kubelet-insecure-tls`:

```powershell
# 1. Instal manifest resmi metrics-server
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml

# 2. Patch deployment metrics-server untuk menambahkan --kubelet-insecure-tls
$patchFile = "$env:TEMP\ms-patch.json"
[System.IO.File]::WriteAllText(
  $patchFile,
  '[{"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-insecure-tls"}]',
  [System.Text.UTF8Encoding]::new($false)
)
kubectl patch deployment metrics-server -n kube-system --type=json --patch-file $patchFile
Remove-Item $patchFile -Force

# 3. Tunggu metrics-server siap
kubectl rollout status deployment/metrics-server -n kube-system --timeout=180s

# 4. Verifikasi metrik CPU & RAM terbaca (bukan <unknown>)
kubectl top pods -n kosmate
kubectl get hpa -n kosmate
```

---

## Tahap 6 — Instalasi Traefik Ingress, Prometheus, dan Grafana via Helm

> **Catatan Windows Smart App Control:** Jika binary lokal `helm.exe` diblokir oleh *Application Control policy* Windows, gunakan container resmi **`alpine/helm:3.17.3`** yang dihubungkan ke network Docker `kind` menggunakan kubeconfig internal Kind.

```powershell
# 1. Pull image resmi Helm
docker pull alpine/helm:3.17.3

# 2. Export kubeconfig internal cluster kind (tanpa UTF-8 BOM)
$kcPath = "$env:TEMP\kind-kosmate-internal.yaml"
$kcContent = (kind get kubeconfig --name kosmate --internal) -join "`n"
[System.IO.File]::WriteAllText($kcPath, $kcContent, [System.Text.UTF8Encoding]::new($false))

# 3. Instal Traefik (NodePort 30080), Prometheus (NodePort 30090), dan Grafana (NodePort 30300)
docker run --rm --network kind `
  -v "${kcPath}:/root/.kube/config:ro" `
  -v "${PWD}:/work:ro" `
  --entrypoint sh alpine/helm:3.17.3 -c "set -e;
    helm repo add traefik https://traefik.github.io/charts;
    helm repo add prometheus-community https://prometheus-community.github.io/helm-charts;
    helm repo add grafana https://grafana.github.io/helm-charts;
    helm repo update;
    helm upgrade --install traefik traefik/traefik -n traefik --create-namespace --set service.spec.type=NodePort --set ports.web.nodePort=30080;
    helm upgrade --install prometheus prometheus-community/prometheus -n monitoring --create-namespace -f /work/prometheus-values.yaml --set server.service.type=NodePort --set server.service.nodePort=30090;
    helm upgrade --install grafana grafana/grafana -n monitoring --create-namespace -f /work/grafana-values.yaml --set service.type=NodePort --set service.nodePort=30300;
    helm list -A"

# 4. Hapus file kubeconfig sementara
Remove-Item $kcPath -Force

# 5. Tunggu seluruh pod Traefik, Prometheus, dan Grafana berstatus Ready
kubectl rollout status deployment/traefik -n traefik --timeout=180s
kubectl rollout status deployment/prometheus-kube-state-metrics -n monitoring --timeout=180s
kubectl rollout status deployment/prometheus-server -n monitoring --timeout=300s
kubectl rollout status deployment/grafana -n monitoring --timeout=240s

# 6. Cek status pod & service
kubectl get pods,svc -n traefik
kubectl get pods,svc -n monitoring
```

---

## Tahap 7 — Ambil Kredensial & Auto-Provision Dashboard Grafana

Hubungkan Grafana ke Datasource Prometheus (`http://prometheus-server.monitoring.svc.cluster.local`) dengan UID `dg68i9s4m90cge`, lalu impor file backup dashboard 6-panel (`kosmate-grafana-dashboard-backup.json`):

```powershell
# 1. Ambil password admin Grafana dari Kubernetes Secret
$grafUser = "admin"
$grafPassB64 = kubectl get secret grafana -n monitoring -o jsonpath="{.data.admin-password}"
$grafPass = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String($grafPassB64))
Write-Host "Username Grafana : $grafUser"
Write-Host "Password Grafana : $grafPass"

# 2. Siapkan header Basic Auth
$basicAuth = [System.Convert]::ToBase64String([System.Text.Encoding]::ASCII.GetBytes("${grafUser}:${grafPass}"))
$headers = @{
  Authorization = "Basic $basicAuth"
  Accept        = "application/json"
}

# 3. Tambahkan Datasource Prometheus ke Grafana
$dsPayload = @{
  uid       = "dg68i9s4m90cge"
  name      = "Prometheus"
  type      = "prometheus"
  access    = "proxy"
  url       = "http://prometheus-server.monitoring.svc.cluster.local"
  isDefault = $true
  editable  = $true
} | ConvertTo-Json -Depth 5

Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/datasources" `
  -Headers $headers `
  -ContentType "application/json; charset=utf-8" `
  -Body ([System.Text.Encoding]::UTF8.GetBytes($dsPayload))

# 4. Impor Dashboard 6-Panel KosMate
$rawDash = [System.IO.File]::ReadAllText("$PWD\kosmate-grafana-dashboard-backup.json", [System.Text.UTF8Encoding]::UTF8)
$dashObj = $rawDash | ConvertFrom-Json
$dashObj.id = $null
$importPayload = @{
  dashboard = $dashObj
  folderId  = 0
  overwrite = $true
} | ConvertTo-Json -Depth 30

Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/dashboards/db" `
  -Headers $headers `
  -ContentType "application/json; charset=utf-8" `
  -Body ([System.Text.Encoding]::UTF8.GetBytes($importPayload))
```

---

## Tahap 8 — Verifikasi Akses Frontend, Grafana, dan Prometheus

```powershell
# 1. Cek Frontend & Backend via Traefik Ingress (http://localhost:8081)
(Invoke-WebRequest -UseBasicParsing http://localhost:8081/).StatusCode
(Invoke-WebRequest -UseBasicParsing http://localhost:8081/health).Content
(Invoke-WebRequest -UseBasicParsing http://localhost:8081/ready).Content
(Invoke-WebRequest -UseBasicParsing http://localhost:8081/api/dashboard/stats).Content

# 2. Cek Grafana (http://localhost:3000)
(Invoke-WebRequest -UseBasicParsing http://localhost:3000/api/health).Content

# 3. Cek Prometheus & pastikan metrik KosMate sudah masuk (http://localhost:9090)
(Invoke-WebRequest -UseBasicParsing http://localhost:9090/-/healthy).Content
(Invoke-RestMethod "http://localhost:9090/api/v1/query?query=kosmate_up").data.result | ConvertTo-Json -Depth 4
(Invoke-RestMethod "http://localhost:9090/api/v1/query?query=kube_horizontalpodautoscaler_status_current_replicas{namespace='kosmate'}").data.result | ConvertTo-Json -Depth 4
```

---

## Tahap 9 — Pengujian Fake Traffic & Verifikasi HPA Berjalan

Uji beban trafik palsu menggunakan `deployment/load-generator` (menembak endpoint `http://backend.kosmate.svc.cluster.local:5000/api/dashboard/stats` secara paralel) dan cek apakah `backend-hpa` aktif membaca CPU serta menaikkan replika:

```powershell
# 1. Cek kondisi HPA & total HTTP request sebelum fake traffic
kubectl get hpa -n kosmate
(Invoke-RestMethod "http://localhost:9090/api/v1/query?query=kosmate_http_requests_total").data.result |
  ForEach-Object { "$($_.metric.pod): $($_.value[1])" }

# 2. Nyalakan fake traffic (scale load-generator ke 3 pod)
kubectl scale deployment/load-generator --replicas=3 -n kosmate
kubectl rollout status deployment/load-generator -n kosmate --timeout=120s

# 3. Tunggu ~45 detik agar beban CPU terbaca metrics-server & memicu HPA
Start-Sleep -Seconds 45

# 4. Cek status HPA, pemakaian CPU pod, daftar pod backend baru, dan detail event HPA
kubectl get hpa -n kosmate
kubectl top pods -n kosmate
kubectl get pods -n kosmate -o wide
kubectl describe hpa backend-hpa -n kosmate

# 5. Cek kenaikan jumlah request di Prometheus
(Invoke-RestMethod "http://localhost:9090/api/v1/query?query=kosmate_http_requests_total").data.result |
  ForEach-Object { "$($_.metric.pod): $($_.value[1])" }

# 6. Matikan fake traffic kembali ke 0 replika setelah pengujian selesai
kubectl scale deployment/load-generator --replicas=0 -n kosmate
```

> **Alternatif skenario bertahap:** Anda juga dapat menjalankan script bawaan project:
> ```powershell
> .\k8s\loadtest\run-loadtest.ps1
> ```

### Ringkasan Hasil Pengujian Terverifikasi

- **Sebelum Fake Traffic:**
  - `backend-hpa`: `cpu: 2%/50%`, `REPLICAS: 2` (`backend-0`, `backend-1`)
  - Request Prometheus: `backend-0: 188`, `backend-1: 195`
- **Saat Fake Traffic (`load-generator` = 3 replika, durasi 45 detik):**
  - `backend-hpa`: `cpu: 194%/50%`, kondisi `ScalingActive=True (ValidMetricFound)` & `AbleToScale=True (SucceededRescale)`
  - HPA berhasil scale-up otomatis dari **`2 -> 4 -> 5` replika** (`backend-0` sampai `backend-4`)
  - Request Prometheus melonjak signifikan (`backend-0: 979`, `backend-1: 282`, dll.)
- **Sesudah Pengujian:**
  - `load-generator` dikembalikan ke `0` replika; HPA otomatis akan menurunkan replika backend kembali ke `2` setelah jendela *stabilization cooldown* (~5 menit).

---

## Tahap 10 — Menghentikan / Menghapus Cluster Kind (Cleanup)

```powershell
# Hentikan hanya load-generator (jika masih berjalan)
kubectl scale deployment/load-generator --replicas=0 -n kosmate

# Hapus seluruh cluster kind "kosmate" jika sudah selesai digunakan
kind delete cluster --name kosmate
```
