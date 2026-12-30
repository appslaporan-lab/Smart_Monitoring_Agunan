import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { getSubKantorName } from '@/lib/kantor';
import {
  KELOLAAN_SUPERVISOR_ROLES,
  calcAvgPct,
  calcNplPct,
  calcPct,
  fmtPctId,
  getKelolaanMonthLabel,
  normalizeKelolaanRows,
} from '@/lib/kelolaanConfig';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const tahun = Number(searchParams.get('tahun')) || new Date().getFullYear();
  const isSupervisor = KELOLAAN_SUPERVISOR_ROLES.includes(user.role.toUpperCase());
  const requestedUserId = Number(searchParams.get('userId')) || user.id;
  const targetUserId = isSupervisor ? requestedUserId : user.id;

  try {
    const [targetUser, rec] = await Promise.all([
      prisma.user.findUnique({
        where: { id: targetUserId },
        select: { nama: true, role: true, subKantor: true },
      }),
      prisma.kelolaanTahunan.findUnique({
        where: { userId_tahun: { userId: targetUserId, tahun } },
      }),
    ]);

    const rows = normalizeKelolaanRows(rec?.dataJson);
    const nama = (targetUser?.nama || user.nama).toUpperCase();
    const kantorName = getSubKantorName(targetUser?.subKantor).toUpperCase();
    const jabatan = `${(targetUser?.role || user.role).toUpperCase()}${kantorName && kantorName !== '-' ? ` ${kantorName}` : ''}`;

    const wb = new ExcelJS.Workbook();
    wb.creator = 'PT BPR Bank Tulungagung Perseroda';
    const ws = wb.addWorksheet(`Kelolaan ${tahun}`, {
      pageSetup: {
        paperSize: 14 as any, // F4 / Folio
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 1,
        horizontalCentered: true,
        margins: { left: 0.25, right: 0.25, top: 0.35, bottom: 0.35, header: 0.2, footer: 0.2 },
      },
    });

    // 16 columns matching exact side-by-side 3-table layout:
    // A-F: KREDIT | G: spacer | H-K: DEPOSITO | L: spacer | M-P: TABUNGAN
    ws.columns = [
      { width: 9 },  // A BULAN
      { width: 15 }, // B Target
      { width: 15 }, // C OS
      { width: 9 },  // D %
      { width: 14 }, // E OS NPL
      { width: 9 },  // F %NPL
      { width: 2.5 },// G spacer
      { width: 9 },  // H BULAN
      { width: 14 }, // I TARGET
      { width: 14 }, // J OS
      { width: 9 },  // K %
      { width: 2.5 },// L spacer
      { width: 9 },  // M BULAN
      { width: 14 }, // N TARGET
      { width: 14 }, // O OS
      { width: 9 },  // P %
    ];

    const border: Partial<ExcelJS.Borders> = {
      top: { style: 'thin', color: { argb: 'FF94A3B8' } },
      left: { style: 'thin', color: { argb: 'FF94A3B8' } },
      bottom: { style: 'thin', color: { argb: 'FF94A3B8' } },
      right: { style: 'thin', color: { argb: 'FF94A3B8' } },
    };

    // Header
    ws.getCell('A1').value = 'NAMA';
    ws.getCell('A1').font = { name: 'Calibri', size: 10, bold: true };
    ws.mergeCells('B1:F1');
    ws.getCell('B1').value = nama;
    ws.getCell('B1').font = { name: 'Calibri', size: 11, bold: true };

    ws.getCell('A2').value = 'JABATAN';
    ws.getCell('A2').font = { name: 'Calibri', size: 10, bold: true };
    ws.mergeCells('B2:F2');
    ws.getCell('B2').value = jabatan;
    ws.getCell('B2').font = { name: 'Calibri', size: 10, bold: true };

    ws.mergeCells('M1:P2');
    ws.getCell('M1').value = 'PT BPR\nBANK TULUNGAGUNG\nPERSERODA';
    ws.getCell('M1').font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E3A8A' } };
    ws.getCell('M1').alignment = { horizontal: 'right', vertical: 'middle', wrapText: true };

    // Section Labels (Row 4)
    ws.getCell('A4').value = 'KREDIT';
    ws.getCell('A4').font = { name: 'Calibri', size: 10, bold: true };
    ws.getCell('H4').value = 'DEPOSITO';
    ws.getCell('H4').font = { name: 'Calibri', size: 10, bold: true };
    ws.getCell('M4').value = 'TABUNGAN';
    ws.getCell('M4').font = { name: 'Calibri', size: 10, bold: true };

    // Table Headers (Row 5)
    const headerRow = ws.getRow(5);
    headerRow.height = 22;
    const headers: [number, string][] = [
      [1, 'BULAN'], [2, 'Target'], [3, 'OS'], [4, '%'], [5, 'OS NPL'], [6, '%NPL'],
      [8, 'BULAN'], [9, 'TARGET'], [10, 'OS'], [11, '%'],
      [13, 'BULAN'], [14, 'TARGET'], [15, 'OS'], [16, '%'],
    ];
    headers.forEach(([colIdx, text]) => {
      const c = headerRow.getCell(colIdx);
      c.value = text;
      c.font = { name: 'Calibri', size: 9.5, bold: true };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E2F3' } };
      c.alignment = { horizontal: 'center', vertical: 'middle' };
      c.border = border;
    });

    // 13 Data Rows (Row 6..18)
    rows.forEach((r, idx) => {
      const row = ws.getRow(6 + idx);
      row.height = 19;
      const mLabel = getKelolaanMonthLabel(tahun, r.bulanIndex);
      const isBaseline = r.bulanIndex === 0;

      const setNum = (col: number, val: number, blankIfZero = false) => {
        const c = row.getCell(col);
        c.value = blankIfZero && !val ? null : val;
        c.numFmt = '#,##0';
        c.font = { name: 'Calibri', size: 9 };
        c.alignment = { horizontal: 'right', vertical: 'middle' };
        c.border = border;
      };
      const setText = (col: number, val: string, align: 'center' | 'right' = 'center', bold = false) => {
        const c = row.getCell(col);
        c.value = val;
        c.font = { name: 'Calibri', size: 9, bold };
        c.alignment = { horizontal: align, vertical: 'middle' };
        c.border = border;
      };

      // KREDIT
      setText(1, mLabel, 'center', isBaseline);
      if (isBaseline) {
        setText(2, '', 'right');
      } else {
        setNum(2, r.kreditTarget, true);
      }
      setNum(3, r.kreditOs, true);
      setText(4, isBaseline ? '' : fmtPctId(calcPct(r.kreditOs, r.kreditTarget)), 'right');
      setNum(5, r.kreditOsNpl, true);
      setText(6, r.kreditOs > 0 ? fmtPctId(calcNplPct(r.kreditOsNpl, r.kreditOs)) : '', 'right');

      // DEPOSITO
      setText(8, mLabel, 'center', isBaseline);
      if (isBaseline) {
        setText(9, '', 'right');
        setText(10, '', 'right');
        setText(11, '', 'right');
      } else {
        setNum(9, r.depositoTarget, true);
        setNum(10, r.depositoOs, true);
        setText(11, fmtPctId(calcPct(r.depositoOs, r.depositoTarget)), 'right');
      }

      // TABUNGAN
      setText(13, mLabel, 'center', isBaseline);
      if (isBaseline) {
        setText(14, '', 'right');
        setText(15, '', 'right');
        setText(16, '', 'right');
      } else {
        setNum(14, r.tabunganTarget, true);
        setNum(15, r.tabunganOs, true);
        setText(16, fmtPctId(calcPct(r.tabunganOs, r.tabunganTarget)), 'right');
      }
    });

    // Footer Row 19: Rata2 pencapaian target
    const footRow = ws.getRow(19);
    footRow.height = 22;

    ws.mergeCells('A19:C19');
    ws.getCell('A19').value = 'Rata2 pencapaian target';
    ws.getCell('A19').font = { name: 'Calibri', size: 9.5, bold: true };
    ws.getCell('A19').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell('A19').border = border;
    ws.getCell('B19').border = border;
    ws.getCell('C19').border = border;

    ws.getCell('D19').value = fmtPctId(calcAvgPct(rows, 'kredit'));
    ws.getCell('D19').font = { name: 'Calibri', size: 9.5, bold: true };
    ws.getCell('D19').alignment = { horizontal: 'right', vertical: 'middle' };
    ws.getCell('D19').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
    ws.getCell('D19').border = border;

    ws.mergeCells('H19:J19');
    ws.getCell('H19').value = 'Rata2 pencapaian target';
    ws.getCell('H19').font = { name: 'Calibri', size: 9.5, bold: true };
    ws.getCell('H19').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell('H19').border = border;
    ws.getCell('I19').border = border;
    ws.getCell('J19').border = border;

    ws.getCell('K19').value = fmtPctId(calcAvgPct(rows, 'deposito'));
    ws.getCell('K19').font = { name: 'Calibri', size: 9.5, bold: true };
    ws.getCell('K19').alignment = { horizontal: 'right', vertical: 'middle' };
    ws.getCell('K19').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
    ws.getCell('K19').border = border;

    ws.mergeCells('M19:O19');
    ws.getCell('M19').value = 'Rata2 pencapaian target';
    ws.getCell('M19').font = { name: 'Calibri', size: 9.5, bold: true };
    ws.getCell('M19').alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getCell('M19').border = border;
    ws.getCell('N19').border = border;
    ws.getCell('O19').border = border;

    ws.getCell('P19').value = fmtPctId(calcAvgPct(rows, 'tabungan'));
    ws.getCell('P19').font = { name: 'Calibri', size: 9.5, bold: true };
    ws.getCell('P19').alignment = { horizontal: 'right', vertical: 'middle' };
    ws.getCell('P19').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
    ws.getCell('P19').border = border;

    const buffer = await wb.xlsx.writeBuffer();
    const filename = `Kelolaan_${nama.replace(/\s+/g, '_')}_${tahun}.xlsx`;

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error: any) {
    console.error('Error exporting kelolaan:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal mengekspor Excel kelolaan.' },
      { status: 500 }
    );
  }
}
