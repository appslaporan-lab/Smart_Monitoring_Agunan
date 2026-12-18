'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  Wallet, FileCheck2, Search, PlusCircle, FileSpreadsheet, Trash2,
  Eye, RefreshCw, UploadCloud, Calendar, AlertCircle, CheckCircle2, Filter, FileText
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import CurrencyInput from '@/components/CurrencyInput';
import EmptyState from '@/components/EmptyState';
import SubrogasiHeader from '@/components/subrogasi/SubrogasiHeader';
import { SUB_KANTOR_NAMES } from '@/lib/kantor';
import { KANTOR_KAS_OPTIONS } from '@/lib/subrogasi';

export type NasabahOption = {
  id: number;
  norek: string;
  namaNasabah: string;
  subKantor?: string | null;
  kantorGroup?: string | null;
  perusahaanPenjamin: string;
  kewajibanAsli: number;
  kewajibanSubro: number;
  pokokAsli: number;
  sisaAsli: number;
  pokokSubro: number;
  sisaSubro: number;
  status: string;
};

export type AngsuranItem = {
  id: number;
  nasabahSubrogasiId: number;
  jenisAngsuran: 'ASLI' | 'SUBRO';
  nomorTransaksi: string;
  tanggalBayar: string;
  pokok: number;
  bunga: number;
  denda: number;
  totalBayar: number;
  sisaKewajibanSetelah: number;
  metodeBayar?: string | null;
  noReferensi?: string | null;
  keterangan?: string | null;
  fotoBuktiUrl?: string | null;
  petugasNama?: string | null;
  createdAt: string;
  nasabahSubrogasi: {
    id: number;
    norek: string;
    namaNasabah: string;
    subKantor?: string | null;
    kantorGroup?: string | null;
    perusahaanPenjamin: string;
    kewajibanAsli: number;
    kewajibanSubro: number;
    status: string;
  };
};

type Props = {
  jenis: 'ASLI' | 'SUBRO';
  userNama: string;
  userRole: string;
  initialItems: AngsuranItem[];
  initialNasabahList: NasabahOption[];
  preselectedNasabahId?: number | null;
};

