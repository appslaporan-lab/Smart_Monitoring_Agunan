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
  noa: number;
};

export type NplMetric = {
  osNpl: number;
  noaNpl: number;
  nplPct: number;
  prevOsNpl: number;
  prevNplPct: number;
  deltaOsNpl: number;
  deltaNplPct: number;
  prevOsKredit: number;
  deltaOsKredit: number;
};

export type WarningType = 'OS_TURUN' | 'NPL_NAIK' | 'NPL_TINGGI' | 'MO_TIDAK_PRODUKTIF';

export type WarningItem = {
  id: string;
  scope: 'MO' | 'KANTOR_KAS';
  severity: 'HIGH' | 'MEDIUM';
  type: WarningType;
  targetNama: string;
  userId?: number;
  subKantor: string;
  kantorKasNama: string;
  wilayah: WilayahKey;
  wilayahLabel: string;
  judul: string;
  detail: string;
};

export type MoPencapaianRow = {
  userId: number;
  nama: string;
  role: string;
  subKantor: string;
  kantorKasNama: string;
  wilayah: WilayahKey | null;
  wilayahLabel: string;
  kredit: ProdukMetric;
  tabungan: ProdukMetric;
  deposito: ProdukMetric;
  npl: NplMetric;
  aktivitasBulanIni: number;
  kunjunganBulanIni: number;
  rencanaTerlaksana: number;
  totalAktivitas: number;
  warnings: WarningItem[];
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
  npl: NplMetric;
  kelolaanMo: {
    kreditTarget: number;
    kreditCapaian: number;
    kreditNoa: number;
    kreditNpl: number;
    kreditNplNoa: number;
    tabunganTarget: number;
    tabunganCapaian: number;
    tabunganNoa: number;
    depositoTarget: number;
    depositoCapaian: number;
    depositoNoa: number;
  };
  warnings: WarningItem[];
  updatedAt: string | null;
  updatedByNama: string | null;
};

export type WilayahPencapaian = {
  wilayah: WilayahKey;
  label: string;
  kredit: ProdukMetric;
  tabungan: ProdukMetric;
  deposito: ProdukMetric;
  npl: NplMetric;
  kantorKasList: KantorKasPencapaian[];
};

export type PencapaianDashboardData = {
  tahun: number;
  bulan: number;
  sumber: 'gabungan' | 'kelolaan_mo';
  perWilayah: WilayahPencapaian[];
  perKantorKas: KantorKasPencapaian[];
  perMo: MoPencapaianRow[];
  warnings: WarningItem[];
  warningSummary: {
    total: number;
    osTurun: number;
    nplNaik: number;
    nplTinggi: number;
    moTidakProduktif: number;
  };
  grandTotal: {
    kredit: ProdukMetric;
    tabungan: ProdukMetric;
    deposito: ProdukMetric;
    npl: NplMetric;
  };
  canEdit: boolean;
  isReadOnly: boolean;
};

export function buildProdukMetric(target: number, capaian: number, noa = 0): ProdukMetric {
  const t = Number(target) || 0;
  const c = Number(capaian) || 0;
  const selisih = c - t;
  const pct = t > 0 ? (c / t) * 100 : 0;
  return { target: t, capaian: c, selisih, pct, noa: Math.round(Number(noa) || 0) };
}

export function buildNplMetric(
  osKredit: number,
  osNpl: number,
  noaNpl: number,
  prevOsKredit: number,
  prevOsNpl: number
): NplMetric {
  const curOs = Number(osKredit) || 0;
  const curNpl = Number(osNpl) || 0;
  const pOs = Number(prevOsKredit) || 0;
  const pNpl = Number(prevOsNpl) || 0;
  const nplPct = curOs > 0 ? (curNpl / curOs) * 100 : 0;
  const prevNplPct = pOs > 0 ? (pNpl / pOs) * 100 : 0;
  return {
    osNpl: curNpl,
    noaNpl: Math.round(Number(noaNpl) || 0),
    nplPct,
    prevOsNpl: pNpl,
    prevNplPct,
    deltaOsNpl: pNpl > 0 || curNpl > 0 ? curNpl - pNpl : 0,
    deltaNplPct: pOs > 0 ? nplPct - prevNplPct : 0,
    prevOsKredit: pOs,
    deltaOsKredit: pOs > 0 ? curOs - pOs : 0,
  };
}

export function sumProdukMetrics(metrics: ProdukMetric[]): ProdukMetric {
  const totalTarget = metrics.reduce((acc, m) => acc + (m.target || 0), 0);
  const totalCapaian = metrics.reduce((acc, m) => acc + (m.capaian || 0), 0);
  const totalNoa = metrics.reduce((acc, m) => acc + (m.noa || 0), 0);
  return buildProdukMetric(totalTarget, totalCapaian, totalNoa);
}

export function sumNplMetrics(
  items: { kredit: ProdukMetric; npl: NplMetric }[]
): NplMetric {
  const totalOs = items.reduce((acc, x) => acc + (x.kredit.capaian || 0), 0);
  const totalNpl = items.reduce((acc, x) => acc + (x.npl.osNpl || 0), 0);
  const totalNoaNpl = items.reduce((acc, x) => acc + (x.npl.noaNpl || 0), 0);
  const totalPrevOs = items.reduce((acc, x) => acc + (x.npl.prevOsKredit || 0), 0);
  const totalPrevNpl = items.reduce((acc, x) => acc + (x.npl.prevOsNpl || 0), 0);
  return buildNplMetric(totalOs, totalNpl, totalNoaNpl, totalPrevOs, totalPrevNpl);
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

// Target Kantor Kas hanya boleh diisi oleh Superadmin, Pimpinan Cabang, atau Kabag/Kasubag Kredit
export const TARGET_KANTOR_KAS_EDIT_ROLES = [
  'SUPERADMIN',
  'PIMPINAN_CABANG',
  'KABAG_KREDIT',
  'KABAG_MARKETING',
  'KABAG_MARKETING_PUSAT_1',
  'KABAG_MARKETING_PUSAT_2',
  'KASUBAG_KREDIT',
  'KASUBAG_KREDIT_PUSAT_1',
  'KASUBAG_KREDIT_PUSAT_2',
  'KASUBAG_KREDIT_CABANG',
];

export function canEditTargetForWilayah(role: string, wilayah: WilayahKey): boolean {
  const r = role.toUpperCase();
  if (!TARGET_KANTOR_KAS_EDIT_ROLES.includes(r)) return false;
  if (r === 'SUPERADMIN' || r === 'KABAG_KREDIT' || r === 'KABAG_MARKETING' || r === 'KASUBAG_KREDIT') {
    return true;
  }
  if (r === 'PIMPINAN_CABANG' || r === 'KASUBAG_KREDIT_CABANG') {
    return wilayah === 'CABANG';
  }
  if (r === 'KABAG_MARKETING_PUSAT_1' || r === 'KASUBAG_KREDIT_PUSAT_1') {
    return wilayah === 'PUSAT_1';
  }
  if (r === 'KABAG_MARKETING_PUSAT_2' || r === 'KASUBAG_KREDIT_PUSAT_2') {
    return wilayah === 'PUSAT_2';
  }
  return false;
}
