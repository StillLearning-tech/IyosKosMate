# 📘 Cheat Sheet & Rangkuman Perintah Lengkap — Project KosMate

Dokumen ini berisi rangkuman lengkap seluruh perintah **Kubernetes (`kubectl`)**, **Demo Self-Healing Realtime**, **Autoscaling (HPA) & Load Testing**, **Grafana & Prometheus (Helm)**, **Traefik Ingress**, **Debugging & PostgreSQL**, **Docker Compose**, serta **CI/CD** khusus untuk project **KosMate** di **Windows PowerShell**.

---

## ⚡ Cara Instan (1-Klik Menjalankan Semua Program Sampai Selesai)

Tidak perlu membuka banyak terminal satu per satu lagi — cukup jalankan **1 file** berikut dari Windows Explorer (klik 2x) atau dari terminal VS Code:

```powershell
# Menyalakan SEMUA layanan otomatis dari awal sampai siap pakai:
# (Docker Desktop -> Kubernetes -> Self-Heal Metrics-Server/HPA -> Pod KosMate ->
#  Traefik/Prometheus/Grafana -> Port-Forward :8081/:3000/:9090 ->
#  Auto-Import Dashboard Grafana 6-Panel -> GitHub Self-Hosted Runner -> Buka Browser)
.\JALANKAN_SEMUA_KOSMATE.bat

# Opsi tambahan via PowerShell (jika perlu):
.\start-all-kosmate.ps1 -NoBrowser          # Jalankan semua tanpa membuka tab browser otomatis
.\start-all-kosmate.ps1 -Rebuild            # Paksa build ulang image lokal & deploy ulang semua Pod
.\start-all-kosmate.ps1 -RefreshDashboard   # Paksa timpa ulang dashboard 6-panel Grafana dari file backup JSON

# Mematikan semua port-forward background (:8081, :3000, :9090) & mereset load-generator ke 0:
.\MATIKAN_SEMUA_KOSMATE.bat
```

---

## 🗺️ Ringkasan Cepat Arsitektur & Resource Cluster

| Komponen | Namespace | Nama Resource & Pod DNS | Port Cluster | Akses Lokal (Port-Forward) |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend (React + Nginx)** | `kosmate` | `statefulset/frontend` (`frontend-0`, `frontend-1`), `svc/frontend-headless`, `svc/frontend` (`frontend.kosmate.svc.cluster.local`) | `80` | Via Traefik: `http://localhost:8081` |
| **Backend (Node.js Express)** | `kosmate` | `statefulset/backend` (`backend-0`..`backend-4`), `svc/backend-headless`, `svc/backend` (`backend.kosmate.svc.cluster.local`) | `5000` | Via Traefik: `http://localhost:8081/api/*` |
| **Database (PostgreSQL 16)** | `kosmate` | `statefulset/postgres` (`postgres-0.postgres-headless.kosmate.svc.cluster.local`), `svc/postgres-service` | `5432` | `kubectl port-forward svc/postgres-service 5432:5432 -n kosmate` |
| **HPA Backend** | `kosmate` | `hpa/backend-hpa` | Min 2 / Max 5 | Target CPU `50%` |
| **Load Generator** | `kosmate` | `deployment/load-generator` | — | Default `0` replika |
| **Ingress** | `kosmate` | `ingress/kosmate-ingress` | `80` | Class: `traefik` |
| **Traefik Controller** | `traefik` | `svc/traefik` (NodePort `30080`) | `80`, `443` | `http://localhost:8081` (port-forward `8081:80`) |
| **Grafana** | `monitoring` | `svc/grafana` | `80` | `http://localhost:3000` (port-forward `3000:80`) |
| **Prometheus Server** | `monitoring` | `svc/prometheus-server` | `80` | `http://localhost:9090` (port-forward `9090:80`) |

---

## 1. 🔍 Melihat Status Cluster, Node, Pod, Service & Resource

