import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { logActivity } from '@/lib/audit';
import {
  canViewSubrogasi,
  canWriteSubrogasi,
  computeNasabahSummary,
  extractSubKantorCode,
  recalculateNasabahSubrogasi,
  resolveKantorGroup,
} from '@/lib/subrogasi';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canViewSubrogasi(user.role)) {
    return NextResponse.json({ error: 'Anda tidak memiliki akses ke modul Subrogasi.' }, { status: 403 });
  }

  const id = Number(params.id);
  if (!id) return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });

  try {
    const nasabah = await prisma.nasabahSubrogasi.findUnique({
      where: { id },
      include: {
        angsurans: { orderBy: [{ tanggalBayar: 'asc' }, { id: 'asc' }] },
        jadwals: { orderBy: [{ jenisAngsuran: 'asc' }, { ke: 'asc' }] },
      },
    });
    if (!nasabah) {
      return NextResponse.json({ error: 'Data nasabah subrogasi tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json({ data: computeNasabahSummary(nasabah) });
  } catch (error: any) {
    console.error('Error fetching single NasabahSubrogasi:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteSubrogasi(user.role)) {
    return NextResponse.json({ error: 'Peran Anda tidak diizinkan mengubah data Subrogasi (Read-Only).' }, { status: 403 });
  }

  const id = Number(params.id);
  if (!id) return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });

  try {
    const existing = await prisma.nasabahSubrogasi.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Data nasabah subrogasi tidak ditemukan.' }, { status: 404 });
    }

    const body = await request.json();
    const {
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
      status,
      keterangan,
    } = body;

    const cleanNorek = norek ? String(norek).trim() : existing.norek;
    if (cleanNorek !== existing.norek) {
      const dup = await prisma.nasabahSubrogasi.findUnique({ where: { norek: cleanNorek } });
      if (dup) {
        return NextResponse.json({ error: `Nomor rekening ${cleanNorek} sudah digunakan oleh nasabah lain.` }, { status: 400 });
      }
    }

    const normalizedSub = subKantor ? extractSubKantorCode(subKantor) : existing.subKantor;
    const kantorGroup = resolveKantorGroup(normalizedSub);

    await prisma.nasabahSubrogasi.update({
      where: { id },
      data: {
        norek: cleanNorek,
        namaNasabah: namaNasabah ? String(namaNasabah).trim() : existing.namaNasabah,
        alamat: alamat !== undefined ? (alamat ? String(alamat).trim() : null) : existing.alamat,
        noTelepon: noTelepon !== undefined ? (noTelepon ? String(noTelepon).trim() : null) : existing.noTelepon,
        subKantor: normalizedSub,
        kantorGroup,
        namaAO: namaAO !== undefined ? (namaAO ? String(namaAO).trim() : null) : existing.namaAO,
        noSpk: noSpk !== undefined ? (noSpk ? String(noSpk).trim() : null) : existing.noSpk,
        bidangUsaha: bidangUsaha !== undefined ? (bidangUsaha ? String(bidangUsaha).trim() : null) : existing.bidangUsaha,
        golKredit: golKredit !== undefined ? (golKredit ? String(golKredit).trim() : null) : existing.golKredit,
        kodeRegister: kodeRegister !== undefined ? (kodeRegister ? String(kodeRegister).trim() : null) : existing.kodeRegister,
        angsPerBulan: angsPerBulan !== undefined ? (angsPerBulan !== '' && angsPerBulan !== null ? Number(angsPerBulan) : null) : existing.angsPerBulan,
        lamaAngsuran: lamaAngsuran !== undefined ? (lamaAngsuran !== '' && lamaAngsuran !== null ? Number(lamaAngsuran) : null) : existing.lamaAngsuran,
        tglJatuhTempo: tglJatuhTempo !== undefined ? (tglJatuhTempo ? new Date(tglJatuhTempo) : null) : existing.tglJatuhTempo,
        sukuBunga: sukuBunga !== undefined ? (sukuBunga !== '' && sukuBunga !== null ? Number(sukuBunga) : null) : existing.sukuBunga,
        jenisAgunan: jenisAgunan !== undefined ? (jenisAgunan ? String(jenisAgunan).trim() : null) : existing.jenisAgunan,
        instansi: instansi !== undefined ? (instansi ? String(instansi).trim() : null) : existing.instansi,
        bendahara: bendahara !== undefined ? (bendahara ? String(bendahara).trim() : null) : existing.bendahara,
        kolektibilitas: kolektibilitas !== undefined ? (kolektibilitas ? String(kolektibilitas).trim() : null) : existing.kolektibilitas,
        perusahaanPenjamin: perusahaanPenjamin ? String(perusahaanPenjamin).trim() : existing.perusahaanPenjamin,
        noSertifikatPenjaminan: noSertifikatPenjaminan !== undefined ? (noSertifikatPenjaminan ? String(noSertifikatPenjaminan).trim() : null) : existing.noSertifikatPenjaminan,
        tglRealisasi: tglRealisasi !== undefined ? (tglRealisasi ? new Date(tglRealisasi) : null) : existing.tglRealisasi,
        tglKlaimSubrogasi: tglKlaimSubrogasi !== undefined ? (tglKlaimSubrogasi ? new Date(tglKlaimSubrogasi) : null) : existing.tglKlaimSubrogasi,
        plafon: plafon !== undefined ? Number(plafon) || 0 : existing.plafon,
        bakiDebetKredit: bakiDebetKredit !== undefined ? Number(bakiDebetKredit) || 0 : existing.bakiDebetKredit,
        nilaiKlaimSubrogasi: nilaiKlaimSubrogasi !== undefined ? Number(nilaiKlaimSubrogasi) || 0 : existing.nilaiKlaimSubrogasi,
        porsiBankPersen: porsiBankPersen !== undefined ? Number(porsiBankPersen) || 0 : existing.porsiBankPersen,
        porsiPenjaminPersen: porsiPenjaminPersen !== undefined ? Number(porsiPenjaminPersen) || 0 : existing.porsiPenjaminPersen,
        kewajibanAsli: kewajibanAsli !== undefined ? Number(kewajibanAsli) || 0 : existing.kewajibanAsli,
        kewajibanSubro: kewajibanSubro !== undefined ? Number(kewajibanSubro) || 0 : existing.kewajibanSubro,
        status: status || existing.status,
        keterangan: keterangan !== undefined ? (keterangan ? String(keterangan).trim() : null) : existing.keterangan,
      },
    });

    await recalculateNasabahSubrogasi(id);

    const refreshed = await prisma.nasabahSubrogasi.findUnique({
      where: { id },
      include: { angsurans: true },
    });

    await logActivity({
      userId: user.id,
      username: user.username,
      role: user.role,
      action: 'UPDATE_NASABAH_SUBROGASI',
      entity: 'NasabahSubrogasi',
      entityId: String(id),
      details: `Memperbarui data nasabah subrogasi ${cleanNorek}`,
    });

    return NextResponse.json({ success: true, data: computeNasabahSummary(refreshed) });
  } catch (error: any) {
    console.error('Error updating NasabahSubrogasi:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteSubrogasi(user.role)) {
    return NextResponse.json({ error: 'Peran Anda tidak diizinkan menghapus data Subrogasi (Read-Only).' }, { status: 403 });
  }

  const id = Number(params.id);
  if (!id) return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });

  try {
    const existing = await prisma.nasabahSubrogasi.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Data nasabah subrogasi tidak ditemukan.' }, { status: 404 });
    }

    await prisma.nasabahSubrogasi.delete({ where: { id } });

    await logActivity({
      userId: user.id,
      username: user.username,
      role: user.role,
      action: 'DELETE_NASABAH_SUBROGASI',
      entity: 'NasabahSubrogasi',
      entityId: String(id),
      details: `Menghapus nasabah subrogasi ${existing.namaNasabah} (${existing.norek})`,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting NasabahSubrogasi:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
