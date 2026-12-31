import React from 'react';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { redirect } from 'next/navigation';
import DashboardClient from './DashboardClient';
import { canAccessKantorData } from '@/lib/kantor';
import { COLLECTING_TO_KPI_ROLES } from '@/lib/moAutoSync';

export const dynamic = 'force-dynamic';

export default async function KpiPage({ searchParams }: { searchParams: { bulan?: string; tahun?: string } }) {
  const user = getCurrentUser();
  if (!user) redirect('/auth/login');

  const now = new Date();
  const bulan = searchParams.bulan ? parseInt(searchParams.bulan) : now.getMonth() + 1;
  const tahun = searchParams.tahun ? parseInt(searchParams.tahun) : now.getFullYear();

  const startDate = new Date(tahun, bulan - 1, 1);
  const endDate = new Date(tahun, bulan, 0, 23, 59, 59, 999);

  // 1. Fetch MO Realisasi
  const moRecordsAll = await prisma.realisasiHarianMO.findMany({
    where: { tanggal: { gte: startDate, lte: endDate } },
    include: { user: { select: { nama: true, subKantor: true } } }
  });

  // Fetch Rekap Kesalahan Teller
  const errorRecords = await prisma.rekapKesalahanTeller.findMany({
    where: { tanggal: { gte: startDate, lte: endDate } },
    include: { user: { select: { nama: true } } }
  });

  // 2. Fetch Teller Performa
  const tellerRecordsAll = await prisma.performaKaryawan.findMany({
    where: { tanggal: { gte: startDate, lte: endDate } },
    include: { user: { select: { nama: true, subKantor: true } } }
  });

  const allTellers = await prisma.user.findMany({
    where: { role: 'TELLER' },
    select: { id: true, nama: true }
  });
  const tellerIds = allTellers.map(u => u.id);
  const tellerMap = new Map(allTellers.map(u => [u.id, u.nama]));

  const tellerDeskCallRecords = await prisma.kunjunganPenagihan.findMany({
    where: { 
      tanggalKunjungan: { gte: startDate, lte: endDate },
      jenisKontak: { in: ['TELEPON', 'WHATSAPP'] },
      petugasId: { in: tellerIds }
    }
  });

  // Filter based on roles
  const moRecords = (user.role === 'SUPERADMIN' || user.role === 'DIREKTUR' || user.role === 'DIREKSI') 
    ? moRecordsAll 
    : user.role.includes('MARKETING') || user.role === 'AO' 
      ? moRecordsAll.filter(r => r.userId === user.id)
      : moRecordsAll.filter(r => canAccessKantorData(user.role, user.kantor, user.subKantor, r.user.subKantor));

  const tellerRecords = (user.role === 'SUPERADMIN' || user.role === 'DIREKTUR' || user.role === 'DIREKSI')
    ? tellerRecordsAll
    : user.role === 'TELLER'
      ? tellerRecordsAll.filter(r => r.userId === user.id)
      : tellerRecordsAll.filter(r => canAccessKantorData(user.role, user.kantor, user.subKantor, r.user.subKantor));

  // --- Aggregate MO Data ---
  const moStats: Record<string, number> = {};
  for (const r of moRecords) {
    if (!moStats[r.user.nama]) moStats[r.user.nama] = 0;
    moStats[r.user.nama] += r.nominal;
  }
  const moChartData = Object.entries(moStats)
    .map(([nama, pencairan]) => ({ nama, pencairan }))
    .sort((a, b) => b.pencairan - a.pencairan)
    .slice(0, 10); // Top 10

  // --- Aggregate Teller Data (Line Chart) ---
  const tellerDaily: Record<string, Record<string, number>> = {};
  for (const r of tellerRecords) {
    if (r.kegiatan !== 'Transaksi Harian' && r.kegiatan !== 'Setoran' && r.kegiatan !== 'Penarikan') continue;
    const dateStr = r.tanggal.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    if (!tellerDaily[dateStr]) tellerDaily[dateStr] = {};
    if (!tellerDaily[dateStr][r.user.nama]) tellerDaily[dateStr][r.user.nama] = 0;
    tellerDaily[dateStr][r.user.nama] += r.jumlahKegiatan;
  }

  // Sort days
  const tellerLineData = Object.entries(tellerDaily).map(([tanggal, data]) => ({
    tanggal,
    ...data
  }));
  // Ideally sort by date, assuming the strings roughly follow chronological order if they are in the same month
  // But wait, "1 Sep", "2 Sep", "10 Sep" -> sorting alphabetically fails.
  // Better to use ISO string for sorting.
  
  const tellerDailyMap = new Map<string, any>();
  for (const r of tellerRecords) {
    if (r.kegiatan !== 'Transaksi Harian' && r.kegiatan !== 'Setoran' && r.kegiatan !== 'Penarikan') continue;
    const dateStr = r.tanggal.toISOString().split('T')[0];
    if (!tellerDailyMap.has(dateStr)) tellerDailyMap.set(dateStr, { _date: r.tanggal, tanggal: dateStr });
    const dayObj = tellerDailyMap.get(dateStr);
    dayObj[r.user.nama] = (dayObj[r.user.nama] || 0) + r.jumlahKegiatan;
  }
  
    // Add desk calls to teller daily map
    for (const dc of tellerDeskCallRecords) {
      const dateStr = dc.tanggalKunjungan.toISOString().split('T')[0];
      if (!tellerDailyMap.has(dateStr)) tellerDailyMap.set(dateStr, { _date: dc.tanggalKunjungan, tanggal: dateStr });
      const dayObj = tellerDailyMap.get(dateStr);
      const tellerName = tellerMap.get(dc.petugasId) || 'Unknown';
      dayObj[tellerName] = (dayObj[tellerName] || 0) + 1; // 1 desk call
    }

    const sortedTellerLineData = Array.from(tellerDailyMap.values())
    .sort((a, b) => a._date.getTime() - b._date.getTime())
    .map(d => {
      const { _date, ...rest } = d;
      rest.tanggal = _date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
      return rest;
    });

  // --- Aggregate Teller Ranking (Bar Chart) ---
  const tellerActivityStats: Record<string, number> = {};
  for (const r of tellerRecords) {
    if (!tellerActivityStats[r.user.nama]) tellerActivityStats[r.user.nama] = 0;
    tellerActivityStats[r.user.nama] += r.jumlahKegiatan;
  }
  for (const dc of tellerDeskCallRecords) {
    const tellerName = tellerMap.get(dc.petugasId) || 'Unknown';
    if (!tellerActivityStats[tellerName]) tellerActivityStats[tellerName] = 0;
    tellerActivityStats[tellerName] += 1;
  }
  
  const tellerRankingData = Object.entries(tellerActivityStats)
    .map(([nama, total]) => ({ nama, total }))
    .sort((a, b) => b.total - a.total);

  // --- Aggregate Teller Error Ranking (Bar Chart) ---
  const tellerErrorStats: Record<string, number> = {};
  for (const r of errorRecords) {
    if (r.jumlah > 0) {
      if (!tellerErrorStats[r.user.nama]) tellerErrorStats[r.user.nama] = 0;
      tellerErrorStats[r.user.nama] += r.jumlah;
    }
  }
  const tellerErrorRankingData = Object.entries(tellerErrorStats)
    .map(([nama, total]) => ({ nama, total }))
    .sort((a, b) => b.total - a.total);

  // --- Aggregate Teller Kesalahan (Pie Chart) ---
  // Since RekapKesalahanTeller doesn't store 'kegiatan', we'll just show errors by Teller on the pie chart too, 
  // or use the tellerErrorRankingData directly as the pie chart data since both represent errors per teller!
  const tellerKesalahanData = tellerErrorRankingData.map(d => ({ name: d.nama, value: d.total }));

  // --- Aggregate Collecting Kredit per Petugas (MO, Kepala Kas, Kasubag Kredit, Kabag Kredit, Pinca, Direksi) ---
  const [collectingKunjunganAll, collectingUsers] = await Promise.all([
    prisma.kunjunganPenagihan.findMany({
      where: { tanggalKunjungan: { gte: startDate, lte: endDate } },
      select: { petugasId: true, nominalDibayar: true, hasil: true },
    }),
    prisma.user.findMany({
      where: { status: 'APPROVED' },
      select: { id: true, nama: true, role: true, subKantor: true },
    }),
  ]);
  const userLookup = new Map(collectingUsers.map((u) => [u.id, u]));
  const collectingByUser = new Map<
    number,
    { nama: string; role: string; subKantor: string; totalKunjungan: number; berhasilBayar: number; totalNominal: number }
  >();

  for (const k of collectingKunjunganAll) {
    const u = userLookup.get(k.petugasId);
    if (!u || !COLLECTING_TO_KPI_ROLES.includes(u.role.toUpperCase())) continue;
    const isGlobal =
      user.role === 'SUPERADMIN' ||
      user.role === 'DIREKTUR' ||
      user.role === 'DIREKSI' ||
      user.role === 'SPI';
    if (!isGlobal && u.id !== user.id && !canAccessKantorData(user.role, user.kantor, user.subKantor, u.subKantor)) {
      continue;
    }
    const prev = collectingByUser.get(u.id) || {
      nama: u.nama,
      role: u.role,
      subKantor: u.subKantor || '-',
      totalKunjungan: 0,
      berhasilBayar: 0,
      totalNominal: 0,
    };
    prev.totalKunjungan += 1;
    if (k.hasil === 'LUNAS' || k.hasil === 'BAYAR_SEBAGIAN' || k.hasil === 'ANGSURAN') {
      prev.berhasilBayar += 1;
    }
    prev.totalNominal += Number(k.nominalDibayar) || 0;
    collectingByUser.set(u.id, prev);
  }
  const collectingKpiData = Array.from(collectingByUser.values()).sort(
    (a, b) => b.totalKunjungan - a.totalKunjungan
  );

  return (
    <DashboardClient 
        moChartData={moChartData} 
        tellerLineData={sortedTellerLineData} 
        tellerKesalahanData={tellerKesalahanData}
        tellerErrorRankingData={tellerErrorRankingData} 
        tellerRankingData={tellerRankingData}
        collectingKpiData={collectingKpiData}
        bulan={bulan} 
        tahun={tahun} 
      />
  );
}
