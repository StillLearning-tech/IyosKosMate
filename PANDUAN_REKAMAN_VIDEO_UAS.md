# 🎬 NASKAH LENGKAP & PANDUAN TEKNIS REKAMAN VIDEO UAS — KOSMATE
*(Format Teleprompter Adegan demi Adegan: Apa yang Dibuka, Baris Kode Mana yang Ditunjuk, Perintah Terminal yang Diketik, dan Naskah Bicara Kata demi Kata)*

---

## 🛠️ CHECKLIST PERSIAPAN WAJIB (Lakukan 10 Menit Sebelum Mulai Record!)

Sebelum menekan tombol **Start Recording** di OBS / Zoom, jalankan langkah persiapan ini supaya rekaman mulus dalam **1 kali *take*** tanpa hambatan:

### 1. Rapikan & Push Git Terlebih Dahulu (Khusus Sebelum Rekaman Video 2)
Agar saat di dalam Video 2 nanti status Git kamu bersih dan siap mendemokan perubahan 1 baris kode UI secara live, jalankan ini dulu **SEBELUM** rekaman dimulai:
```powershell
cd "D:\Semester7\Pengembangan dan Operasi\KosMate\IyosKosMate"
git add .
git commit -m "docs: finalize revised UAS report, Grafana 6-panel backup, and loadtest"
git push origin main
```
*(Tunggu ~3 menit sampai pipeline pendahuluan ini selesai hijau dan replika backend tenang kembali ke 2 Pod: `backend-0` & `backend-1`).*

### 2. Nyalakan Seluruh Program Sekaligus dengan 1 Klik (`JALANKAN_SEMUA_KOSMATE.bat`)
Tidak perlu mengetik banyak perintah manual lagi! Cukup klik 2x file **`JALANKAN_SEMUA_KOSMATE.bat`** di folder project (atau jalankan di terminal):
```powershell
.\JALANKAN_SEMUA_KOSMATE.bat
```
File ini **otomatis mengurus semuanya dari awal sampai selesai**:
1. Menyalakan **Docker Desktop** & menunggu Node Kubernetes `desktop-control-plane` berstatus `Ready`.
2. Memulihkan **`metrics-server`** agar pembacaan CPU HPA langsung muncul (tidak `<unknown>/50%`) dan membersihkan Pod `load-generator` sisa.
3. Memastikan **5 Pod inti KosMate** (`postgres-0`, `frontend-0`, `frontend-1`, `backend-0`, `backend-1`) serta Pod **Traefik, Prometheus, dan Grafana** semuanya `1/1 Running`.
4. Menyalakan otomatis **3 jendela Port-Forward** di background (`http://localhost:8081`, `http://localhost:3000`, `http://localhost:9090`) dengan fitur *auto-reconnect*.
5. Memasang otomatis **Datasource Prometheus** & **Dashboard 6-Panel `KosMate Kubernetes Monitoring`** ke Grafana beserta menampilkan **Username & Password login Grafana** di layar ringkasan.
6. Menyalakan otomatis **`KosMate - GitHub Self-Hosted Runner`** (`Listening for Jobs`) dan membuka tab browser Web KosMate & Grafana.

### 3. Siapkan Tab Aplikasi yang Akan Ditampilkan
- **Microsoft Word**: Buka file laporan final (`UAS_231111804_REVISI_FINAL.docx` / `UAS_231111804.docx`).
- **VS Code**: Buka folder `IyosKosMate`, tekan `Ctrl + =` satu/dua kali agar huruf kode besar & jelas di rekaman.
- **Browser**:
  - Tab 1: `http://localhost:8081` (Web KosMate)
  - Tab 2 (Video 2): `https://github.com/StillLearning-tech/IyosKosMate/actions` (Sudah login GitHub)
  - Tab 3 (Video 2): `http://localhost:3000` (Sudah login Grafana `admin`)

---
---

# 🎥 NASKAH LENGKAP VIDEO 1 — Implementasi Penggunaan Kubernetes
**👥 Pembicara:** **TEMAN 1** (Scene 1.1 s.d. Scene 1.5) & **TEMAN 2** (Scene 1.6 s.d. Scene 1.10)
**📌 Target Penilaian:** Poin 5 Laporan & Matriks *Penggunaan Kubernetes (15%)* + Bagian *Video (40%)*

---

## 👤 GILIRAN TEMAN 1 (Scene 1.1 – Scene 1.5)

---

### 🎬 SCENE 1.1 — Pembukaan & Pengenalan Kelompok
- **🖥️ [LAYAR YANG DIBUKA]:** Halaman Sampul (Cover) dokumen Word Laporan UAS (`UAS_231111804.docx`).
- **🖱️ [AKSI KURSOR]:** Arahkan kursor perlahan ke judul **KOSMATE** dan **Tabel Anggota Kelompok**.
- **🎙️ [NASKAH BICARA TEMAN 1 — TINGGAL BACA]:**
  > *"Selamat [pagi/siang/malam] Bapak/Ibu Dosen pengampu mata kuliah Pengembangan dan Operasi. Kami dari kelompok KosMate yang beranggotakan Josua Hutabarat (NIM 231111804), Franklin Bintang (NIM 231111622), dan Cindy Nathania (NIM 231111567).*
  >
  > *Pada Video 1 ini, saya bersama rekan saya akan menjelaskan dan mendemonstrasikan secara mendalam implementasi penggunaan Kubernetes pada aplikasi kami, selaras dengan pembahasan Bab 1, Bab 2, Bab 3, Bab 4, dan Bab 5.1 pada laporan final kami. Tujuan utama arsitektur ini adalah menjamin layanan aplikasi multi-container dapat diakses 24 jam penuh tanpa gangguan melalui mekanisme replikasi, pengalamatan Pod berbasis DNS, dan self-healing otomatis."*

---

### 🎬 SCENE 1.2 — Demo Singkat Fungsionalitas Aplikasi Web KosMate
- **🖥️ [LAYAR YANG DIBUKA]:** Pindah ke Browser Tab 1 (`http://localhost:8081`).
- **🖱️ [AKSI KURSOR]:**
  1. Tunjuk 4 kartu KPI berwarna di **Dashboard** dan bar *Tingkat Keterisian Kos*.
  2. Klik menu **Kamar** → tunjuk tabel daftar kamar & filter status.
  3. Klik menu **Penghuni** → tunjuk daftar penghuni aktif.
  4. Klik menu **Pembayaran** → tunjuk tombol **Tandai Lunas** dan tombol **Export CSV**.
  5. Klik menu **Perbaikan** → tunjuk tiket keluhan fasilitas kos.
- **🎙️ [NASKAH BICARA TEMAN 1 — TINGGAL BACA]:**
  > *"Sebelum membedah kodingan container dan Kubernetes, berikut adalah aplikasi KosMate yang saat ini sudah berjalan secara live di atas klaster Kubernetes dan diakses melalui Traefik Ingress di port 8081.*
  >
  > *Sesuai Bab 2.1 laporan kami, KosMate memiliki lima modul utama: pertama halaman **Dashboard** yang merangkum kapasitas kamar, penghuni aktif, total pendapatan sewa, dan tiket perbaikan secara real-time; kedua modul **Kamar** untuk manajemen inventaris dan tarif kamar; ketiga modul **Penghuni** yang otomatis menyinkronkan status keterisian kamar; keempat modul **Pembayaran** yang mendukung pencatatan pelunasan cepat serta ekspor laporan keuangan ke format CSV; dan kelima modul **Perbaikan** untuk memantau progres penanganan keluhan fasilitas kos."*

---

