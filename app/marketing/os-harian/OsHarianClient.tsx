'use client';

import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  CalendarDays,
  Save,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  BellRing,
  Building2,
  Users,
  CheckCircle2,
  ClipboardEdit,
  Layers,
} from 'lucide-react';
import { BULAN_NAMES, type WilayahKey } from '@/lib/pencapaianKantorConfig';
import type {
  KantorKasWeeklyRollup,
  MoWeeklyRollup,
  OsDelta,
  OsSnapshot,
  WeeklyWarning,
  WilayahWeeklyRollup,
} from '@/lib/osHarianServer';

type DailyLog = {
  id: number;
  userId: number;
  tanggal: string;
  mingguKe: number;
  kreditOs: number;
  kreditNoa: number;
  kreditOsNpl: number;
  kreditNplNoa: number;
  tabunganOs: number;
  tabunganNoa: number;
  depositoOs: number;
  depositoNoa: number;
  catatan: string | null;
};

type ApiResponse = {
  tahun: number;
  bulan: number;
  currentWeekOfMonth: number;
  perMo: MoWeeklyRollup[];
  perKantorKas: KantorKasWeeklyRollup[];
  perWilayah: WilayahWeeklyRollup[];
  grandTotal: {
    weeks: Record<number, OsSnapshot>;
    bulanan: OsSnapshot;
    wowDelta: OsDelta;
    compareLabel: string;
  };
  warnings: WeeklyWarning[];
  warningSummary: {
    total: number;
    osTurun: number;
    nplNaik: number;
    belumInput: number;
  };
  myDailyLogs: DailyLog[];
};

type MainTab = 'input' | 'wilayah' | 'kantor_kas' | 'mo';
type MetricMode = 'kreditOs' | 'kreditOsNpl' | 'tabunganOs' | 'depositoOs';

function fmtRp(val: number): string {
  const r = Math.round(val || 0);
  return `${r < 0 ? '-' : ''}Rp ${Math.abs(r).toLocaleString('id-ID')}`;
}

