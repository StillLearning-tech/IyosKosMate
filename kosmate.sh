#!/usr/bin/env bash
# ==============================================================================
# KosMate Kind Runner — 1 Command per Stage (deploy | metrics | hpa | cicd)
# Kompatibel dengan Windows Git Bash (MINGW64), WSL, Linux, dan macOS
# ==============================================================================
set -euo pipefail

# Cegah konversi path otomatis MSYS/Git Bash pada path Linux di argumen Docker/kubectl
export MSYS_NO_PATHCONV=1
export MSYS2_ARG_CONV_EXCL="*"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

CLUSTER_NAME="${CLUSTER_NAME:-kosmate}"
KUBE_CONTEXT="kind-${CLUSTER_NAME}"
NAMESPACE="kosmate"
HELM_IMAGE="alpine/helm:3.17.3"

# ------------------------------------------------------------------------------
# Helper Warna & Logging
# ------------------------------------------------------------------------------
CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

banner() {
  echo -e "\n${CYAN}==================================================================${NC}"
  echo -e "${CYAN}  $1${NC}"
  echo -e "${CYAN}==================================================================${NC}"
}

step() { echo -e "\n${CYAN}[STEP]${NC} $1"; }
ok()   { echo -e "  ${GREEN}[OK]${NC}   $1"; }
warn() { echo -e "  ${YELLOW}[WARN]${NC} $1"; }
err()  { echo -e "  ${RED}[ERR]${NC}  $1" >&2; }

# ------------------------------------------------------------------------------
# Helper Path & Deteksi Binary (Kind, Docker, Kubectl)
# ------------------------------------------------------------------------------
to_docker_path() {
  local p="$1"
  if command -v cygpath >/dev/null 2>&1; then
    cygpath -m "$p"
  else
    echo "$p"
  fi
}

find_kind() {
  if command -v kind >/dev/null 2>&1; then
    command -v kind
    return 0
  fi
  if [[ -n "${LOCALAPPDATA:-}" ]]; then
    local win_kind
    win_kind="$(find "$(cygpath -u "$LOCALAPPDATA")/Microsoft/WinGet/Packages" -maxdepth 3 -name "kind.exe" 2>/dev/null | head -n 1 || true)"
    if [[ -n "$win_kind" && -x "$win_kind" ]]; then
      echo "$win_kind"
      return 0
    fi
  fi
  err "Binary 'kind' tidak ditemukan. Instal terlebih dahulu:"
  err "  Windows : winget install --id Kubernetes.kind -e"
  err "  Linux   : https://kind.sigs.k8s.io/docs/user/quick-start/#installation"
  exit 1
}

require_base_tools() {
  KIND_BIN="$(find_kind)"
  for cmd in docker kubectl curl; do
    if ! command -v "$cmd" >/dev/null 2>&1; then
      err "Perintah '$cmd' tidak ditemukan di PATH."
      exit 1
    fi
  done
  if ! docker info >/dev/null 2>&1; then
    err "Docker Engine tidak aktif. Jalankan Docker Desktop terlebih dahulu."
    exit 1
  fi
}

ensure_cluster() {
  if "$KIND_BIN" get clusters 2>/dev/null | grep -qx "$CLUSTER_NAME"; then
    ok "Cluster Kind '$CLUSTER_NAME' sudah berjalan."
  else
    step "Membuat cluster Kind '$CLUSTER_NAME' menggunakan kind-config.yaml..."
    "$KIND_BIN" create cluster --config "${SCRIPT_DIR}/kind-config.yaml"
    ok "Cluster Kind '$CLUSTER_NAME' berhasil dibuat."
  fi
  kubectl config use-context "$KUBE_CONTEXT" >/dev/null
  ok "Active kubectl context: $KUBE_CONTEXT"
}

ensure_postgres_secret() {
  kubectl create secret generic postgres-secret -n "$NAMESPACE" \
    --from-literal=POSTGRES_DB=kosmate_db \
    --from-literal=POSTGRES_USER=kosmate \
    --from-literal=POSTGRES_PASSWORD=kosmate_secret \
    --dry-run=client -o yaml | kubectl apply -f - >/dev/null
}

