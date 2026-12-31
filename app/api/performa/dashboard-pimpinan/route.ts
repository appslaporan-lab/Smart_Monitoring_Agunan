import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import {
  canAccessKantorData,
  getKantorGroup,
  getSubKantorName,
  KANTOR_LABEL,
} from '@/lib/kantor';
import { getRoleWorkspaceMeta } from '@/lib/roleWorkspace';

export const dynamic = 'force-dynamic';

const ALLOWED_ROLES = [
  'SUPERADMIN',
  'DIREKTUR',
  'DIREKSI',
  'PIMPINAN_CABANG',
  'KABAG_OPERASIONAL',
  'KABAG_MARKETING',
  'KABAG_MARKETING_PUSAT_1',
  'KABAG_MARKETING_PUSAT_2',
  'KASUBAG_KREDIT',
  'KASUBAG_KREDIT_PUSAT_1',
  'KASUBAG_KREDIT_PUSAT_2',
  'KASUBAG_KREDIT_CABANG',
  'KASUBAG_PUSAT',
  'KASUBAG_CABANG',
  'KASUBAG_REMEDIAL',
  'KEPALA_KAS',
  'SPI',
];

const GLOBAL_ROLES = ['SUPERADMIN', 'DIREKTUR', 'DIREKSI', 'KABAG_OPERASIONAL', 'KASUBAG_REMEDIAL', 'SPI'];

type KolSummary = {
  totalNoa: number;
  totalOs: number;
  k1Noa: number;
  k1Os: number;
  k2Noa: number;
  k2Os: number;
  k3Noa: number;
  k3Os: number;
  k4Noa: number;
  k4Os: number;
  k5Noa: number;
  k5Os: number;
  nonNplNoa: number;
  nonNplOs: number;
  nplNoa: number;
  nplOs: number;
  nplPct: number;
};

function emptyKol(): KolSummary {
  return {
    totalNoa: 0,
    totalOs: 0,
    k1Noa: 0,
    k1Os: 0,
    k2Noa: 0,
    k2Os: 0,
    k3Noa: 0,
    k3Os: 0,
    k4Noa: 0,
    k4Os: 0,
    k5Noa: 0,
    k5Os: 0,
    nonNplNoa: 0,
    nonNplOs: 0,
    nplNoa: 0,
    nplOs: 0,
    nplPct: 0,
  };
}

function addRowToKol(acc: KolSummary, kdKol: string | null, osVal: number | null) {
  const os = Number(osVal) || 0;
  const kol = String(kdKol || '').trim();
  acc.totalNoa += 1;
  acc.totalOs += os;
  if (kol === '1') {
    acc.k1Noa += 1;
    acc.k1Os += os;
    acc.nonNplNoa += 1;
    acc.nonNplOs += os;
  } else if (kol === '2') {
    acc.k2Noa += 1;
    acc.k2Os += os;
    acc.nonNplNoa += 1;
    acc.nonNplOs += os;
  } else if (kol === '3') {
    acc.k3Noa += 1;
    acc.k3Os += os;
    acc.nplNoa += 1;
    acc.nplOs += os;
  } else if (kol === '4') {
    acc.k4Noa += 1;
    acc.k4Os += os;
    acc.nplNoa += 1;
    acc.nplOs += os;
  } else if (kol === '5' || kol === '6') {
    acc.k5Noa += 1;
    acc.k5Os += os;
    acc.nplNoa += 1;
    acc.nplOs += os;
  } else {
    acc.nonNplNoa += 1;
    acc.nonNplOs += os;
  }
}

function finalizeKol(acc: KolSummary): KolSummary {
  acc.nplPct = acc.totalOs > 0 ? (acc.nplOs / acc.totalOs) * 100 : 0;
  return acc;
}

