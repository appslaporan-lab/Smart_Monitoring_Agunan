export type TargetRealRow = {
  target: number;
  realisasi: number;
};

export type KegiatanRow = {
  target: number;
  realisasi: number;
  hasil: string;
};

export type PenagihanRow = {
  jumlahDebitur: number;
  nominal: number;
  hasil: string;
};

export type KreditMingguanData = {
  calonDebiturBaru: TargetRealRow;
  pengajuanKreditMasuk: TargetRealRow;
  kreditDisetujui: TargetRealRow;
  realisasiPencairan: TargetRealRow;
  jumlahDebiturPencairan: TargetRealRow;
  outstandingKredit: TargetRealRow;
};

export type DanaMingguanData = {
  nasabahTabunganBaru: TargetRealRow;
  nominalTabunganBaru: TargetRealRow;
  nasabahDepositoBaru: TargetRealRow;
  nominalDepositoBaru: TargetRealRow;
  pertumbuhanDpk: TargetRealRow;
};

export type KegiatanMingguanData = {
  kunjunganCalonDebitur: KegiatanRow;
  kunjunganNasabahEksisting: KegiatanRow;
  kunjunganPelakuUmkm: KegiatanRow;
  penawaranTabungan: KegiatanRow;
  penawaranDeposito: KegiatanRow;
  penawaranKredit: KegiatanRow;
  followupCalonNasabah: KegiatanRow;
  promosiSosialisasi: KegiatanRow;
};

export type KualitasMingguanData = {
  totalOutstanding: number;
  kreditLancar: number;
  kreditDpk: number;
  kreditKurangLancar: number;
  kreditDiragukan: number;
  kreditMacet: number;
};

export type PenagihanMingguanData = {
  penagihanMenunggak: PenagihanRow;
  kunjunganBermasalah: PenagihanRow;
  suratPeringatan: PenagihanRow;
  restrukturisasi: PenagihanRow;
  penyelesaianTunggakan: PenagihanRow;
};

export const KREDIT_ITEMS: { key: keyof KreditMingguanData; no: number; label: string; unit: 'orang' | 'rp' }[] = [
  { key: 'calonDebiturBaru', no: 1, label: 'Jumlah calon debitur baru', unit: 'orang' },
  { key: 'pengajuanKreditMasuk', no: 2, label: 'Pengajuan kredit masuk', unit: 'rp' },
  { key: 'kreditDisetujui', no: 3, label: 'Kredit disetujui', unit: 'rp' },
  { key: 'realisasiPencairan', no: 4, label: 'Realisasi pencairan kredit', unit: 'rp' },
  { key: 'jumlahDebiturPencairan', no: 5, label: 'Jumlah debitur pencairan', unit: 'orang' },
  { key: 'outstandingKredit', no: 6, label: 'Outstanding kredit', unit: 'rp' },
];

export const DANA_ITEMS: { key: keyof DanaMingguanData; no: number; label: string; unit: 'rekening' | 'rp' }[] = [
  { key: 'nasabahTabunganBaru', no: 1, label: 'Nasabah tabungan baru', unit: 'rekening' },
  { key: 'nominalTabunganBaru', no: 2, label: 'Nominal tabungan baru', unit: 'rp' },
  { key: 'nasabahDepositoBaru', no: 3, label: 'Nasabah deposito baru', unit: 'rekening' },
  { key: 'nominalDepositoBaru', no: 4, label: 'Nominal deposito baru', unit: 'rp' },
  { key: 'pertumbuhanDpk', no: 5, label: 'Pertumbuhan dana pihak ketiga', unit: 'rp' },
];

export const KEGIATAN_ITEMS: { key: keyof KegiatanMingguanData; no: number; label: string }[] = [
  { key: 'kunjunganCalonDebitur', no: 1, label: 'Kunjungan calon debitur' },
  { key: 'kunjunganNasabahEksisting', no: 2, label: 'Kunjungan nasabah eksisting' },
  { key: 'kunjunganPelakuUmkm', no: 3, label: 'Kunjungan pelaku UMKM' },
  { key: 'penawaranTabungan', no: 4, label: 'Penawaran produk tabungan' },
  { key: 'penawaranDeposito', no: 5, label: 'Penawaran produk deposito' },
  { key: 'penawaranKredit', no: 6, label: 'Penawaran produk kredit' },
  { key: 'followupCalonNasabah', no: 7, label: 'Follow-up calon nasabah' },
  { key: 'promosiSosialisasi', no: 8, label: 'Kegiatan promosi dan sosialisasi' },
];

export const KUALITAS_ITEMS: { key: keyof KualitasMingguanData; no: number; label: string }[] = [
  { key: 'totalOutstanding', no: 1, label: 'Total outstanding kredit' },
  { key: 'kreditLancar', no: 2, label: 'Kredit lancar' },
  { key: 'kreditDpk', no: 3, label: 'Kredit dalam perhatian khusus' },
  { key: 'kreditKurangLancar', no: 4, label: 'Kredit kurang lancar' },
  { key: 'kreditDiragukan', no: 5, label: 'Kredit diragukan' },
  { key: 'kreditMacet', no: 6, label: 'Kredit macet' },
];