### Cek Context & Cluster
```powershell
# Cek context Kubernetes yang sedang aktif (harus docker-desktop)
kubectl config current-context

# Lihat daftar semua context
kubectl config get-contexts

# Pindah context ke docker-desktop (jika perlu)
kubectl config use-context docker-desktop

# Info alamat API server & komponen cluster
kubectl cluster-info
```

### Cek Status Node
```powershell
# Lihat status semua node
kubectl get nodes

# Lihat detail lengkap node (IP, OS, versi Kubernetes, container runtime)
kubectl get nodes -o wide

# Inspect detail node (kapasitas CPU/RAM, kondisi, pod yang berjalan di node)
kubectl describe node desktop-control-plane

# Pantau penggunaan CPU & RAM node secara langsung (butuh metrics-server)
kubectl top nodes
```

### Cek Status Pod
```powershell
# Lihat semua pod di namespace kosmate
kubectl get pods -n kosmate

# Lihat pod beserta IP dan Node tempat pod berjalan
kubectl get pods -n kosmate -o wide

# Lihat seluruh pod di SEMUA namespace (kosmate, monitoring, traefik, kube-system)
kubectl get pods -A

# Filter pod berdasarkan label tertentu
kubectl get pods -n kosmate -l app=backend
kubectl get pods -n kosmate -l app=frontend
kubectl get pods -n kosmate -l app=postgres

# Lihat penggunaan CPU & Memory tiap pod di namespace kosmate
kubectl top pods -n kosmate

# Lihat penggunaan CPU & Memory semua pod di semua namespace
kubectl top pods -A
```

### Cek Semua Resource (Deployment, ReplicaSet, Service, Ingress, PVC, Secret, HPA)
```powershell
# Lihat ringkasan semua resource utama di namespace kosmate
kubectl get all -n kosmate

# Cek resource secara spesifik
kubectl get deployments -n kosmate
kubectl get replicasets -n kosmate
kubectl get svc -n kosmate
kubectl get ingress -n kosmate
kubectl get hpa -n kosmate
kubectl get pvc -n kosmate
kubectl get secrets -n kosmate

# Cek seluruh event terbaru di namespace kosmate (diurutkan berdasarkan waktu)
kubectl get events -n kosmate --sort-by='.lastTimestamp'
```

---

## 2. 🔄 Demo Self-Healing: Hancurkan Pod & Pantau Auto-Recovery Secara Realtime

Kubernetes Deployment menjaga jumlah replika sesuai spesifikasi (`backend`: 2, `frontend`: 2, `postgres`: 1). Jika sebuah pod dihancurkan, ReplicaSet langsung membuat pod pengganti secara otomatis.

### Cara Demo Paling Jelas (Gunakan 2 Terminal PowerShell Berdampingan)

#### 📺 Terminal 1 — Pantau Perubahan Pod Secara Realtime (`-w` / `--watch`)
```powershell
# Mode watch standar (menampilkan setiap perubahan status baris demi baris)
kubectl get pods -n kosmate -w
```

Atau jika ingin tampilan **tabel yang refresh otomatis setiap 1 detik** di PowerShell (mirip perintah `watch` di Linux):
```powershell
while ($true) { Clear-Host; Get-Date -Format "HH:mm:ss"; kubectl get pods -n kosmate -o wide; Start-Sleep -Seconds 1 }
```

*(Opsional)* Buka Terminal 3 untuk melihat **log kejadian (Events)** secara realtime saat pod dibuat ulang:
```powershell
kubectl get events -n kosmate -w
```

#### 💥 Terminal 2 — Hancurkan Pod (Simulasi Crash / Kegagalan)

**A. Hapus 1 pod spesifik (salin nama pod dari `kubectl get pods -n kosmate`):**
```powershell
kubectl delete pod <nama-pod> -n kosmate

# Contoh:
kubectl delete pod backend-68cd4b9dd4-9flkd -n kosmate
```

