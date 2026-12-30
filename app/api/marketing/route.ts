import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import {
  MARKETING_KEGIATAN_LIST,
  MARKETING_SUPERVISOR_ROLES,
} from '@/lib/marketingConfig';
import { getWibDateParts } from '@/lib/absensi';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const wib = getWibDateParts();
  const tanggal = searchParams.get('tanggal') || wib.tanggal; // YYYY-MM-DD
  const bulan = searchParams.get('bulan') || tanggal.slice(0, 7); // YYYY-MM

  const isSupervisor = MARKETING_SUPERVISOR_ROLES.includes(user.role.toUpperCase());
  const requestedUserId = Number(searchParams.get('userId')) || user.id;
  const targetUserId = isSupervisor ? requestedUserId : user.id;

  try {
    const [dailyRows, monthlyRows] = await Promise.all([
      prisma.aktivitasMarketingHarian.findMany({
        where: { userId: targetUserId, tanggal },
      }),
      prisma.aktivitasMarketingHarian.findMany({
        where: {
          userId: targetUserId,
          tanggal: { startsWith: bulan },
        },
        orderBy: [{ tanggal: 'desc' }],
      }),
    ]);

    const dailyMap: Record<
      string,
      { target: number; realisasi: number; hasilTindakLanjut: string }
    > = {};
    for (const def of MARKETING_KEGIATAN_LIST) {
      const found = dailyRows.find((r) => r.jenisKegiatan === def.kode);
      dailyMap[def.kode] = {
        target: found?.target || 0,
        realisasi: found?.realisasi || 0,
        hasilTindakLanjut: found?.hasilTindakLanjut || '',
      };
    }

    // Rekap bulanan per jenis kegiatan
    const monthlySummary = MARKETING_KEGIATAN_LIST.map((def) => {
      const matching = monthlyRows.filter((r) => r.jenisKegiatan === def.kode);
      const totalTarget = matching.reduce((s, r) => s + (r.target || 0), 0);
      const totalRealisasi = matching.reduce((s, r) => s + (r.realisasi || 0), 0);
      const pct = totalTarget > 0 ? Math.round((totalRealisasi / totalTarget) * 1000) / 10 : 0;
      const catatanTerbaru = matching.find((r) => r.hasilTindakLanjut)?.hasilTindakLanjut || '-';
      return {
        ...def,
        totalTarget,
        totalRealisasi,
        pct,
        jumlahHariAktif: matching.filter((r) => r.realisasi > 0 || r.target > 0).length,
        catatanTerbaru,
      };
    });

    return NextResponse.json({
      tanggal,
      bulan,
      targetUserId,
      dailyMap,
      monthlySummary,
      monthlyRows,
    });
  } catch (error: any) {
    console.error('Error loading marketing activities:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal memuat data aktivitas marketing.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role.toUpperCase() === 'SPI') {
    return NextResponse.json(
      { error: 'Role SPI hanya memiliki akses lihat (Read-Only).' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const { userId, tanggal, items } = body;

    if (!tanggal || !items || typeof items !== 'object') {
      return NextResponse.json(
        { error: 'Tanggal dan data kegiatan wajib diisi.' },
        { status: 400 }
      );
    }

    const isSupervisor = MARKETING_SUPERVISOR_ROLES.includes(user.role.toUpperCase());
    const targetUserId = isSupervisor && userId ? Number(userId) : user.id;

    const ops = MARKETING_KEGIATAN_LIST.map((def) => {
      const row = items[def.kode] || {};
      const target = Math.max(0, Number(row.target) || 0);
      const realisasi = Math.max(0, Number(row.realisasi) || 0);
      const hasilTindakLanjut = String(row.hasilTindakLanjut || '').trim() || null;

      return prisma.aktivitasMarketingHarian.upsert({
        where: {
          userId_tanggal_jenisKegiatan: {
            userId: targetUserId,
            tanggal,
            jenisKegiatan: def.kode,
          },
        },
        update: {
          target,
          realisasi,
          hasilTindakLanjut,
        },
        create: {
          userId: targetUserId,
          tanggal,
          jenisKegiatan: def.kode,
          target,
          realisasi,
          hasilTindakLanjut,
        },
      });
    });

    await prisma.$transaction(ops);

    return NextResponse.json({
      success: true,
      message: 'Aktivitas Marketing tersimpan & otomatis terekap ke KPI Cek List Harian MO.',
    });
  } catch (error: any) {
    console.error('Error saving marketing activities:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal menyimpan aktivitas marketing.' },
      { status: 500 }
    );
  }
}
