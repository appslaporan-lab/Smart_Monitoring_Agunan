'use client';

import React, { useEffect, useState, useCallback } from 'react';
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
  Download,
  Edit3,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
  Landmark,
  X,
  Save,
  Sparkles,
  AlertTriangle,
  BellRing,
  Users,
  ShieldAlert,
  CheckCircle2,
  Search,
} from 'lucide-react';
import {
  BULAN_NAMES,
  WILAYAH_DEFS,
  canEditTargetForWilayah,
  type PencapaianDashboardData,
  type ProdukMetric,
  type WilayahKey,
} from '@/lib/pencapaianKantorConfig';

type ProdukTab = 'kredit' | 'tabungan' | 'deposito';
type TableViewMode = 'semua' | ProdukTab | 'npl';
type EditTab = ProdukTab | 'npl';

type EditRow = {
  subKantor: string;
  nama: string;
  wilayah: WilayahKey;
  wilayahLabel: string;
  kreditTarget: number;
  kreditCapaian: number;
  kreditNoa: number;
  kreditNpl: number;
  kreditNplNoa: number;
  tabunganTarget: number;
  tabunganCapaian: number;
  tabunganNoa: number;
  depositoTarget: number;
  depositoCapaian: number;
  depositoNoa: number;
};

function fmtRp(val: number): string {
  const rounded = Math.round(val || 0);
  const absStr = Math.abs(rounded).toLocaleString('id-ID');
  return rounded < 0 ? `-Rp ${absStr}` : `Rp ${absStr}`;
}

function fmtRpSigned(val: number): string {
  const rounded = Math.round(val || 0);
  const absStr = Math.abs(rounded).toLocaleString('id-ID');
  if (rounded > 0) return `+Rp ${absStr}`;
  if (rounded < 0) return `-Rp ${absStr}`;
  return 'Rp 0';
}

