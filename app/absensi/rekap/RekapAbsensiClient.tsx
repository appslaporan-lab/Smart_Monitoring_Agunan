'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ClipboardList, FileSpreadsheet, MapPin, ShieldCheck, ShieldAlert, Eye, X } from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';

type LogRow = {
  id: number;
  userId: number;
  tanggal: string;
  tipe: string;
  waktuServer: string;
  statusKehadiran: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  jarakMeter: number;
  namaLokasi: string | null;
  fotoSelfie: string | null;
  catatan: string | null;
  antiFakeStatus: string;
  antiFakeScore: number;
  antiFakeNotes: string | null;
  user?: { id: number; nama: string; role: string; kantor: string | null; subKantor: string | null };
};

type Props = {
  currentUser: { id: number; nama: string; role: string };
  isSupervisor: boolean;
  usersList: { id: number; nama: string; role: string }[];
};

export default function RekapAbsensiClient({ currentUser, isSupervisor, usersList }: Props) {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [bulan, setBulan] = useState(defaultMonth);
  const [selectedUserId, setSelectedUserId] = useState<string>(isSupervisor ? 'ALL' : String(currentUser.id));
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewPhoto, setPreviewPhoto] = useState<LogRow | null>(null);

  const loadRekap = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        mode: 'rekap',
        bulan,
        userId: selectedUserId,
      });
      const res = await fetch(`/api/absensi?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat rekap absensi.');
      setLogs(data.logs || []);
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat rekap absensi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRekap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bulan, selectedUserId]);

  const stats = useMemo(() => {
    const masuk = logs.filter((l) => l.tipe === 'MASUK');
    return {
      totalMasuk: masuk.length,
      hadirTepat: masuk.filter((l) => l.statusKehadiran === 'HADIR').length,
      terlambat: masuk.filter((l) => l.statusKehadiran === 'TERLAMBAT').length,
      dinasLuar: masuk.filter((l) => l.statusKehadiran === 'DINAS_LUAR').length,
      suspicious: logs.filter((l) => l.antiFakeStatus !== 'VERIFIED').length,
    };
  }, [logs]);

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'Asia/Jakarta',
    });

  const handleExportExcel = () => {
    const rows = logs.map((l, idx) => ({
      No: idx + 1,
      Tanggal: l.tanggal,
      Nama: l.user?.nama || currentUser.nama,
      Jabatan: l.user?.role || currentUser.role,
      Tipe: l.tipe,
      'Waktu Server (WIB)': formatTime(l.waktuServer),
      Status: l.statusKehadiran,
      Lokasi: l.namaLokasi || '-',
      'Jarak (m)': Math.round(l.jarakMeter),
      'Akurasi GPS (m)': Math.round(l.accuracy),
      Koordinat: `${l.latitude.toFixed(6)}, ${l.longitude.toFixed(6)}`,
      'Status Anti-Fake': `${l.antiFakeStatus} (${l.antiFakeScore}%)`,
      'Catatan GPS': l.antiFakeNotes || '-',
      Keterangan: l.catatan || '-',
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap Absensi');
    XLSX.writeFile(wb, `Rekap_Absensi_${bulan}.xlsx`);
    toast.success('Rekap Absensi Excel berhasil diunduh!');
  };

  return (
    <div className="container" style={{ maxWidth: '1320px', paddingBottom: '60px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ background: '#2563eb', color: 'white', padding: 10, borderRadius: 12, display: 'flex' }}>
            <ClipboardList size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#0f172a' }}>
              Rekap & Monitoring Absensi
            </h1>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.86rem', color: '#64748b' }}>
              Log kehadiran, verifikasi koordinat GPS, foto selfie live & audit Anti-Fake GPS
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportExcel}
          className="button"
          style={{ background: '#15803d', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.85rem' }}
        >
          <FileSpreadsheet size={16} />
          Ekspor Excel
        </button>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: 14, marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div>
          <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 4 }}>Bulan</label>
          <input
            type="month"
            className="inputField"
            value={bulan}
            onChange={(e) => setBulan(e.target.value)}
            style={{ width: 'auto', padding: '7px 12px' }}
          />
        </div>

        {isSupervisor && (
          <div>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 4 }}>Pegawai</label>
            <select
              className="inputField"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              style={{ width: 'auto', minWidth: 220, padding: '7px 12px' }}
            >
              <option value="ALL">Semua Pegawai</option>
              {usersList.map((u) => (
                <option key={u.id} value={String(u.id)}>
                  {u.nama} ({u.role})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Summary KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 18 }}>
        <div className="card" style={{ padding: 14, borderLeft: '4px solid #2563eb' }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b' }}>TOTAL ABSEN MASUK</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a' }}>{stats.totalMasuk}</div>
        </div>
        <div className="card" style={{ padding: 14, borderLeft: '4px solid #16a34a' }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b' }}>TEPAT WAKTU</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#15803d' }}>{stats.hadirTepat}</div>
        </div>
        <div className="card" style={{ padding: 14, borderLeft: '4px solid #f59e0b' }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b' }}>TERLAMBAT</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#b45309' }}>{stats.terlambat}</div>
        </div>
        <div className="card" style={{ padding: 14, borderLeft: '4px solid #6366f1' }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b' }}>DINAS LUAR</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#4338ca' }}>{stats.dinasLuar}</div>
        </div>
        <div className="card" style={{ padding: 14, borderLeft: `4px solid ${stats.suspicious > 0 ? '#dc2626' : '#16a34a'}` }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b' }}>FLAG ANTI-FAKE GPS</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: stats.suspicious > 0 ? '#dc2626' : '#15803d' }}>{stats.suspicious}</div>
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 16 }}>
        {loading ? (
          <div style={{ color: '#64748b' }}>Memuat data absensi...</div>
        ) : logs.length === 0 ? (
          <div style={{ color: '#64748b' }}>Belum ada data absensi pada bulan ini.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: '#f1f5f9', color: '#334155' }}>
                  <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>Tanggal & Jam</th>
                  <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>Pegawai</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>Tipe / Status</th>
                  <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>Lokasi & Peta</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>Audit GPS</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>Foto Live</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 700 }}>{l.tanggal}</div>
                      <div style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: '#475569' }}>{formatTime(l.waktuServer)} WIB</div>
                    </td>
                    <td style={{ padding: '8px 10px' }}>
                      <div style={{ fontWeight: 700 }}>{l.user?.nama || currentUser.nama}</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{l.user?.role || currentUser.role}</div>
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                      <span style={{ padding: '2px 7px', borderRadius: 99, fontSize: '0.72rem', fontWeight: 700, background: l.tipe === 'MASUK' ? '#dcfce7' : '#dbeafe', color: l.tipe === 'MASUK' ? '#15803d' : '#1d4ed8', marginRight: 4 }}>
                        {l.tipe}
                      </span>
                      <span style={{ padding: '2px 7px', borderRadius: 99, fontSize: '0.72rem', fontWeight: 700, background: l.statusKehadiran === 'HADIR' ? '#dcfce7' : l.statusKehadiran === 'TERLAMBAT' ? '#fef3c7' : '#e0e7ff', color: l.statusKehadiran === 'HADIR' ? '#15803d' : l.statusKehadiran === 'TERLAMBAT' ? '#92400e' : '#3730a3' }}>
                        {l.statusKehadiran}
                      </span>
                    </td>
                    <td style={{ padding: '8px 10px' }}>
                      <div style={{ fontWeight: 600 }}>{l.namaLokasi || '-'}</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                        Jarak: {Math.round(l.jarakMeter)}m • Akurasi: ±{Math.round(l.accuracy)}m{' '}
                        <a
                          href={`https://www.google.com/maps?q=${l.latitude},${l.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: '#2563eb', textDecoration: 'underline', marginLeft: 4 }}
                        >
                          <MapPin size={11} style={{ display: 'inline' }} /> Maps
                        </a>
                      </div>
                      {l.catatan && <div style={{ fontSize: '0.74rem', color: '#334155', fontStyle: 'italic' }}>Ket: {l.catatan}</div>}
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                      <span
                        title={l.antiFakeNotes || ''}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '3px 8px',
                          borderRadius: 99,
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          background: l.antiFakeStatus === 'VERIFIED' ? '#dcfce7' : l.antiFakeStatus === 'WARNING' ? '#fef3c7' : '#fee2e2',
                          color: l.antiFakeStatus === 'VERIFIED' ? '#15803d' : l.antiFakeStatus === 'WARNING' ? '#92400e' : '#b91c1c',
                        }}
                      >
                        {l.antiFakeStatus === 'VERIFIED' ? <ShieldCheck size={12} /> : <ShieldAlert size={12} />}
                        {l.antiFakeStatus} ({l.antiFakeScore}%)
                      </span>
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                      {l.fotoSelfie ? (
                        <button
                          type="button"
                          onClick={() => setPreviewPhoto(l)}
                          style={{ border: '1px solid #cbd5e1', background: '#f8fafc', borderRadius: 6, padding: '4px 8px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', fontWeight: 600 }}
                        >
                          <Eye size={13} /> Lihat
                        </button>
                      ) : (
                        '-'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Selfie Preview Modal */}
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 16 }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ background: 'white', borderRadius: 14, maxWidth: 580, width: '100%', padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div style={{ fontWeight: 700 }}>
                Foto Selfie {previewPhoto.tipe} — {previewPhoto.user?.nama || currentUser.nama}
              </div>
              <button type="button" onClick={() => setPreviewPhoto(null)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            {previewPhoto.fotoSelfie && (
              <img src={previewPhoto.fotoSelfie} alt="Selfie" style={{ width: '100%', borderRadius: 10 }} />
            )}
            <div style={{ marginTop: 10, fontSize: '0.8rem', color: '#475569' }}>
              <strong>Audit GPS:</strong> {previewPhoto.antiFakeStatus} ({previewPhoto.antiFakeScore}%) — {previewPhoto.antiFakeNotes}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
