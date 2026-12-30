import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { MO_MINGGUAN_SUPERVISOR_ROLES } from '@/lib/moMingguanConfig';
import MoMingguanClient from './MoMingguanClient';

export const dynamic = 'force-dynamic';

export default async function MoMingguanPage() {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');

  const isSupervisor = MO_MINGGUAN_SUPERVISOR_ROLES.includes(user.role.toUpperCase());

  const moUsersList = isSupervisor
    ? await prisma.user.findMany({
        where: {
          status: 'APPROVED',
          role: { in: ['MO', 'CS'] },
        },
        select: { id: true, nama: true, role: true, subKantor: true },
        orderBy: { nama: 'asc' },
      })
    : [{ id: user.id, nama: user.nama, role: user.role, subKantor: user.subKantor || null }];

  // Jika supervisor dan daftar MO kosong, sertakan user sendiri agar tidak kosong
  const finalUsersList =
    moUsersList.length > 0
      ? moUsersList
      : [{ id: user.id, nama: user.nama, role: user.role, subKantor: user.subKantor || null }];

  return (
    <MoMingguanClient
      currentUser={user}
      isSupervisor={isSupervisor}
      moUsersList={finalUsersList}
    />
  );
}