**B. Hapus 1 pod backend secara otomatis (tanpa perlu copy-paste nama pod):**
```powershell
$pod = kubectl get pods -n kosmate -l app=backend -o jsonpath="{.items[0].metadata.name}"
Write-Host "Menghancurkan pod: $pod" -ForegroundColor Red
kubectl delete pod $pod -n kosmate
```

**C. Hapus SEMUA pod backend sekaligus (simulasi total crash backend):**
```powershell
kubectl delete pods -l app=backend -n kosmate
```

**D. Hapus pod secara paksa & instan (simulasi mati mendadak tanpa graceful shutdown):**
```powershell
$pod = kubectl get pods -n kosmate -l app=frontend -o jsonpath="{.items[0].metadata.name}"
kubectl delete pod $pod -n kosmate --grace-period=0 --force
```

**E. Hancurkan pod Database PostgreSQL (untuk membuktikan data tetap aman berkat PVC `postgres-pvc`):**
```powershell
kubectl delete pods -l app=postgres -n kosmate
```
> 💡 Setelah pod `postgres` baru berstatus `1/1 Running`, cek kembali `http://localhost:8081` — seluruh data kamar, penghuni, dan pembayaran tetap utuh karena tersimpan di PersistentVolumeClaim `postgres-pvc`.

### 🔎 Arti Perubahan Status yang Muncul Saat `-w` (Watch)
1. **`Terminating`** — Pod lama sedang dihentikan (menerima `SIGTERM` untuk *graceful shutdown*).
2. **`Pending`** — ReplicaSet langsung membuat pod pengganti baru dan menunggu penjadwalan ke node.
3. **`ContainerCreating`** — Containerd sedang menyiapkan image dan mount volume/secret.
4. **`Running` (`0/1`)** — Container sudah menyala, tetapi *Readiness Probe* (`/ready` untuk backend, `/` untuk frontend, `pg_isready` untuk postgres) belum lulus sehingga belum menerima trafik.
5. **`Running` (`1/1`)** — *Readiness Probe* lulus! Pod pengganti sudah sehat dan siap melayani request.

---

## 3. 🚀 Deploy, Update, Rollout, & Rollback di Kubernetes

### Deploy Otomatis (Alur `Developer -> Kubernetes -> Local Docker Runtime`)
```powershell
# Satu perintah otomatis: Cek K8s -> Build image via Docker lokal -> Import ke node K8s -> Apply StatefulSet & Pod DNS
.\deploy-k8s.ps1
```

### Deploy / Sync Semua Manifest di Folder `k8s/` Secara Manual
```powershell
# Apply seluruh manifest KosMate sekaligus
kubectl apply -f k8s/namespace.yaml -f k8s/database/ -f k8s/backend/ -f k8s/frontend/ -f k8s/ingress.yaml

# Atau apply satu per satu secara berurutan
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/database/
kubectl apply -f k8s/backend/
kubectl apply -f k8s/frontend/
kubectl apply -f k8s/ingress.yaml
```

### Build & Register Image Lokal ke Node Kubernetes (`desktop-control-plane` containerd — Tanpa Docker Hub)
```powershell
# 1. Build image lokal
docker build -t kosmate-backend:latest ./backend

# 2. Simpan menjadi file .tar sementara
docker save -o backend-image.tar kosmate-backend:latest

# 3. Daftarkan langsung ke containerd Node Kubernetes
cmd /c 'docker exec -i desktop-control-plane ctr -n k8s.io images import - < "backend-image.tar"'

# Cek apakah image sudah terdaftar di containerd Kubernetes
docker exec desktop-control-plane ctr -n k8s.io images ls | Select-String "kosmate"
```

### Verifikasi Resolusi DNS Pod (`CoreDNS` & `Headless Service`)
```powershell
# Cek DNS individual Pod PostgreSQL, Backend, dan Frontend dari dalam cluster
kubectl exec -it backend-0 -n kosmate -- nslookup postgres-0.postgres-headless.kosmate.svc.cluster.local
kubectl exec -it frontend-0 -n kosmate -- nslookup backend-0.backend-headless.kosmate.svc.cluster.local
kubectl exec -it frontend-0 -n kosmate -- nslookup backend.kosmate.svc.cluster.local
```

