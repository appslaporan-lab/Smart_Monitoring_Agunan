import { prisma } from '@/lib/prisma';
import { normalizeKelolaanRows } from '@/lib/kelolaanConfig';
import {
  BULAN_NAMES,
  KANTOR_KAS_LIST,
  WILAYAH_DEFS,
  normalizeSubKantorCode,
  type WilayahKey,
} from '@/lib/pencapaianKantorConfig';

export type OsSnapshot = {
  kreditOs: number;
  kreditNoa: number;
  kreditOsNpl: number;
  kreditNplNoa: number;
  nplPct: number;
  tabunganOs: number;
  tabunganNoa: number;
  depositoOs: number;
  depositoNoa: number;
  hariInput: number;
  lastTanggal: string | null;
};

export type OsDelta = {
  deltaKreditOs: number;
  deltaKreditOsNpl: number;
  deltaNplPct: number;
  deltaTabunganOs: number;
  deltaDepositoOs: number;
};

export type WeeklyWarning = {
  id: string;
  scope: 'MO' | 'KANTOR_KAS';
  type: 'OS_TURUN_MINGGUAN' | 'NPL_NAIK_MINGGUAN' | 'BELUM_INPUT_MINGGU_INI';
  targetNama: string;
  subKantor: string;
  kantorKasNama: string;
  wilayah: WilayahKey;
  wilayahLabel: string;
  judul: string;
  detail: string;
};

export type MoWeeklyRollup = {
  userId: number;
  nama: string;
  role: string;
  subKantor: string;
  kantorKasNama: string;
  wilayah: WilayahKey;
  wilayahLabel: string;
  weeks: Record<number, OsSnapshot>; // 1..5
  bulanan: OsSnapshot;
  wowDelta: OsDelta;
  compareLabel: string;
  warnings: WeeklyWarning[];
};

export type KantorKasWeeklyRollup = {
  kode: string;
  nama: string;
  wilayah: WilayahKey;
  wilayahLabel: string;
  moTotal: number;
  moSudahInputBulanIni: number;
  weeks: Record<number, OsSnapshot>;
  bulanan: OsSnapshot;
  wowDelta: OsDelta;
  compareLabel: string;
  warnings: WeeklyWarning[];
};

export type WilayahWeeklyRollup = {
  wilayah: WilayahKey;
  label: string;
  weeks: Record<number, OsSnapshot>;
  bulanan: OsSnapshot;
  wowDelta: OsDelta;
  compareLabel: string;
  kantorKasList: KantorKasWeeklyRollup[];
};

export function getMingguKeFromDateStr(tanggal: string): number {
  const parts = tanggal.split('-');
  const day = Number(parts[2]) || 1;
  if (day <= 7) return 1;
  if (day <= 14) return 2;
  if (day <= 21) return 3;
  if (day <= 28) return 4;
  return 5;
}

export function emptySnapshot(): OsSnapshot {
  return {
    kreditOs: 0,
    kreditNoa: 0,
    kreditOsNpl: 0,
    kreditNplNoa: 0,
    nplPct: 0,
    tabunganOs: 0,
    tabunganNoa: 0,
    depositoOs: 0,
    depositoNoa: 0,
    hariInput: 0,
    lastTanggal: null,
  };
}

function finalizeSnapshot(s: OsSnapshot): OsSnapshot {
  return {
    ...s,
    nplPct: s.kreditOs > 0 ? (s.kreditOsNpl / s.kreditOs) * 100 : 0,
  };
}

function sumSnapshots(list: OsSnapshot[]): OsSnapshot {
  const acc = emptySnapshot();
  for (const s of list) {
    acc.kreditOs += s.kreditOs;
    acc.kreditNoa += s.kreditNoa;
    acc.kreditOsNpl += s.kreditOsNpl;
    acc.kreditNplNoa += s.kreditNplNoa;
    acc.tabunganOs += s.tabunganOs;
    acc.tabunganNoa += s.tabunganNoa;
    acc.depositoOs += s.depositoOs;
    acc.depositoNoa += s.depositoNoa;
    acc.hariInput += s.hariInput;
    if (s.lastTanggal && (!acc.lastTanggal || s.lastTanggal > acc.lastTanggal)) {
      acc.lastTanggal = s.lastTanggal;
    }
  }
  return finalizeSnapshot(acc);
}

