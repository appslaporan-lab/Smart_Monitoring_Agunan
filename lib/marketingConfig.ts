export type MarketingKegiatanDef = {
  no: number;
  kode: string;
  label: string;
  kpiMoNo: number; // Nomor baris pada CEK LIST AKTIVITAS HARIAN - MARKETING OFFICER (MO)
  kpiMoLabel: string;
};

export const MARKETING_KEGIATAN_LIST: MarketingKegiatanDef[] = [
  {
    no: 1,
    kode: 'KUNJUNGAN_CALON_DEBITUR',
    label: 'Kunjungan calon debitur',
    kpiMoNo: 1,
    kpiMoLabel: 'KPI Harian No. 1',
  },
  {
    no: 2,
    kode: 'KUNJUNGAN_NASABAH_EKSISTING',
    label: 'Kunjungan nasabah eksisting',
    kpiMoNo: 2,
    kpiMoLabel: 'KPI Harian No. 2',
  },
  {
    no: 3,
    kode: 'KUNJUNGAN_UMKM',
    label: 'Kunjungan pelaku UMKM',
    kpiMoNo: 2,
    kpiMoLabel: 'KPI Harian No. 2',
  },
  {
    no: 4,
    kode: 'PENAWARAN_TABUNGAN',
    label: 'Penawaran produk tabungan',
    kpiMoNo: 5,
    kpiMoLabel: 'KPI Harian No. 5',
  },
  {
    no: 5,
    kode: 'PENAWARAN_DEPOSITO',
    label: 'Penawaran produk deposito',
    kpiMoNo: 6,
    kpiMoLabel: 'KPI Harian No. 6',
  },
  {
    no: 6,
    kode: 'PENAWARAN_KREDIT',
    label: 'Penawaran produk kredit',
    kpiMoNo: 3,
    kpiMoLabel: 'KPI Harian No. 3',
  },
  {
    no: 7,
    kode: 'FOLLOWUP_CALON_NASABAH',
    label: 'Follow-up calon nasabah',
    kpiMoNo: 7,
    kpiMoLabel: 'KPI Harian No. 7',
  },
  {
    no: 8,
    kode: 'PROMOSI_SOSIALISASI',
    label: 'Kegiatan promosi dan sosialisasi',
    kpiMoNo: 7,
    kpiMoLabel: 'KPI Harian No. 7',
  },
];

export const MARKETING_SUPERVISOR_ROLES = [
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

export const MARKETING_MENU_ROLES = [
  'MO',
  'MARKETING',
  'AO',
  'FO',
  'CS',
  ...MARKETING_SUPERVISOR_ROLES,
];
