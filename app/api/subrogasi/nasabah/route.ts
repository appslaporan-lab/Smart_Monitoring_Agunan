import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { logActivity } from '@/lib/audit';
import {
  canViewSubrogasi,
  canWriteSubrogasi,
  computeNasabahSummary,
  extractSubKantorCode,
  resolveKantorGroup,
} from '@/lib/subrogasi';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canViewSubrogasi(user.role)) {
    return NextResponse.json({ error: 'Anda tidak memiliki akses ke modul Subrogasi.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get('search') || '').trim();
  const subKantor = searchParams.get('subKantor');
  const status = searchParams.get('status');
  const penjamin = searchParams.get('penjamin');

  try {
    const where: any = {};

    if (status && status !== 'ALL') {
      where.status = status;
    }

    if (subKantor && subKantor !== 'ALL') {
      where.subKantor = subKantor;
    }

    if (penjamin && penjamin !== 'ALL') {
      where.perusahaanPenjamin = { contains: penjamin, mode: 'insensitive' };
    }

    if (search) {
      where.OR = [
        { norek: { contains: search, mode: 'insensitive' } },
        { namaNasabah: { contains: search, mode: 'insensitive' } },
        { noSertifikatPenjaminan: { contains: search, mode: 'insensitive' } },
        { namaAO: { contains: search, mode: 'insensitive' } },
      ];
    }

    const rows = await prisma.nasabahSubrogasi.findMany({
      where,
      include: {
        angsurans: {
          select: {
            id: true,
            jenisAngsuran: true,
            pokok: true,
            bunga: true,
            denda: true,
            totalBayar: true,
            tanggalBayar: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const items = rows.map(computeNasabahSummary);

    return NextResponse.json({ items });
  } catch (error: any) {
    console.error('Error fetching NasabahSubrogasi:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteSubrogasi(user.role)) {
    return NextResponse.json({ error: 'Peran Anda tidak diizinkan menambah data Subrogasi (Read-Only).' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const {
      pinjamanPeriodeId,
      norek,
      namaNasabah,
      alamat,
      noTelepon,
      subKantor,
      namaAO,
      noSpk,
      bidangUsaha,
      golKredit,
      kodeRegister,
      angsPerBulan,
      lamaAngsuran,
      tglJatuhTempo,
      sukuBunga,
      jenisAgunan,
      instansi,
      bendahara,
      kolektibilitas,
      perusahaanPenjamin,
      noSertifikatPenjaminan,
      tglRealisasi,
      tglKlaimSubrogasi,
      plafon,
      bakiDebetKredit,
      nilaiKlaimSubrogasi,
      porsiBankPersen,
      porsiPenjaminPersen,
      kewajibanAsli,
      kewajibanSubro,
      keterangan,
    } = body;

    if (!norek || !String(norek).trim() || !namaNasabah || !String(namaNasabah).trim()) {
      return NextResponse.json(
        { error: 'Nomor Rekening dan Nama Nasabah wajib diisi.' },
        { status: 400 }
      );
    }

    const cleanNorek = String(norek).trim();
    const existing = await prisma.nasabahSubrogasi.findUnique({ where: { norek: cleanNorek } });
    if (existing) {
      return NextResponse.json(
        { error: `Nasabah dengan nomor rekening ${cleanNorek} sudah terdaftar dalam Daftar Nasabah Subrogasi.` },
        { status: 400 }
      );
    }

    const normalizedSub = extractSubKantorCode(subKantor || user.subKantor || '01');
    const kantorGroup = resolveKantorGroup(normalizedSub);

    const created = await prisma.nasabahSubrogasi.create({
      data: {
        pinjamanPeriodeId: pinjamanPeriodeId ? Number(pinjamanPeriodeId) : null,
        norek: cleanNorek,
        namaNasabah: String(namaNasabah).trim(),
        alamat: alamat ? String(alamat).trim() : null,
        noTelepon: noTelepon ? String(noTelepon).trim() : null,
        subKantor: normalizedSub,
        kantorGroup,
        namaAO: namaAO ? String(namaAO).trim() : null,
        noSpk: noSpk ? String(noSpk).trim() : null,
        bidangUsaha: bidangUsaha ? String(bidangUsaha).trim() : null,
        golKredit: golKredit ? String(golKredit).trim() : null,
        kodeRegister: kodeRegister ? String(kodeRegister).trim() : null,
        angsPerBulan: angsPerBulan !== undefined && angsPerBulan !== '' ? Number(angsPerBulan) || 0 : null,
        lamaAngsuran: lamaAngsuran !== undefined && lamaAngsuran !== '' ? Number(lamaAngsuran) || null : null,
        tglJatuhTempo: tglJatuhTempo ? new Date(tglJatuhTempo) : null,
        sukuBunga: sukuBunga !== undefined && sukuBunga !== '' ? Number(sukuBunga) || 0 : null,
        jenisAgunan: jenisAgunan ? String(jenisAgunan).trim() : null,
        instansi: instansi ? String(instansi).trim() : null,
        bendahara: bendahara ? String(bendahara).trim() : null,
        kolektibilitas: kolektibilitas ? String(kolektibilitas).trim() : null,
        perusahaanPenjamin: (perusahaanPenjamin && String(perusahaanPenjamin).trim()) || 'Jamkrida',
        noSertifikatPenjaminan: noSertifikatPenjaminan ? String(noSertifikatPenjaminan).trim() : null,
        tglRealisasi: tglRealisasi ? new Date(tglRealisasi) : null,
        tglKlaimSubrogasi: tglKlaimSubrogasi ? new Date(tglKlaimSubrogasi) : null,
        plafon: Number(plafon) || 0,
        bakiDebetKredit: Number(bakiDebetKredit) || 0,
        nilaiKlaimSubrogasi: Number(nilaiKlaimSubrogasi) || 0,
        porsiBankPersen: porsiBankPersen !== undefined && porsiBankPersen !== '' ? Number(porsiBankPersen) : 30,
        porsiPenjaminPersen: porsiPenjaminPersen !== undefined && porsiPenjaminPersen !== '' ? Number(porsiPenjaminPersen) : 70,
        kewajibanAsli: Number(kewajibanAsli) || 0,
        kewajibanSubro: Number(kewajibanSubro) || Number(nilaiKlaimSubrogasi) || 0,
        status: 'AKTIF',
        keterangan: keterangan ? String(keterangan).trim() : null,
        createdById: user.id,
        createdByNama: user.nama,
      },
      include: { angsurans: true },
    });

    await logActivity({
      userId: user.id,
      username: user.username,
      role: user.role,
      action: 'CREATE_NASABAH_SUBROGASI',
      entity: 'NasabahSubrogasi',
      entityId: String(created.id),
      details: `Menambahkan nasabah subrogasi ${created.namaNasabah} (${created.norek}) - Penjamin: ${created.perusahaanPenjamin}`,
    });

    return NextResponse.json({ success: true, data: computeNasabahSummary(created) });
  } catch (error: any) {
    console.error('Error creating NasabahSubrogasi:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
