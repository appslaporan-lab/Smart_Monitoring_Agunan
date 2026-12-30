import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import { BULAN_NAMES, KATEGORI_ROLE_META, type KategoriRoleKey } from '@/lib/kpiChecklist';
import { GRADE_SCALE, KPI_BULANAN_TEMPLATES, hitungGradeKpi } from '@/lib/kpiBulananConfig';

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

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const kategoriRole = (searchParams.get('kategoriRole') || 'CS') as KategoriRoleKey;
  const tahun = Number(searchParams.get('tahun')) || new Date().getFullYear();
  const bulan = Number(searchParams.get('bulan')) || new Date().getMonth() + 1;

  const isSupervisor = SUPERVISOR_ROLES.includes(user.role.toUpperCase());
  const requestedUserId = Number(searchParams.get('userId')) || user.id;
  const targetUserId = isSupervisor ? requestedUserId : user.id;

  try {
    const [targetUser, record] = await Promise.all([
      prisma.user.findUnique({
        where: { id: targetUserId },
        select: { nama: true, role: true },
      }),
      prisma.kpiBulananPenilaian.findUnique({
        where: {
          userId_kategoriRole_tahun_bulan: {
            userId: targetUserId,
            kategoriRole,
            tahun,
            bulan,
          },
        },
      }),
    ]);

    const template = KPI_BULANAN_TEMPLATES[kategoriRole] || KPI_BULANAN_TEMPLATES.CS;
    const katMeta = KATEGORI_ROLE_META[kategoriRole] || { key: kategoriRole, label: kategoriRole, titleSuffix: kategoriRole };

    const pekMap: Record<string, number> = record ? JSON.parse(record.pekerjaan || '{}') : {};
    const kesMap: Record<string, number> = record ? JSON.parse(record.kesalahan || '{}') : {};
    const ataMap: Record<string, number> = record ? JSON.parse(record.atasan || '{}') : {};

    const totalPekerjaan = template.indikatorPekerjaan.reduce(
      (sum, item) => sum + (Number(pekMap[String(item.no)]) || 0),
      0
    );
    const totalKesalahan = template.indikatorKesalahan.reduce(
      (sum, item) => sum + (Number(kesMap[String(item.no)]) || 0),
      0
    );
    const totalAtasan = template.penilaianAtasan.reduce(
      (sum, item) => sum + (Number(ataMap[String(item.no)]) || 0),
      0
    );
    const skorAkhir = totalPekerjaan - totalKesalahan + totalAtasan;
    const gradeInfo = hitungGradeKpi(skorAkhir);
    const pct = Math.max(0, Math.min(100, Math.round((skorAkhir / 150) * 100)));

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'BPR Bank TLA - KPI Bulanan';
    const ws = workbook.addWorksheet('KPI BULANAN', {
      pageSetup: {
        paperSize: 14 as any, // F4 / Folio
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 1,
        horizontalCentered: true,
        margins: { left: 0.35, right: 0.35, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 },
      },
    });

    ws.columns = [
      { width: 6 },  // A: NO
      { width: 46 }, // B: INDIKATOR
      { width: 12 }, // C: NILAI
      { width: 22 }, // D: KETERANGAN / GRADE
      { width: 4 },  // E: spacer
      { width: 32 }, // F: Rubrik Pekerjaan
      { width: 10 }, // G: Nilai
    ];

    const thinBorder: Partial<ExcelJS.Borders> = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };

    // Header Identitas (sesuai sheet KPI BULANAN Excel referensi)
    const namaKaryawan = (targetUser?.nama || user.nama).toUpperCase();
    ws.mergeCells('A1:D1');
    ws.getCell('A1').value = `NAMA : ${namaKaryawan}`;
    ws.getCell('A1').font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };

    ws.mergeCells('A2:D2');
    ws.getCell('A2').value = `JABATAN : ${katMeta.titleSuffix}`;
    ws.getCell('A2').font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E40AF' } };

    ws.mergeCells('A3:D3');
    ws.getCell('A3').value = `DIVISI : ${template.divisi}   |   PERIODE : ${BULAN_NAMES[bulan - 1].toUpperCase()} ${tahun}`;
    ws.getCell('A3').font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF334155' } };

    let r = 5;

    const writeSection = (
      title: string,
      headerBg: string,
      items: typeof template.indikatorPekerjaan,
      valMap: Record<string, number>,
      totalVal: number,
      totalLabel: string
    ) => {
      const hRow = ws.getRow(r);
      hRow.height = 22;
      ['NO', title, 'NILAI', 'KETERANGAN CAPAIAN'].forEach((h, i) => {
        const c = hRow.getCell(i + 1);
        c.value = h;
        c.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: headerBg } };
        c.alignment = { horizontal: i === 1 ? 'left' : 'center', vertical: 'middle' };
        c.border = thinBorder;
      });
      r += 1;

      items.forEach((item) => {
        const val = Number(valMap[String(item.no)]) || 0;
        const matchedOpt = item.options.find((o) => o.nilai === val);
        const row = ws.getRow(r);
        row.height = 20;

        const c1 = row.getCell(1);
        c1.value = item.no;
        c1.alignment = { horizontal: 'center', vertical: 'middle' };
        c1.font = { name: 'Calibri', size: 9.5, bold: true };
        c1.border = thinBorder;

        const c2 = row.getCell(2);
        c2.value = item.nama;
        c2.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
        c2.font = { name: 'Calibri', size: 9.5 };
        c2.border = thinBorder;

        const c3 = row.getCell(3);
        c3.value = val;
        c3.alignment = { horizontal: 'center', vertical: 'middle' };
        c3.font = { name: 'Calibri', size: 9.5, bold: true };
        c3.border = thinBorder;

        const c4 = row.getCell(4);
        c4.value = matchedOpt ? matchedOpt.label : '-';
        c4.alignment = { horizontal: 'left', vertical: 'middle' };
        c4.font = { name: 'Calibri', size: 8.5, color: { argb: 'FF475569' } };
        c4.border = thinBorder;

        r += 1;
      });

      const tRow = ws.getRow(r);
      tRow.height = 22;
      tRow.getCell(1).border = thinBorder;
      const tLabel = tRow.getCell(2);
      tLabel.value = totalLabel;
      tLabel.font = { name: 'Calibri', size: 9.5, bold: true };
      tLabel.alignment = { horizontal: 'right', vertical: 'middle' };
      tLabel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      tLabel.border = thinBorder;

      const tValCell = tRow.getCell(3);
      tValCell.value = totalVal;
      tValCell.font = { name: 'Calibri', size: 10, bold: true };
      tValCell.alignment = { horizontal: 'center', vertical: 'middle' };
      tValCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      tValCell.border = thinBorder;

      tRow.getCell(4).border = thinBorder;
      tRow.getCell(4).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      r += 2;
    };

    writeSection('INDIKATOR PEKERJAAN', 'FFD9E2F3', template.indikatorPekerjaan, pekMap, totalPekerjaan, 'Total Indikator Pekerjaan');
    writeSection('INDIKATOR KESALAHAN (PENGURANG)', 'FFFEE2E2', template.indikatorKesalahan, kesMap, totalKesalahan, 'Total Indikator Kesalahan');
    writeSection('PENILAIAN LANGSUNG DARI ATASAN', 'FFDCFCE7', template.penilaianAtasan, ataMap, totalAtasan, 'Total Penilaian Atasan');

    // SKOR AKHIR ROW
    const sRow = ws.getRow(r);
    sRow.height = 26;
    sRow.getCell(1).border = thinBorder;
    const sLabel = sRow.getCell(2);
    sLabel.value = 'SKOR AKHIR (Pekerjaan - Kesalahan + Atasan)';
    sLabel.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
    sLabel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    sLabel.alignment = { horizontal: 'right', vertical: 'middle' };
    sLabel.border = thinBorder;

    const sVal = sRow.getCell(3);
    sVal.value = skorAkhir;
    sVal.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
    sVal.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } };
    sVal.alignment = { horizontal: 'center', vertical: 'middle' };
    sVal.border = thinBorder;

    const sGrade = sRow.getCell(4);
    sGrade.value = `${gradeInfo.label} (${pct}%)`;
    sGrade.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
    sGrade.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
    sGrade.alignment = { horizontal: 'center', vertical: 'middle' };
    sGrade.border = thinBorder;

    r += 2;
    // Grade Scale Reference
    GRADE_SCALE.forEach((g) => {
      const gRow = ws.getRow(r);
      gRow.height = 18;
      gRow.getCell(1).value = g.grade;
      gRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      gRow.getCell(1).font = { name: 'Calibri', size: 9, bold: true };
      gRow.getCell(1).border = thinBorder;

      gRow.getCell(2).value = g.min < 0 ? `≤ ${g.max}` : `${g.min} - ${g.max}`;
      gRow.getCell(2).alignment = { horizontal: 'center', vertical: 'middle' };
      gRow.getCell(2).font = { name: 'Calibri', size: 9 };
      gRow.getCell(2).border = thinBorder;

      gRow.getCell(3).value = g.persen;
      gRow.getCell(3).alignment = { horizontal: 'center', vertical: 'middle' };
      gRow.getCell(3).font = { name: 'Calibri', size: 9 };
      gRow.getCell(3).border = thinBorder;

      gRow.getCell(4).value = g.label;
      gRow.getCell(4).alignment = { horizontal: 'left', vertical: 'middle' };
      gRow.getCell(4).font = { name: 'Calibri', size: 9, bold: true };
      gRow.getCell(4).border = thinBorder;
      r += 1;
    });

    // Signature
    r += 2;
    ws.getCell(`B${r}`).value = template.penilaiJabatan;
    ws.getCell(`B${r}`).font = { name: 'Calibri', size: 9.5, bold: true };
    ws.getCell(`B${r + 4}`).value = record?.dinilaiOleh ? `(${record.dinilaiOleh})` : '(........................................)';
    ws.getCell(`B${r + 4}`).font = { name: 'Calibri', size: 9.5, bold: true };

    // Right side (Col F-G): Rubrik Penilaian Reference
    let rr = 5;
    ws.mergeCells(`F${rr}:G${rr}`);
    ws.getCell(`F${rr}`).value = 'RUBRIK / SKALA PENILAIAN';
    ws.getCell(`F${rr}`).font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getCell(`F${rr}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
    ws.getCell(`F${rr}`).alignment = { horizontal: 'center', vertical: 'middle' };
    rr += 1;

    template.indikatorPekerjaan.forEach((ind) => {
      ws.getCell(`F${rr}`).value = `${ind.no}. ${ind.nama}`;
      ws.getCell(`F${rr}`).font = { name: 'Calibri', size: 8.5, bold: true };
      ws.getCell(`F${rr}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E2F3' } };
      ws.getCell(`G${rr}`).value = 'Nilai';
      ws.getCell(`G${rr}`).font = { name: 'Calibri', size: 8.5, bold: true };
      ws.getCell(`G${rr}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E2F3' } };
      ws.getCell(`G${rr}`).alignment = { horizontal: 'center' };
      ws.getCell(`F${rr}`).border = thinBorder;
      ws.getCell(`G${rr}`).border = thinBorder;
      rr += 1;

      ind.options.forEach((opt) => {
        ws.getCell(`F${rr}`).value = opt.label;
        ws.getCell(`F${rr}`).font = { name: 'Calibri', size: 8.5 };
        ws.getCell(`G${rr}`).value = opt.nilai;
        ws.getCell(`G${rr}`).font = { name: 'Calibri', size: 8.5, bold: true };
        ws.getCell(`G${rr}`).alignment = { horizontal: 'center' };
        ws.getCell(`F${rr}`).border = thinBorder;
        ws.getCell(`G${rr}`).border = thinBorder;
        rr += 1;
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `KPI_Bulanan_${katMeta.key}_${BULAN_NAMES[bulan - 1]}_${tahun}.xlsx`;

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error: any) {
    console.error('Error exporting KPI Bulanan:', error);
    return NextResponse.json({ error: error.message || 'Gagal mengekspor KPI Bulanan.' }, { status: 500 });
  }
}
