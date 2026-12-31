import { prisma } from '@/lib/prisma';
import { normalizeKelolaanRows } from '@/lib/kelolaanConfig';
import {
  BULAN_NAMES,
  KANTOR_KAS_LIST,
  WILAYAH_DEFS,
  buildProdukMetric,
  buildNplMetric,
  sumProdukMetrics,
  sumNplMetrics,
  normalizeSubKantorCode,
  type KantorKasPencapaian,
  type MoPencapaianRow,
  type WarningItem,
  type WilayahKey,
  type WilayahPencapaian,
} from '@/lib/pencapaianKantorConfig';

function fmtRpShort(val: number): string {
  const abs = Math.abs(Math.round(val || 0));
  const sign = val < 0 ? '-' : '';
  return `${sign}Rp ${abs.toLocaleString('id-ID')}`;
}

export async function computePencapaianData(
  tahun: number,
  bulan: number,
  sumber: 'gabungan' | 'kelolaan_mo'
) {
  const prevTahun = bulan === 1 ? tahun - 1 : tahun;
  const prevBulan = bulan === 1 ? 12 : bulan - 1;
  const monthPrefix = `${tahun}-${String(bulan).padStart(2, '0')}`;
  const startOfMonth = new Date(tahun, bulan - 1, 1);
  const startOfNextMonth = new Date(tahun, bulan, 1);

  const [
    manualRows,
    prevManualRows,
    kelolaanRows,
    moUsers,
    aktivitasRows,
    kunjunganRows,
    rencanaRows,
  ] = await Promise.all([
    prisma.targetCapaianKantorKas.findMany({
      where: { tahun, bulan },
    }),
    prisma.targetCapaianKantorKas.findMany({
      where: { tahun: prevTahun, bulan: prevBulan },
    }),
    prisma.kelolaanTahunan.findMany({
      where: { tahun },
      include: {
        user: {
          select: {
            id: true,
            nama: true,
            role: true,
            kantor: true,
            subKantor: true,
          },
        },
      },
    }),
    prisma.user.findMany({
      where: {
        status: 'APPROVED',
        role: { in: ['MO', 'FO'] },
      },
      select: {
        id: true,
        nama: true,
        role: true,
        kantor: true,
        subKantor: true,
      },
      orderBy: [{ subKantor: 'asc' }, { nama: 'asc' }],
    }),
    prisma.aktivitasMarketingHarian.findMany({
      where: { tanggal: { startsWith: monthPrefix } },
      select: { userId: true, realisasi: true },
    }),
    prisma.kunjunganPenagihan.findMany({
      where: {
        tanggalKunjungan: { gte: startOfMonth, lt: startOfNextMonth },
      },
      select: { petugasId: true },
    }),
    prisma.rencanaKunjunganHarianMO.findMany({
      where: { tanggal: { startsWith: monthPrefix } },
      select: { userId: true, totalTerlaksana: true },
    }),
  ]);

  const manualMap = new Map<string, (typeof manualRows)[number]>();
  for (const m of manualRows) {
    const code = normalizeSubKantorCode(m.subKantor) || m.subKantor;
    manualMap.set(code, m);
  }

  const prevManualMap = new Map<string, (typeof prevManualRows)[number]>();
  for (const m of prevManualRows) {
    const code = normalizeSubKantorCode(m.subKantor) || m.subKantor;
    prevManualMap.set(code, m);
  }

  // Hitung aktivitas marketing, kunjungan collecting, dan rencana terlaksana per userId
  const aktivitasByUser = new Map<number, number>();
  for (const a of aktivitasRows) {
    aktivitasByUser.set(a.userId, (aktivitasByUser.get(a.userId) || 0) + (a.realisasi || 0));
  }
  const kunjunganByUser = new Map<number, number>();
  for (const k of kunjunganRows) {
    kunjunganByUser.set(k.petugasId, (kunjunganByUser.get(k.petugasId) || 0) + 1);
  }
  const rencanaByUser = new Map<number, number>();
  for (const r of rencanaRows) {
    rencanaByUser.set(r.userId, (rencanaByUser.get(r.userId) || 0) + (r.totalTerlaksana || 0));
  }

  // Map kelolaan per userId
  const kelolaanByUser = new Map<number, ReturnType<typeof normalizeKelolaanRows>>();
  for (const rec of kelolaanRows) {
    kelolaanByUser.set(rec.userId, normalizeKelolaanRows(rec.dataJson));
  }

  // Agregasi KelolaanTahunan MO per Kantor Kas (bulan ini & bulan lalu)
  type MoAgg = {
    moCount: number;
    kreditTarget: number;
    kreditCapaian: number;
    kreditNoa: number;
    kreditNpl: number;
    kreditNplNoa: number;
    prevKreditCapaian: number;
    prevKreditNpl: number;
    tabunganTarget: number;
    tabunganCapaian: number;
    tabunganNoa: number;
    depositoTarget: number;
    depositoCapaian: number;
    depositoNoa: number;
  };

  const emptyMoAgg = (): MoAgg => ({
    moCount: 0,
    kreditTarget: 0,
    kreditCapaian: 0,
    kreditNoa: 0,
    kreditNpl: 0,
    kreditNplNoa: 0,
    prevKreditCapaian: 0,
    prevKreditNpl: 0,
    tabunganTarget: 0,
    tabunganCapaian: 0,
    tabunganNoa: 0,
    depositoTarget: 0,
    depositoCapaian: 0,
    depositoNoa: 0,
  });

  const moAggMap = new Map<string, MoAgg>();

  for (const rec of kelolaanRows) {
    const code = normalizeSubKantorCode(rec.user?.subKantor);
    if (!code) continue;
    const rows = normalizeKelolaanRows(rec.dataJson);
    const curRow = rows.find((r) => r.bulanIndex === bulan);
    const prevRow = rows.find((r) => r.bulanIndex === bulan - 1);
    if (!curRow) continue;

    const prev = moAggMap.get(code) || emptyMoAgg();
    const hasAnyValue =
      curRow.kreditTarget > 0 ||
      curRow.kreditOs > 0 ||
      curRow.kreditOsNpl > 0 ||
      curRow.tabunganTarget > 0 ||
      curRow.tabunganOs > 0 ||
      curRow.depositoTarget > 0 ||
      curRow.depositoOs > 0;

    moAggMap.set(code, {
      moCount: prev.moCount + (hasAnyValue ? 1 : 0),
      kreditTarget: prev.kreditTarget + (curRow.kreditTarget || 0),
      kreditCapaian: prev.kreditCapaian + (curRow.kreditOs || 0),
      kreditNoa: prev.kreditNoa + (curRow.kreditNoa || 0),
      kreditNpl: prev.kreditNpl + (curRow.kreditOsNpl || 0),
      kreditNplNoa: prev.kreditNplNoa + (curRow.kreditNplNoa || 0),
      prevKreditCapaian: prev.prevKreditCapaian + (prevRow?.kreditOs || 0),
      prevKreditNpl: prev.prevKreditNpl + (prevRow?.kreditOsNpl || 0),
      tabunganTarget: prev.tabunganTarget + (curRow.tabunganTarget || 0),
      tabunganCapaian: prev.tabunganCapaian + (curRow.tabunganOs || 0),
      tabunganNoa: prev.tabunganNoa + (curRow.tabunganNoa || 0),
      depositoTarget: prev.depositoTarget + (curRow.depositoTarget || 0),
      depositoCapaian: prev.depositoCapaian + (curRow.depositoOs || 0),
      depositoNoa: prev.depositoNoa + (curRow.depositoNoa || 0),
    });
  }

  const allWarnings: WarningItem[] = [];

  // 1. Build Per-MO rows & MO Warnings
  const perMo: MoPencapaianRow[] = moUsers.map((u) => {
    const code = normalizeSubKantorCode(u.subKantor) || '01';
    const kkDef = KANTOR_KAS_LIST.find((k) => k.kode === code);
    const wilayah: WilayahKey | null = kkDef?.wilayah || null;
    const wilayahLabel = wilayah
      ? WILAYAH_DEFS.find((w) => w.key === wilayah)?.label || wilayah
      : '-';
    const kantorKasNama = kkDef?.nama || u.subKantor || '-';

    const rows = kelolaanByUser.get(u.id);
    const cur = rows?.find((r) => r.bulanIndex === bulan);
    const prev = rows?.find((r) => r.bulanIndex === bulan - 1);

    const kredit = buildProdukMetric(cur?.kreditTarget || 0, cur?.kreditOs || 0, cur?.kreditNoa || 0);
    const tabungan = buildProdukMetric(cur?.tabunganTarget || 0, cur?.tabunganOs || 0, cur?.tabunganNoa || 0);
    const deposito = buildProdukMetric(cur?.depositoTarget || 0, cur?.depositoOs || 0, cur?.depositoNoa || 0);
    const npl = buildNplMetric(
      cur?.kreditOs || 0,
      cur?.kreditOsNpl || 0,
      cur?.kreditNplNoa || 0,
      prev?.kreditOs || 0,
      prev?.kreditOsNpl || 0
    );

    const aktivitasBulanIni = aktivitasByUser.get(u.id) || 0;
    const kunjunganBulanIni = kunjunganByUser.get(u.id) || 0;
    const rencanaTerlaksana = rencanaByUser.get(u.id) || 0;
    const totalAktivitas = aktivitasBulanIni + kunjunganBulanIni + rencanaTerlaksana;

    const moWarnings: WarningItem[] = [];

    // Warning 1: Penurunan OS Kredit dibanding bulan sebelumnya
    if (npl.prevOsKredit > 0 && npl.deltaOsKredit < 0) {
      moWarnings.push({
        id: `mo-os-${u.id}`,
        scope: 'MO',
        severity: Math.abs(npl.deltaOsKredit) / npl.prevOsKredit >= 0.05 ? 'HIGH' : 'MEDIUM',
        type: 'OS_TURUN',
        targetNama: u.nama,
        userId: u.id,
        subKantor: code,
        kantorKasNama,
        wilayah: wilayah || 'PUSAT_1',
        wilayahLabel,
        judul: `Penurunan OS Kredit — ${u.nama} (${kantorKasNama})`,
        detail: `OS Kredit turun ${fmtRpShort(Math.abs(npl.deltaOsKredit))} dari ${fmtRpShort(
          npl.prevOsKredit
        )} menjadi ${fmtRpShort(kredit.capaian)}.`,
      });
    }

    // Warning 2: Kenaikan NPL dibanding bulan sebelumnya
    if (npl.prevOsNpl > 0 && (npl.deltaOsNpl > 0 || npl.deltaNplPct > 0.05)) {
      moWarnings.push({
        id: `mo-npl-naik-${u.id}`,
        scope: 'MO',
        severity: 'HIGH',
        type: 'NPL_NAIK',
        targetNama: u.nama,
        userId: u.id,
        subKantor: code,
        kantorKasNama,
        wilayah: wilayah || 'PUSAT_1',
        wilayahLabel,
        judul: `Kenaikan NPL — ${u.nama} (${kantorKasNama})`,
        detail: `OS NPL naik ${fmtRpShort(Math.max(0, npl.deltaOsNpl))} (rasio NPL ${npl.prevNplPct.toFixed(
          2
        )}% → ${npl.nplPct.toFixed(2)}%, ${npl.noaNpl} rek).`,
      });
    } else if (npl.nplPct > 5) {
      // Warning 2b: Rasio NPL di atas 5% (batas sehat OJK)
      moWarnings.push({
        id: `mo-npl-tinggi-${u.id}`,
        scope: 'MO',
        severity: 'HIGH',
        type: 'NPL_TINGGI',
        targetNama: u.nama,
        userId: u.id,
        subKantor: code,
        kantorKasNama,
        wilayah: wilayah || 'PUSAT_1',
        wilayahLabel,
        judul: `Rasio NPL > 5% — ${u.nama} (${kantorKasNama})`,
        detail: `Rasio NPL mencapai ${npl.nplPct.toFixed(2)}% (${fmtRpShort(
          npl.osNpl
        )}, ${npl.noaNpl} rek), melebihi batas sehat 5%.`,
      });
    }

    // Warning 3: MO Tidak Produktif
    const lowTargetAchievement = kredit.target > 0 && kredit.pct < 70;
    const noActivity = totalAktivitas === 0;
    if (lowTargetAchievement || noActivity) {
      const reasons: string[] = [];
      if (lowTargetAchievement) {
        reasons.push(`pencapaian target kredit baru ${kredit.pct.toFixed(1)}% (< 70%)`);
      }
      if (noActivity) {
        reasons.push(`belum ada aktivitas marketing/kunjungan tercatat bulan ini (0 aktivitas)`);
      }
      moWarnings.push({
        id: `mo-prod-${u.id}`,
        scope: 'MO',
        severity: lowTargetAchievement && noActivity ? 'HIGH' : 'MEDIUM',
        type: 'MO_TIDAK_PRODUKTIF',
        targetNama: u.nama,
        userId: u.id,
        subKantor: code,
        kantorKasNama,
        wilayah: wilayah || 'PUSAT_1',
        wilayahLabel,
        judul: `MO Kurang Produktif — ${u.nama} (${kantorKasNama})`,
        detail: `Indikasi produktivitas rendah: ${reasons.join(' dan ')}.`,
      });
    }

    allWarnings.push(...moWarnings);

    return {
      userId: u.id,
      nama: u.nama,
      role: u.role,
      subKantor: code,
      kantorKasNama,
      wilayah,
      wilayahLabel,
      kredit,
      tabungan,
      deposito,
      npl,
      aktivitasBulanIni,
      kunjunganBulanIni,
      rencanaTerlaksana,
      totalAktivitas,
      warnings: moWarnings,
    };
  });

  // 2. Build Per-Kantor-Kas rows & Kantor Kas Warnings
  const perKantorKas: KantorKasPencapaian[] = KANTOR_KAS_LIST.map((kk) => {
    const wilayahLabel = WILAYAH_DEFS.find((w) => w.key === kk.wilayah)?.label || kk.wilayah;
    const manual = manualMap.get(kk.kode);
    const prevManual = prevManualMap.get(kk.kode);
    const moAgg = moAggMap.get(kk.kode) || emptyMoAgg();

    const hasManual =
      manual &&
      (manual.kreditTarget > 0 ||
        manual.kreditCapaian > 0 ||
        manual.kreditNpl > 0 ||
        manual.kreditNoa > 0 ||
        manual.tabunganTarget > 0 ||
        manual.tabunganCapaian > 0 ||
        manual.depositoTarget > 0 ||
        manual.depositoCapaian > 0);

    const useManual = sumber === 'gabungan' && Boolean(hasManual);

    const kreditTarget = useManual ? manual!.kreditTarget : moAgg.kreditTarget;
    const kreditCapaian = useManual ? manual!.kreditCapaian : moAgg.kreditCapaian;
    const kreditNoa = useManual ? manual!.kreditNoa : moAgg.kreditNoa;
    const kreditNpl = useManual ? manual!.kreditNpl : moAgg.kreditNpl;
    const kreditNplNoa = useManual ? manual!.kreditNplNoa : moAgg.kreditNplNoa;

    const prevKreditCapaian =
      useManual && prevManual ? prevManual.kreditCapaian : moAgg.prevKreditCapaian;
    const prevKreditNpl =
      useManual && prevManual ? prevManual.kreditNpl : moAgg.prevKreditNpl;

    const tabunganTarget = useManual ? manual!.tabunganTarget : moAgg.tabunganTarget;
    const tabunganCapaian = useManual ? manual!.tabunganCapaian : moAgg.tabunganCapaian;
    const tabunganNoa = useManual ? manual!.tabunganNoa : moAgg.tabunganNoa;

    const depositoTarget = useManual ? manual!.depositoTarget : moAgg.depositoTarget;
    const depositoCapaian = useManual ? manual!.depositoCapaian : moAgg.depositoCapaian;
    const depositoNoa = useManual ? manual!.depositoNoa : moAgg.depositoNoa;

    const hasMoVal =
      moAgg.kreditTarget > 0 ||
      moAgg.kreditCapaian > 0 ||
      moAgg.kreditNpl > 0 ||
      moAgg.tabunganTarget > 0 ||
      moAgg.tabunganCapaian > 0 ||
      moAgg.depositoTarget > 0 ||
      moAgg.depositoCapaian > 0;

    const source: 'MANUAL' | 'KELOLAAN_MO' | 'KOSONG' = useManual
      ? 'MANUAL'
      : hasMoVal
      ? 'KELOLAAN_MO'
      : 'KOSONG';

    const kredit = buildProdukMetric(kreditTarget, kreditCapaian, kreditNoa);
    const tabungan = buildProdukMetric(tabunganTarget, tabunganCapaian, tabunganNoa);
    const deposito = buildProdukMetric(depositoTarget, depositoCapaian, depositoNoa);
    const npl = buildNplMetric(
      kreditCapaian,
      kreditNpl,
      kreditNplNoa,
      prevKreditCapaian,
      prevKreditNpl
    );

    const kkWarnings: WarningItem[] = [];
    if (npl.prevOsKredit > 0 && npl.deltaOsKredit < 0) {
      kkWarnings.push({
        id: `kk-os-${kk.kode}`,
        scope: 'KANTOR_KAS',
        severity: 'HIGH',
        type: 'OS_TURUN',
        targetNama: kk.nama,
        subKantor: kk.kode,
        kantorKasNama: kk.nama,
        wilayah: kk.wilayah,
        wilayahLabel,
        judul: `Penurunan OS Kantor Kas — ${kk.nama}`,
        detail: `OS Kredit ${kk.nama} turun ${fmtRpShort(Math.abs(npl.deltaOsKredit))} dibanding bulan lalu.`,
      });
    }
    if (npl.prevOsNpl > 0 && (npl.deltaOsNpl > 0 || npl.deltaNplPct > 0.05)) {
      kkWarnings.push({
        id: `kk-npl-naik-${kk.kode}`,
        scope: 'KANTOR_KAS',
        severity: 'HIGH',
        type: 'NPL_NAIK',
        targetNama: kk.nama,
        subKantor: kk.kode,
        kantorKasNama: kk.nama,
        wilayah: kk.wilayah,
        wilayahLabel,
        judul: `Kenaikan NPL Kantor Kas — ${kk.nama}`,
        detail: `NPL ${kk.nama} naik menjadi ${npl.nplPct.toFixed(2)}% (${fmtRpShort(
          npl.osNpl
        )}, ${npl.noaNpl} rek).`,
      });
    } else if (npl.nplPct > 5) {
      kkWarnings.push({
        id: `kk-npl-tinggi-${kk.kode}`,
        scope: 'KANTOR_KAS',
        severity: 'HIGH',
        type: 'NPL_TINGGI',
        targetNama: kk.nama,
        subKantor: kk.kode,
        kantorKasNama: kk.nama,
        wilayah: kk.wilayah,
        wilayahLabel,
        judul: `Rasio NPL > 5% — ${kk.nama}`,
        detail: `Rasio NPL ${kk.nama} mencapai ${npl.nplPct.toFixed(2)}% (${fmtRpShort(
          npl.osNpl
        )}, ${npl.noaNpl} rek).`,
      });
    }

    allWarnings.push(...kkWarnings);

    return {
      kode: kk.kode,
      nama: kk.nama,
      wilayah: kk.wilayah,
      wilayahLabel,
      source,
      moCount: moAgg.moCount,
      kredit,
      tabungan,
      deposito,
      npl,
      kelolaanMo: {
        kreditTarget: moAgg.kreditTarget,
        kreditCapaian: moAgg.kreditCapaian,
        kreditNoa: moAgg.kreditNoa,
        kreditNpl: moAgg.kreditNpl,
        kreditNplNoa: moAgg.kreditNplNoa,
        tabunganTarget: moAgg.tabunganTarget,
        tabunganCapaian: moAgg.tabunganCapaian,
        tabunganNoa: moAgg.tabunganNoa,
        depositoTarget: moAgg.depositoTarget,
        depositoCapaian: moAgg.depositoCapaian,
        depositoNoa: moAgg.depositoNoa,
      },
      warnings: kkWarnings,
      updatedAt: manual?.updatedAt ? manual.updatedAt.toISOString() : null,
      updatedByNama: manual?.updatedByNama || null,
    };
  });

  // 3. Build Per-Wilayah (Pusat 1, Pusat 2, Cabang)
  const perWilayah: WilayahPencapaian[] = WILAYAH_DEFS.map((w) => {
    const list = perKantorKas.filter((k) => k.wilayah === w.key);
    return {
      wilayah: w.key,
      label: w.label,
      kredit: sumProdukMetrics(list.map((x) => x.kredit)),
      tabungan: sumProdukMetrics(list.map((x) => x.tabungan)),
      deposito: sumProdukMetrics(list.map((x) => x.deposito)),
      npl: sumNplMetrics(list),
      kantorKasList: list,
    };
  });

  // 4. Grand Total Keseluruhan
  const grandTotal = {
    kredit: sumProdukMetrics(perKantorKas.map((x) => x.kredit)),
    tabungan: sumProdukMetrics(perKantorKas.map((x) => x.tabungan)),
    deposito: sumProdukMetrics(perKantorKas.map((x) => x.deposito)),
    npl: sumNplMetrics(perKantorKas),
  };

  const warningSummary = {
    total: allWarnings.length,
    osTurun: allWarnings.filter((w) => w.type === 'OS_TURUN').length,
    nplNaik: allWarnings.filter((w) => w.type === 'NPL_NAIK').length,
    nplTinggi: allWarnings.filter((w) => w.type === 'NPL_TINGGI').length,
    moTidakProduktif: allWarnings.filter((w) => w.type === 'MO_TIDAK_PRODUKTIF').length,
  };

  return {
    perWilayah,
    perKantorKas,
    perMo,
    warnings: allWarnings,
    warningSummary,
    grandTotal,
  };
}

