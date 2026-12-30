'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { ClipboardCheck, FileSpreadsheet, RefreshCw, Check, X, Lock, Plus, Pencil, Trash2, Award } from 'lucide-react';
import toast from 'react-hot-toast';
import KpiBulananTab from './KpiBulananTab';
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

type EntryMap = Record<string, string>; // key: `${kegiatanNo}_${kolomKe}` -> 'CHECK' | 'CROSS' | angka (khusus MO)

type DynamicActivity = {
  id?: number;
  no: number;
  kegiatan: string;
  uraian: string;
  output: string;
};

type Props = {
  currentUser: { id: number; nama: string; role: string };
  isSupervisor: boolean;
  usersList: { id: number; nama: string; role: string; kantor?: string | null; subKantor: string | null }[];
  defaultKategori: KategoriRoleKey;
  initialTahun: number;
  initialBulan: number;
  initialEntries: { kegiatanNo: number; kolomKe: number; status: string; catatan: string | null }[];
  initialActivities: DynamicActivity[];
};

export default function KpiChecklistClient({
  currentUser,
  isSupervisor,
  usersList,
  defaultKategori,
  initialTahun,
  initialBulan,
  initialEntries,
  initialActivities,
}: Props) {
  const isReadOnly = currentUser.role.toUpperCase() === 'SPI';
  const canSwitchAllRoles = ['SUPERADMIN', 'DIREKTUR', 'DIREKSI'].includes(currentUser.role.toUpperCase());

  const [kategoriRole, setKategoriRole] = useState<KategoriRoleKey>(defaultKategori);
  const isNumericMode = kategoriRole === 'MO';
  const [periodeTipe, setPeriodeTipe] = useState<PeriodeTipeKey>('HARIAN');
  const [showKpiBulanan, setShowKpiBulanan] = useState(false);
  const [tahun, setTahun] = useState<number>(initialTahun);
  const [bulan, setBulan] = useState<number>(initialBulan);
  const [selectedUserId, setSelectedUserId] = useState<number>(currentUser.id);
  const [loading, setLoading] = useState(false);
  const [activities, setActivities] = useState<DynamicActivity[]>(
    initialActivities.length > 0
      ? initialActivities
      : CHECKLIST_DATA[defaultKategori]?.HARIAN || []
  );

  // Modal Tambah / Edit Kegiatan
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DynamicActivity | null>(null);
  const [formPeriode, setFormPeriode] = useState<PeriodeTipeKey>('HARIAN');
  const [formKegiatan, setFormKegiatan] = useState('');
  const [formUraian, setFormUraian] = useState('');
  const [formOutput, setFormOutput] = useState('');
  const [savingItem, setSavingItem] = useState(false);

  const [entriesMap, setEntriesMap] = useState<EntryMap>(() => {
    const map: EntryMap = {};
    for (const e of initialEntries) {
      if (e.status && e.status.trim() !== '') {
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
        if (e.status && e.status.trim() !== '') {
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

  const fetchItems = async (kat = kategoriRole, per = periodeTipe) => {
    try {
      const params = new URLSearchParams({
        kategoriRole: kat,
        periodeTipe: per,
      });
      const res = await fetch(`/api/kpi/checklist/items?${params.toString()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error('Gagal memuat daftar kegiatan.');
      const data = await res.json();
      setActivities(data.items || []);
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat daftar kegiatan.');
      setActivities(CHECKLIST_DATA[kat]?.[per] || []);
    }
  };

  useEffect(() => {
    fetchItems(kategoriRole, periodeTipe);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kategoriRole, periodeTipe]);

  useEffect(() => {
    fetchEntries(selectedUserId, kategoriRole, periodeTipe, tahun, bulan);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUserId, kategoriRole, periodeTipe, tahun, bulan]);

  const openAddModal = () => {
    setEditingItem(null);
    setFormPeriode(periodeTipe);
    setFormKegiatan('');
    setFormUraian('');
    setFormOutput('');
    setModalOpen(true);
  };

  const openEditModal = (act: DynamicActivity) => {
    setEditingItem(act);
    setFormPeriode(periodeTipe);
    setFormKegiatan(act.kegiatan);
    setFormUraian(act.uraian);
    setFormOutput(act.output);
    setModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formKegiatan.trim()) {
      toast.error('Nama kegiatan wajib diisi.');
      return;
    }

    setSavingItem(true);
    try {
      if (editingItem?.id) {
        const res = await fetch('/api/kpi/checklist/items', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingItem.id,
            periodeTipe: formPeriode,
            kegiatan: formKegiatan.trim(),
            uraian: formUraian.trim(),
            output: formOutput.trim(),
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Gagal memperbarui kegiatan.');
        if (formPeriode !== periodeTipe) {
          setPeriodeTipe(formPeriode);
        } else {
          setActivities((prev) =>
            prev.map((a) => (a.id === editingItem.id ? json.item : a))
          );
        }
        toast.success(`Kegiatan ${PERIODE_TIPE_META[formPeriode].label} berhasil diperbarui!`);
      } else {
        const res = await fetch('/api/kpi/checklist/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kategoriRole,
            periodeTipe: formPeriode,
            kegiatan: formKegiatan.trim(),
            uraian: formUraian.trim(),
            output: formOutput.trim(),
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Gagal menambah kegiatan.');
        if (formPeriode !== periodeTipe) {
          setPeriodeTipe(formPeriode);
        } else {
          setActivities((prev) => [...prev, json.item]);
        }
        toast.success(`Kegiatan ${PERIODE_TIPE_META[formPeriode].label} berhasil ditambahkan!`);
      }
      setModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Terjadi kesalahan.');
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteItem = async (act: DynamicActivity) => {
    if (!act.id) {
      toast.error('Data kegiatan belum tersinkron. Silakan muat ulang.');
      return;
    }
    const ok = window.confirm(`Hapus kegiatan "${act.kegiatan}" dari checklist ini?`);
    if (!ok) return;

    try {
      const res = await fetch(`/api/kpi/checklist/items?id=${act.id}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menghapus kegiatan.');
      setActivities((prev) => prev.filter((a) => a.id !== act.id));
      toast.success('Kegiatan berhasil dihapus.');
    } catch (err: any) {
      toast.error(err.message || 'Gagal menghapus kegiatan.');
    }
  };

  const periodCols = useMemo(() => {
    return getPeriodColumns(periodeTipe, tahun, bulan);
  }, [periodeTipe, tahun, bulan]);

  const monthHolidays = useMemo(() => {
    if (periodeTipe !== 'HARIAN') return [];
    return periodCols.filter((c) => Boolean(c.holidayName));
  }, [periodeTipe, periodCols]);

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

  const handleSaveNumericCell = async (kegiatanNo: number, kolomKe: number, rawValue: string) => {
    if (isReadOnly) return;
    const cleaned = rawValue.trim().replace(',', '.');
    const key = `${kegiatanNo}_${kolomKe}`;

    if (cleaned !== '' && isNaN(Number(cleaned))) {
      toast.error('Isian khusus MO harus berupa angka.');
      fetchEntries();
      return;
    }

    setEntriesMap((prev) => {
      const copy = { ...prev };
      if (cleaned === '') delete copy[key];
      else copy[key] = cleaned;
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
          status: cleaned,
        }),
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || 'Gagal menyimpan angka.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan angka.');
      fetchEntries();
    }
  };

  // Stats
  const stats = useMemo(() => {
    let checkCount = 0;
    let crossCount = 0;
    let numericFilled = 0;
    let numericSum = 0;
    for (const act of activities) {
      for (const col of periodCols) {
        const st = entriesMap[`${act.no}_${col.key}`];
        if (isNumericMode) {
          if (st !== undefined && st !== '' && !isNaN(Number(st))) {
            numericFilled += 1;
            numericSum += Number(st);
          }
        } else {
          if (st === 'CHECK') checkCount += 1;
          else if (st === 'CROSS') crossCount += 1;
        }
      }
    }
    const totalFilled = checkCount + crossCount;
    const pct = totalFilled > 0 ? Math.round((checkCount / totalFilled) * 100) : 0;
    return { checkCount, crossCount, totalFilled, pct, numericFilled, numericSum };
  }, [activities, periodCols, entriesMap, isNumericMode]);

  const selectedUserObj = usersList.find((u) => u.id === selectedUserId);

  const handleExportExcel = async () => {
    try {
      const params = new URLSearchParams({
        userId: String(selectedUserId),
        kategoriRole,
        periodeTipe,
        tahun: String(tahun),
        bulan: String(bulan),
      });
      const res = await fetch(`/api/kpi/checklist/export?${params.toString()}`);
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || 'Gagal mengekspor file Excel.');
      }
      const blob = await res.blob();
      const katMeta = KATEGORI_ROLE_META[kategoriRole];
      const perMeta = PERIODE_TIPE_META[periodeTipe];
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `CekList_Aktivitas_${perMeta.label}_${katMeta.key}_${tahun}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('File Excel (F4 Landscape) berhasil diunduh!');
    } catch (err: any) {
      toast.error(err.message || 'Gagal mengekspor Excel.');
    }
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
          {!isReadOnly && (
            <button
              type="button"
              onClick={openAddModal}
              className="button"
              style={{ background: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', fontSize: '0.85rem' }}
            >
              <Plus size={16} />
              Tambah Kegiatan
            </button>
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
            onClick={() => {
              fetchItems();
              fetchEntries();
            }}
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
          {/* 5 Period Tabs + KPI Bulanan Tab */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(Object.keys(PERIODE_TIPE_META) as PeriodeTipeKey[]).map((pKey) => {
              const active = !showKpiBulanan && periodeTipe === pKey;
              return (
                <button
                  key={pKey}
                  type="button"
                  onClick={() => {
                    setShowKpiBulanan(false);
                    setPeriodeTipe(pKey);
                  }}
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
            <button
              type="button"
              onClick={() => setShowKpiBulanan(true)}
              style={{
                padding: '7px 14px',
                borderRadius: 8,
                border: showKpiBulanan ? 'none' : '1px solid #93c5fd',
                background: showKpiBulanan ? '#2563eb' : '#eff6ff',
                color: showKpiBulanan ? 'white' : '#1d4ed8',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Award size={15} />
              KPI Bulanan
            </button>
          </div>

          {/* Year, Month, User selectors */}
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {(showKpiBulanan || periodeTipe === 'HARIAN' || periodeTipe === 'MINGGUAN') && (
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
            {isNumericMode ? (
              <>
                Mode Angka (Khusus MO): Ketik <strong>angka realisasi</strong> pada kolom periode (otomatis tersimpan).{' '}
                {periodeTipe === 'HARIAN' && (
                  <span style={{ color: '#047857', fontWeight: 600 }}>
                    • Otomatis tersinkron dari <strong>Menu Marketing</strong> (No. 1–3, 5–7), <strong>Realisasi Harian MO</strong> (No. 4), & <strong>Collecting Kredit</strong> (No. 10–12).
                  </span>
                )}
              </>
            ) : (
              <>
                Klik kolom periode untuk menandai: <strong style={{ color: '#16a34a' }}>√ Terlaksana</strong> →{' '}
                <strong style={{ color: '#dc2626' }}>X Belum/Tidak Terlaksana</strong> → <strong>Kosong</strong>
              </>
            )}
          </div>
          <div style={{ display: 'flex', gap: 14, fontWeight: 700 }}>
            {isNumericMode ? (
              <>
                <span style={{ color: '#2563eb' }}>Sel Terisi: {stats.numericFilled}</span>
                <span style={{ color: '#15803d' }}>Total Akumulasi: {stats.numericSum.toLocaleString('id-ID')}</span>
              </>
            ) : (
              <>
                <span style={{ color: '#16a34a' }}>√ Terlaksana: {stats.checkCount}</span>
                <span style={{ color: '#dc2626' }}>X Tidak: {stats.crossCount}</span>
                <span style={{ color: '#2563eb' }}>Kepatuhan: {stats.pct}%</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Checklist Matrix Table OR KPI Bulanan Tab */}
      {showKpiBulanan ? (
        <KpiBulananTab
          userId={selectedUserId}
          userNama={selectedUserObj?.nama || currentUser.nama}
          kategoriRole={kategoriRole}
          tahun={tahun}
          bulan={bulan}
          isReadOnly={isReadOnly}
          currentUserNama={currentUser.nama}
        />
      ) : (
      <div className="card" style={{ padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div style={{ flex: 1, textAlign: 'center' }}>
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
          {!isReadOnly && (
            <button
              type="button"
              onClick={openAddModal}
              className="button"
              style={{
                background: '#2563eb',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 14px',
                fontSize: '0.82rem',
              }}
            >
              <Plus size={15} />
              Tambah Kegiatan {PERIODE_TIPE_META[periodeTipe].label}
            </button>
          )}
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
                {!isReadOnly && (
                  <th style={{ border: '1px solid #cbd5e1', padding: '8px 6px', minWidth: 122, textAlign: 'center' }}>
                    AKSI
                  </th>
                )}
                {periodCols.map((col) => {
                  const isHoliday = Boolean(col.holidayName);
                  const isSunday = Boolean(col.isSunday);
                  const thBg = isHoliday ? '#FECACA' : isSunday ? '#FEE2E2' : '#D9E2F3';
                  const thColor = isHoliday ? '#991B1B' : isSunday ? '#B91C1C' : '#0f172a';
                  const tooltip = isHoliday
                    ? `${col.label} ${BULAN_NAMES[bulan - 1]} ${tahun} — Libur Nasional: ${col.holidayName}${isSunday ? ' (Minggu)' : ''}`
                    : isSunday
                    ? `${col.label} ${BULAN_NAMES[bulan - 1]} ${tahun} — Hari Minggu`
                    : col.dayShort
                    ? `${col.label} ${BULAN_NAMES[bulan - 1]} ${tahun} (${col.dayShort})`
                    : col.label;
                  return (
                    <th
                      key={col.key}
                      title={tooltip}
                      style={{
                        border: '1px solid #cbd5e1',
                        padding: '6px 3px',
                        minWidth: periodeTipe === 'HARIAN' ? (isNumericMode ? 52 : 34) : 82,
                        textAlign: 'center',
                        whiteSpace: 'nowrap',
                        background: thBg,
                        color: thColor,
                        lineHeight: 1.15,
                      }}
                    >
                      <div>{col.label}</div>
                      {col.dayShort && (
                        <div style={{ fontSize: '0.66rem', fontWeight: isHoliday || isSunday ? 800 : 600, opacity: 0.88 }}>
                          {col.dayShort}
                        </div>
                      )}
                    </th>
                  );
                })}
                {isNumericMode && (
                  <th
                    style={{
                      border: '1px solid #cbd5e1',
                      padding: '8px 6px',
                      minWidth: 74,
                      textAlign: 'center',
                      background: '#1e3a8a',
                      color: 'white',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    TOTAL
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {activities.length === 0 ? (
                <tr>
                  <td
                    colSpan={4 + (isReadOnly ? 0 : 1) + periodCols.length + (isNumericMode ? 1 : 0)}
                    style={{ padding: 24, textAlign: 'center', color: '#64748b' }}
                  >
                    Belum ada kegiatan pada checklist ini.
                  </td>
                </tr>
              ) : (
                activities.map((act, idx) => (
                  <tr key={act.id ?? act.no} style={{ background: 'white' }}>
                    <td style={{ border: '1px solid #e2e8f0', padding: '8px 6px', textAlign: 'center', fontWeight: 700 }}>
                      {idx + 1}
                    </td>
                    <td style={{ border: '1px solid #e2e8f0', padding: '8px 10px', fontWeight: 600, color: '#0f172a' }}>
                      <div>{act.kegiatan}</div>
                      {isNumericMode && periodeTipe === 'HARIAN' && [1, 2, 3, 5, 6, 7].includes(act.no) && (
                        <span style={{ display: 'inline-block', marginTop: 3, padding: '1px 6px', borderRadius: 4, background: '#fef3c7', color: '#92400e', fontSize: '0.68rem', fontWeight: 700 }}>
                          Auto: Menu Marketing
                        </span>
                      )}
                      {isNumericMode && periodeTipe === 'HARIAN' && act.no === 4 && (
                        <span style={{ display: 'inline-block', marginTop: 3, padding: '1px 6px', borderRadius: 4, background: '#dcfce7', color: '#15803d', fontSize: '0.68rem', fontWeight: 700 }}>
                          Auto: Realisasi Harian MO (Rp)
                        </span>
                      )}
                      {isNumericMode && periodeTipe === 'HARIAN' && [10, 11, 12].includes(act.no) && (
                        <span style={{ display: 'inline-block', marginTop: 3, padding: '1px 6px', borderRadius: 4, background: '#e0e7ff', color: '#3730a3', fontSize: '0.68rem', fontWeight: 700 }}>
                          Auto: Collecting Kredit
                        </span>
                      )}
                    </td>
                    <td style={{ border: '1px solid #e2e8f0', padding: '8px 10px', color: '#334155', lineHeight: 1.4 }}>
                      {act.uraian}
                    </td>
                    <td style={{ border: '1px solid #e2e8f0', padding: '8px 10px', color: '#475569' }}>
                      {act.output}
                    </td>
                    {!isReadOnly && (
                      <td style={{ border: '1px solid #e2e8f0', padding: '4px 6px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          onClick={() => openEditModal(act)}
                          title="Edit kegiatan"
                          style={{
                            border: '1px solid #bfdbfe',
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            borderRadius: 6,
                            padding: '4px 8px',
                            cursor: 'pointer',
                            marginRight: 4,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: '0.74rem',
                            fontWeight: 600,
                          }}
                        >
                          <Pencil size={12} />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(act)}
                          title="Hapus kegiatan"
                          style={{
                            border: '1px solid #fecaca',
                            background: '#fef2f2',
                            color: '#dc2626',
                            borderRadius: 6,
                            padding: '4px 8px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: '0.74rem',
                            fontWeight: 600,
                          }}
                        >
                          <Trash2 size={12} />
                          Hapus
                        </button>
                      </td>
                    )}
                  {periodCols.map((col) => {
                    const key = `${act.no}_${col.key}`;
                    const status = entriesMap[key] || '';
                    const isHoliday = Boolean(col.holidayName);
                    const isSunday = Boolean(col.isSunday);

                    if (isNumericMode) {
                      const hasVal = status !== '' && status !== 'CHECK' && status !== 'CROSS';
                      const numBg = hasVal
                        ? '#eff6ff'
                        : isHoliday
                        ? '#ffe4e6'
                        : isSunday
                        ? '#fef2f2'
                        : 'white';
                      return (
                        <td
                          key={col.key}
                          style={{
                            border: '1px solid #e2e8f0',
                            padding: 2,
                            textAlign: 'center',
                            background: numBg,
                            height: 38,
                          }}
                          title={`${act.kegiatan} - ${col.label}`}
                        >
                          <input
                            type="text"
                            inputMode="decimal"
                            disabled={isReadOnly}
                            value={status === 'CHECK' || status === 'CROSS' ? '' : status}
                            placeholder={isHoliday ? 'L' : isSunday ? 'M' : ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEntriesMap((prev) => {
                                const copy = { ...prev };
                                if (val === '') delete copy[key];
                                else copy[key] = val;
                                return copy;
                              });
                            }}
                            onBlur={(e) => handleSaveNumericCell(act.no, col.key, e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                (e.target as HTMLInputElement).blur();
                              }
                            }}
                            style={{
                              width: '100%',
                              minWidth: periodeTipe === 'HARIAN' ? 44 : 68,
                              height: 32,
                              border: 'none',
                              outline: 'none',
                              background: 'transparent',
                              textAlign: 'center',
                              fontSize: '0.78rem',
                              fontWeight: hasVal ? 700 : 500,
                              color: hasVal ? '#1e3a8a' : '#94a3b8',
                            }}
                          />
                        </td>
                      );
                    }

                    const cellBg =
                      status === 'CHECK'
                        ? '#dcfce7'
                        : status === 'CROSS'
                        ? '#fee2e2'
                        : isHoliday
                        ? '#ffe4e6'
                        : isSunday
                        ? '#fef2f2'
                        : 'white';
                    const cellColor =
                      status === 'CHECK'
                        ? '#15803d'
                        : status === 'CROSS'
                        ? '#dc2626'
                        : isHoliday
                        ? '#be123c'
                        : isSunday
                        ? '#ef4444'
                        : '#94a3b8';
                    const offNote = isHoliday
                      ? ` [Libur Nasional: ${col.holidayName}]`
                      : isSunday
                      ? ' [Hari Minggu]'
                      : '';
                    return (
                      <td
                        key={col.key}
                        onClick={() => handleToggleCell(act.no, col.key)}
                        style={{
                          border: '1px solid #e2e8f0',
                          padding: 0,
                          textAlign: 'center',
                          cursor: isReadOnly ? 'default' : 'pointer',
                          background: cellBg,
                          color: cellColor,
                          fontWeight: 800,
                          userSelect: 'none',
                          height: 38,
                          fontSize: !status && (isHoliday || isSunday) ? '0.68rem' : '0.8rem',
                        }}
                        title={
                          isReadOnly
                            ? `Read-Only${offNote}`
                            : `Klik untuk ubah status (${act.kegiatan} - Tgl ${col.label}${offNote})`
                        }
                      >
                        {status === 'CHECK' ? (
                          <Check size={16} style={{ display: 'inline', verticalAlign: 'middle' }} />
                        ) : status === 'CROSS' ? (
                          <X size={16} style={{ display: 'inline', verticalAlign: 'middle' }} />
                        ) : isHoliday ? (
                          'L'
                        ) : isSunday ? (
                          'M'
                        ) : (
                          ''
                        )}
                      </td>
                    );
                  })}
                  {isNumericMode && (() => {
                    const rowSum = periodCols.reduce((acc, col) => {
                      const raw = entriesMap[`${act.no}_${col.key}`];
                      const num = raw && !isNaN(Number(raw)) ? Number(raw) : 0;
                      return acc + num;
                    }, 0);
                    return (
                      <td
                        style={{
                          border: '1px solid #cbd5e1',
                          padding: '6px 8px',
                          textAlign: 'center',
                          fontWeight: 800,
                          background: '#eff6ff',
                          color: '#1e3a8a',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {rowSum.toLocaleString('id-ID')}
                      </td>
                    );
                  })()}
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {periodeTipe === 'HARIAN' && (
          <div
            style={{
              marginTop: 12,
              padding: '10px 12px',
              borderRadius: 8,
              background: '#fff1f2',
              border: '1px solid #fecdd3',
              fontSize: '0.78rem',
              color: '#881337',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <strong>Keterangan Kalender ({BULAN_NAMES[bulan - 1]} {tahun}):</strong>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span style={{ display: 'inline-block', width: 16, height: 16, background: '#fee2e2', border: '1px solid #fca5a5', color: '#b91c1c', textAlign: 'center', fontWeight: 800, fontSize: '0.68rem', lineHeight: '14px', borderRadius: 3 }}>M</span>
                Hari Minggu
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span style={{ display: 'inline-block', width: 16, height: 16, background: '#fecaca', border: '1px solid #f87171', color: '#991b1b', textAlign: 'center', fontWeight: 800, fontSize: '0.68rem', lineHeight: '14px', borderRadius: 3 }}>L</span>
                Libur Nasional
              </span>
            </div>
            {monthHolidays.length > 0 ? (
              <div style={{ color: '#9f1239' }}>
                <strong>Libur Nasional Bulan Ini:</strong>{' '}
                {monthHolidays
                  .map((h) => `${h.label} ${BULAN_NAMES[bulan - 1]} (${h.holidayName})`)
                  .join(' • ')}
              </div>
            ) : (
              <div style={{ color: '#9f1239' }}>
                Tidak ada Hari Libur Nasional pada bulan {BULAN_NAMES[bulan - 1]} {tahun}.
              </div>
            )}
          </div>
        )}

        <div style={{ marginTop: 10, fontSize: '0.78rem', color: '#64748b', fontStyle: 'italic' }}>
          {isNumericMode
            ? 'Petunjuk: Isi angka realisasi pada setiap kolom periode (jumlah debitur/rekening/nominal sesuai kegiatan). Kolom TOTAL dihitung otomatis.'
            : 'Petunjuk: Isi tanda √ pada periode kegiatan telah dilaksanakan, X jika belum/tidak terlaksana, dan lengkapi catatan/bukti kerja pada dokumen pendukung.'}
        </div>
      </div>
      )}

      {/* Modal Tambah / Edit Kegiatan */}
      {modalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 16,
          }}
        >
          <div
            style={{
              background: 'white',
              borderRadius: 14,
              width: '100%',
              maxWidth: 540,
              padding: 24,
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
                {editingItem ? 'Edit Kegiatan Checklist' : 'Tambah Kegiatan Checklist'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>
            <p style={{ margin: '0 0 16px 0', fontSize: '0.82rem', color: '#64748b' }}>
              Jabatan: <strong>{KATEGORI_ROLE_META[kategoriRole].titleSuffix}</strong>
            </p>

            <form onSubmit={handleSaveItem} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                  Periode Kegiatan *
                </label>
                <select
                  className="inputField"
                  value={formPeriode}
                  onChange={(e) => setFormPeriode(e.target.value as PeriodeTipeKey)}
                >
                  {(Object.keys(PERIODE_TIPE_META) as PeriodeTipeKey[]).map((pKey) => (
                    <option key={pKey} value={pKey}>
                      Kegiatan {PERIODE_TIPE_META[pKey].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                  Nama Kegiatan *
                </label>
                <input
                  type="text"
                  className="inputField"
                  value={formKegiatan}
                  onChange={(e) => setFormKegiatan(e.target.value)}
                  placeholder="Contoh: Pemeriksaan berkas kredit harian"
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                  Uraian Pelaksanaan / Standar Minimum
                </label>
                <textarea
                  className="inputField"
                  rows={3}
                  value={formUraian}
                  onChange={(e) => setFormUraian(e.target.value)}
                  placeholder="Jelaskan standar pelaksanaan kegiatan..."
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#334155', marginBottom: 6 }}>
                  Output / Bukti Kerja
                </label>
                <input
                  type="text"
                  className="inputField"
                  value={formOutput}
                  onChange={(e) => setFormOutput(e.target.value)}
                  placeholder="Contoh: Register / Laporan harian"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="button secondary"
                  disabled={savingItem}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="button"
                  style={{ background: '#2563eb' }}
                  disabled={savingItem}
                >
                  {savingItem ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Tambah Kegiatan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
