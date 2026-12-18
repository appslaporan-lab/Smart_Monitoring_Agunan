import { getCurrentUser } from '@/lib/session';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { canWriteSubrogasi, computeNasabahSummary } from '@/lib/subrogasi';
import InputAngsuranClient from './InputAngsuranClient';

export const dynamic = 'force-dynamic';

export default async function InputAngsuranSubrogasiPage({
  searchParams,
}: {
  searchParams?: { nasabahId?: string; mode?: string };
}) {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');
  if (!canWriteSubrogasi(user.role)) redirect('/subrogasi');

  const [recentPayments, nasabahRaw] = await Promise.all([
    prisma.angsuranSubrogasi.findMany({
      include: {
        nasabahSubrogasi: {
          select: {
            id: true,
            norek: true,
            namaNasabah: true,
            subKantor: true,
            perusahaanPenjamin: true,
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
      take: 50,
    }),
    prisma.nasabahSubrogasi.findMany({
      include: {
        angsurans: {
          select: {
            id: true,
            jenisAngsuran: true,
            pokok: true,
            bunga: true,
            denda: true,
            totalBayar: true,
          },
        },
      },
      orderBy: { namaNasabah: 'asc' },
    }),
  ]);

  const nasabahList = nasabahRaw.map(computeNasabahSummary);
  const preselectedId = searchParams?.nasabahId ? Number(searchParams.nasabahId) : null;
  const initialMode =
    searchParams?.mode === 'SUBRO' ? 'SUBRO' : searchParams?.mode === 'BOTH' ? 'BOTH' : 'ASLI';

  return (
    <InputAngsuranClient
      userNama={user.nama}
      userRole={user.role}
      initialNasabahList={JSON.parse(JSON.stringify(nasabahList))}
      initialRecentPayments={JSON.parse(JSON.stringify(recentPayments))}
      preselectedNasabahId={preselectedId}
      initialMode={initialMode}
    />
  );
}
