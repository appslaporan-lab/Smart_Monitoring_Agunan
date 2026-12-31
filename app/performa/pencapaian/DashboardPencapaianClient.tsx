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
} from 'lucide-react';
import {
  BULAN_NAMES,
  WILAYAH_DEFS,
  type PencapaianDashboardData,
  type ProdukMetric,
  type WilayahKey,
} from '@/lib/pencapaianKantorConfig';

type ProdukTab = 'kredit' | 'tabungan' | 'deposito';
type TableViewMode = 'semua' | ProdukTab;

type EditRow = {
  subKantor: string;
  nama: string;
  wilayahLabel: string;
  kreditTarget: number;
  kreditCapaian: number;
  tabunganTarget: number;
  tabunganCapaian: number;
  depositoTarget: number;
  depositoCapaian: number;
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

  const [data, setData] = useState<PencapaianDashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Modal edit state
  const [editOpen, setEditOpen] = useState<boolean>(false);
  const [editTab, setEditTab] = useState<ProdukTab>('kredit');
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
        wilayahLabel: k.wilayahLabel,
        kreditTarget: k.kredit.target,
        kreditCapaian: k.kredit.capaian,
        tabunganTarget: k.tabungan.target,
        tabunganCapaian: k.tabungan.capaian,
        depositoTarget: k.deposito.target,
        depositoCapaian: k.deposito.capaian,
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
        wilayahLabel: k.wilayahLabel,
        kreditTarget: k.kelolaanMo.kreditTarget,
        kreditCapaian: k.kelolaanMo.kreditCapaian,
        tabunganTarget: k.kelolaanMo.tabunganTarget,
        tabunganCapaian: k.kelolaanMo.tabunganCapaian,
        depositoTarget: k.kelolaanMo.depositoTarget,
        depositoCapaian: k.kelolaanMo.depositoCapaian,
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
      toast.success('Target & Capaian Kantor Kas berhasil disimpan.');
      setEditOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan data.');
    } finally {
      setSaving(false);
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

  // Data untuk chart per Wilayah (dalam Juta Rp)
  const wilayahChartData = (data?.perWilayah || []).map((w) => {
    const m = w[chartTab];
    return {
      name: w.label,
      Target: Math.round(m.target / 1_000_000),
      Capaian: Math.round(m.capaian / 1_000_000),
    };
  });

  // Data untuk chart per Kantor Kas (dalam Juta Rp)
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
          padding: 20,
          borderTop: `4px solid ${accent}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: softBg,
                color: accent,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon size={20} />
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
                TOTAL KESELURUHAN
              </div>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                {title}
              </div>
            </div>
          </div>
          <span
            style={{
              ...pctBadgeStyle(metric.pct),
              padding: '4px 10px',
              borderRadius: 999,
              fontWeight: 800,
              fontSize: '0.82rem',
            }}
          >
            {fmtPct(metric.pct)}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 10,
            background: '#f8fafc',
            padding: 12,
            borderRadius: 12,
          }}
        >
          <div>
            <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>TARGET</div>
            <div style={{ fontSize: '0.98rem', fontWeight: 700, color: '#334155', marginTop: 2 }}>
              {fmtRp(metric.target)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>CAPAIAN</div>
            <div style={{ fontSize: '0.98rem', fontWeight: 800, color: accent, marginTop: 2 }}>
              {fmtRp(metric.capaian)}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '8px 12px',
            borderRadius: 10,
            background: isSurplus ? '#ecfdf5' : '#fef2f2',
            border: `1px solid ${isSurplus ? '#a7f3d0' : '#fecaca'}`,
          }}
        >
          <span
            style={{
              fontSize: '0.78rem',
              fontWeight: 700,
              color: isSurplus ? '#065f46' : '#991b1b',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {isSurplus ? <TrendingUp size={15} /> : <TrendingDown size={15} />}
            Selisih ({isSurplus ? 'Surplus' : 'Kurang'})
          </span>
          <strong style={{ fontSize: '0.95rem', color: isSurplus ? '#047857' : '#dc2626' }}>
            {fmtRpSigned(metric.selisih)}
          </strong>
        </div>

        <div>
          <div
            style={{
              height: 8,
              borderRadius: 999,
              background: '#e2e8f0',
              overflow: 'hidden',
            }}
          >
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
            KONSOLIDASI KANTOR KAS · PUSAT 1 · PUSAT 2 · CABANG
          </div>
          <h1 style={{ margin: 0, fontSize: '1.65rem', fontWeight: 800 }}>
            Dashboard Pencapaian Kredit, Tabungan & Deposito
          </h1>
          <p style={{ margin: '6px 0 0', color: '#bae6fd', fontSize: '0.9rem' }}>
            Monitoring Target, Capaian, dan Selisih per 14 Kantor Kas, Per Kantor (Pusat 1, Pusat 2, Cabang), dan Total Keseluruhan.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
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
                fontSize: '0.88rem',
              }}
            >
              <Edit3 size={16} />
              Input Target & Capaian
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
              fontSize: '0.88rem',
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
          Mode Read-Only ({userRole}): Anda dapat memantau seluruh pencapaian dan mengekspor laporan Excel tanpa mengubah data.
        </div>
      )}

      {loading || !data ? (
        <div className="card" style={{ padding: 48, textAlign: 'center', color: '#64748b' }}>
          Memuat data pencapaian Kredit, Tabungan & Deposito...
        </div>
      ) : (
        <>
          {/* 1. GRAND TOTAL KESELURUHAN (3 Kartu Utama) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 16,
            }}
          >
            {renderGrandCard('KREDIT', data.grandTotal.kredit, '#2563eb', '#eff6ff', Wallet)}
            {renderGrandCard('TABUNGAN', data.grandTotal.tabungan, '#059669', '#ecfdf5', PiggyBank)}
            {renderGrandCard('DEPOSITO', data.grandTotal.deposito, '#d97706', '#fffbeb', Landmark)}
          </div>

          {/* 2. RINGKASAN PER KANTOR (PUSAT 1, PUSAT 2, CABANG) */}
          <div>
            <h2 style={{ margin: '4px 0 12px', fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
              Ringkasan Pencapaian Per Kantor (Pusat 1, Pusat 2 & Cabang)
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
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '3px 10px',
                          borderRadius: 999,
                          background: def?.bg || '#f1f5f9',
                          color: def?.color || '#334155',
                        }}
                      >
                        {w.kantorKasList.length} Kantor Kas
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {rows.map((r) => (
                        <div
                          key={r.label}
                          style={{
                            padding: '10px 12px',
                            borderRadius: 12,
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <strong style={{ fontSize: '0.88rem', color: r.color }}>{r.label}</strong>
                            <span
                              style={{
                                ...pctBadgeStyle(r.m.pct),
                                padding: '2px 8px',
                                borderRadius: 999,
                                fontSize: '0.75rem',
                                fontWeight: 800,
                              }}
                            >
                              {fmtPct(r.m.pct)}
                            </span>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, fontSize: '0.78rem' }}>
                            <div>
                              <div style={{ color: '#64748b', fontSize: '0.68rem' }}>Target</div>
                              <div style={{ fontWeight: 700, color: '#334155' }}>{fmtShortRp(r.m.target)}</div>
                            </div>
                            <div>
                              <div style={{ color: '#64748b', fontSize: '0.68rem' }}>Capaian</div>
                              <div style={{ fontWeight: 800, color: '#0f172a' }}>{fmtShortRp(r.m.capaian)}</div>
                            </div>
                            <div>
                              <div style={{ color: '#64748b', fontSize: '0.68rem' }}>Selisih</div>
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
                <div style={{ width: '100%', height: 270 }}>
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
                <div style={{ width: '100%', height: 270 }}>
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

          {/* 4. TABEL MATRIKS KONSOLIDASI LENGKAP */}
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
                  Tabel Pencapaian Per Kantor Kas, Per Kantor & Total Keseluruhan
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                  Periode {BULAN_NAMES[bulan - 1]} {tahun} · Selisih = Capaian − Target
                </p>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(
                  [
                    { key: 'semua', label: 'Semua (Kredit, Tabungan, Deposito)' },
                    { key: 'kredit', label: 'Fokus Kredit' },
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
                  fontSize: '0.8rem',
                  whiteSpace: 'nowrap',
                }}
              >
                <thead>
                  <tr>
                    <th
                      rowSpan={2}
                      style={{
                        border: '1px solid #cbd5e1',
                        padding: '10px 8px',
                        background: '#1e293b',
                        color: 'white',
                        textAlign: 'center',
                      }}
                    >
                      KODE
                    </th>
                    <th
                      rowSpan={2}
                      style={{
                        border: '1px solid #cbd5e1',
                        padding: '10px 12px',
                        background: '#1e293b',
                        color: 'white',
                        textAlign: 'left',
                      }}
                    >
                      KANTOR KAS / WILAYAH
                    </th>
                    {(tableMode === 'semua' || tableMode === 'kredit') && (
                      <th
                        colSpan={4}
                        style={{
                          border: '1px solid #cbd5e1',
                          padding: '8px',
                          background: '#1d4ed8',
                          color: 'white',
                          textAlign: 'center',
                        }}
                      >
                        KREDIT
                      </th>
                    )}
                    {(tableMode === 'semua' || tableMode === 'tabungan') && (
                      <th
                        colSpan={4}
                        style={{
                          border: '1px solid #cbd5e1',
                          padding: '8px',
                          background: '#047857',
                          color: 'white',
                          textAlign: 'center',
                        }}
                      >
                        TABUNGAN
                      </th>
                    )}
                    {(tableMode === 'semua' || tableMode === 'deposito') && (
                      <th
                        colSpan={4}
                        style={{
                          border: '1px solid #cbd5e1',
                          padding: '8px',
                          background: '#b45309',
                          color: 'white',
                          textAlign: 'center',
                        }}
                      >
                        DEPOSITO
                      </th>
                    )}
                  </tr>
                  <tr>
                    {(['kredit', 'tabungan', 'deposito'] as ProdukTab[])
                      .filter((p) => tableMode === 'semua' || tableMode === p)
                      .map((p) => {
                        const subBg =
                          p === 'kredit' ? '#eff6ff' : p === 'tabungan' ? '#ecfdf5' : '#fffbeb';
                        const subColor =
                          p === 'kredit' ? '#1e3a8a' : p === 'tabungan' ? '#065f46' : '#92400e';
                        return (
                          <React.Fragment key={p}>
                            <th style={{ border: '1px solid #cbd5e1', padding: '7px 8px', background: subBg, color: subColor, textAlign: 'right' }}>Target</th>
                            <th style={{ border: '1px solid #cbd5e1', padding: '7px 8px', background: subBg, color: subColor, textAlign: 'right' }}>Capaian</th>
                            <th style={{ border: '1px solid #cbd5e1', padding: '7px 8px', background: subBg, color: subColor, textAlign: 'right' }}>Selisih</th>
                            <th style={{ border: '1px solid #cbd5e1', padding: '7px 8px', background: subBg, color: subColor, textAlign: 'right' }}>%</th>
                          </React.Fragment>
                        );
                      })}
                  </tr>
                </thead>
                <tbody>
                  {visibleWilayah.map((w) => (
                    <React.Fragment key={w.wilayah}>
                      {w.kantorKasList.map((kk) => (
                        <tr key={kk.kode} style={{ background: 'white' }}>
                          <td style={{ border: '1px solid #e2e8f0', padding: '8px', textAlign: 'center', fontWeight: 700, color: '#475569' }}>
                            {kk.kode}
                          </td>
                          <td style={{ border: '1px solid #e2e8f0', padding: '8px 12px', fontWeight: 600, color: '#0f172a' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span>{kk.nama}</span>
                              {kk.source === 'MANUAL' && (
                                <span style={{ fontSize: '0.65rem', padding: '1px 6px', borderRadius: 6, background: '#e0f2fe', color: '#0369a1', fontWeight: 700 }}>
                                  Resmi
                                </span>
                              )}
                              {kk.source === 'KELOLAAN_MO' && (
                                <span style={{ fontSize: '0.65rem', padding: '1px 6px', borderRadius: 6, background: '#f3e8ff', color: '#7e22ce', fontWeight: 700 }}>
                                  MO ({kk.moCount})
                                </span>
                              )}
                            </div>
                          </td>
                          {(['kredit', 'tabungan', 'deposito'] as ProdukTab[])
                            .filter((p) => tableMode === 'semua' || tableMode === p)
                            .map((p) => {
                              const m = kk[p];
                              return (
                                <React.Fragment key={p}>
                                  <td style={{ border: '1px solid #e2e8f0', padding: '8px', textAlign: 'right', color: '#334155' }}>
                                    {Math.round(m.target).toLocaleString('id-ID')}
                                  </td>
                                  <td style={{ border: '1px solid #e2e8f0', padding: '8px', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>
                                    {Math.round(m.capaian).toLocaleString('id-ID')}
                                  </td>
                                  <td
                                    style={{
                                      border: '1px solid #e2e8f0',
                                      padding: '8px',
                                      textAlign: 'right',
                                      fontWeight: 700,
                                      color: m.selisih >= 0 ? '#047857' : '#dc2626',
                                    }}
                                  >
                                    {m.selisih > 0 ? '+' : ''}
                                    {Math.round(m.selisih).toLocaleString('id-ID')}
                                  </td>
                                  <td style={{ border: '1px solid #e2e8f0', padding: '8px', textAlign: 'right', fontWeight: 700 }}>
                                    <span style={{ ...pctBadgeStyle(m.pct), padding: '2px 6px', borderRadius: 6, fontSize: '0.73rem' }}>
                                      {fmtPct(m.pct)}
                                    </span>
                                  </td>
                                </React.Fragment>
                              );
                            })}
                        </tr>
                      ))}

                      {/* SUBTOTAL PER KANTOR */}
                      <tr style={{ background: '#d1fae5', fontWeight: 800 }}>
                        <td style={{ border: '1px solid #94a3b8', padding: '9px 8px', textAlign: 'center' }} />
                        <td style={{ border: '1px solid #94a3b8', padding: '9px 12px', color: '#064e3b' }}>
                          SUBTOTAL {w.label.toUpperCase()}
                        </td>
                        {(['kredit', 'tabungan', 'deposito'] as ProdukTab[])
                          .filter((p) => tableMode === 'semua' || tableMode === p)
                          .map((p) => {
                            const m = w[p];
                            return (
                              <React.Fragment key={p}>
                                <td style={{ border: '1px solid #94a3b8', padding: '9px 8px', textAlign: 'right', color: '#064e3b' }}>
                                  {Math.round(m.target).toLocaleString('id-ID')}
                                </td>
                                <td style={{ border: '1px solid #94a3b8', padding: '9px 8px', textAlign: 'right', color: '#064e3b' }}>
                                  {Math.round(m.capaian).toLocaleString('id-ID')}
                                </td>
                                <td
                                  style={{
                                    border: '1px solid #94a3b8',
                                    padding: '9px 8px',
                                    textAlign: 'right',
                                    color: m.selisih >= 0 ? '#047857' : '#b91c1c',
                                  }}
                                >
                                  {m.selisih > 0 ? '+' : ''}
                                  {Math.round(m.selisih).toLocaleString('id-ID')}
                                </td>
                                <td style={{ border: '1px solid #94a3b8', padding: '9px 8px', textAlign: 'right', color: '#064e3b' }}>
                                  {fmtPct(m.pct)}
                                </td>
                              </React.Fragment>
                            );
                          })}
                      </tr>
                    </React.Fragment>
                  ))}

                  {/* GRAND TOTAL KESELURUHAN */}
                  {wilayahFilter === 'ALL' && (
                    <tr style={{ background: '#0284c7', color: 'white', fontWeight: 800 }}>
                      <td style={{ border: '1px solid #0369a1', padding: '11px 8px', textAlign: 'center' }} />
                      <td style={{ border: '1px solid #0369a1', padding: '11px 12px', fontSize: '0.86rem' }}>
                        GRAND TOTAL KESELURUHAN
                      </td>
                      {(['kredit', 'tabungan', 'deposito'] as ProdukTab[])
                        .filter((p) => tableMode === 'semua' || tableMode === p)
                        .map((p) => {
                          const m = data.grandTotal[p];
                          return (
                            <React.Fragment key={p}>
                              <td style={{ border: '1px solid #0369a1', padding: '11px 8px', textAlign: 'right' }}>
                                {Math.round(m.target).toLocaleString('id-ID')}
                              </td>
                              <td style={{ border: '1px solid #0369a1', padding: '11px 8px', textAlign: 'right' }}>
                                {Math.round(m.capaian).toLocaleString('id-ID')}
                              </td>
                              <td style={{ border: '1px solid #0369a1', padding: '11px 8px', textAlign: 'right', color: m.selisih >= 0 ? '#bbf7d0' : '#fecaca' }}>
                                {m.selisih > 0 ? '+' : ''}
                                {Math.round(m.selisih).toLocaleString('id-ID')}
                              </td>
                              <td style={{ border: '1px solid #0369a1', padding: '11px 8px', textAlign: 'right' }}>
                                {fmtPct(m.pct)}
                              </td>
                            </React.Fragment>
                          );
                        })}
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* MODAL INPUT TARGET & CAPAIAN 14 KANTOR KAS */}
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
              maxWidth: 920,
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
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  Input Target & Capaian Kantor Kas — {BULAN_NAMES[bulan - 1]} {tahun}
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  Masukkan nominal dalam Rupiah penuh. Anda juga dapat menarik data awal dari rekap Kelolaan MO.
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
              <div style={{ display: 'flex', gap: 8 }}>
                {(
                  [
                    { key: 'kredit', label: '1. Kredit', color: '#2563eb' },
                    { key: 'tabungan', label: '2. Tabungan', color: '#059669' },
                    { key: 'deposito', label: '3. Deposito', color: '#d97706' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setEditTab(t.key)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 10,
                      border: editTab === t.key ? `1.5px solid ${t.color}` : '1px solid #cbd5e1',
                      background: editTab === t.key ? t.color : 'white',
                      color: editTab === t.key ? 'white' : '#334155',
                      fontWeight: 700,
                      fontSize: '0.84rem',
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
                  fontSize: '0.82rem',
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
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <thead>
                  <tr style={{ background: '#f1f5f9' }}>
                    <th style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'center', width: 60 }}>Kode</th>
                    <th style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'left' }}>Kantor Kas</th>
                    <th style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'left', width: 95 }}>Wilayah</th>
                    <th style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'right' }}>
                      Target {editTab.toUpperCase()} (Rp)
                    </th>
                    <th style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'right' }}>
                      Capaian {editTab.toUpperCase()} (Rp)
                    </th>
                    <th style={{ padding: '8px', border: '1px solid #cbd5e1', textAlign: 'right', width: 150 }}>
                      Selisih (Otomatis)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {editRows.map((row, idx) => {
                    const targetField: keyof EditRow =
                      editTab === 'kredit'
                        ? 'kreditTarget'
                        : editTab === 'tabungan'
                        ? 'tabunganTarget'
                        : 'depositoTarget';
                    const capaianField: keyof EditRow =
                      editTab === 'kredit'
                        ? 'kreditCapaian'
                        : editTab === 'tabungan'
                        ? 'tabunganCapaian'
                        : 'depositoCapaian';

                    const tVal = Number(row[targetField]) || 0;
                    const cVal = Number(row[capaianField]) || 0;
                    const diff = cVal - tVal;

                    return (
                      <tr key={row.subKantor}>
                        <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>
                          {row.subKantor}
                        </td>
                        <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0', fontWeight: 600 }}>
                          {row.nama}
                        </td>
                        <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0', color: '#64748b', fontSize: '0.78rem' }}>
                          {row.wilayahLabel}
                        </td>
                        <td style={{ padding: '4px 6px', border: '1px solid #e2e8f0' }}>
                          <input
                            type="number"
                            value={tVal}
                            onChange={(e) => updateEditCell(idx, targetField, e.target.value)}
                            style={{
                              width: '100%',
                              padding: '6px 8px',
                              borderRadius: 8,
                              border: '1px solid #cbd5e1',
                              textAlign: 'right',
                              fontWeight: 600,
                            }}
                          />
                        </td>
                        <td style={{ padding: '4px 6px', border: '1px solid #e2e8f0' }}>
                          <input
                            type="number"
                            value={cVal}
                            onChange={(e) => updateEditCell(idx, capaianField, e.target.value)}
                            style={{
                              width: '100%',
                              padding: '6px 8px',
                              borderRadius: 8,
                              border: '1px solid #cbd5e1',
                              textAlign: 'right',
                              fontWeight: 700,
                            }}
                          />
                        </td>
                        <td
                          style={{
                            padding: '6px 8px',
                            border: '1px solid #e2e8f0',
                            textAlign: 'right',
                            fontWeight: 700,
                            color: diff >= 0 ? '#047857' : '#dc2626',
                          }}
                        >
                          {diff > 0 ? '+' : ''}
                          {Math.round(diff).toLocaleString('id-ID')}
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
                <button
                  onClick={() => setEditOpen(false)}
                  className="button secondary"
                  style={{ padding: '9px 16px' }}
                >
                  Batal
                </button>
                <button
                  onClick={handleSaveManual}
                  disabled={saving}
                  className="button"
                  style={{
                    padding: '9px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Save size={16} />
                  {saving ? 'Menyimpan...' : 'Simpan Semua (Kredit, Tabungan, Deposito)'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
