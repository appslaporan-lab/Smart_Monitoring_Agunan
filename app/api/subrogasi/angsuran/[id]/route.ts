import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { logActivity } from '@/lib/audit';
import { canWriteSubrogasi, recalculateNasabahSubrogasi } from '@/lib/subrogasi';

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteSubrogasi(user.role)) {
    return NextResponse.json({ error: 'Peran Anda tidak diizinkan menghapus angsuran (Read-Only).' }, { status: 403 });
  }

  const id = Number(params.id);
  if (!id) return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });

  try {
    const existing = await prisma.angsuranSubrogasi.findUnique({
      where: { id },
      include: { nasabahSubrogasi: { select: { norek: true, namaNasabah: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Transaksi angsuran tidak ditemukan.' }, { status: 404 });
    }

    await prisma.angsuranSubrogasi.delete({ where: { id } });
    await recalculateNasabahSubrogasi(existing.nasabahSubrogasiId);

    await logActivity({
      userId: user.id,
      username: user.username,
      role: user.role,
      action: 'DELETE_ANGSURAN_SUBROGASI',
      entity: 'AngsuranSubrogasi',
      entityId: String(id),
      details: `Menghapus transaksi ${existing.nomorTransaksi} (${existing.jenisAngsuran}) milik ${existing.nasabahSubrogasi.namaNasabah}`,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting AngsuranSubrogasi:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
