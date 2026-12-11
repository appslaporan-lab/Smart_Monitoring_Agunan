import { prisma } from '@/lib/prisma';
import { getKantorGroup, SUB_KANTOR_NAMES } from '@/lib/kantor';

export const SUBROGASI_ROLES = [
  'SUPERADMIN',
  'KASUBAG_REMEDIAL',
  'ADM_KREDIT_PUSAT',
  'ADM_KREDIT_CABANG',
  'KASUBAG_PUSAT',
  'KASUBAG_CABANG',
  'KASUBAG_KREDIT',
  'KASUBAG_KREDIT_PUSAT_1',
  'KASUBAG_KREDIT_PUSAT_2',
  'KASUBAG_KREDIT_CABANG',
  'KEPALA_KAS',
  'KABAG_OPERASIONAL',
  'KABAG_MARKETING',
  'KABAG_MARKETING_PUSAT_1',
  'KABAG_MARKETING_PUSAT_2',
  'PIMPINAN_CABANG',
  'DIREKTUR',
  'DIREKSI',
  'AKUNTING_PUSAT',
  'TELLER',
  'MO',
  'MARKETING',
  'AO',
  'SPI',
];

export const KANTOR_KAS_OPTIONS = [
  { code: '01', name: 'Kas Pusat', group: 'PUSAT_1' },
  { code: '02', name: 'Kas Campurdarat', group: 'CABANG' },
  { code: '03', name: 'Kas Ngunut', group: 'PUSAT_2' },
  { code: '04', name: 'Kas Bandung', group: 'CABANG' },
  { code: '05', name: 'Kas Kalidawir', group: 'PUSAT_2' },
  { code: '06', name: 'Kas Kauman', group: 'PUSAT_1' },
  { code: '07', name: 'Kas Ngantru', group: 'PUSAT_1' },
  { code: '08', name: 'Kas Boyolangu', group: 'CABANG' },
  { code: '09', name: 'Kas Rejotangan', group: 'PUSAT_2' },
  { code: '10', name: 'Kas Ngemplak', group: 'PUSAT_1' },
  { code: '12', name: 'Kas Pucanglaban', group: 'PUSAT_2' },
  { code: '13', name: 'Kas Pakel', group: 'CABANG' },
  { code: '14', name: 'Kas Karangrejo', group: 'PUSAT_1' },
  { code: '15', name: 'Kas Ngentrong', group: 'CABANG' },
];

export function canViewSubrogasi(role: string | null | undefined): boolean {
  if (!role) return false;
  return SUBROGASI_ROLES.includes(role.toUpperCase());
}

export function canWriteSubrogasi(role: string | null | undefined): boolean {
  if (!role) return false;
  const r = role.toUpperCase();
  if (r === 'SPI') return false;
  return SUBROGASI_ROLES.includes(r);
}

export function extractSubKantorCode(raw: string | null | undefined): string {
  if (!raw) return '01';
  const trimmed = raw.trim();
  const tokens = trimmed.match(/\b\d{2}\b/g);
  if (tokens && tokens.length > 0) {
    return tokens[tokens.length - 1];
  }
  // Match by name in SUB_KANTOR_NAMES
  const upper = trimmed.toUpperCase();
  for (const [code, name] of Object.entries(SUB_KANTOR_NAMES)) {
    if (upper.includes(name.replace('Kas ', '').toUpperCase())) {
      return code;
    }
  }
  return trimmed;
}

export function computeNasabahSummary(nasabah: any) {
  const angsurans: any[] = nasabah.angsurans || [];

  let pokokAsli = 0;
  let bungaAsli = 0;
  let dendaAsli = 0;
  let totalBayarAsli = 0;
  let countAsli = 0;

  let pokokSubro = 0;
  let bungaSubro = 0;
  let dendaSubro = 0;
  let totalBayarSubro = 0;
  let countSubro = 0;

  for (const a of angsurans) {
    if (a.jenisAngsuran === 'ASLI') {
      pokokAsli += Number(a.pokok) || 0;
      bungaAsli += Number(a.bunga) || 0;
      dendaAsli += Number(a.denda) || 0;
      totalBayarAsli += Number(a.totalBayar) || 0;
      countAsli += 1;
    } else if (a.jenisAngsuran === 'SUBRO') {
      pokokSubro += Number(a.pokok) || 0;
      bungaSubro += Number(a.bunga) || 0;
      dendaSubro += Number(a.denda) || 0;
      totalBayarSubro += Number(a.totalBayar) || 0;
      countSubro += 1;
    }
  }

  const kewajibanAsli = Number(nasabah.kewajibanAsli) || 0;
  const kewajibanSubro = Number(nasabah.kewajibanSubro) || 0;
  const sisaAsli = Math.max(0, kewajibanAsli - pokokAsli);
  const sisaSubro = Math.max(0, kewajibanSubro - pokokSubro);

  return {
    ...nasabah,
    pokokAsli,
    bungaAsli,
    dendaAsli,
    totalBayarAsli,
    sisaAsli,
    countAsli,
    pokokSubro,
    bungaSubro,
    dendaSubro,
    totalBayarSubro,
    sisaSubro,
    countSubro,
    totalSisaKewajiban: sisaAsli + sisaSubro,
  };
}

/**
 * Recalculate sisaKewajibanSetelah chronologically for a debtor & update status (AKTIF/LUNAS).
 */
export async function recalculateNasabahSubrogasi(nasabahSubrogasiId: number) {
  const nasabah = await prisma.nasabahSubrogasi.findUnique({
    where: { id: nasabahSubrogasiId },
    include: {
      angsurans: {
        orderBy: [{ tanggalBayar: 'asc' }, { id: 'asc' }],
      },
    },
  });

  if (!nasabah) return null;

  let runningPokokAsli = 0;
  let runningPokokSubro = 0;

  for (const ang of nasabah.angsurans) {
    let sisaSetelah = 0;
    if (ang.jenisAngsuran === 'ASLI') {
      runningPokokAsli += Number(ang.pokok) || 0;
      sisaSetelah = Math.max(0, (Number(nasabah.kewajibanAsli) || 0) - runningPokokAsli);
    } else {
      runningPokokSubro += Number(ang.pokok) || 0;
      sisaSetelah = Math.max(0, (Number(nasabah.kewajibanSubro) || 0) - runningPokokSubro);
    }

    if (ang.sisaKewajibanSetelah !== sisaSetelah) {
      await prisma.angsuranSubrogasi.update({
        where: { id: ang.id },
        data: { sisaKewajibanSetelah: sisaSetelah },
      });
    }
  }

  const sisaAsli = Math.max(0, (Number(nasabah.kewajibanAsli) || 0) - runningPokokAsli);
  const sisaSubro = Math.max(0, (Number(nasabah.kewajibanSubro) || 0) - runningPokokSubro);
  const hasKewajiban = (Number(nasabah.kewajibanAsli) || 0) + (Number(nasabah.kewajibanSubro) || 0) > 0;
  const newStatus = hasKewajiban && sisaAsli <= 0 && sisaSubro <= 0 ? 'LUNAS' : 'AKTIF';

  if (nasabah.status !== newStatus) {
    await prisma.nasabahSubrogasi.update({
      where: { id: nasabahSubrogasiId },
      data: { status: newStatus },
    });
  }

  return { sisaAsli, sisaSubro, status: newStatus };
}

export function resolveKantorGroup(subKantor: string | null | undefined): string {
  return getKantorGroup(subKantor) || 'CABANG';
}
