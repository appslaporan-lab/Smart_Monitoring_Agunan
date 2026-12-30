import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { BULAN_NAMES } from '@/lib/kpiChecklist';
import { SUB_KANTOR_NAMES, getSubKantorName } from '@/lib/kantor';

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
  if (tokens && tokens.length > 0) {
    return tokens[tokens.length - 1];
  }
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
  const periode = (searchParams.get('periode') || 'HARIAN').toUpperCase();
  const tahun = Number(searchParams.get('tahun')) || new Date().getFullYear();
  const bulan = Number(searchParams.get('bulan')) || new Date().getMonth() + 1;
  const semester = Number(searchParams.get('semester')) || (bulan <= 6 ? 1 : 2);
  const filterUserId = searchParams.get('userId') || 'ALL';
  const filterSubKantor = searchParams.get('subKantor') || 'ALL';

  const isSupervisor = SUPERVISOR_ROLES.includes(user.role.toUpperCase());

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
    const [perfRecords, rabRecords, allApprovedUsers] = await Promise.all([
      prisma.performaKaryawan.findMany({
        where: wherePerf,
        include: {
          user: { select: { id: true, nama: true, role: true, subKantor: true } },
        },
        orderBy: [{ tanggal: 'desc' }, { userId: 'asc' }],
      }),
      // Ambil seluruh RAB SUDAH_INPUT dalam rentang tanggal, lalu cocokkan ke Kantor Kas masing-masing Teller
      prisma.pengajuanRab.findMany({
        where: {
          status: 'SUDAH_INPUT',
          waktuTeller: {
            gte: startDate,
            lt: endDate,
          },
        },
        select: {
          id: true,
          subKantor: true,
          tellerId: true,
          tellerNama: true,
          waktuTeller: true,
          nominal: true,
        },
      }),
      prisma.user.findMany({
        where: { status: 'APPROVED' },
        select: { id: true, nama: true, role: true, subKantor: true },
      }),
    ]);

    const userById = new Map(allApprovedUsers.map((u) => [u.id, u]));
    // Mapping Kantor Kas (kode 2 digit) -> Teller di Kantor Kas tersebut
    const tellerBySubCode = new Map<string, (typeof allApprovedUsers)[number]>();
    for (const u of allApprovedUsers) {
      if (u.role === 'TELLER') {
        const sc = extractSubCode(u.subKantor);
        if (sc && !tellerBySubCode.has(sc)) {
          tellerBySubCode.set(sc, u);
        }
      }
    }

    const activeUserId = !isSupervisor
      ? user.id
      : filterUserId !== 'ALL'
      ? Number(filterUserId)
      : null;
    const activeUserObj = activeUserId ? userById.get(activeUserId) : null;
    const activeUserSubCode = activeUserObj ? extractSubCode(activeUserObj.subKantor) : null;

    type AggRow = {
      key: string;
      periodeLabel: string;
      sortKey: string;
      userId: number;
      nama: string;
      role: string;
      kantorKas: string;
      subCode: string;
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

    const ensureRow = (
      dt: Date,
      uId: number,
      nama: string,
      role: string,
      subKantor: string | null | undefined
    ) => {
      const { bucketKey, periodeLabel, sortKey } = getBucketMeta(dt);
      const sc = extractSubCode(subKantor) || '';
      const mapKey = `${bucketKey}_${uId}_${sc}`;
      let row = grouped.get(mapKey);
      if (!row) {
        row = {
          key: mapKey,
          periodeLabel,
          sortKey,
          userId: uId,
          nama,
          role,
          kantorKas: sc ? SUB_KANTOR_NAMES[sc] || getSubKantorName(subKantor) : getSubKantorName(subKantor),
          subCode: sc,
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

    // 1. Proses PerformaKaryawan (Tunai & Non Tunai dari upload Excel Teller)
    for (const rec of perfRecords) {
      const recSubCode = extractSubCode(rec.user.subKantor);
      if (isSupervisor && filterSubKantor !== 'ALL' && recSubCode !== filterSubKantor) {
        continue;
      }
      const dt = new Date(rec.tanggal);
      const row = ensureRow(dt, rec.userId, rec.user.nama, rec.user.role, rec.user.subKantor);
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

    // 2. Proses RAB SUDAH_INPUT sebagai Transaksi Non Tunai sesuai Kantor Kas masing-masing Teller
    for (const rab of rabRecords) {
      if (!rab.waktuTeller) continue;
      const rabSubCode = extractSubCode(rab.subKantor);

      // Filter Kantor Kas bila dipilih supervisor
      if (isSupervisor && filterSubKantor !== 'ALL' && rabSubCode !== filterSubKantor) {
        continue;
      }

      // Tentukan Teller pemilik transaksi berdasarkan Kantor Kas RAB
      const tellerById = rab.tellerId ? userById.get(rab.tellerId) : null;
      const tellerByIdSub = tellerById ? extractSubCode(tellerById.subKantor) : null;

      let matchedUser =
        tellerById && (!rabSubCode || tellerByIdSub === rabSubCode)
          ? tellerById
          : rabSubCode
          ? tellerBySubCode.get(rabSubCode) || tellerById
          : tellerById;

      // Jika sedang melihat 1 user spesifik (non-supervisor atau supervisor memilih 1 user):
      // Wajib cocokkan Kantor Kas teller tersebut dengan Kantor Kas RAB!
      if (activeUserId && activeUserObj) {
        if (activeUserSubCode) {
          if (rabSubCode !== activeUserSubCode) continue;
          matchedUser = activeUserObj;
        } else if (rab.tellerId !== activeUserId) {
          continue;
        }
      }

      const uId = matchedUser?.id || rab.tellerId || 0;
      const nama =
        matchedUser?.nama ||
        rab.tellerNama ||
        `Teller ${rabSubCode ? SUB_KANTOR_NAMES[rabSubCode] || rabSubCode : ''}`.trim();
      const role = matchedUser?.role || 'TELLER';
      const kantorRef = rabSubCode || matchedUser?.subKantor || rab.subKantor;

      const row = ensureRow(new Date(rab.waktuTeller), uId, nama, role, kantorRef);
      row.nonTunaiCount += 1;
      row.nonTunaiNominal += Number(rab.nominal) || 0;
      row.totalCount += 1;
      row.totalNominal += Number(rab.nominal) || 0;
      const rabLabel = `Non Tunai RAB (${row.kantorKas})`;
      if (periode === 'HARIAN' && !row.rincian.includes(rabLabel)) {
        row.rincian.push(rabLabel);
      }
    }

    const rows = Array.from(grouped.values()).sort((a, b) => {
      if (b.sortKey !== a.sortKey) return b.sortKey.localeCompare(a.sortKey);
      if (a.subCode !== b.subCode) return a.subCode.localeCompare(b.subCode);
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