### 🎬 SCENE 1.3 — Bedah Kodingan 3 Container Inti Aplikasi di VS Code
- **🖥️ [LAYAR YANG DIBUKA]:** Buka **VS Code** pada folder `IyosKosMate`.
- **🖱️ [AKSI KURSOR & URUTAN FILE]:**
  1. Buka **`frontend/Dockerfile`**:
     - Blok **Baris 3–10** (`FROM node:20-alpine AS builder` s.d. `RUN npm run build`).
     - Blok **Baris 13–21** (`FROM nginx:alpine AS runner`, `ENV BACKEND_UPSTREAM`, `COPY nginx.conf`).
  2. Buka **`frontend/nginx.conf`**:
     - Blok **Baris 18–28** (`location /api { proxy_pass http://${BACKEND_UPSTREAM}; ... }`) dan **Baris 31–43** (`/health`, `/ready`, `/metrics`).
  3. Buka **`backend/Dockerfile`**:
     - Blok **Baris 2–6** (`builder`), **Baris 9–16** (`runner` & `USER node`), dan **Baris 22–28** (`EXPOSE 5000`, `HEALTHCHECK`, `CMD ["node", "src/server.js"]`).
  4. Buka **`k8s/database/database-init-configmap.yaml`** & **`database/init.sql`**:
     - Scroll sekilas memperlihatkan `CREATE TABLE kamar, penghuni, pembayaran, maintenance` dan `INSERT INTO` seed data.
- **🎙️ [NASKAH BICARA TEMAN 1 — TINGGAL BACA]:**
  > *"Selanjutnya, sesuai Bab 2.3 pada laporan kami, saya akan menjabarkan container apa saja yang digunakan mulai dari kodingannya.*
  >
  > *Aplikasi inti KosMate dipecah menjadi **tiga container microservice independen**:*
  > - *Pertama, pada **`frontend/Dockerfile`**, kami membangun **Container Frontend** menggunakan multi-stage build. Pada baris 3 sampai 10, stage builder berbasis `node:20-alpine` mengompilasi kode React 18, Vite, dan Tailwind CSS menjadi aset statis. Lalu pada baris 13 sampai 21, stage runner menyajikan aset tersebut menggunakan `nginx:alpine` di port 80. Pada file **`frontend/nginx.conf`** baris 18 hingga 43, container Nginx ini juga berperan sebagai internal reverse proxy yang meneruskan request `/api`, `/health`, `/ready`, dan `/metrics` menuju variabel `BACKEND_UPSTREAM` menggunakan alamat CoreDNS Kubernetes.*
  > - *Kedua, pada **`backend/Dockerfile`**, kami membangun **Container Backend API** berbasis `node:20-alpine` di port 5000. Pada baris 16 kami menerapkan keamanan `USER node` (non-root) untuk menjalankan Express REST API, koneksi pool PostgreSQL, health probes, serta eksportir metrik Prometheus.*
  > - *Ketiga adalah **Container Database** yang menggunakan image `postgres:16-alpine` di port 5432. Melalui **`database-init-configmap.yaml`**, skema keempat tabel relasional beserta seed data awal diinjeksikan secara otomatis saat inisialisasi database."*

---

### 🎬 SCENE 1.4 — Bukti Terminal Seluruh 9 Container Ekosistem Klaster UAS
- **🖥️ [LAYAR YANG DIBUKA]:** Buka Panel **Terminal PowerShell** di bagian bawah VS Code.
- **🖱️ [PERINTAH TERMINAL YANG DIKETIK TEMAN 1]:**
  ```powershell
  kubectl get pods -A -o custom-columns="NAMESPACE:.metadata.namespace,POD:.metadata.name,CONTAINERS:.spec.containers[*].name,IMAGES:.spec.containers[*].image,STATUS:.status.phase"
  ```
- **🖱️ [AKSI KURSOR]:** Tunjuk baris-baris output dari atas ke bawah (`kosmate`, `kube-system`, `monitoring`, `traefik`).
- **🎙️ [NASKAH BICARA TEMAN 1 — TINGGAL BACA]:**
  > *"Sebagai bukti nyata di klaster, perintah ini menampilkan seluruh container yang sedang aktif berjalan di semua namespace. Sesuai penjabaran Tabel Bab 2.3 laporan kami, ekosistem proyek UAS ini terdiri dari total **sembilan jenis container**:*
  > *tiga container inti aplikasi di namespace `kosmate` yaitu `frontend`, `backend`, dan `postgres` — ditambah container ke-4 yaitu `load-generator` berbasis `curl:8.12.1` saat pengujian beban; container ke-5 yaitu `traefik:v3.8.0` di namespace `traefik` sebagai Ingress Controller; container ke-6 yaitu `coredns` dan `metrics-server` di `kube-system`; serta tiga container observabilitas di namespace `monitoring` yaitu `prometheus-server`, `kube-state-metrics`, dan `grafana`."*

---

### 🎬 SCENE 1.5 — Penjelasan Perbedaan UTS vs UAS serta Kajian Gambar 3.1 (Container) vs Gambar 3.2 (Proses)
- **🖥️ [LAYAR YANG DIBUKA]:** Buka dokumen Word Laporan (`UAS_231111804.docx`) pada **Bab 2.4**, lalu scroll ke **Gambar 3.1** dan **Gambar 3.2**.
- **🖱️ [AKSI KURSOR]:**
  1. Tunjuk **Tabel Bab 2.4** (*Perbedaan Tugas UTS vs Tugas Final UAS*).
  2. Scroll ke **Gambar 3.1** (*Peta Topologi Fisik Container*) — tunjuk kotak legenda di bagian atas gambar (Namespace, Pod, Container hitam, Volume kuning).
  3. Scroll ke **Gambar 3.2** (*Diagram Alur Proses Sistem*) — tunjuk Jalur 1 (*Proses Kontrol Developer → Kubernetes → Docker*), Jalur 2 (*Proses Request Pengguna*), dan Jalur 3 (*Proses Umpan Balik Monitoring & HPA*).
- **🎙️ [NASKAH BICARA TEMAN 1 — TINGGAL BACA]:**
  > *"Pada Bab 2.4 laporan, kami juga membedakan secara tegas ruang lingkup tugas UTS dan tugas UAS. Pada tugas UTS lalu, kami hanya menjalankan 3 container tunggal di atas Docker Compose satu host tanpa replikasi failover, tanpa auto-scaling, tanpa monitoring, dan masih mendistribusikan image melalui Docker Hub publik.*
  >
  > *Sebaliknya pada proyek UAS ini, kami beralih penuh ke orkestrasi Kubernetes. Pada Bab 3 laporan, kami memisahkan representasi fisik container dan alur proses menjadi dua diagram berbeda:*
  > - ***Gambar 3.1** secara khusus memetakan **penempatan fisik ke-9 container aktual** yang dibungkus di dalam objek Pod beridentitas DNS pada masing-masing Namespace di atas runtime `containerd`.*
  > - *Sedangkan **Gambar 3.2** secara khusus memetakan **tiga alur proses sistem**: pertama alur kontrol deployment sesuai arahan kelas yaitu **Developer berinteraksi langsung ke API Kubernetes, lalu Kubelet di Kubernetes yang berinteraksi dengan Docker/containerd lokal** tanpa perantara Docker Hub; kedua alur trafik HTTP pengguna dari Traefik menuju Frontend, Backend, hingga PostgreSQL melalui CoreDNS; dan ketiga alur umpan balik metrik ke HPA serta Prometheus–Grafana.*
  >
  > *Selanjutnya, penjelasan mendalam mengenai kodingan manifest YAML Kubernetes, pembuktian Pod DNS, dan demonstrasi live Self-Healing 24 jam akan dilanjutkan oleh rekan saya."*

---
---

