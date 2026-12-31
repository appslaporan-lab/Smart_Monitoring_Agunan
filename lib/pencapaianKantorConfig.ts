export type WilayahKey = 'PUSAT_1' | 'PUSAT_2' | 'CABANG';

export type KantorKasDef = {
  kode: string;
  nama: string;
  wilayah: WilayahKey;
};

export const WILAYAH_DEFS: { key: WilayahKey; label: string; color: string; bg: string }[] = [
  { key: 'PUSAT_1', label: 'Pusat 1', color: '#1d4ed8', bg: '#eff6ff' },
  { key: 'PUSAT_2', label: 'Pusat 2', color: '#047857', bg: '#ecfdf5' },
  { key: 'CABANG', label: 'Cabang', color: '#b45309', bg: '#fffbeb' },
];

export const KANTOR_KAS_LIST: KantorKasDef[] = [
  // PUSAT 1 (5 Kantor Kas)
  { kode: '01', nama: 'Kas Pusat', wilayah: 'PUSAT_1' },
  { kode: '06', nama: 'Kas Kauman', wilayah: 'PUSAT_1' },
  { kode: '07', nama: 'Kas Ngantru', wilayah: 'PUSAT_1' },
  { kode: '10', nama: 'Kas Ngemplak', wilayah: 'PUSAT_1' },
  { kode: '14', nama: 'Kas Karangrejo', wilayah: 'PUSAT_1' },

  // PUSAT 2 (4 Kantor Kas)
  { kode: '03', nama: 'Kas Ngunut', wilayah: 'PUSAT_2' },
  { kode: '05', nama: 'Kas Kalidawir', wilayah: 'PUSAT_2' },
  { kode: '09', nama: 'Kas Rejotangan', wilayah: 'PUSAT_2' },
  { kode: '12', nama: 'Kas Pucanglaban', wilayah: 'PUSAT_2' },

  // CABANG (5 Kantor Kas)
  { kode: '02', nama: 'Kas Campurdarat', wilayah: 'CABANG' },
  { kode: '04', nama: 'Kas Bandung', wilayah: 'CABANG' },
  { kode: '08', nama: 'Kas Boyolangu', wilayah: 'CABANG' },
  { kode: '13', nama: 'Kas Pakel', wilayah: 'CABANG' },
  { kode: '15', nama: 'Kas Ngentrong', wilayah: 'CABANG' },
];

export type ProdukMetric = {
  target: number;
  capaian: number;
  selisih: number;
  pct: number;
};

export type KantorKasPencapaian = {
  kode: string;
  nama: string;
  wilayah: WilayahKey;
  wilayahLabel: string;
  source: 'MANUAL' | 'KELOLAAN_MO' | 'KOSONG';
  moCount: number;
  kredit: ProdukMetric;
  tabungan: ProdukMetric;
  deposito: ProdukMetric;
  kelolaanMo: {
    kreditTarget: number;
    kreditCapaian: number;
    tabunganTarget: number;
    tabunganCapaian: number;
    depositoTarget: number;
    depositoCapaian: number;
  };
  updatedAt: string | null;
  updatedByNama: string | null;
};

export type WilayahPencapaian = {
  wilayah: WilayahKey;
  label: string;
  kredit: ProdukMetric;
  tabungan: ProdukMetric;
  deposito: ProdukMetric;
  kantorKasList: KantorKasPencapaian[];
};

export type PencapaianDashboardData = {
  tahun: number;
  bulan: number;
  sumber: 'gabungan' | 'kelolaan_mo';
  perWilayah: WilayahPencapaian[];
  perKantorKas: KantorKasPencapaian[];
  grandTotal: {
    kredit: ProdukMetric;
    tabungan: ProdukMetric;
    deposito: ProdukMetric;
  };
  canEdit: boolean;
  isReadOnly: boolean;
};

export function buildProdukMetric(target: number, capaian: number): ProdukMetric {
  const t = Number(target) || 0;
  const c = Number(capaian) || 0;
  const selisih = c - t;
  const pct = t > 0 ? (c / t) * 100 : 0;
  return { target: t, capaian: c, selisih, pct };
}

export function sumProdukMetrics(metrics: ProdukMetric[]): ProdukMetric {
  const totalTarget = metrics.reduce((acc, m) => acc + (m.target || 0), 0);
  const totalCapaian = metrics.reduce((acc, m) => acc + (m.capaian || 0), 0);
  return buildProdukMetric(totalTarget, totalCapaian);
}

export function normalizeSubKantorCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const upper = raw.trim().toUpperCase();
  const tokens = upper.match(/\b\d{2}\b/g);
  if (tokens && tokens.length > 0) {
    return tokens[tokens.length - 1];
  }
  const digits = upper.replace(/\D/g, '');
  if (digits.length > 0 && digits.length <= 2) {
    return digits.padStart(2, '0');
  }
  // Fallback nama kantor kas
  const byName = KANTOR_KAS_LIST.find((k) =>
    upper.includes(k.nama.replace('Kas ', '').toUpperCase())
  );
  return byName ? byName.kode : null;
}

export const BULAN_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const PENCAPAIAN_ALLOWED_ROLES = [
  'SUPERADMIN',
  'DIREKTUR',
  'DIREKSI',
  'PIMPINAN_CABANG',
  'KABAG_OPERASIONAL',
  'KABAG_MARKETING',
  'KABAG_MARKETING_PUSAT_1',
  'KABAG_MARKETING_PUSAT_2',
  'KASUBAG_KREDIT',
  'KASUBAG_KREDIT_PUSAT_1',
  'KASUBAG_KREDIT_PUSAT_2',
  'KASUBAG_KREDIT_CABANG',
  'KASUBAG_PUSAT',
  'KASUBAG_CABANG',
  'KASUBAG_REMEDIAL',
  'KEPALA_KAS',
  'SPI',
];

export const PENCAPAIAN_EDIT_ROLES = PENCAPAIAN_ALLOWED_ROLES.filter((r) => r !== 'SPI');
