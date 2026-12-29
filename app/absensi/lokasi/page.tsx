import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import { ABSENSI_ADMIN_ROLES } from '@/lib/absensi';
import LokasiKantorClient from './LokasiKantorClient';

export const dynamic = 'force-dynamic';

export default async function LokasiKantorPage() {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');
  if (!ABSENSI_ADMIN_ROLES.includes(user.role.toUpperCase())) {
    redirect('/absensi');
  }

  return <LokasiKantorClient />;
}
