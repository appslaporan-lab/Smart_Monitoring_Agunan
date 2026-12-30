'use client';

import React, { useEffect, useState } from 'react';
import {
  Plus,
  Send,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Trash2,
  ClipboardCheck,
  Clock,
  Sun,
  Sunset,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  RENCANA_KATEGORI_LIST,
  getRencanaKategoriLabel,
} from '@/lib/marketingConfig';

type RencanaItem = {
  id: number;
  kategori: string;
  namaNasabah: string;
  lokasi: string | null;
  keterangan: string | null;
  terlaksana: boolean;
  hasilRealisasi: string | null;
  waktuRealisasi: string | null;
};

type RencanaDoc = {
  id: number;
  userId: number;
  tanggal: string;
  statusPagi: string;
  disetujuiOlehNama: string | null;
  disetujuiAt: string | null;
  catatanPagi: string | null;
  statusSore: string;
  diricekOlehNama: string | null;
  diricekAt: string | null;
  catatanSore: string | null;
  totalRencana: number;
  totalTerlaksana: number;
  pencapaianPct: number;
  peringatanKurang90: boolean;
  user?: { id: number; nama: string; role: string; subKantor: string | null };
  items: RencanaItem[];
};

type Props = {
  tanggal: string;
  selectedUserId: number;
  onSelectUserId?: (id: number) => void;
  isSupervisor: boolean;
  isReadOnly: boolean;
};