function fmtShortRp(val: number): string {
  const abs = Math.abs(val || 0);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace('.', ',')} Jt`;
  }
  return fmtRp(val);
}

function fmtPct(pct: number): string {
  return `${(pct || 0).toFixed(2).replace('.', ',')}%`;
}

function pctBadgeStyle(pct: number): React.CSSProperties {
  if (pct >= 100) {
    return { background: '#dcfce7', color: '#166534', border: '1px solid #86efac' };
  }
  if (pct >= 80) {
    return { background: '#fef9c3', color: '#854d0e', border: '1px solid #fde047' };
  }
  return { background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5' };
}

function nplBadgeStyle(nplPct: number): React.CSSProperties {
  if (nplPct > 5) {
    return { background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5' };
  }
  if (nplPct > 3) {
    return { background: '#fef9c3', color: '#854d0e', border: '1px solid #fde047' };
  }
  return { background: '#dcfce7', color: '#166534', border: '1px solid #86efac' };
}

export default function DashboardPencapaianClient({
  userNama,
  userRole,
}: {
  userNama: string;
  userRole: string;
}) {
  const now = new Date();
  const [tahun, setTahun] = useState<number>(now.getFullYear());
  const [bulan, setBulan] = useState<number>(now.getMonth() + 1);
  const [sumber, setSumber] = useState<'gabungan' | 'kelolaan_mo'>('gabungan');
  const [wilayahFilter, setWilayahFilter] = useState<'ALL' | WilayahKey>('ALL');
  const [chartTab, setChartTab] = useState<ProdukTab>('kredit');
  const [tableMode, setTableMode] = useState<TableViewMode>('semua');

  // Filter tabel MO
  const [moSearch, setMoSearch] = useState<string>('');
  const [moOnlyWarning, setMoOnlyWarning] = useState<boolean>(false);

  const [data, setData] = useState<PencapaianDashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [notifying, setNotifying] = useState<boolean>(false);

  // Modal edit state
  const [editOpen, setEditOpen] = useState<boolean>(false);
  const [editTab, setEditTab] = useState<EditTab>('kredit');
  const [editRows, setEditRows] = useState<EditRow[]>([]);
  const [saving, setSaving] = useState<boolean>(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/performa/pencapaian?tahun=${tahun}&bulan=${bulan}&sumber=${sumber}`,
        { cache: 'no-store' }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memuat data.');
      setData(json);
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat dashboard pencapaian.');
    } finally {
      setLoading(false);
    }
  }, [tahun, bulan, sumber]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openEditModal = () => {
    if (!data) return;
    setEditRows(
      data.perKantorKas.map((k) => ({
        subKantor: k.kode,
        nama: k.nama,
        wilayah: k.wilayah,
        wilayahLabel: k.wilayahLabel,
        kreditTarget: k.kredit.target,
        kreditCapaian: k.kredit.capaian,
        kreditNoa: k.kredit.noa,
        kreditNpl: k.npl.osNpl,
        kreditNplNoa: k.npl.noaNpl,
        tabunganTarget: k.tabungan.target,
        tabunganCapaian: k.tabungan.capaian,
        tabunganNoa: k.tabungan.noa,
        depositoTarget: k.deposito.target,
        depositoCapaian: k.deposito.capaian,
        depositoNoa: k.deposito.noa,
      }))
    );
    setEditOpen(true);
  };

  const handlePullFromMo = () => {
    if (!data) return;
    setEditRows(
      data.perKantorKas.map((k) => ({
        subKantor: k.kode,
        nama: k.nama,
        wilayah: k.wilayah,
        wilayahLabel: k.wilayahLabel,
        kreditTarget: canEditTargetForWilayah(userRole, k.wilayah)
          ? k.kelolaanMo.kreditTarget
          : k.kredit.target,
        kreditCapaian: k.kelolaanMo.kreditCapaian,
        kreditNoa: k.kelolaanMo.kreditNoa,
        kreditNpl: k.kelolaanMo.kreditNpl,
        kreditNplNoa: k.kelolaanMo.kreditNplNoa,
        tabunganTarget: canEditTargetForWilayah(userRole, k.wilayah)
          ? k.kelolaanMo.tabunganTarget
          : k.tabungan.target,
        tabunganCapaian: k.kelolaanMo.tabunganCapaian,
        tabunganNoa: k.kelolaanMo.tabunganNoa,
        depositoTarget: canEditTargetForWilayah(userRole, k.wilayah)
          ? k.kelolaanMo.depositoTarget
          : k.deposito.target,
        depositoCapaian: k.kelolaanMo.depositoCapaian,
        depositoNoa: k.kelolaanMo.depositoNoa,
      }))
    );
    toast.success('Data berhasil ditarik dari rekap Kelolaan MO. Klik Simpan untuk menerapkan.');
  };

  const updateEditCell = (idx: number, field: keyof EditRow, rawVal: string) => {
    const cleaned = Number(rawVal.replace(/[^0-9.-]/g, '')) || 0;
    setEditRows((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, [field]: cleaned } : r))
    );
  };

  const handleSaveManual = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/performa/pencapaian', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tahun, bulan, items: editRows }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan data.');
      if (json.notificationsSent > 0) {
        toast.success(
          `Data tersimpan. ${json.notificationsSent} peringatan otomatis dikirim ke atasan terkait.`
        );
      } else {
        toast.success('Target, Capaian, NPL & Rekening berhasil disimpan.');
      }
      setEditOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan data.');
    } finally {
      setSaving(false);
    }
  };

  const handleNotifySupervisors = async () => {
    setNotifying(true);
    try {
      const res = await fetch('/api/performa/pencapaian/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tahun, bulan, sumber }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal mengirim peringatan.');
      if (json.sentCount > 0) {
        toast.success(
          `Berhasil mengirim peringatan ke ${json.recipientCount} atasan terkait (Kepala Kas / Kasubag / Kabag / Direksi).`
        );
      } else if (json.warningsDetected === 0) {
        toast.success('Tidak ada peringatan untuk dikirim saat ini.');
      } else {
        toast('Peringatan hari ini sudah dikirim sebelumnya ke atasan terkait.', { icon: 'ℹ️' });
      }
    } catch (err: any) {
      toast.error(err.message || 'Gagal mengirim peringatan.');
    } finally {
      setNotifying(false);
    }
  };

  const handleExportExcel = () => {
    window.open(
      `/api/performa/pencapaian/export?tahun=${tahun}&bulan=${bulan}&sumber=${sumber}`,
      '_blank'
    );
  };

  const yearOptions = Array.from({ length: 6 }, (_, i) => now.getFullYear() - 2 + i);

  const visibleWilayah = data
    ? wilayahFilter === 'ALL'
      ? data.perWilayah
      : data.perWilayah.filter((w) => w.wilayah === wilayahFilter)
    : [];

  const visibleWarnings = (data?.warnings || []).filter(
    (w) => wilayahFilter === 'ALL' || w.wilayah === wilayahFilter
  );

  const filteredMo = (data?.perMo || []).filter((mo) => {
    if (wilayahFilter !== 'ALL' && mo.wilayah !== wilayahFilter) return false;
    if (moOnlyWarning && mo.warnings.length === 0) return false;
    if (moSearch.trim()) {
      const q = moSearch.toLowerCase();
      return (
        mo.nama.toLowerCase().includes(q) ||
        mo.kantorKasNama.toLowerCase().includes(q) ||
        mo.wilayahLabel.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const wilayahChartData = (data?.perWilayah || []).map((w) => {
    const m = w[chartTab];
    return {
      name: w.label,
      Target: Math.round(m.target / 1_000_000),
      Capaian: Math.round(m.capaian / 1_000_000),
    };
  });

  const kantorKasChartData = (data?.perKantorKas || [])
    .filter((k) => wilayahFilter === 'ALL' || k.wilayah === wilayahFilter)
    .map((k) => {
      const m = k[chartTab];
      return {
        name: k.nama.replace('Kas ', ''),
        Target: Math.round(m.target / 1_000_000),
        Capaian: Math.round(m.capaian / 1_000_000),
      };
    });

  const renderGrandCard = (
    title: string,
    metric: ProdukMetric,
    accent: string,
    softBg: string,
    Icon: any
  ) => {
    const isSurplus = metric.selisih >= 0;
    const clampedBar = Math.min(100, Math.max(0, metric.pct));
    return (
      <div
        className="card"
        style={{
          padding: 18,
          borderTop: `4px solid ${accent}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 11,
                background: softBg,
                color: accent,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon size={19} />
            </div>
            <div>
              <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700 }}>
                TOTAL KESELURUHAN
              </div>
              <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#0f172a' }}>
                {title}
              </div>
            </div>
          </div>
          <span
            style={{
              ...pctBadgeStyle(metric.pct),
              padding: '3px 9px',
              borderRadius: 999,
              fontWeight: 800,
              fontSize: '0.78rem',
            }}
          >
            {fmtPct(metric.pct)}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
            background: '#f8fafc',
            padding: 10,
            borderRadius: 10,
          }}
        >
          <div>
            <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600 }}>TARGET</div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#334155', marginTop: 2 }}>
              {fmtRp(metric.target)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600 }}>CAPAIAN</div>
            <div style={{ fontSize: '0.9rem', fontWeight: 800, color: accent, marginTop: 2 }}>
              {fmtRp(metric.capaian)}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '7px 10px',
            borderRadius: 9,
            background: isSurplus ? '#ecfdf5' : '#fef2f2',
            border: `1px solid ${isSurplus ? '#a7f3d0' : '#fecaca'}`,
          }}
        >
          <span
            style={{
              fontSize: '0.74rem',
              fontWeight: 700,
              color: isSurplus ? '#065f46' : '#991b1b',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            {isSurplus ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            Selisih
          </span>
          <strong style={{ fontSize: '0.86rem', color: isSurplus ? '#047857' : '#dc2626' }}>
            {fmtRpSigned(metric.selisih)}
          </strong>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem', color: '#475569' }}>
          <span>Jumlah Rekening</span>
          <strong style={{ color: '#0f172a' }}>{metric.noa.toLocaleString('id-ID')} Rek</strong>
        </div>

        <div style={{ height: 7, borderRadius: 999, background: '#e2e8f0', overflow: 'hidden' }}>
          <div
            style={{
              width: `${clampedBar}%`,
              height: '100%',
              background: accent,
              borderRadius: 999,
              transition: 'width 0.4s ease',
            }}
          />
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Hero Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #0369a1 100%)',
          borderRadius: 20,
          padding: '24px 28px',
          color: 'white',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          boxShadow: '0 12px 28px rgba(15, 23, 42, 0.16)',
        }}
      >
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: 'rgba(255,255,255,0.14)',
              padding: '4px 12px',
              borderRadius: 999,
              fontSize: '0.76rem',
              fontWeight: 700,
              marginBottom: 8,
            }}
          >
            <Building2 size={14} />
            KONSOLIDASI KANTOR KAS · PUSAT 1 · PUSAT 2 · CABANG · PER MO
          </div>
          <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800 }}>
            Dashboard Pencapaian Kredit, Tabungan, Deposito & NPL
          </h1>
          <p style={{ margin: '6px 0 0', color: '#bae6fd', fontSize: '0.88rem' }}>
            Monitoring Target, Capaian, Selisih, NPL, Jumlah Rekening, dan Early Warning Penurunan OS / Kenaikan NPL / MO Tidak Produktif.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <a
            href="/marketing/os-harian"
            className="button"
            style={{
              background: 'rgba(255,255,255,0.16)',
              color: 'white',
              border: '1px solid rgba(255,255,255,0.35)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 15px',
              fontSize: '0.85rem',
            }}
          >
            <TrendingUp size={16} />
            Perkembangan Mingguan (OS Harian)
          </a>
          {data?.canEdit && !data.isReadOnly && (
            <button
              onClick={openEditModal}
              className="button"
              style={{
                background: '#f59e0b',
                color: '#0f172a',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 16px',
                fontSize: '0.86rem',
              }}
            >
              <Edit3 size={16} />
              Input Target, Capaian & NPL
            </button>
          )}
          <button
            onClick={handleExportExcel}
            className="button"
            style={{
              background: '#10b981',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 16px',
              fontSize: '0.86rem',
            }}
          >
            <Download size={16} />
            Ekspor Excel (F4)
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div
        className="card"
        style={{
          padding: 16,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'flex-end',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: 4 }}>
              BULAN
            </label>
            <select
              value={bulan}
              onChange={(e) => setBulan(Number(e.target.value))}
              className="inputField"
              style={{ padding: '8px 12px', minWidth: 140, textTransform: 'none' }}
            >
              {BULAN_NAMES.map((name, i) => (
                <option key={name} value={i + 1}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: 4 }}>
              TAHUN
            </label>
            <select
              value={tahun}
              onChange={(e) => setTahun(Number(e.target.value))}
              className="inputField"
              style={{ padding: '8px 12px', minWidth: 100, textTransform: 'none' }}
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: 4 }}>
              SUMBER DATA
            </label>
            <select
              value={sumber}
              onChange={(e) => setSumber(e.target.value as 'gabungan' | 'kelolaan_mo')}
              className="inputField"
              style={{ padding: '8px 12px', minWidth: 230, textTransform: 'none' }}
            >
              <option value="gabungan">Resmi Kantor Kas (+ Fallback Kelolaan MO)</option>
              <option value="kelolaan_mo">Murni Rekap Otomatis Kelolaan MO</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', marginBottom: 4 }}>
              FILTER KANTOR / WILAYAH
            </label>
            <select
              value={wilayahFilter}
              onChange={(e) => setWilayahFilter(e.target.value as 'ALL' | WilayahKey)}
              className="inputField"
              style={{ padding: '8px 12px', minWidth: 160, textTransform: 'none' }}
            >
              <option value="ALL">Semua Kantor (14 Kas)</option>
              <option value="PUSAT_1">Pusat 1 (5 Kas)</option>
              <option value="PUSAT_2">Pusat 2 (4 Kas)</option>
              <option value="CABANG">Cabang (5 Kas)</option>
            </select>
          </div>
        </div>

        <button
          onClick={fetchData}
          className="button secondary"
          style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 14px', fontSize: '0.85rem' }}
        >
          <RefreshCw size={15} />
          Muat Ulang
        </button>
      </div>

      {data?.isReadOnly && (
        <div
          style={{
            padding: '10px 16px',
            borderRadius: 12,
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            color: '#1e40af',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          Mode Read-Only ({userRole}): Anda dapat memantau seluruh pencapaian, NPL, peringatan dini, dan mengekspor laporan Excel.
        </div>
      )}

      {loading || !data ? (
        <div className="card" style={{ padding: 48, textAlign: 'center', color: '#64748b' }}>
          Memuat data pencapaian Kredit, Tabungan, Deposito & NPL...
        </div>
      ) : (
        <>
          {/* PANEL EARLY WARNING SYSTEM */}
          {visibleWarnings.length > 0 && (
            <div
              style={{
                background: '#fef2f2',
                border: '1.5px solid #fca5a5',
                borderRadius: 16,
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      background: '#dc2626',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#991b1b' }}>
                      Peringatan Dini (Early Warning) — {visibleWarnings.length} Temuan Memerlukan Tindakan Atasan
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#b91c1c', marginTop: 2 }}>
                      OS Turun: <strong>{data.warningSummary.osTurun}</strong> · NPL Naik/Tinggi:{' '}
                      <strong>{data.warningSummary.nplNaik + data.warningSummary.nplTinggi}</strong> · MO Tidak Produktif:{' '}
                      <strong>{data.warningSummary.moTidakProduktif}</strong>
                    </div>
                  </div>
                </div>

                {data.canEdit && !data.isReadOnly && (
                  <button
                    onClick={handleNotifySupervisors}
                    disabled={notifying}
                    className="button danger"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '9px 16px',
                      fontSize: '0.84rem',
                    }}
                  >
                    <BellRing size={16} />
                    {notifying ? 'Mengirim Peringatan...' : 'Kirim Peringatan ke Atasan'}
                  </button>
                )}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                  gap: 10,
                  maxHeight: 240,
                  overflowY: 'auto',
                }}
              >
                {visibleWarnings.slice(0, 12).map((w) => {
                  const typeLabel =
                    w.type === 'OS_TURUN'
                      ? 'OS TURUN'
                      : w.type === 'NPL_NAIK'
                      ? 'NPL NAIK'
                      : w.type === 'NPL_TINGGI'
                      ? 'NPL > 5%'
                      : 'MO TIDAK PRODUKTIF';
                  const pillBg =
                    w.type === 'MO_TIDAK_PRODUKTIF' ? '#fef3c7' : '#fee2e2';
                  const pillColor =
                    w.type === 'MO_TIDAK_PRODUKTIF' ? '#92400e' : '#991b1b';
                  return (
                    <div
                      key={w.id}
                      style={{
                        background: 'white',
                        borderRadius: 12,
                        padding: '10px 12px',
                        border: '1px solid #fecaca',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>{w.judul}</strong>
                        <span
                          style={{
                            fontSize: '0.66rem',
                            fontWeight: 800,
                            padding: '2px 7px',
                            borderRadius: 999,
                            background: pillBg,
                            color: pillColor,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {typeLabel}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.76rem', color: '#475569' }}>{w.detail}</div>
                    </div>
                  );
                })}
              </div>
              {visibleWarnings.length > 12 && (
                <div style={{ fontSize: '0.76rem', color: '#991b1b', fontWeight: 600 }}>
                  ...dan {visibleWarnings.length - 12} peringatan lainnya. Lihat detail lengkap pada tabel MO & Kantor Kas di bawah.
                </div>
              )}
            </div>
          )}

          {/* 1. GRAND TOTAL KESELURUHAN (4 Kartu Utama: Kredit, Tabungan, Deposito, NPL & Rekening) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 16,
            }}
          >
            {renderGrandCard('KREDIT', data.grandTotal.kredit, '#2563eb', '#eff6ff', Wallet)}
            {renderGrandCard('TABUNGAN', data.grandTotal.tabungan, '#059669', '#ecfdf5', PiggyBank)}
            {renderGrandCard('DEPOSITO', data.grandTotal.deposito, '#d97706', '#fffbeb', Landmark)}

            {/* KARTU 4: NPL KESELURUHAN */}
            <div
              className="card"
              style={{
                padding: 18,
                borderTop: `4px solid ${data.grandTotal.npl.nplPct > 5 ? '#dc2626' : '#7c3aed'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 11,
                      background: data.grandTotal.npl.nplPct > 5 ? '#fef2f2' : '#f5f3ff',
                      color: data.grandTotal.npl.nplPct > 5 ? '#dc2626' : '#7c3aed',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ShieldAlert size={19} />
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 700 }}>
                      KUALITAS KREDIT
                    </div>
                    <div style={{ fontSize: '1.02rem', fontWeight: 800, color: '#0f172a' }}>
                      NPL KESELURUHAN
                    </div>
                  </div>
                </div>
                <span
                  style={{
                    ...nplBadgeStyle(data.grandTotal.npl.nplPct),
                    padding: '3px 9px',
                    borderRadius: 999,
                    fontWeight: 800,
                    fontSize: '0.78rem',
                  }}
                >
                  {fmtPct(data.grandTotal.npl.nplPct)}
                </span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 8,
                  background: '#f8fafc',
                  padding: 10,
                  borderRadius: 10,
                }}
              >
                <div>
                  <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600 }}>OS NPL</div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#dc2626', marginTop: 2 }}>
                    {fmtRp(data.grandTotal.npl.osNpl)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600 }}>REK NPL</div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a', marginTop: 2 }}>
                    {data.grandTotal.npl.noaNpl.toLocaleString('id-ID')} Rek
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '7px 10px',
                  borderRadius: 9,
                  background: data.grandTotal.npl.deltaOsNpl <= 0 ? '#ecfdf5' : '#fef2f2',
                  border: `1px solid ${data.grandTotal.npl.deltaOsNpl <= 0 ? '#a7f3d0' : '#fecaca'}`,
                }}
              >
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>
                  Perubahan NPL (MoM)
                </span>
                <strong
                  style={{
                    fontSize: '0.84rem',
                    color: data.grandTotal.npl.deltaOsNpl <= 0 ? '#047857' : '#dc2626',
                  }}
                >
                  {fmtRpSigned(data.grandTotal.npl.deltaOsNpl)}
                </strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem', color: '#475569' }}>
                <span>Total Rek (K+T+D)</span>
                <strong style={{ color: '#0f172a' }}>
                  {(
                    data.grandTotal.kredit.noa +
                    data.grandTotal.tabungan.noa +
                    data.grandTotal.deposito.noa
                  ).toLocaleString('id-ID')}{' '}
                  Rek
                </strong>
              </div>
            </div>
          </div>

          {/* 2. RINGKASAN PER KANTOR (PUSAT 1, PUSAT 2, CABANG) */}
          <div>
            <h2 style={{ margin: '4px 0 12px', fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
              Ringkasan Pencapaian & NPL Per Kantor (Pusat 1, Pusat 2 & Cabang)
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                gap: 16,
              }}
            >
              {data.perWilayah.map((w) => {
                const def = WILAYAH_DEFS.find((d) => d.key === w.wilayah);
                const rows: { label: string; m: ProdukMetric; color: string }[] = [
                  { label: 'Kredit', m: w.kredit, color: '#1d4ed8' },
                  { label: 'Tabungan', m: w.tabungan, color: '#047857' },
                  { label: 'Deposito', m: w.deposito, color: '#b45309' },
                ];
                return (
                  <div key={w.wilayah} className="card" style={{ padding: 18 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 12,
                        paddingBottom: 10,
                        borderBottom: '1px solid #e2e8f0',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          style={{
                            width: 10,
                            height: 24,
                            borderRadius: 6,
                            background: def?.color || '#334155',
                          }}
                        />
                        <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                          Kantor {w.label}
                        </span>
                      </div>
                      <span
                        style={{
                          ...nplBadgeStyle(w.npl.nplPct),
                          fontSize: '0.73rem',
                          fontWeight: 800,
                          padding: '3px 9px',
                          borderRadius: 999,
                        }}
                      >
                        NPL {fmtPct(w.npl.nplPct)} ({w.npl.noaNpl} rek)
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                      {rows.map((r) => (
                        <div
                          key={r.label}
                          style={{
                            padding: '9px 11px',
                            borderRadius: 11,
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                            <strong style={{ fontSize: '0.85rem', color: r.color }}>
                              {r.label} <span style={{ color: '#64748b', fontWeight: 600 }}>({r.m.noa.toLocaleString('id-ID')} rek)</span>
                            </strong>
                            <span
                              style={{
                                ...pctBadgeStyle(r.m.pct),
                                padding: '2px 8px',
                                borderRadius: 999,
                                fontSize: '0.73rem',
                                fontWeight: 800,
                              }}
                            >
                              {fmtPct(r.m.pct)}
                            </span>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, fontSize: '0.76rem' }}>
                            <div>
                              <div style={{ color: '#64748b', fontSize: '0.67rem' }}>Target</div>
                              <div style={{ fontWeight: 700, color: '#334155' }}>{fmtShortRp(r.m.target)}</div>
                            </div>
                            <div>
                              <div style={{ color: '#64748b', fontSize: '0.67rem' }}>Capaian</div>
                              <div style={{ fontWeight: 800, color: '#0f172a' }}>{fmtShortRp(r.m.capaian)}</div>
                            </div>
                            <div>
                              <div style={{ color: '#64748b', fontSize: '0.67rem' }}>Selisih</div>
                              <div
                                style={{
                                  fontWeight: 800,
                                  color: r.m.selisih >= 0 ? '#047857' : '#dc2626',
                                }}
                              >
                                {r.m.selisih > 0 ? '+' : ''}
                                {fmtShortRp(r.m.selisih)}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}

                      {/* Ringkasan NPL Wilayah */}
                      <div
                        style={{
                          padding: '8px 11px',
                          borderRadius: 11,
                          background: w.npl.nplPct > 5 ? '#fef2f2' : '#f8fafc',
                          border: `1px solid ${w.npl.nplPct > 5 ? '#fecaca' : '#e2e8f0'}`,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: '0.78rem',
                        }}
                      >
                        <span style={{ fontWeight: 700, color: '#991b1b' }}>OS NPL Wilayah</span>
                        <strong style={{ color: '#dc2626' }}>
                          {fmtShortRp(w.npl.osNpl)} ({w.npl.noaNpl.toLocaleString('id-ID')} rek)
                        </strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. GRAFIK TARGET VS CAPAIAN */}
          <div className="card" style={{ padding: 20 }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                marginBottom: 16,
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                  Grafik Target vs Capaian (dalam Juta Rp)
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                  Perbandingan Per Kantor (Pusat 1, Pusat 2, Cabang) dan Masing-Masing Kantor Kas
                </p>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {(
                  [
                    { key: 'kredit', label: 'Kredit', color: '#2563eb' },
                    { key: 'tabungan', label: 'Tabungan', color: '#059669' },
                    { key: 'deposito', label: 'Deposito', color: '#d97706' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setChartTab(t.key)}
                    style={{
                      padding: '7px 14px',
                      borderRadius: 10,
                      border: chartTab === t.key ? `1.5px solid ${t.color}` : '1px solid #cbd5e1',
                      background: chartTab === t.key ? t.color : 'white',
                      color: chartTab === t.key ? 'white' : '#334155',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(280px, 1fr) minmax(420px, 2fr)',
                gap: 20,
              }}
            >
              <div style={{ background: '#f8fafc', borderRadius: 14, padding: 14, border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: 8 }}>
                  Per Kantor (Pusat 1 · Pusat 2 · Cabang)
                </div>
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={wilayahChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val: any) => `Rp ${Number(val).toLocaleString('id-ID')} Jt`} />
                      <Legend />
                      <Bar dataKey="Target" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                      <Bar
                        dataKey="Capaian"
                        fill={chartTab === 'kredit' ? '#2563eb' : chartTab === 'tabungan' ? '#059669' : '#d97706'}
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div style={{ background: '#f8fafc', borderRadius: 14, padding: 14, border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: 8 }}>
                  Per Kantor Kas
                </div>
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={kantorKasChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-22} textAnchor="end" height={52} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val: any) => `Rp ${Number(val).toLocaleString('id-ID')} Jt`} />
                      <Legend />
                      <Bar dataKey="Target" fill="#94a3b8" radius={[5, 5, 0, 0]} />
                      <Bar
                        dataKey="Capaian"
                        fill={chartTab === 'kredit' ? '#2563eb' : chartTab === 'tabungan' ? '#059669' : '#d97706'}
                        radius={[5, 5, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>

          {/* 4. TABEL MATRIKS KONSOLIDASI KANTOR KAS, PER KANTOR & GRAND TOTAL */}
          <div className="card" style={{ padding: 20 }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                  Tabel Pencapaian, NPL & Rekening — Per Kantor Kas, Per Kantor & Total Keseluruhan
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                  Periode {BULAN_NAMES[bulan - 1]} {tahun} · Selisih = Capaian − Target
                </p>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(
                  [
                    { key: 'semua', label: 'Semua Kolom' },
                    { key: 'kredit', label: 'Fokus Kredit' },
                    { key: 'npl', label: 'Fokus NPL & Rekening' },
                    { key: 'tabungan', label: 'Fokus Tabungan' },
                    { key: 'deposito', label: 'Fokus Deposito' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.key}
                    onClick={() => setTableMode(m.key)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 9,
                      border: tableMode === m.key ? '1.5px solid #1e3a8a' : '1px solid #cbd5e1',
                      background: tableMode === m.key ? '#1e3a8a' : 'white',
                      color: tableMode === m.key ? 'white' : '#334155',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '0.78rem',
                  whiteSpace: 'nowrap',
                }}
              >
                <thead>
                  <tr>
                    <th rowSpan={2} style={{ border: '1px solid #cbd5e1', padding: '9px 7px', background: '#1e293b', color: 'white', textAlign: 'center' }}>
                      KODE
                    </th>
                    <th rowSpan={2} style={{ border: '1px solid #cbd5e1', padding: '9px 10px', background: '#1e293b', color: 'white', textAlign: 'left' }}>
                      KANTOR KAS / WILAYAH
                    </th>
                    {(tableMode === 'semua' || tableMode === 'kredit') && (
                      <th colSpan={5} style={{ border: '1px solid #cbd5e1', padding: '7px', background: '#1d4ed8', color: 'white', textAlign: 'center' }}>
                        KREDIT
                      </th>
                    )}
                    {(tableMode === 'semua' || tableMode === 'npl') && (
                      <th colSpan={3} style={{ border: '1px solid #cbd5e1', padding: '7px', background: '#dc2626', color: 'white', textAlign: 'center' }}>
                        NPL KREDIT
                      </th>
                    )}
                    {(tableMode === 'semua' || tableMode === 'tabungan') && (
                      <th colSpan={5} style={{ border: '1px solid #cbd5e1', padding: '7px', background: '#047857', color: 'white', textAlign: 'center' }}>
                        TABUNGAN
                      </th>
                    )}
                    {(tableMode === 'semua' || tableMode === 'deposito') && (
                      <th colSpan={5} style={{ border: '1px solid #cbd5e1', padding: '7px', background: '#b45309', color: 'white', textAlign: 'center' }}>
                        DEPOSITO
                      </th>
                    )}
                    {tableMode === 'npl' && (
                      <th colSpan={3} style={{ border: '1px solid #cbd5e1', padding: '7px', background: '#334155', color: 'white', textAlign: 'center' }}>
                        JUMLAH REKENING (NOA)
                      </th>
                    )}
                  </tr>
                  <tr>
                    {(tableMode === 'semua' || tableMode === 'kredit') && (
                      <>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#eff6ff', color: '#1e3a8a', textAlign: 'right' }}>Target</th>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#eff6ff', color: '#1e3a8a', textAlign: 'right' }}>Capaian</th>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#eff6ff', color: '#1e3a8a', textAlign: 'right' }}>Selisih</th>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#eff6ff', color: '#1e3a8a', textAlign: 'right' }}>%</th>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#eff6ff', color: '#1e3a8a', textAlign: 'center' }}>Rek</th>
                      </>
                    )}
                    {(tableMode === 'semua' || tableMode === 'npl') && (
                      <>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#fef2f2', color: '#991b1b', textAlign: 'right' }}>OS NPL</th>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#fef2f2', color: '#991b1b', textAlign: 'center' }}>Rek NPL</th>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#fef2f2', color: '#991b1b', textAlign: 'right' }}>% NPL</th>
                      </>
                    )}
                    {(tableMode === 'semua' || tableMode === 'tabungan') && (
                      <>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#ecfdf5', color: '#065f46', textAlign: 'right' }}>Target</th>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#ecfdf5', color: '#065f46', textAlign: 'right' }}>Capaian</th>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#ecfdf5', color: '#065f46', textAlign: 'right' }}>Selisih</th>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#ecfdf5', color: '#065f46', textAlign: 'right' }}>%</th>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#ecfdf5', color: '#065f46', textAlign: 'center' }}>Rek</th>
                      </>
                    )}
                    {(tableMode === 'semua' || tableMode === 'deposito') && (
                      <>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#fffbeb', color: '#92400e', textAlign: 'right' }}>Target</th>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#fffbeb', color: '#92400e', textAlign: 'right' }}>Capaian</th>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#fffbeb', color: '#92400e', textAlign: 'right' }}>Selisih</th>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#fffbeb', color: '#92400e', textAlign: 'right' }}>%</th>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#fffbeb', color: '#92400e', textAlign: 'center' }}>Rek</th>
                      </>
                    )}
                    {tableMode === 'npl' && (
                      <>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#f1f5f9', color: '#0f172a', textAlign: 'center' }}>Rek Kredit</th>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#f1f5f9', color: '#0f172a', textAlign: 'center' }}>Rek Tabungan</th>
                        <th style={{ border: '1px solid #cbd5e1', padding: '6px 7px', background: '#f1f5f9', color: '#0f172a', textAlign: 'center' }}>Rek Deposito</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {visibleWilayah.map((w) => (
                    <React.Fragment key={w.wilayah}>
                      {w.kantorKasList.map((kk) => (
                        <tr key={kk.kode} style={{ background: kk.warnings.length > 0 ? '#fff5f5' : 'white' }}>
                          <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'center', fontWeight: 700, color: '#475569' }}>
                            {kk.kode}
                          </td>
                          <td style={{ border: '1px solid #e2e8f0', padding: '7px 10px', fontWeight: 600, color: '#0f172a' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span>{kk.nama}</span>
                              {kk.warnings.length > 0 && (
                                <span
                                  title={kk.warnings.map((x) => x.detail).join(' | ')}
                                  style={{
                                    fontSize: '0.64rem',
                                    padding: '1px 6px',
                                    borderRadius: 6,
                                    background: '#fee2e2',
                                    color: '#991b1b',
                                    fontWeight: 800,
                                  }}
                                >
                                  ⚠️ {kk.warnings.length}
                                </span>
                              )}
                            </div>
                          </td>
                          {(tableMode === 'semua' || tableMode === 'kredit') && (
                            <>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'right' }}>{Math.round(kk.kredit.target).toLocaleString('id-ID')}</td>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'right', fontWeight: 700 }}>{Math.round(kk.kredit.capaian).toLocaleString('id-ID')}</td>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'right', fontWeight: 700, color: kk.kredit.selisih >= 0 ? '#047857' : '#dc2626' }}>
                                {kk.kredit.selisih > 0 ? '+' : ''}{Math.round(kk.kredit.selisih).toLocaleString('id-ID')}
                              </td>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'right' }}>
                                <span style={{ ...pctBadgeStyle(kk.kredit.pct), padding: '1px 6px', borderRadius: 5, fontSize: '0.72rem', fontWeight: 700 }}>
                                  {fmtPct(kk.kredit.pct)}
                                </span>
                              </td>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'center', fontWeight: 600 }}>{kk.kredit.noa.toLocaleString('id-ID')}</td>
                            </>
                          )}
                          {(tableMode === 'semua' || tableMode === 'npl') && (
                            <>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'right', fontWeight: 700, color: '#b91c1c' }}>
                                {Math.round(kk.npl.osNpl).toLocaleString('id-ID')}
                              </td>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'center', fontWeight: 600 }}>
                                {kk.npl.noaNpl.toLocaleString('id-ID')}
                              </td>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'right' }}>
                                <span style={{ ...nplBadgeStyle(kk.npl.nplPct), padding: '1px 6px', borderRadius: 5, fontSize: '0.72rem', fontWeight: 800 }}>
                                  {fmtPct(kk.npl.nplPct)}
                                </span>
                              </td>
                            </>
                          )}
                          {(tableMode === 'semua' || tableMode === 'tabungan') && (
                            <>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'right' }}>{Math.round(kk.tabungan.target).toLocaleString('id-ID')}</td>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'right', fontWeight: 700 }}>{Math.round(kk.tabungan.capaian).toLocaleString('id-ID')}</td>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'right', fontWeight: 700, color: kk.tabungan.selisih >= 0 ? '#047857' : '#dc2626' }}>
                                {kk.tabungan.selisih > 0 ? '+' : ''}{Math.round(kk.tabungan.selisih).toLocaleString('id-ID')}
                              </td>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'right' }}>
                                <span style={{ ...pctBadgeStyle(kk.tabungan.pct), padding: '1px 6px', borderRadius: 5, fontSize: '0.72rem', fontWeight: 700 }}>
                                  {fmtPct(kk.tabungan.pct)}
                                </span>
                              </td>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'center', fontWeight: 600 }}>{kk.tabungan.noa.toLocaleString('id-ID')}</td>
                            </>
                          )}
                          {(tableMode === 'semua' || tableMode === 'deposito') && (
                            <>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'right' }}>{Math.round(kk.deposito.target).toLocaleString('id-ID')}</td>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'right', fontWeight: 700 }}>{Math.round(kk.deposito.capaian).toLocaleString('id-ID')}</td>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'right', fontWeight: 700, color: kk.deposito.selisih >= 0 ? '#047857' : '#dc2626' }}>
                                {kk.deposito.selisih > 0 ? '+' : ''}{Math.round(kk.deposito.selisih).toLocaleString('id-ID')}
                              </td>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'right' }}>
                                <span style={{ ...pctBadgeStyle(kk.deposito.pct), padding: '1px 6px', borderRadius: 5, fontSize: '0.72rem', fontWeight: 700 }}>
                                  {fmtPct(kk.deposito.pct)}
                                </span>
                              </td>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'center', fontWeight: 600 }}>{kk.deposito.noa.toLocaleString('id-ID')}</td>
                            </>
                          )}
                          {tableMode === 'npl' && (
                            <>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'center', fontWeight: 700 }}>{kk.kredit.noa.toLocaleString('id-ID')}</td>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'center', fontWeight: 700 }}>{kk.tabungan.noa.toLocaleString('id-ID')}</td>
                              <td style={{ border: '1px solid #e2e8f0', padding: '7px', textAlign: 'center', fontWeight: 700 }}>{kk.deposito.noa.toLocaleString('id-ID')}</td>
                            </>
                          )}
                        </tr>
                      ))}

                      {/* SUBTOTAL PER KANTOR */}
                      <tr style={{ background: '#d1fae5', fontWeight: 800 }}>
                        <td style={{ border: '1px solid #94a3b8', padding: '8px 7px' }} />
                        <td style={{ border: '1px solid #94a3b8', padding: '8px 10px', color: '#064e3b' }}>
                          SUBTOTAL {w.label.toUpperCase()}
                        </td>
                        {(tableMode === 'semua' || tableMode === 'kredit') && (
                          <>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'right' }}>{Math.round(w.kredit.target).toLocaleString('id-ID')}</td>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'right' }}>{Math.round(w.kredit.capaian).toLocaleString('id-ID')}</td>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'right', color: w.kredit.selisih >= 0 ? '#047857' : '#b91c1c' }}>
                              {w.kredit.selisih > 0 ? '+' : ''}{Math.round(w.kredit.selisih).toLocaleString('id-ID')}
                            </td>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'right' }}>{fmtPct(w.kredit.pct)}</td>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'center' }}>{w.kredit.noa.toLocaleString('id-ID')}</td>
                          </>
                        )}
                        {(tableMode === 'semua' || tableMode === 'npl') && (
                          <>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'right', color: '#991b1b' }}>{Math.round(w.npl.osNpl).toLocaleString('id-ID')}</td>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'center' }}>{w.npl.noaNpl.toLocaleString('id-ID')}</td>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'right', color: w.npl.nplPct > 5 ? '#b91c1c' : '#064e3b' }}>{fmtPct(w.npl.nplPct)}</td>
                          </>
                        )}
                        {(tableMode === 'semua' || tableMode === 'tabungan') && (
                          <>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'right' }}>{Math.round(w.tabungan.target).toLocaleString('id-ID')}</td>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'right' }}>{Math.round(w.tabungan.capaian).toLocaleString('id-ID')}</td>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'right', color: w.tabungan.selisih >= 0 ? '#047857' : '#b91c1c' }}>
                              {w.tabungan.selisih > 0 ? '+' : ''}{Math.round(w.tabungan.selisih).toLocaleString('id-ID')}
                            </td>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'right' }}>{fmtPct(w.tabungan.pct)}</td>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'center' }}>{w.tabungan.noa.toLocaleString('id-ID')}</td>
                          </>
                        )}
                        {(tableMode === 'semua' || tableMode === 'deposito') && (
                          <>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'right' }}>{Math.round(w.deposito.target).toLocaleString('id-ID')}</td>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'right' }}>{Math.round(w.deposito.capaian).toLocaleString('id-ID')}</td>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'right', color: w.deposito.selisih >= 0 ? '#047857' : '#b91c1c' }}>
                              {w.deposito.selisih > 0 ? '+' : ''}{Math.round(w.deposito.selisih).toLocaleString('id-ID')}
                            </td>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'right' }}>{fmtPct(w.deposito.pct)}</td>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'center' }}>{w.deposito.noa.toLocaleString('id-ID')}</td>
                          </>
                        )}
                        {tableMode === 'npl' && (
                          <>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'center' }}>{w.kredit.noa.toLocaleString('id-ID')}</td>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'center' }}>{w.tabungan.noa.toLocaleString('id-ID')}</td>
                            <td style={{ border: '1px solid #94a3b8', padding: '8px 7px', textAlign: 'center' }}>{w.deposito.noa.toLocaleString('id-ID')}</td>
                          </>
                        )}
                      </tr>
                    </React.Fragment>
                  ))}

                  {/* GRAND TOTAL KESELURUHAN */}
                  {wilayahFilter === 'ALL' && (
                    <tr style={{ background: '#0284c7', color: 'white', fontWeight: 800 }}>
                      <td style={{ border: '1px solid #0369a1', padding: '10px 7px' }} />
                      <td style={{ border: '1px solid #0369a1', padding: '10px 10px' }}>GRAND TOTAL KESELURUHAN</td>
                      {(tableMode === 'semua' || tableMode === 'kredit') && (
                        <>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'right' }}>{Math.round(data.grandTotal.kredit.target).toLocaleString('id-ID')}</td>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'right' }}>{Math.round(data.grandTotal.kredit.capaian).toLocaleString('id-ID')}</td>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'right', color: data.grandTotal.kredit.selisih >= 0 ? '#bbf7d0' : '#fecaca' }}>
                            {data.grandTotal.kredit.selisih > 0 ? '+' : ''}{Math.round(data.grandTotal.kredit.selisih).toLocaleString('id-ID')}
                          </td>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'right' }}>{fmtPct(data.grandTotal.kredit.pct)}</td>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'center' }}>{data.grandTotal.kredit.noa.toLocaleString('id-ID')}</td>
                        </>
                      )}
                      {(tableMode === 'semua' || tableMode === 'npl') && (
                        <>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'right' }}>{Math.round(data.grandTotal.npl.osNpl).toLocaleString('id-ID')}</td>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'center' }}>{data.grandTotal.npl.noaNpl.toLocaleString('id-ID')}</td>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'right' }}>{fmtPct(data.grandTotal.npl.nplPct)}</td>
                        </>
                      )}
                      {(tableMode === 'semua' || tableMode === 'tabungan') && (
                        <>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'right' }}>{Math.round(data.grandTotal.tabungan.target).toLocaleString('id-ID')}</td>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'right' }}>{Math.round(data.grandTotal.tabungan.capaian).toLocaleString('id-ID')}</td>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'right', color: data.grandTotal.tabungan.selisih >= 0 ? '#bbf7d0' : '#fecaca' }}>
                            {data.grandTotal.tabungan.selisih > 0 ? '+' : ''}{Math.round(data.grandTotal.tabungan.selisih).toLocaleString('id-ID')}
                          </td>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'right' }}>{fmtPct(data.grandTotal.tabungan.pct)}</td>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'center' }}>{data.grandTotal.tabungan.noa.toLocaleString('id-ID')}</td>
                        </>
                      )}
                      {(tableMode === 'semua' || tableMode === 'deposito') && (
                        <>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'right' }}>{Math.round(data.grandTotal.deposito.target).toLocaleString('id-ID')}</td>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'right' }}>{Math.round(data.grandTotal.deposito.capaian).toLocaleString('id-ID')}</td>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'right', color: data.grandTotal.deposito.selisih >= 0 ? '#bbf7d0' : '#fecaca' }}>
                            {data.grandTotal.deposito.selisih > 0 ? '+' : ''}{Math.round(data.grandTotal.deposito.selisih).toLocaleString('id-ID')}
                          </td>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'right' }}>{fmtPct(data.grandTotal.deposito.pct)}</td>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'center' }}>{data.grandTotal.deposito.noa.toLocaleString('id-ID')}</td>
                        </>
                      )}
                      {tableMode === 'npl' && (
                        <>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'center' }}>{data.grandTotal.kredit.noa.toLocaleString('id-ID')}</td>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'center' }}>{data.grandTotal.tabungan.noa.toLocaleString('id-ID')}</td>
                          <td style={{ border: '1px solid #0369a1', padding: '10px 7px', textAlign: 'center' }}>{data.grandTotal.deposito.noa.toLocaleString('id-ID')}</td>
                        </>
                      )}
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 5. TABEL NPL, OS, REKENING & PRODUKTIVITAS PER MO */}
          <div className="card" style={{ padding: 20 }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 11,
                    background: '#eff6ff',
                    color: '#1d4ed8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Users size={19} />
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                    Monitoring NPL, OS, Rekening & Produktivitas Masing-Masing MO
                  </h2>
                  <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                    Menampilkan {filteredMo.length} dari {data.perMo.length} MO/AO/FO · Deteksi otomatis OS Turun, NPL Naik/Tinggi & Produktivitas Rendah
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#94a3b8' }} />
                  <input
                    type="text"
                    placeholder="Cari nama MO / Kantor Kas..."
                    value={moSearch}
                    onChange={(e) => setMoSearch(e.target.value)}
                    style={{
                      padding: '7px 10px 7px 30px',
                      borderRadius: 9,
                      border: '1px solid #cbd5e1',
                      fontSize: '0.8rem',
                      minWidth: 200,
                    }}
                  />
                </div>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    color: '#991b1b',
                    background: '#fef2f2',
                    padding: '7px 12px',
                    borderRadius: 9,
                    border: '1px solid #fecaca',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={moOnlyWarning}
                    onChange={(e) => setMoOnlyWarning(e.target.checked)}
                  />
                  Hanya MO Bermasalah / Warning
                </label>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '0.78rem',
                  whiteSpace: 'nowrap',
                }}
              >
                <thead>
                  <tr style={{ background: '#1e293b', color: 'white' }}>
                    <th style={{ padding: '9px 8px', border: '1px solid #334155', textAlign: 'center' }}>NO</th>
                    <th style={{ padding: '9px 10px', border: '1px solid #334155', textAlign: 'left' }}>NAMA MO</th>
                    <th style={{ padding: '9px 8px', border: '1px solid #334155', textAlign: 'left' }}>KANTOR KAS</th>
                    <th style={{ padding: '9px 8px', border: '1px solid #334155', textAlign: 'right' }}>OS KREDIT</th>
                    <th style={{ padding: '9px 8px', border: '1px solid #334155', textAlign: 'center' }}>REK</th>
                    <th style={{ padding: '9px 8px', border: '1px solid #334155', textAlign: 'right' }}>PERUBAHAN OS</th>
                    <th style={{ padding: '9px 8px', border: '1px solid #334155', textAlign: 'right' }}>OS NPL</th>
                    <th style={{ padding: '9px 8px', border: '1px solid #334155', textAlign: 'center' }}>REK NPL</th>
                    <th style={{ padding: '9px 8px', border: '1px solid #334155', textAlign: 'right' }}>% NPL</th>
                    <th style={{ padding: '9px 8px', border: '1px solid #334155', textAlign: 'right' }}>PERUBAHAN NPL</th>
                    <th style={{ padding: '9px 8px', border: '1px solid #334155', textAlign: 'center' }}>AKTIVITAS</th>
                    <th style={{ padding: '9px 10px', border: '1px solid #334155', textAlign: 'left' }}>STATUS / WARNING</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMo.length === 0 ? (
                    <tr>
                      <td colSpan={12} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>
                        Tidak ada data MO yang cocok dengan filter.
                      </td>
                    </tr>
                  ) : (
                    filteredMo.map((mo, idx) => (
                      <tr key={mo.userId} style={{ background: mo.warnings.length > 0 ? '#fff7f7' : 'white' }}>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>{idx + 1}</td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', fontWeight: 700, color: '#0f172a' }}>
                          {mo.nama}
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', color: '#475569' }}>
                          {mo.kantorKasNama} <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>({mo.wilayahLabel})</span>
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 700 }}>
                          {Math.round(mo.kredit.capaian).toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                          {mo.kredit.noa.toLocaleString('id-ID')}
                        </td>
                        <td
                          style={{
                            padding: '7px 8px',
                            border: '1px solid #e2e8f0',
                            textAlign: 'right',
                            fontWeight: 700,
                            color: mo.npl.deltaOsKredit < 0 ? '#dc2626' : mo.npl.deltaOsKredit > 0 ? '#047857' : '#64748b',
                          }}
                        >
                          {mo.npl.deltaOsKredit > 0 ? '+' : ''}
                          {Math.round(mo.npl.deltaOsKredit).toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 700, color: '#b91c1c' }}>
                          {Math.round(mo.npl.osNpl).toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                          {mo.npl.noaNpl.toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: '7px 8px', border: '1px solid #e2e8f0', textAlign: 'right' }}>
                          <span style={{ ...nplBadgeStyle(mo.npl.nplPct), padding: '1px 6px', borderRadius: 5, fontSize: '0.72rem', fontWeight: 800 }}>
                            {fmtPct(mo.npl.nplPct)}
                          </span>
                        </td>
                        <td
                          style={{
                            padding: '7px 8px',
                            border: '1px solid #e2e8f0',
                            textAlign: 'right',
                            fontWeight: 700,
                            color: mo.npl.deltaOsNpl > 0 ? '#dc2626' : mo.npl.deltaOsNpl < 0 ? '#047857' : '#64748b',
                          }}
                        >
                          {mo.npl.deltaOsNpl > 0 ? '+' : ''}
                          {Math.round(mo.npl.deltaOsNpl).toLocaleString('id-ID')}
                        </td>
                        <td
                          style={{
                            padding: '7px 8px',
                            border: '1px solid #e2e8f0',
                            textAlign: 'center',
                            fontWeight: 700,
                            color: mo.totalAktivitas === 0 ? '#dc2626' : '#0f172a',
                          }}
                          title={`Marketing: ${mo.aktivitasBulanIni}, Collecting: ${mo.kunjunganBulanIni}, Rencana Terlaksana: ${mo.rencanaTerlaksana}`}
                        >
                          {mo.totalAktivitas}
                        </td>
                        <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0' }}>
                          {mo.warnings.length === 0 ? (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                background: '#dcfce7',
                                color: '#166534',
                                padding: '2px 8px',
                                borderRadius: 999,
                                fontSize: '0.7rem',
                                fontWeight: 800,
                              }}
                            >
                              <CheckCircle2 size={12} /> AMAN
                            </span>
                          ) : (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                              {mo.warnings.map((w) => (
                                <span
                                  key={w.id}
                                  title={w.detail}
                                  style={{
                                    background: w.type === 'MO_TIDAK_PRODUKTIF' ? '#fef3c7' : '#fee2e2',
                                    color: w.type === 'MO_TIDAK_PRODUKTIF' ? '#92400e' : '#991b1b',
                                    padding: '2px 7px',
                                    borderRadius: 6,
                                    fontSize: '0.68rem',
                                    fontWeight: 800,
                                  }}
                                >
                                  {w.type === 'OS_TURUN'
                                    ? '⚠️ OS TURUN'
                                    : w.type === 'NPL_NAIK'
                                    ? '🚨 NPL NAIK'
                                    : w.type === 'NPL_TINGGI'
                                    ? '🚨 NPL > 5%'
                                    : '⏳ KURANG PRODUKTIF'}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* MODAL INPUT TARGET, CAPAIAN, NPL & REKENING 14 KANTOR KAS */}
      {editOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            style={{
              background: 'white',
              borderRadius: 20,
              width: '100%',
              maxWidth: 980,
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 24px 48px rgba(15, 23, 42, 0.25)',
            }}
          >
            <div
              style={{
                padding: '18px 24px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: '#f8fafc',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800, color: '#0f172a' }}>
                  Input Target, Capaian, NPL & Rekening — {BULAN_NAMES[bulan - 1]} {tahun}
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                  Target Kantor Kas hanya dapat diisi oleh <strong>Superadmin</strong>, <strong>Pimpinan Cabang</strong> (wilayah Cabang), atau <strong>Kabag/Kasubag Kredit</strong> (sesuai wilayah). Saat disimpan, peringatan otomatis dikirim ke atasan.
                </p>
              </div>
              <button
                onClick={() => setEditOpen(false)}
                style={{
                  background: '#e2e8f0',
                  border: 'none',
                  borderRadius: 10,
                  width: 34,
                  height: 34,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                padding: '12px 24px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(
                  [
                    { key: 'kredit', label: '1. Kredit & Rek', color: '#2563eb' },
                    { key: 'tabungan', label: '2. Tabungan & Rek', color: '#059669' },
                    { key: 'deposito', label: '3. Deposito & Rek', color: '#d97706' },
                    { key: 'npl', label: '4. NPL Kredit', color: '#dc2626' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setEditTab(t.key)}
                    style={{
                      padding: '8px 13px',
                      borderRadius: 10,
                      border: editTab === t.key ? `1.5px solid ${t.color}` : '1px solid #cbd5e1',
                      background: editTab === t.key ? t.color : 'white',
                      color: editTab === t.key ? 'white' : '#334155',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button
                onClick={handlePullFromMo}
                type="button"
                style={{
                  padding: '8px 14px',
                  borderRadius: 10,
                  border: '1px solid #c084fc',
                  background: '#faf5ff',
                  color: '#7e22ce',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Sparkles size={15} />
                Tarik dari Kelolaan MO
              </button>
            </div>

            <div style={{ overflowY: 'auto', padding: '16px 24px', flex: 1 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
                <thead>
                  <tr style={{ background: '#f1f5f9' }}>
                    <th style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'center', width: 56 }}>Kode</th>
                    <th style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'left' }}>Kantor Kas</th>
                    <th style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'left', width: 85 }}>Wilayah</th>
                    {editTab === 'npl' ? (
                      <>
                        <th style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'right' }}>OS NPL (Rp)</th>
                        <th style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'right', width: 130 }}>Jml Rek NPL</th>
                        <th style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'right', width: 110 }}>% NPL</th>
                      </>
                    ) : (
                      <>
                        <th style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'right' }}>Target {editTab.toUpperCase()} (Rp)</th>
                        <th style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'right' }}>Capaian {editTab.toUpperCase()} (Rp)</th>
                        <th style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'right', width: 110 }}>Jml Rekening</th>
                        <th style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'right', width: 140 }}>Selisih</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {editRows.map((row, idx) => {
                    if (editTab === 'npl') {
                      const pct = row.kreditCapaian > 0 ? (row.kreditNpl / row.kreditCapaian) * 100 : 0;
                      return (
                        <tr key={row.subKantor}>
                          <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>{row.subKantor}</td>
                          <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0', fontWeight: 600 }}>{row.nama}</td>
                          <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0', color: '#64748b', fontSize: '0.76rem' }}>{row.wilayahLabel}</td>
                          <td style={{ padding: '4px 6px', border: '1px solid #e2e8f0' }}>
                            <input
                              type="number"
                              value={row.kreditNpl}
                              onChange={(e) => updateEditCell(idx, 'kreditNpl', e.target.value)}
                              style={{ width: '100%', padding: '6px 8px', borderRadius: 8, border: '1px solid #cbd5e1', textAlign: 'right', fontWeight: 700 }}
                            />
                          </td>
                          <td style={{ padding: '4px 6px', border: '1px solid #e2e8f0' }}>
                            <input
                              type="number"
                              value={row.kreditNplNoa}
                              onChange={(e) => updateEditCell(idx, 'kreditNplNoa', e.target.value)}
                              style={{ width: '100%', padding: '6px 8px', borderRadius: 8, border: '1px solid #cbd5e1', textAlign: 'right', fontWeight: 600 }}
                            />
                          </td>
                          <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 800, color: pct > 5 ? '#dc2626' : '#047857' }}>
                            {fmtPct(pct)}
                          </td>
                        </tr>
                      );
                    }

                    const targetField: keyof EditRow =
                      editTab === 'kredit' ? 'kreditTarget' : editTab === 'tabungan' ? 'tabunganTarget' : 'depositoTarget';
                    const capaianField: keyof EditRow =
                      editTab === 'kredit' ? 'kreditCapaian' : editTab === 'tabungan' ? 'tabunganCapaian' : 'depositoCapaian';
                    const noaField: keyof EditRow =
                      editTab === 'kredit' ? 'kreditNoa' : editTab === 'tabungan' ? 'tabunganNoa' : 'depositoNoa';

                    const tVal = Number(row[targetField]) || 0;
                    const cVal = Number(row[capaianField]) || 0;
                    const nVal = Number(row[noaField]) || 0;
                    const diff = cVal - tVal;
                    const allowTarget = canEditTargetForWilayah(userRole, row.wilayah);

                    return (
                      <tr key={row.subKantor}>
                        <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>{row.subKantor}</td>
                        <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0', fontWeight: 600 }}>{row.nama}</td>
                        <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0', color: '#64748b', fontSize: '0.76rem' }}>{row.wilayahLabel}</td>
                        <td style={{ padding: '4px 6px', border: '1px solid #e2e8f0' }}>
                          <input
                            type="number"
                            disabled={!allowTarget}
                            title={!allowTarget ? 'Target Kantor Kas hanya dapat diisi oleh Superadmin, Pimpinan Cabang, atau Kabag/Kasubag Kredit sesuai wilayah' : undefined}
                            value={tVal}
                            onChange={(e) => updateEditCell(idx, targetField, e.target.value)}
                            style={{
                              width: '100%',
                              padding: '6px 8px',
                              borderRadius: 8,
                              border: '1px solid #cbd5e1',
                              textAlign: 'right',
                              fontWeight: 600,
                              background: allowTarget ? 'white' : '#f1f5f9',
                              color: allowTarget ? '#0f172a' : '#64748b',
                              cursor: allowTarget ? 'text' : 'not-allowed',
                            }}
                          />
                        </td>
                        <td style={{ padding: '4px 6px', border: '1px solid #e2e8f0' }}>
                          <input
                            type="number"
                            value={cVal}
                            onChange={(e) => updateEditCell(idx, capaianField, e.target.value)}
                            style={{ width: '100%', padding: '6px 8px', borderRadius: 8, border: '1px solid #cbd5e1', textAlign: 'right', fontWeight: 700 }}
                          />
                        </td>
                        <td style={{ padding: '4px 6px', border: '1px solid #e2e8f0' }}>
                          <input
                            type="number"
                            value={nVal}
                            onChange={(e) => updateEditCell(idx, noaField, e.target.value)}
                            style={{ width: '100%', padding: '6px 8px', borderRadius: 8, border: '1px solid #cbd5e1', textAlign: 'right', fontWeight: 600 }}
                          />
                        </td>
                        <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 700, color: diff >= 0 ? '#047857' : '#dc2626' }}>
                          {diff > 0 ? '+' : ''}{Math.round(diff).toLocaleString('id-ID')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div
              style={{
                padding: '14px 24px',
                borderTop: '1px solid #e2e8f0',
                background: '#f8fafc',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                Disimpan atas nama: <strong>{userNama}</strong>
              </span>
              <div style={{ display: 'flex', gap: 10 }}>
                <button onClick={() => setEditOpen(false)} className="button secondary" style={{ padding: '9px 16px' }}>
                  Batal
                </button>
                <button
                  onClick={handleSaveManual}
                  disabled={saving}
                  className="button"
                  style={{ padding: '9px 18px', display: 'flex', alignItems: 'center', gap: 8 }}
                >
                  <Save size={16} />
                  {saving ? 'Menyimpan...' : 'Simpan Semua'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