function computeDelta(cur: OsSnapshot, prev: OsSnapshot | null): OsDelta {
  if (!prev || (prev.kreditOs === 0 && prev.tabunganOs === 0 && prev.depositoOs === 0 && prev.kreditOsNpl === 0)) {
    return {
      deltaKreditOs: 0,
      deltaKreditOsNpl: 0,
      deltaNplPct: 0,
      deltaTabunganOs: 0,
      deltaDepositoOs: 0,
    };
  }
  return {
    deltaKreditOs: cur.kreditOs - prev.kreditOs,
    deltaKreditOsNpl: cur.kreditOsNpl - prev.kreditOsNpl,
    deltaNplPct: cur.nplPct - prev.nplPct,
    deltaTabunganOs: cur.tabunganOs - prev.tabunganOs,
    deltaDepositoOs: cur.depositoOs - prev.depositoOs,
  };
}

function findCompareWeeks(weeks: Record<number, OsSnapshot>): {
  curWeek: number;
  prevWeek: number | null;
  compareLabel: string;
} {
  const activeWeeks = [1, 2, 3, 4, 5].filter(
    (w) =>
      weeks[w].hariInput > 0 ||
      weeks[w].kreditOs > 0 ||
      weeks[w].tabunganOs > 0 ||
      weeks[w].depositoOs > 0
  );
  if (activeWeeks.length === 0) {
    return { curWeek: 1, prevWeek: null, compareLabel: 'Belum ada data' };
  }
  const curWeek = activeWeeks[activeWeeks.length - 1];
  const prevWeek = activeWeeks.length >= 2 ? activeWeeks[activeWeeks.length - 2] : null;
  const compareLabel = prevWeek ? `M${curWeek} vs M${prevWeek}` : `M${curWeek} (awal)`;
  return { curWeek, prevWeek, compareLabel };
}

function fmtRpId(val: number): string {
  const abs = Math.abs(Math.round(val || 0));
  return `${val < 0 ? '-' : ''}Rp ${abs.toLocaleString('id-ID')}`;
}

/**
 * Akumulasi otomatis dari OS Harian MO (minggu terakhir pada bulan tsb) ke KelolaanTahunan bulanan.
 * Target MO yang diisi atasan TETAP dijaga dan tidak ditimpa.
 */
export async function syncOsHarianToKelolaanBulanan(
  userId: number,
  tahun: number,
  bulan: number
) {
  const latestEntry = await prisma.osHarianMO.findFirst({
    where: { userId, tahun, bulan },
    orderBy: { tanggal: 'desc' },
  });
  if (!latestEntry) return;

  const existing = await prisma.kelolaanTahunan.findUnique({
    where: { userId_tahun: { userId, tahun } },
  });
  const rows = normalizeKelolaanRows(existing?.dataJson);
  const updatedRows = rows.map((r) => {
    if (r.bulanIndex !== bulan) return r;
    return {
      ...r,
      kreditOs: latestEntry.kreditOs,
      kreditNoa: latestEntry.kreditNoa,
      kreditOsNpl: latestEntry.kreditOsNpl,
      kreditNplNoa: latestEntry.kreditNplNoa,
      tabunganOs: latestEntry.tabunganOs,
      tabunganNoa: latestEntry.tabunganNoa,
      depositoOs: latestEntry.depositoOs,
      depositoNoa: latestEntry.depositoNoa,
    };
  });

  await prisma.kelolaanTahunan.upsert({
    where: { userId_tahun: { userId, tahun } },
    update: { dataJson: JSON.stringify(updatedRows) },
    create: {
      userId,
      tahun,
      dataJson: JSON.stringify(updatedRows),
    },
  });
}

