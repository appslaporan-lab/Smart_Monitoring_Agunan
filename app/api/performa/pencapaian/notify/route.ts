import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/session';
import { PENCAPAIAN_EDIT_ROLES } from '@/lib/pencapaianKantorConfig';
import {
  computePencapaianData,
  dispatchWarningsToSupervisors,
} from '@/lib/pencapaianKantorServer';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const role = user.role.toUpperCase();
  if (role === 'SPI' || !PENCAPAIAN_EDIT_ROLES.includes(role)) {
    return NextResponse.json(
      { error: 'Role Anda tidak memiliki akses untuk mengirim peringatan.' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const now = new Date();
    const tahun = Number(body.tahun) || now.getFullYear();
    const bulan = Math.min(12, Math.max(1, Number(body.bulan) || now.getMonth() + 1));
    const sumber: 'gabungan' | 'kelolaan_mo' =
      body.sumber === 'kelolaan_mo' ? 'kelolaan_mo' : 'gabungan';

    const computed = await computePencapaianData(tahun, bulan, sumber);
    const notifResult = await dispatchWarningsToSupervisors(computed.warnings, tahun, bulan);

    return NextResponse.json({
      success: true,
      warningsDetected: computed.warnings.length,
      sentCount: notifResult.sentCount,
      recipientCount: notifResult.recipientCount,
    });
  } catch (error: any) {
    console.error('Error dispatching warning notifications:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal mengirim peringatan ke atasan.' },
      { status: 500 }
    );
  }
}
