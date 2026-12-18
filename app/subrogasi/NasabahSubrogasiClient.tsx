'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  Users, PlusCircle, FileSpreadsheet, Upload, Download, Search,
  Edit3, Trash2, Eye, RefreshCw, CheckCircle2, AlertCircle, Wallet, FileCheck2, FileText
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import CurrencyInput from '@/components/CurrencyInput';
import EmptyState from '@/components/EmptyState';
import SubrogasiHeader from '@/components/subrogasi/SubrogasiHeader';
import { SUB_KANTOR_NAMES } from '@/lib/kantor';
import { KANTOR_KAS_OPTIONS, extractSubKantorCode } from '@/lib/subrogasi';

export type NasabahSubrogasiItem = {
  id: number;
  pinjamanPeriodeId?: number | null;
  norek: string;
  namaNasabah: string;
  alamat?: string | null;
  noTelepon?: string | null;
  subKantor?: string | null;
  kantorGroup?: string | null;
  namaAO?: string | null;
  noSpk?: string | null;
  bidangUsaha?: string | null;
  golKredit?: string | null;
  kodeRegister?: string | null;
  angsPerBulan?: number | null;
  lamaAngsuran?: number | null;
  tglJatuhTempo?: string | null;
  sukuBunga?: number | null;
  jenisAgunan?: string | null;
  instansi?: string | null;
  bendahara?: string | null;
  kolektibilitas?: string | null;
  perusahaanPenjamin: string;
  noSertifikatPenjaminan?: string | null;
  tglRealisasi?: string | null;
  tglKlaimSubrogasi?: string | null;
  plafon: number;
  bakiDebetKredit: number;
  nilaiKlaimSubrogasi: number;
  porsiBankPersen: number;
  porsiPenjaminPersen: number;
  kewajibanAsli: number;
  kewajibanSubro: number;
  status: string;
  keterangan?: string | null;
  createdByNama?: string | null;
  createdAt: string;

  pokokAsli: number;
  bungaAsli: number;
  dendaAsli: number;
  totalBayarAsli: number;
  sisaAsli: number;
  countAsli: number;

  pokokSubro: number;
  bungaSubro: number;
  dendaSubro: number;
  totalBayarSubro: number;
  sisaSubro: number;
  countSubro: number;
  totalSisaKewajiban: number;
};

type Props = {
  userNama: string;
  userRole: string;
  initialItems: NasabahSubrogasiItem[];
};

const PENJAMIN_OPTIONS = ['Jamkrida', 'Askrindo', 'Jamkrindo', 'Lainnya'];

const emptyForm = () => ({
  pinjamanPeriodeId: null as number | null,
  norek: '',
  namaNasabah: '',
  alamat: '',
  noTelepon: '',
  subKantor: '01',
  namaAO: '',
  noSpk: '',
  bidangUsaha: '',
  golKredit: '',
  kodeRegister: '',
  angsPerBulan: '',
  lamaAngsuran: '36',
  tglJatuhTempo: '',
  sukuBunga: '',
  jenisAgunan: '',
  instansi: '',
  bendahara: '',
  kolektibilitas: '5',
  perusahaanPenjamin: 'Jamkrida',
  noSertifikatPenjaminan: '',
  tglRealisasi: '',
  tglKlaimSubrogasi: new Date().toISOString().slice(0, 10),
  plafon: '',
  bakiDebetKredit: '',
  nilaiKlaimSubrogasi: '',
  porsiBankPersen: '30',
  porsiPenjaminPersen: '70',
  kewajibanAsli: '',
  kewajibanSubro: '',
  status: 'AKTIF',
  keterangan: '',
});

