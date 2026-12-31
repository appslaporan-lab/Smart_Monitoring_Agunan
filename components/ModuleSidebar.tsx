'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LogOut, Trophy, Shield, LayoutDashboard, PlusCircle, FileSpreadsheet, Users, ClipboardCheck,
  FileText, ShieldCheck, Archive, FileSignature, PackageOpen, CheckCircle2,
  UserCog, Wallet, TrendingUp, BarChart3, Settings, Activity, FileCheck2, Scale, MapPin, CalendarDays, Briefcase, FolderKanban,
  Building2, Landmark, UserCheck, ChevronDown, ChevronRight
} from 'lucide-react';

type MenuItem = { href: string; label: string; roles: string[] | 'all'; icon: any; module: string; submenu?: string };
type ModuleDef = { key: string; label: string; icon: any; pathPrefix: string };

const SUBROGASI_ROLES = [
  'SUPERADMIN',
  'KASUBAG_REMEDIAL',
  'ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG',
  'KASUBAG_PUSAT', 'KASUBAG_CABANG',
  'KASUBAG_KREDIT', 'KASUBAG_KREDIT_PUSAT_1', 'KASUBAG_KREDIT_PUSAT_2', 'KASUBAG_KREDIT_CABANG',
  'KEPALA_KAS',
  'KABAG_OPERASIONAL', 'KABAG_MARKETING', 'KABAG_MARKETING_PUSAT_1', 'KABAG_MARKETING_PUSAT_2',
  'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI',
  'AKUNTING_PUSAT', 'TELLER', 'MO', 'MARKETING', 'AO',
  'SPI',
];

const AGUNAN_ROLES = [
  'ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG',
  'KASUBAG_PUSAT', 'KASUBAG_CABANG',
  'KASUBAG_KREDIT_PUSAT_1', 'KASUBAG_KREDIT_PUSAT_2', 'KASUBAG_KREDIT_CABANG',
  'KEPALA_KAS', 'KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'SPI', 'DIREKTUR', 'DIREKSI',
  'SUPERADMIN',
];

const MARKETING_ROLES = [
  'MO', 'MARKETING', 'AO', 'FO', 'CS',
  'KEPALA_KAS', 'KASUBAG_KREDIT', 'KASUBAG_KREDIT_PUSAT_1', 'KASUBAG_KREDIT_PUSAT_2', 'KASUBAG_KREDIT_CABANG',
  'KABAG_MARKETING', 'KABAG_MARKETING_PUSAT_1', 'KABAG_MARKETING_PUSAT_2',
  'KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'KASUBAG_REMEDIAL', 'DIREKSI', 'DIREKTUR', 'SUPERADMIN', 'SPI',
];

const TELLER_ROLES = [
  'TELLER', 'KEPALA_KAS', 'KASUBAG_OPERASIONAL', 'KASUBAG_PUSAT', 'KASUBAG_CABANG',
  'KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKSI', 'DIREKTUR', 'SUPERADMIN', 'SPI',
];

// Pengelompokan menu utama berdasarkan Jabatan
const MODULES: ModuleDef[] = [
  { key: 'marketing_mo', label: 'Marketing (MO / AO / FO)', icon: Briefcase, pathPrefix: '/marketing' },
  { key: 'teller', label: 'Teller', icon: Landmark, pathPrefix: '/kpi/teller' },
  { key: 'adm_kredit', label: 'Admin Kredit & Agunan', icon: Shield, pathPrefix: '/' },
  { key: 'remedial', label: 'Remedial & Subrogasi', icon: Scale, pathPrefix: '/subrogasi' },
  { key: 'manajemen', label: 'Pimpinan & Manajemen', icon: Building2, pathPrefix: '/performa' },
  { key: 'umum', label: 'Umum / Semua Pegawai', icon: UserCheck, pathPrefix: '/absensi' },
  { key: 'admin', label: 'Administrator', icon: Settings, pathPrefix: '/superadmin' },
];