export const PENAGIHAN_ITEMS: { key: keyof PenagihanMingguanData; no: number; label: string }[] = [
  { key: 'penagihanMenunggak', no: 1, label: 'Penagihan kredit menunggak' },
  { key: 'kunjunganBermasalah', no: 2, label: 'Kunjungan debitur bermasalah' },
  { key: 'suratPeringatan', no: 3, label: 'Penyampaian surat peringatan' },
  { key: 'restrukturisasi', no: 4, label: 'Restrukturisasi kredit' },
  { key: 'penyelesaianTunggakan', no: 5, label: 'Penyelesaian tunggakan' },
];

export function emptyKreditData(): KreditMingguanData {
  return {
    calonDebiturBaru: { target: 0, realisasi: 0 },
    pengajuanKreditMasuk: { target: 0, realisasi: 0 },
    kreditDisetujui: { target: 0, realisasi: 0 },
    realisasiPencairan: { target: 0, realisasi: 0 },
    jumlahDebiturPencairan: { target: 0, realisasi: 0 },
    outstandingKredit: { target: 0, realisasi: 0 },
  };
}

export function emptyDanaData(): DanaMingguanData {
  return {
    nasabahTabunganBaru: { target: 0, realisasi: 0 },
    nominalTabunganBaru: { target: 0, realisasi: 0 },
    nasabahDepositoBaru: { target: 0, realisasi: 0 },
    nominalDepositoBaru: { target: 0, realisasi: 0 },
    pertumbuhanDpk: { target: 0, realisasi: 0 },
  };
}

export function emptyKegiatanData(): KegiatanMingguanData {
  return {
    kunjunganCalonDebitur: { target: 0, realisasi: 0, hasil: '' },
    kunjunganNasabahEksisting: { target: 0, realisasi: 0, hasil: '' },
    kunjunganPelakuUmkm: { target: 0, realisasi: 0, hasil: '' },
    penawaranTabungan: { target: 0, realisasi: 0, hasil: '' },
    penawaranDeposito: { target: 0, realisasi: 0, hasil: '' },
    penawaranKredit: { target: 0, realisasi: 0, hasil: '' },
    followupCalonNasabah: { target: 0, realisasi: 0, hasil: '' },
    promosiSosialisasi: { target: 0, realisasi: 0, hasil: '' },
  };
}

export function emptyKualitasData(): KualitasMingguanData {
  return {
    totalOutstanding: 0,
    kreditLancar: 0,
    kreditDpk: 0,
    kreditKurangLancar: 0,
    kreditDiragukan: 0,
    kreditMacet: 0,
  };
}

export function emptyPenagihanData(): PenagihanMingguanData {
  return {
    penagihanMenunggak: { jumlahDebitur: 0, nominal: 0, hasil: '' },
    kunjunganBermasalah: { jumlahDebitur: 0, nominal: 0, hasil: '' },
    suratPeringatan: { jumlahDebitur: 0, nominal: 0, hasil: '' },
    restrukturisasi: { jumlahDebitur: 0, nominal: 0, hasil: '' },
    penyelesaianTunggakan: { jumlahDebitur: 0, nominal: 0, hasil: '' },
  };
}

export function hitungPersen(realisasi: number, target: number): number {
  if (!target || target <= 0) return 0;
  return Math.round((realisasi / target) * 1000) / 10;
}

export function hitungNplGross(k: KualitasMingguanData): number {
  const total = Number(k.totalOutstanding) || 0;
  if (total <= 0) return 0;
  const npl =
    (Number(k.kreditKurangLancar) || 0) +
    (Number(k.kreditDiragukan) || 0) +
    (Number(k.kreditMacet) || 0);
  return Math.round((npl / total) * 10000) / 100;
}

export function getPrevWeekPeriod(tahun: number, bulan: number, mingguKe: number) {
  if (mingguKe > 1) {
    return { tahun, bulan, mingguKe: mingguKe - 1 };
  }
  if (bulan > 1) {
    return { tahun, bulan: bulan - 1, mingguKe: 4 };
  }
  return { tahun: tahun - 1, bulan: 12, mingguKe: 4 };
}

export const MO_MINGGUAN_SUPERVISOR_ROLES = [
  'SUPERADMIN',
  'DIREKTUR',
  'DIREKSI',
  'SPI',
  'KABAG_MARKETING',
  'KABAG_MARKETING_PUSAT_1',
  'KABAG_MARKETING_PUSAT_2',
  'KABAG_OPERASIONAL',
  'PIMPINAN_CABANG',
  'KEPALA_KAS',
  'KASUBAG_KREDIT',
  'KASUBAG_KREDIT_PUSAT_1',
  'KASUBAG_KREDIT_PUSAT_2',
  'KASUBAG_KREDIT_CABANG',
  'KASUBAG_REMEDIAL',
];

export const MO_MINGGUAN_ALLOWED_ROLES = [
  'MO',
  'MARKETING',
  'AO',
  'CS', // CS Cabang (CS+MO)
  ...MO_MINGGUAN_SUPERVISOR_ROLES,
];
