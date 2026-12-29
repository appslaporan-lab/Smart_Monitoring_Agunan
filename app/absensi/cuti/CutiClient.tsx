'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  Scale,
  Plus,
  Paperclip,
  Lock,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  JENIS_CUTI_LIST,
  getJenisCutiByKode,
  hitungJumlahHariCuti,
} from '@/lib/absensi';

type CutiItem = {
  id: number;
  userId: number;
  jenisCuti: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  jumlahHari: number;
  potongTahunan: boolean;
  alasan: string;
  lampiranUrl: string | null;
  lampiranNama: string | null;
  status: string;
  approvedByNama: string | null;
  approvedAt: string | null;
  catatanApproval: string | null;
  createdAt: string;
  user?: { id: number; nama: string; role: string; subKantor: string | null };
};

type Props = {
  currentUser: { id: number; nama: string; role: string };
};

export default function CutiClient({ currentUser }: Props) {
  const isReadOnly = currentUser.role.toUpperCase() === 'SPI';
  const [scope, setScope] = useState<'mine' | 'all'>('mine');
  const [isSupervisor, setIsSupervisor] = useState(false);
  const [list, setList] = useState<CutiItem[]>([]);
  const [saldo, setSaldo] = useState({
    tahun: new Date().getFullYear(),
    kuotaTahunan: 12,
    terpakai: 0,
    pendingHari: 0,
    sisaCutiTahunan: 12,
  });
  const [loading, setLoading] = useState(true);
  const [showAturan, setShowAturan] = useState(false);

  // Form state
  const [jenisCuti, setJenisCuti] = useState('CUTI_TAHUNAN');
  const [tanggalMulai, setTanggalMulai] = useState('');
  const [tanggalSelesai, setTanggalSelesai] = useState('');
  const [alasan, setAlasan] = useState('');
  const [lampiranUrl, setLampiranUrl] = useState('');
  const [lampiranNama, setLampiranNama] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedDef = useMemo(() => getJenisCutiByKode(jenisCuti), [jenisCuti]);
  const estimatedDays = useMemo(() => {
    if (!tanggalMulai || !tanggalSelesai) return 0;
    return hitungJumlahHariCuti(tanggalMulai, tanggalSelesai, selectedDef.hitungHariKerja);
  }, [tanggalMulai, tanggalSelesai, selectedDef]);

  const loadData = async (activeScope = scope) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/absensi/cuti?scope=${activeScope}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat data cuti.');
      setList(data.list || []);
      if (data.saldo) setSaldo(data.saldo);
      setIsSupervisor(Boolean(data.isSupervisor));
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat data cuti.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(scope);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Ukuran lampiran maksimal 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setLampiranUrl(String(reader.result || ''));
      setLampiranNama(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) {
      toast.error('Role SPI hanya dapat melihat laporan (Read-Only).');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/absensi/cuti', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jenisCuti,
          tanggalMulai,
          tanggalSelesai,
          alasan,
          lampiranUrl,
          lampiranNama,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal mengajukan cuti.');
      toast.success('Pengajuan cuti berhasil dikirim dan menunggu persetujuan atasan!');
      setTanggalMulai('');
      setTanggalSelesai('');
      setAlasan('');
      setLampiranUrl('');
      setLampiranNama('');
      loadData(scope);
    } catch (err: any) {
      toast.error(err.message || 'Gagal mengajukan cuti.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproval = async (id: number, status: 'APPROVED' | 'REJECTED') => {
    if (isReadOnly) {
      toast.error('Role SPI hanya dapat melihat laporan (Read-Only).');
      return;
    }
    const note = window.prompt(
      status === 'APPROVED'
        ? 'Catatan persetujuan (opsional):'
        : 'Alasan penolakan cuti:'
    );
    if (note === null) return;

    try {
      const res = await fetch('/api/absensi/cuti', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status, catatanApproval: note }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memproses persetujuan.');
      toast.success(status === 'APPROVED' ? 'Pengajuan cuti disetujui!' : 'Pengajuan cuti ditolak.');
      loadData(scope);
    } catch (err: any) {
      toast.error(err.message || 'Gagal memproses persetujuan.');
    }
  };

  return (
    <div className="container" style={{ maxWidth: '1240px', paddingBottom: '60px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ background: '#2563eb', color: 'white', padding: 10, borderRadius: 12, display: 'flex' }}>
            <CalendarDays size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#0f172a' }}>
              Pengajuan & Saldo Cuti Karyawan
            </h1>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.86rem', color: '#64748b' }}>
              Sesuai UU Ketenagakerjaan No. 13/2003, UU Cipta Kerja No. 6/2023 & PP No. 35/2021
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAturan((v) => !v)}
          className="button secondary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem' }}
        >
          <Scale size={16} />
          {showAturan ? 'Tutup Panduan Aturan Cuti' : 'Lihat Aturan Cuti Resmi (UU)'}
        </button>
      </div>

      {isReadOnly && (
        <div style={{ marginBottom: 16, padding: '10px 14px', background: '#fef3c7', border: '1px solid #fde68a', color: '#92400e', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', fontWeight: 600 }}>
          <Lock size={15} />
          Mode Lihat Saja (SPI)
        </div>
      )}

      {/* Saldo Cuti Tahunan Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div className="card" style={{ padding: 16, borderLeft: '4px solid #2563eb' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b' }}>KUOTA CUTI TAHUNAN ({saldo.tahun})</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{saldo.kuotaTahunan} Hari Kerja</div>
          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Pasal 79 ayat (3) UU Cipta Kerja</div>
        </div>
        <div className="card" style={{ padding: 16, borderLeft: '4px solid #16a34a' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b' }}>SISA SALDO CUTI TAHUNAN</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#15803d', marginTop: 4 }}>{saldo.sisaCutiTahunan} Hari</div>
          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Tersedia untuk diajukan</div>
        </div>
        <div className="card" style={{ padding: 16, borderLeft: '4px solid #f59e0b' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b' }}>MENUNGGU PERSETUJUAN</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#b45309', marginTop: 4 }}>{saldo.pendingHari} Hari</div>
          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Pengajuan cuti tahunan pending</div>
        </div>
        <div className="card" style={{ padding: 16, borderLeft: '4px solid #64748b' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b' }}>SUDAH TERPAKAI</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#334155', marginTop: 4 }}>{saldo.terpakai} Hari</div>
          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Disetujui pada tahun {saldo.tahun}</div>
        </div>
      </div>

      {/* Collapsible Legal Reference Table */}
      {showAturan && (
        <div className="card" style={{ padding: 18, marginBottom: 20, background: '#f8fafc' }}>
          <h3 style={{ margin: '0 0 10px 0', fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
            Daftar Hak Cuti Karyawan Sesuai Peraturan Perundang-Undangan
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', background: 'white' }}>
              <thead>
                <tr style={{ background: '#D9E2F3', color: '#0f172a' }}>
                  <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'left' }}>Jenis Cuti</th>
                  <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center' }}>Maksimal</th>
                  <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'center' }}>Potong Tahunan</th>
                  <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'left' }}>Dasar Hukum & Ketentuan</th>
                </tr>
              </thead>
              <tbody>
                {JENIS_CUTI_LIST.map((j) => (
                  <tr key={j.kode}>
                    <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', fontWeight: 600 }}>{j.label}</td>
                    <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                      {j.maksHari ? `${j.maksHari} ${j.hitungHariKerja ? 'hari kerja' : 'hari kalender'}` : 'Sesuai surat dokter'}
                    </td>
                    <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                      {j.potongTahunan ? 'Ya' : 'Tidak'}
                    </td>
                    <td style={{ padding: '7px 10px', border: '1px solid #e2e8f0', color: '#475569' }}>
                      <strong>{j.dasarHukum}</strong> — {j.keterangan}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Form Pengajuan Cuti */}
      {!isReadOnly && (
        <div className="card" style={{ padding: 20, marginBottom: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '1.02rem', color: '#0f172a', marginBottom: 14 }}>
            <Plus size={18} color="#2563eb" />
            Formulir Pengajuan Cuti Baru
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>
                Jenis Cuti *
              </label>
              <select
                className="inputField"
                value={jenisCuti}
                onChange={(e) => setJenisCuti(e.target.value)}
              >
                {JENIS_CUTI_LIST.map((j) => (
                  <option key={j.kode} value={j.kode}>
                    {j.label} {j.maksHari ? `(Maks. ${j.maksHari} ${j.hitungHariKerja ? 'hari kerja' : 'hari kalender'})` : '(Sesuai Surat Dokter)'}
                  </option>
                ))}
              </select>
              <div style={{ marginTop: 6, padding: '8px 12px', borderRadius: 8, background: '#eff6ff', border: '1px solid #bfdbfe', fontSize: '0.8rem', color: '#1e40af' }}>
                <strong>{selectedDef.dasarHukum}:</strong> {selectedDef.keterangan}{' '}
                {selectedDef.wajibLampiran && <strong>(Wajib Lampiran Dokumen)</strong>}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>
                Tanggal Mulai *
              </label>
              <input
                type="date"
                className="inputField"
                value={tanggalMulai}
                onChange={(e) => setTanggalMulai(e.target.value)}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>
                Tanggal Selesai *
              </label>
              <input
                type="date"
                className="inputField"
                value={tanggalSelesai}
                min={tanggalMulai || undefined}
                onChange={(e) => setTanggalSelesai(e.target.value)}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>
                Estimasi Durasi ({selectedDef.hitungHariKerja ? 'Hari Kerja' : 'Hari Kalender'})
              </label>
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 8,
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  fontWeight: 700,
                  color: '#0f172a',
                  fontSize: '0.92rem',
                }}
              >
                {estimatedDays} {selectedDef.hitungHariKerja ? 'Hari Kerja (Minggu & Libur Nasional tidak dihitung)' : 'Hari Kalender'}
              </div>
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>
                Alasan / Keterangan Cuti *
              </label>
              <textarea
                className="inputField"
                rows={2}
                value={alasan}
                onChange={(e) => setAlasan(e.target.value)}
                placeholder="Tuliskan keterangan keperluan cuti secara singkat dan jelas..."
                required
              />
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>
                Lampiran Dokumen Pendukung {selectedDef.wajibLampiran ? '(Wajib — Surat Dokter / Keterangan, Maks 2MB)' : '(Opsional, Maks 2MB)'}
              </label>
              <input type="file" accept="image/*,application/pdf" onChange={handleFileChange} className="inputField" />
              {lampiranNama && (
                <div style={{ fontSize: '0.78rem', color: '#15803d', marginTop: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Paperclip size={13} /> Terlampir: {lampiranNama}
                </div>
              )}
            </div>

            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="submit"
                disabled={submitting}
                className="button"
                style={{ background: '#2563eb', padding: '10px 22px', fontSize: '0.9rem' }}
              >
                {submitting ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan Cuti'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* List Pengajuan Cuti */}
      <div className="card" style={{ padding: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: '#0f172a' }}>
            <FileText size={18} color="#2563eb" />
            Daftar Pengajuan Cuti
          </div>
          {isSupervisor && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => setScope('mine')}
                style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  border: 'none',
                  background: scope === 'mine' ? '#0f172a' : '#f1f5f9',
                  color: scope === 'mine' ? 'white' : '#475569',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                Cuti Saya
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                style={{
                  padding: '6px 14px',
                  borderRadius: 8,
                  border: 'none',
                  background: scope === 'all' ? '#0f172a' : '#f1f5f9',
                  color: scope === 'all' ? 'white' : '#475569',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                Semua Pegawai (Approval)
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div style={{ color: '#64748b', fontSize: '0.86rem' }}>Memuat daftar cuti...</div>
        ) : list.length === 0 ? (
          <div style={{ color: '#64748b', fontSize: '0.86rem' }}>Belum ada pengajuan cuti.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: '#f1f5f9', color: '#334155' }}>
                  {scope === 'all' && <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>Pegawai</th>}
                  <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>Jenis Cuti</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>Tanggal</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>Durasi</th>
                  <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>Alasan & Lampiran</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>Status</th>
                  {isSupervisor && scope === 'all' && !isReadOnly && (
                    <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>Aksi</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {list.map((c) => {
                  const def = getJenisCutiByKode(c.jenisCuti);
                  return (
                    <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      {scope === 'all' && (
                        <td style={{ padding: '8px 10px' }}>
                          <div style={{ fontWeight: 700 }}>{c.user?.nama || '-'}</div>
                          <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{c.user?.role}</div>
                        </td>
                      )}
                      <td style={{ padding: '8px 10px', fontWeight: 600 }}>
                        {def.label}
                        {c.potongTahunan && (
                          <div style={{ fontSize: '0.72rem', color: '#2563eb' }}>Potong Cuti Tahunan</div>
                        )}
                      </td>
                      <td style={{ padding: '8px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        {c.tanggalMulai} s/d {c.tanggalSelesai}
                      </td>
                      <td style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 700 }}>
                        {c.jumlahHari} hari
                      </td>
                      <td style={{ padding: '8px 10px', maxWidth: 280 }}>
                        <div>{c.alasan}</div>
                        {c.lampiranUrl && (
                          <a
                            href={c.lampiranUrl}
                            download={c.lampiranNama || `lampiran-cuti-${c.id}`}
                            style={{ fontSize: '0.75rem', color: '#2563eb', textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 3 }}
                          >
                            <Paperclip size={12} /> {c.lampiranNama || 'Unduh Lampiran'}
                          </a>
                        )}
                        {c.catatanApproval && (
                          <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: 3, fontStyle: 'italic' }}>
                            Catatan {c.approvedByNama}: {c.catatanApproval}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '3px 9px',
                            borderRadius: 99,
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            background:
                              c.status === 'APPROVED'
                                ? '#dcfce7'
                                : c.status === 'REJECTED'
                                ? '#fee2e2'
                                : '#fef3c7',
                            color:
                              c.status === 'APPROVED'
                                ? '#15803d'
                                : c.status === 'REJECTED'
                                ? '#b91c1c'
                                : '#92400e',
                          }}
                        >
                          {c.status === 'APPROVED' ? <CheckCircle2 size={12} /> : c.status === 'REJECTED' ? <XCircle size={12} /> : <Clock size={12} />}
                          {c.status}
                        </span>
                      </td>
                      {isSupervisor && scope === 'all' && !isReadOnly && (
                        <td style={{ padding: '8px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                          {c.status === 'PENDING' ? (
                            <div style={{ display: 'inline-flex', gap: 6 }}>
                              <button
                                type="button"
                                onClick={() => handleApproval(c.id, 'APPROVED')}
                                style={{ border: 'none', background: '#16a34a', color: 'white', padding: '5px 10px', borderRadius: 6, fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer' }}
                              >
                                Setujui
                              </button>
                              <button
                                type="button"
                                onClick={() => handleApproval(c.id, 'REJECTED')}
                                style={{ border: 'none', background: '#dc2626', color: 'white', padding: '5px 10px', borderRadius: 6, fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer' }}
                              >
                                Tolak
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                              Oleh {c.approvedByNama || '-'}
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
