import { getCurrentUser } from '@/lib/session';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { canViewSubrogasi, computeNasabahSummary } from '@/lib/subrogasi';
import NasabahSubrogasiClient from './NasabahSubrogasiClient';

export const dynamic = 'force-dynamic';

export default async function SubrogasiNasabahPage() {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');
  if (!canViewSubrogasi(user.role)) redirect('/');

  const rows = await prisma.nasabahSubrogasi.findMany({
    include: {
      angsurans: {
        select: {
          id: true,
          jenisAngsuran: true,
          pokok: true,
          bunga: true,
          denda: true,
          totalBayar: true,
          tanggalBayar: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const initialItems = rows.map(computeNasabahSummary);

  return (
    <NasabahSubrogasiClient
      userNama={user.nama}
      userRole={user.role}
      initialItems={JSON.parse(JSON.stringify(initialItems))}
    />
  );
}