get_grafana_password() {
  local b64
  b64="$(kubectl get secret grafana -n monitoring -o jsonpath='{.data.admin-password}' 2>/dev/null || true)"
  if [[ -n "$b64" ]]; then
    echo "$b64" | base64 -d
  fi
}

ensure_traefik() {
  if kubectl get deployment traefik -n traefik >/dev/null 2>&1; then
    ok "Traefik Ingress Controller sudah terpasang."
  else
    step "Menginstal Traefik Ingress Controller (NodePort 30080 -> http://localhost:8081)..."
    local tmp_kc
    tmp_kc="$(mktemp "${TMPDIR:-/tmp}/kind-kosmate-kc-XXXXXX.yaml")"
    "$KIND_BIN" get kubeconfig --name "$CLUSTER_NAME" --internal > "$tmp_kc"
    local docker_kc
    docker_kc="$(to_docker_path "$tmp_kc")"

    docker run --rm --network kind \
      -v "${docker_kc}:/root/.kube/config:ro" \
      --entrypoint sh "$HELM_IMAGE" -c "set -e
        helm repo add traefik https://traefik.github.io/charts >/dev/null
        helm repo update >/dev/null
        helm upgrade --install traefik traefik/traefik -n traefik --create-namespace \
          --set service.spec.type=NodePort --set ports.web.nodePort=30080
      "
    rm -f "$tmp_kc"
  fi
  kubectl rollout status deployment/traefik -n traefik --timeout=180s
  ok "Traefik Ingress Controller siap."
}

print_frontend_links() {
  local fe_status
  fe_status="$(curl -fsS http://localhost:8081/ >/dev/null 2>&1 && echo '200 OK' || echo 'MENUNGGU')"
  echo ""
  echo -e "${GREEN}==================================================================${NC}"
  echo -e "${GREEN}  AKSES FRONTEND & API KOSMATE (STATUS: ${fe_status})${NC}"
  echo -e "${GREEN}==================================================================${NC}"
  echo -e "  Frontend Web   : ${CYAN}http://localhost:8081${NC}"
  echo -e "  Backend Health : ${CYAN}http://localhost:8081/health${NC}"
  echo -e "  Backend Ready  : ${CYAN}http://localhost:8081/ready${NC}"
  echo -e "  API Dashboard  : ${CYAN}http://localhost:8081/api/dashboard/stats${NC}"
  echo -e "${GREEN}==================================================================${NC}"
}

# ==============================================================================
# TAHAP 1: DEPLOY (Cluster Kind + Build & Load Image + Apply Manifests + Traefik)
# ==============================================================================
stage_deploy() {
  banner "TAHAP 1: DEPLOY KOSMATE KE CLUSTER KIND"
  require_base_tools
  ensure_cluster

  step "Membangun Docker image lokal (kosmate-backend:latest & kosmate-frontend:latest)..."
  docker build -t kosmate-backend:latest ./backend
  docker build -t kosmate-frontend:latest ./frontend
  ok "Image lokal berhasil dibangun."

  step "Memuat image ke node cluster Kind '$CLUSTER_NAME'..."
  "$KIND_BIN" load docker-image kosmate-backend:latest kosmate-frontend:latest --name "$CLUSTER_NAME"
  ok "Image berhasil dimuat ke cluster Kind."

  step "Menerapkan manifest Kubernetes KosMate..."
  kubectl apply -f k8s/namespace.yaml
  ensure_postgres_secret
  kubectl apply -f k8s/database/
  kubectl apply -f k8s/backend/
  kubectl apply -f k8s/frontend/
  kubectl apply -f k8s/ingress.yaml
  kubectl apply -f k8s/loadtest/loadtest.yaml
  kubectl scale deployment/load-generator --replicas=0 -n "$NAMESPACE" >/dev/null 2>&1 || true

  # Restart rolling update agar image :latest yang baru di-build langsung aktif
  kubectl rollout restart statefulset/backend -n "$NAMESPACE" >/dev/null
  kubectl rollout restart statefulset/frontend -n "$NAMESPACE" >/dev/null

  step "Menunggu seluruh StatefulSet siap (postgres, backend, frontend)..."
  kubectl rollout status statefulset/postgres -n "$NAMESPACE" --timeout=240s
  kubectl rollout status statefulset/backend -n "$NAMESPACE" --timeout=180s
  kubectl rollout status statefulset/frontend -n "$NAMESPACE" --timeout=180s

  step "Memastikan Traefik Ingress aktif agar Frontend langsung bisa diakses..."
  ensure_traefik

  ok "Deploy selesai! Status resource di namespace '$NAMESPACE':"
  kubectl get statefulsets,pods,svc,hpa,ingress -n "$NAMESPACE" -o wide

  print_frontend_links
  echo "  Tahap selanjutnya (Prometheus & Grafana): ./kosmate.sh metrics"
}