### Update Image, Restart, Status Rollout, & Rollback StatefulSet
```powershell
# Update image StatefulSet ke tag baru
kubectl set image statefulset/backend backend=kosmate-backend:latest -n kosmate
kubectl set image statefulset/frontend frontend=kosmate-frontend:latest -n kosmate

# Restart StatefulSet (rolling restart tanpa downtime)
kubectl rollout restart statefulset/backend -n kosmate
kubectl rollout restart statefulset/frontend -n kosmate

# Pantau proses rollout sampai selesai
kubectl rollout status statefulset/backend -n kosmate --timeout=120s
kubectl rollout status statefulset/frontend -n kosmate --timeout=120s

# Lihat riwayat revisi StatefulSet
kubectl rollout history statefulset/backend -n kosmate

# Rollback ke versi sebelumnya jika versi baru bermasalah
kubectl rollout undo statefulset/backend -n kosmate

# Rollback ke nomor revisi tertentu
kubectl rollout undo statefulset/backend --to-revision=1 -n kosmate
```

### Menghapus Resource KosMate
```powershell
# Hapus semua resource aplikasi (HATI-HATI: database-pvc ikut terhapus jika folder database dihapus!)
kubectl delete -f k8s/ingress.yaml -f k8s/frontend/ -f k8s/backend/

# Hapus seluruh namespace kosmate beserta isinya (reset total)
kubectl delete namespace kosmate
```

---

## 4. 🌐 Traefik Ingress & Port-Forward Akses Aplikasi

### Menjalankan Port-Forward Traefik (Akses Web di `http://localhost:8081`)
```powershell
# Cara 1: Jalankan script .bat yang sudah tersedia
.\start-kosmate-ingress.bat

# Cara 2: Jalankan langsung di PowerShell
kubectl port-forward service/traefik 8081:80 -n traefik
```
> Biarkan terminal port-forward tetap terbuka selama aplikasi diakses. Tekan `Ctrl + C` untuk menghentikannya.

### Cek Kesehatan Endpoint Aplikasi
```powershell
# Cek halaman frontend (harus 200 OK)
curl.exe -i http://localhost:8081/

# Cek Liveness Probe backend (menampilkan nama Pod & Pod DNS yang melayani!)
curl.exe http://localhost:8081/health

# Cek Readiness Probe backend (menampilkan status koneksi & Pod DNS PostgreSQL!)
curl.exe http://localhost:8081/ready

# Cek Prometheus Metrics aplikasi KosMate
curl.exe http://localhost:8081/metrics

# Cek data API Dashboard Stats
curl.exe http://localhost:8081/api/dashboard/stats

# Cek daftar kamar (format rapi dengan PowerShell)
Invoke-RestMethod http://localhost:8081/api/kamar | ConvertTo-Json -Depth 5
```

### Cek Status & Logs Traefik
```powershell
# Cek pod & service di namespace traefik
kubectl get all -n traefik

# Cek detail ingress KosMate
kubectl describe ingress kosmate-ingress -n kosmate

# Lihat log Traefik secara realtime
kubectl logs -l app.kubernetes.io/name=traefik -n traefik -f
```

### Akses Langsung ke Service (Bypass Traefik jika perlu debugging)
```powershell
# Port-forward langsung ke Frontend (http://localhost:8080)
kubectl port-forward service/frontend 8080:80 -n kosmate

# Port-forward langsung ke Backend API (http://localhost:5000)
kubectl port-forward service/backend 5000:5000 -n kosmate

# Port-forward langsung ke PostgreSQL (localhost:5432)
kubectl port-forward service/postgres-service 5432:5432 -n kosmate
```

---

## 5. 📈 Autoscaling (HPA) & Load Testing

Konfigurasi HPA (`k8s/backend/backend-hpa.yaml`) otomatis menaikkan replika `backend` dari **2** hingga maksimal **5** saat rata-rata CPU melewati **50%**.

