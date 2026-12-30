import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { MARKETING_SUPERVISOR_ROLES } from '@/lib/marketingConfig';
import MarketingClient from './MarketingClient';

export const dynamic = 'force-dynamic';

export default async function MarketingPage() {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');

  const isSupervisor = MARKETING_SUPERVISOR_ROLES.includes(user.role.toUpperCase());

  const usersList = isSupervisor
    ? await prisma.user.findMany({
        where: {
          status: 'APPROVED',
          role: { in: ['MO', 'FO', 'CS'] },
        },
        select: { id: true, nama: true, role: true, subKantor: true },
        orderBy: { nama: 'asc' },
      })
    : [{ id: user.id, nama: user.nama, role: user.role, subKantor: user.subKantor || null }];

  const finalUsersList =
    usersList.length > 0
      ? usersList
      : [{ id: user.id, nama: user.nama, role: user.role, subKantor: user.subKantor || null }];

  return (
    <MarketingClient
      currentUser={user}
      isSupervisor={isSupervisor}
      usersList={finalUsersList}
    />
  );
}
