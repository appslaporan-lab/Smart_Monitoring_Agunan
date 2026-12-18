import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { logActivity } from '@/lib/audit';
import { canViewSubrogasi, canWriteSubrogasi } from '@/lib/subrogasi';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canViewSubrogasi(user.role)) {
    return NextResponse.json({ error: 'Anda tidak memiliki akses ke modul Subrogasi.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const nasabahId = Number(searchParams.get('nasabahId'));
  const jenis = searchParams.get('jenis'); // "ASLI" | "SUBRO"

  if (!nasabahId) {
    return NextResponse.json({ error: 'nasabahId wajib diisi.' }, { status: 400 });
  }

  try {
    const where: any = { nasabahSubrogasiId: nasabahId };
    if (jenis && (jenis === 'ASLI' || jenis === 'SUBRO')) {
      where.jenisAngsuran = jenis;
    }

    const items = await prisma.jadwalAngsuranSubrogasi.findMany({
      where,
      orderBy: [{ ke: 'asc' }],
    });

    return NextResponse.json({ items });
  } catch (error: any) {
    console.error('Error fetching JadwalAngsuranSubrogasi:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteSubrogasi(user.role)) {
    return NextResponse.json({ error: 'Peran Anda tidak diizinkan mengubah jadwal angsuran (Read-Only).' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { nasabahSubrogasiId, jenisAngsuran, rows } = body;

    if (!nasabahSubrogasiId || !['ASLI', 'SUBRO'].includes(jenisAngsuran) || !Array.isArray(rows)) {
      return NextResponse.json({ error: 'Data jadwal angsuran tidak valid.' }, { status: 400 });
    }

    const targetId = Number(nasabahSubrogasiId);
    const nasabah = await prisma.nasabahSubrogasi.findUnique({ where: { id: targetId } });
    if (!nasabah) {
      return NextResponse.json({ error: 'Nasabah subrogasi tidak ditemukan.' }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.jadwalAngsuranSubrogasi.deleteMany({
        where: { nasabahSubrogasiId: targetId, jenisAngsuran },
      });

      if (rows.length > 0) {
        await tx.jadwalAngsuranSubrogasi.createMany({
          data: rows.map((r: any, idx: number) => {
            const ke = r.ke !== undefined && r.ke !== null ? Number(r.ke) : idx;
            const pokok = Number(r.pokok) || 0;
            const bunga = Number(r.bunga) || 0;
            const jumlah = r.jumlah !== undefined ? Number(r.jumlah) || 0 : pokok + bunga;
            const jthtmp = r.jthtmp ? new Date(r.jthtmp) : null;
            return {
              nasabahSubrogasiId: targetId,
              jenisAngsuran,
              ke,
              jthtmp: jthtmp && !isNaN(jthtmp.getTime()) ? jthtmp : null,
              pokok,
              bunga,
              jumlah,
              bakiDebet: Number(r.bakiDebet) || 0,
              totalBunga: Number(r.totalBunga) || 0,
            };
          }),
        });
      }
    });

    const saved = await prisma.jadwalAngsuranSubrogasi.findMany({
      where: { nasabahSubrogasiId: targetId, jenisAngsuran },
      orderBy: [{ ke: 'asc' }],
    });

    await logActivity({
      userId: user.id,
      username: user.username,
      role: user.role,
      action: 'SAVE_JADWAL_ANGSURAN_SUBROGASI',
      entity: 'JadwalAngsuranSubrogasi',
      entityId: String(targetId),
      details: `Menyimpan ${saved.length} baris jadwal angsuran ${jenisAngsuran} untuk ${nasabah.namaNasabah} (${nasabah.norek})`,
    });

    return NextResponse.json({ success: true, items: saved });
  } catch (error: any) {
    console.error('Error saving JadwalAngsuranSubrogasi:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
