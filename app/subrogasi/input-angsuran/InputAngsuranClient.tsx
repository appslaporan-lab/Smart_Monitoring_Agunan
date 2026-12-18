'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  PlusCircle, Search, Wallet, FileCheck2, CheckCircle2, UploadCloud,
  RefreshCw, Eye, Trash2, FileText, SplitSquareHorizontal, AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import CurrencyInput from '@/components/CurrencyInput';
import EmptyState from '@/components/EmptyState';
import SubrogasiHeader from '@/components/subrogasi/SubrogasiHeader';
import { SUB_KANTOR_NAMES } from '@/lib/kantor';

type NasabahItem = {
  id: number;
  norek: string;
  namaNasabah: string;
  subKantor?: string | null;
  perusahaanPenjamin: string;
  porsiBankPersen: number;
  porsiPenjaminPersen: number;
  kewajibanAsli: number;
  kewajibanSubro: number;
  pokokAsli: number;
  sisaAsli: number;
  countAsli: number;
  pokokSubro: number;
  sisaSubro: number;
  countSubro: number;
  status: string;
};

type Props = {
  userNama: string;
  userRole: string;
  initialNasabahList: NasabahItem[];
  initialRecentPayments: any[];
  preselectedNasabahId?: number | null;
  initialMode?: 'ASLI' | 'SUBRO' | 'BOTH';
};

