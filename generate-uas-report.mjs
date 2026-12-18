import fs from 'fs';
import path from 'path';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  ShadingType,
  Header,
  Footer,
  PageNumber,
  PageBreak,
  ImageRun,
  ExternalHyperlink,
  VerticalAlign,
} from 'docx';

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, 'assets');
const OUTPUT_DOCX = path.join(ROOT, 'UAS_231111804.docx');

const VIDEO_URL =
  'https://mikroskilacid-my.sharepoint.com/:v:/g/personal/josua_hutabarat_students_mikroskil_ac_id/IQCBwKABQjVrR58Is0RSCSE8AcHiVqpr2LpZSzh643dufGw?nav=eyJyZWZlcnJhbEluZm8iOnsicmVmZXJyYWxBcHAiOiJPbmVEcml2ZUZvckJ1c2luZXNzIiwicmVmZXJyYWxBcHBQbGF0Zm9ybSI6IldlYiIsInJlZmVycmFsTW9kZSI6InZpZXciLCJyZWZlcnJhbFZpZXciOiJNeUZpbGVzTGlua0NvcHkifX0&e=iBDsJK';
const GITHUB_URL = 'https://github.com/StillLearning-tech/IyosKosMate.git';

// Color Palette
const COLORS = {
  navy: '1B365D',
  blue: '2563EB',
  darkText: '1E293B',
  bodyText: '334155',
  mutedText: '64748B',
  border: 'CBD5E1',
  lightBg: 'F8FAFC',
  accentBg: 'EFF6FF',
  codeBg: 'F1F5F9',
  successBg: 'ECFDF5',
  successText: '065F46',
};

// Typography Helpers
function h1(text) {
  return new Paragraph({
    children: [
      new TextRun({
        text,
        bold: true,
        size: 30,
        font: 'Calibri',
        color: COLORS.navy,
      }),
    ],
    heading: HeadingLevel.HEADING_1,
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 12, color: COLORS.blue, space: 4 },
    },
    spacing: { before: 340, after: 160 },
    keepNext: true,
  });
}

function h2(text) {
  return new Paragraph({
    children: [
      new TextRun({
        text,
        bold: true,
        size: 25,
        font: 'Calibri',
        color: COLORS.blue,
      }),
    ],
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 110 },
    keepNext: true,
  });
}

function h3(text) {
  return new Paragraph({
    children: [
      new TextRun({
        text,
        bold: true,
        size: 23,
        font: 'Calibri',
        color: COLORS.navy,
      }),
    ],
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 180, after: 80 },
    keepNext: true,
  });
}

function p(text, options = {}) {
  return new Paragraph({
    children: [
      new TextRun({
        text,
        size: options.size || 22,
        font: 'Calibri',
        bold: options.bold || false,
        italics: options.italics || false,
        color: options.color || COLORS.bodyText,
      }),
    ],
    spacing: { before: options.before ?? 50, after: options.after ?? 110, line: 276 },
    alignment: options.alignment || AlignmentType.JUSTIFIED,
    keepNext: options.keepNext || false,
  });
}

function bullet(text, boldPrefix = '') {
  return new Paragraph({
    bullet: { level: 0 },
    children: [
      ...(boldPrefix
        ? [
            new TextRun({
              text: boldPrefix,
              bold: true,
              size: 22,
              font: 'Calibri',
              color: COLORS.darkText,
            }),
          ]
        : []),
      new TextRun({
        text,
        size: 22,
        font: 'Calibri',
        color: COLORS.bodyText,
      }),
    ],
    spacing: { before: 35, after: 65, line: 265 },
  });
}

function hyperlinkParagraph(label, url, displayText = url) {
  return new Paragraph({
    children: [
      ...(label
        ? [
            new TextRun({
              text: label,
              bold: true,
              size: 22,
              font: 'Calibri',
              color: COLORS.darkText,
            }),
          ]
        : []),
      new ExternalHyperlink({
        link: url,
        children: [
          new TextRun({
            text: displayText,
            style: 'Hyperlink',
            size: 21,
            font: 'Calibri',
            color: COLORS.blue,
            underline: {},
          }),
        ],
      }),
    ],
    spacing: { before: 50, after: 80, line: 265 },
  });
}

function calloutBox(title, bodyParagraphs, fill = COLORS.accentBg, borderColor = COLORS.blue) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 4, color: borderColor },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: borderColor },
              right: { style: BorderStyle.SINGLE, size: 4, color: borderColor },
              left: { style: BorderStyle.SINGLE, size: 24, color: borderColor },
            },
            margins: { top: 140, bottom: 140, left: 200, right: 180 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: title,
                    bold: true,
                    size: 23,
                    font: 'Calibri',
                    color: COLORS.navy,
                  }),
                ],
                spacing: { before: 0, after: 80 },
              }),
              ...bodyParagraphs,
            ],
          }),
        ],
      }),
    ],
  });
}

function codeBlock(lines) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill: COLORS.codeBg },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
              left: { style: BorderStyle.SINGLE, size: 12, color: COLORS.navy },
              right: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
            },
            margins: { top: 100, bottom: 100, left: 160, right: 140 },
            children: lines.map(
              (line) =>
                new Paragraph({
                  children: [
                    new TextRun({
                      text: line,
                      size: 18,
                      font: 'Consolas',
                      color: COLORS.darkText,
                    }),
                  ],
                  spacing: { before: 15, after: 15 },
                })
            ),
          }),
        ],
      }),
    ],
  });
}

