import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { BULAN_NAMES } from '@/lib/kpiChecklist';
import {
  DANA_ITEMS,
  KEGIATAN_ITEMS,
  KREDIT_ITEMS,
  KUALITAS_ITEMS,
  MO_MINGGUAN_SUPERVISOR_ROLES,
  PENAGIHAN_ITEMS,
  emptyDanaData,
  emptyKegiatanData,
  emptyKreditData,
  emptyKualitasData,
  emptyPenagihanData,
  getPrevWeekPeriod,
  hitungNplGross,
  hitungPersen,
  type DanaMingguanData,
  type KegiatanMingguanData,
  type KreditMingguanData,
  type KualitasMingguanData,
  type PenagihanMingguanData,
} from '@/lib/moMingguanConfig';

export const dynamic = 'force-dynamic';

function safeParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

const fmtRp = (v: number) => `Rp ${Math.round(v || 0).toLocaleString('id-ID')}`;

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const tahun = Number(searchParams.get('tahun')) || new Date().getFullYear();
  const bulan = Number(searchParams.get('bulan')) || new Date().getMonth() + 1;
  const mingguKe = Math.min(5, Math.max(1, Number(searchParams.get('mingguKe')) || 1));

  const isSupervisor = MO_MINGGUAN_SUPERVISOR_ROLES.includes(user.role.toUpperCase());
  const requestedUserId = Number(searchParams.get('userId')) || user.id;
  const targetUserId = isSupervisor ? requestedUserId : user.id;
  const prev = getPrevWeekPeriod(tahun, bulan, mingguKe);

  try {
    const [targetUser, currentRec, prevRec, allWeekRecs] = await Promise.all([
      prisma.user.findUnique({ where: { id: targetUserId }, select: { nama: true, role: true } }),
      prisma.laporanMingguanMO.findUnique({
        where: { userId_tahun_bulan_mingguKe: { userId: targetUserId, tahun, bulan, mingguKe } },
      }),
      prisma.laporanMingguanMO.findUnique({
        where: { userId_tahun_bulan_mingguKe: { userId: targetUserId, tahun: prev.tahun, bulan: prev.bulan, mingguKe: prev.mingguKe } },
      }),
      prisma.laporanMingguanMO.findMany({
        where: { tahun, bulan, mingguKe },
        include: { user: { select: { nama: true, role: true } } },
        orderBy: { user: { nama: 'asc' } },
      }),
    ]);

    const curKr = safeParse<KreditMingguanData>(currentRec?.kreditData, emptyKreditData());
    const prvKr = safeParse<KreditMingguanData>(prevRec?.kreditData, emptyKreditData());
    const curDn = safeParse<DanaMingguanData>(currentRec?.danaData, emptyDanaData());
    const prvDn = safeParse<DanaMingguanData>(prevRec?.danaData, emptyDanaData());
    const curKg = safeParse<KegiatanMingguanData>(currentRec?.kegiatanData, emptyKegiatanData());
    const prvKg = safeParse<KegiatanMingguanData>(prevRec?.kegiatanData, emptyKegiatanData());
    const curKl = safeParse<KualitasMingguanData>(currentRec?.kualitasData, emptyKualitasData());
    const prvKl = safeParse<KualitasMingguanData>(prevRec?.kualitasData, emptyKualitasData());
    const curPn = safeParse<PenagihanMingguanData>(currentRec?.penagihanData, emptyPenagihanData());

    const wb = new ExcelJS.Workbook();
    wb.creator = 'BPR Bank TLA - Laporan Mingguan MO';
    const ws = wb.addWorksheet('Target Mingguan MO', {
      pageSetup: {
        paperSize: 14 as any, // F4
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        horizontalCentered: true,
        margins: { left: 0.3, right: 0.3, top: 0.35, bottom: 0.35, header: 0.2, footer: 0.2 },
      },
    });

    ws.columns = [
      { width: 6 },
      { width: 34 },
      { width: 20 },
      { width: 20 },
      { width: 20 },
      { width: 18 },
      { width: 26 },
    ];

    const border: Partial<ExcelJS.Borders> = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };

    const namaMo = (targetUser?.nama || user.nama).toUpperCase();
    ws.mergeCells('A1:G1');
    ws.getCell('A1').value = `LAPORAN PENCAPAIAN TARGET MINGGUAN MARKETING OFFICER (MO)`;
    ws.getCell('A1').font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF0F172A' } };
    ws.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).height = 24;

    ws.mergeCells('A2:G2');
    ws.getCell('A2').value = `NAMA MO: ${namaMo}   |   PERIODE: MINGGU ${mingguKe} - ${BULAN_NAMES[bulan - 1].toUpperCase()} ${tahun}   |   PEMBANDING: MINGGU ${prev.mingguKe} - ${BULAN_NAMES[prev.bulan - 1].toUpperCase()} ${prev.tahun}`;
    ws.getCell('A2').font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF1E40AF' } };
    ws.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(2).height = 18;

    let r = 4;

    const addSectionHeader = (title: string, cols: string[]) => {
      ws.mergeCells(`A${r}:G${r}`);
      const st = ws.getCell(`A${r}`);
      st.value = title;
      st.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      st.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      st.alignment = { horizontal: 'left', vertical: 'middle' };
      ws.getRow(r).height = 22;
      r += 1;

      const hr = ws.getRow(r);
      hr.height = 22;
      cols.forEach((c, idx) => {
        const cell = hr.getCell(idx + 1);
        cell.value = c;
        cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF0F172A' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E2F3' } };
        cell.alignment = { horizontal: idx === 1 ? 'left' : 'center', vertical: 'middle', wrapText: true };
        cell.border = border;
      });
      r += 1;
    };

    // 1. TARGET KREDIT
    addSectionHeader('1. PENCAPAIAN TARGET KREDIT MINGGUAN', [
      'No',
      'Uraian',
      'Target Mingguan',
      'Realisasi Mgg Lalu',
      'Realisasi Mgg Ini',
      'Perubahan',
      'Pencapaian (%)',
    ]);
    KREDIT_ITEMS.forEach((item) => {
      const cVal = curKr[item.key];
      const pVal = prvKr[item.key];
      const diff = (cVal.realisasi || 0) - (pVal.realisasi || 0);
      const pct = hitungPersen(cVal.realisasi, cVal.target);
      const fmt = (n: number) => (item.unit === 'rp' ? fmtRp(n) : `${n} ${item.unit}`);
      const row = ws.getRow(r);
      [item.no, item.label, fmt(cVal.target), fmt(pVal.realisasi), fmt(cVal.realisasi), `${diff >= 0 ? '+' : ''}${fmt(diff)}`, `${pct}%`].forEach((v, i) => {
        const cell = row.getCell(i + 1);
        cell.value = v;
        cell.font = { name: 'Calibri', size: 9, bold: i === 0 || i === 6 };
        cell.alignment = { horizontal: i === 1 ? 'left' : 'center', vertical: 'middle' };
        cell.border = border;
      });
      r += 1;
    });
    r += 1;

    // 2. TARGET TABUNGAN & DEPOSITO
    addSectionHeader('2. PENCAPAIAN TARGET TABUNGAN & DEPOSITO MINGGUAN', [
      'No',
      'Uraian',
      'Target Mingguan',
      'Realisasi Mgg Lalu',
      'Realisasi Mgg Ini',
      'Perubahan',
      'Pencapaian (%)',
    ]);
    DANA_ITEMS.forEach((item) => {
      const cVal = curDn[item.key];
      const pVal = prvDn[item.key];
      const diff = (cVal.realisasi || 0) - (pVal.realisasi || 0);
      const pct = hitungPersen(cVal.realisasi, cVal.target);
      const fmt = (n: number) => (item.unit === 'rp' ? fmtRp(n) : `${n} ${item.unit}`);
      const row = ws.getRow(r);
      [item.no, item.label, fmt(cVal.target), fmt(pVal.realisasi), fmt(cVal.realisasi), `${diff >= 0 ? '+' : ''}${fmt(diff)}`, `${pct}%`].forEach((v, i) => {
        const cell = row.getCell(i + 1);
        cell.value = v;
        cell.font = { name: 'Calibri', size: 9, bold: i === 0 || i === 6 };
        cell.alignment = { horizontal: i === 1 ? 'left' : 'center', vertical: 'middle' };
        cell.border = border;
      });
      r += 1;
    });
    r += 1;

    // 3. AKTIVITAS KUNJUNGAN & PEMASARAN
    addSectionHeader('3. AKTIVITAS KUNJUNGAN CALON DEBITUR & PEMASARAN MINGGUAN', [
      'No',
      'Jenis Kegiatan',
      'Target',
      'Realisasi Mgg Lalu',
      'Realisasi Mgg Ini',
      'Pencapaian (%)',
      'Hasil / Tindak Lanjut',
    ]);
    KEGIATAN_ITEMS.forEach((item) => {
      const cVal = curKg[item.key];
      const pVal = prvKg[item.key];
      const pct = hitungPersen(cVal.realisasi, cVal.target);
      const row = ws.getRow(r);
      [item.no, item.label, cVal.target, pVal.realisasi, cVal.realisasi, `${pct}%`, cVal.hasil || '-'].forEach((v, i) => {
        const cell = row.getCell(i + 1);
        cell.value = v;
        cell.font = { name: 'Calibri', size: 9, bold: i === 0 || i === 5 };
        cell.alignment = { horizontal: i === 1 || i === 6 ? 'left' : 'center', vertical: 'middle', wrapText: true };
        cell.border = border;
      });
      r += 1;
    });
    r += 1;

    // 4. KUALITAS KREDIT & NPL
    addSectionHeader('4. KUALITAS KREDIT & PERBANDINGAN MINGGUAN (NPL)', [
      'No',
      'Indikator',
      'Minggu Lalu',
      'Minggu Ini',
      'Perubahan',
      'Keterangan',
      '',
    ]);
    KUALITAS_ITEMS.forEach((item) => {
      const pVal = Number(prvKl[item.key]) || 0;
      const cVal = Number(curKl[item.key]) || 0;
      const diff = cVal - pVal;
      const row = ws.getRow(r);
      [item.no, item.label, fmtRp(pVal), fmtRp(cVal), `${diff >= 0 ? '+' : ''}${fmtRp(diff)}`, '', ''].forEach((v, i) => {
        const cell = row.getCell(i + 1);
        cell.value = v;
        cell.font = { name: 'Calibri', size: 9, bold: i === 0 };
        cell.alignment = { horizontal: i === 1 ? 'left' : 'center', vertical: 'middle' };
        cell.border = border;
      });
      r += 1;
    });
    const prevNpl = hitungNplGross(prvKl);
    const curNpl = hitungNplGross(curKl);
    const diffNpl = Math.round((curNpl - prevNpl) * 100) / 100;
    const nplRow = ws.getRow(r);
    [7, 'Rasio NPL Gross', `${prevNpl}%`, `${curNpl}%`, `${diffNpl >= 0 ? '+' : ''}${diffNpl}%`, curNpl <= 5 ? 'Sehat (≤ 5%)' : 'Perlu Perhatian (> 5%)', ''].forEach((v, i) => {
      const cell = nplRow.getCell(i + 1);
      cell.value = v;
      cell.font = { name: 'Calibri', size: 9, bold: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
      cell.alignment = { horizontal: i === 1 ? 'left' : 'center', vertical: 'middle' };
      cell.border = border;
    });
    r += 2;

    // 5. PENAGIHAN & PENANGANAN KREDIT BERMASALAH
    addSectionHeader('5. AKTIVITAS PENAGIHAN & PENANGANAN KREDIT BERMASALAH', [
      'No',
      'Kegiatan',
      'Jumlah Debitur',
      'Nominal',
      'Hasil',
      '',
      '',
    ]);
    PENAGIHAN_ITEMS.forEach((item) => {
      const cVal = curPn[item.key];
      const row = ws.getRow(r);
      [item.no, item.label, `${cVal.jumlahDebitur} debitur`, fmtRp(cVal.nominal), cVal.hasil || '-', '', ''].forEach((v, i) => {
        const cell = row.getCell(i + 1);
        cell.value = v;
        cell.font = { name: 'Calibri', size: 9, bold: i === 0 };
        cell.alignment = { horizontal: i === 1 || i === 4 ? 'left' : 'center', vertical: 'middle', wrapText: true };
        cell.border = border;
      });
      r += 1;
    });

    if (allWeekRecs.length > 0) {
      r += 1;
      addSectionHeader('6. REKAPITULASI PERBANDINGAN ANTAR MO / AO MINGGU INI', [
        'No',
        'Nama MO / AO',
        'Target Kredit',
        'Realisasi Kredit',
        'Nasabah Baru',
        'Kunjungan Calon Deb.',
        'Penagihan (Rp)',
      ]);
      allWeekRecs.forEach((rec, idx) => {
        const kr = safeParse<KreditMingguanData>(rec.kreditData, emptyKreditData());
        const dn = safeParse<DanaMingguanData>(rec.danaData, emptyDanaData());
        const kg = safeParse<KegiatanMingguanData>(rec.kegiatanData, emptyKegiatanData());
        const pn = safeParse<PenagihanMingguanData>(rec.penagihanData, emptyPenagihanData());
        const nasBaru = (dn.nasabahTabunganBaru.realisasi || 0) + (dn.nasabahDepositoBaru.realisasi || 0) + (kr.jumlahDebiturPencairan.realisasi || 0);
        const penag = (pn.penagihanMenunggak.nominal || 0) + (pn.penyelesaianTunggakan.nominal || 0);
        const row = ws.getRow(r);
        [
          idx + 1,
          rec.user.nama,
          fmtRp(kr.realisasiPencairan.target),
          fmtRp(kr.realisasiPencairan.realisasi),
          nasBaru,
          `${kg.kunjunganCalonDebitur.realisasi} / ${kg.kunjunganCalonDebitur.target}`,
          fmtRp(penag),
        ].forEach((v, i) => {
          const cell = row.getCell(i + 1);
          cell.value = v;
          cell.font = { name: 'Calibri', size: 9, bold: i === 0 || i === 1 };
          cell.alignment = { horizontal: i === 1 ? 'left' : 'center', vertical: 'middle' };
          cell.border = border;
        });
        r += 1;
      });
    }

    const buffer = await wb.xlsx.writeBuffer();
    const filename = `Laporan_Target_Mingguan_MO_Mgg${mingguKe}_${BULAN_NAMES[bulan - 1]}_${tahun}.xlsx`;

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error: any) {
    console.error('Error exporting MO weekly report:', error);
    return NextResponse.json({ error: error.message || 'Gagal mengekspor laporan mingguan MO.' }, { status: 500 });
  }
}
