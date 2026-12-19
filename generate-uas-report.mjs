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

const GITHUB_URL = 'https://github.com/StillLearning-tech/IyosKosMate.git';
const VIDEO_1_PLACEHOLDER = '[LINK VIDEO 1 (IMPLEMENTASI KUBERNETES) AKAN DIISI SETELAH REKAMAN]';
const VIDEO_2_PLACEHOLDER = '[LINK VIDEO 2 (HPA, CI/CD & PEMBUATAN MONITORING GRAFANA) AKAN DIISI SETELAH REKAMAN]';

const COLORS = {
  navy: '0F172A',
  teal: '0F766E',
  blue: '1D4ED8',
  darkText: '1E293B',
  bodyText: '334155',
  mutedText: '64748B',
  border: 'CBD5E1',
  lightBg: 'F8FAFC',
  accentBg: 'F0FDFA',
  codeBg: 'F1F5F9',
  warnBg: 'FFFBEB',
  warnBorder: 'D97706',
  warnText: '92400E',
};

function getImageDimensions(buf, ext) {
  if (ext === 'png') {
    return {
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    };
  }
  let offset = 2;
  while (offset < buf.length) {
    if (buf[offset] !== 0xff) break;
    const marker = buf[offset + 1];
    if (marker === 0xc0 || marker === 0xc2) {
      return {
        height: buf.readUInt16BE(offset + 5),
        width: buf.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + buf.readUInt16BE(offset + 2);
  }
  return { width: 1200, height: 675 };
}

function h1(text) {
  return new Paragraph({
    children: [
      new TextRun({
        text,
        bold: true,
        size: 29,
        font: 'Calibri',
        color: COLORS.navy,
      }),
    ],
    heading: HeadingLevel.HEADING_1,
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 12, color: COLORS.teal, space: 4 },
    },
    spacing: { before: 300, after: 140 },
    keepNext: true,
  });
}

function h2(text) {
  return new Paragraph({
    children: [
      new TextRun({
        text,
        bold: true,
        size: 24,
        font: 'Calibri',
        color: COLORS.teal,
      }),
    ],
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 220, after: 95 },
    keepNext: true,
  });
}

function h3(text) {
  return new Paragraph({
    children: [
      new TextRun({
        text,
        bold: true,
        size: 22,
        font: 'Calibri',
        color: COLORS.navy,
      }),
    ],
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 160, after: 65 },
    keepNext: true,
  });
}

function p(text, options = {}) {
  return new Paragraph({
    children: [
      new TextRun({
        text,
        size: options.size || 21.5,
        font: 'Calibri',
        bold: options.bold || false,
        italics: options.italics || false,
        color: options.color || COLORS.bodyText,
      }),
    ],
    spacing: { before: options.before ?? 40, after: options.after ?? 95, line: 272 },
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
              size: 21.5,
              font: 'Calibri',
              color: COLORS.darkText,
            }),
          ]
        : []),
      new TextRun({
        text,
        size: 21.5,
        font: 'Calibri',
        color: COLORS.bodyText,
      }),
    ],
    spacing: { before: 28, after: 55, line: 262 },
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
              size: 21.5,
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
    spacing: { before: 35, after: 65, line: 260 },
  });
}

function calloutBox(title, bodyParagraphs, fill = COLORS.accentBg, borderColor = COLORS.teal) {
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
            margins: { top: 130, bottom: 130, left: 190, right: 170 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: title,
                    bold: true,
                    size: 22.5,
                    font: 'Calibri',
                    color: COLORS.navy,
                  }),
                ],
                spacing: { before: 0, after: 75 },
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
              left: { style: BorderStyle.SINGLE, size: 14, color: COLORS.teal },
              right: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
            },
            margins: { top: 85, bottom: 85, left: 145, right: 125 },
            children: lines.map(
              (line) =>
                new Paragraph({
                  children: [
                    new TextRun({
                      text: line,
                      size: 17.5,
                      font: 'Consolas',
                      color: COLORS.darkText,
                    }),
                  ],
                  spacing: { before: 12, after: 12 },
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
        margins: { top: 90, bottom: 90, left: 110, right: 110 },
        children: [
          new Paragraph({
            children: [
              new TextRun({
                text: headerText,
                bold: true,
                size: 19.5,
                font: 'Calibri',
                color: 'FFFFFF',
              }),
            ],
            spacing: { before: 14, after: 14 },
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
            margins: { top: 70, bottom: 70, left: 110, right: 110 },
            children: String(cellText)
              .split('\n')
              .map(
                (lineText) =>
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: lineText,
                        bold: cIdx === 0,
                        size: 19,
                        font: 'Calibri',
                        color: cIdx === 0 ? COLORS.darkText : COLORS.bodyText,
                      }),
                    ],
                    spacing: { before: 12, after: 12, line: 236 },
                  })
              ),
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

function figure(filename, captionText, targetWidth = 555) {
  const filePath = path.join(ASSETS_DIR, filename);
  const imgData = fs.readFileSync(filePath);
  const ext = path.extname(filename).toLowerCase().replace('.', '');
  const imgType = ext === 'jpeg' ? 'jpg' : ext;
  const dims = getImageDimensions(imgData, imgType);
  const targetHeight = Math.round((dims.height / dims.width) * targetWidth);

  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 130, after: 50 },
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
      spacing: { before: 14, after: 155 },
      children: [
        new TextRun({
          text: captionText,
          italics: true,
          size: 18.5,
          font: 'Calibri',
          color: COLORS.mutedText,
        }),
      ],
    }),
  ];
}

function spacer(before = 70) {
  return new Paragraph({ text: '', spacing: { before, after: 0 } });
}

