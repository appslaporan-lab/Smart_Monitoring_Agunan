import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { KELOLAAN_SUPERVISOR_ROLES, KELOLAAN_TARGET_EDIT_ROLES } from '@/lib/kelolaanConfig';
import { canAccessKantorData } from '@/lib/kantor';
import KelolaanClient from './KelolaanClient';

export const dynamic = 'force-dynamic';

export default async function KelolaanPage() {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');

  const roleUpper = user.role.toUpperCase();
  const isSupervisor = KELOLAAN_SUPERVISOR_ROLES.includes(roleUpper);
  const canEditTarget = KELOLAAN_TARGET_EDIT_ROLES.includes(roleUpper);

  const rawUsersList = isSupervisor
    ? await prisma.user.findMany({
        where: {
          status: 'APPROVED',
          role: { in: ['MO', 'FO', 'CS', 'KEPALA_KAS'] },
        },
        select: { id: true, nama: true, role: true, subKantor: true },
        orderBy: { nama: 'asc' },
      })
    : [{ id: user.id, nama: user.nama, role: user.role, subKantor: user.subKantor || null }];

  // Filter daftar bawahan sesuai kewenangan kantor/subKantor atasan langsung
  const usersList = isSupervisor
    ? rawUsersList.filter((u) =>
        canAccessKantorData(user.role, user.kantor, user.subKantor, u.subKantor)
      )
    : rawUsersList;

  const finalUsersList =
    usersList.length > 0
      ? usersList
      : [{ id: user.id, nama: user.nama, role: user.role, subKantor: user.subKantor || null }];

  return (
    <KelolaanClient
      currentUser={user}
      isSupervisor={isSupervisor}
      canEditTarget={canEditTarget}
      usersList={finalUsersList}
    />
  );
}
