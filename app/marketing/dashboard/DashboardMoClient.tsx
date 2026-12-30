'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  TrendingUp,
  Wallet,
  Briefcase,
  ClipboardCheck,
  MapPin,
  FileCheck2,
  FolderKanban,
  AlertTriangle,
  CheckCircle2,
  Award,
  RefreshCw,
  ArrowRight,
  Clock,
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

type DashboardData = {
  today: string;
  tahun: number;
  bulan: number;
  profile: { id: number; nama: string; role: string; kantorKas: string };
  kelolaan: {
    osKredit: number;
    targetKredit: number;
    pctKredit: number;
    osNpl: number;
    pctNpl: number;
    avgKredit: number;
    osDeposito: number;
    avgDeposito: number;
    osTabungan: number;
    avgTabungan: number;
    chart: { bulan: string; targetKredit: number; osKredit: number; osNpl: number; pctKredit: number }[];
  };
  realisasi: { totalBulan: number; countBulan: number; hariIni: number };
  collecting: { totalCountBulan: number; totalNominalBulan: number; countHariIni: number };
  marketingProgress: { no: number; kode: string; label: string; target: number; realisasi: number; pct: number }[];
  rencanaHariIni: {
    statusPagi: string;
    statusSore: string;
    totalRencana: number;
    totalTerlaksana: number;
    pencapaianPct: number;
    peringatanKurang90: boolean;
  } | null;
  rencanaBulan: { totalHari: number; avgPencapaianPct: number; totalPeringatan90: number };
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
  moUsers: { id: number; nama: string; role: string; subKantor: string | null }[];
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

export default function DashboardMoClient({ currentUser, isSupervisor, moUsers }: Props) {
  const now = new Date();
  const [tahun, setTahun] = useState(now.getFullYear());
  const [bulan, setBulan] = useState(now.getMonth() + 1);
  const [selectedUserId, setSelectedUserId] = useState<number>(
    isSupervisor ? moUsers[0]?.id || currentUser.id : currentUser.id
  );
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        userId: String(selectedUserId),
        tahun: String(tahun),
        bulan: String(bulan),
      });
      const res = await fetch(`/api/marketing/dashboard?${params.toString()}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memuat Dashboard MO.');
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
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 55%, #2563eb 100%)',
          color: 'white',
          borderRadius: 18,
          padding: '22px 26px',
          marginBottom: 18,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 14,
          boxShadow: '0 10px 28px rgba(37,99,235,0.2)',
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.16)', padding: '4px 12px', borderRadius: 99, fontSize: '0.76rem', fontWeight: 700, marginBottom: 6 }}>
            <LayoutDashboard size={14} />
            DASHBOARD MARKETING OFFICER (MO)
          </div>
          <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800 }}>
            {data?.profile.nama || currentUser.nama}
          </h1>
          <div style={{ fontSize: '0.86rem', color: '#bfdbfe', marginTop: 3 }}>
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
              {moUsers.map((u) => (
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
          { href: '/marketing', label: 'Pengajuan Kunjungan Pagi', icon: Briefcase, bg: '#2563eb' },
          { href: '/collecting', label: 'Collecting Kredit', icon: Wallet, bg: '#0f766e' },
          { href: '/kpi/mo-realisasi/input', label: 'Input Realisasi Harian', icon: TrendingUp, bg: '#7c3aed' },
          { href: '/kelolaan', label: 'Kelolaan Kredit/Dana', icon: FolderKanban, bg: '#1d4ed8' },
          { href: '/kpi/checklist', label: 'Cek List & KPI Bulanan', icon: ClipboardCheck, bg: '#0f172a' },
          { href: '/rab', label: 'Pengajuan RAB', icon: FileCheck2, bg: '#b45309' },
          { href: '/absensi', label: 'Absensi GPS', icon: MapPin, bg: '#15803d' },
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
        <div className="card" style={{ padding: 28, color: '#64748b' }}>Memuat data Dashboard MO...</div>
      ) : (
        <>
          {/* Warning if Today's Visit < 90% */}
          {data.rencanaHariIni?.peringatanKurang90 && (
            <div
              style={{
                marginBottom: 16,
                padding: '12px 16px',
                borderRadius: 12,
                background: '#fef2f2',
                border: '2px solid #f87171',
                color: '#991b1b',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <AlertTriangle size={22} color="#dc2626" />
                <div>
                  <strong>Peringatan Kunjungan Hari Ini di Bawah 90%!</strong>{' '}
                  Realisasi baru {data.rencanaHariIni.totalTerlaksana} dari {data.rencanaHariIni.totalRencana} rencana ({data.rencanaHariIni.pencapaianPct}%).
                </div>
              </div>
              <Link href="/marketing" style={{ color: '#b91c1c', fontWeight: 800, fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                Update Realisasi <ArrowRight size={14} />
              </Link>
            </div>
          )}

          {/* 6 Executive KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 20 }}>
            <div className="card" style={{ padding: 16, borderLeft: '4px solid #2563eb' }}>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#64748b' }}>OS KREDIT KELOLAAN</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', marginTop: 4 }}>
                {fmtShortRp(data.kelolaan.osKredit)}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#1d4ed8', fontWeight: 700, marginTop: 3 }}>
                Pencapaian: {data.kelolaan.pctKredit}% (Rata2: {data.kelolaan.avgKredit}%)
              </div>
            </div>

            <div className="card" style={{ padding: 16, borderLeft: `4px solid ${data.kelolaan.pctNpl > 5 ? '#dc2626' : '#16a34a'}` }}>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#64748b' }}>POSISI NPL KELOLAAN</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: data.kelolaan.pctNpl > 5 ? '#dc2626' : '#15803d', marginTop: 4 }}>
                {data.kelolaan.pctNpl}%
              </div>
              <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: 3 }}>
                OS NPL: {fmtShortRp(data.kelolaan.osNpl)}
              </div>
            </div>

            <div className="card" style={{ padding: 16, borderLeft: '4px solid #7c3aed' }}>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#64748b' }}>REALISASI KREDIT ({BULAN_NAMES[bulan - 1].toUpperCase()})</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#6d28d9', marginTop: 4 }}>
                {fmtShortRp(data.realisasi.totalBulan)}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: 3 }}>
                {data.realisasi.countBulan} pencairan • Hari ini: {fmtShortRp(data.realisasi.hariIni)}
              </div>
            </div>

            <div className="card" style={{ padding: 16, borderLeft: '4px solid #0f766e' }}>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#64748b' }}>COLLECTING KREDIT BULAN INI</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f766e', marginTop: 4 }}>
                {data.collecting.totalCountBulan} Kunjungan
              </div>
              <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: 3 }}>
                Tertagih: {fmtShortRp(data.collecting.totalNominalBulan)} • Hari ini: {data.collecting.countHariIni}
              </div>
            </div>

            <div className="card" style={{ padding: 16, borderLeft: '4px solid #0284c7' }}>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#64748b' }}>DANA KELOLAAN (TAB & DEP)</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0369a1', marginTop: 4 }}>
                Tab: {fmtShortRp(data.kelolaan.osTabungan)}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: 3 }}>
                Dep: {fmtShortRp(data.kelolaan.osDeposito)} (Avg Tab {data.kelolaan.avgTabungan}%)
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
                  : 'Isi di menu KPI → Cek List → KPI Bulanan'}
              </div>
            </div>
          </div>

          {/* 2-Column Charts & Activity Breakdown */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: 18, marginBottom: 20 }}>
            {/* Chart: Target vs OS Kredit Bulanan (Juta Rp) */}
            <div className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
                  Tren Kelolaan Kredit Tahun {tahun} (Dalam Juta Rp)
                </h2>
                <Link href="/kelolaan" style={{ fontSize: '0.78rem', color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
                  Detail Kelolaan →
                </Link>
              </div>
              <div style={{ width: '100%', height: 270 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.kelolaan.chart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="bulan" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val: any) => `Rp ${Number(val).toLocaleString('id-ID')} Jt`} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="targetKredit" name="Target Kredit (Jt)" fill="#93c5fd" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="osKredit" name="OS Kredit (Jt)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="osNpl" name="OS NPL (Jt)" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 8 Aktivitas Marketing Progress */}
            <div className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
                  Pencapaian 8 Kegiatan Marketing ({BULAN_NAMES[bulan - 1]} {tahun})
                </h2>
                <Link href="/marketing" style={{ fontSize: '0.78rem', color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
                  Input Marketing →
                </Link>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {data.marketingProgress.map((item) => {
                  const barPct = Math.min(100, item.pct);
                  return (
                    <div key={item.kode}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 3 }}>
                        <span style={{ fontWeight: 600, color: '#334155' }}>
                          {item.no}. {item.label}
                        </span>
                        <span style={{ fontWeight: 700, color: item.pct >= 100 ? '#15803d' : '#1e40af' }}>
                          {item.realisasi} / {item.target} ({item.pct}%)
                        </span>
                      </div>
                      <div style={{ width: '100%', height: 7, background: '#f1f5f9', borderRadius: 99, overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${barPct}%`,
                            height: '100%',
                            background: item.pct >= 100 ? '#16a34a' : item.pct >= 70 ? '#2563eb' : '#f59e0b',
                            borderRadius: 99,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom 2-Column: Status Kunjungan Hari Ini + Status Absensi & Cuti */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 18 }}>
            <div className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#0f172a' }}>
                  Status Kunjungan Pagi & Ricek Sore ({data.today})
                </h3>
                <Link href="/marketing" style={{ fontSize: '0.78rem', color: '#2563eb', fontWeight: 700, textDecoration: 'none' }}>
                  Buka →
                </Link>
              </div>
              {data.rencanaHariIni ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.82rem' }}>
                  <div style={{ padding: 10, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ color: '#64748b', fontSize: '0.74rem' }}>Approval Pagi</div>
                    <div style={{ fontWeight: 800, color: data.rencanaHariIni.statusPagi === 'DISETUJUI' ? '#15803d' : '#b45309' }}>
                      {data.rencanaHariIni.statusPagi}
                    </div>
                  </div>
                  <div style={{ padding: 10, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ color: '#64748b', fontSize: '0.74rem' }}>Realisasi Sore</div>
                    <div style={{ fontWeight: 800, color: data.rencanaHariIni.peringatanKurang90 ? '#dc2626' : '#15803d' }}>
                      {data.rencanaHariIni.totalTerlaksana} / {data.rencanaHariIni.totalRencana} ({data.rencanaHariIni.pencapaianPct}%)
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: '0.84rem', color: '#64748b' }}>
                  Belum ada pengajuan kunjungan pagi untuk hari ini.
                </div>
              )}
              <div style={{ marginTop: 12, fontSize: '0.8rem', color: '#475569', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                <span>Hari Aktif Bulan Ini: <strong>{data.rencanaBulan.totalHari}</strong></span>
                <span>Rata2 Pencapaian: <strong>{data.rencanaBulan.avgPencapaianPct}%</strong></span>
                <span style={{ color: data.rencanaBulan.totalPeringatan90 > 0 ? '#dc2626' : '#15803d' }}>
                  Peringatan &lt;90%: <strong>{data.rencanaBulan.totalPeringatan90}x</strong>
                </span>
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