### Menjalankan Simulasi Load Test Lengkap
```powershell
# 1. Pastikan deployment load-generator sudah terpasang
kubectl apply -f k8s/loadtest/loadtest.yaml

# 2. Buka Terminal A — Pantau HPA secara realtime
kubectl get hpa -n kosmate -w

# 3. Buka Terminal B — Pantau Pod backend bertambah/berkurang realtime
kubectl get pods -n kosmate -l app=backend -w

# 4. Buka Terminal C — Jalankan script load test bertahap (naik -> puncak -> turun -> sepi)
.\k8s\loadtest\run-loadtest.ps1
```

### Perintah Manual HPA & Scaling
```powershell
# Lihat detail HPA (kondisi, target CPU saat ini, event scaling)
kubectl describe hpa backend-hpa -n kosmate

# Atur jumlah generator beban secara manual
kubectl scale deployment/load-generator --replicas=3 -n kosmate

# Hentikan generator beban
kubectl scale deployment/load-generator --replicas=0 -n kosmate

# Scaling manual StatefulSet frontend atau backend
kubectl scale statefulset/frontend --replicas=3 -n kosmate
kubectl scale statefulset/backend --replicas=2 -n kosmate
```

---

## 6. 📊 Monitoring: Grafana & Prometheus (Namespace `monitoring`)

### Cek Status Stack Monitoring
```powershell
# Lihat semua pod & service di namespace monitoring
kubectl get pods,svc -n monitoring

# Lihat log Grafana / Prometheus jika ada kendala
kubectl logs -l app.kubernetes.io/name=grafana -n monitoring --tail=50
kubectl logs -l app.kubernetes.io/name=prometheus,app.kubernetes.io/component=server -n monitoring -c prometheus-server --tail=50
```

### Akses Grafana (`http://localhost:3000`)
```powershell
# Jalankan port-forward Grafana
kubectl port-forward service/grafana 3000:80 -n monitoring
```

### Ambil Username & Password Admin Grafana (PowerShell)
```powershell
# Ambil Username Grafana (default: admin)
$userB64 = kubectl get secret grafana -n monitoring -o jsonpath="{.data.admin-user}"
[System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String($userB64))

# Ambil Password Admin Grafana
$passB64 = kubectl get secret grafana -n monitoring -o jsonpath="{.data.admin-password}"
[System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String($passB64))
```

### Akses Prometheus (`http://localhost:9090`)
```powershell
# Jalankan port-forward Prometheus Server
kubectl port-forward service/prometheus-server 9090:80 -n monitoring
```

> 🔗 **URL Data Source Prometheus di dalam Grafana:**
> `http://prometheus-server.monitoring.svc.cluster.local`

### Backup & Import Dashboard Grafana
- File backup dashboard proyek ini tersedia di root: `kosmate-grafana-dashboard-backup.json`.
- Untuk **Import**: Buka Grafana (`http://localhost:3000`) → menu **Dashboards** → **New** → **Import** → upload file `kosmate-grafana-dashboard-backup.json`.

### Contoh Query PromQL Berguna untuk KosMate (di Grafana / Prometheus)
```promql
# 1. Total pod yang sedang Running di namespace kosmate
count(kube_pod_status_phase{namespace="kosmate", phase="Running"} == 1)

# 2. Jumlah replika Ready per StatefulSet di namespace kosmate
kube_statefulset_status_replicas_ready{namespace="kosmate"}

# 2b. Total HTTP Request per Pod DNS dari endpoint /metrics aplikasi KosMate
kosmate_http_requests_total

# 3. Jumlah restart container per pod di namespace kosmate
kube_pod_container_status_restarts_total{namespace="kosmate"}

# 4. Penggunaan CPU per pod (dalam core) — jika cAdvisor/metrics aktif
sum(rate(container_cpu_usage_seconds_total{namespace="kosmate", container!=""}[2m])) by (pod)

# 5. Penggunaan Memory per pod (dalam MB)
sum(container_memory_working_set_bytes{namespace="kosmate", container!=""}) by (pod) / 1024 / 1024

# 6. Status HPA saat ini vs batas maksimal
kube_horizontalpodautoscaler_status_current_replicas{namespace="kosmate"}
```

