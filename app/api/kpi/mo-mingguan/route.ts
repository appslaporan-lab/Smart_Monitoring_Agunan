import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import {
  MO_MINGGUAN_SUPERVISOR_ROLES,
  emptyDanaData,
  emptyKegiatanData,
  emptyKreditData,
  emptyKualitasData,
  emptyPenagihanData,
  getPrevWeekPeriod,
  hitungNplGross,
  hitungPersen,
  type DanaMingguanData,
  type KegiatanMingguanData,
  type KreditMingguanData,
  type KualitasMingguanData,
  type PenagihanMingguanData,
} from '@/lib/moMingguanConfig';

export const dynamic = 'force-dynamic';

function safeParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const tahun = Number(searchParams.get('tahun')) || new Date().getFullYear();
  const bulan = Number(searchParams.get('bulan')) || new Date().getMonth() + 1;
  const mingguKe = Math.min(5, Math.max(1, Number(searchParams.get('mingguKe')) || 1));

  const isSupervisor = MO_MINGGUAN_SUPERVISOR_ROLES.includes(user.role.toUpperCase());
  const requestedUserId = Number(searchParams.get('userId')) || user.id;
  const targetUserId = isSupervisor ? requestedUserId : user.id;

  const prev = getPrevWeekPeriod(tahun, bulan, mingguKe);

  try {
    const [currentRec, prevRec, allWeekRecs] = await Promise.all([
      prisma.laporanMingguanMO.findUnique({
        where: {
          userId_tahun_bulan_mingguKe: {
            userId: targetUserId,
            tahun,
            bulan,
            mingguKe,
          },
        },
      }),
      prisma.laporanMingguanMO.findUnique({
        where: {
          userId_tahun_bulan_mingguKe: {
            userId: targetUserId,
            tahun: prev.tahun,
            bulan: prev.bulan,
            mingguKe: prev.mingguKe,
          },
        },
      }),
      prisma.laporanMingguanMO.findMany({
        where: { tahun, bulan, mingguKe },
        include: {
          user: { select: { id: true, nama: true, role: true, subKantor: true } },
        },
        orderBy: { user: { nama: 'asc' } },
      }),
    ]);

    const current = {
      exists: Boolean(currentRec),
      kreditData: safeParse<KreditMingguanData>(currentRec?.kreditData, emptyKreditData()),
      danaData: safeParse<DanaMingguanData>(currentRec?.danaData, emptyDanaData()),
      kegiatanData: safeParse<KegiatanMingguanData>(currentRec?.kegiatanData, emptyKegiatanData()),
      kualitasData: safeParse<KualitasMingguanData>(currentRec?.kualitasData, emptyKualitasData()),
      penagihanData: safeParse<PenagihanMingguanData>(currentRec?.penagihanData, emptyPenagihanData()),
      catatan: currentRec?.catatan || '',
      updatedAt: currentRec?.updatedAt || null,
    };

    const previous = {
      exists: Boolean(prevRec),
      period: prev,
      kreditData: safeParse<KreditMingguanData>(prevRec?.kreditData, emptyKreditData()),
      danaData: safeParse<DanaMingguanData>(prevRec?.danaData, emptyDanaData()),
      kegiatanData: safeParse<KegiatanMingguanData>(prevRec?.kegiatanData, emptyKegiatanData()),
      kualitasData: safeParse<KualitasMingguanData>(prevRec?.kualitasData, emptyKualitasData()),
      penagihanData: safeParse<PenagihanMingguanData>(prevRec?.penagihanData, emptyPenagihanData()),
    };

    // Rekap perbandingan antar MO / AO (Tabel 5 dari lampiran)
    const rekapAo = allWeekRecs.map((rec) => {
      const kr = safeParse<KreditMingguanData>(rec.kreditData, emptyKreditData());
      const dn = safeParse<DanaMingguanData>(rec.danaData, emptyDanaData());
      const kg = safeParse<KegiatanMingguanData>(rec.kegiatanData, emptyKegiatanData());
      const kl = safeParse<KualitasMingguanData>(rec.kualitasData, emptyKualitasData());
      const pn = safeParse<PenagihanMingguanData>(rec.penagihanData, emptyPenagihanData());

      const targetKredit = Number(kr.realisasiPencairan.target) || 0;
      const realisasiKredit = Number(kr.realisasiPencairan.realisasi) || 0;
      const nasabahBaru =
        (Number(dn.nasabahTabunganBaru.realisasi) || 0) +
        (Number(dn.nasabahDepositoBaru.realisasi) || 0) +
        (Number(kr.jumlahDebiturPencairan.realisasi) || 0);
      const totalPenagihan =
        (Number(pn.penagihanMenunggak.nominal) || 0) +
        (Number(pn.penyelesaianTunggakan.nominal) || 0);

      return {
        userId: rec.userId,
        namaAo: rec.user.nama,
        role: rec.user.role,
        subKantor: rec.user.subKantor,
        targetKredit,
        realisasiKredit,
        pencapaianKreditPct: hitungPersen(realisasiKredit, targetKredit),
        nasabahBaru,
        targetKunjunganDebitur: Number(kg.kunjunganCalonDebitur.target) || 0,
        realisasiKunjunganDebitur: Number(kg.kunjunganCalonDebitur.realisasi) || 0,
        penagihanNominal: totalPenagihan,
        nplGrossPct: hitungNplGross(kl),
      };
    });

    return NextResponse.json({
      tahun,
      bulan,
      mingguKe,
      targetUserId,
      current,
      previous,
      rekapAo,
    });
  } catch (error: any) {
    console.error('Error loading MO weekly report:', error);
    return NextResponse.json({ error: error.message || 'Gagal memuat laporan mingguan MO.' }, { status: 500 });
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
    const {
      userId,
      tahun,
      bulan,
      mingguKe,
      kreditData,
      danaData,
      kegiatanData,
      kualitasData,
      penagihanData,
      catatan,
    } = body;

    if (!tahun || !bulan || !mingguKe) {
      return NextResponse.json({ error: 'Periode tahun, bulan, dan minggu wajib diisi.' }, { status: 400 });
    }

    const isSupervisor = MO_MINGGUAN_SUPERVISOR_ROLES.includes(user.role.toUpperCase());
    const targetUserId = isSupervisor && userId ? Number(userId) : user.id;

    const saved = await prisma.laporanMingguanMO.upsert({
      where: {
        userId_tahun_bulan_mingguKe: {
          userId: targetUserId,
          tahun: Number(tahun),
          bulan: Number(bulan),
          mingguKe: Number(mingguKe),
        },
      },
      update: {
        kreditData: JSON.stringify(kreditData || emptyKreditData()),
        danaData: JSON.stringify(danaData || emptyDanaData()),
        kegiatanData: JSON.stringify(kegiatanData || emptyKegiatanData()),
        kualitasData: JSON.stringify(kualitasData || emptyKualitasData()),
        penagihanData: JSON.stringify(penagihanData || emptyPenagihanData()),
        catatan: catatan?.trim() || null,
      },
      create: {
        userId: targetUserId,
        tahun: Number(tahun),
        bulan: Number(bulan),
        mingguKe: Number(mingguKe),
        kreditData: JSON.stringify(kreditData || emptyKreditData()),
        danaData: JSON.stringify(danaData || emptyDanaData()),
        kegiatanData: JSON.stringify(kegiatanData || emptyKegiatanData()),
        kualitasData: JSON.stringify(kualitasData || emptyKualitasData()),
        penagihanData: JSON.stringify(penagihanData || emptyPenagihanData()),
        catatan: catatan?.trim() || null,
      },
    });

    return NextResponse.json({ success: true, record: saved });
  } catch (error: any) {
    console.error('Error saving MO weekly report:', error);
    return NextResponse.json({ error: error.message || 'Gagal menyimpan laporan mingguan MO.' }, { status: 500 });
  }
}