## 👤 GILIRAN TEMAN 2 (Scene 1.6 – Scene 1.10)

---

### 🎬 SCENE 1.6 — Bedah Kodingan Manifest YAML Kubernetes (`Namespace`, `Database`, `PVC`, & `Headless DNS`)
- **🖥️ [LAYAR YANG DIBUKA]:** Buka **VS Code** pada folder `k8s/`.
- **🖱️ [AKSI KURSOR & URUTAN FILE]:**
  1. Buka **`k8s/namespace.yaml`** (Baris 1–6: `name: kosmate`).
  2. Buka **`k8s/database/database-pvc.yaml`** (Baris 1–12: `ReadWriteOnce`, `storage: 2Gi`).
  3. Buka **`k8s/database/database-service.yaml`**:
     - Blok **Baris 3–15** (`name: postgres-headless`, `clusterIP: None`).
     - Blok **Baris 19–31** (`name: postgres-service`, `type: ClusterIP`).
  4. Buka **`k8s/database/database-deployment.yaml`**:
     - Blok **Baris 1–7** (`kind: StatefulSet`, `serviceName: postgres-headless`).
     - Blok **Baris 25–47** (`volumeMounts` `postgres-storage` & `postgres-init`, serta `readinessProbe` / `livenessProbe` `pg_isready`).
- **🎙️ [NASKAH BICARA TEMAN 2 — TINGGAL BACA]:**
  > *"Terima kasih rekan saya. Saya akan melanjutkan pembedahan manifest deklaratif Kubernetes di folder `k8s/` beserta pembuktian langsung di terminal.*
  >
  > *Pertama, seluruh komponen aplikasi kami isolasi di dalam namespace `kosmate` melalui **`k8s/namespace.yaml`**. Untuk lapisan database, pada **`database-pvc.yaml`** kami menyiapkan `PersistentVolumeClaim` sebesar 2 Gigabyte agar data kos tersimpan permanen di luar siklus hidup container.*
  >
  > *Poin arsitektur penting terdapat pada **`database-service.yaml`** baris 3 sampai 15 dan **`database-deployment.yaml`** baris 1 sampai 7: kami menerapkan objek **`StatefulSet`** yang dipasangkan dengan **`Headless Service` (`clusterIP: None`)** bernama `postgres-headless`. Dengan kombinasi ini, Pod database tidak lagi diberi nama acak oleh Kubernetes, melainkan memperoleh nama deterministik `postgres-0` dan memiliki alamat DNS individual tetap di CoreDNS yaitu `postgres-0.postgres-headless.kosmate.svc.cluster.local`, lengkap dengan pengecekan kesehatan `pg_isready`."*

---

### 🎬 SCENE 1.7 — Bedah Kodingan Manifest YAML `Backend`, `Frontend`, & `Traefik Ingress`
- **🖥️ [LAYAR YANG DIBUKA]:** Masih di **VS Code** folder `k8s/`.
- **🖱️ [AKSI KURSOR & URUTAN FILE]:**
  1. Buka **`k8s/backend/backend-service.yaml`** (Tunjuk `backend-headless` `clusterIP: None` di Baris 4–15, dan `backend` `ClusterIP` di Baris 19–31).
  2. Buka **`k8s/backend/backend-deployment.yaml`**:
     - Blok **Baris 2–9** (`kind: StatefulSet`, `serviceName: backend-headless`, `podManagementPolicy: Parallel`, `replicas: 2`).
     - Blok **Baris 35–36** (`DB_HOST: "postgres-0.postgres-headless.kosmate.svc.cluster.local"`).
     - Blok **Baris 64–75** (`readinessProbe: /ready` & `livenessProbe: /health`).
  3. Buka **`k8s/frontend/frontend-deployment.yaml`**:
     - Blok **Baris 2–9** (`kind: StatefulSet`, `serviceName: frontend-headless`, `replicas: 2`).
     - Blok **Baris 25–26** (`BACKEND_UPSTREAM: "backend.kosmate.svc.cluster.local:5000"`).
  4. Buka **`k8s/ingress.yaml`** (Baris 1–17: `ingressClassName: traefik`, path `/` → service `frontend` port `80`).
- **🎙️ [NASKAH BICARA TEMAN 2 — TINGGAL BACA]:**
  > *"Pola penamaan DNS yang sama kami terapkan pada Backend dan Frontend:*
  > - *Pada **`backend-deployment.yaml`** baris 2 sampai 9, Backend dijalankan sebagai `StatefulSet` dengan `podManagementPolicy: Parallel` minimal 2 replika (`backend-0` dan `backend-1`) yang terikat ke `backend-headless`. Perhatikan pada baris 35 dan 36, variabel `DB_HOST` tidak lagi memakai nama pendek, melainkan langsung menunjuk ke alamat Pod DNS PostgreSQL yaitu `postgres-0.postgres-headless.kosmate.svc.cluster.local`. Pada baris 64 sampai 75, kami memasang `readinessProbe` ke endpoint `/ready` dan `livenessProbe` ke `/health` agar Kubernetes hanya mengirim trafik ke Pod yang benar-benar siap.*
  > - *Pada **`frontend-deployment.yaml`**, Frontend juga berjalan dengan 2 replika (`frontend-0` dan `frontend-1`), dan pada baris 25 sampai 26 mengarahkan proxy Nginx ke FQDN CoreDNS `backend.kosmate.svc.cluster.local:5000`.*
  > - *Terakhir pada **`k8s/ingress.yaml`**, objek `kosmate-ingress` menggunakan kelas `traefik` untuk mengarahkan seluruh trafik HTTP pengguna dari luar klaster menuju Service `frontend`."*

---

### 🎬 SCENE 1.8 — Bukti Terminal Status Klaster & Pembuktian Resolusi CoreDNS Pod DNS
- **🖥️ [LAYAR YANG DIBUKA]:** Perbesar panel **Terminal PowerShell** di VS Code.
- **🖱️ [PERINTAH TERMINAL YANG DIKETIK TEMAN 2 SATU PER SATU]:**
  ```powershell
  # 1. Cek Node Kubernetes & Runtime containerd
  kubectl get nodes -o wide

  # 2. Cek seluruh StatefulSet, Pod DNS, Headless & ClusterIP Service, PVC, dan Ingress
  kubectl get statefulsets,pods,svc,pvc,ingress -n kosmate -o wide

  # 3. Uji langsung resolusi CoreDNS dari dalam Pod backend-0 ke Pod DNS postgres-0
  kubectl exec -it backend-0 -n kosmate -- nslookup postgres-0.postgres-headless.kosmate.svc.cluster.local

  # 4. Uji resolusi CoreDNS dari dalam Pod frontend-0 ke Pod DNS backend-0 & Service backend
  kubectl exec -it frontend-0 -n kosmate -- nslookup backend-0.backend-headless.kosmate.svc.cluster.local
  kubectl exec -it frontend-0 -n kosmate -- nslookup backend.kosmate.svc.cluster.local

  # 5. Buktikan respons JSON /ready & load-balancing antar-Pod DNS
  curl.exe http://localhost:8081/ready
  curl.exe http://localhost:8081/health
  ```
- **✅ [BUKTI YANG DITUNJUK KURSOR]:**
  - Tunjuk nama Pod terurut `backend-0`, `backend-1`, `frontend-0`, `frontend-1`, `postgres-0` (semua `1/1 Running`).
  - Tunjuk output `nslookup`: `Server: 10.96.0.10` (CoreDNS) yang mengembalikan IP Pod `postgres-0` & `backend-0` secara presisi!
  - Tunjuk output JSON `/ready`: `"database":"CONNECTED"`, `"db_dns":"postgres-0.postgres-headless.kosmate.svc.cluster.local"`, dan `"pod_dns":"backend-..."`.
