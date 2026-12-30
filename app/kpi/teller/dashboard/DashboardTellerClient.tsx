'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  Banknote,
  ArrowLeftRight,
  Layers,
  AlertCircle,
  CheckCircle2,
  FileCheck2,
  FileSpreadsheet,
  ClipboardCheck,
  MapPin,
  BarChart3,
  Award,
  RefreshCw,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import toast from 'react-hot-toast';
import { BULAN_NAMES } from '@/lib/kpiChecklist';

type TellerDashboardData = {
  today: string;
  tahun: number;
  bulan: number;
  profile: { id: number; nama: string; role: string; kantorKas: string };
  transaksi: {
    tunaiCount: number;
    tunaiNominal: number;
    nonTunaiCount: number;
    nonTunaiNominal: number;
    totalCount: number;
    totalNominal: number;
    byJenis: { jenis: string; count: number; nominal: number; isNonTunai: boolean }[];
    dailyChart: { tgl: string; tunaiJt: number; nonTunaiJt: number; totalTrx: number }[];
  };
  rabAntrean: { pendingCount: number; pendingNominal: number };
  kesalahan: { totalBulan: number };
  checklistHariIni: { terlaksana: number; targetHarian: number };
  absensi: {
    masuk: { waktu: string; status: string } | null;
    pulang: { waktu: string; status: string } | null;
    sisaCuti: number;
  };
  kpiBulanan: {
    skorAkhir: number;
    grade: string;
    totalPekerjaan: number;
    totalKesalahan: number;
    totalAtasan: number;
  } | null;
};

type Props = {
  currentUser: { id: number; nama: string; role: string };
  isSupervisor: boolean;
  tellerUsers: { id: number; nama: string; role: string; subKantor: string | null }[];
};

