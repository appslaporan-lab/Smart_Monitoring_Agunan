import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { MARKETING_KEGIATAN_LIST, MARKETING_SUPERVISOR_ROLES } from '@/lib/marketingConfig';
import { getWibDateParts, KUOTA_CUTI_TAHUNAN_DEFAULT } from '@/lib/absensi';
import {
  calcAvgPct,
  calcNplPct,
  calcPct,
  getKelolaanMonthLabel,
  normalizeKelolaanRows,
} from '@/lib/kelolaanConfig';
import { getSubKantorName } from '@/lib/kantor';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const wib = getWibDateParts();
  const tahun = Number(searchParams.get('tahun')) || wib.year;
  const bulan = Number(searchParams.get('bulan')) || wib.monthNum;
  const monthPrefix = `${tahun}-${String(bulan).padStart(2, '0')}`;

  const isSupervisor = MARKETING_SUPERVISOR_ROLES.includes(user.role.toUpperCase());
  const requestedUserId = Number(searchParams.get('userId')) || user.id;
  const targetUserId = isSupervisor ? requestedUserId : user.id;

  const startDateOnly = new Date(Date.UTC(tahun, bulan - 1, 1));
  const endDateOnly = new Date(Date.UTC(tahun, bulan, 1));
  const startUtc = new Date(Date.UTC(tahun, bulan - 1, 1) - 7 * 60 * 60 * 1000);
  const endUtc = new Date(Date.UTC(tahun, bulan, 1) - 7 * 60 * 60 * 1000);

  try {
    const [
      targetUser,
      kelolaanRec,
      realisasiMonth,
      collectingMonth,
      marketingMonth,
      rencanaToday,
      rencanaMonth,
      absensiToday,
      cutiApprovedYear,
      kpiBulanan,
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, nama: true, role: true, kantor: true, subKantor: true },
      }),
      prisma.kelolaanTahunan.findUnique({
        where: { userId_tahun: { userId: targetUserId, tahun } },
      }),
      prisma.realisasiHarianMO.findMany({
        where: {
          userId: targetUserId,
          tanggal: { gte: startDateOnly, lt: endDateOnly },
        },
        orderBy: { tanggal: 'desc' },
      }),
      prisma.kunjunganPenagihan.findMany({
        where: {
          petugasId: targetUserId,
          tanggalKunjungan: { gte: startUtc, lt: endUtc },
        },
        select: {
          tanggalKunjungan: true,
          jenisKontak: true,
          hasil: true,
          nominalDibayar: true,
        },
      }),
      prisma.aktivitasMarketingHarian.findMany({
        where: {
          userId: targetUserId,
          tanggal: { startsWith: monthPrefix },
        },
      }),
      prisma.rencanaKunjunganHarianMO.findUnique({
        where: { userId_tanggal: { userId: targetUserId, tanggal: wib.tanggal } },
        include: { items: true },
      }),
      prisma.rencanaKunjunganHarianMO.findMany({
        where: {
          userId: targetUserId,
          tanggal: { startsWith: monthPrefix },
        },
        select: {
          tanggal: true,
          totalRencana: true,
          totalTerlaksana: true,
          pencapaianPct: true,
          peringatanKurang90: true,
          statusPagi: true,
          statusSore: true,
        },
        orderBy: { tanggal: 'desc' },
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
            kategoriRole: 'MO',
            tahun,
            bulan,
          },
        },
      }),
    ]);

    // 1. Kelolaan summary & chart series
    const kelolaanRows = normalizeKelolaanRows(kelolaanRec?.dataJson);
    const currentMonthRow = kelolaanRows.find((r) => r.bulanIndex === bulan) || kelolaanRows[0];
    // Ambil posisi OS terakhir yang terisi untuk ringkasan
    const latestFilledKredit =
      [...kelolaanRows].reverse().find((r) => r.kreditOs > 0) || currentMonthRow;
    const latestFilledDep =
      [...kelolaanRows].reverse().find((r) => r.depositoOs > 0) || currentMonthRow;
    const latestFilledTab =
      [...kelolaanRows].reverse().find((r) => r.tabunganOs > 0) || currentMonthRow;

    const kelolaanChart = kelolaanRows
      .filter((r) => r.bulanIndex >= 1 && r.bulanIndex <= 12)
      .map((r) => ({
        bulan: getKelolaanMonthLabel(tahun, r.bulanIndex),
        targetKredit: Math.round(r.kreditTarget / 1_000_000), // dalam Juta Rp
        osKredit: Math.round(r.kreditOs / 1_000_000),
        osNpl: Math.round(r.kreditOsNpl / 1_000_000),
        pctKredit: Math.round(calcPct(r.kreditOs, r.kreditTarget) * 10) / 10,
      }));

    // 2. Realisasi Harian MO
    const totalRealisasiBulan = realisasiMonth.reduce((s, r) => s + (Number(r.nominal) || 0), 0);
    const countRealisasiBulan = realisasiMonth.length;
    const realisasiHariIni = realisasiMonth
      .filter((r) => new Date(r.tanggal).toISOString().slice(0, 10) === wib.tanggal)
      .reduce((s, r) => s + (Number(r.nominal) || 0), 0);

    // 3. Collecting Kredit
    const totalCollectingCount = collectingMonth.length;
    const totalCollectingNominal = collectingMonth.reduce(
      (s, c) => s + (Number(c.nominalDibayar) || 0),
      0
    );
    const collectingHariIni = collectingMonth.filter((c) => {
      const wd = new Date(new Date(c.tanggalKunjungan).getTime() + 7 * 60 * 60 * 1000);
      return wd.toISOString().slice(0, 10) === wib.tanggal;
    }).length;

    // 4. Marketing 8 Kegiatan Progress
    const marketingProgress = MARKETING_KEGIATAN_LIST.map((def) => {
      const matched = marketingMonth.filter((m) => m.jenisKegiatan === def.kode);
      const target = matched.reduce((s, m) => s + (m.target || 0), 0);
      const realisasi = matched.reduce((s, m) => s + (m.realisasi || 0), 0);
      const pct = target > 0 ? Math.round((realisasi / target) * 1000) / 10 : 0;
      return {
        no: def.no,
        kode: def.kode,
        label: def.label,
        target,
        realisasi,
        pct,
      };
    });

    // 5. Rencana Pagi & Ricek Sore Bulan Ini
    const totalHariRencana = rencanaMonth.length;
    const totalPeringatan90 = rencanaMonth.filter((r) => r.peringatanKurang90).length;
    const avgPencapaianKunjungan =
      totalHariRencana > 0
        ? Math.round(
            (rencanaMonth.reduce((s, r) => s + (r.pencapaianPct || 0), 0) / totalHariRencana) * 10
          ) / 10
        : 0;

    // 6. Absensi & Cuti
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
        kantorKas: getSubKantorName(targetUser?.subKantor),
      },
      kelolaan: {
        osKredit: latestFilledKredit.kreditOs,
        targetKredit: latestFilledKredit.kreditTarget,
        pctKredit: Math.round(calcPct(latestFilledKredit.kreditOs, latestFilledKredit.kreditTarget) * 100) / 100,
        osNpl: latestFilledKredit.kreditOsNpl,
        pctNpl: Math.round(calcNplPct(latestFilledKredit.kreditOsNpl, latestFilledKredit.kreditOs) * 100) / 100,
        avgKredit: Math.round(calcAvgPct(kelolaanRows, 'kredit') * 100) / 100,
        osDeposito: latestFilledDep.depositoOs,
        avgDeposito: Math.round(calcAvgPct(kelolaanRows, 'deposito') * 100) / 100,
        osTabungan: latestFilledTab.tabunganOs,
        avgTabungan: Math.round(calcAvgPct(kelolaanRows, 'tabungan') * 100) / 100,
        chart: kelolaanChart,
      },
      realisasi: {
        totalBulan: totalRealisasiBulan,
        countBulan: countRealisasiBulan,
        hariIni: realisasiHariIni,
      },
      collecting: {
        totalCountBulan: totalCollectingCount,
        totalNominalBulan: totalCollectingNominal,
        countHariIni: collectingHariIni,
      },
      marketingProgress,
      rencanaHariIni: rencanaToday
        ? {
            statusPagi: rencanaToday.statusPagi,
            statusSore: rencanaToday.statusSore,
            totalRencana: rencanaToday.totalRencana,
            totalTerlaksana: rencanaToday.totalTerlaksana,
            pencapaianPct: rencanaToday.pencapaianPct,
            peringatanKurang90: rencanaToday.peringatanKurang90,
          }
        : null,
      rencanaBulan: {
        totalHari: totalHariRencana,
        avgPencapaianPct: avgPencapaianKunjungan,
        totalPeringatan90,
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
    console.error('Error loading MO dashboard:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal memuat Dashboard MO.' },
      { status: 500 }
    );
  }
}