export default function RencanaKunjunganTab({
  tanggal,
  selectedUserId,
  onSelectUserId,
  isSupervisor,
  isReadOnly,
}: Props) {
  const [rencana, setRencana] = useState<RencanaDoc | null>(null);
  const [allToday, setAllToday] = useState<RencanaDoc[]>([]);
  const [canApprove, setCanApprove] = useState(false);
  const [loading, setLoading] = useState(true);

  // Add form state (Pengajuan Pagi)
  const [kategori, setKategori] = useState<string>('PEMASARAN_KREDIT');
  const [namaNasabah, setNamaNasabah] = useState('');
  const [lokasi, setLokasi] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [busy, setBusy] = useState(false);

  // Collecting Kredit debtor autocomplete state (wajib saat kategori === 'PENAGIHAN')
  const [collectingQuery, setCollectingQuery] = useState('');
  const [collectingResults, setCollectingResults] = useState<
    {
      id: number;
      norek: string;
      namaNasabahExcel: string;
      alamatExcel: string | null;
      kdKolektibilitas: string | null;
      hariTunggakan: number;
      subKantor: string | null;
    }[]
  >([]);
  const [selectedCollecting, setSelectedCollecting] = useState<{
    norek: string;
    namaNasabahExcel: string;
  } | null>(null);
  const [searchingCollecting, setSearchingCollecting] = useState(false);

  // Local text edits for hasil realisasi sore
  const [hasilDrafts, setHasilDrafts] = useState<Record<number, string>>({});

  const loadRencana = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        tanggal,
        userId: String(selectedUserId),
      });
      const res = await fetch(`/api/marketing/rencana?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat rencana kunjungan.');
      setRencana(data.rencana || null);
      setAllToday(data.allToday || []);
      setCanApprove(Boolean(data.canApprove));

      const drafts: Record<number, string> = {};
      for (const it of data.rencana?.items || []) {
        drafts[it.id] = it.hasilRealisasi || '';
      }
      setHasilDrafts(drafts);
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRencana();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tanggal, selectedUserId]);

  // Live search debitur Collecting Kredit saat kategori === 'PENAGIHAN'
  useEffect(() => {
    if (kategori !== 'PENAGIHAN') {
      setCollectingResults([]);
      setSelectedCollecting(null);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingCollecting(true);
      try {
        const res = await fetch(
          `/api/marketing/collecting-search?q=${encodeURIComponent(collectingQuery)}`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        if (res.ok) setCollectingResults(data.items || []);
      } catch {
        // ignore
      } finally {
        setSearchingCollecting(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [kategori, collectingQuery]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    if (kategori === 'PENAGIHAN' && !selectedCollecting) {
      toast.error('Untuk jenis Penagihan (Collecting), wajib pilih nama nasabah dari data Collecting Kredit!');
      return;
    }
    if (!namaNasabah.trim()) {
      toast.error('Nama nasabah / tujuan kunjungan wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/marketing/rencana', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ADD_ITEM',
          tanggal,
          userId: selectedUserId,
          kategori,
          namaNasabah,
          lokasi,
          keterangan,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menambah rencana.');
      setNamaNasabah('');
      setLokasi('');
      setKeterangan('');
      setCollectingQuery('');
      setSelectedCollecting(null);
      toast.success('Rencana kunjungan ditambahkan.');
      loadRencana();
    } catch (err: any) {
      toast.error(err.message || 'Gagal menambah rencana.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteItem = async (itemId: number) => {
    if (isReadOnly) return;
    setBusy(true);
    try {
      const res = await fetch('/api/marketing/rencana', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'DELETE_ITEM',
          tanggal,
          userId: selectedUserId,
          itemId,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menghapus item.');
      toast.success('Item rencana dihapus.');
      loadRencana();
    } catch (err: any) {
      toast.error(err.message || 'Gagal menghapus item.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitPagi = async () => {
    if (isReadOnly) return;
    setBusy(true);
    try {
      const res = await fetch('/api/marketing/rencana', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'SUBMIT_PAGI',
          tanggal,
          userId: selectedUserId,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal mengirim pengajuan pagi.');
      toast.success('Pengajuan kunjungan pagi berhasil dikirim ke atasan langsung!');
      loadRencana();
    } catch (err: any) {
      toast.error(err.message || 'Gagal mengirim pengajuan pagi.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleRealisasi = async (item: RencanaItem, nextTerlaksana: boolean) => {
    if (isReadOnly) return;
    try {
      const res = await fetch('/api/marketing/rencana', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'UPDATE_REALISASI',
          itemId: item.id,
          terlaksana: nextTerlaksana,
          hasilRealisasi: hasilDrafts[item.id] ?? item.hasilRealisasi ?? '',
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memperbarui realisasi.');
      loadRencana();
    } catch (err: any) {
      toast.error(err.message || 'Gagal memperbarui realisasi.');
    }
  };

  const handleSaveHasilText = async (item: RencanaItem) => {
    if (isReadOnly) return;
    try {
      const res = await fetch('/api/marketing/rencana', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'UPDATE_REALISASI',
          itemId: item.id,
          terlaksana: item.terlaksana,
          hasilRealisasi: hasilDrafts[item.id] ?? '',
        }),
      });
      if (!res.ok) throw new Error('Gagal menyimpan catatan hasil.');
      toast.success('Hasil realisasi tersimpan.');
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan hasil.');
    }
  };

  const handleSupervisorAction = async (
    docId: number,
    action: 'APPROVE_PAGI' | 'REVISI_PAGI' | 'RICEK_SORE'
  ) => {
    if (isReadOnly || !canApprove) return;
    const promptMsg =
      action === 'APPROVE_PAGI'
        ? 'Catatan persetujuan pengajuan pagi (opsional):'
        : action === 'REVISI_PAGI'
        ? 'Alasan / instruksi revisi pengajuan pagi:'
        : 'Catatan evaluasi ricek sore (wajib diisi jika pencapaian < 90%):';
    const note = window.prompt(promptMsg);
    if (note === null) return;

    setBusy(true);
    try {
      const res = await fetch('/api/marketing/rencana', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          rencanaId: docId,
          catatan: note,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal memproses aksi atasan.');
      if (action === 'RICEK_SORE' && json.stats?.peringatanKurang90) {
        toast.error(json.message, { duration: 6000 });
      } else {
        toast.success(json.message || 'Berhasil disimpan!');
      }
      loadRencana();
    } catch (err: any) {
      toast.error(err.message || 'Gagal memproses.');
    } finally {
      setBusy(false);
    }
  };

  const totalRencana = rencana?.totalRencana || 0;
  const totalTerlaksana = rencana?.totalTerlaksana || 0;
  const pencapaianPct = rencana?.pencapaianPct || 0;
  const isWarningBelow90 = totalRencana > 0 && pencapaianPct < 90;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Live Status & Warning Banner */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        <div className="card" style={{ padding: 14, borderLeft: '4px solid #f59e0b' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 700, color: '#64748b' }}>
            <Sun size={14} color="#f59e0b" /> STATUS PENGAJUAN PAGI
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, marginTop: 4, color: rencana?.statusPagi === 'DISETUJUI' ? '#15803d' : rencana?.statusPagi === 'REVISI' ? '#dc2626' : '#b45309' }}>
            {rencana?.statusPagi || 'BELUM ADA PENGAJUAN'}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: 2 }}>
            {rencana?.disetujuiOlehNama ? `Oleh: ${rencana.disetujuiOlehNama}` : 'Menunggu Kepala Kas / Kasubag Kredit'}
          </div>
        </div>

        <div className="card" style={{ padding: 14, borderLeft: '4px solid #2563eb' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 700, color: '#64748b' }}>
            <Sunset size={14} color="#2563eb" /> STATUS RICEK SORE
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, marginTop: 4, color: rencana?.statusSore === 'SUDAH_RICEK' ? '#15803d' : '#475569' }}>
            {rencana?.statusSore === 'SUDAH_RICEK' ? 'SUDAH DIRICEK ✓' : 'BELUM DIRICEK'}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: 2 }}>
            {rencana?.diricekOlehNama ? `Diricek: ${rencana.diricekOlehNama}` : 'Evaluasi pencapaian sore hari'}
          </div>
        </div>

        <div
          className="card"
          style={{
            padding: 14,
            borderLeft: `4px solid ${totalRencana === 0 ? '#94a3b8' : isWarningBelow90 ? '#dc2626' : '#16a34a'}`,
            background: isWarningBelow90 ? '#fef2f2' : 'white',
          }}
        >
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b' }}>PENCAPAIAN KUNJUNGAN SORE</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 900, marginTop: 2, color: totalRencana === 0 ? '#94a3b8' : isWarningBelow90 ? '#dc2626' : '#15803d' }}>
            {totalTerlaksana} / {totalRencana} ({pencapaianPct}%)
          </div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: isWarningBelow90 ? '#b91c1c' : '#15803d' }}>
            {totalRencana === 0
              ? 'Belum ada target kunjungan'
              : isWarningBelow90
              ? '⚠️ PERINGATAN: Di bawah target 90%!'
              : '✓ Memenuhi target minimal ≥ 90%'}
          </div>
        </div>
      </div>

      {/* Prominent < 90% Warning Alert */}
      {isWarningBelow90 && (
        <div
          style={{
            padding: '14px 16px',
            borderRadius: 12,
            background: '#fef2f2',
            border: '2px solid #f87171',
            color: '#991b1b',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 12,
          }}
        >
          <AlertTriangle size={24} color="#dc2626" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>
              PERINGATAN PENCAPAIAN KUNJUNGAN DI BAWAH 90%! ({pencapaianPct}%)
            </div>
            <div style={{ fontSize: '0.84rem', marginTop: 2 }}>
              Realisasi kunjungan baru mencapai <strong>{totalTerlaksana} dari {totalRencana} rencana</strong>. Sesuai ketentuan, pencapaian di bawah 90% wajib diberi peringatan dan evaluasi oleh atasan langsung (Kepala Kas / Kasubag Kredit).
            </div>
          </div>
        </div>
      )}

      {/* Supervisor Morning Approval & Afternoon Review Action Bar */}
      {canApprove && !isReadOnly && rencana && (
        <div
          className="card"
          style={{
            padding: 14,
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ fontSize: '0.85rem', color: '#1e3a8a', fontWeight: 700 }}>
            Panel Atasan Langsung (Kepala Kas / Kasubag Kredit) — {rencana.user?.nama || 'MO'}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSupervisorAction(rencana.id, 'APPROVE_PAGI')}
              className="button"
              style={{ background: '#16a34a', padding: '7px 14px', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <CheckCircle2 size={15} />
              Setujui Pengajuan Pagi
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSupervisorAction(rencana.id, 'REVISI_PAGI')}
              className="button"
              style={{ background: '#f59e0b', padding: '7px 14px', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <XCircle size={15} />
              Minta Revisi Pagi
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSupervisorAction(rencana.id, 'RICEK_SORE')}
              className="button"
              style={{ background: isWarningBelow90 ? '#dc2626' : '#2563eb', padding: '7px 14px', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <ClipboardCheck size={15} />
              {isWarningBelow90 ? 'Simpan Ricek Sore & Kirim Peringatan (<90%)' : 'Simpan Ricek Sore (≥90%)'}
            </button>
          </div>
        </div>
      )}

      {/* Form Tambah Rencana Kunjungan Pagi (MO) */}
      {!isReadOnly && (
        <div className="card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0f172a' }}>
              1. Input Pengajuan Rencana Kunjungan Pagi — Tanggal {tanggal}
            </h3>
            {rencana && rencana.items.length > 0 && rencana.statusPagi !== 'DISETUJUI' && (
              <button
                type="button"
                disabled={busy}
                onClick={handleSubmitPagi}
                className="button"
                style={{ background: '#2563eb', padding: '7px 16px', fontSize: '0.83rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Send size={14} />
                {rencana.statusPagi === 'MENUNGGU_PERSETUJUAN'
                  ? 'Kirim Ulang Pengajuan Pagi'
                  : 'Ajukan Rencana Pagi ke Atasan'}
              </button>
            )}
          </div>

          <form onSubmit={handleAddItem} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, alignItems: 'end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                Jenis Kegiatan *
              </label>
              <select
                className="inputField"
                value={kategori}
                onChange={(e) => {
                  const nextKat = e.target.value;
                  setKategori(nextKat);
                  if (nextKat === 'PENAGIHAN') {
                    setNamaNasabah('');
                    setSelectedCollecting(null);
                    setCollectingQuery('');
                  }
                }}
                style={{ padding: '7px 10px', fontSize: '0.83rem' }}
              >
                {RENCANA_KATEGORI_LIST.map((k) => (
                  <option key={k.kode} value={k.kode}>{k.label}</option>
                ))}
              </select>
            </div>

            <div style={{ position: 'relative' }}>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                {kategori === 'PENAGIHAN'
                  ? 'Pilih Nasabah Collecting Kredit *'
                  : 'Nama Nasabah / Tujuan *'}
              </label>
              {kategori === 'PENAGIHAN' ? (
                selectedCollecting ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                      padding: '6px 10px',
                      borderRadius: 8,
                      background: '#dcfce7',
                      border: '1px solid #86efac',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      color: '#166534',
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {selectedCollecting.namaNasabahExcel} ({selectedCollecting.norek})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCollecting(null);
                        setNamaNasabah('');
                        setCollectingQuery('');
                      }}
                      style={{ border: 'none', background: 'transparent', color: '#dc2626', fontWeight: 800, cursor: 'pointer', fontSize: '0.78rem' }}
                    >
                      Ganti
                    </button>
                  </div>
                ) : (
                  <div>
                    <input
                      type="text"
                      className="inputField"
                      value={collectingQuery}
                      onChange={(e) => setCollectingQuery(e.target.value)}
                      placeholder="Ketik nama / no. rekening debitur Collecting..."
                      style={{ padding: '7px 10px', fontSize: '0.83rem' }}
                    />
                    {collectingResults.length > 0 && (
                      <div
                        style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          right: 0,
                          zIndex: 50,
                          background: 'white',
                          border: '1px solid #93c5fd',
                          borderRadius: 8,
                          boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                          maxHeight: 220,
                          overflowY: 'auto',
                          marginTop: 2,
                        }}
                      >
                        {collectingResults.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setSelectedCollecting({
                                norek: c.norek,
                                namaNasabahExcel: c.namaNasabahExcel,
                              });
                              setNamaNasabah(`${c.namaNasabahExcel} — ${c.norek}`);
                              setLokasi(c.alamatExcel || c.subKantor || '');
                              setKeterangan(
                                `Kol ${c.kdKolektibilitas || '-'} | Tunggakan ${c.hariTunggakan || 0} hari`
                              );
                            }}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              padding: '7px 10px',
                              border: 'none',
                              borderBottom: '1px solid #f1f5f9',
                              background: 'white',
                              cursor: 'pointer',
                              fontSize: '0.78rem',
                            }}
                          >
                            <div style={{ fontWeight: 700, color: '#0f172a' }}>
                              {c.namaNasabahExcel} <span style={{ color: '#2563eb' }}>({c.norek})</span>
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                              Kol {c.kdKolektibilitas || '-'} • Tunggakan {c.hariTunggakan || 0} hr • {c.alamatExcel || '-'}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchingCollecting && (
                      <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: 2 }}>
                        Mencari data Collecting Kredit...
                      </div>
                    )}
                  </div>
                )
              ) : (
                <input
                  type="text"
                  className="inputField"
                  value={namaNasabah}
                  onChange={(e) => setNamaNasabah(e.target.value)}
                  placeholder="Contoh: Bpk. Slamet / Toko Makmur"
                  style={{ padding: '7px 10px', fontSize: '0.83rem' }}
                  required
                />
              )}
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                Lokasi / Wilayah
              </label>
              <input
                type="text"
                className="inputField"
                value={lokasi}
                onChange={(e) => setLokasi(e.target.value)}
                placeholder="Contoh: Pasar Ngunut / Desa X"
                style={{ padding: '7px 10px', fontSize: '0.83rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                Keterangan Rencana
              </label>
              <input
                type="text"
                className="inputField"
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                placeholder="Penawaran kredit / tagih angsuran..."
                style={{ padding: '7px 10px', fontSize: '0.83rem' }}
              />
            </div>

            <div>
              <button
                type="submit"
                disabled={busy}
                className="button"
                style={{ width: '100%', background: '#0f172a', padding: '8px 14px', fontSize: '0.83rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
              >
                <Plus size={15} />
                Tambah Kunjungan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Daftar Rencana & Realisasi Sore */}
      <div className="card" style={{ padding: 18 }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: '0.98rem', fontWeight: 800, color: '#0f172a' }}>
          2. Daftar Rencana Kunjungan & Realisasi Sore Hari
        </h3>

        {loading ? (
          <div style={{ color: '#64748b' }}>Memuat daftar kunjungan...</div>
        ) : !rencana || rencana.items.length === 0 ? (
          <div style={{ color: '#64748b', fontSize: '0.85rem' }}>
            Belum ada pengajuan kunjungan untuk tanggal {tanggal}. Silakan tambahkan rencana kunjungan pagi di atas.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
              <thead>
                <tr style={{ background: '#D9E2F3', color: '#0f172a' }}>
                  <th style={{ padding: '8px 6px', border: '1px solid #cbd5e1', width: 38, textAlign: 'center' }}>No</th>
                  <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'left' }}>Jenis Kegiatan</th>
                  <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'left' }}>Nasabah / Lokasi / Rencana</th>
                  <th style={{ padding: '8px 8px', border: '1px solid #cbd5e1', width: 135, textAlign: 'center' }}>Realisasi Sore</th>
                  <th style={{ padding: '8px 10px', border: '1px solid #cbd5e1', textAlign: 'left', minWidth: 230 }}>Hasil Kunjungan / Kendala</th>
                  {!isReadOnly && (
                    <th style={{ padding: '8px 6px', border: '1px solid #cbd5e1', width: 55, textAlign: 'center' }}>Hapus</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {rencana.items.map((item, idx) => (
                  <tr key={item.id} style={{ background: item.terlaksana ? '#f0fdf4' : 'white' }}>
                    <td style={{ padding: '8px 6px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700 }}>{idx + 1}</td>
                    <td style={{ padding: '8px 10px', border: '1px solid #e2e8f0', fontWeight: 600 }}>
                      {getRencanaKategoriLabel(item.kategori)}
                    </td>
                    <td style={{ padding: '8px 10px', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{item.namaNasabah}</div>
                      {item.lokasi && <div style={{ fontSize: '0.75rem', color: '#475569' }}>Lokasi: {item.lokasi}</div>}
                      {item.keterangan && <div style={{ fontSize: '0.75rem', color: '#64748b', fontStyle: 'italic' }}>{item.keterangan}</div>}
                    </td>
                    <td style={{ padding: '6px 8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                      <button
                        type="button"
                        disabled={isReadOnly}
                        onClick={() => handleToggleRealisasi(item, !item.terlaksana)}
                        style={{
                          border: 'none',
                          borderRadius: 99,
                          padding: '5px 12px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: isReadOnly ? 'default' : 'pointer',
                          background: item.terlaksana ? '#16a34a' : '#e2e8f0',
                          color: item.terlaksana ? 'white' : '#475569',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        {item.terlaksana ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                        {item.terlaksana ? 'Terlaksana' : 'Belum'}
                      </button>
                    </td>
                    <td style={{ padding: '5px 8px', border: '1px solid #e2e8f0' }}>
                      <input
                        type="text"
                        disabled={isReadOnly}
                        className="inputField"
                        style={{ padding: '5px 8px', fontSize: '0.81rem' }}
                        value={hasilDrafts[item.id] ?? ''}
                        placeholder="Tulis hasil kunjungan / alasan jika belum..."
                        onChange={(e) => setHasilDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))}
                        onBlur={() => handleSaveHasilText(item)}
                      />
                    </td>
                    {!isReadOnly && (
                      <td style={{ padding: '6px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem(item.id)}
                          title="Hapus rencana"
                          style={{ border: 'none', background: '#fef2f2', color: '#dc2626', borderRadius: 6, padding: 6, cursor: 'pointer' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {(rencana?.catatanPagi || rencana?.catatanSore) && (
          <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: '0.81rem', color: '#334155' }}>
            {rencana.catatanPagi && (
              <div><strong>Catatan Persetujuan Pagi ({rencana.disetujuiOlehNama}):</strong> {rencana.catatanPagi}</div>
            )}
            {rencana.catatanSore && (
              <div style={{ marginTop: 4 }}><strong>Catatan Ricek Sore ({rencana.diricekOlehNama}):</strong> {rencana.catatanSore}</div>
            )}
          </div>
        )}
      </div>

      {/* Monitoring Semua MO Hari Ini (Khusus Atasan / Kepala Kas / Kasubag Kredit / SPI) */}
      {isSupervisor && (
        <div className="card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Users size={18} color="#2563eb" />
            <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0f172a' }}>
              3. Monitoring Pengajuan Pagi & Ricek Sore Seluruh MO — Tanggal {tanggal}
            </h3>
          </div>
          {allToday.length === 0 ? (
            <div style={{ color: '#64748b', fontSize: '0.84rem' }}>Belum ada MO yang mengirim pengajuan kunjungan pada tanggal {tanggal}.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ background: '#0f172a', color: 'white' }}>
                    <th style={{ padding: '8px 10px', textAlign: 'left' }}>Nama MO</th>
                    <th style={{ padding: '8px 8px', textAlign: 'center' }}>Status Pagi</th>
                    <th style={{ padding: '8px 8px', textAlign: 'center' }}>Realisasi / Rencana</th>
                    <th style={{ padding: '8px 8px', textAlign: 'center' }}>Pencapaian</th>
                    <th style={{ padding: '8px 8px', textAlign: 'center' }}>Status Sore</th>
                    <th style={{ padding: '8px 8px', textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {allToday.map((doc) => {
                    const warn = doc.totalRencana > 0 && doc.pencapaianPct < 90;
                    return (
                      <tr key={doc.id} style={{ borderBottom: '1px solid #e2e8f0', background: warn ? '#fff1f2' : 'white' }}>
                        <td style={{ padding: '8px 10px', fontWeight: 700 }}>{doc.user?.nama || '-'}</td>
                        <td style={{ padding: '8px', textAlign: 'center' }}>
                          <span style={{ padding: '2px 8px', borderRadius: 99, fontSize: '0.73rem', fontWeight: 700, background: doc.statusPagi === 'DISETUJUI' ? '#dcfce7' : '#fef3c7', color: doc.statusPagi === 'DISETUJUI' ? '#15803d' : '#92400e' }}>
                            {doc.statusPagi}
                          </span>
                        </td>
                        <td style={{ padding: '8px', textAlign: 'center', fontWeight: 700 }}>
                          {doc.totalTerlaksana} / {doc.totalRencana}
                        </td>
                        <td style={{ padding: '8px', textAlign: 'center', fontWeight: 800, color: warn ? '#dc2626' : '#15803d' }}>
                          {doc.pencapaianPct}% {warn && '⚠️ (<90%)'}
                        </td>
                        <td style={{ padding: '8px', textAlign: 'center' }}>
                          <span style={{ padding: '2px 8px', borderRadius: 99, fontSize: '0.73rem', fontWeight: 700, background: doc.statusSore === 'SUDAH_RICEK' ? '#dbeafe' : '#f1f5f9', color: doc.statusSore === 'SUDAH_RICEK' ? '#1d4ed8' : '#475569' }}>
                            {doc.statusSore}
                          </span>
                        </td>
                        <td style={{ padding: '8px', textAlign: 'center' }}>
                          {onSelectUserId && (
                            <button
                              type="button"
                              onClick={() => onSelectUserId(doc.userId)}
                              style={{ border: '1px solid #93c5fd', background: '#eff6ff', color: '#1d4ed8', borderRadius: 6, padding: '4px 10px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                            >
                              Buka & Ricek
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
