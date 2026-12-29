import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import { prisma } from '@/lib/prisma';
import { ABSENSI_SUPERVISOR_ROLES } from '@/lib/absensi';
import RekapAbsensiClient from './RekapAbsensiClient';

export const dynamic = 'force-dynamic';

export default async function RekapAbsensiPage() {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');

  const isSupervisor = ABSENSI_SUPERVISOR_ROLES.includes(user.role.toUpperCase());
  const usersList = isSupervisor
    ? await prisma.user.findMany({
        where: { status: 'APPROVED' },
        select: { id: true, nama: true, role: true },
        orderBy: { nama: 'asc' },
      })
    : [{ id: user.id, nama: user.nama, role: user.role }];

  return (
    <RekapAbsensiClient
      currentUser={user}
      isSupervisor={isSupervisor}
      usersList={usersList}
    />
  );
}
