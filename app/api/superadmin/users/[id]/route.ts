import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { logActivity } from '@/lib/audit';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = getCurrentUser();
    if (!currentUser || currentUser.role !== 'SUPERADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = parseInt(params.id, 10);
    if (isNaN(userId)) {
      return NextResponse.json({ error: 'Invalid User ID' }, { status: 400 });
    }

    const body = await request.json();
    const cleanNama = typeof body.nama === 'string' ? body.nama.trim() : '';
    if (!cleanNama) {
      return NextResponse.json({ error: 'Nama user tidak boleh kosong.' }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing) {
      return NextResponse.json({ error: 'User tidak ditemukan.' }, { status: 404 });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { nama: cleanNama },
    });

    await logActivity({
      userId: currentUser.id,
      username: currentUser.username,
      role: currentUser.role,
      action: 'UPDATE_USER_NAME',
      entity: 'User',
      entityId: userId.toString(),
      details: `Mengubah nama user ${existing.username} dari "${existing.nama}" menjadi "${cleanNama}"`,
    });

    return NextResponse.json({ success: true, data: { id: updated.id, nama: updated.nama } });
  } catch (error: any) {
    console.error('Error updating user name:', error);
    return NextResponse.json({ error: 'Terjadi kesalahan sistem' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = getCurrentUser();
    
    if (!currentUser || currentUser.role !== 'SUPERADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = parseInt(params.id, 10);
    if (isNaN(userId)) {
      return NextResponse.json({ error: 'Invalid User ID' }, { status: 400 });
    }

    // Prevent deleting oneself
    if (userId === currentUser.id) {
      return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 });
    }

    // Since we have foreign key relations (PerformaKaryawan, RealisasiHarianMO, dll),
    // deleting a user directly might cause constraint violations.
    // If the database has onDelete: Cascade, it's fine. If not, it will throw an error.
    const deletedUser = await prisma.user.delete({
      where: { id: userId },
    });

    await logActivity({
      userId: currentUser.id,
      username: currentUser.username,
      role: currentUser.role,
      action: 'DELETE_USER',
      entity: 'User',
      entityId: userId.toString(),
      details: `Dihapus oleh superadmin. Username target: ${deletedUser.username}`
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting user:', error);
    // Handle Prisma relation errors
    if (error.code === 'P2003') {
      return NextResponse.json({ error: 'Tidak dapat menghapus user karena ada data transaksi (KPI/Kolektibilitas) yang terhubung. Gunakan fitur nonaktifkan (jika ada).' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Terjadi kesalahan sistem' }, { status: 500 });
  }
}
