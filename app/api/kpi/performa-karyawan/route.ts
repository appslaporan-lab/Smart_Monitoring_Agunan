import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { BULAN_NAMES } from '@/lib/kpiChecklist';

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
  const periode = (searchParams.get('periode') || 'HARIAN').toUpperCase(); // HARIAN | BULANAN | SEMESTERAN | TAHUNAN
  const tahun = Number(searchParams.get('tahun')) || new Date().getFullYear();
  const bulan = Number(searchParams.get('bulan')) || new Date().getMonth() + 1;
  const semester = Number(searchParams.get('semester')) || (bulan <= 6 ? 1 : 2);
  const filterUserId = searchParams.get('userId') || 'ALL';

  const isSupervisor = SUPERVISOR_ROLES.includes(user.role.toUpperCase());

  // Tentukan rentang tanggal query
  let startDate: Date;
  let endDate: Date;

  if (periode === 'HARIAN') {
    startDate = new Date(Date.UTC(tahun, bulan - 1, 1));
    endDate = new Date(Date.UTC(tahun, bulan, 1));
  } else if (periode === 'SEMESTERAN') {
    const startMonth = semester === 1 ? 0 : 6;
    const endMonth = semester === 1 ? 6 : 12;
    startDate = new Date(Date.UTC(tahun, startMonth, 1));
    endDate = new Date(Date.UTC(tahun, endMonth, 1));
  } else {
    // BULANAN & TAHUNAN -> 1 tahun penuh
    startDate = new Date(Date.UTC(tahun, 0, 1));
    endDate = new Date(Date.UTC(tahun + 1, 0, 1));
  }

  const wherePerf: any = {
    tanggal: {
      gte: startDate,
      lt: endDate,
    },
  };

  if (!isSupervisor) {
    wherePerf.userId = user.id;
  } else if (filterUserId !== 'ALL') {
    wherePerf.userId = Number(filterUserId);
  }

  try {
    const [perfRecords, rabRecords] = await Promise.all([
      prisma.performaKaryawan.findMany({
        where: wherePerf,
        include: {
          user: { select: { id: true, nama: true, role: true } },
        },
        orderBy: [{ tanggal: 'desc' }, { userId: 'asc' }],
      }),
      // Sertakan RAB yang sudah dieksekusi Teller sebagai Transaksi Non Tunai
      prisma.pengajuanRab.findMany({
        where: {
          status: 'SUDAH_INPUT',
          waktuTeller: {
            gte: startDate,
            lt: endDate,
          },
          ...(!isSupervisor
            ? { tellerId: user.id }
            : filterUserId !== 'ALL'
            ? { tellerId: Number(filterUserId) }
            : {}),
        },
        select: {
          id: true,
          tellerId: true,
          tellerNama: true,
          waktuTeller: true,
          nominal: true,
        },
      }),
    ]);

    // Map user info for RAB records
    const rabUserIds = Array.from(
      new Set(rabRecords.map((r) => r.tellerId).filter((id): id is number => Boolean(id)))
    );
    const rabUsers =
      rabUserIds.length > 0
        ? await prisma.user.findMany({
            where: { id: { in: rabUserIds } },
            select: { id: true, nama: true, role: true },
          })
        : [];
    const rabUserMap = new Map(rabUsers.map((u) => [u.id, u]));

    type AggRow = {
      key: string;
      periodeLabel: string;
      sortKey: string;
      userId: number;
      nama: string;
      role: string;
      tunaiCount: number;
      tunaiNominal: number;
      nonTunaiCount: number;
      nonTunaiNominal: number;
      totalCount: number;
      totalNominal: number;
      kesalahan: number;
      rincian: string[];
    };

    const grouped = new Map<string, AggRow>();

    const getBucketMeta = (dt: Date) => {
      const y = dt.getUTCFullYear();
      const m = dt.getUTCMonth() + 1;
      const d = dt.getUTCDate();
      if (periode === 'HARIAN') {
        const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        return { bucketKey: iso, periodeLabel: iso, sortKey: iso };
      }
      if (periode === 'BULANAN') {
        const ym = `${y}-${String(m).padStart(2, '0')}`;
        return { bucketKey: ym, periodeLabel: `${BULAN_NAMES[m - 1]} ${y}`, sortKey: ym };
      }
      if (periode === 'SEMESTERAN') {
        const sem = m <= 6 ? 1 : 2;
        return {
          bucketKey: `${y}-S${sem}`,
          periodeLabel: `Semester ${sem === 1 ? 'I (Jan–Jun)' : 'II (Jul–Des)'} ${y}`,
          sortKey: `${y}-S${sem}`,
        };
      }
      return { bucketKey: String(y), periodeLabel: `Tahun ${y}`, sortKey: String(y) };
    };

    const ensureRow = (dt: Date, uId: number, nama: string, role: string) => {
      const { bucketKey, periodeLabel, sortKey } = getBucketMeta(dt);
      const mapKey = `${bucketKey}_${uId}`;
      let row = grouped.get(mapKey);
      if (!row) {
        row = {
          key: mapKey,
          periodeLabel,
          sortKey,
          userId: uId,
          nama,
          role,
          tunaiCount: 0,
          tunaiNominal: 0,
          nonTunaiCount: 0,
          nonTunaiNominal: 0,
          totalCount: 0,
          totalNominal: 0,
          kesalahan: 0,
          rincian: [],
        };
        grouped.set(mapKey, row);
      }
      return row;
    };

    for (const rec of perfRecords) {
      const dt = new Date(rec.tanggal);
      const row = ensureRow(dt, rec.userId, rec.user.nama, rec.user.role);
      const isNonTunai = isNonTunaiKegiatan(rec.kegiatan);
      if (isNonTunai) {
        row.nonTunaiCount += rec.jumlahKegiatan;
        row.nonTunaiNominal += rec.nominal;
      } else {
        row.tunaiCount += rec.jumlahKegiatan;
        row.tunaiNominal += rec.nominal;
      }
      row.totalCount += rec.jumlahKegiatan;
      row.totalNominal += rec.nominal;
      row.kesalahan += rec.kesalahan;
      if (periode === 'HARIAN') {
        row.rincian.push(`${rec.kegiatan}: ${rec.jumlahKegiatan} trx`);
      }
    }

    for (const rab of rabRecords) {
      if (!rab.waktuTeller) continue;
      const uId = rab.tellerId || 0;
      const uObj = uId ? rabUserMap.get(uId) : null;
      const nama = uObj?.nama || rab.tellerNama || 'Teller';
      const role = uObj?.role || 'TELLER';
      const row = ensureRow(new Date(rab.waktuTeller), uId, nama, role);
      row.nonTunaiCount += 1;
      row.nonTunaiNominal += Number(rab.nominal) || 0;
      row.totalCount += 1;
      row.totalNominal += Number(rab.nominal) || 0;
      if (periode === 'HARIAN' && !row.rincian.includes('Eksekusi RAB (Non Tunai)')) {
        row.rincian.push('Eksekusi RAB (Non Tunai)');
      }
    }

    const rows = Array.from(grouped.values()).sort((a, b) => {
      if (b.sortKey !== a.sortKey) return b.sortKey.localeCompare(a.sortKey);
      return a.nama.localeCompare(b.nama);
    });

    const summary = rows.reduce(
      (acc, r) => ({
        tunaiCount: acc.tunaiCount + r.tunaiCount,
        tunaiNominal: acc.tunaiNominal + r.tunaiNominal,
        nonTunaiCount: acc.nonTunaiCount + r.nonTunaiCount,
        nonTunaiNominal: acc.nonTunaiNominal + r.nonTunaiNominal,
        totalCount: acc.totalCount + r.totalCount,
        totalNominal: acc.totalNominal + r.totalNominal,
        kesalahan: acc.kesalahan + r.kesalahan,
      }),
      {
        tunaiCount: 0,
        tunaiNominal: 0,
        nonTunaiCount: 0,
        nonTunaiNominal: 0,
        totalCount: 0,
        totalNominal: 0,
        kesalahan: 0,
      }
    );

    return NextResponse.json({ rows, summary, periode, tahun, bulan, semester });
  } catch (error: any) {
    console.error('Error fetching performa karyawan report:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal memuat laporan performa karyawan.' },
      { status: 500 }
    );
  }
}
