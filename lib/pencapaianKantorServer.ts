import { prisma } from '@/lib/prisma';
import { normalizeKelolaanRows } from '@/lib/kelolaanConfig';
import {
  KANTOR_KAS_LIST,
  WILAYAH_DEFS,
  buildProdukMetric,
  sumProdukMetrics,
  normalizeSubKantorCode,
  type KantorKasPencapaian,
  type WilayahPencapaian,
} from '@/lib/pencapaianKantorConfig';

export async function computePencapaianData(
  tahun: number,
  bulan: number,
  sumber: 'gabungan' | 'kelolaan_mo'
) {
  const [manualRows, kelolaanRows] = await Promise.all([
    prisma.targetCapaianKantorKas.findMany({
      where: { tahun, bulan },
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
  ]);

  const manualMap = new Map<string, (typeof manualRows)[number]>();
  for (const m of manualRows) {
    const code = normalizeSubKantorCode(m.subKantor) || m.subKantor;
    manualMap.set(code, m);
  }

  const moAggMap = new Map<
    string,
    {
      moCount: number;
      kreditTarget: number;
      kreditCapaian: number;
      tabunganTarget: number;
      tabunganCapaian: number;
      depositoTarget: number;
      depositoCapaian: number;
    }
  >();

  for (const rec of kelolaanRows) {
    const code = normalizeSubKantorCode(rec.user?.subKantor);
    if (!code) continue;
    const rows = normalizeKelolaanRows(rec.dataJson);
    const monthRow = rows.find((r) => r.bulanIndex === bulan);
    if (!monthRow) continue;

    const prev = moAggMap.get(code) || {
      moCount: 0,
      kreditTarget: 0,
      kreditCapaian: 0,
      tabunganTarget: 0,
      tabunganCapaian: 0,
      depositoTarget: 0,
      depositoCapaian: 0,
    };

    const hasAnyValue =
      monthRow.kreditTarget > 0 ||
      monthRow.kreditOs > 0 ||
      monthRow.tabunganTarget > 0 ||
      monthRow.tabunganOs > 0 ||
      monthRow.depositoTarget > 0 ||
      monthRow.depositoOs > 0;

    moAggMap.set(code, {
      moCount: prev.moCount + (hasAnyValue ? 1 : 0),
      kreditTarget: prev.kreditTarget + (monthRow.kreditTarget || 0),
      kreditCapaian: prev.kreditCapaian + (monthRow.kreditOs || 0),
      tabunganTarget: prev.tabunganTarget + (monthRow.tabunganTarget || 0),
      tabunganCapaian: prev.tabunganCapaian + (monthRow.tabunganOs || 0),
      depositoTarget: prev.depositoTarget + (monthRow.depositoTarget || 0),
      depositoCapaian: prev.depositoCapaian + (monthRow.depositoOs || 0),
    });
  }

  const perKantorKas: KantorKasPencapaian[] = KANTOR_KAS_LIST.map((kk) => {
    const wilayahLabel = WILAYAH_DEFS.find((w) => w.key === kk.wilayah)?.label || kk.wilayah;
    const manual = manualMap.get(kk.kode);
    const moAgg = moAggMap.get(kk.kode) || {
      moCount: 0,
      kreditTarget: 0,
      kreditCapaian: 0,
      tabunganTarget: 0,
      tabunganCapaian: 0,
      depositoTarget: 0,
      depositoCapaian: 0,
    };

    const hasManual =
      manual &&
      (manual.kreditTarget > 0 ||
        manual.kreditCapaian > 0 ||
        manual.tabunganTarget > 0 ||
        manual.tabunganCapaian > 0 ||
        manual.depositoTarget > 0 ||
        manual.depositoCapaian > 0);

    const useManual = sumber === 'gabungan' && Boolean(hasManual);

    const kreditTarget = useManual ? manual!.kreditTarget : moAgg.kreditTarget;
    const kreditCapaian = useManual ? manual!.kreditCapaian : moAgg.kreditCapaian;
    const tabunganTarget = useManual ? manual!.tabunganTarget : moAgg.tabunganTarget;
    const tabunganCapaian = useManual ? manual!.tabunganCapaian : moAgg.tabunganCapaian;
    const depositoTarget = useManual ? manual!.depositoTarget : moAgg.depositoTarget;
    const depositoCapaian = useManual ? manual!.depositoCapaian : moAgg.depositoCapaian;

    const hasMoVal =
      moAgg.kreditTarget > 0 ||
      moAgg.kreditCapaian > 0 ||
      moAgg.tabunganTarget > 0 ||
      moAgg.tabunganCapaian > 0 ||
      moAgg.depositoTarget > 0 ||
      moAgg.depositoCapaian > 0;

    const source: 'MANUAL' | 'KELOLAAN_MO' | 'KOSONG' = useManual
      ? 'MANUAL'
      : hasMoVal
      ? 'KELOLAAN_MO'
      : 'KOSONG';

    return {
      kode: kk.kode,
      nama: kk.nama,
      wilayah: kk.wilayah,
      wilayahLabel,
      source,
      moCount: moAgg.moCount,
      kredit: buildProdukMetric(kreditTarget, kreditCapaian),
      tabungan: buildProdukMetric(tabunganTarget, tabunganCapaian),
      deposito: buildProdukMetric(depositoTarget, depositoCapaian),
      kelolaanMo: {
        kreditTarget: moAgg.kreditTarget,
        kreditCapaian: moAgg.kreditCapaian,
        tabunganTarget: moAgg.tabunganTarget,
        tabunganCapaian: moAgg.tabunganCapaian,
        depositoTarget: moAgg.depositoTarget,
        depositoCapaian: moAgg.depositoCapaian,
      },
      updatedAt: manual?.updatedAt ? manual.updatedAt.toISOString() : null,
      updatedByNama: manual?.updatedByNama || null,
    };
  });

  const perWilayah: WilayahPencapaian[] = WILAYAH_DEFS.map((w) => {
    const list = perKantorKas.filter((k) => k.wilayah === w.key);
    return {
      wilayah: w.key,
      label: w.label,
      kredit: sumProdukMetrics(list.map((x) => x.kredit)),
      tabungan: sumProdukMetrics(list.map((x) => x.tabungan)),
      deposito: sumProdukMetrics(list.map((x) => x.deposito)),
      kantorKasList: list,
    };
  });

  const grandTotal = {
    kredit: sumProdukMetrics(perKantorKas.map((x) => x.kredit)),
    tabungan: sumProdukMetrics(perKantorKas.map((x) => x.tabungan)),
    deposito: sumProdukMetrics(perKantorKas.map((x) => x.deposito)),
  };

  return { perWilayah, perKantorKas, grandTotal };
}