### Manajemen Helm (Grafana, Prometheus, Traefik)
```powershell
# Lihat semua release Helm yang terpasang
helm list -A

# Lihat riwayat revisi release Helm
helm history grafana -n monitoring
helm history prometheus -n monitoring
helm history traefik -n traefik

# Upgrade / apply ulang konfigurasi dari file values YAML project ini
helm upgrade grafana grafana/grafana -n monitoring -f grafana-values.yaml
helm upgrade prometheus prometheus-community/prometheus -n monitoring -f prometheus-values.yaml

# Rollback jika konfigurasi values bermasalah
helm rollback grafana 1 -n monitoring
helm rollback prometheus 1 -n monitoring

# Restart pod Grafana atau Prometheus
kubectl rollout restart deployment/grafana -n monitoring
kubectl rollout restart deployment/prometheus-server -n monitoring
```

---

## 7. 🛠️ Debugging, Logs, & Akses Database PostgreSQL

### Membaca Logs Pod
```powershell
# Lihat logs semua pod backend secara realtime (follow)
kubectl logs -l app=backend -n kosmate -f --tail=50

# Lihat logs 1 pod spesifik
kubectl logs <nama-pod> -n kosmate -f

# Lihat logs pod yang baru saja crash (container sebelumnya)
kubectl logs <nama-pod> -n kosmate --previous

# Lihat logs pod frontend (access/error log Nginx)
kubectl logs -l app=frontend -n kosmate -f --tail=50

# Lihat logs PostgreSQL
kubectl logs -l app=postgres -n kosmate --tail=50
```

### Diagnosa Masalah Pod (`CrashLoopBackOff`, `Pending`, `ImagePullBackOff`)
```powershell
# Lihat detail error & event terakhir pada pod bermasalah
kubectl describe pod <nama-pod> -n kosmate

# Cek endpoints service (pastikan IP pod terdaftar di service)
kubectl get endpoints -n kosmate
```

### Masuk ke Shell Container (`exec`)
```powershell
# Masuk shell container backend-0 (Alpine sh)
kubectl exec -it backend-0 -n kosmate -- sh

# Cek koneksi via CoreDNS FQDN dari dalam pod frontend-0 ke backend
kubectl exec -it frontend-0 -n kosmate -- wget -qO- http://backend.kosmate.svc.cluster.local:5000/health
```

### Masuk ke Database PostgreSQL di Kubernetes (`psql` pada `postgres-0`)
```powershell
# Buka sesi psql interaktif langsung di pod postgres-0
kubectl exec -it postgres-0 -n kosmate -- psql -U kosmate -d kosmate_db
```
Perintah berguna di dalam `psql`:
```sql
-- Lihat semua tabel
\dt

-- Cek isi data
SELECT * FROM kamar;
SELECT * FROM penghuni;
SELECT * FROM pembayaran;
SELECT * FROM maintenance;

-- Keluar dari psql
\q
```

Atau jalankan query langsung tanpa masuk shell interaktif:
```powershell
kubectl exec postgres-0 -n kosmate -- psql -U kosmate -d kosmate_db -c "SELECT id, nomor_kamar, tipe, harga, status FROM kamar;"
```

---

## 8. 🐳 Docker Compose & Docker CLI (Alternatif Lokal)

Jika ingin menjalankan 3 container tanpa Kubernetes (Frontend `:8080`, Backend `:5000`, DB `:5432`):

```powershell
# Jalankan otomatis menggunakan script PowerShell project
.\deploy-local.ps1

# Atau jalankan manual dengan Docker Compose
docker compose up -d --build

# Cek status container
docker compose ps

# Validasi file docker-compose.yml
docker compose config

# Lihat log semua layanan secara realtime
docker compose logs -f

# Lihat log layanan tertentu saja
docker compose logs -f backend

# Hentikan container (data database di volume tetap aman)
docker compose down

# Hentikan container & hapus volume database (reset data ke init.sql)
docker compose down -v
```

