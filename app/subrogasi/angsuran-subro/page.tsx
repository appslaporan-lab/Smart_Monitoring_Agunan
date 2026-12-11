import { getCurrentUser } from '@/lib/session';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { canViewSubrogasi, computeNasabahSummary } from '@/lib/subrogasi';
import AngsuranSubrogasiClient from '@/components/subrogasi/AngsuranSubrogasiClient';

export const dynamic = 'force-dynamic';

export default async function AngsuranSubroPage({
  searchParams,
}: {
  searchParams?: { nasabahId?: string };
}) {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');
  if (!canViewSubrogasi(user.role)) redirect('/');

  const [items, nasabahRaw] = await Promise.all([
    prisma.angsuranSubrogasi.findMany({
      where: { jenisAngsuran: 'SUBRO' },
      include: {
        nasabahSubrogasi: {
          select: {
            id: true,
            norek: true,
            namaNasabah: true,
            subKantor: true,
            kantorGroup: true,
            perusahaanPenjamin: true,
            kewajibanAsli: true,
            kewajibanSubro: true,
            status: true,
          },
        },
      },
      orderBy: [{ tanggalBayar: 'desc' }, { id: 'desc' }],
      take: 300,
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

  return (
    <AngsuranSubrogasiClient
      jenis="SUBRO"
      userNama={user.nama}
      userRole={user.role}
      initialItems={JSON.parse(JSON.stringify(items))}
      initialNasabahList={JSON.parse(JSON.stringify(nasabahList))}
      preselectedNasabahId={preselectedId}
    />
  );
}
