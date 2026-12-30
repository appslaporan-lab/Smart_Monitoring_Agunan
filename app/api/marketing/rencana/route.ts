import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import {
  MARKETING_SUPERVISOR_ROLES,
  RENCANA_APPROVER_ROLES,
} from '@/lib/marketingConfig';
import { getWibDateParts } from '@/lib/absensi';

export const dynamic = 'force-dynamic';

function recalcStats(items: { terlaksana: boolean }[]) {
  const totalRencana = items.length;
  const totalTerlaksana = items.filter((i) => i.terlaksana).length;
  const pencapaianPct =
    totalRencana > 0 ? Math.round((totalTerlaksana / totalRencana) * 1000) / 10 : 0;
  const peringatanKurang90 = totalRencana > 0 && pencapaianPct < 90;
  return { totalRencana, totalTerlaksana, pencapaianPct, peringatanKurang90 };
}

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const tanggal = searchParams.get('tanggal') || getWibDateParts().tanggal;
  const isSupervisor = MARKETING_SUPERVISOR_ROLES.includes(user.role.toUpperCase());
  const requestedUserId = Number(searchParams.get('userId')) || user.id;
  const targetUserId = isSupervisor ? requestedUserId : user.id;

  try {
    // Sinkronisasi otomatis: jika MO sudah menginput kunjungan di Collecting Kredit pada tanggal ini,
    // otomatis tandai item PENAGIHAN dengan nama nasabah/norek yang cocok sebagai terlaksana!
    const startUtc = new Date(new Date(`${tanggal}T00:00:00Z`).getTime() - 7 * 60 * 60 * 1000);
    const endUtc = new Date(startUtc.getTime() + 24 * 60 * 60 * 1000);

    const existingRencana = await prisma.rencanaKunjunganHarianMO.findUnique({
      where: { userId_tanggal: { userId: targetUserId, tanggal } },
      include: { items: true },
    });

    if (existingRencana && existingRencana.items.some((i) => i.kategori === 'PENAGIHAN' && !i.terlaksana)) {
      const collectingToday = await prisma.kunjunganPenagihan.findMany({
        where: {
          petugasId: targetUserId,
          tanggalKunjungan: { gte: startUtc, lt: endUtc },
        },
        include: {
          pinjamanPeriode: { select: { norek: true, namaNasabahExcel: true } },
        },
      });

      if (collectingToday.length > 0) {
        let changed = false;
        for (const item of existingRencana.items) {
          if (item.kategori !== 'PENAGIHAN' || item.terlaksana) continue;
          const targetLower = item.namaNasabah.toLowerCase();
          const match = collectingToday.find((c) => {
            const cNama = (c.pinjamanPeriode?.namaNasabahExcel || '').toLowerCase();
            const cNorek = (c.pinjamanPeriode?.norek || '').toLowerCase();
            return (
              (cNorek && targetLower.includes(cNorek)) ||
              (cNama && (targetLower.includes(cNama) || cNama.includes(targetLower)))
            );
          });
          if (match) {
            changed = true;
            await prisma.rencanaKunjunganItem.update({
              where: { id: item.id },
              data: {
                terlaksana: true,
                waktuRealisasi: match.tanggalKunjungan,
                hasilRealisasi:
                  item.hasilRealisasi ||
                  `[Auto Collecting] ${match.jenisKontak} — ${match.hasil}${match.catatan ? ` (${match.catatan})` : ''}`,
              },
            });
          }
        }
        if (changed) {
          const refreshedItems = await prisma.rencanaKunjunganItem.findMany({
            where: { rencanaId: existingRencana.id },
          });
          await prisma.rencanaKunjunganHarianMO.update({
            where: { id: existingRencana.id },
            data: recalcStats(refreshedItems),
          });
        }
      }
    }

    const [rencana, allToday] = await Promise.all([
      prisma.rencanaKunjunganHarianMO.findUnique({
        where: { userId_tanggal: { userId: targetUserId, tanggal } },
        include: {
          user: { select: { id: true, nama: true, role: true, subKantor: true } },
          items: { orderBy: { id: 'asc' } },
        },
      }),
      isSupervisor
        ? prisma.rencanaKunjunganHarianMO.findMany({
            where: { tanggal },
            include: {
              user: { select: { id: true, nama: true, role: true, subKantor: true } },
              items: { orderBy: { id: 'asc' } },
            },
            orderBy: { user: { nama: 'asc' } },
          })
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      tanggal,
      targetUserId,
      rencana,
      allToday,
      canApprove: RENCANA_APPROVER_ROLES.includes(user.role.toUpperCase()),
    });
  } catch (error: any) {
    console.error('Error loading rencana kunjungan:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal memuat rencana kunjungan.' },
      { status: 500 }
    );
  }
}