# ==============================================================================
# TAHAP 2: METRICS (Metrics Server + Prometheus + Grafana + Dashboard)
# ==============================================================================
stage_metrics() {
  banner "TAHAP 2: METRICS-SERVER, PROMETHEUS & GRAFANA"
  require_base_tools
  ensure_cluster
  ensure_traefik

  step "1/4 Menginstal & mengonfigurasi Metrics Server (--kubelet-insecure-tls)..."
  kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml

  local current_args
  current_args="$(kubectl get deployment metrics-server -n kube-system -o jsonpath='{.spec.template.spec.containers[0].args}')"
  if [[ "$current_args" != *"--kubelet-insecure-tls"* ]]; then
    kubectl patch deployment metrics-server -n kube-system --type=json \
      -p='[{"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-insecure-tls"}]'
    ok "Flag --kubelet-insecure-tls ditambahkan ke metrics-server."
  else
    ok "Flag --kubelet-insecure-tls sudah terpasang di metrics-server."
  fi
  kubectl rollout status deployment/metrics-server -n kube-system --timeout=180s

  step "2/4 Menginstal Prometheus (30090) dan Grafana (30300) via Docker Helm..."
  local tmp_kc
  tmp_kc="$(mktemp "${TMPDIR:-/tmp}/kind-kosmate-kc-XXXXXX.yaml")"
  trap 'rm -f "${tmp_kc:-}"' RETURN
  "$KIND_BIN" get kubeconfig --name "$CLUSTER_NAME" --internal > "$tmp_kc"

  local docker_kc docker_work
  docker_kc="$(to_docker_path "$tmp_kc")"
  docker_work="$(to_docker_path "$SCRIPT_DIR")"

  docker run --rm --network kind \
    -v "${docker_kc}:/root/.kube/config:ro" \
    -v "${docker_work}:/work:ro" \
    --entrypoint sh "$HELM_IMAGE" -c "set -e
      helm repo add prometheus-community https://prometheus-community.github.io/helm-charts >/dev/null
      helm repo add grafana https://grafana.github.io/helm-charts >/dev/null
      helm repo update >/dev/null
      helm upgrade --install prometheus prometheus-community/prometheus -n monitoring --create-namespace \
        -f /work/prometheus-values.yaml --set server.service.type=NodePort --set server.service.nodePort=30090
      helm upgrade --install grafana grafana/grafana -n monitoring --create-namespace \
        -f /work/grafana-values.yaml --set service.type=NodePort --set service.nodePort=30300
      helm list -A
    "

  rm -f "$tmp_kc"
  trap - RETURN

  step "3/4 Menunggu seluruh pod Prometheus dan Grafana siap..."
  kubectl rollout status deployment/prometheus-kube-state-metrics -n monitoring --timeout=180s
  kubectl rollout status deployment/prometheus-server -n monitoring --timeout=300s
  kubectl rollout status deployment/grafana -n monitoring --timeout=240s
  ok "Seluruh pod monitoring berstatus Ready."

  step "4/4 Auto-provision Datasource Prometheus & Dashboard 6-Panel Grafana..."
  local graf_pass
  graf_pass="$(get_grafana_password)"
  if [[ -z "$graf_pass" ]]; then
    err "Gagal membaca password admin Grafana dari secret monitoring/grafana."
    exit 1
  fi

  # Tunggu endpoint HTTP Grafana siap
  local ready=0
  for _ in $(seq 1 20); do
    if curl -fsS "http://localhost:3000/api/health" >/dev/null 2>&1; then
      ready=1
      break
    fi
    sleep 2
  done
  if [[ "$ready" -ne 1 ]]; then
    err "Grafana di http://localhost:3000 belum merespons."
    exit 1
  fi

  # Daftarkan Datasource Prometheus jika belum ada
  local ds_uid="dg68i9s4m90cge"
  if curl -fsS -u "admin:${graf_pass}" "http://localhost:3000/api/datasources/uid/${ds_uid}" >/dev/null 2>&1; then
    ok "Datasource Prometheus (${ds_uid}) sudah terdaftar di Grafana."
  else
    curl -fsS -u "admin:${graf_pass}" -X POST "http://localhost:3000/api/datasources" \
      -H "Content-Type: application/json" \
      -d "{\"uid\":\"${ds_uid}\",\"name\":\"Prometheus\",\"type\":\"prometheus\",\"access\":\"proxy\",\"url\":\"http://prometheus-server.monitoring.svc.cluster.local\",\"isDefault\":true,\"editable\":true}" \
      >/dev/null
    ok "Datasource Prometheus (${ds_uid}) berhasil ditambahkan ke Grafana."
  fi

  # Impor Dashboard 6-Panel dari kosmate-grafana-dashboard-backup.json
  if [[ -f "${SCRIPT_DIR}/kosmate-grafana-dashboard-backup.json" ]]; then
    local dash_payload
    if command -v node >/dev/null 2>&1; then
      dash_payload="$(node -e "
        const fs = require('fs');
        const dash = JSON.parse(fs.readFileSync('kosmate-grafana-dashboard-backup.json', 'utf8'));
        dash.id = null;
        process.stdout.write(JSON.stringify({ dashboard: dash, folderId: 0, overwrite: true }));
      ")"
      echo "$dash_payload" | curl -fsS -u "admin:${graf_pass}" -X POST "http://localhost:3000/api/dashboards/db" \
        -H "Content-Type: application/json" --data-binary @- >/dev/null
      ok "Dashboard 6-Panel 'KosMate Kubernetes Monitoring' berhasil diimpor."
    else
      warn "Node.js tidak ditemukan; lewati auto-import dashboard JSON (bisa import manual di UI Grafana)."
    fi
  fi

  echo ""
  ok "Frontend KosMate : http://localhost:8081"
  ok "Grafana UI       : http://localhost:3000/d/adm76bb/kosmate-kubernetes-monitoring"
  ok "Grafana Login    : admin / ${graf_pass}"
  ok "Prometheus UI    : http://localhost:9090"
}

