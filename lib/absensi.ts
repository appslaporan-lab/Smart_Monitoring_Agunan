import { getNationalHolidayName } from './hariLiburIndonesia';

export const ABSENSI_SUPERVISOR_ROLES = [
  'SUPERADMIN',
  'DIREKTUR',
  'DIREKSI',
  'SPI',
  'KABAG_OPERASIONAL',
  'KABAG_MARKETING',
  'KABAG_MARKETING_PUSAT_1',
  'KABAG_MARKETING_PUSAT_2',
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

export const ABSENSI_ADMIN_ROLES = [
  'SUPERADMIN',
  'KABAG_OPERASIONAL',
  'DIREKTUR',
  'DIREKSI',
];

export const DEFAULT_KANTOR_LOKASI: {
  kodeKantor: string;
  namaKantor: string;
  alamat: string;
  latitude: number;
  longitude: number;
  radiusMeter: number;
}[] = [
  { kodeKantor: '01', namaKantor: 'Kantor Pusat (Tulungagung)', alamat: 'Jl. Panglima Sudirman, Tulungagung', latitude: -8.0657, longitude: 111.9025, radiusMeter: 150 },
  { kodeKantor: '02', namaKantor: 'Kantor Cabang Campurdarat', alamat: 'Campurdarat, Tulungagung', latitude: -8.1726, longitude: 111.8492, radiusMeter: 150 },
  { kodeKantor: '03', namaKantor: 'Kantor Kas Ngunut', alamat: 'Ngunut, Tulungagung', latitude: -8.1066, longitude: 112.0087, radiusMeter: 150 },
  { kodeKantor: '04', namaKantor: 'Kantor Kas Bandung', alamat: 'Bandung, Tulungagung', latitude: -8.1799, longitude: 111.7972, radiusMeter: 150 },
  { kodeKantor: '05', namaKantor: 'Kantor Kas Kalidawir', alamat: 'Kalidawir, Tulungagung', latitude: -8.1835, longitude: 111.9696, radiusMeter: 150 },
  { kodeKantor: '06', namaKantor: 'Kantor Kas Kauman', alamat: 'Kauman, Tulungagung', latitude: -8.0579, longitude: 111.8693, radiusMeter: 150 },
  { kodeKantor: '07', namaKantor: 'Kantor Kas Ngantru', alamat: 'Ngantru, Tulungagung', latitude: -8.0172, longitude: 111.9301, radiusMeter: 150 },
  { kodeKantor: '08', namaKantor: 'Kantor Kas Boyolangu', alamat: 'Boyolangu, Tulungagung', latitude: -8.1112, longitude: 111.8942, radiusMeter: 150 },
  { kodeKantor: '09', namaKantor: 'Kantor Kas Rejotangan', alamat: 'Rejotangan, Tulungagung', latitude: -8.1204, longitude: 112.0789, radiusMeter: 150 },
  { kodeKantor: '10', namaKantor: 'Kantor Kas Ngemplak', alamat: 'Ngemplak, Tulungagung', latitude: -8.0531, longitude: 111.9182, radiusMeter: 150 },
  { kodeKantor: '12', namaKantor: 'Kantor Kas Pucanglaban', alamat: 'Pucanglaban, Tulungagung', latitude: -8.2156, longitude: 112.0221, radiusMeter: 150 },
  { kodeKantor: '13', namaKantor: 'Kantor Kas Pakel', alamat: 'Pakel, Tulungagung', latitude: -8.1489, longitude: 111.8321, radiusMeter: 150 },
  { kodeKantor: '14', namaKantor: 'Kantor Kas Karangrejo', alamat: 'Karangrejo, Tulungagung', latitude: -7.9978, longitude: 111.8902, radiusMeter: 150 },
  { kodeKantor: '15', namaKantor: 'Kantor Kas Ngentrong', alamat: 'Ngentrong, Campurdarat', latitude: -8.1592, longitude: 111.8645, radiusMeter: 150 },
];

/**
 * Menghitung jarak antara 2 titik koordinat GPS dalam satuan meter (Rumus Haversine).
 */
export function hitungJarakMeter(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // meter
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export type GpsSample = {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude?: number | null;
  speed?: number | null;
  timestamp: number;
};

export type AntiFakeEvaluation = {
  status: 'VERIFIED' | 'WARNING' | 'SUSPICIOUS';
  score: number;
  flags: string[];
  blocked: boolean;
  blockReason?: string;
};

/**
 * Evaluasi berlapis Anti-Fake GPS (client samples + server verification).
 */
export function evaluasiAntiFakeGps(params: {
  samples: GpsSample[];
  clientTimestamp: number;
  serverTimestamp: number;
  prevLog?: { latitude: number; longitude: number; waktuServer: Date } | null;
}): AntiFakeEvaluation {
  const { samples, clientTimestamp, serverTimestamp, prevLog } = params;
  const flags: string[] = [];
  let score = 100;
  let blocked = false;
  let blockReason: string | undefined;

  if (!samples || samples.length === 0) {
    return {
      status: 'SUSPICIOUS',
      score: 0,
      flags: ['NO_GPS_SAMPLES'],
      blocked: true,
      blockReason: 'Data sampling GPS tidak ditemukan. Pastikan izin lokasi aktif.',
    };
  }

  const latest = samples[samples.length - 1];

  // 1. Validasi rentang koordinat bumi
  if (
    !Number.isFinite(latest.latitude) ||
    !Number.isFinite(latest.longitude) ||
    Math.abs(latest.latitude) > 90 ||
    Math.abs(latest.longitude) > 180 ||
    (latest.latitude === 0 && latest.longitude === 0)
  ) {
    return {
      status: 'SUSPICIOUS',
      score: 0,
      flags: ['INVALID_COORDINATES'],
      blocked: true,
      blockReason: 'Koordinat GPS tidak valid (0,0 atau di luar batas).',
    };
  }

  // 2. Cek akurasi terlalu buruk (> 250m) atau tidak realistis (< 0.5m)
  if (latest.accuracy <= 0 || latest.accuracy < 0.5) {
    score -= 45;
    flags.push('MOCK_ACCURACY_ZERO (Akurasi GPS tidak wajar < 0.5m, indikasi Fake GPS)');
    blocked = true;
    blockReason = 'Indikasi Fake GPS terdeteksi (akurasi 0 meter / tidak wajar). Matikan aplikasi Mock Location.';
  } else if (latest.accuracy > 250) {
    score -= 25;
    flags.push(`LOW_ACCURACY (${Math.round(latest.accuracy)}m)`);
  }

  // 3. Cek usia timestamp GPS (stale / cached mock fix > 60 detik)
  const fixAgeMs = Math.abs(serverTimestamp - latest.timestamp);
  if (fixAgeMs > 120000) {
    score -= 25;
    flags.push(`STALE_GPS_FIX (Selisih waktu GPS ${Math.round(fixAgeMs / 1000)} dtk)`);
  }

  // 4. Cek manipulasi jam perangkat terhadap jam server (> 5 menit)
  const clockDriftMs = Math.abs(serverTimestamp - clientTimestamp);
  if (clockDriftMs > 5 * 60 * 1000) {
    score -= 30;
    flags.push(`CLOCK_DRIFT (Jam perangkat selisih ${Math.round(clockDriftMs / 60000)} menit dari server)`);
  }

  // 5. Cek multi-sample: Mock GPS statis sering memberi nilai integer bulat persis (e.g. acc === 1, 5, 10) dengan 0 jitter dan 0 altitude
  if (samples.length >= 3) {
    const allIdenticalLatLng = samples.every(
      (s) => s.latitude === samples[0].latitude && s.longitude === samples[0].longitude
    );
    const allExactIntegerAcc = samples.every((s) => Number.isInteger(s.accuracy) && s.accuracy <= 5);
    if (allIdenticalLatLng && allExactIntegerAcc) {
      score -= 35;
      flags.push('STATIC_MOCK_PATTERN (Koordinat identik mutlak + akurasi bulat <= 5m)');
    }

    // Cek lompatan ekstrem antar sample dalam hitungan detik
    for (let i = 1; i < samples.length; i++) {
      const dist = hitungJarakMeter(
        samples[i - 1].latitude,
        samples[i - 1].longitude,
        samples[i].latitude,
        samples[i].longitude
      );
      const dtSec = Math.max(1, (samples[i].timestamp - samples[i - 1].timestamp) / 1000);
      const speedKmh = (dist / dtSec) * 3.6;
      if (dist > 300 && speedKmh > 180) {
        score -= 45;
        flags.push(`SAMPLE_TELEPORT (${dist}m dalam ${dtSec.toFixed(1)} dtk)`);
        blocked = true;
        blockReason = 'Terdeteksi perpindahan lokasi tidak wajar (GPS jumping / Fake GPS).';
      }
    }
  }

  // 6. Cek teleportasi dibanding log absensi sebelumnya pada hari yang sama
  if (prevLog) {
    const distFromPrev = hitungJarakMeter(
      prevLog.latitude,
      prevLog.longitude,
      latest.latitude,
      latest.longitude
    );
    const dtHours = Math.max(
      1 / 3600,
      Math.abs(serverTimestamp - new Date(prevLog.waktuServer).getTime()) / 3600000
    );
    const impliedSpeedKmh = distFromPrev / 1000 / dtHours;
    if (distFromPrev > 2000 && impliedSpeedKmh > 180) {
      score -= 50;
      flags.push(
        `IMPOSSIBLE_TRAVEL (${(distFromPrev / 1000).toFixed(1)} km dalam ${(dtHours * 60).toFixed(0)} mnt = ${Math.round(impliedSpeedKmh)} km/jam)`
      );
      blocked = true;
      blockReason = 'Perpindahan lokasi antar absen tidak mungkin secara fisik (indikasi Fake GPS).';
    }
  }

  score = Math.max(0, Math.min(100, score));
  const status: 'VERIFIED' | 'WARNING' | 'SUSPICIOUS' =
    blocked || score < 55 ? 'SUSPICIOUS' : score < 85 ? 'WARNING' : 'VERIFIED';

  return { status, score, flags, blocked, blockReason };
}

/**
 * Helper waktu WIB (UTC+7)
 */
export function getWibDateParts(date: Date = new Date()) {
  const wibMs = date.getTime() + 7 * 60 * 60 * 1000;
  const wib = new Date(wibMs);
  const year = wib.getUTCFullYear();
  const month = String(wib.getUTCMonth() + 1).padStart(2, '0');
  const day = String(wib.getUTCDate()).padStart(2, '0');
  const hour = String(wib.getUTCHours()).padStart(2, '0');
  const minute = String(wib.getUTCMinutes()).padStart(2, '0');
  const second = String(wib.getUTCSeconds()).padStart(2, '0');
  return {
    tanggal: `${year}-${month}-${day}`,
    jam: `${hour}:${minute}:${second}`,
    jamMenit: `${hour}:${minute}`,
    year,
    monthNum: wib.getUTCMonth() + 1,
    dayNum: wib.getUTCDate(),
  };
}

/**
 * Jenis Cuti sesuai UU Ketenagakerjaan No. 13/2003, UU Cipta Kerja No. 6/2023 & PP No. 35/2021
 */
export type JenisCutiDef = {
  kode: string;
  label: string;
  dasarHukum: string;
  maksHari: number | null; // null = sesuai surat keterangan / persetujuan
  potongTahunan: boolean;
  wajibLampiran: boolean;
  hitungHariKerja: boolean; // true = skip Minggu & Libur Nasional; false = hari kalender
  keterangan: string;
};

export const KUOTA_CUTI_TAHUNAN_DEFAULT = 12;

export const JENIS_CUTI_LIST: JenisCutiDef[] = [
  {
    kode: 'CUTI_TAHUNAN',
    label: 'Cuti Tahunan',
    dasarHukum: 'Pasal 79 ayat (3) UU Cipta Kerja No. 6/2023',
    maksHari: 12,
    potongTahunan: true,
    wajibLampiran: false,
    hitungHariKerja: true,
    keterangan: 'Minimal 12 hari kerja per tahun setelah masa kerja 12 bulan terus-menerus. Memotong saldo cuti tahunan.',
  },
  {
    kode: 'CUTI_SAKIT',
    label: 'Cuti Sakit',
    dasarHukum: 'Pasal 93 ayat (2) huruf a UU No. 13/2003',
    maksHari: null,
    potongTahunan: false,
    wajibLampiran: true,
    hitungHariKerja: true,
    keterangan: 'Wajib melampirkan Surat Keterangan Dokter. Tidak memotong cuti tahunan.',
  },
  {
    kode: 'CUTI_MELAHIRKAN',
    label: 'Cuti Melahirkan / Persalinan',
    dasarHukum: 'Pasal 82 ayat (1) UU No. 13/2003 & UU KIA',
    maksHari: 90,
    potongTahunan: false,
    wajibLampiran: true,
    hitungHariKerja: false,
    keterangan: 'Hak istirahat 3 bulan (90 hari kalender): 1,5 bulan sebelum dan 1,5 bulan sesudah melahirkan.',
  },
  {
    kode: 'CUTI_KEGUGURAN',
    label: 'Cuti Keguguran Kandungan',
    dasarHukum: 'Pasal 82 ayat (2) UU No. 13/2003',
    maksHari: 45,
    potongTahunan: false,
    wajibLampiran: true,
    hitungHariKerja: false,
    keterangan: 'Hak istirahat 1,5 bulan (45 hari kalender) atau sesuai surat keterangan dokter/bidan.',
  },
  {
    kode: 'CUTI_HAID',
    label: 'Cuti Haid',
    dasarHukum: 'Pasal 81 ayat (1) UU No. 13/2003',
    maksHari: 2,
    potongTahunan: false,
    wajibLampiran: false,
    hitungHariKerja: true,
    keterangan: 'Pekerja perempuan yang merasakan sakit pada hari pertama dan kedua masa haid (maks. 2 hari).',
  },
  {
    kode: 'CUTI_MENIKAH',
    label: 'Cuti Menikah (Pekerja)',
    dasarHukum: 'Pasal 93 ayat (4) huruf a UU No. 13/2003',
    maksHari: 3,
    potongTahunan: false,
    wajibLampiran: true,
    hitungHariKerja: true,
    keterangan: 'Cuti berbayar selama 3 hari kerja untuk pernikahan pekerja sendiri.',
  },
  {
    kode: 'CUTI_ANAK_MENIKAH_KHITAN',
    label: 'Cuti Menikahkan / Khitanan / Baptis Anak',
    dasarHukum: 'Pasal 93 ayat (4) huruf b–d UU No. 13/2003',
    maksHari: 2,
    potongTahunan: false,
    wajibLampiran: false,
    hitungHariKerja: true,
    keterangan: 'Cuti berbayar selama 2 hari kerja untuk menikahkan, mengkhitankan, atau membaptiskan anak.',
  },
  {
    kode: 'CUTI_ISTRI_MELAHIRKAN',
    label: 'Cuti Istri Melahirkan / Keguguran',
    dasarHukum: 'Pasal 93 ayat (4) huruf e UU No. 13/2003',
    maksHari: 2,
    potongTahunan: false,
    wajibLampiran: false,
    hitungHariKerja: true,
    keterangan: 'Cuti berbayar selama 2 hari kerja untuk pekerja pria saat istri melahirkan atau keguguran.',
  },
  {
    kode: 'CUTI_DUKA_INTI',
    label: 'Cuti Duka Keluarga Inti Meninggal',
    dasarHukum: 'Pasal 93 ayat (4) huruf f UU No. 13/2003',
    maksHari: 2,
    potongTahunan: false,
    wajibLampiran: false,
    hitungHariKerja: true,
    keterangan: '2 hari kerja jika suami/istri, orang tua/mertua, atau anak/menantu meninggal dunia.',
  },
  {
    kode: 'CUTI_DUKA_SERUMAH',
    label: 'Cuti Duka Anggota Keluarga Serumah',
    dasarHukum: 'Pasal 93 ayat (4) huruf g UU No. 13/2003',
    maksHari: 1,
    potongTahunan: false,
    wajibLampiran: false,
    hitungHariKerja: true,
    keterangan: '1 hari kerja jika anggota keluarga dalam satu rumah meninggal dunia.',
  },
  {
    kode: 'CUTI_IBADAH',
    label: 'Cuti Menjalankan Ibadah Keagamaan / Haji',
    dasarHukum: 'Pasal 93 ayat (2) huruf e UU No. 13/2003',
    maksHari: 45,
    potongTahunan: false,
    wajibLampiran: true,
    hitungHariKerja: false,
    keterangan: 'Sesuai jadwal resmi penyelenggaraan ibadah keagamaan (1 kali selama bekerja).',
  },
  {
    kode: 'IZIN_KHUSUS',
    label: 'Izin Khusus / Keperluan Mendesak',
    dasarHukum: 'Peraturan Perusahaan / Persetujuan Pimpinan',
    maksHari: 3,
    potongTahunan: false,
    wajibLampiran: false,
    hitungHariKerja: true,
    keterangan: 'Izin keperluan mendesak di luar kategori di atas sesuai persetujuan atasan.',
  },
];

export function getJenisCutiByKode(kode: string): JenisCutiDef {
  return JENIS_CUTI_LIST.find((j) => j.kode === kode) || JENIS_CUTI_LIST[0];
}

/**
 * Menghitung jumlah hari cuti antara tanggalMulai & tanggalSelesai ('YYYY-MM-DD').
 * Jika hitungHariKerja = true, otomatis melewati Hari Minggu & Libur Nasional Indonesia.
 */
export function hitungJumlahHariCuti(
  tanggalMulai: string,
  tanggalSelesai: string,
  hitungHariKerja: boolean = true
): number {
  const start = new Date(`${tanggalMulai}T00:00:00Z`);
  const end = new Date(`${tanggalSelesai}T00:00:00Z`);
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return 0;

  let count = 0;
  const cursor = new Date(start.getTime());
  let safety = 0;
  while (cursor <= end && safety < 366) {
    safety += 1;
    if (!hitungHariKerja) {
      count += 1;
    } else {
      const dow = cursor.getUTCDay();
      const y = cursor.getUTCFullYear();
      const m = cursor.getUTCMonth() + 1;
      const d = cursor.getUTCDate();
      const isHoliday = Boolean(getNationalHolidayName(y, m, d));
      if (dow !== 0 && !isHoliday) {
        count += 1;
      }
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return count;
}