export default function InputAngsuranClient({
  userNama,
  userRole,
  initialNasabahList,
  initialRecentPayments,
  preselectedNasabahId,
  initialMode = 'ASLI',
}: Props) {
  const [nasabahList, setNasabahList] = useState<NasabahItem[]>(initialNasabahList);
  const [recentPayments, setRecentPayments] = useState<any[]>(initialRecentPayments);
  const [loading, setLoading] = useState(false);

  const [mode, setMode] = useState<'ASLI' | 'SUBRO' | 'BOTH'>(initialMode);
  const [searchText, setSearchText] = useState('');
  const [selectedNasabahId, setSelectedNasabahId] = useState<string>(
    preselectedNasabahId ? String(preselectedNasabahId) : ''
  );

  // Shared metadata
  const todayStr = new Date().toISOString().slice(0, 10);
  const [tanggalBayar, setTanggalBayar] = useState(todayStr);
  const [metodeBayar, setMetodeBayar] = useState('Tunai');
  const [kasKode, setKasKode] = useState('K');
  const [noReferensi, setNoReferensi] = useState('');
  const [fotoBuktiUrl, setFotoBuktiUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Split helper for BOTH mode
  const [totalSplitSetoran, setTotalSplitSetoran] = useState('');

  // Asli fields
  const [asliKe, setAsliKe] = useState('');
  const [asliPokok, setAsliPokok] = useState('');
  const [asliBunga, setAsliBunga] = useState('');
  const [asliDenda, setAsliDenda] = useState('');
  const [asliKet, setAsliKet] = useState('');

  // Subro fields
  const [subroKe, setSubroKe] = useState('');
  const [subroPokok, setSubroPokok] = useState('');
  const [subroBunga, setSubroBunga] = useState('');
  const [subroDenda, setSubroDenda] = useState('');
  const [subroKet, setSubroKet] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [zoomImage, setZoomImage] = useState<{ url: string; title: string } | null>(null);

  const selectedNasabah = useMemo(() => {
    return nasabahList.find((n) => String(n.id) === selectedNasabahId) || null;
  }, [nasabahList, selectedNasabahId]);

  useEffect(() => {
    if (selectedNasabah) {
      setAsliKe(String((selectedNasabah.countAsli || 0) + 1));
      setSubroKe(String((selectedNasabah.countSubro || 0) + 1));
    }
  }, [selectedNasabah]);

  const filteredOptions = useMemo(() => {
    if (!searchText.trim()) return nasabahList;
    const q = searchText.toLowerCase();
    return nasabahList.filter(
      (n) =>
        n.namaNasabah.toLowerCase().includes(q) ||
        n.norek.toLowerCase().includes(q) ||
        n.perusahaanPenjamin.toLowerCase().includes(q)
    );
  }, [nasabahList, searchText]);

  const refreshData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/subrogasi/angsuran');
      if (!res.ok) throw new Error('Gagal memuat data.');
      const data = await res.json();
      if (data.nasabahList) setNasabahList(data.nasabahList);
      if (data.items) setRecentPayments(data.items.slice(0, 50));
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyegarkan data.');
    } finally {
      setLoading(false);
    }
  };

  const handleMetodeChange = (val: string) => {
    setMetodeBayar(val);
    if (val === 'Transfer') setKasKode('T');
    else if (val === 'Setoran Penjamin') setKasKode('R');
    else if (val === 'Auto-Debet') setKasKode('A');
    else setKasKode('K');
  };

  const handleAutoSplit = () => {
    const total = Number(totalSplitSetoran) || 0;
    if (total <= 0) {
      toast.error('Masukkan nominal Total Setoran terlebih dahulu.');
      return;
    }
    const bankPct = selectedNasabah ? Number(selectedNasabah.porsiBankPersen) || 30 : 30;
    const porsiAsliVal = Math.round((total * bankPct) / 100);
    const porsiSubroVal = Math.max(0, total - porsiAsliVal);
    setAsliPokok(String(porsiAsliVal));
    setSubroPokok(String(porsiSubroVal));
    toast.success(`Dibagi otomatis: ${bankPct}% Asli (Rp ${porsiAsliVal.toLocaleString('id-ID')}) & Subro (Rp ${porsiSubroVal.toLocaleString('id-ID')})`);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('File harus berupa gambar (JPG/PNG).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        const maxDim = 1200;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          setFotoBuktiUrl(canvas.toDataURL('image/jpeg', 0.8));
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const totalAsli = (Number(asliPokok) || 0) + (Number(asliBunga) || 0) + (Number(asliDenda) || 0);
  const totalSubro = (Number(subroPokok) || 0) + (Number(subroBunga) || 0) + (Number(subroDenda) || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNasabahId) {
      toast.error('Pilih nasabah subrogasi terlebih dahulu.');
      return;
    }

    if (mode === 'ASLI' && totalAsli <= 0) {
      toast.error('Masukkan nominal pembayaran Angsuran Asli.');
      return;
    }
    if (mode === 'SUBRO' && totalSubro <= 0) {
      toast.error('Masukkan nominal pembayaran Angsuran Subro.');
      return;
    }
    if (mode === 'BOTH' && totalAsli <= 0 && totalSubro <= 0) {
      toast.error('Masukkan minimal salah satu nominal (Angsuran Asli atau Angsuran Subro).');
      return;
    }

    setSubmitting(true);
    try {
      let payload: any;
      if (mode === 'BOTH') {
        payload = {
          mode: 'BOTH',
          nasabahSubrogasiId: Number(selectedNasabahId),
          tanggalBayar,
          metodeBayar,
          kasKode,
          noReferensi,
          fotoBuktiUrl,
          asli: {
            angsuranKe: asliKe ? Number(asliKe) : undefined,
            pokok: Number(asliPokok) || 0,
            bunga: Number(asliBunga) || 0,
            denda: Number(asliDenda) || 0,
            keterangan: asliKet,
          },
          subro: {
            angsuranKe: subroKe ? Number(subroKe) : undefined,
            pokok: Number(subroPokok) || 0,
            bunga: Number(subroBunga) || 0,
            denda: Number(subroDenda) || 0,
            keterangan: subroKet,
          },
        };
      } else if (mode === 'ASLI') {
        payload = {
          nasabahSubrogasiId: Number(selectedNasabahId),
          jenisAngsuran: 'ASLI',
          angsuranKe: asliKe ? Number(asliKe) : undefined,
          tanggalBayar,
          pokok: Number(asliPokok) || 0,
          bunga: Number(asliBunga) || 0,
          denda: Number(asliDenda) || 0,
          metodeBayar,
          kasKode,
          noReferensi,
          keterangan: asliKet,
          fotoBuktiUrl,
        };
      } else {
        payload = {
          nasabahSubrogasiId: Number(selectedNasabahId),
          jenisAngsuran: 'SUBRO',
          angsuranKe: subroKe ? Number(subroKe) : undefined,
          tanggalBayar,
          pokok: Number(subroPokok) || 0,
          bunga: Number(subroBunga) || 0,
          denda: Number(subroDenda) || 0,
          metodeBayar,
          kasKode,
          noReferensi,
          keterangan: subroKet,
          fotoBuktiUrl,
        };
      }

      const res = await fetch('/api/subrogasi/angsuran', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan angsuran.');

      toast.success('Pembayaran angsuran berhasil dicatat!');
      setTotalSplitSetoran('');
      setAsliPokok('');
      setAsliBunga('');
      setAsliDenda('');
      setAsliKet('');
      setSubroPokok('');
      setSubroBunga('');
      setSubroDenda('');
      setSubroKet('');
      setNoReferensi('');
      setFotoBuktiUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await refreshData();
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan angsuran.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: any) => {
    if (!window.confirm(`Hapus transaksi ${item.nomorTransaksi} milik ${item.nasabahSubrogasi?.namaNasabah}?`)) return;
    try {
      const res = await fetch(`/api/subrogasi/angsuran/${item.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menghapus transaksi.');
      toast.success(`Transaksi ${item.nomorTransaksi} dihapus.`);
      await refreshData();
    } catch (err: any) {
      toast.error(err.message || 'Gagal menghapus transaksi.');
    }
  };

  return (
    <div className="container" style={{ maxWidth: '1280px', paddingBottom: '60px' }}>
      <SubrogasiHeader userNama={userNama} userRole={userRole} />

      <div className="card" style={{ padding: 24, marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ background: '#2563eb', color: 'white', padding: 9, borderRadius: 10, display: 'flex' }}>
              <PlusCircle size={20} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#0f172a' }}>
                Input Angsuran (Angsuran Asli &amp; Angsuran Subro)
              </h2>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.84rem', color: '#64748b' }}>
                Catat angsuran porsi Asli, porsi Subro, atau keduanya sekaligus dalam satu transaksi
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            {selectedNasabah && (
              <Link
                href={`/subrogasi/kartu/${selectedNasabah.id}?jenis=${mode === 'SUBRO' ? 'SUBRO' : 'ASLI'}`}
                className="button secondary"
                style={{ padding: '7px 14px', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6, color: '#1e40af', fontWeight: 700 }}
              >
                <FileText size={14} />
                Lihat Kartu Angsuran
              </Link>
            )}
            <button
              type="button"
              onClick={refreshData}
              disabled={loading}
              className="button secondary"
              style={{ padding: '7px 12px', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <RefreshCw size={14} />
              Segarkan
            </button>
          </div>
        </div>

        {/* Mode Tabs */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
          <button
            type="button"
            onClick={() => setMode('ASLI')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 18px',
              borderRadius: 10,
              border: mode === 'ASLI' ? '2px solid #2563eb' : '1px solid #cbd5e1',
              background: mode === 'ASLI' ? '#2563eb' : 'white',
              color: mode === 'ASLI' ? 'white' : '#334155',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
            }}
          >
            <Wallet size={16} />
            Input Angsuran Asli
          </button>

          <button
            type="button"
            onClick={() => setMode('SUBRO')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 18px',
              borderRadius: 10,
              border: mode === 'SUBRO' ? '2px solid #059669' : '1px solid #cbd5e1',
              background: mode === 'SUBRO' ? '#059669' : 'white',
              color: mode === 'SUBRO' ? 'white' : '#334155',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
            }}
          >
            <FileCheck2 size={16} />
            Input Angsuran Subro
          </button>

          <button
            type="button"
            onClick={() => setMode('BOTH')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 18px',
              borderRadius: 10,
              border: mode === 'BOTH' ? '2px solid #7c3aed' : '1px solid #cbd5e1',
              background: mode === 'BOTH' ? '#7c3aed' : 'white',
              color: mode === 'BOTH' ? 'white' : '#334155',
              fontWeight: 700,
              fontSize: '0.88rem',
              cursor: 'pointer',
            }}
          >
            <SplitSquareHorizontal size={16} />
            Input Keduanya (Asli + Subro)
          </button>
        </div>

        {nasabahList.length === 0 ? (
          <div
            style={{
              background: '#fffbeb',
              border: '1px solid #fde68a',
              borderRadius: 10,
              padding: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: '0.88rem',
              color: '#92400e',
            }}
          >
            <AlertCircle size={18} />
            Belum ada nasabah terdaftar di Daftar Nasabah Subrogasi. Tambahkan nasabah terlebih dahulu di sub-menu Daftar Nasabah Subrogasi.
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* Step 1: Select Debtor */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 16 }}>
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.84rem', marginBottom: 6 }}>
                  Cari Cepat Nasabah Subrogasi:
                </label>
                <div style={{ position: 'relative' }}>
                  <Search size={16} style={{ position: 'absolute', left: 12, top: 14, color: '#94a3b8' }} />
                  <input
                    type="text"
                    className="inputField"
                    style={{ paddingLeft: 38 }}
                    placeholder="Ketik nama / no. rekening / penjamin..."
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.84rem', marginBottom: 6 }}>
                  Pilih Nasabah Subrogasi <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  className="inputField"
                  value={selectedNasabahId}
                  onChange={(e) => setSelectedNasabahId(e.target.value)}
                  required
                >
                  <option value="">-- Pilih Nasabah ({filteredOptions.length} tersedia) --</option>
                  {filteredOptions.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.namaNasabah} ({n.norek}) — Asli: Rp {n.sisaAsli.toLocaleString('id-ID')} | Subro: Rp {n.sisaSubro.toLocaleString('id-ID')}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Selected Nasabah Dual Balances */}
            {selectedNasabah && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: 14,
                  marginBottom: 18,
                }}
              >
                <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 12, padding: 14 }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#1e40af' }}>
                    Posisi Angsuran Asli (Porsi Bank {selectedNasabah.porsiBankPersen}%)
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: '0.84rem' }}>
                    <span>Kewajiban: <strong>Rp {selectedNasabah.kewajibanAsli.toLocaleString('id-ID')}</strong></span>
                    <span>Sisa: <strong style={{ color: '#dc2626' }}>Rp {selectedNasabah.sisaAsli.toLocaleString('id-ID')}</strong></span>
                  </div>
                </div>

                <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 12, padding: 14 }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#065f46' }}>
                    Posisi Angsuran Subro (Porsi {selectedNasabah.perusahaanPenjamin} {selectedNasabah.porsiPenjaminPersen}%)
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: '0.84rem' }}>
                    <span>Kewajiban: <strong>Rp {selectedNasabah.kewajibanSubro.toLocaleString('id-ID')}</strong></span>
                    <span>Sisa: <strong style={{ color: '#dc2626' }}>Rp {selectedNasabah.sisaSubro.toLocaleString('id-ID')}</strong></span>
                  </div>
                </div>
              </div>
            )}

            {/* Shared Metadata Row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 18 }}>
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.82rem', marginBottom: 5 }}>
                  Tanggal Bayar <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="date"
                  className="inputField"
                  value={tanggalBayar}
                  onChange={(e) => setTanggalBayar(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.82rem', marginBottom: 5 }}>
                  Metode Pembayaran
                </label>
                <select className="inputField" value={metodeBayar} onChange={(e) => handleMetodeChange(e.target.value)}>
                  <option value="Tunai">Tunai (Loket Teller)</option>
                  <option value="Transfer">Transfer Bank</option>
                  <option value="Auto-Debet">Auto-Debet Tabungan</option>
                  <option value="Setoran Penjamin">Setoran / Klaim Penjamin</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.82rem', marginBottom: 5 }}>
                  Kode Kas (Kartu)
                </label>
                <select className="inputField" value={kasKode} onChange={(e) => setKasKode(e.target.value)}>
                  <option value="K">K (Kas / Tunai)</option>
                  <option value="T">T (Transfer)</option>
                  <option value="R">R (Recovery / Subro)</option>
                  <option value="A">A (Auto-Debet)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.82rem', marginBottom: 5 }}>
                  No. Referensi / Validasi CBS
                </label>
                <input
                  type="text"
                  className="inputField"
                  placeholder="Contoh: CBS-2026-0012"
                  value={noReferensi}
                  onChange={(e) => setNoReferensi(e.target.value)}
                />
              </div>
            </div>

            {/* Auto Split Helper in BOTH mode */}
            {mode === 'BOTH' && (
              <div
                style={{
                  background: '#f5f3ff',
                  border: '1px solid #ddd6fe',
                  borderRadius: 12,
                  padding: 14,
                  marginBottom: 18,
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: '1 1 240px' }}>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#5b21b6', marginBottom: 4 }}>
                    Hitung Bagi Otomatis Total Setoran (Sesuai Porsi % Bank &amp; Penjamin):
                  </label>
                  <CurrencyInput value={totalSplitSetoran} onChange={setTotalSplitSetoran} placeholder="Masukkan total setoran nasabah..." />
                </div>
                <button
                  type="button"
                  onClick={handleAutoSplit}
                  className="button"
                  style={{ background: '#7c3aed', padding: '11px 18px', fontSize: '0.84rem' }}
                >
                  Bagi Otomatis ke Asli &amp; Subro
                </button>
              </div>
            )}

            {/* Payment Input Panels */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: mode === 'BOTH' ? 'repeat(auto-fit, minmax(340px, 1fr))' : '1fr',
                gap: 18,
                marginBottom: 18,
              }}
            >
              {(mode === 'ASLI' || mode === 'BOTH') && (
                <div style={{ background: '#eff6ff', border: '1.5px solid #bfdbfe', borderRadius: 14, padding: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e40af' }}>Detail Angsuran Asli</h3>
                    <span style={{ fontWeight: 800, color: '#2563eb', fontSize: '1rem' }}>
                      Total: Rp {totalAsli.toLocaleString('id-ID')}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginBottom: 10 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: 4 }}>Angsuran Ke</label>
                      <input
                        type="number"
                        className="inputField"
                        style={{ background: 'white' }}
                        value={asliKe}
                        onChange={(e) => setAsliKe(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: 4 }}>Pokok (Rp)</label>
                      <CurrencyInput value={asliPokok} onChange={setAsliPokok} placeholder="Rp 0" />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: 4 }}>Bunga (Rp)</label>
                      <CurrencyInput value={asliBunga} onChange={setAsliBunga} placeholder="Rp 0" />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: 4 }}>Denda (Rp)</label>
                      <CurrencyInput value={asliDenda} onChange={setAsliDenda} placeholder="Rp 0" />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: 4 }}>Keterangan Angsuran Asli</label>
                    <input
                      type="text"
                      className="inputField"
                      style={{ background: 'white' }}
                      placeholder="Catatan angsuran asli..."
                      value={asliKet}
                      onChange={(e) => setAsliKet(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {(mode === 'SUBRO' || mode === 'BOTH') && (
                <div style={{ background: '#ecfdf5', border: '1.5px solid #a7f3d0', borderRadius: 14, padding: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#065f46' }}>Detail Angsuran Subro</h3>
                    <span style={{ fontWeight: 800, color: '#059669', fontSize: '1rem' }}>
                      Total: Rp {totalSubro.toLocaleString('id-ID')}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginBottom: 10 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: 4 }}>Angsuran Ke</label>
                      <input
                        type="number"
                        className="inputField"
                        style={{ background: 'white' }}
                        value={subroKe}
                        onChange={(e) => setSubroKe(e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: 4 }}>Pokok (Rp)</label>
                      <CurrencyInput value={subroPokok} onChange={setSubroPokok} placeholder="Rp 0" />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: 4 }}>Bunga (Rp)</label>
                      <CurrencyInput value={subroBunga} onChange={setSubroBunga} placeholder="Rp 0" />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: 4 }}>Denda (Rp)</label>
                      <CurrencyInput value={subroDenda} onChange={setSubroDenda} placeholder="Rp 0" />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: 4 }}>Keterangan Angsuran Subro</label>
                    <input
                      type="text"
                      className="inputField"
                      style={{ background: 'white' }}
                      placeholder="Catatan angsuran subro..."
                      value={subroKet}
                      onChange={(e) => setSubroKet(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Bukti Photo Upload + Submit */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
              <div style={{ flex: '1 1 280px' }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  style={{ display: 'none' }}
                  id="inputAngsuranBukti"
                />
                {!fotoBuktiUrl ? (
                  <label
                    htmlFor="inputAngsuranBukti"
                    className="button secondary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '9px 16px', fontSize: '0.84rem' }}
                  >
                    <UploadCloud size={17} />
                    Upload Foto Bukti Bayar / Resi (Opsional)
                  </label>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img
                      src={fotoBuktiUrl}
                      alt="Bukti"
                      style={{ height: 46, width: 46, objectFit: 'cover', borderRadius: 6, border: '1px solid #cbd5e1', cursor: 'pointer' }}
                      onClick={() => setZoomImage({ url: fotoBuktiUrl, title: 'Preview Bukti Bayar' })}
                    />
                    <button
                      type="button"
                      className="button secondary"
                      style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                      onClick={() => {
                        setFotoBuktiUrl(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                    >
                      Hapus Bukti
                    </button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="button"
                style={{
                  background: mode === 'SUBRO' ? '#059669' : mode === 'BOTH' ? '#7c3aed' : '#2563eb',
                  padding: '12px 28px',
                  fontSize: '0.94rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <CheckCircle2 size={18} />
                {submitting
                  ? 'Menyimpan...'
                  : mode === 'BOTH'
                  ? 'Simpan Angsuran Asli & Subro'
                  : mode === 'SUBRO'
                  ? 'Simpan Angsuran Subro'
                  : 'Simpan Angsuran Asli'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Recent Payments Table (Both ASLI & SUBRO) */}
      <div className="card" style={{ padding: 20 }}>
        <h3 style={{ margin: '0 0 14px 0', fontSize: '1.1rem', color: '#0f172a' }}>
          Riwayat Input Angsuran Terbaru (Asli &amp; Subro)
        </h3>

        {recentPayments.length === 0 ? (
          <EmptyState title="Belum Ada Transaksi" description="Catatan angsuran yang Anda input akan muncul di sini." />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                  <th style={{ padding: 10 }}>Jenis</th>
                  <th style={{ padding: 10 }}>No. Transaksi &amp; Tgl</th>
                  <th style={{ padding: 10 }}>Nasabah &amp; Norek</th>
                  <th style={{ padding: 10, textAlign: 'right' }}>Pokok</th>
                  <th style={{ padding: 10, textAlign: 'right' }}>Bunga / Denda</th>
                  <th style={{ padding: 10, textAlign: 'right' }}>Total Bayar</th>
                  <th style={{ padding: 10, textAlign: 'right' }}>Sisa Kewajiban</th>
                  <th style={{ padding: 10, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {recentPayments.map((it) => (
                  <tr key={it.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: 10 }}>
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: 6,
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          background: it.jenisAngsuran === 'ASLI' ? '#dbeafe' : '#d1fae5',
                          color: it.jenisAngsuran === 'ASLI' ? '#1e40af' : '#065f46',
                        }}
                      >
                        {it.jenisAngsuran === 'ASLI' ? 'ASLI' : 'SUBRO'}
                      </span>
                    </td>
                    <td style={{ padding: 10 }}>
                      <div style={{ fontWeight: 700 }}>{it.nomorTransaksi}</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                        Ke-{it.angsuranKe || '-'} | {new Date(it.tanggalBayar).toLocaleDateString('id-ID')} ({it.kasKode || 'K'})
                      </div>
                    </td>
                    <td style={{ padding: 10 }}>
                      <div style={{ fontWeight: 600 }}>{it.nasabahSubrogasi?.namaNasabah}</div>
                      <div style={{ fontSize: '0.75rem', color: '#2563eb' }}>
                        {it.nasabahSubrogasi?.norek} |{' '}
                        {it.nasabahSubrogasi?.subKantor
                          ? SUB_KANTOR_NAMES[it.nasabahSubrogasi.subKantor] || it.nasabahSubrogasi.subKantor
                          : '-'}
                      </div>
                    </td>
                    <td style={{ padding: 10, textAlign: 'right', fontWeight: 600 }}>
                      Rp {Number(it.pokok).toLocaleString('id-ID')}
                    </td>
                    <td style={{ padding: 10, textAlign: 'right', color: '#475569' }}>
                      Rp {(Number(it.bunga) + Number(it.denda)).toLocaleString('id-ID')}
                    </td>
                    <td style={{ padding: 10, textAlign: 'right', fontWeight: 800, color: it.jenisAngsuran === 'ASLI' ? '#2563eb' : '#059669' }}>
                      Rp {Number(it.totalBayar).toLocaleString('id-ID')}
                    </td>
                    <td style={{ padding: 10, textAlign: 'right', fontWeight: 700 }}>
                      Rp {Number(it.sisaKewajibanSetelah).toLocaleString('id-ID')}
                    </td>
                    <td style={{ padding: 10, textAlign: 'center' }}>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: 5 }}>
                        <Link
                          href={`/subrogasi/kartu/${it.nasabahSubrogasiId}?jenis=${it.jenisAngsuran}`}
                          className="button secondary"
                          style={{ padding: '4px 8px', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700 }}
                        >
                          <FileText size={13} />
                          Kartu
                        </Link>
                        {it.fotoBuktiUrl && (
                          <button
                            type="button"
                            onClick={() => setZoomImage({ url: it.fotoBuktiUrl, title: `Bukti ${it.nomorTransaksi}` })}
                            className="button secondary"
                            style={{ padding: '4px 8px', fontSize: '0.74rem' }}
                          >
                            <Eye size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(it)}
                          className="button danger"
                          style={{ padding: '4px 8px', fontSize: '0.74rem' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {zoomImage && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.85)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 200,
            padding: 20,
          }}
          onClick={() => setZoomImage(null)}
        >
          <div style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ color: 'white', fontWeight: 700, marginBottom: 10 }}>{zoomImage.title}</div>
            <img src={zoomImage.url} alt="Bukti" style={{ maxWidth: '85vw', maxHeight: '75vh', borderRadius: 8 }} />
            <div>
              <button type="button" onClick={() => setZoomImage(null)} className="button secondary" style={{ marginTop: 14 }}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
