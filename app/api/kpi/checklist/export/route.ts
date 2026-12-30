import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { getMoHarianAutoEntries, mergeManualWithMoAuto } from '@/lib/moAutoSync';
import {
  BULAN_NAMES,
  CHECKLIST_DATA,
  KATEGORI_ROLE_META,
  PERIODE_TIPE_META,
  getPeriodColumns,
  type KategoriRoleKey,
  type PeriodeTipeKey,
} from '@/lib/kpiChecklist';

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

function colLetter(colNumber: number): string {
  let letter = '';
  let num = colNumber;
  while (num > 0) {
    const mod = (num - 1) % 26;
    letter = String.fromCharCode(65 + mod) + letter;
    num = Math.floor((num - 1) / 26);
  }
  return letter;
}

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const kategoriRole = (searchParams.get('kategoriRole') || 'MO') as KategoriRoleKey;
  const periodeTipe = (searchParams.get('periodeTipe') || 'HARIAN') as PeriodeTipeKey;
  const tahun = Number(searchParams.get('tahun')) || new Date().getFullYear();
  const bulanParam = Number(searchParams.get('bulan')) || new Date().getMonth() + 1;
  const normalizedBulan = periodeTipe === 'HARIAN' || periodeTipe === 'MINGGUAN' ? bulanParam : 0;

  const isSupervisor = SUPERVISOR_ROLES.includes(user.role.toUpperCase());
  const requestedUserId = Number(searchParams.get('userId')) || user.id;
  const targetUserId = isSupervisor ? requestedUserId : user.id;

  try {
    const [targetUser, entries, dbItemCount] = await Promise.all([
      prisma.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, nama: true, role: true },
      }),
      prisma.kpiChecklistEntry.findMany({
        where: {
          userId: targetUserId,
          kategoriRole,
          periodeTipe,
          tahun,
          bulan: normalizedBulan,
        },
        select: { kegiatanNo: true, kolomKe: true, status: true, catatan: true },
      }),
      prisma.kpiChecklistItem.count({
        where: { kategoriRole, periodeTipe },
      }),
    ]);

    let activities: { no: number; kegiatan: string; uraian: string; output: string }[] = [];
    if (dbItemCount > 0) {
      activities = await prisma.kpiChecklistItem.findMany({
        where: { kategoriRole, periodeTipe, isActive: true },
        orderBy: { no: 'asc' },
        select: { no: true, kegiatan: true, uraian: true, output: true },
      });
    } else {
      activities = CHECKLIST_DATA[kategoriRole]?.[periodeTipe] || [];
    }

    const isNumericMode = kategoriRole === 'MO';
    const finalEntries =
      kategoriRole === 'MO' && periodeTipe === 'HARIAN'
        ? mergeManualWithMoAuto(
            entries,
            await getMoHarianAutoEntries(targetUserId, tahun, bulanParam)
          )
        : entries;
    const entriesMap: Record<string, string> = {};
    for (const e of finalEntries) {
      if (e.status && e.status.trim() !== '') {
        entriesMap[`${e.kegiatanNo}_${e.kolomKe}`] = e.status;
      }
    }

    const periodCols = getPeriodColumns(periodeTipe, tahun, bulanParam);
    const monthHolidays = periodeTipe === 'HARIAN' ? periodCols.filter((c) => Boolean(c.holidayName)) : [];
    const totalCols = 4 + periodCols.length + (isNumericMode ? 1 : 0);
    const lastColLetter = colLetter(totalCols);

    let checkCount = 0;
    let crossCount = 0;
    let numericFilled = 0;
    let numericSum = 0;
    for (const act of activities) {
      for (const col of periodCols) {
        const st = entriesMap[`${act.no}_${col.key}`];
        if (isNumericMode) {
          if (st && !isNaN(Number(st))) {
            numericFilled += 1;
            numericSum += Number(st);
          }
        } else {
          if (st === 'CHECK') checkCount += 1;
          else if (st === 'CROSS') crossCount += 1;
        }
      }
    }
    const totalFilled = checkCount + crossCount;
    const pct = totalFilled > 0 ? Math.round((checkCount / totalFilled) * 100) : 0;

    const katMeta = KATEGORI_ROLE_META[kategoriRole] || {
      key: kategoriRole,
      label: kategoriRole,
      titleSuffix: kategoriRole,
    };
    const perMeta = PERIODE_TIPE_META[periodeTipe] || {
      key: periodeTipe,
      label: periodeTipe,
    };

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'BPR Bank TLA - Monitoring KPI';
    workbook.created = new Date();

    const ws = workbook.addWorksheet(perMeta.label, {
      pageSetup: {
        // 14 = Folio / F4 (8.5 x 13 in / 215 x 330 mm)
        paperSize: 14 as any,
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        horizontalCentered: true,
        margins: {
          left: 0.25,
          right: 0.25,
          top: 0.35,
          bottom: 0.35,
          header: 0.2,
          footer: 0.2,
        },
        printTitlesRow: '5:5',
      },
      views: [{ showGridLines: true }],
    });

    // Column widths
    const periodColWidth =
      periodeTipe === 'HARIAN'
        ? isNumericMode ? 5.2 : 3.6
        : periodeTipe === 'MINGGUAN'
        ? 11
        : periodeTipe === 'BULANAN'
        ? 9.5
        : periodeTipe === 'SEMESTERAN'
        ? 16
        : 20;

    ws.columns = [
      { width: 5 },
      { width: 26 },
      { width: 42 },
      { width: 24 },
      ...periodCols.map(() => ({ width: periodColWidth })),
      ...(isNumericMode ? [{ width: 11 }] : []),
    ];

    const thinBorder: Partial<ExcelJS.Borders> = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };

    const headerBorder: Partial<ExcelJS.Borders> = {
      top: { style: 'thin', color: { argb: 'FF94A3B8' } },
      left: { style: 'thin', color: { argb: 'FF94A3B8' } },
      bottom: { style: 'medium', color: { argb: 'FF64748B' } },
      right: { style: 'thin', color: { argb: 'FF94A3B8' } },
    };

    // Row 1: Title
    ws.mergeCells(`A1:${lastColLetter}1`);
    const titleCell = ws.getCell('A1');
    titleCell.value = `CEK LIST AKTIVITAS ${perMeta.label.toUpperCase()} – ${katMeta.titleSuffix}`;
    titleCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF0F172A' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).height = 24;

    // Row 2: Subtitle
    ws.mergeCells(`A2:${lastColLetter}2`);
    const subCell = ws.getCell('A2');
    const subtitle =
      periodeTipe === 'HARIAN' || periodeTipe === 'MINGGUAN'
        ? `TAHUN ${tahun} | BULAN ${BULAN_NAMES[bulanParam - 1].toUpperCase()} | PERIODE PEMANTAUAN: ${perMeta.label.toUpperCase()}`
        : `TAHUN ${tahun} | PERIODE PEMANTAUAN: ${perMeta.label.toUpperCase()}`;
    subCell.value = subtitle;
    subCell.font = { name: 'Calibri', size: 10, color: { argb: 'FF475569' } };
    subCell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(2).height = 18;

    // Row 3: Petugas & Rekap Kepatuhan Banner (matches app banner/stats)
    ws.mergeCells(`A3:${lastColLetter}3`);
    const infoCell = ws.getCell('A3');
    const petugasNama = targetUser?.nama || user.nama;
    const petugasRole = targetUser?.role || user.role;
    infoCell.value = isNumericMode
      ? `Petugas: ${petugasNama} (${petugasRole})   |   Sel Terisi: ${numericFilled}   |   Total Akumulasi: ${numericSum.toLocaleString('id-ID')}`
      : `Petugas: ${petugasNama} (${petugasRole})   |   √ Terlaksana: ${checkCount}   |   X Tidak: ${crossCount}   |   Kepatuhan: ${pct}%`;
    infoCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF1E40AF' } };
    infoCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
    infoCell.alignment = { horizontal: 'center', vertical: 'middle' };
    infoCell.border = {
      top: { style: 'thin', color: { argb: 'FFBFDBFE' } },
      bottom: { style: 'thin', color: { argb: 'FFBFDBFE' } },
      left: { style: 'thin', color: { argb: 'FFBFDBFE' } },
      right: { style: 'thin', color: { argb: 'FFBFDBFE' } },
    };
    ws.getRow(3).height = 20;

    // Row 4: Spacer
    ws.getRow(4).height = 6;

    // Row 5: Table Header (exact #D9E2F3 matching app, with Minggu/Libur Nasional highlight)
    const headerRow = ws.getRow(5);
    headerRow.height = periodeTipe === 'HARIAN' ? 32 : 28;
    const fixedHeaders = [
      'NO',
      'KEGIATAN',
      'URAIAN PELAKSANAAN / STANDAR MINIMUM',
      'OUTPUT / BUKTI KERJA',
    ];
    fixedHeaders.forEach((val, idx) => {
      const cell = headerRow.getCell(idx + 1);
      cell.value = val;
      cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF0F172A' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E2F3' } };
      cell.alignment = {
        horizontal: idx >= 1 && idx <= 3 ? 'left' : 'center',
        vertical: 'middle',
        wrapText: true,
      };
      cell.border = headerBorder;
    });

    periodCols.forEach((col, cIdx) => {
      const cell = headerRow.getCell(5 + cIdx);
      const isHoliday = Boolean(col.holidayName);
      const isSunday = Boolean(col.isSunday);
      cell.value = col.dayShort ? `${col.label}\n${col.dayShort}` : col.label;
      cell.font = {
        name: 'Calibri',
        size: periodeTipe === 'HARIAN' ? 8 : 9,
        bold: true,
        color: { argb: isHoliday ? 'FF991B1B' : isSunday ? 'FFB91C1C' : 'FF0F172A' },
      };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: isHoliday ? 'FFFECACA' : isSunday ? 'FFFEE2E2' : 'FFD9E2F3' },
      };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = headerBorder;
    });

    if (isNumericMode) {
      const totHead = headerRow.getCell(5 + periodCols.length);
      totHead.value = 'TOTAL';
      totHead.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
      totHead.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
      totHead.alignment = { horizontal: 'center', vertical: 'middle' };
      totHead.border = headerBorder;
    }

    // Data rows
    let currentRowIdx = 6;
    activities.forEach((act, idx) => {
      const row = ws.getRow(currentRowIdx);

      const noCell = row.getCell(1);
      noCell.value = idx + 1;
      noCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF0F172A' } };
      noCell.alignment = { horizontal: 'center', vertical: 'middle' };
      noCell.border = thinBorder;

      const kegCell = row.getCell(2);
      kegCell.value = act.kegiatan;
      kegCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF0F172A' } };
      kegCell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
      kegCell.border = thinBorder;

      const urCell = row.getCell(3);
      urCell.value = act.uraian;
      urCell.font = { name: 'Calibri', size: 8.5, color: { argb: 'FF334155' } };
      urCell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
      urCell.border = thinBorder;

      const outCell = row.getCell(4);
      outCell.value = act.output;
      outCell.font = { name: 'Calibri', size: 8.5, color: { argb: 'FF475569' } };
      outCell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
      outCell.border = thinBorder;

      let rowSum = 0;
      periodCols.forEach((col, cIdx) => {
        const cell = row.getCell(5 + cIdx);
        const st = entriesMap[`${act.no}_${col.key}`];
        const isHoliday = Boolean(col.holidayName);
        const isSunday = Boolean(col.isSunday);
        if (isNumericMode) {
          if (st && st !== 'CHECK' && st !== 'CROSS' && !isNaN(Number(st))) {
            const num = Number(st);
            rowSum += num;
            cell.value = num;
            cell.numFmt = '#,##0.##';
            cell.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF1E3A8A' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
          } else if (isHoliday) {
            cell.value = 'L';
            cell.font = { name: 'Calibri', size: 8, bold: true, color: { argb: 'FFBE123C' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFE4E6' } };
          } else if (isSunday) {
            cell.value = 'M';
            cell.font = { name: 'Calibri', size: 8, bold: true, color: { argb: 'FFEF4444' } };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF2F2' } };
          } else {
            cell.value = '';
          }
        } else if (st === 'CHECK') {
          cell.value = '√';
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF15803D' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };
        } else if (st === 'CROSS') {
          cell.value = 'X';
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFDC2626' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
        } else if (isHoliday) {
          cell.value = 'L';
          cell.font = { name: 'Calibri', size: 8, bold: true, color: { argb: 'FFBE123C' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFE4E6' } };
        } else if (isSunday) {
          cell.value = 'M';
          cell.font = { name: 'Calibri', size: 8, bold: true, color: { argb: 'FFEF4444' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF2F2' } };
        } else {
          cell.value = '';
          cell.font = { name: 'Calibri', size: 9, color: { argb: 'FF94A3B8' } };
        }
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.border = thinBorder;
      });

      if (isNumericMode) {
        const totCell = row.getCell(5 + periodCols.length);
        totCell.value = rowSum;
        totCell.numFmt = '#,##0.##';
        totCell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF1E3A8A' } };
        totCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
        totCell.alignment = { horizontal: 'center', vertical: 'middle' };
        totCell.border = thinBorder;
      }

      // Dynamic row height so wrapped text never clips
      const linesKeg = Math.ceil((act.kegiatan?.length || 1) / 24);
      const linesUr = Math.ceil((act.uraian?.length || 1) / 40);
      const linesOut = Math.ceil((act.output?.length || 1) / 22);
      const maxLines = Math.max(linesKeg, linesUr, linesOut, 1);
      row.height = Math.max(22, maxLines * 13.5 + 6);

      currentRowIdx += 1;
    });

    // Keterangan Hari Minggu & Libur Nasional (khusus Harian)
    if (periodeTipe === 'HARIAN') {
      currentRowIdx += 1;
      ws.mergeCells(`A${currentRowIdx}:${lastColLetter}${currentRowIdx}`);
      const holCell = ws.getCell(`A${currentRowIdx}`);
      const holText =
        monthHolidays.length > 0
          ? `Keterangan Kalender: [M] Hari Minggu | [L] Libur Nasional — ${monthHolidays
              .map((h) => `${h.label} ${BULAN_NAMES[bulanParam - 1]} (${h.holidayName})`)
              .join(' • ')}`
          : `Keterangan Kalender: [M] Hari Minggu | [L] Libur Nasional — Tidak ada Hari Libur Nasional pada bulan ${BULAN_NAMES[bulanParam - 1]} ${tahun}.`;
      holCell.value = holText;
      holCell.font = { name: 'Calibri', size: 8.5, bold: true, color: { argb: 'FF9F1239' } };
      holCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF1F2' } };
      holCell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
      holCell.border = {
        top: { style: 'thin', color: { argb: 'FFFECDD3' } },
        bottom: { style: 'thin', color: { argb: 'FFFECDD3' } },
        left: { style: 'thin', color: { argb: 'FFFECDD3' } },
        right: { style: 'thin', color: { argb: 'FFFECDD3' } },
      };
      ws.getRow(currentRowIdx).height = 20;
    }

    // Footer instruction row
    currentRowIdx += 1;
    ws.mergeCells(`A${currentRowIdx}:${lastColLetter}${currentRowIdx}`);
    const noteCell = ws.getCell(`A${currentRowIdx}`);
    noteCell.value = isNumericMode
      ? 'Petunjuk: Isi angka realisasi pada setiap kolom periode (jumlah debitur/rekening/nominal sesuai kegiatan). Kolom TOTAL dihitung otomatis.'
      : 'Petunjuk: Isi tanda √ pada periode kegiatan telah dilaksanakan, X jika belum/tidak terlaksana, dan lengkapi catatan/bukti kerja pada dokumen pendukung.';
    noteCell.font = { name: 'Calibri', size: 8.5, italic: true, color: { argb: 'FF64748B' } };
    noteCell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    ws.getRow(currentRowIdx).height = 18;

    // Signature block
    currentRowIdx += 2;
    const sigRowTop = currentRowIdx;
    const sigRowBottom = currentRowIdx + 4;

    ws.mergeCells(`B${sigRowTop}:C${sigRowTop}`);
    const leftSigLabel = ws.getCell(`B${sigRowTop}`);
    leftSigLabel.value = 'Petugas/Pelaksana,';
    leftSigLabel.font = { name: 'Calibri', size: 9.5, color: { argb: 'FF0F172A' } };
    leftSigLabel.alignment = { horizontal: 'center', vertical: 'middle' };

    ws.mergeCells(`B${sigRowBottom}:C${sigRowBottom}`);
    const leftSigName = ws.getCell(`B${sigRowBottom}`);
    leftSigName.value = `(${petugasNama})`;
    leftSigName.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
    leftSigName.alignment = { horizontal: 'center', vertical: 'middle' };

    const rightStartCol = Math.max(4, totalCols - (periodeTipe === 'HARIAN' ? 8 : 1));
    const rightStartLetter = colLetter(rightStartCol);
    ws.mergeCells(`${rightStartLetter}${sigRowTop}:${lastColLetter}${sigRowTop}`);
    const rightSigLabel = ws.getCell(`${rightStartLetter}${sigRowTop}`);
    rightSigLabel.value = 'Mengetahui,';
    rightSigLabel.font = { name: 'Calibri', size: 9.5, color: { argb: 'FF0F172A' } };
    rightSigLabel.alignment = { horizontal: 'center', vertical: 'middle' };

    ws.mergeCells(`${rightStartLetter}${sigRowBottom}:${lastColLetter}${sigRowBottom}`);
    const rightSigName = ws.getCell(`${rightStartLetter}${sigRowBottom}`);
    rightSigName.value = '(........................................)';
    rightSigName.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
    rightSigName.alignment = { horizontal: 'center', vertical: 'middle' };

    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `CekList_Aktivitas_${perMeta.label}_${katMeta.key}_${tahun}.xlsx`;

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error: any) {
    console.error('Error exporting KPI checklist Excel:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal mengekspor Excel checklist.' },
      { status: 500 }
    );
  }
}
