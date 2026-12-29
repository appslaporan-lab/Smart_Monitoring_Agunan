import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import {
  ABSENSI_SUPERVISOR_ROLES,
  KUOTA_CUTI_TAHUNAN_DEFAULT,
  getJenisCutiByKode,
  getWibDateParts,
  hitungJumlahHariCuti,
} from '@/lib/absensi';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const scope = searchParams.get('scope') || 'mine'; // 'mine' | 'all'
  const tahun = Number(searchParams.get('tahun')) || getWibDateParts().year;
  const isSupervisor = ABSENSI_SUPERVISOR_ROLES.includes(user.role.toUpperCase());

  try {
    // Hitung saldo cuti tahunan user saat ini pada tahun berjalan
    const approvedTahunan = await prisma.pengajuanCuti.findMany({
      where: {
        userId: user.id,
        potongTahunan: true,
        status: 'APPROVED',
        tanggalMulai: { startsWith: String(tahun) },
      },
      select: { jumlahHari: true },
    });

    const pendingTahunan = await prisma.pengajuanCuti.findMany({
      where: {
        userId: user.id,
        potongTahunan: true,
        status: 'PENDING',
        tanggalMulai: { startsWith: String(tahun) },
      },
      select: { jumlahHari: true },
    });

    const terpakai = approvedTahunan.reduce((acc, r) => acc + r.jumlahHari, 0);
    const pendingHari = pendingTahunan.reduce((acc, r) => acc + r.jumlahHari, 0);
    const sisaCutiTahunan = Math.max(0, KUOTA_CUTI_TAHUNAN_DEFAULT - terpakai);

    const whereClause: any = {};
    if (scope === 'mine' || !isSupervisor) {
      whereClause.userId = user.id;
    }

    const list = await prisma.pengajuanCuti.findMany({
      where: whereClause,
      include: {
        user: {
          select: { id: true, nama: true, role: true, kantor: true, subKantor: true },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    return NextResponse.json({
      list,
      saldo: {
        tahun,
        kuotaTahunan: KUOTA_CUTI_TAHUNAN_DEFAULT,
        terpakai,
        pendingHari,
        sisaCutiTahunan,
      },
      isSupervisor,
    });
  } catch (error: any) {
    console.error('Error fetching cuti:', error);
    return NextResponse.json({ error: error.message || 'Gagal memuat data cuti.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role.toUpperCase() === 'SPI') {
    return NextResponse.json({ error: 'Role SPI berada dalam mode Read-Only.' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { jenisCuti, tanggalMulai, tanggalSelesai, alasan, lampiranUrl, lampiranNama } = body;

    if (!jenisCuti || !tanggalMulai || !tanggalSelesai || !alasan?.trim()) {
      return NextResponse.json(
        { error: 'Jenis cuti, tanggal mulai, tanggal selesai, dan alasan wajib diisi.' },
        { status: 400 }
      );
    }

    const def = getJenisCutiByKode(jenisCuti);
    const jumlahHari = hitungJumlahHariCuti(tanggalMulai, tanggalSelesai, def.hitungHariKerja);

    if (jumlahHari <= 0) {
      return NextResponse.json(
        { error: 'Rentang tanggal tidak valid atau tidak mengandung hari kerja aktif.' },
        { status: 400 }
      );
    }

    if (def.maksHari && jumlahHari > def.maksHari) {
      return NextResponse.json(
        {
          error: `${def.label} maksimal ${def.maksHari} ${def.hitungHariKerja ? 'hari kerja' : 'hari kalender'} sesuai ${def.dasarHukum}. Pengajuan Anda: ${jumlahHari} hari.`,
        },
        { status: 400 }
      );
    }

    if (def.wajibLampiran && !lampiranUrl) {
      return NextResponse.json(
        { error: `${def.label} wajib melampirkan dokumen pendukung (misal: Surat Dokter / Surat Keterangan).` },
        { status: 400 }
      );
    }

    // Validasi sisa kuota cuti tahunan jika memotong cuti tahunan
    if (def.potongTahunan) {
      const tahun = tanggalMulai.slice(0, 4);
      const used = await prisma.pengajuanCuti.findMany({
        where: {
          userId: user.id,
          potongTahunan: true,
          status: { in: ['APPROVED', 'PENDING'] },
          tanggalMulai: { startsWith: tahun },
        },
        select: { jumlahHari: true },
      });
      const totalUsed = used.reduce((acc, r) => acc + r.jumlahHari, 0);
      const remaining = KUOTA_CUTI_TAHUNAN_DEFAULT - totalUsed;
      if (jumlahHari > remaining) {
        return NextResponse.json(
          {
            error: `Sisa saldo Cuti Tahunan Anda tahun ${tahun} tinggal ${Math.max(0, remaining)} hari kerja (kuota ${KUOTA_CUTI_TAHUNAN_DEFAULT} hari/tahun).`,
          },
          { status: 400 }
        );
      }
    }

    const created = await prisma.pengajuanCuti.create({
      data: {
        userId: user.id,
        jenisCuti: def.kode,
        tanggalMulai,
        tanggalSelesai,
        jumlahHari,
        potongTahunan: def.potongTahunan,
        alasan: alasan.trim(),
        lampiranUrl: lampiranUrl || null,
        lampiranNama: lampiranNama || null,
        status: 'PENDING',
      },
    });

    return NextResponse.json({ success: true, cuti: created });
  } catch (error: any) {
    console.error('Error submitting cuti:', error);
    return NextResponse.json({ error: error.message || 'Gagal mengajukan cuti.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const roleUpper = user.role.toUpperCase();
  if (roleUpper === 'SPI') {
    return NextResponse.json({ error: 'Role SPI hanya dapat melihat laporan (Read-Only).' }, { status: 403 });
  }
  if (!ABSENSI_SUPERVISOR_ROLES.includes(roleUpper)) {
    return NextResponse.json({ error: 'Hanya atasan/pimpinan yang dapat memproses persetujuan cuti.' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, status, catatanApproval } = body;

    if (!id || (status !== 'APPROVED' && status !== 'REJECTED')) {
      return NextResponse.json({ error: 'Parameter persetujuan tidak valid.' }, { status: 400 });
    }

    const updated = await prisma.pengajuanCuti.update({
      where: { id: Number(id) },
      data: {
        status,
        approvedById: user.id,
        approvedByNama: user.nama,
        approvedAt: new Date(),
        catatanApproval: catatanApproval?.trim() || null,
      },
    });

    return NextResponse.json({ success: true, cuti: updated });
  } catch (error: any) {
    console.error('Error approving cuti:', error);
    return NextResponse.json({ error: error.message || 'Gagal memproses persetujuan cuti.' }, { status: 500 });
  }
}
