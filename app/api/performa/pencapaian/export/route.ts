import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { getCurrentUser } from '@/lib/session';
import { computePencapaianData } from '@/lib/pencapaianKantorServer';
import {
  BULAN_NAMES,
  PENCAPAIAN_ALLOWED_ROLES,
  type ProdukMetric,
} from '@/lib/pencapaianKantorConfig';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const role = user.role.toUpperCase();
  if (!PENCAPAIAN_ALLOWED_ROLES.includes(role)) {
    return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const now = new Date();
  const tahun = Number(searchParams.get('tahun')) || now.getFullYear();
  const bulan = Math.min(12, Math.max(1, Number(searchParams.get('bulan')) || now.getMonth() + 1));
  const sumber: 'gabungan' | 'kelolaan_mo' =
    searchParams.get('sumber') === 'kelolaan_mo' ? 'kelolaan_mo' : 'gabungan';

  try {
    const { perWilayah, grandTotal } = await computePencapaianData(tahun, bulan, sumber);
    const bulanNama = BULAN_NAMES[bulan - 1] || String(bulan);

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Pencapaian KTD', {
      pageSetup: {
        paperSize: 5, // Legal / F4 approx
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
      },
    });

    ws.columns = [
      { key: 'kode', width: 8 },
      { key: 'nama', width: 24 },
      { key: 'kt', width: 17 },
      { key: 'kc', width: 17 },
      { key: 'ks', width: 17 },
      { key: 'kp', width: 10 },
      { key: 'tt', width: 17 },
      { key: 'tc', width: 17 },
      { key: 'ts', width: 17 },
      { key: 'tp', width: 10 },
      { key: 'dt', width: 17 },
      { key: 'dc', width: 17 },
      { key: 'ds', width: 17 },
      { key: 'dp', width: 10 },
    ];

    ws.mergeCells('A1:N1');
    const titleCell = ws.getCell('A1');
    titleCell.value = 'LAPORAN PENCAPAIAN KREDIT, TABUNGAN & DEPOSITO — PT BPR BANK TULUNGAGUNG (PERSERODA)';
    titleCell.font = { bold: true, size: 13, color: { argb: 'FF0F172A' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).height = 24;

    ws.mergeCells('A2:N2');
    const subCell = ws.getCell('A2');
    subCell.value = `Periode: ${bulanNama} ${tahun} | Sumber Data: ${
      sumber === 'kelolaan_mo' ? 'Rekap Otomatis Kelolaan MO' : 'Input Resmi Kantor Kas (+ Fallback Kelolaan MO)'
    }`;
    subCell.font = { italic: true, size: 10, color: { argb: 'FF475569' } };
    subCell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(2).height = 18;

    ws.addRow([]);

    // Header Row 4 (Group)
    const r4 = ws.getRow(4);
    r4.values = [
      'KODE',
      'KANTOR KAS / WILAYAH',
      'KREDIT',
      '',
      '',
      '',
      'TABUNGAN',
      '',
      '',
      '',
      'DEPOSITO',
      '',
      '',
      '',
    ];
    ws.mergeCells('A4:A5');
    ws.mergeCells('B4:B5');
    ws.mergeCells('C4:F4');
    ws.mergeCells('G4:J4');
    ws.mergeCells('K4:N4');

    const r5 = ws.getRow(5);
    r5.values = [
      '',
      '',
      'Target',
      'Capaian',
      'Selisih',
      '%',
      'Target',
      'Capaian',
      'Selisih',
      '%',
      'Target',
      'Capaian',
      'Selisih',
      '%',
    ];

    const headerColors: Record<number, string> = {
      1: 'FF1E293B',
      2: 'FF1E293B',
      3: 'FF1D4ED8',
      4: 'FF1D4ED8',
      5: 'FF1D4ED8',
      6: 'FF1D4ED8',
      7: 'FF047857',
      8: 'FF047857',
      9: 'FF047857',
      10: 'FF047857',
      11: 'FFB45309',
      12: 'FFB45309',
      13: 'FFB45309',
      14: 'FFB45309',
    };

    [r4, r5].forEach((row) => {
      row.height = 22;
      row.eachCell((cell, colNumber) => {
        cell.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: headerColors[colNumber] || 'FF1E293B' },
        };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        };
      });
    });

    const appendMetricRow = (
      kode: string,
      nama: string,
      k: ProdukMetric,
      t: ProdukMetric,
      d: ProdukMetric,
      styleType: 'normal' | 'subtotal' | 'grandtotal'
    ) => {
      const row = ws.addRow([
        kode,
        nama,
        k.target,
        k.capaian,
        k.selisih,
        k.pct / 100,
        t.target,
        t.capaian,
        t.selisih,
        t.pct / 100,
        d.target,
        d.capaian,
        d.selisih,
        d.pct / 100,
      ]);
      row.height = styleType === 'normal' ? 19 : 22;

      const bgArgb =
        styleType === 'grandtotal'
          ? 'FF0284C7'
          : styleType === 'subtotal'
          ? 'FFD1FAE5'
          : 'FFFFFFFF';

      row.eachCell((cell, colNumber) => {
        const isBold = styleType !== 'normal';
        const isSelisihCol = colNumber === 5 || colNumber === 9 || colNumber === 13;
        const isPctCol = colNumber === 6 || colNumber === 10 || colNumber === 14;
        const isNumCol = colNumber >= 3 && !isPctCol;

        let fontColor = styleType === 'grandtotal' ? 'FFFFFFFF' : 'FF0F172A';
        if (isSelisihCol && styleType !== 'grandtotal') {
          const val = Number(cell.value) || 0;
          fontColor = val >= 0 ? 'FF047857' : 'FFDC2626';
        }

        cell.font = { bold: isBold, size: 10, color: { argb: fontColor } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        };

        if (colNumber === 1) {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        } else if (colNumber === 2) {
          cell.alignment = { horizontal: 'left', vertical: 'middle' };
        } else if (isPctCol) {
          cell.numFmt = '0.00%';
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else if (isNumCol) {
          cell.numFmt = '#,##0';
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        }
      });
    };

    for (const w of perWilayah) {
      for (const kk of w.kantorKasList) {
        appendMetricRow(kk.kode, kk.nama, kk.kredit, kk.tabungan, kk.deposito, 'normal');
      }
      appendMetricRow(
        '',
        `SUBTOTAL ${w.label.toUpperCase()}`,
        w.kredit,
        w.tabungan,
        w.deposito,
        'subtotal'
      );
    }

    appendMetricRow(
      '',
      'GRAND TOTAL KESELURUHAN',
      grandTotal.kredit,
      grandTotal.tabungan,
      grandTotal.deposito,
      'grandtotal'
    );

    const buffer = await wb.xlsx.writeBuffer();
    const filename = `Pencapaian_KTD_${bulanNama}_${tahun}.xlsx`;

    return new NextResponse(buffer as ArrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error: any) {
    console.error('Error exporting pencapaian excel:', error);
    return NextResponse.json(
      { error: error.message || 'Gagal mengekspor laporan Excel.' },
      { status: 500 }
    );
  }
}