# ==============================================================================
# TAHAP 3: HPA (Naik Perlahan Sesuai Trafik -> Puncak 8 Pod -> Turun ke Normal 5 Pod)
# ==============================================================================
count_active_app_pods() {
  kubectl get pods -n "$NAMESPACE" --no-headers 2>/dev/null \
    | grep -v '^load-generator' \
    | grep -c '1/1[[:space:]]\+Running' || true
}

watch_scale_down() {
  local min_pods=5
  step "Memantau scale-down HPA kembali ke normal (${min_pods} app pods = 1 postgres + 2 frontend + 2 backend)..."
  local elapsed=0
  local max_wait=240
  while [[ "$elapsed" -lt "$max_wait" ]]; do
    local active hpa_line
    active="$(count_active_app_pods)"
    hpa_line="$(kubectl get hpa backend-hpa -n "$NAMESPACE" --no-headers 2>/dev/null || true)"
    printf "  [%3ds] Active App Pods: %d (target normal: %d) | HPA: %s\n" "$elapsed" "$active" "$min_pods" "$hpa_line"
    if [[ "$active" -le "$min_pods" ]]; then
      ok "SCALE-DOWN SELESAI! Pod kembali ke kondisi normal (${active} app pods, backend = 2 replika)."
      return 0
    fi
    sleep 10
    elapsed=$((elapsed + 10))
  done
  warn "Scale-down masih berlangsung; pantau lanjut dengan: kubectl get hpa,pods -n ${NAMESPACE} -w"
}

