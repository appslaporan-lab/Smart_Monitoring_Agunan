import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { redirect } from 'next/navigation';
import PerformaKaryawanClient from './PerformaKaryawanClient';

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

export default async function PerformaKaryawanPage() {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');

  const isSupervisor = SUPERVISOR_ROLES.includes(user.role.toUpperCase());
  const usersList = isSupervisor
    ? await prisma.user.findMany({
        where: { status: 'APPROVED' },
        select: { id: true, nama: true, role: true },
        orderBy: { nama: 'asc' },
      })
    : [{ id: user.id, nama: user.nama, role: user.role }];

  return (
    <PerformaKaryawanClient
      currentUser={user}
      isSupervisor={isSupervisor}
      usersList={usersList}
    />
  );
}
