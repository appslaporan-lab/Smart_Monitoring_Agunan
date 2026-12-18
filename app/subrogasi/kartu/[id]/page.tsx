import { getCurrentUser } from '@/lib/session';
import { redirect, notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { canViewSubrogasi, computeNasabahSummary } from '@/lib/subrogasi';
import KartuAngsuranPageClient from './KartuAngsuranPageClient';

export const dynamic = 'force-dynamic';

export default async function KartuAngsuranPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams?: { jenis?: string };
}) {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');
  if (!canViewSubrogasi(user.role)) redirect('/');

  const id = Number(params.id);
  if (!id) notFound();

  const nasabah = await prisma.nasabahSubrogasi.findUnique({
    where: { id },
    include: {
      angsurans: { orderBy: [{ tanggalBayar: 'asc' }, { id: 'asc' }] },
      jadwals: { orderBy: [{ jenisAngsuran: 'asc' }, { ke: 'asc' }] },
    },
  });

  if (!nasabah) notFound();

  const initialJenis = searchParams?.jenis === 'SUBRO' ? 'SUBRO' : 'ASLI';

  return (
    <KartuAngsuranPageClient
      initialNasabah={JSON.parse(JSON.stringify(computeNasabahSummary(nasabah)))}
      userNama={user.nama}
      userRole={user.role}
      initialJenis={initialJenis}
    />
  );
}