export default function AngsuranSubrogasiClient({
  jenis,
  userNama,
  userRole,
  initialItems,
  initialNasabahList,
  preselectedNasabahId,
}: Props) {
  const isReadOnly = userRole.toUpperCase() === 'SPI';
  const isAsli = jenis === 'ASLI';
  const accentColor = isAsli ? '#2563eb' : '#059669';
  const accentBg = isAsli ? '#eff6ff' : '#ecfdf5';
  const accentBorder = isAsli ? '#bfdbfe' : '#a7f3d0';
  const labelTitle = isAsli ? 'Angsuran Asli' : 'Angsuran Subro';
  const labelSubtitle = isAsli
    ? 'Pencatatan pembayaran angsuran porsi asli (kewajiban BPR) bagi nasabah subrogasi'
    : 'Pencatatan pembayaran angsuran porsi subrogasi (recovery klaim penjamin)';

  const [items, setItems] = useState<AngsuranItem[]>(initialItems);
  const [nasabahList, setNasabahList] = useState<NasabahOption[]>(initialNasabahList);
  const [loading, setLoading] = useState(false);

  // Form states
  const todayStr = new Date().toISOString().slice(0, 10);
  const [nasabahSearchText, setNasabahSearchText] = useState('');
  const [selectedNasabahId, setSelectedNasabahId] = useState<string>(
    preselectedNasabahId ? String(preselectedNasabahId) : ''
  );
  const [angsuranKe, setAngsuranKe] = useState('');
  const [tanggalBayar, setTanggalBayar] = useState(todayStr);
  const [pokok, setPokok] = useState('');
  const [bunga, setBunga] = useState('');
  const [denda, setDenda] = useState('');
  const [metodeBayar, setMetodeBayar] = useState(isAsli ? 'Tunai' : 'Setoran Penjamin');
  const [kasKode, setKasKode] = useState(isAsli ? 'K' : 'R');
  const [noReferensi, setNoReferensi] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [fotoBuktiUrl, setFotoBuktiUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filters
  const [filterSearch, setFilterSearch] = useState('');
  const [filterKantor, setFilterKantor] = useState('ALL');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  // Image Zoom Modal
  const [zoomImage, setZoomImage] = useState<{ url: string; title: string; subtitle?: string } | null>(null);

  useEffect(() => {
    if (preselectedNasabahId) {
      setSelectedNasabahId(String(preselectedNasabahId));
    }
  }, [preselectedNasabahId]);

  const refreshData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/subrogasi/angsuran?jenis=${jenis}`);
      if (!res.ok) throw new Error('Gagal memuat data angsuran.');
      const data = await res.json();
      if (data.items) setItems(data.items);
      if (data.nasabahList) setNasabahList(data.nasabahList);
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyegarkan data.');
    } finally {
      setLoading(false);
    }
  };

  // Filtered options for debtor select
  const filteredNasabahOptions = useMemo(() => {
    if (!nasabahSearchText.trim()) return nasabahList;
    const q = nasabahSearchText.toLowerCase();
    return nasabahList.filter(
      (n) =>
        n.namaNasabah.toLowerCase().includes(q) ||
        n.norek.toLowerCase().includes(q) ||
        n.perusahaanPenjamin.toLowerCase().includes(q)
    );
  }, [nasabahList, nasabahSearchText]);

  const selectedNasabah = useMemo(() => {
    return nasabahList.find((n) => String(n.id) === selectedNasabahId) || null;
  }, [nasabahList, selectedNasabahId]);

  const numPokok = Number(pokok) || 0;
  const numBunga = Number(bunga) || 0;
  const numDenda = Number(denda) || 0;
  const totalSetoran = numPokok + numBunga + numDenda;

  const currentKewajiban = selectedNasabah
    ? isAsli
      ? selectedNasabah.kewajibanAsli
      : selectedNasabah.kewajibanSubro
    : 0;
  const currentTerbayarPokok = selectedNasabah
    ? isAsli
      ? selectedNasabah.pokokAsli
      : selectedNasabah.pokokSubro
    : 0;
  const currentSisa = selectedNasabah
    ? isAsli
      ? selectedNasabah.sisaAsli
      : selectedNasabah.sisaSubro
    : 0;
  const estimasiSisaSetelah = Math.max(0, currentSisa - numPokok);

  // Compress photo bukti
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
        let width = img.width;
        let height = img.height;
        const maxDim = 1200;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          setFotoBuktiUrl(canvas.toDataURL('image/jpeg', 0.8));
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) {
      toast.error('Peran SPI hanya memiliki akses lihat (Read-Only).');
      return;
    }
    if (!selectedNasabahId) {
      toast.error('Pilih nasabah subrogasi terlebih dahulu.');
      return;
    }
    if (totalSetoran <= 0) {
      toast.error('Masukkan minimal salah satu nominal (Pokok, Bunga, atau Denda).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/subrogasi/angsuran', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nasabahSubrogasiId: Number(selectedNasabahId),
          jenisAngsuran: jenis,
          angsuranKe: angsuranKe ? Number(angsuranKe) : undefined,
          tanggalBayar,
          pokok: numPokok,
          bunga: numBunga,
          denda: numDenda,
          metodeBayar,
          kasKode,
          noReferensi,
          keterangan,
          fotoBuktiUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan angsuran.');

      toast.success(`${labelTitle} (${json.data.nomorTransaksi}) berhasil disimpan!`);
      setAngsuranKe('');
      setPokok('');
      setBunga('');
      setDenda('');
      setNoReferensi('');
      setKeterangan('');
      setFotoBuktiUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await refreshData();
    } catch (err: any) {
      toast.error(err.message || 'Terjadi kesalahan saat menyimpan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: AngsuranItem) => {
    if (isReadOnly) return;
    if (!window.confirm(`Hapus transaksi ${item.nomorTransaksi} milik ${item.nasabahSubrogasi.namaNasabah}?`)) {
      return;
    }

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

  // Filtered table items
  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      if (filterKantor !== 'ALL' && it.nasabahSubrogasi.subKantor !== filterKantor) return false;
      if (filterStartDate) {
        const d = new Date(it.tanggalBayar).toISOString().slice(0, 10);
        if (d < filterStartDate) return false;
      }
      if (filterEndDate) {
        const d = new Date(it.tanggalBayar).toISOString().slice(0, 10);
        if (d > filterEndDate) return false;
      }
      if (filterSearch.trim()) {
        const q = filterSearch.toLowerCase();
        const hit =
          it.nomorTransaksi.toLowerCase().includes(q) ||
          it.nasabahSubrogasi.namaNasabah.toLowerCase().includes(q) ||
          it.nasabahSubrogasi.norek.toLowerCase().includes(q) ||
          (it.noReferensi && it.noReferensi.toLowerCase().includes(q)) ||
          (it.keterangan && it.keterangan.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [items, filterKantor, filterStartDate, filterEndDate, filterSearch]);

  // Global & Filtered KPI summary
  const summaryStats = useMemo(() => {
    let totalKewajibanAll = 0;
    let totalSisaAll = 0;
    for (const n of nasabahList) {
      totalKewajibanAll += isAsli ? n.kewajibanAsli : n.kewajibanSubro;
      totalSisaAll += isAsli ? n.sisaAsli : n.sisaSubro;
    }

    let sumPokok = 0;
    let sumBungaDenda = 0;
    let sumTotal = 0;
    for (const it of filteredItems) {
      sumPokok += Number(it.pokok) || 0;
      sumBungaDenda += (Number(it.bunga) || 0) + (Number(it.denda) || 0);
      sumTotal += Number(it.totalBayar) || 0;
    }

    return {
      totalKewajibanAll,
      totalSisaAll,
      sumPokok,
      sumBungaDenda,
      sumTotal,
    };
  }, [nasabahList, filteredItems, isAsli]);

  // Export Excel
  const handleExportExcel = () => {
    if (filteredItems.length === 0) {
      toast.error('Tidak ada data transaksi untuk diekspor.');
      return;
    }

    const aoa: any[][] = [
      [`LAPORAN ${labelTitle.toUpperCase()} - MODUL SUBROGASI`],
      [`Waktu Unduh: ${new Date().toLocaleString('id-ID')}`],
      [],
      [
        'No',
        'No. Transaksi',
        'Tanggal Bayar',
        'No. Rekening',
        'Nama Nasabah',
        'Kantor Kas',
        'Penjamin',
        'Pokok (Rp)',
        'Bunga (Rp)',
        'Denda (Rp)',
        'Total Bayar (Rp)',
        'Sisa Kewajiban Setelah Bayar (Rp)',
        'Metode Bayar',
        'No. Referensi / Validasi CBS',
        'Petugas Pencatat',
        'Keterangan',
      ],
    ];

    filteredItems.forEach((it, idx) => {
      aoa.push([
        idx + 1,
        it.nomorTransaksi,
        new Date(it.tanggalBayar).toLocaleDateString('id-ID'),
        it.nasabahSubrogasi.norek,
        it.nasabahSubrogasi.namaNasabah,
        it.nasabahSubrogasi.subKantor ? SUB_KANTOR_NAMES[it.nasabahSubrogasi.subKantor] || it.nasabahSubrogasi.subKantor : '-',
        it.nasabahSubrogasi.perusahaanPenjamin,
        it.pokok,
        it.bunga,
        it.denda,
        it.totalBayar,
        it.sisaKewajibanSetelah,
        it.metodeBayar || '-',
        it.noReferensi || '-',
        it.petugasNama || '-',
        it.keterangan || '-',
      ]);
    });

    aoa.push([]);
    aoa.push([
      '',
      'TOTAL',
      '',
      '',
      `${filteredItems.length} Transaksi`,
      '',
      '',
      filteredItems.reduce((acc, x) => acc + (Number(x.pokok) || 0), 0),
      filteredItems.reduce((acc, x) => acc + (Number(x.bunga) || 0), 0),
      filteredItems.reduce((acc, x) => acc + (Number(x.denda) || 0), 0),
      filteredItems.reduce((acc, x) => acc + (Number(x.totalBayar) || 0), 0),
      '',
      '',
      '',
      '',
      '',
    ]);

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, isAsli ? 'Angsuran Asli' : 'Angsuran Subro');
    XLSX.writeFile(
      wb,
      `Laporan_${isAsli ? 'Angsuran_Asli' : 'Angsuran_Subro'}_Subrogasi_${new Date().toISOString().slice(0, 10)}.xlsx`
    );
    toast.success('File Excel berhasil diunduh!');
  };

  return (
    <div className="container" style={{ maxWidth: '1280px', paddingBottom: '60px' }}>
      <SubrogasiHeader userNama={userNama} userRole={userRole} />

      {/* Header Banner per Sub-Menu */}
      <div
        style={{
          background: accentBg,
          border: `1px solid ${accentBorder}`,
          borderRadius: 14,
          padding: '16px 20px',
          marginBottom: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ background: accentColor, color: 'white', padding: 10, borderRadius: 10, display: 'flex' }}>
            {isAsli ? <Wallet size={22} /> : <FileCheck2 size={22} />}
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#0f172a' }}>{labelTitle}</h2>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.85rem', color: '#475569' }}>{labelSubtitle}</p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {selectedNasabah && (
            <Link
              href={`/subrogasi/kartu/${selectedNasabah.id}?jenis=${jenis}`}
              className="button"
              style={{
                background: accentColor,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                fontSize: '0.84rem',
              }}
            >
              <FileText size={15} />
              Kartu Angsuran ({selectedNasabah.namaNasabah})
            </Link>
          )}
          <button
            type="button"
            onClick={refreshData}
            disabled={loading}
            className="button secondary"
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', fontSize: '0.85rem' }}
          >
            <RefreshCw size={15} />
            Segarkan
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 14,
          marginBottom: 22,
        }}
      >
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
            Total Kewajiban {isAsli ? 'Asli' : 'Subro'} (Seluruh Nasabah)
          </div>
          <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f172a', marginTop: 6 }}>
            Rp {summaryStats.totalKewajibanAll.toLocaleString('id-ID')}
          </div>
        </div>

        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
            Pokok Terbayar (Filter Aktif)
          </div>
          <div style={{ fontSize: '1.3rem', fontWeight: 800, color: accentColor, marginTop: 6 }}>
            Rp {summaryStats.sumPokok.toLocaleString('id-ID')}
          </div>
        </div>

        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
            Bunga + Denda (Filter Aktif)
          </div>
          <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#7c3aed', marginTop: 6 }}>
            Rp {summaryStats.sumBungaDenda.toLocaleString('id-ID')}
          </div>
        </div>

        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>
            Sisa Kewajiban {isAsli ? 'Asli' : 'Subro'} Saat Ini
          </div>
          <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#dc2626', marginTop: 6 }}>
            Rp {summaryStats.totalSisaAll.toLocaleString('id-ID')}
          </div>
        </div>
      </div>

      {/* Input Form (Hidden for SPI Read-Only) */}
      {!isReadOnly ? (
        <div className="card" style={{ padding: 24, marginBottom: 24, borderTop: `4px solid ${accentColor}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <PlusCircle size={20} color={accentColor} />
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
              Catat Pembayaran {labelTitle}
            </h3>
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
              Belum ada data pada Daftar Nasabah Subrogasi. Silakan tambahkan nasabah terlebih dahulu di menu Daftar Nasabah Subrogasi.
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {/* Nasabah Selector + Search */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 6, color: '#334155' }}>
                    Cari Cepat Nasabah Subrogasi:
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Search size={16} style={{ position: 'absolute', left: 12, top: 14, color: '#94a3b8' }} />
                    <input
                      type="text"
                      className="inputField"
                      style={{ paddingLeft: 38 }}
                      placeholder="Ketik nama / no. rekening / penjamin..."
                      value={nasabahSearchText}
                      onChange={(e) => setNasabahSearchText(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 6, color: '#334155' }}>
                    Pilih Nasabah Subrogasi <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <select
                    className="inputField"
                    value={selectedNasabahId}
                    onChange={(e) => setSelectedNasabahId(e.target.value)}
                    required
                  >
                    <option value="">-- Pilih Nasabah ({filteredNasabahOptions.length} tersedia) --</option>
                    {filteredNasabahOptions.map((n) => {
                      const sisa = isAsli ? n.sisaAsli : n.sisaSubro;
                      return (
                        <option key={n.id} value={n.id}>
                          {n.namaNasabah} ({n.norek}) — Sisa: Rp {sisa.toLocaleString('id-ID')}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {/* Selected Nasabah Live Summary Box */}
              {selectedNasabah && (
                <div
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: 12,
                    padding: 16,
                    marginBottom: 18,
                  }}
                >
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                      gap: 12,
                      fontSize: '0.84rem',
                    }}
                  >
                    <div>
                      <div style={{ color: '#64748b' }}>Nasabah &amp; Kantor:</div>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{selectedNasabah.namaNasabah}</div>
                      <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                        {selectedNasabah.norek} | {selectedNasabah.subKantor ? SUB_KANTOR_NAMES[selectedNasabah.subKantor] || selectedNasabah.subKantor : '-'} ({selectedNasabah.perusahaanPenjamin})
                      </div>
                    </div>

                    <div>
                      <div style={{ color: '#64748b' }}>Kewajiban {isAsli ? 'Asli' : 'Subro'} Awal:</div>
                      <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#0f172a' }}>
                        Rp {currentKewajiban.toLocaleString('id-ID')}
                      </div>
                    </div>

                    <div>
                      <div style={{ color: '#64748b' }}>Pokok Sudah Terbayar:</div>
                      <div style={{ fontWeight: 700, fontSize: '0.98rem', color: accentColor }}>
                        Rp {currentTerbayarPokok.toLocaleString('id-ID')}
                      </div>
                    </div>

                    <div>
                      <div style={{ color: '#64748b' }}>Sisa Kewajiban Saat Ini:</div>
                      <div style={{ fontWeight: 800, fontSize: '1rem', color: '#dc2626' }}>
                        Rp {currentSisa.toLocaleString('id-ID')}
                      </div>
                    </div>

                    <div>
                      <div style={{ color: '#64748b' }}>Estimasi Sisa Setelah Input:</div>
                      <div style={{ fontWeight: 800, fontSize: '1rem', color: '#16a34a' }}>
                        Rp {estimasiSisaSetelah.toLocaleString('id-ID')}
                      </div>
                    </div>
                  </div>
                  <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px dashed #cbd5e1', display: 'flex', justifyContent: 'flex-end' }}>
                    <Link
                      href={`/subrogasi/kartu/${selectedNasabah.id}?jenis=${jenis}`}
                      className="button secondary"
                      style={{ padding: '6px 14px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 6, color: accentColor, fontWeight: 700 }}
                    >
                      <FileText size={14} />
                      Lihat / Cetak Check List Kartu {isAsli ? 'Angsuran Asli' : 'Angsuran Subro'}
                    </Link>
                  </div>
                </div>
              )}

              {/* Row 2: Angsuran Ke, Tanggal, Metode, Kode Kas, No Referensi */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, marginBottom: 16 }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 6, color: '#334155' }}>
                    Angsuran Ke
                  </label>
                  <input
                    type="number"
                    className="inputField"
                    placeholder="Otomatis / isi angka"
                    value={angsuranKe}
                    onChange={(e) => setAngsuranKe(e.target.value)}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 6, color: '#334155' }}>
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
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 6, color: '#334155' }}>
                    Metode Pembayaran
                  </label>
                  <select
                    className="inputField"
                    value={metodeBayar}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMetodeBayar(val);
                      if (val === 'Transfer') setKasKode('T');
                      else if (val === 'Setoran Penjamin') setKasKode('R');
                      else if (val === 'Auto-Debet') setKasKode('A');
                      else setKasKode('K');
                    }}
                  >
                    <option value="Tunai">Tunai (Loket Teller)</option>
                    <option value="Transfer">Transfer Bank</option>
                    <option value="Auto-Debet">Auto-Debet Tabungan</option>
                    <option value="Setoran Penjamin">Setoran / Klaim Penjamin</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 6, color: '#334155' }}>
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
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 6, color: '#334155' }}>
                    No. Referensi / Validasi CBS
                  </label>
                  <input
                    type="text"
                    className="inputField"
                    placeholder="Contoh: CBS-2026-0012 / No. Slip"
                    value={noReferensi}
                    onChange={(e) => setNoReferensi(e.target.value)}
                  />
                </div>
              </div>

              {/* Row 3: Pokok, Bunga, Denda, Total */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 6, color: '#334155' }}>
                    Nominal Pokok (Rp)
                  </label>
                  <CurrencyInput value={pokok} onChange={setPokok} placeholder="Rp 0" />
                  <div style={{ fontSize: '0.73rem', color: '#64748b', marginTop: 4 }}>Mengurangi sisa kewajiban pokok</div>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 6, color: '#334155' }}>
                    Nominal Bunga (Rp)
                  </label>
                  <CurrencyInput value={bunga} onChange={setBunga} placeholder="Rp 0" />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 6, color: '#334155' }}>
                    Nominal Denda (Rp)
                  </label>
                  <CurrencyInput value={denda} onChange={setDenda} placeholder="Rp 0" />
                </div>

                <div
                  style={{
                    background: accentBg,
                    border: `1.5px solid ${accentBorder}`,
                    borderRadius: 12,
                    padding: '10px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                  }}
                >
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569' }}>Total Setoran (Otomatis):</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: accentColor }}>
                    Rp {totalSetoran.toLocaleString('id-ID')}
                  </div>
                </div>
              </div>

              {/* Row 4: Keterangan & Upload Bukti */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 20 }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 6, color: '#334155' }}>
                    Keterangan / Catatan
                  </label>
                  <textarea
                    rows={3}
                    className="inputField"
                    placeholder={`Catatan pembayaran ${labelTitle.toLowerCase()}...`}
                    value={keterangan}
                    onChange={(e) => setKeterangan(e.target.value)}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: 6, color: '#334155' }}>
                    Upload Foto Bukti Bayar / Resi (Opsional)
                  </label>
                  <div
                    style={{
                      border: '2px dashed #cbd5e1',
                      borderRadius: 12,
                      padding: 14,
                      textAlign: 'center',
                      background: '#ffffff',
                    }}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      style={{ display: 'none' }}
                      id={`buktiUpload-${jenis}`}
                    />
                    {!fotoBuktiUrl ? (
                      <label
                        htmlFor={`buktiUpload-${jenis}`}
                        style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8, color: accentColor, fontWeight: 600, fontSize: '0.85rem' }}
                      >
                        <UploadCloud size={20} />
                        Pilih Foto Bukti Bayar (JPG/PNG)
                      </label>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
                        <img
                          src={fotoBuktiUrl}
                          alt="Bukti Bayar"
                          style={{ height: 56, width: 56, objectFit: 'cover', borderRadius: 6, border: '1px solid #cbd5e1', cursor: 'pointer' }}
                          onClick={() => setZoomImage({ url: fotoBuktiUrl, title: `Preview Bukti ${labelTitle}` })}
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
                          Hapus Foto
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  disabled={submitting}
                  className="button"
                  style={{
                    background: accentColor,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '11px 24px',
                  }}
                >
                  <CheckCircle2 size={18} />
                  {submitting ? 'Menyimpan...' : `Simpan ${labelTitle}`}
                </button>
              </div>
            </form>
          )}
        </div>
      ) : (
        <div
          style={{
            background: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: 12,
            padding: 14,
            marginBottom: 20,
            fontSize: '0.85rem',
            color: '#92400e',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <strong>Akses SPI (Read-Only):</strong> Anda hanya dapat melihat riwayat, membuka Kartu Angsuran, dan mengekspor laporan {labelTitle}.
          </div>
          {nasabahList.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <select
                className="inputField"
                style={{ width: 'auto', minWidth: 220, padding: '6px 10px', fontSize: '0.82rem', background: 'white' }}
                value={selectedNasabahId}
                onChange={(e) => setSelectedNasabahId(e.target.value)}
              >
                <option value="">-- Pilih Nasabah untuk Kartu --</option>
                {nasabahList.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.namaNasabah} ({n.norek})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Filter & Riwayat Section */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>
              Riwayat Transaksi {labelTitle}
            </h3>
            <p style={{ margin: '2px 0 0 0', color: '#64748b', fontSize: '0.84rem' }}>
              Menampilkan <strong>{filteredItems.length}</strong> transaksi
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportExcel}
            className="button"
            style={{ background: '#15803d', display: 'flex', alignItems: 'center', gap: 8, padding: '9px 16px', fontSize: '0.86rem' }}
          >
            <FileSpreadsheet size={16} />
            Ekspor Excel (.xlsx)
          </button>
        </div>

        {/* Filter Bar */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 18 }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
              Cari Transaksi / Nasabah / Norek:
            </label>
            <input
              type="text"
              className="inputField"
              placeholder="Ketik pencarian..."
              value={filterSearch}
              onChange={(e) => setFilterSearch(e.target.value)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
              Filter Kantor Kas:
            </label>
            <select className="inputField" value={filterKantor} onChange={(e) => setFilterKantor(e.target.value)}>
              <option value="ALL">Semua Kantor (14 Kas)</option>
              {KANTOR_KAS_OPTIONS.map((k) => (
                <option key={k.code} value={k.code}>
                  {k.code} - {k.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
              Dari Tanggal:
            </label>
            <input
              type="date"
              className="inputField"
              value={filterStartDate}
              onChange={(e) => setFilterStartDate(e.target.value)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
              Sampai Tanggal:
            </label>
            <input
              type="date"
              className="inputField"
              value={filterEndDate}
              onChange={(e) => setFilterEndDate(e.target.value)}
            />
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <EmptyState
            title={`Belum Ada Transaksi ${labelTitle}`}
            description={`Belum ada catatan pembayaran ${labelTitle.toLowerCase()} yang sesuai dengan filter saat ini.`}
          />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                  <th style={{ padding: '12px 10px' }}>No. Transaksi &amp; Tgl</th>
                  <th style={{ padding: '12px 10px' }}>Nasabah &amp; Norek</th>
                  <th style={{ padding: '12px 10px' }}>Kantor / Penjamin</th>
                  <th style={{ padding: '12px 10px', textAlign: 'right' }}>Pokok</th>
                  <th style={{ padding: '12px 10px', textAlign: 'right' }}>Bunga / Denda</th>
                  <th style={{ padding: '12px 10px', textAlign: 'right' }}>Total Bayar</th>
                  <th style={{ padding: '12px 10px', textAlign: 'right' }}>Sisa Kewajiban</th>
                  <th style={{ padding: '12px 10px' }}>Metode / Ref / Petugas</th>
                  <th style={{ padding: '12px 10px', textAlign: 'center' }}>Bukti &amp; Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((it) => (
                  <tr key={it.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{it.nomorTransaksi}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        {new Date(it.tanggalBayar).toLocaleDateString('id-ID')}
                      </div>
                    </td>
                    <td style={{ padding: '10px' }}>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>{it.nasabahSubrogasi.namaNasabah}</div>
                      <div style={{ fontSize: '0.78rem', color: '#2563eb', fontWeight: 600 }}>{it.nasabahSubrogasi.norek}</div>
                    </td>
                    <td style={{ padding: '10px' }}>
                      <div>
                        {it.nasabahSubrogasi.subKantor
                          ? SUB_KANTOR_NAMES[it.nasabahSubrogasi.subKantor] || it.nasabahSubrogasi.subKantor
                          : '-'}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{it.nasabahSubrogasi.perusahaanPenjamin}</div>
                    </td>
                    <td style={{ padding: '10px', textAlign: 'right', fontWeight: 600 }}>
                      Rp {Number(it.pokok).toLocaleString('id-ID')}
                    </td>
                    <td style={{ padding: '10px', textAlign: 'right', color: '#475569' }}>
                      <div>B: Rp {Number(it.bunga).toLocaleString('id-ID')}</div>
                      <div style={{ fontSize: '0.74rem' }}>D: Rp {Number(it.denda).toLocaleString('id-ID')}</div>
                    </td>
                    <td style={{ padding: '10px', textAlign: 'right', fontWeight: 800, color: accentColor }}>
                      Rp {Number(it.totalBayar).toLocaleString('id-ID')}
                    </td>
                    <td style={{ padding: '10px', textAlign: 'right', fontWeight: 700, color: it.sisaKewajibanSetelah <= 0 ? '#16a34a' : '#dc2626' }}>
                      Rp {Number(it.sisaKewajibanSetelah).toLocaleString('id-ID')}
                    </td>
                    <td style={{ padding: '10px' }}>
                      <div style={{ fontWeight: 600 }}>{it.metodeBayar || '-'}</div>
                      {it.noReferensi && <div style={{ fontSize: '0.74rem', color: '#2563eb' }}>Ref: {it.noReferensi}</div>}
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Oleh: {it.petugasNama || '-'}</div>
                      {it.keterangan && (
                        <div style={{ fontSize: '0.72rem', color: '#64748b', fontStyle: 'italic' }}>&ldquo;{it.keterangan}&rdquo;</div>
                      )}
                    </td>
                    <td style={{ padding: '10px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
                        <Link
                          href={`/subrogasi/kartu/${it.nasabahSubrogasi.id}?jenis=${jenis}`}
                          className="button secondary"
                          style={{ padding: '4px 8px', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: 4, color: accentColor, fontWeight: 700 }}
                          title={`Buka Kartu ${labelTitle}`}
                        >
                          <FileText size={13} />
                          Kartu
                        </Link>
                        {it.fotoBuktiUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setZoomImage({
                                url: it.fotoBuktiUrl!,
                                title: `Bukti Bayar ${it.nomorTransaksi}`,
                                subtitle: `${it.nasabahSubrogasi.namaNasabah} (${it.nasabahSubrogasi.norek}) — Rp ${Number(it.totalBayar).toLocaleString('id-ID')}`,
                              })
                            }
                            className="button secondary"
                            style={{ padding: '4px 8px', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            title="Lihat foto bukti bayar"
                          >
                            <Eye size={13} />
                            Bukti
                          </button>
                        )}
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() => handleDelete(it)}
                            className="button danger"
                            style={{ padding: '4px 8px', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            title="Hapus transaksi"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Image Zoom Modal */}
      {zoomImage && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 200,
            padding: 20,
          }}
          onClick={() => setZoomImage(null)}
        >
          <div style={{ maxWidth: '90vw', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ color: 'white', marginBottom: 10 }}>
              <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{zoomImage.title}</div>
              {zoomImage.subtitle && <div style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>{zoomImage.subtitle}</div>}
            </div>
            <img
              src={zoomImage.url}
              alt="Bukti"
              style={{ maxWidth: '85vw', maxHeight: '75vh', objectFit: 'contain', borderRadius: 8 }}
            />
            <div>
              <button
                type="button"
                onClick={() => setZoomImage(null)}
                className="button secondary"
                style={{ marginTop: 14, padding: '8px 22px' }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
