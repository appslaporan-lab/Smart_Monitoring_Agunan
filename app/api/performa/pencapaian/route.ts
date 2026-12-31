import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import {
  KANTOR_KAS_LIST,
  PENCAPAIAN_ALLOWED_ROLES,
  PENCAPAIAN_EDIT_ROLES,
  TARGET_KANTOR_KAS_EDIT_ROLES,
  canEditTargetForWilayah,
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
    const canEditTargetKantorKas = TARGET_KANTOR_KAS_EDIT_ROLES.includes(role);

    return NextResponse.json({
      tahun,
      bulan,
      sumber,
      ...result,
      canEdit,
      canEditTargetKantorKas,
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
      { error: 'Anda tidak memiliki hak akses untuk mengubah data kantor kas.' },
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

    const kkMap = new Map(KANTOR_KAS_LIST.map((k) => [k.kode, k]));

    // Ambil data existing agar kolom Target Kantor Kas tetap terkunci bagi role yang tidak berwenang
    const existingRows = await prisma.targetCapaianKantorKas.findMany({
      where: { tahun, bulan },
    });
    const existingMap = new Map(existingRows.map((r) => [r.subKantor, r]));

    await prisma.$transaction(
      items
        .filter((it: any) => kkMap.has(String(it.subKantor)))
        .map((it: any) => {
          const kode = String(it.subKantor);
          const kkDef = kkMap.get(kode)!;
          const allowTarget = canEditTargetForWilayah(role, kkDef.wilayah);
          const prev = existingMap.get(kode);

          const kreditTarget = allowTarget ? Number(it.kreditTarget) || 0 : prev?.kreditTarget || 0;
          const tabunganTarget = allowTarget ? Number(it.tabunganTarget) || 0 : prev?.tabunganTarget || 0;
          const depositoTarget = allowTarget ? Number(it.depositoTarget) || 0 : prev?.depositoTarget || 0;

          return prisma.targetCapaianKantorKas.upsert({
            where: {
              subKantor_tahun_bulan: {
                subKantor: kode,
                tahun,
                bulan,
              },
            },
            update: {
              kreditTarget,
              kreditCapaian: Number(it.kreditCapaian) || 0,
              kreditNoa: Math.round(Number(it.kreditNoa) || 0),
              kreditNpl: Number(it.kreditNpl) || 0,
              kreditNplNoa: Math.round(Number(it.kreditNplNoa) || 0),
              tabunganTarget,
              tabunganCapaian: Number(it.tabunganCapaian) || 0,
              tabunganNoa: Math.round(Number(it.tabunganNoa) || 0),
              depositoTarget,
              depositoCapaian: Number(it.depositoCapaian) || 0,
              depositoNoa: Math.round(Number(it.depositoNoa) || 0),
              updatedById: user.id,
              updatedByNama: user.nama,
            },
            create: {
              subKantor: kode,
              tahun,
              bulan,
              kreditTarget,
              kreditCapaian: Number(it.kreditCapaian) || 0,
              kreditNoa: Math.round(Number(it.kreditNoa) || 0),
              kreditNpl: Number(it.kreditNpl) || 0,
              kreditNplNoa: Math.round(Number(it.kreditNplNoa) || 0),
              tabunganTarget,
              tabunganCapaian: Number(it.tabunganCapaian) || 0,
              tabunganNoa: Math.round(Number(it.tabunganNoa) || 0),
              depositoTarget,
              depositoCapaian: Number(it.depositoCapaian) || 0,
              depositoNoa: Math.round(Number(it.depositoNoa) || 0),
              updatedById: user.id,
              updatedByNama: user.nama,
            },
          });
        })
    );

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
