import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { formatRupiah, formatDate } from '../utils/format';
import {
  BedDouble,
  Users,
  AlertCircle,
  TrendingUp,
  Wrench,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  CreditCard
} from 'lucide-react';

export default function DashboardPage({ setActiveTab }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.getDashboardStats();
      if (res.success) {
        setStats(res.data);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500">
        <RefreshCw className="w-7 h-7 animate-spin mb-3 text-teal-600" />
        <p className="text-sm font-medium">Memuat ringkasan operasional KosMate...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 my-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-6 h-6 shrink-0" />
          <div>
            <h4 className="font-semibold">Gagal Menghubungi Backend Microservice</h4>
            <p className="text-sm text-rose-700">{error}</p>
          </div>
        </div>
        <button
          onClick={loadStats}
          className="px-4 py-2 bg-rose-600 text-white rounded-lg text-sm font-medium hover:bg-rose-700 transition"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const { kamar, penghuni, pembayaran, maintenance, recent } = stats || {};
  const occupancyPercent = kamar?.total > 0 ? Math.round((kamar.terisi / kamar.total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Executive Deep Slate-Teal Hero Banner */}
      <div className="relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-teal-950 to-teal-900 p-6 md:p-8 rounded-2xl text-white shadow-md border border-teal-800/40">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 text-teal-200 text-xs font-semibold mb-3 border border-teal-400/30">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
            <span>Dashboard Operasional Hunian • Real-Time</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
            Selamat Datang di Kos<span className="text-teal-300">Mate</span>
          </h1>
          <p className="text-slate-300 mt-1.5 text-sm md:text-base max-w-2xl leading-relaxed">
            Pantau kapasitas kamar, penghuni aktif, arus kas tagihan bulanan, serta progres penanganan fasilitas kos dalam satu portal profesional.
          </p>
        </div>

        <div className="flex gap-2 shrink-0">
          <button
            onClick={loadStats}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/15 rounded-xl text-sm font-medium transition backdrop-blur-sm"
          >
            <RefreshCw className="w-4 h-4 text-teal-300" /> Segarkan Data
          </button>
        </div>
      </div>

      {/* Primary Multi-Accent KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Kapasitas Kamar - Sky Blue Accent */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 border-t-4 border-t-sky-500 shadow-xs hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Kapasitas Kamar</span>
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center">
              <BedDouble className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-slate-900">{kamar?.total || 0} Kamar</div>
            <div className="flex items-center gap-2 mt-1.5 text-xs">
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold">{kamar?.tersedia || 0} Tersedia</span>
              <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 font-semibold">{kamar?.terisi || 0} Terisi</span>
            </div>
          </div>
        </div>

        {/* 2. Penghuni Aktif - Teal Accent */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 border-t-4 border-t-teal-500 shadow-xs hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Penghuni Kos</span>
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-slate-900">{penghuni?.aktif || 0} Orang</div>
            <p className="text-xs text-teal-700 font-medium mt-1.5">Terdaftar aktif menghuni</p>
          </div>
        </div>

        {/* 3. Total Pendapatan - Emerald Accent */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 border-t-4 border-t-emerald-500 shadow-xs hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Pendapatan</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-slate-900">{formatRupiah(pembayaran?.totalPendapatan)}</div>
            <div className="flex items-center gap-2 mt-1.5 text-xs">
              <span className="text-emerald-700 font-semibold">{pembayaran?.lunas || 0} Lunas</span>
              <span className="text-slate-300">•</span>
              <span className="text-amber-600 font-semibold">{pembayaran?.belumLunas || 0} Belum Lunas</span>
            </div>
          </div>
        </div>

        {/* 4. Tiket Perbaikan - Amber Accent */}
        <div className="bg-white p-5 rounded-xl border border-slate-200/80 border-t-4 border-t-amber-500 shadow-xs hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Tiket Perbaikan</span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center">
              <Wrench className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-slate-900">{maintenance?.total || 0} Laporan</div>
            <div className="flex items-center gap-2 mt-1.5 text-xs">
              <span className="text-amber-700 font-semibold">{maintenance?.menunggu || 0} Menunggu</span>
              <span className="text-slate-300">•</span>
              <span className="text-sky-700 font-semibold">{maintenance?.diproses || 0} Diproses</span>
            </div>
          </div>
        </div>
      </div>

      {/* Occupancy Bar */}
      <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="font-semibold text-slate-900">Tingkat Keterisian Kos (Occupancy Rate)</h3>
            <p className="text-xs text-slate-500">{kamar?.terisi} dari {kamar?.total} kamar saat ini telah terisi</p>
          </div>
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-sm font-bold">
            {occupancyPercent}% Terisi
          </span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
          <div
            className="bg-gradient-to-r from-teal-600 to-emerald-500 h-3 rounded-full transition-all duration-500"
            style={{ width: `${occupancyPercent}%` }}
          />
        </div>
      </div>

      {/* Recent Activity Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Payments */}
        <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h3 className="font-semibold text-slate-900 flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </span>
                Transaksi Pembayaran Terakhir
              </h3>
              <button
                onClick={() => setActiveTab('pembayaran')}
                className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1"
              >
                Lihat Semua <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {recent?.pembayaran?.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">Belum ada riwayat pembayaran.</p>
              ) : (
                recent?.pembayaran?.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {p.penghuni_nama}{' '}
                        <span className="ml-1 text-xs font-medium px-2 py-0.5 rounded bg-sky-50 text-sky-700">
                          Kamar {p.nomor_kamar}
                        </span>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">Periode: {p.periode}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900">{formatRupiah(p.jumlah)}</p>
                      <span className={`inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        p.status === 'Lunas'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {p.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Recent Maintenance Requests */}
        <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h3 className="font-semibold text-slate-900 flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Wrench className="w-4 h-4" />
                </span>
                Laporan Perbaikan Terkini
              </h3>
              <button
                onClick={() => setActiveTab('maintenance')}
                className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1"
              >
                Lihat Semua <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {recent?.maintenance?.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">Tidak ada laporan perbaikan terbuka.</p>
              ) : (
                recent?.maintenance?.map((m) => (
                  <div key={m.id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{m.judul}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {m.penghuni_nama} (Kamar {m.nomor_kamar}) • {formatDate(m.tanggal_lapor)}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        m.status === 'Selesai'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : m.status === 'Diproses'
                          ? 'bg-sky-50 text-sky-700 border-sky-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {m.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
