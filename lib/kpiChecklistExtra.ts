import type { ChecklistActivity, PeriodeTipeKey } from './kpiChecklist';

export const EXTRA_CHECKLIST_DATA: Record<string, Record<PeriodeTipeKey, ChecklistActivity[]>> = {
  CS: {
    HARIAN: [
      { no: 1, kegiatan: 'Persiapan counter & sarana front office', uraian: 'Memeriksa kesiapan meja layanan, formulir, buku tabungan/bilyet, dan perangkat kerja sebelum jam buka.', output: 'Checklist kesiapan layanan' },
      { no: 2, kegiatan: 'Pelayanan front office nasabah', uraian: 'Melayani kebutuhan nasabah dengan cepat, tepat, ramah, dan sesuai standar layanan BPR.', output: 'Register/rekap layanan harian' },
      { no: 3, kegiatan: 'Pembukaan, pemeliharaan & penutupan rekening', uraian: 'Memeriksa identitas/dokumen, melakukan input data, dan meneruskan proses verifikasi/otorisasi pejabat berwenang.', output: 'Formulir & checklist rekening' },
      { no: 4, kegiatan: 'Layanan informasi saldo & mutasi', uraian: 'Memberikan informasi saldo, mutasi rekening, dan status pindah buku/transfer sesuai kewenangan.', output: 'Log layanan informasi' },
      { no: 5, kegiatan: 'Pengelolaan buku tabungan & bilyet deposito', uraian: 'Mencatat persediaan buku tabungan/bilyet, dokumen diterima/diserahkan, serta tanda terima nasabah.', output: 'Register surat berharga dana' },
      { no: 6, kegiatan: 'Penanganan keluhan & pengaduan nasabah', uraian: 'Menerima keluhan, memberi solusi sesuai kewenangan, eskalasi kasus sulit, dan mencatat tindak lanjut.', output: 'Register pengaduan nasabah' },
      { no: 7, kegiatan: 'Penerapan CDD / KYC & APU-PPT', uraian: 'Melakukan verifikasi identitas nasabah (e-KTP/NPWP) dan profil risiko sesuai ketentuan APU-PPT.', output: 'Form CDD/KYC lengkap' },
      { no: 8, kegiatan: 'Cross-selling produk dana & referral kredit', uraian: 'Menawarkan tabungan, deposito, dan meneruskan kebutuhan kredit nasabah kepada MO/unit bisnis.', output: 'Log cross-selling & referral' },
      { no: 9, kegiatan: 'Keamanan data & penataan meja kerja', uraian: 'Menjaga kerahasiaan password/data nasabah, menata formulir, dokumen, dan keamanan arsip front office.', output: 'Checklist penutupan meja' },
      { no: 10, kegiatan: 'Penyusunan laporan layanan harian CS', uraian: 'Menyampaikan ringkasan jumlah layanan, pembukaan/penutupan rekening, keluhan, dan referral kepada atasan.', output: 'Laporan harian CS' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Review keluhan & waktu penyelesaian layanan', uraian: 'Mengidentifikasi keluhan berulang, SLA penyelesaian, dan usulan perbaikan layanan.', output: 'Rekap keluhan mingguan' },
      { no: 2, kegiatan: 'Rekonsiliasi register buku tabungan & bilyet', uraian: 'Mencocokkan sisa stok surat berharga dana dengan register pemakaian mingguan.', output: 'Checklist rekonsiliasi stok' },
      { no: 3, kegiatan: 'Pemeriksaan kelengkapan formulir pembukaan rekening', uraian: 'Memastikan seluruh berkas CIF dan pembukaan rekening minggu berjalan telah diotorisasi lengkap.', output: 'Checklist kelengkapan CIF' },
      { no: 4, kegiatan: 'Follow-up referral produk ke unit bisnis', uraian: 'Memantau tindak lanjut prospek referral yang diteruskan ke MO dan FO.', output: 'Rekap konversi referral' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Rekap kinerja layanan bulanan', uraian: 'Menyusun rekap volume layanan, pembukaan/penutupan rekening, keluhan, dan indeks kepuasan.', output: 'Laporan layanan bulanan' },
      { no: 2, kegiatan: 'Pemeriksaan arsip & pembaruan data nasabah', uraian: 'Memeriksa ketertiban arsip dokumen nasabah dan melakukan pengkinian data (updating CIF).', output: 'Checklist arsip & CIF' },
      { no: 3, kegiatan: 'Laporan kepatuhan layanan & APU-PPT', uraian: 'Memastikan seluruh transaksi dan pembukaan rekening mematuhi ketentuan APU-PPT & pelindungan konsumen.', output: 'Laporan kepatuhan layanan' },
      { no: 4, kegiatan: 'Evaluasi pencapaian target dana & referral', uraian: 'Membandingkan capaian pembukaan rekening dan referral terhadap target bulanan.', output: 'Evaluasi & action plan' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Evaluasi kualitas layanan & tren keluhan', uraian: 'Menganalisis akar masalah keluhan nasabah selama 1 semester dan mengusulkan penyempurnaan SOP layanan.', output: 'Kajian layanan semester' },
      { no: 2, kegiatan: 'Pengembangan kompetensi front office', uraian: 'Mengikuti pelatihan pelayanan prima, pengenalan produk bank, dan penyegaran APU-PPT.', output: 'Bukti/rencana pelatihan' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Evaluasi kinerja tahunan Customer Service', uraian: 'Mengevaluasi capaian layanan, ketertiban administrasi, kepuasan nasabah, dan kepatuhan selama setahun.', output: 'Laporan evaluasi tahunan' },
      { no: 2, kegiatan: 'Inventarisasi & penertiban arsip nasabah', uraian: 'Melakukan penataan dan inventarisasi dokumen rekening sesuai kebijakan retensi arsip.', output: 'Berita acara inventarisasi' },
    ],
  },

  MO: {
    HARIAN: [
      { no: 1, kegiatan: 'Kunjungan calon debitur baru', uraian: 'Melakukan kunjungan prospek calon debitur baru sesuai target mingguan dan mencatat hasil/tindak lanjut.', output: 'Log kunjungan & daftar calon debitur baru' },
      { no: 2, kegiatan: 'Kunjungan nasabah eksisting & pelaku UMKM', uraian: 'Mengunjungi nasabah eksisting dan pelaku UMKM untuk pemeliharaan hubungan, top-up, dan penggalian potensi kredit/dana.', output: 'Catatan kunjungan nasabah & UMKM' },
      { no: 3, kegiatan: 'Penawaran produk kredit & pengajuan kredit masuk', uraian: 'Menawarkan produk kredit, mengumpulkan berkas permohonan, dan mencatat nominal pengajuan kredit masuk (Rp).', output: 'Register pengajuan kredit masuk' },
      { no: 4, kegiatan: 'Pengawalan persetujuan & realisasi pencairan kredit', uraian: 'Mengawal proses komite kredit hingga disetujui dan merealisasikan pencairan kredit (nominal Rp & jumlah debitur).', output: 'Catatan kredit disetujui & realisasi pencairan' },
      { no: 5, kegiatan: 'Penawaran & akuisisi nasabah tabungan baru', uraian: 'Menawarkan produk tabungan dan merealisasikan pembukaan rekening tabungan baru beserta nominal setoran (Rp).', output: 'Rekap nasabah & nominal tabungan baru' },
      { no: 6, kegiatan: 'Penawaran & akuisisi nasabah deposito baru', uraian: 'Menawarkan produk deposito dan merealisasikan penempatan deposito baru (rekening & nominal Rp).', output: 'Rekap nasabah & nominal deposito baru' },
      { no: 7, kegiatan: 'Follow-up calon nasabah & promosi/sosialisasi', uraian: 'Melakukan follow-up prospek kredit/dana serta melaksanakan kegiatan promosi dan sosialisasi produk BPR.', output: 'Log follow-up & dokumentasi promosi' },
      { no: 8, kegiatan: 'OS (Outstanding Kredit)', uraian: 'Isian posisi nominal Outstanding (OS) kredit kelolaan MO dalam Rupiah.', output: 'Nominal OS Kredit (Rp)' },
      { no: 9, kegiatan: 'Jumlah Rekening', uraian: 'Isian total jumlah rekening (NOA) kredit aktif kelolaan MO.', output: 'Total Jumlah Rekening (NOA)' },
      { no: 10, kegiatan: 'Penagihan kredit menunggak & penyelesaian tunggakan', uraian: 'Melakukan penagihan angsuran debitur menunggak dan mencatat jumlah debitur, nominal tertagih (Rp), serta hasilnya.', output: 'Laporan penagihan & penyelesaian tunggakan' },
      { no: 11, kegiatan: 'Kunjungan debitur bermasalah', uraian: 'Mengunjungi debitur bermasalah secara langsung untuk negosiasi pembayaran dan memastikan kondisi usaha/agunan.', output: 'Berita acara/log kunjungan bermasalah' },
      { no: 12, kegiatan: 'Penyampaian surat peringatan (SP)', uraian: 'Menyampaikan surat peringatan (SP1/SP2/SP3) kepada debitur menunggak sesuai ketentuan hari tunggakan.', output: 'Tanda terima surat peringatan' },
      { no: 13, kegiatan: 'NPL (Outstanding NPL)', uraian: 'Isian posisi nominal kredit bermasalah / NPL (Kol 3, 4, 5) kelolaan MO dalam Rupiah.', output: 'Nominal OS NPL (Rp)' },
      { no: 14, kegiatan: 'Jumlah Rekening NPL', uraian: 'Isian total jumlah rekening (NOA) kredit bermasalah / NPL (Kol 3, 4, 5) kelolaan MO.', output: 'Total Jumlah Rekening NPL (NOA)' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Pencapaian target calon debitur baru & pengajuan kredit masuk', uraian: 'Membandingkan target vs realisasi jumlah calon debitur baru (orang) dan nominal pengajuan kredit masuk (Rp) dibanding minggu lalu.', output: 'Laporan Target Kredit Mingguan' },
      { no: 2, kegiatan: 'Pencapaian target kredit disetujui, pencairan & jumlah debitur pencairan', uraian: 'Menghitung realisasi kredit disetujui (Rp), pencairan kredit (Rp), dan jumlah debitur pencairan (orang) terhadap target mingguan.', output: 'Rekap Realisasi Pencairan Mingguan' },
      { no: 3, kegiatan: 'Pencapaian target nasabah & nominal tabungan baru', uraian: 'Membandingkan target vs realisasi jumlah rekening tabungan baru dan nominal tabungan baru (Rp) dibanding minggu lalu.', output: 'Laporan Target Tabungan Mingguan' },
      { no: 4, kegiatan: 'Pencapaian target nasabah & nominal deposito baru', uraian: 'Membandingkan target vs realisasi jumlah rekening deposito baru dan nominal deposito baru (Rp) dibanding minggu lalu.', output: 'Laporan Target Deposito Mingguan' },
      { no: 5, kegiatan: 'Pencapaian pertumbuhan dana pihak ketiga (DPK)', uraian: 'Menghitung pertumbuhan DPK mingguan (Rp) dan persentase pencapaian terhadap target mingguan.', output: 'Rekap Pertumbuhan DPK Mingguan' },
      { no: 6, kegiatan: 'Realisasi kunjungan calon debitur, nasabah eksisting & pelaku UMKM', uraian: 'Mengevaluasi jumlah target vs realisasi kunjungan lapangan beserta hasil/tindak lanjutnya.', output: 'Rekap Kunjungan Mingguan MO' },
      { no: 7, kegiatan: 'Realisasi penawaran produk, follow-up & promosi/sosialisasi', uraian: 'Merekap target vs realisasi penawaran tabungan, deposito, kredit, follow-up calon nasabah, dan promosi/sosialisasi.', output: 'Rekap Aktivitas Pemasaran Mingguan' },
      { no: 8, kegiatan: 'OS (Outstanding Kredit)', uraian: 'Isian posisi nominal Outstanding (OS) kredit kelolaan MO per minggu dalam Rupiah.', output: 'Nominal OS Kredit Mingguan (Rp)' },
      { no: 9, kegiatan: 'Jumlah Rekening', uraian: 'Isian total jumlah rekening (NOA) kredit aktif kelolaan MO per minggu.', output: 'Total Jumlah Rekening Mingguan (NOA)' },
      { no: 10, kegiatan: 'Rekap penagihan kredit menunggak & penyelesaian tunggakan', uraian: 'Merekap jumlah debitur, nominal (Rp), dan hasil penagihan serta penyelesaian tunggakan selama minggu berjalan.', output: 'Rekap Penagihan Mingguan' },
      { no: 11, kegiatan: 'Rekap kunjungan debitur bermasalah', uraian: 'Merekap jumlah debitur bermasalah yang dikunjungi selama minggu berjalan.', output: 'Rekap Kunjungan Bermasalah Mingguan' },
      { no: 12, kegiatan: 'Rekap penyampaian surat peringatan (SP)', uraian: 'Merekap jumlah surat peringatan (SP1/SP2/SP3) yang disampaikan selama minggu berjalan.', output: 'Rekap SP Mingguan' },
      { no: 13, kegiatan: 'NPL (Outstanding NPL)', uraian: 'Isian posisi nominal kredit bermasalah / NPL (Kol 3, 4, 5) kelolaan MO per minggu dalam Rupiah.', output: 'Nominal OS NPL Mingguan (Rp)' },
      { no: 14, kegiatan: 'Jumlah Rekening NPL', uraian: 'Isian total jumlah rekening (NOA) kredit bermasalah / NPL (Kol 3, 4, 5) kelolaan MO per minggu.', output: 'Total Jumlah Rekening NPL Mingguan (NOA)' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Rekap pencapaian target calon debitur baru & pengajuan kredit bulanan', uraian: 'Mengakumulasi realisasi jumlah calon debitur baru dan nominal pengajuan kredit masuk selama 1 bulan.', output: 'Rekap Pengajuan Kredit Bulanan' },
      { no: 2, kegiatan: 'Rekap pencapaian target kredit disetujui & realisasi pencairan bulanan', uraian: 'Menghitung total kredit disetujui dan realisasi pencairan (Rp & orang) selama 1 bulan.', output: 'Laporan Realisasi Kredit Bulanan' },
      { no: 3, kegiatan: 'Rekap pencapaian target tabungan baru (rekening & nominal) bulanan', uraian: 'Mengevaluasi total penambahan nasabah dan nominal tabungan baru terhadap target bulanan.', output: 'Laporan Tabungan Bulanan MO' },
      { no: 4, kegiatan: 'Rekap pencapaian target deposito baru & pertumbuhan DPK bulanan', uraian: 'Mengevaluasi total penambahan nasabah, nominal deposito baru, dan pertumbuhan DPK bulanan.', output: 'Laporan Deposito & DPK Bulanan' },
      { no: 5, kegiatan: 'Evaluasi realisasi kunjungan calon debitur, eksisting & UMKM bulanan', uraian: 'Menilai tingkat konversi dari kunjungan calon debitur, nasabah eksisting, dan pelaku UMKM menjadi nasabah aktif.', output: 'Evaluasi Kunjungan Bulanan' },
      { no: 6, kegiatan: 'Evaluasi penawaran produk, follow-up & promosi/sosialisasi bulanan', uraian: 'Menilai efektivitas penawaran tabungan/deposito/kredit, follow-up, dan kegiatan promosi selama 1 bulan.', output: 'Laporan Pemasaran Bulanan' },
      { no: 7, kegiatan: 'Evaluasi penagihan menunggak, kunjungan bermasalah & surat peringatan bulanan', uraian: 'Merekap total debitur dan nominal penagihan, kunjungan bermasalah, serta SP selama 1 bulan.', output: 'Rekap Penagihan Bulanan' },
      { no: 8, kegiatan: 'OS (Outstanding Kredit)', uraian: 'Isian posisi nominal Outstanding (OS) kredit kelolaan MO akhir bulan dalam Rupiah.', output: 'Nominal OS Kredit Bulanan (Rp)' },
      { no: 9, kegiatan: 'Jumlah Rekening', uraian: 'Isian total jumlah rekening (NOA) kredit aktif kelolaan MO akhir bulan.', output: 'Total Jumlah Rekening Bulanan (NOA)' },
      { no: 10, kegiatan: 'NPL (Outstanding NPL)', uraian: 'Isian posisi nominal kredit bermasalah / NPL (Kol 3, 4, 5) kelolaan MO akhir bulan dalam Rupiah.', output: 'Nominal OS NPL Bulanan (Rp)' },
      { no: 11, kegiatan: 'Jumlah Rekening NPL', uraian: 'Isian total jumlah rekening (NOA) kredit bermasalah / NPL (Kol 3, 4, 5) kelolaan MO akhir bulan.', output: 'Total Jumlah Rekening NPL Bulanan (NOA)' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Evaluasi pencapaian target kredit (pengajuan & pencairan) semesteran', uraian: 'Mengevaluasi capaian calon debitur baru, pengajuan masuk, kredit disetujui, dan pencairan selama 1 semester.', output: 'Laporan Evaluasi Kredit Semesteran' },
      { no: 2, kegiatan: 'Evaluasi pencapaian target tabungan, deposito & DPK semesteran', uraian: 'Mengevaluasi pertumbuhan jumlah rekening dan nominal tabungan, deposito, serta DPK selama 6 bulan.', output: 'Laporan Evaluasi Dana Semesteran' },
      { no: 3, kegiatan: 'Evaluasi produktivitas kunjungan calon debitur, eksisting, UMKM & promosi', uraian: 'Menilai efektivitas kanal prospek, kunjungan lapangan, penawaran produk, dan kegiatan sosialisasi selama 1 semester.', output: 'Kajian Pemasaran Semesteran' },
      { no: 4, kegiatan: 'Evaluasi efektivitas penagihan, kunjungan bermasalah & SP semesteran', uraian: 'Menilai tingkat keberhasilan penyelesaian kredit bermasalah dan pemulihan tunggakan selama 1 semester.', output: 'Laporan Remedial MO Semesteran' },
      { no: 5, kegiatan: 'OS (Outstanding Kredit)', uraian: 'Isian posisi nominal Outstanding (OS) kredit kelolaan MO akhir semester dalam Rupiah.', output: 'Nominal OS Kredit Semesteran (Rp)' },
      { no: 6, kegiatan: 'Jumlah Rekening', uraian: 'Isian total jumlah rekening (NOA) kredit aktif kelolaan MO akhir semester.', output: 'Total Jumlah Rekening Semesteran (NOA)' },
      { no: 7, kegiatan: 'NPL (Outstanding NPL)', uraian: 'Isian posisi nominal kredit bermasalah / NPL (Kol 3, 4, 5) kelolaan MO akhir semester dalam Rupiah.', output: 'Nominal OS NPL Semesteran (Rp)' },
      { no: 8, kegiatan: 'Jumlah Rekening NPL', uraian: 'Isian total jumlah rekening (NOA) kredit bermasalah / NPL (Kol 3, 4, 5) kelolaan MO akhir semester.', output: 'Total Jumlah Rekening NPL Semesteran (NOA)' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Evaluasi pencapaian target kredit tahunan (debitur baru & pencairan)', uraian: 'Menyusun laporan realisasi kredit tahunan meliputi calon debitur baru, pengajuan, persetujuan, dan pencairan.', output: 'Laporan Kinerja Kredit Tahunan MO' },
      { no: 2, kegiatan: 'Evaluasi pencapaian target tabungan, deposito & pertumbuhan DPK tahunan', uraian: 'Mengevaluasi total penambahan rekening dan nominal tabungan, deposito, serta pertumbuhan DPK selama 1 tahun.', output: 'Laporan Kinerja Dana Tahunan MO' },
      { no: 3, kegiatan: 'Evaluasi tahunan aktivitas kunjungan & promosi pemasaran', uraian: 'Menilai total kunjungan calon debitur, nasabah eksisting, UMKM, penawaran produk, dan promosi selama 1 tahun.', output: 'Rekap Aktivitas Pemasaran Tahunan' },
      { no: 4, kegiatan: 'Evaluasi tahunan penagihan, kunjungan bermasalah & surat peringatan', uraian: 'Mengevaluasi total recovery penagihan, efektivitas surat peringatan, dan penyelesaian tunggakan tahunan.', output: 'Laporan Penanganan Bermasalah Tahunan' },
      { no: 5, kegiatan: 'OS (Outstanding Kredit)', uraian: 'Isian posisi nominal Outstanding (OS) kredit kelolaan MO akhir tahun dalam Rupiah.', output: 'Nominal OS Kredit Tahunan (Rp)' },
      { no: 6, kegiatan: 'Jumlah Rekening', uraian: 'Isian total jumlah rekening (NOA) kredit aktif kelolaan MO akhir tahun.', output: 'Total Jumlah Rekening Tahunan (NOA)' },
      { no: 7, kegiatan: 'NPL (Outstanding NPL)', uraian: 'Isian posisi nominal kredit bermasalah / NPL (Kol 3, 4, 5) kelolaan MO akhir tahun dalam Rupiah.', output: 'Nominal OS NPL Tahunan (Rp)' },
      { no: 8, kegiatan: 'Jumlah Rekening NPL', uraian: 'Isian total jumlah rekening (NOA) kredit bermasalah / NPL (Kol 3, 4, 5) kelolaan MO akhir tahun.', output: 'Total Jumlah Rekening NPL Tahunan (NOA)' },
    ],
  },

  FO: {
    HARIAN: [
      { no: 1, kegiatan: 'Perencanaan jadwal kunjungan & prospek dana', uraian: 'Menyusun daftar calon deposan, penabung potensial, instansi, dan komunitas yang akan dikunjungi.', output: 'Jadwal kunjungan harian FO' },
      { no: 2, kegiatan: 'Prospecting & akuisisi nasabah dana baru', uraian: 'Melakukan penawaran produk tabungan dan deposito kepada calon nasabah baru secara aktif.', output: 'Daftar prospek dana harian' },
      { no: 3, kegiatan: 'Kunjungan & pemeliharaan nasabah prima', uraian: 'Menjalin hubungan baik (relationship management) dengan nasabah deposan dan penabung utama.', output: 'Log kunjungan nasabah dana' },
      { no: 4, kegiatan: 'Layanan jemput bola setoran tabungan/deposito', uraian: 'Melaksanakan layanan jemput bola sesuai SOP, menerbitkan tanda terima resmi, dan menyetorkan di hari yang sama.', output: 'Tanda terima & bukti setor' },
      { no: 5, kegiatan: 'Monitoring deposito jatuh tempo (ARO/pencairan)', uraian: 'Menghubungi nasabah sebelum jatuh tempo deposito untuk memastikan perpanjangan (rollover).', output: 'Daftar monitoring jatuh tempo' },
      { no: 6, kegiatan: 'Koordinasi pembukaan rekening dengan CS/Teller', uraian: 'Memastikan dokumen pembukaan rekening dana lengkap dan diproses tepat waktu oleh CS/Teller.', output: 'Checklist berkas dana' },
      { no: 7, kegiatan: 'Verifikasi profil nasabah & APU-PPT', uraian: 'Menggali sumber dana dan profil nasabah secara akurat sesuai ketentuan APU-PPT.', output: 'Form CDD/profil nasabah' },
      { no: 8, kegiatan: 'Cross-selling & referral kredit ke MO', uraian: 'Mengidentifikasi kebutuhan pembiayaan nasabah dana dan meneruskannya kepada MO.', output: 'Log referral kredit' },
      { no: 9, kegiatan: 'Pemantauan kompetitor & suku bunga pasar', uraian: 'Mencatat informasi promo/suku bunga bank sekitar sebagai bahan masukan manajemen.', output: 'Catatan info pasar' },
      { no: 10, kegiatan: 'Laporan harian penghimpunan dana FO', uraian: 'Menyampaikan rekap dana masuk, dana keluar, prospek, dan kunjungan kepada atasan.', output: 'Laporan harian FO' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Review pipeline penghimpunan dana mingguan', uraian: 'Mengevaluasi prospek dana potensial dan menetapkan jadwal tindak lanjut minggu berikutnya.', output: 'Pipeline dana mingguan' },
      { no: 2, kegiatan: 'Monitoring net growth tabungan & deposito', uraian: 'Membandingkan dana masuk vs pencairan (net growth) dan menganalisis penyebab penarikan besar.', output: 'Rekap pertumbuhan dana' },
      { no: 3, kegiatan: 'Evaluasi tingkat retensi deposito jatuh tempo', uraian: 'Memastikan rasio perpanjangan deposito tetap terjaga sesuai target.', output: 'Rekap rollover deposito' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Laporan pencapaian target penghimpunan dana', uraian: 'Menyusun rekap realisasi tabungan, deposito, dan jumlah nasabah baru dibandingkan target bulanan.', output: 'Laporan kinerja FO bulanan' },
      { no: 2, kegiatan: 'Analisis konsentrasi & stabilitas dana pihak ketiga', uraian: 'Memetakan sebaran deposan inti dan rencana diversifikasi sumber dana murah (CASA).', output: 'Analisis DPK bulanan' },
      { no: 3, kegiatan: 'Evaluasi program promosi & literasi dana', uraian: 'Menilai efektivitas kegiatan sosialisasi/edukasi tabungan ke sekolah, instansi, atau komunitas.', output: 'Laporan kegiatan promosi' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Evaluasi portofolio & loyalitas nasabah dana', uraian: 'Menilai tingkat kepuasan dan retensi nasabah inti serta merancang program apresiasi.', output: 'Evaluasi semester FO' },
      { no: 2, kegiatan: 'Pengembangan kompetensi pemasaran dana', uraian: 'Mengikuti pelatihan penjualan, layanan prima, dan kepatuhan APU-PPT.', output: 'Bukti pelatihan' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penyusunan rencana kerja penghimpunan dana tahunan', uraian: 'Menyusun strategi pencapaian target DPK, peningkatan CASA, dan jadwal kegiatan literasi/inklusi.', output: 'Rencana kerja tahunan FO' },
      { no: 2, kegiatan: 'Evaluasi tahunan pertumbuhan DPK', uraian: 'Menyusun laporan evaluasi tahunan pencapaian target dana dan rekomendasi pengembangan produk.', output: 'Laporan evaluasi tahunan' },
    ],
  },

  STAF_LEGAL: {
    HARIAN: [
      { no: 1, kegiatan: 'Verifikasi keabsahan dokumen hukum & identitas', uraian: 'Memeriksa legalitas calon debitur (KTP, KK, Akta Nikah, legalitas badan usaha, NIB/SIUP).', output: 'Checklist verifikasi legal' },
      { no: 2, kegiatan: 'Pemeriksaan legalitas dokumen agunan', uraian: 'Memeriksa keaslian dan status hukum sertifikat (SHM/SHGB), BPKB, SK, dan kesesuaian kepemilikan.', output: 'Lembar opini/cek legal agunan' },
      { no: 3, kegiatan: 'Penyusunan & review Perjanjian Kredit (PK)', uraian: 'Menyiapkan draft PK, addendum, restrukturisasi, dan perjanjian asesoris sesuai ketentuan hukum.', output: 'Draft PK / Addendum' },
      { no: 4, kegiatan: 'Koordinasi notaris / PPAT untuk pengikatan', uraian: 'Mengkoordinasikan pembuatan akta SKMHT, APHT, Fidusia, dan pengecekan sertifikat ke BPN.', output: 'Log koordinasi notaris/PPAT' },
      { no: 5, kegiatan: 'Monitoring covernote notaris & proses HT-el', uraian: 'Memantau masa berlaku covernote dan progres pendaftaran Hak Tanggungan Elektronik / Fidusia.', output: 'Register covernote & HT' },
      { no: 6, kegiatan: 'Penyiapan dokumen somasi & surat hukum', uraian: 'Menyusun draft surat peringatan hukum/somasi atau tanggapan hukum atas kredit bermasalah.', output: 'Draft surat somasi/hukum' },
      { no: 7, kegiatan: 'Review perjanjian kerjasama (PKS) pihak ketiga', uraian: 'Menelaah draft PKS dengan asuransi, penjamin (Jamkrida/Askrindo), vendor, dan mitra lainnya.', output: 'Catatan review PKS' },
      { no: 8, kegiatan: 'Administrasi roya & pelepasan hak tanggungan', uraian: 'Memverifikasi kelengkapan dokumen roya dan surat keterangan lunas terkait legalitas agunan.', output: 'Berkas roya terverifikasi' },
      { no: 9, kegiatan: 'Pengarsipan dokumen hukum & perkara', uraian: 'Menyimpan dan mengindeks dokumen legal, akta, covernote, dan berkas perkara secara tertib.', output: 'Register arsip legal' },
      { no: 10, kegiatan: 'Konsultasi & dukungan hukum unit kerja', uraian: 'Memberikan pendampingan/penjelasan aspek hukum bagi unit kredit, remedial, dan operasional.', output: 'Log layanan konsultasi legal' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Monitoring outstanding covernote & pengikatan', uraian: 'Menindaklanjuti covernote yang mendekati jatuh tempo kepada notaris/PPAT terkait.', output: 'Daftar aging covernote' },
      { no: 2, kegiatan: 'Update progres penanganan perkara & lelang', uraian: 'Memantau status proses litigasi, eksekusi hak tanggungan/fidusia, atau lelang KPKNL.', output: 'Laporan status perkara' },
      { no: 3, kegiatan: 'Koordinasi berkas hukum dengan Remedial & Admin Kredit', uraian: 'Menyelaraskan kelengkapan bukti hukum untuk penanganan debitur macet.', output: 'Notulen koordinasi' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Laporan rekap pengikatan & covernote bulanan', uraian: 'Menyusun laporan jumlah pengikatan selesai, dalam proses, dan covernote jatuh tempo.', output: 'Laporan legal bulanan' },
      { no: 2, kegiatan: 'Evaluasi kinerja rekanan Notaris / PPAT', uraian: 'Menilai ketepatan waktu penyelesaian akta dan kualitas layanan rekanan notaris.', output: 'Evaluasi rekanan notaris' },
      { no: 3, kegiatan: 'Review regulasi & peraturan perbankan terbaru', uraian: 'Mengidentifikasi perubahan peraturan OJK/hukum perdata yang berdampak pada perjanjian BPR.', output: 'Ringkasan regulasi' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Audit kelengkapan legalitas berkas kredit', uraian: 'Melakukan sampling pemeriksaan kelengkapan pengikatan dan keabsahan PK bersama unit terkait.', output: 'Laporan audit legal' },
      { no: 2, kegiatan: 'Review & pembaruan template perjanjian BPR', uraian: 'Memperbarui standar klausula PK, akta jaminan, dan PKS sesuai regulasi terbaru.', output: 'Template PK terbarukan' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Evaluasi tahunan risiko hukum & litigasi', uraian: 'Menyusun evaluasi penanganan sengketa, eksekusi agunan, dan efektivitas mitigasi risiko hukum.', output: 'Laporan tahunan legal' },
      { no: 2, kegiatan: 'Evaluasi & perpanjangan PKS rekanan', uraian: 'Meninjau masa berlaku seluruh PKS (notaris, asuransi, penjamin, vendor) untuk perpanjangan.', output: 'Daftar status PKS tahunan' },
    ],
  },

  SATPAM: {
    HARIAN: [
      { no: 1, kegiatan: 'Apel & serah terima tugas jaga (shift)', uraian: 'Melakukan serah terima kunci, buku mutasi jaga, perlengkapan keamanan, dan pengecekan kondisi kantor.', output: 'Buku mutasi serah terima' },
      { no: 2, kegiatan: 'Pemeriksaan keamanan area kantor sebelum buka', uraian: 'Memeriksa pintu, jendela, gembok, CCTV, lampu, dan area parkir sebelum jam operasional dimulai.', output: 'Checklist patroli pagi' },
      { no: 3, kegiatan: 'Penyambutan nasabah dengan 3S (Senyum, Salam, Sapa)', uraian: 'Membukakan pintu, menyapa nasabah dengan ramah, dan mengarahkan ke antrean CS/Teller.', output: 'Standar layanan frontliner' },
      { no: 4, kegiatan: 'Pengaturan antrean & ketertiban ruang layanan', uraian: 'Membantu kelancaran antrean nasabah dan memastikan ketertiban serta kenyamanan banking hall.', output: 'Catatan kelancaran layanan' },
      { no: 5, kegiatan: 'Pengaturan parkir & keamanan kendaraan nasabah', uraian: 'Mengatur kerapian parkir kendaraan nasabah/pegawai dan mengawasi keamanan area parkir.', output: 'Log pengawasan parkir' },
      { no: 6, kegiatan: 'Pencatatan tamu & vendor (buku tamu)', uraian: 'Memeriksa identitas tamu non-nasabah/vendor, mencatat di buku tamu, dan memberikan kartu visitor.', output: 'Buku registrasi tamu' },
      { no: 7, kegiatan: 'Pengawalan pengambilan/penyetoran kas', uraian: 'Melakukan pengawalan keamanan saat pengiriman/pengambilan uang tunai antar kantor atau bank.', output: 'Log pengawalan kas' },
      { no: 8, kegiatan: 'Patroli keliling area kantor secara berkala', uraian: 'Melakukan kontrol rutin ke ruang arsip, brankas (area luar), mesin genset, dan sekeliling gedung.', output: 'Log patroli berkala' },
      { no: 9, kegiatan: 'Pengawasan CCTV & deteksi potensi gangguan', uraian: 'Memantau layar monitor CCTV dan segera bertindak/melapor bila ditemukan aktivitas mencurigakan.', output: 'Catatan pemantauan CCTV' },
      { no: 10, kegiatan: 'Pemeriksaan keamanan tutup kantor & penguncian', uraian: 'Memastikan seluruh pintu terkunci, AC/lampu/perangkat mati sesuai prosedur, dan mengisi buku mutasi.', output: 'Checklist penutupan kantor' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Pengecekan fungsi alat keamanan & APAR', uraian: 'Memeriksa kondisi fisik APAR, senter, HT, alarm, dan lampu penerangan luar kantor.', output: 'Checklist alat keamanan' },
      { no: 2, kegiatan: 'Review catatan buku mutasi & insiden mingguan', uraian: 'Melaporkan seluruh kejadian penting atau potensi kerawanan kepada Staf Umum/Kepala Cabang.', output: 'Laporan keamanan mingguan' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Rekap laporan keamanan & ketertiban bulanan', uraian: 'Menyusun rekap insiden keamanan, jadwal shift, dan kebutuhan perlengkapan jaga.', output: 'Laporan bulanan satpam' },
      { no: 2, kegiatan: 'Koordinasi keamanan lingkungan / kepolisian setempat', uraian: 'Menjalin komunikasi rutin dengan aparat keamanan setempat untuk antisipasi gangguan.', output: 'Catatan koordinasi' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Simulasi tanggap darurat & kebakaran', uraian: 'Mengikuti pelatihan/simulasi evakuasi, penggunaan APAR, dan penanganan kondisi darurat.', output: 'Berita acara simulasi' },
      { no: 2, kegiatan: 'Evaluasi kerawanan fisik gedung & CCTV', uraian: 'Memberikan masukan titik buta CCTV atau perbaikan pagar/kunci kepada bagian Umum.', output: 'Usulan perbaikan keamanan' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Evaluasi kinerja & kedisiplinan tahunan', uraian: 'Mengevaluasi tingkat keamanan kantor, pelayanan nasabah, dan kepatuhan SOP pengamanan.', output: 'Evaluasi tahunan satpam' },
      { no: 2, kegiatan: 'Pemeriksaan kelayakan seragam & atribut keamanan', uraian: 'Mengajukan peremajaan seragam, KTA Satpam, dan perlengkapan pengamanan.', output: 'Daftar kebutuhan tahunan' },
    ],
  },

  OB: {
    HARIAN: [
      { no: 1, kegiatan: 'Pembersihan ruang layanan (banking hall) pagi', uraian: 'Menyapu, mengepel lantai, membersihkan kaca pintu, dan merapikan kursi tunggu sebelum kantor buka.', output: 'Ruang layanan bersih' },
      { no: 2, kegiatan: 'Pembersihan meja kerja & ruang pimpinan', uraian: 'Membersihkan debu pada meja kerja, kursi, dan perlengkapan kantor tanpa memindahkan dokumen penting.', output: 'Checklist kebersihan ruang' },
      { no: 3, kegiatan: 'Pembersihan toilet & pantry kantor', uraian: 'Membersihkan toilet nasabah/pegawai, memastikan ketersediaan air, sabun, tisu, dan pengharum ruangan.', output: 'Checklist kebersihan toilet' },
      { no: 4, kegiatan: 'Penyiapan minuman & jamuan tamu/pegawai', uraian: 'Menyiapkan air minum pegawai serta menyajikan minuman/konsumsi untuk tamu dan rapat.', output: 'Layanan konsumsi tertib' },
      { no: 5, kegiatan: 'Pengelolaan & pembuangan sampah kantor', uraian: 'Mengosongkan tempat sampah di setiap ruangan secara rutin dan menjaga kebersihan tempat pembuangan.', output: 'Area bebas sampah' },
      { no: 6, kegiatan: 'Pembersihan halaman, teras & area parkir', uraian: 'Menyapu halaman depan, teras, merawat tanaman kantor, dan menjaga kerapian lingkungan luar.', output: 'Area luar rapi & bersih' },
      { no: 7, kegiatan: 'Bantuan distribusi surat & dokumen internal', uraian: 'Membantu pengiriman surat, fotokopi, penjilidan, dan pengantaran berkas antar bagian sesuai arahan.', output: 'Log pengantaran dokumen' },
      { no: 8, kegiatan: 'Kontrol kebersihan berkala di jam operasional', uraian: 'Melakukan pengecekan ulang kebersihan toilet, lantai, dan ruang tunggu pada siang hari.', output: 'Checklist kontrol siang' },
      { no: 9, kegiatan: 'Pengecekan ketersediaan perlengkapan kebersihan & pantry', uraian: 'Memantau stok sabun, tisu, cairan pembersih, galon air, teh/kopi dan melapor bila hampir habis.', output: 'Catatan stok kebutuhan' },
      { no: 10, kegiatan: 'Pengecekan & perapian ruangan akhir hari', uraian: 'Merapikan kembali ruang rapat/layanan, mematikan dispenser/peralatan pantry, dan cek keran air.', output: 'Checklist penutupan OB' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Pembersihan menyeluruh (general cleaning) mingguan', uraian: 'Membersihkan kaca jendela, sela-sela jendela, kipas/ventilasi, dan sudut ruangan secara mendalam.', output: 'Checklist general cleaning' },
      { no: 2, kegiatan: 'Pencucian lap, keset & peralatan kebersihan', uraian: 'Mencuci dan menjemur keset, kain pel, serta memastikan alat kebersihan tertata rapi.', output: 'Alat kebersihan terawat' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Pengajuan kebutuhan barang kebersihan & pantry', uraian: 'Menyusun daftar kebutuhan rutin bahan pembersih dan kebutuhan pantry untuk diajukan ke Staf Umum.', output: 'Daftar pengajuan bulanan' },
      { no: 2, kegiatan: 'Pembersihan ruang arsip & gudang (didampingi)', uraian: 'Membersihkan debu di area ruang arsip/gudang dengan pendampingan petugas berwenang.', output: 'Catatan pembersihan arsip' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Pembersihan mendalam fasilitas & pengecekan kerusakan', uraian: 'Melaporkan kerusakan ringan (keran bocor, lampu mati, engsel rusak) untuk perbaikan rutin.', output: 'Daftar laporan perbaikan' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Evaluasi kebersihan & pemeliharaan fasilitas tahunan', uraian: 'Mengevaluasi kebutuhan peremajaan alat kebersihan dan standar kerapian lingkungan kerja.', output: 'Evaluasi tahunan OB' },
    ],
  },

  KABAG_KEPATUHAN: {
    HARIAN: [
      { no: 1, kegiatan: 'Review kepatuhan operasional & transaksi harian', uraian: 'Memantau pelaksanaan SOP dan memastikan aktivitas bisnis tidak melanggar ketentuan OJK/BI.', output: 'Catatan pemantauan kepatuhan' },
      { no: 2, kegiatan: 'Pengawasan penerapan program APU-PPT & PPPSPM', uraian: 'Memantau verifikasi nasabah berisiko tinggi (PEP/DTTOT) dan identifikasi transaksi mencurigakan.', output: 'Log monitoring APU-PPT' },
      { no: 3, kegiatan: 'Review kepatuhan kebijakan & produk/aktivitas baru', uraian: 'Menelaah kesesuaian program pemasaran, kredit, dan operasional terhadap regulasi yang berlaku.', output: 'Opini kepatuhan (compliance review)' },
      { no: 4, kegiatan: 'Monitoring jadwal pelaporan regulator (OJK/PPATK/LPS)', uraian: 'Memastikan seluruh laporan wajib bulanan/insidental disiapkan tepat waktu sebelum batas akhir.', output: 'Kalender kendali pelaporan' },
      { no: 5, kegiatan: 'Pengawasan penanganan pengaduan & pelindungan konsumen', uraian: 'Memantau penyelesaian pengaduan nasabah agar sesuai SLA POJK Pelindungan Konsumen.', output: 'Log monitoring pengaduan' },
      { no: 6, kegiatan: 'Monitoring tindak lanjut komitmen kepada OJK', uraian: 'Memantau progres pemenuhan rekomendasi atau sanksi/komitmen pengawasan regulator.', output: 'Matriks tindak lanjut OJK' },
      { no: 7, kegiatan: 'Koordinasi manajemen risiko & kepatuhan unit kerja', uraian: 'Memberikan arahan teknis kepatuhan kepada Kepala Cabang, Kabag Ops, dan Kabag Marketing.', output: 'Catatan koordinasi kepatuhan' },
      { no: 8, kegiatan: 'Review pembaruan peraturan regulator terbaru', uraian: 'Memantau terbitnya POJK, SEOJK, PBI, atau ketentuan PPATK terbaru dan menganalisis dampaknya.', output: 'Log pemantauan regulasi' },
      { no: 9, kegiatan: 'Supervisi pekerjaan Staf Kepatuhan', uraian: 'Memeriksa hasil kertas kerja uji kepatuhan, laporan PPATK, dan dokumentasi Staf Kepatuhan.', output: 'Paraf review kertas kerja' },
      { no: 10, kegiatan: 'Pelaporan isu kepatuhan kritis kepada Direksi', uraian: 'Menyampaikan eskalasi potensi pelanggaran atau risiko kepatuhan segera kepada Direktur Kepatuhan.', output: 'Memo/laporan kepatuhan' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Review hasil uji petik kepatuhan transaksi', uraian: 'Menelaah hasil sampling kepatuhan kredit (BMPK, agunan, SLIK) dan operasional (APU-PPT).', output: 'Laporan uji kepatuhan mingguan' },
      { no: 2, kegiatan: 'Monitoring pelaporan LTKM / LTKT / SIPESAT', uraian: 'Memastikan pelaporan transaksi ke PPATK dilakukan akurat dan tepat waktu bila ada indikasi.', output: 'Rekap pelaporan PPATK' },
      { no: 3, kegiatan: 'Rapat koordinasi fungsi kepatuhan & manajemen risiko', uraian: 'Membahas mitigasi risiko operasional, hukum, dan kepatuhan bersama unit terkait.', output: 'Notulen rapat mingguan' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Review laporan BMPK, KPMM & rasio kehati-hatian', uraian: 'Memastikan rasio kesehatan bank dan batas maksimum pemberian kredit selalu memenuhi ketentuan.', output: 'Lembar uji rasio kepatuhan' },
      { no: 2, kegiatan: 'Penyusunan laporan pelaksanaan fungsi kepatuhan bulanan', uraian: 'Menyampaikan rekap kepatuhan pelaporan, APU-PPT, dan pengaduan nasabah kepada Direksi.', output: 'Laporan kepatuhan bulanan' },
      { no: 3, kegiatan: 'Sosialisasi regulasi baru ke seluruh unit kerja', uraian: 'Menyebarkan ringkasan perubahan aturan regulator agar dipahami seluruh pegawai.', output: 'Memo sosialisasi regulasi' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Penyusunan laporan pelaksanaan fungsi kepatuhan & APU-PPT ke OJK', uraian: 'Menyusun dan menyampaikan laporan semesteran fungsi kepatuhan dan penerapan APU-PPT.', output: 'Laporan semesteran OJK' },
      { no: 2, kegiatan: 'Penilaian profil risiko & tata kelola (GCG)', uraian: 'Melakukan self-assessment penerapan Tata Kelola dan profil risiko kepatuhan BPR.', output: 'Kertas kerja GCG & profil risiko' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penyusunan Program Kerja Kepatuhan & APU-PPT tahunan', uraian: 'Menyusun rencana kerja uji kepatuhan, pelatihan APU-PPT, dan review kebijakan tahunan.', output: 'Program kerja kepatuhan' },
      { no: 2, kegiatan: 'Laporan tahunan GCG & pengkinian kebijakan internal', uraian: 'Menyusun laporan penerapan GCG tahunan dan memastikan seluruh SOP selaras dengan POJK terbaru.', output: 'Laporan GCG tahunan' },
    ],
  },

  KABAG_AUDIT_INTERNAL_SAF: {
    HARIAN: [
      { no: 1, kegiatan: 'Supervisi pelaksanaan penugasan audit harian', uraian: 'Mengarahkan dan memantau progres audit lapangan maupun audit berkas yang dilakukan Staf Audit & SAF.', output: 'Log penugasan audit' },
      { no: 2, kegiatan: 'Pemantauan indikator fraud (Red Flags) harian', uraian: 'Memantau transaksi anomali, koreksi berulang, selisih kas, dan potensi indikasi fraud (SAF).', output: 'Catatan pemantauan SAF' },
      { no: 3, kegiatan: 'Review kertas kerja pemeriksaan (KKP) staf', uraian: 'Memeriksa kelengkapan bukti audit, ketepatan temuan, dan objektivitas analisis Staf Audit.', output: 'KKP tereview & diparaf' },
      { no: 4, kegiatan: 'Pemantauan log aktivitas & akses sistem (read-only)', uraian: 'Menelaah log aktivitas user dan transaksi sensitif pada aplikasi monitoring dan CBS.', output: 'Log pemantauan sistem' },
      { no: 5, kegiatan: 'Monitoring tindak lanjut temuan audit (MTT)', uraian: 'Memantau komitmen dan bukti perbaikan atas temuan audit internal maupun pemeriksaan OJK.', output: 'Matriks tindak lanjut temuan' },
      { no: 6, kegiatan: 'Penanganan laporan pengaduan indikasi fraud (Whistleblowing)', uraian: 'Menerima, memverifikasi awal, dan menjaga kerahasiaan informasi dugaan penyimpangan/fraud.', output: 'Register penanganan SAF' },
      { no: 7, kegiatan: 'Koordinasi audit dengan unit kerja terperiksa', uraian: 'Melakukan klarifikasi temuan sementara (exit meeting) secara objektif dan independen.', output: 'Berita acara klarifikasi' },
      { no: 8, kegiatan: 'Review laporan collecting, RAB & subrogasi', uraian: 'Melakukan pengawasan berbasis risiko terhadap akurasi data RAB, collecting, dan subrogasi.', output: 'Catatan pengawasan risiko' },
      { no: 9, kegiatan: 'Pengendalian kerahasiaan dokumen audit & SAF', uraian: 'Memastikan seluruh kertas kerja audit dan berkas investigasi fraud tersimpan aman.', output: 'Checklist keamanan dokumen' },
      { no: 10, kegiatan: 'Pelaporan temuan kritis kepada Direktur Utama', uraian: 'Segera melaporkan temuan berisiko tinggi atau indikasi fraud kepada Direktur Utama/Dewan Komisaris.', output: 'Laporan khusus audit/SAF' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Evaluasi progres Program Kerja Audit (PKAT)', uraian: 'Membandingkan realisasi pelaksanaan audit terhadap jadwal PKAT mingguan.', output: 'Rekap progres audit' },
      { no: 2, kegiatan: 'Review efektivitas pengendalian anti-fraud (4 pilar SAF)', uraian: 'Meninjau pencegahan, deteksi, investigasi, dan pemantauan strategi anti-fraud.', output: 'Laporan review SAF mingguan' },
      { no: 3, kegiatan: 'Penelaahan laporan hasil audit (LHA)', uraian: 'Menyelesaikan dan menerbitkan LHA atas unit kantor kas/cabang yang telah diperiksa.', output: 'Dokumen LHA final' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Penyusunan laporan hasil audit & SAF bulanan', uraian: 'Merangkum seluruh temuan audit, status tindak lanjut, dan insiden fraud bulanan untuk Direksi.', output: 'Laporan bulanan Audit & SAF' },
      { no: 2, kegiatan: 'Evaluasi risiko tinggi per kantor kas & cabang', uraian: 'Memetakan kantor dengan tingkat temuan/risiko tertinggi untuk prioritas audit berikutnya.', output: 'Peta risiko bulanan' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Laporan pelaksanaan audit intern & SAF semesteran ke OJK', uraian: 'Menyusun laporan pokok hasil audit intern dan laporan penerapan Strategi Anti-Fraud (SAF) ke OJK.', output: 'Laporan semesteran OJK' },
      { no: 2, kegiatan: 'Supervisi stock opname menyeluruh kas & agunan', uraian: 'Memimpin pemeriksaan fisik agunan, dokumen kredit, dan kas secara berkala.', output: 'Berita acara stock opname' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penyusunan PKAT & rencana kerja SAF tahunan', uraian: 'Menyusun Program Kerja Audit Tahunan berbasis risiko untuk disetujui Direktur Utama & Komisaris.', output: 'Dokumen PKAT tahunan' },
      { no: 2, kegiatan: 'Evaluasi tahunan sistem pengendalian intern & piagam audit', uraian: 'Mengevaluasi kecukupan Internal Audit Charter, kompetensi auditor, dan efektivitas pengendalian.', output: 'Laporan evaluasi tahunan' },
    ],
  },

  STAF_IT: {
    HARIAN: [
      { no: 1, kegiatan: 'Pengecekan server, jaringan & koneksi antar kantor', uraian: 'Memastikan server CBS, jaringan VPN/internet kantor pusat, cabang, dan 14 kantor kas berjalan stabil.', output: 'Checklist uptime jaringan' },
      { no: 2, kegiatan: 'Monitoring proses backup database harian', uraian: 'Memastikan backup data CBS dan aplikasi internal berjalan otomatis serta memverifikasi integritas file.', output: 'Log backup harian' },
      { no: 3, kegiatan: 'Dukungan helpdesk & troubleshooting perangkat', uraian: 'Menangani gangguan komputer, printer passbook, scanner, dan aplikasi yang dilaporkan pegawai.', output: 'Log tiket helpdesk IT' },
      { no: 4, kegiatan: 'Pemeliharaan & monitoring aplikasi Smart Monitoring', uraian: 'Memastikan aplikasi monitoring agunan, collecting, KPI, RAB, dan subrogasi beroperasi normal.', output: 'Log status aplikasi' },
      { no: 5, kegiatan: 'Pengelolaan hak akses & akun user sistem', uraian: 'Memproses pembuatan, perubahan, reset password, atau penonaktifan user sesuai persetujuan pejabat.', output: 'Register perubahan akses' },
      { no: 6, kegiatan: 'Monitoring keamanan sistem & antivirus', uraian: 'Memantau update antivirus, firewall, dan potensi ancaman siber atau akses tidak sah.', output: 'Log keamanan sistem' },
      { no: 7, kegiatan: 'Dukungan proses End of Day (EOD) & CBS', uraian: 'Memantau kelancaran proses tutup hari (EOD) CBS dan membantu penyelesaian kendala teknis.', output: 'Catatan status EOD' },
      { no: 8, kegiatan: 'Pemeliharaan perangkat CCTV & absensi', uraian: 'Memastikan rekaman CCTV seluruh kantor aktif dan mesin absensi tersinkronisasi baik.', output: 'Checklist CCTV & absensi' },
      { no: 9, kegiatan: 'Pengolahan & penarikan data pelaporan', uraian: 'Membantu penarikan data nominatif, pembayaran, dan laporan teknis untuk kebutuhan unit kerja.', output: 'Log permintaan data' },
      { no: 10, kegiatan: 'Dokumentasi insiden & perubahan sistem harian', uraian: 'Mencatat setiap gangguan teknis, akar penyebab, dan solusi perbaikan pada log harian IT.', output: 'Laporan harian IT' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Uji coba restore backup & ruang penyimpanan', uraian: 'Memeriksa kapasitas harddisk server/cloud dan melakukan uji coba pembacaan file backup.', output: 'Log uji backup mingguan' },
      { no: 2, kegiatan: 'Review log error sistem & performa jaringan', uraian: 'Menganalisis gangguan berulang di kantor kas/cabang dan koordinasi dengan ISP/vendor.', output: 'Laporan performa TI mingguan' },
      { no: 3, kegiatan: 'Update patch keamanan perangkat kerja', uraian: 'Memastikan sistem operasi dan perangkat lunak kritis terbarui sesuai kebijakan keamanan.', output: 'Checklist patch mingguan' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Laporan kinerja TI, insiden & SLA perbaikan bulanan', uraian: 'Menyusun rekap gangguan TI, waktu penyelesaian, uptime jaringan, dan penggunaan sumber daya.', output: 'Laporan bulanan TI' },
      { no: 2, kegiatan: 'Audit hak akses user (user access review)', uraian: 'Mencocokkan daftar user aktif di CBS/aplikasi dengan daftar pegawai aktif bersama SDM/Ops.', output: 'Checklist review akses' },
      { no: 3, kegiatan: 'Pemeliharaan preventif hardware kantor', uraian: 'Melakukan pembersihan, pengecekan UPS, kabel jaringan, dan perangkat printer secara berkala.', output: 'Log maintenance bulanan' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Uji coba Disaster Recovery Plan (DRP)', uraian: 'Melaksanakan simulasi pemulihan data dan sistem cadangan untuk memastikan kelangsungan bisnis.', output: 'Berita acara uji DRP' },
      { no: 2, kegiatan: 'Evaluasi kapasitas & keamanan infrastruktur TI', uraian: 'Menilai kecukupan spesifikasi server, bandwidth, dan keamanan data untuk 6 bulan ke depan.', output: 'Laporan kajian TI semester' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penyusunan Rencana Strategis & anggaran TI tahunan', uraian: 'Menyusun rencana pengadaan, peremajaan perangkat, lisensi, dan pengembangan aplikasi.', output: 'Rencana kerja & anggaran TI' },
      { no: 2, kegiatan: 'Inventarisasi aset perangkat lunak & keras', uraian: 'Melakukan stock opname menyeluruh seluruh perangkat PC, laptop, printer, dan perangkat jaringan.', output: 'Daftar inventaris aset TI' },
    ],
  },

  STAF_UMUM: {
    HARIAN: [
      { no: 1, kegiatan: 'Pengelolaan surat masuk & surat keluar', uraian: 'Mencatat, mendisposisikan, dan mengarsipkan surat menyurat resmi kantor pusat/cabang.', output: 'Buku agenda surat' },
      { no: 2, kegiatan: 'Pengelolaan persediaan ATK & cetakan formulir', uraian: 'Melayani permintaan ATK/formulir unit kerja dan mencatat mutasi keluar masuk stok gudang.', output: 'Kartu stok ATK & formulir' },
      { no: 3, kegiatan: 'Pemeliharaan sarana, prasarana & gedung kantor', uraian: 'Memantau kondisi listrik, air, AC, genset, dan menindaklanjuti laporan kerusakan fasilitas.', output: 'Log pemeliharaan fasilitas' },
      { no: 4, kegiatan: 'Pengelolaan kendaraan operasional dinas', uraian: 'Mengatur pemakaian, pencatatan BBM, servis rutin, dan kebersihan kendaraan operasional.', output: 'Log penggunaan kendaraan' },
      { no: 5, kegiatan: 'Pengawasan kebersihan & keamanan kantor (OB/Satpam)', uraian: 'Memantau pelaksanaan tugas harian Satpam dan OB serta jadwal shift kerja.', output: 'Checklist pengawasan OB/Satpam' },
      { no: 6, kegiatan: 'Pengurusan pengadaan barang & jasa rutin', uraian: 'Memproses permintaan pembelian kebutuhan operasional dan membandingkan penawaran vendor.', output: 'Form pengadaan & PO' },
      { no: 7, kegiatan: 'Verifikasi tagihan utilitas & biaya umum', uraian: 'Memeriksa tagihan listrik, air, telepon, internet, dan biaya pemeliharaan sebelum pembayaran.', output: 'Berkas verifikasi tagihan' },
      { no: 8, kegiatan: 'Dukungan logistik rapat & kegiatan kantor', uraian: 'Menyiapkan ruang rapat, perlengkapan, dan konsumsi untuk kegiatan internal maupun eksternal.', output: 'Checklist kesiapan kegiatan' },
      { no: 9, kegiatan: 'Pengelolaan arsip umum & dokumen aset', uraian: 'Menyimpan dokumen kepemilikan aset, STNK/BPKB kendaraan dinas, dan kontrak sewa kantor.', output: 'Register dokumen aset' },
      { no: 10, kegiatan: 'Laporan harian administrasi & operasional umum', uraian: 'Melaporkan kendala fasilitas, realisasi pengadaan, dan aktivitas bagian umum kepada atasan.', output: 'Laporan harian Umum' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Stock opname persediaan ATK & formulir kritis', uraian: 'Memeriksa batas minimum stok formulir transaksi/ATK agar tidak terjadi kekosongan.', output: 'Rekap stok mingguan' },
      { no: 2, kegiatan: 'Review jadwal servis & pajak kendaraan dinas', uraian: 'Memastikan pajak STNK, KIR, dan jadwal perawatan rutin kendaraan tidak terlewat.', output: 'Jadwal perawatan kendaraan' },
      { no: 3, kegiatan: 'Evaluasi kinerja vendor kebersihan/perbaikan', uraian: 'Memeriksa kualitas hasil pekerjaan perbaikan gedung atau pengadaan dari pihak ketiga.', output: 'Catatan evaluasi vendor' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Laporan realisasi biaya umum & rumah tangga', uraian: 'Menyusun rekap biaya operasional umum, utilitas, ATK, dan BBM dibandingkan anggaran bulanan.', output: 'Laporan biaya umum bulanan' },
      { no: 2, kegiatan: 'Pembaruan daftar inventaris aset kantor', uraian: 'Mencatat penambahan, mutasi, atau penghapusan aset inventaris di seluruh kantor.', output: 'Daftar inventaris bulanan' },
      { no: 3, kegiatan: 'Rekap pemenuhan kebutuhan 14 Kantor Kas', uraian: 'Memastikan distribusi formulir, ATK, dan perbaikan sarana di seluruh kantor kas terpenuhi.', output: 'Rekap distribusi kantor kas' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Stock opname fisik aset & inventaris kantor', uraian: 'Melakukan pemeriksaan fisik barang inventaris dan memberi label kode aset di seluruh ruangan.', output: 'Berita acara stock opname aset' },
      { no: 2, kegiatan: 'Evaluasi masa berlaku sewa gedung & asuransi aset', uraian: 'Meninjau kontrak sewa kantor kas/cabang dan polis asuransi gedung/kendaraan.', output: 'Matriks kontrak & polis' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penyusunan anggaran pengadaan & pemeliharaan tahunan', uraian: 'Menyusun rencana anggaran belanja modal (Capex) dan biaya pemeliharaan fasilitas tahun berikutnya.', output: 'Rencana anggaran Umum' },
      { no: 2, kegiatan: 'Evaluasi tahunan pengelolaan aset & vendor', uraian: 'Menyusun laporan kondisi seluruh aset perusahaan dan rekomendasi peremajaan/penghapusan aset.', output: 'Laporan tahunan bagian Umum' },
    ],
  },

  STAF_KEPATUHAN: {
    HARIAN: [
      { no: 1, kegiatan: 'Verifikasi kelengkapan data CDD / KYC nasabah baru', uraian: 'Memeriksa kesesuaian dokumen identitas dan profil risiko nasabah baru terhadap ketentuan APU-PPT.', output: 'Checklist verifikasi KYC' },
      { no: 2, kegiatan: 'Screening daftar DTTOT & PPSPM', uraian: 'Melakukan pencocokan data nasabah/calon debitur terhadap daftar terduga teroris dan proliferasi.', output: 'Log hasil screening DTTOT' },
      { no: 3, kegiatan: 'Pemantauan transaksi tunai & transfer bernilai besar', uraian: 'Mengidentifikasi transaksi tunai di atas ambang batas (LTKT) atau pola transaksi tidak wajar.', output: 'Log pemantauan transaksi' },
      { no: 4, kegiatan: 'Pencatatan & pemantauan register pengaduan nasabah', uraian: 'Memastikan setiap pengaduan tercatat dan dipantau penyelesaiannya sesuai batas waktu POJK.', output: 'Register pengaduan terupdate' },
      { no: 5, kegiatan: 'Uji kepatuhan berkas kredit & BMPK', uraian: 'Melakukan pengecekan sampel dokumen kredit terhadap batas kewenangan, agunan, dan BMPK.', output: 'Kertas kerja uji kepatuhan' },
      { no: 6, kegiatan: 'Pengumpulan data pelaporan berkala OJK/PPATK/LPS', uraian: 'Menghimpun data pendukung dari unit kerja untuk penyusunan laporan kepatuhan regulator.', output: 'Checklist kelengkapan data' },
      { no: 7, kegiatan: 'Pembaruan database peraturan & SOP internal', uraian: 'Mengunduh, mengarsipkan, dan mengindeks peraturan OJK/BI/PPATK terbaru.', output: 'Register regulasi terbaru' },
      { no: 8, kegiatan: 'Monitoring tindak lanjut hasil pemeriksaan regulator', uraian: 'Mengumpulkan bukti penyelesaian tindak lanjut dari unit terkait sesuai batas waktu komitmen.', output: 'File bukti tindak lanjut' },
      { no: 9, kegiatan: 'Dukungan administrasi & dokumentasi rapat kepatuhan', uraian: 'Menyiapkan bahan rapat, notulen, dan arsip memo kepatuhan untuk Kabag Kepatuhan.', output: 'Arsip & notulen kepatuhan' },
      { no: 10, kegiatan: 'Laporan harian aktivitas Staf Kepatuhan', uraian: 'Melaporkan hasil verifikasi harian dan potensi temuan kepatuhan kepada Kabag Kepatuhan.', output: 'Laporan harian Staf Kepatuhan' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Rekap hasil screening & monitoring APU-PPT mingguan', uraian: 'Menyusun ringkasan screening nasabah, transaksi tunai besar, dan indikasi anomali.', output: 'Rekap APU-PPT mingguan' },
      { no: 2, kegiatan: 'Follow-up dokumen pendukung pelaporan regulator', uraian: 'Mengingatkan unit kerja yang belum menyerahkan data pendukung pelaporan wajib.', output: 'Log follow-up pelaporan' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Penyiapan draft laporan kepatuhan & pengaduan bulanan', uraian: 'Menyusun draft laporan bulanan kepatuhan, pelindungan konsumen, dan status pengkinian data.', output: 'Draft laporan bulanan' },
      { no: 2, kegiatan: 'Pelaporan SIPESAT / PPATK sesuai jadwal', uraian: 'Menyiapkan data dan memastikan pengiriman pelaporan tepat waktu sebelum tenggat.', output: 'Bukti kirim laporan' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Kompilasi data laporan fungsi kepatuhan & GCG semesteran', uraian: 'Menghimpun seluruh kertas kerja uji kepatuhan selama 6 bulan untuk laporan OJK.', output: 'Kompilasi kertas kerja semester' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penataan arsip kepatuhan & dukungan laporan GCG tahunan', uraian: 'Menata arsip pelaporan regulator, bukti kirim, dan dokumen pendukung GCG tahunan.', output: 'Arsip tahunan kepatuhan' },
    ],
  },

  STAF_AUDIT_SAF: {
    HARIAN: [
      { no: 1, kegiatan: 'Pelaksanaan uji petik dokumen transaksi harian', uraian: 'Memeriksa kelengkapan voucher teller, otorisasi, dan kesesuaian pembukuan sesuai program audit.', output: 'Kertas kerja pemeriksaan (KKP)' },
      { no: 2, kegiatan: 'Pemantauan red flags & anomali transaksi (SAF)', uraian: 'Mengidentifikasi transaksi koreksi berulang, pembatalan, atau aktivitas rekening tidak wajar.', output: 'Log deteksi red flags SAF' },
      { no: 3, kegiatan: 'Pemeriksaan kelengkapan berkas kredit & agunan', uraian: 'Melakukan audit kepatuhan atas dokumen kredit, hasil SLIK, analisa, dan penyimpanan agunan.', output: 'Checklist audit kredit' },
      { no: 4, kegiatan: 'Pemantauan laporan collecting, RAB & subrogasi', uraian: 'Menelaah kesesuaian bukti resi RAB, riwayat kunjungan collecting, dan pencatatan subrogasi.', output: 'Catatan review audit' },
      { no: 5, kegiatan: 'Verifikasi bukti tindak lanjut temuan unit kerja', uraian: 'Memeriksa kebenaran dan kecukupan bukti perbaikan yang disampaikan auditee.', output: 'Update matriks tindak lanjut' },
      { no: 6, kegiatan: 'Pemeriksaan kas mendadak (cash opname) sesuai tugas', uraian: 'Melakukan penghitungan fisik kas teller/brankas dan mencocokkannya dengan saldo pembukuan.', output: 'Berita acara cash opname' },
      { no: 7, kegiatan: 'Dokumentasi temuan & bukti pendukung audit', uraian: 'Menyusun rincian temuan (kondisi, kriteria, sebab, akibat, rekomendasi) secara rapi.', output: 'Draft temuan audit' },
      { no: 8, kegiatan: 'Dukungan investigasi awal indikasi fraud', uraian: 'Mengumpulkan data, bukti transaksi, dan kronologi secara objektif sesuai arahan Kabag Audit.', output: 'Berkas pengumpulan bukti SAF' },
      { no: 9, kegiatan: 'Pengarsipan kertas kerja audit & kerahasiaan data', uraian: 'Menyimpan KKP digital dan fisik secara terstruktur serta menjaga kerahasiaan data audit.', output: 'Register arsip KKP' },
      { no: 10, kegiatan: 'Pelaporan progres harian kepada Kabag Audit & SAF', uraian: 'Menyampaikan ringkasan hasil pemeriksaan harian dan kendala lapangan kepada atasan.', output: 'Laporan harian Staf Audit' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Penyusunan draft Laporan Hasil Audit (LHA)', uraian: 'Menyusun draft LHA atas penugasan pemeriksaan mingguan untuk direview Kabag Audit & SAF.', output: 'Draft LHA mingguan' },
      { no: 2, kegiatan: 'Rekap status tindak lanjut temuan mingguan', uraian: 'Memperbarui persentase penyelesaian temuan audit seluruh kantor pusat, cabang, dan kantor kas.', output: 'Rekap status MTT' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Kompilasi laporan hasil audit & pemantauan SAF bulanan', uraian: 'Menyiapkan data rekap temuan, kategori risiko, dan insiden SAF selama 1 bulan.', output: 'Kompilasi laporan bulanan' },
      { no: 2, kegiatan: 'Uji petik berkala kepatuhan operasional antar kantor', uraian: 'Melakukan pemeriksaan berkala atas transaksi antar kantor dan rekonsiliasi bank.', output: 'KKP pemeriksaan bulanan' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Pelaksanaan stock opname agunan & dokumen kredit', uraian: 'Melakukan pencocokan fisik agunan di brankas dengan daftar nominatif sistem.', output: 'Berita acara stock opname' },
      { no: 2, kegiatan: 'Penyiapan bahan laporan semesteran Audit & SAF ke OJK', uraian: 'Mengkompilasi seluruh LHA dan catatan SAF selama 6 bulan untuk laporan regulator.', output: 'Bahan laporan semester OJK' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Evaluasi data risiko untuk penyusunan PKAT tahun berikutnya', uraian: 'Menyiapkan rekap histori temuan per kantor sebagai bahan penyusunan PKAT tahunan.', output: 'Data evaluasi risiko tahunan' },
    ],
  },

  KASUBAG_OPS_PUSAT: {
    HARIAN: [
      { no: 1, kegiatan: 'Briefing & pembagian tugas operasional Kantor Pusat', uraian: 'Mengatur prioritas kerja CS, Teller, dan Admin Kredit Kantor Pusat serta memastikan kesiapan layanan front office & back office.', output: 'Catatan briefing harian Pusat' },
      { no: 2, kegiatan: 'Pengawasan transaksi, otorisasi & layanan Kantor Pusat', uraian: 'Memantau seluruh aktivitas transaksi harian, melakukan otorisasi sesuai batas kewenangan, dan menangani eskalasi layanan nasabah.', output: 'Checklist pengawasan & otorisasi' },
      { no: 3, kegiatan: 'Pengendalian likuiditas & distribusi kas Kantor Pusat', uraian: 'Memantau posisi kas brankas Pusat, kecukupan likuiditas harian, serta distribusi/pengambilan kas jaringan Kantor Kas Pusat 1 & 2.', output: 'Laporan posisi kas & likuiditas Pusat' },
      { no: 4, kegiatan: 'Koordinasi operasional Kantor Kas wilayah Pusat 1 & 2', uraian: 'Menindaklanjuti laporan harian, kendala transaksi, dan kebutuhan operasional Kepala Kas di wilayah Pusat 1 & 2.', output: 'Log koordinasi Kantor Kas Pusat' },
      { no: 5, kegiatan: 'Pengawasan administrasi pencairan kredit & agunan Pusat', uraian: 'Memastikan kelengkapan berkas pra-pencairan, pengikatan agunan, dan ketertiban penyimpanan dokumen agunan di brankas Pusat.', output: 'Daftar kendali pencairan & agunan' },
      { no: 6, kegiatan: 'Review laporan operasional & voucher harian Pusat', uraian: 'Memeriksa kesesuaian voucher teller, transaksi koreksi, dan laporan akhir hari sebelum diserahterimakan ke Akunting Pusat.', output: 'Paraf review laporan harian' },
      { no: 7, kegiatan: 'Koordinasi dengan Akunting Pusat terkait RAB & bank penampung', uraian: 'Memastikan alur penyelesaian transaksi RAB, pos titipan, dan mutasi rekening antar kantor berjalan tertib tanpa pos gantung.', output: 'Catatan koordinasi Akunting & RAB' },
      { no: 8, kegiatan: 'Pengawasan kepatuhan APU-PPT & perlindungan konsumen', uraian: 'Memantau penerapan verifikasi CDD/KYC pada pembukaan rekening/transaksi besar serta memastikan keluhan nasabah ditangani sesuai SLA.', output: 'Catatan monitoring kepatuhan' },
      { no: 9, kegiatan: 'Pemantauan sarana, perangkat TI & keamanan operasional Pusat', uraian: 'Berkoordinasi dengan Staf IT & Staf Umum terkait stabilitas CBS, jaringan kantor kas, CCTV, dan keamanan akses sistem.', output: 'Log pemantauan sarana & TI' },
      { no: 10, kegiatan: 'Pelaporan operasional harian kepada Kabag Operasional', uraian: 'Menyampaikan ringkasan posisi kas, volume transaksi, pencairan kredit, keluhan, dan isu operasional penting kepada Kabag Operasional.', output: 'Laporan harian Kasubag Ops Pusat' },
    ],
    MINGGUAN: [
      { no: 1, kegiatan: 'Rapat koordinasi operasional Kantor Pusat', uraian: 'Mengevaluasi kinerja mingguan CS, Teller, dan Admin Kredit Pusat serta menindaklanjuti kendala layanan.', output: 'Notulen & daftar tindak lanjut' },
      { no: 2, kegiatan: 'Uji petik kontrol internal & transaksi koreksi', uraian: 'Melakukan sampling voucher, otorisasi transaksi, pembatalan, rekonsiliasi teller, dan kesesuaian hak akses sistem.', output: 'Kertas kerja kontrol mingguan' },
      { no: 3, kegiatan: 'Monitoring distribusi kas & proyeksi likuiditas antar kantor', uraian: 'Meninjau tren kebutuhan uang tunai Kantor Pusat dan jaringan Kantor Kas Pusat 1 & 2 untuk minggu berikutnya.', output: 'Rekap proyeksi kas mingguan' },
      { no: 4, kegiatan: 'Review pengaduan nasabah & ketertiban arsip', uraian: 'Menelaah penyelesaian keluhan nasabah, kelengkapan berkas CIF, dan ketertiban dokumen peminjaman agunan.', output: 'Rekap pengaduan & arsip' },
      { no: 5, kegiatan: 'Koordinasi gangguan TI & pemeliharaan sarana', uraian: 'Mengevaluasi log insiden teknis jaringan/CBS dan memastikan tindak lanjut bersama Staf IT & Umum.', output: 'Log evaluasi insiden mingguan' },
    ],
    BULANAN: [
      { no: 1, kegiatan: 'Penyusunan & review laporan operasional bulanan Pusat', uraian: 'Menghimpun dan memeriksa laporan operasional Kantor Pusat serta jaringan Kantor Kas wilayah Pusat 1 & 2.', output: 'Laporan operasional bulanan Pusat' },
      { no: 2, kegiatan: 'Evaluasi kinerja pegawai operasional Kantor Pusat', uraian: 'Menilai akurasi transaksi, kepatuhan SOP, kecepatan layanan, dan disiplin CS, Teller, serta Admin Kredit Pusat.', output: 'Form evaluasi pegawai bulanan' },
      { no: 3, kegiatan: 'Analisis posisi kas, likuiditas & transaksi antar kantor', uraian: 'Mengevaluasi efektivitas pengelolaan kas Pusat dan penyelesaian transaksi antar kantor bersama Akunting Pusat.', output: 'Analisis likuiditas bulanan' },
      { no: 4, kegiatan: 'Review kepatuhan APU-PPT & layanan perlindungan konsumen', uraian: 'Memeriksa kelengkapan data KYC, pelaporan transaksi mencurigakan, dan rekap penyelesaian pengaduan nasabah.', output: 'Laporan kepatuhan bulanan' },
      { no: 5, kegiatan: 'Pengendalian biaya operasional & kebutuhan logistik Pusat', uraian: 'Meninjau realisasi biaya rutin operasional, formulir berharga, dan kebutuhan operasional Kantor Pusat.', output: 'Rekap pengendalian biaya' },
    ],
    SEMESTERAN: [
      { no: 1, kegiatan: 'Evaluasi menyeluruh efektivitas operasional Kantor Pusat', uraian: 'Menilai alur layanan, pengendalian intern, koordinasi Kantor Kas, dan mitigasi risiko operasional selama 1 semester.', output: 'Laporan evaluasi semesteran' },
      { no: 2, kegiatan: 'Supervisi stock opname kas, surat berharga & dokumen agunan', uraian: 'Melaksanakan pemeriksaan fisik kas brankas, buku tabungan/bilyet, dan dokumen agunan dengan prinsip dual custody.', output: 'Berita acara pemeriksaan semester' },
      { no: 3, kegiatan: 'Evaluasi kompetensi & usulan pelatihan SDM operasional', uraian: 'Memetakan kebutuhan pelatihan CS, Teller, dan Admin Kredit Pusat untuk diajukan kepada Kabag Operasional.', output: 'Matriks kebutuhan pelatihan' },
    ],
    TAHUNAN: [
      { no: 1, kegiatan: 'Penyusunan rencana kerja operasional Kantor Pusat', uraian: 'Membantu Kabag Operasional menyusun program kerja peningkatan layanan, efisiensi proses, dan kebutuhan sarana tahunan.', output: 'Rencana kerja operasional Pusat' },
      { no: 2, kegiatan: 'Review & usulan penyempurnaan SOP operasional', uraian: 'Mengusulkan pembaruan SOP layanan, kas, administrasi kredit, dan pengendalian intern sesuai perkembangan bisnis.', output: 'Usulan penyempurnaan SOP' },
      { no: 3, kegiatan: 'Evaluasi kinerja tahunan & penertiban arsip retensi', uraian: 'Menyusun laporan evaluasi tahunan operasional Pusat dan memastikan penertiban arsip sesuai jadwal retensi.', output: 'Laporan tahunan & berita acara arsip' },
    ],
  },
};
