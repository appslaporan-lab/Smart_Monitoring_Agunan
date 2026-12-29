export type KategoriRoleKey = 'CS_MO' | 'KASUBAG_OPS_CABANG' | 'TELLER' | 'ADMIN_KREDIT';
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
  CS_MO: { key: 'CS_MO', label: 'CS + MO', titleSuffix: 'CS + MO' },
  KASUBAG_OPS_CABANG: {
    key: 'KASUBAG_OPS_CABANG',
    label: 'Kasubag Ops Cabang',
    titleSuffix: 'KASUBAG OPERASIONAL CABANG',
  },
  TELLER: { key: 'TELLER', label: 'Teller', titleSuffix: 'TELLER' },
  ADMIN_KREDIT: { key: 'ADMIN_KREDIT', label: 'Admin Kredit', titleSuffix: 'ADMIN KREDIT' },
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

export function getPeriodColumns(periode: PeriodeTipeKey, tahun: number): { key: number; label: string }[] {
  switch (periode) {
    case 'HARIAN':
      return Array.from({ length: 31 }, (_, i) => ({ key: i + 1, label: String(i + 1) }));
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

export function getDefaultChecklistKategori(userRole: string | null | undefined): KategoriRoleKey {
  const r = (userRole || '').toUpperCase();
  if (r === 'TELLER') return 'TELLER';
  if (r.includes('ADM_KREDIT')) return 'ADMIN_KREDIT';
  if (r.includes('KASUBAG') || r.includes('KABAG_OPERASIONAL') || r === 'PIMPINAN_CABANG') {
    return 'KASUBAG_OPS_CABANG';
  }
  return 'CS_MO';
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
};