// =========================================================================
// BUILD COMPLETE REVISED UAS REPORT DOCUMENT
// =========================================================================
const doc = new Document({
  creator: 'Kelompok KosMate (Josua Hutabarat, Franklin Bintang, Cindy Nathania)',
  title: 'Laporan Project Final UAS - KosMate Kubernetes Deployment (Revisi Evaluasi)',
  description:
    'Laporan Project Final UAS Pengembangan dan Operasi: Penjabaran Multi-Container, Perbedaan UTS vs UAS, Peta Container vs Alur Proses, HPA, CI/CD Lokal, dan Tutorial Pembuatan Monitoring Prometheus-Grafana.',
  styles: {
    default: {
      document: {
        run: {
          font: 'Calibri',
          size: 21.5,
          color: COLORS.bodyText,
        },
      },
    },
  },
  sections: [
    // =====================================================================
    // SECTION 1: COVER PAGE
    // =====================================================================
    {
      properties: {
        page: {
          margin: { top: 1100, bottom: 1100, left: 1150, right: 1150 },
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
                    bottom: { style: BorderStyle.SINGLE, size: 24, color: COLORS.teal },
                    left: { style: BorderStyle.NONE },
                    right: { style: BorderStyle.NONE },
                  },
                  margins: { top: 250, bottom: 250, left: 250, right: 250 },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { before: 0, after: 75 },
                      children: [
                        new TextRun({
                          text: 'LAPORAN PROJECT FINAL — UJIAN AKHIR SEMESTER (UAS)',
                          bold: true,
                          size: 24,
                          font: 'Calibri',
                          color: '5EEAD4',
                        }),
                      ],
                    }),
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { before: 30, after: 95 },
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
                      spacing: { before: 0, after: 30 },
                      children: [
                        new TextRun({
                          text: 'Orkestrasi Multi-Container Microservices pada Kubernetes (StatefulSet & CoreDNS Pod DNS) dengan High Availability 24/7, Horizontal Pod Autoscaler, CI/CD Lokal, dan Observabilitas Prometheus–Grafana',
                          size: 22,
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

        spacer(250),

        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 50, after: 45 },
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
          spacing: { before: 0, after: 210 },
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
          spacing: { before: 50, after: 100 },
          children: [
            new TextRun({
              text: 'DISUSUN OLEH KELOMPOK:',
              bold: true,
              size: 22,
              font: 'Calibri',
              color: COLORS.teal,
            }),
          ],
        }),

        styledTable(
          ['No.', 'Nama Anggota Kelompok', 'NIM', 'Peran Utama'],
          [
            ['1', 'Josua Hutabarat (Perwakilan)', '231111804', 'Arsitektur Kubernetes StatefulSet/CoreDNS, CI/CD Pipeline & Self-Hosted Runner'],
            ['2', 'Franklin Bintang', '231111622', 'Containerization Microservices, Traefik Ingress & Pengujian Beban HPA'],
            ['3', 'Cindy Nathania', '231111567', 'Implementasi Monitoring Prometheus–Grafana (6-Panel Dashboard) & Dokumentasi'],
          ],
          [8, 33, 17, 42]
        ),

        spacer(220),

        calloutBox(
          'Tautan Utama Project Final UAS',
          [
            hyperlinkParagraph('Repository GitHub : ', GITHUB_URL, GITHUB_URL),
            p(`Video 1 (K8s)     : ${VIDEO_1_PLACEHOLDER}`, {
              bold: true,
              color: COLORS.warnText,
              before: 25,
              after: 15,
              size: 20,
              alignment: AlignmentType.LEFT,
            }),
            p(`Video 2 (HPA/CICD/Monitoring) : ${VIDEO_2_PLACEHOLDER}`, {
              bold: true,
              color: COLORS.warnText,
              before: 10,
              after: 0,
              size: 20,
              alignment: AlignmentType.LEFT,
            }),
          ],
          COLORS.accentBg,
          COLORS.teal
        ),

        spacer(280),

        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 80, after: 35 },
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
          spacing: { before: 0, after: 35 },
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
              text: 'Desember 2026',
              size: 22,
              font: 'Calibri',
              color: COLORS.mutedText,
            }),
          ],
        }),
      ],
    },

    // =====================================================================
    // SECTION 2: MAIN REPORT BODY
    // =====================================================================
    {
      properties: {
        page: {
          margin: { top: 1020, bottom: 1020, left: 1080, right: 1080 },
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
                  text: 'Laporan Project Final UAS — KosMate (Multi-Container Kubernetes, HPA, CI/CD & Monitoring)',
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
        // BAB 1: INFORMASI NAMA APLIKASI & ANGGOTA KELOMPOK (POIN 1)
        // =================================================================
        h1('1. Informasi Nama Aplikasi dan Anggota Kelompok'),
        p(
          'Project Final Ujian Akhir Semester (UAS) mata kuliah Pengembangan dan Operasi ini menyelesaikan permasalahan deployment aplikasi modern multi-container menggunakan platform orkestrasi Kubernetes. Studi kasus yang diangkat adalah sistem manajemen operasional rumah kos bernama KosMate, dengan empat sasaran rekayasa utama: (1) layanan wajib dapat diakses selama 24 jam tanpa gangguan melalui replikasi multi-pod, pengalamatan Pod berbasis DNS, dan self-healing otomatis; (2) kapasitas layanan dapat bertambah maupun berkurang secara otomatis melalui Horizontal Pod Autoscaler (HPA); (3) perangkat lunak dapat diperbarui tanpa downtime melalui pipeline CI/CD dengan alur Developer → Kubernetes → Docker/Containerd Runtime; serta (4) seluruh metrik aplikasi dan klaster dapat dimonitor secara real-time melalui Prometheus dan dashboard grafik Grafana.'
        ),

        h2('1.1 Identitas Sistem Project Final UAS'),
        styledTable(
          ['Parameter Sistem', 'Spesifikasi Teknis Proyek UAS'],
          [
            ['Nama Aplikasi', 'KosMate — Modern Boarding House Management System (v2.0 Cloud-Native)'],
            ['Jumlah Container Ekosistem', '9 Jenis Container Terorkestrasi (3 Container Inti Aplikasi + 6 Container Ekosistem K8s)'],
            ['Platform Orkestrasi', 'Kubernetes v1.36.1 (Node: desktop-control-plane, Runtime: containerd v2.3.1)'],
            ['Workload & Identitas DNS', 'StatefulSet + Headless Service (CoreDNS Pod FQDN: *.kosmate.svc.cluster.local)'],
            ['Ingress Gateway', 'Traefik v3.8.0 Ingress Controller (Namespace: traefik)'],
            ['Auto Scaling', 'HorizontalPodAutoscaler v2 pada StatefulSet/backend (Min 2, Max 5 Pod, Target CPU 50%)'],
            ['Alur CI/CD Kubernetes', 'Developer → GitHub Actions → Kubernetes API → Local Docker/Containerd Runtime (Tanpa Docker Hub)'],
            ['Monitoring & Visualisasi', 'Prometheus v3.16.0 (/metrics Scraper + kube-state-metrics) & Grafana v13.3.2 (6-Panel Dashboard)'],
            ['Sumber Kode Resmi', GITHUB_URL],
          ],
          [28, 72]
        ),

        spacer(60),
        h2('1.2 Daftar Anggota Kelompok'),
        styledTable(
          ['No.', 'Nama Lengkap', 'NIM', 'Pembagian Tugas & Kontribusi Teknis'],
          [
            ['1', 'Josua Hutabarat', '231111804', 'Perwakilan kelompok; perancangan StatefulSet & CoreDNS Pod DNS di Kubernetes; integrasi CI/CD GitHub Actions & Self-Hosted Runner'],
            ['2', 'Franklin Bintang', '231111622', 'Pembuatan Dockerfile multi-stage 3 container inti; konfigurasi Traefik Ingress; implementasi HPA & pengujian beban (Load Testing)'],
            ['3', 'Cindy Nathania', '231111567', 'Instrumentasi endpoint /metrics Prometheus; koneksi Data Source & pembuatan 6 panel grafik PromQL di Grafana; penyusunan laporan'],
          ],
          [7, 24, 15, 54]
        ),

        // =================================================================
        // BAB 2: DESKRIPSI APLIKASI, PENJABARAN CONTAINER, & PERBEDAAN UTS VS UAS (POIN 2 + FEEDBACK DOSEN #1)
        // =================================================================
        h1('2. Deskripsi Aplikasi, Penjabaran Container, dan Perbedaan UTS vs UAS'),

        h2('2.1 Deskripsi Singkat Aplikasi dan Fungsionalitas'),
        p(
          'KosMate adalah aplikasi web manajemen operasional kos-kosan yang memisahkan tanggung jawab antarmuka pengguna, logika bisnis, dan penyimpanan data ke dalam layanan mikro (microservices) independen. Pengelola kos dapat memantau tingkat hunian, mengelola kamar, mencatat penghuni baru, memproses pembayaran sewa bulanan (termasuk ekspor laporan CSV), serta memantau penyelesaian keluhan kerusakan fasilitas secara terpusat.'
        ),

        ...figure(
          'ss-01-web-dashboard.png',
          'Gambar 2.1: Antarmuka Dashboard Utama Web KosMate yang diakses melalui Traefik Ingress Kubernetes (http://localhost:8081).'
        ),

        ...figure(
          'ss-02-web-pembayaran.png',
          'Gambar 2.2: Antarmuka Modul Transaksi Pembayaran Sewa Kos lengkap dengan fitur pelunasan cepat dan Export CSV.'
        ),

        h2('2.2 Tata Cara Penggunaan dan Pengoperasian pada Kubernetes (Khusus Proyek UAS)'),
        p(
          'Seluruh pengoperasian pada Proyek Final UAS ini sepenuhnya menggunakan klaster Kubernetes (tidak lagi dijalankan dengan Docker Compose seperti pada proyek UTS). Urutan tata cara pengoperasian aplikasi adalah sebagai berikut:'
        ),
        codeBlock([
          '# 1. Menjalankan deployment penuh (Alur: Developer -> Kubernetes -> Local Docker/Containerd)',
          '.\\deploy-k8s.ps1',
          '',
          '# 2. Memeriksa kesiapan seluruh StatefulSet, Pod beridentitas DNS, Service, HPA, dan Ingress',
          'kubectl get statefulsets,pods,svc,hpa,ingress -n kosmate -o wide',
          '',
          '# 3. Membuka akses layanan web pengguna melalui Traefik Ingress (:8081 -> :80)',
          '.\\start-kosmate-ingress.bat',
          '',
          '# 4. Membuka akses dashboard monitoring Grafana (:3000 -> :80)',
          'kubectl port-forward service/grafana 3000:80 -n monitoring',
        ]),
        spacer(45),
        bullet('Akses http://localhost:8081 di browser untuk mengoperasikan kelima menu aplikasi (Dashboard, Kamar, Penghuni, Pembayaran, dan Perbaikan).', 'Akses Aplikasi Pengguna: '),
        bullet('Akses http://localhost:8081/health, http://localhost:8081/ready, dan http://localhost:8081/metrics untuk memverifikasi kesehatan container, koneksi DNS PostgreSQL, dan metrik Prometheus.', 'Verifikasi Kesehatan & Metrik: '),
        bullet('Akses http://localhost:3000 untuk memantau keenam panel grafik real-time KosMate pada Grafana.', 'Akses Monitoring: '),

        // FEEDBACK DOSEN #1A: PENJABARAN LENGKAP CONTAINER APA SAJA YANG DIGUNAKAN
        h2('2.3 Penjabaran Lengkap Seluruh Container yang Digunakan pada Proyek UAS'),
        p(
          'Sebelum masuk ke arsitektur orkestrasi Kubernetes, penting untuk menjabarkan secara rinci seluruh container yang membentuk ekosistem proyek UAS ini. Berbeda dengan aplikasi sederhana, ekosistem produksi pada klaster Kubernetes KosMate melibatkan 9 jenis container yang terbagi menjadi 3 Container Inti Aplikasi dan 6 Container Infrastruktur Pendukung:'
        ),

        h3('A. Tiga Container Inti Aplikasi KosMate (Namespace: kosmate)'),
        styledTable(
          ['No.', 'Nama Container & Image', 'Port', 'Penjabaran Peran, Proses di Dalamnya, dan Interaksi'],
          [
            [
              '1',
              'Container Frontend\nkosmate-frontend:<sha>\n(Base: node:20-alpine → nginx:alpine)',
              '80/TCP',
              'Dibangun dengan multi-stage Dockerfile: tahap pertama mengompilasi kode React 18 + Vite + Tailwind CSS menjadi aset statis, dan tahap kedua menjalankannya di atas web server ringan Nginx Alpine. Container ini juga berfungsi sebagai reverse proxy internal yang meneruskan request /api/*, /health, /ready, dan /metrics ke FQDN CoreDNS backend.kosmate.svc.cluster.local:5000. Dijalankan sebanyak 2 replika Pod (frontend-0 & frontend-1).',
            ],
            [
              '2',
              'Container Backend API\nkosmate-backend:<sha>\n(Base: node:20-alpine)',
              '5000/TCP',
              'Menjalankan server REST API berbasis Node.js 20 Express (ES Modules) dengan user non-root demi keamanan. Menangani seluruh logika CRUD kos, menyediakan endpoint Liveness Probe (/health) dan Readiness Probe (/ready), serta mengekspor metrik aplikasi berformat Prometheus (/metrics) lengkap dengan label pod_dns. Terhubung ke database melalui pool koneksi TCP ke Pod DNS postgres-0. Dijalankan secara elastis 2 hingga 5 replika oleh HPA.',
            ],
            [
              '3',
              'Container Database\npostgres:16-alpine\n(Official Alpine Image)',
              '5432/TCP',
              'Menjalankan mesin basis data relasional PostgreSQL 16. Saat pertama kali diinisialisasi, container mengeksekusi skrip skema tabel & data awal dari ConfigMap postgres-init-sql (/docker-entrypoint-initdb.d/init.sql), serta menyimpan seluruh berkas transaksi secara permanen pada volume PersistentVolumeClaim postgres-pvc (2Gi) sehingga data tetap utuh meskipun container dibuat ulang.',
            ],
          ],
          [6, 25, 11, 58]
        ),

        spacer(60),
        h3('B. Enam Container Ekosistem Pendukung, Pengujian, & Monitoring Klaster UAS'),
        styledTable(
          ['No.', 'Nama Container & Image', 'Namespace', 'Penjabaran Fungsi dalam Orkestrasi Kubernetes UAS'],
          [
            [
              '4',
              'Container Load Generator\ncurlimages/curl:8.12.1',
              'kosmate',
              'Container penguji beban (on-demand 0–4 replika) yang menembakkan request HTTP berulang ke endpoint statistik backend untuk mensimulasikan lonjakan pengunjung dan memicu HPA.',
            ],
            [
              '5',
              'Container Traefik Ingress\ntraefik:v3.8.0',
              'traefik',
              'Container Ingress Controller L7 yang menjadi pintu masuk tunggal trafik HTTP dari luar klaster dan meneruskannya ke Service frontend berdasarkan aturan kosmate-ingress.',
            ],
            [
              '6',
              'Container Metrics Server & CoreDNS\nmetrics-server / coredns',
              'kube-system',
              'CoreDNS melayani resolusi nama DNS seluruh Pod & Service (*.kosmate.svc.cluster.local), sedangkan Metrics Server mengumpulkan pemakaian CPU/RAM tiap container untuk perhitungan HPA.',
            ],
            [
              '7',
              'Container Prometheus Server\nprometheus:v3.16.0 (+ reloader)',
              'monitoring',
              'Menarik (scrape) dan menyimpan data time-series metrik dari endpoint /metrics setiap Pod DNS backend, cAdvisor container, serta kube-state-metrics dengan retensi 3 hari.',
            ],
            [
              '8',
              'Container Kube-State-Metrics\nkube-state-metrics',
              'monitoring',
              'Mendengarkan Kubernetes API Server dan menerjemahkan kondisi objek klaster (jumlah replika StatefulSet, target & current replicas HPA, status fase Pod) menjadi metrik Prometheus.',
            ],
            [
              '9',
              'Container Grafana\ngrafana:13.3.2',
              'monitoring',
              'Menyajikan antarmuka web visualisasi monitoring yang terhubung ke Data Source Prometheus untuk merender 6 panel grafik kesehatan dan performa KosMate secara real-time.',
            ],
          ],
          [6, 26, 15, 53]
        ),

        // FEEDBACK DOSEN #1B: BEDAKAN ANTARA TUGAS UTS DAN UAS
        h2('2.4 Perbedaan Mendasar Ruang Lingkup: Tugas UTS vs Tugas Final UAS'),
        p(
          'Untuk menghindari kerancuan arsitektur, tabel berikut menjabarkan secara tegas batas perbedaan dan lompatan rekayasa dari implementasi pada Tugas Tengah Semester (UTS) menuju implementasi Cloud-Native pada Tugas Akhir Semester (UAS):'
        ),
        styledTable(
          ['Aspek Pembanding', 'Implementasi Tugas UTS (Sebelumnya)', 'Implementasi Tugas Final UAS (Saat Ini)'],
          [
            ['Platform Orkestrasi', 'Docker Compose pada satu host lokal (docker-compose.yml)', 'Klaster Kubernetes v1.36.1 multi-namespace (kosmate, traefik, monitoring)'],
            ['Cakupan Container', 'Hanya 3 container aplikasi (db, backend, frontend) tanpa container ekosistem', '9 jenis container terintegrasi (3 container inti + Ingress, LoadTest, Metrics, Prometheus, KSM, Grafana)'],
            ['Ketersediaan Layanan (24/7 HA)', 'Single-instance (1 container per layanan); jika container mati atau di-update terjadi downtime', 'Multi-replika aktif (2 Frontend, 2–5 Backend) + StatefulSet Self-Healing & Zero-Downtime Rolling Update'],
            ['Penamaan & Jaringan Internal', 'Docker bridge network (kosmate-net) dengan nama pendek statis', 'CoreDNS Kubernetes dengan Headless Service sehingga setiap Pod memiliki identitas FQDN DNS sendiri'],
            ['Penskalaan Kapasitas (Scaling)', 'Statis / manual; tidak mampu menambah kapasitas otomatis saat ramai', 'Otomatis & elastis dengan Horizontal Pod Autoscaler (HPA v2) berdasarkan ambang utilisasi CPU 50%'],
            ['Alur Distribusi Image & CI/CD', 'Developer → Build & Push ke Docker Hub publik (meckagan/*) → Pull manual', 'Developer → Kubernetes API → Build & Register langsung ke Local Docker / Containerd Node (Tanpa Docker Hub)'],
            ['Gerbang Trafik Masuk', 'Ekspos port container langsung ke host (:8080 dan :5000)', ' Terpusat melalui Traefik Ingress Controller (kosmate-ingress) layaknya arsitektur cloud produksi'],
            ['Sistem Monitoring', 'Tidak ada tool monitoring; hanya pengecekan manual docker ps / logs', 'Observabilitas penuh 24/7 dengan Prometheus Scraper (/metrics) dan 6-Panel Dashboard Grafik Grafana'],
          ],
          [22, 37, 41]
        ),

        // =================================================================
        // BAB 3: KAJIAN ARSITEKTUR — PEMISAHAN PETA CONTAINER VS ALUR PROSES (POIN 3 + FEEDBACK DOSEN #1C)
        // =================================================================
        new Paragraph({ children: [new PageBreak()] }),
        h1('3. Informasi Detail Aplikasi, Peta Container vs Alur Proses, dan Sumber Kode'),

        h2('3.1 Referensi Sumber Kode Aplikasi'),
        calloutBox(
          'Repositori Kode Sumber & Manajemen Artefak Image Klaster',
          [
            hyperlinkParagraph('GitHub Repository : ', GITHUB_URL, GITHUB_URL),
            p(
              'Penandaan Image Klaster: Sesuai arahan kelas untuk proyek UAS, proyek ini tidak lagi memakai registry publik Docker Hub (meckagan/*). Setiap rilis kode dikemas menjadi image lokal bertag 7-digit Commit SHA (kosmate-backend:<sha> dan kosmate-frontend:<sha>) yang diimpor langsung ke penyimpanan containerd (namespace k8s.io) pada node Kubernetes.',
              { before: 15, after: 0, size: 20, alignment: AlignmentType.LEFT }
            ),
          ]
        ),

        // FEEDBACK DOSEN #1C: GAMBAR 3.1 MEWAKILI CONTAINER ATAU PROSES? PISAHKAN SECARA TEGAS!
        h2('3.2 Peta Topologi Container di Dalam Pod & Namespace (Representasi Fisik Container)'),
        p(
          'Berdasarkan kajian arsitektur sistem terdistribusi, representasi struktur fisik container yang menempati klaster harus dipisahkan secara tegas dari representasi alur proses (workflow). Gambar 3.1 di bawah ini secara khusus merepresentasikan PETA CONTAINER AKTUAL (bukan alur proses), yang memperlihatkan bagaimana kesembilan container beserta Base Image dan Port-nya dibungkus di dalam objek Pod beridentitas DNS pada masing-masing Namespace di atas runtime containerd Node Kubernetes:'
        ),

        ...figure(
          'diagram-01a-peta-container-k8s.png',
          'Gambar 3.1: Peta Topologi Fisik Container di Dalam Pod & Namespace Kubernetes — membedakan secara tegas batas Namespace, pembungkus Pod DNS, dan Container aktual yang dieksekusi containerd.',
          560
        ),

        h2('3.3 Diagram Alur Proses Sistem (Control Flow, Request Flow, & Monitoring Loop)'),
        p(
          'Berbeda dari Gambar 3.1 yang memetakan penempatan container, Gambar 3.2 di bawah ini secara khusus merepresentasikan ALUR PROSES (Process Flow) yang terjadi di dalam sistem sesuai arahan di kelas, yang terbagi menjadi tiga proses terpisah:'
        ),
        bullet('Developer (atau pipeline CI) berinteraksi langsung dengan Kubernetes API Server melalui deklarasi manifest/perintah kubectl; selanjutnya komponen internal Kubernetes (Controller, Scheduler, dan Kubelet) yang berinteraksi dengan engine Docker/containerd lokal untuk menyiapkan image, menghidupkan container di dalam Pod, dan mendaftarkan identitasnya ke CoreDNS (bukan alur Developer → Docker Hub → Kubernetes).', '1. Alur Proses Kontrol & Deployment (Developer → Kubernetes → Docker Runtime): '),
        bullet('Permintaan HTTP pengguna masuk melalui Traefik Ingress → diteruskan ke container Nginx pada Pod frontend-0/1 → di-proxy melalui resolusi CoreDNS ke Service backend → dibagi merata ke container Express pada Pod DNS backend-0..4 → mengeksekusi query TCP ke Pod DNS postgres-0 yang menulis data ke PVC.', '2. Alur Proses Trafik Permintaan Pengguna (Runtime Data Flow): '),
        bullet('Container backend mengekspor metrik /metrics dan cAdvisor membaca utilisasi CPU/RAM → dievaluasi setiap 15 detik oleh Metrics Server & HPA untuk keputusan auto-scaling, sekaligus di-scrape oleh Prometheus untuk divisualisasikan menjadi grafik real-time oleh Grafana.', '3. Alur Proses Umpan Balik Observabilitas & Auto-Scaling: '),

        ...figure(
          'diagram-01b-alur-proses-sistem.png',
          'Gambar 3.2: Diagram Alur Proses Sistem — memisahkan Proses Kontrol Deployment (Developer → Kubernetes → Docker Runtime), Proses Trafik Pengguna, dan Proses Umpan Balik Monitoring/HPA.',
          560
        ),

        h2('3.4 Spesifikasi Resource, Probes, Pengalamatan DNS, & Endpoint REST API'),
        styledTable(
          ['StatefulSet', 'Format Pod DNS Individual (CoreDNS)', 'Request & Limit Resource', 'Mekanisme Health Probes'],
          [
            [
              'frontend\n(2 Replika)',
              'frontend-0.frontend-headless.kosmate.svc.cluster.local\nfrontend-1.frontend-headless.kosmate.svc.cluster.local',
              'Request: 50m CPU, 64Mi RAM\nLimit: 250m CPU, 256Mi RAM',
              'Readiness: HTTP GET / (:80)\nLiveness: HTTP GET / (:80)',
            ],
            [
              'backend\n(HPA 2–5 Pod)',
              'backend-{0..4}.backend-headless.kosmate.svc.cluster.local\n(Service LB: backend.kosmate.svc.cluster.local)',
              'Request: 100m CPU, 128Mi RAM\nLimit: 500m CPU, 512Mi RAM',
              'Readiness: HTTP GET /ready (:5000)\nLiveness: HTTP GET /health (:5000)\nScrape: HTTP GET /metrics (:5000)',
            ],
            [
              'postgres\n(1 Replika + PVC)',
              'postgres-0.postgres-headless.kosmate.svc.cluster.local\n(Service: postgres-service.kosmate.svc.cluster.local)',
              'Request: 100m CPU, 128Mi RAM\nLimit: 500m CPU, 512Mi RAM',
              'Readiness & Liveness:\nexec pg_isready -U kosmate -d kosmate_db',
            ],
          ],
          [16, 38, 22, 24]
        ),

        spacer(55),
        styledTable(
          ['Method', 'Endpoint Backend', 'Fungsi & Keluaran'],
          [
            ['GET', '/health & /ready', 'Melaporkan status kesehatan proses Node.js, identitas nama Pod, alamat Pod DNS aktif, dan status koneksi ke Pod DNS PostgreSQL'],
            ['GET', '/metrics', 'Mengekspor metrik format teks Prometheus: kosmate_up, kosmate_db_connected, kosmate_http_requests_total, uptime, & heap memory'],
            ['GET', '/api/dashboard/stats', 'Mengembalikan agregasi statistik kapasitas kamar, penghuni aktif, total pendapatan, dan daftar transaksi/keluhan terbaru'],
            ['CRUD', '/api/kamar & /api/penghuni', 'Operasi tambah, baca, ubah, hapus kamar kos dan penghuni beserta otomatisasi perubahan status keterisian kamar'],
            ['CRUD', '/api/pembayaran & /api/maintenance', 'Operasi pencatatan tagihan sewa bulanan, pelunasan, serta manajemen prioritas dan progres tiket perbaikan fasilitas'],
          ],
          [12, 28, 60]
        ),

        h2('3.5 Sumber Referensi Teknis'),
        bullet('Kubernetes Official Documentation — StatefulSets, Headless Services, DNS for Services and Pods, & HorizontalPodAutoscaler (https://kubernetes.io/docs/).', 'Kubernetes: '),
        bullet('Traefik Proxy Documentation — Kubernetes Ingress Controller & Routing Configuration (https://doc.traefik.io/traefik/).', 'Traefik: '),
        bullet('Prometheus & Grafana Documentation — Querying Prometheus (PromQL), Exposition Formats, & Dashboard Authoring (https://prometheus.io/docs/, https://grafana.com/docs/).', 'Prometheus & Grafana: '),
        bullet('GitHub Actions Documentation — Hosting Your Own Runners & Workflow Syntax (https://docs.github.com/en/actions).', 'GitHub Actions: '),

        // =================================================================
        // BAB 4: INFORMASI FILE PENDUKUNG & APLIKASI TAMBAHAN (POIN 4)
        // =================================================================
        h1('4. Informasi File Pendukung dan Aplikasi Tambahan'),

        h2('4.1 Aplikasi Tambahan dan Perangkat Lunak Pendukung'),
        styledTable(
          ['Aplikasi Tambahan', 'Versi', 'Fungsi Spesifik dalam Proyek UAS'],
          [
            ['Docker Desktop (K8s Cluster)', 'K8s v1.36.1 / containerd v2.3.1', 'Menyediakan lingkungan node klaster Kubernetes lokal (`desktop-control-plane`) dan runtime pembangun image'],
            ['kubectl & Helm v3', 'CLI v1.36 & Helm v3', 'Alat baris perintah untuk menerapkan manifest deklaratif K8s serta mengelola paket chart Traefik, Prometheus, & Grafana'],
            ['Traefik Ingress Controller', 'Chart 43.0.0 (v3.8.0)', 'Mengelola objek Ingress untuk merutekan trafik HTTP pengguna menuju layanan frontend di klaster'],
            ['Prometheus & kube-state-metrics', 'Chart 31.0.2 (v3.16.0)', 'Mengumpulkan metrik performa aplikasi (`/metrics`) dan status replika objek Kubernetes secara periodik'],
            ['Grafana Enterprise/OSS', 'Chart 14.7.1 (v13.3.2)', 'Platform pembuatan dashboard interaktif dan grafik visualisasi PromQL berbasis waktu nyata'],
            ['GitHub Self-Hosted Runner', 'Windows X64 Agent v2', 'Agen eksekutor CI/CD pada mesin host yang menjembatani event push GitHub langsung ke API Kubernetes lokal'],
          ],
          [28, 22, 50]
        ),

        spacer(60),
        h2('4.2 Daftar Lengkap File Pendukung Proyek'),
        styledTable(
          ['Kelompok File', 'Lokasi File dalam Repository', 'Deskripsi Peran File Pendukung'],
          [
            ['Manifest Inti & Ingress', 'k8s/namespace.yaml, k8s/ingress.yaml', 'Deklarasi namespace `kosmate` dan konfigurasi aturan routing HTTP `kosmate-ingress` pada kelas `traefik`'],
            ['Manifest Database', 'k8s/database/database-{deployment,service,pvc,secret,init-configmap}.yaml', 'Deklarasi StatefulSet `postgres`, Headless Service `postgres-headless`, PVC 2Gi, Secret, dan ConfigMap SQL awal'],
            ['Manifest Backend & HPA', 'k8s/backend/backend-{deployment,service,hpa}.yaml', 'Deklarasi StatefulSet `backend` dengan anotasi scrape Prometheus, Headless Service DNS, dan HPA v2 (2–5 Pod)'],
            ['Manifest Frontend', 'k8s/frontend/frontend-{deployment,service}.yaml, frontend/nginx.conf', 'Deklarasi StatefulSet `frontend`, Headless Service DNS, dan template konfigurasi Nginx reverse proxy CoreDNS'],
            ['Pengujian Beban HPA', 'k8s/loadtest/loadtest.yaml, k8s/loadtest/run-loadtest.ps1', 'Manifest `load-generator` dengan sinyal graceful exit dan skrip PowerShell penguji 7 fase gelombang trafik'],
            ['Definisi Image Container', 'backend/Dockerfile, frontend/Dockerfile, database/Dockerfile, database/init.sql', 'Spesifikasi multi-stage build untuk membangun image aplikasi yang ramping, aman, dan siap produksi'],
            ['Workflow CI/CD', '.github/workflows/ci.yml, .github/workflows/runner-test.yml', 'Definisi pipeline otomatis 2 tahap (Automated Test → Deploy via Kubernetes & Local Docker Runtime)'],
            ['Konfigurasi Monitoring', 'grafana-values.yaml, prometheus-values.yaml, kosmate-grafana-dashboard-backup.json', 'Parameter kustomisasi resource/retensi Helm serta berkas JSON definisi 6-Panel Dashboard Grafana KosMate'],
            ['Skrip Otomatisasi & Operasi', 'deploy-k8s.ps1, setup-runner-autostart.ps1, start-kosmate-runner.bat, start-kosmate-ingress.bat, CHEATSHEET_PERINTAH_KOSMATE.md', 'Skrip otomatisasi build-import-apply lokal, aktivasi auto-start runner saat boot Windows, dan buku saku perintah CLI'],
          ],
          [20, 35, 45]
        ),

        // =================================================================
        // BAB 5: IMPLEMENTASI TEKNIS & PEMBUATAN MONITORING (MATRIKS PENILAIAN + FEEDBACK DOSEN #2)
        // =================================================================
        new Paragraph({ children: [new PageBreak()] }),
        h1('5. Implementasi Sistem, Proses Pembuatan Monitoring, dan Bukti Pengujian'),

        // 5.1 KUBERNETES, SELF-HEALING & POD DNS (15 POIN - VIDEO 1)
        h2('5.1 Penggunaan Kubernetes: StatefulSet, Pod DNS, dan Self-Healing 24/7 (Bobot 15%)'),
        p(
          'Implementasi pada klaster Kubernetes dirancang agar tidak memiliki titik kegagalan tunggal (no single point of failure) pada lapisan aplikasi. Dengan menggunakan objek `StatefulSet` dan `Headless Service`, setiap Pod mendapatkan identitas nama dan alamat DNS tetap di CoreDNS, sementara ketersediaan 24 jam dijaga oleh kombinasi replikasi multi-pod, Liveness/Readiness Probes, dan mekanisme self-healing otomatis (Gambar 5.1).'
        ),

        ...figure(
          'diagram-03-flowchart-ha-hpa.png',
          'Gambar 5.1: Flowchart Mekanisme Layanan 24 Jam Tanpa Gangguan (Self-Healing) dan Auto-Scaling (HPA).',
          555
        ),

        ...figure(
          'ss-03-k8s-kosmate-resources.png',
          'Gambar 5.2: Bukti status seluruh StatefulSet, Pod berbasis DNS (postgres-0, backend-0..1, frontend-0..1), Headless Services, HPA, dan Ingress di namespace kosmate.'
        ),

        p(
          'Gambar 5.3 memperlihatkan bukti pengujian resolusi CoreDNS dari dalam Pod menggunakan `nslookup` serta respons endpoint `/ready` yang membuktikan bahwa komunikasi antar-container telah sepenuhnya menggunakan alamat FQDN DNS Pod (`postgres-0.postgres-headless.kosmate.svc.cluster.local` dan `backend-1.backend-headless.kosmate.svc.cluster.local`). Selanjutnya, Gambar 5.4 membuktikan ketahanan layanan 24 jam ketika Pod `backend-0` dihancurkan: akses ke `/api/dashboard/stats` tetap menghasilkan `HTTP 200 OK` tanpa downtime karena trafik otomatis ditangani `backend-1`, sementara StatefulSet langsung melahirkan kembali `backend-0` hingga pulih `1/1 Running`.'
        ),

        ...figure(
          'ss-04-pod-dns-proof.png',
          'Gambar 5.3: Bukti resolusi CoreDNS Pod DNS (nslookup) dan respons JSON /ready yang menampilkan pod_dns serta db_dns aktif.'
        ),

        ...figure(
          'ss-05-self-healing-proof.png',
          'Gambar 5.4: Bukti pengujian Self-Healing 24/7 — saat backend-0 dihapus, layanan tetap 200 OK tanpa putus dan backend-0 otomatis dibuat ulang.'
        ),

        // 5.2 HPA SCALING (15 POIN - VIDEO 2)
        h2('5.2 Implementasi Horizontal Pod Autoscaler (HPA) Scaling (Bobot 15%)'),
        p(
          'Objek `backend-hpa` (`k8s/backend/backend-hpa.yaml`) menargetkan `StatefulSet/backend` dengan `minReplicas: 2`, `maxReplicas: 5`, dan ambang rata-rata utilisasi CPU `50%`. Ketika diuji dengan beban trafik paralel dari container `load-generator`, utilisasi CPU meningkat hingga `128%/50%` sehingga HPA segera mengeksekusi `SuccessfulRescale` secara bertahap (2 → 3 → 4 → 5 replika) dengan melahirkan Pod DNS baru `backend-2`, `backend-3`, dan `backend-4` dalam status `1/1 Running` (Gambar 5.5).'
        ),

        ...figure(
          'ss-10-hpa-loadtest.png',
          'Gambar 5.5: Bukti lonjakan beban CPU (128%/50%) yang memicu HPA menaikkan StatefulSet/backend secara otomatis hingga maksimal 5/5 replika.'
        ),

        // 5.3 CI/CD KUBERNETES TANPA DOCKER HUB (15 POIN - VIDEO 2)
        h2('5.3 Implementasi CI/CD pada Kubernetes: Developer → Kubernetes → Docker (Bobot 15%)'),
        p(
          'Sesuai arahan kelas, pipeline CI/CD pada `.github/workflows/ci.yml` diimplementasikan dengan alur langsung Developer → Kubernetes → Local Docker/Containerd Runtime tanpa melalui tahap push/pull ke Docker Hub publik (Gambar 5.6). Setelah kode yang di-push lulus *Automated Unit Tests* di Stage 1, Self-Hosted Windows Runner pada host klaster memverifikasi koneksi API Kubernetes (`docker-desktop`), membangun image lokal bertag 7-digit Commit SHA, mengimpornya langsung ke `containerd` Node Kubernetes (`k8s.io`), dan menerapkan rolling update StatefulSet tanpa downtime (Gambar 5.7 dan Gambar 5.8).'
        ),

        ...figure(
          'diagram-02-flowchart-cicd.png',
          'Gambar 5.6: Flowchart Pipeline CI/CD 2-Stage (Developer → Automated Test → Kubernetes API & Local Docker/Containerd Runtime).',
          555
        ),

        ...figure(
          'ss-06-cicd-github-actions.png',
          'Gambar 5.7: Bukti eksekusi sukses workflow KosMate Kubernetes CI/CD Pipeline di GitHub Actions (2 Stage hijau tanpa Docker Hub).'
        ),

        ...figure(
          'ss-07-github-runner-status.png',
          'Gambar 5.8: Bukti Self-Hosted Runner (LAPTOP-AD94H7OG) yang berjalan aktif menghubungkan GitHub dengan klaster Kubernetes lokal.'
        ),

        p(
          'Keaslian hasil deployment CI/CD dibuktikan pada Gambar 5.9 dengan mencocokkan kode Commit SHA Git terakhir (`6c40591`) terhadap daftar Pod aktif dan repositori image internal `containerd` Node Kubernetes (`ctr -n k8s.io images ls`). Terbukti seluruh Pod menjalankan tag `kosmate-backend:6c40591` dan `kosmate-frontend:6c40591` yang identik dengan commit terbaru di GitHub.'
        ),

        ...figure(
          'ss-08-cicd-sha-containerd.png',
          'Gambar 5.9: Bukti kecocokan 100% tag Commit SHA (6c40591) pada Git, Pod Kubernetes, dan penyimpanan containerd Node Kubernetes.'
        ),

        // 5.4 PROSES PEMBUATAN DASHBOARD & GRAFIK MONITORING GRAFANA (15 POIN + FEEDBACK DOSEN #2!)
        new Paragraph({ children: [new PageBreak()] }),
        h2('5.4 Implementasi Monitoring serta Proses Pembuatan Dashboard & Grafik Grafana (Bobot 15%)'),
        p(
          'Menjawab secara lengkap proses rekayasa observabilitas pada proyek UAS (yang didemonstrasikan secara rinci pada Video 2), bagian ini mendokumentasikan langkah demi langkah mulai dari instalasi stack monitoring, instrumentasi metrik aplikasi, penyambungan Data Source, hingga proses pembuatan dashboard dan perumusan query PromQL untuk masing-masing grafik di Grafana.'
        ),

        h3('Tahap 1: Instalasi Prometheus & Grafana via Helm di Namespace monitoring'),
        p(
          'Stack monitoring dipasang secara terisolasi pada namespace `monitoring` menggunakan package manager Helm dengan file kustomisasi `prometheus-values.yaml` (mengaktifkan `kube-state-metrics` dan retensi 3 hari) serta `grafana-values.yaml`. Kredensial login `admin` Grafana diekstrak dari Kubernetes Secret `grafana`:'
        ),
        codeBlock([
          '# 1. Membuat namespace khusus monitoring dan memasang chart Prometheus & Grafana',
          'kubectl create namespace monitoring',
          'helm repo add prometheus-community https://prometheus-community.github.io/helm-charts',
          'helm repo add grafana https://grafana.github.io/helm-charts && helm repo update',
          'helm upgrade --install prometheus prometheus-community/prometheus -n monitoring -f prometheus-values.yaml',
          'helm upgrade --install grafana grafana/grafana -n monitoring -f grafana-values.yaml',
          '',
          '# 2. Mengambil password admin dari Secret Kubernetes & membuka akses web Grafana (:3000)',
          '$p = kubectl get secret grafana -n monitoring -o jsonpath="{.data.admin-password}"',
          '[System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String($p))',
          'kubectl port-forward service/grafana 3000:80 -n monitoring',
        ]),

        ...figure(
          'ss-12-monitoring-namespace.png',
          'Gambar 5.10: Bukti hasil instalasi Helm pada namespace monitoring — seluruh Pod Prometheus, kube-state-metrics, dan Grafana berstatus Running.'
        ),

        h3('Tahap 2: Eksposur Endpoint /metrics pada Backend & Anotasi Auto-Scrape Pod'),
        p(
          'Agar Prometheus tidak hanya memantau infrastruktur klaster tetapi juga memantau trafik nyata aplikasi KosMate per Pod DNS, ditambahkan route `/metrics` pada `backend/src/routes/healthRoutes.js` serta anotasi auto-discovery pada template Pod di `k8s/backend/backend-deployment.yaml` (`prometheus.io/scrape: "true"`, `prometheus.io/port: "5000"`, `prometheus.io/path: "/metrics"`). Dengan konfigurasi ini, setiap kali HPA melahirkan Pod baru (`backend-2..4`), Prometheus otomatis menemukan dan menarik metriknya.'
        ),

        h3('Tahap 3: Proses Konfigurasi Koneksi Data Source Prometheus di Grafana'),
        p(
          'Setelah masuk ke antarmuka Grafana (`http://localhost:3000`), langkah pertama pembuatan monitoring adalah menghubungkan Grafana dengan server Prometheus internal klaster melalui menu Connections → Data sources → Add new data source → pilih Prometheus. Pada kolom Connection / Prometheus server URL dimasukkan alamat DNS internal klaster `http://prometheus-server.monitoring.svc.cluster.local`, kemudian ditekan tombol Save & test hingga muncul konfirmasi hijau bahwa koneksi berhasil (Gambar 5.11).'
        ),

        ...figure(
          'ss-13-grafana-datasource-config.png',
          'Gambar 5.11: Proses konfigurasi dan pengujian koneksi Data Source Prometheus (http://prometheus-server.monitoring.svc.cluster.local) di dalam Grafana.'
        ),

        h3('Tahap 4: Proses Pembuatan Dashboard & Perancangan Query PromQL 6 Panel Grafik'),
        p(
          'Selanjutnya dibuat dashboard baru bernama "KosMate Kubernetes Monitoring" melalui menu Dashboards → New → New dashboard → Add visualization. Pada setiap panel dilakukan empat langkah pembuatan grafik: (1) memilih jenis grafik di panel kanan (Time series, Gauge, atau Stat), (2) beralih ke mode Code pada tab Queries di bagian bawah untuk menulis ekspresi PromQL spesifik namespace `kosmate`, (3) mengatur format Legend (misalnya `{{pod_dns}}` agar nama DNS tiap Pod tampil otomatis), serta (4) menyetel ambang batas warna (Thresholds) dan rentang waktu `Last 15 minutes` dengan auto-refresh `5s` (Gambar 5.12).'
        ),

        ...figure(
          'ss-14-grafana-panel-editor.png',
          'Gambar 5.12: Proses pembuatan panel grafik di halaman Edit Panel Grafana — penulisan query PromQL pada tab Queries, format Legend {{pod_dns}}, dan pengaturan visualisasi Time series.'
        ),

        p('Rincian lengkap konfigurasi teknis dan ekspresi PromQL yang disusun pada keenam panel grafik tersebut dirangkum dalam tabel berikut:'),
        styledTable(
          ['Panel & Judul Grafik', 'Jenis Grafik', 'Ekspresi Query PromQL yang Digunakan', 'Legend & Thresholds'],
          [
            [
              'Panel 1:\nBackend Pod DNS Status (1 = Healthy)',
              'Time series',
              'kosmate_up{namespace="kosmate"}',
              'Legend: {{pod_dns}}\n0 = Merah (Down)\n1 = Hijau (Healthy)',
            ],
            [
              'Panel 2:\nKosMate Application CPU Usage (%)',
              'Gauge',
              'sum(rate(container_cpu_usage_seconds_total{namespace="kosmate", container!="", container!="POD", pod!~"load-generator.*"}[2m])) * 100',
              'Unit: Percent (0–100%)\n<50% Hijau | ≥50% Oranye (Batas HPA) | ≥80% Merah',
            ],
            [
              'Panel 3:\nKosMate Application Memory (MiB)',
              'Stat + Area Sparkline',
              'sum(container_memory_working_set_bytes{namespace="kosmate", container!="", container!="POD", pod!~"load-generator.*"}) / 1024 / 1024',
              'Presisi: 1 Desimal\n<700 MiB Hijau | ≥700 Oranye | ≥1200 Merah',
            ],
            [
              'Panel 4:\nKosMate Active Application Pods',
              'Stat + Area Sparkline',
              'count(count by (pod) (container_memory_working_set_bytes{namespace="kosmate", container!="", container!="POD", pod!~"load-generator.*"}))',
              'Menghitung murni Pod aplikasi (5 normal → naik s.d. 8 saat HPA aktif)',
            ],
            [
              'Panel 5:\nBackend HPA Auto-Scaling (Replicas)',
              'Time series (3 Query)',
              'A: kube_horizontalpodautoscaler_status_current_replicas{namespace="kosmate", horizontalpodautoscaler="backend-hpa"}\nB & C: kube_horizontalpodautoscaler_spec_{min,max}_replicas{...}',
              'Garis Hijau: Active Replicas\nGaris Biru Putus: Min (2)\nGaris Oranye Putus: Max (5)',
            ],
            [
              'Panel 6:\nHTTP Traffic Rate per Pod DNS (req/s)',
              'Time series',
              'rate(kosmate_http_requests_total{namespace="kosmate"}[3m])',
              'Unit: req/s | Legend: {{pod_dns}}\nMembuktikan distribusi beban ke tiap Pod DNS',
            ],
          ],
          [22, 14, 41, 23]
        ),

        spacer(55),
        h3('Tahap 5: Evaluasi Grafik — Perbandingan Kondisi Trafik Normal vs Beban Puncak'),
        p(
          'Setelah keenam panel selesai dibuat dan disimpan (serta diekspor ke `kosmate-grafana-dashboard-backup.json`), dilakukan pengujian perbandingan kondisi sistem. Pada Gambar 5.13 (kondisi normal), pemakaian CPU rendah (`8.73%`), memori hijau stabil (`179.8 MiB`), dan trafik request tenang. Ketika diberikan serangan beban trafik pada Gambar 5.14, Panel 6 di kanan bawah memperlihatkan kurva lonjakan request HTTP (`>2 req/s` per Pod) yang langsung terbagi merata ke empat alamat Pod DNS (`backend-0` s.d. `backend-3`), diikuti peningkatan memori ke `254.3 MiB` (tetap hijau sehat) dan HPA mempertahankan kapasitas maksimal 5 replika aktif (total 8 Pod aplikasi).'
        ),

        ...figure(
          'ss-09-grafana-normal.png',
          'Gambar 5.13: Hasil Dashboard 6-Panel Grafana pada kondisi trafik normal (baseline sebelum serangan trafik puncak).'
        ),

        ...figure(
          'ss-11-grafana-peak-load.png',
          'Gambar 5.14: Hasil Dashboard 6-Panel Grafana saat/setelah serangan beban trafik — Panel 6 merekam lonjakan kurva req/s yang ter-load-balance merata ke masing-masing Pod DNS backend.'
        ),

        // =================================================================
        // BAB 6: LINK VIDEO 1 & VIDEO 2 SERTA KETERKAITAN DENGAN LAPORAN (POIN 5 & 6 + FEEDBACK DOSEN #2 & #3)
        // =================================================================
        new Paragraph({ children: [new PageBreak()] }),
        h1('6. Link Video Penjelasan Implementasi dan Keterkaitan Materi Laporan'),
        p(
          'Sesuai ketentuan Detail Isi Laporan UAS pada poin 5 dan poin 6 serta arahan evaluasi dosen agar kajian di dalam video dijelaskan secara mendalam dan selaras langsung dengan struktur laporan, dokumentasi video dibagi secara terfokus menjadi Video 1 dan Video 2 sebagai berikut:'
        ),

        calloutBox(
          'Poin 5 Instruksi UAS — Video 1: Penjelasan Implementasi Penggunaan Kubernetes',
          [
            p(
              'Cakupan Materi: Penjabaran 9 container ekosistem KosMate, perbedaan arsitektur UTS vs UAS, kajian Peta Container (Gambar 3.1) vs Alur Proses Sistem (Gambar 3.2), penjelasan seluruh manifest YAML (Namespace, Secret, PVC, ConfigMap init.sql, StatefulSet, Headless Service Pod DNS, Traefik Ingress), pembuktian resolusi CoreDNS (nslookup & /ready), serta demonstrasi langsung layanan 24 jam tanpa gangguan (Self-Healing saat Pod dihapus).',
              { before: 10, after: 20, size: 20.5, alignment: AlignmentType.JUSTIFIED }
            ),
            p(`Link Video 1 : ${VIDEO_1_PLACEHOLDER}`, {
              bold: true,
              color: COLORS.warnText,
              before: 10,
              after: 0,
              size: 21.5,
              alignment: AlignmentType.LEFT,
            }),
          ],
          COLORS.warnBg,
          COLORS.warnBorder
        ),

        spacer(70),

        calloutBox(
          'Poin 6 Instruksi UAS — Video 2: Penjelasan Implementasi Auto Scaling (HPA), CI/CD Kubernetes, & Monitoring Tool',
          [
            p(
              'Cakupan Materi: (1) Penjelasan konfigurasi HPA pada StatefulSet/backend & demonstrasi live pengujian beban hingga scale-up otomatis 2 → 5 Pod; (2) Demonstrasi perubahan kode & git push yang memicu pipeline CI/CD GitHub Actions + Self-Hosted Runner dengan alur Developer → Kubernetes → Local Docker/Containerd Runtime (tanpa Docker Hub) beserta verifikasi tag Commit SHA di Pod; serta (3) Praktik langsung langkah pembuatan koneksi Data Source Prometheus, pembuatan panel grafik & penulisan query PromQL di Grafana, dan analisis perbandingan grafik saat trafik normal vs beban puncak.',
              { before: 10, after: 20, size: 20.5, alignment: AlignmentType.JUSTIFIED }
            ),
            p(`Link Video 2 : ${VIDEO_2_PLACEHOLDER}`, {
              bold: true,
              color: COLORS.warnText,
              before: 10,
              after: 0,
              size: 21.5,
              alignment: AlignmentType.LEFT,
            }),
          ],
          COLORS.warnBg,
          COLORS.warnBorder
        ),

        spacer(80),
        h2('6.1 Matriks Sinkronisasi Kajian Detail Video 1 & Video 2 dengan Bab Laporan'),
        p(
          'Tabel berikut memetakan keterkaitan satu-ke-satu (1-to-1 mapping) antara setiap segmen kajian pada Video 1 dan Video 2 dengan bagian pembahasan serta nomor gambar bukti di dalam laporan ini:'
        ),
        styledTable(
          ['Video & Segmen', 'Kajian Teknis & Demonstrasi Mendalam di Video', 'Rujukan Bab & Gambar Laporan', 'Matriks Penilaian'],
          [
            [
              'Video 1\nSegmen A',
              'Penjelasan fungsi aplikasi KosMate, penjabaran rinci ke-9 container yang dipakai, serta perbedaan mendasar tugas UTS (Docker Compose + Docker Hub) vs tugas UAS (Kubernetes Cloud-Native).',
              'Bab 1, Bab 2.1–2.4\n(Gambar 2.1 & 2.2)',
              'Penggunaan Kubernetes (15%)',
            ],
            [
              'Video 1\nSegmen B',
              'Kajian arsitektur: pembedaan Peta Topologi Container di dalam Pod/Namespace terhadap Diagram Alur Proses Sistem, dilanjutkan bedah kode YAML StatefulSet, Headless Service DNS, PVC, & Traefik Ingress.',
              'Bab 3.1–3.4, Bab 4\n(Gambar 3.1 & 3.2)',
              'Penggunaan Kubernetes (15%)',
            ],
            [
              'Video 1\nSegmen C',
              'Demonstrasi live resolusi CoreDNS antar-Pod (nslookup & /ready) serta simulasi penghancuran Pod backend-0 untuk membuktikan Zero-Downtime Failover dan Self-Healing 24 jam.',
              'Bab 5.1\n(Gambar 5.1 s.d. 5.4)',
              'Penggunaan Kubernetes (15%)',
            ],
            [
              'Video 2\nSegmen A',
              'Bedah manifest backend-hpa.yaml (target CPU 50%, 2–5 replika) dan eksekusi live serangan trafik load-generator hingga melahirkan backend-2..4 beserta proses cooldown scale-down.',
              'Bab 5.2\n(Gambar 5.5)',
              'Implementasi HPA Scaling (15%)',
            ],
            [
              'Video 2\nSegmen B',
              'Bedah ci.yml (Developer → Kubernetes → Local Docker/Containerd tanpa Docker Hub), demo git push → Self-Hosted Runner membangun & merilis kode, serta pembuktian tag Commit SHA di containerd Node.',
              'Bab 5.3\n(Gambar 5.6 s.d. 5.9)',
              'Implementasi CI/CD pada K8s (15%)',
            ],
            [
              'Video 2\nSegmen C',
              'Praktik langsung proses pembuatan monitoring: instalasi Helm, penyambungan Data Source Prometheus di Grafana, pembuatan panel grafik & penulisan ekspresi PromQL di Panel Editor, serta analisis grafik Normal vs Beban Puncak.',
              'Bab 5.4 (Tahap 1–5)\n(Gambar 5.10 s.d. 5.14)',
              'Implementasi Monitoring Tool (15%)',
            ],
          ],
          [14, 44, 22, 20]
        ),

        spacer(90),
        h1('7. Kesimpulan'),
        p(
          'Melalui perombakan arsitektur dan pendalaman dokumentasi berdasarkan evaluasi proyek UAS, sistem KosMate telah berhasil dioperasikan secara utuh sebagai aplikasi cloud-native multi-container di atas Kubernetes. Sembilan container ekosistem bekerja secara terpadu menjamin layanan 24 jam tanpa gangguan melalui StatefulSet, pengalamatan CoreDNS Individual Pod DNS, PersistentVolumeClaim, dan Traefik Ingress. Skalabilitas beban ditangani secara elastis oleh Horizontal Pod Autoscaler (2 hingga 5 replika), pembaruan perangkat lunak terotomatisasi penuh melalui alur Developer → Kubernetes → Local Docker/Containerd Runtime pada GitHub Actions & Self-Hosted Runner tanpa ketergantungan Docker Hub, serta seluruh proses pembuatan hingga pembacaan 6 panel grafik observabilitas Prometheus–Grafana telah terverifikasi secara akurat pada kondisi trafik normal maupun beban puncak.'
        ),
      ],
    },
  ],
});

const buffer = await Packer.toBuffer(doc);
let finalPath = OUTPUT_DOCX;
try {
  fs.writeFileSync(OUTPUT_DOCX, buffer);
} catch (err) {
  if (err.code === 'EBUSY') {
    finalPath = path.join(ROOT, 'UAS_231111804_REVISI_FINAL.docx');
    fs.writeFileSync(finalPath, buffer);
  } else {
    throw err;
  }
}
console.log(`SUCCESS: Generated ${finalPath} (${buffer.length} bytes)`);
