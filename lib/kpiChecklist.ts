import { getKantorGroup } from '@/lib/kantor';
import { getDaysInMonth, getNationalHolidayName, HARI_SHORT } from '@/lib/hariLiburIndonesia';
import { EXTRA_CHECKLIST_DATA } from './kpiChecklistExtra';

export type KategoriRoleKey =
  | 'CS_MO'
  | 'CS'
  | 'MO'
  | 'FO'
  | 'KASUBAG_OPS_PUSAT'
  | 'KASUBAG_OPS_CABANG'
  | 'TELLER'
  | 'ADMIN_KREDIT'
  | 'STAF_LEGAL'
  | 'STAF_IT'
  | 'STAF_UMUM'
  | 'STAF_KEPATUHAN'
  | 'STAF_AUDIT_SAF'
  | 'SATPAM'
  | 'OB'
  | 'KEPALA_KAS'
  | 'KASUBAG_KREDIT'
  | 'KABAG_MARKETING'
  | 'KABAG_OPERASIONAL'
  | 'KABAG_KEPATUHAN'
  | 'KABAG_AUDIT_INTERNAL_SAF'
  | 'PIMPINAN_CABANG'
  | 'KASUBAG_REMEDIAL'
  | 'AKUNTING_PUSAT'
  | 'SPI';
export type PeriodeTipeKey = 'HARIAN' | 'MINGGUAN' | 'BULANAN' | 'SEMESTERAN' | 'TAHUNAN';

export type ChecklistActivity = {
  no: number;
  kegiatan: string;
  uraian: string;
  output: string;
};

export const KATEGORI_ROLE_META: Record<
  KategoriRoleKey,
  { key: KategoriRoleKey; label: string; titleSuffix: string }
> = {
  CS_MO: { key: 'CS_MO', label: 'CS + MO (CS Cabang)', titleSuffix: 'CS + MO (CS CABANG)' },
  CS: { key: 'CS', label: 'CS (Customer Service)', titleSuffix: 'CUSTOMER SERVICE (CS)' },
  MO: { key: 'MO', label: 'MO (Marketing Officer)', titleSuffix: 'MARKETING OFFICER (MO)' },
  FO: { key: 'FO', label: 'FO (Funding Officer)', titleSuffix: 'FUNDING OFFICER (FO)' },
  TELLER: { key: 'TELLER', label: 'Teller', titleSuffix: 'TELLER' },
  ADMIN_KREDIT: { key: 'ADMIN_KREDIT', label: 'Admin Kredit', titleSuffix: 'ADMIN KREDIT' },
  STAF_LEGAL: { key: 'STAF_LEGAL', label: 'Staf Legal', titleSuffix: 'STAF LEGAL' },
  STAF_IT: { key: 'STAF_IT', label: 'Staf IT', titleSuffix: 'STAF IT' },
  STAF_UMUM: { key: 'STAF_UMUM', label: 'Staf Umum', titleSuffix: 'STAF UMUM' },
  STAF_KEPATUHAN: { key: 'STAF_KEPATUHAN', label: 'Staf Kepatuhan', titleSuffix: 'STAF KEPATUHAN' },
  STAF_AUDIT_SAF: { key: 'STAF_AUDIT_SAF', label: 'Staf Audit & SAF', titleSuffix: 'STAF AUDIT & SAF' },
  SATPAM: { key: 'SATPAM', label: 'Satpam', titleSuffix: 'SATPAM / SECURITY' },
  OB: { key: 'OB', label: 'OB (Office Boy)', titleSuffix: 'OFFICE BOY (OB)' },
  KASUBAG_OPS_PUSAT: {
    key: 'KASUBAG_OPS_PUSAT',
    label: 'Kasubag Ops Pusat',
    titleSuffix: 'KASUBAG OPERASIONAL PUSAT',
  },
  KASUBAG_OPS_CABANG: {
    key: 'KASUBAG_OPS_CABANG',
    label: 'Kasubag Ops Cabang',
    titleSuffix: 'KASUBAG OPERASIONAL CABANG',
  },
  KEPALA_KAS: { key: 'KEPALA_KAS', label: 'Kepala Kas', titleSuffix: 'KEPALA KANTOR KAS' },
  KASUBAG_KREDIT: { key: 'KASUBAG_KREDIT', label: 'Kasubag Kredit', titleSuffix: 'KASUBAG KREDIT' },
  KABAG_MARKETING: { key: 'KABAG_MARKETING', label: 'Kabag Marketing', titleSuffix: 'KABAG MARKETING' },
  KABAG_OPERASIONAL: { key: 'KABAG_OPERASIONAL', label: 'Kabag Operasional', titleSuffix: 'KABAG OPERASIONAL' },
  KABAG_KEPATUHAN: { key: 'KABAG_KEPATUHAN', label: 'Kabag Kepatuhan', titleSuffix: 'KABAG KEPATUHAN' },
  KABAG_AUDIT_INTERNAL_SAF: {
    key: 'KABAG_AUDIT_INTERNAL_SAF',
    label: 'Kabag Audit Internal & SAF',
    titleSuffix: 'KABAG AUDIT INTERNAL & SAF',
  },
  PIMPINAN_CABANG: { key: 'PIMPINAN_CABANG', label: 'Pimpinan Cabang', titleSuffix: 'PIMPINAN CABANG' },
  KASUBAG_REMEDIAL: { key: 'KASUBAG_REMEDIAL', label: 'Kasubag Remedial', titleSuffix: 'KASUBAG REMEDIAL' },
  AKUNTING_PUSAT: { key: 'AKUNTING_PUSAT', label: 'Akunting Pusat', titleSuffix: 'AKUNTING PUSAT' },
  SPI: { key: 'SPI', label: 'SPI', titleSuffix: 'SATUAN PENGAWAS INTERN (SPI)' },
};

export const PERIODE_TIPE_META: Record<PeriodeTipeKey, { key: PeriodeTipeKey; label: string }> = {
  HARIAN: { key: 'HARIAN', label: 'Harian' },
  MINGGUAN: { key: 'MINGGUAN', label: 'Mingguan' },
  BULANAN: { key: 'BULANAN', label: 'Bulanan' },
  SEMESTERAN: { key: 'SEMESTERAN', label: 'Semesteran' },
  TAHUNAN: { key: 'TAHUNAN', label: 'Tahunan' },
};

export const BULAN_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export type PeriodColumn = {
  key: number;
  label: string;
  dayShort?: string;
  isSunday?: boolean;
  holidayName?: string;
  isOffDay?: boolean;
};

export function getPeriodColumns(
  periode: PeriodeTipeKey,
  tahun: number,
  bulan: number = 1
): PeriodColumn[] {
  switch (periode) {
    case 'HARIAN': {
      const daysCount = getDaysInMonth(tahun, bulan);
      return Array.from({ length: daysCount }, (_, i) => {
        const dayNum = i + 1;
        const dow = new Date(tahun, bulan - 1, dayNum).getDay();
        const isSunday = dow === 0;
        const holidayName = getNationalHolidayName(tahun, bulan, dayNum);
        return {
          key: dayNum,
          label: String(dayNum),
          dayShort: HARI_SHORT[dow],
          isSunday,
          holidayName,
          isOffDay: isSunday || Boolean(holidayName),
        };
      });
    }
    case 'MINGGUAN':
      return Array.from({ length: 5 }, (_, i) => ({ key: i + 1, label: `Minggu ${i + 1}` }));
    case 'BULANAN':
      return BULAN_NAMES.map((name, i) => ({ key: i + 1, label: name }));
    case 'SEMESTERAN':
      return [
        { key: 1, label: 'Semester I' },
        { key: 2, label: 'Semester II' },
      ];
    case 'TAHUNAN':
      return [{ key: 1, label: `Tahun ${tahun}` }];
  }
}

export function getDefaultChecklistKategori(
  userRole: string | null | undefined,
  userKantor?: string | null,
  userSubKantor?: string | null
): KategoriRoleKey {
  const r = (userRole || '').toUpperCase();
  if (r === 'TELLER') return 'TELLER';
  if (r === 'FO') return 'FO';
  if (r === 'STAF_LEGAL') return 'STAF_LEGAL';
  if (r === 'STAF_IT') return 'STAF_IT';
  if (r === 'STAF_UMUM') return 'STAF_UMUM';
  if (r === 'STAF_KEPATUHAN') return 'STAF_KEPATUHAN';
  if (r === 'STAF_AUDIT_SAF') return 'STAF_AUDIT_SAF';
  if (r === 'SATPAM') return 'SATPAM';
  if (r === 'OB') return 'OB';
  if (r.includes('ADM_KREDIT')) return 'ADMIN_KREDIT';
  if (r === 'KEPALA_KAS') return 'KEPALA_KAS';
  if (r.includes('KASUBAG_KREDIT')) return 'KASUBAG_KREDIT';
  if (r.includes('KABAG_MARKETING')) return 'KABAG_MARKETING';
  if (r === 'KABAG_OPERASIONAL') return 'KABAG_OPERASIONAL';
  if (r === 'KABAG_KEPATUHAN') return 'KABAG_KEPATUHAN';
  if (r === 'KABAG_AUDIT_INTERNAL_SAF') return 'KABAG_AUDIT_INTERNAL_SAF';
  if (r === 'PIMPINAN_CABANG') return 'PIMPINAN_CABANG';
  if (r === 'KASUBAG_REMEDIAL') return 'KASUBAG_REMEDIAL';
  if (r === 'AKUNTING_PUSAT') return 'AKUNTING_PUSAT';
  if (r === 'SPI') return 'SPI';
  if (r === 'KASUBAG_PUSAT') return 'KASUBAG_OPS_PUSAT';
  if (r === 'KASUBAG_CABANG') return 'KASUBAG_OPS_CABANG';
  if (r.includes('KASUBAG')) {
    const isCabang =
      (userKantor || '').toUpperCase() === 'CABANG' ||
      getKantorGroup(userSubKantor) === 'CABANG';
    return isCabang ? 'KASUBAG_OPS_CABANG' : 'KASUBAG_OPS_PUSAT';
  }
  if (r === 'CS') {
    const isCabang =
      (userKantor || '').toUpperCase() === 'CABANG' ||
      getKantorGroup(userSubKantor) === 'CABANG';
    return isCabang ? 'CS_MO' : 'CS';
  }
  if (r === 'MO' || r === 'MARKETING' || r === 'AO') return 'MO';
  return 'MO';
}