### Perintah Docker Image Lokal (`kosmate-*` — Tanpa Docker Hub)
```powershell
# Lihat daftar image lokal
docker images

# Build image lokal
docker build -t kosmate-backend:latest ./backend
docker build -t kosmate-frontend:latest ./frontend
docker build -t kosmate-database:latest ./database
```

---

## 9. ⚙️ CI/CD & Automated Testing Lokal (`Developer -> Kubernetes -> Docker`)

Alur otomatis di `.github/workflows/ci.yml` (tanpa perantara Docker Hub):
1. **Stage 1 (`test`)**: Validasi `docker compose config`, jalankan `npm test` di `backend` & `frontend`, lalu verifikasi `npm run build` pada `frontend`.
2. **Stage 2 (`deploy-to-kubernetes`)**: Self-hosted Windows runner memverifikasi koneksi API Kubernetes (`docker-desktop`), membangun image `kosmate-backend:<sha>` & `kosmate-frontend:<sha>` menggunakan Docker Engine lokal pada host klaster, mendaftarkannya langsung ke `containerd` Node Kubernetes (`desktop-control-plane`), menerapkan seluruh manifest StatefulSet & Pod DNS di `k8s/`, serta memverifikasi *zero-downtime rolling update*.

### 🔎 Cara Membuktikan Deployment CI/CD Berhasil (Cek Tag Commit SHA & Digest Tanpa Docker Hub)
```powershell
# 1. Lihat kode 7-digit Commit SHA terakhir di Git (contoh: 6c40591)
git log -n 2 --oneline

# 2. Buktikan StatefulSet & Pod di Kubernetes sedang memakai tag Commit SHA tersebut!
kubectl get statefulsets -n kosmate -o wide
kubectl get pods -n kosmate -o custom-columns="POD:.metadata.name,IMAGE:.spec.containers[0].image,STATUS:.status.phase"

# 3. Lihat daftar tag (:latest & :<sha>) langsung di gudang containerd Node Kubernetes (pengganti halaman Docker Hub)
docker exec desktop-control-plane ctr -n k8s.io images ls | Select-String "kosmate"

# 4. Lihat daftar tag (:latest & :<sha>) beserta waktu pembuatan di Docker Engine lokal
docker images | Select-String "kosmate"

# 5. Lihat Image & SHA256 Image ID yang sedang jalan di dalam Pod backend-0
kubectl describe pod backend-0 -n kosmate | Select-String "Image"
```

### Menjalankan Test Lokal Sebelum Push ke GitHub
```powershell
# Test Backend
Push-Location backend; npm ci; npm test; Pop-Location

# Test & Build Frontend
Push-Location frontend; npm ci; npm test; npm run build; Pop-Location

# Validasi Docker Compose
docker compose config
```

### Menyalakan Self-Hosted Runner di Windows (`C:\actions-runner`)
```powershell
# Opsi A (Sudah Aktif Otomatis!): Auto-start setiap laptop menyala & otomatis mati saat laptop shutdown
.\setup-runner-autostart.ps1

# (Jika UAS sudah selesai dan ingin mematikan fitur auto-start saat laptop hidup):
.\setup-runner-autostart.ps1 -Disable

# Opsi B: Jalankan manual lewat shortcut .bat di project (anti-bentrok jika sudah jalan)
.\start-kosmate-runner.bat

# Opsi C: Jalankan manual langsung dari folder runner
cd C:\actions-runner
.\run.cmd
```

### Trigger Manual Test Self-Hosted Runner
- Workflow `.github/workflows/runner-test.yml` menggunakan trigger `workflow_dispatch` — buka tab **Actions** di GitHub repo → pilih **Test Self Hosted Runner** → klik **Run workflow** untuk mengecek koneksi runner Windows & `kubectl`.