/**
 * Mengirim notifikasi peringatan dini (OS Turun, NPL Naik/Tinggi, MO Tidak Produktif)
 * ke atasan langsung terkait (Kepala Kas, Kasubag Kredit Wilayah, Kabag Marketing Wilayah,
 * Pimpinan Cabang, Kabag Operasional, dan Direksi).
 */
export async function dispatchWarningsToSupervisors(
  warnings: WarningItem[],
  tahun: number,
  bulan: number
): Promise<{ sentCount: number; recipientCount: number }> {
  if (!warnings || warnings.length === 0) {
    return { sentCount: 0, recipientCount: 0 };
  }

  const supervisors = await prisma.user.findMany({
    where: {
      status: 'APPROVED',
      role: {
        in: [
          'KEPALA_KAS',
          'KASUBAG_KREDIT_PUSAT_1',
          'KASUBAG_KREDIT_PUSAT_2',
          'KASUBAG_KREDIT_CABANG',
          'KABAG_MARKETING_PUSAT_1',
          'KABAG_MARKETING_PUSAT_2',
          'PIMPINAN_CABANG',
          'KABAG_OPERASIONAL',
          'DIREKTUR',
        ],
      },
    },
    select: { id: true, nama: true, role: true, subKantor: true, kantor: true },
  });

  const bulanNama = BULAN_NAMES[bulan - 1] || String(bulan);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  // Kelompokkan warning per supervisor yang berwenang
  const warningsBySupervisor = new Map<number, WarningItem[]>();

  for (const sup of supervisors) {
    const supRole = sup.role.toUpperCase();
    const supSub = normalizeSubKantorCode(sup.subKantor);

    const relevant = warnings.filter((w) => {
      if (['DIREKTUR', 'DIREKSI', 'KABAG_OPERASIONAL', 'KABAG_MARKETING', 'KASUBAG_KREDIT'].includes(supRole)) {
        return true;
      }
      if (supRole === 'KASUBAG_KREDIT_PUSAT_1' || supRole === 'KABAG_MARKETING_PUSAT_1') {
        return w.wilayah === 'PUSAT_1';
      }
      if (supRole === 'KASUBAG_KREDIT_PUSAT_2' || supRole === 'KABAG_MARKETING_PUSAT_2') {
        return w.wilayah === 'PUSAT_2';
      }
      if (supRole === 'KASUBAG_KREDIT_CABANG' || supRole === 'PIMPINAN_CABANG') {
        return w.wilayah === 'CABANG';
      }
      if (supRole === 'KEPALA_KAS') {
        return supSub ? supSub === w.subKantor : false;
      }
      return false;
    });

    if (relevant.length > 0) {
      warningsBySupervisor.set(sup.id, relevant);
    }
  }

  let sentCount = 0;
  const recipients = new Set<number>();

  for (const [supId, items] of warningsBySupervisor.entries()) {
    const title = `⚠️ Peringatan Pencapaian & NPL (${bulanNama} ${tahun}) — ${items.length} Temuan`;

    // Hindari duplikasi notifikasi identik di hari yang sama
    const existing = await prisma.notification.findFirst({
      where: {
        userId: supId,
        title,
        createdAt: { gte: startOfToday },
      },
      select: { id: true },
    });

    if (existing) continue;

    const preview = items
      .slice(0, 5)
      .map((it) => `• ${it.judul}: ${it.detail}`)
      .join('\n');
    const more = items.length > 5 ? `\n...dan ${items.length - 5} temuan lainnya. Buka Dashboard Pencapaian KTD untuk tindak lanjut.` : '\nSegera cek Dashboard Pencapaian KTD untuk mengambil tindakan.';

    await prisma.notification.create({
      data: {
        userId: supId,
        title,
        message: `${preview}${more}`,
      },
    });
    sentCount++;
    recipients.add(supId);
  }

  return { sentCount, recipientCount: recipients.size };
}
