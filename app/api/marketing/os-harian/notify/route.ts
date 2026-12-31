import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/session';
import { KELOLAAN_SUPERVISOR_ROLES } from '@/lib/kelolaanConfig';
import {
  computeOsMingguanData,
  dispatchWeeklyOsWarnings,
} from '@/lib/osHarianServer';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const roleUpper = user.role.toUpperCase();
  if (roleUpper === 'SPI' || !KELOLAAN_SUPERVISOR_ROLES.includes(roleUpper)) {
    return NextResponse.json(
      { error: 'Anda tidak memiliki akses mengirim peringatan.' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const now = new Date();
    const tahun = Number(body.tahun) || now.getFullYear();
    const bulan = Math.min(12, Math.max(1, Number(body.bulan) || now.getMonth() + 1));

    const rollup = await computeOsMingguanData(tahun, bulan);
    const notif = await dispatchWeeklyOsWarnings(rollup.warnings, tahun, bulan);

    return NextResponse.json({
      success: true,
      warningsDetected: rollup.warnings.length,
      sentCount: notif.sentCount,
      recipientCount: notif.recipientCount,
    });
  } catch (error: any) {
    console.error('Error dispatching weekly OS warnings:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal mengirim peringatan mingguan.' },
      { status: 500 }
    );
  }
}
