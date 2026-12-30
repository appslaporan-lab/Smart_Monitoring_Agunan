'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Award, FileSpreadsheet, Save, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { BULAN_NAMES, KATEGORI_ROLE_META, type KategoriRoleKey } from '@/lib/kpiChecklist';
import {
  GRADE_SCALE,
  KPI_BULANAN_TEMPLATES,
  hitungGradeKpi,
  type KpiIndicator,
} from '@/lib/kpiBulananConfig';

type Props = {
  userId: number;
  userNama: string;
  kategoriRole: KategoriRoleKey;
  tahun: number;
  bulan: number;
  isReadOnly: boolean;
  currentUserNama: string;
};

export default function KpiBulananTab({
  userId,
  userNama,
  kategoriRole,
  tahun,
  bulan,
  isReadOnly,
  currentUserNama,
}: Props) {
  const template = useMemo(
    () => KPI_BULANAN_TEMPLATES[kategoriRole] || KPI_BULANAN_TEMPLATES.CS,
    [kategoriRole]
  );
  const katMeta = KATEGORI_ROLE_META[kategoriRole];

  const [pekerjaan, setPekerjaan] = useState<Record<string, number>>({});
  const [kesalahan, setKesalahan] = useState<Record<string, number>>({});
  const [atasan, setAtasan] = useState<Record<string, number>>({});
  const [dinilaiOleh, setDinilaiOleh] = useState('');
  const [catatan, setCatatan] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadScore = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        userId: String(userId),
        kategoriRole,
        tahun: String(tahun),
        bulan: String(bulan),
      });
      const res = await fetch(`/api/kpi/bulanan?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat KPI Bulanan.');
      setPekerjaan(data.pekerjaan || {});
      setKesalahan(data.kesalahan || {});
      setAtasan(data.atasan || {});
      setDinilaiOleh(data.dinilaiOleh || currentUserNama);
      setCatatan(data.catatan || '');
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat KPI Bulanan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadScore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, kategoriRole, tahun, bulan]);

  const totalPekerjaan = useMemo(
    () =>
      template.indikatorPekerjaan.reduce(
        (sum, item) => sum + (Number(pekerjaan[String(item.no)]) || 0),
        0
      ),
    [template, pekerjaan]
  );

  const totalKesalahan = useMemo(
    () =>
      template.indikatorKesalahan.reduce(
        (sum, item) => sum + (Number(kesalahan[String(item.no)]) || 0),
        0
      ),
    [template, kesalahan]
  );

  const totalAtasan = useMemo(
    () =>
      template.penilaianAtasan.reduce(
        (sum, item) => sum + (Number(atasan[String(item.no)]) || 0),
        0
      ),
    [template, atasan]
  );

  const skorAkhir = totalPekerjaan - totalKesalahan + totalAtasan;
  const gradeInfo = hitungGradeKpi(skorAkhir);
  const pct = Math.max(0, Math.min(100, Math.round((skorAkhir / 150) * 100)));

  const handleSave = async () => {
    if (isReadOnly) {
      toast.error('Role SPI hanya dapat melihat laporan (Read-Only).');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/kpi/bulanan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          kategoriRole,
          tahun,
          bulan,
          pekerjaan,
          kesalahan,
          atasan,
          dinilaiOleh,
          catatan,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan KPI Bulanan.');
      toast.success(`KPI Bulanan berhasil disimpan! Skor: ${skorAkhir} (${gradeInfo.label})`);
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan KPI Bulanan.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      const params = new URLSearchParams({
        userId: String(userId),
        kategoriRole,
        tahun: String(tahun),
        bulan: String(bulan),
      });
      const res = await fetch(`/api/kpi/bulanan/export?${params.toString()}`);
      if (!res.ok) throw new Error('Gagal mengekspor KPI Bulanan.');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `KPI_Bulanan_${katMeta.key}_${BULAN_NAMES[bulan - 1]}_${tahun}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Excel KPI Bulanan (F4) berhasil diunduh!');
    } catch (err: any) {
      toast.error(err.message || 'Gagal mengekspor Excel.');
    }
  };

  const renderSection = (
    title: string,
    headerBg: string,
    headerColor: string,
    items: KpiIndicator[],
    valMap: Record<string, number>,
    setValMap: React.Dispatch<React.SetStateAction<Record<string, number>>>,
    totalVal: number,
    totalLabel: string
  ) => (
    <div style={{ marginBottom: 18 }}>
      <div style={{ overflowX: 'auto', border: '1px solid #cbd5e1', borderRadius: 10 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
          <thead>
            <tr style={{ background: headerBg, color: headerColor }}>
              <th style={{ padding: '9px 8px', width: 46, textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>NO</th>
              <th style={{ padding: '9px 12px', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>{title}</th>
              <th style={{ padding: '9px 12px', width: 290, textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>CAPAIAN / RUBRIK</th>
              <th style={{ padding: '9px 10px', width: 88, textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>NILAI</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const currentVal = valMap[String(item.no)];
              return (
                <tr key={item.no} style={{ borderBottom: '1px solid #f1f5f9', background: 'white' }}>
                  <td style={{ padding: '8px', textAlign: 'center', fontWeight: 700 }}>{item.no}</td>
                  <td style={{ padding: '8px 12px', fontWeight: 600, color: '#0f172a' }}>{item.nama}</td>
                  <td style={{ padding: '6px 12px' }}>
                    <select
                      className="inputField"
                      disabled={isReadOnly}
                      value={currentVal === undefined ? '' : String(currentVal)}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setValMap((prev) => ({
                          ...prev,
                          [String(item.no)]: raw === '' ? 0 : Number(raw),
                        }));
                      }}
                      style={{ padding: '6px 10px', fontSize: '0.82rem', width: '100%' }}
                    >
                      <option value="">-- Pilih Capaian --</option>
                      {item.options.map((opt, idx) => (
                        <option key={idx} value={String(opt.nilai)}>
                          {opt.label} (Nilai: {opt.nilai})
                        </option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 800, fontSize: '0.95rem', color: '#0f172a' }}>
                    {Number(valMap[String(item.no)]) || 0}
                  </td>
                </tr>
              );
            })}
            <tr style={{ background: '#f8fafc', fontWeight: 800 }}>
              <td colSpan={3} style={{ padding: '9px 12px', textAlign: 'right', color: '#334155' }}>
                {totalLabel}
              </td>
              <td style={{ padding: '9px 10px', textAlign: 'center', fontSize: '1rem', color: '#0f172a' }}>
                {totalVal}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="card" style={{ padding: 20 }}>
      {/* Identity & Action Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14, marginBottom: 18, paddingBottom: 16, borderBottom: '1px solid #e2e8f0' }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#dbeafe', color: '#1e40af', padding: '4px 10px', borderRadius: 99, fontSize: '0.76rem', fontWeight: 700, marginBottom: 8 }}>
            <Award size={14} />
            PENILAIAN KPI BULANAN
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
            NAMA : {userNama.toUpperCase()}
          </div>
          <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#1d4ed8', marginTop: 2 }}>
            JABATAN : {katMeta.titleSuffix}
          </div>
          <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: 2 }}>
            DIVISI : <strong>{template.divisi}</strong> &nbsp;|&nbsp; PERIODE :{' '}
            <strong>{BULAN_NAMES[bulan - 1].toUpperCase()} {tahun}</strong>
          </div>
        </div>

        {/* Live Score Box */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div
            style={{
              background: gradeInfo.bg,
              color: gradeInfo.color,
              border: `2px solid ${gradeInfo.color}`,
              borderRadius: 12,
              padding: '10px 18px',
              textAlign: 'center',
              minWidth: 170,
            }}
          >
            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>Skor Akhir (Maks 150)</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 900, lineHeight: 1.15 }}>
              {skorAkhir} <span style={{ fontSize: '0.9rem' }}>({pct}%)</span>
            </div>
            <div style={{ fontSize: '0.82rem', fontWeight: 800 }}>{gradeInfo.label}</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {!isReadOnly && (
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="button"
                style={{ background: '#2563eb', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 16px', fontSize: '0.84rem' }}
              >
                <Save size={15} />
                {saving ? 'Menyimpan...' : 'Simpan KPI Bulanan'}
              </button>
            )}
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={handleExportExcel}
                className="button"
                style={{ background: '#15803d', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', fontSize: '0.82rem' }}
              >
                <FileSpreadsheet size={15} />
                Ekspor Excel (F4)
              </button>
              <button
                type="button"
                onClick={loadScore}
                disabled={loading}
                className="button secondary"
                style={{ padding: '7px 10px' }}
                title="Muat ulang"
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 20, color: '#64748b' }}>Memuat data penilaian KPI Bulanan...</div>
      ) : (
        <>
          {renderSection(
            'INDIKATOR PEKERJAAN (MAKS. 100)',
            '#D9E2F3',
            '#0f172a',
            template.indikatorPekerjaan,
            pekerjaan,
            setPekerjaan,
            totalPekerjaan,
            'Total Indikator Pekerjaan'
          )}

          {renderSection(
            'INDIKATOR KESALAHAN (PENGURANG NILAI)',
            '#FEE2E2',
            '#991B1B',
            template.indikatorKesalahan,
            kesalahan,
            setKesalahan,
            totalKesalahan,
            'Total Indikator Kesalahan (-)'
          )}

          {renderSection(
            'PENILAIAN LANGSUNG DARI ATASAN (MAKS. 50)',
            '#DCFCE7',
            '#166534',
            template.penilaianAtasan,
            atasan,
            setAtasan,
            totalAtasan,
            'Total Penilaian Atasan'
          )}

          {/* Formula Bar + Grade Reference + Evaluator */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginTop: 10 }}>
            {/* Grade Scale Table */}
            <div style={{ border: '1px solid #cbd5e1', borderRadius: 10, overflow: 'hidden' }}>
              <div style={{ background: '#0f172a', color: 'white', padding: '8px 12px', fontWeight: 700, fontSize: '0.82rem' }}>
                SKALA PREDIKAT KPI (SKOR = {totalPekerjaan} - {totalKesalahan} + {totalAtasan} = {skorAkhir})
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <tbody>
                  {GRADE_SCALE.map((g) => {
                    const isCurrent = g.grade === gradeInfo.grade;
                    return (
                      <tr
                        key={g.grade}
                        style={{
                          background: isCurrent ? g.bg : 'white',
                          color: isCurrent ? g.color : '#334155',
                          fontWeight: isCurrent ? 800 : 500,
                          borderBottom: '1px solid #e2e8f0',
                        }}
                      >
                        <td style={{ padding: '6px 10px', textAlign: 'center', width: 36, fontWeight: 800 }}>{g.grade}</td>
                        <td style={{ padding: '6px 10px', textAlign: 'center' }}>
                          {g.min < 0 ? `≤ ${g.max}` : `${g.min} - ${g.max}`}
                        </td>
                        <td style={{ padding: '6px 10px', textAlign: 'center' }}>{g.persen}</td>
                        <td style={{ padding: '6px 10px' }}>{g.label}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Evaluator & Notes */}
            <div style={{ border: '1px solid #cbd5e1', borderRadius: 10, padding: 14, background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Pejabat Penilai ({template.penilaiJabatan})
                </label>
                <input
                  type="text"
                  className="inputField"
                  disabled={isReadOnly}
                  value={dinilaiOleh}
                  onChange={(e) => setDinilaiOleh(e.target.value)}
                  placeholder="Nama Pejabat Penilai..."
                  style={{ background: 'white' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Catatan / Rekomendasi Pembinaan
                </label>
                <textarea
                  className="inputField"
                  rows={3}
                  disabled={isReadOnly}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Catatan evaluasi kinerja bulanan..."
                  style={{ background: 'white', resize: 'vertical' }}
                />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