function styledTable(headers, rows, columnWidths = null) {
  const cellBorders = {
    top: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
    left: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
    right: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
  };

  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((headerText, idx) => {
      const cellOpts = {
        shading: { type: ShadingType.CLEAR, fill: COLORS.navy },
        borders: cellBorders,
        verticalAlign: VerticalAlign.CENTER,
        margins: { top: 100, bottom: 100, left: 120, right: 120 },
        children: [
          new Paragraph({
            children: [
              new TextRun({
                text: headerText,
                bold: true,
                size: 20,
                font: 'Calibri',
                color: 'FFFFFF',
              }),
            ],
            spacing: { before: 20, after: 20 },
          }),
        ],
      };
      if (columnWidths && columnWidths[idx]) {
        cellOpts.width = { size: columnWidths[idx], type: WidthType.PERCENTAGE };
      }
      return new TableCell(cellOpts);
    }),
  });

  const dataRows = rows.map(
    (row, rIdx) =>
      new TableRow({
        children: row.map((cellText, cIdx) => {
          const cellOpts = {
            shading: {
              type: ShadingType.CLEAR,
              fill: rIdx % 2 === 1 ? COLORS.lightBg : 'FFFFFF',
            },
            borders: cellBorders,
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 80, bottom: 80, left: 120, right: 120 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: cellText,
                    bold: cIdx === 0,
                    size: 20,
                    font: 'Calibri',
                    color: cIdx === 0 ? COLORS.darkText : COLORS.bodyText,
                  }),
                ],
                spacing: { before: 15, after: 15, line: 240 },
              }),
            ],
          };
          if (columnWidths && columnWidths[cIdx]) {
            cellOpts.width = { size: columnWidths[cIdx], type: WidthType.PERCENTAGE };
          }
          return new TableCell(cellOpts);
        }),
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...dataRows],
  });
}

function figure(filename, origW, origH, captionText, targetWidth = 540) {
  const filePath = path.join(ASSETS_DIR, filename);
  const imgData = fs.readFileSync(filePath);
  const ext = path.extname(filename).toLowerCase().replace('.', '');
  const imgType = ext === 'jpeg' ? 'jpg' : ext;
  const targetHeight = Math.round((origH / origW) * targetWidth);

  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 140, after: 60 },
      keepNext: true,
      children: [
        new ImageRun({
          type: imgType,
          data: imgData,
          transformation: {
            width: targetWidth,
            height: targetHeight,
          },
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 20, after: 160 },
      children: [
        new TextRun({
          text: captionText,
          italics: true,
          size: 19,
          font: 'Calibri',
          color: COLORS.mutedText,
        }),
      ],
    }),
  ];
}

function spacer(before = 80) {
  return new Paragraph({ text: '', spacing: { before, after: 0 } });
}

