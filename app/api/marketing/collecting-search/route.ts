import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || '').trim();

  try {
    // Cari periode nominatif Collecting terbaru
    const latestPeriode = await prisma.periodeNominatif.findFirst({
      where: { jenisUpload: 'COLLECTING' },
      orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }, { id: 'desc' }],
      select: { id: true, bulan: true, tahun: true },
    });

    const whereClause: any = {};
    if (latestPeriode) {
      whereClause.periodeId = latestPeriode.id;
    }

    if (q.length >= 1) {
      whereClause.OR = [
        { namaNasabahExcel: { contains: q, mode: 'insensitive' } },
        { norek: { contains: q, mode: 'insensitive' } },
        { alamatExcel: { contains: q, mode: 'insensitive' } },
      ];
    }

    const items = await prisma.pinjamanPeriode.findMany({
      where: whereClause,
      select: {
        id: true,
        norek: true,
        namaNasabahExcel: true,
        alamatExcel: true,
        subKantor: true,
        namaAO: true,
        kdKolektibilitas: true,
        hariTunggakan: true,
        tunggakanPokok: true,
        tunggakanBunga: true,
        outstanding: true,
      },
      orderBy: [{ hariTunggakan: 'desc' }, { namaNasabahExcel: 'asc' }],
      take: 25,
    });

    return NextResponse.json({ items, periode: latestPeriode });
  } catch (error: any) {
    console.error('Error searching collecting debtors:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal mencari data debitur Collecting Kredit.' },
      { status: 500 }
    );
  }
}
