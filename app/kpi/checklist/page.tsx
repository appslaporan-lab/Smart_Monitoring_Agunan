import { getCurrentUser } from '@/lib/session';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { CHECKLIST_DATA, getDefaultChecklistKategori } from '@/lib/kpiChecklist';
import { getMoHarianAutoEntries, mergeManualWithMoAuto } from '@/lib/moAutoSync';
import KpiChecklistClient from './KpiChecklistClient';

export const dynamic = 'force-dynamic';

const SUPERVISOR_ROLES = [
  'SUPERADMIN',
  'DIREKTUR',
  'DIREKSI',
  'SPI',
  'KABAG_OPERASIONAL',
  'KABAG_MARKETING',
  'KABAG_KEPATUHAN',
  'KABAG_AUDIT_INTERNAL_SAF',
  'PIMPINAN_CABANG',
  'KEPALA_KAS',
  'KASUBAG_PUSAT',
  'KASUBAG_CABANG',
  'KASUBAG_KREDIT',
  'KASUBAG_KREDIT_PUSAT_1',
  'KASUBAG_KREDIT_PUSAT_2',
  'KASUBAG_KREDIT_CABANG',
  'KASUBAG_REMEDIAL',
];

export default async function KpiChecklistPage() {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');

  const isSupervisor = SUPERVISOR_ROLES.includes(user.role.toUpperCase());
  const defaultKategori = getDefaultChecklistKategori(user.role, user.kantor, user.subKantor);
  const now = new Date();
  const tahun = now.getFullYear();
  const bulan = now.getMonth() + 1;

  const [rawInitialEntries, usersList, existingItemCount] = await Promise.all([
    prisma.kpiChecklistEntry.findMany({
      where: {
        userId: user.id,
        kategoriRole: defaultKategori,
        periodeTipe: 'HARIAN',
        tahun,
        bulan,
      },
      select: {
        kegiatanNo: true,
        kolomKe: true,
        status: true,
        catatan: true,
      },
    }),
    isSupervisor
      ? prisma.user.findMany({
          where: {
            status: 'APPROVED',
            role: { notIn: ['DIREKTUR'] },
          },
          select: { id: true, nama: true, role: true, kantor: true, subKantor: true },
          orderBy: { nama: 'asc' },
        })
      : Promise.resolve([{ id: user.id, nama: user.nama, role: user.role, kantor: user.kantor || null, subKantor: user.subKantor || null }]),
    prisma.kpiChecklistItem.count({
      where: { kategoriRole: defaultKategori, periodeTipe: 'HARIAN' },
    }),
  ]);

  if (existingItemCount === 0) {
    const defaults = CHECKLIST_DATA[defaultKategori]?.HARIAN || [];
    if (defaults.length > 0) {
      await prisma.kpiChecklistItem.createMany({
        data: defaults.map((d) => ({
          kategoriRole: defaultKategori,
          periodeTipe: 'HARIAN',
          no: d.no,
          kegiatan: d.kegiatan,
          uraian: d.uraian,
          output: d.output,
          isActive: true,
        })),
        skipDuplicates: true,
      });
    }
  }

  const initialActivities = await prisma.kpiChecklistItem.findMany({
    where: { kategoriRole: defaultKategori, periodeTipe: 'HARIAN', isActive: true },
    orderBy: { no: 'asc' },
    select: { id: true, no: true, kegiatan: true, uraian: true, output: true },
  });

  const initialEntries =
    defaultKategori === 'MO'
      ? mergeManualWithMoAuto(
          rawInitialEntries,
          await getMoHarianAutoEntries(user.id, tahun, bulan)
        )
      : rawInitialEntries;

  return (
    <KpiChecklistClient
      currentUser={user}
      isSupervisor={isSupervisor}
      usersList={usersList}
      defaultKategori={defaultKategori}
      initialTahun={tahun}
      initialBulan={bulan}
      initialEntries={initialEntries}
      initialActivities={initialActivities}
    />
  );
}
