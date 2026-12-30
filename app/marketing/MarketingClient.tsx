'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  Save,
  FileSpreadsheet,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
  Lock,
  Calendar,
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import { MARKETING_KEGIATAN_LIST } from '@/lib/marketingConfig';
import RencanaKunjunganTab from './RencanaKunjunganTab';

type DailyRowState = {
  target: number;
  realisasi: number;
  hasilTindakLanjut: string;
};

type MonthlySummaryRow = {
  no: number;
  kode: string;
  label: string;
  kpiMoNo: number;
  kpiMoLabel: string;
  totalTarget: number;
  totalRealisasi: number;
  pct: number;
  jumlahHariAktif: number;
  catatanTerbaru: string;
};

type Props = {
  currentUser: { id: number; nama: string; role: string };
  isSupervisor: boolean;
  usersList: { id: number; nama: string; role: string; subKantor: string | null }[];
};

function getTodayWib(): string {
  const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const y = wib.getUTCFullYear();
  const m = String(wib.getUTCMonth() + 1).padStart(2, '0');
  const d = String(wib.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function MarketingClient({ currentUser, isSupervisor, usersList }: Props) {
  const isReadOnly = currentUser.role.toUpperCase() === 'SPI';
  const [activeTab, setActiveTab] = useState<'RENCANA' | 'REKAP_KPI'>('RENCANA');
  const [tanggal, setTanggal] = useState<string>(getTodayWib());
  const [selectedUserId, setSelectedUserId] = useState<number>(
    isSupervisor ? usersList[0]?.id || currentUser.id : currentUser.id
  );
  const [dailyMap, setDailyMap] = useState<Record<string, DailyRowState>>({});
  const [monthlySummary, setMonthlySummary] = useState<MonthlySummaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const bulanStr = tanggal.slice(0, 7);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        userId: String(selectedUserId),
        tanggal,
        bulan: bulanStr,
      });
      const res = await fetch(`/api/marketing?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat aktivitas marketing.');
      setDailyMap(data.dailyMap || {});
      setMonthlySummary(data.monthlySummary || []);
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUserId, tanggal]);

  const updateRow = (kode: string, field: keyof DailyRowState, value: any) => {
    setDailyMap((prev) => ({
      ...prev,
      [kode]: {
        target: prev[kode]?.target || 0,
        realisasi: prev[kode]?.realisasi || 0,
        hasilTindakLanjut: prev[kode]?.hasilTindakLanjut || '',
        [field]: value,
      },
    }));
  };

  const handleSave = async () => {
    if (isReadOnly) {
      toast.error('Role SPI hanya dapat melihat laporan (Read-Only).');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/marketing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUserId,
          tanggal,
          items: dailyMap,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan aktivitas marketing.');
      toast.success(json.message || 'Aktivitas Marketing tersimpan & terekap ke KPI Harian MO!');
      loadData();
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan data.');
    } finally {
      setSaving(false);
    }
  };

  const selectedUserObj = usersList.find((u) => u.id === selectedUserId);

  const handleExportExcel = () => {
    const rows = monthlySummary.map((r) => ({
      No: r.no,
      'Jenis Kegiatan': r.label,
      'Total Target (Bulan Ini)': r.totalTarget,
      'Total Realisasi (Bulan Ini)': r.totalRealisasi,
      'Pencapaian (%)': `${r.pct}%`,
      'Hari Aktif': r.jumlahHariAktif,
      'Relasi KPI MO': r.kpiMoLabel,
      'Hasil / Tindak Lanjut Terbaru': r.catatanTerbaru,
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap Marketing');
    XLSX.writeFile(wb, `Aktivitas_Marketing_${(selectedUserObj?.nama || currentUser.nama).replace(/\s+/g, '_')}_${bulanStr}.xlsx`);
    toast.success('Rekap Aktivitas Marketing Excel berhasil diunduh!');
  };

  const totalTargetHari = MARKETING_KEGIATAN_LIST.reduce((s, d) => s + (dailyMap[d.kode]?.target || 0), 0);
  const totalRealHari = MARKETING_KEGIATAN_LIST.reduce((s, d) => s + (dailyMap[d.kode]?.realisasi || 0), 0);

  return (
    <div className="container" style={{ maxWidth: '1280px', paddingBottom: '60px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ background: '#2563eb', color: 'white', padding: 10, borderRadius: 12, display: 'flex' }}>
            <Briefcase size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#0f172a' }}>
              Aktivitas Marketing Harian (MO)
            </h1>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.86rem', color: '#64748b' }}>
              Input kegiatan pemasaran harian yang otomatis terekap ke <strong>KPI Cek List Aktivitas Harian – MO</strong>
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {isReadOnly && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a', padding: '6px 12px', borderRadius: 10, fontSize: '0.8rem', fontWeight: 700 }}>
              <Lock size={14} /> Mode Lihat Saja (SPI)
            </span>
          )}
          <Link
            href="/kpi/checklist"
            className="button secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', fontSize: '0.84rem', textDecoration: 'none' }}
          >
            Lihat di KPI Checklist MO
            <ArrowRight size={14} />
          </Link>
          <button
            type="button"
            onClick={handleExportExcel}
            className="button"
            style={{ background: '#15803d', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', fontSize: '0.84rem' }}
          >
            <FileSpreadsheet size={15} />
            Ekspor Excel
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

      {/* Sync Banner */}
      <div
        style={{
          marginBottom: 16,
          padding: '10px 14px',
          borderRadius: 10,
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          color: '#166534',
          fontSize: '0.84rem',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <CheckCircle2 size={16} />
        <span>
          <strong>Terintegrasi Otomatis:</strong> Setiap angka <strong>Realisasi</strong> yang disimpan di sini langsung masuk ke tanggal yang sama pada <strong>KPI Cek List Aktivitas Harian – MARKETING OFFICER (MO)</strong>.
        </span>
      </div>

      {/* Tab Switcher */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setActiveTab('RENCANA')}
          style={{
            padding: '9px 18px',
            borderRadius: 10,
            border: 'none',
            background: activeTab === 'RENCANA' ? '#2563eb' : '#f1f5f9',
            color: activeTab === 'RENCANA' ? 'white' : '#334155',
            fontWeight: 700,
            fontSize: '0.86rem',
            cursor: 'pointer',
          }}
        >
          Pengajuan Pagi, Approval & Ricek Sore (&lt;90% Peringatan)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('REKAP_KPI')}
          style={{
            padding: '9px 18px',
            borderRadius: 10,
            border: 'none',
            background: activeTab === 'REKAP_KPI' ? '#2563eb' : '#f1f5f9',
            color: activeTab === 'REKAP_KPI' ? 'white' : '#334155',
            fontWeight: 700,
            fontSize: '0.86rem',
            cursor: 'pointer',
          }}
        >
          Rekap 8 Kegiatan Marketing (Sync KPI Harian MO)
        </button>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ padding: 14, marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Calendar size={16} color="#2563eb" />
            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#334155' }}>Tanggal:</span>
            <input
              type="date"
              className="inputField"
              style={{ width: 'auto', padding: '7px 12px' }}
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
            />
          </div>

          {isSupervisor && (
            <select
              className="inputField"
              style={{ width: 'auto', minWidth: 220, padding: '7px 12px' }}
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(Number(e.target.value))}
            >
              {usersList.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nama} ({u.role})
                </option>
              ))}
            </select>
          )}
        </div>

        <div style={{ display: 'flex', gap: 14, fontSize: '0.84rem', fontWeight: 700 }}>
          <span style={{ color: '#475569' }}>Target Hari Ini: {totalTargetHari}</span>
          <span style={{ color: '#15803d' }}>Realisasi Hari Ini: {totalRealHari}</span>
        </div>
      </div>

      {activeTab === 'RENCANA' ? (
        <RencanaKunjunganTab
          tanggal={tanggal}
          selectedUserId={selectedUserId}
          onSelectUserId={(id) => setSelectedUserId(id)}
          isSupervisor={isSupervisor}
          isReadOnly={isReadOnly}
        />
      ) : (
      <>
      {/* Table 1: Input Aktivitas Marketing Harian */}
      <div className="card" style={{ padding: 18, marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
            Input Kegiatan Marketing — Tanggal {tanggal}
          </h2>
          {!isReadOnly && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || loading}
              className="button"
              style={{ background: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 18px', fontSize: '0.86rem' }}
            >
              <Save size={16} />
              {saving ? 'Menyimpan...' : 'Simpan & Sinkron ke KPI MO'}
            </button>
          )}
        </div>

        {loading ? (
          <div style={{ color: '#64748b', padding: 12 }}>Memuat data...</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#D9E2F3', color: '#0f172a' }}>
                  <th style={{ padding: '9px 8px', border: '1px solid #cbd5e1', width: 42, textAlign: 'center' }}>No.</th>
                  <th style={{ padding: '9px 12px', border: '1px solid #cbd5e1', textAlign: 'left', minWidth: 230 }}>Jenis Kegiatan</th>
                  <th style={{ padding: '9px 8px', border: '1px solid #cbd5e1', width: 105, textAlign: 'center' }}>Target</th>
                  <th style={{ padding: '9px 8px', border: '1px solid #cbd5e1', width: 105, textAlign: 'center' }}>Realisasi</th>
                  <th style={{ padding: '9px 8px', border: '1px solid #cbd5e1', width: 85, textAlign: 'center' }}>%</th>
                  <th style={{ padding: '9px 12px', border: '1px solid #cbd5e1', textAlign: 'left', minWidth: 260 }}>Hasil / Tindak Lanjut</th>
                  <th style={{ padding: '9px 8px', border: '1px solid #cbd5e1', width: 125, textAlign: 'center' }}>Relasi KPI MO</th>
                </tr>
              </thead>
              <tbody>
                {MARKETING_KEGIATAN_LIST.map((def) => {
                  const row = dailyMap[def.kode] || { target: 0, realisasi: 0, hasilTindakLanjut: '' };
                  const pct = row.target > 0 ? Math.round((row.realisasi / row.target) * 1000) / 10 : 0;
                  return (
                    <tr key={def.kode} style={{ background: 'white' }}>
                      <td style={{ padding: '8px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>{def.no}</td>
                      <td style={{ padding: '8px 12px', border: '1px solid #e2e8f0', fontWeight: 600, color: '#0f172a' }}>{def.label}</td>
                      <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0' }}>
                        <input
                          type="number"
                          min={0}
                          disabled={isReadOnly}
                          className="inputField"
                          style={{ padding: '6px 8px', textAlign: 'center', fontSize: '0.84rem' }}
                          value={row.target || ''}
                          placeholder="0"
                          onChange={(e) => updateRow(def.kode, 'target', Number(e.target.value) || 0)}
                        />
                      </td>
                      <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0' }}>
                        <input
                          type="number"
                          min={0}
                          disabled={isReadOnly}
                          className="inputField"
                          style={{ padding: '6px 8px', textAlign: 'center', fontSize: '0.84rem', fontWeight: 700, color: '#1e3a8a', background: row.realisasi > 0 ? '#eff6ff' : 'white' }}
                          value={row.realisasi || ''}
                          placeholder="0"
                          onChange={(e) => updateRow(def.kode, 'realisasi', Number(e.target.value) || 0)}
                        />
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 800, color: pct >= 100 ? '#15803d' : pct >= 70 ? '#b45309' : '#64748b' }}>
                        {pct}%
                      </td>
                      <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0' }}>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          className="inputField"
                          style={{ padding: '6px 10px', fontSize: '0.83rem' }}
                          value={row.hasilTindakLanjut}
                          placeholder="Tulis nama prospek / hasil kunjungan / tindak lanjut..."
                          onChange={(e) => updateRow(def.kode, 'hasilTindakLanjut', e.target.value)}
                        />
                      </td>
                      <td style={{ padding: '8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                        <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 99, background: '#fef3c7', color: '#92400e', fontSize: '0.73rem', fontWeight: 700 }}>
                          {def.kpiMoLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Table 2: Rekap Bulanan Aktivitas Marketing */}
      <div className="card" style={{ padding: 18 }}>
        <h2 style={{ margin: '0 0 12px 0', fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
          Rekap Akumulasi Bulan {bulanStr} — {selectedUserObj?.nama || currentUser.nama}
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
            <thead>
              <tr style={{ background: '#0f172a', color: 'white' }}>
                <th style={{ padding: '8px 6px', border: '1px solid #334155', width: 40, textAlign: 'center' }}>No</th>
                <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'left' }}>Jenis Kegiatan</th>
                <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'center' }}>Total Target</th>
                <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'center' }}>Total Realisasi</th>
                <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'center' }}>Pencapaian</th>
                <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'center' }}>Hari Aktif</th>
                <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'left' }}>Hasil / Tindak Lanjut Terbaru</th>
              </tr>
            </thead>
            <tbody>
              {monthlySummary.map((r) => (
                <tr key={r.kode} style={{ background: 'white' }}>
                  <td style={{ padding: '7px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>{r.no}</td>
                  <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', fontWeight: 600 }}>{r.label}</td>
                  <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'center' }}>{r.totalTarget}</td>
                  <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 800, color: '#1e3a8a' }}>{r.totalRealisasi}</td>
                  <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 800, color: r.pct >= 100 ? '#15803d' : r.pct >= 70 ? '#b45309' : '#64748b' }}>
                    {r.pct}%
                  </td>
                  <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'center' }}>{r.jumlahHariAktif} hari</td>
                  <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', color: '#475569' }}>{r.catatanTerbaru}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </>
      )}
    </div>
  );
}