export async function computeOsMingguanData(tahun: number, bulan: number) {
  const [moUsers, dailyRows] = await Promise.all([
    prisma.user.findMany({
      where: {
        status: 'APPROVED',
        role: { in: ['MO', 'FO'] },
      },
      select: {
        id: true,
        nama: true,
        role: true,
        subKantor: true,
      },
      orderBy: [{ subKantor: 'asc' }, { nama: 'asc' }],
    }),
    prisma.osHarianMO.findMany({
      where: { tahun, bulan },
      orderBy: { tanggal: 'asc' },
    }),
  ]);

  const now = new Date();
  const isCurrentMonth = now.getFullYear() === tahun && now.getMonth() + 1 === bulan;
  const currentWeekOfMonth = isCurrentMonth
    ? getMingguKeFromDateStr(
        `${tahun}-${String(bulan).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      )
    : 4;

  // Group daily entries by userId
  const entriesByUser = new Map<number, (typeof dailyRows)[number][]>();
  for (const row of dailyRows) {
    const list = entriesByUser.get(row.userId) || [];
    list.push(row);
    entriesByUser.set(row.userId, list);
  }

  const allWarnings: WeeklyWarning[] = [];

  // 1. Per-MO: Harian -> Mingguan (M1..M5) -> Bulanan
  const perMo: MoWeeklyRollup[] = moUsers.map((u) => {
    const code = normalizeSubKantorCode(u.subKantor) || '01';
    const kkDef = KANTOR_KAS_LIST.find((k) => k.kode === code);
    const wilayah: WilayahKey = kkDef?.wilayah || 'PUSAT_1';
    const wilayahLabel = WILAYAH_DEFS.find((w) => w.key === wilayah)?.label || wilayah;
    const kantorKasNama = kkDef?.nama || u.subKantor || 'Kas Pusat';

    const userEntries = entriesByUser.get(u.id) || [];
    const weeks: Record<number, OsSnapshot> = {
      1: emptySnapshot(),
      2: emptySnapshot(),
      3: emptySnapshot(),
      4: emptySnapshot(),
      5: emptySnapshot(),
    };

    for (let w = 1; w <= 5; w++) {
      const wEntries = userEntries.filter((e) => e.mingguKe === w);
      if (wEntries.length > 0) {
        // Posisi OS mingguan = posisi penutupan (input harian terakhir di minggu tersebut)
        const latest = wEntries[wEntries.length - 1];
        weeks[w] = finalizeSnapshot({
          kreditOs: latest.kreditOs,
          kreditNoa: latest.kreditNoa,
          kreditOsNpl: latest.kreditOsNpl,
          kreditNplNoa: latest.kreditNplNoa,
          nplPct: 0,
          tabunganOs: latest.tabunganOs,
          tabunganNoa: latest.tabunganNoa,
          depositoOs: latest.depositoOs,
          depositoNoa: latest.depositoNoa,
          hariInput: wEntries.length,
          lastTanggal: latest.tanggal,
        });
      }
    }

    const { curWeek, prevWeek, compareLabel } = findCompareWeeks(weeks);
    const bulanan =
      userEntries.length > 0
        ? {
            ...weeks[curWeek],
            hariInput: userEntries.length,
          }
        : emptySnapshot();

    const wowDelta = computeDelta(weeks[curWeek], prevWeek ? weeks[prevWeek] : null);
    const moWarnings: WeeklyWarning[] = [];

    if (prevWeek && wowDelta.deltaKreditOs < 0) {
      moWarnings.push({
        id: `wow-mo-os-${u.id}`,
        scope: 'MO',
        type: 'OS_TURUN_MINGGUAN',
        targetNama: u.nama,
        subKantor: code,
        kantorKasNama,
        wilayah,
        wilayahLabel,
        judul: `OS Kredit Turun (${compareLabel}) — ${u.nama}`,
        detail: `OS Kredit ${u.nama} (${kantorKasNama}) turun ${fmtRpId(
          Math.abs(wowDelta.deltaKreditOs)
        )} pada ${compareLabel}.`,
      });
    }

    if (prevWeek && wowDelta.deltaKreditOsNpl > 0) {
      moWarnings.push({
        id: `wow-mo-npl-${u.id}`,
        scope: 'MO',
        type: 'NPL_NAIK_MINGGUAN',
        targetNama: u.nama,
        subKantor: code,
        kantorKasNama,
        wilayah,
        wilayahLabel,
        judul: `NPL Naik (${compareLabel}) — ${u.nama}`,
        detail: `OS NPL ${u.nama} (${kantorKasNama}) naik ${fmtRpId(
          wowDelta.deltaKreditOsNpl
        )} (rasio ${weeks[curWeek].nplPct.toFixed(2)}%) pada ${compareLabel}.`,
      });
    }

    if (isCurrentMonth && weeks[currentWeekOfMonth].hariInput === 0) {
      moWarnings.push({
        id: `wow-mo-input-${u.id}`,
        scope: 'MO',
        type: 'BELUM_INPUT_MINGGU_INI',
        targetNama: u.nama,
        subKantor: code,
        kantorKasNama,
        wilayah,
        wilayahLabel,
        judul: `Belum Input OS Harian M${currentWeekOfMonth} — ${u.nama}`,
        detail: `${u.nama} (${kantorKasNama}) belum menginput OS harian pada Minggu ke-${currentWeekOfMonth}.`,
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
      weeks,
      bulanan,
      wowDelta,
      compareLabel,
      warnings: moWarnings,
    };
  });

  // 2. Akumulasi ke 14 Kantor Kas (SUM semua MO pada tiap minggu M1..M5 & Bulanan)
  const perKantorKas: KantorKasWeeklyRollup[] = KANTOR_KAS_LIST.map((kk) => {
    const wilayahLabel = WILAYAH_DEFS.find((w) => w.key === kk.wilayah)?.label || kk.wilayah;
    const mos = perMo.filter((m) => m.subKantor === kk.kode);

    const weeks: Record<number, OsSnapshot> = {
      1: sumSnapshots(mos.map((m) => m.weeks[1])),
      2: sumSnapshots(mos.map((m) => m.weeks[2])),
      3: sumSnapshots(mos.map((m) => m.weeks[3])),
      4: sumSnapshots(mos.map((m) => m.weeks[4])),
      5: sumSnapshots(mos.map((m) => m.weeks[5])),
    };

    const bulanan = sumSnapshots(mos.map((m) => m.bulanan));
    const { curWeek, prevWeek, compareLabel } = findCompareWeeks(weeks);
    const wowDelta = computeDelta(weeks[curWeek], prevWeek ? weeks[prevWeek] : null);

    const kkWarnings: WeeklyWarning[] = [];
    if (prevWeek && wowDelta.deltaKreditOs < 0) {
      kkWarnings.push({
        id: `wow-kk-os-${kk.kode}`,
        scope: 'KANTOR_KAS',
        type: 'OS_TURUN_MINGGUAN',
        targetNama: kk.nama,
        subKantor: kk.kode,
        kantorKasNama: kk.nama,
        wilayah: kk.wilayah,
        wilayahLabel,
        judul: `OS Kantor Kas Turun (${compareLabel}) — ${kk.nama}`,
        detail: `Total OS Kredit ${kk.nama} turun ${fmtRpId(
          Math.abs(wowDelta.deltaKreditOs)
        )} pada ${compareLabel}.`,
      });
    }
    if (prevWeek && wowDelta.deltaKreditOsNpl > 0) {
      kkWarnings.push({
        id: `wow-kk-npl-${kk.kode}`,
        scope: 'KANTOR_KAS',
        type: 'NPL_NAIK_MINGGUAN',
        targetNama: kk.nama,
        subKantor: kk.kode,
        kantorKasNama: kk.nama,
        wilayah: kk.wilayah,
        wilayahLabel,
        judul: `NPL Kantor Kas Naik (${compareLabel}) — ${kk.nama}`,
        detail: `Total OS NPL ${kk.nama} naik ${fmtRpId(
          wowDelta.deltaKreditOsNpl
        )} (rasio ${weeks[curWeek].nplPct.toFixed(2)}%) pada ${compareLabel}.`,
      });
    }
    allWarnings.push(...kkWarnings);

    return {
      kode: kk.kode,
      nama: kk.nama,
      wilayah: kk.wilayah,
      wilayahLabel,
      moTotal: mos.length,
      moSudahInputBulanIni: mos.filter((m) => m.bulanan.hariInput > 0).length,
      weeks,
      bulanan,
      wowDelta,
      compareLabel,
      warnings: kkWarnings,
    };
  });

  // 3. Akumulasi Per Kantor (Pusat 1, Pusat 2, Cabang)
  const perWilayah: WilayahWeeklyRollup[] = WILAYAH_DEFS.map((wDef) => {
    const list = perKantorKas.filter((k) => k.wilayah === wDef.key);
    const weeks: Record<number, OsSnapshot> = {
      1: sumSnapshots(list.map((k) => k.weeks[1])),
      2: sumSnapshots(list.map((k) => k.weeks[2])),
      3: sumSnapshots(list.map((k) => k.weeks[3])),
      4: sumSnapshots(list.map((k) => k.weeks[4])),
      5: sumSnapshots(list.map((k) => k.weeks[5])),
    };
    const bulanan = sumSnapshots(list.map((k) => k.bulanan));
    const { curWeek, prevWeek, compareLabel } = findCompareWeeks(weeks);
    const wowDelta = computeDelta(weeks[curWeek], prevWeek ? weeks[prevWeek] : null);

    return {
      wilayah: wDef.key,
      label: wDef.label,
      weeks,
      bulanan,
      wowDelta,
      compareLabel,
      kantorKasList: list,
    };
  });

  // 4. Grand Total Keseluruhan
  const grandWeeks: Record<number, OsSnapshot> = {
    1: sumSnapshots(perWilayah.map((w) => w.weeks[1])),
    2: sumSnapshots(perWilayah.map((w) => w.weeks[2])),
    3: sumSnapshots(perWilayah.map((w) => w.weeks[3])),
    4: sumSnapshots(perWilayah.map((w) => w.weeks[4])),
    5: sumSnapshots(perWilayah.map((w) => w.weeks[5])),
  };
  const grandBulanan = sumSnapshots(perWilayah.map((w) => w.bulanan));
  const grandCompare = findCompareWeeks(grandWeeks);
  const grandWowDelta = computeDelta(
    grandWeeks[grandCompare.curWeek],
    grandCompare.prevWeek ? grandWeeks[grandCompare.prevWeek] : null
  );

  return {
    tahun,
    bulan,
    currentWeekOfMonth,
    perMo,
    perKantorKas,
    perWilayah,
    grandTotal: {
      weeks: grandWeeks,
      bulanan: grandBulanan,
      wowDelta: grandWowDelta,
      compareLabel: grandCompare.compareLabel,
    },
    warnings: allWarnings,
    warningSummary: {
      total: allWarnings.length,
      osTurun: allWarnings.filter((w) => w.type === 'OS_TURUN_MINGGUAN').length,
      nplNaik: allWarnings.filter((w) => w.type === 'NPL_NAIK_MINGGUAN').length,
      belumInput: allWarnings.filter((w) => w.type === 'BELUM_INPUT_MINGGU_INI').length,
    },
  };
}

export async function dispatchWeeklyOsWarnings(
  warnings: WeeklyWarning[],
  tahun: number,
  bulan: number
): Promise<{ sentCount: number; recipientCount: number }> {
  if (!warnings || warnings.length === 0) return { sentCount: 0, recipientCount: 0 };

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
    select: { id: true, role: true, subKantor: true },
  });

  const bulanNama = BULAN_NAMES[bulan - 1] || String(bulan);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  let sentCount = 0;
  const recipients = new Set<number>();

  for (const sup of supervisors) {
    const r = sup.role.toUpperCase();
    const supSub = normalizeSubKantorCode(sup.subKantor);

    const relevant = warnings.filter((w) => {
      if (r === 'DIREKTUR' || r === 'KABAG_OPERASIONAL') return true;
      if (r === 'KASUBAG_KREDIT_PUSAT_1' || r === 'KABAG_MARKETING_PUSAT_1') return w.wilayah === 'PUSAT_1';
      if (r === 'KASUBAG_KREDIT_PUSAT_2' || r === 'KABAG_MARKETING_PUSAT_2') return w.wilayah === 'PUSAT_2';
      if (r === 'KASUBAG_KREDIT_CABANG' || r === 'PIMPINAN_CABANG') return w.wilayah === 'CABANG';
      if (r === 'KEPALA_KAS') return supSub ? supSub === w.subKantor : false;
      return false;
    });

    if (relevant.length === 0) continue;

    const title = `📊 Peringatan Perkembangan Mingguan OS (${bulanNama} ${tahun}) — ${relevant.length} Temuan`;
    const existing = await prisma.notification.findFirst({
      where: { userId: sup.id, title, createdAt: { gte: startOfToday } },
      select: { id: true },
    });
    if (existing) continue;

    const preview = relevant
      .slice(0, 5)
      .map((it) => `• ${it.judul}: ${it.detail}`)
      .join('\n');
    const tail =
      relevant.length > 5
        ? `\n...dan ${relevant.length - 5} temuan lainnya. Buka menu OS Harian & Mingguan MO.`
        : '\nSegera cek menu OS Harian & Mingguan MO untuk mengambil tindakan.';

    await prisma.notification.create({
      data: {
        userId: sup.id,
        title,
        message: `${preview}${tail}`,
      },
    });
    sentCount++;
    recipients.add(sup.id);
  }

  return { sentCount, recipientCount: recipients.size };
}
