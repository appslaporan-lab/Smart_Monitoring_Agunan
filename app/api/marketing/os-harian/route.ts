import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { KELOLAAN_SUPERVISOR_ROLES } from '@/lib/kelolaanConfig';
import { normalizeSubKantorCode } from '@/lib/pencapaianKantorConfig';
import {
  computeOsMingguanData,
  dispatchWeeklyOsWarnings,
  getMingguKeFromDateStr,
  syncOsHarianToKelolaanBulanan,
} from '@/lib/osHarianServer';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const now = new Date();
  const tahun = Number(searchParams.get('tahun')) || now.getFullYear();
  const bulan = Math.min(12, Math.max(1, Number(searchParams.get('bulan')) || now.getMonth() + 1));
  const roleUpper = user.role.toUpperCase();
  const isSupervisor = KELOLAAN_SUPERVISOR_ROLES.includes(roleUpper);
  const requestedUserId = Number(searchParams.get('userId')) || user.id;
  const targetUserId = isSupervisor ? requestedUserId : user.id;

  try {
    const [rollup, myDailyLogs] = await Promise.all([
      computeOsMingguanData(tahun, bulan),
      prisma.osHarianMO.findMany({
        where: { userId: targetUserId, tahun, bulan },
        orderBy: { tanggal: 'desc' },
      }),
    ]);

    return NextResponse.json({
      ...rollup,
      myDailyLogs,
      isSupervisor,
      isReadOnly: roleUpper === 'SPI',
    });
  } catch (error: any) {
    console.error('Error loading OS Harian & Mingguan:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal memuat data OS Harian & Mingguan.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const roleUpper = user.role.toUpperCase();
  if (roleUpper === 'SPI') {
    return NextResponse.json(
      { error: 'Role SPI hanya memiliki akses lihat (Read-Only).' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const tanggal = String(body.tanggal || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
      return NextResponse.json(
        { error: 'Format tanggal harus YYYY-MM-DD.' },
        { status: 400 }
      );
    }

    const isSupervisor = KELOLAAN_SUPERVISOR_ROLES.includes(roleUpper);
    const targetUserId = isSupervisor && body.userId ? Number(body.userId) : user.id;

    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, subKantor: true },
    });
    if (!targetUser) {
      return NextResponse.json({ error: 'User MO tidak ditemukan.' }, { status: 404 });
    }

    const [yrStr, moStr] = tanggal.split('-');
    const tahun = Number(yrStr);
    const bulan = Number(moStr);
    const mingguKe = getMingguKeFromDateStr(tanggal);
    const subKantor = normalizeSubKantorCode(targetUser.subKantor) || targetUser.subKantor || '01';

    const saved = await prisma.osHarianMO.upsert({
      where: { userId_tanggal: { userId: targetUserId, tanggal } },
      update: {
        tahun,
        bulan,
        mingguKe,
        subKantor,
        kreditOs: Number(body.kreditOs) || 0,
        kreditNoa: Math.round(Number(body.kreditNoa) || 0),
        kreditOsNpl: Number(body.kreditOsNpl) || 0,
        kreditNplNoa: Math.round(Number(body.kreditNplNoa) || 0),
        tabunganOs: Number(body.tabunganOs) || 0,
        tabunganNoa: Math.round(Number(body.tabunganNoa) || 0),
        depositoOs: Number(body.depositoOs) || 0,
        depositoNoa: Math.round(Number(body.depositoNoa) || 0),
        catatan: body.catatan ? String(body.catatan) : null,
      },
      create: {
        userId: targetUserId,
        tanggal,
        tahun,
        bulan,
        mingguKe,
        subKantor,
        kreditOs: Number(body.kreditOs) || 0,
        kreditNoa: Math.round(Number(body.kreditNoa) || 0),
        kreditOsNpl: Number(body.kreditOsNpl) || 0,
        kreditNplNoa: Math.round(Number(body.kreditNplNoa) || 0),
        tabunganOs: Number(body.tabunganOs) || 0,
        tabunganNoa: Math.round(Number(body.tabunganNoa) || 0),
        depositoOs: Number(body.depositoOs) || 0,
        depositoNoa: Math.round(Number(body.depositoNoa) || 0),
        catatan: body.catatan ? String(body.catatan) : null,
      },
    });

    // Akumulasi otomatis: Harian -> Mingguan -> Bulanan (sync ke KelolaanTahunan)
    await syncOsHarianToKelolaanBulanan(targetUserId, tahun, bulan);

    // Cek perkembangan mingguan & kirim warning otomatis ke atasan jika OS turun / NPL naik
    const rollup = await computeOsMingguanData(tahun, bulan);
    const criticalWarnings = rollup.warnings.filter(
      (w) => w.type === 'OS_TURUN_MINGGUAN' || w.type === 'NPL_NAIK_MINGGUAN'
    );
    const notif = await dispatchWeeklyOsWarnings(criticalWarnings, tahun, bulan);

    return NextResponse.json({
      success: true,
      record: saved,
      notificationsSent: notif.sentCount,
    });
  } catch (error: any) {
    console.error('Error saving OS Harian MO:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal menyimpan OS Harian.' },
      { status: 500 }
    );
  }
}
