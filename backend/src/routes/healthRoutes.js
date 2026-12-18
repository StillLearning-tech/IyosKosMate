import os from 'os';
import { Router } from 'express';
import { pool } from '../config/db.js';

const router = Router();

let totalHttpRequests = 0;
let totalApiErrors = 0;

export function metricsMiddleware(req, res, next) {
  totalHttpRequests += 1;
  res.on('finish', () => {
    if (res.statusCode >= 500) {
      totalApiErrors += 1;
    }
  });
  next();
}

function getPodIdentity() {
  const podName = process.env.POD_NAME || os.hostname();
  const dnsDomain = process.env.POD_DNS_DOMAIN || 'backend-headless.kosmate.svc.cluster.local';
  return {
    pod: podName,
    podDns: `${podName}.${dnsDomain}`,
    dbHost: process.env.DB_HOST || 'localhost',
  };
}

// Liveness Probe: Checks if Node process is responsive & reports Pod DNS
router.get('/health', (req, res) => {
  const identity = getPodIdentity();
  res.status(200).json({
    status: 'UP',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    service: 'kosmate-backend',
    pod: identity.pod,
    pod_dns: identity.podDns,
  });
});

// Readiness Probe: Checks if Database connectivity via Pod DNS is healthy
router.get('/ready', async (req, res) => {
  const identity = getPodIdentity();
  try {
    const dbRes = await pool.query('SELECT 1');
    if (dbRes) {
      return res.status(200).json({
        status: 'READY',
        database: 'CONNECTED',
        db_dns: identity.dbHost,
        pod: identity.pod,
        pod_dns: identity.podDns,
        timestamp: new Date().toISOString(),
      });
    }
  } catch (err) {
    return res.status(503).json({
      status: 'NOT_READY',
      database: 'DISCONNECTED',
      db_dns: identity.dbHost,
      pod: identity.pod,
      error: err.message,
    });
  }
});

// Prometheus Native Metrics Endpoint
router.get('/metrics', async (req, res) => {
  const identity = getPodIdentity();
  const mem = process.memoryUsage();
  let dbUp = 0;
  try {
    await pool.query('SELECT 1');
    dbUp = 1;
  } catch {
    dbUp = 0;
  }

  const lines = [
    '# HELP kosmate_up Status kesehatan pod backend KosMate (1 = UP)',
    '# TYPE kosmate_up gauge',
    `kosmate_up{pod="${identity.pod}",pod_dns="${identity.podDns}"} 1`,
    '# HELP kosmate_db_connected Status koneksi ke Pod DNS PostgreSQL (1 = CONNECTED)',
    '# TYPE kosmate_db_connected gauge',
    `kosmate_db_connected{pod="${identity.pod}",db_dns="${identity.dbHost}"} ${dbUp}`,
    '# HELP kosmate_http_requests_total Total HTTP request yang diterima pod ini',
    '# TYPE kosmate_http_requests_total counter',
    `kosmate_http_requests_total{pod="${identity.pod}",pod_dns="${identity.podDns}"} ${totalHttpRequests}`,
    '# HELP kosmate_http_errors_total Total HTTP 5xx error pada pod ini',
    '# TYPE kosmate_http_errors_total counter',
    `kosmate_http_errors_total{pod="${identity.pod}"} ${totalApiErrors}`,
    '# HELP kosmate_process_uptime_seconds Waktu aktif proses Node.js dalam detik',
    '# TYPE kosmate_process_uptime_seconds gauge',
    `kosmate_process_uptime_seconds{pod="${identity.pod}"} ${process.uptime().toFixed(2)}`,
    '# HELP kosmate_nodejs_heap_used_bytes Penggunaan memori heap Node.js dalam bytes',
    '# TYPE kosmate_nodejs_heap_used_bytes gauge',
    `kosmate_nodejs_heap_used_bytes{pod="${identity.pod}"} ${mem.heapUsed}`,
    '',
  ];

  res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
  res.status(200).send(lines.join('\n'));
});

export default router;