const fmtRp = (v: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(v || 0);

const fmtShortRp = (v: number) => {
  if (v >= 1_000_000_000) return `Rp ${(v / 1_000_000_000).toFixed(2)} M`;
  if (v >= 1_000_000) return `Rp ${(v / 1_000_000).toFixed(1)} Jt`;
  return fmtRp(v);
};

export default function DashboardTellerClient({
  currentUser,
  isSupervisor,
  tellerUsers,
}: Props) {
  const now = new Date();
  const [tahun, setTahun] = useState(now.getFullYear());
  const [bulan, setBulan] = useState(now.getMonth() + 1);
  const [selectedUserId, setSelectedUserId] = useState<number>(
    isSupervisor ? tellerUsers[0]?.id || currentUser.id : currentUser.id
  );
  const [data, setData] = useState<TellerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        userId: String(selectedUserId),
        tahun: String(tahun),
        bulan: String(bulan),
      });
      const res = await fetch(`/api/kpi/teller/dashboard?${params.toString()}`, {
        cache: 'no-store',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memuat Dashboard Teller.');
      setData(json);
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUserId, tahun, bulan]);

  const fmtWibTime = (iso: string) =>
    new Date(iso).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Jakarta',
    });

  return (
    <div className="container" style={{ maxWidth: '1380px', paddingBottom: '60px' }}>
      {/* Hero Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #064e3b 0%, #0f766e 55%, #0284c7 100%)',
          color: 'white',
          borderRadius: 18,
          padding: '22px 26px',
          marginBottom: 18,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 14,
          boxShadow: '0 10px 28px rgba(15,118,110,0.22)',
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.16)', padding: '4px 12px', borderRadius: 99, fontSize: '0.76rem', fontWeight: 700, marginBottom: 6 }}>
            <LayoutDashboard size={14} />
            DASHBOARD TELLER
          </div>
          <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800 }}>
            {data?.profile.nama || currentUser.nama}
          </h1>
          <div style={{ fontSize: '0.86rem', color: '#ccfbf1', marginTop: 3 }}>
            {data?.profile.role || currentUser.role} • {data?.profile.kantorKas || '-'} • Periode{' '}
            <strong>{BULAN_NAMES[bulan - 1]} {tahun}</strong>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            className="inputField"
            style={{ width: 'auto', padding: '7px 10px', fontSize: '0.84rem', background: 'white', color: '#0f172a' }}
            value={bulan}
            onChange={(e) => setBulan(Number(e.target.value))}
          >
            {BULAN_NAMES.map((m, idx) => (
              <option key={idx + 1} value={idx + 1}>{m}</option>
            ))}
          </select>

          <select
            className="inputField"
            style={{ width: 'auto', padding: '7px 10px', fontSize: '0.84rem', background: 'white', color: '#0f172a' }}
            value={tahun}
            onChange={(e) => setTahun(Number(e.target.value))}
          >
            {[2025, 2026, 2027, 2028].map((yr) => (
              <option key={yr} value={yr}>{yr}</option>
            ))}
          </select>

          {isSupervisor && (
            <select
              className="inputField"
              style={{ width: 'auto', minWidth: 200, padding: '7px 10px', fontSize: '0.84rem', background: 'white', color: '#0f172a' }}
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(Number(e.target.value))}
            >
              {tellerUsers.map((u) => (
                <option key={u.id} value={u.id}>{u.nama} ({u.role})</option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            style={{ border: '1px solid rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.12)', color: 'white', borderRadius: 8, padding: '8px 10px', cursor: 'pointer' }}
            title="Muat ulang"
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {/* Quick Action Shortcuts */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
        {[
          { href: '/kpi/teller/transaksi-harian', label: 'Upload Transaksi Harian', icon: Banknote, bg: '#0f766e' },
          { href: '/rab', label: 'Antrean Input RAB', icon: FileCheck2, bg: '#2563eb' },
          { href: '/kpi/upload-pembayaran', label: 'Upload Pembayaran Collecting', icon: FileSpreadsheet, bg: '#15803d' },
          { href: '/kpi/performa-karyawan', label: 'Performa Karyawan', icon: BarChart3, bg: '#1d4ed8' },
          { href: '/kpi/teller/kesalahan', label: 'Daftar Kesalahan', icon: ShieldCheck, bg: '#b91c1c' },
          { href: '/kpi/checklist', label: 'Cek List & KPI Bulanan', icon: ClipboardCheck, bg: '#0f172a' },
          { href: '/absensi', label: 'Absensi GPS', icon: MapPin, bg: '#0369a1' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 13px',
                borderRadius: 10,
                background: item.bg,
                color: 'white',
                fontSize: '0.8rem',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              <Icon size={14} />
              {item.label}
            </Link>
          );
        })}
      </div>

      {loading || !data ? (
        <div className="card" style={{ padding: 28, color: '#64748b' }}>Memuat data Dashboard Teller...</div>
      ) : (
        <>
          {/* Pending RAB Alert Banner */}
          {data.rabAntrean.pendingCount > 0 && (
            <div
              style={{
                marginBottom: 16,
                padding: '12px 16px',
                borderRadius: 12,
                background: '#eff6ff',
                border: '2px solid #93c5fd',
                color: '#1e3a8a',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <FileCheck2 size={22} color="#2563eb" />
                <div>
                  <strong>{data.rabAntrean.pendingCount} Antrean RAB Menunggu Input CBS</strong> ({data.profile.kantorKas}) — Total{' '}
                  <strong>{fmtRp(data.rabAntrean.pendingNominal)}</strong>
                </div>
              </div>
              <Link href="/rab" style={{ background: '#2563eb', color: 'white', padding: '6px 14px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 700, textDecoration: 'none' }}>
                Proses Input RAB →
              </Link>
            </div>
          )}

          {/* 6 KPI Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 20 }}>
            <div className="card" style={{ padding: 16, borderLeft: '4px solid #16a34a' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.73rem', fontWeight: 700, color: '#64748b' }}>
                <Banknote size={14} color="#16a34a" /> TRANSAKSI TUNAI
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#15803d', marginTop: 4 }}>
                {fmtShortRp(data.transaksi.tunaiNominal)}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: 3 }}>
                {data.transaksi.tunaiCount.toLocaleString('id-ID')} Transaksi Tunai
              </div>
            </div>

            <div className="card" style={{ padding: 16, borderLeft: '4px solid #2563eb' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.73rem', fontWeight: 700, color: '#64748b' }}>
                <ArrowLeftRight size={14} color="#2563eb" /> TRANSAKSI NON TUNAI
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1d4ed8', marginTop: 4 }}>
                {fmtShortRp(data.transaksi.nonTunaiNominal)}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: 3 }}>
                {data.transaksi.nonTunaiCount.toLocaleString('id-ID')} Trx ({data.profile.kantorKas})
              </div>
            </div>

            <div className="card" style={{ padding: 16, borderLeft: '4px solid #0f172a', background: '#f8fafc' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.73rem', fontWeight: 700, color: '#334155' }}>
                <Layers size={14} color="#0f172a" /> TOTAL TRANSAKSI TELLER
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0f172a', marginTop: 4 }}>
                {fmtShortRp(data.transaksi.totalNominal)}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#334155', fontWeight: 600, marginTop: 3 }}>
                {data.transaksi.totalCount.toLocaleString('id-ID')} Total Transaksi
              </div>
            </div>

            <div className="card" style={{ padding: 16, borderLeft: '4px solid #0284c7' }}>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#64748b' }}>ANTREAN RAB KANTOR KAS</div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: data.rabAntrean.pendingCount > 0 ? '#2563eb' : '#15803d', marginTop: 4 }}>
                {data.rabAntrean.pendingCount} Antrean
              </div>
              <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: 3 }}>
                {data.rabAntrean.pendingCount > 0 ? fmtShortRp(data.rabAntrean.pendingNominal) : 'Semua RAB sudah diinput ✓'}
              </div>
            </div>

            <div className="card" style={{ padding: 16, borderLeft: `4px solid ${data.kesalahan.totalBulan > 0 ? '#dc2626' : '#16a34a'}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.73rem', fontWeight: 700, color: '#64748b' }}>
                {data.kesalahan.totalBulan > 0 ? <AlertCircle size={14} color="#dc2626" /> : <CheckCircle2 size={14} color="#16a34a" />} KESALAHAN BULAN INI
              </div>
              <div style={{ fontSize: '1.45rem', fontWeight: 800, color: data.kesalahan.totalBulan > 0 ? '#dc2626' : '#15803d', marginTop: 4 }}>
                {data.kesalahan.totalBulan}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: 3 }}>
                {data.kesalahan.totalBulan === 0 ? 'Zero error / Akurat ✓' : 'Perlu review kesalahan'}
              </div>
            </div>

            <div className="card" style={{ padding: 16, borderLeft: '4px solid #f59e0b' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.73rem', fontWeight: 700, color: '#64748b' }}>
                <Award size={14} color="#f59e0b" /> SKOR KPI BULANAN
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0f172a', marginTop: 4 }}>
                {data.kpiBulanan ? `${data.kpiBulanan.skorAkhir} / 150 (${data.kpiBulanan.grade})` : 'Belum Dinilai'}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: 3 }}>
                {data.kpiBulanan
                  ? `Kerja: ${data.kpiBulanan.totalPekerjaan} | Salah: -${data.kpiBulanan.totalKesalahan} | Atasan: +${data.kpiBulanan.totalAtasan}`
                  : 'Isi di KPI → Cek List → KPI Bulanan'}
              </div>
            </div>
          </div>

          {/* 2-Column Chart & Breakdown by Transaction Type */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: 18, marginBottom: 20 }}>
            <div className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
                  Grafik Transaksi Harian ({BULAN_NAMES[bulan - 1]} {tahun} — Juta Rp)
                </h2>
                <Link href="/kpi/performa-karyawan" style={{ fontSize: '0.78rem', color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
                  Laporan Lengkap →
                </Link>
              </div>
              {data.transaksi.dailyChart.length === 0 ? (
                <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                  Belum ada data transaksi teller pada bulan ini.
                </div>
              ) : (
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.transaksi.dailyChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="tgl" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val: any) => `Rp ${Number(val).toLocaleString('id-ID')} Jt`} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="tunaiJt" name="Tunai (Jt Rp)" fill="#16a34a" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="nonTunaiJt" name="Non Tunai (Jt Rp)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="card" style={{ padding: 18 }}>
              <h2 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
                Rincian Jenis Transaksi Bulan Ini
              </h2>
              {data.transaksi.byJenis.length === 0 ? (
                <div style={{ color: '#64748b', fontSize: '0.85rem', padding: 20 }}>
                  Belum ada transaksi tercatat. Unggah laporan harian di menu <strong>Teller (Transaksi Harian)</strong>.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {data.transaksi.byJenis.map((item) => (
                    <div
                      key={item.jenis}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: item.isNonTunai ? '#eff6ff' : '#f0fdf4',
                        border: `1px solid ${item.isNonTunai ? '#bfdbfe' : '#bbf7d0'}`,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0f172a' }}>{item.jenis}</div>
                        <div style={{ fontSize: '0.75rem', color: '#475569' }}>
                          {item.count.toLocaleString('id-ID')} Transaksi • {item.isNonTunai ? 'Non Tunai' : 'Tunai'}
                        </div>
                      </div>
                      <div style={{ fontWeight: 800, fontSize: '0.92rem', color: item.isNonTunai ? '#1d4ed8' : '#15803d' }}>
                        {fmtRp(item.nominal)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bottom 2-Column: Checklist Harian + Absensi & Cuti */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 18 }}>
            <div className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#0f172a' }}>
                  Cek List Aktivitas Harian Teller ({data.today})
                </h3>
                <Link href="/kpi/checklist" style={{ fontSize: '0.78rem', color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
                  Isi Checklist →
                </Link>
              </div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f766e' }}>
                {data.checklistHariIni.terlaksana} / {data.checklistHariIni.targetHarian} Kegiatan Terlaksana (√)
              </div>
              <div style={{ width: '100%', height: 9, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden', marginTop: 10 }}>
                <div
                  style={{
                    width: `${Math.min(100, Math.round((data.checklistHariIni.terlaksana / data.checklistHariIni.targetHarian) * 100))}%`,
                    height: '100%',
                    background: '#0f766e',
                    borderRadius: 99,
                  }}
                />
              </div>
            </div>

            <div className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#0f172a' }}>
                  Status Absensi Hari Ini & Saldo Cuti
                </h3>
                <Link href="/absensi" style={{ fontSize: '0.78rem', color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
                  Absen →
                </Link>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, fontSize: '0.82rem' }}>
                <div style={{ padding: 10, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div style={{ color: '#64748b', fontSize: '0.73rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={12} /> Masuk
                  </div>
                  <div style={{ fontWeight: 800, color: data.absensi.masuk ? '#15803d' : '#94a3b8', marginTop: 2 }}>
                    {data.absensi.masuk ? `${fmtWibTime(data.absensi.masuk.waktu)} WIB` : 'Belum'}
                  </div>
                </div>
                <div style={{ padding: 10, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                  <div style={{ color: '#64748b', fontSize: '0.73rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <CheckCircle2 size={12} /> Pulang
                  </div>
                  <div style={{ fontWeight: 800, color: data.absensi.pulang ? '#1d4ed8' : '#94a3b8', marginTop: 2 }}>
                    {data.absensi.pulang ? `${fmtWibTime(data.absensi.pulang.waktu)} WIB` : 'Belum'}
                  </div>
                </div>
                <div style={{ padding: 10, borderRadius: 8, background: '#eff6ff', border: '1px solid #bfdbfe' }}>
                  <div style={{ color: '#1e40af', fontSize: '0.73rem', fontWeight: 700 }}>Sisa Cuti</div>
                  <div style={{ fontWeight: 900, color: '#1e3a8a', marginTop: 2 }}>
                    {data.absensi.sisaCuti} / 12 hr
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
