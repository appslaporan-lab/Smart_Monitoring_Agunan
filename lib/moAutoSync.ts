import { prisma } from '@/lib/prisma';
import { MARKETING_KEGIATAN_LIST, RENCANA_KATEGORI_LIST } from '@/lib/marketingConfig';

export type MoAutoEntry = {
  kegiatanNo: number;
  kolomKe: number;
  status: string;
  source: 'REALISASI_MO' | 'COLLECTING' | 'MARKETING';
};

/**
 * Mengambil angka otomatis untuk CEK LIST AKTIVITAS HARIAN – MARKETING OFFICER (MO)
 * dari tabel RealisasiHarianMO (Input Realisasi Harian) dan KunjunganPenagihan (Collecting Kredit).
 *
 * Pemetaan nomor kegiatan MO Harian:
 * - No. 4  : Pengawalan persetujuan & realisasi pencairan kredit -> Total nominal (Rp) RealisasiHarianMO per tanggal
 * - No. 10 : Penagihan kredit menunggak & penyelesaian tunggakan -> Jumlah total aktivitas Collecting Kredit per tanggal
 * - No. 11 : Kunjungan debitur bermasalah                        -> Jumlah kunjungan lapangan / debitur Kol 3-5 per tanggal
 * - No. 12 : Penyampaian surat peringatan (SP)                   -> Jumlah penyampaian surat peringatan per tanggal
 */
export async function getMoHarianAutoEntries(
  userId: number,
  tahun: number,
  bulan: number
): Promise<MoAutoEntry[]> {
  // Rentang tanggal bulan berjalan (dengan buffer 1 hari untuk zona WIB UTC+7)
  const startUtc = new Date(Date.UTC(tahun, bulan - 1, 1, 0, 0, 0) - 7 * 60 * 60 * 1000);
  const endUtc = new Date(Date.UTC(tahun, bulan, 1, 0, 0, 0) - 7 * 60 * 60 * 1000);

  const startDateOnly = new Date(Date.UTC(tahun, bulan - 1, 1));
  const endDateOnly = new Date(Date.UTC(tahun, bulan, 1));

  const monthPrefix = `${tahun}-${String(bulan).padStart(2, '0')}`;

  const [realisasis, kunjungans, marketings, rencanaDocs] = await Promise.all([
    prisma.realisasiHarianMO.findMany({
      where: {
        userId,
        tanggal: {
          gte: startDateOnly,
          lt: endDateOnly,
        },
      },
      select: {
        tanggal: true,
        nominal: true,
      },
    }),
    prisma.kunjunganPenagihan.findMany({
      where: {
        petugasId: userId,
        tanggalKunjungan: {
          gte: startUtc,
          lt: endUtc,
        },
      },
      select: {
        tanggalKunjungan: true,
        jenisKontak: true,
        hasil: true,
        penerimaSurat: true,
        pinjamanPeriode: {
          select: { kdKolektibilitas: true },
        },
      },
    }),
    prisma.aktivitasMarketingHarian.findMany({
      where: {
        userId,
        tanggal: { startsWith: monthPrefix },
      },
      select: {
        tanggal: true,
        jenisKegiatan: true,
        realisasi: true,
      },
    }),
    prisma.rencanaKunjunganHarianMO.findMany({
      where: {
        userId,
        tanggal: { startsWith: monthPrefix },
      },
      select: {
        tanggal: true,
        items: {
          where: { terlaksana: true },
          select: { kategori: true },
        },
      },
    }),
  ]);

  const realisasiByDay: Record<number, number> = {};
  for (const r of realisasis) {
    const d = new Date(r.tanggal);
    const day = d.getUTCDate();
    realisasiByDay[day] = (realisasiByDay[day] || 0) + (Number(r.nominal) || 0);
  }

  const penagihanByDay: Record<number, number> = {};
  const kunjunganBermasalahByDay: Record<number, number> = {};
  const suratPeringatanByDay: Record<number, number> = {};

  for (const k of kunjungans) {
    // Konversi ke tanggal WIB (UTC+7)
    const wibDate = new Date(new Date(k.tanggalKunjungan).getTime() + 7 * 60 * 60 * 1000);
    if (wibDate.getUTCFullYear() !== tahun || wibDate.getUTCMonth() + 1 !== bulan) continue;
    const day = wibDate.getUTCDate();

    penagihanByDay[day] = (penagihanByDay[day] || 0) + 1;

    const jk = (k.jenisKontak || '').toUpperCase();
    const hs = (k.hasil || '').toUpperCase();
    const kol = String(k.pinjamanPeriode?.kdKolektibilitas || '').trim();

    if (jk.includes('KUNJUNGAN') || ['3', '4', '5'].includes(kol)) {
      kunjunganBermasalahByDay[day] = (kunjunganBermasalahByDay[day] || 0) + 1;
    }

    if (
      (k.penerimaSurat && k.penerimaSurat.trim() !== '') ||
      jk.includes('SURAT') ||
      jk.includes('SP') ||
      hs.includes('SURAT') ||
      hs.includes('SP')
    ) {
      suratPeringatanByDay[day] = (suratPeringatanByDay[day] || 0) + 1;
    }
  }

  const result: MoAutoEntry[] = [];

  for (const [dayStr, totalNom] of Object.entries(realisasiByDay)) {
    if (totalNom > 0) {
      result.push({
        kegiatanNo: 4,
        kolomKe: Number(dayStr),
        status: String(Math.round(totalNom)),
        source: 'REALISASI_MO',
      });
    }
  }

  for (const [dayStr, cnt] of Object.entries(penagihanByDay)) {
    if (cnt > 0) {
      result.push({
        kegiatanNo: 10,
        kolomKe: Number(dayStr),
        status: String(cnt),
        source: 'COLLECTING',
      });
    }
  }

  for (const [dayStr, cnt] of Object.entries(kunjunganBermasalahByDay)) {
    if (cnt > 0) {
      result.push({
        kegiatanNo: 11,
        kolomKe: Number(dayStr),
        status: String(cnt),
        source: 'COLLECTING',
      });
    }
  }

  for (const [dayStr, cnt] of Object.entries(suratPeringatanByDay)) {
    if (cnt > 0) {
      result.push({
        kegiatanNo: 12,
        kolomKe: Number(dayStr),
        status: String(cnt),
        source: 'COLLECTING',
      });
    }
  }

  // Relasi dari Menu Marketing -> MO Harian No. 1, 2, 3, 5, 6, 7
  const marketingKodeToKpiNo: Record<string, number> = {};
  for (const def of MARKETING_KEGIATAN_LIST) {
    marketingKodeToKpiNo[def.kode] = def.kpiMoNo;
  }

  const marketingAgg: Record<string, number> = {}; // `${kpiMoNo}_${day}` -> sum(realisasi)
  for (const m of marketings) {
    const kpiNo = marketingKodeToKpiNo[m.jenisKegiatan];
    if (!kpiNo) continue;
    const dayNum = Number(m.tanggal.slice(8, 10));
    if (!dayNum || dayNum < 1 || dayNum > 31) continue;
    const key = `${kpiNo}_${dayNum}`;
    marketingAgg[key] = (marketingAgg[key] || 0) + (Number(m.realisasi) || 0);
  }

  // Tambahkan juga realisasi kunjungan yang terlaksana dari RencanaKunjunganHarianMO
  const rencanaKatToKpiNo: Record<string, number> = {};
  for (const def of RENCANA_KATEGORI_LIST) {
    if (def.kpiMoNo > 0) rencanaKatToKpiNo[def.kode] = def.kpiMoNo;
  }

  for (const doc of rencanaDocs) {
    const dayNum = Number(doc.tanggal.slice(8, 10));
    if (!dayNum || dayNum < 1 || dayNum > 31) continue;
    for (const it of doc.items) {
      const kpiNo = rencanaKatToKpiNo[it.kategori];
      if (!kpiNo) continue;
      const key = `${kpiNo}_${dayNum}`;
      marketingAgg[key] = (marketingAgg[key] || 0) + 1;
    }
  }

  for (const [key, totalReal] of Object.entries(marketingAgg)) {
    if (totalReal > 0) {
      const [kpiNoStr, dayStr] = key.split('_');
      result.push({
        kegiatanNo: Number(kpiNoStr),
        kolomKe: Number(dayStr),
        status: String(totalReal),
        source: 'MARKETING',
      });
    }
  }

  return result;
}

