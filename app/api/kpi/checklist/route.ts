import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { getMoHarianAutoEntries, mergeManualWithMoAuto } from '@/lib/moAutoSync';

export const dynamic = 'force-dynamic';

const SUPERVISOR_ROLES = [
  'SUPERADMIN',
  'DIREKTUR',
  'DIREKSI',
  'SPI',
  'KABAG_OPERASIONAL',
  'KABAG_MARKETING',
  'KABAG_KEPATUHAN',
  'KABAG_AUDIT_INTERNAL_SAF',
  'PIMPINAN_CABANG',
  'KEPALA_KAS',
  'KASUBAG_PUSAT',
  'KASUBAG_CABANG',
  'KASUBAG_KREDIT',
  'KASUBAG_KREDIT_PUSAT_1',
  'KASUBAG_KREDIT_PUSAT_2',
  'KASUBAG_KREDIT_CABANG',
  'KASUBAG_REMEDIAL',
];

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const kategoriRole = searchParams.get('kategoriRole') || 'CS_MO';
  const periodeTipe = searchParams.get('periodeTipe') || 'HARIAN';
  const tahun = Number(searchParams.get('tahun')) || new Date().getFullYear();
  const bulan = periodeTipe === 'HARIAN' || periodeTipe === 'MINGGUAN'
    ? Number(searchParams.get('bulan')) || new Date().getMonth() + 1
    : 0;

  const isSupervisor = SUPERVISOR_ROLES.includes(user.role.toUpperCase());
  const requestedUserId = Number(searchParams.get('userId')) || user.id;
  const targetUserId = isSupervisor ? requestedUserId : user.id;

  try {
    const manualEntries = await prisma.kpiChecklistEntry.findMany({
      where: {
        userId: targetUserId,
        kategoriRole,
        periodeTipe,
        tahun,
        bulan,
      },
      select: {
        kegiatanNo: true,
        kolomKe: true,
        status: true,
        catatan: true,
      },
    });

    const entries =
      kategoriRole === 'MO' && periodeTipe === 'HARIAN'
        ? mergeManualWithMoAuto(
            manualEntries,
            await getMoHarianAutoEntries(targetUserId, tahun, bulan)
          )
        : manualEntries;

    return NextResponse.json({ entries, targetUserId });
  } catch (error: any) {
    console.error('Error fetching KPI checklist:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role.toUpperCase() === 'SPI') {
    return NextResponse.json({ error: 'Role SPI hanya memiliki akses lihat (Read-Only).' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { userId, kategoriRole, periodeTipe, tahun, bulan, kegiatanNo, kolomKe, status, catatan } = body;

    if (!kategoriRole || !periodeTipe || !tahun || !kegiatanNo || !kolomKe) {
      return NextResponse.json({ error: 'Parameter checklist tidak lengkap.' }, { status: 400 });
    }

    const isSupervisor = SUPERVISOR_ROLES.includes(user.role.toUpperCase());
    const targetUserId = isSupervisor && userId ? Number(userId) : user.id;
    const normalizedBulan = periodeTipe === 'HARIAN' || periodeTipe === 'MINGGUAN' ? Number(bulan) || 1 : 0;

    if (!status || status === '') {
      await prisma.kpiChecklistEntry.deleteMany({
        where: {
          userId: targetUserId,
          kategoriRole,
          periodeTipe,
          tahun: Number(tahun),
          bulan: normalizedBulan,
          kegiatanNo: Number(kegiatanNo),
          kolomKe: Number(kolomKe),
        },
      });
      return NextResponse.json({ success: true, status: '' });
    }

    const saved = await prisma.kpiChecklistEntry.upsert({
      where: {
        userId_kategoriRole_periodeTipe_tahun_bulan_kegiatanNo_kolomKe: {
          userId: targetUserId,
          kategoriRole,
          periodeTipe,
          tahun: Number(tahun),
          bulan: normalizedBulan,
          kegiatanNo: Number(kegiatanNo),
          kolomKe: Number(kolomKe),
        },
      },
      update: {
        status,
        catatan: catatan !== undefined ? catatan : undefined,
      },
      create: {
        userId: targetUserId,
        kategoriRole,
        periodeTipe,
        tahun: Number(tahun),
        bulan: normalizedBulan,
        kegiatanNo: Number(kegiatanNo),
        kolomKe: Number(kolomKe),
        status,
        catatan: catatan || null,
      },
    });

    return NextResponse.json({ success: true, data: saved });
  } catch (error: any) {
    console.error('Error saving KPI checklist:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
