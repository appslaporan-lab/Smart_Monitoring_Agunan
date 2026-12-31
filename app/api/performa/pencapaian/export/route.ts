import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { getCurrentUser } from '@/lib/session';
import { computePencapaianData } from '@/lib/pencapaianKantorServer';
import {
  BULAN_NAMES,
  PENCAPAIAN_ALLOWED_ROLES,
  type NplMetric,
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
    const { perWilayah, perMo, grandTotal } = await computePencapaianData(tahun, bulan, sumber);
    const bulanNama = BULAN_NAMES[bulan - 1] || String(bulan);

    const wb = new ExcelJS.Workbook();

    // =========================================================================
    // SHEET 1: PENCAPAIAN & NPL PER KANTOR KAS, PER KANTOR & GRAND TOTAL
    // =========================================================================
    const ws = wb.addWorksheet('Pencapaian & NPL Kantor', {
      pageSetup: {
        paperSize: 5,
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
      },
    });

    ws.columns = [
      { key: 'kode', width: 7 },
      { key: 'nama', width: 22 },
      { key: 'kt', width: 16 },
      { key: 'kc', width: 16 },
      { key: 'ks', width: 16 },
      { key: 'kp', width: 9 },
      { key: 'knoa', width: 8 },
      { key: 'nplos', width: 16 },
      { key: 'nplnoa', width: 8 },
      { key: 'nplpct', width: 9 },
      { key: 'tt', width: 16 },
      { key: 'tc', width: 16 },
      { key: 'ts', width: 16 },
      { key: 'tp', width: 9 },
      { key: 'tnoa', width: 8 },
      { key: 'dt', width: 16 },
      { key: 'dc', width: 16 },
      { key: 'ds', width: 16 },
      { key: 'dp', width: 9 },
      { key: 'dnoa', width: 8 },
    ];

    ws.mergeCells('A1:T1');
    const titleCell = ws.getCell('A1');
    titleCell.value =
      'LAPORAN PENCAPAIAN KREDIT, TABUNGAN, DEPOSITO & NPL — PT BPR BANK TULUNGAGUNG (PERSERODA)';
    titleCell.font = { bold: true, size: 13, color: { argb: 'FF0F172A' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).height = 24;

    ws.mergeCells('A2:T2');
    const subCell = ws.getCell('A2');
    subCell.value = `Periode: ${bulanNama} ${tahun} | Sumber Data: ${
      sumber === 'kelolaan_mo'
        ? 'Rekap Otomatis Kelolaan MO'
        : 'Input Resmi Kantor Kas (+ Fallback Kelolaan MO)'
    }`;
    subCell.font = { italic: true, size: 10, color: { argb: 'FF475569' } };
    subCell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(2).height = 18;
    ws.addRow([]);

    const r4 = ws.getRow(4);
    r4.values = [
      'KODE',
      'KANTOR KAS / WILAYAH',
      'KREDIT',
      '',
      '',
      '',
      '',
      'NPL KREDIT',
      '',
      '',
      'TABUNGAN',
      '',
      '',
      '',
      '',
      'DEPOSITO',
      '',
      '',
      '',
      '',
    ];
    ws.mergeCells('A4:A5');
    ws.mergeCells('B4:B5');
    ws.mergeCells('C4:G4');
    ws.mergeCells('H4:J4');
    ws.mergeCells('K4:O4');
    ws.mergeCells('P4:T4');

    const r5 = ws.getRow(5);
    r5.values = [
      '',
      '',
      'Target',
      'Capaian (OS)',
      'Selisih',
      '%',
      'Rek',
      'OS NPL',
      'Rek NPL',
      '% NPL',
      'Target',
      'Capaian',
      'Selisih',
      '%',
      'Rek',
      'Target',
      'Capaian',
      'Selisih',
      '%',
      'Rek',
    ];

    const colHeaderBg = (col: number) => {
      if (col <= 2) return 'FF1E293B';
      if (col <= 7) return 'FF1D4ED8';
      if (col <= 10) return 'FFDC2626';
      if (col <= 15) return 'FF047857';
      return 'FFB45309';
    };

    [r4, r5].forEach((row) => {
      row.height = 22;
      row.eachCell((cell, colNumber) => {
        cell.font = { bold: true, size: 9.5, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colHeaderBg(colNumber) } };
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
      npl: NplMetric,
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
        k.noa,
        npl.osNpl,
        npl.noaNpl,
        npl.nplPct / 100,
        t.target,
        t.capaian,
        t.selisih,
        t.pct / 100,
        t.noa,
        d.target,
        d.capaian,
        d.selisih,
        d.pct / 100,
        d.noa,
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
        const isSelisihCol = colNumber === 5 || colNumber === 13 || colNumber === 18;
        const isPctCol = colNumber === 6 || colNumber === 10 || colNumber === 14 || colNumber === 19;
        const isNoaCol = colNumber === 7 || colNumber === 9 || colNumber === 15 || colNumber === 20;

        let fontColor = styleType === 'grandtotal' ? 'FFFFFFFF' : 'FF0F172A';
        if (isSelisihCol && styleType !== 'grandtotal') {
          fontColor = (Number(cell.value) || 0) >= 0 ? 'FF047857' : 'FFDC2626';
        }
        if (colNumber === 10 && styleType !== 'grandtotal' && (Number(cell.value) || 0) > 0.05) {
          fontColor = 'FFDC2626';
        }

        cell.font = { bold: isBold, size: 9.5, color: { argb: fontColor } };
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
        } else if (isNoaCol) {
          cell.numFmt = '#,##0';
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        } else {
          cell.numFmt = '#,##0';
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        }
      });
    };

    for (const w of perWilayah) {
      for (const kk of w.kantorKasList) {
        appendMetricRow(kk.kode, kk.nama, kk.kredit, kk.npl, kk.tabungan, kk.deposito, 'normal');
      }
      appendMetricRow(
        '',
        `SUBTOTAL ${w.label.toUpperCase()}`,
        w.kredit,
        w.npl,
        w.tabungan,
        w.deposito,
        'subtotal'
      );
    }

    appendMetricRow(
      '',
      'GRAND TOTAL KESELURUHAN',
      grandTotal.kredit,
      grandTotal.npl,
      grandTotal.tabungan,
      grandTotal.deposito,
      'grandtotal'
    );

    // =========================================================================
    // SHEET 2: NPL & PRODUKTIVITAS PER MO
    // =========================================================================
    const wsMo = wb.addWorksheet('NPL & Produktivitas MO', {
      pageSetup: {
        paperSize: 5,
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
      },
    });

    wsMo.columns = [
      { width: 5 },
      { width: 24 },
      { width: 18 },
      { width: 12 },
      { width: 16 },
      { width: 16 },
      { width: 9 },
      { width: 15 },
      { width: 16 },
      { width: 9 },
      { width: 10 },
      { width: 15 },
      { width: 12 },
      { width: 36 },
    ];

    wsMo.mergeCells('A1:N1');
    wsMo.getCell('A1').value = `MONITORING NPL, OS & PRODUKTIVITAS PER MO — ${bulanNama.toUpperCase()} ${tahun}`;
    wsMo.getCell('A1').font = { bold: true, size: 12, color: { argb: 'FF0F172A' } };
    wsMo.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
    wsMo.getRow(1).height = 24;

    wsMo.addRow([]);
    const moHeader = wsMo.addRow([
      'NO',
      'NAMA MO',
      'KANTOR KAS',
      'WILAYAH',
      'TARGET KREDIT',
      'OS KREDIT',
      'REK KREDIT',
      'DELTA OS (MoM)',
      'OS NPL',
      'REK NPL',
      '% NPL',
      'DELTA NPL (MoM)',
      'AKTIVITAS',
      'STATUS / PERINGATAN',
    ]);
    moHeader.height = 22;
    moHeader.eachCell((c) => {
      c.font = { bold: true, size: 9.5, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
      c.alignment = { horizontal: 'center', vertical: 'middle' };
      c.border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
    });

    perMo.forEach((mo, idx) => {
      const warnText =
        mo.warnings.length === 0
          ? 'AMAN / PRODUKTIF'
          : mo.warnings.map((w) => w.type.replace(/_/g, ' ')).join(', ');
      const row = wsMo.addRow([
        idx + 1,
        mo.nama,
        mo.kantorKasNama,
        mo.wilayahLabel,
        mo.kredit.target,
        mo.kredit.capaian,
        mo.kredit.noa,
        mo.npl.deltaOsKredit,
        mo.npl.osNpl,
        mo.npl.noaNpl,
        mo.npl.nplPct / 100,
        mo.npl.deltaOsNpl,
        mo.totalAktivitas,
        warnText,
      ]);
      row.height = 19;
      row.eachCell((c, col) => {
        c.font = {
          size: 9.5,
          bold: col === 14 && mo.warnings.length > 0,
          color: { argb: col === 14 && mo.warnings.length > 0 ? 'FFDC2626' : 'FF0F172A' },
        };
        c.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        };
        if ([5, 6, 8, 9, 12].includes(col)) {
          c.numFmt = '#,##0';
          c.alignment = { horizontal: 'right', vertical: 'middle' };
        } else if (col === 11) {
          c.numFmt = '0.00%';
          c.alignment = { horizontal: 'right', vertical: 'middle' };
        } else if ([1, 7, 10, 13].includes(col)) {
          c.alignment = { horizontal: 'center', vertical: 'middle' };
        }
      });
    });

    const buffer = await wb.xlsx.writeBuffer();
    const filename = `Pencapaian_KTD_NPL_${bulanNama}_${tahun}.xlsx`;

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