stage_hpa() {
  local mode="${1:-auto}"
  local peak_hold="${2:-30}"
  local target_pods=8

  banner "TAHAP 3: FAKE TRAFFIC & HPA (NAIK BERTAHAP -> PUNCAK 8 POD -> TURUN NORMAL)"
  require_base_tools
  ensure_cluster

  step "Menerapkan manifest backend-hpa (scaleUp/scaleDown bertahap) & load-generator..."
  kubectl apply -f k8s/backend/backend-hpa.yaml >/dev/null
  kubectl apply -f k8s/loadtest/loadtest.yaml >/dev/null

  step "Kondisi awal (trafik normal):"
  kubectl get hpa -n "$NAMESPACE"
  echo "  Total App Pods Aktif saat ini: $(count_active_app_pods)/${target_pods} (normal: 5, puncak: 8)"

  if [[ "$mode" != "hold" && "$mode" != "stay" ]]; then
    trap 'echo ""; warn "Interupsi diterima, mematikan load-generator -> 0..."; kubectl scale deployment/load-generator --replicas=0 -n "$NAMESPACE" >/dev/null 2>&1 || true; exit 0' INT TERM
  fi

  # Naikkan trafik secara bertahap agar grafik CPU & replika naik perlahan sesuai beban
  local ramp_steps=(1 2 4)
  local active=0
  local total_elapsed=0

  for reps in "${ramp_steps[@]}"; do
    active="$(count_active_app_pods)"
    if [[ "$active" -ge "$target_pods" ]]; then
      break
    fi
    step "Menaikkan fake traffic bertahap: load-generator = ${reps} replika..."
    kubectl scale deployment/load-generator --replicas="$reps" -n "$NAMESPACE" >/dev/null
    kubectl rollout status deployment/load-generator -n "$NAMESPACE" --timeout=120s >/dev/null

    local sub=0
    while [[ "$sub" -lt 25 ]]; do
      active="$(count_active_app_pods)"
      local hpa_line
      hpa_line="$(kubectl get hpa backend-hpa -n "$NAMESPACE" --no-headers 2>/dev/null || true)"
      printf "  [%3ds] LoadGen=%d | Active App Pods: %d/%d | HPA: %s\n" "$total_elapsed" "$reps" "$active" "$target_pods" "$hpa_line"
      if [[ "$active" -ge "$target_pods" ]]; then
        break
      fi
      sleep 5
      sub=$((sub + 5))
      total_elapsed=$((total_elapsed + 5))
    done
  done

  # Jika belum mencapai 8 pod setelah ramp, tunggu di puncak (4 replika) sampai tercapai
  while [[ "$active" -lt "$target_pods" && "$total_elapsed" -lt 200 ]]; do
    sleep 5
    total_elapsed=$((total_elapsed + 5))
    active="$(count_active_app_pods)"
    local hpa_line
    hpa_line="$(kubectl get hpa backend-hpa -n "$NAMESPACE" --no-headers 2>/dev/null || true)"
    printf "  [%3ds] LoadGen=4 | Active App Pods: %d/%d | HPA: %s\n" "$total_elapsed" "$active" "$target_pods" "$hpa_line"
  done

  if [[ "$active" -ge "$target_pods" ]]; then
    ok "PUNCAK TERCAPAI! Total App Pods Aktif = ${active}/${target_pods} (1 postgres + 2 frontend + 5 backend)."
  else
    warn "Belum mencapai ${target_pods} pod dalam batas waktu tunggu (saat ini: ${active})."
  fi

  echo ""
  kubectl get hpa -n "$NAMESPACE"
  kubectl get pods -n "$NAMESPACE" -o wide

  if [[ "$mode" == "hold" || "$mode" == "stay" ]]; then
    echo ""
    ok "Mode HOLD aktif: load-generator dibiarkan menyala (4 replika) di puncak 8 pod."
    ok "Buka Grafana: http://localhost:3000/d/adm76bb/kosmate-kubernetes-monitoring"
    warn "Matikan & pantau turun ke normal kapan saja: ./kosmate.sh hpa-stop"
    return 0
  fi

  echo ""
  step "Menahan beban puncak 8 pod selama ${peak_hold} detik agar terekam jelas di Grafana..."
  sleep "$peak_hold"

  step "Mematikan fake traffic (load-generator -> 0)..."
  kubectl scale deployment/load-generator --replicas=0 -n "$NAMESPACE"
  ok "load-generator dihentikan (0 replika)."
  trap - INT TERM

  watch_scale_down
}

