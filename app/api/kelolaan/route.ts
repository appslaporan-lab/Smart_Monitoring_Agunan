import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import {
  KELOLAAN_SUPERVISOR_ROLES,
  normalizeKelolaanRows,
} from '@/lib/kelolaanConfig';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const tahun = Number(searchParams.get('tahun')) || new Date().getFullYear();
  const isSupervisor = KELOLAAN_SUPERVISOR_ROLES.includes(user.role.toUpperCase());
  const requestedUserId = Number(searchParams.get('userId')) || user.id;
  const targetUserId = isSupervisor ? requestedUserId : user.id;

  try {
    const [targetUser, rec] = await Promise.all([
      prisma.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, nama: true, role: true, kantor: true, subKantor: true },
      }),
      prisma.kelolaanTahunan.findUnique({
        where: { userId_tahun: { userId: targetUserId, tahun } },
      }),
    ]);

    const rows = normalizeKelolaanRows(rec?.dataJson);

    return NextResponse.json({
      tahun,
      targetUser,
      rows,
      updatedAt: rec?.updatedAt || null,
    });
  } catch (error: any) {
    console.error('Error loading kelolaan:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal memuat data kelolaan.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role.toUpperCase() === 'SPI') {
    return NextResponse.json(
      { error: 'Role SPI hanya memiliki akses lihat (Read-Only).' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const { userId, tahun, rows } = body;

    if (!tahun || !Array.isArray(rows)) {
      return NextResponse.json(
        { error: 'Parameter tahun dan data kelolaan wajib diisi.' },
        { status: 400 }
      );
    }

    const isSupervisor = KELOLAAN_SUPERVISOR_ROLES.includes(user.role.toUpperCase());
    const targetUserId = isSupervisor && userId ? Number(userId) : user.id;

    const saved = await prisma.kelolaanTahunan.upsert({
      where: { userId_tahun: { userId: targetUserId, tahun: Number(tahun) } },
      update: { dataJson: JSON.stringify(rows) },
      create: {
        userId: targetUserId,
        tahun: Number(tahun),
        dataJson: JSON.stringify(rows),
      },
    });

    return NextResponse.json({ success: true, record: saved });
  } catch (error: any) {
    console.error('Error saving kelolaan:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal menyimpan data kelolaan.' },
      { status: 500 }
    );
  }
}