const MENU_CONFIG: MenuItem[] = [
  // =========================================================================
  // 1. MARKETING (MO / AO / FO)
  // =========================================================================
  { href: '/marketing/dashboard', label: 'Dashboard MO', roles: MARKETING_ROLES, icon: LayoutDashboard, module: 'marketing_mo' },
  { href: '/marketing/os-harian', label: 'OS Harian & Mingguan MO', roles: MARKETING_ROLES, icon: TrendingUp, module: 'marketing_mo', submenu: 'Kelolaan & Aktivitas' },
  { href: '/kelolaan', label: 'Kelolaan Kredit, Deposito & Tabungan', roles: MARKETING_ROLES, icon: FolderKanban, module: 'marketing_mo', submenu: 'Kelolaan & Aktivitas' },
  { href: '/marketing', label: 'Aktivitas Marketing Harian', roles: MARKETING_ROLES, icon: Briefcase, module: 'marketing_mo', submenu: 'Kelolaan & Aktivitas' },
  { href: '/kpi/mo-realisasi', label: 'MO (Realisasi) - Ranking', roles: ['MARKETING', 'AO', 'MO', 'KEPALA_KAS', 'KASUBAG_KREDIT', 'KASUBAG_KREDIT_PUSAT_1', 'KASUBAG_KREDIT_PUSAT_2', 'KASUBAG_KREDIT_CABANG', 'KABAG_MARKETING', 'PIMPINAN_CABANG', 'DIREKSI', 'DIREKTUR', 'SUPERADMIN', 'SPI'], icon: Trophy, module: 'marketing_mo', submenu: 'Kelolaan & Aktivitas' },
  { href: '/collecting', label: 'Dashboard Collecting', roles: ['TELLER', 'MARKETING', 'AO', 'MO', 'KEPALA_KAS', 'KASUBAG_KREDIT', 'KASUBAG_KREDIT_PUSAT_1', 'KASUBAG_KREDIT_PUSAT_2', 'KASUBAG_KREDIT_CABANG', 'KABAG_MARKETING', 'KABAG_MARKETING_PUSAT_1', 'KABAG_MARKETING_PUSAT_2', 'PIMPINAN_CABANG', 'DIREKSI', 'DIREKTUR', 'SUPERADMIN', 'KASUBAG_REMEDIAL', 'SPI'], icon: Wallet, module: 'marketing_mo', submenu: 'Collecting Kredit' },
  { href: '/collecting/lapangan', label: 'Mode Lapangan (Offline)', roles: ['MARKETING', 'AO', 'MO', 'SUPERADMIN'], icon: Activity, module: 'marketing_mo', submenu: 'Collecting Kredit' },
  { href: '/collecting/upload', label: 'Upload Nominatif', roles: ['SUPERADMIN', 'KASUBAG_KREDIT', 'KASUBAG_KREDIT_PUSAT_1', 'KASUBAG_KREDIT_PUSAT_2', 'KASUBAG_KREDIT_CABANG'], icon: PlusCircle, module: 'marketing_mo', submenu: 'Collecting Kredit' },

  // =========================================================================
  // 2. TELLER
  // =========================================================================
  { href: '/kpi/teller/dashboard', label: 'Dashboard Teller', roles: TELLER_ROLES, icon: LayoutDashboard, module: 'teller' },
  { href: '/kpi/teller/transaksi-harian', label: 'Transaksi Harian Teller', roles: TELLER_ROLES, icon: FileText, module: 'teller', submenu: 'Operasional Teller' },
  { href: '/kpi/upload-pembayaran', label: 'Upload Pembayaran Collecting', roles: ['SUPERADMIN', 'TELLER'], icon: FileSpreadsheet, module: 'teller', submenu: 'Operasional Teller' },
  { href: '/kpi/teller/kesalahan', label: 'Daftar Kesalahan Teller', roles: TELLER_ROLES, icon: ShieldCheck, module: 'teller', submenu: 'Operasional Teller' },
  { href: '/kpi/performa-karyawan', label: 'Performa Karyawan', roles: ['TELLER', 'MARKETING', 'AO', 'MO', 'ADM_KREDIT', 'CS', 'KEPALA_KAS', 'KASUBAG_OPERASIONAL', 'KASUBAG_PUSAT', 'KASUBAG_CABANG', 'KASUBAG_KREDIT', 'KASUBAG_KREDIT_PUSAT_1', 'KASUBAG_KREDIT_PUSAT_2', 'KASUBAG_KREDIT_CABANG', 'KABAG_OPERASIONAL', 'KABAG_MARKETING', 'KABAG_MARKETING_PUSAT_1', 'KABAG_MARKETING_PUSAT_2', 'PIMPINAN_CABANG', 'DIREKSI', 'DIREKTUR', 'SUPERADMIN', 'SPI'], icon: Users, module: 'teller', submenu: 'Operasional Teller' },

  // =========================================================================
  // 3. ADMIN KREDIT & AGUNAN
  // =========================================================================
  { href: '/', label: 'Dashboard Agunan', roles: AGUNAN_ROLES, icon: LayoutDashboard, module: 'adm_kredit' },
  { href: '/nasabah', label: 'Data Nasabah', roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KEPALA_KAS', 'KASUBAG_PUSAT', 'KASUBAG_CABANG'], icon: Users, module: 'adm_kredit', submenu: 'Data & Administrasi' },
  { href: '/agunan', label: 'Data Agunan', roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KEPALA_KAS', 'KASUBAG_PUSAT', 'KASUBAG_CABANG'], icon: Archive, module: 'adm_kredit', submenu: 'Data & Administrasi' },
  { href: '/create', label: 'Tambah Agunan', roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KEPALA_KAS'], icon: PlusCircle, module: 'adm_kredit', submenu: 'Data & Administrasi' },
  { href: '/pengambilan', label: 'Pengambilan Agunan', roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KEPALA_KAS'], icon: PackageOpen, module: 'adm_kredit', submenu: 'Data & Administrasi' },
  { href: '/berita-acara', label: 'Penyerahan Agunan', roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KEPALA_KAS', 'KASUBAG_PUSAT', 'KASUBAG_CABANG'], icon: FileSignature, module: 'adm_kredit', submenu: 'Berita Acara & Approval' },
  { href: '/berita-acara-lintas-kantor', label: 'BA Lintas Kantor', roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI'], icon: FileSignature, module: 'adm_kredit', submenu: 'Berita Acara & Approval' },
  { href: '/approval', label: 'Approval Agunan', roles: ['KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI', 'ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG'], icon: CheckCircle2, module: 'adm_kredit', submenu: 'Berita Acara & Approval' },
  { href: '/stock-opname', label: 'Stock Opname', roles: ['KASUBAG_PUSAT', 'KASUBAG_CABANG', 'KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI', 'SPI'], icon: ClipboardCheck, module: 'adm_kredit', submenu: 'Kontrol & Audit Agunan' },
  { href: '/reports', label: 'Laporan Agunan', roles: ['KASUBAG_PUSAT', 'KASUBAG_CABANG', 'KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI', 'SPI'], icon: FileText, module: 'adm_kredit', submenu: 'Kontrol & Audit Agunan' },
  { href: '/audit', label: 'Audit Agunan', roles: ['KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI', 'SPI'], icon: ShieldCheck, module: 'adm_kredit', submenu: 'Kontrol & Audit Agunan' },

  // =========================================================================
  // 4. REMEDIAL & SUBROGASI
  // =========================================================================
  { href: '/subrogasi', label: 'Daftar Nasabah Subrogasi', roles: SUBROGASI_ROLES, icon: Users, module: 'remedial', submenu: 'Subrogasi' },
  { href: '/subrogasi/input-angsuran', label: 'Input Angsuran', roles: SUBROGASI_ROLES.filter((r) => r !== 'SPI'), icon: PlusCircle, module: 'remedial', submenu: 'Subrogasi' },
  { href: '/subrogasi/angsuran-asli', label: 'Angsuran Asli', roles: SUBROGASI_ROLES, icon: Wallet, module: 'remedial', submenu: 'Subrogasi' },
  { href: '/subrogasi/angsuran-subro', label: 'Angsuran Subro', roles: SUBROGASI_ROLES, icon: FileCheck2, module: 'remedial', submenu: 'Subrogasi' },
  { href: '/admin/settings', label: 'Pengaturan Bucket', roles: ['SUPERADMIN', 'KASUBAG_REMEDIAL'], icon: Settings, module: 'remedial', submenu: 'Pengaturan Remedial' },
  { href: '/admin/ao', label: 'Mapping AO', roles: ['SUPERADMIN', 'KASUBAG_REMEDIAL'], icon: UserCog, module: 'remedial', submenu: 'Pengaturan Remedial' },

  // =========================================================================
  // 5. PIMPINAN & MANAJEMEN (Kepala Kas, Kasubag, Kabag, Pinca, Direksi, SPI)
  // =========================================================================
  { href: '/performa/pencapaian', label: 'Dashboard Pencapaian KTD', roles: ['KEPALA_KAS', 'KASUBAG_PUSAT', 'KASUBAG_CABANG', 'KASUBAG_KREDIT', 'KASUBAG_KREDIT_PUSAT_1', 'KASUBAG_KREDIT_PUSAT_2', 'KASUBAG_KREDIT_CABANG', 'KABAG_MARKETING', 'KABAG_MARKETING_PUSAT_1', 'KABAG_MARKETING_PUSAT_2', 'KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKSI', 'DIREKTUR', 'SUPERADMIN', 'KASUBAG_REMEDIAL', 'SPI'], icon: TrendingUp, module: 'manajemen', submenu: 'Performa Kantor' },
  { href: '/performa', label: 'Dashboard Performa', roles: ['KEPALA_KAS', 'KASUBAG_KREDIT', 'KASUBAG_KREDIT_PUSAT_1', 'KASUBAG_KREDIT_PUSAT_2', 'KASUBAG_KREDIT_CABANG', 'KABAG_MARKETING', 'KABAG_MARKETING_PUSAT_1', 'KABAG_MARKETING_PUSAT_2', 'KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKSI', 'DIREKTUR', 'SUPERADMIN', 'KASUBAG_REMEDIAL', 'SPI'], icon: BarChart3, module: 'manajemen', submenu: 'Performa Kantor' },
  { href: '/performa/kolektibilitas', label: 'Laporan Kolektibilitas', roles: ['SUPERADMIN', 'KASUBAG_KREDIT_PUSAT_1', 'KASUBAG_KREDIT_PUSAT_2', 'KASUBAG_KREDIT_CABANG', 'KABAG_MARKETING_PUSAT_1', 'KABAG_MARKETING_PUSAT_2', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI', 'KABAG_OPERASIONAL', 'KEPALA_KAS', 'KASUBAG_PUSAT', 'KASUBAG_CABANG', 'KASUBAG_REMEDIAL', 'SPI'], icon: FileText, module: 'manajemen', submenu: 'Performa Kantor' },
  { href: '/kpi', label: 'Dashboard KPI', roles: ['TELLER', 'MARKETING', 'AO', 'MO', 'ADM_KREDIT', 'CS', 'KEPALA_KAS', 'KASUBAG_OPERASIONAL', 'KASUBAG_PUSAT', 'KASUBAG_CABANG', 'KASUBAG_KREDIT', 'KASUBAG_KREDIT_PUSAT_1', 'KASUBAG_KREDIT_PUSAT_2', 'KASUBAG_KREDIT_CABANG', 'KABAG_OPERASIONAL', 'KABAG_MARKETING', 'KABAG_MARKETING_PUSAT_1', 'KABAG_MARKETING_PUSAT_2', 'PIMPINAN_CABANG', 'DIREKSI', 'DIREKTUR', 'SUPERADMIN', 'SPI'], icon: TrendingUp, module: 'manajemen', submenu: 'Monitoring KPI' },
  { href: '/absensi/lokasi', label: 'Lokasi & Radius Kantor', roles: ['SUPERADMIN', 'KABAG_OPERASIONAL', 'DIREKTUR', 'DIREKSI'], icon: MapPin, module: 'manajemen', submenu: 'Pengaturan Kantor' },

  // =========================================================================
  // 6. UMUM / SEMUA PEGAWAI
  // =========================================================================
  { href: '/absensi', label: 'Absensi Harian (GPS)', roles: 'all', icon: MapPin, module: 'umum', submenu: 'Absensi & Cuti' },
  { href: '/absensi/cuti', label: 'Pengajuan & Saldo Cuti', roles: 'all', icon: CalendarDays, module: 'umum', submenu: 'Absensi & Cuti' },
  { href: '/absensi/rekap', label: 'Rekap & Audit Absensi', roles: 'all', icon: ClipboardCheck, module: 'umum', submenu: 'Absensi & Cuti' },
  { href: '/kpi/checklist', label: 'Cek List Aktivitas (KPI)', roles: 'all', icon: ClipboardCheck, module: 'umum', submenu: 'Aktivitas & RAB' },
  { href: '/rab', label: 'Alur Pengajuan RAB', roles: 'all', icon: FileCheck2, module: 'umum', submenu: 'Aktivitas & RAB' },
  { href: '/auth/change-password', label: 'Ganti Password', roles: 'all', icon: Shield, module: 'umum', submenu: 'Akun' },

  // =========================================================================
  // 7. ADMINISTRATOR
  // =========================================================================
  { href: '/superadmin/users', label: 'Approval & Manajemen User', roles: ['SUPERADMIN'], icon: UserCog, module: 'admin' },
  { href: '/superadmin/audit-log', label: 'Log Aktivitas Sistem', roles: ['SUPERADMIN', 'DIREKTUR', 'DIREKSI'], icon: Activity, module: 'admin' },
];

export default function ModuleSidebar({
  userNama,
  userRole,
}: {
  userNama: string;
  userRole: string;
}) {
  const pathname = usePathname();
  const [openSubmenus, setOpenSubmenus] = React.useState<Record<string, boolean>>({});
  const toggleSubmenu = (name: string) =>
    setOpenSubmenus((prev) => ({ ...prev, [name]: !(prev[name] ?? true) }));

  const visibleMenuAll = MENU_CONFIG.filter(
    (item) => item.roles === 'all' || item.roles.includes(userRole) || userRole === 'SUPERADMIN'
  );

  const visibleModules = MODULES.filter((m) =>
    visibleMenuAll.some((item) => item.module === m.key)
  );

  // Gunakan pencocokan prefix terpanjang agar route seperti /kpi/teller/dashboard tidak tertukar dengan /kpi
  const bestMatch = [...visibleMenuAll]
    .filter(
      (item) =>
        item.href !== '/' &&
        (pathname === item.href || pathname.startsWith(item.href + '/'))
    )
    .sort((a, b) => b.href.length - a.href.length)[0];

  let activeModuleKey = bestMatch?.module;
  if (!activeModuleKey && pathname === '/') {
    activeModuleKey = visibleModules.some((m) => m.key === 'adm_kredit')
      ? 'adm_kredit'
      : visibleModules[0]?.key;
  }
  if (!activeModuleKey) {
    activeModuleKey = visibleModules[0]?.key;
  }

  const activeModuleDef = visibleModules.find((m) => m.key === activeModuleKey);
  const visibleMenu = visibleMenuAll.filter((item) => item.module === activeModuleKey);

  return (
    <aside className="app-sidebar">
      <div className="app-sidebar-header">
        <div className="app-logo">
          <div className="app-logo-icon" style={{ background: 'transparent', color: 'inherit' }}>
            <img src="/logo-bpr-resmi.png" alt="Logo BPR" style={{ width: '50px', height: 'auto', objectFit: 'contain' }} />
          </div>
          Smart Monitoring
        </div>
      </div>

      <div className="module-switcher">
        <div
          style={{
            fontSize: '0.68rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: '#94a3b8',
            padding: '2px 6px 4px',
          }}
        >
          Kelompok Jabatan
        </div>
        {visibleModules.map((m) => {
          const ModIcon = m.icon;
          const isActive = m.key === activeModuleKey;
          const firstItem = visibleMenuAll.find((item) => item.module === m.key);
          return (
            <Link
              key={m.key}
              href={firstItem?.href || '/'}
              className={`module-switcher-item ${isActive ? 'active' : ''}`}
              title={m.label}
            >
              <ModIcon size={16} />
              <span>{m.label}</span>
            </Link>
          );
        })}
      </div>

      <nav className="app-sidebar-nav">
        {activeModuleDef && (
          <div
            style={{
              fontSize: '0.68rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: '#94a3b8',
              padding: '0 12px 6px',
            }}
          >
            Menu {activeModuleDef.label}
          </div>
        )}
        {(() => {
          const grouped: { [key: string]: typeof visibleMenu } = {};
          const standalone: typeof visibleMenu = [];

          visibleMenu.forEach((item) => {
            if (item.submenu) {
              const sm = item.submenu;
              if (!grouped[sm]) grouped[sm] = [];
              grouped[sm].push(item);
            } else {
              standalone.push(item);
            }
          });

          return (
            <>
              {standalone.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link key={item.href} href={item.href} className={`sidebar-link ${isActive ? 'active' : ''}`}>
                    <Icon />
                    {item.label}
                  </Link>
                );
              })}
              {Object.keys(grouped).map((groupName) => {
                const isOpen = openSubmenus[groupName] ?? true;
                return (
                  <div key={groupName} style={{ marginTop: 10 }}>
                    <button
                      onClick={() => toggleSubmenu(groupName)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '7px 12px',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#64748b',
                        fontWeight: 700,
                        fontSize: '0.75rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      <span>{groupName}</span>
                      {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                    {isOpen && (
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 3,
                          marginTop: 4,
                          paddingLeft: 12,
                          borderLeft: '2px solid #e2e8f0',
                          marginLeft: 14,
                        }}
                      >
                        {grouped[groupName].map((item) => {
                          const Icon = item.icon;
                          const isActive = pathname === item.href;
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              className={`sidebar-link ${isActive ? 'active' : ''}`}
                              style={{ padding: '8px 12px', fontSize: '0.88rem' }}
                            >
                              <Icon size={16} />
                              {item.label}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          );
        })()}
      </nav>


      <div className="app-sidebar-footer">
        <div className="user-profile-widget">
          <div className="user-avatar">{userNama.charAt(0).toUpperCase()}</div>
          <div className="user-info">
            <span className="user-name">{userNama}</span>
            <span className="user-role">{userRole}</span>
          </div>
        </div>
        <form method="post" action="/auth/logout/api" style={{ marginTop: '16px' }}>
          <button type="submit" className="button secondary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <LogOut size={18} />
            Logout
          </button>
        </form>
      </div>
    </aside>
  );
}