import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import {
  CHECKLIST_DATA,
  type KategoriRoleKey,
  type PeriodeTipeKey,
} from '@/lib/kpiChecklist';

export const dynamic = 'force-dynamic';

async function ensureSeededItems(kategoriRole: string, periodeTipe: string) {
  const totalCount = await prisma.kpiChecklistItem.count({
    where: { kategoriRole, periodeTipe },
  });

  if (totalCount === 0) {
    const defaults =
      CHECKLIST_DATA[kategoriRole as KategoriRoleKey]?.[periodeTipe as PeriodeTipeKey] || [];
    if (defaults.length > 0) {
      await prisma.kpiChecklistItem.createMany({
        data: defaults.map((d) => ({
          kategoriRole,
          periodeTipe,
          no: d.no,
          kegiatan: d.kegiatan,
          uraian: d.uraian,
          output: d.output,
          isActive: true,
        })),
        skipDuplicates: true,
      });
    }
  }

  return prisma.kpiChecklistItem.findMany({
    where: { kategoriRole, periodeTipe, isActive: true },
    orderBy: { no: 'asc' },
    select: {
      id: true,
      no: true,
      kegiatan: true,
      uraian: true,
      output: true,
    },
  });
}

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const kategoriRole = searchParams.get('kategoriRole') || 'MO';
  const periodeTipe = searchParams.get('periodeTipe') || 'HARIAN';

  try {
    const items = await ensureSeededItems(kategoriRole, periodeTipe);
    return NextResponse.json({ items });
  } catch (error: any) {
    console.error('Error fetching KPI checklist items:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal memuat daftar kegiatan checklist.' },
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
    const { kategoriRole, periodeTipe, kegiatan, uraian, output } = body;

    if (!kategoriRole || !periodeTipe || !kegiatan?.trim()) {
      return NextResponse.json(
        { error: 'Kategori, periode, dan nama kegiatan wajib diisi.' },
        { status: 400 }
      );
    }

    // Pastikan default sudah ter-seed sebelum menambah item baru
    await ensureSeededItems(kategoriRole, periodeTipe);

    const lastItem = await prisma.kpiChecklistItem.findFirst({
      where: { kategoriRole, periodeTipe },
      orderBy: { no: 'desc' },
      select: { no: true },
    });

    const nextNo = (lastItem?.no || 0) + 1;

    const created = await prisma.kpiChecklistItem.create({
      data: {
        kategoriRole,
        periodeTipe,
        no: nextNo,
        kegiatan: kegiatan.trim(),
        uraian: (uraian || '').trim() || '-',
        output: (output || '').trim() || '-',
        isActive: true,
      },
      select: {
        id: true,
        no: true,
        kegiatan: true,
        uraian: true,
        output: true,
      },
    });

    return NextResponse.json({ success: true, item: created });
  } catch (error: any) {
    console.error('Error creating KPI checklist item:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal menambah kegiatan checklist.' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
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
    const { id, kegiatan, uraian, output, periodeTipe } = body;

    if (!id || !kegiatan?.trim()) {
      return NextResponse.json(
        { error: 'ID dan nama kegiatan wajib diisi.' },
        { status: 400 }
      );
    }

    const existing = await prisma.kpiChecklistItem.findUnique({
      where: { id: Number(id) },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Kegiatan tidak ditemukan.' }, { status: 404 });
    }

    const targetPeriode = periodeTipe || existing.periodeTipe;
    let nextNo = existing.no;

    if (targetPeriode !== existing.periodeTipe) {
      await ensureSeededItems(existing.kategoriRole, targetPeriode);
      const lastItem = await prisma.kpiChecklistItem.findFirst({
        where: { kategoriRole: existing.kategoriRole, periodeTipe: targetPeriode },
        orderBy: { no: 'desc' },
        select: { no: true },
      });
      nextNo = (lastItem?.no || 0) + 1;
    }

    const updated = await prisma.kpiChecklistItem.update({
      where: { id: Number(id) },
      data: {
        periodeTipe: targetPeriode,
        no: nextNo,
        kegiatan: kegiatan.trim(),
        uraian: (uraian || '').trim() || '-',
        output: (output || '').trim() || '-',
      },
      select: {
        id: true,
        no: true,
        periodeTipe: true,
        kegiatan: true,
        uraian: true,
        output: true,
      },
    });

    return NextResponse.json({ success: true, item: updated });
  } catch (error: any) {
    console.error('Error updating KPI checklist item:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal memperbarui kegiatan checklist.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role.toUpperCase() === 'SPI') {
    return NextResponse.json(
      { error: 'Role SPI hanya memiliki akses lihat (Read-Only).' },
      { status: 403 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!id) {
      return NextResponse.json({ error: 'ID kegiatan tidak valid.' }, { status: 400 });
    }

    await prisma.kpiChecklistItem.update({
      where: { id },
      data: { isActive: false },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting KPI checklist item:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal menghapus kegiatan checklist.' },
      { status: 500 }
    );
  }
}