- **🎙️ [NASKAH BICARA TEMAN 2 — TINGGAL BACA]:**
  > *"Mari kita buktikan langsung di klaster sesuai Gambar 5.2 dan Gambar 5.3 laporan kami. Pada tabel output terlihat node `desktop-control-plane` berstatus `Ready`, seluruh StatefulSet aktif, dan kelima Pod berjalan dengan nama terurut `backend-0`, `backend-1`, `frontend-0`, `frontend-1`, serta `postgres-0`.*
  >
  > *Saat kami jalankan `nslookup` langsung dari dalam container `backend-0` dan `frontend-0`, terlihat server CoreDNS Kubernetes di `10.96.0.10` berhasil menerjemahkan nama DNS `postgres-0.postgres-headless.kosmate.svc.cluster.local` dan `backend-0.backend-headless.kosmate.svc.cluster.local` tepat ke IP masing-masing Pod. Pemanggilan endpoint `/ready` dan `/health` melalui Traefik juga membuktikan status `READY` dan `CONNECTED` ke `db_dns` serta pembagian beban antar-Pod DNS backend."*

---

### 🎬 SCENE 1.9 — Demo Live Layanan 24 Jam Tanpa Gangguan (*Self-Healing* & Ketahanan Data PVC)
- **🖥️ [LAYAR YANG DIBUKA]:** Susun layar **Split-Screen**:
  - **Kiri**: VS Code dengan **2 Terminal berdampingan** (Terminal A & Terminal B).
  - **Kanan**: Browser `http://localhost:8081` (halaman Dashboard KosMate).
- **🖱️ [PERINTAH TERMINAL YANG DIKETIK TEMAN 2]:**
  1. Di **Terminal A (Pemantau Realtime)**, jalankan dulu:
     ```powershell
     kubectl get pods -n kosmate -w
     ```
  2. Di **Terminal B (Simulasi Kegagalan/Crash)**, ketik lalu tekan Enter:
     ```powershell
     kubectl delete pod backend-0 -n kosmate
     ```
  3. **Detik itu juga**, klik tombol **"Segarkan Data"** dan pindah tab **Kamar / Pembayaran** di Browser sebelah kanan untuk membuktikan web **TETAP JALAN LANCAR TANPA ERROR**!
  4. Tunjuk **Terminal A**: perlihatkan `backend-0` berubah `Terminating` → `Pending` → `ContainerCreating` → `0/1 Running` → **`1/1 Running`**!
  5. Selanjutnya di **Terminal B**, uji ketahanan volume database:
     ```powershell
     kubectl delete pod postgres-0 -n kosmate
     ```
     Tunggu ~10–15 detik sampai di **Terminal A** `postgres-0` kembali **`1/1 Running`**, lalu klik **"Segarkan Data"** di Browser sebelah kanan → tunjuk data `6 Kamar` dan pendapatan `Rp 6.000.000` tetap utuh!
- **🎙️ [NASKAH BICARA TEMAN 2 — TINGGAL BACA]:**
  > *"Sekarang kami mendemonstrasikan pembuktian layanan 24 jam tanpa gangguan atau Self-Healing sesuai Bab 5.1 dan Gambar 5.4 laporan kami. Di Terminal A sebelah kiri kami memantau perubahan Pod secara real-time dengan flag `-w`, lalu di Terminal B kami menghancurkan Pod `backend-0`.*
  >
  > *Perhatikan saat `backend-0` berstatus `Terminating` dan sedang dibuat ulang, ketika kami mengakses dan menyegarkan aplikasi KosMate di browser sebelah kanan, **layanan sama sekali tidak terputus atau error**, karena Service Kubernetes otomatis mengalihkan seluruh trafik pengguna ke replika `backend-1`. Di Terminal A terlihat StatefulSet seketika melahirkan ulang Pod baru dengan nama DNS yang identik yaitu `backend-0`, menunggu Readiness Probe `/ready` lulus pada fase `0/1 Running`, hingga kembali sehat `1/1 Running`.*
  >
  > *Kami juga menguji penghapusan Pod database `postgres-0`. Begitu StatefulSet menghidupkan kembali `postgres-0` hingga `1/1 Running` dan kami menyegarkan halaman web, seluruh data kamar, penghuni, dan transaksi Rp 6.000.000 terbukti tetap utuh 100% tanpa hilang karena tersimpan permanen di `PersistentVolumeClaim` `postgres-pvc`."*

---

### 🎬 SCENE 1.10 — Penutup Video 1
- **🎙️ [NASKAH BICARA TEMAN 2 — TINGGAL BACA]:**
  > *"Demikian demonstrasi lengkap Video 1 mengenai penjabaran 9 container, perbedaan arsitektur UTS dan UAS, konfigurasi StatefulSet serta CoreDNS Pod DNS, hingga pembuktian ketersediaan tinggi 24 jam pada Kubernetes. Untuk implementasi CI/CD pada Kubernetes, proses pembuatan dashboard dan grafik monitoring Prometheus–Grafana, serta pengujian Auto-Scaling HPA akan dilanjutkan oleh rekan kami pada Video 2. Terima kasih."*

---
---
---

# 🎥 NASKAH LENGKAP VIDEO 2 — CI/CD Kubernetes, Pembuatan Monitoring Grafana, & Auto-Scaling HPA
**👤 Pembicara:** **KAMU SENDIRI (Full Solo dari Scene 2.1 s.d. Scene 2.12)**
**📌 Target Penilaian:** Poin 6 Laporan & Matriks *CI/CD (15%) + Monitoring (15%) + HPA (15%)* + Bagian *Video (40%)*

---

### 🎬 SCENE 2.1 — Pembukaan Video 2 & Pemetaan ke Bab Laporan
- **🖥️ [LAYAR YANG DIBUKA]:** Buka dokumen Word Laporan (`UAS_231111804.docx`) pada **Halaman Sampul**, lalu scroll singkat ke **Bab 5.2, Bab 5.3, Bab 5.4, dan Bab 6**.
- **🎙️ [NASKAH BICARA KAMU — TINGGAL BACA]:**
  > *"Selamat [pagi/siang/malam] Bapak/Ibu Dosen. Perkenalkan saya [Sebutkan Nama Lengkap & NIM Kamu], perwakilan dari kelompok KosMate.*
  >
  > *Melanjutkan Video 1 dari kedua rekan saya tadi, pada Video 2 ini saya akan memaparkan kajian kode sekaligus mendemonstrasikan secara langsung tiga pilar utama sesuai Poin 6 instruksi UAS dan Bab 5.2 hingga Bab 5.4 pada laporan kami:*
  > - *Pertama, implementasi pipeline **CI/CD langsung pada Kubernetes** dengan alur **Developer → Kubernetes → Docker/Containerd Runtime lokal** tanpa menggunakan Docker Hub, lengkap dengan pembuktian tag Commit SHA.*
  > - *Kedua, implementasi **Monitoring Tool Prometheus dan Grafana**, di mana saya akan mempraktikkan langsung dari kodingan metrik, penyambungan Data Source, hingga **proses pembuatan dashboard dan perumusan query PromQL grafik** di dalam Grafana.*
  > - *Dan ketiga, implementasi **Horizontal Pod Autoscaler (HPA)** beserta pengujian serangan trafik secara live yang diamati secara sinkron melalui terminal dan grafik Grafana."*

---