export const CHECKLIST_DATA: Record<KategoriRoleKey, Record<PeriodeTipeKey, ChecklistActivity[]>> = {
  CS_MO: {
    HARIAN: [
      { no: 1, kegiatan: 'Pelayanan front office', uraian: 'Melayani kebutuhan nasabah dengan cepat, tepat, ramah dan sesuai standar layanan.', output: 'Register/rekap layanan dan catatan kendala' },
      { no: 2, kegiatan: 'Pembukaan, pemeliharaan dan penutupan rekening', uraian: 'Memeriksa identitas dan dokumen, input data, serta meneruskan proses untuk verifikasi/otorisasi pejabat berwenang.', output: 'Formulir dan checklist rekening' },
      { no: 3, kegiatan: 'Layanan informasi rekening', uraian: 'Memberikan informasi saldo, mutasi dan status pindah buku/transfer sesuai kewenangan.', output: 'Catatan layanan bila diperlukan' },
      { no: 4, kegiatan: 'Pengelolaan dokumen dan surat berharga dana', uraian: 'Mencatat persediaan buku tabungan/bilyet, dokumen diterima dan diserahkan, serta tanda terima.', output: 'Register surat berharga dan tanda terima' },
      { no: 5, kegiatan: 'Penanganan keluhan nasabah', uraian: 'Menerima keluhan, memberi solusi sesuai kewenangan, eskalasi kasus sulit dan mencatat tindak lanjut.', output: 'Register pengaduan dan status penyelesaian' },
      { no: 6, kegiatan: 'Referral kredit kepada MO/unit bisnis', uraian: 'Mengidentifikasi kebutuhan kredit nasabah dan meneruskan prospek kepada petugas bisnis.', output: 'Log referral kredit' },
      { no: 7, kegiatan: 'Prospecting dan pemasaran kredit sebagai MO', uraian: 'Menghubungi calon debitur dari lingkungan sekitar, jaringan nasabah, komunitas, pasar dan instansi; menggali kebutuhan pembiayaan.', output: 'Daftar prospek dan hasil komunikasi' },
      { no: 8, kegiatan: 'Investigasi awal calon debitur', uraian: 'Mengumpulkan informasi karakter, usaha, sumber penghasilan, potensi ekonomi, kemampuan membayar dan agunan; jadwalkan kunjungan lapangan.', output: 'Form kunjungan/hasil investigasi' },
      { no: 9, kegiatan: 'Kelengkapan berkas permohonan kredit', uraian: 'Mengumpulkan data debitur, usaha dan agunan; koordinasi SLIK/administrasi kredit sesuai alur internal.', output: 'Checklist dokumen calon debitur' },
      { no: 10, kegiatan: 'Monitoring debitur dan hubungan nasabah', uraian: 'Menghubungi/kunjungi debitur, memantau perkembangan usaha, jatuh tempo dan indikasi risiko; gali peluang top-up/referral secara prudent.', output: 'Log monitoring dan daftar tindak lanjut' },
      { no: 11, kegiatan: 'Cross-selling produk BPR', uraian: 'Menawarkan tabungan, deposito, kredit dan layanan lain sesuai kebutuhan dan ketentuan; tidak menjanjikan persetujuan di luar kewenangan.', output: 'Rekap penawaran dan konversi' },
      { no: 12, kegiatan: 'Administrasi dan keamanan kerja', uraian: 'Input data benar, menjaga kerahasiaan password/data nasabah, menata formulir, dokumen dan meja kerja.', output: 'Checklist penutupan meja/arsip' },
      { no: 13, kegiatan: 'Laporan harian CS-MO', uraian: 'Menyampaikan ringkasan layanan, rekening, keluhan, prospek, kunjungan, referral dan pipeline kredit kepada atasan.', output: 'Laporan harian CS-MO' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Review pipeline kredit', uraian: 'Memilah prospek baru, prospek ditindaklanjuti, aplikasi masuk, berkas kurang dan prospek tidak layak; tetapkan tindak lanjut.', output: 'Pipeline mingguan' },
      { no: 2, kegiatan: 'Kunjungan pemasaran dan monitoring', uraian: 'Melakukan kunjungan calon debitur/debitur dan lingkungan usaha sesuai rencana serta mencatat hasilnya.', output: 'Laporan kunjungan' },
      { no: 3, kegiatan: 'Follow-up referral dan aplikasi', uraian: 'Menindaklanjuti calon debitur, kelengkapan dokumen dan koordinasi dengan MO/Admin Kredit/Kasubag Marketing.', output: 'Daftar follow-up' },
      { no: 4, kegiatan: 'Review keluhan dan layanan', uraian: 'Mengidentifikasi keluhan berulang, waktu penyelesaian dan perbaikan layanan.', output: 'Rekap keluhan mingguan' },
      { no: 5, kegiatan: 'Rekonsiliasi administrasi dana', uraian: 'Memeriksa kesesuaian register surat berharga, formulir, tanda terima dan dokumen rekening.', output: 'Checklist pemeriksaan' },
      { no: 6, kegiatan: 'Evaluasi aktivitas pemasaran', uraian: 'Membandingkan aktivitas prospek, kunjungan, referral, pembukaan rekening dan realisasi terhadap target mingguan.', output: 'Rekap aktivitas dan capaian' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Rekap kinerja layanan', uraian: 'Menyusun jumlah layanan, pembukaan/penutupan rekening, keluhan, penyelesaian dan waktu layanan bila tersedia.', output: 'Laporan layanan bulanan' },
      { no: 2, kegiatan: 'Rekap kinerja pemasaran kredit', uraian: 'Menyajikan prospek, kunjungan, referral, aplikasi, realisasi kredit dan pipeline berdasarkan data aktual.', output: 'Laporan pemasaran kredit' },
      { no: 3, kegiatan: 'Monitoring debitur', uraian: 'Merekap debitur yang dimonitor, kondisi usaha, tunggakan/jatuh tempo dan indikasi penurunan kualitas untuk dieskalasi.', output: 'Laporan monitoring debitur' },
      { no: 4, kegiatan: 'Evaluasi target dan rencana aksi', uraian: 'Membandingkan capaian target dana/kredit/referral dengan target cabang; menyusun langkah perbaikan.', output: 'Evaluasi dan action plan' },
      { no: 5, kegiatan: 'Pemeriksaan arsip dan data nasabah', uraian: 'Memeriksa kelengkapan, ketertiban, kerahasiaan dan pembaruan data serta dokumen rekening/kredit yang menjadi tanggung jawab.', output: 'Checklist arsip' },
      { no: 6, kegiatan: 'Laporan APU-PPT dan kepatuhan layanan', uraian: 'Memastikan identifikasi nasabah dan proses layanan mengikuti ketentuan internal; eskalasi transaksi/indikasi tidak wajar sesuai prosedur.', output: 'Catatan eskalasi/kepatuhan' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Evaluasi portofolio prospek dan debitur', uraian: 'Menilai kualitas pipeline, keberlanjutan hubungan debitur, peluang bisnis dan risiko berdasarkan hasil monitoring.', output: 'Evaluasi semester CS-MO' },
      { no: 2, kegiatan: 'Evaluasi kualitas layanan', uraian: 'Mengidentifikasi tren keluhan, akar masalah dan usulan penyempurnaan standar layanan.', output: 'Kajian layanan semester' },
      { no: 3, kegiatan: 'Evaluasi efektivitas pemasaran', uraian: 'Menilai kanal prospek, tingkat konversi, produk yang diminati dan efektivitas kegiatan pemasaran.', output: 'Analisis pemasaran semester' },
      { no: 4, kegiatan: 'Pengembangan kompetensi', uraian: 'Mengikuti/menyusun kebutuhan pelatihan pelayanan prima, produk bank, APU-PPT dan dasar analisis/investigasi kredit.', output: 'Rencana/pencatatan pelatihan' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penyusunan rencana kerja CS-MO', uraian: 'Menyusun rencana aktivitas layanan, pemasaran kredit, referral, kunjungan dan target sesuai arahan atasan/RBB/RKA cabang.', output: 'Rencana kerja tahunan' },
      { no: 2, kegiatan: 'Evaluasi kinerja tahunan', uraian: 'Mengevaluasi target layanan, pemasaran, referral, kualitas administrasi dan tindak lanjut debitur.', output: 'Laporan evaluasi tahunan' },
      { no: 3, kegiatan: 'Penyempurnaan standar layanan dan pemasaran', uraian: 'Mengusulkan perbaikan alur layanan, administrasi, materi promosi dan strategi pencarian prospek.', output: 'Usulan perbaikan' },
      { no: 4, kegiatan: 'Inventarisasi dan penertiban dokumen', uraian: 'Melakukan pemeriksaan tahunan arsip, register surat berharga, formulir dan data yang dikelola sesuai kebijakan retensi.', output: 'Berita acara/checklist tahunan' },
    ],
  },

  KASUBAG_OPS_CABANG: {
    HARIAN: [
      { no: 1, kegiatan: 'Briefing dan pembagian tugas', uraian: 'Mengatur prioritas kerja CS, Teller dan Admin Kredit; memastikan kesiapan layanan dan petugas.', output: 'Catatan briefing/pembagian tugas' },
      { no: 2, kegiatan: 'Pengawasan transaksi dan layanan', uraian: 'Memantau aktivitas, produk dan transaksi operasional cabang serta menangani eskalasi masalah.', output: 'Checklist pengawasan harian' },
      { no: 3, kegiatan: 'Review kas dan likuiditas', uraian: 'Memantau posisi kas/likuiditas cabang dan kebutuhan kas; koordinasi pemenuhan sesuai kewenangan.', output: 'Posisi kas harian' },
      { no: 4, kegiatan: 'Review laporan operasional harian', uraian: 'Memeriksa laporan harian, pencatatan transaksi, kelengkapan dokumen dan anomali sebelum dilaporkan.', output: 'Paraf/review laporan' },
      { no: 5, kegiatan: 'Koordinasi proses kredit', uraian: 'Memastikan persyaratan administrasi lengkap sebelum pengikatan/pencairan; koordinasi unit bisnis dan Admin Kredit.', output: 'Daftar kendali pencairan' },
      { no: 6, kegiatan: 'Pengawasan APU-PPT dan perlindungan konsumen', uraian: 'Memantau penerapan ketentuan pada pelayanan/operasional dan memastikan keluhan dieskalasi sesuai prosedur.', output: 'Catatan monitoring' },
      { no: 7, kegiatan: 'Pengendalian biaya dan sarana', uraian: 'Memantau biaya operasional, kondisi sarana, perangkat TI dan keamanan data cabang.', output: 'Catatan biaya/insiden' },
      { no: 8, kegiatan: 'Koordinasi Kantor Kas', uraian: 'Menindaklanjuti laporan/masalah operasional jaringan Kantor Kas dan berkoordinasi dengan Kepala Kantor Kas/Kasubag Marketing.', output: 'Log koordinasi' },
      { no: 9, kegiatan: 'Pelaporan kepada Kepala Cabang', uraian: 'Menyampaikan isu, posisi likuiditas, transaksi, keluhan, kredit administrasi dan tindak lanjut penting.', output: 'Laporan harian ringkas' },
      { no: 10, kegiatan: 'Penerbitan & pengendalian RAB cabang', uraian: 'Memeriksa pengajuan RAB yang disetujui Checker wilayah cabang dan menerbitkan nomor RAB resmi (RAB-CPD).', output: 'Register penerbitan RAB cabang' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Rapat koordinasi operasional', uraian: 'Mengevaluasi pekerjaan CS, Teller, Admin Kredit, kendala layanan dan tindak lanjut minggu sebelumnya.', output: 'Notulen/daftar aksi' },
      { no: 2, kegiatan: 'Review transaksi dan kontrol internal', uraian: 'Melakukan sampling voucher, otorisasi, rekonsiliasi teller, transaksi koreksi dan akses sistem.', output: 'Kertas kerja pemeriksaan' },
      { no: 3, kegiatan: 'Monitoring likuiditas dan kas antar kantor', uraian: 'Meninjau tren kebutuhan kas, distribusi kas antar kantor dan kecukupan likuiditas.', output: 'Rekap likuiditas' },
      { no: 4, kegiatan: 'Monitoring keluhan nasabah', uraian: 'Meninjau keluhan masuk, status penyelesaian, akar masalah dan eskalasi.', output: 'Rekap pengaduan' },
      { no: 5, kegiatan: 'Pengawasan TI dan keamanan', uraian: 'Memeriksa kendala sistem, backup/akses sesuai prosedur dan tindak lanjut gangguan.', output: 'Log insiden TI' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Review laporan keuangan cabang', uraian: 'Memeriksa Neraca, Laba Rugi dan rinciannya serta konsistensi pencatatan sebelum disampaikan sesuai jadwal.', output: 'Lembar review laporan' },
      { no: 2, kegiatan: 'Penyusunan laporan operasional', uraian: 'Menghimpun, memeriksa dan menyampaikan laporan operasional/data pelaporan kepada Kepala Cabang/Kantor Pusat.', output: 'Laporan operasional bulanan' },
      { no: 3, kegiatan: 'Evaluasi kinerja pegawai operasional', uraian: 'Menilai kinerja CS, Teller dan Admin Kredit berdasarkan akurasi, layanan, ketepatan waktu dan kepatuhan.', output: 'Evaluasi pegawai' },
      { no: 4, kegiatan: 'Review likuiditas dan kas', uraian: 'Menganalisis posisi likuiditas, kebutuhan kas, transaksi kas antar kantor dan langkah antisipasi.', output: 'Analisis likuiditas' },
      { no: 5, kegiatan: 'Review biaya operasional dan pajak', uraian: 'Memantau biaya cabang serta kewajiban pajak dan pembayaran terkait sesuai jadwal/ketentuan.', output: 'Rekap biaya dan pajak' },
      { no: 6, kegiatan: 'Review APU-PPT dan pelindungan konsumen', uraian: 'Memeriksa pelaksanaan identifikasi nasabah, penanganan pengaduan dan tindak lanjut kepatuhan.', output: 'Laporan monitoring' },
      { no: 7, kegiatan: 'Koordinasi jaringan Kantor Kas', uraian: 'Mengumpulkan laporan operasional Kantor Kas dan memastikan isu/temuan ditindaklanjuti.', output: 'Rekap Kantor Kas' },
      { no: 8, kegiatan: 'Evaluasi target layanan dan perbaikan', uraian: 'Menilai mutu layanan, keluhan, produktivitas dan merumuskan tindakan korektif.', output: 'Action plan bulanan' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Evaluasi menyeluruh operasional cabang', uraian: 'Menilai efektivitas sistem/prosedur, transaksi, administrasi, pelaporan, likuiditas dan layanan.', output: 'Laporan evaluasi semester' },
      { no: 2, kegiatan: 'Evaluasi dan pengembangan SDM', uraian: 'Mengidentifikasi kebutuhan kompetensi CS, Teller dan Admin Kredit serta rencana pelatihan/rotasi untuk diajukan.', output: 'Matriks kompetensi' },
      { no: 3, kegiatan: 'Pemeriksaan dokumen dan pengendalian intern', uraian: 'Melakukan pemeriksaan berkala atas dokumen kredit/agunan, surat berharga, voucher dan arsip dengan dual custody.', output: 'Berita acara pemeriksaan' },
      { no: 4, kegiatan: 'Evaluasi risiko operasional dan TI', uraian: 'Mengkaji insiden, kelemahan kontrol, keamanan data dan rencana mitigasi bersama unit terkait.', output: 'Daftar risiko dan mitigasi' },
      { no: 5, kegiatan: 'Evaluasi perlindungan konsumen', uraian: 'Menilai tren pengaduan, kepatuhan standar layanan dan efektivitas penyelesaian.', output: 'Laporan evaluasi' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penyusunan rencana kerja operasional cabang', uraian: 'Membantu Kepala Cabang menyusun rencana pengembangan TI, akurasi pelaporan/pembukuan, standar layanan dan kompetensi SDM.', output: 'Rencana kerja operasional' },
      { no: 2, kegiatan: 'Evaluasi tahunan dan rekomendasi', uraian: 'Menyusun evaluasi kinerja operasional, pegawai, likuiditas, pengendalian dan pencapaian program.', output: 'Laporan tahunan' },
      { no: 3, kegiatan: 'Review sistem dan prosedur', uraian: 'Mengusulkan penyempurnaan SOP administrasi, layanan, transaksi, pelaporan, pengarsipan dan pengendalian.', output: 'Usulan penyempurnaan SOP' },
      { no: 4, kegiatan: 'Rencana kebutuhan sarana dan TI', uraian: 'Menyusun kebutuhan pemeliharaan/pengadaan perangkat dan sarana operasional untuk diajukan sesuai kewenangan.', output: 'Rencana kebutuhan' },
      { no: 5, kegiatan: 'Rencana literasi dan inklusi cabang', uraian: 'Menyusun dukungan operasional terhadap program literasi/inklusi dan koordinasi dengan unit terkait.', output: 'Rencana dan evaluasi program' },
    ],
  },

  TELLER: {
    HARIAN: [
      { no: 1, kegiatan: 'Persiapan counter dan kas', uraian: 'Memeriksa kesiapan counter, boks teller, saldo awal dan sarana kerja sesuai prosedur.', output: 'Checklist pembukaan teller' },
      { no: 2, kegiatan: 'Pelayanan setoran dan penarikan', uraian: 'Memproses transaksi tunai sesuai identitas, warkat, batas kewenangan dan standar layanan.', output: 'Slip/voucher transaksi' },
      { no: 3, kegiatan: 'Verifikasi uang dan warkat', uraian: 'Memastikan keaslian uang/warkat, kesesuaian jumlah fisik dengan dokumen, identitas dan specimen tanda tangan.', output: 'Hasil verifikasi transaksi' },
      { no: 4, kegiatan: 'Pembukuan dan validasi', uraian: 'Melakukan input/pembukuan serta validasi transaksi dengan benar dan teliti.', output: 'Jurnal/validasi sistem' },
      { no: 5, kegiatan: 'Rekonsiliasi kas akhir hari', uraian: 'Mencocokkan uang fisik, voucher, validasi dan laporan transaksi; segera laporkan selisih.', output: 'Berita acara/rekap kas' },
      { no: 6, kegiatan: 'Cetak laporan teller', uraian: 'Mencetak laporan transaksi awal dan akhir hari serta menyerahkannya sesuai alur pelaporan.', output: 'Laporan teller' },
      { no: 7, kegiatan: 'Keamanan dan kerahasiaan', uraian: 'Menjaga specimen tanda tangan, password, boks/kunci teller dan dokumen transaksi.', output: 'Checklist keamanan' },
      { no: 8, kegiatan: 'Cross-selling dan masukan nasabah', uraian: 'Mendukung penawaran produk BPR, menampung saran nasabah dan meneruskannya kepada atasan.', output: 'Catatan referral/saran' },
      { no: 9, kegiatan: 'Penataan counter', uraian: 'Menjaga kerapian, kebersihan dan keamanan counter teller.', output: 'Checklist penutupan counter' },
      { no: 10, kegiatan: 'Eksekusi input RAB ke CBS', uraian: 'Memproses antrean RAB yang telah terbit nomor RAB ke Core Banking System dan mencatat nomor validasi kas.', output: 'Log validasi RAB di CBS' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Review transaksi dan selisih', uraian: 'Menelaah transaksi koreksi, pembatalan, transaksi tidak biasa dan selisih kas yang terjadi selama minggu berjalan.', output: 'Rekap review transaksi' },
      { no: 2, kegiatan: 'Pemeriksaan kelengkapan voucher', uraian: 'Memastikan voucher, validasi dan dokumen pendukung tersimpan lengkap dan berurutan.', output: 'Checklist voucher' },
      { no: 3, kegiatan: 'Evaluasi layanan teller', uraian: 'Menilai kendala antrean, ketepatan layanan dan masukan nasabah; menyampaikan usulan perbaikan.', output: 'Catatan evaluasi' },
      { no: 4, kegiatan: 'Review kebutuhan kas', uraian: 'Menyampaikan proyeksi kebutuhan uang tunai dan pecahan kepada atasan berdasarkan pola transaksi.', output: 'Usulan kebutuhan kas' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Rekap transaksi teller', uraian: 'Menyusun rekap volume/nilai setoran, penarikan, transaksi lain dan tren transaksi sesuai data sistem.', output: 'Rekap transaksi bulanan' },
      { no: 2, kegiatan: 'Pemeriksaan arsip transaksi', uraian: 'Memeriksa kelengkapan, pengurutan dan penyimpanan voucher serta laporan teller.', output: 'Checklist arsip bulanan' },
      { no: 3, kegiatan: 'Evaluasi kepatuhan dan keamanan', uraian: 'Menilai kepatuhan verifikasi identitas, specimen, otorisasi, APU-PPT dan kerahasiaan akses.', output: 'Lembar evaluasi' },
      { no: 4, kegiatan: 'Evaluasi layanan dan cross-selling', uraian: 'Merekap saran/keluhan dan referral produk yang dilakukan serta tindak lanjutnya.', output: 'Laporan layanan' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Evaluasi risiko operasional teller', uraian: 'Menelaah pola selisih kas, kesalahan input, transaksi koreksi dan kelemahan kontrol untuk perbaikan.', output: 'Evaluasi risiko semester' },
      { no: 2, kegiatan: 'Penyegaran prosedur', uraian: 'Mengikuti review/pelatihan standar layanan, transaksi tunai, deteksi uang palsu, APU-PPT dan keamanan.', output: 'Bukti pelatihan' },
      { no: 3, kegiatan: 'Evaluasi kebutuhan sarana', uraian: 'Menilai kondisi counter, boks teller dan perlengkapan pendukung serta mengusulkan perbaikan.', output: 'Daftar kebutuhan' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Evaluasi kinerja tahunan', uraian: 'Mengevaluasi akurasi transaksi, kepatuhan, kualitas layanan, keamanan kas dan produktivitas.', output: 'Evaluasi kinerja' },
      { no: 2, kegiatan: 'Review administrasi teller', uraian: 'Melakukan penertiban tahunan arsip transaksi, register dan dokumen sesuai kebijakan retensi.', output: 'Checklist tahunan' },
      { no: 3, kegiatan: 'Usulan perbaikan prosedur', uraian: 'Menyampaikan usulan penyempurnaan tata kelola administrasi dan prosedur teller.', output: 'Usulan tertulis' },
    ],
  },

  ADMIN_KREDIT: {
    HARIAN: [
      { no: 1, kegiatan: 'Penerimaan berkas kredit', uraian: 'Menerima berkas dari unit bisnis dengan pencatatan dan memastikan alur dokumen tertib.', output: 'Register berkas masuk' },
      { no: 2, kegiatan: 'Permintaan Informasi Debitur SLIK', uraian: 'Memproses permintaan IDEB SLIK berdasarkan formulir permohonan dari Marketing Officer sesuai akses dan prosedur.', output: 'Bukti/hasil SLIK' },
      { no: 3, kegiatan: 'Pengecekan identitas e-KTP', uraian: 'Melakukan pengecekan data e-KTP melalui Dispendukcapil online/offline sesuai prosedur.', output: 'Hasil verifikasi identitas' },
      { no: 4, kegiatan: 'Checklist kelengkapan pra-pencairan', uraian: 'Memeriksa kelengkapan dokumen kredit sebelum pencairan dan mengembalikan berkas yang belum memenuhi syarat.', output: 'Checklist pra-pencairan' },
      { no: 5, kegiatan: 'Verifikasi biaya kredit', uraian: 'Memeriksa biaya-biaya yang timbul sebelum pencairan sesuai ketentuan dan data persetujuan.', output: 'Rincian biaya terverifikasi' },
      { no: 6, kegiatan: 'Penyiapan dokumen persetujuan', uraian: 'Menyiapkan SPPK untuk kredit disetujui atau SPK untuk permohonan ditolak berdasarkan keputusan pejabat berwenang.', output: 'SPPK/SPK' },
      { no: 7, kegiatan: 'Penyiapan perjanjian dan pengikatan', uraian: 'Menyiapkan PK/addendum, asesoris, pengikatan agunan dan penutupan asuransi bila dipersyaratkan.', output: 'Paket dokumen kredit' },
      { no: 8, kegiatan: 'Ricek perjanjian kredit', uraian: 'Ricek PK/addendum beserta asesoris secara jelas dan lengkap agar dipahami dan disepakati calon debitur.', output: 'Checklist/berita acara' },
      { no: 9, kegiatan: 'Administrasi dokumen agunan', uraian: 'Menerima dokumen kredit/legal/agunan dari unit bisnis dengan BAST, mencatat, menyimpan dan mengarsipkan pada tempat yang ditetapkan.', output: 'BAST dan register dokumen' },
      { no: 10, kegiatan: 'Peminjaman dan pengembalian dokumen', uraian: 'Mencatat peminjaman dokumen dengan BAST dan memantau pengembalian maksimal 5 hari kerja sesuai pedoman.', output: 'Register pinjam dokumen' },
      { no: 11, kegiatan: 'Layanan pelunasan dan pengambilan agunan', uraian: 'Memproses administrasi surat keterangan lunas/pengambilan agunan bagi debitur yang telah melunasi sesuai verifikasi dan otorisasi.', output: 'Checklist penyerahan agunan' },
      { no: 12, kegiatan: 'Administrasi roya dan dokumen kendaraan', uraian: 'Menyiapkan dokumen roya HT elektronik serta dokumen pendukung pajak kendaraan/STNK hilang bila diperlukan.', output: 'Berkas roya/dokumen kendaraan' },
      { no: 13, kegiatan: 'Rekonsiliasi asuransi kredit', uraian: 'Memperbarui data dan menyusun rekonsiliasi asuransi kredit sesuai transaksi.', output: 'Rekap rekonsiliasi' },
      { no: 14, kegiatan: 'Cetak laporan portofolio', uraian: 'Mencetak laporan performance portfolio kredit secara rutin dan berkala.', output: 'Laporan portfolio' },
      { no: 15, kegiatan: 'Keamanan dan kerahasiaan dokumen', uraian: 'Menjaga kerahasiaan data debitur, password, keamanan ruang/arsip dan integritas dokumen.', output: 'Checklist keamanan' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Review pipeline pencairan', uraian: 'Memeriksa berkas yang menunggu kelengkapan, verifikasi, akad, pengikatan dan pencairan; mengingatkan unit terkait.', output: 'Daftar status berkas' },
      { no: 2, kegiatan: 'Monitoring peminjaman dokumen', uraian: 'Meninjau dokumen yang dipinjam, tanggal jatuh tempo pengembalian dan eskalasi keterlambatan.', output: 'Daftar dokumen dipinjam' },
      { no: 3, kegiatan: 'Pemeriksaan pascarealisasi', uraian: 'Memeriksa kelengkapan berkas kredit setelah realisasi dan menindaklanjuti kekurangan.', output: 'Checklist pascarealisasi' },
      { no: 4, kegiatan: 'Rekonsiliasi data kredit', uraian: 'Mencocokkan register dokumen, data sistem, asuransi dan laporan portfolio yang tersedia.', output: 'Catatan rekonsiliasi' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Laporan administrasi kredit', uraian: 'Menyusun rekap permohonan, persetujuan/penolakan, pencairan, berkas tertunda dan kelengkapan dokumen.', output: 'Laporan admin kredit' },
      { no: 2, kegiatan: 'Rekonsiliasi asuransi kredit', uraian: 'Menyelesaikan rekonsiliasi premi/coverage sesuai data dan ketentuan internal.', output: 'Laporan rekonsiliasi' },
      { no: 3, kegiatan: 'Review kualitas arsip kredit', uraian: 'Memeriksa sampel berkas kredit, BAST, legalitas agunan, perjanjian dan penyimpanan dokumen.', output: 'Hasil sampling arsip' },
      { no: 4, kegiatan: 'Laporan performance portfolio', uraian: 'Mencetak dan menyampaikan laporan performance portfolio kredit secara berkala.', output: 'Laporan portfolio bulanan' },
      { no: 5, kegiatan: 'Monitoring dokumen jatuh tempo', uraian: 'Merekap dokumen pinjaman yang belum kembali dan memastikan tindak lanjut sampai tuntas.', output: 'Daftar outstanding dokumen' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Stock opname dokumen kredit', uraian: 'Melakukan pemeriksaan fisik/sampling keberadaan dokumen kredit dan agunan dengan prinsip dual custody serta berita acara.', output: 'Berita acara pemeriksaan' },
      { no: 2, kegiatan: 'Evaluasi prosedur administrasi kredit', uraian: 'Mengidentifikasi kendala SLIK, checklist, akad, pengikatan, penyimpanan dan pelaporan; mengusulkan perbaikan.', output: 'Evaluasi semester' },
      { no: 3, kegiatan: 'Evaluasi rekonsiliasi asuransi', uraian: 'Menelaah kesesuaian data kredit, premi, pertanggungan dan klaim/penyesuaian bila ada.', output: 'Hasil evaluasi asuransi' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penertiban arsip dan retensi', uraian: 'Melakukan inventarisasi dokumen kredit dan penataan sesuai kebijakan penyimpanan/retensi yang berlaku.', output: 'Daftar inventaris arsip' },
      { no: 2, kegiatan: 'Evaluasi kinerja administrasi kredit', uraian: 'Mengevaluasi akurasi, ketepatan waktu, kelengkapan dokumen dan kualitas layanan internal.', output: 'Evaluasi tahunan' },
      { no: 3, kegiatan: 'Rencana kerja dan pengembangan prosedur', uraian: 'Menyusun kebutuhan aktivitas dan usulan pengembangan prosedur administrasi perkreditan.', output: 'Rencana kerja/usulan' },
    ],
  },

  KEPALA_KAS: {
    HARIAN: [
      { no: 1, kegiatan: 'Briefing dan kesiapan Kantor Kas', uraian: 'Memastikan kesiapan petugas kas (Teller/CS/MO), saldo awal kas, dan sarana layanan Kantor Kas.', output: 'Catatan briefing pagi' },
      { no: 2, kegiatan: 'Otorisasi & verifikasi transaksi Kantor Kas', uraian: 'Melakukan verifikasi/otorisasi transaksi sesuai limit kewenangan dan bukti pendukung.', output: 'Paraf/otorisasi transaksi' },
      { no: 3, kegiatan: 'Verifikasi RAB & pengajuan operasional', uraian: 'Memeriksa kesesuaian bukti resi transfer/setoran terhadap nomor rekening nasabah sebelum disetujui.', output: 'Log verifikasi RAB' },
      { no: 4, kegiatan: 'Pengawasan posisi kas akhir hari', uraian: 'Memeriksa kecocokan fisik kas, voucher, mutasi sistem, dan batas aman penyimpanan kas.', output: 'Berita acara/posisi kas harian' },
      { no: 5, kegiatan: 'Koordinasi pemasaran & penagihan AO/MO', uraian: 'Memantau aktivitas kunjungan penagihan, prospek kredit, dan penanganan keluhan nasabah di Kantor Kas.', output: 'Laporan harian Kantor Kas' },
      { no: 6, kegiatan: 'Pengendalian mutu layanan front office', uraian: 'Memastikan kecepatan antrean, keramahan petugas, dan kepatuhan standar pelayanan di Kantor Kas.', output: 'Catatan pengawasan layanan' },
      { no: 7, kegiatan: 'Pemeriksaan register surat berharga dana', uraian: 'Memastikan stok buku tabungan, bilyet deposito, dan formulir berharga sesuai register pemakaian.', output: 'Checklist register surat berharga' },
      { no: 8, kegiatan: 'Pengawasan kepatuhan APU-PPT & CDD', uraian: 'Memastikan transaksi besar/tidak wajar dan pembukaan rekening baru telah memenuhi verifikasi KYC.', output: 'Catatan kepatuhan APU-PPT' },
      { no: 9, kegiatan: 'Pemantauan sarana, TI & keamanan Kantor Kas', uraian: 'Memastikan jaringan CBS, CCTV, brankas, dan keamanan lingkungan Kantor Kas berfungsi optimal.', output: 'Checklist keamanan & sarana' },
      { no: 10, kegiatan: 'Pelaporan posisi harian ke Cabang/Pusat', uraian: 'Menyampaikan ringkasan transaksi, saldo kas, capaian dana/kredit, dan kendala harian kepada atasan.', output: 'Laporan ringkas harian' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Review voucher & arsip transaksi mingguan', uraian: 'Memeriksa kelengkapan voucher, specimen, dan dokumen pembukaan/penutupan rekening.', output: 'Checklist pemeriksaan voucher' },
      { no: 2, kegiatan: 'Evaluasi proyeksi kebutuhan kas', uraian: 'Menghitung kebutuhan uang tunai mingguan dan berkoordinasi dengan Kasubag Ops/Pusat.', output: 'Rekap kebutuhan kas' },
      { no: 3, kegiatan: 'Monitoring tunggakan & collecting Kantor Kas', uraian: 'Meninjau daftar debitur menunggak dan hasil kunjungan penagihan petugas di wilayah Kantor Kas.', output: 'Rekap collecting mingguan' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Laporan kinerja & operasional Kantor Kas', uraian: 'Menyusun rekap transaksi, pertumbuhan dana, realisasi kredit, dan keluhan nasabah bulanan.', output: 'Laporan bulanan Kantor Kas' },
      { no: 2, kegiatan: 'Evaluasi kepatuhan & APU-PPT', uraian: 'Memastikan penerapan prinsip kehati-hatian, identifikasi nasabah, dan keamanan akses sistem.', output: 'Checklist kepatuhan bulanan' },
      { no: 3, kegiatan: 'Evaluasi target Kantor Kas', uraian: 'Membandingkan capaian dana, kredit, dan NPL Kantor Kas terhadap target bulanan.', output: 'Action plan bulanan' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Pemeriksaan fisik kas & dokumen (dual custody)', uraian: 'Melakukan stock opname kas, surat berharga, dan dokumen operasional Kantor Kas.', output: 'Berita acara pemeriksaan' },
      { no: 2, kegiatan: 'Evaluasi SDM & sarana Kantor Kas', uraian: 'Menilai kebutuhan pelatihan petugas dan kondisi sarana/perangkat TI Kantor Kas.', output: 'Usulan kebutuhan semester' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penyusunan rencana kerja Kantor Kas', uraian: 'Menyusun target penghimpunan dana, penyaluran kredit, dan program layanan tahunan.', output: 'Rencana kerja tahunan' },
      { no: 2, kegiatan: 'Evaluasi kinerja tahunan Kantor Kas', uraian: 'Menyusun laporan evaluasi pencapaian target, kualitas kredit, dan ketertiban administrasi.', output: 'Laporan evaluasi tahunan' },
    ],
  },

  KASUBAG_KREDIT: {
    HARIAN: [
      { no: 1, kegiatan: 'Verifikasi berkas permohonan kredit', uraian: 'Memeriksa kelengkapan dokumen, hasil SLIK, analisa usaha, dan taksasi agunan dari MO.', output: 'Checklist verifikasi berkas' },
      { no: 2, kegiatan: 'Verifikasi RAB wilayah Pusat/Campurdarat', uraian: 'Memeriksa kecocokan bukti resi vs rekening nasabah pada pengajuan RAB sesuai kewenangan.', output: 'Log approval RAB' },
      { no: 3, kegiatan: 'Review analisa & komite kredit', uraian: 'Memberikan rekomendasi kelayakan kredit berdasarkan prinsip 5C dan ketentuan limit.', output: 'Lembar rekomendasi/SPPK' },
      { no: 4, kegiatan: 'Pengawasan pencairan & pengikatan', uraian: 'Memastikan syarat pencairan dan pengikatan agunan terpenuhi sebelum dana dicairkan.', output: 'Daftar kendali pencairan' },
      { no: 5, kegiatan: 'Supervisi kunjungan survei & taksasi agunan', uraian: 'Memastikan hasil survei usaha dan penilaian nilai pasar/likuidasi agunan oleh MO objektif dan wajar.', output: 'Lembar review taksasi' },
      { no: 6, kegiatan: 'Monitoring angsuran & tunggakan harian', uraian: 'Memantau daftar debitur jatuh tempo dan menunggak agar segera ditindaklanjuti oleh MO.', output: 'Daftar pantauan tunggakan' },
      { no: 7, kegiatan: 'Koordinasi dengan Admin Kredit & Legal', uraian: 'Memastikan kelancaran pembuatan SPPK, perjanjian kredit, asuransi, dan pengikatan notaris/PPAT.', output: 'Log koordinasi akad' },
      { no: 8, kegiatan: 'Evaluasi rasio persetujuan & penolakan kredit', uraian: 'Mencatat berkas yang disetujui, ditunda, atau ditolak beserta alasan mitigasi risikonya.', output: 'Rekap keputusan kredit harian' },
      { no: 9, kegiatan: 'Pembinaan & pengarahan MO/AO harian', uraian: 'Memberikan arahan teknis analisa kredit dan penanganan kendala prospek di lapangan.', output: 'Catatan pembinaan MO' },
      { no: 10, kegiatan: 'Pelaporan pipeline & realisasi kredit harian', uraian: 'Menyampaikan rekap pengajuan masuk, proses komite, dan realisasi pencairan harian kepada atasan.', output: 'Laporan harian kredit' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Review pipeline & SLA proses kredit', uraian: 'Memantau kecepatan proses permohonan kredit dari pengajuan hingga realisasi.', output: 'Laporan pipeline kredit' },
      { no: 2, kegiatan: 'Monitoring realisasi & kualitas awal kredit', uraian: 'Memeriksa kesesuaian penggunaan kredit dan pemantauan angsuran pertama debitur baru.', output: 'Rekap monitoring mingguan' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Evaluasi kolektibilitas & NPL kredit', uraian: 'Menganalisis pergerakan kolektibilitas (Kol 1–5) dan menyusun langkah pencegahan kredit bermasalah.', output: 'Laporan kolektibilitas bulanan' },
      { no: 2, kegiatan: 'Rekapitulasi realisasi & portofolio kredit', uraian: 'Menyusun laporan pertumbuhan baki debet, sektor ekonomi, dan capaian target kredit.', output: 'Laporan portofolio bulanan' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Review kebijakan & standar analisa kredit', uraian: 'Mengevaluasi efektivitas SOP perkreditan, limit, dan kualitas taksasi agunan.', output: 'Kajian kredit semesteran' },
      { no: 2, kegiatan: 'Evaluasi kinerja tim AO/MO & Admin Kredit', uraian: 'Menilai kualitas berkas, akurasi analisa, dan ketertiban administrasi kredit.', output: 'Evaluasi kinerja semester' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penyusunan rencana bisnis kredit tahunan', uraian: 'Menyusun proyeksi ekspansi kredit, target sektor unggulan, dan pengendalian NPL.', output: 'Rencana kerja kredit tahunan' },
      { no: 2, kegiatan: 'Evaluasi tahunan portofolio kredit', uraian: 'Menyusun laporan komprehensif pertumbuhan kredit, kualitas aset, dan pencapaian target.', output: 'Laporan evaluasi tahunan' },
    ],
  },

  KABAG_MARKETING: {
    HARIAN: [
      { no: 1, kegiatan: 'Monitoring aktivitas harian AO/MO', uraian: 'Memantau rencana kunjungan, prospek baru, dan realisasi harian seluruh petugas pemasaran.', output: 'Log aktivitas harian MO' },
      { no: 2, kegiatan: 'Koordinasi penawaran & akuisisi nasabah', uraian: 'Membantu penyelesaian kendala lapangan dan pendampingan prospek potensial.', output: 'Catatan pendampingan' },
      { no: 3, kegiatan: 'Review pipeline & target harian', uraian: 'Memastikan pipeline kredit dan dana berjalan sesuai target harian wilayah.', output: 'Rekap pipeline harian' },
      { no: 4, kegiatan: 'Monitoring aktivitas penghimpunan dana (FO)', uraian: 'Memantau prospek tabungan, deposito, dan perpanjangan jatuh tempo dana nasabah besar.', output: 'Log aktivitas harian FO' },
      { no: 5, kegiatan: 'Review hasil kunjungan & collecting MO', uraian: 'Memeriksa bukti kunjungan penagihan dan janji bayar debitur pada menu Collecting Kredit.', output: 'Rekap collecting harian' },
      { no: 6, kegiatan: 'Koordinasi promosi & penawaran produk', uraian: 'Mengarahkan materi penawaran, skema suku bunga, dan program cross-selling lintas kantor.', output: 'Catatan koordinasi promosi' },
      { no: 7, kegiatan: 'Verifikasi awal prospek kredit potensial', uraian: 'Menelaah kelayakan awal calon debitur plafon menengah/besar sebelum diproses lebih lanjut.', output: 'Catatan telaah prospek' },
      { no: 8, kegiatan: 'Penanganan keluhan & eskalasi nasabah bisnis', uraian: 'Menyelesaikan kendala layanan atau negosiasi kebutuhan pembiayaan/dana nasabah prioritas.', output: 'Log penyelesaian eskalasi' },
      { no: 9, kegiatan: 'Koordinasi lintas unit (Kredit & Operasional)', uraian: 'Menyelaraskan jadwal akad, pencairan kredit, dan layanan dana bersama bagian kredit & operasional.', output: 'Log koordinasi lintas unit' },
      { no: 10, kegiatan: 'Pelaporan capaian bisnis harian ke Direksi', uraian: 'Menyampaikan ringkasan realisasi kredit, pertumbuhan dana, dan pipeline harian kepada Direksi.', output: 'Laporan bisnis harian' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Rapat evaluasi mingguan tim marketing', uraian: 'Mengevaluasi capaian realisasi kredit, dana, referral, dan kendala pemasaran mingguan.', output: 'Notulen evaluasi mingguan' },
      { no: 2, kegiatan: 'Monitoring rasio konversi prospek', uraian: 'Meninjau efektivitas tindak lanjut prospek menjadi aplikasi dan realisasi.', output: 'Laporan konversi mingguan' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Rekap ranking & pencapaian target MO', uraian: 'Menilai capaian realisasi masing-masing MO terhadap target bulanan dan menyusun pembinaan.', output: 'Laporan ranking & evaluasi MO' },
      { no: 2, kegiatan: 'Analisis pasar & strategi promosi', uraian: 'Mengevaluasi efektivitas program pemasaran, suku bunga kompetitor, dan peluang segmen baru.', output: 'Laporan pemasaran bulanan' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Evaluasi kinerja pemasaran semester', uraian: 'Menilai pertumbuhan portofolio dana & kredit serta retensi nasabah potensial.', output: 'Laporan evaluasi semester' },
      { no: 2, kegiatan: 'Pengembangan kompetensi tim pemasaran', uraian: 'Menyusun program pelatihan teknik negosiasi, analisa awal, dan cross-selling.', output: 'Rencana pelatihan' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penyusunan strategi & target pemasaran tahunan', uraian: 'Menetapkan target ekspansi kredit/dana per wilayah dan rencana kerja tim marketing.', output: 'Rencana kerja pemasaran' },
      { no: 2, kegiatan: 'Evaluasi tahunan pencapaian bisnis', uraian: 'Menyusun laporan realisasi target tahunan, pangsa pasar, dan rekomendasi tahun berikutnya.', output: 'Laporan evaluasi tahunan' },
    ],
  },

  KABAG_OPERASIONAL: {
    HARIAN: [
      { no: 1, kegiatan: 'Pengawasan operasional Pusat & Cabang', uraian: 'Memantau kelancaran layanan front office, transaksi teller, dan administrasi kredit lintas kantor.', output: 'Checklist pengawasan harian' },
      { no: 2, kegiatan: 'Pengendalian likuiditas & kas antar kantor', uraian: 'Memantau posisi kas keseluruhan, kecukupan likuiditas, dan distribusi kas antar kantor.', output: 'Laporan posisi likuiditas' },
      { no: 3, kegiatan: 'Otorisasi transaksi & persetujuan agunan', uraian: 'Memeriksa dan menyetujui permohonan keluar/penyerahan agunan serta transaksi sesuai limit.', output: 'Log approval operasional' },
      { no: 4, kegiatan: 'Monitoring saldo bank penampung & RAB', uraian: 'Memantau kelancaran proses RAB dan rekonsiliasi saldo rekening bank penampung antar kantor.', output: 'Rekap monitoring RAB' },
      { no: 5, kegiatan: 'Supervisi Admin Kredit & penyimpanan agunan', uraian: 'Memastikan ketertiban pencatatan agunan, BAST, dan batas waktu peminjaman dokumen kredit.', output: 'Checklist pengawasan agunan' },
      { no: 6, kegiatan: 'Pengawasan ketersediaan sistem TI & jaringan', uraian: 'Berkoordinasi dengan Staf IT terkait stabilitas CBS, jaringan kantor kas, dan akses user.', output: 'Log pemantauan sistem TI' },
      { no: 7, kegiatan: 'Pengendalian biaya & operasional umum', uraian: 'Memeriksa pengajuan biaya operasional harian dan kebutuhan logistik bersama Staf Umum.', output: 'Paraf pengendalian biaya' },
      { no: 8, kegiatan: 'Monitoring penanganan pengaduan nasabah', uraian: 'Memastikan keluhan operasional di seluruh kantor ditangani sesuai SLA perlindungan konsumen.', output: 'Rekap eskalasi keluhan' },
      { no: 9, kegiatan: 'Review laporan harian Kasubag Ops & Kepala Kas', uraian: 'Menelaah laporan operasional harian dan menindaklanjuti anomali atau selisih kas.', output: 'Lembar review harian' },
      { no: 10, kegiatan: 'Pelaporan operasional harian ke Direksi', uraian: 'Menyampaikan posisi likuiditas, isu operasional, dan persetujuan penting kepada Direksi.', output: 'Laporan operasional harian' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Review kepatuhan & kontrol internal', uraian: 'Memeriksa hasil rekonsiliasi kas, transaksi koreksi, dan tindak lanjut temuan operasional.', output: 'Rekap kontrol mingguan' },
      { no: 2, kegiatan: 'Koordinasi infrastruktur TI & keamanan', uraian: 'Memantau stabilitas sistem CBS, aplikasi monitoring, dan penanganan gangguan teknis.', output: 'Log insiden & tindak lanjut' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Review laporan operasional & keuangan', uraian: 'Memeriksa konsistensi laporan operasional bulanan seluruh kantor sebelum dilaporkan ke Direksi.', output: 'Lembar review bulanan' },
      { no: 2, kegiatan: 'Evaluasi APU-PPT & perlindungan konsumen', uraian: 'Memantau kepatuhan pelaporan transaksi mencurigakan dan penyelesaian pengaduan nasabah.', output: 'Laporan kepatuhan bulanan' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Evaluasi menyeluruh operasional BPR', uraian: 'Menilai efektivitas SOP, produktivitas SDM operasional, dan mitigasi risiko operasional.', output: 'Laporan evaluasi semester' },
      { no: 2, kegiatan: 'Supervisi stock opname agunan & kas', uraian: 'Memastikan pelaksanaan pemeriksaan fisik agunan dan kas berjalan sesuai jadwal.', output: 'Berita acara supervisi' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penyusunan rencana kerja operasional & TI', uraian: 'Menyusun rencana pengembangan sistem, sarana prasarana, dan peningkatan mutu layanan.', output: 'Rencana kerja operasional' },
      { no: 2, kegiatan: 'Review & pembaruan SOP operasional', uraian: 'Mengevaluasi seluruh SOP operasional dan mengajukan penyempurnaan kepada Direksi.', output: 'Dokumen usulan SOP' },
    ],
  },

  PIMPINAN_CABANG: {
    HARIAN: [
      { no: 1, kegiatan: 'Supervisi bisnis & operasional cabang', uraian: 'Memantau pencapaian target harian bisnis serta kelancaran operasional di kantor cabang.', output: 'Catatan supervisi harian' },
      { no: 2, kegiatan: 'Persetujuan kredit, RAB & agunan cabang', uraian: 'Memutuskan permohonan kredit, RAB, dan pelepasan agunan sesuai batas kewenangan.', output: 'Log otorisasi/keputusan' },
      { no: 3, kegiatan: 'Penanganan eskalasi nasabah & mitra', uraian: 'Menyelesaikan permasalahan kredit, layanan, atau koordinasi pihak eksternal di wilayah cabang.', output: 'Log penyelesaian eskalasi' },
      { no: 4, kegiatan: 'Briefing & pengarahan pimpinan unit cabang', uraian: 'Mengarahkan Kasubag Ops, Kasubag Kredit, dan Kepala Kas cabang terkait prioritas kerja harian.', output: 'Catatan briefing cabang' },
      { no: 5, kegiatan: 'Monitoring posisi kas & likuiditas cabang', uraian: 'Memastikan kecukupan kas operasional cabang dan Kantor Kas serta keamanan brankas.', output: 'Laporan posisi kas cabang' },
      { no: 6, kegiatan: 'Pengawasan realisasi kredit & dana cabang', uraian: 'Memantau progres pencapaian target harian kredit, tabungan, dan deposito wilayah cabang.', output: 'Rekap capaian harian cabang' },
      { no: 7, kegiatan: 'Monitoring kualitas kredit & penagihan cabang', uraian: 'Memantau daftar debitur menunggak, progres collecting, dan penanganan kredit bermasalah cabang.', output: 'Log monitoring NPL cabang' },
      { no: 8, kegiatan: 'Pengawasan kepatuhan SOP & APU-PPT cabang', uraian: 'Memastikan seluruh transaksi, akad kredit, dan layanan cabang mematuhi SOP serta ketentuan OJK.', output: 'Catatan pengawasan kepatuhan' },
      { no: 9, kegiatan: 'Pengendalian biaya & sarana kantor cabang', uraian: 'Memeriksa efisiensi pengeluaran harian, kedisiplinan pegawai, dan kesiapan fasilitas cabang.', output: 'Catatan pengendalian cabang' },
      { no: 10, kegiatan: 'Pelaporan harian cabang kepada Direksi', uraian: 'Menyampaikan ringkasan kinerja, posisi likuiditas, dan isu strategis cabang kepada Direksi.', output: 'Laporan harian cabang' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Rapat koordinasi pimpinan cabang', uraian: 'Mengevaluasi capaian mingguan unit marketing, operasional, dan jaringan Kantor Kas cabang.', output: 'Notulen rapat mingguan' },
      { no: 2, kegiatan: 'Review kualitas kredit & likuiditas cabang', uraian: 'Memantau posisi tunggakan, NPL, serta kecukupan likuiditas kas cabang.', output: 'Rekap evaluasi mingguan' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Evaluasi kinerja keuangan & target cabang', uraian: 'Menganalisis laba/rugi cabang, pertumbuhan dana/kredit, dan efisiensi biaya operasional.', output: 'Laporan kinerja cabang' },
      { no: 2, kegiatan: 'Pembinaan SDM & kepatuhan cabang', uraian: 'Menilai disiplin, produktivitas, dan kepatuhan seluruh pegawai cabang terhadap SOP.', output: 'Evaluasi SDM bulanan' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Evaluasi pencapaian RBB/RKA cabang', uraian: 'Membandingkan realisasi semester terhadap RBB/RKA dan menyusun strategi percepatan.', output: 'Laporan evaluasi semester' },
      { no: 2, kegiatan: 'Review tindak lanjut hasil audit SPI/OJK', uraian: 'Memastikan seluruh temuan pemeriksaan internal/eksternal di cabang telah ditindaklanjuti.', output: 'Status tindak lanjut audit' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penyusunan RBB/RKA kantor cabang', uraian: 'Menyusun proyeksi bisnis, anggaran biaya, dan kebutuhan SDM cabang tahun berikutnya.', output: 'Dokumen usulan RBB cabang' },
      { no: 2, kegiatan: 'Laporan pertanggungjawaban tahunan cabang', uraian: 'Menyampaikan hasil kinerja tahunan cabang secara menyeluruh kepada Direksi.', output: 'Laporan tahunan cabang' },
    ],
  },

  KASUBAG_REMEDIAL: {
    HARIAN: [
      { no: 1, kegiatan: 'Monitoring daftar debitur menunggak & NPL', uraian: 'Memantau pergerakan hari tunggakan dan daftar debitur prioritas penagihan.', output: 'Daftar prioritas harian' },
      { no: 2, kegiatan: 'Koordinasi penagihan & kunjungan lapangan', uraian: 'Mengarahkan petugas penagihan/MO dan memantau hasil kunjungan serta janji bayar debitur.', output: 'Log kunjungan & janji bayar' },
      { no: 3, kegiatan: 'Pengelolaan klaim & angsuran subrogasi', uraian: 'Memantau proses pengajuan klaim penjaminan serta pencatatan angsuran Asli & Subro.', output: 'Update kartu subrogasi' },
      { no: 4, kegiatan: 'Negosiasi & restrukturisasi debitur bermasalah', uraian: 'Melakukan komunikasi/negosiasi skema penyelesaian, keringanan, atau restrukturisasi sesuai kewenangan.', output: 'Berita acara negosiasi' },
      { no: 5, kegiatan: 'Pemantauan komitmen & janji bayar debitur', uraian: 'Memverifikasi realisasi pembayaran debitur yang telah membuat janji bayar pada jadwalnya.', output: 'Rekap realisasi janji bayar' },
      { no: 6, kegiatan: 'Koordinasi penerbitan SP & somasi bersama Legal', uraian: 'Menyiapkan data debitur macet untuk penerbitan SP1/SP2/SP3 atau tindak lanjut hukum bersama Staf Legal.', output: 'Log koordinasi SP/somasi' },
      { no: 7, kegiatan: 'Monitoring agunan bermasalah & rencana penjualan', uraian: 'Memantau kondisi fisik agunan debitur macet serta progres penjualan sukarela atau lelang.', output: 'Catatan status agunan macet' },
      { no: 8, kegiatan: 'Verifikasi setoran recovery & hapus buku', uraian: 'Memastikan pembayaran angsuran kredit macet/hapus buku terbukukan dengan benar di CBS.', output: 'Bukti verifikasi setoran' },
      { no: 9, kegiatan: 'Koordinasi dengan Kepala Kas & MO wilayah', uraian: 'Menyelaraskan strategi penagihan debitur bermasalah lintas kantor kas agar tidak tumpang tindih.', output: 'Log koordinasi penagihan' },
      { no: 10, kegiatan: 'Pelaporan progres recovery harian', uraian: 'Menyampaikan ringkasan hasil penagihan, recovery NPL, dan kendala penyelesaian kepada atasan.', output: 'Laporan harian remedial' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Evaluasi efektivitas penagihan mingguan', uraian: 'Menilai realisasi pembayaran dari debitur macet/menunggak dan menindaklanjuti yang ingkar janji.', output: 'Rekap recovery mingguan' },
      { no: 2, kegiatan: 'Penyiapan surat peringatan (SP1/SP2/SP3)', uraian: 'Menerbitkan dan memantau pengiriman surat peringatan sesuai ketentuan hari tunggakan.', output: 'Register surat peringatan' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Laporan kualitas kredit & recovery NPL', uraian: 'Menyusun laporan penurunan/kenaikan NPL, hasil restrukturisasi, dan recovery subrogasi.', output: 'Laporan remedial bulanan' },
      { no: 2, kegiatan: 'Rekonsiliasi data subrogasi & penjamin', uraian: 'Mencocokkan data klaim dan setoran recovery dengan Akunting serta perusahaan penjamin.', output: 'Berita acara rekonsiliasi' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Evaluasi strategi penyelesaian kredit macet', uraian: 'Mengkaji efektivitas restrukturisasi, lelang/penjualan agunan, dan klaim penjaminan.', output: 'Kajian remedial semester' },
      { no: 2, kegiatan: 'Review portofolio hapus buku (write-off)', uraian: 'Memantau potensi penagihan atas kredit hapus buku yang masih memiliki prospek recovery.', output: 'Daftar monitoring hapus buku' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penyusunan target recovery tahunan', uraian: 'Menetapkan target penurunan NPL dan target recovery kredit bermasalah & subrogasi.', output: 'Rencana kerja remedial' },
      { no: 2, kegiatan: 'Evaluasi tahunan penanganan NPL', uraian: 'Menyusun laporan pencapaian recovery, efisiensi penyelesaian, dan rekomendasi kebijakan.', output: 'Laporan evaluasi tahunan' },
    ],
  },

  AKUNTING_PUSAT: {
    HARIAN: [
      { no: 1, kegiatan: 'Verifikasi jurnal & transaksi akuntansi', uraian: 'Memeriksa kesesuaian pembukuan transaksi harian, kas antar kantor, dan pos-pos titipan.', output: 'Checklist jurnal harian' },
      { no: 2, kegiatan: 'Penerbitan nomor RAB wilayah Pusat', uraian: 'Memeriksa pengajuan RAB yang disetujui Checker dan menerbitkan nomor RAB resmi (RAB-PST).', output: 'Register penerbitan RAB' },
      { no: 3, kegiatan: 'Rekonsiliasi mutasi rekening bank penampung', uraian: 'Mencocokkan mutasi rekening koran bank penampung dengan pencatatan di CBS.', output: 'Catatan rekonsiliasi bank' },
      { no: 4, kegiatan: 'Verifikasi transaksi antar kantor (RAK)', uraian: 'Memastikan transaksi kiriman uang dan penempatan antar kantor Pusat, Cabang, dan Kas seimbang.', output: 'Checklist rekonsiliasi RAK' },
      { no: 5, kegiatan: 'Pemeriksaan voucher & bukti kas masuk/keluar', uraian: 'Memverifikasi kelengkapan dokumen pendukung dan otorisasi atas seluruh bukti pembukuan harian.', output: 'Register verifikasi voucher' },
      { no: 6, kegiatan: 'Pemantauan pos titipan & rekening perantara', uraian: 'Memantau mutasi akun titipan angsuran, premi asuransi, dan biaya notaris agar segera diselesaikan.', output: 'Daftar pantauan pos titipan' },
      { no: 7, kegiatan: 'Pencatatan biaya operasional & aktiva tetap', uraian: 'Melakukan pembukuan pengeluaran biaya harian, uang muka, dan mutasi inventaris sesuai pos COA.', output: 'Jurnal biaya & aktiva' },
      { no: 8, kegiatan: 'Pencatatan mutasi angsuran & klaim subrogasi', uraian: 'Memastikan penerimaan klaim penjaminan dan pembagian setoran subrogasi terbukukan akurat.', output: 'Jurnal & kontrol subrogasi' },
      { no: 9, kegiatan: 'Kontrol neraca percobaan harian (Trial Balance)', uraian: 'Memeriksa keseimbangan debit-kredit neraca percobaan harian sebelum tutup hari sistem.', output: 'Printout/log trial balance' },
      { no: 10, kegiatan: 'Pelaporan posisi keuangan harian', uraian: 'Menyampaikan ringkasan posisi kas, bank, likuiditas, dan anomali pembukuan kepada atasan.', output: 'Laporan keuangan harian' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Review pos terbuka & rekening perantara', uraian: 'Memastikan tidak ada pos gantung/titipan yang melewati batas waktu penyelesaian.', output: 'Rekap pos terbuka mingguan' },
      { no: 2, kegiatan: 'Pemeriksaan kelengkapan bukti pembukuan', uraian: 'Memastikan seluruh jurnal memorial/koreksi dilengkapi dokumen pendukung dan otorisasi.', output: 'Checklist bukti pembukuan' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Penyusunan laporan keuangan bulanan', uraian: 'Menyusun Neraca, Laba Rugi, dan laporan keuangan konsolidasi secara akurat & tepat waktu.', output: 'Laporan keuangan bulanan' },
      { no: 2, kegiatan: 'Pelaporan pajak & kewajiban regulator', uraian: 'Menghitung, menyetor, dan melaporkan kewajiban perpajakan serta laporan rutin OJK/BI.', output: 'Bukti lapor pajak & OJK' },
      { no: 3, kegiatan: 'Rekonsiliasi antar kantor & subrogasi', uraian: 'Melakukan rekonsiliasi akun antar kantor, penyisihan PPAP, dan pencatatan subrogasi.', output: 'Kertas kerja rekonsiliasi' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Review laporan keuangan semesteran', uraian: 'Menyiapkan data pendukung audit/publikasi laporan keuangan semesteran.', output: 'Laporan keuangan semester' },
      { no: 2, kegiatan: 'Evaluasi kebijakan & sistem akuntansi', uraian: 'Meninjau kesesuaian pos-pos pembukuan terhadap PSAK/SAK EP dan ketentuan OJK.', output: 'Catatan evaluasi akuntansi' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penyusunan laporan keuangan tahunan (Audited)', uraian: 'Menyusun laporan keuangan tahunan dan mendampingi proses audit KAP.', output: 'Laporan keuangan tahunan' },
      { no: 2, kegiatan: 'Penutupan buku akhir tahun & retensi arsip', uraian: 'Melaksanakan proses tutup buku tahunan dan penertiban arsip dokumen akuntansi.', output: 'Berita acara tutup buku' },
    ],
  },

  SPI: {
    HARIAN: [
      { no: 1, kegiatan: 'Pemantauan kepatuhan transaksi harian', uraian: 'Melakukan pemantauan (read-only) atas transaksi anomali, log aktivitas, dan kepatuhan SOP.', output: 'Catatan pemantauan harian' },
      { no: 2, kegiatan: 'Review hasil laporan & dokumen pengawasan', uraian: 'Menelaah laporan collecting, performa kantor, RAB, dan subrogasi secara independen.', output: 'Kertas kerja review' },
      { no: 3, kegiatan: 'Pemantauan transaksi kas & mutasi bank penampung', uraian: 'Memeriksa kewajaran mutasi kas besar, koreksi transaksi, dan kesesuaian saldo bank penampung.', output: 'Catatan review transaksi kas' },
      { no: 4, kegiatan: 'Review persetujuan & pencairan kredit harian', uraian: 'Melakukan uji kesesuaian dokumen persetujuan kredit, limit wewenang, dan kelengkapan pengikatan.', output: 'Checklist review kredit' },
      { no: 5, kegiatan: 'Pemantauan mutasi & peminjaman dokumen agunan', uraian: 'Memantau log keluar-masuk agunan agar tidak ada dokumen dipinjam melewati batas waktu SOP.', output: 'Catatan kontrol agunan' },
      { no: 6, kegiatan: 'Verifikasi kepatuhan alur persetujuan RAB', uraian: 'Memastikan pemisahan fungsi (Maker-Checker-Signer-Teller) pada transaksi RAB berjalan sesuai aturan.', output: 'Log review segregation of duty' },
      { no: 7, kegiatan: 'Pemantauan log aktivitas & hak akses sistem', uraian: 'Memeriksa indikasi akses tidak wajar atau perubahan data sensitif pada sistem operasional.', output: 'Catatan monitoring akses' },
      { no: 8, kegiatan: 'Pencatatan indikasi penyimpangan / red flags', uraian: 'Mendokumentasikan temuan awal atau potensi risiko fraud untuk ditindaklanjuti pemeriksaan khusus.', output: 'Register red flags harian' },
      { no: 9, kegiatan: 'Koordinasi tindak lanjut temuan dengan auditee', uraian: 'Memantau progres perbaikan atas rekomendasi audit yang sedang berjalan di unit kerja terkait.', output: 'Log progres tindak lanjut' },
      { no: 10, kegiatan: 'Pelaporan ringkas pengawasan harian', uraian: 'Menyampaikan catatan pengawasan independen dan isu risiko penting kepada Kabag Audit/Direktur Utama.', output: 'Laporan harian SPI' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Pemeriksaan sampel (audit) mingguan', uraian: 'Melakukan uji petik dokumen kredit, voucher kas, dan otorisasi transaksi.', output: 'Kertas kerja audit mingguan' },
      { no: 2, kegiatan: 'Monitoring tindak lanjut temuan', uraian: 'Memantau progres perbaikan atas temuan pemeriksaan sebelumnya di unit terkait.', output: 'Matriks tindak lanjut' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Laporan hasil pengawasan intern bulanan', uraian: 'Menyusun laporan hasil audit, temuan risiko, dan rekomendasi perbaikan kepada Direktur Utama.', output: 'Laporan audit bulanan' },
      { no: 2, kegiatan: 'Evaluasi efektivitas pengendalian intern', uraian: 'Menilai kepatuhan terhadap APU-PPT, batas wewenang, dan keamanan data sistem.', output: 'Lembar evaluasi kontrol' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Audit menyeluruh & stock opname agunan/kas', uraian: 'Melaksanakan pemeriksaan fisik agunan dan kas bersama unit terkait serta menyusun berita acara.', output: 'Laporan stock opname & audit' },
      { no: 2, kegiatan: 'Laporan pelaksanaan fungsi SPI ke OJK', uraian: 'Menyusun laporan pokok-pokok hasil audit intern semesteran sesuai ketentuan regulator.', output: 'Laporan semester SPI' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penyusunan Program Kerja Audit Tahunan (PKAT)', uraian: 'Menyusun rencana audit berbasis risiko untuk seluruh kantor pusat, cabang, dan kantor kas.', output: 'Dokumen PKAT' },
      { no: 2, kegiatan: 'Evaluasi tahunan sistem pengendalian intern', uraian: 'Menyampaikan evaluasi menyeluruh efektivitas tata kelola dan manajemen risiko BPR.', output: 'Laporan tahunan SPI' },
    ],
  },

  ...(EXTRA_CHECKLIST_DATA as unknown as Pick<
    Record<KategoriRoleKey, Record<PeriodeTipeKey, ChecklistActivity[]>>,
    | 'CS'
    | 'MO'
    | 'FO'
    | 'KASUBAG_OPS_PUSAT'
    | 'STAF_LEGAL'
    | 'SATPAM'
    | 'OB'
    | 'KABAG_KEPATUHAN'
    | 'KABAG_AUDIT_INTERNAL_SAF'
    | 'STAF_IT'
    | 'STAF_UMUM'
    | 'STAF_KEPATUHAN'
    | 'STAF_AUDIT_SAF'
  >),
};