function extractSubKode(subKantor: string | null | undefined): string {
  if (!subKantor) return '-';
  const m = subKantor.match(/\b\d{2}\b/g);
  return m ? m[m.length - 1] : subKantor;
}

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const role = user.role.toUpperCase();
  if (!ALLOWED_ROLES.includes(role)) {
    return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const requestedPeriodeId = Number(searchParams.get('periodeId')) || 0;
  const wilayahFilterParam = (searchParams.get('wilayah') || 'ALL').toUpperCase();

  try {
    const semuaPeriode = await prisma.periodeNominatif.findMany({
      where: { jenisUpload: 'PERFORM_KOLEKTIBILITAS' },
      orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }],
      select: { id: true, bulan: true, tahun: true, namaFile: true, totalBaris: true },
    });

    const roleMeta = getRoleWorkspaceMeta(role);
    const isGlobal = GLOBAL_ROLES.includes(role);

    // Scope label sesuai jabatan
    let scopeLabel = 'Konsolidasi Seluruh Kantor';
    if (role === 'KEPALA_KAS') {
      scopeLabel = getSubKantorName(user.subKantor);
    } else if (role === 'KASUBAG_KREDIT_PUSAT_1' || role === 'KABAG_MARKETING_PUSAT_1') {
      scopeLabel = 'Wilayah Pusat 1';
    } else if (role === 'KASUBAG_KREDIT_PUSAT_2' || role === 'KABAG_MARKETING_PUSAT_2') {
      scopeLabel = 'Wilayah Pusat 2';
    } else if (role === 'KASUBAG_KREDIT_CABANG' || role === 'PIMPINAN_CABANG') {
      scopeLabel = 'Wilayah Cabang';
    } else if (isGlobal && wilayahFilterParam !== 'ALL') {
      scopeLabel = `Wilayah ${KANTOR_LABEL[wilayahFilterParam] || wilayahFilterParam}`;
    }

    if (semuaPeriode.length === 0) {
      return NextResponse.json({
        role,
        roleLabel: roleMeta.label,
        scopeLabel,
        isGlobal,
        isReadOnly: role === 'SPI',
        semuaPeriode: [],
        periodeAktif: null,
        periodeSebelumnya: null,
        summary: emptyKol(),
        prevSummary: null,
        perKantorKas: [],
        perAo: [],
        perProduk: [],
        perSektor: [],
        pendingTasks: { rabPending: 0, rencanaMoPending: 0, kunjunganBulanIni: 0 },
      });
    }

    const periodeAktif =
      (requestedPeriodeId ? semuaPeriode.find((p) => p.id === requestedPeriodeId) : null) ||
      semuaPeriode[0];
    const activeIdx = semuaPeriode.findIndex((p) => p.id === periodeAktif.id);
    const periodeSebelumnya = semuaPeriode[activeIdx + 1] || null;

    const todayStr = new Date().toISOString().slice(0, 10);
    const startOfMonth = new Date(periodeAktif.tahun, periodeAktif.bulan - 1, 1);
    const startOfNextMonth = new Date(periodeAktif.tahun, periodeAktif.bulan, 1);

    const [rawRows, rawPrevRows, allMasterAo, pendingRabs, pendingRencanas, kunjungansMonth] =
      await Promise.all([
        prisma.pinjamanPeriode.findMany({
          where: { periodeId: periodeAktif.id },
          select: {
            subKantor: true,
            namaAO: true,
            kdKolektibilitas: true,
            outstanding: true,
            produkKredit: true,
            sektorEkonomi: true,
          },
        }),
        periodeSebelumnya
          ? prisma.pinjamanPeriode.findMany({
              where: { periodeId: periodeSebelumnya.id },
              select: {
                subKantor: true,
                kdKolektibilitas: true,
                outstanding: true,
              },
            })
          : Promise.resolve([]),
        prisma.masterAo.findMany(),
        prisma.pengajuanRab.findMany({
          where: { status: 'PENDING_VERIFIKASI' },
          select: { id: true, subKantor: true },
        }),
        prisma.rencanaKunjunganHarianMO.findMany({
          where: { tanggal: todayStr, statusPagi: 'DIAJUKAN' },
          include: { user: { select: { subKantor: true } } },
        }),
        prisma.kunjunganPenagihan.findMany({
          where: { tanggalKunjungan: { gte: startOfMonth, lt: startOfNextMonth } },
          include: { pinjamanPeriode: { select: { subKantor: true } } },
        }),
      ]);

    const aoMap = new Map(allMasterAo.map((a) => [a.rawName, a.mappedName]));

    const filterByAccess = (subKantor: string | null | undefined) => {
      if (!canAccessKantorData(user.role, user.kantor, user.subKantor, subKantor)) return false;
      if (isGlobal && wilayahFilterParam !== 'ALL') {
        return getKantorGroup(subKantor) === wilayahFilterParam;
      }
      return true;
    };

    const rows = rawRows.filter((r) => filterByAccess(r.subKantor));
    const prevRows = rawPrevRows.filter((r) => filterByAccess(r.subKantor));

    const summary = emptyKol();
    const kkMap = new Map<string, { kode: string; nama: string; wilayah: string; stats: KolSummary }>();
    const aoAggMap = new Map<string, { namaAo: string; subKantorNama: string; stats: KolSummary }>();
    const produkMap = new Map<string, KolSummary>();
    const sektorMap = new Map<string, KolSummary>();

    for (const r of rows) {
      addRowToKol(summary, r.kdKolektibilitas, r.outstanding);

      // Per Kantor Kas
      const kode = extractSubKode(r.subKantor);
      const namaKas = getSubKantorName(r.subKantor);
      const wilayahKey = getKantorGroup(r.subKantor) || 'LAINNYA';
      const wilayahLabel = KANTOR_LABEL[wilayahKey] || wilayahKey;
      if (!kkMap.has(kode)) {
        kkMap.set(kode, { kode, nama: namaKas, wilayah: wilayahLabel, stats: emptyKol() });
      }
      addRowToKol(kkMap.get(kode)!.stats, r.kdKolektibilitas, r.outstanding);

      // Per AO / MO
      const rawAo = (r.namaAO || 'TANPA AO').trim();
      const mappedAo = aoMap.get(rawAo) || rawAo;
      if (!aoAggMap.has(mappedAo)) {
        aoAggMap.set(mappedAo, { namaAo: mappedAo, subKantorNama: namaKas, stats: emptyKol() });
      }
      addRowToKol(aoAggMap.get(mappedAo)!.stats, r.kdKolektibilitas, r.outstanding);

      // Per Produk Kredit
      const prod = (r.produkKredit || 'LAINNYA').trim();
      if (!produkMap.has(prod)) produkMap.set(prod, emptyKol());
      addRowToKol(produkMap.get(prod)!, r.kdKolektibilitas, r.outstanding);

      // Per Sektor Ekonomi
      const sekt = (r.sektorEkonomi || 'LAINNYA').trim();
      if (!sektorMap.has(sekt)) sektorMap.set(sekt, emptyKol());
      addRowToKol(sektorMap.get(sekt)!, r.kdKolektibilitas, r.outstanding);
    }

    finalizeKol(summary);

    let prevSummary: KolSummary | null = null;
    if (periodeSebelumnya) {
      prevSummary = emptyKol();
      for (const r of prevRows) {
        addRowToKol(prevSummary, r.kdKolektibilitas, r.outstanding);
      }
      finalizeKol(prevSummary);
    }

    const perKantorKas = Array.from(kkMap.values())
      .map((x) => ({ ...x, stats: finalizeKol(x.stats) }))
      .sort((a, b) => b.stats.totalOs - a.stats.totalOs);

    const perAo = Array.from(aoAggMap.values())
      .map((x) => ({ ...x, stats: finalizeKol(x.stats) }))
      .sort((a, b) => b.stats.totalOs - a.stats.totalOs);

    const perProduk = Array.from(produkMap.entries())
      .map(([label, stats]) => ({ label, stats: finalizeKol(stats) }))
      .sort((a, b) => b.stats.totalOs - a.stats.totalOs);

    const perSektor = Array.from(sektorMap.entries())
      .map(([label, stats]) => ({ label, stats: finalizeKol(stats) }))
      .sort((a, b) => b.stats.totalOs - a.stats.totalOs)
      .slice(0, 10);

    const rabPending = pendingRabs.filter((r) => filterByAccess(r.subKantor)).length;
    const rencanaMoPending = pendingRencanas.filter((r) => filterByAccess(r.user?.subKantor)).length;
    const kunjunganBulanIni = kunjungansMonth.filter((k) =>
      filterByAccess(k.pinjamanPeriode?.subKantor)
    ).length;

    return NextResponse.json({
      role,
      roleLabel: roleMeta.label,
      scopeLabel,
      isGlobal,
      isReadOnly: role === 'SPI',
      semuaPeriode,
      periodeAktif,
      periodeSebelumnya,
      summary,
      prevSummary,
      perKantorKas,
      perAo,
      perProduk,
      perSektor,
      pendingTasks: {
        rabPending,
        rencanaMoPending,
        kunjunganBulanIni,
      },
    });
  } catch (error: any) {
    console.error('Error loading dashboard pimpinan:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal memuat dashboard pimpinan.' },
      { status: 500 }
    );
  }
}
