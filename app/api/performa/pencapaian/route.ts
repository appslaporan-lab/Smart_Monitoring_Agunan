import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import {
  KANTOR_KAS_LIST,
  PENCAPAIAN_ALLOWED_ROLES,
  PENCAPAIAN_EDIT_ROLES,
} from '@/lib/pencapaianKantorConfig';
import {
  computePencapaianData,
  dispatchWarningsToSupervisors,
} from '@/lib/pencapaianKantorServer';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const role = user.role.toUpperCase();
  if (!PENCAPAIAN_ALLOWED_ROLES.includes(role)) {
    return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const now = new Date();
  const tahun = Number(searchParams.get('tahun')) || now.getFullYear();
  const bulan = Math.min(12, Math.max(1, Number(searchParams.get('bulan')) || now.getMonth() + 1));
  const sumberParam = searchParams.get('sumber');
  const sumber: 'gabungan' | 'kelolaan_mo' =
    sumberParam === 'kelolaan_mo' ? 'kelolaan_mo' : 'gabungan';

  try {
    const result = await computePencapaianData(tahun, bulan, sumber);

    const isReadOnly = role === 'SPI';
    const canEdit = PENCAPAIAN_EDIT_ROLES.includes(role);

    return NextResponse.json({
      tahun,
      bulan,
      sumber,
      ...result,
      canEdit,
      isReadOnly,
    });
  } catch (error: any) {
    console.error('Error loading dashboard pencapaian:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal memuat dashboard pencapaian.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const role = user.role.toUpperCase();
  if (role === 'SPI' || !PENCAPAIAN_EDIT_ROLES.includes(role)) {
    return NextResponse.json(
      { error: 'Anda tidak memiliki hak akses untuk mengubah target/capaian kantor kas.' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const tahun = Number(body.tahun);
    const bulan = Number(body.bulan);
    const items = body.items;

    if (!tahun || !bulan || bulan < 1 || bulan > 12 || !Array.isArray(items)) {
      return NextResponse.json(
        { error: 'Parameter tahun, bulan, dan daftar kantor kas wajib diisi.' },
        { status: 400 }
      );
    }

    const validCodes = new Set(KANTOR_KAS_LIST.map((k) => k.kode));

    await prisma.$transaction(
      items
        .filter((it: any) => validCodes.has(String(it.subKantor)))
        .map((it: any) =>
          prisma.targetCapaianKantorKas.upsert({
            where: {
              subKantor_tahun_bulan: {
                subKantor: String(it.subKantor),
                tahun,
                bulan,
              },
            },
            update: {
              kreditTarget: Number(it.kreditTarget) || 0,
              kreditCapaian: Number(it.kreditCapaian) || 0,
              kreditNoa: Math.round(Number(it.kreditNoa) || 0),
              kreditNpl: Number(it.kreditNpl) || 0,
              kreditNplNoa: Math.round(Number(it.kreditNplNoa) || 0),
              tabunganTarget: Number(it.tabunganTarget) || 0,
              tabunganCapaian: Number(it.tabunganCapaian) || 0,
              tabunganNoa: Math.round(Number(it.tabunganNoa) || 0),
              depositoTarget: Number(it.depositoTarget) || 0,
              depositoCapaian: Number(it.depositoCapaian) || 0,
              depositoNoa: Math.round(Number(it.depositoNoa) || 0),
              updatedById: user.id,
              updatedByNama: user.nama,
            },
            create: {
              subKantor: String(it.subKantor),
              tahun,
              bulan,
              kreditTarget: Number(it.kreditTarget) || 0,
              kreditCapaian: Number(it.kreditCapaian) || 0,
              kreditNoa: Math.round(Number(it.kreditNoa) || 0),
              kreditNpl: Number(it.kreditNpl) || 0,
              kreditNplNoa: Math.round(Number(it.kreditNplNoa) || 0),
              tabunganTarget: Number(it.tabunganTarget) || 0,
              tabunganCapaian: Number(it.tabunganCapaian) || 0,
              tabunganNoa: Math.round(Number(it.tabunganNoa) || 0),
              depositoTarget: Number(it.depositoTarget) || 0,
              depositoCapaian: Number(it.depositoCapaian) || 0,
              depositoNoa: Math.round(Number(it.depositoNoa) || 0),
              updatedById: user.id,
              updatedByNama: user.nama,
            },
          })
        )
    );

    // Deteksi ulang & kirim warning otomatis ke atasan bila ada OS turun / NPL naik / MO tidak produktif
    const computed = await computePencapaianData(tahun, bulan, 'gabungan');
    const notifResult = await dispatchWarningsToSupervisors(computed.warnings, tahun, bulan);

    return NextResponse.json({
      success: true,
      warningsDetected: computed.warnings.length,
      notificationsSent: notifResult.sentCount,
    });
  } catch (error: any) {
    console.error('Error saving target capaian kantor kas:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal menyimpan data target & capaian.' },
      { status: 500 }
    );
  }
}
