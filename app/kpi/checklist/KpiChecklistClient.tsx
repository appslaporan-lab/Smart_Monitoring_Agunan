'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { ClipboardCheck, FileSpreadsheet, RefreshCw, Check, X, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import {
  BULAN_NAMES,
  CHECKLIST_DATA,
  KATEGORI_ROLE_META,
  PERIODE_TIPE_META,
  getDefaultChecklistKategori,
  getPeriodColumns,
  type KategoriRoleKey,
  type PeriodeTipeKey,
} from '@/lib/kpiChecklist';

type EntryMap = Record<string, 'CHECK' | 'CROSS'>; // key: `${kegiatanNo}_${kolomKe}`

type Props = {
  currentUser: { id: number; nama: string; role: string };
  isSupervisor: boolean;
  usersList: { id: number; nama: string; role: string; kantor?: string | null; subKantor: string | null }[];
  defaultKategori: KategoriRoleKey;
  initialTahun: number;
  initialBulan: number;
  initialEntries: { kegiatanNo: number; kolomKe: number; status: string; catatan: string | null }[];
};

export default function KpiChecklistClient({
  currentUser,
  isSupervisor,
  usersList,
  defaultKategori,
  initialTahun,
  initialBulan,
  initialEntries,
}: Props) {
  const isReadOnly = currentUser.role.toUpperCase() === 'SPI';
  const canSwitchAllRoles = ['SUPERADMIN', 'DIREKTUR', 'DIREKSI'].includes(currentUser.role.toUpperCase());

  const [kategoriRole, setKategoriRole] = useState<KategoriRoleKey>(defaultKategori);
  const [periodeTipe, setPeriodeTipe] = useState<PeriodeTipeKey>('HARIAN');
  const [tahun, setTahun] = useState<number>(initialTahun);
  const [bulan, setBulan] = useState<number>(initialBulan);
  const [selectedUserId, setSelectedUserId] = useState<number>(currentUser.id);
  const [loading, setLoading] = useState(false);

  const [entriesMap, setEntriesMap] = useState<EntryMap>(() => {
    const map: EntryMap = {};
    for (const e of initialEntries) {
      if (e.status === 'CHECK' || e.status === 'CROSS') {
        map[`${e.kegiatanNo}_${e.kolomKe}`] = e.status;
      }
    }
    return map;
  });

  const fetchEntries = async (
    uId = selectedUserId,
    kat = kategoriRole,
    per = periodeTipe,
    yr = tahun,
    mo = bulan
  ) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        userId: String(uId),
        kategoriRole: kat,
        periodeTipe: per,
        tahun: String(yr),
        bulan: String(mo),
      });
      const res = await fetch(`/api/kpi/checklist?${params.toString()}`);
      if (!res.ok) throw new Error('Gagal memuat data checklist.');
      const data = await res.json();
      const nextMap: EntryMap = {};
      for (const e of data.entries || []) {
        if (e.status === 'CHECK' || e.status === 'CROSS') {
          nextMap[`${e.kegiatanNo}_${e.kolomKe}`] = e.status;
        }
      }
      setEntriesMap(nextMap);
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat checklist.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries(selectedUserId, kategoriRole, periodeTipe, tahun, bulan);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUserId, kategoriRole, periodeTipe, tahun, bulan]);

  const activities = useMemo(() => {
    return CHECKLIST_DATA[kategoriRole]?.[periodeTipe] || [];
  }, [kategoriRole, periodeTipe]);

  const periodCols = useMemo(() => {
    return getPeriodColumns(periodeTipe, tahun);
  }, [periodeTipe, tahun]);

  const handleToggleCell = async (kegiatanNo: number, kolomKe: number) => {
    if (isReadOnly) {
      toast.error('Role SPI hanya dapat melihat laporan (Read-Only).');
      return;
    }

    const key = `${kegiatanNo}_${kolomKe}`;
    const current = entriesMap[key];
    const nextStatus: 'CHECK' | 'CROSS' | '' =
      !current ? 'CHECK' : current === 'CHECK' ? 'CROSS' : '';

    // Optimistic update
    setEntriesMap((prev) => {
      const copy = { ...prev };
      if (nextStatus === '') delete copy[key];
      else copy[key] = nextStatus;
      return copy;
    });

    try {
      const res = await fetch('/api/kpi/checklist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUserId,
          kategoriRole,
          periodeTipe,
          tahun,
          bulan: periodeTipe === 'HARIAN' || periodeTipe === 'MINGGUAN' ? bulan : 0,
          kegiatanNo,
          kolomKe,
          status: nextStatus,
        }),
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || 'Gagal menyimpan.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan perubahan.');
      fetchEntries();
    }
  };

  // Stats
  const stats = useMemo(() => {
    let checkCount = 0;
    let crossCount = 0;
    for (const act of activities) {
      for (const col of periodCols) {
        const st = entriesMap[`${act.no}_${col.key}`];
        if (st === 'CHECK') checkCount += 1;
        else if (st === 'CROSS') crossCount += 1;
      }
    }
    const totalFilled = checkCount + crossCount;
    const pct = totalFilled > 0 ? Math.round((checkCount / totalFilled) * 100) : 0;
    return { checkCount, crossCount, totalFilled, pct };
  }, [activities, periodCols, entriesMap]);

  const selectedUserObj = usersList.find((u) => u.id === selectedUserId);

  const handleExportExcel = () => {
    const katMeta = KATEGORI_ROLE_META[kategoriRole];
    const perMeta = PERIODE_TIPE_META[periodeTipe];
    const title = `CEK LIST AKTIVITAS ${perMeta.label.toUpperCase()} – ${katMeta.titleSuffix}`;
    const subtitle =
      periodeTipe === 'HARIAN' || periodeTipe === 'MINGGUAN'
        ? `TAHUN ${tahun} | BULAN ${BULAN_NAMES[bulan - 1].toUpperCase()} | PERIODE PEMANTAUAN: ${perMeta.label.toUpperCase()}`
        : `TAHUN ${tahun} | PERIODE PEMANTAUAN: ${perMeta.label.toUpperCase()}`;

    const aoa: any[][] = [
      [title],
      [subtitle],
      ['NO', 'KEGIATAN', 'URAIAN PELAKSANAAN / STANDAR MINIMUM', 'OUTPUT / BUKTI KERJA', ...periodCols.map((c) => c.label)],
    ];

    for (const act of activities) {
      const rowCells = periodCols.map((c) => {
        const st = entriesMap[`${act.no}_${c.key}`];
        return st === 'CHECK' ? '√' : st === 'CROSS' ? 'X' : '';
      });
      aoa.push([act.no, act.kegiatan, act.uraian, act.output, ...rowCells]);
    }

    aoa.push([]);
    aoa.push([
      'Petunjuk: Isi tanda √ pada periode kegiatan telah dilaksanakan, X jika belum/tidak terlaksana, dan lengkapi catatan/bukti kerja pada dokumen pendukung.',
    ]);
    aoa.push([]);
    aoa.push(['Petugas/Pelaksana,', '', '', '', 'Mengetahui,']);
    aoa.push([]);
    aoa.push([`(${selectedUserObj?.nama || currentUser.nama})`, '', '', '', '(........................................)']);

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, perMeta.label);
    XLSX.writeFile(wb, `CekList_Aktivitas_${perMeta.label}_${katMeta.key}_${tahun}.xlsx`);
    toast.success('File Excel berhasil diunduh!');
  };

  return (
    <div className="container" style={{ maxWidth: '1380px', paddingBottom: '60px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ background: '#2563eb', color: 'white', padding: 10, borderRadius: 12, display: 'flex' }}>
            <ClipboardCheck size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#0f172a' }}>
              Cek List Aktivitas KPI
            </h1>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.86rem', color: '#64748b' }}>
              Pemantauan kegiatan Harian, Mingguan, Bulanan, Semesteran, dan Tahunan
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {isReadOnly && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: '#fef3c7',
                color: '#92400e',
                border: '1px solid #fde68a',
                padding: '6px 12px',
                borderRadius: 10,
                fontSize: '0.8rem',
                fontWeight: 700,
              }}
            >
              <Lock size={14} />
              Mode Lihat Saja (SPI)
            </span>
          )}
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
            onClick={() => fetchEntries()}
            disabled={loading}
            className="button secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', fontSize: '0.85rem' }}
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {/* Role Category Banner / Switcher */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 14,
          background: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: 12,
          padding: '10px 16px',
        }}
      >
        <div style={{ fontSize: '0.88rem', color: '#1e40af', fontWeight: 700 }}>
          Checklist Jabatan: {KATEGORI_ROLE_META[kategoriRole].titleSuffix}
        </div>
        {canSwitchAllRoles && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>Lihat Jabatan Lain:</span>
            <select
              className="inputField"
              style={{ width: 'auto', minWidth: 220, padding: '6px 10px', fontSize: '0.84rem', background: 'white' }}
              value={kategoriRole}
              onChange={(e) => setKategoriRole(e.target.value as KategoriRoleKey)}
            >
              {(Object.keys(KATEGORI_ROLE_META) as KategoriRoleKey[]).map((key) => (
                <option key={key} value={key}>
                  {KATEGORI_ROLE_META[key].label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Period Tabs + Filters */}
      <div className="card" style={{ padding: 16, marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          {/* 5 Period Tabs */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(Object.keys(PERIODE_TIPE_META) as PeriodeTipeKey[]).map((pKey) => {
              const active = periodeTipe === pKey;
              return (
                <button
                  key={pKey}
                  type="button"
                  onClick={() => setPeriodeTipe(pKey)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: 8,
                    border: 'none',
                    background: active ? '#0f172a' : '#f1f5f9',
                    color: active ? 'white' : '#475569',
                    fontWeight: 600,
                    fontSize: '0.84rem',
                    cursor: 'pointer',
                  }}
                >
                  {PERIODE_TIPE_META[pKey].label}
                </button>
              );
            })}
          </div>

          {/* Year, Month, User selectors */}
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {(periodeTipe === 'HARIAN' || periodeTipe === 'MINGGUAN') && (
              <select
                className="inputField"
                style={{ width: 'auto', padding: '7px 12px', fontSize: '0.85rem' }}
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

            <select
              className="inputField"
              style={{ width: 'auto', padding: '7px 12px', fontSize: '0.85rem' }}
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
              <select
                className="inputField"
                style={{ width: 'auto', minWidth: 210, padding: '7px 12px', fontSize: '0.85rem' }}
                value={selectedUserId}
                onChange={(e) => {
                  const nextId = Number(e.target.value);
                  setSelectedUserId(nextId);
                  const emp = usersList.find((u) => u.id === nextId);
                  if (emp) {
                    setKategoriRole(getDefaultChecklistKategori(emp.role, emp.kantor, emp.subKantor));
                  }
                }}
              >
                {usersList.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nama} ({u.role})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Legend & Stats */}
        <div
          style={{
            marginTop: 14,
            paddingTop: 12,
            borderTop: '1px solid #f1f5f9',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            fontSize: '0.82rem',
          }}
        >
          <div style={{ color: '#475569' }}>
            Klik kolom periode untuk menandai: <strong style={{ color: '#16a34a' }}>√ Terlaksana</strong> →{' '}
            <strong style={{ color: '#dc2626' }}>X Belum/Tidak Terlaksana</strong> → <strong>Kosong</strong>
          </div>
          <div style={{ display: 'flex', gap: 14, fontWeight: 700 }}>
            <span style={{ color: '#16a34a' }}>√ Terlaksana: {stats.checkCount}</span>
            <span style={{ color: '#dc2626' }}>X Tidak: {stats.crossCount}</span>
            <span style={{ color: '#2563eb' }}>Kepatuhan: {stats.pct}%</span>
          </div>
        </div>
      </div>

      {/* Checklist Matrix Table */}
      <div className="card" style={{ padding: 16 }}>
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0f172a' }}>
            CEK LIST AKTIVITAS {PERIODE_TIPE_META[periodeTipe].label.toUpperCase()} –{' '}
            {KATEGORI_ROLE_META[kategoriRole].titleSuffix}
          </div>
          <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: 2 }}>
            TAHUN {tahun}
            {(periodeTipe === 'HARIAN' || periodeTipe === 'MINGGUAN') && ` | BULAN ${BULAN_NAMES[bulan - 1].toUpperCase()}`}
            {` | PERIODE PEMANTAUAN: ${PERIODE_TIPE_META[periodeTipe].label.toUpperCase()}`}
          </div>
        </div>

        <div style={{ overflowX: 'auto', border: '1px solid #cbd5e1', borderRadius: 8 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
            <thead>
              <tr style={{ background: '#D9E2F3', color: '#0f172a' }}>
                <th style={{ border: '1px solid #cbd5e1', padding: '8px 6px', width: 38, textAlign: 'center' }}>NO</th>
                <th style={{ border: '1px solid #cbd5e1', padding: '8px 10px', minWidth: 190, textAlign: 'left' }}>KEGIATAN</th>
                <th style={{ border: '1px solid #cbd5e1', padding: '8px 10px', minWidth: 260, textAlign: 'left' }}>
                  URAIAN PELAKSANAAN / STANDAR MINIMUM
                </th>
                <th style={{ border: '1px solid #cbd5e1', padding: '8px 10px', minWidth: 160, textAlign: 'left' }}>
                  OUTPUT / BUKTI KERJA
                </th>
                {periodCols.map((col) => (
                  <th
                    key={col.key}
                    style={{
                      border: '1px solid #cbd5e1',
                      padding: '8px 4px',
                      minWidth: periodeTipe === 'HARIAN' ? 32 : 82,
                      textAlign: 'center',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activities.map((act) => (
                <tr key={act.no} style={{ background: 'white' }}>
                  <td style={{ border: '1px solid #e2e8f0', padding: '8px 6px', textAlign: 'center', fontWeight: 700 }}>
                    {act.no}
                  </td>
                  <td style={{ border: '1px solid #e2e8f0', padding: '8px 10px', fontWeight: 600, color: '#0f172a' }}>
                    {act.kegiatan}
                  </td>
                  <td style={{ border: '1px solid #e2e8f0', padding: '8px 10px', color: '#334155', lineHeight: 1.4 }}>
                    {act.uraian}
                  </td>
                  <td style={{ border: '1px solid #e2e8f0', padding: '8px 10px', color: '#475569' }}>
                    {act.output}
                  </td>
                  {periodCols.map((col) => {
                    const status = entriesMap[`${act.no}_${col.key}`] || '';
                    return (
                      <td
                        key={col.key}
                        onClick={() => handleToggleCell(act.no, col.key)}
                        style={{
                          border: '1px solid #e2e8f0',
                          padding: 0,
                          textAlign: 'center',
                          cursor: isReadOnly ? 'default' : 'pointer',
                          background:
                            status === 'CHECK'
                              ? '#dcfce7'
                              : status === 'CROSS'
                              ? '#fee2e2'
                              : 'white',
                          color:
                            status === 'CHECK'
                              ? '#15803d'
                              : status === 'CROSS'
                              ? '#dc2626'
                              : '#94a3b8',
                          fontWeight: 800,
                          userSelect: 'none',
                          height: 38,
                        }}
                        title={
                          isReadOnly
                            ? 'Read-Only'
                            : `Klik untuk ubah status (${act.kegiatan} - ${col.label})`
                        }
                      >
                        {status === 'CHECK' ? (
                          <Check size={16} style={{ display: 'inline', verticalAlign: 'middle' }} />
                        ) : status === 'CROSS' ? (
                          <X size={16} style={{ display: 'inline', verticalAlign: 'middle' }} />
                        ) : (
                          ''
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: 12, fontSize: '0.78rem', color: '#64748b', fontStyle: 'italic' }}>
          Petunjuk: Isi tanda √ pada periode kegiatan telah dilaksanakan, X jika belum/tidak terlaksana, dan lengkapi catatan/bukti kerja pada dokumen pendukung.
        </div>
      </div>
    </div>
  );
}
