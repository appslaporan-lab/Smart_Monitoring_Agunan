import jsPDF from 'jspdf';
import type { PairedRow } from './kartuAngsuran';

type ExportPdfParams = {
  nasabah: any;
  jenis: 'ASLI' | 'SUBRO';
  printedBy: string;
  pairedRows: PairedRow[];
  totals: {
    jadwalPokok: number;
    jadwalBunga: number;
    jadwalJumlah: number;
    bayarPokok: number;
    bayarBunga: number;
    bayarJumlah: number;
    bayarDenda: number;
    tunggakanPokok: number;
    tunggakanBunga: number;
    totalTunggakan: number;
  };
};

const fmtNum = (val: number) => Math.round(Number(val) || 0).toLocaleString('en-US');

const fmtDateShort = (val: string | Date | null | undefined) => {
  if (!val) return '';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}-${mm}-${yy}`;
};

const fmtDateFull = (val: string | Date | null | undefined) => {
  if (!val) return '';
  const d = new Date(val);
  if (isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

const loadLogoDataUrl = (): Promise<string | null> => {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || 120;
          canvas.height = img.naturalHeight || 120;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(null);
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = '/logo-bpr-resmi.png';
    } catch {
      resolve(null);
    }
  });
};

export async function downloadKartuAngsuranPdf(params: ExportPdfParams) {
  const { nasabah, jenis, printedBy, pairedRows, totals } = params;
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const logoDataUrl = await loadLogoDataUrl();

  const marginX = 10;
  const colWidths = [7, 17, 22, 19, 22, 23, 23, 7, 18, 23, 20, 23, 17, 25, 11];
  const totalWidth = colWidths.reduce((a, b) => a + b, 0); // 277mm

  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const mi = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const timestampStr = `${dd}-${mm}-${yyyy} ${hh}:${mi}:${ss}`;

  const nominalPlafondCard =
    jenis === 'ASLI'
      ? Number(nasabah.plafon) || Number(nasabah.kewajibanAsli) || 0
      : Number(nasabah.kewajibanSubro) || Number(nasabah.nilaiKlaimSubrogasi) || 0;

  const drawPageHeader = (pageNum: number) => {
    let y = 10;

    // Company logo & address
    if (logoDataUrl) {
      pdf.addImage(logoDataUrl, 'PNG', marginX, y - 2, 14, 14);
    }
    const textX = logoDataUrl ? marginX + 18 : marginX;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.text('PT BPR BANK TULUNGAGUNG (PERSERODA)', textX, y + 2);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.text('JL. Pahlawan No. 17', textX, y + 6);
    pdf.text('TULUNGAGUNG', textX, y + 10);

    // Top-right Page & Print timestamp
    pdf.setFontSize(7.5);
    pdf.text(`Page : ${pageNum}`, marginX + totalWidth, y + 2, { align: 'right' });
    pdf.text(`${timestampStr} ${printedBy.toUpperCase()}`, marginX + totalWidth, y + 6, { align: 'right' });

    // Centered Underlined Title
    y += 14;
    const titleText =
      jenis === 'ASLI' ? 'Check List Angsuran (Angsuran Asli)' : 'Check List Angsuran (Angsuran Subrogasi)';
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.text(titleText, marginX + totalWidth / 2, y, { align: 'center' });
    const titleW = pdf.getTextWidth(titleText);
    pdf.setLineWidth(0.35);
    pdf.line(marginX + totalWidth / 2 - titleW / 2, y + 1, marginX + totalWidth / 2 + titleW / 2, y + 1);

    // 2-column Metadata Block
    y += 6;
    const leftPairs: [string, string][] = [
      ['No. Rekening', nasabah.norek || '-'],
      ['Nama Debitur', nasabah.namaNasabah || '-'],
      ['Alamat', (nasabah.alamat || '-').slice(0, 62)],
      ['No. SPK', nasabah.noSpk || nasabah.noSertifikatPenjaminan || '-'],
      ['Tgl Realisasi', fmtDateFull(nasabah.tglRealisasi) || '-'],
      ['Bidang Usaha', nasabah.bidangUsaha || '-'],
      ['Gol. Kredit', nasabah.golKredit || '-'],
      ['Kode Register', nasabah.kodeRegister || '-'],
      ['AO', nasabah.namaAO || '-'],
    ];

    const rightPairs: [string, string][] = [
      [jenis === 'ASLI' ? 'Plafond' : 'Kewajiban Subro', fmtNum(nominalPlafondCard)],
      ['Angs. Per Bulan', nasabah.angsPerBulan ? fmtNum(nasabah.angsPerBulan) : '-'],
      ['Lama Angs.', nasabah.lamaAngsuran ? `${nasabah.lamaAngsuran} Bulan` : '-'],
      ['Jatuh Tempo', fmtDateFull(nasabah.tglJatuhTempo) || '-'],
      ['Suku Bunga', jenis === 'ASLI' && nasabah.sukuBunga ? `${nasabah.sukuBunga} % per Thn` : jenis === 'SUBRO' ? '0 % (Subro)' : '-'],
      ['Jenis Agunan', nasabah.jenisAgunan || '-'],
      ['Instansi / Penjamin', nasabah.instansi || nasabah.perusahaanPenjamin || '-'],
      ['Bendahara', nasabah.bendahara || '-'],
      ['Kolektibilitas', nasabah.kolektibilitas || '-'],
    ];

    pdf.setFontSize(7.5);
    const rightColLabelX = marginX + 178;
    const rightColValX = marginX + 215;

    for (let i = 0; i < leftPairs.length; i++) {
      const rowY = y + i * 3.8;
      pdf.setFont('helvetica', 'bold');
      pdf.text(leftPairs[i][0], marginX, rowY);
      pdf.text(`: ${leftPairs[i][1]}`, marginX + 35, rowY);

      pdf.text(rightPairs[i][0], rightColLabelX, rowY);
      pdf.text(`: ${rightPairs[i][1]}`, rightColValX, rowY);
    }

    y += leftPairs.length * 3.8 + 2;

    // Draw 2-Row Table Header
    const h1 = 5;
    const h2 = 5;
    pdf.setDrawColor(0);
    pdf.setLineWidth(0.25);

    // Column cumulative X positions
    const xs: number[] = [marginX];
    for (const w of colWidths) {
      xs.push(xs[xs.length - 1] + w);
    }

    // Group headers row 1
    // Col 0 (Ke) spans 2 rows
    pdf.rect(xs[0], y, colWidths[0], h1 + h2);
    pdf.text('Ke', xs[0] + colWidths[0] / 2, y + 6, { align: 'center' });

    // Col 1 (JTHTMP) spans 2 rows
    pdf.rect(xs[1], y, colWidths[1], h1 + h2);
    pdf.text('JTHTMP', xs[1] + colWidths[1] / 2, y + 6, { align: 'center' });

    // Col 2..4 (Jadwal Angsuran)
    pdf.rect(xs[2], y, colWidths[2] + colWidths[3] + colWidths[4], h1);
    pdf.text('Jadwal Angsuran', xs[2] + (colWidths[2] + colWidths[3] + colWidths[4]) / 2, y + 3.5, { align: 'center' });

    // Col 5 (Baki Debet) spans 2 rows
    pdf.rect(xs[5], y, colWidths[5], h1 + h2);
    pdf.text('Baki Debet', xs[5] + colWidths[5] / 2, y + 6, { align: 'center' });

    // Col 6 (TotalBunga / Total Bunga)
    pdf.rect(xs[6], y, colWidths[6], h1);
    pdf.text('TotalBunga', xs[6] + colWidths[6] / 2, y + 3.5, { align: 'center' });
    pdf.rect(xs[6], y + h1, colWidths[6], h2);
    pdf.text('Total Bunga', xs[6] + colWidths[6] / 2, y + h1 + 3.5, { align: 'center' });

    // Col 7 (Ke) spans 2 rows
    pdf.rect(xs[7], y, colWidths[7], h1 + h2);
    pdf.text('Ke', xs[7] + colWidths[7] / 2, y + 6, { align: 'center' });

    // Col 8 (Tgl Bayar) spans 2 rows
    pdf.rect(xs[8], y, colWidths[8], h1 + h2);
    pdf.text('Tgl Bayar', xs[8] + colWidths[8] / 2, y + 6, { align: 'center' });

    // Col 9..12 (Pembayaran Angsuran)
    pdf.rect(xs[9], y, colWidths[9] + colWidths[10] + colWidths[11] + colWidths[12], h1);
    pdf.text(
      'Pembayaran Angsuran',
      xs[9] + (colWidths[9] + colWidths[10] + colWidths[11] + colWidths[12]) / 2,
      y + 3.5,
      { align: 'center' }
    );

    // Col 13 (Baki Debet) spans 2 rows
    pdf.rect(xs[13], y, colWidths[13], h1 + h2);
    pdf.text('Baki Debet', xs[13] + colWidths[13] / 2, y + 6, { align: 'center' });

    // Col 14 (Kas) spans 2 rows
    pdf.rect(xs[14], y, colWidths[14], h1 + h2);
    pdf.text('Kas', xs[14] + colWidths[14] / 2, y + 6, { align: 'center' });

    // Sub-headers row 2
    const subHeaders: [number, string][] = [
      [2, 'Pokok'],
      [3, 'Bunga'],
      [4, 'Jumlah'],
      [9, 'Pokok'],
      [10, 'Bunga'],
      [11, 'Jumlah'],
      [12, 'Denda'],
    ];
    for (const [ci, label] of subHeaders) {
      pdf.rect(xs[ci], y + h1, colWidths[ci], h2);
      pdf.text(label, xs[ci] + colWidths[ci] / 2, y + h1 + 3.5, { align: 'center' });
    }

    return { startY: y + h1 + h2, xs };
  };

  let pageNum = 1;
  let { startY: curY, xs } = drawPageHeader(pageNum);
  const rowH = 5.2;
  const maxY = 186;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.2);

  for (let i = 0; i < pairedRows.length; i++) {
    if (curY + rowH > maxY) {
      pdf.addPage();
      pageNum += 1;
      const nextHeader = drawPageHeader(pageNum);
      curY = nextHeader.startY;
      xs = nextHeader.xs;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(7.2);
    }

    const { jadwal, bayar } = pairedRows[i];

    // Draw all 15 cell borders
    for (let c = 0; c < colWidths.length; c++) {
      pdf.rect(xs[c], curY, colWidths[c], rowH);
    }

    const textY = curY + 3.6;

    if (jadwal) {
      pdf.text(String(jadwal.ke), xs[0] + colWidths[0] - 1.2, textY, { align: 'right' });
      if (jadwal.jthtmp) {
        pdf.text(fmtDateShort(jadwal.jthtmp), xs[1] + colWidths[1] / 2, textY, { align: 'center' });
      }
      pdf.text(fmtNum(jadwal.pokok), xs[2] + colWidths[2] - 1.2, textY, { align: 'right' });
      pdf.text(fmtNum(jadwal.bunga), xs[3] + colWidths[3] - 1.2, textY, { align: 'right' });
      pdf.text(fmtNum(jadwal.jumlah), xs[4] + colWidths[4] - 1.2, textY, { align: 'right' });
      pdf.text(fmtNum(jadwal.bakiDebet), xs[5] + colWidths[5] - 1.2, textY, { align: 'right' });
      pdf.text(fmtNum(jadwal.totalBunga), xs[6] + colWidths[6] - 1.2, textY, { align: 'right' });
    }

    if (bayar) {
      pdf.text(String(bayar.ke), xs[7] + colWidths[7] - 1.2, textY, { align: 'right' });
      pdf.text(fmtDateFull(bayar.tglBayar), xs[8] + colWidths[8] / 2, textY, { align: 'center' });
      pdf.text(fmtNum(bayar.pokok), xs[9] + colWidths[9] - 1.2, textY, { align: 'right' });
      pdf.text(fmtNum(bayar.bunga), xs[10] + colWidths[10] - 1.2, textY, { align: 'right' });
      pdf.text(fmtNum(bayar.jumlah), xs[11] + colWidths[11] - 1.2, textY, { align: 'right' });
      pdf.text(fmtNum(bayar.denda), xs[12] + colWidths[12] - 1.2, textY, { align: 'right' });
      pdf.text(fmtNum(bayar.bakiDebet), xs[13] + colWidths[13] - 1.2, textY, { align: 'right' });
      pdf.text(bayar.kas || 'K', xs[14] + colWidths[14] / 2, textY, { align: 'center' });
    }

    curY += rowH;
  }

  // Ensure space for Total + Footer
  if (curY + rowH + 22 > 198) {
    pdf.addPage();
    pageNum += 1;
    const nextHeader = drawPageHeader(pageNum);
    curY = nextHeader.startY;
    xs = nextHeader.xs;
  }

  // Draw TOTAL Row
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.4);

  // Left Total label spanning col 0 + 1
  pdf.rect(xs[0], curY, colWidths[0] + colWidths[1], rowH);
  pdf.text('Total', xs[0] + (colWidths[0] + colWidths[1]) / 2, curY + 3.6, { align: 'center' });

  for (let c = 2; c <= 6; c++) {
    pdf.rect(xs[c], curY, colWidths[c], rowH);
  }
  pdf.text(fmtNum(totals.jadwalPokok), xs[2] + colWidths[2] - 1.2, curY + 3.6, { align: 'right' });
  pdf.text(fmtNum(totals.jadwalBunga), xs[3] + colWidths[3] - 1.2, curY + 3.6, { align: 'right' });
  pdf.text(fmtNum(totals.jadwalJumlah), xs[4] + colWidths[4] - 1.2, curY + 3.6, { align: 'right' });

  // Right Total label spanning col 7 + 8
  pdf.rect(xs[7], curY, colWidths[7] + colWidths[8], rowH);
  pdf.text('Total', xs[7] + (colWidths[7] + colWidths[8]) / 2, curY + 3.6, { align: 'center' });

  for (let c = 9; c <= 14; c++) {
    pdf.rect(xs[c], curY, colWidths[c], rowH);
  }
  pdf.text(fmtNum(totals.bayarPokok), xs[9] + colWidths[9] - 1.2, curY + 3.6, { align: 'right' });
  pdf.text(fmtNum(totals.bayarBunga), xs[10] + colWidths[10] - 1.2, curY + 3.6, { align: 'right' });
  pdf.text(fmtNum(totals.bayarJumlah), xs[11] + colWidths[11] - 1.2, curY + 3.6, { align: 'right' });
  pdf.text(fmtNum(totals.bayarDenda), xs[12] + colWidths[12] - 1.2, curY + 3.6, { align: 'right' });

  curY += rowH + 5;

  // Bottom Summary (Tunggakan Pokok / Bunga / Total Tunggakan)
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.text(`Tunggakan Pokok: Rp. ${fmtNum(totals.tunggakanPokok)}`, marginX, curY);
  pdf.text(`Tunggakan Bunga: Rp. ${fmtNum(totals.tunggakanBunga)}`, marginX, curY + 4.5);
  pdf.setFont('helvetica', 'bold');
  pdf.text(`Total Tunggakan: Rp. ${fmtNum(totals.totalTunggakan)}`, marginX, curY + 9);

  // Bottom-Right Date Stamp
  pdf.setFontSize(9);
  pdf.text(`TULUNGAGUNG , ${dd}-${mm}-${yyyy}`, marginX + totalWidth - 15, curY + 11, { align: 'right' });

  const safeNorek = String(nasabah.norek || 'nasabah').replace(/[^a-zA-Z0-9_-]/g, '');
  pdf.save(`Kartu_Angsuran_${jenis}_${safeNorek}.pdf`);
}
