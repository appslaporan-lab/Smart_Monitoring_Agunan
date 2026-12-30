'use client';

import React, { useEffect, useState } from 'react';
import {
  Target,
  Save,
  FileSpreadsheet,
  TrendingUp,
  TrendingDown,
  Users,
  Lock,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { BULAN_NAMES } from '@/lib/kpiChecklist';
import {
  DANA_ITEMS,
  KEGIATAN_ITEMS,
  KREDIT_ITEMS,
  KUALITAS_ITEMS,
  PENAGIHAN_ITEMS,
  emptyDanaData,
  emptyKegiatanData,
  emptyKreditData,
  emptyKualitasData,
  emptyPenagihanData,
  hitungNplGross,
  hitungPersen,
  type DanaMingguanData,
  type KegiatanMingguanData,
  type KreditMingguanData,
  type KualitasMingguanData,
  type PenagihanMingguanData,
} from '@/lib/moMingguanConfig';

type RekapAoRow = {
  userId: number;
  namaAo: string;
  role: string;
  subKantor: string | null;
  targetKredit: number;
  realisasiKredit: number;
  pencapaianKreditPct: number;
  nasabahBaru: number;
  targetKunjunganDebitur: number;
  realisasiKunjunganDebitur: number;
  penagihanNominal: number;
  nplGrossPct: number;
};

type Props = {
  currentUser: { id: number; nama: string; role: string };
  isSupervisor: boolean;
  moUsersList: { id: number; nama: string; role: string; subKantor: string | null }[];
};

const fmtRp = (v: number) => `Rp ${Math.round(v || 0).toLocaleString('id-ID')}`;

export default function MoMingguanClient({ currentUser, isSupervisor, moUsersList }: Props) {
  const isReadOnly = currentUser.role.toUpperCase() === 'SPI';
  const now = new Date();
  const defaultWeek = Math.min(4, Math.ceil(now.getDate() / 7));

  const [tahun, setTahun] = useState(now.getFullYear());
  const [bulan, setBulan] = useState(now.getMonth() + 1);
  const [mingguKe, setMingguKe] = useState(defaultWeek);
  const [selectedUserId, setSelectedUserId] = useState<number>(
    isSupervisor ? moUsersList[0]?.id || currentUser.id : currentUser.id
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Current week editable state
  const [kredit, setKredit] = useState<KreditMingguanData>(emptyKreditData());
  const [dana, setDana] = useState<DanaMingguanData>(emptyDanaData());
  const [kegiatan, setKegiatan] = useState<KegiatanMingguanData>(emptyKegiatanData());
  const [kualitas, setKualitas] = useState<KualitasMingguanData>(emptyKualitasData());
  const [penagihan, setPenagihan] = useState<PenagihanMingguanData>(emptyPenagihanData());
  const [catatan, setCatatan] = useState('');

  // Previous week comparison state
  const [prevPeriod, setPrevPeriod] = useState<{ tahun: number; bulan: number; mingguKe: number } | null>(null);
  const [prevExists, setPrevExists] = useState(false);
  const [prevKredit, setPrevKredit] = useState<KreditMingguanData>(emptyKreditData());
  const [prevDana, setPrevDana] = useState<DanaMingguanData>(emptyDanaData());
  const [prevKegiatan, setPrevKegiatan] = useState<KegiatanMingguanData>(emptyKegiatanData());
  const [prevKualitas, setPrevKualitas] = useState<KualitasMingguanData>(emptyKualitasData());

  // All MO summary table
  const [rekapAo, setRekapAo] = useState<RekapAoRow[]>([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        userId: String(selectedUserId),
        tahun: String(tahun),
        bulan: String(bulan),
        mingguKe: String(mingguKe),
      });
      const res = await fetch(`/api/kpi/mo-mingguan?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat laporan.');

      setKredit(data.current.kreditData);
      setDana(data.current.danaData);
      setKegiatan(data.current.kegiatanData);
      setKualitas(data.current.kualitasData);
      setPenagihan(data.current.penagihanData);
      setCatatan(data.current.catatan || '');

      setPrevPeriod(data.previous.period);
      setPrevExists(data.previous.exists);
      setPrevKredit(data.previous.kreditData);
      setPrevDana(data.previous.danaData);
      setPrevKegiatan(data.previous.kegiatanData);
      setPrevKualitas(data.previous.kualitasData);

      setRekapAo(data.rekapAo || []);
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUserId, tahun, bulan, mingguKe]);

  const handleSave = async () => {
    if (isReadOnly) {
      toast.error('Role SPI hanya dapat melihat laporan (Read-Only).');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/kpi/mo-mingguan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUserId,
          tahun,
          bulan,
          mingguKe,
          kreditData: kredit,
          danaData: dana,
          kegiatanData: kegiatan,
          kualitasData: kualitas,
          penagihanData: penagihan,
          catatan,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan laporan.');
      toast.success(`Laporan Target Mingguan MO (Minggu ${mingguKe} ${BULAN_NAMES[bulan - 1]} ${tahun}) berhasil disimpan!`);
      loadData();
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan laporan.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      const params = new URLSearchParams({
        userId: String(selectedUserId),
        tahun: String(tahun),
        bulan: String(bulan),
        mingguKe: String(mingguKe),
      });
      const res = await fetch(`/api/kpi/mo-mingguan/export?${params.toString()}`);
      if (!res.ok) throw new Error('Gagal mengekspor Excel.');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Laporan_Target_Mingguan_MO_Mgg${mingguKe}_${BULAN_NAMES[bulan - 1]}_${tahun}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Laporan Target Mingguan MO (F4 Landscape) berhasil diunduh!');
    } catch (err: any) {
      toast.error(err.message || 'Gagal mengekspor Excel.');
    }
  };

  const renderDiffBadge = (diff: number, unit: 'rp' | 'orang' | 'rekening' | 'pct', invertColor = false) => {
    const isPositive = diff > 0;
    const isNegative = diff < 0;
    const good = invertColor ? isNegative : isPositive;
    const bad = invertColor ? isPositive : isNegative;
    const color = good ? '#15803d' : bad ? '#dc2626' : '#64748b';
    const bg = good ? '#dcfce7' : bad ? '#fee2e2' : '#f1f5f9';
    const formatted =
      unit === 'rp'
        ? `${diff > 0 ? '+' : diff < 0 ? '-' : ''}${fmtRp(Math.abs(diff))}`
        : unit === 'pct'
        ? `${diff > 0 ? '+' : ''}${diff.toFixed(2)}%`
        : `${diff > 0 ? '+' : ''}${diff} ${unit}`;

    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 3,
          padding: '2px 7px',
          borderRadius: 99,
          fontSize: '0.75rem',
          fontWeight: 700,
          background: bg,
          color,
          whiteSpace: 'nowrap',
        }}
      >
        {isPositive && <TrendingUp size={12} />}
        {isNegative && <TrendingDown size={12} />}
        {formatted}
      </span>
    );
  };

  const prevNpl = hitungNplGross(prevKualitas);
  const curNpl = hitungNplGross(kualitas);
  const diffNpl = Math.round((curNpl - prevNpl) * 100) / 100;

  return (
    <div className="container" style={{ maxWidth: '1340px', paddingBottom: '60px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ background: '#2563eb', color: 'white', padding: 10, borderRadius: 12, display: 'flex' }}>
            <Target size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#0f172a' }}>
              Laporan Pencapaian Target Mingguan MO
            </h1>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.86rem', color: '#64748b' }}>
              Target & Realisasi Kredit, Tabungan, Deposito, Kunjungan Calon Debitur, Kualitas NPL & Penagihan (Perbandingan Minggu Lalu vs Minggu Ini)
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {isReadOnly && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a', padding: '6px 12px', borderRadius: 10, fontSize: '0.8rem', fontWeight: 700 }}>
              <Lock size={14} /> Mode Lihat Saja (SPI)
            </span>
          )}
          {!isReadOnly && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="button"
              style={{ background: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', fontSize: '0.85rem' }}
            >
              <Save size={16} />
              {saving ? 'Menyimpan...' : 'Simpan Laporan Mingguan'}
            </button>
          )}
          <button
            type="button"
            onClick={handleExportExcel}
            className="button"
            style={{ background: '#15803d', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', fontSize: '0.85rem' }}
          >
            <FileSpreadsheet size={16} />
            Ekspor Excel (F4)
          </button>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="button secondary"
            style={{ padding: '8px 10px' }}
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ padding: 14, marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <select className="inputField" style={{ width: 'auto', padding: '7px 12px' }} value={mingguKe} onChange={(e) => setMingguKe(Number(e.target.value))}>
            {[1, 2, 3, 4, 5].map((w) => (
              <option key={w} value={w}>Minggu {w}</option>
            ))}
          </select>

          <select className="inputField" style={{ width: 'auto', padding: '7px 12px' }} value={bulan} onChange={(e) => setBulan(Number(e.target.value))}>
            {BULAN_NAMES.map((m, idx) => (
              <option key={idx + 1} value={idx + 1}>{m}</option>
            ))}
          </select>

          <select className="inputField" style={{ width: 'auto', padding: '7px 12px' }} value={tahun} onChange={(e) => setTahun(Number(e.target.value))}>
            {[2025, 2026, 2027, 2028].map((yr) => (
              <option key={yr} value={yr}>Tahun {yr}</option>
            ))}
          </select>

          {isSupervisor && (
            <select
              className="inputField"
              style={{ width: 'auto', minWidth: 220, padding: '7px 12px' }}
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(Number(e.target.value))}
            >
              {moUsersList.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nama} ({u.role})
                </option>
              ))}
            </select>
          )}
        </div>

        {prevPeriod && (
          <div style={{ fontSize: '0.8rem', color: prevExists ? '#1e40af' : '#64748b', background: prevExists ? '#eff6ff' : '#f8fafc', padding: '6px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontWeight: 600 }}>
            Pembanding Minggu Lalu: Minggu {prevPeriod.mingguKe} {BULAN_NAMES[prevPeriod.bulan - 1]} {prevPeriod.tahun}{' '}
            {prevExists ? '(Data tersedia ✓)' : '(Belum ada data)'}
          </div>
        )}
      </div>

      {loading ? (
        <div className="card" style={{ padding: 24, color: '#64748b' }}>Memuat laporan mingguan MO...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* 1. PENCAPAIAN TARGET KREDIT MINGGUAN */}
          <div className="card" style={{ padding: 16 }}>
            <h2 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: 800, color: '#1e3a8a' }}>
              1. Pencapaian Target Kredit Mingguan
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                <thead>
                  <tr style={{ background: '#D9E2F3', color: '#0f172a' }}>
                    <th style={{ padding: '8px 6px', border: '1px solid #cbd5e1', width: 40, textAlign: 'center' }}>No</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'left', minWidth: 210 }}>Uraian</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center', minWidth: 140 }}>Target Mingguan</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center', minWidth: 130 }}>Realisasi Mgg Lalu</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center', minWidth: 140 }}>Realisasi Mgg Ini</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center', minWidth: 130 }}>Perubahan</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center', width: 100 }}>Pencapaian</th>
                  </tr>
                </thead>
                <tbody>
                  {KREDIT_ITEMS.map((item) => {
                    const cur = kredit[item.key];
                    const prv = prevKredit[item.key];
                    const diff = (cur.realisasi || 0) - (prv.realisasi || 0);
                    const pct = hitungPersen(cur.realisasi, cur.target);
                    return (
                      <tr key={item.key}>
                        <td style={{ padding: '7px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>{item.no}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', fontWeight: 600 }}>
                          {item.label} <span style={{ color: '#64748b', fontSize: '0.75rem' }}>({item.unit === 'rp' ? 'Rp' : item.unit})</span>
                        </td>
                        <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0' }}>
                          <input
                            type="number"
                            disabled={isReadOnly}
                            className="inputField"
                            style={{ padding: '5px 8px', textAlign: 'right', fontSize: '0.82rem' }}
                            value={cur.target || ''}
                            placeholder="0"
                            onChange={(e) =>
                              setKredit((prev) => ({
                                ...prev,
                                [item.key]: { ...prev[item.key], target: Number(e.target.value) || 0 },
                              }))
                            }
                          />
                        </td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'right', color: '#475569', background: '#f8fafc' }}>
                          {item.unit === 'rp' ? fmtRp(prv.realisasi) : `${prv.realisasi} ${item.unit}`}
                        </td>
                        <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0' }}>
                          <input
                            type="number"
                            disabled={isReadOnly}
                            className="inputField"
                            style={{ padding: '5px 8px', textAlign: 'right', fontSize: '0.82rem' }}
                            value={cur.realisasi || ''}
                            placeholder="0"
                            onChange={(e) =>
                              setKredit((prev) => ({
                                ...prev,
                                [item.key]: { ...prev[item.key], realisasi: Number(e.target.value) || 0 },
                              }))
                            }
                          />
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                          {renderDiffBadge(diff, item.unit)}
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 800, color: pct >= 100 ? '#15803d' : pct >= 70 ? '#b45309' : '#dc2626' }}>
                          {pct}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. PENCAPAIAN TARGET TABUNGAN & DEPOSITO */}
          <div className="card" style={{ padding: 16 }}>
            <h2 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: 800, color: '#1e3a8a' }}>
              2. Pencapaian Target Tabungan & Deposito Mingguan
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                <thead>
                  <tr style={{ background: '#D9E2F3', color: '#0f172a' }}>
                    <th style={{ padding: '8px 6px', border: '1px solid #cbd5e1', width: 40, textAlign: 'center' }}>No</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'left', minWidth: 210 }}>Uraian</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center', minWidth: 140 }}>Target</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center', minWidth: 130 }}>Realisasi Mgg Lalu</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center', minWidth: 140 }}>Realisasi Mgg Ini</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center', minWidth: 130 }}>Perubahan</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center', width: 100 }}>Pencapaian</th>
                  </tr>
                </thead>
                <tbody>
                  {DANA_ITEMS.map((item) => {
                    const cur = dana[item.key];
                    const prv = prevDana[item.key];
                    const diff = (cur.realisasi || 0) - (prv.realisasi || 0);
                    const pct = hitungPersen(cur.realisasi, cur.target);
                    return (
                      <tr key={item.key}>
                        <td style={{ padding: '7px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>{item.no}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', fontWeight: 600 }}>
                          {item.label} <span style={{ color: '#64748b', fontSize: '0.75rem' }}>({item.unit === 'rp' ? 'Rp' : item.unit})</span>
                        </td>
                        <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0' }}>
                          <input
                            type="number"
                            disabled={isReadOnly}
                            className="inputField"
                            style={{ padding: '5px 8px', textAlign: 'right', fontSize: '0.82rem' }}
                            value={cur.target || ''}
                            placeholder="0"
                            onChange={(e) =>
                              setDana((prev) => ({
                                ...prev,
                                [item.key]: { ...prev[item.key], target: Number(e.target.value) || 0 },
                              }))
                            }
                          />
                        </td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'right', color: '#475569', background: '#f8fafc' }}>
                          {item.unit === 'rp' ? fmtRp(prv.realisasi) : `${prv.realisasi} ${item.unit}`}
                        </td>
                        <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0' }}>
                          <input
                            type="number"
                            disabled={isReadOnly}
                            className="inputField"
                            style={{ padding: '5px 8px', textAlign: 'right', fontSize: '0.82rem' }}
                            value={cur.realisasi || ''}
                            placeholder="0"
                            onChange={(e) =>
                              setDana((prev) => ({
                                ...prev,
                                [item.key]: { ...prev[item.key], realisasi: Number(e.target.value) || 0 },
                              }))
                            }
                          />
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                          {renderDiffBadge(diff, item.unit)}
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 800, color: pct >= 100 ? '#15803d' : pct >= 70 ? '#b45309' : '#dc2626' }}>
                          {pct}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. AKTIVITAS KUNJUNGAN CALON DEBITUR & PEMASARAN */}
          <div className="card" style={{ padding: 16 }}>
            <h2 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: 800, color: '#1e3a8a' }}>
              3. Aktivitas Kunjungan Calon Debitur & Pemasaran Mingguan
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                <thead>
                  <tr style={{ background: '#D9E2F3', color: '#0f172a' }}>
                    <th style={{ padding: '8px 6px', border: '1px solid #cbd5e1', width: 40, textAlign: 'center' }}>No</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'left', minWidth: 200 }}>Jenis Kegiatan</th>
                    <th style={{ padding: '8px 8px', border: '1px solid #cbd5e1', textAlign: 'center', width: 95 }}>Target</th>
                    <th style={{ padding: '8px 8px', border: '1px solid #cbd5e1', textAlign: 'center', width: 95 }}>Mgg Lalu</th>
                    <th style={{ padding: '8px 8px', border: '1px solid #cbd5e1', textAlign: 'center', width: 95 }}>Realisasi</th>
                    <th style={{ padding: '8px 8px', border: '1px solid #cbd5e1', textAlign: 'center', width: 85 }}>%</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'left', minWidth: 230 }}>Hasil / Tindak Lanjut</th>
                  </tr>
                </thead>
                <tbody>
                  {KEGIATAN_ITEMS.map((item) => {
                    const cur = kegiatan[item.key];
                    const prv = prevKegiatan[item.key];
                    const pct = hitungPersen(cur.realisasi, cur.target);
                    return (
                      <tr key={item.key}>
                        <td style={{ padding: '7px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>{item.no}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', fontWeight: 600 }}>{item.label}</td>
                        <td style={{ padding: '5px 6px', border: '1px solid #e2e8f0' }}>
                          <input
                            type="number"
                            disabled={isReadOnly}
                            className="inputField"
                            style={{ padding: '5px 6px', textAlign: 'center', fontSize: '0.82rem' }}
                            value={cur.target || ''}
                            placeholder="0"
                            onChange={(e) =>
                              setKegiatan((prev) => ({
                                ...prev,
                                [item.key]: { ...prev[item.key], target: Number(e.target.value) || 0 },
                              }))
                            }
                          />
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center', color: '#475569', background: '#f8fafc' }}>
                          {prv.realisasi}
                        </td>
                        <td style={{ padding: '5px 6px', border: '1px solid #e2e8f0' }}>
                          <input
                            type="number"
                            disabled={isReadOnly}
                            className="inputField"
                            style={{ padding: '5px 6px', textAlign: 'center', fontSize: '0.82rem' }}
                            value={cur.realisasi || ''}
                            placeholder="0"
                            onChange={(e) =>
                              setKegiatan((prev) => ({
                                ...prev,
                                [item.key]: { ...prev[item.key], realisasi: Number(e.target.value) || 0 },
                              }))
                            }
                          />
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 800, color: pct >= 100 ? '#15803d' : pct >= 70 ? '#b45309' : '#dc2626' }}>
                          {pct}%
                        </td>
                        <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0' }}>
                          <input
                            type="text"
                            disabled={isReadOnly}
                            className="inputField"
                            style={{ padding: '5px 8px', fontSize: '0.82rem' }}
                            value={cur.hasil}
                            placeholder="Tulis hasil / tindak lanjut..."
                            onChange={(e) =>
                              setKegiatan((prev) => ({
                                ...prev,
                                [item.key]: { ...prev[item.key], hasil: e.target.value },
                              }))
                            }
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 4. KUALITAS KREDIT & PERBANDINGAN NPL MINGGUAN */}
          <div className="card" style={{ padding: 16 }}>
            <h2 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: 800, color: '#1e3a8a' }}>
              4. Kualitas Kredit & Perbandingan Mingguan (NPL Gross)
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                <thead>
                  <tr style={{ background: '#D9E2F3', color: '#0f172a' }}>
                    <th style={{ padding: '8px 6px', border: '1px solid #cbd5e1', width: 40, textAlign: 'center' }}>No</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'left', minWidth: 220 }}>Indikator</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center', minWidth: 150 }}>Minggu Lalu</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center', minWidth: 160 }}>Minggu Ini (Rp)</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center', minWidth: 150 }}>Perubahan</th>
                  </tr>
                </thead>
                <tbody>
                  {KUALITAS_ITEMS.map((item) => {
                    const pVal = Number(prevKualitas[item.key]) || 0;
                    const cVal = Number(kualitas[item.key]) || 0;
                    const diff = cVal - pVal;
                    const isBadWhenUp = ['kreditDpk', 'kreditKurangLancar', 'kreditDiragukan', 'kreditMacet'].includes(item.key);
                    return (
                      <tr key={item.key}>
                        <td style={{ padding: '7px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>{item.no}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', fontWeight: 600 }}>{item.label}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'right', color: '#475569', background: '#f8fafc' }}>
                          {fmtRp(pVal)}
                        </td>
                        <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0' }}>
                          <input
                            type="number"
                            disabled={isReadOnly}
                            className="inputField"
                            style={{ padding: '5px 8px', textAlign: 'right', fontSize: '0.82rem' }}
                            value={cVal || ''}
                            placeholder="0"
                            onChange={(e) =>
                              setKualitas((prev) => ({
                                ...prev,
                                [item.key]: Number(e.target.value) || 0,
                              }))
                            }
                          />
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                          {renderDiffBadge(diff, 'rp', isBadWhenUp)}
                        </td>
                      </tr>
                    );
                  })}
                  <tr style={{ background: '#fef3c7', fontWeight: 800 }}>
                    <td style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'center' }}>7</td>
                    <td style={{ padding: '8px 10px', border: '1px solid #cbd5e1' }}>Rasio NPL Gross (Otomatis: (KL+D+M) / Total OS)</td>
                    <td style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center' }}>{prevNpl}%</td>
                    <td style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center', color: curNpl <= 5 ? '#15803d' : '#dc2626', fontSize: '0.95rem' }}>
                      {curNpl}%
                    </td>
                    <td style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center' }}>
                      {renderDiffBadge(diffNpl, 'pct', true)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 5. PENAGIHAN & PENANGANAN KREDIT BERMASALAH */}
          <div className="card" style={{ padding: 16 }}>
            <h2 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: 800, color: '#1e3a8a' }}>
              5. Aktivitas Penagihan & Penanganan Kredit Bermasalah
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                <thead>
                  <tr style={{ background: '#D9E2F3', color: '#0f172a' }}>
                    <th style={{ padding: '8px 6px', border: '1px solid #cbd5e1', width: 40, textAlign: 'center' }}>No</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'left', minWidth: 210 }}>Kegiatan</th>
                    <th style={{ padding: '8px 8px', border: '1px solid #cbd5e1', textAlign: 'center', width: 120 }}>Jumlah Debitur</th>
                    <th style={{ padding: '8px 8px', border: '1px solid #cbd5e1', textAlign: 'center', width: 160 }}>Nominal (Rp)</th>
                    <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'left', minWidth: 240 }}>Hasil</th>
                  </tr>
                </thead>
                <tbody>
                  {PENAGIHAN_ITEMS.map((item) => {
                    const cur = penagihan[item.key];
                    return (
                      <tr key={item.key}>
                        <td style={{ padding: '7px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>{item.no}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', fontWeight: 600 }}>{item.label}</td>
                        <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0' }}>
                          <input
                            type="number"
                            disabled={isReadOnly}
                            className="inputField"
                            style={{ padding: '5px 8px', textAlign: 'center', fontSize: '0.82rem' }}
                            value={cur.jumlahDebitur || ''}
                            placeholder="0"
                            onChange={(e) =>
                              setPenagihan((prev) => ({
                                ...prev,
                                [item.key]: { ...prev[item.key], jumlahDebitur: Number(e.target.value) || 0 },
                              }))
                            }
                          />
                        </td>
                        <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0' }}>
                          <input
                            type="number"
                            disabled={isReadOnly}
                            className="inputField"
                            style={{ padding: '5px 8px', textAlign: 'right', fontSize: '0.82rem' }}
                            value={cur.nominal || ''}
                            placeholder="0"
                            onChange={(e) =>
                              setPenagihan((prev) => ({
                                ...prev,
                                [item.key]: { ...prev[item.key], nominal: Number(e.target.value) || 0 },
                              }))
                            }
                          />
                        </td>
                        <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0' }}>
                          <input
                            type="text"
                            disabled={isReadOnly}
                            className="inputField"
                            style={{ padding: '5px 8px', fontSize: '0.82rem' }}
                            value={cur.hasil}
                            placeholder="Tulis hasil penanganan..."
                            onChange={(e) =>
                              setPenagihan((prev) => ({
                                ...prev,
                                [item.key]: { ...prev[item.key], hasil: e.target.value },
                              }))
                            }
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: 12 }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                Catatan Evaluasi & Rencana Minggu Depan
              </label>
              <textarea
                className="inputField"
                rows={2}
                disabled={isReadOnly}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Kendala lapangan, strategi pencapaian target minggu depan..."
              />
            </div>
          </div>

          {/* 6. REKAPITULASI PERBANDINGAN ANTAR MO / AO */}
          <div className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Users size={18} color="#2563eb" />
              <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#1e3a8a' }}>
                6. Rekapitulasi Pencapaian Antar MO / AO (Minggu {mingguKe} — {BULAN_NAMES[bulan - 1]} {tahun})
              </h2>
            </div>
            {rekapAo.length === 0 ? (
              <div style={{ color: '#64748b', fontSize: '0.84rem' }}>
                Belum ada laporan MO yang tersimpan untuk Minggu {mingguKe} {BULAN_NAMES[bulan - 1]} {tahun}.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                  <thead>
                    <tr style={{ background: '#0f172a', color: 'white' }}>
                      <th style={{ padding: '8px 6px', border: '1px solid #334155', width: 40, textAlign: 'center' }}>No</th>
                      <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'left' }}>Nama MO / AO</th>
                      <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'right' }}>Target Kredit</th>
                      <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'right' }}>Realisasi Kredit</th>
                      <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'center' }}>% Kredit</th>
                      <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'center' }}>Nasabah Baru</th>
                      <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'center' }}>Kunjungan Calon Deb.</th>
                      <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'right' }}>Penagihan</th>
                      <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'center' }}>NPL Gross</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rekapAo.map((row, idx) => (
                      <tr key={row.userId} style={{ background: row.userId === selectedUserId ? '#eff6ff' : 'white' }}>
                        <td style={{ padding: '7px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>{idx + 1}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', fontWeight: 700 }}>{row.namaAo}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'right' }}>{fmtRp(row.targetKredit)}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 700 }}>{fmtRp(row.realisasiKredit)}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 800, color: row.pencapaianKreditPct >= 100 ? '#15803d' : '#b45309' }}>
                          {row.pencapaianKreditPct}%
                        </td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>{row.nasabahBaru}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>
                          {row.realisasiKunjunganDebitur} / {row.targetKunjunganDebitur}
                        </td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'right' }}>{fmtRp(row.penagihanNominal)}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700, color: row.nplGrossPct <= 5 ? '#15803d' : '#dc2626' }}>
                          {row.nplGrossPct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
