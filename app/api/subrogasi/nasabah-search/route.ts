import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { canViewSubrogasi } from '@/lib/subrogasi';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canViewSubrogasi(user.role)) {
    return NextResponse.json({ error: 'Anda tidak memiliki akses ke modul Subrogasi.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || '').trim();

  if (q.length < 2) {
    return NextResponse.json({ items: [] });
  }

  try {
    const items = await prisma.pinjamanPeriode.findMany({
      where: {
        OR: [
          { norek: { contains: q, mode: 'insensitive' } },
          { namaNasabahExcel: { contains: q, mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        norek: true,
        namaNasabahExcel: true,
        alamatExcel: true,
        noTelepon: true,
        subKantor: true,
        namaAO: true,
        plafon: true,
        outstanding: true,
        tunggakanPokok: true,
        tunggakanBunga: true,
        angsuranPerBulan: true,
        sukuBunga: true,
        jangkaBulan: true,
        tglRealisasi: true,
        tglJatuhTempo: true,
        jenisJaminan: true,
        sektorEkonomi: true,
        kdKolektibilitas: true,
      },
      take: 20,
      orderBy: { id: 'desc' },
    });

    // Deduplicate by norek keeping most recent record
    const seen = new Set<string>();
    const uniqueItems = [];
    for (const item of items) {
      if (!seen.has(item.norek)) {
        seen.add(item.norek);
        uniqueItems.push(item);
      }
    }

    return NextResponse.json({ items: uniqueItems });
  } catch (error: any) {
    console.error('Error search nominatif subrogasi:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