// =========================================================================
// BUILD DOCUMENT
// =========================================================================
const doc = new Document({
  creator: 'Kelompok KosMate (Josua Hutabarat, Franklin Bintang, Cindy Nathania)',
  title: 'Laporan Project Final UAS - KosMate Kubernetes Deployment',
  description:
    'Laporan UAS Pengembangan dan Operasi: Deployment Microservices KosMate pada Kubernetes dengan HPA, CI/CD GitHub Actions, dan Monitoring Prometheus-Grafana.',
  styles: {
    default: {
      document: {
        run: {
          font: 'Calibri',
          size: 22,
          color: COLORS.bodyText,
        },
      },
    },
  },
  sections: [
    // =====================================================================
    // SECTION 1: COVER PAGE (NO HEADER/FOOTER)
    // =====================================================================
    {
      properties: {
        page: {
          margin: { top: 1200, bottom: 1200, left: 1200, right: 1200 },
        },
      },
      children: [
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  shading: { type: ShadingType.CLEAR, fill: COLORS.navy },
                  borders: {
                    top: { style: BorderStyle.NONE },
                    bottom: { style: BorderStyle.SINGLE, size: 18, color: COLORS.blue },
                    left: { style: BorderStyle.NONE },
                    right: { style: BorderStyle.NONE },
                  },
                  margins: { top: 260, bottom: 260, left: 260, right: 260 },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { before: 0, after: 80 },
                      children: [
                        new TextRun({
                          text: 'LAPORAN PROJECT FINAL — UJIAN AKHIR SEMESTER (UAS)',
                          bold: true,
                          size: 24,
                          font: 'Calibri',
                          color: 'BFDBFE',
                        }),
                      ],
                    }),
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { before: 40, after: 100 },
                      children: [
                        new TextRun({
                          text: 'KOSMATE',
                          bold: true,
                          size: 56,
                          font: 'Calibri',
                          color: 'FFFFFF',
                        }),
                      ],
                    }),
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { before: 0, after: 40 },
                      children: [
                        new TextRun({
                          text: 'Implementasi Deployment Aplikasi Microservices Berbasis Kubernetes dengan High Availability, Horizontal Pod Autoscaler (HPA), CI/CD Pipeline, dan Monitoring Prometheus–Grafana',
                          size: 23,
                          font: 'Calibri',
                          color: 'E2E8F0',
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),

        spacer(320),

        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 80, after: 60 },
          children: [
            new TextRun({
              text: 'Mata Kuliah: Pengembangan dan Operasi (DevOps)',
              bold: true,
              size: 24,
              font: 'Calibri',
              color: COLORS.navy,
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 0, after: 280 },
          children: [
            new TextRun({
              text: 'Semester VII — Tahun Akademik 2026',
              size: 22,
              font: 'Calibri',
              color: COLORS.mutedText,
            }),
          ],
        }),

        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 80, after: 120 },
          children: [
            new TextRun({
              text: 'DISUSUN OLEH KELOMPOK:',
              bold: true,
              size: 22,
              font: 'Calibri',
              color: COLORS.blue,
            }),
          ],
        }),

        styledTable(
          ['No.', 'Nama Anggota Kelompok', 'NIM', 'Peran Utama'],
          [
            ['1', 'Josua Hutabarat (Perwakilan)', '231111804', 'Arsitektur Kubernetes, CI/CD Pipeline & Self-Hosted Runner'],
            ['2', 'Franklin Bintang', '231111622', 'Containerization Microservices, Traefik Ingress & Load Testing HPA'],
            ['3', 'Cindy Nathania', '231111567', 'Implementasi Monitoring Prometheus–Grafana & Dokumentasi'],
          ],
          [8, 34, 18, 40]
        ),

        spacer(300),

        calloutBox(
          'Tautan Utama Project Final UAS',
          [
            hyperlinkParagraph('Repository GitHub : ', GITHUB_URL, GITHUB_URL),
            hyperlinkParagraph(
              'Video Dokumentasi : ',
              VIDEO_URL,
              'Video_Dok.mp4 — Penjelasan Kubernetes, Auto Scaling (HPA), CI/CD & Monitoring (OneDrive)'
            ),
          ],
          COLORS.accentBg,
          COLORS.blue
        ),

        spacer(440),

        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 120, after: 40 },
          children: [
            new TextRun({
              text: 'PROGRAM STUDI TEKNIK INFORMATIKA',
              bold: true,
              size: 24,
              font: 'Calibri',
              color: COLORS.navy,
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 0, after: 40 },
          children: [
            new TextRun({
              text: 'UNIVERSITAS MIKROSKIL',
              bold: true,
              size: 24,
              font: 'Calibri',
              color: COLORS.navy,
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 0, after: 0 },
          children: [
            new TextRun({
              text: 'Sabtu, 05 Desember 2026',
              size: 22,
              font: 'Calibri',
              color: COLORS.mutedText,
            }),
          ],
        }),
      ],
    },

    // =====================================================================
    // SECTION 2: MAIN REPORT CONTENT
    // =====================================================================
    {
      properties: {
        page: {
          margin: { top: 1100, bottom: 1100, left: 1150, right: 1150 },
        },
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              border: {
                bottom: { style: BorderStyle.SINGLE, size: 6, color: COLORS.border, space: 4 },
              },
              children: [
                new TextRun({
                  text: 'Laporan Project Final UAS — KosMate (Kubernetes, HPA, CI/CD & Monitoring)',
                  size: 18,
                  italics: true,
                  font: 'Calibri',
                  color: COLORS.mutedText,
                }),
              ],
            }),
          ],
        }),
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              border: {
                top: { style: BorderStyle.SINGLE, size: 6, color: COLORS.border, space: 4 },
              },
              children: [
                new TextRun({
                  text: 'UAS_231111804  |  KosMate DevOps Final Project  |  Halaman ',
                  size: 18,
                  font: 'Calibri',
                  color: COLORS.mutedText,
                }),
                new TextRun({
                  children: [PageNumber.CURRENT],
                  size: 18,
                  font: 'Calibri',
                  color: COLORS.mutedText,
                }),
                new TextRun({
                  text: ' dari ',
                  size: 18,
                  font: 'Calibri',
                  color: COLORS.mutedText,
                }),
                new TextRun({
                  children: [PageNumber.TOTAL_PAGES],
                  size: 18,
                  font: 'Calibri',
                  color: COLORS.mutedText,
                }),
              ],
            }),
          ],
        }),
      },
      children: [
        // =================================================================
        // BAB 1: INFORMASI APLIKASI & ANGGOTA KELOMPOK
        // =================================================================
        h1('1. Informasi Nama Aplikasi dan Anggota Kelompok'),
        p(
          'Project Final Ujian Akhir Semester (UAS) ini mengangkat studi kasus pengembangan dan modernisasi deployment aplikasi manajemen kos-kosan bernama KosMate menggunakan pendekatan multi-container microservices pada klaster Kubernetes. Fokus utama implementasi adalah menjamin layanan dapat diakses secara berkelanjutan selama 24 jam tanpa gangguan (high availability melalui replikasi & self-healing), mampu menyesuaikan kapasitas secara otomatis terhadap lonjakan beban trafik (Horizontal Pod Autoscaler), terpantau secara real-time (Prometheus & Grafana), serta mudah diperbarui secara otomatis setiap kali terjadi perubahan kode sumber (CI/CD Pipeline).'
        ),

        h2('1.1 Identitas Aplikasi'),
        styledTable(
          ['Atribut', 'Keterangan'],
          [
            ['Nama Aplikasi', 'KosMate — Modern Boarding House Management System (v2 Microservices)'],
            ['Arsitektur', '3-Container Decoupled Microservices (Frontend SPA, Backend REST API, PostgreSQL DB)'],
            ['Platform Orkestrasi', 'Kubernetes v1.36.1 (Docker Desktop / kind) dengan Traefik v3.8.0 Ingress Controller'],
            ['Auto Scaling', 'Horizontal Pod Autoscaler (HPA v2) pada Deployment Backend (2 s.d. 5 replika, threshold CPU 50%)'],
            ['Monitoring Stack', 'Prometheus v3.16.0 (kube-state-metrics & pushgateway) + Grafana v13.3.2 via Helm'],
            ['CI/CD Pipeline', 'GitHub Actions (Automated Test → Build & Push Docker Hub → Deploy ke Kubernetes via Self-Hosted Runner)'],
            ['Repository GitHub', GITHUB_URL],
            ['Docker Hub Registry', 'meckagan/frontend, meckagan/backend, meckagan/database'],
          ],
          [28, 72]
        ),

        spacer(80),
        h2('1.2 Daftar Anggota Kelompok'),
        styledTable(
          ['No.', 'Nama Lengkap', 'NIM', 'Kontribusi dalam Proyek'],
          [
            ['1', 'Josua Hutabarat', '231111804', 'Perwakilan kelompok, konfigurasi klaster Kubernetes, CI/CD GitHub Actions & Self-Hosted Runner'],
            ['2', 'Franklin Bintang', '231111622', 'Containerization microservices, Traefik Ingress, HPA & pengujian beban (Load Testing)'],
            ['3', 'Cindy Nathania', '231111567', 'Setup stack monitoring Prometheus & Grafana, perancangan dashboard & penyusunan laporan'],
          ],
          [8, 25, 16, 51]
        ),

        // =================================================================
        // BAB 2: DESKRIPSI APLIKASI & TATA CARA PENGGUNAAN
        // =================================================================
        h1('2. Deskripsi Singkat Aplikasi dan Tata Cara Penggunaannya'),

        h2('2.1 Deskripsi Singkat Aplikasi KosMate'),
        p(
          'KosMate adalah sistem manajemen operasional kos-kosan berbasis web yang dirancang ulang dari aplikasi monolitik PHP lama menjadi arsitektur microservices modern berbasis container. Pemisahan aplikasi menjadi tiga layanan independen — Frontend (React 18 + Vite + Nginx), Backend REST API (Node.js 20 Express), dan Database Relasional (PostgreSQL 16) — memungkinkan setiap komponen di-scale, diperbarui, dan dipantau secara terpisah tanpa saling mengganggu.'
        ),
        p('Fitur-fitur fungsional utama yang tersedia pada aplikasi KosMate meliputi:'),
        bullet('Menampilkan ringkasan metrik operasional secara real-time: total kamar, kamar terisi/tersedia, jumlah penghuni aktif, total pendapatan sewa, serta status tiket perbaikan fasilitas.', 'Dashboard Statistik: '),
        bullet('Pengelolaan data kamar kos (CRUD) meliputi nomor kamar, tipe, harga bulanan, fasilitas, status ketersediaan, serta fitur pencarian dan penyaringan status.', 'Manajemen Kamar: '),
        bullet('Pendaftaran, pembaruan, dan penghapusan data penghuni kos (nama, NIK, nomor HP, tanggal masuk) yang secara otomatis menyinkronkan status kamar menjadi "Terisi".', 'Manajemen Penghuni: '),
        bullet('Pencatatan tagihan sewa bulanan, pelacakan status pembayaran ("Lunas" / "Belum Lunas"), serta rekapitulasi omzet kos.', 'Manajemen Pembayaran: '),
        bullet('Pelaporan keluhan kerusakan fasilitas kamar oleh penghuni beserta pelacakan progres penanganan tiket ("Menunggu" → "Diproses" → "Selesai").', 'Tiket Maintenance: '),

        h2('2.2 Tata Cara Menjalankan dan Menggunakan Aplikasi'),
        h3('A. Menjalankan Aplikasi di Klaster Kubernetes (Mode Produksi / UAS)'),
        p('Pastikan Docker Desktop dengan fitur Kubernetes sudah aktif (`kubectl config current-context` menunjukkan `docker-desktop`), kemudian jalankan langkah berikut melalui PowerShell:'),
        codeBlock([
          '# 1. Terapkan seluruh manifest Kubernetes KosMate',
          'kubectl apply -f k8s/namespace.yaml -f k8s/database/ -f k8s/backend/ -f k8s/frontend/ -f k8s/ingress.yaml',
          '',
          '# 2. Verifikasi seluruh pod di namespace kosmate berstatus Running (1/1)',
          'kubectl get pods,svc,ingress,hpa -n kosmate',
          '',
          '# 3. Aktifkan port-forward Traefik Ingress untuk mengakses aplikasi di browser',
          '.\\start-kosmate-ingress.bat',
          '# (Atau: kubectl port-forward service/traefik 8081:80 -n traefik)',
        ]),

        spacer(60),
        h3('B. Mengakses Layanan Web, API, dan Monitoring'),
        bullet('Buka browser dan kunjungi http://localhost:8081 untuk menggunakan antarmuka web KosMate (Dashboard, Kamar, Penghuni, Pembayaran, dan Maintenance).', 'Aplikasi Web KosMate: '),
        bullet('Verifikasi status proses backend di http://localhost:8081/health (Liveness Probe) dan konektivitas database PostgreSQL di http://localhost:8081/ready (Readiness Probe).', 'Health & Readiness Probes: '),
        bullet('Jalankan `kubectl port-forward service/grafana 3000:80 -n monitoring` lalu buka http://localhost:3000 untuk memantau metrik klaster KosMate secara real-time.', 'Dashboard Monitoring Grafana: '),
        bullet('Jalankan `kubectl port-forward service/prometheus-server 9090:80 -n monitoring` lalu buka http://localhost:9090 untuk mengeksekusi query PromQL.', 'Server Metrik Prometheus: '),
        bullet('Untuk pengembangan lokal tanpa Kubernetes, aplikasi juga dapat dijalankan melalui `./deploy-local.ps1` atau `docker compose up -d --build` (akses di http://localhost:8080).', 'Alternatif Docker Compose: '),

        // =================================================================
        // BAB 3: INFORMASI DETAIL APLIKASI & SUMBER REFERENSI CODE
        // =================================================================
        h1('3. Informasi Detail Aplikasi dan Referensi Sumber Kode'),

        h2('3.1 Sumber Kode dan Container Registry'),
        calloutBox(
          'Referensi Sumber Kode Resmi Kelompok',
          [
            hyperlinkParagraph('GitHub Repository : ', GITHUB_URL, GITHUB_URL),
            p('Docker Hub Images : meckagan/frontend:latest | meckagan/backend:latest | meckagan/database:latest', {
              before: 20,
              after: 20,
              size: 21,
            }),
            p('Branch Produksi : main (terhubung otomatis dengan GitHub Actions CI/CD Pipeline)', {
              before: 20,
              after: 0,
              size: 21,
            }),
          ]
        ),

        spacer(80),
        h2('3.2 Arsitektur Teknis Microservices pada Kubernetes'),
        p(
          'Di dalam klaster Kubernetes, seluruh komponen aplikasi diisolasi pada namespace `kosmate`, komponen ingress controller ditempatkan pada namespace `traefik`, dan sistem observabilitas ditempatkan pada namespace `monitoring`. Nginx di dalam pod Frontend bertindak sebagai reverse proxy internal yang meneruskan request `/api/*`, `/health`, dan `/ready` menuju Service `backend:5000`, yang selanjutnya berkomunikasi dengan Service `postgres-service:5432`.'
        ),
        codeBlock([
          '                          [ Browser / Pengguna ]',
          '                                    |  http://localhost:8081',
          '                                    v',
          '                 +--------------------------------------+',
          '                 |  Namespace: traefik                  |',
          '                 |  Traefik v3.8.0 Ingress Controller   |',
          '                 +--------------------------------------+',
          '                                    |  Ingress: kosmate-ingress (/)',
          '                                    v',
          '   +--------------------------------------------------------------------+',
          '   |  Namespace: kosmate                                                |',
          '   |                                                                    |',
          '   |  [Svc: frontend :80] ---> [Deployment: frontend (2 Replicas)]      |',
          '   |                            React 18 + Vite + Nginx Reverse Proxy   |',
          '   |                                      |  Proxy /api/* & /health     |',
          '   |                                      v                             |',
          '   |  [Svc: backend :5000] --> [Deployment: backend (HPA: 2..5 Reps)]   |',
          '   |                            Node.js 20 Express REST API             |',
          '   |                                      |  TCP Pool :5432             |',
          '   |                                      v                             |',
          '   |  [Svc: postgres-service] -> [Deployment: postgres (1 Replica)]     |',
          '   |                              PostgreSQL 16 Alpine + PVC Storage    |',
          '   +--------------------------------------------------------------------+',
          '                                    ^  Scrape & Metrics Collection',
          '   +--------------------------------------------------------------------+',
          '   |  Namespace: monitoring                                             |',
          '   |  Prometheus Server + kube-state-metrics ---> Grafana Dashboard     |',
          '   +--------------------------------------------------------------------+',
        ]),

        spacer(80),
        h2('3.3 Spesifikasi Komponen & Daftar Endpoint REST API'),
        styledTable(
          ['Layanan', 'Teknologi & Base Image', 'Replikasi & Resource Limit', 'Probes & Persistensi'],
          [
            [
              'Frontend SPA',
              'React 18, Vite, Tailwind CSS, Nginx Alpine (multi-stage)',
              '2 replika | Req: 50m CPU, 64Mi RAM | Lim: 250m CPU, 256Mi RAM',
              'Readiness & Liveness HTTP GET / (:80)',
            ],
            [
              'Backend API',
              'Node.js 20 Alpine, Express ES Modules, pg Pool',
              'HPA 2–5 replika | Req: 100m CPU, 128Mi RAM | Lim: 500m CPU, 512Mi RAM',
              'Readiness HTTP GET /ready & Liveness HTTP GET /health (:5000)',
            ],
            [
              'Database',
              'PostgreSQL 16 Alpine + init.sql auto-seed',
              '1 replika | Req: 100m CPU, 128Mi RAM | Lim: 500m CPU, 512Mi RAM',
              'Exec pg_isready + PersistentVolumeClaim (postgres-pvc)',
            ],
          ],
          [16, 28, 30, 26]
        ),

        spacer(80),
        p('Ringkasan endpoint utama REST API yang diekspos oleh microservice backend:'),
        styledTable(
          ['Method', 'Endpoint', 'Fungsi'],
          [
            ['GET', '/health & /ready', 'Liveness probe proses Node.js & Readiness probe koneksi PostgreSQL'],
            ['GET', '/api/dashboard/stats', 'Agregasi statistik kamar, penghuni aktif, omzet, dan tiket maintenance'],
            ['GET / POST / PUT / DELETE', '/api/kamar (/:id)', 'Operasi CRUD data kamar kos dengan filter status & pencarian'],
            ['GET / POST / PUT / DELETE', '/api/penghuni (/:id)', 'Operasi CRUD data penghuni dan sinkronisasi status kamar'],
            ['GET / POST / PUT / DELETE', '/api/pembayaran (/:id)', 'Pencatatan tagihan dan pembaruan status pembayaran sewa'],
            ['GET / POST / PUT / DELETE', '/api/maintenance (/:id)', 'Pelaporan keluhan kerusakan fasilitas dan pembaruan status tiket'],
          ],
          [24, 28, 48]
        ),

        h2('3.4 Referensi Dokumentasi & Sumber Belajar'),
        bullet('Kubernetes Official Documentation — Deployments, Services, Ingress, Persistent Volumes, dan HorizontalPodAutoscaler v2 (https://kubernetes.io/docs/).', 'Kubernetes: '),
        bullet('Traefik Proxy Documentation — Kubernetes Ingress Provider & Helm Chart (https://doc.traefik.io/traefik/).', 'Traefik: '),
        bullet('Prometheus & Grafana Documentation — Helm Community Charts, kube-state-metrics, dan PromQL (https://prometheus.io/docs/, https://grafana.com/docs/).', 'Monitoring: '),
        bullet('GitHub Actions Documentation — Workflows, Docker Build-Push Action, dan Self-Hosted Runners (https://docs.github.com/en/actions).', 'CI/CD: '),

        // =================================================================
        // BAB 4: INFORMASI FILE PENDUKUNG & APLIKASI TAMBAHAN
        // =================================================================
        h1('4. Informasi File Pendukung dan Aplikasi Tambahan'),

        h2('4.1 Aplikasi Tambahan dan Tools Pendukung'),
        styledTable(
          ['Aplikasi / Tool', 'Versi / Image', 'Fungsi dalam Implementasi'],
          [
            ['Docker Desktop + Kubernetes', 'Kubernetes v1.36.1 (kind)', 'Runtime container dan klaster Kubernetes lokal (`desktop-control-plane`)'],
            ['kubectl & Helm', 'kubectl CLI, Helm v3', 'Orkestrasi manifest Kubernetes serta instalasi chart Traefik, Prometheus, & Grafana'],
            ['Traefik Ingress Controller', 'Chart 43.0.0 / v3.8.0', 'Reverse proxy & routing HTTP eksternal menuju Service frontend di namespace `kosmate`'],
            ['Kubernetes Metrics Server', 'kube-system/metrics-server', 'Menyediakan metrik CPU/RAM pod secara real-time untuk `kubectl top` dan kalkulasi HPA'],
            ['Prometheus + kube-state-metrics', 'Chart 31.0.2 / v3.16.0', 'Mengumpulkan metrik state objek Kubernetes (pod, deployment, HPA) dan penggunaan resource'],
            ['Grafana', 'Chart 14.7.1 / v13.3.2', 'Visualisasi metrik klaster dan aplikasi KosMate dalam dashboard interaktif'],
            ['GitHub Actions + Self-Hosted Runner', 'Windows X64 Runner', 'Otomatisasi testing, build & push Docker Hub, serta deployment langsung ke klaster lokal'],
            ['Load Generator', 'curlimages/curl:8.12.1', 'Mensimulasikan beban request HTTP berkelanjutan ke backend untuk memicu auto-scaling HPA'],
          ],
          [28, 24, 48]
        ),

        spacer(80),
        h2('4.2 Daftar File Pendukung di dalam Repository'),
        styledTable(
          ['Kategori', 'Path File Pendukung', 'Peran dan Isi File'],
          [
            ['Kubernetes Core', 'k8s/namespace.yaml, k8s/ingress.yaml', 'Definisi namespace `kosmate` dan routing `kosmate-ingress` berbasis Traefik'],
            ['K8s Database', 'k8s/database/database-{deployment,service,pvc,secret}.yaml', 'Konfigurasi PostgreSQL 16, kredensial Secret, Service internal, dan volume persisten'],
            ['K8s Backend & HPA', 'k8s/backend/backend-{deployment,service,hpa}.yaml', 'Deployment backend (2 replika awal), Service port 5000, dan konfigurasi HPA (min 2, max 5, CPU 50%)'],
            ['K8s Frontend', 'k8s/frontend/frontend-{deployment,service}.yaml', 'Deployment frontend Nginx (2 replika) dan Service port 80'],
            ['Load Testing', 'k8s/loadtest/loadtest.yaml, k8s/loadtest/run-loadtest.ps1', 'Manifest `load-generator` dan skrip PowerShell simulasi trafik bertahap (naik → puncak → turun)'],
            ['Monitoring Helm', 'grafana-values.yaml, prometheus-values.yaml', 'Konfigurasi custom resource limit, retensi 3 hari, dan `kube-state-metrics` untuk Helm'],
            ['Dashboard Backup', 'kosmate-grafana-dashboard-backup.json', 'Template JSON dashboard Grafana "KosMate Kubernetes Monitoring" agar mudah di-restore'],
            ['CI/CD Workflows', '.github/workflows/ci.yml, runner-test.yml', 'Pipeline 3-stage (Test → Docker Hub → Deploy K8s) dan workflow uji konektivitas runner'],
            ['Containerization', 'backend/Dockerfile, frontend/Dockerfile, frontend/nginx.conf, database/Dockerfile, database/init.sql', 'Multi-stage Dockerfile untuk masing-masing microservice, reverse proxy Nginx, dan skema awal DB'],
            ['Helper & Docs', 'docker-compose.yml, deploy-local.ps1, start-kosmate-ingress.bat, CHEATSHEET_PERINTAH_KOSMATE.md', 'Skrip otomatisasi Docker Compose lokal, shortcut port-forward Traefik, dan panduan perintah CLI'],
          ],
          [18, 36, 46]
        ),

        // =================================================================
        // BAB 5: IMPLEMENTASI & HASIL PENGUJIAN (MATRIKS PENILAIAN)
        // =================================================================
        new Paragraph({ children: [new PageBreak()] }),
        h1('5. Implementasi Sistem dan Dokumentasi Hasil Pengujian'),
        p(
          'Bagian ini mendokumentasikan secara detail realisasi keempat aspek utama sesuai matriks penilaian UAS: Penggunaan Kubernetes (High Availability & Replikasi), Horizontal Pod Autoscaler (HPA), Monitoring Tool (Prometheus & Grafana), serta CI/CD Pipeline pada Kubernetes.'
        ),

        // 5.1 KUBERNETES
        h2('5.1 Implementasi Kubernetes (High Availability, Replikasi & Isolasi Namespace)'),
        p(
          'Seluruh layanan aplikasi KosMate dijalankan pada klaster Kubernetes v1.36.1 (node `desktop-control-plane` berstatus Ready). Untuk menjamin ketersediaan layanan 24 jam tanpa downtime, komponen stateless (`frontend` dan `backend`) dijalankan dengan replikasi jamak (minimum 2 replika) yang dilengkapi Readiness dan Liveness Probes. Apabila salah satu pod mengalami kegagalan atau terhapus, ReplicaSet Kubernetes secara otomatis melakukan self-healing dengan membuat pod pengganti tanpa memutus layanan ke pengguna. Data PostgreSQL disimpan pada PersistentVolumeClaim (`postgres-pvc`) sehingga tetap aman meskipun pod database di-restart.'
        ),

        ...figure(
          '01-k8s-kosmate-overview.png',
          1024,
          585,
          'Gambar 1: Tampilan Kubernetes Dashboard untuk namespace kosmate — menampilkan Deployment (backend, frontend, postgres, load-generator), status Pod Running, Node Ready, dan ClusterIP Services.'
        ),

        ...figure(
          '02-k8s-namespaces.png',
          1024,
          589,
          'Gambar 2: Pemisahan resource berdasarkan Namespace di klaster Kubernetes v1.36.1 (kosmate, monitoring, traefik, kube-system, dan local-path-storage).'
        ),

        // 5.2 HPA
        h2('5.2 Implementasi Horizontal Pod Autoscaler (HPA) dan Load Testing'),
        p(
          'Untuk menangani lonjakan trafik secara elastis, diimplementasikan HorizontalPodAutoscaler (`backend-hpa`) berbasis `autoscaling/v2` yang memantau rata-rata utilisasi CPU pod backend terhadap target `50%` (dengan rentang `minReplicas: 2` hingga `maxReplicas: 5`). Pengujian dilakukan dengan menjalankan skrip bertahap `k8s/loadtest/run-loadtest.ps1` yang menaikkan jumlah pod `load-generator` dari 1 hingga 3 pod untuk mengirim request berulang ke endpoint `/api/dashboard/stats`.'
        ),
        p(
          'Berdasarkan hasil `kubectl describe hpa backend-hpa -n kosmate` pada Gambar 3, terlihat event `SuccessfulRescale` dari Horizontal Pod Autoscaler yang secara otomatis menaikkan replika deployment `backend` menjadi 4 dan kemudian mencapai batas maksimal 5 replika (`5 current / 5 desired`) saat beban meningkat, dan secara bertahap melakukan scale-down stabil setelah beban kembali normal.'
        ),

        ...figure(
          '05-hpa-describe-terminal.jpg',
          1024,
          500,
          'Gambar 3: Bukti pengujian Horizontal Pod Autoscaler (kubectl describe hpa backend-hpa -n kosmate) — HPA berhasil melakukan scale-up otomatis hingga 5 replika (SuccessfulRescale).'
        ),

        // 5.3 MONITORING
        h2('5.3 Implementasi Monitoring Tool (Prometheus & Grafana)'),
        p(
          'Sistem observabilitas dipasang menggunakan Helm pada namespace `monitoring` yang terdiri atas `prometheus-server`, `prometheus-kube-state-metrics`, `prometheus-prometheus-pushgateway`, dan `grafana`. Prometheus mengambil metrik operasional klaster serta objek Kubernetes di namespace `kosmate`, kemudian divisualisasikan pada custom dashboard Grafana "KosMate Kubernetes Monitoring".'
        ),

        ...figure(
          '03-k8s-monitoring-namespace.png',
          1024,
          538,
          'Gambar 4: Deployment dan Pod stack monitoring (Grafana, Prometheus Server, kube-state-metrics, dan Pushgateway) yang aktif berjalan pada namespace monitoring.'
        ),

        p(
          'Dashboard Grafana menampilkan lima panel utama secara real-time: (1) Backend Monitoring Status, (2) KosMate CPU Usage (%), (3) KosMate Memory Usage (MiB), (4) KosMate Running Pods (8 pod aktif saat HPA mencapai 5 replika backend + 2 frontend + 1 postgres), dan (5) grafik historis Backend HPA Current Replicas yang merekam transisi kenaikan replika dari 2 → 3 → 5. Gambar 5 dan Gambar 6 memperlihatkan perubahan metrik CPU dan memori antara kondisi beban normal (CPU 6.72%, RAM 184 MiB) dan kondisi beban tinggi (CPU 14.8%, RAM 221 MiB).'
        ),

        ...figure(
          '04-grafana-dashboard-normal.png',
          1024,
          536,
          'Gambar 5: Dashboard Grafana "KosMate Kubernetes Monitoring" pada beban normal — CPU 6.72%, Memory 184 MiB, 8 Running Pods, dan histori grafik scaling HPA (2 → 3 → 5 replika).'
        ),

        ...figure(
          '06-grafana-dashboard-load.png',
          1024,
          514,
          'Gambar 6: Dashboard Grafana saat peningkatan beban trafik — CPU Usage meningkat menjadi 14.8% dan Memory Usage meningkat menjadi 221 MiB dengan 8 Running Pods tetap stabil.'
        ),

        // 5.4 CI/CD
        h2('5.4 Implementasi CI/CD Pipeline pada Kubernetes (GitHub Actions)'),
        p(
          'Untuk memastikan setiap perubahan kode sumber dapat diuji, dibangun, dan dirilis ke Kubernetes secara otomatis tanpa intervensi manual yang rawan kesalahan, diimplementasikan pipeline CI/CD pada `.github/workflows/ci.yml` dengan tiga tahapan terintegrasi:'
        ),
        bullet('Berjalan di runner `ubuntu-latest` untuk memvalidasi `docker compose config`, menjalankan automated unit test (`npm test`) pada layanan backend dan frontend, serta memverifikasi production build frontend (`npm run build`).', 'Stage 1 — Run Automated Tests: '),
        bullet('Berjalan setelah seluruh pengujian lulus pada event `push`. Stage ini membangun image multi-stage terbaru untuk `backend`, `frontend`, dan `database`, lalu mengunggahnya ke Docker Hub (`meckagan/*`) dengan tag `latest` dan commit SHA.', 'Stage 2 — Build & Push Images to Docker Hub: '),
        bullet('Berjalan pada Self-Hosted Windows Runner (`[self-hosted, Windows, X64]`) yang terhubung langsung dengan klaster `docker-desktop`. Runner menarik image bertag commit SHA terbaru, mengimpornya ke containerd klaster (`ctr -n k8s.io images import`), memperbarui image deployment menggunakan `kubectl set image`, serta memverifikasi rolling update tanpa downtime melalui `kubectl rollout status`.', 'Stage 3 — Deploy to Kubernetes: '),

        ...figure(
          '07-github-actions-workflows.png',
          1024,
          477,
          'Gambar 7: Daftar riwayat eksekusi GitHub Actions pada repository StillLearning-tech/IyosKosMate (KosMate CI/CD Pipeline & Test Self Hosted Runner) yang seluruhnya berstatus sukses.'
        ),

        ...figure(
          '08-github-actions-pipeline-success.png',
          1024,
          427,
          'Gambar 8: Detail eksekusi KosMate CI/CD Pipeline #25 — seluruh 3 stage (Run Automated Tests, Build & Push Images to Docker Hub, dan Deploy to Kubernetes) berhasil diselesaikan secara otomatis dalam 1 menit 57 detik.'
        ),

        // =================================================================
        // BAB 6: LINK VIDEO PENJELASAN IMPLEMENTASI (POIN 5 & 6 INSTRUKSI)
        // =================================================================
        h1('6. Link Video Penjelasan Implementasi'),
        p(
          'Sesuai ketentuan laporan UAS (poin 5 dan poin 6), seluruh penjelasan dan demonstrasi langsung mengenai implementasi penggunaan Kubernetes, Auto Scaling (Horizontal Pod Autoscaler), CI/CD Pipeline pada Kubernetes, serta Monitoring Tool (Prometheus & Grafana) telah direkam secara menyeluruh dan dapat diakses melalui tautan berikut:'
        ),

        calloutBox(
          'Tautan Video Penjelasan Lengkap (Poin 5 & Poin 6)',
          [
            p(
              '1. Penjelasan Implementasi Penggunaan Kubernetes (Namespace, Deployment, Replikasi, Self-Healing, PVC, dan Traefik Ingress):',
              { bold: true, before: 20, after: 20, size: 21 }
            ),
            hyperlinkParagraph('Link Video : ', VIDEO_URL, 'Video_Dok.mp4 — Klik untuk Menonton di OneDrive Mikroskil'),
            p(
              '2. Penjelasan Implementasi Auto Scaling (HPA & Load Testing), CI/CD pada Kubernetes (GitHub Actions + Self-Hosted Runner), dan Monitoring Tool (Prometheus & Grafana):',
              { bold: true, before: 80, after: 20, size: 21 }
            ),
            hyperlinkParagraph('Link Video : ', VIDEO_URL, 'Video_Dok.mp4 — Klik untuk Menonton di OneDrive Mikroskil'),
            p(
              'Catatan: Kedua bagian materi penjelasan (Poin 5 dan Poin 6) telah disusun secara runtut dan lengkap dalam satu video dokumentasi terpadu (Video_Dok.mp4).',
              { italics: true, color: COLORS.mutedText, before: 40, after: 0, size: 19 }
            ),
          ],
          COLORS.successBg,
          COLORS.successText
        ),

        spacer(100),
        h2('6.1 Ringkasan Materi yang Didemonstrasikan dalam Video'),
        styledTable(
          ['Bagian', 'Topik Demonstrasi dalam Video_Dok.mp4', 'Kesesuaian Matriks Penilaian'],
          [
            ['Bagian 1', 'Pengenalan aplikasi KosMate, arsitektur 3-container microservices, dan akses melalui Traefik Ingress', 'Penggunaan Kubernetes (15%)'],
            ['Bagian 2', 'Demonstrasi status node/pod/service di Kubernetes serta pengujian High Availability & Self-Healing', 'Penggunaan Kubernetes (15%)'],
            ['Bagian 3', 'Konfigurasi HPA backend (min 2, max 5, target CPU 50%), eksekusi load test, dan bukti scale-up otomatis', 'Implementasi HPA Scaling (15%)'],
            ['Bagian 4', 'Alur CI/CD GitHub Actions (Automated Tests → Docker Hub → Self-Hosted Runner deploy ke Kubernetes)', 'Implementasi CI/CD pada K8s (15%)'],
            ['Bagian 5', 'Visualisasi metrik real-time pada Prometheus & Grafana Dashboard (CPU, Memory, Running Pods, HPA)', 'Implementasi Monitoring Tool (15%)'],
          ],
          [14, 56, 30]
        ),

        spacer(120),
        h1('7. Kesimpulan'),
        p(
          'Implementasi deployment aplikasi KosMate berbasis 3-container microservices pada Kubernetes berhasil menjawab seluruh tantangan studi kasus UAS. Layanan aplikasi berjalan secara high-available dengan replikasi dan self-healing otomatis, mampu melakukan penskalaan elastis hingga 5 replika backend melalui Horizontal Pod Autoscaler saat menerima lonjakan trafik, terpantau secara real-time melalui integrasi Prometheus dan Grafana, serta memiliki mekanisme pembaruan otomatis tanpa downtime melalui pipeline CI/CD GitHub Actions dan Self-Hosted Runner.'
        ),
      ],
    },
  ],
});

const buffer = await Packer.toBuffer(doc);
fs.writeFileSync(OUTPUT_DOCX, buffer);
console.log(`SUCCESS: Generated ${OUTPUT_DOCX} (${buffer.length} bytes)`);