function fmtSigned(val: number): string {
  const r = Math.round(val || 0);
  if (r > 0) return `+${r.toLocaleString('id-ID')}`;
  if (r < 0) return `-${Math.abs(r).toLocaleString('id-ID')}`;
  return '0';
}

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export default function OsHarianClient({
  currentUser,
  isSupervisor,
  isReadOnly,
  moUsers,
}: {
  currentUser: { id: number; nama: string; role: string; subKantor: string | null };
  isSupervisor: boolean;
  isReadOnly: boolean;
  moUsers: { id: number; nama: string; role: string; subKantor: string | null }[];
}) {
  const now = new Date();
  const [tahun, setTahun] = useState<number>(now.getFullYear());
  const [bulan, setBulan] = useState<number>(now.getMonth() + 1);
  const [activeTab, setActiveTab] = useState<MainTab>(isSupervisor ? 'wilayah' : 'input');
  const [metricMode, setMetricMode] = useState<MetricMode>('kreditOs');
  const [wilayahFilter, setWilayahFilter] = useState<'ALL' | WilayahKey>('ALL');

  const [selectedUserId, setSelectedUserId] = useState<number>(
    isSupervisor ? moUsers[0]?.id || currentUser.id : currentUser.id
  );
  const [tanggal, setTanggal] = useState<string>(getTodayStr());
  const [form, setForm] = useState({
    kreditOs: 0,
    kreditNoa: 0,
    kreditOsNpl: 0,
    kreditNplNoa: 0,
    tabunganOs: 0,
    tabunganNoa: 0,
    depositoOs: 0,
    depositoNoa: 0,
    catatan: '',
  });

  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [notifying, setNotifying] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        tahun: String(tahun),
        bulan: String(bulan),
        userId: String(selectedUserId),
      });
      const res = await fetch(`/api/marketing/os-harian?${params.toString()}`, {
        cache: 'no-store',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memuat data OS Harian.');
      setData(json);

      // Prefill form dari tanggal terpilih (atau entri terakhir bulan ini agar MO tinggal update)
      const logs: DailyLog[] = json.myDailyLogs || [];
      const exact = logs.find((l) => l.tanggal === tanggal) || logs[0];
      if (exact) {
        setForm({
          kreditOs: exact.kreditOs,
          kreditNoa: exact.kreditNoa,
          kreditOsNpl: exact.kreditOsNpl,
          kreditNplNoa: exact.kreditNplNoa,
          tabunganOs: exact.tabunganOs,
          tabunganNoa: exact.tabunganNoa,
          depositoOs: exact.depositoOs,
          depositoNoa: exact.depositoNoa,
          catatan: exact.tanggal === tanggal ? exact.catatan || '' : '',
        });
      }
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat data OS Harian.');
    } finally {
      setLoading(false);
    }
  }, [tahun, bulan, selectedUserId, tanggal]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveDaily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) {
      toast.error('Role SPI hanya dapat melihat data (Read-Only).');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/marketing/os-harian', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUserId,
          tanggal,
          ...form,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan OS Harian.');
      toast.success(
        json.notificationsSent > 0
          ? `OS Harian tersimpan & terakumulasi ke Mingguan/Bulanan. ${json.notificationsSent} peringatan terkirim ke atasan.`
          : 'OS Harian tersimpan & otomatis terakumulasi ke Mingguan, Bulanan, Kantor Kas, dan Per Kantor!'
      );
      loadData();
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan OS Harian.');
    } finally {
      setSaving(false);
    }
  };

  const handleNotifyWeekly = async () => {
    setNotifying(true);
    try {
      const res = await fetch('/api/marketing/os-harian/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tahun, bulan }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal mengirim peringatan.');
      if (json.sentCount > 0) {
        toast.success(`Peringatan mingguan terkirim ke ${json.recipientCount} atasan terkait.`);
      } else {
        toast('Peringatan mingguan hari ini sudah dikirim sebelumnya atau tidak ada temuan.', { icon: 'ℹ️' });
      }
    } catch (err: any) {
      toast.error(err.message || 'Gagal mengirim peringatan.');
    } finally {
      setNotifying(false);
    }
  };

  const getSnapVal = (s: OsSnapshot): number => s[metricMode] || 0;
  const getDeltaVal = (d: OsDelta): number => {
    if (metricMode === 'kreditOs') return d.deltaKreditOs;
    if (metricMode === 'kreditOsNpl') return d.deltaKreditOsNpl;
    if (metricMode === 'tabunganOs') return d.deltaTabunganOs;
    return d.deltaDepositoOs;
  };
  const isDeltaGood = (val: number): boolean =>
    metricMode === 'kreditOsNpl' ? val <= 0 : val >= 0;

  const metricLabelMap: Record<MetricMode, string> = {
    kreditOs: 'OS Kredit',
    kreditOsNpl: 'OS NPL',
    tabunganOs: 'OS Tabungan',
    depositoOs: 'OS Deposito',
  };

  const yearOptions = Array.from({ length: 5 }, (_, i) => now.getFullYear() - 2 + i);

  // Chart data M1..M5 (dalam Juta Rp)
  const weeklyChartData = [1, 2, 3, 4, 5].map((w) => {
    const p1 = data?.perWilayah.find((x) => x.wilayah === 'PUSAT_1')?.weeks[w];
    const p2 = data?.perWilayah.find((x) => x.wilayah === 'PUSAT_2')?.weeks[w];
    const cb = data?.perWilayah.find((x) => x.wilayah === 'CABANG')?.weeks[w];
    const gt = data?.grandTotal.weeks[w];
    return {
      minggu: `Minggu ${w}`,
      'Pusat 1': Math.round((p1 ? getSnapVal(p1) : 0) / 1_000_000),
      'Pusat 2': Math.round((p2 ? getSnapVal(p2) : 0) / 1_000_000),
      Cabang: Math.round((cb ? getSnapVal(cb) : 0) / 1_000_000),
      Total: Math.round((gt ? getSnapVal(gt) : 0) / 1_000_000),
    };
  });

  const visibleWarnings = (data?.warnings || []).filter(
    (w) => wilayahFilter === 'ALL' || w.wilayah === wilayahFilter
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Hero Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 60%, #0284c7 100%)',
          borderRadius: 20,
          padding: '22px 26px',
          color: 'white',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 14,
          boxShadow: '0 10px 26px rgba(15, 23, 42, 0.15)',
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
            <Layers size={14} />
            HARIAN → MINGGUAN (M1–M5) → BULANAN · AKUMULASI KANTOR KAS & PER KANTOR
          </div>
          <h1 style={{ margin: 0, fontSize: '1.55rem', fontWeight: 800 }}>
            OS Harian MO & Perbandingan Perkembangan Mingguan
          </h1>
          <p style={{ margin: '5px 0 0', color: '#bae6fd', fontSize: '0.86rem' }}>
            Input OS harian oleh MO otomatis terakumulasi ke Mingguan, Bulanan (Kelolaan), Kantor Kas, Per Kantor (Pusat 1, Pusat 2, Cabang), dan Total Keseluruhan.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            value={bulan}
            onChange={(e) => setBulan(Number(e.target.value))}
            style={{ padding: '8px 12px', borderRadius: 10, border: 'none', fontWeight: 700, fontSize: '0.84rem' }}
          >
            {BULAN_NAMES.map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </select>
          <select
            value={tahun}
            onChange={(e) => setTahun(Number(e.target.value))}
            style={{ padding: '8px 12px', borderRadius: 10, border: 'none', fontWeight: 700, fontSize: '0.84rem' }}
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <button
            onClick={loadData}
            className="button secondary"
            style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem' }}
          >
            <RefreshCw size={15} /> Muat Ulang
          </button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {(
            [
              { key: 'input', label: '1. Input OS Harian MO', icon: ClipboardEdit, show: !isReadOnly },
              { key: 'wilayah', label: '2. Perkembangan Mingguan (Per Kantor & Total)', icon: Building2, show: true },
              { key: 'kantor_kas', label: '3. Akumulasi 14 Kantor Kas (M1–M5)', icon: Layers, show: true },
              { key: 'mo', label: '4. Rekap & Kepatuhan Per MO', icon: Users, show: true },
            ] as const
          )
            .filter((t) => t.show)
            .map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '9px 15px',
                    borderRadius: 11,
                    border: active ? '1.5px solid #1d4ed8' : '1px solid #cbd5e1',
                    background: active ? '#1d4ed8' : 'white',
                    color: active ? 'white' : '#334155',
                    fontWeight: 700,
                    fontSize: '0.83rem',
                    cursor: 'pointer',
                  }}
                >
                  <Icon size={15} />
                  {t.label}
                </button>
              );
            })}
        </div>

        {activeTab !== 'input' && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select
              value={metricMode}
              onChange={(e) => setMetricMode(e.target.value as MetricMode)}
              style={{ padding: '7px 12px', borderRadius: 9, border: '1px solid #cbd5e1', fontWeight: 700, fontSize: '0.8rem' }}
            >
              <option value="kreditOs">Metrik: OS Kredit</option>
              <option value="kreditOsNpl">Metrik: OS NPL</option>
              <option value="tabunganOs">Metrik: OS Tabungan</option>
              <option value="depositoOs">Metrik: OS Deposito</option>
            </select>
            <select
              value={wilayahFilter}
              onChange={(e) => setWilayahFilter(e.target.value as 'ALL' | WilayahKey)}
              style={{ padding: '7px 12px', borderRadius: 9, border: '1px solid #cbd5e1', fontWeight: 700, fontSize: '0.8rem' }}
            >
              <option value="ALL">Semua Wilayah</option>
              <option value="PUSAT_1">Pusat 1</option>
              <option value="PUSAT_2">Pusat 2</option>
              <option value="CABANG">Cabang</option>
            </select>
          </div>
        )}
      </div>

      {/* Warning Banner untuk Atasan */}
      {isSupervisor && data && visibleWarnings.length > 0 && activeTab !== 'input' && (
        <div
          style={{
            background: '#fef2f2',
            border: '1.5px solid #fca5a5',
            borderRadius: 14,
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <AlertTriangle size={20} color="#dc2626" />
              <div>
                <div style={{ fontWeight: 800, color: '#991b1b', fontSize: '0.95rem' }}>
                  Peringatan Perkembangan Mingguan — {visibleWarnings.length} Temuan
                </div>
                <div style={{ fontSize: '0.78rem', color: '#b91c1c' }}>
                  OS Turun Mingguan: <strong>{data.warningSummary.osTurun}</strong> · NPL Naik Mingguan:{' '}
                  <strong>{data.warningSummary.nplNaik}</strong> · MO Belum Input Minggu ke-{data.currentWeekOfMonth}:{' '}
                  <strong>{data.warningSummary.belumInput}</strong>
                </div>
              </div>
            </div>
            {!isReadOnly && (
              <button
                onClick={handleNotifyWeekly}
                disabled={notifying}
                className="button danger"
                style={{ padding: '8px 14px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <BellRing size={15} />
                {notifying ? 'Mengirim...' : 'Kirim Peringatan Mingguan ke Atasan'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: FORM INPUT OS HARIAN MO */}
      {activeTab === 'input' && !isReadOnly && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1.2fr) minmax(300px, 1fr)', gap: 18 }}>
          <form onSubmit={handleSaveDaily} className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
                <CalendarDays size={18} color="#2563eb" />
                Input Posisi OS Harian MO
              </h2>
              {isSupervisor && (
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(Number(e.target.value))}
                  style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: '0.82rem', fontWeight: 600 }}
                >
                  {moUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nama} ({u.role})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                TANGGAL INPUT (OTOMATIS MASUK MINGGU KE-1..5 & BULANAN)
              </label>
              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="inputField"
                style={{ padding: '9px 12px', textTransform: 'none' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#1d4ed8', marginBottom: 4 }}>
                  OS KREDIT (Rp)
                </label>
                <input
                  type="number"
                  value={form.kreditOs}
                  onChange={(e) => setForm({ ...form, kreditOs: Number(e.target.value) || 0 })}
                  className="inputField"
                  style={{ padding: '9px 12px' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#1d4ed8', marginBottom: 4 }}>
                  JML REKENING KREDIT
                </label>
                <input
                  type="number"
                  value={form.kreditNoa}
                  onChange={(e) => setForm({ ...form, kreditNoa: Number(e.target.value) || 0 })}
                  className="inputField"
                  style={{ padding: '9px 12px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#dc2626', marginBottom: 4 }}>
                  OS NPL KREDIT (Rp)
                </label>
                <input
                  type="number"
                  value={form.kreditOsNpl}
                  onChange={(e) => setForm({ ...form, kreditOsNpl: Number(e.target.value) || 0 })}
                  className="inputField"
                  style={{ padding: '9px 12px' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#dc2626', marginBottom: 4 }}>
                  JML REKENING NPL
                </label>
                <input
                  type="number"
                  value={form.kreditNplNoa}
                  onChange={(e) => setForm({ ...form, kreditNplNoa: Number(e.target.value) || 0 })}
                  className="inputField"
                  style={{ padding: '9px 12px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#047857', marginBottom: 4 }}>
                  OS TABUNGAN (Rp)
                </label>
                <input
                  type="number"
                  value={form.tabunganOs}
                  onChange={(e) => setForm({ ...form, tabunganOs: Number(e.target.value) || 0 })}
                  className="inputField"
                  style={{ padding: '9px 12px' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#047857', marginBottom: 4 }}>
                  JML REKENING TABUNGAN
                </label>
                <input
                  type="number"
                  value={form.tabunganNoa}
                  onChange={(e) => setForm({ ...form, tabunganNoa: Number(e.target.value) || 0 })}
                  className="inputField"
                  style={{ padding: '9px 12px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#b45309', marginBottom: 4 }}>
                  OS DEPOSITO (Rp)
                </label>
                <input
                  type="number"
                  value={form.depositoOs}
                  onChange={(e) => setForm({ ...form, depositoOs: Number(e.target.value) || 0 })}
                  className="inputField"
                  style={{ padding: '9px 12px' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#b45309', marginBottom: 4 }}>
                  JML REKENING DEPOSITO
                </label>
                <input
                  type="number"
                  value={form.depositoNoa}
                  onChange={(e) => setForm({ ...form, depositoNoa: Number(e.target.value) || 0 })}
                  className="inputField"
                  style={{ padding: '9px 12px' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                CATATAN / KENDALA HARIAN (OPSIONAL)
              </label>
              <input
                type="text"
                value={form.catatan}
                onChange={(e) => setForm({ ...form, catatan: e.target.value })}
                placeholder="Misal: pelunasan 1 debitur, pencairan baru 2 debitur..."
                className="inputField"
                style={{ padding: '9px 12px', textTransform: 'none' }}
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="button"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '11px 18px' }}
            >
              <Save size={16} />
              {saving ? 'Menyimpan & Mengakumulasi...' : 'Simpan OS Harian (Auto Akumulasi Mingguan & Bulanan)'}
            </button>
          </form>

          {/* Riwayat Input Harian Bulan Ini */}
          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
              Riwayat Input OS Harian — {BULAN_NAMES[bulan - 1]} {tahun}
            </h3>
            {!data || data.myDailyLogs.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: '#64748b', fontSize: '0.85rem' }}>
                Belum ada input OS harian pada bulan ini.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 460, overflowY: 'auto' }}>
                {data.myDailyLogs.map((log) => {
                  const nplPct = log.kreditOs > 0 ? (log.kreditOsNpl / log.kreditOs) * 100 : 0;
                  return (
                    <div
                      key={log.id}
                      onClick={() => {
                        setTanggal(log.tanggal);
                        setForm({
                          kreditOs: log.kreditOs,
                          kreditNoa: log.kreditNoa,
                          kreditOsNpl: log.kreditOsNpl,
                          kreditNplNoa: log.kreditNplNoa,
                          tabunganOs: log.tabunganOs,
                          tabunganNoa: log.tabunganNoa,
                          depositoOs: log.depositoOs,
                          depositoNoa: log.depositoNoa,
                          catatan: log.catatan || '',
                        });
                      }}
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        border: log.tanggal === tanggal ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                        background: log.tanggal === tanggal ? '#eff6ff' : '#f8fafc',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <strong style={{ fontSize: '0.85rem', color: '#0f172a' }}>{log.tanggal}</strong>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: '#dbeafe', color: '#1e40af' }}>
                          Minggu ke-{log.mingguKe}
                        </span>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, fontSize: '0.76rem', color: '#334155' }}>
                        <div>Kredit: <strong>{fmtRp(log.kreditOs)}</strong> ({log.kreditNoa} rek)</div>
                        <div style={{ color: nplPct > 5 ? '#dc2626' : '#047857' }}>
                          NPL: <strong>{fmtRp(log.kreditOsNpl)}</strong> ({nplPct.toFixed(2)}%)
                        </div>
                        <div>Tabungan: <strong>{fmtRp(log.tabunganOs)}</strong></div>
                        <div>Deposito: <strong>{fmtRp(log.depositoOs)}</strong></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PERKEMBANGAN MINGGUAN PER KANTOR & TOTAL */}
      {activeTab === 'wilayah' && (
        loading || !data ? (
          <div className="card" style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Memuat data mingguan...</div>
        ) : (
          <>
            <div className="card" style={{ padding: 20 }}>
              <h2 style={{ margin: '0 0 4px', fontSize: '1.08rem', fontWeight: 800, color: '#0f172a' }}>
                Grafik Perkembangan Mingguan ({metricLabelMap[metricMode]}) — dalam Juta Rp
              </h2>
              <p style={{ margin: '0 0 14px', fontSize: '0.8rem', color: '#64748b' }}>
                Tren akumulasi Harian → Mingguan (Minggu 1 s/d Minggu 5) per Kantor (Pusat 1, Pusat 2, Cabang) dan Total Keseluruhan
              </p>
              <div style={{ width: '100%', height: 290 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weeklyChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="minggu" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val: any) => `Rp ${Number(val).toLocaleString('id-ID')} Jt`} />
                    <Legend />
                    <Line type="monotone" dataKey="Total" stroke="#0f172a" strokeWidth={3} dot={{ r: 5 }} />
                    <Line type="monotone" dataKey="Pusat 1" stroke="#2563eb" strokeWidth={2.2} />
                    <Line type="monotone" dataKey="Pusat 2" stroke="#059669" strokeWidth={2.2} />
                    <Line type="monotone" dataKey="Cabang" stroke="#d97706" strokeWidth={2.2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card" style={{ padding: 20 }}>
              <h2 style={{ margin: '0 0 12px', fontSize: '1.08rem', fontWeight: 800, color: '#0f172a' }}>
                Tabel Perbandingan Mingguan Per Kantor & Total Keseluruhan ({metricLabelMap[metricMode]})
              </h2>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                  <thead>
                    <tr style={{ background: '#1e293b', color: 'white' }}>
                      <th style={{ padding: '9px 12px', border: '1px solid #334155', textAlign: 'left' }}>KANTOR / WILAYAH</th>
                      {[1, 2, 3, 4, 5].map((w) => (
                        <th key={w} style={{ padding: '9px 10px', border: '1px solid #334155', textAlign: 'right' }}>MINGGU {w}</th>
                      ))}
                      <th style={{ padding: '9px 10px', border: '1px solid #334155', textAlign: 'right', background: '#0369a1' }}>AKUMULASI BULANAN</th>
                      <th style={{ padding: '9px 10px', border: '1px solid #334155', textAlign: 'right', background: '#334155' }}>PERKEMBANGAN (WoW)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.perWilayah.map((w) => {
                      const d = getDeltaVal(w.wowDelta);
                      const good = isDeltaGood(d);
                      return (
                        <tr key={w.wilayah} style={{ background: 'white' }}>
                          <td style={{ padding: '9px 12px', border: '1px solid #e2e8f0', fontWeight: 800, color: '#0f172a' }}>
                            Kantor {w.label}
                          </td>
                          {[1, 2, 3, 4, 5].map((wk) => (
                            <td key={wk} style={{ padding: '9px 10px', border: '1px solid #e2e8f0', textAlign: 'right' }}>
                              {Math.round(getSnapVal(w.weeks[wk])).toLocaleString('id-ID')}
                            </td>
                          ))}
                          <td style={{ padding: '9px 10px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 800, background: '#f0f9ff' }}>
                            {Math.round(getSnapVal(w.bulanan)).toLocaleString('id-ID')}
                          </td>
                          <td style={{ padding: '9px 10px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 800, color: d === 0 ? '#64748b' : good ? '#047857' : '#dc2626' }}>
                            <div>{fmtSigned(d)}</div>
                            <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600 }}>{w.compareLabel}</div>
                          </td>
                        </tr>
                      );
                    })}

                    {/* GRAND TOTAL */}
                    <tr style={{ background: '#0284c7', color: 'white', fontWeight: 800 }}>
                      <td style={{ padding: '11px 12px', border: '1px solid #0369a1' }}>GRAND TOTAL KESELURUHAN</td>
                      {[1, 2, 3, 4, 5].map((wk) => (
                        <td key={wk} style={{ padding: '11px 10px', border: '1px solid #0369a1', textAlign: 'right' }}>
                          {Math.round(getSnapVal(data.grandTotal.weeks[wk])).toLocaleString('id-ID')}
                        </td>
                      ))}
                      <td style={{ padding: '11px 10px', border: '1px solid #0369a1', textAlign: 'right' }}>
                        {Math.round(getSnapVal(data.grandTotal.bulanan)).toLocaleString('id-ID')}
                      </td>
                      <td style={{ padding: '11px 10px', border: '1px solid #0369a1', textAlign: 'right' }}>
                        <div>{fmtSigned(getDeltaVal(data.grandTotal.wowDelta))}</div>
                        <div style={{ fontSize: '0.68rem', opacity: 0.85 }}>{data.grandTotal.compareLabel}</div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )
      )}

      {/* TAB 3: AKUMULASI 14 KANTOR KAS (M1-M5) */}
      {activeTab === 'kantor_kas' && data && (
        <div className="card" style={{ padding: 20 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: '1.08rem', fontWeight: 800, color: '#0f172a' }}>
            Akumulasi Mingguan Per Kantor Kas ({metricLabelMap[metricMode]}) — {BULAN_NAMES[bulan - 1]} {tahun}
          </h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
              <thead>
                <tr style={{ background: '#1e293b', color: 'white' }}>
                  <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'center' }}>KODE</th>
                  <th style={{ padding: '8px 10px', border: '1px solid #334155', textAlign: 'left' }}>KANTOR KAS</th>
                  <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'center' }}>MO INPUT</th>
                  {[1, 2, 3, 4, 5].map((w) => (
                    <th key={w} style={{ padding: '8px', border: '1px solid #334155', textAlign: 'right' }}>M{w}</th>
                  ))}
                  <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'right', background: '#0369a1' }}>BULANAN</th>
                  <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'right' }}>Δ MINGGUAN</th>
                </tr>
              </thead>
              <tbody>
                {data.perWilayah
                  .filter((w) => wilayahFilter === 'ALL' || w.wilayah === wilayahFilter)
                  .map((w) => (
                    <React.Fragment key={w.wilayah}>
                      {w.kantorKasList.map((kk) => {
                        const d = getDeltaVal(kk.wowDelta);
                        const good = isDeltaGood(d);
                        return (
                          <tr key={kk.kode} style={{ background: kk.warnings.length > 0 ? '#fff5f5' : 'white' }}>
                            <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>{kk.kode}</td>
                            <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', fontWeight: 600 }}>{kk.nama}</td>
                            <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center', fontSize: '0.75rem' }}>
                              {kk.moSudahInputBulanIni}/{kk.moTotal}
                            </td>
                            {[1, 2, 3, 4, 5].map((wk) => (
                              <td key={wk} style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right' }}>
                                {Math.round(getSnapVal(kk.weeks[wk])).toLocaleString('id-ID')}
                              </td>
                            ))}
                            <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 800, background: '#f0f9ff' }}>
                              {Math.round(getSnapVal(kk.bulanan)).toLocaleString('id-ID')}
                            </td>
                            <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 700, color: d === 0 ? '#64748b' : good ? '#047857' : '#dc2626' }}>
                              {fmtSigned(d)} <span style={{ fontSize: '0.68rem', color: '#64748b' }}>({kk.compareLabel})</span>
                            </td>
                          </tr>
                        );
                      })}
                      <tr style={{ background: '#d1fae5', fontWeight: 800 }}>
                        <td style={{ padding: '8px', border: '1px solid #94a3b8' }} />
                        <td colSpan={2} style={{ padding: '8px 10px', border: '1px solid #94a3b8', color: '#064e3b' }}>
                          SUBTOTAL {w.label.toUpperCase()}
                        </td>
                        {[1, 2, 3, 4, 5].map((wk) => (
                          <td key={wk} style={{ padding: '8px', border: '1px solid #94a3b8', textAlign: 'right' }}>
                            {Math.round(getSnapVal(w.weeks[wk])).toLocaleString('id-ID')}
                          </td>
                        ))}
                        <td style={{ padding: '8px', border: '1px solid #94a3b8', textAlign: 'right' }}>
                          {Math.round(getSnapVal(w.bulanan)).toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: '8px', border: '1px solid #94a3b8', textAlign: 'right', color: isDeltaGood(getDeltaVal(w.wowDelta)) ? '#047857' : '#b91c1c' }}>
                          {fmtSigned(getDeltaVal(w.wowDelta))}
                        </td>
                      </tr>
                    </React.Fragment>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: REKAP & KEPATUHAN PER MO */}
      {activeTab === 'mo' && data && (
        <div className="card" style={{ padding: 20 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: '1.08rem', fontWeight: 800, color: '#0f172a' }}>
            Perkembangan Mingguan & Kepatuhan Input Harian Per MO ({metricLabelMap[metricMode]})
          </h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
              <thead>
                <tr style={{ background: '#1e293b', color: 'white' }}>
                  <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'left' }}>NAMA MO</th>
                  <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'left' }}>KANTOR KAS</th>
                  <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'center' }}>HARI INPUT</th>
                  {[1, 2, 3, 4, 5].map((w) => (
                    <th key={w} style={{ padding: '8px', border: '1px solid #334155', textAlign: 'right' }}>M{w}</th>
                  ))}
                  <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'right', background: '#0369a1' }}>BULANAN</th>
                  <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'right' }}>Δ WoW</th>
                  <th style={{ padding: '8px', border: '1px solid #334155', textAlign: 'left' }}>STATUS / TINDAKAN</th>
                </tr>
              </thead>
              <tbody>
                {data.perMo
                  .filter((m) => wilayahFilter === 'ALL' || m.wilayah === wilayahFilter)
                  .map((mo) => {
                    const d = getDeltaVal(mo.wowDelta);
                    const good = isDeltaGood(d);
                    return (
                      <tr key={mo.userId} style={{ background: mo.warnings.length > 0 ? '#fff7f7' : 'white' }}>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', fontWeight: 700 }}>{mo.nama}</td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', color: '#475569' }}>
                          {mo.kantorKasNama} ({mo.wilayahLabel})
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700, color: mo.bulanan.hariInput === 0 ? '#dc2626' : '#0f172a' }}>
                          {mo.bulanan.hariInput} hari
                        </td>
                        {[1, 2, 3, 4, 5].map((wk) => (
                          <td key={wk} style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right' }}>
                            {Math.round(getSnapVal(mo.weeks[wk])).toLocaleString('id-ID')}
                          </td>
                        ))}
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 800, background: '#f0f9ff' }}>
                          {Math.round(getSnapVal(mo.bulanan)).toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 700, color: d === 0 ? '#64748b' : good ? '#047857' : '#dc2626' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            {d > 0 ? <TrendingUp size={13} /> : d < 0 ? <TrendingDown size={13} /> : null}
                            {fmtSigned(d)}
                          </span>
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0' }}>
                          {mo.warnings.length === 0 ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: 999, fontSize: '0.7rem', fontWeight: 800 }}>
                              <CheckCircle2 size={12} /> AMAN
                            </span>
                          ) : (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                              {mo.warnings.map((w) => (
                                <span
                                  key={w.id}
                                  title={w.detail}
                                  style={{
                                    background: w.type === 'BELUM_INPUT_MINGGU_INI' ? '#fef3c7' : '#fee2e2',
                                    color: w.type === 'BELUM_INPUT_MINGGU_INI' ? '#92400e' : '#991b1b',
                                    padding: '2px 7px',
                                    borderRadius: 6,
                                    fontSize: '0.68rem',
                                    fontWeight: 800,
                                  }}
                                >
                                  {w.type === 'OS_TURUN_MINGGUAN'
                                    ? '⚠️ OS TURUN'
                                    : w.type === 'NPL_NAIK_MINGGUAN'
                                    ? '🚨 NPL NAIK'
                                    : `⏰ BELUM INPUT M${data.currentWeekOfMonth}`}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
