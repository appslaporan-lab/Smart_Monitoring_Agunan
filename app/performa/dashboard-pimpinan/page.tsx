import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import DashboardPimpinanClient from './DashboardPimpinanClient';

export const dynamic = 'force-dynamic';

const ALLOWED_ROLES = [
  'SUPERADMIN',
  'DIREKTUR',
  'DIREKSI',
  'PIMPINAN_CABANG',
  'KABAG_OPERASIONAL',
  'KABAG_MARKETING',
  'KABAG_MARKETING_PUSAT_1',
  'KABAG_MARKETING_PUSAT_2',
  'KASUBAG_KREDIT',
  'KASUBAG_KREDIT_PUSAT_1',
  'KASUBAG_KREDIT_PUSAT_2',
  'KASUBAG_KREDIT_CABANG',
  'KASUBAG_PUSAT',
  'KASUBAG_CABANG',
  'KASUBAG_REMEDIAL',
  'KEPALA_KAS',
  'SPI',
];

export default async function DashboardPimpinanPage() {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');

  const role = user.role.toUpperCase();
  if (!ALLOWED_ROLES.includes(role)) {
    redirect('/');
  }

  return <DashboardPimpinanClient userNama={user.nama} userRole={role} />;
}
