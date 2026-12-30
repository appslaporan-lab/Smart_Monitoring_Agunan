import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import {
  KPI_BULANAN_TEMPLATES,
  hitungGradeKpi,
} from '@/lib/kpiBulananConfig';
import type { KategoriRoleKey } from '@/lib/kpiChecklist';

export const dynamic = 'force-dynamic';

const SUPERVISOR_ROLES = [
  'SUPERADMIN',
  'DIREKTUR',
  'DIREKSI',
  'SPI',
  'KABAG_OPERASIONAL',
  'KABAG_MARKETING',
  'KABAG_KEPATUHAN',
  'KABAG_AUDIT_INTERNAL_SAF',
  'PIMPINAN_CABANG',
  'KEPALA_KAS',
  'KASUBAG_PUSAT',
  'KASUBAG_CABANG',
  'KASUBAG_KREDIT',
  'KASUBAG_KREDIT_PUSAT_1',
  'KASUBAG_KREDIT_PUSAT_2',
  'KASUBAG_KREDIT_CABANG',
  'KASUBAG_REMEDIAL',
];

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const kategoriRole = (searchParams.get('kategoriRole') || 'CS') as KategoriRoleKey;
  const tahun = Number(searchParams.get('tahun')) || new Date().getFullYear();
  const bulan = Number(searchParams.get('bulan')) || new Date().getMonth() + 1;

  const isSupervisor = SUPERVISOR_ROLES.includes(user.role.toUpperCase());
  const requestedUserId = Number(searchParams.get('userId')) || user.id;
  const targetUserId = isSupervisor ? requestedUserId : user.id;

  try {
    const record = await prisma.kpiBulananPenilaian.findUnique({
      where: {
        userId_kategoriRole_tahun_bulan: {
          userId: targetUserId,
          kategoriRole,
          tahun,
          bulan,
        },
      },
    });

    if (!record) {
      return NextResponse.json({
        record: null,
        pekerjaan: {},
        kesalahan: {},
        atasan: {},
        catatan: '',
        dinilaiOleh: '',
      });
    }

    return NextResponse.json({
      record,
      pekerjaan: JSON.parse(record.pekerjaan || '{}'),
      kesalahan: JSON.parse(record.kesalahan || '{}'),
      atasan: JSON.parse(record.atasan || '{}'),
      catatan: record.catatan || '',
      dinilaiOleh: record.dinilaiOleh || '',
    });
  } catch (error: any) {
    console.error('Error fetching KPI Bulanan:', error);
    return NextResponse.json({ error: error.message || 'Gagal memuat KPI Bulanan.' }, { status: 500 });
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
      kategoriRole,
      tahun,
      bulan,
      pekerjaan,
      kesalahan,
      atasan,
      catatan,
      dinilaiOleh,
    } = body;

    if (!kategoriRole || !tahun || !bulan) {
      return NextResponse.json({ error: 'Parameter kategoriRole, tahun, dan bulan wajib diisi.' }, { status: 400 });
    }

    const isSupervisor = SUPERVISOR_ROLES.includes(user.role.toUpperCase());
    const targetUserId = isSupervisor && userId ? Number(userId) : user.id;

    const template = KPI_BULANAN_TEMPLATES[kategoriRole as KategoriRoleKey] || KPI_BULANAN_TEMPLATES.CS;

    const pekMap: Record<string, number> = pekerjaan || {};
    const kesMap: Record<string, number> = kesalahan || {};
    const ataMap: Record<string, number> = atasan || {};

    const totalPekerjaan = template.indikatorPekerjaan.reduce(
      (sum, item) => sum + (Number(pekMap[String(item.no)]) || 0),
      0
    );
    const totalKesalahan = template.indikatorKesalahan.reduce(
      (sum, item) => sum + (Number(kesMap[String(item.no)]) || 0),
      0
    );
    const totalAtasan = template.penilaianAtasan.reduce(
      (sum, item) => sum + (Number(ataMap[String(item.no)]) || 0),
      0
    );

    const skorAkhir = totalPekerjaan - totalKesalahan + totalAtasan;
    const gradeInfo = hitungGradeKpi(skorAkhir);

    const saved = await prisma.kpiBulananPenilaian.upsert({
      where: {
        userId_kategoriRole_tahun_bulan: {
          userId: targetUserId,
          kategoriRole,
          tahun: Number(tahun),
          bulan: Number(bulan),
        },
      },
      update: {
        pekerjaan: JSON.stringify(pekMap),
        kesalahan: JSON.stringify(kesMap),
        atasan: JSON.stringify(ataMap),
        totalPekerjaan,
        totalKesalahan,
        totalAtasan,
        skorAkhir,
        grade: gradeInfo.grade,
        dinilaiOleh: dinilaiOleh?.trim() || user.nama,
        catatan: catatan?.trim() || null,
      },
      create: {
        userId: targetUserId,
        kategoriRole,
        tahun: Number(tahun),
        bulan: Number(bulan),
        pekerjaan: JSON.stringify(pekMap),
        kesalahan: JSON.stringify(kesMap),
        atasan: JSON.stringify(ataMap),
        totalPekerjaan,
        totalKesalahan,
        totalAtasan,
        skorAkhir,
        grade: gradeInfo.grade,
        dinilaiOleh: dinilaiOleh?.trim() || user.nama,
        catatan: catatan?.trim() || null,
      },
    });

    return NextResponse.json({ success: true, record: saved });
  } catch (error: any) {
    console.error('Error saving KPI Bulanan:', error);
    return NextResponse.json({ error: error.message || 'Gagal menyimpan KPI Bulanan.' }, { status: 500 });
  }
}
