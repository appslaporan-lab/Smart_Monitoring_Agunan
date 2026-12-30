import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { SUB_KANTOR_NAMES, getSubKantorName } from '@/lib/kantor';
import { getWibDateParts, KUOTA_CUTI_TAHUNAN_DEFAULT } from '@/lib/absensi';

export const dynamic = 'force-dynamic';

const SUPERVISOR_ROLES = [
  'SUPERADMIN',
  'DIREKTUR',
  'DIREKSI',
  'SPI',
  'KABAG_OPERASIONAL',
  'PIMPINAN_CABANG',
  'KEPALA_KAS',
  'KASUBAG_PUSAT',
  'KASUBAG_CABANG',
];

function extractSubCode(val: string | null | undefined): string | null {
  if (!val) return null;
  const s = val.trim().toUpperCase();
  const tokens = s.match(/\b\d{2}\b/g);
  if (tokens && tokens.length > 0) return tokens[tokens.length - 1];
  for (const [code, name] of Object.entries(SUB_KANTOR_NAMES)) {
    const cleanName = name.toUpperCase().replace(/^KAS\s+/, '');
    if (s.includes(cleanName)) return code;
  }
  return null;
}

function isNonTunaiKegiatan(kegiatan: string): boolean {
  const k = (kegiatan || '').toUpperCase();
  return (
    k.includes('NON TUNAI') ||
    k.includes('OVERBOOKING') ||
    k.includes('PINDAH BUKU') ||
    k.includes('PEMINDAHBUKUAN') ||
    k.includes('TRANSFER') ||
    k.includes('RAB')
  );
}

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const wib = getWibDateParts();
  const tahun = Number(searchParams.get('tahun')) || wib.year;
  const bulan = Number(searchParams.get('bulan')) || wib.monthNum;

  const isSupervisor = SUPERVISOR_ROLES.includes(user.role.toUpperCase());
  const requestedUserId = Number(searchParams.get('userId')) || user.id;
  const targetUserId = isSupervisor ? requestedUserId : user.id;

  const startDate = new Date(Date.UTC(tahun, bulan - 1, 1));
  const endDate = new Date(Date.UTC(tahun, bulan, 1));

  try {
    const [
      targetUser,
      perfMonth,
      rabDoneMonth,
      rabPendingAll,
      kesalahanMonth,
      checklistToday,
      absensiToday,
      cutiApprovedYear,
      kpiBulanan,
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, nama: true, role: true, kantor: true, subKantor: true },
      }),
      prisma.performaKaryawan.findMany({
        where: {
          userId: targetUserId,
          tanggal: { gte: startDate, lt: endDate },
        },
        orderBy: { tanggal: 'asc' },
      }),
      prisma.pengajuanRab.findMany({
        where: {
          status: 'SUDAH_INPUT',
          waktuTeller: { gte: startDate, lt: endDate },
        },
        select: {
          id: true,
          subKantor: true,
          tellerId: true,
          waktuTeller: true,
          nominal: true,
        },
      }),
      prisma.pengajuanRab.findMany({
        where: { status: 'MENUNGGU_INPUT_TELLER' },
        select: { id: true, subKantor: true, nominal: true },
      }),
      prisma.rekapKesalahanTeller.findMany({
        where: {
          userId: targetUserId,
          tanggal: { gte: startDate, lt: endDate },
        },
      }),
      prisma.kpiChecklistEntry.findMany({
        where: {
          userId: targetUserId,
          kategoriRole: 'TELLER',
          periodeTipe: 'HARIAN',
          tahun: wib.year,
          bulan: wib.monthNum,
          kolomKe: wib.dayNum,
        },
        select: { status: true },
      }),
      prisma.absensiLog.findMany({
        where: { userId: targetUserId, tanggal: wib.tanggal },
        orderBy: { waktuServer: 'asc' },
      }),
      prisma.pengajuanCuti.findMany({
        where: {
          userId: targetUserId,
          potongTahunan: true,
          status: 'APPROVED',
          tanggalMulai: { startsWith: String(tahun) },
        },
        select: { jumlahHari: true },
      }),
      prisma.kpiBulananPenilaian.findUnique({
        where: {
          userId_kategoriRole_tahun_bulan: {
            userId: targetUserId,
            kategoriRole: 'TELLER',
            tahun,
            bulan,
          },
        },
      }),
    ]);

    const userSubCode = extractSubCode(targetUser?.subKantor);

    // Filter RAB sesuai Kantor Kas masing-masing Teller
    const matchedRabDone = rabDoneMonth.filter((r) => {
      if (userSubCode) return extractSubCode(r.subKantor) === userSubCode;
      return r.tellerId === targetUserId;
    });

    const matchedRabPending = rabPendingAll.filter((r) => {
      if (userSubCode) return extractSubCode(r.subKantor) === userSubCode;
      return true;
    });

    // Agregasi Tunai, Non Tunai, per jenis kegiatan, dan grafik harian
    let tunaiCount = 0;
    let tunaiNominal = 0;
    let nonTunaiCount = 0;
    let nonTunaiNominal = 0;

    const byJenisMap = new Map<string, { jenis: string; count: number; nominal: number; isNonTunai: boolean }>();
    const dailyChartMap = new Map<string, { tgl: string; tunaiJt: number; nonTunaiJt: number; totalTrx: number }>();

    const ensureDay = (tglIso: string) => {
      let d = dailyChartMap.get(tglIso);
      if (!d) {
        d = { tgl: tglIso.slice(8, 10), tunaiJt: 0, nonTunaiJt: 0, totalTrx: 0 };
        dailyChartMap.set(tglIso, d);
      }
      return d;
    };

    for (const p of perfMonth) {
      const tglIso = new Date(p.tanggal).toISOString().slice(0, 10);
      const dayBucket = ensureDay(tglIso);
      const nonTunai = isNonTunaiKegiatan(p.kegiatan);
      if (nonTunai) {
        nonTunaiCount += p.jumlahKegiatan;
        nonTunaiNominal += p.nominal;
        dayBucket.nonTunaiJt += p.nominal / 1_000_000;
      } else {
        tunaiCount += p.jumlahKegiatan;
        tunaiNominal += p.nominal;
        dayBucket.tunaiJt += p.nominal / 1_000_000;
      }
      dayBucket.totalTrx += p.jumlahKegiatan;

      const cur = byJenisMap.get(p.kegiatan) || {
        jenis: p.kegiatan,
        count: 0,
        nominal: 0,
        isNonTunai: nonTunai,
      };
      cur.count += p.jumlahKegiatan;
      cur.nominal += p.nominal;
      byJenisMap.set(p.kegiatan, cur);
    }

    for (const rab of matchedRabDone) {
      if (!rab.waktuTeller) continue;
      const tglIso = new Date(new Date(rab.waktuTeller).getTime() + 7 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      const nom = Number(rab.nominal) || 0;
      nonTunaiCount += 1;
      nonTunaiNominal += nom;

      const dayBucket = ensureDay(tglIso);
      dayBucket.nonTunaiJt += nom / 1_000_000;
      dayBucket.totalTrx += 1;

      const label = 'Eksekusi RAB (Non Tunai)';
      const cur = byJenisMap.get(label) || { jenis: label, count: 0, nominal: 0, isNonTunai: true };
      cur.count += 1;
      cur.nominal += nom;
      byJenisMap.set(label, cur);
    }

    const dailyChart = Array.from(dailyChartMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => ({
        tgl: v.tgl,
        tunaiJt: Math.round(v.tunaiJt * 100) / 100,
        nonTunaiJt: Math.round(v.nonTunaiJt * 100) / 100,
        totalTrx: v.totalTrx,
      }));

    const totalKesalahan = kesalahanMonth.reduce((s, k) => s + (k.jumlah || 0), 0);
    const checklistDoneToday = checklistToday.filter((c) => c.status === 'CHECK').length;

    const masukToday = absensiToday.find((a) => a.tipe === 'MASUK') || null;
    const pulangToday = absensiToday.find((a) => a.tipe === 'PULANG') || null;
    const cutiTerpakai = cutiApprovedYear.reduce((s, c) => s + c.jumlahHari, 0);
    const sisaCuti = Math.max(0, KUOTA_CUTI_TAHUNAN_DEFAULT - cutiTerpakai);

    return NextResponse.json({
      today: wib.tanggal,
      tahun,
      bulan,
      profile: {
        id: targetUser?.id || user.id,
        nama: targetUser?.nama || user.nama,
        role: targetUser?.role || user.role,
        kantorKas: userSubCode
          ? SUB_KANTOR_NAMES[userSubCode] || getSubKantorName(targetUser?.subKantor)
          : getSubKantorName(targetUser?.subKantor),
      },
      transaksi: {
        tunaiCount,
        tunaiNominal,
        nonTunaiCount,
        nonTunaiNominal,
        totalCount: tunaiCount + nonTunaiCount,
        totalNominal: tunaiNominal + nonTunaiNominal,
        byJenis: Array.from(byJenisMap.values()).sort((a, b) => b.nominal - a.nominal),
        dailyChart,
      },
      rabAntrean: {
        pendingCount: matchedRabPending.length,
        pendingNominal: matchedRabPending.reduce((s, r) => s + (Number(r.nominal) || 0), 0),
      },
      kesalahan: {
        totalBulan: totalKesalahan,
      },
      checklistHariIni: {
        terlaksana: checklistDoneToday,
        targetHarian: 10,
      },
      absensi: {
        masuk: masukToday
          ? { waktu: masukToday.waktuServer, status: masukToday.statusKehadiran }
          : null,
        pulang: pulangToday
          ? { waktu: pulangToday.waktuServer, status: pulangToday.statusKehadiran }
          : null,
        sisaCuti,
      },
      kpiBulanan: kpiBulanan
        ? {
            skorAkhir: kpiBulanan.skorAkhir,
            grade: kpiBulanan.grade,
            totalPekerjaan: kpiBulanan.totalPekerjaan,
            totalKesalahan: kpiBulanan.totalKesalahan,
            totalAtasan: kpiBulanan.totalAtasan,
          }
        : null,
    });
  } catch (error: any) {
    console.error('Error loading Teller dashboard:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal memuat Dashboard Teller.' },
      { status: 500 }
    );
  }
}
