export type PolaPokok = 'BULANAN_FLAT' | 'MUSIMAN_6' | 'MUSIMAN_12' | 'POKOK_ONLY';

export type JadwalRowData = {
  ke: number;
  jthtmp: string | null;
  pokok: number;
  bunga: number;
  jumlah: number;
  bakiDebet: number;
  totalBunga: number;
};

export type PaymentRowData = {
  id: number;
  nomorTransaksi: string;
  ke: number;
  tglBayar: string;
  pokok: number;
  bunga: number;
  jumlah: number;
  denda: number;
  bakiDebet: number;
  kas: string;
  keterangan?: string | null;
  fotoBuktiUrl?: string | null;
};

export type PairedRow = {
  jadwal: JadwalRowData | null;
  bayar: PaymentRowData | null;
};

export function generateDefaultJadwal(params: {
  nominalAwal: number;
  lamaAngsuran: number;
  sukuBungaTahunan: number;
  tglRealisasi?: string | Date | null;
  polaPokok?: PolaPokok;
}): JadwalRowData[] {
  const nominalAwal = Math.max(0, Math.round(Number(params.nominalAwal) || 0));
  const lama = Math.max(1, Math.min(240, Math.round(Number(params.lamaAngsuran) || 12)));
  const bungaPct = Math.max(0, Number(params.sukuBungaTahunan) || 0);
  const pola: PolaPokok = params.polaPokok || 'BULANAN_FLAT';

  const startDate = params.tglRealisasi ? new Date(params.tglRealisasi) : new Date();
  const validStart = isNaN(startDate.getTime()) ? new Date() : startDate;

  const monthlyFlatBunga =
    pola === 'POKOK_ONLY' ? 0 : Math.round((nominalAwal * (bungaPct / 100)) / 12);

  // Determine which months receive principal payments
  const principalMonths: number[] = [];
  if (pola === 'MUSIMAN_6') {
    for (let m = 6; m <= lama; m += 6) principalMonths.push(m);
    if (principalMonths.length === 0 || principalMonths[principalMonths.length - 1] !== lama) {
      principalMonths.push(lama);
    }
  } else if (pola === 'MUSIMAN_12') {
    for (let m = 12; m <= lama; m += 12) principalMonths.push(m);
    if (principalMonths.length === 0 || principalMonths[principalMonths.length - 1] !== lama) {
      principalMonths.push(lama);
    }
  } else {
    for (let m = 1; m <= lama; m++) principalMonths.push(m);
  }

  const principalStep = Math.round(nominalAwal / principalMonths.length);
  const tempRows: Omit<JadwalRowData, 'totalBunga'>[] = [];
  let remainingPokok = nominalAwal;

  for (let ke = 1; ke <= lama; ke++) {
    const dueDate = new Date(validStart);
    dueDate.setMonth(dueDate.getMonth() + ke);

    let pokok = 0;
    const idxP = principalMonths.indexOf(ke);
    if (idxP !== -1) {
      if (idxP === principalMonths.length - 1) {
        pokok = remainingPokok;
      } else {
        pokok = Math.min(remainingPokok, principalStep);
      }
    }
    remainingPokok = Math.max(0, remainingPokok - pokok);

    const bunga = monthlyFlatBunga;
    tempRows.push({
      ke,
      jthtmp: dueDate.toISOString().slice(0, 10),
      pokok,
      bunga,
      jumlah: pokok + bunga,
      bakiDebet: remainingPokok,
    });
  }

  const totalBungaAll = tempRows.reduce((acc, r) => acc + r.bunga, 0);
  let remainingBunga = totalBungaAll;

  const result: JadwalRowData[] = [
    {
      ke: 0,
      jthtmp: null,
      pokok: 0,
      bunga: 0,
      jumlah: 0,
      bakiDebet: nominalAwal,
      totalBunga: totalBungaAll,
    },
  ];

  for (const r of tempRows) {
    remainingBunga = Math.max(0, remainingBunga - r.bunga);
    result.push({
      ...r,
      totalBunga: remainingBunga,
    });
  }

  return result;
}