/**
 * Menggabungkan entri manual KpiChecklistEntry dengan angka otomatis dari Collecting & Realisasi MO.
 * Nilai manual tetap dihormati jika sudah diisi secara manual; jika belum ada, otomatis terisi dari sumber data.
 */
export function mergeManualWithMoAuto(
  manualEntries: { kegiatanNo: number; kolomKe: number; status: string; catatan: string | null }[],
  autoEntries: MoAutoEntry[]
) {
  const mergedMap = new Map<
    string,
    { kegiatanNo: number; kolomKe: number; status: string; catatan: string | null; autoSource?: string }
  >();

  for (const a of autoEntries) {
    const key = `${a.kegiatanNo}_${a.kolomKe}`;
    mergedMap.set(key, {
      kegiatanNo: a.kegiatanNo,
      kolomKe: a.kolomKe,
      status: a.status,
      catatan:
        a.source === 'REALISASI_MO'
          ? 'Otomatis dari Input Realisasi Harian MO'
          : a.source === 'MARKETING'
          ? 'Otomatis dari Menu Marketing'
          : 'Otomatis dari Collecting Kredit',
      autoSource: a.source,
    });
  }

  for (const m of manualEntries) {
    if (m.status && m.status.trim() !== '') {
      const key = `${m.kegiatanNo}_${m.kolomKe}`;
      mergedMap.set(key, {
        kegiatanNo: m.kegiatanNo,
        kolomKe: m.kolomKe,
        status: m.status,
        catatan: m.catatan,
      });
    }
  }

  return Array.from(mergedMap.values());
}
