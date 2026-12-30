import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import DashboardTellerClient from './DashboardTellerClient';

export const dynamic = 'force-dynamic';

const SUPERVISOR_ROLES = [
  'SUPERADMIN',
  'DIREKTUR',
  'DIREKSI',
  'SPI',
  'KABAG_OPERASIONAL',
  'PIMPINAN_CABANG',
  'KEPALA_KAS',
  'KASUBAG_PUSAT',
  'KASUBAG_CABANG',
];

export default async function DashboardTellerPage() {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');

  const isSupervisor = SUPERVISOR_ROLES.includes(user.role.toUpperCase());

  const tellerUsers = isSupervisor
    ? await prisma.user.findMany({
        where: {
          status: 'APPROVED',
          role: 'TELLER',
        },
        select: { id: true, nama: true, role: true, subKantor: true },
        orderBy: { nama: 'asc' },
      })
    : [{ id: user.id, nama: user.nama, role: user.role, subKantor: user.subKantor || null }];

  const finalUsers =
    tellerUsers.length > 0
      ? tellerUsers
      : [{ id: user.id, nama: user.nama, role: user.role, subKantor: user.subKantor || null }];

  return (
    <DashboardTellerClient
      currentUser={user}
      isSupervisor={isSupervisor}
      tellerUsers={finalUsers}
    />
  );
}