### 🎬 SCENE 2.2 — Bedah Kodingan CI/CD (`.github/workflows/ci.yml`) & Self-Hosted Runner
- **🖥️ [LAYAR YANG DIBUKA]:**
  1. Tampilkan sebentar **Gambar 5.6 (`Flowchart Pipeline CI/CD 2-Stage`)** di laporan Word.
  2. Pindah ke **VS Code**, buka file **`.github/workflows/ci.yml`**.
  3. Buka juga sebentar jendela **`KosMate - GitHub Self-Hosted Runner`** dari taskbar agar terlihat tulisan `√ Connected to GitHub` & `Listening for Jobs`, serta file **`setup-runner-autostart.ps1`**.
- **🖱️ [AKSI KURSOR DI `ci.yml`]:**
  - Blok **Baris 4–13**: Trigger `push` dan `pull_request` pada branch `main`.
  - Blok **Baris 22–53**: Job 1 `test` (`Run Automated Tests` — `docker compose config`, `npm test` backend, `npm test` & `npm run build` frontend).
  - Blok **Baris 58–63**: Job 2 `deploy-to-kubernetes` (`needs: test`, `runs-on: [self-hosted, Windows, X64]`).
  - Blok **Baris 69–80**: Step 1 (`Developer -> Kubernetes API Verification` — cek `kubectl config current-context` harus `docker-desktop` dan `kubectl get nodes -o wide`).
  - Blok **Baris 81–127**: Step 2 (`Build & Register Images via Local Docker Runtime` — ambil 7-digit `$sha`, `docker build -t kosmate-backend:$sha`, lalu `ctr -n k8s.io images import` ke node `desktop-control-plane` **tanpa push/pull Docker Hub**!).
  - Blok **Baris 129–170**: Step 3 & 4 (`kubectl apply -f k8s/...`, `kubectl set image statefulset/backend backend=kosmate-backend:$sha`, dan `kubectl rollout status` zero-downtime).
- **🎙️ [NASKAH BICARA KAMU — TINGGAL BACA]:**
  > *"Kita masuk ke bagian pertama sesuai Bab 5.3 dan Flowchart Gambar 5.6 laporan kami, yaitu pipeline CI/CD pada file **`.github/workflows/ci.yml`**.*
  >
  > *Berbeda dengan tugas UTS yang masih mengunggah image ke Docker Hub publik, sesuai arahan kelas untuk proyek UAS ini kami merancang pipeline 2 tahap tanpa perantara Docker Hub:*
  > - *Tahap pertama pada **baris 22 sampai 53** adalah job **`test`** yang berjalan setiap ada `push` ke branch `main`. Tahap ini menguji unit test pada microservice Backend (`npm test`) serta menguji unit test dan kompilasi production build Vite pada microservice Frontend. Jika ada satu saja tes yang gagal, proses deployment otomatis dibatalkan.*
  > - *Apabila seluruh tes lulus, pipeline memicu Tahap kedua pada **baris 58 sampai 170**, yaitu job **`deploy-to-kubernetes`** yang dieksekusi oleh **Self-Hosted Runner** di mesin host klaster kami — seperti terlihat pada jendela runner ini yang sudah berstatus `Connected to GitHub` dan `Listening for Jobs`, serta telah kami otomatisasi dengan skrip `setup-runner-autostart.ps1`.*
  > - *Perhatikan alur di dalam Stage 2 ini: pertama pada **baris 69 sampai 80**, pipeline memverifikasi koneksi ke API Kubernetes `docker-desktop`. Kedua pada **baris 81 sampai 127**, pipeline memotong 7-digit kode Commit SHA GitHub, membangun image lokal `kosmate-backend:<sha>` dan `kosmate-frontend:<sha>`, lalu langsung mendaftarkannya ke dalam runtime **`containerd` namespace `k8s.io`** milik Node Kubernetes `desktop-control-plane` tanpa pernah melewati Docker Hub. Ketiga pada **baris 129 sampai 170**, pipeline menerapkan manifest deklaratif `k8s/`, memperbarui image StatefulSet ke tag Commit SHA tersebut, dan memverifikasi `kubectl rollout status` hingga seluruh Pod ter-update secara zero-downtime."*

---

### 🎬 SCENE 2.3 — Praktik Live Perubahan Kode → `git push` → Eksekusi Otomatis CI/CD!
- **🖥️ [LAYAR YANG DIBUKA]:**
  1. Buka Browser Tab 1 (`http://localhost:8081`) — tunjuk badge kecil di atas judul banner hijau-gelap Dashboard yang saat ini bertuliskan:
     `Dashboard Operasional Hunian • Real-Time`
  2. Pindah ke **VS Code**, buka **`frontend/src/pages/DashboardPage.jsx`** pada **Baris 75–81**.
- **🖱️ [AKSI EDIT KODE LANGSUNG DI DEPAN KAMERA]:**
  Pada **`frontend/src/pages/DashboardPage.jsx` Baris 78**, ubah teks:
  ```jsx
  <span>Dashboard Operasional Hunian • Real-Time</span>
  ```
  menjadi:
  ```jsx
  <span>Dashboard Operasional Hunian • Real-Time (CI/CD K8s Live)</span>
  ```
  Tekan **`Ctrl + S`** untuk menyimpan!
- **🖱️ [PERINTAH TERMINAL YANG DIKETIK KAMU]:**
  Bagi panel bawah VS Code menjadi **2 Terminal (Kiri & Kanan)**:
  - Di **Terminal Kiri**, jalankan watcher Pod terlebih dahulu:
    ```powershell
    kubectl get pods -n kosmate -l "app!=load-generator" -w
    ```
  - Di **Terminal Kanan**, jalankan `git commit` dan `git push`:
    ```powershell
    git status -s
    git add frontend/src/pages/DashboardPage.jsx
    git commit -m "feat(ui): update operational badge via Kubernetes CI/CD"
    git push origin main
    ```
- **🎙️ [NASKAH BICARA KAMU — TINGGAL BACA]:**
  > *"Sekarang saya akan membuktikan otomatisasi CI/CD ini secara langsung. Di halaman web KosMate saat ini, badge pada banner Dashboard masih bertuliskan `Dashboard Operasional Hunian • Real-Time`.*
  >
  > *Saya buka file **`frontend/src/pages/DashboardPage.jsx`** pada baris 78, lalu saya tambahkan teks `(CI/CD K8s Live)` dan saya simpan. Di Terminal Kiri saya aktifkan pemantau Pod Kubernetes secara real-time, lalu di Terminal Kanan saya lakukan `git add`, `git commit`, dan `git push origin main` ke GitHub."*

---

### 🎬 SCENE 2.4 — Mengamati Pipeline GitHub Actions, Self-Hosted Runner, & Bukti Tag Commit SHA (Pengganti Docker Hub!)
- **🖥️ [LAYAR YANG DIBUKA SAAT PIPELINE BERJALAN (~2–3 Menit)]:**
  1. Buka Browser Tab 2 (`https://github.com/StillLearning-tech/IyosKosMate/actions`) → klik workflow **`feat(ui): update operational badge via Kubernetes CI/CD`** yang baru saja berjalan!
  2. Tunjuk `Run Automated Tests` selesai centang hijau → lanjut masuk ke `Deploy via Kubernetes & Local Docker Runtime`.
  3. Tampilkan jendela **`KosMate - GitHub Self-Hosted Runner`** yang sedang menulis `Running job: Deploy via Kubernetes & Local Docker Runtime`.
  4. Tampilkan **Terminal Kiri (`kubectl get pods -n kosmate -w`)**: tunjuk pergantian Pod secara bertahap (`frontend-1` diperbarui dulu sampai `1/1 Running`, baru `frontend-0` diperbarui, sementara `postgres-0` tetap hidup puluhan menit/jam tanpa mati!).
  5. Begitu GitHub Actions berstatus **Success (Hijau)**:
     - Pindah ke Browser Tab 1 (`http://localhost:8081`), tekan **`Ctrl + Shift + R`** → tunjuk tulisan badge sudah berubah menjadi **`Dashboard Operasional Hunian • Real-Time (CI/CD K8s Live)`**!
     - Pindah ke **Terminal Kanan**, jalankan **3 perintah bukti autentik pengganti Docker Hub** ini:
       ```powershell
       git log -n 2 --oneline

       kubectl get pods -n kosmate -o custom-columns="POD:.metadata.name,IMAGE:.spec.containers[0].image,STATUS:.status.phase"

       docker exec desktop-control-plane ctr -n k8s.io images ls | Select-String "kosmate-"
       ```
