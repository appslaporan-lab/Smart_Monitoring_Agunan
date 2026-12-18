import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { logActivity } from '@/lib/audit';
import {
  canViewSubrogasi,
  canWriteSubrogasi,
  computeNasabahSummary,
  recalculateNasabahSubrogasi,
} from '@/lib/subrogasi';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canViewSubrogasi(user.role)) {
    return NextResponse.json({ error: 'Anda tidak memiliki akses ke modul Subrogasi.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const jenis = searchParams.get('jenis'); // "ASLI" | "SUBRO"
  const nasabahId = searchParams.get('nasabahId');
  const subKantor = searchParams.get('subKantor');
  const search = (searchParams.get('search') || '').trim();
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');

  try {
    const where: any = {};

    if (jenis && (jenis === 'ASLI' || jenis === 'SUBRO')) {
      where.jenisAngsuran = jenis;
    }

    if (nasabahId && nasabahId !== 'ALL') {
      where.nasabahSubrogasiId = Number(nasabahId);
    }

    if (startDate || endDate) {
      where.tanggalBayar = {};
      if (startDate) where.tanggalBayar.gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.tanggalBayar.lte = end;
      }
    }

    const nasabahFilter: any = {};
    if (subKantor && subKantor !== 'ALL') {
      nasabahFilter.subKantor = subKantor;
    }

    if (search) {
      where.OR = [
        { nomorTransaksi: { contains: search, mode: 'insensitive' } },
        { noReferensi: { contains: search, mode: 'insensitive' } },
        { keterangan: { contains: search, mode: 'insensitive' } },
        {
          nasabahSubrogasi: {
            OR: [
              { norek: { contains: search, mode: 'insensitive' } },
              { namaNasabah: { contains: search, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    if (Object.keys(nasabahFilter).length > 0) {
      where.nasabahSubrogasi = nasabahFilter;
    }

    const [items, nasabahListRaw] = await Promise.all([
      prisma.angsuranSubrogasi.findMany({
        where,
        include: {
          nasabahSubrogasi: {
            select: {
              id: true,
              norek: true,
              namaNasabah: true,
              subKantor: true,
              kantorGroup: true,
              perusahaanPenjamin: true,
              kewajibanAsli: true,
              kewajibanSubro: true,
              status: true,
            },
          },
        },
        orderBy: [{ tanggalBayar: 'desc' }, { id: 'desc' }],
        take: 500,
      }),
      prisma.nasabahSubrogasi.findMany({
        include: {
          angsurans: {
            select: {
              id: true,
              jenisAngsuran: true,
              pokok: true,
              bunga: true,
              denda: true,
              totalBayar: true,
            },
          },
        },
        orderBy: { namaNasabah: 'asc' },
      }),
    ]);

    const nasabahList = nasabahListRaw.map(computeNasabahSummary);

    return NextResponse.json({ items, nasabahList });
  } catch (error: any) {
    console.error('Error fetching AngsuranSubrogasi:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

async function resolveNextNomorTransaksi(jenis: 'ASLI' | 'SUBRO', payDate: Date) {
  const dateStr = payDate.toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = jenis === 'ASLI' ? `ANG-ASLI-${dateStr}` : `ANG-SUBRO-${dateStr}`;
  const existingCount = await prisma.angsuranSubrogasi.count({
    where: { nomorTransaksi: { startsWith: prefix } },
  });
  let seqNum = existingCount + 1;
  while (true) {
    const candidate = `${prefix}-${String(seqNum).padStart(4, '0')}`;
    const clash = await prisma.angsuranSubrogasi.findUnique({ where: { nomorTransaksi: candidate }, select: { id: true } });
    if (!clash) return candidate;
    seqNum += 1;
  }
}

function resolveKasKodeValue(kasKode: string | undefined, metodeBayar: string | undefined): string {
  if (kasKode && String(kasKode).trim()) return String(kasKode).trim().toUpperCase();
  if (metodeBayar === 'Transfer') return 'T';
  if (metodeBayar === 'Setoran Penjamin') return 'R';
  if (metodeBayar === 'Auto-Debet') return 'A';
  return 'K';
}

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteSubrogasi(user.role)) {
    return NextResponse.json({ error: 'Peran Anda tidak diizinkan mencatat angsuran (Read-Only).' }, { status: 403 });
  }

  try {
    const body = await request.json();

    // Support batch import of payment rows if body.rows is provided
    if (Array.isArray(body.rows) && body.nasabahSubrogasiId && ['ASLI', 'SUBRO'].includes(body.jenisAngsuran)) {
      const targetId = Number(body.nasabahSubrogasiId);
      const jenisAngsuran = body.jenisAngsuran;
      const nasabah = await prisma.nasabahSubrogasi.findUnique({ where: { id: targetId } });
      if (!nasabah) {
        return NextResponse.json({ error: 'Nasabah subrogasi tidak ditemukan.' }, { status: 404 });
      }

      if (body.replaceExisting) {
        await prisma.angsuranSubrogasi.deleteMany({
          where: { nasabahSubrogasiId: targetId, jenisAngsuran },
        });
      }

      let importedCount = 0;
      const batchTs = Date.now().toString().slice(-5);

      for (let i = 0; i < body.rows.length; i++) {
        const r = body.rows[i];
        const numPokok = Number(r.pokok) || 0;
        const numBunga = Number(r.bunga) || 0;
        const numDenda = Number(r.denda) || 0;
        const totalBayar = numPokok + numBunga + numDenda;
        if (totalBayar <= 0) continue;

        const payDate = r.tanggalBayar ? new Date(r.tanggalBayar) : new Date();
        const safeDate = isNaN(payDate.getTime()) ? new Date() : payDate;
        const dateStr = safeDate.toISOString().slice(0, 10).replace(/-/g, '');
        const prefix = jenisAngsuran === 'ASLI' ? `ANG-ASLI-${dateStr}` : `ANG-SUBRO-${dateStr}`;
        const nomorTransaksi = `${prefix}-IMP${batchTs}${String(i + 1).padStart(3, '0')}`;

        await prisma.angsuranSubrogasi.create({
          data: {
            nasabahSubrogasiId: targetId,
            jenisAngsuran,
            nomorTransaksi,
            angsuranKe: r.angsuranKe ? Number(r.angsuranKe) : i + 1,
            tanggalBayar: safeDate,
            pokok: numPokok,
            bunga: numBunga,
            denda: numDenda,
            totalBayar,
            sisaKewajibanSetelah: 0,
            metodeBayar: r.metodeBayar || (r.kasKode === 'T' ? 'Transfer' : r.kasKode === 'R' ? 'Setoran Penjamin' : 'Tunai'),
            kasKode: (r.kasKode && String(r.kasKode).trim().toUpperCase()) || 'K',
            noReferensi: r.noReferensi ? String(r.noReferensi).trim() : null,
            keterangan: r.keterangan ? String(r.keterangan).trim() : null,
            petugasId: user.id,
            petugasNama: user.nama,
          },
        });
        importedCount += 1;
      }

      await recalculateNasabahSubrogasi(targetId);

      await logActivity({
        userId: user.id,
        username: user.username,
        role: user.role,
        action: 'IMPORT_ANGSURAN_SUBROGASI',
        entity: 'AngsuranSubrogasi',
        entityId: String(targetId),
        details: `Import ${importedCount} baris pembayaran ${jenisAngsuran} untuk ${nasabah.namaNasabah} (${nasabah.norek})`,
      });

      return NextResponse.json({ success: true, importedCount });
    }

    // Support split/combined input for BOTH Angsuran Asli & Angsuran Subro
    if (body.mode === 'BOTH' && body.nasabahSubrogasiId) {
      const targetId = Number(body.nasabahSubrogasiId);
      const nasabah = await prisma.nasabahSubrogasi.findUnique({ where: { id: targetId } });
      if (!nasabah) {
        return NextResponse.json({ error: 'Nasabah subrogasi tidak ditemukan.' }, { status: 404 });
      }

      const entries: { jenis: 'ASLI' | 'SUBRO'; data: any }[] = [];
      for (const [jenis, raw] of [
        ['ASLI', body.asli],
        ['SUBRO', body.subro],
      ] as const) {
        if (!raw) continue;
        const p = Number(raw.pokok) || 0;
        const b = Number(raw.bunga) || 0;
        const d = Number(raw.denda) || 0;
        const tot = p + b + d;
        if (tot > 0) {
          entries.push({ jenis, data: { ...raw, pokok: p, bunga: b, denda: d, totalBayar: tot } });
        }
      }

      if (entries.length === 0) {
        return NextResponse.json(
          { error: 'Isi nominal pembayaran minimal untuk Angsuran Asli atau Angsuran Subro.' },
          { status: 400 }
        );
      }

      const payDate = body.tanggalBayar ? new Date(body.tanggalBayar) : new Date();
      const safeDate = isNaN(payDate.getTime()) ? new Date() : payDate;
      const kasKodeVal = resolveKasKodeValue(body.kasKode, body.metodeBayar);

      const createdRecords = [];
      for (const entry of entries) {
        const nomorTransaksi = await resolveNextNomorTransaksi(entry.jenis, safeDate);
        const rec = await prisma.angsuranSubrogasi.create({
          data: {
            nasabahSubrogasiId: targetId,
            jenisAngsuran: entry.jenis,
            nomorTransaksi,
            angsuranKe: entry.data.angsuranKe ? Number(entry.data.angsuranKe) : null,
            tanggalBayar: safeDate,
            pokok: entry.data.pokok,
            bunga: entry.data.bunga,
            denda: entry.data.denda,
            totalBayar: entry.data.totalBayar,
            sisaKewajibanSetelah: 0,
            metodeBayar: body.metodeBayar || 'Tunai',
            kasKode: kasKodeVal,
            noReferensi: body.noReferensi ? String(body.noReferensi).trim() : null,
            keterangan: entry.data.keterangan ? String(entry.data.keterangan).trim() : body.keterangan ? String(body.keterangan).trim() : null,
            fotoBuktiUrl: body.fotoBuktiUrl || null,
            petugasId: user.id,
            petugasNama: user.nama,
          },
        });
        createdRecords.push(rec);
      }

      await recalculateNasabahSubrogasi(targetId);

      await logActivity({
        userId: user.id,
        username: user.username,
        role: user.role,
        action: 'INPUT_ANGSURAN_GABUNGAN_SUBROGASI',
        entity: 'AngsuranSubrogasi',
        entityId: String(targetId),
        details: `Input ${createdRecords.map((r) => `${r.jenisAngsuran} (${r.nomorTransaksi}: Rp ${r.totalBayar.toLocaleString('id-ID')})`).join(' & ')} untuk ${nasabah.namaNasabah} (${nasabah.norek})`,
      });

      return NextResponse.json({ success: true, data: createdRecords });
    }

    const {
      nasabahSubrogasiId,
      jenisAngsuran,
      angsuranKe,
      tanggalBayar,
      pokok,
      bunga,
      denda,
      metodeBayar,
      kasKode,
      noReferensi,
      keterangan,
      fotoBuktiUrl,
    } = body;

    if (!nasabahSubrogasiId || !['ASLI', 'SUBRO'].includes(jenisAngsuran)) {
      return NextResponse.json({ error: 'Pilih nasabah subrogasi dan jenis angsuran yang valid.' }, { status: 400 });
    }

    const nasabah = await prisma.nasabahSubrogasi.findUnique({
      where: { id: Number(nasabahSubrogasiId) },
    });
    if (!nasabah) {
      return NextResponse.json({ error: 'Nasabah subrogasi tidak ditemukan.' }, { status: 404 });
    }

    const numPokok = Number(pokok) || 0;
    const numBunga = Number(bunga) || 0;
    const numDenda = Number(denda) || 0;
    const totalBayar = numPokok + numBunga + numDenda;

    if (totalBayar <= 0) {
      return NextResponse.json({ error: 'Minimal salah satu nominal (Pokok / Bunga / Denda) harus lebih dari 0.' }, { status: 400 });
    }

    const payDate = tanggalBayar ? new Date(tanggalBayar) : new Date();
    const nomorTransaksi = await resolveNextNomorTransaksi(jenisAngsuran, payDate);
    const resolvedKasKode = resolveKasKodeValue(kasKode, metodeBayar);

    const created = await prisma.angsuranSubrogasi.create({
      data: {
        nasabahSubrogasiId: Number(nasabahSubrogasiId),
        jenisAngsuran,
        nomorTransaksi,
        angsuranKe: angsuranKe ? Number(angsuranKe) : null,
        tanggalBayar: payDate,
        pokok: numPokok,
        bunga: numBunga,
        denda: numDenda,
        totalBayar,
        sisaKewajibanSetelah: 0, // updated by recalculateNasabahSubrogasi
        metodeBayar: metodeBayar || 'Tunai',
        kasKode: resolvedKasKode,
        noReferensi: noReferensi ? String(noReferensi).trim() : null,
        keterangan: keterangan ? String(keterangan).trim() : null,
        fotoBuktiUrl: fotoBuktiUrl || null,
        petugasId: user.id,
        petugasNama: user.nama,
      },
    });

    await recalculateNasabahSubrogasi(Number(nasabahSubrogasiId));

    const finalRecord = await prisma.angsuranSubrogasi.findUnique({
      where: { id: created.id },
      include: {
        nasabahSubrogasi: {
          select: {
            id: true,
            norek: true,
            namaNasabah: true,
            subKantor: true,
            kantorGroup: true,
            perusahaanPenjamin: true,
            kewajibanAsli: true,
            kewajibanSubro: true,
            status: true,
          },
        },
      },
    });

    await logActivity({
      userId: user.id,
      username: user.username,
      role: user.role,
      action: jenisAngsuran === 'ASLI' ? 'INPUT_ANGSURAN_ASLI_SUBROGASI' : 'INPUT_ANGSURAN_SUBRO',
      entity: 'AngsuranSubrogasi',
      entityId: String(created.id),
      details: `Input ${jenisAngsuran === 'ASLI' ? 'Angsuran Asli' : 'Angsuran Subro'} ${nomorTransaksi} untuk ${nasabah.namaNasabah} (${nasabah.norek}) sebesar Rp ${totalBayar.toLocaleString('id-ID')}`,
    });

    return NextResponse.json({ success: true, data: finalRecord });
  } catch (error: any) {
    console.error('Error creating AngsuranSubrogasi:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