stage_hpa_stop() {
  banner "MENGHENTIKAN FAKE TRAFFIC & PANTAU SCALE-DOWN HPA"
  require_base_tools
  ensure_cluster
  kubectl apply -f k8s/backend/backend-hpa.yaml >/dev/null
  kubectl scale deployment/load-generator --replicas=0 -n "$NAMESPACE"
  ok "load-generator diatur ke 0 replika."
  watch_scale_down
}

# ==============================================================================
# TAHAP 4: CICD (Setelah Commit & GitHub Actions Selesai -> Langsung Rolling Update)
# ==============================================================================
check_github_actions_status() {
  local full_sha="$1"
  local remote_url repo_slug api_url resp
  remote_url="$(git remote get-url origin 2>/dev/null || true)"
  if [[ "$remote_url" =~ github\.com[:/]([^/]+/[^/.]+)(\.git)?$ ]]; then
    repo_slug="${BASH_REMATCH[1]}"
  else
    warn "Remote GitHub tidak terdeteksi; lanjut rolling update langsung."
    return 0
  fi

  api_url="https://api.github.com/repos/${repo_slug}/commits/${full_sha}/check-runs"
  step "Mengecek status GitHub Actions CI untuk commit ${full_sha:0:7} (${repo_slug})..."
  resp="$(curl -fsS -H "Accept: application/vnd.github+json" "$api_url" 2>/dev/null || true)"
  if [[ -z "$resp" ]]; then
    warn "Tidak dapat membaca status GitHub API (repo private/offline); lanjut rolling update."
    return 0
  fi

  if command -v node >/dev/null 2>&1; then
    echo "$resp" | node -e "
      const data = JSON.parse(require('fs').readFileSync(0, 'utf8'));
      const runs = data.check_runs || [];
      if (runs.length === 0) {
        console.log('  [INFO] Belum ada check-run GitHub Actions untuk commit ini (mungkin belum di-push).');
        process.exit(0);
      }
      for (const r of runs) {
        const badge = r.conclusion === 'success' ? '[OK]  ' : (r.status !== 'completed' ? '[WAIT]' : '[WARN]');
        console.log('  ' + badge + ' GitHub Action: ' + r.name + ' -> status=' + r.status + ', conclusion=' + (r.conclusion || 'running'));
      }
    " || true
  fi
}

