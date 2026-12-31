'use client';

import React, { useEffect, useState } from 'react';
import { FolderKanban, Save, FileSpreadsheet, RefreshCw, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { getSubKantorName } from '@/lib/kantor';
import {
  calcAvgPct,
  calcNplPct,
  calcPct,
  createEmptyKelolaanRows,
  fmtPctId,
  getKelolaanMonthLabel,
  type KelolaanRow,
} from '@/lib/kelolaanConfig';

type Props = {
  currentUser: { id: number; nama: string; role: string; subKantor?: string | null };
  isSupervisor: boolean;
  canEditTarget: boolean;
  usersList: { id: number; nama: string; role: string; subKantor: string | null }[];
};

export default function KelolaanClient({ currentUser, isSupervisor, canEditTarget, usersList }: Props) {
  const isReadOnly = currentUser.role.toUpperCase() === 'SPI';
  const targetLocked = isReadOnly || !canEditTarget;
  const [tahun, setTahun] = useState(new Date().getFullYear());
  const [selectedUserId, setSelectedUserId] = useState<number>(
    isSupervisor ? usersList[0]?.id || currentUser.id : currentUser.id
  );
  const [rows, setRows] = useState<KelolaanRow[]>(createEmptyKelolaanRows());
  const [targetUserInfo, setTargetUserInfo] = useState<{
    nama: string;
    role: string;
    subKantor: string | null;
  }>({
    nama: currentUser.nama,
    role: currentUser.role,
    subKantor: currentUser.subKantor || null,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        userId: String(selectedUserId),
        tahun: String(tahun),
      });
      const res = await fetch(`/api/kelolaan?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat data kelolaan.');
      setRows(data.rows || createEmptyKelolaanRows());
      if (data.targetUser) {
        setTargetUserInfo(data.targetUser);
      }
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat data kelolaan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUserId, tahun]);

  const updateCell = (bulanIndex: number, field: keyof KelolaanRow, val: number) => {
    setRows((prev) =>
      prev.map((r) => (r.bulanIndex === bulanIndex ? { ...r, [field]: val } : r))
    );
  };

  const handleSave = async () => {
    if (isReadOnly) {
      toast.error('Role SPI hanya dapat melihat laporan (Read-Only).');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/kelolaan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUserId,
          tahun,
          rows,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan data kelolaan.');
      toast.success(`Data Kelolaan Tahun ${tahun} berhasil disimpan!`);
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan data.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      const params = new URLSearchParams({
        userId: String(selectedUserId),
        tahun: String(tahun),
      });
      const res = await fetch(`/api/kelolaan/export?${params.toString()}`);
      if (!res.ok) throw new Error('Gagal mengekspor Excel Kelolaan.');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Kelolaan_${targetUserInfo.nama.replace(/\s+/g, '_')}_${tahun}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Excel Kelolaan (F4 Landscape) berhasil diunduh!');
    } catch (err: any) {
      toast.error(err.message || 'Gagal mengekspor Excel.');
    }
  };

  const kantorName = getSubKantorName(targetUserInfo.subKantor).toUpperCase();
  const jabatanDisplay = `${targetUserInfo.role.toUpperCase()}${kantorName && kantorName !== '-' ? ` ${kantorName}` : ''}`;

  const avgKredit = calcAvgPct(rows, 'kredit');
  const avgDeposito = calcAvgPct(rows, 'deposito');
  const avgTabungan = calcAvgPct(rows, 'tabungan');

  const numInputStyle: React.CSSProperties = {
    width: '100%',
    minWidth: 96,
    padding: '4px 6px',
    border: '1px solid #e2e8f0',
    borderRadius: 4,
    textAlign: 'right',
    fontSize: '0.78rem',
    background: isReadOnly ? '#f8fafc' : 'white',
  };

  const targetInputStyle: React.CSSProperties = {
    ...numInputStyle,
    background: targetLocked ? '#f1f5f9' : 'white',
    color: targetLocked ? '#64748b' : '#0f172a',
    cursor: targetLocked ? 'not-allowed' : 'text',
  };

  return (
    <div className="container" style={{ maxWidth: '1440px', paddingBottom: '60px' }}>
      {/* Top Toolbar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ background: '#2563eb', color: 'white', padding: 10, borderRadius: 12, display: 'flex' }}>
            <FolderKanban size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#0f172a' }}>
              Kelolaan Kredit, Deposito & Tabungan
            </h1>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.86rem', color: '#64748b' }}>
              Pemantauan target bulanan, posisi OS, OS NPL (%NPL), dan rata-rata pencapaian target tahunan
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {isReadOnly && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a', padding: '6px 12px', borderRadius: 10, fontSize: '0.8rem', fontWeight: 700 }}>
              <Lock size={14} /> Mode Lihat Saja (SPI)
            </span>
          )}
          <select
            className="inputField"
            style={{ width: 'auto', padding: '7px 12px', fontSize: '0.84rem' }}
            value={tahun}
            onChange={(e) => setTahun(Number(e.target.value))}
          >
            {[2025, 2026, 2027, 2028].map((yr) => (
              <option key={yr} value={yr}>Tahun {yr}</option>
            ))}
          </select>

          {isSupervisor && (
            <select
              className="inputField"
              style={{ width: 'auto', minWidth: 220, padding: '7px 12px', fontSize: '0.84rem' }}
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

          {!isReadOnly && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || loading}
              className="button"
              style={{ background: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', fontSize: '0.84rem' }}
            >
              <Save size={15} />
              {saving ? 'Menyimpan...' : 'Simpan Kelolaan'}
            </button>
          )}

          <button
            type="button"
            onClick={handleExportExcel}
            className="button"
            style={{ background: '#15803d', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', fontSize: '0.84rem' }}
          >
            <FileSpreadsheet size={15} />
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

      {/* Main Sheet Card (Identical to Reference Screenshot) */}
      {!isReadOnly && !canEditTarget && (
        <div
          style={{
            marginBottom: 14,
            padding: '10px 14px',
            borderRadius: 12,
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            color: '#1e40af',
            fontSize: '0.82rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Lock size={15} />
          Kolom Target MO dikunci — pengisian/perubahan Target MO hanya dilakukan oleh Atasan Langsung (Kepala Kas / Kasubag Kredit / Kabag / Pimpinan Cabang). Anda tetap dapat mengisi posisi OS & OS NPL.
        </div>
      )}
      <div className="card" style={{ padding: 20 }}>
        {/* Identity & BPR Logo Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 18, paddingBottom: 14, borderBottom: '2px solid #e2e8f0' }}>
          <div style={{ fontSize: '0.92rem', lineHeight: 1.6 }}>
            <div>
              <span style={{ display: 'inline-block', width: 84, fontWeight: 700, color: '#475569' }}>NAMA</span>
              <strong style={{ color: '#0f172a', fontSize: '1.02rem' }}>{targetUserInfo.nama.toUpperCase()}</strong>
            </div>
            <div>
              <span style={{ display: 'inline-block', width: 84, fontWeight: 700, color: '#475569' }}>JABATAN</span>
              <strong style={{ color: '#1e40af' }}>{jabatanDisplay}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/logo-bpr-resmi.png" alt="PT BPR Bank Tulungagung" style={{ height: 42, width: 'auto' }} />
            <div style={{ lineHeight: 1.2 }}>
              <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a' }}>PT BPR</div>
              <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#1e3a8a' }}>BANK TULUNGAGUNG</div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b' }}>PERSERODA</div>
            </div>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 24, color: '#64748b' }}>Memuat data kelolaan...</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.45fr 1fr 1fr', gap: 16, minWidth: 1180 }}>
              {/* TABLE 1: KREDIT */}
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a', marginBottom: 6 }}>KREDIT</div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    <tr style={{ background: '#D9E2F3', color: '#0f172a' }}>
                      <th style={{ padding: '7px 5px', border: '1px solid #cbd5e1', textAlign: 'center' }}>BULAN</th>
                      <th style={{ padding: '7px 5px', border: '1px solid #cbd5e1', textAlign: 'right' }}>Target</th>
                      <th style={{ padding: '7px 5px', border: '1px solid #cbd5e1', textAlign: 'right' }}>OS</th>
                      <th style={{ padding: '7px 5px', border: '1px solid #cbd5e1', textAlign: 'right' }}>%</th>
                      <th style={{ padding: '7px 5px', border: '1px solid #cbd5e1', textAlign: 'right' }}>OS NPL</th>
                      <th style={{ padding: '7px 5px', border: '1px solid #cbd5e1', textAlign: 'right' }}>%NPL</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const isBase = r.bulanIndex === 0;
                      const pct = calcPct(r.kreditOs, r.kreditTarget);
                      const nplPct = calcNplPct(r.kreditOsNpl, r.kreditOs);
                      return (
                        <tr key={r.bulanIndex} style={{ background: isBase ? '#f8fafc' : 'white' }}>
                          <td style={{ padding: '4px 6px', border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: isBase ? 700 : 500, whiteSpace: 'nowrap' }}>
                            {getKelolaanMonthLabel(tahun, r.bulanIndex)}
                          </td>
                          <td style={{ padding: '3px', border: '1px solid #cbd5e1' }}>
                            {isBase ? null : (
                              <input
                                type="number"
                                disabled={targetLocked}
                                title={targetLocked ? 'Target MO hanya dapat diisi oleh Atasan Langsung' : undefined}
                                style={targetInputStyle}
                                value={r.kreditTarget || ''}
                                placeholder="0"
                                onChange={(e) => updateCell(r.bulanIndex, 'kreditTarget', Number(e.target.value) || 0)}
                              />
                            )}
                          </td>
                          <td style={{ padding: '3px', border: '1px solid #cbd5e1' }}>
                            <input
                              type="number"
                              disabled={isReadOnly}
                              style={numInputStyle}
                              value={r.kreditOs || ''}
                              placeholder="0"
                              onChange={(e) => updateCell(r.bulanIndex, 'kreditOs', Number(e.target.value) || 0)}
                            />
                          </td>
                          <td style={{ padding: '4px 6px', border: '1px solid #cbd5e1', textAlign: 'right', fontWeight: 600, whiteSpace: 'nowrap' }}>
                            {isBase ? '' : fmtPctId(pct)}
                          </td>
                          <td style={{ padding: '3px', border: '1px solid #cbd5e1' }}>
                            <input
                              type="number"
                              disabled={isReadOnly}
                              style={numInputStyle}
                              value={r.kreditOsNpl || ''}
                              placeholder="0"
                              onChange={(e) => updateCell(r.bulanIndex, 'kreditOsNpl', Number(e.target.value) || 0)}
                            />
                          </td>
                          <td style={{ padding: '4px 6px', border: '1px solid #cbd5e1', textAlign: 'right', fontWeight: 600, color: nplPct > 5 ? '#dc2626' : '#15803d', whiteSpace: 'nowrap' }}>
                            {r.kreditOs > 0 ? fmtPctId(nplPct) : ''}
                          </td>
                        </tr>
                      );
                    })}
                    <tr style={{ background: '#fef3c7', fontWeight: 800 }}>
                      <td colSpan={3} style={{ padding: '7px 8px', border: '1px solid #cbd5e1', textAlign: 'center' }}>
                        Rata2 pencapaian target
                      </td>
                      <td style={{ padding: '7px 6px', border: '1px solid #cbd5e1', textAlign: 'right' }}>
                        {fmtPctId(avgKredit)}
                      </td>
                      <td colSpan={2} style={{ border: '1px solid #cbd5e1', background: 'white' }} />
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* TABLE 2: DEPOSITO */}
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a', marginBottom: 6 }}>DEPOSITO</div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    <tr style={{ background: '#D9E2F3', color: '#0f172a' }}>
                      <th style={{ padding: '7px 5px', border: '1px solid #cbd5e1', textAlign: 'center' }}>BULAN</th>
                      <th style={{ padding: '7px 5px', border: '1px solid #cbd5e1', textAlign: 'right' }}>TARGET</th>
                      <th style={{ padding: '7px 5px', border: '1px solid #cbd5e1', textAlign: 'right' }}>OS</th>
                      <th style={{ padding: '7px 5px', border: '1px solid #cbd5e1', textAlign: 'right' }}>%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const isBase = r.bulanIndex === 0;
                      const pct = calcPct(r.depositoOs, r.depositoTarget);
                      return (
                        <tr key={r.bulanIndex} style={{ background: isBase ? '#f8fafc' : 'white' }}>
                          <td style={{ padding: '4px 6px', border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: isBase ? 700 : 500, whiteSpace: 'nowrap' }}>
                            {getKelolaanMonthLabel(tahun, r.bulanIndex)}
                          </td>
                          <td style={{ padding: '3px', border: '1px solid #cbd5e1' }}>
                            {isBase ? null : (
                              <input
                                type="number"
                                disabled={targetLocked}
                                title={targetLocked ? 'Target MO hanya dapat diisi oleh Atasan Langsung' : undefined}
                                style={targetInputStyle}
                                value={r.depositoTarget || ''}
                                placeholder="0"
                                onChange={(e) => updateCell(r.bulanIndex, 'depositoTarget', Number(e.target.value) || 0)}
                              />
                            )}
                          </td>
                          <td style={{ padding: '3px', border: '1px solid #cbd5e1' }}>
                            {isBase ? null : (
                              <input
                                type="number"
                                disabled={isReadOnly}
                                style={numInputStyle}
                                value={r.depositoOs || ''}
                                placeholder="0"
                                onChange={(e) => updateCell(r.bulanIndex, 'depositoOs', Number(e.target.value) || 0)}
                              />
                            )}
                          </td>
                          <td style={{ padding: '4px 6px', border: '1px solid #cbd5e1', textAlign: 'right', fontWeight: 600, whiteSpace: 'nowrap' }}>
                            {isBase ? '' : fmtPctId(pct)}
                          </td>
                        </tr>
                      );
                    })}
                    <tr style={{ background: '#fef3c7', fontWeight: 800 }}>
                      <td colSpan={3} style={{ padding: '7px 8px', border: '1px solid #cbd5e1', textAlign: 'center' }}>
                        Rata2 pencapaian target
                      </td>
                      <td style={{ padding: '7px 6px', border: '1px solid #cbd5e1', textAlign: 'right' }}>
                        {fmtPctId(avgDeposito)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* TABLE 3: TABUNGAN */}
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a', marginBottom: 6 }}>TABUNGAN</div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    <tr style={{ background: '#D9E2F3', color: '#0f172a' }}>
                      <th style={{ padding: '7px 5px', border: '1px solid #cbd5e1', textAlign: 'center' }}>BULAN</th>
                      <th style={{ padding: '7px 5px', border: '1px solid #cbd5e1', textAlign: 'right' }}>TARGET</th>
                      <th style={{ padding: '7px 5px', border: '1px solid #cbd5e1', textAlign: 'right' }}>OS</th>
                      <th style={{ padding: '7px 5px', border: '1px solid #cbd5e1', textAlign: 'right' }}>%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const isBase = r.bulanIndex === 0;
                      const pct = calcPct(r.tabunganOs, r.tabunganTarget);
                      return (
                        <tr key={r.bulanIndex} style={{ background: isBase ? '#f8fafc' : 'white' }}>
                          <td style={{ padding: '4px 6px', border: '1px solid #cbd5e1', textAlign: 'center', fontWeight: isBase ? 700 : 500, whiteSpace: 'nowrap' }}>
                            {getKelolaanMonthLabel(tahun, r.bulanIndex)}
                          </td>
                          <td style={{ padding: '3px', border: '1px solid #cbd5e1' }}>
                            {isBase ? null : (
                              <input
                                type="number"
                                disabled={targetLocked}
                                title={targetLocked ? 'Target MO hanya dapat diisi oleh Atasan Langsung' : undefined}
                                style={targetInputStyle}
                                value={r.tabunganTarget || ''}
                                placeholder="0"
                                onChange={(e) => updateCell(r.bulanIndex, 'tabunganTarget', Number(e.target.value) || 0)}
                              />
                            )}
                          </td>
                          <td style={{ padding: '3px', border: '1px solid #cbd5e1' }}>
                            {isBase ? null : (
                              <input
                                type="number"
                                disabled={isReadOnly}
                                style={numInputStyle}
                                value={r.tabunganOs || ''}
                                placeholder="0"
                                onChange={(e) => updateCell(r.bulanIndex, 'tabunganOs', Number(e.target.value) || 0)}
                              />
                            )}
                          </td>
                          <td style={{ padding: '4px 6px', border: '1px solid #cbd5e1', textAlign: 'right', fontWeight: 600, whiteSpace: 'nowrap' }}>
                            {isBase ? '' : fmtPctId(pct)}
                          </td>
                        </tr>
                      );
                    })}
                    <tr style={{ background: '#fef3c7', fontWeight: 800 }}>
                      <td colSpan={3} style={{ padding: '7px 8px', border: '1px solid #cbd5e1', textAlign: 'center' }}>
                        Rata2 pencapaian target
                      </td>
                      <td style={{ padding: '7px 6px', border: '1px solid #cbd5e1', textAlign: 'right' }}>
                        {fmtPctId(avgTabungan)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
