import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { MARKETING_SUPERVISOR_ROLES } from '@/lib/marketingConfig';
import DashboardMoClient from './DashboardMoClient';

export const dynamic = 'force-dynamic';

export default async function DashboardMoPage() {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');

  const isSupervisor = MARKETING_SUPERVISOR_ROLES.includes(user.role.toUpperCase());

  const moUsers = isSupervisor
    ? await prisma.user.findMany({
        where: {
          status: 'APPROVED',
          role: { in: ['MO', 'FO', 'CS'] },
        },
        select: { id: true, nama: true, role: true, subKantor: true },
        orderBy: { nama: 'asc' },
      })
    : [{ id: user.id, nama: user.nama, role: user.role, subKantor: user.subKantor || null }];

  const finalUsers =
    moUsers.length > 0
      ? moUsers
      : [{ id: user.id, nama: user.nama, role: user.role, subKantor: user.subKantor || null }];

  return (
    <DashboardMoClient
      currentUser={user}
      isSupervisor={isSupervisor}
      moUsers={finalUsers}
    />
  );
}
