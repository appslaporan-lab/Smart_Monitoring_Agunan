'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  Building2,
  RefreshCw,
  Wallet,
  Users,
  ShieldCheck,
  ShieldAlert,
  TrendingUp,
  TrendingDown,
  FileText,
  FileCheck2,
  Briefcase,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { BULAN_NAMES } from '@/lib/pencapaianKantorConfig';

type KolSummary = {
  totalNoa: number;
  totalOs: number;
  k1Noa: number;
  k1Os: number;
  k2Noa: number;
  k2Os: number;
  k3Noa: number;
  k3Os: number;
  k4Noa: number;
  k4Os: number;
  k5Noa: number;
  k5Os: number;
  nonNplNoa: number;
  nonNplOs: number;
  nplNoa: number;
  nplOs: number;
  nplPct: number;
};

type ApiData = {
  role: string;
  roleLabel: string;
  scopeLabel: string;
  isGlobal: boolean;
  isReadOnly: boolean;
  semuaPeriode: { id: number; bulan: number; tahun: number; namaFile: string; totalBaris: number }[];
  periodeAktif: { id: number; bulan: number; tahun: number; namaFile: string } | null;
  periodeSebelumnya: { id: number; bulan: number; tahun: number } | null;
  summary: KolSummary;
  prevSummary: KolSummary | null;
  perKantorKas: { kode: string; nama: string; wilayah: string; stats: KolSummary }[];
  perAo: { namaAo: string; subKantorNama: string; stats: KolSummary }[];
  perProduk: { label: string; stats: KolSummary }[];
  perSektor: { label: string; stats: KolSummary }[];
  pendingTasks: {
    rabPending: number;
    rencanaMoPending: number;
    kunjunganBulanIni: number;
  };
};

function fmtRp(val: number): string {
  const r = Math.round(val || 0);
  return `${r < 0 ? '-' : ''}Rp ${Math.abs(r).toLocaleString('id-ID')}`;
}

