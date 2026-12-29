import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { ABSENSI_ADMIN_ROLES, DEFAULT_KANTOR_LOKASI } from '@/lib/absensi';

export const dynamic = 'force-dynamic';

export async function ensureSeededLokasi() {
  const count = await prisma.absensiLokasiKantor.count();
  if (count === 0) {
    await prisma.absensiLokasiKantor.createMany({
      data: DEFAULT_KANTOR_LOKASI.map((k) => ({
        kodeKantor: k.kodeKantor,
        namaKantor: k.namaKantor,
        alamat: k.alamat,
        latitude: k.latitude,
        longitude: k.longitude,
        radiusMeter: k.radiusMeter,
        jamMasuk: '07:30',
        jamPulang: '16:00',
        isActive: true,
      })),
      skipDuplicates: true,
    });
  }
  return prisma.absensiLokasiKantor.findMany({
    where: { isActive: true },
    orderBy: { kodeKantor: 'asc' },
  });
}

export async function GET() {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const locations = await ensureSeededLokasi();
    return NextResponse.json({ locations });
  } catch (error: any) {
    console.error('Error fetching absensi locations:', error);
    return NextResponse.json({ error: error.message || 'Gagal memuat lokasi kantor.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!ABSENSI_ADMIN_ROLES.includes(user.role.toUpperCase())) {
    return NextResponse.json({ error: 'Anda tidak memiliki izin mengubah koordinat kantor.' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, namaKantor, alamat, latitude, longitude, radiusMeter, jamMasuk, jamPulang } = body;

    if (!id || latitude === undefined || longitude === undefined) {
      return NextResponse.json({ error: 'ID, latitude, dan longitude wajib diisi.' }, { status: 400 });
    }

    const updated = await prisma.absensiLokasiKantor.update({
      where: { id: Number(id) },
      data: {
        namaKantor: namaKantor?.trim() || undefined,
        alamat: alamat !== undefined ? String(alamat).trim() : undefined,
        latitude: Number(latitude),
        longitude: Number(longitude),
        radiusMeter: Math.max(20, Math.min(2000, Number(radiusMeter) || 100)),
        jamMasuk: jamMasuk || '07:30',
        jamPulang: jamPulang || '16:00',
      },
    });

    return NextResponse.json({ success: true, location: updated });
  } catch (error: any) {
    console.error('Error updating absensi location:', error);
    return NextResponse.json({ error: error.message || 'Gagal menyimpan lokasi kantor.' }, { status: 500 });
  }
}