- **🎙️ [NASKAH BICARA KAMU — TINGGAL BACA]:**
  > *"Di halaman GitHub Actions terlihat workflow langsung terpicu otomatis tanpa tahap Docker Hub. Tahap pertama `Run Automated Tests` telah lulus dalam belasan detik, dan tahap kedua langsung dieksekusi oleh Self-Hosted Runner di laptop klaster kami. Sambil menunggu proses build selesai, terlihat di Terminal Kiri Kubernetes melakukan rolling update secara bergantian satu demi satu Pod dan membiarkan `postgres-0` tetap menyala tanpa gangguan.*
  >
  > *(Setelah hijau)* Nah, pipeline sudah selesai dengan status **Success**! Mari kita cek dua buktinya: pertama ketika saya refresh halaman web KosMate di `localhost:8081`, teks badge sudah berubah menjadi `(CI/CD K8s Live)`.*
  >
  > *Kedua — bagaimana kita membuktikan secara teknis bahwa image di Kubernetes benar-benar berasal dari commit CI/CD barusan jika tidak memakai Docker Hub? Sesuai Gambar 5.9 pada laporan kami, kita jalankan tiga perintah ini: lihat pada `git log`, 7-digit kode Commit SHA terbaru kita adalah **[sebutkan 7 karakter kode di layar, misal `a1b2c3d`]**. Lalu pada tabel `kubectl get pods`, seluruh Pod `backend-0`, `backend-1`, `frontend-0`, dan `frontend-1` terbukti sedang menjalankan tag image **`kosmate-backend:[kode-sha]`** dan **`kosmate-frontend:[kode-sha]`** yang angkanya kembar 100% dengan kode commit Git barusan! Dan perintah ketiga membuktikan image bertag SHA tersebut tersimpan langsung di gudang `containerd` namespace `k8s.io` di dalam Node Kubernetes."*

---

### 🎬 SCENE 2.5 — Bedah Kodingan Monitoring (`/metrics` Backend, Scrape Annotations, & Helm Values)
- **🖥️ [LAYAR YANG DIBUKA]:** Buka **VS Code**.
- **🖱️ [AKSI KURSOR & URUTAN FILE]:**
  1. Buka **`prometheus-values.yaml`** (Tunjuk Baris 12 `retention: "3d"` & Baris 20–21 `kube-state-metrics: enabled: true`) dan **`grafana-values.yaml`** (Tunjuk `tag: "13.3.2"` & `resources`).
  2. Buka **`backend/src/routes/healthRoutes.js`**:
     - Blok **Baris 10–18**: `metricsMiddleware` penghitung `totalHttpRequests`.
     - Blok **Baris 20–28**: `getPodIdentity()` pembentuk `podDns` (`backend-0.backend-headless.kosmate.svc.cluster.local`).
     - Blok **Baris 70–105**: `router.get('/metrics', ...)` yang mengekspor format teks standar Prometheus (`kosmate_up`, `kosmate_db_connected`, `kosmate_http_requests_total`, `kosmate_nodejs_heap_used_bytes`).
  3. Buka **`k8s/backend/backend-deployment.yaml`**:
     - Blok **Baris 17–20**:
       ```yaml
       annotations:
         prometheus.io/scrape: "true"
         prometheus.io/port: "5000"
         prometheus.io/path: "/metrics"
       ```
- **🖱️ [PERINTAH TERMINAL & BROWSER]:**
  Jalankan di Terminal PowerShell:
  ```powershell
  helm list -n monitoring
  kubectl get pods,svc -n monitoring
  ```
  Lalu buka tab baru di Browser ke: **`http://localhost:8081/metrics`** → tunjuk baris `kosmate_up{pod="backend-...",pod_dns="..."}` dan `kosmate_http_requests_total`!
- **🎙️ [NASKAH BICARA KAMU — TINGGAL BACA]:**
  > *"Selanjutnya kita masuk ke pilar kedua sesuai Bab 5.4 laporan kami, yaitu implementasi Monitoring Tool menggunakan Prometheus dan Grafana beserta **proses pembuatan dashboard dan grafiknya**.*
  >
  > *Pada Tahap 1 dan Tahap 2 di laporan, kami menginstal `prometheus` dan `grafana` di namespace `monitoring` menggunakan Helm dengan konfigurasi **`prometheus-values.yaml`** yang mengaktifkan `kube-state-metrics` serta **`grafana-values.yaml`**. Di terminal terbukti kedua release Helm berstatus `deployed` dan seluruh Pod monitoring berstatus `Running`.*
  >
  > *Agar Prometheus tidak hanya memantau node tetapi juga memantau trafik aplikasi KosMate per Pod DNS, pada file **`backend/src/routes/healthRoutes.js`** baris 70 sampai 105 kami membuat endpoint `/metrics` native yang mengekspor metrik `kosmate_up`, `kosmate_db_connected`, dan counter `kosmate_http_requests_total` lengkap dengan label `pod_dns`. Lalu pada **`backend-deployment.yaml`** baris 17 sampai 20 kami menambahkan anotasi `prometheus.io/scrape: "true"` di port `5000` path `/metrics` sehingga setiap Pod backend otomatis ditemukan dan di-scrape oleh Prometheus. Hasil keluaran mentahnya dapat kita lihat langsung di `localhost:8081/metrics` ini."*

---

### 🎬 SCENE 2.6 — Praktik Live Penyambungan Data Source Prometheus di Grafana
- **🖥️ [LAYAR YANG DIBUKA]:** Pindah ke Browser Tab 3 (`http://localhost:3000` — Grafana).
- **🖱️ [AKSI KURSOR LANGSUNG DI GRAFANA]:**
  1. Di menu kiri Grafana, klik **Connections** → **Data sources** → klik **`prometheus`**.
  2. Arahkan kursor ke kotak input **Prometheus server URL \***: tunjuk alamat `http://prometheus-server.monitoring.svc.cluster.local`.
  3. Scroll ke bagian bawah halaman, lalu **KLIK tombol biru `"Save & test"`** sampai muncul kotak centang hijau **`Successfully queried the Prometheus API` / `Data source is working`**!
- **🎙️ [NASKAH BICARA KAMU — TINGGAL BACA]:**
  > *"Sekarang saya tunjukkan Tahap 3 pada Bab 5.4 laporan kami, yaitu proses menghubungkan Grafana dengan Prometheus. Di dalam antarmuka Grafana pada port 3000, kita masuk ke menu **Connections → Data sources**, memilih tipe **Prometheus**, lalu pada bagian **Prometheus server URL** kita masukkan alamat DNS Service internal Kubernetes yaitu `http://prometheus-server.monitoring.svc.cluster.local`.*
  >
  > *Ketika saya klik tombol **Save & test** di bawah ini, muncul konfirmasi hijau bahwa Grafana berhasil melakukan query ke API Prometheus di dalam klaster."*

---