function fmtShortRp(val: number): string {
  const abs = Math.abs(val || 0);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace('.', ',')} Jt`;
  return fmtRp(val);
}

function fmtPct(val: number): string {
  return `${(val || 0).toFixed(2).replace('.', ',')}%`;
}

function nplBadge(pct: number): React.CSSProperties {
  if (pct > 5) return { background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5' };
  if (pct > 3) return { background: '#fef9c3', color: '#854d0e', border: '1px solid #fde047' };
  return { background: '#dcfce7', color: '#166534', border: '1px solid #86efac' };
}

function getDashboardTitle(role: string): string {
  const r = role.toUpperCase();
  if (r === 'KEPALA_KAS') return 'Dashboard Kepala Kas';
  if (r.includes('KASUBAG_KREDIT')) return 'Dashboard Kasubag Kredit';
  if (r.includes('KABAG_MARKETING') || r.includes('KABAG_KREDIT')) return 'Dashboard Kabag Kredit / Marketing';
  if (r === 'PIMPINAN_CABANG') return 'Dashboard Pimpinan Cabang (Kepala Cabang)';
  return 'Dashboard Pimpinan & Performa Kredit';
}

export default function DashboardPimpinanClient({
  userNama,
  userRole,
}: {
  userNama: string;
  userRole: string;
}) {
  const [periodeId, setPeriodeId] = useState<number>(0);
  const [wilayah, setWilayah] = useState<string>('ALL');
  const [data, setData] = useState<ApiData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (periodeId > 0) params.set('periodeId', String(periodeId));
      if (wilayah !== 'ALL') params.set('wilayah', wilayah);
      const res = await fetch(`/api/performa/dashboard-pimpinan?${params.toString()}`, {
        cache: 'no-store',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memuat dashboard pimpinan.');
      setData(json);
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat dashboard pimpinan.');
    } finally {
      setLoading(false);
    }
  }, [periodeId, wilayah]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const title = getDashboardTitle(userRole);

  const deltaOs = data?.prevSummary ? data.summary.totalOs - data.prevSummary.totalOs : 0;
  const deltaNoa = data?.prevSummary ? data.summary.totalNoa - data.prevSummary.totalNoa : 0;
  const deltaNplOs = data?.prevSummary ? data.summary.nplOs - data.prevSummary.nplOs : 0;
  const deltaNplPct = data?.prevSummary ? data.summary.nplPct - data.prevSummary.nplPct : 0;

  const chartSource =
    (data?.perKantorKas.length || 0) > 1
      ? data!.perKantorKas.map((k) => ({
          name: k.nama.replace('Kas ', ''),
          'Non-NPL': Math.round(k.stats.nonNplOs / 1_000_000),
          NPL: Math.round(k.stats.nplOs / 1_000_000),
        }))
      : (data?.perAo || []).slice(0, 12).map((a) => ({
          name: a.namaAo,
          'Non-NPL': Math.round(a.stats.nonNplOs / 1_000_000),
          NPL: Math.round(a.stats.nplOs / 1_000_000),
        }));

  const kolCards = data
    ? [
        { label: 'Kol 1 (Lancar)', noa: data.summary.k1Noa, os: data.summary.k1Os, color: '#059669', bg: '#ecfdf5' },
        { label: 'Kol 2 (DPK)', noa: data.summary.k2Noa, os: data.summary.k2Os, color: '#0284c7', bg: '#f0f9ff' },
        { label: 'Kol 3 (Kurang Lancar)', noa: data.summary.k3Noa, os: data.summary.k3Os, color: '#d97706', bg: '#fffbeb' },
        { label: 'Kol 4 (Diragukan)', noa: data.summary.k4Noa, os: data.summary.k4Os, color: '#ea580c', bg: '#fff7ed' },
        { label: 'Kol 5 (Macet)', noa: data.summary.k5Noa, os: data.summary.k5Os, color: '#dc2626', bg: '#fef2f2' },
      ]
    : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Hero Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 58%, #0284c7 100%)',
          borderRadius: 20,
          padding: '22px 26px',
          color: 'white',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 14,
          boxShadow: '0 12px 28px rgba(15, 23, 42, 0.16)',
        }}
      >
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              background: 'rgba(255,255,255,0.16)',
              padding: '4px 12px',
              borderRadius: 999,
              fontSize: '0.75rem',
              fontWeight: 700,
              marginBottom: 8,
            }}
          >
            <Building2 size={14} />
            {data?.scopeLabel || 'Memuat wilayah...'} · {userNama}
          </div>
          <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800 }}>{title}</h1>
          <p style={{ margin: '5px 0 0', color: '#bae6fd', fontSize: '0.86rem' }}>
            Data langsung dari Nominatif CBS Dashboard Performa (Kolektibilitas 1–5, Non-NPL, NPL, Per Kantor Kas, Per AO/MO & Produk).
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          {data && data.semuaPeriode.length > 0 && (
            <select
              value={periodeId || data.periodeAktif?.id || 0}
              onChange={(e) => setPeriodeId(Number(e.target.value))}
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                border: 'none',
                fontWeight: 700,
                fontSize: '0.83rem',
              }}
            >
              {data.semuaPeriode.map((p) => (
                <option key={p.id} value={p.id}>
                  Nominatif {BULAN_NAMES[p.bulan - 1]} {p.tahun}
                </option>
              ))}
            </select>
          )}
          {data?.isGlobal && (
            <select
              value={wilayah}
              onChange={(e) => setWilayah(e.target.value)}
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                border: 'none',
                fontWeight: 700,
                fontSize: '0.83rem',
              }}
            >
              <option value="ALL">Semua Wilayah</option>
              <option value="PUSAT_1">Pusat 1</option>
              <option value="PUSAT_2">Pusat 2</option>
              <option value="CABANG">Cabang</option>
            </select>
          )}
          <button
            onClick={loadData}
            className="button secondary"
            style={{ padding: '9px 13px', display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem' }}
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {/* Quick Actions & Pending Tasks */}
      {data && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 12,
          }}
        >
          <Link
            href="/rab"
            className="card"
            style={{
              padding: '14px 16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderLeft: `4px solid ${data.pendingTasks.rabPending > 0 ? '#f59e0b' : '#10b981'}`,
            }}
          >
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>ANTREAN VERIFIKASI RAB</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
                {data.pendingTasks.rabPending} Pengajuan
              </div>
            </div>
            <FileCheck2 size={22} color={data.pendingTasks.rabPending > 0 ? '#d97706' : '#10b981'} />
          </Link>

          <Link
            href="/marketing"
            className="card"
            style={{
              padding: '14px 16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderLeft: `4px solid ${data.pendingTasks.rencanaMoPending > 0 ? '#ef4444' : '#3b82f6'}`,
            }}
          >
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>RENCANA PAGI MO HARI INI</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
                {data.pendingTasks.rencanaMoPending} Menunggu ACC
              </div>
            </div>
            <Briefcase size={22} color={data.pendingTasks.rencanaMoPending > 0 ? '#dc2626' : '#2563eb'} />
          </Link>

          <Link
            href="/performa/kolektibilitas"
            className="card"
            style={{
              padding: '14px 16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderLeft: '4px solid #6366f1',
            }}
          >
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>LAPORAN KOLEKTIBILITAS</div>
              <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#4338ca', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                Buka Rincian Lengkap <ArrowRight size={14} />
              </div>
            </div>
            <FileText size={22} color="#6366f1" />
          </Link>

          <Link
            href="/performa/pencapaian"
            className="card"
            style={{
              padding: '14px 16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderLeft: '4px solid #0284c7',
            }}
          >
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>TARGET & CAPAIAN KTD</div>
              <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0369a1', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                Kredit, Tabungan, Deposito <ArrowRight size={14} />
              </div>
            </div>
            <TrendingUp size={22} color="#0284c7" />
          </Link>
        </div>
      )}

      {loading || !data ? (
        <div className="card" style={{ padding: 48, textAlign: 'center', color: '#64748b' }}>
          Memuat data performa nominatif CBS...
        </div>
      ) : !data.periodeAktif ? (
        <div className="card" style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
          Belum ada data nominatif Performa Kolektibilitas (`PERFORM_KOLEKTIBILITAS`) yang diupload.
        </div>
      ) : (
        <>
          {/* 4 Main KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 16 }}>
            <div className="card" style={{ padding: 18, borderTop: '4px solid #2563eb' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b' }}>TOTAL OUTSTANDING (OS)</span>
                <Wallet size={18} color="#2563eb" />
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', marginTop: 8 }}>
                {fmtRp(data.summary.totalOs)}
              </div>
              {data.prevSummary && (
                <div style={{ marginTop: 6, fontSize: '0.78rem', fontWeight: 700, color: deltaOs >= 0 ? '#047857' : '#dc2626', display: 'flex', alignItems: 'center', gap: 4 }}>
                  {deltaOs >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                  {deltaOs >= 0 ? '+' : ''}{fmtShortRp(deltaOs)} vs periode lalu
                </div>
              )}
            </div>

            <div className="card" style={{ padding: 18, borderTop: '4px solid #0284c7' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b' }}>TOTAL DEBITUR (NOA)</span>
                <Users size={18} color="#0284c7" />
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', marginTop: 8 }}>
                {data.summary.totalNoa.toLocaleString('id-ID')} Rekening
              </div>
              {data.prevSummary && (
                <div style={{ marginTop: 6, fontSize: '0.78rem', fontWeight: 700, color: deltaNoa >= 0 ? '#047857' : '#dc2626' }}>
                  {deltaNoa >= 0 ? '+' : ''}{deltaNoa.toLocaleString('id-ID')} rek vs periode lalu
                </div>
              )}
            </div>

            <div className="card" style={{ padding: 18, borderTop: '4px solid #059669' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b' }}>KREDIT NON-NPL (KOL 1 & 2)</span>
                <ShieldCheck size={18} color="#059669" />
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#047857', marginTop: 8 }}>
                {fmtRp(data.summary.nonNplOs)}
              </div>
              <div style={{ marginTop: 6, fontSize: '0.78rem', color: '#475569', fontWeight: 600 }}>
                {data.summary.nonNplNoa.toLocaleString('id-ID')} rek ({fmtPct(100 - data.summary.nplPct)} dari total OS)
              </div>
            </div>

            <div className="card" style={{ padding: 18, borderTop: `4px solid ${data.summary.nplPct > 5 ? '#dc2626' : '#f59e0b'}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b' }}>KREDIT NPL (KOL 3, 4 & 5)</span>
                <ShieldAlert size={18} color={data.summary.nplPct > 5 ? '#dc2626' : '#d97706'} />
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 8, gap: 8 }}>
                <span style={{ fontSize: '1.28rem', fontWeight: 800, color: '#dc2626' }}>
                  {fmtRp(data.summary.nplOs)}
                </span>
                <span style={{ ...nplBadge(data.summary.nplPct), padding: '3px 9px', borderRadius: 999, fontSize: '0.82rem', fontWeight: 800 }}>
                  {fmtPct(data.summary.nplPct)}
                </span>
              </div>
              <div style={{ marginTop: 6, fontSize: '0.78rem', color: deltaNplOs > 0 ? '#dc2626' : '#047857', fontWeight: 700 }}>
                {data.summary.nplNoa.toLocaleString('id-ID')} rek
                {data.prevSummary && ` · ${deltaNplPct >= 0 ? '+' : ''}${deltaNplPct.toFixed(2)}% MoM`}
              </div>
            </div>
          </div>

          {/* Breakdown Kolektibilitas 1..5 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12 }}>
            {kolCards.map((c) => (
              <div
                key={c.label}
                style={{
                  background: c.bg,
                  border: `1px solid ${c.color}33`,
                  borderRadius: 14,
                  padding: '12px 14px',
                }}
              >
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: c.color }}>{c.label}</div>
                <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#0f172a', marginTop: 4 }}>
                  {fmtShortRp(c.os)}
                </div>
                <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: 2, fontWeight: 600 }}>
                  {c.noa.toLocaleString('id-ID')} rekening
                </div>
              </div>
            ))}
          </div>

          {/* Chart Non-NPL vs NPL */}
          <div className="card" style={{ padding: 20 }}>
            <h2 style={{ margin: '0 0 4px', fontSize: '1.08rem', fontWeight: 800, color: '#0f172a' }}>
              Grafik Portofolio Kredit: Non-NPL vs NPL (dalam Juta Rp)
            </h2>
            <p style={{ margin: '0 0 14px', fontSize: '0.8rem', color: '#64748b' }}>
              {(data.perKantorKas.length || 0) > 1
                ? 'Perbandingan per Kantor Kas dalam lingkup kewenangan Anda'
                : 'Perbandingan per AO / MO pada Kantor Kas Anda'}
            </p>
            <div style={{ width: '100%', height: 290 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartSource}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-18} textAnchor="end" height={52} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val: any) => `Rp ${Number(val).toLocaleString('id-ID')} Jt`} />
                  <Legend />
                  <Bar dataKey="Non-NPL" fill="#10b981" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="NPL" fill="#ef4444" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Tabel Per Kantor Kas (jika > 1 Kantor Kas) */}
          {data.perKantorKas.length > 1 && (
            <div className="card" style={{ padding: 20 }}>
              <h2 style={{ margin: '0 0 12px', fontSize: '1.08rem', fontWeight: 800, color: '#0f172a' }}>
                Performa Kolektibilitas Per Kantor Kas
              </h2>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                  <thead>
                    <tr style={{ background: '#1e293b', color: 'white' }}>
                      <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'center' }}>KODE</th>
                      <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'left' }}>KANTOR KAS</th>
                      <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'left' }}>WILAYAH</th>
                      <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'right' }}>NON-NPL (OS)</th>
                      <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'right' }}>NPL (OS)</th>
                      <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'center' }}>NOA NPL</th>
                      <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'center' }}>TOTAL NOA</th>
                      <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'right' }}>TOTAL OS</th>
                      <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'right' }}>% NPL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.perKantorKas.map((kk) => (
                      <tr key={kk.kode} style={{ background: kk.stats.nplPct > 5 ? '#fff7f7' : 'white' }}>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>{kk.kode}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', fontWeight: 700 }}>{kk.nama}</td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', color: '#64748b' }}>{kk.wilayah}</td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right', color: '#047857', fontWeight: 600 }}>
                          {Math.round(kk.stats.nonNplOs).toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right', color: '#dc2626', fontWeight: 700 }}>
                          {Math.round(kk.stats.nplOs).toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                          {kk.stats.nplNoa.toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>
                          {kk.stats.totalNoa.toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 800 }}>
                          {Math.round(kk.stats.totalOs).toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right' }}>
                          <span style={{ ...nplBadge(kk.stats.nplPct), padding: '2px 7px', borderRadius: 6, fontWeight: 800, fontSize: '0.74rem' }}>
                            {fmtPct(kk.stats.nplPct)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tabel Performa Per AO / MO */}
          <div className="card" style={{ padding: 20 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: '1.08rem', fontWeight: 800, color: '#0f172a' }}>
              Performa Portofolio & NPL Per AO / MO ({data.perAo.length} Petugas)
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                <thead>
                  <tr style={{ background: '#1e293b', color: 'white' }}>
                    <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'center', width: 46 }}>NO</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'left' }}>NAMA AO / MO</th>
                    <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'left' }}>KANTOR KAS</th>
                    <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'center' }}>TOTAL NOA</th>
                    <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'right' }}>TOTAL OS</th>
                    <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'right' }}>NON-NPL (OS)</th>
                    <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'right' }}>NPL (OS)</th>
                    <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'center' }}>NOA NPL</th>
                    <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'right' }}>% NPL</th>
                  </tr>
                </thead>
                <tbody>
                  {data.perAo.map((ao, idx) => (
                    <tr key={`${ao.namaAo}-${idx}`} style={{ background: ao.stats.nplPct > 5 ? '#fff7f7' : 'white' }}>
                      <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>{idx + 1}</td>
                      <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>{ao.namaAo}</span>
                        {ao.stats.nplPct > 5 && <AlertTriangle size={13} color="#dc2626" />}
                      </td>
                      <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', color: '#64748b' }}>{ao.subKantorNama}</td>
                      <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>
                        {ao.stats.totalNoa.toLocaleString('id-ID')}
                      </td>
                      <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 800 }}>
                        {Math.round(ao.stats.totalOs).toLocaleString('id-ID')}
                      </td>
                      <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right', color: '#047857' }}>
                        {Math.round(ao.stats.nonNplOs).toLocaleString('id-ID')}
                      </td>
                      <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right', color: '#dc2626', fontWeight: 700 }}>
                        {Math.round(ao.stats.nplOs).toLocaleString('id-ID')}
                      </td>
                      <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                        {ao.stats.nplNoa.toLocaleString('id-ID')}
                      </td>
                      <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right' }}>
                        <span style={{ ...nplBadge(ao.stats.nplPct), padding: '2px 7px', borderRadius: 6, fontWeight: 800, fontSize: '0.74rem' }}>
                          {fmtPct(ao.stats.nplPct)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Produk Kredit & Top Sektor Ekonomi */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 16 }}>
            <div className="card" style={{ padding: 18 }}>
              <h3 style={{ margin: '0 0 10px', fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
                Ringkasan Per Produk Kredit
              </h3>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9' }}>
                      <th style={{ padding: '7px', border: '1px solid #cbd5e1', textAlign: 'left' }}>Produk</th>
                      <th style={{ padding: '7px', border: '1px solid #cbd5e1', textAlign: 'center' }}>NOA</th>
                      <th style={{ padding: '7px', border: '1px solid #cbd5e1', textAlign: 'right' }}>Total OS</th>
                      <th style={{ padding: '7px', border: '1px solid #cbd5e1', textAlign: 'right' }}>% NPL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.perProduk.map((p) => (
                      <tr key={p.label}>
                        <td style={{ padding: '6px 7px', border: '1px solid #e2e8f0', fontWeight: 600 }}>{p.label}</td>
                        <td style={{ padding: '6px 7px', border: '1px solid #e2e8f0', textAlign: 'center' }}>{p.stats.totalNoa.toLocaleString('id-ID')}</td>
                        <td style={{ padding: '6px 7px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 700 }}>{fmtShortRp(p.stats.totalOs)}</td>
                        <td style={{ padding: '6px 7px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 700, color: p.stats.nplPct > 5 ? '#dc2626' : '#047857' }}>
                          {fmtPct(p.stats.nplPct)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card" style={{ padding: 18 }}>
              <h3 style={{ margin: '0 0 10px', fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
                Top 10 Sektor Ekonomi
              </h3>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9' }}>
                      <th style={{ padding: '7px', border: '1px solid #cbd5e1', textAlign: 'left' }}>Sektor</th>
                      <th style={{ padding: '7px', border: '1px solid #cbd5e1', textAlign: 'center' }}>NOA</th>
                      <th style={{ padding: '7px', border: '1px solid #cbd5e1', textAlign: 'right' }}>Total OS</th>
                      <th style={{ padding: '7px', border: '1px solid #cbd5e1', textAlign: 'right' }}>% NPL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.perSektor.map((s) => (
                      <tr key={s.label}>
                        <td style={{ padding: '6px 7px', border: '1px solid #e2e8f0', fontWeight: 600 }}>{s.label}</td>
                        <td style={{ padding: '6px 7px', border: '1px solid #e2e8f0', textAlign: 'center' }}>{s.stats.totalNoa.toLocaleString('id-ID')}</td>
                        <td style={{ padding: '6px 7px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 700 }}>{fmtShortRp(s.stats.totalOs)}</td>
                        <td style={{ padding: '6px 7px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 700, color: s.stats.nplPct > 5 ? '#dc2626' : '#047857' }}>
                          {fmtPct(s.stats.nplPct)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
