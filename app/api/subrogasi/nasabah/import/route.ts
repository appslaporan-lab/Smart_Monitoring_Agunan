import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { logActivity } from '@/lib/audit';
import {
  canWriteSubrogasi,
  extractSubKantorCode,
  recalculateNasabahSubrogasi,
  resolveKantorGroup,
} from '@/lib/subrogasi';

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canWriteSubrogasi(user.role)) {
    return NextResponse.json({ error: 'Peran Anda tidak diizinkan mengimpor data Subrogasi (Read-Only).' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const rows = Array.isArray(body.rows) ? body.rows : [];
    const mode = body.mode === 'UPSERT' ? 'UPSERT' : 'SKIP_DUPLICATE';

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Tidak ada baris data yang dikirim untuk diimpor.' }, { status: 400 });
    }

    let created = 0;
    let updated = 0;
    let skipped = 0;

    for (const row of rows) {
      const norek = String(row.norek || '').trim();
      const namaNasabah = String(row.namaNasabah || '').trim();

      if (!norek || !namaNasabah) {
        skipped += 1;
        continue;
      }

      const subKantor = extractSubKantorCode(row.subKantor || user.subKantor || '01');
      const kantorGroup = resolveKantorGroup(subKantor);

      const plafon = Number(row.plafon) || 0;
      const bakiDebetKredit = Number(row.bakiDebetKredit) || 0;
      const nilaiKlaimSubrogasi = Number(row.nilaiKlaimSubrogasi) || 0;
      const porsiBankPersen = row.porsiBankPersen !== undefined && row.porsiBankPersen !== '' ? Number(row.porsiBankPersen) : 30;
      const porsiPenjaminPersen = row.porsiPenjaminPersen !== undefined && row.porsiPenjaminPersen !== '' ? Number(row.porsiPenjaminPersen) : 70;
      const kewajibanAsli = Number(row.kewajibanAsli) || 0;
      const kewajibanSubro = Number(row.kewajibanSubro) || nilaiKlaimSubrogasi || 0;

      const parseDate = (val: any) => {
        if (!val) return null;
        const d = new Date(val);
        return isNaN(d.getTime()) ? null : d;
      };

      const existing = await prisma.nasabahSubrogasi.findUnique({ where: { norek } });

      if (existing) {
        if (mode === 'UPSERT') {
          await prisma.nasabahSubrogasi.update({
            where: { id: existing.id },
            data: {
              namaNasabah,
              alamat: row.alamat ? String(row.alamat).trim() : existing.alamat,
              noTelepon: row.noTelepon ? String(row.noTelepon).trim() : existing.noTelepon,
              subKantor,
              kantorGroup,
              namaAO: row.namaAO ? String(row.namaAO).trim() : existing.namaAO,
              perusahaanPenjamin: (row.perusahaanPenjamin && String(row.perusahaanPenjamin).trim()) || existing.perusahaanPenjamin,
              noSertifikatPenjaminan: row.noSertifikatPenjaminan ? String(row.noSertifikatPenjaminan).trim() : existing.noSertifikatPenjaminan,
              tglRealisasi: parseDate(row.tglRealisasi) || existing.tglRealisasi,
              tglKlaimSubrogasi: parseDate(row.tglKlaimSubrogasi) || existing.tglKlaimSubrogasi,
              plafon: plafon || existing.plafon,
              bakiDebetKredit: bakiDebetKredit || existing.bakiDebetKredit,
              nilaiKlaimSubrogasi: nilaiKlaimSubrogasi || existing.nilaiKlaimSubrogasi,
              porsiBankPersen,
              porsiPenjaminPersen,
              kewajibanAsli: kewajibanAsli || existing.kewajibanAsli,
              kewajibanSubro: kewajibanSubro || existing.kewajibanSubro,
              keterangan: row.keterangan ? String(row.keterangan).trim() : existing.keterangan,
            },
          });
          await recalculateNasabahSubrogasi(existing.id);
          updated += 1;
        } else {
          skipped += 1;
        }
        continue;
      }

      // Check if matching record exists in PinjamanPeriode
      const refPinjaman = await prisma.pinjamanPeriode.findFirst({
        where: { norek },
        select: { id: true },
        orderBy: { id: 'desc' },
      });

      await prisma.nasabahSubrogasi.create({
        data: {
          pinjamanPeriodeId: refPinjaman?.id || null,
          norek,
          namaNasabah,
          alamat: row.alamat ? String(row.alamat).trim() : null,
          noTelepon: row.noTelepon ? String(row.noTelepon).trim() : null,
          subKantor,
          kantorGroup,
          namaAO: row.namaAO ? String(row.namaAO).trim() : null,
          perusahaanPenjamin: (row.perusahaanPenjamin && String(row.perusahaanPenjamin).trim()) || 'Jamkrida',
          noSertifikatPenjaminan: row.noSertifikatPenjaminan ? String(row.noSertifikatPenjaminan).trim() : null,
          tglRealisasi: parseDate(row.tglRealisasi),
          tglKlaimSubrogasi: parseDate(row.tglKlaimSubrogasi),
          plafon,
          bakiDebetKredit,
          nilaiKlaimSubrogasi,
          porsiBankPersen,
          porsiPenjaminPersen,
          kewajibanAsli,
          kewajibanSubro,
          status: 'AKTIF',
          keterangan: row.keterangan ? String(row.keterangan).trim() : null,
          createdById: user.id,
          createdByNama: user.nama,
        },
      });
      created += 1;
    }

    await logActivity({
      userId: user.id,
      username: user.username,
      role: user.role,
      action: 'IMPORT_NASABAH_SUBROGASI',
      entity: 'NasabahSubrogasi',
      details: `Import Excel Nasabah Subrogasi: ${created} ditambahkan, ${updated} diperbarui, ${skipped} dilewati.`,
    });

    return NextResponse.json({
      success: true,
      created,
      updated,
      skipped,
    });
  } catch (error: any) {
    console.error('Error importing NasabahSubrogasi:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
