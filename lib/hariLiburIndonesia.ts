export const HARI_SHORT = ['Mg', 'Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb'] as const;

// Daftar Hari Libur Nasional Indonesia (SKB 3 Menteri & kalender nasional)
// Format key: 'YYYY-MM-DD'
const NATIONAL_HOLIDAYS: Record<string, string> = {
  // 2025
  '2025-01-01': 'Tahun Baru 2025 Masehi',
  '2025-01-27': 'Isra Mikraj Nabi Muhammad SAW',
  '2025-01-29': 'Tahun Baru Imlek 2576 Kongzili',
  '2025-03-29': 'Hari Suci Nyepi (Tahun Baru Saka 1947)',
  '2025-03-31': 'Hari Raya Idul Fitri 1446 H',
  '2025-04-01': 'Hari Raya Idul Fitri 1446 H',
  '2025-04-18': 'Wafat Yesus Kristus',
  '2025-04-20': 'Kebangkitan Yesus Kristus (Paskah)',
  '2025-05-01': 'Hari Buruh Internasional',
  '2025-05-12': 'Hari Raya Waisak 2569 BE',
  '2025-05-29': 'Kenaikan Yesus Kristus',
  '2025-06-01': 'Hari Lahir Pancasila',
  '2025-06-06': 'Hari Raya Idul Adha 1446 H',
  '2025-06-27': '1 Muharam Tahun Baru Islam 1447 H',
  '2025-08-17': 'Proklamasi Kemerdekaan RI',
  '2025-09-05': 'Maulid Nabi Muhammad SAW',
  '2025-12-25': 'Kelahiran Yesus Kristus (Natal)',

  // 2026
  '2026-01-01': 'Tahun Baru 2026 Masehi',
  '2026-01-16': 'Isra Mikraj Nabi Muhammad SAW',
  '2026-02-17': 'Tahun Baru Imlek 2577 Kongzili',
  '2026-03-19': 'Hari Suci Nyepi (Tahun Baru Saka 1948)',
  '2026-03-21': 'Hari Raya Idul Fitri 1447 H',
  '2026-03-22': 'Hari Raya Idul Fitri 1447 H',
  '2026-04-03': 'Wafat Yesus Kristus',
  '2026-04-05': 'Kebangkitan Yesus Kristus (Paskah)',
  '2026-05-01': 'Hari Buruh Internasional',
  '2026-05-14': 'Kenaikan Yesus Kristus',
  '2026-05-27': 'Hari Raya Idul Adha 1447 H',
  '2026-05-31': 'Hari Raya Waisak 2570 BE',
  '2026-06-01': 'Hari Lahir Pancasila',
  '2026-06-16': '1 Muharam Tahun Baru Islam 1448 H',
  '2026-08-17': 'Proklamasi Kemerdekaan RI',
  '2026-08-25': 'Maulid Nabi Muhammad SAW',
  '2026-12-25': 'Kelahiran Yesus Kristus (Natal)',

  // 2027
  '2027-01-01': 'Tahun Baru 2027 Masehi',
  '2027-01-05': 'Isra Mikraj Nabi Muhammad SAW',
  '2027-02-06': 'Tahun Baru Imlek 2578 Kongzili',
  '2027-03-09': 'Hari Suci Nyepi (Tahun Baru Saka 1949)',
  '2027-03-10': 'Hari Raya Idul Fitri 1448 H',
  '2027-03-11': 'Hari Raya Idul Fitri 1448 H',
  '2027-03-26': 'Wafat Yesus Kristus',
  '2027-03-28': 'Kebangkitan Yesus Kristus (Paskah)',
  '2027-05-01': 'Hari Buruh Internasional',
  '2027-05-06': 'Kenaikan Yesus Kristus',
  '2027-05-17': 'Hari Raya Idul Adha 1448 H',
  '2027-05-20': 'Hari Raya Waisak 2571 BE',
  '2027-06-01': 'Hari Lahir Pancasila',
  '2027-06-06': '1 Muharam Tahun Baru Islam 1449 H',
  '2027-08-15': 'Maulid Nabi Muhammad SAW',
  '2027-08-17': 'Proklamasi Kemerdekaan RI',
  '2027-12-25': 'Kelahiran Yesus Kristus (Natal)',
  '2027-12-26': 'Isra Mikraj Nabi Muhammad SAW',

  // 2028
  '2028-01-01': 'Tahun Baru 2028 Masehi',
  '2028-01-26': 'Tahun Baru Imlek 2579 Kongzili',
  '2028-02-27': 'Hari Raya Idul Fitri 1449 H',
  '2028-02-28': 'Hari Raya Idul Fitri 1449 H',
  '2028-03-27': 'Hari Suci Nyepi (Tahun Baru Saka 1950)',
  '2028-04-14': 'Wafat Yesus Kristus',
  '2028-04-16': 'Kebangkitan Yesus Kristus (Paskah)',
  '2028-05-01': 'Hari Buruh Internasional',
  '2028-05-05': 'Hari Raya Idul Adha 1449 H',
  '2028-05-09': 'Hari Raya Waisak 2572 BE',
  '2028-05-25': 'Kenaikan Yesus Kristus / Tahun Baru Islam 1450 H',
  '2028-06-01': 'Hari Lahir Pancasila',
  '2028-08-03': 'Maulid Nabi Muhammad SAW',
  '2028-08-17': 'Proklamasi Kemerdekaan RI',
  '2028-12-14': 'Isra Mikraj Nabi Muhammad SAW',
  '2028-12-25': 'Kelahiran Yesus Kristus (Natal)',
};

// Libur tetap tahunan sebagai fallback jika tahun di luar daftar
const FIXED_ANNUAL_HOLIDAYS: Record<string, string> = {
  '01-01': 'Tahun Baru Masehi',
  '05-01': 'Hari Buruh Internasional',
  '06-01': 'Hari Lahir Pancasila',
  '08-17': 'Proklamasi Kemerdekaan RI',
  '12-25': 'Kelahiran Yesus Kristus (Natal)',
};

export function getNationalHolidayName(tahun: number, bulan: number, tanggal: number): string | undefined {
  const mm = String(bulan).padStart(2, '0');
  const dd = String(tanggal).padStart(2, '0');
  const fullKey = `${tahun}-${mm}-${dd}`;
  if (NATIONAL_HOLIDAYS[fullKey]) return NATIONAL_HOLIDAYS[fullKey];
  if (tahun < 2025 || tahun > 2028) {
    return FIXED_ANNUAL_HOLIDAYS[`${mm}-${dd}`];
  }
  return undefined;
}

export function getDaysInMonth(tahun: number, bulan: number): number {
  return new Date(tahun, bulan, 0).getDate();
}
