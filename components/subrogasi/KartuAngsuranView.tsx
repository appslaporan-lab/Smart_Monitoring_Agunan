'use client';

import React, { useState, useMemo, useRef } from 'react';
import {
  Printer, Download, FileSpreadsheet, Calendar, PlusCircle, Upload,
  Edit3, Trash2, CheckCircle2, RefreshCw, AlertCircle, Wallet, FileCheck2
} from 'lucide-react';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import CurrencyInput from '@/components/CurrencyInput';
import {
  buildKartuAngsuranData,
  generateDefaultJadwal,
  type JadwalRowData,
  type PolaPokok,
} from '@/lib/kartuAngsuran';
import { downloadKartuAngsuranPdf } from '@/lib/kartuAngsuranPdf';

type Props = {
  nasabah: any;
  userNama: string;
  userRole: string;
  initialJenis?: 'ASLI' | 'SUBRO';
  onDataUpdated?: () => void | Promise<void>;
  allowSwitchJenis?: boolean;
};

const fmtNum = (val: number) => Math.round(Number(val) || 0).toLocaleString('en-US');

const fmtDateShort = (val: string | Date | null | undefined) => {
  if (!val) return '';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}-${mm}-${yy}`;
};

const fmtDateFull = (val: string | Date | null | undefined) => {
  if (!val) return '';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

export default function KartuAngsuranView({
  nasabah,
  userNama,
  userRole,
  initialJenis = 'ASLI',
  onDataUpdated,
  allowSwitchJenis = true,
}: Props) {
  const isReadOnly = userRole.toUpperCase() === 'SPI';
  const [jenis, setJenis] = useState<'ASLI' | 'SUBRO'>(initialJenis);
  const [exportingPdf, setExportingPdf] = useState(false);

  // Jadwal modal
  const [jadwalModalOpen, setJadwalModalOpen] = useState(false);
  const [genPola, setGenPola] = useState<PolaPokok>('BULANAN_FLAT');
  const [genNominal, setGenNominal] = useState('');
  const [genLama, setGenLama] = useState('12');
  const [genBunga, setGenBunga] = useState('0');
  const [genStartDate, setGenStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [draftJadwal, setDraftJadwal] = useState<JadwalRowData[]>([]);
  const [savingJadwal, setSavingJadwal] = useState(false);
  const jadwalFileRef = useRef<HTMLInputElement>(null);

  // Quick Payment Modal
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payTargetJenis, setPayTargetJenis] = useState<'ASLI' | 'SUBRO'>(initialJenis);
  const [payKe, setPayKe] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payPokok, setPayPokok] = useState('');
  const [payBunga, setPayBunga] = useState('');
  const [payDenda, setPayDenda] = useState('');
  const [payKas, setPayKas] = useState('K');
  const [payRef, setPayRef] = useState('');
  const [payKet, setPayKet] = useState('');
  const [savingPay, setSavingPay] = useState(false);

  // Import Payments Modal
  const [importPayModalOpen, setImportPayModalOpen] = useState(false);
  const [importPayRows, setImportPayRows] = useState<any[]>([]);
  const [importPayReplace, setImportPayReplace] = useState(false);
  const [importingPay, setImportingPay] = useState(false);

  const savedJadwals = useMemo(() => {
    const all = Array.isArray(nasabah?.jadwals) ? nasabah.jadwals : [];
    return all.filter((j: any) => j.jenisAngsuran === jenis).sort((a: any, b: any) => a.ke - b.ke);
  }, [nasabah, jenis]);

  const hasCustomJadwal = savedJadwals.length > 0;

  const kartuData = useMemo(() => {
    return buildKartuAngsuranData({
      nasabah,
      jenis,
      savedJadwals,
      payments: Array.isArray(nasabah?.angsurans) ? nasabah.angsurans : [],
    });
  }, [nasabah, jenis, savedJadwals]);

  const now = new Date();
  const printStamp = `${fmtDateFull(now)} ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

  const nominalPlafondCard =
    jenis === 'ASLI'
      ? Number(nasabah.plafon) || Number(nasabah.kewajibanAsli) || 0
      : Number(nasabah.kewajibanSubro) || Number(nasabah.nilaiKlaimSubrogasi) || 0;

  // PDF Export
  const handleDownloadPdf = async () => {
    setExportingPdf(true);
    try {
      await downloadKartuAngsuranPdf({
        nasabah,
        jenis,
        printedBy: userNama,
        pairedRows: kartuData.pairedRows,
        totals: kartuData.totals,
      });
      toast.success(`PDF Kartu Angsuran ${jenis === 'ASLI' ? 'Asli' : 'Subro'} berhasil diunduh!`);
    } catch (err: any) {
      toast.error(err.message || 'Gagal membuat PDF.');
    } finally {
      setExportingPdf(false);
    }
  };

  // Excel Export
  const handleExportExcel = () => {
    const aoa: any[][] = [
      ['PT BPR BANK TULUNGAGUNG (PERSERODA)'],
      [jenis === 'ASLI' ? 'Check List Angsuran (Angsuran Asli)' : 'Check List Angsuran (Angsuran Subrogasi)'],
      [`No. Rekening: ${nasabah.norek}`, `Nama Debitur: ${nasabah.namaNasabah}`, `Plafond/Kewajiban: ${nominalPlafondCard}`],
      [],
      [
        'Ke',
        'JTHTMP',
        'Jadwal Pokok',
        'Jadwal Bunga',
        'Jadwal Jumlah',
        'Jadwal Baki Debet',
        'Total Bunga',
        'Bayar Ke',
        'Tgl Bayar',
        'Bayar Pokok',
        'Bayar Bunga',
        'Bayar Jumlah',
        'Denda',
        'Baki Debet',
        'Kas',
      ],
    ];

    for (const row of kartuData.pairedRows) {
      aoa.push([
        row.jadwal ? row.jadwal.ke : '',
        row.jadwal?.jthtmp ? fmtDateFull(row.jadwal.jthtmp) : '',
        row.jadwal ? row.jadwal.pokok : '',
        row.jadwal ? row.jadwal.bunga : '',
        row.jadwal ? row.jadwal.jumlah : '',
        row.jadwal ? row.jadwal.bakiDebet : '',
        row.jadwal ? row.jadwal.totalBunga : '',
        row.bayar ? row.bayar.ke : '',
        row.bayar ? fmtDateFull(row.bayar.tglBayar) : '',
        row.bayar ? row.bayar.pokok : '',
        row.bayar ? row.bayar.bunga : '',
        row.bayar ? row.bayar.jumlah : '',
        row.bayar ? row.bayar.denda : '',
        row.bayar ? row.bayar.bakiDebet : '',
        row.bayar ? row.bayar.kas : '',
      ]);
    }

    aoa.push([
      'Total',
      '',
      kartuData.totals.jadwalPokok,
      kartuData.totals.jadwalBunga,
      kartuData.totals.jadwalJumlah,
      '',
      '',
      'Total',
      '',
      kartuData.totals.bayarPokok,
      kartuData.totals.bayarBunga,
      kartuData.totals.bayarJumlah,
      kartuData.totals.bayarDenda,
      '',
      '',
    ]);

    aoa.push([]);
    aoa.push([`Tunggakan Pokok: Rp. ${fmtNum(kartuData.totals.tunggakanPokok)}`]);
    aoa.push([`Tunggakan Bunga: Rp. ${fmtNum(kartuData.totals.tunggakanBunga)}`]);
    aoa.push([`Total Tunggakan: Rp. ${fmtNum(kartuData.totals.totalTunggakan)}`]);

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Kartu ${jenis}`);
    XLSX.writeFile(wb, `CheckList_Angsuran_${jenis}_${nasabah.norek}.xlsx`);
    toast.success('Excel Check List Angsuran berhasil diunduh!');
  };

  // Open Jadwal Manager
  const openJadwalModal = () => {
    setGenNominal(String(Math.round(nominalPlafondCard)));
    setGenLama(String(nasabah.lamaAngsuran || 12));
    setGenBunga(jenis === 'ASLI' ? String(nasabah.sukuBunga || 0) : '0');
    setGenPola(jenis === 'SUBRO' ? 'POKOK_ONLY' : 'BULANAN_FLAT');
    const baseDate =
      jenis === 'ASLI'
        ? nasabah.tglRealisasi
        : nasabah.tglKlaimSubrogasi || nasabah.tglRealisasi;
    setGenStartDate(baseDate ? new Date(baseDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10));
    setDraftJadwal([...kartuData.jadwalRows]);
    setJadwalModalOpen(true);
  };

  const handleGenerateDraft = () => {
    const generated = generateDefaultJadwal({
      nominalAwal: Number(genNominal) || 0,
      lamaAngsuran: Number(genLama) || 12,
      sukuBungaTahunan: Number(genBunga) || 0,
      tglRealisasi: genStartDate,
      polaPokok: genPola,
    });
    setDraftJadwal(generated);
    toast.success(`Jadwal ${generated.length - 1} bulan berhasil digenerate. Klik "Simpan Jadwal" untuk menerapkan.`);
  };

  const handleDownloadJadwalTemplate = () => {
    const aoa = [
      ['Ke', 'JTHTMP (YYYY-MM-DD)', 'Pokok', 'Bunga', 'Jumlah', 'Baki Debet', 'Total Bunga'],
      [0, '', 0, 0, 0, 250000000, 138567850],
      [1, '2020-04-06', 0, 4375000, 4375000, 250000000, 134192850],
    ];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template Jadwal');
    XLSX.writeFile(wb, 'Template_Jadwal_Angsuran.xlsx');
  };

  const handleImportJadwalExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = new Uint8Array(ev.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: '' });

        const parseExcelDate = (val: any): string | null => {
          if (!val) return null;
          if (typeof val === 'number') {
            const d = new Date(Math.round((val - 25569) * 86400 * 1000));
            return isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
          }
          const str = String(val).trim();
          const m = str.match(/^(\d{2})-(\d{2})-(\d{2,4})$/);
          if (m) {
            const yr = m[3].length === 2 ? `20${m[3]}` : m[3];
            return `${yr}-${m[2]}-${m[1]}`;
          }
          const d = new Date(str);
          return isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
        };

        const parsed: JadwalRowData[] = rows.map((r, i) => {
          const getC = (keys: string[]) => {
            for (const k of Object.keys(r)) {
              const lower = k.toLowerCase().trim();
              if (keys.some((t) => lower.includes(t))) return r[k];
            }
            return '';
          };
          const ke = getC(['ke']) !== '' ? Number(getC(['ke'])) : i;
          const pokok = Number(String(getC(['pokok'])).replace(/,/g, '')) || 0;
          const bunga = Number(String(getC(['bunga'])).replace(/,/g, '')) || 0;
          const jumlahRaw = getC(['jumlah']);
          const jumlah = jumlahRaw !== '' ? Number(String(jumlahRaw).replace(/,/g, '')) || 0 : pokok + bunga;
          const bakiDebet = Number(String(getC(['baki'])).replace(/,/g, '')) || 0;
          const totalBunga = Number(String(getC(['total bunga', 'totalbunga'])).replace(/,/g, '')) || 0;
          return {
            ke,
            jthtmp: parseExcelDate(getC(['jthtmp', 'jatuh tempo', 'tgl'])),
            pokok,
            bunga,
            jumlah,
            bakiDebet,
            totalBunga,
          };
        });

        if (parsed.length === 0) {
          toast.error('File Excel kosong atau format kolom tidak sesuai.');
          return;
        }
        setDraftJadwal(parsed);
        toast.success(`${parsed.length} baris jadwal dimuat dari Excel. Klik "Simpan Jadwal".`);
      } catch {
        toast.error('Gagal membaca file Excel jadwal.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleSaveJadwal = async () => {
    setSavingJadwal(true);
    try {
      const res = await fetch('/api/subrogasi/jadwal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nasabahSubrogasiId: nasabah.id,
          jenisAngsuran: jenis,
          rows: draftJadwal,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan jadwal.');
      toast.success('Jadwal Angsuran berhasil disimpan!');
      setJadwalModalOpen(false);
      if (onDataUpdated) await onDataUpdated();
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan jadwal.');
    } finally {
      setSavingJadwal(false);
    }
  };

  // Quick Payment submit
  const openPayModal = (targetJenis: 'ASLI' | 'SUBRO') => {
    const existingForTarget = (Array.isArray(nasabah?.angsurans) ? nasabah.angsurans : []).filter(
      (a: any) => a.jenisAngsuran === targetJenis
    );
    setPayTargetJenis(targetJenis);
    setPayKe(String(existingForTarget.length + 1));
    setPayDate(new Date().toISOString().slice(0, 10));
    setPayPokok('');
    setPayBunga('');
    setPayDenda('');
    setPayKas(targetJenis === 'SUBRO' ? 'R' : 'K');
    setPayRef('');
    setPayKet('');
    setPayModalOpen(true);
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = Number(payPokok) || 0;
    const b = Number(payBunga) || 0;
    const d = Number(payDenda) || 0;
    if (p + b + d <= 0) {
      toast.error('Masukkan nominal Pokok, Bunga, atau Denda.');
      return;
    }

    setSavingPay(true);
    try {
      const metodeMap: Record<string, string> = {
        K: 'Tunai',
        T: 'Transfer',
        R: 'Setoran Penjamin',
        A: 'Auto-Debet',
      };
      const res = await fetch('/api/subrogasi/angsuran', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nasabahSubrogasiId: nasabah.id,
          jenisAngsuran: payTargetJenis,
          angsuranKe: payKe ? Number(payKe) : undefined,
          tanggalBayar: payDate,
          pokok: p,
          bunga: b,
          denda: d,
          metodeBayar: metodeMap[payKas] || 'Tunai',
          kasKode: payKas,
          noReferensi: payRef,
          keterangan: payKet,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan pembayaran.');
      toast.success(`Pembayaran ${json.data.nomorTransaksi} tercatat di Kartu Angsuran ${payTargetJenis === 'ASLI' ? 'Asli' : 'Subro'}!`);
      setPayModalOpen(false);
      if (allowSwitchJenis) setJenis(payTargetJenis);
      if (onDataUpdated) await onDataUpdated();
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan pembayaran.');
    } finally {
      setSavingPay(false);
    }
  };

  // Import Payments Excel
  const handleDownloadPayTemplate = () => {
    const aoa = [
      ['Ke', 'Tgl Bayar (YYYY-MM-DD)', 'Pokok', 'Bunga', 'Denda', 'Kas (K/T/R)', 'No. Referensi', 'Keterangan'],
      [1, '2020-04-07', 0, 4375000, 0, 'K', 'CBS-001', 'Angsuran bunga ke-1'],
      [2, '2020-05-18', 0, 4375000, 0, 'K', 'CBS-002', 'Angsuran bunga ke-2'],
    ];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template Pembayaran');
    XLSX.writeFile(wb, 'Template_Import_Pembayaran_Kartu.xlsx');
  };

  const handleImportPayFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = new Uint8Array(ev.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: '' });

        const parseExcelDate = (val: any): string => {
          if (!val) return new Date().toISOString().slice(0, 10);
          if (typeof val === 'number') {
            const d = new Date(Math.round((val - 25569) * 86400 * 1000));
            return isNaN(d.getTime()) ? new Date().toISOString().slice(0, 10) : d.toISOString().slice(0, 10);
          }
          const str = String(val).trim();
          const m = str.match(/^(\d{2})-(\d{2})-(\d{2,4})$/);
          if (m) {
            const yr = m[3].length === 2 ? `20${m[3]}` : m[3];
            return `${yr}-${m[2]}-${m[1]}`;
          }
          const d = new Date(str);
          return isNaN(d.getTime()) ? new Date().toISOString().slice(0, 10) : d.toISOString().slice(0, 10);
        };

        const mapped = rows
          .map((r, i) => {
            const getC = (keys: string[]) => {
              for (const k of Object.keys(r)) {
                const lower = k.toLowerCase().trim();
                if (keys.some((t) => lower.includes(t))) return r[k];
              }
              return '';
            };
            const pokok = Number(String(getC(['pokok'])).replace(/,/g, '')) || 0;
            const bunga = Number(String(getC(['bunga'])).replace(/,/g, '')) || 0;
            const denda = Number(String(getC(['denda'])).replace(/,/g, '')) || 0;
            const keRaw = getC(['ke']);
            return {
              angsuranKe: keRaw !== '' ? Number(keRaw) : i + 1,
              tanggalBayar: parseExcelDate(getC(['tgl', 'tanggal'])),
              pokok,
              bunga,
              denda,
              kasKode: String(getC(['kas']) || 'K').trim().toUpperCase().slice(0, 2),
              noReferensi: String(getC(['ref'])).trim(),
              keterangan: String(getC(['ket'])).trim(),
            };
          })
          .filter((x) => x.pokok + x.bunga + x.denda > 0);

        setImportPayRows(mapped);
        if (mapped.length === 0) toast.error('Tidak ada baris pembayaran valid di file Excel.');
      } catch {
        toast.error('Gagal membaca file Excel pembayaran.');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleConfirmImportPay = async () => {
    if (importPayRows.length === 0) return;
    setImportingPay(true);
    try {
      const res = await fetch('/api/subrogasi/angsuran', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nasabahSubrogasiId: nasabah.id,
          jenisAngsuran: jenis,
          replaceExisting: importPayReplace,
          rows: importPayRows,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal mengimpor pembayaran.');
      toast.success(`${json.importedCount} baris pembayaran berhasil diimpor ke Kartu Angsuran!`);
      setImportPayModalOpen(false);
      setImportPayRows([]);
      if (onDataUpdated) await onDataUpdated();
    } catch (err: any) {
      toast.error(err.message || 'Gagal mengimpor pembayaran.');
    } finally {
      setImportingPay(false);
    }
  };

  const handleDeletePayment = async (paymentId: number, nomor: string) => {
    if (isReadOnly) return;
    if (!window.confirm(`Hapus pembayaran ${nomor}?`)) return;
    try {
      const res = await fetch(`/api/subrogasi/angsuran/${paymentId}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menghapus pembayaran.');
      toast.success(`Pembayaran ${nomor} dihapus.`);
      if (onDataUpdated) await onDataUpdated();
    } catch (err: any) {
      toast.error(err.message || 'Gagal menghapus pembayaran.');
    }
  };

  return (
    <div>
      <style jsx global>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 8mm;
          }
          .kartu-sheet {
            box-shadow: none !important;
            border: none !important;
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
          }
        }
      `}</style>

      {/* Top Controls (Hidden on print) */}
      <div
        className="no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: 12,
          padding: '12px 16px',
        }}
      >
        {/* Switcher Kartu Asli vs Kartu Subro */}
        {allowSwitchJenis ? (
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => setJenis('ASLI')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: 8,
                border: jenis === 'ASLI' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                background: jenis === 'ASLI' ? '#2563eb' : 'white',
                color: jenis === 'ASLI' ? 'white' : '#334155',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              <Wallet size={15} />
              Kartu Angsuran Asli
            </button>
            <button
              type="button"
              onClick={() => setJenis('SUBRO')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: 8,
                border: jenis === 'SUBRO' ? '2px solid #059669' : '1px solid #cbd5e1',
                background: jenis === 'SUBRO' ? '#059669' : 'white',
                color: jenis === 'SUBRO' ? 'white' : '#334155',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              <FileCheck2 size={15} />
              Kartu Angsuran Subro
            </button>
          </div>
        ) : (
          <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>
            {jenis === 'ASLI' ? 'Check List Kartu Angsuran Asli' : 'Check List Kartu Angsuran Subro'}
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {!isReadOnly && (
            <>
              <button
                type="button"
                onClick={openJadwalModal}
                className="button secondary"
                style={{ padding: '7px 12px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Calendar size={14} />
                {hasCustomJadwal ? 'Kelola Jadwal' : 'Atur / Generate Jadwal'}
              </button>
              <button
                type="button"
                onClick={() => openPayModal('ASLI')}
                className="button"
                style={{
                  padding: '7px 12px',
                  fontSize: '0.8rem',
                  background: '#2563eb',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <PlusCircle size={14} />
                Input Angsuran Asli
              </button>
              <button
                type="button"
                onClick={() => openPayModal('SUBRO')}
                className="button"
                style={{
                  padding: '7px 12px',
                  fontSize: '0.8rem',
                  background: '#059669',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <PlusCircle size={14} />
                Input Angsuran Subro
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportPayRows([]);
                  setImportPayModalOpen(true);
                }}
                className="button secondary"
                style={{ padding: '7px 12px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Upload size={14} />
                Import Pembayaran
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={exportingPdf}
            className="button"
            style={{ background: '#dc2626', padding: '7px 12px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Download size={14} />
            {exportingPdf ? 'Membuat PDF...' : 'Download PDF'}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="button secondary"
            style={{ padding: '7px 12px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Printer size={14} />
            Cetak
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="button"
            style={{ background: '#15803d', padding: '7px 12px', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <FileSpreadsheet size={14} />
            Excel
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* CHECK LIST ANGSURAN PAPER SHEET (EXACT PT BPR BANK TULUNGAGUNG FORMAT)   */}
      {/* ========================================================================= */}
      <div
        className="kartu-sheet"
        style={{
          background: '#ffffff',
          border: '1px solid #cbd5e1',
          borderRadius: 8,
          padding: '22px 24px',
          boxShadow: '0 4px 16px rgba(15,23,42,0.06)',
          color: '#000000',
          fontFamily: 'Arial, Helvetica, sans-serif',
          overflowX: 'auto',
        }}
      >
        <div style={{ minWidth: '1040px' }}>
          {/* Company Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <img
                src="/logo-bpr-resmi.png"
                alt="Logo BPR"
                style={{ width: 58, height: 'auto', objectFit: 'contain' }}
              />
              <div style={{ lineHeight: 1.3 }}>
                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>PT BPR BANK TULUNGAGUNG (PERSERODA)</div>
                <div style={{ fontSize: '0.82rem' }}>JL. Pahlawan No. 17</div>
                <div style={{ fontSize: '0.82rem' }}>TULUNGAGUNG</div>
              </div>
            </div>

            <div style={{ textAlign: 'right', fontSize: '0.78rem', lineHeight: 1.35 }}>
              <div>Jenis Kartu : {jenis === 'ASLI' ? 'ANGSURAN ASLI' : 'ANGSURAN SUBROGASI'}</div>
              <div>
                {printStamp} {userNama.toUpperCase()}
              </div>
            </div>
          </div>

          {/* Centered Title */}
          <div style={{ textAlign: 'center', margin: '10px 0 14px 0' }}>
            <span
              style={{
                fontWeight: 700,
                fontSize: '1.05rem',
                textDecoration: 'underline',
                textUnderlineOffset: '3px',
              }}
            >
              {jenis === 'ASLI' ? 'Check List Angsuran (Angsuran Asli)' : 'Check List Angsuran (Angsuran Subrogasi)'}
            </span>
          </div>

          {/* 2-Column Metadata Header */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.25fr 1fr',
              gap: 24,
              fontSize: '0.78rem',
              marginBottom: 14,
              lineHeight: 1.45,
            }}
          >
            {/* Left Info */}
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                <tr>
                  <td style={{ width: 120, fontWeight: 700 }}>No. Rekening</td>
                  <td style={{ fontWeight: 700 }}>: {nasabah.norek}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Nama Debitur</td>
                  <td style={{ fontWeight: 700 }}>: {nasabah.namaNasabah}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Alamat</td>
                  <td style={{ fontWeight: 700 }}>: {nasabah.alamat || '-'}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>No. SPK</td>
                  <td style={{ fontWeight: 700 }}>: {nasabah.noSpk || nasabah.noSertifikatPenjaminan || '-'}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Tgl Realisasi</td>
                  <td style={{ fontWeight: 700 }}>: {fmtDateFull(nasabah.tglRealisasi) || '-'}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Bidang Usaha</td>
                  <td style={{ fontWeight: 700 }}>: {nasabah.bidangUsaha || '-'}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Gol. Kredit</td>
                  <td style={{ fontWeight: 700 }}>: {nasabah.golKredit || '-'}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Kode Register</td>
                  <td style={{ fontWeight: 700 }}>: {nasabah.kodeRegister || '-'}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>AO</td>
                  <td style={{ fontWeight: 700 }}>: {nasabah.namaAO || '-'}</td>
                </tr>
              </tbody>
            </table>

            {/* Right Info */}
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <tbody>
                <tr>
                  <td style={{ width: 135, fontWeight: 700 }}>
                    {jenis === 'ASLI' ? 'Plafond' : 'Kewajiban Subro'}
                  </td>
                  <td style={{ fontWeight: 700 }}>: {fmtNum(nominalPlafondCard)}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Angs. Per Bulan</td>
                  <td style={{ fontWeight: 700 }}>
                    : {nasabah.angsPerBulan ? fmtNum(nasabah.angsPerBulan) : ''}
                  </td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Lama Angs.</td>
                  <td style={{ fontWeight: 700 }}>
                    : {nasabah.lamaAngsuran ? `${nasabah.lamaAngsuran} Bulan` : '-'}
                  </td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Jatuh Tempo</td>
                  <td style={{ fontWeight: 700 }}>: {fmtDateFull(nasabah.tglJatuhTempo) || '-'}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Suku Bunga</td>
                  <td style={{ fontWeight: 700 }}>
                    :{' '}
                    {jenis === 'ASLI'
                      ? nasabah.sukuBunga
                        ? `${nasabah.sukuBunga} % per Thn`
                        : '-'
                      : '0 % (Subro)'}
                  </td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Jenis Agunan</td>
                  <td style={{ fontWeight: 700 }}>: {nasabah.jenisAgunan || '-'}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Instansi / Penjamin</td>
                  <td style={{ fontWeight: 700 }}>
                    : {nasabah.instansi || nasabah.perusahaanPenjamin || '-'}
                  </td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Bendahara</td>
                  <td style={{ fontWeight: 700 }}>: {nasabah.bendahara || '()'}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 700 }}>Kolektibilitas</td>
                  <td style={{ fontWeight: 700 }}>: {nasabah.kolektibilitas || '-'}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {!hasCustomJadwal && (
            <div
              className="no-print"
              style={{
                background: '#fffbeb',
                border: '1px solid #fde68a',
                borderRadius: 6,
                padding: '6px 12px',
                fontSize: '0.76rem',
                color: '#92400e',
                marginBottom: 10,
              }}
            >
              ℹ️ Jadwal Angsuran kiri saat ini dihitung otomatis dari Plafond/Kewajiban, Lama Angs, dan Suku Bunga. Klik{' '}
              <strong>&ldquo;Atur / Generate Jadwal&rdquo;</strong> untuk menyesuaikan jadwal bulanan/musiman atau import dari Excel CBS.
            </div>
          )}

          {/* Main 15-Column Check List Angsuran Table */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '0.74rem',
              border: '1.5px solid #000',
            }}
          >
            <thead>
              <tr style={{ background: '#ffffff' }}>
                <th rowSpan={2} style={{ border: '1px solid #000', padding: '4px 5px', width: 28, textAlign: 'center' }}>
                  Ke
                </th>
                <th rowSpan={2} style={{ border: '1px solid #000', padding: '4px 6px', width: 68, textAlign: 'center' }}>
                  JTHTMP
                </th>
                <th colSpan={3} style={{ border: '1px solid #000', padding: '3px 6px', textAlign: 'center' }}>
                  Jadwal Angsuran
                </th>
                <th rowSpan={2} style={{ border: '1px solid #000', padding: '4px 6px', width: 82, textAlign: 'center' }}>
                  Baki Debet
                </th>
                <th style={{ border: '1px solid #000', padding: '3px 6px', width: 82, textAlign: 'center' }}>
                  TotalBunga
                </th>
                <th rowSpan={2} style={{ border: '1px solid #000', borderLeft: '2px solid #000', padding: '4px 5px', width: 28, textAlign: 'center' }}>
                  Ke
                </th>
                <th rowSpan={2} style={{ border: '1px solid #000', padding: '4px 6px', width: 72, textAlign: 'center' }}>
                  Tgl Bayar
                </th>
                <th colSpan={4} style={{ border: '1px solid #000', padding: '3px 6px', textAlign: 'center' }}>
                  Pembayaran Angsuran
                </th>
                <th rowSpan={2} style={{ border: '1px solid #000', padding: '4px 6px', width: 86, textAlign: 'center' }}>
                  Baki Debet
                </th>
                <th rowSpan={2} style={{ border: '1px solid #000', padding: '4px 5px', width: 32, textAlign: 'center' }}>
                  Kas
                </th>
              </tr>
              <tr style={{ background: '#ffffff' }}>
                <th style={{ border: '1px solid #000', padding: '3px 5px', textAlign: 'center' }}>Pokok</th>
                <th style={{ border: '1px solid #000', padding: '3px 5px', textAlign: 'center' }}>Bunga</th>
                <th style={{ border: '1px solid #000', padding: '3px 5px', textAlign: 'center' }}>Jumlah</th>
                <th style={{ border: '1px solid #000', padding: '3px 5px', textAlign: 'center' }}>Total Bunga</th>
                <th style={{ border: '1px solid #000', padding: '3px 5px', textAlign: 'center' }}>Pokok</th>
                <th style={{ border: '1px solid #000', padding: '3px 5px', textAlign: 'center' }}>Bunga</th>
                <th style={{ border: '1px solid #000', padding: '3px 5px', textAlign: 'center' }}>Jumlah</th>
                <th style={{ border: '1px solid #000', padding: '3px 5px', textAlign: 'center' }}>Denda</th>
              </tr>
            </thead>
            <tbody>
              {kartuData.pairedRows.map((row, idx) => (
                <tr key={idx}>
                  {/* LEFT SIDE: Jadwal */}
                  <td style={{ border: '1px solid #000', padding: '3px 5px', textAlign: 'right' }}>
                    {row.jadwal ? row.jadwal.ke : ''}
                  </td>
                  <td style={{ border: '1px solid #000', padding: '3px 5px', textAlign: 'center' }}>
                    {row.jadwal?.jthtmp ? fmtDateShort(row.jadwal.jthtmp) : ''}
                  </td>
                  <td style={{ border: '1px solid #000', padding: '3px 6px', textAlign: 'right' }}>
                    {row.jadwal ? fmtNum(row.jadwal.pokok) : ''}
                  </td>
                  <td style={{ border: '1px solid #000', padding: '3px 6px', textAlign: 'right' }}>
                    {row.jadwal ? fmtNum(row.jadwal.bunga) : ''}
                  </td>
                  <td style={{ border: '1px solid #000', padding: '3px 6px', textAlign: 'right' }}>
                    {row.jadwal ? fmtNum(row.jadwal.jumlah) : ''}
                  </td>
                  <td style={{ border: '1px solid #000', padding: '3px 6px', textAlign: 'right' }}>
                    {row.jadwal ? fmtNum(row.jadwal.bakiDebet) : ''}
                  </td>
                  <td style={{ border: '1px solid #000', padding: '3px 6px', textAlign: 'right' }}>
                    {row.jadwal ? fmtNum(row.jadwal.totalBunga) : ''}
                  </td>

                  {/* RIGHT SIDE: Pembayaran */}
                  <td
                    style={{
                      border: '1px solid #000',
                      borderLeft: '2px solid #000',
                      padding: '3px 5px',
                      textAlign: 'right',
                    }}
                  >
                    {row.bayar ? row.bayar.ke : ''}
                  </td>
                  <td style={{ border: '1px solid #000', padding: '3px 5px', textAlign: 'center' }}>
                    {row.bayar ? fmtDateFull(row.bayar.tglBayar) : ''}
                  </td>
                  <td style={{ border: '1px solid #000', padding: '3px 6px', textAlign: 'right' }}>
                    {row.bayar ? fmtNum(row.bayar.pokok) : ''}
                  </td>
                  <td style={{ border: '1px solid #000', padding: '3px 6px', textAlign: 'right' }}>
                    {row.bayar ? fmtNum(row.bayar.bunga) : ''}
                  </td>
                  <td style={{ border: '1px solid #000', padding: '3px 6px', textAlign: 'right' }}>
                    {row.bayar ? fmtNum(row.bayar.jumlah) : ''}
                  </td>
                  <td style={{ border: '1px solid #000', padding: '3px 6px', textAlign: 'right' }}>
                    {row.bayar ? fmtNum(row.bayar.denda) : ''}
                  </td>
                  <td style={{ border: '1px solid #000', padding: '3px 6px', textAlign: 'right' }}>
                    {row.bayar ? fmtNum(row.bayar.bakiDebet) : ''}
                  </td>
                  <td style={{ border: '1px solid #000', padding: '3px 5px', textAlign: 'center' }}>
                    {row.bayar ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        {row.bayar.kas}
                        {!isReadOnly && (
                          <button
                            type="button"
                            className="no-print"
                            onClick={() => handleDeletePayment(row.bayar!.id, row.bayar!.nomorTransaksi)}
                            title={`Hapus pembayaran ke-${row.bayar.ke}`}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#dc2626',
                              cursor: 'pointer',
                              padding: 0,
                              fontSize: '0.7rem',
                            }}
                          >
                            ✕
                          </button>
                        )}
                      </span>
                    ) : (
                      ''
                    )}
                  </td>
                </tr>
              ))}

              {/* TOTAL ROW */}
              <tr style={{ fontWeight: 700, background: '#f8fafc' }}>
                <td colSpan={2} style={{ border: '1px solid #000', padding: '4px 6px', textAlign: 'center' }}>
                  Total
                </td>
                <td style={{ border: '1px solid #000', padding: '4px 6px', textAlign: 'right' }}>
                  {fmtNum(kartuData.totals.jadwalPokok)}
                </td>
                <td style={{ border: '1px solid #000', padding: '4px 6px', textAlign: 'right' }}>
                  {fmtNum(kartuData.totals.jadwalBunga)}
                </td>
                <td style={{ border: '1px solid #000', padding: '4px 6px', textAlign: 'right' }}>
                  {fmtNum(kartuData.totals.jadwalJumlah)}
                </td>
                <td style={{ border: '1px solid #000', padding: '4px 6px' }} />
                <td style={{ border: '1px solid #000', padding: '4px 6px' }} />

                <td
                  colSpan={2}
                  style={{
                    border: '1px solid #000',
                    borderLeft: '2px solid #000',
                    padding: '4px 6px',
                    textAlign: 'center',
                  }}
                >
                  Total
                </td>
                <td style={{ border: '1px solid #000', padding: '4px 6px', textAlign: 'right' }}>
                  {fmtNum(kartuData.totals.bayarPokok)}
                </td>
                <td style={{ border: '1px solid #000', padding: '4px 6px', textAlign: 'right' }}>
                  {fmtNum(kartuData.totals.bayarBunga)}
                </td>
                <td style={{ border: '1px solid #000', padding: '4px 6px', textAlign: 'right' }}>
                  {fmtNum(kartuData.totals.bayarJumlah)}
                </td>
                <td style={{ border: '1px solid #000', padding: '4px 6px', textAlign: 'right' }}>
                  {fmtNum(kartuData.totals.bayarDenda)}
                </td>
                <td style={{ border: '1px solid #000', padding: '4px 6px' }} />
                <td style={{ border: '1px solid #000', padding: '4px 6px' }} />
              </tr>
            </tbody>
          </table>

          {/* Bottom Summary & Signature Date */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              marginTop: 10,
              fontSize: '0.8rem',
            }}
          >
            <div style={{ lineHeight: 1.55 }}>
              <div>Tunggakan Pokok: Rp. {fmtNum(kartuData.totals.tunggakanPokok)}</div>
              <div>Tunggakan Bunga: Rp. {fmtNum(kartuData.totals.tunggakanBunga)}</div>
              <div style={{ fontWeight: 700 }}>
                Total Tunggakan: Rp. {fmtNum(kartuData.totals.totalTunggakan)}
              </div>
            </div>

            <div style={{ fontWeight: 700, fontSize: '0.9rem', paddingRight: 40, paddingBottom: 4 }}>
              TULUNGAGUNG , {fmtDateFull(now)}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL: KELOLA JADWAL ANGSURAN (AUTO-GENERATE / IMPORT / EDIT)            */}
      {/* ========================================================================= */}
      {jadwalModalOpen && (
        <div
          className="no-print"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 120,
            padding: 16,
          }}
        >
          <div className="card" style={{ maxWidth: 920, width: '100%', maxHeight: '92vh', overflowY: 'auto', padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: '1.18rem', color: '#0f172a' }}>
                Kelola Jadwal Angsuran ({jenis === 'ASLI' ? 'Angsuran Asli' : 'Angsuran Subro'})
              </h3>
              <button
                type="button"
                onClick={() => setJadwalModalOpen(false)}
                className="button secondary"
                style={{ padding: '5px 12px', fontSize: '0.8rem' }}
              >
                Tutup
              </button>
            </div>

            {/* Auto-Generator Box */}
            <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 10, padding: 14, marginBottom: 16 }}>
              <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#1e40af', marginBottom: 10 }}>
                1. Generate Jadwal Otomatis
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>Pola Angsuran</label>
                  <select
                    className="inputField"
                    style={{ padding: '7px 10px', fontSize: '0.84rem' }}
                    value={genPola}
                    onChange={(e) => setGenPola(e.target.value as PolaPokok)}
                  >
                    <option value="BULANAN_FLAT">Bulanan Flat</option>
                    <option value="MUSIMAN_6">Musiman (Pokok per 6 Bulan)</option>
                    <option value="MUSIMAN_12">Musiman (Pokok per 12 Bulan)</option>
                    <option value="POKOK_ONLY">Pokok Saja (0% Bunga)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>Plafond / Pokok Awal</label>
                  <CurrencyInput value={genNominal} onChange={setGenNominal} className="inputField" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>Lama (Bulan)</label>
                  <input
                    type="number"
                    className="inputField"
                    style={{ padding: '7px 10px' }}
                    value={genLama}
                    onChange={(e) => setGenLama(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>Suku Bunga (%/Thn)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="inputField"
                    style={{ padding: '7px 10px' }}
                    value={genBunga}
                    onChange={(e) => setGenBunga(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: 3 }}>Tgl Realisasi</label>
                  <input
                    type="date"
                    className="inputField"
                    style={{ padding: '7px 10px' }}
                    value={genStartDate}
                    onChange={(e) => setGenStartDate(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    ref={jadwalFileRef}
                    type="file"
                    accept=".xlsx,.xls"
                    style={{ display: 'none' }}
                    id="importJadwalFile"
                    onChange={handleImportJadwalExcel}
                  />
                  <label
                    htmlFor="importJadwalFile"
                    className="button secondary"
                    style={{ padding: '6px 12px', fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  >
                    <Upload size={13} />
                    Import Jadwal dari Excel
                  </label>
                  <button
                    type="button"
                    onClick={handleDownloadJadwalTemplate}
                    className="button secondary"
                    style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                  >
                    Unduh Template Excel
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleGenerateDraft}
                  className="button"
                  style={{ padding: '7px 16px', fontSize: '0.82rem' }}
                >
                  Generate Draft Jadwal
                </button>
              </div>
            </div>

            {/* Editable Draft Schedule Table */}
            <div style={{ fontSize: '0.84rem', fontWeight: 700, marginBottom: 8 }}>
              Preview / Edit Baris Jadwal ({draftJadwal.length} baris):
            </div>
            <div style={{ maxHeight: 320, overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: 8, marginBottom: 16 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: 6 }}>Ke</th>
                    <th style={{ padding: 6 }}>JTHTMP</th>
                    <th style={{ padding: 6 }}>Pokok</th>
                    <th style={{ padding: 6 }}>Bunga</th>
                    <th style={{ padding: 6 }}>Jumlah</th>
                    <th style={{ padding: 6 }}>Baki Debet</th>
                    <th style={{ padding: 6 }}>Total Bunga</th>
                  </tr>
                </thead>
                <tbody>
                  {draftJadwal.map((r, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: 4, textAlign: 'center', width: 42 }}>
                        <input
                          type="number"
                          value={r.ke}
                          onChange={(e) => {
                            const next = [...draftJadwal];
                            next[idx] = { ...r, ke: Number(e.target.value) };
                            setDraftJadwal(next);
                          }}
                          style={{ width: 40, padding: '3px 4px', border: '1px solid #cbd5e1', borderRadius: 4, textAlign: 'center' }}
                        />
                      </td>
                      <td style={{ padding: 4 }}>
                        <input
                          type="date"
                          value={r.jthtmp || ''}
                          onChange={(e) => {
                            const next = [...draftJadwal];
                            next[idx] = { ...r, jthtmp: e.target.value || null };
                            setDraftJadwal(next);
                          }}
                          style={{ padding: '3px 4px', border: '1px solid #cbd5e1', borderRadius: 4 }}
                        />
                      </td>
                      <td style={{ padding: 4 }}>
                        <input
                          type="number"
                          value={r.pokok}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            const next = [...draftJadwal];
                            next[idx] = { ...r, pokok: val, jumlah: val + r.bunga };
                            setDraftJadwal(next);
                          }}
                          style={{ width: 95, padding: '3px 4px', border: '1px solid #cbd5e1', borderRadius: 4, textAlign: 'right' }}
                        />
                      </td>
                      <td style={{ padding: 4 }}>
                        <input
                          type="number"
                          value={r.bunga}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            const next = [...draftJadwal];
                            next[idx] = { ...r, bunga: val, jumlah: r.pokok + val };
                            setDraftJadwal(next);
                          }}
                          style={{ width: 90, padding: '3px 4px', border: '1px solid #cbd5e1', borderRadius: 4, textAlign: 'right' }}
                        />
                      </td>
                      <td style={{ padding: 4, textAlign: 'right', fontWeight: 600 }}>
                        {fmtNum(r.jumlah)}
                      </td>
                      <td style={{ padding: 4 }}>
                        <input
                          type="number"
                          value={r.bakiDebet}
                          onChange={(e) => {
                            const next = [...draftJadwal];
                            next[idx] = { ...r, bakiDebet: Number(e.target.value) || 0 };
                            setDraftJadwal(next);
                          }}
                          style={{ width: 95, padding: '3px 4px', border: '1px solid #cbd5e1', borderRadius: 4, textAlign: 'right' }}
                        />
                      </td>
                      <td style={{ padding: 4 }}>
                        <input
                          type="number"
                          value={r.totalBunga}
                          onChange={(e) => {
                            const next = [...draftJadwal];
                            next[idx] = { ...r, totalBunga: Number(e.target.value) || 0 };
                            setDraftJadwal(next);
                          }}
                          style={{ width: 95, padding: '3px 4px', border: '1px solid #cbd5e1', borderRadius: 4, textAlign: 'right' }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setJadwalModalOpen(false)}
                className="button secondary"
                style={{ padding: '8px 16px', fontSize: '0.85rem' }}
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingJadwal}
                onClick={handleSaveJadwal}
                className="button"
                style={{ padding: '8px 22px', fontSize: '0.85rem' }}
              >
                {savingJadwal ? 'Menyimpan...' : 'Simpan Jadwal Angsuran'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CATAT PEMBAYARAN CEPAT                                            */}
      {/* ========================================================================= */}
      {payModalOpen && (
        <div
          className="no-print"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 120,
            padding: 16,
          }}
        >
          <div className="card" style={{ maxWidth: 540, width: '100%', padding: 24 }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '1.15rem', color: '#0f172a' }}>
              Input Angsuran ({payTargetJenis === 'ASLI' ? 'Angsuran Asli' : 'Angsuran Subro'})
            </h3>
            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              <button
                type="button"
                onClick={() => openPayModal('ASLI')}
                style={{
                  flex: 1,
                  padding: '7px 10px',
                  borderRadius: 8,
                  border: payTargetJenis === 'ASLI' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                  background: payTargetJenis === 'ASLI' ? '#2563eb' : 'white',
                  color: payTargetJenis === 'ASLI' ? 'white' : '#334155',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                Angsuran Asli
              </button>
              <button
                type="button"
                onClick={() => openPayModal('SUBRO')}
                style={{
                  flex: 1,
                  padding: '7px 10px',
                  borderRadius: 8,
                  border: payTargetJenis === 'SUBRO' ? '2px solid #059669' : '1px solid #cbd5e1',
                  background: payTargetJenis === 'SUBRO' ? '#059669' : 'white',
                  color: payTargetJenis === 'SUBRO' ? 'white' : '#334155',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                Angsuran Subro
              </button>
            </div>
            <form onSubmit={handleSavePayment}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>Angsuran Ke</label>
                  <input
                    type="number"
                    className="inputField"
                    value={payKe}
                    onChange={(e) => setPayKe(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>Tanggal Bayar</label>
                  <input
                    type="date"
                    className="inputField"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>Kode Kas</label>
                  <select className="inputField" value={payKas} onChange={(e) => setPayKas(e.target.value)}>
                    <option value="K">K (Kas / Tunai)</option>
                    <option value="T">T (Transfer)</option>
                    <option value="R">R (Recovery/Subro)</option>
                    <option value="A">A (Auto-Debet)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>Pokok (Rp)</label>
                  <CurrencyInput value={payPokok} onChange={setPayPokok} placeholder="Rp 0" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>Bunga (Rp)</label>
                  <CurrencyInput value={payBunga} onChange={setPayBunga} placeholder="Rp 0" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>Denda (Rp)</label>
                  <CurrencyInput value={payDenda} onChange={setPayDenda} placeholder="Rp 0" />
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>No. Referensi CBS</label>
                <input
                  type="text"
                  className="inputField"
                  placeholder="Opsional..."
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                />
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>Keterangan</label>
                <input
                  type="text"
                  className="inputField"
                  placeholder="Opsional..."
                  value={payKet}
                  onChange={(e) => setPayKet(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setPayModalOpen(false)}
                  className="button secondary"
                  style={{ padding: '8px 16px', fontSize: '0.85rem' }}
                >
                  Batal
                </button>
                <button type="submit" disabled={savingPay} className="button" style={{ padding: '8px 20px', fontSize: '0.85rem' }}>
                  {savingPay ? 'Menyimpan...' : 'Simpan Pembayaran'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: IMPORT RIWAYAT PEMBAYARAN EXCEL                                    */}
      {/* ========================================================================= */}
      {importPayModalOpen && (
        <div
          className="no-print"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 120,
            padding: 16,
          }}
        >
          <div className="card" style={{ maxWidth: 640, width: '100%', padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0f172a' }}>
                Import Riwayat Pembayaran ({jenis === 'ASLI' ? 'Angsuran Asli' : 'Angsuran Subro'})
              </h3>
              <button
                type="button"
                onClick={() => setImportPayModalOpen(false)}
                className="button secondary"
                style={{ padding: '5px 12px', fontSize: '0.8rem' }}
              >
                Tutup
              </button>
            </div>

            <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '0.82rem', color: '#475569' }}>
                Unduh template Excel untuk import riwayat pembayaran dari CBS.
              </span>
              <button
                type="button"
                onClick={handleDownloadPayTemplate}
                className="button secondary"
                style={{ padding: '6px 12px', fontSize: '0.78rem' }}
              >
                Unduh Template (.xlsx)
              </button>
            </div>

            <div style={{ marginBottom: 12 }}>
              <input type="file" accept=".xlsx,.xls" className="inputField" onChange={handleImportPayFile} />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', marginBottom: 14, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={importPayReplace}
                onChange={(e) => setImportPayReplace(e.target.checked)}
              />
              Ganti (hapus) seluruh riwayat pembayaran {jenis === 'ASLI' ? 'Asli' : 'Subro'} sebelumnya untuk nasabah ini
            </label>

            {importPayRows.length > 0 && (
              <div style={{ fontSize: '0.84rem', color: '#059669', fontWeight: 600, marginBottom: 14 }}>
                ✅ Siap mengimpor {importPayRows.length} baris transaksi pembayaran.
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setImportPayModalOpen(false)}
                className="button secondary"
                style={{ padding: '8px 16px', fontSize: '0.85rem' }}
              >
                Batal
              </button>
              <button
                type="button"
                disabled={importingPay || importPayRows.length === 0}
                onClick={handleConfirmImportPay}
                className="button"
                style={{ padding: '8px 20px', fontSize: '0.85rem' }}
              >
                {importingPay ? 'Mengimpor...' : `Import ${importPayRows.length} Pembayaran`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
