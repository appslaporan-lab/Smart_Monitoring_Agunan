import type { KategoriRoleKey } from './kpiChecklist';

export type KpiOption = {
  label: string;
  nilai: number;
};

export type KpiIndicator = {
  no: number;
  nama: string;
  maxNilai: number;
  options: KpiOption[];
};

export type KpiBulananRoleTemplate = {
  divisi: string;
  penilaiJabatan: string;
  indikatorPekerjaan: KpiIndicator[];
  indikatorKesalahan: KpiIndicator[];
  penilaianAtasan: KpiIndicator[];
};

export const GRADE_SCALE = [
  { grade: 'A', min: 136, max: 150, persen: '91% - 100%', label: 'A (Sangat Baik)', bg: '#dcfce7', color: '#15803d' },
  { grade: 'B', min: 121, max: 135, persen: '81% - 90%', label: 'B (Baik)', bg: '#dbeafe', color: '#1d4ed8' },
  { grade: 'C', min: 106, max: 120, persen: '71% - 80%', label: 'C (Cukup)', bg: '#fef3c7', color: '#b45309' },
  { grade: 'D', min: 91, max: 105, persen: '61% - 70%', label: 'D (Kurang)', bg: '#ffedd5', color: '#c2410c' },
  { grade: 'E', min: -999, max: 90, persen: '≤ 60%', label: 'E (Sangat Kurang)', bg: '#fee2e2', color: '#b91c1c' },
] as const;

export function hitungGradeKpi(skor: number) {
  for (const g of GRADE_SCALE) {
    if (skor >= g.min) return g;
  }
  return GRADE_SCALE[GRADE_SCALE.length - 1];
}

// Penilaian Langsung dari Atasan (Standar sama di semua jabatan: 5 indikator x 10 = maks 50)
export const STANDARD_PENILAIAN_ATASAN: KpiIndicator[] = [
  {
    no: 1,
    nama: 'Ketelitian dan Akurasi Kerja',
    maxNilai: 10,
    options: [
      { label: 'Baik', nilai: 10 },
      { label: 'Sedang', nilai: 5 },
      { label: 'Kurang', nilai: 2 },
    ],
  },
  {
    no: 2,
    nama: 'Kemampuan Komunikasi dan Koordinasi',
    maxNilai: 10,
    options: [
      { label: 'Baik', nilai: 10 },
      { label: 'Sedang', nilai: 5 },
      { label: 'Kurang', nilai: 2 },
    ],
  },
  {
    no: 3,
    nama: 'Kerjasama Tim',
    maxNilai: 10,
    options: [
      { label: 'Baik', nilai: 10 },
      { label: 'Sedang', nilai: 5 },
      { label: 'Kurang', nilai: 2 },
    ],
  },
  {
    no: 4,
    nama: 'Kemampuan Analisis dan Penyelesaian Masalah',
    maxNilai: 10,
    options: [
      { label: 'Baik', nilai: 10 },
      { label: 'Sedang', nilai: 5 },
      { label: 'Kurang', nilai: 2 },
    ],
  },
  {
    no: 5,
    nama: '6S (Senyum, Salam, Sapa, Sopan, Santun, Sigap)',
    maxNilai: 10,
    options: [
      { label: 'Baik', nilai: 10 },
      { label: 'Sedang', nilai: 5 },
      { label: 'Kurang', nilai: 2 },
    ],
  },
];

// Helper pembuat indikator cepat agar konsisten total bobot pekerjaan = 100
const HADIR_OPT: KpiOption[] = [
  { label: 'Full / 0 kali terlambat', nilai: 10 },
  { label: '1 - 3 kali terlambat', nilai: 3 },
  { label: 'Di atas 3 kali terlambat', nilai: 0 },
];

const KESALAHAN_TERLAMBAT: KpiIndicator = {
  no: 1,
  nama: 'Terlambat',
  maxNilai: 5,
  options: [
    { label: '0 kali', nilai: 0 },
    { label: '1 - 3 kali', nilai: 1 },
    { label: 'Lebih dari 3 kali', nilai: 5 },
  ],
};

const KESALAHAN_LAPORAN: KpiIndicator = {
  no: 3,
  nama: 'Tidak Menyampaikan Laporan Secara Tepat Waktu',
  maxNilai: 5,
  options: [
    { label: 'Tidak telat (0 kali)', nilai: 0 },
    { label: '1 - 2 kali', nilai: 1 },
    { label: 'Lebih dari 3 kali', nilai: 5 },
  ],
};

const ind = (
  no: number,
  nama: string,
  maxNilai: number,
  low: [string, number],
  mid: [string, number],
  high: [string, number]
): KpiIndicator => ({
  no,
  nama,
  maxNilai,
  options: [
    { label: low[0], nilai: low[1] },
    { label: mid[0], nilai: mid[1] },
    { label: high[0], nilai: high[1] },
  ],
});

const errInd = (
  no: number,
  nama: string,
  zero: [string, number],
  mid: [string, number],
  high: [string, number]
): KpiIndicator => ({
  no,
  nama,
  maxNilai: high[1],
  options: [
    { label: zero[0], nilai: zero[1] },
    { label: mid[0], nilai: mid[1] },
    { label: high[0], nilai: high[1] },
  ],
});

