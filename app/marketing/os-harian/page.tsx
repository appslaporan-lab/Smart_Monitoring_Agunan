import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { KELOLAAN_SUPERVISOR_ROLES } from '@/lib/kelolaanConfig';
import { canAccessKantorData } from '@/lib/kantor';
import OsHarianClient from './OsHarianClient';

export const dynamic = 'force-dynamic';

export default async function OsHarianPage() {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');

  const roleUpper = user.role.toUpperCase();
  const isSupervisor = KELOLAAN_SUPERVISOR_ROLES.includes(roleUpper);

  const rawMoUsers = isSupervisor
    ? await prisma.user.findMany({
        where: { status: 'APPROVED', role: { in: ['MO', 'FO'] } },
        select: { id: true, nama: true, role: true, subKantor: true },
        orderBy: [{ subKantor: 'asc' }, { nama: 'asc' }],
      })
    : [{ id: user.id, nama: user.nama, role: user.role, subKantor: user.subKantor || null }];

  const moUsers = isSupervisor
    ? rawMoUsers.filter((u) =>
        canAccessKantorData(user.role, user.kantor, user.subKantor, u.subKantor)
      )
    : rawMoUsers;

  const finalMoUsers =
    moUsers.length > 0
      ? moUsers
      : [{ id: user.id, nama: user.nama, role: user.role, subKantor: user.subKantor || null }];

  return (
    <OsHarianClient
      currentUser={{
        id: user.id,
        nama: user.nama,
        role: roleUpper,
        subKantor: user.subKantor || null,
      }}
      isSupervisor={isSupervisor}
      isReadOnly={roleUpper === 'SPI'}
      moUsers={finalMoUsers}
    />
  );
}
