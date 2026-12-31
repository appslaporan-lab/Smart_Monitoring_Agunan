import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import { PENCAPAIAN_ALLOWED_ROLES } from '@/lib/pencapaianKantorConfig';
import DashboardPencapaianClient from './DashboardPencapaianClient';

export const dynamic = 'force-dynamic';

export default async function DashboardPencapaianPage() {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');

  const role = user.role.toUpperCase();
  if (!PENCAPAIAN_ALLOWED_ROLES.includes(role)) {
    redirect('/');
  }

  return <DashboardPencapaianClient userNama={user.nama} userRole={role} />;
}