export default function NasabahSubrogasiClient({ userNama, userRole, initialItems }: Props) {
  const isReadOnly = userRole.toUpperCase() === 'SPI';
  const [items, setItems] = useState<NasabahSubrogasiItem[]>(initialItems);
  const [loading, setLoading] = useState(false);

  // Filters
  const [filterSearch, setFilterSearch] = useState('');
  const [filterKantor, setFilterKantor] = useState('ALL');
  const [filterPenjamin, setFilterPenjamin] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  // Form Modal (Create / Edit)
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [savingForm, setSavingForm] = useState(false);

  // CBS Search inside Form Modal
  const [cbsQuery, setCbsQuery] = useState('');
  const [cbsResults, setCbsResults] = useState<any[]>([]);
  const [searchingCbs, setSearchingCbs] = useState(false);

  // Import Excel Modal
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importRows, setImportRows] = useState<any[]>([]);
  const [importFileName, setImportFileName] = useState('');
  const [importMode, setImportMode] = useState<'SKIP_DUPLICATE' | 'UPSERT'>('SKIP_DUPLICATE');
  const [importing, setImporting] = useState(false);

  // Detail Modal
  const [detailItem, setDetailItem] = useState<NasabahSubrogasiItem | null>(null);
  const [detailAngsurans, setDetailAngsurans] = useState<any[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const refreshData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/subrogasi/nasabah');
      if (!res.ok) throw new Error('Gagal memuat daftar nasabah subrogasi.');
      const data = await res.json();
      if (data.items) setItems(data.items);
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyegarkan data.');
    } finally {
      setLoading(false);
    }
  };

  // Debounced CBS nominatif search
  useEffect(() => {
    if (!formModalOpen || editingId !== null || cbsQuery.trim().length < 2) {
      setCbsResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingCbs(true);
      try {
        const res = await fetch(`/api/subrogasi/nasabah-search?q=${encodeURIComponent(cbsQuery.trim())}`);
        const data = await res.json();
        setCbsResults(data.items || []);
      } catch (e) {
        console.error(e);
      } finally {
        setSearchingCbs(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [cbsQuery, formModalOpen, editingId]);

  const handleSelectCbsDebtor = (deb: any) => {
    const baki = Math.round(Number(deb.outstanding) || 0);
    const plafonVal = Math.round(Number(deb.plafon) || 0);
    const bankPct = Number(form.porsiBankPersen) || 30;
    const penjaminPct = Number(form.porsiPenjaminPersen) || 70;
    const estSubro = Math.round((baki * penjaminPct) / 100);
    const estAsli = Math.round((baki * bankPct) / 100);

    setForm((prev) => ({
      ...prev,
      pinjamanPeriodeId: deb.id,
      norek: deb.norek || '',
      namaNasabah: deb.namaNasabahExcel || '',
      alamat: deb.alamatExcel || '',
      noTelepon: deb.noTelepon || '',
      subKantor: extractSubKantorCode(deb.subKantor),
      namaAO: deb.namaAO || '',
      bidangUsaha: deb.sektorEkonomi || prev.bidangUsaha,
      angsPerBulan: deb.angsuranPerBulan ? String(Math.round(Number(deb.angsuranPerBulan))) : prev.angsPerBulan,
      lamaAngsuran: deb.jangkaBulan ? String(deb.jangkaBulan) : prev.lamaAngsuran,
      tglJatuhTempo: deb.tglJatuhTempo ? new Date(deb.tglJatuhTempo).toISOString().slice(0, 10) : prev.tglJatuhTempo,
      sukuBunga: deb.sukuBunga !== undefined && deb.sukuBunga !== null ? String(deb.sukuBunga) : prev.sukuBunga,
      jenisAgunan: deb.jenisJaminan || prev.jenisAgunan,
      kolektibilitas: deb.kdKolektibilitas || prev.kolektibilitas,
      tglRealisasi: deb.tglRealisasi ? new Date(deb.tglRealisasi).toISOString().slice(0, 10) : prev.tglRealisasi,
      plafon: plafonVal ? String(plafonVal) : '',
      bakiDebetKredit: baki ? String(baki) : '',
      nilaiKlaimSubrogasi: estSubro ? String(estSubro) : '',
      kewajibanSubro: estSubro ? String(estSubro) : '',
      kewajibanAsli: estAsli ? String(estAsli) : '',
    }));
    setCbsQuery('');
    setCbsResults([]);
    toast.success(`Data debitur ${deb.namaNasabahExcel} diisi dari Nominatif CBS.`);
  };

  const handleRecalcFromBaki = () => {
    const baki = Number(form.bakiDebetKredit) || 0;
    const bankPct = Number(form.porsiBankPersen) || 0;
    const penjaminPct = Number(form.porsiPenjaminPersen) || 0;
    if (baki <= 0) {
      toast.error('Isi Baki Debet Kredit terlebih dahulu untuk hitung otomatis.');
      return;
    }
    const subroVal = Math.round((baki * penjaminPct) / 100);
    const asliVal = Math.round((baki * bankPct) / 100);
    setForm((prev) => ({
      ...prev,
      nilaiKlaimSubrogasi: String(subroVal),
      kewajibanSubro: String(subroVal),
      kewajibanAsli: String(asliVal),
    }));
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm(emptyForm());
    setCbsQuery('');
    setCbsResults([]);
    setFormModalOpen(true);
  };

  const openEditModal = (item: NasabahSubrogasiItem) => {
    setEditingId(item.id);
    setForm({
      pinjamanPeriodeId: item.pinjamanPeriodeId || null,
      norek: item.norek,
      namaNasabah: item.namaNasabah,
      alamat: item.alamat || '',
      noTelepon: item.noTelepon || '',
      subKantor: item.subKantor || '01',
      namaAO: item.namaAO || '',
      noSpk: item.noSpk || '',
      bidangUsaha: item.bidangUsaha || '',
      golKredit: item.golKredit || '',
      kodeRegister: item.kodeRegister || '',
      angsPerBulan: item.angsPerBulan ? String(Math.round(item.angsPerBulan)) : '',
      lamaAngsuran: item.lamaAngsuran ? String(item.lamaAngsuran) : '36',
      tglJatuhTempo: item.tglJatuhTempo ? new Date(item.tglJatuhTempo).toISOString().slice(0, 10) : '',
      sukuBunga: item.sukuBunga !== undefined && item.sukuBunga !== null ? String(item.sukuBunga) : '',
      jenisAgunan: item.jenisAgunan || '',
      instansi: item.instansi || '',
      bendahara: item.bendahara || '',
      kolektibilitas: item.kolektibilitas || '5',
      perusahaanPenjamin: item.perusahaanPenjamin || 'Jamkrida',
      noSertifikatPenjaminan: item.noSertifikatPenjaminan || '',
      tglRealisasi: item.tglRealisasi ? new Date(item.tglRealisasi).toISOString().slice(0, 10) : '',
      tglKlaimSubrogasi: item.tglKlaimSubrogasi ? new Date(item.tglKlaimSubrogasi).toISOString().slice(0, 10) : '',
      plafon: item.plafon ? String(Math.round(item.plafon)) : '',
      bakiDebetKredit: item.bakiDebetKredit ? String(Math.round(item.bakiDebetKredit)) : '',
      nilaiKlaimSubrogasi: item.nilaiKlaimSubrogasi ? String(Math.round(item.nilaiKlaimSubrogasi)) : '',
      porsiBankPersen: String(item.porsiBankPersen ?? 30),
      porsiPenjaminPersen: String(item.porsiPenjaminPersen ?? 70),
      kewajibanAsli: item.kewajibanAsli ? String(Math.round(item.kewajibanAsli)) : '0',
      kewajibanSubro: item.kewajibanSubro ? String(Math.round(item.kewajibanSubro)) : '0',
      status: item.status || 'AKTIF',
      keterangan: item.keterangan || '',
    });
    setFormModalOpen(true);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.norek.trim() || !form.namaNasabah.trim()) {
      toast.error('Nomor Rekening dan Nama Nasabah wajib diisi.');
      return;
    }

    setSavingForm(true);
    try {
      const url = editingId ? `/api/subrogasi/nasabah/${editingId}` : '/api/subrogasi/nasabah';
      const method = editingId ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          plafon: Number(form.plafon) || 0,
          bakiDebetKredit: Number(form.bakiDebetKredit) || 0,
          nilaiKlaimSubrogasi: Number(form.nilaiKlaimSubrogasi) || 0,
          porsiBankPersen: Number(form.porsiBankPersen) || 0,
          porsiPenjaminPersen: Number(form.porsiPenjaminPersen) || 0,
          kewajibanAsli: Number(form.kewajibanAsli) || 0,
          kewajibanSubro: Number(form.kewajibanSubro) || Number(form.nilaiKlaimSubrogasi) || 0,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan data.');

      toast.success(editingId ? 'Data nasabah subrogasi diperbarui!' : 'Nasabah subrogasi berhasil ditambahkan!');
      setFormModalOpen(false);
      await refreshData();
    } catch (err: any) {
      toast.error(err.message || 'Terjadi kesalahan.');
    } finally {
      setSavingForm(false);
    }
  };

  const handleDelete = async (item: NasabahSubrogasiItem) => {
    if (isReadOnly) return;
    if (
      !window.confirm(
        `Hapus nasabah subrogasi ${item.namaNasabah} (${item.norek})? Semua riwayat angsuran nasabah ini juga akan terhapus.`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/subrogasi/nasabah/${item.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menghapus data.');
      toast.success(`Nasabah ${item.namaNasabah} dihapus.`);
      await refreshData();
    } catch (err: any) {
      toast.error(err.message || 'Gagal menghapus data.');
    }
  };

  const openDetailModal = async (item: NasabahSubrogasiItem) => {
    setDetailItem(item);
    setDetailAngsurans([]);
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/subrogasi/angsuran?nasabahId=${item.id}`);
      const data = await res.json();
      setDetailAngsurans(data.items || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingDetail(false);
    }
  };

  // Download Excel Template
  const handleDownloadTemplate = () => {
    const aoa = [
      [
        'No. Rekening',
        'Nama Nasabah',
        'Kode Kantor Kas',
        'Nama AO',
        'Penjamin',
        'No. Sertifikat',
        'Tgl Klaim (YYYY-MM-DD)',
        'Plafon',
        'Baki Debet Kredit',
        'Nilai Klaim Subrogasi',
        'Porsi Bank (%)',
        'Porsi Penjamin (%)',
        'Kewajiban Asli',
        'Kewajiban Subro',
        'Alamat',
        'No. Telepon',
        'Keterangan',
      ],
      [
        '0111011226',
        'CONTOH DEBITUR',
        '01',
        'BUDI',
        'Jamkrida',
        'JMK-2026-001',
        '2026-11-01',
        50000000,
        40000000,
        28000000,
        30,
        70,
        12000000,
        28000000,
        'Jl. Raya Tulungagung',
        '08123456789',
        'Klaim cair 70%',
      ],
    ];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template Nasabah Subrogasi');
    XLSX.writeFile(wb, 'Template_Import_Nasabah_Subrogasi.xlsx');
    toast.success('Template Excel berhasil diunduh!');
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = new Uint8Array(ev.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const jsonRows = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: '' });

        const mapped = jsonRows
          .map((r) => {
            const getCol = (keys: string[]) => {
              for (const k of Object.keys(r)) {
                const lower = k.toLowerCase().trim();
                if (keys.some((target) => lower.includes(target))) {
                  return r[k];
                }
              }
              return '';
            };

            const norek = String(getCol(['rekening', 'norek'])).trim();
            const namaNasabah = String(getCol(['nama nasabah', 'nama debitur', 'nama'])).trim();

            return {
              norek,
              namaNasabah,
              subKantor: String(getCol(['kode kantor', 'subkantor', 'kantor']) || '01').trim(),
              namaAO: String(getCol(['ao'])).trim(),
              perusahaanPenjamin: String(getCol(['penjamin']) || 'Jamkrida').trim(),
              noSertifikatPenjaminan: String(getCol(['sertifikat'])).trim(),
              tglKlaimSubrogasi: getCol(['tgl klaim', 'tanggal klaim']),
              plafon: Number(getCol(['plafon'])) || 0,
              bakiDebetKredit: Number(getCol(['baki debet', 'outstanding'])) || 0,
              nilaiKlaimSubrogasi: Number(getCol(['nilai klaim', 'klaim'])) || 0,
              porsiBankPersen: getCol(['porsi bank']) !== '' ? Number(getCol(['porsi bank'])) : 30,
              porsiPenjaminPersen: getCol(['porsi penjamin']) !== '' ? Number(getCol(['porsi penjamin'])) : 70,
              kewajibanAsli: Number(getCol(['kewajiban asli'])) || 0,
              kewajibanSubro: Number(getCol(['kewajiban subro'])) || 0,
              alamat: String(getCol(['alamat'])).trim(),
              noTelepon: String(getCol(['telepon', 'hp'])).trim(),
              keterangan: String(getCol(['keterangan'])).trim(),
            };
          })
          .filter((row) => row.norek && row.namaNasabah);

        setImportRows(mapped);
        if (mapped.length === 0) {
          toast.error('Tidak ditemukan baris valid (wajib memiliki kolom No. Rekening & Nama Nasabah).');
        }
      } catch (err) {
        toast.error('Gagal membaca file Excel. Pastikan format .xlsx/.xls valid.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleConfirmImport = async () => {
    if (importRows.length === 0) return;
    setImporting(true);
    try {
      const res = await fetch('/api/subrogasi/nasabah/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: importRows, mode: importMode }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal mengimpor data.');

      toast.success(
        `Import selesai: ${json.created} ditambahkan, ${json.updated} diperbarui, ${json.skipped} dilewati.`
      );
      setImportModalOpen(false);
      setImportRows([]);
      setImportFileName('');
      await refreshData();
    } catch (err: any) {
      toast.error(err.message || 'Gagal mengimpor.');
    } finally {
      setImporting(false);
    }
  };

  // Filtered items
  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      if (filterKantor !== 'ALL' && it.subKantor !== filterKantor) return false;
      if (filterStatus !== 'ALL' && it.status !== filterStatus) return false;
      if (filterPenjamin !== 'ALL' && !it.perusahaanPenjamin.toLowerCase().includes(filterPenjamin.toLowerCase())) {
        return false;
      }
      if (filterSearch.trim()) {
        const q = filterSearch.toLowerCase();
        const hit =
          it.namaNasabah.toLowerCase().includes(q) ||
          it.norek.toLowerCase().includes(q) ||
          (it.noSertifikatPenjaminan && it.noSertifikatPenjaminan.toLowerCase().includes(q)) ||
          (it.namaAO && it.namaAO.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [items, filterKantor, filterStatus, filterPenjamin, filterSearch]);

  // Summary metrics
  const stats = useMemo(() => {
    let aktif = 0;
    let lunas = 0;
    let totalKlaim = 0;
    let totalSisaAsli = 0;
    let totalSisaSubro = 0;
    let totalTerbayarAsli = 0;
    let totalTerbayarSubro = 0;

    for (const it of filteredItems) {
      if (it.status === 'LUNAS') lunas += 1;
      else aktif += 1;
      totalKlaim += Number(it.nilaiKlaimSubrogasi) || 0;
      totalSisaAsli += Number(it.sisaAsli) || 0;
      totalSisaSubro += Number(it.sisaSubro) || 0;
      totalTerbayarAsli += Number(it.totalBayarAsli) || 0;
      totalTerbayarSubro += Number(it.totalBayarSubro) || 0;
    }

    return {
      total: filteredItems.length,
      aktif,
      lunas,
      totalKlaim,
      totalSisaAsli,
      totalSisaSubro,
      totalTerbayarAsli,
      totalTerbayarSubro,
    };
  }, [filteredItems]);

  // Export Excel
  const handleExportExcel = () => {
    if (filteredItems.length === 0) {
      toast.error('Tidak ada data nasabah untuk diekspor.');
      return;
    }

    const aoa: any[][] = [
      ['DAFTAR NASABAH SUBROGASI KREDIT'],
      [`Waktu Unduh: ${new Date().toLocaleString('id-ID')}`],
      [],
      [
        'No',
        'No. Rekening',
        'Nama Nasabah',
        'Kantor Kas',
        'AO',
        'Penjamin',
        'No. Sertifikat Penjaminan',
        'Tgl Klaim Subrogasi',
        'Plafon (Rp)',
        'Baki Debet Kredit (Rp)',
        'Nilai Klaim Subrogasi (Rp)',
        'Porsi Bank (%)',
        'Porsi Penjamin (%)',
        'Kewajiban Asli (Rp)',
        'Pokok Terbayar Asli (Rp)',
        'Sisa Kewajiban Asli (Rp)',
        'Kewajiban Subro (Rp)',
        'Pokok Terbayar Subro (Rp)',
        'Sisa Kewajiban Subro (Rp)',
        'Status',
        'Keterangan',
      ],
    ];

    filteredItems.forEach((it, idx) => {
      aoa.push([
        idx + 1,
        it.norek,
        it.namaNasabah,
        it.subKantor ? SUB_KANTOR_NAMES[it.subKantor] || it.subKantor : '-',
        it.namaAO || '-',
        it.perusahaanPenjamin,
        it.noSertifikatPenjaminan || '-',
        it.tglKlaimSubrogasi ? new Date(it.tglKlaimSubrogasi).toLocaleDateString('id-ID') : '-',
        it.plafon,
        it.bakiDebetKredit,
        it.nilaiKlaimSubrogasi,
        it.porsiBankPersen,
        it.porsiPenjaminPersen,
        it.kewajibanAsli,
        it.pokokAsli,
        it.sisaAsli,
        it.kewajibanSubro,
        it.pokokSubro,
        it.sisaSubro,
        it.status,
        it.keterangan || '-',
      ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Daftar Nasabah Subrogasi');
    XLSX.writeFile(wb, `Daftar_Nasabah_Subrogasi_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success('File Excel berhasil diunduh!');
  };

  return (
    <div className="container" style={{ maxWidth: '1280px', paddingBottom: '60px' }}>
      <SubrogasiHeader userNama={userNama} userRole={userRole} />

      {/* KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 14,
          marginBottom: 22,
        }}
      >
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Total Nasabah Subrogasi</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{stats.total}</div>
          <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: 4 }}>
            Aktif: <strong style={{ color: '#2563eb' }}>{stats.aktif}</strong> | Lunas:{' '}
            <strong style={{ color: '#16a34a' }}>{stats.lunas}</strong>
          </div>
        </div>

        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Total Klaim Subrogasi</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f172a', marginTop: 6 }}>
            Rp {stats.totalKlaim.toLocaleString('id-ID')}
          </div>
        </div>

        <div className="card" style={{ padding: 16, borderLeft: '4px solid #2563eb' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Sisa Kewajiban Asli</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#2563eb', marginTop: 6 }}>
            Rp {stats.totalSisaAsli.toLocaleString('id-ID')}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: 4 }}>
            Terbayar: Rp {stats.totalTerbayarAsli.toLocaleString('id-ID')}
          </div>
        </div>

        <div className="card" style={{ padding: 16, borderLeft: '4px solid #059669' }}>
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Sisa Kewajiban Subro</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 800, color: '#059669', marginTop: 6 }}>
            Rp {stats.totalSisaSubro.toLocaleString('id-ID')}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: 4 }}>
            Terbayar: Rp {stats.totalTerbayarSubro.toLocaleString('id-ID')}
          </div>
        </div>
      </div>

      {/* Action & Filter Toolbar */}
      <div className="card" style={{ padding: 20, marginBottom: 20 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
              Daftar Nasabah Subrogasi
            </h2>
            <p style={{ margin: '2px 0 0 0', color: '#64748b', fontSize: '0.84rem' }}>
              Monitoring porsi kewajiban Angsuran Asli dan Angsuran Subro per nasabah
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {!isReadOnly && (
              <>
                <Link
                  href="/subrogasi/input-angsuran"
                  className="button"
                  style={{ background: '#7c3aed', display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', fontSize: '0.86rem' }}
                >
                  <PlusCircle size={16} />
                  Input Angsuran
                </Link>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="button"
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', fontSize: '0.86rem' }}
                >
                  <PlusCircle size={16} />
                  Tambah Nasabah
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setImportRows([]);
                    setImportFileName('');
                    setImportModalOpen(true);
                  }}
                  className="button secondary"
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', fontSize: '0.86rem' }}
                >
                  <Upload size={16} />
                  Import Excel
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleExportExcel}
              className="button"
              style={{ background: '#15803d', display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', fontSize: '0.86rem' }}
            >
              <FileSpreadsheet size={16} />
              Ekspor Excel
            </button>

            <button
              type="button"
              onClick={refreshData}
              disabled={loading}
              className="button secondary"
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 12px', fontSize: '0.86rem' }}
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
              Cari Nama / Rekening / Sertifikat / AO:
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
              Filter Penjamin:
            </label>
            <select className="inputField" value={filterPenjamin} onChange={(e) => setFilterPenjamin(e.target.value)}>
              <option value="ALL">Semua Penjamin</option>
              {PENJAMIN_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: 4 }}>
              Status Pelunasan:
            </label>
            <select className="inputField" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="ALL">Semua Status</option>
              <option value="AKTIF">Aktif</option>
              <option value="LUNAS">Lunas ✅</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 20 }}>
        {filteredItems.length === 0 ? (
          <EmptyState
            title="Belum Ada Data Nasabah Subrogasi"
            description="Tambahkan nasabah subrogasi dari Nominatif CBS, input manual, atau import melalui file Excel."
          />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                  <th style={{ padding: '12px 10px' }}>Nasabah &amp; Norek</th>
                  <th style={{ padding: '12px 10px' }}>Kantor &amp; AO</th>
                  <th style={{ padding: '12px 10px' }}>Penjamin &amp; Klaim</th>
                  <th style={{ padding: '12px 10px', textAlign: 'right' }}>Kewajiban &amp; Sisa Asli</th>
                  <th style={{ padding: '12px 10px', textAlign: 'right' }}>Kewajiban &amp; Sisa Subro</th>
                  <th style={{ padding: '12px 10px' }}>Status</th>
                  <th style={{ padding: '12px 10px', textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((it) => (
                  <tr key={it.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 10px' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.9rem' }}>{it.namaNasabah}</div>
                      <div style={{ color: '#2563eb', fontWeight: 600 }}>{it.norek}</div>
                      {it.noSertifikatPenjaminan && (
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Sert: {it.noSertifikatPenjaminan}</div>
                      )}
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <div style={{ fontWeight: 600 }}>
                        {it.subKantor ? SUB_KANTOR_NAMES[it.subKantor] || it.subKantor : '-'}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b' }}>AO: {it.namaAO || '-'}</div>
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{it.perusahaanPenjamin}</div>
                      <div style={{ fontSize: '0.75rem', color: '#475569' }}>
                        Klaim: <strong>Rp {it.nilaiKlaimSubrogasi.toLocaleString('id-ID')}</strong>
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
                        Porsi: {it.porsiBankPersen}% / {it.porsiPenjaminPersen}%
                      </div>
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        Kwj: Rp {it.kewajibanAsli.toLocaleString('id-ID')}
                      </div>
                      <div style={{ fontWeight: 800, color: it.sisaAsli <= 0 ? '#16a34a' : '#2563eb' }}>
                        Sisa: Rp {it.sisaAsli.toLocaleString('id-ID')}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                        ({it.countAsli}x angsuran)
                      </div>
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        Kwj: Rp {it.kewajibanSubro.toLocaleString('id-ID')}
                      </div>
                      <div style={{ fontWeight: 800, color: it.sisaSubro <= 0 ? '#16a34a' : '#059669' }}>
                        Sisa: Rp {it.sisaSubro.toLocaleString('id-ID')}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                        ({it.countSubro}x angsuran)
                      </div>
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <span
                        style={{
                          padding: '4px 10px',
                          borderRadius: 12,
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          background: it.status === 'LUNAS' ? '#dcfce7' : '#dbeafe',
                          color: it.status === 'LUNAS' ? '#15803d' : '#1e40af',
                          display: 'inline-block',
                        }}
                      >
                        {it.status === 'LUNAS' ? 'LUNAS ✅' : 'AKTIF'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: 5, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => openDetailModal(it)}
                          className="button secondary"
                          style={{ padding: '4px 9px', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          title="Lihat detail & histori"
                        >
                          <Eye size={13} />
                          Detail
                        </button>
                        <Link
                          href={`/subrogasi/kartu/${it.id}`}
                          className="button secondary"
                          style={{ padding: '4px 9px', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: 4, borderColor: '#cbd5e1', color: '#1e40af', fontWeight: 700 }}
                          title="Lihat Kartu Angsuran Asli & Subro"
                        >
                          <FileText size={13} />
                          Kartu
                        </Link>
                        {!isReadOnly && (
                          <>
                            <Link
                              href={`/subrogasi/angsuran-asli?nasabahId=${it.id}`}
                              className="button"
                              style={{ padding: '4px 8px', fontSize: '0.72rem', background: '#2563eb' }}
                              title="Catat Angsuran Asli"
                            >
                              + Asli
                            </Link>
                            <Link
                              href={`/subrogasi/angsuran-subro?nasabahId=${it.id}`}
                              className="button"
                              style={{ padding: '4px 8px', fontSize: '0.72rem', background: '#059669' }}
                              title="Catat Angsuran Subro"
                            >
                              + Subro
                            </Link>
                            <button
                              type="button"
                              onClick={() => openEditModal(it)}
                              className="button secondary"
                              style={{ padding: '4px 7px', fontSize: '0.74rem' }}
                              title="Edit nasabah"
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(it)}
                              className="button danger"
                              style={{ padding: '4px 7px', fontSize: '0.74rem' }}
                              title="Hapus nasabah"
                            >
                              <Trash2 size={13} />
                            </button>
                          </>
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

      {/* ========================================================================= */}
      {/* MODAL: TAMBAH / EDIT NASABAH SUBROGASI                                    */}
      {/* ========================================================================= */}
      {formModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: 16,
          }}
        >
          <div className="card" style={{ maxWidth: 780, width: '100%', maxHeight: '92vh', overflowY: 'auto', padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#0f172a' }}>
                {editingId ? 'Edit Data Nasabah Subrogasi' : 'Tambah Nasabah Subrogasi'}
              </h3>
              <button
                type="button"
                onClick={() => setFormModalOpen(false)}
                className="button secondary"
                style={{ padding: '5px 12px', fontSize: '0.8rem' }}
              >
                Tutup
              </button>
            </div>

            {/* CBS Nominatif Lookup (when creating) */}
            {!editingId && (
              <div
                style={{
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: 12,
                  padding: 14,
                  marginBottom: 18,
                  position: 'relative',
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.84rem', color: '#1e40af', marginBottom: 6 }}>
                  <Search size={15} />
                  Ambil Otomatis dari Nominatif CBS (Opsional — atau ketik manual di bawah)
                </label>
                <input
                  type="text"
                  className="inputField"
                  style={{ background: 'white' }}
                  placeholder="Ketik nama nasabah atau nomor rekening dari Nominatif CBS..."
                  value={cbsQuery}
                  onChange={(e) => setCbsQuery(e.target.value)}
                />
                {searchingCbs && <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 4 }}>Mencari data CBS...</div>}

                {cbsResults.length > 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      left: 14,
                      right: 14,
                      top: '100%',
                      background: 'white',
                      border: '1px solid #cbd5e1',
                      borderRadius: 10,
                      boxShadow: '0 12px 24px rgba(0,0,0,0.12)',
                      maxHeight: 240,
                      overflowY: 'auto',
                      zIndex: 60,
                    }}
                  >
                    {cbsResults.map((deb) => (
                      <div
                        key={deb.id}
                        onClick={() => handleSelectCbsDebtor(deb)}
                        style={{
                          padding: '10px 14px',
                          borderBottom: '1px solid #f1f5f9',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: '0.84rem',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'white')}
                      >
                        <div>
                          <div style={{ fontWeight: 700 }}>{deb.namaNasabahExcel}</div>
                          <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                            Norek: <strong style={{ color: '#2563eb' }}>{deb.norek}</strong> | OS: Rp {(Number(deb.outstanding) || 0).toLocaleString('id-ID')}
                          </div>
                        </div>
                        <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: 4, fontSize: '0.75rem', fontWeight: 600 }}>
                          {SUB_KANTOR_NAMES[extractSubKantorCode(deb.subKantor)] || deb.subKantor}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSaveForm}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                    No. Rekening Pinjaman <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    className="inputField"
                    value={form.norek}
                    onChange={(e) => setForm({ ...form, norek: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                    Nama Nasabah <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    className="inputField"
                    value={form.namaNasabah}
                    onChange={(e) => setForm({ ...form, namaNasabah: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                    Kantor Kas
                  </label>
                  <select
                    className="inputField"
                    value={form.subKantor}
                    onChange={(e) => setForm({ ...form, subKantor: e.target.value })}
                  >
                    {KANTOR_KAS_OPTIONS.map((k) => (
                      <option key={k.code} value={k.code}>
                        {k.code} - {k.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                    Perusahaan Penjamin
                  </label>
                  <input
                    type="text"
                    list="penjamin-suggestions"
                    className="inputField"
                    value={form.perusahaanPenjamin}
                    onChange={(e) => setForm({ ...form, perusahaanPenjamin: e.target.value })}
                  />
                  <datalist id="penjamin-suggestions">
                    {PENJAMIN_OPTIONS.map((p) => (
                      <option key={p} value={p} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                    No. Sertifikat Penjaminan
                  </label>
                  <input
                    type="text"
                    className="inputField"
                    value={form.noSertifikatPenjaminan}
                    onChange={(e) => setForm({ ...form, noSertifikatPenjaminan: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                    Tanggal Klaim Subrogasi
                  </label>
                  <input
                    type="date"
                    className="inputField"
                    value={form.tglKlaimSubrogasi}
                    onChange={(e) => setForm({ ...form, tglKlaimSubrogasi: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                    Nama AO
                  </label>
                  <input
                    type="text"
                    className="inputField"
                    value={form.namaAO}
                    onChange={(e) => setForm({ ...form, namaAO: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                    Plafon Kredit (Rp)
                  </label>
                  <CurrencyInput value={form.plafon} onChange={(v) => setForm({ ...form, plafon: v })} placeholder="Rp 0" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                    Baki Debet Kredit (Rp)
                  </label>
                  <CurrencyInput value={form.bakiDebetKredit} onChange={(v) => setForm({ ...form, bakiDebetKredit: v })} placeholder="Rp 0" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                    Porsi Bank (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    className="inputField"
                    value={form.porsiBankPersen}
                    onChange={(e) => setForm({ ...form, porsiBankPersen: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                    Porsi Penjamin (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    className="inputField"
                    value={form.porsiPenjaminPersen}
                    onChange={(e) => setForm({ ...form, porsiPenjaminPersen: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
                <button
                  type="button"
                  onClick={handleRecalcFromBaki}
                  className="button secondary"
                  style={{ padding: '5px 12px', fontSize: '0.78rem' }}
                >
                  Hitung Kewajiban Asli &amp; Subro Otomatis dari Baki Debet
                </button>
              </div>

              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  borderRadius: 12,
                  padding: 14,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: 14,
                  marginBottom: 14,
                }}
              >
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                    Nilai Klaim Subrogasi (Rp)
                  </label>
                  <CurrencyInput
                    value={form.nilaiKlaimSubrogasi}
                    onChange={(v) => setForm({ ...form, nilaiKlaimSubrogasi: v })}
                    placeholder="Rp 0"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#2563eb', marginBottom: 4 }}>
                    Target Kewajiban Angsuran Asli (Rp)
                  </label>
                  <CurrencyInput
                    value={form.kewajibanAsli}
                    onChange={(v) => setForm({ ...form, kewajibanAsli: v })}
                    placeholder="Rp 0"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#059669', marginBottom: 4 }}>
                    Target Kewajiban Angsuran Subro (Rp)
                  </label>
                  <CurrencyInput
                    value={form.kewajibanSubro}
                    onChange={(v) => setForm({ ...form, kewajibanSubro: v })}
                    placeholder="Rp 0"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 18 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                    No. Telepon / HP
                  </label>
                  <input
                    type="text"
                    className="inputField"
                    value={form.noTelepon}
                    onChange={(e) => setForm({ ...form, noTelepon: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                    Alamat
                  </label>
                  <input
                    type="text"
                    className="inputField"
                    value={form.alamat}
                    onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                    Keterangan
                  </label>
                  <input
                    type="text"
                    className="inputField"
                    value={form.keterangan}
                    onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                  />
                </div>
              </div>

              {/* Detail Tambahan untuk Kartu Angsuran */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 14, marginBottom: 18 }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: 10 }}>
                  Informasi Tambahan Kartu Angsuran (Check List Angsuran)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>No. SPK</label>
                    <input
                      type="text"
                      className="inputField"
                      style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                      value={form.noSpk}
                      onChange={(e) => setForm({ ...form, noSpk: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>Kode Register</label>
                    <input
                      type="text"
                      className="inputField"
                      style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                      value={form.kodeRegister}
                      onChange={(e) => setForm({ ...form, kodeRegister: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>Tgl Realisasi</label>
                    <input
                      type="date"
                      className="inputField"
                      style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                      value={form.tglRealisasi}
                      onChange={(e) => setForm({ ...form, tglRealisasi: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>Jatuh Tempo</label>
                    <input
                      type="date"
                      className="inputField"
                      style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                      value={form.tglJatuhTempo}
                      onChange={(e) => setForm({ ...form, tglJatuhTempo: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>Lama Angs. (Bulan)</label>
                    <input
                      type="number"
                      className="inputField"
                      style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                      value={form.lamaAngsuran}
                      onChange={(e) => setForm({ ...form, lamaAngsuran: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>Suku Bunga (%/Thn)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="inputField"
                      style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                      value={form.sukuBunga}
                      onChange={(e) => setForm({ ...form, sukuBunga: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>Angs. Per Bulan</label>
                    <CurrencyInput value={form.angsPerBulan} onChange={(v) => setForm({ ...form, angsPerBulan: v })} className="inputField" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>Kolektibilitas</label>
                    <input
                      type="text"
                      className="inputField"
                      style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                      value={form.kolektibilitas}
                      onChange={(e) => setForm({ ...form, kolektibilitas: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>Bidang Usaha</label>
                    <input
                      type="text"
                      className="inputField"
                      style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                      value={form.bidangUsaha}
                      onChange={(e) => setForm({ ...form, bidangUsaha: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>Gol. Kredit</label>
                    <input
                      type="text"
                      className="inputField"
                      style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                      value={form.golKredit}
                      onChange={(e) => setForm({ ...form, golKredit: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>Jenis Agunan</label>
                    <input
                      type="text"
                      className="inputField"
                      style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                      value={form.jenisAgunan}
                      onChange={(e) => setForm({ ...form, jenisAgunan: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>Instansi / Bendahara</label>
                    <input
                      type="text"
                      className="inputField"
                      style={{ padding: '7px 10px', fontSize: '0.82rem' }}
                      value={form.instansi}
                      onChange={(e) => setForm({ ...form, instansi: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setFormModalOpen(false)}
                  className="button secondary"
                  style={{ padding: '9px 18px', fontSize: '0.88rem' }}
                >
                  Batal
                </button>
                <button type="submit" disabled={savingForm} className="button" style={{ padding: '9px 24px', fontSize: '0.88rem' }}>
                  {savingForm ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Nasabah'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: IMPORT EXCEL NASABAH SUBROGASI                                     */}
      {/* ========================================================================= */}
      {importModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: 16,
          }}
        >
          <div className="card" style={{ maxWidth: 680, width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0f172a' }}>Import Excel Daftar Nasabah Subrogasi</h3>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="button secondary"
                style={{ padding: '5px 12px', fontSize: '0.8rem' }}
              >
                Tutup
              </button>
            </div>

            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: 10,
                padding: 14,
                marginBottom: 16,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div style={{ fontSize: '0.84rem', color: '#475569' }}>
                Unduh template Excel resmi agar kolom otomatis terbaca saat diimport.
              </div>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="button secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', fontSize: '0.82rem' }}
              >
                <Download size={15} />
                Unduh Template (.xlsx)
              </button>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>
                Pilih File Excel (.xlsx / .xls):
              </label>
              <input type="file" accept=".xlsx,.xls" className="inputField" onChange={handleImportFileChange} />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}>
                Penanganan Nomor Rekening Duplikat:
              </label>
              <select
                className="inputField"
                value={importMode}
                onChange={(e) => setImportMode(e.target.value as 'SKIP_DUPLICATE' | 'UPSERT')}
              >
                <option value="SKIP_DUPLICATE">Lewati jika No. Rekening sudah terdaftar</option>
                <option value="UPSERT">Perbarui data jika No. Rekening sudah terdaftar</option>
              </select>
            </div>

            {importRows.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#059669', marginBottom: 8 }}>
                  ✅ Siap mengimport {importRows.length} baris dari file {importFileName} (Preview 5 baris pertama):
                </div>
                <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                        <th style={{ padding: 8 }}>No. Rekening</th>
                        <th style={{ padding: 8 }}>Nama Nasabah</th>
                        <th style={{ padding: 8 }}>Kantor</th>
                        <th style={{ padding: 8 }}>Penjamin</th>
                        <th style={{ padding: 8, textAlign: 'right' }}>Kewajiban Asli</th>
                        <th style={{ padding: 8, textAlign: 'right' }}>Kewajiban Subro</th>
                      </tr>
                    </thead>
                    <tbody>
                      {importRows.slice(0, 5).map((r, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: 8 }}>{r.norek}</td>
                          <td style={{ padding: 8 }}>{r.namaNasabah}</td>
                          <td style={{ padding: 8 }}>{r.subKantor}</td>
                          <td style={{ padding: 8 }}>{r.perusahaanPenjamin}</td>
                          <td style={{ padding: 8, textAlign: 'right' }}>Rp {r.kewajibanAsli.toLocaleString('id-ID')}</td>
                          <td style={{ padding: 8, textAlign: 'right' }}>Rp {r.kewajibanSubro.toLocaleString('id-ID')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="button secondary"
                style={{ padding: '8px 16px', fontSize: '0.85rem' }}
              >
                Batal
              </button>
              <button
                type="button"
                disabled={importing || importRows.length === 0}
                onClick={handleConfirmImport}
                className="button"
                style={{ padding: '8px 20px', fontSize: '0.85rem' }}
              >
                {importing ? 'Mengimport...' : `Import ${importRows.length} Data`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: DETAIL NASABAH & HISTORI ANGSURAN                                  */}
      {/* ========================================================================= */}
      {detailItem && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: 16,
          }}
        >
          <div className="card" style={{ maxWidth: 760, width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.25rem', color: '#0f172a' }}>{detailItem.namaNasabah}</h3>
                <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: 4 }}>
                  No. Rekening: <strong style={{ color: '#2563eb' }}>{detailItem.norek}</strong> | Penjamin:{' '}
                  <strong>{detailItem.perusahaanPenjamin}</strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="button secondary"
                style={{ padding: '5px 12px', fontSize: '0.8rem' }}
              >
                Tutup
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                gap: 10,
                flexWrap: 'wrap',
                marginBottom: 16,
              }}
            >
              <Link
                href={`/subrogasi/kartu/${detailItem.id}?jenis=ASLI`}
                className="button"
                style={{ padding: '7px 14px', fontSize: '0.82rem', background: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <FileText size={14} />
                Buka Kartu Angsuran Asli
              </Link>
              <Link
                href={`/subrogasi/kartu/${detailItem.id}?jenis=SUBRO`}
                className="button"
                style={{ padding: '7px 14px', fontSize: '0.82rem', background: '#059669', display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <FileText size={14} />
                Buka Kartu Angsuran Subro
              </Link>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 12,
                marginBottom: 20,
              }}
            >
              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: 14 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#1e40af' }}>Porsi Angsuran Asli</div>
                <div style={{ fontSize: '0.82rem', marginTop: 6 }}>
                  Kewajiban: <strong>Rp {detailItem.kewajibanAsli.toLocaleString('id-ID')}</strong>
                </div>
                <div style={{ fontSize: '0.82rem' }}>
                  Terbayar Pokok: <strong>Rp {detailItem.pokokAsli.toLocaleString('id-ID')}</strong>
                </div>
                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#2563eb', marginTop: 4 }}>
                  Sisa: Rp {detailItem.sisaAsli.toLocaleString('id-ID')}
                </div>
              </div>

              <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 10, padding: 14 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#065f46' }}>Porsi Angsuran Subro</div>
                <div style={{ fontSize: '0.82rem', marginTop: 6 }}>
                  Kewajiban: <strong>Rp {detailItem.kewajibanSubro.toLocaleString('id-ID')}</strong>
                </div>
                <div style={{ fontSize: '0.82rem' }}>
                  Terbayar Pokok: <strong>Rp {detailItem.pokokSubro.toLocaleString('id-ID')}</strong>
                </div>
                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#059669', marginTop: 4 }}>
                  Sisa: Rp {detailItem.sisaSubro.toLocaleString('id-ID')}
                </div>
              </div>
            </div>

            <h4 style={{ margin: '0 0 10px 0', fontSize: '0.95rem', color: '#334155' }}>
              Histori Pembayaran (Angsuran Asli &amp; Subro):
            </h4>

            {loadingDetail ? (
              <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Memuat histori transaksi...</div>
            ) : detailAngsurans.length === 0 ? (
              <div style={{ fontSize: '0.85rem', color: '#94a3b8', padding: 16, background: '#f8fafc', borderRadius: 8 }}>
                Belum ada transaksi pembayaran yang tercatat untuk nasabah ini.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                      <th style={{ padding: 8 }}>Jenis</th>
                      <th style={{ padding: 8 }}>No. Transaksi</th>
                      <th style={{ padding: 8 }}>Tanggal</th>
                      <th style={{ padding: 8, textAlign: 'right' }}>Pokok</th>
                      <th style={{ padding: 8, textAlign: 'right' }}>Total Bayar</th>
                      <th style={{ padding: 8, textAlign: 'right' }}>Sisa Setelah</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailAngsurans.map((ang) => (
                      <tr key={ang.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: 8 }}>
                          <span
                            style={{
                              padding: '2px 7px',
                              borderRadius: 6,
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              background: ang.jenisAngsuran === 'ASLI' ? '#dbeafe' : '#d1fae5',
                              color: ang.jenisAngsuran === 'ASLI' ? '#1e40af' : '#065f46',
                            }}
                          >
                            {ang.jenisAngsuran === 'ASLI' ? 'ASLI' : 'SUBRO'}
                          </span>
                        </td>
                        <td style={{ padding: 8, fontWeight: 600 }}>{ang.nomorTransaksi}</td>
                        <td style={{ padding: 8 }}>{new Date(ang.tanggalBayar).toLocaleDateString('id-ID')}</td>
                        <td style={{ padding: 8, textAlign: 'right' }}>Rp {Number(ang.pokok).toLocaleString('id-ID')}</td>
                        <td style={{ padding: 8, textAlign: 'right', fontWeight: 700 }}>
                          Rp {Number(ang.totalBayar).toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: 8, textAlign: 'right' }}>
                          Rp {Number(ang.sisaKewajibanSetelah).toLocaleString('id-ID')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