export function buildKartuAngsuranData(params: {
  nasabah: any;
  jenis: 'ASLI' | 'SUBRO';
  savedJadwals: any[];
  payments: any[];
}) {
  const { nasabah, jenis, savedJadwals, payments } = params;

  const nominalAwal =
    jenis === 'ASLI'
      ? Number(nasabah.plafon) || Number(nasabah.kewajibanAsli) || 0
      : Number(nasabah.kewajibanSubro) || Number(nasabah.nilaiKlaimSubrogasi) || 0;

  let jadwalRows: JadwalRowData[];
  if (savedJadwals && savedJadwals.length > 0) {
    jadwalRows = savedJadwals.map((j: any) => ({
      ke: Number(j.ke),
      jthtmp: j.jthtmp ? new Date(j.jthtmp).toISOString().slice(0, 10) : null,
      pokok: Number(j.pokok) || 0,
      bunga: Number(j.bunga) || 0,
      jumlah: Number(j.jumlah) || 0,
      bakiDebet: Number(j.bakiDebet) || 0,
      totalBunga: Number(j.totalBunga) || 0,
    }));
  } else {
    jadwalRows = generateDefaultJadwal({
      nominalAwal,
      lamaAngsuran: Number(nasabah.lamaAngsuran) || 12,
      sukuBungaTahunan: jenis === 'ASLI' ? Number(nasabah.sukuBunga) || 0 : 0,
      tglRealisasi: jenis === 'ASLI' ? nasabah.tglRealisasi : nasabah.tglKlaimSubrogasi || nasabah.tglRealisasi,
      polaPokok: jenis === 'SUBRO' ? 'POKOK_ONLY' : 'BULANAN_FLAT',
    });
  }

  const basePokokForPayments =
    jadwalRows.length > 0 && jadwalRows[0].bakiDebet > 0
      ? jadwalRows[0].bakiDebet
      : nominalAwal;

  const filteredPayments = (payments || [])
    .filter((p: any) => p.jenisAngsuran === jenis)
    .sort((a: any, b: any) => {
      const da = new Date(a.tanggalBayar).getTime();
      const db = new Date(b.tanggalBayar).getTime();
      if (da !== db) return da - db;
      return a.id - b.id;
    });

  let runningPokokPaid = 0;
  const paymentRows: PaymentRowData[] = filteredPayments.map((p: any, idx: number) => {
    const pokok = Number(p.pokok) || 0;
    const bunga = Number(p.bunga) || 0;
    const denda = Number(p.denda) || 0;
    const jumlah = Number(p.totalBayar) || pokok + bunga + denda;
    runningPokokPaid += pokok;
    const bakiDebet = Math.max(0, basePokokForPayments - runningPokokPaid);
    const kas =
      p.kasKode ||
      (p.metodeBayar === 'Transfer'
        ? 'T'
        : p.metodeBayar === 'Setoran Penjamin'
        ? 'R'
        : p.metodeBayar === 'Auto-Debet'
        ? 'A'
        : 'K');

    return {
      id: p.id,
      nomorTransaksi: p.nomorTransaksi,
      ke: p.angsuranKe || idx + 1,
      tglBayar: new Date(p.tanggalBayar).toISOString().slice(0, 10),
      pokok,
      bunga,
      jumlah,
      denda,
      bakiDebet,
      kas,
      keterangan: p.keterangan,
      fotoBuktiUrl: p.fotoBuktiUrl,
    };
  });

  const maxLen = Math.max(jadwalRows.length, paymentRows.length);
  const pairedRows: PairedRow[] = [];
  for (let i = 0; i < maxLen; i++) {
    pairedRows.push({
      jadwal: jadwalRows[i] || null,
      bayar: paymentRows[i] || null,
    });
  }

  const jadwalPokok = jadwalRows.reduce((s, r) => s + r.pokok, 0);
  const jadwalBunga = jadwalRows.reduce((s, r) => s + r.bunga, 0);
  const jadwalJumlah = jadwalRows.reduce((s, r) => s + r.jumlah, 0);

  const bayarPokok = paymentRows.reduce((s, r) => s + r.pokok, 0);
  const bayarBunga = paymentRows.reduce((s, r) => s + r.bunga, 0);
  const bayarJumlah = paymentRows.reduce((s, r) => s + r.jumlah, 0);
  const bayarDenda = paymentRows.reduce((s, r) => s + r.denda, 0);

  const targetPokok = jadwalPokok > 0 ? jadwalPokok : basePokokForPayments;
  const tunggakanPokok = Math.max(0, targetPokok - bayarPokok);
  const tunggakanBunga = Math.max(0, jadwalBunga - bayarBunga);
  const totalTunggakan = tunggakanPokok + tunggakanBunga;

  return {
    basePokokForPayments,
    jadwalRows,
    paymentRows,
    pairedRows,
    totals: {
      jadwalPokok,
      jadwalBunga,
      jadwalJumlah,
      bayarPokok,
      bayarBunga,
      bayarJumlah,
      bayarDenda,
      tunggakanPokok,
      tunggakanBunga,
      totalTunggakan,
    },
  };
}
