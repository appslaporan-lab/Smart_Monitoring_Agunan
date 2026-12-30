'use client';

import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  FileSpreadsheet,
  RefreshCw,
  Banknote,
  ArrowLeftRight,
  Layers,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import { BULAN_NAMES } from '@/lib/kpiChecklist';
import { SUB_KANTOR_NAMES } from '@/lib/kantor';

type PeriodeKey = 'HARIAN' | 'BULANAN' | 'SEMESTERAN' | 'TAHUNAN';

type AggRow = {
  key: string;
  periodeLabel: string;
  userId: number;
  nama: string;
  role: string;
  kantorKas: string;
  tunaiCount: number;
  tunaiNominal: number;
  nonTunaiCount: number;
  nonTunaiNominal: number;
  totalCount: number;
  totalNominal: number;
  kesalahan: number;
  rincian: string[];
};

type SummaryStats = {
  tunaiCount: number;
  tunaiNominal: number;
  nonTunaiCount: number;
  nonTunaiNominal: number;
  totalCount: number;
  totalNominal: number;
  kesalahan: number;
};

type Props = {
  currentUser: { id: number; nama: string; role: string };
  isSupervisor: boolean;
  usersList: { id: number; nama: string; role: string }[];
};

const fmtRp = (v: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(v || 0);

export default function PerformaKaryawanClient({
  currentUser,
  isSupervisor,
  usersList,
}: Props) {
  const now = new Date();
  const [periode, setPeriode] = useState<PeriodeKey>('HARIAN');
  const [tahun, setTahun] = useState(now.getFullYear());
  const [bulan, setBulan] = useState(now.getMonth() + 1);
  const [semester, setSemester] = useState<number>(now.getMonth() + 1 <= 6 ? 1 : 2);
  const [selectedUserId, setSelectedUserId] = useState<string>(
    isSupervisor ? 'ALL' : String(currentUser.id)
  );
  const [selectedSubKantor, setSelectedSubKantor] = useState<string>('ALL');

  const [rows, setRows] = useState<AggRow[]>([]);
  const [summary, setSummary] = useState<SummaryStats>({
    tunaiCount: 0,
    tunaiNominal: 0,
    nonTunaiCount: 0,
    nonTunaiNominal: 0,
    totalCount: 0,
    totalNominal: 0,
    kesalahan: 0,
  });
  const [loading, setLoading] = useState(true);

  const loadReport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        periode,
        tahun: String(tahun),
        bulan: String(bulan),
        semester: String(semester),
        userId: selectedUserId,
        subKantor: selectedSubKantor,
      });
      const res = await fetch(`/api/kpi/performa-karyawan?${params.toString()}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat laporan performa.');
      setRows(data.rows || []);
      if (data.summary) setSummary(data.summary);
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat laporan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periode, tahun, bulan, semester, selectedUserId, selectedSubKantor]);

  const handleExportExcel = () => {
    const dataRows = rows.map((r, idx) => ({
      No: idx + 1,
      Periode: r.periodeLabel,
      'Kantor Kas': r.kantorKas || '-',
      'Nama Karyawan': r.nama,
      Jabatan: r.role,
      'Trx Tunai (Jml)': r.tunaiCount,
      'Nominal Tunai (Rp)': r.tunaiNominal,
      'Trx Non Tunai (Jml)': r.nonTunaiCount,
      'Nominal Non Tunai (Rp)': r.nonTunaiNominal,
      'Total Trx Teller (Jml)': r.totalCount,
      'Total Nominal Teller (Rp)': r.totalNominal,
      Kesalahan: r.kesalahan,
      Rincian: r.rincian.join(' | ') || '-',
    }));

    const ws = XLSX.utils.json_to_sheet(dataRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Performa_${periode}`);
    XLSX.writeFile(wb, `Laporan_Performa_Karyawan_${periode}_${tahun}.xlsx`);
    toast.success('Laporan Performa Karyawan Excel berhasil diunduh!');
  };

  return (
    <div className="container" style={{ maxWidth: '1340px', paddingBottom: '60px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ background: '#2563eb', color: 'white', padding: 10, borderRadius: 12, display: 'flex' }}>
            <BarChart3 size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#0f172a' }}>
              Laporan Performa Karyawan & Transaksi Teller
            </h1>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.86rem', color: '#64748b' }}>
              Rekap Harian, Bulanan, Semesteran, dan Tahunan — Total Transaksi Tunai, Non Tunai & Transaksi Harian Teller
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            onClick={handleExportExcel}
            className="button"
            style={{ background: '#15803d', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', fontSize: '0.85rem' }}
          >
            <FileSpreadsheet size={16} />
            Ekspor Excel
          </button>
          <button
            type="button"
            onClick={loadReport}
            disabled={loading}
            className="button secondary"
            style={{ padding: '8px 10px' }}
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {/* Period Tabs + Filters */}
      <div className="card" style={{ padding: 14, marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {(['HARIAN', 'BULANAN', 'SEMESTERAN', 'TAHUNAN'] as PeriodeKey[]).map((p) => {
            const active = periode === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setPeriode(p)}
                style={{
                  padding: '8px 16px',
                  borderRadius: 8,
                  border: 'none',
                  background: active ? '#0f172a' : '#f1f5f9',
                  color: active ? 'white' : '#475569',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                }}
              >
                {p === 'HARIAN'
                  ? 'Harian'
                  : p === 'BULANAN'
                  ? 'Bulanan'
                  : p === 'SEMESTERAN'
                  ? 'Semesteran'
                  : 'Tahunan'}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {periode === 'HARIAN' && (
            <select
              className="inputField"
              style={{ width: 'auto', padding: '7px 12px', fontSize: '0.84rem' }}
              value={bulan}
              onChange={(e) => setBulan(Number(e.target.value))}
            >
              {BULAN_NAMES.map((m, idx) => (
                <option key={idx + 1} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
          )}

          {periode === 'SEMESTERAN' && (
            <select
              className="inputField"
              style={{ width: 'auto', padding: '7px 12px', fontSize: '0.84rem' }}
              value={semester}
              onChange={(e) => setSemester(Number(e.target.value))}
            >
              <option value={1}>Semester I (Jan – Jun)</option>
              <option value={2}>Semester II (Jul – Des)</option>
            </select>
          )}

          <select
            className="inputField"
            style={{ width: 'auto', padding: '7px 12px', fontSize: '0.84rem' }}
            value={tahun}
            onChange={(e) => setTahun(Number(e.target.value))}
          >
            {[2025, 2026, 2027, 2028].map((yr) => (
              <option key={yr} value={yr}>
                Tahun {yr}
              </option>
            ))}
          </select>

          {isSupervisor && (
            <>
              <select
                className="inputField"
                style={{ width: 'auto', minWidth: 170, padding: '7px 12px', fontSize: '0.84rem' }}
                value={selectedSubKantor}
                onChange={(e) => setSelectedSubKantor(e.target.value)}
              >
                <option value="ALL">Semua Kantor Kas</option>
                {Object.entries(SUB_KANTOR_NAMES).map(([code, name]) => (
                  <option key={code} value={code}>
                    [{code}] {name}
                  </option>
                ))}
              </select>
              <select
                className="inputField"
                style={{ width: 'auto', minWidth: 210, padding: '7px 12px', fontSize: '0.84rem' }}
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
              >
                <option value="ALL">Semua Karyawan</option>
                {usersList.map((u) => (
                  <option key={u.id} value={String(u.id)}>
                    {u.nama} ({u.role})
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div className="card" style={{ padding: 16, borderLeft: '4px solid #16a34a' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', fontWeight: 700, color: '#64748b' }}>
            <Banknote size={15} color="#16a34a" /> TOTAL TRANSAKSI TUNAI
          </div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#15803d', marginTop: 4 }}>
            {fmtRp(summary.tunaiNominal)}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: 2 }}>
            {summary.tunaiCount.toLocaleString('id-ID')} Transaksi
          </div>
        </div>

        <div className="card" style={{ padding: 16, borderLeft: '4px solid #2563eb' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', fontWeight: 700, color: '#64748b' }}>
            <ArrowLeftRight size={15} color="#2563eb" /> TOTAL TRANSAKSI NON TUNAI
          </div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1d4ed8', marginTop: 4 }}>
            {fmtRp(summary.nonTunaiNominal)}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: 2 }}>
            {summary.nonTunaiCount.toLocaleString('id-ID')} Transaksi (Overbooking / RAB)
          </div>
        </div>

        <div className="card" style={{ padding: 16, borderLeft: '4px solid #0f172a', background: '#f8fafc' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', fontWeight: 700, color: '#334155' }}>
            <Layers size={15} color="#0f172a" /> TOTAL TRANSAKSI TELLER
          </div>
          <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0f172a', marginTop: 4 }}>
            {fmtRp(summary.totalNominal)}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#334155', fontWeight: 600, marginTop: 2 }}>
            {summary.totalCount.toLocaleString('id-ID')} Total Transaksi (Tunai + Non Tunai)
          </div>
        </div>

        <div className="card" style={{ padding: 16, borderLeft: `4px solid ${summary.kesalahan > 0 ? '#dc2626' : '#16a34a'}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', fontWeight: 700, color: '#64748b' }}>
            {summary.kesalahan > 0 ? <AlertCircle size={15} color="#dc2626" /> : <CheckCircle2 size={15} color="#16a34a" />} TOTAL KESALAHAN
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: summary.kesalahan > 0 ? '#dc2626' : '#15803d', marginTop: 4 }}>
            {summary.kesalahan}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: 2 }}>
            {summary.kesalahan === 0 ? 'Zero error / Akurat' : 'Perlu evaluasi teller'}
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="card" style={{ padding: 18 }}>
        <h2 style={{ margin: '0 0 14px 0', fontSize: '1.02rem', fontWeight: 800, color: '#0f172a' }}>
          Rincian Laporan {periode.charAt(0) + periode.slice(1).toLowerCase()} —{' '}
          {periode === 'HARIAN'
            ? `${BULAN_NAMES[bulan - 1]} ${tahun}`
            : periode === 'SEMESTERAN'
            ? `Semester ${semester === 1 ? 'I' : 'II'} ${tahun}`
            : `Tahun ${tahun}`}
        </h2>

        {loading ? (
          <div style={{ color: '#64748b', padding: 16 }}>Memuat laporan performa karyawan...</div>
        ) : rows.length === 0 ? (
          <div style={{ color: '#64748b', padding: 32, textAlign: 'center' }}>
            Belum ada data transaksi pada periode yang dipilih. Data otomatis terisi dari menu <strong>Teller (Transaksi Harian)</strong> dan eksekusi <strong>RAB</strong>.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: '#D9E2F3', color: '#0f172a' }}>
                  <th style={{ padding: '9px 8px', border: '1px solid #cbd5e1', textAlign: 'left' }}>Periode</th>
                  <th style={{ padding: '9px 8px', border: '1px solid #cbd5e1', textAlign: 'left' }}>Kantor Kas</th>
                  <th style={{ padding: '9px 10px', border: '1px solid #cbd5e1', textAlign: 'left' }}>Nama Karyawan</th>
                  <th style={{ padding: '9px 8px', border: '1px solid #cbd5e1', textAlign: 'center' }}>Jabatan</th>
                  <th style={{ padding: '9px 8px', border: '1px solid #cbd5e1', textAlign: 'right' }}>Tunai (Trx / Rp)</th>
                  <th style={{ padding: '9px 8px', border: '1px solid #cbd5e1', textAlign: 'right' }}>Non Tunai (Trx / Rp)</th>
                  <th style={{ padding: '9px 8px', border: '1px solid #cbd5e1', textAlign: 'right', background: '#bfdbfe' }}>Total Teller (Trx / Rp)</th>
                  <th style={{ padding: '9px 8px', border: '1px solid #cbd5e1', textAlign: 'center' }}>Kesalahan</th>
                  {periode === 'HARIAN' && (
                    <th style={{ padding: '9px 10px', border: '1px solid #cbd5e1', textAlign: 'left' }}>Rincian Kegiatan</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key} style={{ background: 'white' }}>
                    <td style={{ padding: '8px', border: '1px solid #e2e8f0', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {r.periodeLabel}
                    </td>
                    <td style={{ padding: '8px', border: '1px solid #e2e8f0', whiteSpace: 'nowrap' }}>
                      <span style={{ fontSize: '0.75rem', background: '#eff6ff', color: '#1e40af', padding: '2px 8px', borderRadius: 6, fontWeight: 700 }}>
                        {r.kantorKas || '-'}
                      </span>
                    </td>
                    <td style={{ padding: '8px 10px', border: '1px solid #e2e8f0', fontWeight: 700, color: '#0f172a' }}>
                      {r.nama}
                    </td>
                    <td style={{ padding: '8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                      <span style={{ fontSize: '0.73rem', background: '#f1f5f9', padding: '2px 7px', borderRadius: 6, fontWeight: 600 }}>
                        {r.role}
                      </span>
                    </td>
                    <td style={{ padding: '8px', border: '1px solid #e2e8f0', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 700, color: '#15803d' }}>{fmtRp(r.tunaiNominal)}</div>
                      <div style={{ fontSize: '0.73rem', color: '#64748b' }}>{r.tunaiCount} trx</div>
                    </td>
                    <td style={{ padding: '8px', border: '1px solid #e2e8f0', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 700, color: '#1d4ed8' }}>{fmtRp(r.nonTunaiNominal)}</div>
                      <div style={{ fontSize: '0.73rem', color: '#64748b' }}>{r.nonTunaiCount} trx</div>
                    </td>
                    <td style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'right', background: '#eff6ff', whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 800, color: '#0f172a' }}>{fmtRp(r.totalNominal)}</div>
                      <div style={{ fontSize: '0.74rem', color: '#1e40af', fontWeight: 700 }}>{r.totalCount} trx</div>
                    </td>
                    <td style={{ padding: '8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 99,
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          background: r.kesalahan > 0 ? '#fee2e2' : '#dcfce7',
                          color: r.kesalahan > 0 ? '#dc2626' : '#15803d',
                        }}
                      >
                        {r.kesalahan}
                      </span>
                    </td>
                    {periode === 'HARIAN' && (
                      <td style={{ padding: '8px 10px', border: '1px solid #e2e8f0', fontSize: '0.75rem', color: '#475569' }}>
                        {r.rincian.join(' • ') || '-'}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