/**
 * POST: MO menambah item rencana kunjungan pagi ATAU mengirim pengajuan pagi (SUBMIT_PAGI)
 */
export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role.toUpperCase() === 'SPI') {
    return NextResponse.json({ error: 'Role SPI berada dalam mode Read-Only.' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { action, tanggal, userId, kategori, namaNasabah, lokasi, keterangan, itemId } = body;

    if (!tanggal) {
      return NextResponse.json({ error: 'Tanggal wajib diisi.' }, { status: 400 });
    }

    const isSupervisor = MARKETING_SUPERVISOR_ROLES.includes(user.role.toUpperCase());
    const targetUserId = isSupervisor && userId ? Number(userId) : user.id;

    let rencana = await prisma.rencanaKunjunganHarianMO.findUnique({
      where: { userId_tanggal: { userId: targetUserId, tanggal } },
      include: { items: true },
    });

    if (!rencana) {
      rencana = await prisma.rencanaKunjunganHarianMO.create({
        data: {
          userId: targetUserId,
          tanggal,
          statusPagi: 'DRAFT',
          statusSore: 'BELUM_RICEK',
        },
        include: { items: true },
      });
    }

    if (action === 'ADD_ITEM') {
      if (!kategori || !namaNasabah?.trim()) {
        return NextResponse.json(
          { error: 'Kategori kegiatan dan nama nasabah/tujuan wajib diisi.' },
          { status: 400 }
        );
      }

      await prisma.rencanaKunjunganItem.create({
        data: {
          rencanaId: rencana.id,
          kategori,
          namaNasabah: namaNasabah.trim(),
          lokasi: lokasi?.trim() || null,
          keterangan: keterangan?.trim() || null,
        },
      });
    } else if (action === 'DELETE_ITEM') {
      if (!itemId) {
        return NextResponse.json({ error: 'ID item tidak valid.' }, { status: 400 });
      }
      await prisma.rencanaKunjunganItem.delete({
        where: { id: Number(itemId) },
      });
    } else if (action === 'SUBMIT_PAGI') {
      if (rencana.items.length === 0) {
        return NextResponse.json(
          { error: 'Tambahkan minimal 1 rencana kunjungan sebelum mengajukan ke atasan.' },
          { status: 400 }
        );
      }
      await prisma.rencanaKunjunganHarianMO.update({
        where: { id: rencana.id },
        data: { statusPagi: 'MENUNGGU_PERSETUJUAN' },
      });
    } else {
      return NextResponse.json({ error: 'Aksi tidak dikenal.' }, { status: 400 });
    }

    const updated = await prisma.rencanaKunjunganHarianMO.findUnique({
      where: { id: rencana.id },
      include: { items: { orderBy: { id: 'asc' } } },
    });

    if (updated) {
      const stats = recalcStats(updated.items);
      await prisma.rencanaKunjunganHarianMO.update({
        where: { id: updated.id },
        data: stats,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error in POST rencana kunjungan:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal memproses rencana kunjungan.' },
      { status: 500 }
    );
  }
}

/**
 * PATCH:
 * - UPDATE_REALISASI: MO menandai item terlaksana/belum & mengisi hasil realisasi sore
 * - APPROVE_PAGI / REVISI_PAGI: Kepala Kas / Kasubag Kredit menyetujui atau meminta revisi pengajuan pagi
 * - RICEK_SORE: Kepala Kas / Kasubag Kredit melakukan ricek sore (jika < 90% otomatis beri peringatan & notifikasi!)
 */
export async function PATCH(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const roleUpper = user.role.toUpperCase();
  if (roleUpper === 'SPI') {
    return NextResponse.json({ error: 'Role SPI berada dalam mode Read-Only.' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { action, rencanaId, itemId, terlaksana, hasilRealisasi, catatan } = body;

    if (action === 'UPDATE_REALISASI') {
      if (!itemId) {
        return NextResponse.json({ error: 'ID item wajib diisi.' }, { status: 400 });
      }
      const item = await prisma.rencanaKunjunganItem.update({
        where: { id: Number(itemId) },
        data: {
          terlaksana: Boolean(terlaksana),
          hasilRealisasi: hasilRealisasi !== undefined ? String(hasilRealisasi).trim() : undefined,
          waktuRealisasi: terlaksana ? new Date() : null,
        },
        include: {
          rencana: { include: { items: true } },
        },
      });

      const stats = recalcStats(item.rencana.items);
      await prisma.rencanaKunjunganHarianMO.update({
        where: { id: item.rencanaId },
        data: stats,
      });

      return NextResponse.json({ success: true, stats });
    }

    // Aksi berikut khusus Atasan Langsung (Kepala Kas / Kasubag Kredit / Pimpinan)
    if (!RENCANA_APPROVER_ROLES.includes(roleUpper)) {
      return NextResponse.json(
        { error: 'Hanya Kepala Kas, Kasubag Kredit, atau Pimpinan yang dapat menyetujui / mericek pengajuan MO.' },
        { status: 403 }
      );
    }

    if (!rencanaId) {
      return NextResponse.json({ error: 'ID rencana kunjungan wajib diisi.' }, { status: 400 });
    }

    const existing = await prisma.rencanaKunjunganHarianMO.findUnique({
      where: { id: Number(rencanaId) },
      include: {
        user: { select: { id: true, nama: true } },
        items: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Rencana kunjungan tidak ditemukan.' }, { status: 404 });
    }

    if (action === 'APPROVE_PAGI' || action === 'REVISI_PAGI') {
      const nextStatus = action === 'APPROVE_PAGI' ? 'DISETUJUI' : 'REVISI';
      await prisma.rencanaKunjunganHarianMO.update({
        where: { id: existing.id },
        data: {
          statusPagi: nextStatus,
          disetujuiOlehId: user.id,
          disetujuiOlehNama: user.nama,
          disetujuiAt: new Date(),
          catatanPagi: catatan?.trim() || null,
        },
      });

      return NextResponse.json({
        success: true,
        message:
          nextStatus === 'DISETUJUI'
            ? `Pengajuan kunjungan pagi ${existing.user.nama} disetujui.`
            : `Pengajuan kunjungan pagi ${existing.user.nama} dikembalikan untuk revisi.`,
      });
    }

    if (action === 'RICEK_SORE') {
      const stats = recalcStats(existing.items);

      await prisma.rencanaKunjunganHarianMO.update({
        where: { id: existing.id },
        data: {
          ...stats,
          statusSore: 'SUDAH_RICEK',
          diricekOlehId: user.id,
          diricekOlehNama: user.nama,
          diricekAt: new Date(),
          catatanSore: catatan?.trim() || null,
        },
      });

      // Jika pencapaian < 90%, otomatis kirim notifikasi peringatan ke MO!
      if (stats.peringatanKurang90) {
        await prisma.notification.create({
          data: {
            userId: existing.user.id,
            title: `⚠️ Peringatan Pencapaian Kunjungan < 90% (${existing.tanggal})`,
            message: `Pencapaian kunjungan harian Anda pada ${existing.tanggal} hanya ${stats.totalTerlaksana} dari ${stats.totalRencana} rencana (${stats.pencapaianPct}% — di bawah target minimal 90%). Diricek oleh ${user.nama}${catatan ? `. Catatan: ${catatan}` : ''}.`,
          },
        });
      }

      return NextResponse.json({
        success: true,
        stats,
        message: stats.peringatanKurang90
          ? `Ricek sore selesai. PERINGATAN (< 90%: ${stats.pencapaianPct}%) telah dicatat & dikirim ke ${existing.user.nama}!`
          : `Ricek sore selesai! Pencapaian ${existing.user.nama}: ${stats.pencapaianPct}% (Memenuhi target ≥ 90%).`,
      });
    }

    return NextResponse.json({ error: 'Aksi tidak valid.' }, { status: 400 });
  } catch (error: any) {
    console.error('Error in PATCH rencana kunjungan:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal memperbarui rencana kunjungan.' },
      { status: 500 }
    );
  }
}