stage_cicd() {
  local target="all"
  local run_local_test=0

  for arg in "$@"; do
    case "$arg" in
      frontend|backend|all) target="$arg" ;;
      --with-test) run_local_test=1 ;;
      *)
        err "Argumen cicd tidak dikenal: '$arg' (gunakan: all | frontend | backend | --with-test)"
        exit 1
        ;;
    esac
  done

  banner "TAHAP 4: CI/CD ROLLING UPDATE KIND (TARGET: ${target})"
  require_base_tools
  ensure_cluster

  local sha full_sha
  if command -v git >/dev/null 2>&1 && git rev-parse HEAD >/dev/null 2>&1; then
    full_sha="$(git rev-parse HEAD)"
    sha="$(git rev-parse --short=7 HEAD)"
    ok "Commit aktif : ${sha} ($(git log -1 --pretty=%s))"
    check_github_actions_status "$full_sha"
  else
    sha="$(date +%Y%m%d%H%M%S)"
    ok "Release Tag  : ${sha}"
  fi

  if [[ "$run_local_test" -eq 1 ]]; then
    step "Menjalankan automated test lokal (--with-test)..."
    docker compose config -q
    (cd "${SCRIPT_DIR}/backend" && [[ -d node_modules ]] || npm ci; npm test)
    (cd "${SCRIPT_DIR}/frontend" && [[ -d node_modules ]] || npm ci; npm test && npm run build)
    ok "Automated test lokal PASSED."
  else
    ok "Melewati npm test lokal (sudah dijalankan di GitHub Actions CI). Gunakan '--with-test' jika ingin tes lokal."
  fi

  local images_to_load=()

  if [[ "$target" == "all" || "$target" == "backend" ]]; then
    step "Build image kosmate-backend:${sha}..."
    docker build -t "kosmate-backend:${sha}" -t "kosmate-backend:latest" ./backend
    images_to_load+=("kosmate-backend:${sha}" "kosmate-backend:latest")
  fi

  if [[ "$target" == "all" || "$target" == "frontend" ]]; then
    step "Build image kosmate-frontend:${sha}..."
    docker build -t "kosmate-frontend:${sha}" -t "kosmate-frontend:latest" ./frontend
    images_to_load+=("kosmate-frontend:${sha}" "kosmate-frontend:latest")
  fi

  step "Memuat image tag :${sha} ke cluster Kind '${CLUSTER_NAME}'..."
  "$KIND_BIN" load docker-image "${images_to_load[@]}" --name "$CLUSTER_NAME"
  ok "Image berhasil dimuat ke node Kind."

  step "Menjalankan Zero-Downtime Rolling Update (tag :${sha})..."
  kubectl apply -f k8s/namespace.yaml >/dev/null
  ensure_postgres_secret
  kubectl apply -f k8s/database/ >/dev/null
  kubectl apply -f k8s/backend/ >/dev/null
  kubectl apply -f k8s/frontend/ >/dev/null
  kubectl apply -f k8s/ingress.yaml >/dev/null

  if [[ "$target" == "all" || "$target" == "backend" ]]; then
    kubectl set image statefulset/backend "backend=kosmate-backend:${sha}" -n "$NAMESPACE"
    kubectl rollout status statefulset/backend -n "$NAMESPACE" --timeout=180s
  fi

  if [[ "$target" == "all" || "$target" == "frontend" ]]; then
    kubectl set image statefulset/frontend "frontend=kosmate-frontend:${sha}" -n "$NAMESPACE"
    kubectl rollout status statefulset/frontend -n "$NAMESPACE" --timeout=180s
  fi

  ok "Rolling Update ke commit ':${sha}' BERHASIL!"
  kubectl get pods -n "$NAMESPACE" -o custom-columns="POD:.metadata.name,IMAGE:.spec.containers[0].image,STATUS:.status.phase"
  print_frontend_links
}

