export type KelolaanRow = {
  bulanIndex: number; // 0 = Des (tahun-1), 1..12 = Jan..Des (tahun)
  kreditTarget: number;
  kreditOs: number;
  kreditNoa?: number;
  kreditOsNpl: number;
  kreditNplNoa?: number;
  depositoTarget: number;
  depositoOs: number;
  depositoNoa?: number;
  tabunganTarget: number;
  tabunganOs: number;
  tabunganNoa?: number;
};

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getKelolaanMonthLabel(tahun: number, bulanIndex: number): string {
  if (bulanIndex === 0) {
    return `Dec-${String(tahun - 1).slice(-2)}`;
  }
  return `${SHORT_MONTHS[bulanIndex - 1]}-${String(tahun).slice(-2)}`;
}

export function createEmptyKelolaanRows(): KelolaanRow[] {
  return Array.from({ length: 13 }, (_, idx) => ({
    bulanIndex: idx,
    kreditTarget: 0,
    kreditOs: 0,
    kreditOsNpl: 0,
    depositoTarget: 0,
    depositoOs: 0,
    tabunganTarget: 0,
    tabunganOs: 0,
  }));
}

export function normalizeKelolaanRows(raw: string | null | undefined): KelolaanRow[] {
  const base = createEmptyKelolaanRows();
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return base;
    return base.map((defRow, idx) => {
      const found = parsed.find((r: any) => Number(r?.bulanIndex) === idx) || parsed[idx];
      if (!found) return defRow;
      return {
        bulanIndex: idx,
        kreditTarget: Number(found.kreditTarget) || 0,
        kreditOs: Number(found.kreditOs) || 0,
        kreditNoa: Number(found.kreditNoa) || 0,
        kreditOsNpl: Number(found.kreditOsNpl) || 0,
        kreditNplNoa: Number(found.kreditNplNoa) || 0,
        depositoTarget: Number(found.depositoTarget) || 0,
        depositoOs: Number(found.depositoOs) || 0,
        depositoNoa: Number(found.depositoNoa) || 0,
        tabunganTarget: Number(found.tabunganTarget) || 0,
        tabunganOs: Number(found.tabunganOs) || 0,
        tabunganNoa: Number(found.tabunganNoa) || 0,
      };
    });
  } catch {
    return base;
  }
}

export function calcPct(os: number, target: number): number {
  if (!target || target <= 0) return 0;
  return (os / target) * 100;
}

export function calcNplPct(npl: number, os: number): number {
  if (!os || os <= 0) return 0;
  return (npl / os) * 100;
}

export function calcAvgPct(rows: KelolaanRow[], field: 'kredit' | 'deposito' | 'tabungan'): number {
  const activeMonths = rows.filter((r) => r.bulanIndex >= 1 && r.bulanIndex <= 12);
  if (activeMonths.length === 0) return 0;
  const sum = activeMonths.reduce((acc, r) => {
    if (field === 'kredit') return acc + calcPct(r.kreditOs, r.kreditTarget);
    if (field === 'deposito') return acc + calcPct(r.depositoOs, r.depositoTarget);
    return acc + calcPct(r.tabunganOs, r.tabunganTarget);
  }, 0);
  return sum / activeMonths.length;
}

export function fmtPctId(val: number): string {
  return `${val.toFixed(2).replace('.', ',')}%`;
}

export const KELOLAAN_SUPERVISOR_ROLES = [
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

// Hanya atasan langsung MO (bukan MO/FO/CS sendiri dan bukan SPI) yang boleh mengisi/mengubah Target MO
export const KELOLAAN_TARGET_EDIT_ROLES = KELOLAAN_SUPERVISOR_ROLES.filter(
  (r) => r !== 'SPI'
);