### 🎬 SCENE 2.7 — Praktik Live Proses Pembuatan Dashboard & Perumusan Grafik PromQL di Grafana *(Menjawab Langsung Feedback Dosen!)*
- **🖥️ [LAYAR YANG DIBUKA]:** Masih di Grafana (`http://localhost:3000`).
- **🖱️ [AKSI KURSOR LANGSUNG DI GRAFANA — URUT & JELAS]:**
  1. Di menu kiri, klik **Dashboards** → klik **`KosMate Kubernetes Monitoring`**.
  2. **Peragakan cara membuat panel grafik baru dari nol (30 detik):**
     - Klik tombol **`Edit`** di pojok kanan atas dashboard → muncul tombol **`Add`** → klik **`Add` → `Visualization`**.
     - Tunjuk 4 area pembuatan grafik:
       a) Pilih Data source **`prometheus`**,
       b) Klik mode **`Code`** di sebelah kanan editor query, ketik contoh singkat `kosmate_up{namespace="kosmate"}` lalu klik **`Run queries`** sehingga garis grafik langsung muncul di atas!
       c) Buka **`Options`** di bawah query → tunjuk kolom **`Legend`** tempat mengisi `{{pod_dns}}`.
       d) Tunjuk panel kanan tempat memilih jenis grafik (**`Time series`**, **`Gauge`**, atau **`Stat`**) dan mengatur **Title** serta **Thresholds** warna.
     - Klik tombol **`Discard panel`** (atau `Back to dashboard` tanpa save panel contoh tadi) agar kembali ke 6 panel utama yang sudah tertata rapi.
  3. **Bedah Query PromQL Asli pada Panel 6 & Panel 5 (sesuai Tabel Bab 5.4 & Gambar 5.12 Laporan):**
     - Arahkan mouse ke pojok kanan atas **Panel 6 (`HTTP Traffic Rate per Pod DNS (req/s)`)** → klik ikon titik tiga (`⋮`) → klik **`Edit`**.
     - Tunjuk ekspresi PromQL di bawah:
       `rate(kosmate_http_requests_total{namespace="kosmate"}[3m])`
     - Tunjuk `Options → Legend: {{pod_dns}}` dan di kanan jenis grafik `Time series` dengan unit `requests/sec (reqps)`.
     - Klik **`Back to dashboard`** di kanan atas.
     - *(Opsional cepat 15 detik)* Klik titik tiga (`⋮`) → **`Edit`** pada **Panel 5 (`Backend HPA Auto-Scaling`)** untuk menunjukkan 3 Query sekaligus (`A`: `kube_horizontalpodautoscaler_status_current_replicas`, `B`: `spec_min_replicas`, `C`: `spec_max_replicas`), lalu klik **`Back to dashboard`** dan klik **`Exit edit`** (atau pastikan rentang waktu **`Last 15 minutes`** & refresh **`5s`** aktif!).
- **🎙️ [NASKAH BICARA KAMU — TINGGAL BACA]:**
  > *"Berikutnya sesuai Tahap 4 Bab 5.4 dan Gambar 5.12 pada laporan kami, saya peragakan bagaimana proses pembuatan dashboard dan keenam panel grafiknya di Grafana.*
  >
  > *Pertama kita membuat dashboard baru melalui menu Dashboards, masuk ke mode **Edit**, lalu menekan **Add → Visualization**. Di halaman editor panel ini, kita memilih data source `prometheus`, berpindah ke mode **Code**, menuliskan ekspresi **PromQL**, misalnya `kosmate_up{namespace="kosmate"}`, dan menekan **Run queries** untuk merender grafik secara langsung. Pada bagian **Options → Legend**, kita menuliskan `{{pod_dns}}` agar nama DNS setiap Pod tampil otomatis sebagai label grafik, kemudian di sisi kanan kita memilih tipe visualisasi apakah **Time series**, **Gauge**, atau **Stat**, serta mengatur ambang warna **Thresholds**. (Klik Discard panel contoh).*
  >
  > *Mari kita lihat query PromQL yang kami rancang pada keenam panel utama sesuai Tabel Bab 5.4 laporan:*
  > - *Misalnya ketika saya buka **Edit** pada **Panel ke-6 (`HTTP Traffic Rate per Pod DNS`)**, terlihat query PromQL yang kami tulis adalah `rate(kosmate_http_requests_total{namespace="kosmate"}[3m])` dengan format Legend `{{pod_dns}}` dan tipe Time series bersatuan request per detik. Panel ini berfungsi menghitung laju trafik HTTP per detik yang diterima oleh masing-masing alamat DNS Pod backend.*
  > - *Kemudian pada **Panel ke-5 (`Backend HPA Auto-Scaling`)**, kami menggabungkan tiga query `kube-state-metrics` sekaligus untuk menggambar garis replika aktif saat ini di antara garis batas minimum 2 replika dan batas maksimum 5 replika.*
  > - *Sementara Panel 1 memantau status hidup tiap Pod DNS (`kosmate_up`), Panel 2 mengukur persentase CPU aplikasi dalam bentuk Gauge dengan ambang oranye di 50% sesuai batas pemicu HPA, Panel 3 memantau pemakaian memori dalam Mebibytes dengan ambang hijau sehat di bawah 700 MiB, dan Panel 4 menghitung jumlah Pod aplikasi KosMate yang aktif.*
  >
  > *Pada kondisi trafik normal sebelum diberi beban saat ini, terlihat seluruh indikator berada pada baseline tenang: CPU rendah, memori hijau sehat, jumlah Pod aplikasi aktif 5 Pod (1 Postgres, 2 Frontend, 2 Backend), dan replika HPA berada di angka minimum 2."*

---

### 🎬 SCENE 2.8 — Bedah Kodingan HPA (`backend-hpa.yaml`) & Load Generator (`loadtest.yaml`)
- **🖥️ [LAYAR YANG DIBUKA]:** Pindah sebentar ke **VS Code**.
- **🖱️ [AKSI KURSOR & URUTAN FILE]:**
  1. Buka **`k8s/backend/backend-hpa.yaml`** (Blok Baris 1–19: `autoscaling/v2`, `scaleTargetRef: kind: StatefulSet, name: backend`, `minReplicas: 2`, `maxReplicas: 5`, `averageUtilization: 50`).
  2. Buka **`k8s/loadtest/loadtest.yaml`** (Tunjuk `image: curlimages/curl:8.12.1` & URL `http://backend.kosmate.svc.cluster.local:5000/api/dashboard/stats`) dan **`k8s/loadtest/run-loadtest.ps1`** (Tunjuk Baris 8–16: 7 fase gelombang dari *Naik bertahap*, *Ramai*, *PUNCAK*, *Turun*, hingga *Sepi kembali*).
- **🎙️ [NASKAH BICARA KAMU — TINGGAL BACA]:**
  > *"Sekarang kita masuk ke pilar ketiga sekaligus pengujian puncak sesuai Bab 5.2 laporan kami, yaitu **Horizontal Pod Autoscaler (HPA)**.*
  >
  > *Pada file **`k8s/backend/backend-hpa.yaml`**, kami menggunakan API `autoscaling/v2` dengan `scaleTargetRef` mengarah ke `StatefulSet` bernama `backend`, `minReplicas: 2`, `maxReplicas: 5`, dan metrik pemicu rata-rata utilisasi CPU sebesar **50%** dari nilai request CPU (`100m`).*
  >
  > *Untuk mensimulasikan lonjakan pengunjung secara realistis, pada **`k8s/loadtest/loadtest.yaml`** dan skrip **`run-loadtest.ps1`**, kami menjalankan container `load-generator` yang menembakkan request paralel kontinu ke FQDN CoreDNS `backend.kosmate.svc.cluster.local:5000/api/dashboard/stats` melewati 7 fase gelombang trafik."*

---