# ==============================================================================
# UTILITAS: STATUS & DESTROY
# ==============================================================================
stage_status() {
  banner "STATUS CLUSTER KOSMATE (KIND)"
  require_base_tools
  if ! "$KIND_BIN" get clusters 2>/dev/null | grep -qx "$CLUSTER_NAME"; then
    warn "Cluster Kind '$CLUSTER_NAME' belum dibuat. Jalankan: ./kosmate.sh deploy"
    exit 0
  fi

  kubectl config use-context "$KUBE_CONTEXT" >/dev/null
  echo "--- Nodes ---"
  kubectl get nodes -o wide
  echo ""
  echo "--- Namespace: kosmate ---"
  kubectl get pods,svc,hpa,ingress -n "$NAMESPACE"
  echo ""
  echo "--- Namespace: traefik & monitoring ---"
  kubectl get pods -n traefik 2>/dev/null || true
  kubectl get pods -n monitoring 2>/dev/null || true
  echo ""
  echo "--- Endpoint Health Check ---"
  printf "  Frontend   (http://localhost:8081)       : %s\n" "$(curl -fsS http://localhost:8081/ >/dev/null 2>&1 && echo '200 OK' || echo 'UNREACHABLE')"
  printf "  Backend    (http://localhost:8081/ready) : %s\n" "$(curl -fsS http://localhost:8081/ready 2>/dev/null || echo 'UNREACHABLE')"
  printf "  Grafana    (http://localhost:3000)       : %s\n" "$(curl -fsS http://localhost:3000/api/health >/dev/null 2>&1 && echo '200 OK' || echo 'UNREACHABLE')"
  printf "  Prometheus (http://localhost:9090)       : %s\n" "$(curl -fsS http://localhost:9090/-/healthy 2>/dev/null || echo 'UNREACHABLE')"

  local graf_pass
  graf_pass="$(get_grafana_password)"
  if [[ -n "$graf_pass" ]]; then
    echo ""
    ok "Grafana Dashboard : http://localhost:3000/d/adm76bb/kosmate-kubernetes-monitoring"
    ok "Grafana Login     : admin / ${graf_pass}"
  fi
}

stage_destroy() {
  banner "MENGHAPUS CLUSTER KIND '$CLUSTER_NAME'"
  require_base_tools
  "$KIND_BIN" delete cluster --name "$CLUSTER_NAME"
  ok "Cluster Kind '$CLUSTER_NAME' berhasil dihapus."
}

usage() {
  cat <<EOF
KosMate Kind Automation Runner

Penggunaan:
  ./kosmate.sh <tahap> [argumen]

Daftar Tahap (1 command langsung jalan 1 tahap):
  deploy                 Buat cluster Kind, build & load image, deploy KosMate + Traefik (langsung akses http://localhost:8081)
  metrics                Instal & patch metrics-server, Prometheus (9090), Grafana (3000) + auto-import dashboard 6-panel
  hpa [auto|hold] [detik] Naikkan fake traffic bertahap (5->8 pod), tahan di puncak, lalu turun lagi ke normal (5 pod)
  hpa-stop               Matikan fake traffic (load-generator -> 0) & pantau scale-down kembali ke 5 pod normal
  cicd [all|frontend|backend] [--with-test]
                         Setelah commit & GitHub Actions lulus: cek status CI, build tag Commit SHA, langsung rolling update Kind
  all                    Jalankan penuh: deploy -> metrics -> hpa
  status                 Cek status pod, HPA, endpoint health, dan kredensial Grafana
  destroy                Hapus cluster Kind '${CLUSTER_NAME}'

Contoh:
  ./kosmate.sh deploy
  ./kosmate.sh metrics
  ./kosmate.sh hpa
  ./kosmate.sh cicd
  ./kosmate.sh all
EOF
}

# ------------------------------------------------------------------------------
# Main Dispatcher
# ------------------------------------------------------------------------------
CMD="${1:-help}"
shift || true

case "$CMD" in
  deploy)  stage_deploy "$@" ;;
  metrics) stage_metrics "$@" ;;
  hpa)      stage_hpa "$@" ;;
  hpa-stop) stage_hpa_stop ;;
  cicd)    stage_cicd "$@" ;;
  all)
    stage_deploy
    stage_metrics
    stage_hpa
    ;;
  status)  stage_status ;;
  destroy) stage_destroy ;;
  help|-h|--help) usage ;;
  *)
    err "Tahap tidak dikenal: '$CMD'"
    usage
    exit 1
    ;;
esac