// Template CS persis sesuai sheet "KPI BULANAN" pada file Excel referensi (Total maks = 100)
const CS_PEKERJAAN: KpiIndicator[] = [
  { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
  ind(2, 'Jumlah Nasabah Pengajuan Kredit', 10, ['s/d 20 calon nasabah', 4], ['> 20 - 30 calon nasabah', 7], ['> 30 calon nasabah', 10]),
  ind(3, 'Jumlah Nasabah Penempatan Deposito', 10, ['s/d 20 nasabah', 4], ['> 20 - 30 nasabah', 7], ['> 30 nasabah', 10]),
  ind(4, 'Jumlah Nasabah Pencairan Deposito', 10, ['s/d 20 nasabah', 4], ['> 20 - 30 nasabah', 7], ['> 30 nasabah', 10]),
  ind(5, 'Jumlah Nasabah Pembukaan Tabungan', 10, ['s/d 20 nasabah', 4], ['> 20 - 30 nasabah', 7], ['> 30 nasabah', 10]),
  ind(6, 'Jumlah Penanganan Keluhan Nasabah', 10, ['s/d 20 nasabah', 4], ['> 20 - 30 nasabah', 7], ['> 30 nasabah', 10]),
  ind(7, 'Jumlah Realisasi Kredit', 20, ['s/d 20 nasabah', 10], ['> 20 - 30 nasabah', 15], ['> 30 nasabah', 20]),
  ind(8, 'Jumlah Transaksi Pemindahbukuan / Non Tunai', 5, ['s/d 20 nasabah', 1], ['> 20 - 30 nasabah', 3], ['> 30 nasabah', 5]),
  ind(9, 'Selling Produk (Referensi)', 15, ['s/d 5 juta', 5], ['> 5 juta - 15 juta', 10], ['Di atas 15 juta', 15]),
];

const CS_KESALAHAN: KpiIndicator[] = [
  KESALAHAN_TERLAMBAT,
  errInd(2, 'Reversal / Koreksi Transaksi', ['0 kali', 0], ['1 - 20 kali', 5], ['Di atas 20 kali', 10]),
  KESALAHAN_LAPORAN,
];

export const KPI_BULANAN_TEMPLATES: Record<KategoriRoleKey, KpiBulananRoleTemplate> = {
  CS: {
    divisi: 'OPERASIONAL',
    penilaiJabatan: 'KEPALA BAGIAN OPERASIONAL',
    indikatorPekerjaan: CS_PEKERJAAN,
    indikatorKesalahan: CS_KESALAHAN,
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  CS_MO: {
    divisi: 'OPERASIONAL & BISNIS CABANG',
    penilaiJabatan: 'PIMPINAN CABANG / KASUBAG OPERASIONAL CABANG',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Pelayanan Pembukaan & Pemeliharaan Rekening (CIF)', 10, ['< 20 nasabah', 4], ['20 - 35 nasabah', 7], ['> 35 nasabah', 10]),
      ind(3, 'Penempatan & Pencairan Deposito / Tabungan', 10, ['< 15 transaksi', 4], ['15 - 30 transaksi', 7], ['> 30 transaksi', 10]),
      ind(4, 'Penanganan Keluhan Nasabah & SLA Layanan', 10, ['< 85% tepat SLA', 4], ['85% - 95% tepat SLA', 7], ['> 95% tepat SLA', 10]),
      ind(5, 'Prospek & Kunjungan Pemasaran Kredit (MO)', 15, ['< 15 prospek', 5], ['15 - 25 prospek', 10], ['> 25 prospek', 15]),
      ind(6, 'Realisasi Kredit / Referral Kredit Disetujui', 20, ['< 70% target', 8], ['70% - 99% target', 14], ['≥ 100% target', 20]),
      ind(7, 'Monitoring Debitur & Pengendalian Tunggakan', 15, ['< 80% tertagih', 5], ['80% - 94% tertagih', 10], ['≥ 95% tertagih', 15]),
      ind(8, 'Cross-Selling Produk Dana & Kredit', 10, ['s/d 5 juta', 4], ['> 5 - 15 juta', 7], ['> 15 juta', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Reversal / Kesalahan Input CIF & Berkas', ['0 kali', 0], ['1 - 10 kali', 5], ['> 10 kali', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  MO: {
    divisi: 'BISNIS & MARKETING',
    penilaiJabatan: 'KABAG MARKETING / KASUBAG KREDIT',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Pencapaian Target Realisasi Kredit Bulanan (Nominal)', 25, ['< 70% target', 10], ['70% - 99% target', 18], ['≥ 100% target', 25]),
      ind(3, 'Jumlah NOA Realisasi Kredit Baru / Top-Up', 15, ['< 5 NOA', 5], ['5 - 9 NOA', 10], ['≥ 10 NOA', 15]),
      ind(4, 'Aktivitas Prospek & Kunjungan Lapangan', 10, ['< 20 kunjungan', 4], ['20 - 35 kunjungan', 7], ['> 35 kunjungan', 10]),
      ind(5, 'Efektivitas Collecting & Penagihan Angsuran', 15, ['< 80% terbayar', 5], ['80% - 94% terbayar', 10], ['≥ 95% terbayar', 15]),
      ind(6, 'Pengendalian Kualitas Kredit / Rasio NPL Kelolaan', 15, ['NPL > 5%', 5], ['NPL 3% - 5%', 10], ['NPL < 3%', 15]),
      ind(7, 'Kelengkapan Berkas Analisa & Pengajuan RAB Tepat Waktu', 10, ['Banyak revisi', 4], ['1 - 2 revisi', 7], ['Lengkap & akurat', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Berkas Kredit Ditolak / Salah Analisa / Salah Input RAB', ['0 kali', 0], ['1 - 3 kali', 5], ['> 3 kali', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  FO: {
    divisi: 'BISNIS & FUNDING',
    penilaiJabatan: 'KABAG MARKETING',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Pencapaian Target Penghimpunan Deposito Baru', 25, ['< 70% target', 10], ['70% - 99% target', 18], ['≥ 100% target', 25]),
      ind(3, 'Pencapaian Target Pertumbuhan Tabungan', 20, ['< 70% target', 8], ['70% - 99% target', 14], ['≥ 100% target', 20]),
      ind(4, 'Rasio Perpanjangan (Retention) Deposito Jatuh Tempo', 15, ['< 75%', 5], ['75% - 89%', 10], ['≥ 90%', 15]),
      ind(5, 'Jumlah Prospek & Kunjungan Nasabah Dana / Instansi', 15, ['< 15 kunjungan', 5], ['15 - 25 kunjungan', 10], ['> 25 kunjungan', 15]),
      ind(6, 'Cross-Selling & Referral Produk Kredit ke MO', 15, ['0 - 2 referral', 5], ['3 - 5 referral', 10], ['> 5 referral', 15]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Kesalahan Administrasi / Kepatuhan KYC & APU-PPT', ['0 kali', 0], ['1 - 2 kali', 5], ['> 2 kali', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  TELLER: {
    divisi: 'OPERASIONAL',
    penilaiJabatan: 'KEPALA BAGIAN OPERASIONAL / KASUBAG OPS',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Volume Transaksi Setoran & Penarikan Tunai', 20, ['< 300 transaksi', 8], ['300 - 600 transaksi', 14], ['> 600 transaksi', 20]),
      ind(3, 'Ketepatan Rekonsiliasi Kas Akhir Hari (Zero Selisih)', 20, ['> 2x selisih', 6], ['1 - 2x selisih', 13], ['0 selisih (100% cocok)', 20]),
      ind(4, 'Kecepatan & Akurasi Eksekusi Input RAB ke CBS', 15, ['Sering tertunda', 5], ['1 - 2x terlambat', 10], ['Selalu tepat waktu', 15]),
      ind(5, 'Kelengkapan Validasi Voucher & Specimen Tanda Tangan', 15, ['< 90% lengkap', 5], ['90% - 98% lengkap', 10], ['100% lengkap', 15]),
      ind(6, 'Penerapan Deteksi Uang Palsu & APU-PPT Transaksi Tunai', 10, ['Kurang teliti', 4], ['Cukup baik', 7], ['Sangat teliti / 0 lolos', 10]),
      ind(7, 'Cross-Selling & Referral Produk BPR di Counter', 10, ['0 - 2 referral', 4], ['3 - 5 referral', 7], ['> 5 referral', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Reversal / Salah Posting / Selisih Kas', ['0 kali', 0], ['1 - 5 kali', 5], ['> 5 kali', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  ADMIN_KREDIT: {
    divisi: 'OPERASIONAL KREDIT',
    penilaiJabatan: 'KASUBAG OPERASIONAL / KABAG OPERASIONAL',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Kecepatan Proses Permintaan SLIK & Verifikasi e-KTP', 15, ['> 2 hari kerja', 5], ['1 - 2 hari kerja', 10], ['Same day / < 1 hari', 15]),
      ind(3, 'Ketepatan Checklist Pra-Pencairan & Penyiapan SPPK/PK', 20, ['> 3 berkas revisi', 8], ['1 - 3 berkas revisi', 14], ['0 kesalahan berkas', 20]),
      ind(4, 'Ketertiban Administrasi Agunan, BAST & Register Brankas', 20, ['< 90% tertib', 8], ['90% - 98% tertib', 14], ['100% tertib & akurat', 20]),
      ind(5, 'Kontrol Peminjaman & Pengembalian Dokumen (≤ 5 Hari Kerja)', 15, ['> 2 keterlambatan', 5], ['1 - 2 keterlambatan', 10], ['0 keterlambatan', 15]),
      ind(6, 'Rekonsiliasi Asuransi Kredit & Administrasi Roya/Pelunasan', 10, ['Tertunda', 4], ['Sebagian selesai', 7], ['100% tuntas tepat waktu', 10]),
      ind(7, 'Ketepatan Pelaporan Portofolio Kredit Berkala', 10, ['Sering telat', 4], ['1x telat', 7], ['Selalu tepat waktu', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Kesalahan Dokumen Akad / Data Agunan / Asuransi', ['0 kali', 0], ['1 - 3 kali', 5], ['> 3 kali', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  KASUBAG_OPS_CABANG: {
    divisi: 'OPERASIONAL CABANG',
    penilaiJabatan: 'PIMPINAN CABANG',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Pengawasan Transaksi Harian & Zero Selisih Kas Cabang', 20, ['> 2 insiden', 8], ['1 - 2 insiden', 14], ['0 insiden / akurat', 20]),
      ind(3, 'Kecepatan Penerbitan RAB Wilayah Cabang (RAB-CPD)', 15, ['Sering tertunda', 5], ['1 - 2x terlambat', 10], ['100% tepat SLA', 15]),
      ind(4, 'Pengendalian Likuiditas & Distribusi Kas Kantor Kas Cabang', 15, ['Kurang optimal', 5], ['Cukup baik', 10], ['Sangat optimal', 15]),
      ind(5, 'Ketepatan Review Laporan Keuangan & Operasional Cabang', 15, ['Terlambat / revisi', 5], ['1x revisi ringan', 10], ['Akurat & tepat waktu', 15]),
      ind(6, 'Pengawasan Administrasi Kredit, Agunan & APU-PPT Cabang', 15, ['Ada temuan mayor', 5], ['Temuan minor', 10], ['Nihil temuan', 15]),
      ind(7, 'Pembinaan & Evaluasi Kinerja CS, Teller & Admin Kredit', 10, ['Belum rutin', 4], ['Cukup rutin', 7], ['Rutin & terdokumentasi', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Temuan Audit / Kesalahan Otorisasi / Selisih Pembukuan', ['0 kali', 0], ['1 - 2 kali', 5], ['> 2 kali', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  KASUBAG_OPS_PUSAT: {
    divisi: 'OPERASIONAL PUSAT',
    penilaiJabatan: 'KEPALA BAGIAN OPERASIONAL',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Pengawasan Transaksi, Otorisasi & Layanan Kantor Pusat', 20, ['> 2 insiden', 8], ['1 - 2 insiden', 14], ['0 insiden / optimal', 20]),
      ind(3, 'Pengendalian Likuiditas & Distribusi Kas Wilayah Pusat 1 & 2', 20, ['Kurang optimal', 8], ['Cukup baik', 14], ['Sangat optimal', 20]),
      ind(4, 'Pengawasan Pencairan Kredit & Ketertiban Brankas Agunan Pusat', 15, ['Ada kekurangan', 5], ['Cukup tertib', 10], ['100% tertib & aman', 15]),
      ind(5, 'Koordinasi Penyelesaian RAB, Bank Penampung & Pos Titipan', 15, ['Ada pos gantung', 5], ['Tuntas sebagian', 10], ['100% klir tepat waktu', 15]),
      ind(6, 'Monitoring Kepatuhan APU-PPT & Penyelesaian Pengaduan', 10, ['Ada keterlambatan', 4], ['Cukup baik', 7], ['100% sesuai SLA', 10]),
      ind(7, 'Review Laporan Harian & Pembinaan Pegawai Operasional Pusat', 10, ['Belum rutin', 4], ['Cukup rutin', 7], ['Rutin & terdokumentasi', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Temuan Audit / Kesalahan Otorisasi / Selisih Kas', ['0 kali', 0], ['1 - 2 kali', 5], ['> 2 kali', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  KEPALA_KAS: {
    divisi: 'OPERASIONAL & BISNIS KANTOR KAS',
    penilaiJabatan: 'KABAG OPERASIONAL / PIMPINAN CABANG',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Pencapaian Target Kredit & Dana Wilayah Kantor Kas', 20, ['< 75% target', 8], ['75% - 99% target', 14], ['≥ 100% target', 20]),
      ind(3, 'Pengendalian Kualitas Kredit / NPL Kantor Kas', 15, ['NPL naik > 0.5%', 5], ['NPL stabil', 10], ['NPL turun / < 3%', 15]),
      ind(4, 'Ketepatan Verifikasi Checker RAB & Otorisasi Transaksi Kas', 15, ['Ada kesalahan', 5], ['1x keterlambatan', 10], ['100% akurat & cepat', 15]),
      ind(5, 'Pengawasan Fisik Kas Akhir Hari & Surat Berharga Dana', 15, ['Ada selisih', 5], ['Minor', 10], ['Zero selisih', 15]),
      ind(6, 'Monitoring Kunjungan Collecting MO & Penanganan Keluhan', 15, ['Kurang rutin', 5], ['Cukup rutin', 10], ['Rutin & efektif', 15]),
      ind(7, 'Kepatuhan SOP, APU-PPT & Laporan Bulanan Kantor Kas', 10, ['Ada temuan', 4], ['Temuan minor', 7], ['Nihil temuan', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Kesalahan Otorisasi / Verifikasi RAB / Temuan Kas', ['0 kali', 0], ['1 - 2 kali', 5], ['> 2 kali', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  KASUBAG_KREDIT: {
    divisi: 'PERKREDITAN',
    penilaiJabatan: 'KABAG MARKETING / PIMPINAN CABANG / DIREKSI',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Pencapaian Target Realisasi Kredit Wilayah', 25, ['< 75% target', 10], ['75% - 99% target', 18], ['≥ 100% target', 25]),
      ind(3, 'Kualitas Analisa 5C & Verifikasi Taksasi Agunan', 20, ['Banyak catatan', 8], ['1 - 2 catatan', 14], ['Prudent & akurat', 20]),
      ind(4, 'Pengendalian Kolektibilitas & Pencegahan Kredit Macet (NPL)', 20, ['NPL meningkat', 8], ['NPL terkendali', 14], ['NPL menurun / < 3%', 20]),
      ind(5, 'Kecepatan SLA Komite Kredit & Verifikasi Checker RAB', 15, ['Sering tertunda', 5], ['Cukup tepat', 10], ['100% tepat SLA', 15]),
      ind(6, 'Pembinaan MO & Ketertiban Laporan Portofolio Kredit', 10, ['Kurang rutin', 4], ['Cukup rutin', 7], ['Rutin & efektif', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Kredit Bermasalah Dini (Early Default) / Salah Verifikasi', ['0 kasus', 0], ['1 - 2 kasus', 5], ['> 2 kasus', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  KABAG_MARKETING: {
    divisi: 'BISNIS & MARKETING',
    penilaiJabatan: 'DIREKTUR BISNIS / DIREKTUR UTAMA',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Pencapaian Target Ekspansi Kredit Konsolidasi Wilayah', 25, ['< 75% target', 10], ['75% - 99% target', 18], ['≥ 100% target', 25]),
      ind(3, 'Pencapaian Target Penghimpunan Dana (Tabungan & Deposito)', 20, ['< 75% target', 8], ['75% - 99% target', 14], ['≥ 100% target', 20]),
      ind(4, 'Pengendalian Rasio NPL & Efektivitas Collecting Tim MO', 20, ['NPL > 5%', 8], ['NPL 3% - 5%', 14], ['NPL < 3%', 20]),
      ind(5, 'Efektivitas Konversi Pipeline & Program Promosi', 15, ['< 50% konversi', 5], ['50% - 75%', 10], ['> 75% konversi', 15]),
      ind(6, 'Pembinaan, Ranking & Evaluasi Kinerja Tim MO & FO', 10, ['Belum rutin', 4], ['Cukup rutin', 7], ['Rutin & berdampak', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Pelanggaran SOP Pemasaran / Penyimpangan Limit', ['0 kasus', 0], ['1 kasus', 5], ['> 1 kasus', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  KABAG_OPERASIONAL: {
    divisi: 'OPERASIONAL',
    penilaiJabatan: 'DIREKTUR OPERASIONAL / DIREKTUR UTAMA',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Kelancaran Operasional & SLA Layanan Seluruh Kantor', 20, ['Banyak gangguan', 8], ['Cukup lancar', 14], ['Sangat lancar', 20]),
      ind(3, 'Pengendalian Likuiditas, Cash Ratio & Distribusi Kas', 20, ['Kurang optimal', 8], ['Cukup aman', 14], ['Optimal & sehat', 20]),
      ind(4, 'Ketepatan & Akurasi Laporan Keuangan & Regulator', 20, ['Terlambat/revisi', 8], ['1x revisi ringan', 14], ['100% akurat & tepat', 20]),
      ind(5, 'Pengawasan Agunan, Sistem TI & Efisiensi Biaya Operasional', 15, ['Ada temuan', 5], ['Cukup baik', 10], ['Sangat terkendali', 15]),
      ind(6, 'Kepatuhan APU-PPT, Pelindungan Konsumen & Tindak Lanjut Audit', 15, ['< 80% tuntas', 5], ['80% - 95%', 10], ['100% tuntas', 15]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Temuan Audit Mayor / Kesalahan Otorisasi Operasional', ['0 temuan', 0], ['1 temuan', 5], ['> 1 temuan', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  PIMPINAN_CABANG: {
    divisi: 'KANTOR CABANG',
    penilaiJabatan: 'DIREKSI',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Pencapaian Target Laba & Pertumbuhan Bisnis Cabang', 25, ['< 75% RBB', 10], ['75% - 99% RBB', 18], ['≥ 100% RBB', 25]),
      ind(3, 'Pengendalian Kualitas Aset & Rasio NPL Cabang', 20, ['NPL > 5%', 8], ['NPL 3% - 5%', 14], ['NPL < 3%', 20]),
      ind(4, 'Efisiensi Biaya Operasional (BOPO) & Likuiditas Cabang', 15, ['Melebihi anggaran', 5], ['Sesuai anggaran', 10], ['Lebih efisien', 15]),
      ind(5, 'Kepatuhan SOP, APU-PPT & Tindak Lanjut Temuan SPI/OJK', 15, ['< 80% tuntas', 5], ['80% - 95%', 10], ['100% tuntas', 15]),
      ind(6, 'Kepemimpinan & Pembinaan SDM Cabang + Kantor Kas', 15, ['Kurang efektif', 5], ['Cukup efektif', 10], ['Sangat efektif', 15]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Temuan Kepatuhan / Pelanggaran Kewenangan Cabang', ['0 kasus', 0], ['1 kasus', 5], ['> 1 kasus', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  KASUBAG_REMEDIAL: {
    divisi: 'REMEDIAL & PENYELAMATAN KREDIT',
    penilaiJabatan: 'DIREKSI / KABAG MARKETING',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Pencapaian Target Recovery NPL & Kredit Hapus Buku', 25, ['< 70% target', 10], ['70% - 99% target', 18], ['≥ 100% target', 25]),
      ind(3, 'Penurunan Kolektibilitas Bermasalah (Kol 3, 4, 5)', 20, ['Meningkat', 8], ['Stabil', 14], ['Menurun signifikan', 20]),
      ind(4, 'Pengelolaan Klaim Penjaminan & Angsuran Subrogasi', 20, ['Tertunda', 8], ['Sebagian berjalan', 14], ['Tertib & optimal', 20]),
      ind(5, 'Ketepatan Penerbitan SP1/SP2/SP3, Negosiasi & Restrukturisasi', 15, ['Kurang tertib', 5], ['Cukup tertib', 10], ['100% sesuai jadwal', 15]),
      ind(6, 'Rekonsiliasi Recovery & Laporan Remedial Bulanan', 10, ['Ada selisih', 4], ['Minor', 7], ['Akurat & tepat waktu', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Kesalahan Pencatatan Subrogasi / Kedaluwarsa Klaim', ['0 kasus', 0], ['1 kasus', 5], ['> 1 kasus', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  AKUNTING_PUSAT: {
    divisi: 'AKUNTANSI & KEUANGAN',
    penilaiJabatan: 'KEPALA BAGIAN OPERASIONAL / DIREKSI',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Akurasi & Ketepatan Waktu Laporan Keuangan Bulanan', 25, ['Terlambat/revisi', 10], ['1x revisi ringan', 18], ['100% akurat & tepat', 25]),
      ind(3, 'Kecepatan Penerbitan Nomor RAB Wilayah Pusat (RAB-PST)', 15, ['Sering tertunda', 5], ['1 - 2x terlambat', 10], ['100% tepat SLA', 15]),
      ind(4, 'Rekonsiliasi Rekening Bank Penampung & Antar Kantor (RAK)', 20, ['Ada selisih gantung', 8], ['Tuntas sebagian', 14], ['100% klir & cocok', 20]),
      ind(5, 'Ketepatan Perhitungan & Pelaporan Pajak serta Laporan OJK/BI', 20, ['Terlambat / denda', 6], ['Tepat dgn revisi', 14], ['100% akurat & tepat', 20]),
      ind(6, 'Kontrol Jurnal Harian, Pos Titipan & PPAP/Subrogasi', 10, ['Kurang rapi', 4], ['Cukup rapi', 7], ['Sangat tertib', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Kesalahan Jurnal / Salah Hitung Pajak / Salah Nomor RAB', ['0 kali', 0], ['1 - 2 kali', 5], ['> 2 kali', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  SPI: {
    divisi: 'SATUAN PENGAWAS INTERN (SPI)',
    penilaiJabatan: 'DIREKTUR UTAMA',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Realisasi Program Kerja Audit (PKAT) Bulanan', 25, ['< 75% jadwal', 10], ['75% - 99% jadwal', 18], ['100% terealisasi', 25]),
      ind(3, 'Kualitas Kertas Kerja Audit & Rekomendasi Perbaikan', 20, ['Kurang tajam', 8], ['Cukup baik', 14], ['Komprehensif & akurat', 20]),
      ind(4, 'Pemantauan Kepatuhan Transaksi, RAB, Agunan & Subrogasi', 20, ['Kurang rutin', 8], ['Cukup rutin', 14], ['Rutin & menyeluruh', 20]),
      ind(5, 'Monitoring Tindak Lanjut Temuan Audit Unit Kerja', 15, ['< 70% terpantau', 5], ['70% - 90%', 10], ['100% terpantau', 15]),
      ind(6, 'Ketepatan Penyampaian Laporan Hasil Pengawasan ke Dirut', 10, ['Sering telat', 4], ['1x telat', 7], ['Selalu tepat waktu', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Kertas Kerja Tidak Lengkap / Pelanggaran Kerahasiaan Audit', ['0 kali', 0], ['1 kali', 5], ['> 1 kali', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  STAF_LEGAL: {
    divisi: 'LEGAL & KEPATUHAN',
    penilaiJabatan: 'KABAG KEPATUHAN / KABAG OPERASIONAL',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Akurasi Pemeriksaan Legalitas Agunan & Dokumen Kredit', 25, ['> 2 revisi', 10], ['1 - 2 revisi', 18], ['100% akurat', 25]),
      ind(3, 'Kecepatan Penyusunan PK, Addendum, Somasi & SKMHT/HT', 20, ['Sering tertunda', 8], ['Cukup tepat', 14], ['100% tepat SLA', 20]),
      ind(4, 'Monitoring Covernote Notaris / PPAT Jatuh Tempo', 20, ['Ada lewat batas', 8], ['Sebagian terpantau', 14], ['100% terkendali', 20]),
      ind(5, 'Dukungan Hukum Penanganan Kredit Macet & Lelang', 15, ['Kurang responsif', 5], ['Cukup baik', 10], ['Sangat responsif', 15]),
      ind(6, 'Ketertiban Register & Arsip Dokumen Hukum / Perizinan', 10, ['Kurang tertib', 4], ['Cukup tertib', 7], ['100% tertib', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Cacat Hukum Dokumen / Covernote Terlewat', ['0 kasus', 0], ['1 kasus', 5], ['> 1 kasus', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  STAF_IT: {
    divisi: 'TEKNOLOGI INFORMASI (IT)',
    penilaiJabatan: 'KEPALA BAGIAN OPERASIONAL',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Uptime Sistem CBS, Aplikasi Monitoring & Jaringan 14 Kantor', 25, ['< 95% uptime', 10], ['95% - 98.9%', 18], ['≥ 99% uptime', 25]),
      ind(3, 'Kecepatan Penanganan Tiket Helpdesk / Gangguan User', 20, ['> 4 jam', 8], ['1 - 4 jam', 14], ['< 1 jam / responsif', 20]),
      ind(4, 'Kedisiplinan Backup Database Harian & Uji Restore', 20, ['Pernah terlewat', 6], ['Rutin tanpa uji', 14], ['100% rutin & teruji', 20]),
      ind(5, 'Keamanan Akses User, Antivirus & Pemeliharaan Hardware', 15, ['Ada celah', 5], ['Cukup aman', 10], ['Sangat terjaga', 15]),
      ind(6, 'Dokumentasi Sistem & Laporan Bulanan Insiden TI', 10, ['Tidak lengkap', 4], ['Cukup lengkap', 7], ['Lengkap & tepat waktu', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Kelalaian Backup / Salah Konfigurasi Akses / Downtime', ['0 insiden', 0], ['1 insiden', 5], ['> 1 insiden', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  STAF_UMUM: {
    divisi: 'UMUM & LOGISTIK',
    penilaiJabatan: 'KEPALA BAGIAN OPERASIONAL',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Ketersediaan & Distribusi ATK, Formulir & Cetakan 14 Kantor', 20, ['Sering kosong', 8], ['Cukup tersedia', 14], ['100% tersedia tepat', 20]),
      ind(3, 'Pemeliharaan Gedung, AC, Genset & Kendaraan Operasional', 20, ['Banyak tertunda', 8], ['Cukup terawat', 14], ['Sangat terawat', 20]),
      ind(4, 'Ketepatan Pembayaran Utilitas (Listrik, Air, Internet, Sewa)', 20, ['Pernah telat', 6], ['1x hampir telat', 14], ['100% tepat waktu', 20]),
      ind(5, 'Pengelolaan Inventaris Aset Tetap & Pengadaan Efisien', 15, ['Data belum update', 5], ['Cukup update', 10], ['Akurat & efisien', 15]),
      ind(6, 'Koordinasi Kebersihan (OB) & Keamanan (Satpam) Kantor', 15, ['Kurang terpantau', 5], ['Cukup baik', 10], ['Sangat baik', 15]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Keterlambatan Tagihan / Selisih Stok Logistik & Aset', ['0 kali', 0], ['1 - 2 kali', 5], ['> 2 kali', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  KABAG_KEPATUHAN: {
    divisi: 'KEPATUHAN & MANAJEMEN RISIKO',
    penilaiJabatan: 'DIREKTUR YANG MEMBAWAHKAN FUNGSI KEPATUHAN',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Ketepatan Pelaporan Regulator (OJK, PPATK, LPS) Tanpa Sanksi', 25, ['Ada denda/telat', 8], ['Revisi minor', 18], ['100% tepat & nihil denda', 25]),
      ind(3, 'Efektivitas Uji Kepatuhan Kebijakan, SOP & Produk Baru', 20, ['Kurang lengkap', 8], ['Cukup baik', 14], ['Komprehensif', 20]),
      ind(4, 'Pengawasan Implementasi APU-PPT & PPPSPM', 20, ['Ada kelemahan', 8], ['Cukup efektif', 14], ['Sangat efektif', 20]),
      ind(5, 'Monitoring Tindak Lanjut Komitmen Pengawasan OJK', 15, ['< 80% tuntas', 5], ['80% - 95%', 10], ['100% tuntas', 15]),
      ind(6, 'Sosialisasi Budaya Kepatuhan & Tata Kelola (GCG)', 10, ['Belum rutin', 4], ['Cukup rutin', 7], ['Rutin & berdampak', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Sanksi Regulator / Keterlambatan Laporan Wajib', ['0 kasus', 0], ['1 kasus', 5], ['> 1 kasus', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  STAF_KEPATUHAN: {
    divisi: 'KEPATUHAN & MANAJEMEN RISIKO',
    penilaiJabatan: 'KABAG KEPATUHAN',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Ketepatan Penyiapan Data Pelaporan OJK, PPATK & LPS', 25, ['Sering revisi', 10], ['1x revisi ringan', 18], ['100% akurat & tepat', 25]),
      ind(3, 'Pelaksanaan Uji Kepatuhan (Checklist SOP) Unit Kerja', 20, ['< 75% jadwal', 8], ['75% - 95%', 14], ['100% terealisasi', 20]),
      ind(4, 'Verifikasi Data KYC/CDD, DTTOT & Transaksi Mencurigakan', 20, ['Kurang teliti', 8], ['Cukup baik', 14], ['Sangat teliti', 20]),
      ind(5, 'Pemutakhiran Register Regulasi POJK/SEOJK & Matriks Komitmen', 15, ['Tertunda', 5], ['Cukup update', 10], ['Selalu mutakhir', 15]),
      ind(6, 'Ketertiban Arsip Kertas Kerja & Bukti Kirim Laporan', 10, ['Kurang rapi', 4], ['Cukup rapi', 7], ['100% tertib', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Kesalahan Data Laporan Regulator / Uji Kepatuhan', ['0 kali', 0], ['1 - 2 kali', 5], ['> 2 kali', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  KABAG_AUDIT_INTERNAL_SAF: {
    divisi: 'AUDIT INTERNAL & ANTI-FRAUD (SAF)',
    penilaiJabatan: 'DIREKTUR UTAMA',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Pencapaian Realisasi Program Kerja Audit Tahunan (PKAT)', 25, ['< 75% PKAT', 10], ['75% - 99%', 18], ['100% terealisasi', 25]),
      ind(3, 'Efektivitas Deteksi Dini & Penerapan Strategi Anti-Fraud (SAF)', 20, ['Kurang optimal', 8], ['Cukup efektif', 14], ['Sangat efektif', 20]),
      ind(4, 'Kualitas Laporan Hasil Audit (LHA) & Rekomendasi Strategis', 20, ['Standar', 8], ['Baik', 14], ['Sangat tajam & solutif', 20]),
      ind(5, 'Tingkat Penyelesaian Tindak Lanjut Temuan (MTT)', 15, ['< 75% tuntas', 5], ['75% - 90%', 10], ['> 90% tuntas', 15]),
      ind(6, 'Supervisi Tim Staf Audit & Pelaporan Berkala ke OJK/Dirut', 10, ['Kurang optimal', 4], ['Cukup baik', 7], ['Sangat baik', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Audit Terlewat / Pelanggaran Independensi & Kerahasiaan', ['0 kasus', 0], ['1 kasus', 5], ['> 1 kasus', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  STAF_AUDIT_SAF: {
    divisi: 'AUDIT INTERNAL & ANTI-FRAUD (SAF)',
    penilaiJabatan: 'KABAG AUDIT INTERNAL & SAF',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir', maxNilai: 10, options: HADIR_OPT },
      ind(2, 'Pelaksanaan Uji Petik Transaksi, Berkas Kredit & Cash Opname', 25, ['< 80% target', 10], ['80% - 95%', 18], ['100% tuntas', 25]),
      ind(3, 'Ketelitian Deteksi Red Flags & Anomali Transaksi (SAF)', 20, ['Kurang tajam', 8], ['Cukup baik', 14], ['Sangat teliti', 20]),
      ind(4, 'Kelengkapan & Kerapian Kertas Kerja Pemeriksaan (KKP)', 20, ['Banyak revisi', 8], ['1 - 2 revisi', 14], ['Lengkap & akurat', 20]),
      ind(5, 'Verifikasi Bukti Tindak Lanjut Temuan Unit Kerja', 15, ['Tertunda', 5], ['Cukup tepat', 10], ['Tepat & objektif', 15]),
      ind(6, 'Ketepatan Penyusunan Draft LHA & Arsip Audit', 10, ['Sering telat', 4], ['1x telat', 7], ['Selalu tepat waktu', 10]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Kesalahan Temuan KKP / Kebocoran Informasi Audit', ['0 kali', 0], ['1 kali', 5], ['> 1 kali', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  SATPAM: {
    divisi: 'UMUM & KEAMANAN',
    penilaiJabatan: 'STAF UMUM / KASUBAG OPERASIONAL',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir & pergantian shift', maxNilai: 15, options: [
        { label: 'Full / 0 kali terlambat', nilai: 15 },
        { label: '1 - 3 kali terlambat', nilai: 7 },
        { label: '> 3 kali terlambat', nilai: 0 },
      ] },
      ind(2, 'Kesiapsiagaan Pengamanan Area Kantor, Brankas & Parkir', 25, ['Kurang sigap', 10], ['Cukup sigap', 18], ['Sangat sigap / 0 insiden', 25]),
      ind(3, 'Pelayanan Prima Satpam (Buka Pintu, Salam, Arahkan Antrean)', 20, ['Kurang ramah', 8], ['Cukup baik', 14], ['Sangat ramah & proaktif', 20]),
      ind(4, 'Kedisiplinan Patroli Keliling, Cek CCTV & Buku Mutasi Jaga', 20, ['Sering terlewat', 8], ['Cukup rutin', 14], ['100% rutin & lengkap', 20]),
      ind(5, 'Kerapian Seragam, Atribut & Pengawalan Kas/Kunci', 20, ['Kurang rapi', 8], ['Cukup rapi', 14], ['Sangat rapi & disiplin', 20]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Lalai Jaga / Insiden Keamanan / Tidak Isi Buku Mutasi', ['0 kali', 0], ['1 - 2 kali', 5], ['> 2 kali', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },

  OB: {
    divisi: 'UMUM & KEBERSIHAN',
    penilaiJabatan: 'STAF UMUM / KASUBAG OPERASIONAL',
    indikatorPekerjaan: [
      { no: 1, nama: 'Ketepatan waktu hadir sebelum jam buka layanan', maxNilai: 15, options: [
        { label: 'Full / 0 kali terlambat', nilai: 15 },
        { label: '1 - 3 kali terlambat', nilai: 7 },
        { label: '> 3 kali terlambat', nilai: 0 },
      ] },
      ind(2, 'Kebersihan Area Layanan, Meja Kerja, Kaca & Lantai', 25, ['Kurang bersih', 10], ['Cukup bersih', 18], ['Sangat bersih & rapi', 25]),
      ind(3, 'Kebersihan Toilet, Pantry & Area Parkir/Halaman', 20, ['Kurang terjaga', 8], ['Cukup terjaga', 14], ['Selalu bersih & wangi', 20]),
      ind(4, 'Kecepatan Layanan Pantry, Fotokopi & Pengantaran Berkas Internal', 20, ['Kurang sigap', 8], ['Cukup sigap', 14], ['Sangat sigap & tepat', 20]),
      ind(5, 'Perawatan Peralatan Kebersihan, Kontrol Lampu/AC & Penguncian', 20, ['Pernah lupa', 8], ['Cukup tertib', 14], ['100% tertib & hemat energi', 20]),
    ],
    indikatorKesalahan: [
      KESALAHAN_TERLAMBAT,
      errInd(2, 'Komplain Kebersihan / Lupa Matikan AC & Lampu', ['0 kali', 0], ['1 - 2 kali', 5], ['> 2 kali', 10]),
      KESALAHAN_LAPORAN,
    ],
    penilaianAtasan: STANDARD_PENILAIAN_ATASAN,
  },
};