### 🎬 SCENE 2.9 — KLIMAKS DEMO LIVE: Serangan Trafik HPA & Perubahan Real-Time 6-Panel Grafana!
- **🖥️ [SUSUNAN LAYAR SPLIT-SCREEN 50% : 50%]:**
  - **Separuh Layar Kiri**: Jendela PowerShell dibagi 2 (Atas & Bawah) atau 2 jendela PowerShell bertumpuk atas-bawah.
  - **Separuh Layar Kanan**: Browser **Grafana 6-Panel (`http://localhost:3000`)** dengan rentang waktu **`Last 15 minutes`** dan tombol auto-refresh disetel ke **`5s`**!
- **🖱️ [PERINTAH TERMINAL YANG DIKETIK KAMU]:**
  1. Di **Terminal Kiri Atas**, jalankan pemantau Pod aplikasi KosMate (tanpa tercampur baris robot `load-generator`):
     ```powershell
     kubectl get pods -n kosmate -l "app!=load-generator" -w
     ```
  2. Di **Terminal Kiri Bawah**, jalankan serangan gelombang trafik:
     ```powershell
     .\k8s\loadtest\run-loadtest.ps1
     ```
- **✅ [APA YANG KAMU TUNJUK DENGAN KURSOR SAAT GRAFIK & TERMINAL BERGERAK NAIK]:**
  - Tunggu ~25–40 detik saat masuk fase **Ramai / PUNCAK**:
  - Tunjuk **Terminal Kiri Bawah**: `TARGETS` CPU naik melewati `50%` (misal `85%/50%` atau `120%/50%`)!
  - Tunjuk **Terminal Kiri Atas**: muncul baris baru **`backend-2`**, **`backend-3`**, hingga **`backend-4`** (`ContainerCreating` → `0/1 Running` → **`1/1 Running`**)!
  - Tunjuk **Grafana di Separuh Layar Kanan** secara berurutan (Kanan Bawah → Tengah Atas → Tengah Bawah → Kiri Bawah → Kiri Atas):
- **🎙️ [NASKAH BICARA KAMU SAAT SERANGAN BERJALAN — TINGGAL BACA]:**
  > *"Di layar sudah saya susun berdampingan antara Terminal Kubernetes di sebelah kiri dan Dashboard 6-Panel Grafana dengan auto-refresh 5 detik di sebelah kanan. Sekarang saya jalankan `run-loadtest.ps1` untuk mengirim gelombang lonjakan trafik!*
  >
  > *(Saat fase Ramai / Puncak berjalan)* Perhatikan korelasi real-time yang terjadi di kedua layar sesuai Evaluasi Tahap 5 pada Bab 5.4 laporan kami:*
  > 1. *Pertama, lihat **Terminal Kiri Bawah**: utilisasi CPU pada `backend-hpa` langsung melonjak melewati ambang batas 50%!*
  > 2. *Kedua, lihat **Terminal Kiri Atas**: merespons kenaikan CPU tersebut, HPA langsung memerintahkan StatefulSet melakukan auto scale-up secara paralel, melahirkan Pod baru beridentitas DNS terurut yaitu **`backend-2`**, **`backend-3`**, hingga **`backend-4`** yang langsung masuk ke status `1/1 Running`!*
  > 3. *Ketiga, lihat dampaknya secara visual di **Dashboard Grafana sebelah kanan**:*
  >    - *Pada **Panel 6 di kanan bawah (`HTTP Traffic Rate per Pod DNS`)**, kurva laju HTTP request per detik menanjak tajam dan muncul garis warna baru untuk `backend-2`, `backend-3`, dan `backend-4`, membuktikan bahwa trafik serangan langsung dibagi merata ke Pod DNS yang baru lahir!*
  >    - *Pada **Panel 2 di tengah atas**, jarum Gauge CPU Usage naik mengikuti beban komputasi, sementara **Panel 3 Memory Usage** tetap berwarna hijau sehat di kisaran 200-an MiB.*
  >    - *Pada **Panel 5 di tengah bawah (`Backend HPA Auto-Scaling`)**, garis hijau `Active Backend Replicas` merangkak naik dari garis batas minimum 2 replika hingga menyentuh garis batas maksimum 5 replika!*
  >    - *Dan pada **Panel 4 serta Panel 1 di sebelah kiri**, jumlah `Active Application Pods` naik dari 5 menjadi **8 Pod aktif**, di mana seluruh alamat DNS Pod tercatat sehat bernilai 1!"*

---

### 🎬 SCENE 2.10 — Bukti Pamungkas Event HPA (`kubectl describe hpa`) & Penutup Video 2
- **🖥️ [LAYAR YANG DIBUKA]:** Setelah `run-loadtest.ps1` selesai (atau tekan `Ctrl + C` setelah fase Puncak/Turun terekam jelas, lalu pastikan `load-generator` kembali ke 0), perbesar **Terminal PowerShell**.
- **🖱️ [PERINTAH TERMINAL PAMUNGKAS YANG DIKETIK KAMU]:**
  ```powershell
  kubectl scale deployment/load-generator --replicas=0 -n kosmate
  kubectl get hpa,statefulset,pods -n kosmate -l "app!=load-generator"
  kubectl describe hpa backend-hpa -n kosmate
  ```
- **🖱️ [AKSI KURSOR]:** Blok bagian paling bawah output `kubectl describe hpa` pada tabel **`Events:`** yang menampilkan baris:
  `Normal  SuccessfulRescale  ...  New size: 3 / 4 / 5; reason: cpu resource utilization (percentage of request) above target`
- **🎙️ [NASKAH BICARA PENUTUP KAMU — TINGGAL BACA]:**
  > *"Terakhir, setelah generator beban dihentikan kembali ke 0, kita jalankan `kubectl describe hpa backend-hpa -n kosmate` sesuai Gambar 5.5 laporan kami. Pada bagian **Events** di paling bawah tertulis jelas log `Normal SuccessfulRescale` menuju ukuran 3, 4, hingga maksimal 5 replika dengan alasan `cpu resource utilization above target`.*
  >
  > *Selanjutnya, setelah beban trafik reda, Kubernetes HPA menerapkan stabilization cooldown window sekitar 5 menit sebelum menurunkan jumlah replika kembali secara bertahap ke batas minimal 2 Pod (`backend-0` dan `backend-1`) agar tidak terjadi flapping dan pemakaian resource kembali hemat.*
  >
  > *Dengan demikian, seluruh rangkaian implementasi pada proyek final UAS kelompok kami — mulai dari orkestrasi 9 container pada Kubernetes dengan StatefulSet & CoreDNS Pod DNS di Video 1, hingga otomatisasi CI/CD lokal tanpa Docker Hub, proses pembuatan dashboard dan grafik PromQL pada Prometheus–Grafana, serta elastisitas Horizontal Pod Autoscaler di Video 2 ini — telah terbukti berjalan terpadu dan sinkron sepenuhnya dengan laporan final kami.*
  >
  > *Sekian presentasi dan demonstrasi Video 2 dari saya, mohon maaf apabila terdapat kekurangan. Terima kasih Bapak/Ibu Dosen."*

---
---

## 🏁 SETELAH REKAMAN SELESAI:
1. Upload **Video 1** dan **Video 2** ke OneDrive Mikroskil / Google Drive / YouTube Unlisted.
2. **Wajib cek akses link**: Pastikan keduanya disetel **"Anyone with the link can view"** (coba buka linknya di mode *Incognito/Private Window* browser untuk memastikan tidak minta izin akses!).
3. Kirimkan **Link Video 1** dan **Link Video 2** ke chat Antigravity ini — nanti langsung aku pasang sebagai **hyperlink aktif yang bisa diklik** di Sampul & Bab 6 file **`UAS_231111804.docx`** supaya siap langsung kalian kumpulkan! 🏆

