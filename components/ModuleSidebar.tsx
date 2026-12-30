'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LogOut, Trophy, Shield, LayoutDashboard, PlusCircle, FileSpreadsheet, Users, ClipboardCheck,
  FileText, ShieldCheck, Archive, FileSignature, PackageOpen, CheckCircle2,
  UserCog, Wallet, TrendingUp, BarChart3, Settings, Activity, FileCheck2, Scale, MapPin, CalendarDays, Briefcase, FolderKanban
, ChevronDown, ChevronRight } from 'lucide-react';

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

const MODULES: ModuleDef[] = [
  { key: 'agunan', label: 'Agunan Monitoring', icon: Shield, pathPrefix: '/' },
  { key: 'kelolaan', label: 'Kelolaan', icon: FolderKanban, pathPrefix: '/kelolaan' },
  { key: 'marketing', label: 'Marketing', icon: Briefcase, pathPrefix: '/marketing' },
  { key: 'collecting', label: 'Collecting Kredit', icon: Wallet, pathPrefix: '/collecting' },
  { key: 'kpi', label: 'KPI', icon: TrendingUp, pathPrefix: '/kpi' },
  { key: 'performa', label: 'Performa Kantor', icon: BarChart3, pathPrefix: '/performa' },
  { key: 'rab', label: 'RAB', icon: FileCheck2, pathPrefix: '/rab' },
  { key: 'subrogasi', label: 'Subrogasi', icon: Scale, pathPrefix: '/subrogasi' },
  { key: 'absensi', label: 'Absensi', icon: MapPin, pathPrefix: '/absensi' },
  { key: 'settings', label: 'Pengaturan', icon: Settings, pathPrefix: '/settings' },
];

const MENU_CONFIG: MenuItem[] = [
  { href: '/kelolaan', label: 'Kelolaan Kredit, Deposito & Tabungan', roles: ["MO","MARKETING","AO","FO","CS","KEPALA_KAS","KASUBAG_KREDIT","KASUBAG_KREDIT_PUSAT_1","KASUBAG_KREDIT_PUSAT_2","KASUBAG_KREDIT_CABANG","KABAG_MARKETING","KABAG_MARKETING_PUSAT_1","KABAG_MARKETING_PUSAT_2","KABAG_OPERASIONAL","PIMPINAN_CABANG","KASUBAG_REMEDIAL","DIREKSI","DIREKTUR","SUPERADMIN","SPI"], icon: FolderKanban, module: 'kelolaan' },
  { href: '/marketing/dashboard', label: 'Dashboard MO', roles: ["MO","MARKETING","AO","FO","CS","KEPALA_KAS","KASUBAG_KREDIT","KASUBAG_KREDIT_PUSAT_1","KASUBAG_KREDIT_PUSAT_2","KASUBAG_KREDIT_CABANG","KABAG_MARKETING","KABAG_MARKETING_PUSAT_1","KABAG_MARKETING_PUSAT_2","KABAG_OPERASIONAL","PIMPINAN_CABANG","KASUBAG_REMEDIAL","DIREKSI","DIREKTUR","SUPERADMIN","SPI"], icon: LayoutDashboard, module: 'marketing' },
  { href: '/marketing', label: 'Aktivitas Marketing Harian', roles: ["MO","MARKETING","AO","FO","CS","KEPALA_KAS","KASUBAG_KREDIT","KASUBAG_KREDIT_PUSAT_1","KASUBAG_KREDIT_PUSAT_2","KASUBAG_KREDIT_CABANG","KABAG_MARKETING","KABAG_MARKETING_PUSAT_1","KABAG_MARKETING_PUSAT_2","KABAG_OPERASIONAL","PIMPINAN_CABANG","KASUBAG_REMEDIAL","DIREKSI","DIREKTUR","SUPERADMIN","SPI"], icon: Briefcase, module: 'marketing' },
  { href: '/absensi', label: 'Absensi Harian (GPS)', roles: 'all', icon: MapPin, module: 'absensi' },
  { href: '/absensi/cuti', label: 'Pengajuan & Saldo Cuti', roles: 'all', icon: CalendarDays, module: 'absensi' },
  { href: '/absensi/rekap', label: 'Rekap & Audit Absensi', roles: 'all', icon: ClipboardCheck, module: 'absensi' },
  { href: '/absensi/lokasi', label: 'Lokasi & Radius Kantor', roles: ['SUPERADMIN', 'KABAG_OPERASIONAL', 'DIREKTUR', 'DIREKSI'], icon: Settings, module: 'absensi' },
  { href: '/subrogasi', label: 'Daftar Nasabah Subrogasi', roles: SUBROGASI_ROLES, icon: Users, module: 'subrogasi' },
  { href: '/subrogasi/input-angsuran', label: 'Input Angsuran', roles: SUBROGASI_ROLES.filter((r) => r !== 'SPI'), icon: PlusCircle, module: 'subrogasi' },
  { href: '/subrogasi/angsuran-asli', label: 'Angsuran Asli', roles: SUBROGASI_ROLES, icon: Wallet, module: 'subrogasi' },
  { href: '/subrogasi/angsuran-subro', label: 'Angsuran Subro', roles: SUBROGASI_ROLES, icon: FileCheck2, module: 'subrogasi' },
  { href: '/rab', label: 'Alur Pengajuan RAB', roles: 'all', icon: FileCheck2, module: 'rab' },
  { href: '/superadmin/users', label: 'Approval User', roles: ['SUPERADMIN'], icon: UserCog, module: 'settings' },
    { href: '/superadmin/audit-log', label: 'Log Aktivitas', roles: ['SUPERADMIN', 'DIREKTUR', 'DIREKSI'], icon: Activity, module: 'settings' },
  { href: '/', label: 'Dashboard', roles: AGUNAN_ROLES, icon: LayoutDashboard, module: 'agunan' },
  { href: '/auth/change-password', label: 'Ganti Password', roles: 'all', icon: Shield, module: 'settings' },
  { href: '/pengambilan', label: 'Pengambilan Agunan', roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KEPALA_KAS'], icon: PackageOpen, module: 'agunan' },
  { href: '/approval', label: 'Approval', roles: ['KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI', 'ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG'], icon: CheckCircle2, module: 'agunan' },
  { href: '/create', label: 'Tambah Agunan', roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KEPALA_KAS'], icon: PlusCircle, module: 'agunan' },
  { href: '/nasabah', label: 'Data Nasabah', roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KEPALA_KAS', 'KASUBAG_PUSAT', 'KASUBAG_CABANG'], icon: Users, module: 'agunan' },
  { href: '/agunan', label: 'Data Agunan', roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KEPALA_KAS', 'KASUBAG_PUSAT', 'KASUBAG_CABANG'], icon: Archive, module: 'agunan' },
  { href: '/berita-acara', label: 'Penyerahan Agunan', roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KEPALA_KAS', 'KASUBAG_PUSAT', 'KASUBAG_CABANG'], icon: FileSignature, module: 'agunan' },
  { href: '/berita-acara-lintas-kantor', label: 'BA Lintas Kantor', roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI'], icon: FileSignature, module: 'agunan' },
  { href: '/stock-opname', label: 'Stock Opname', roles: ['KASUBAG_PUSAT', 'KASUBAG_CABANG', 'KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI', 'SPI'], icon: ClipboardCheck, module: 'agunan' },
  { href: '/reports', label: 'Laporan', roles: ['KASUBAG_PUSAT', 'KASUBAG_CABANG', 'KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI', 'SPI'], icon: FileText, module: 'agunan' },
  { href: '/audit', label: 'Audit', roles: ['KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI', 'SPI'], icon: ShieldCheck, module: 'agunan' },

  { href: '/collecting', label: 'Dashboard Collecting', roles: ["TELLER","MARKETING","AO","MO","KEPALA_KAS","KASUBAG_KREDIT","KASUBAG_KREDIT_PUSAT_1","KASUBAG_KREDIT_PUSAT_2","KASUBAG_KREDIT_CABANG","KABAG_MARKETING","KABAG_MARKETING_PUSAT_1","KABAG_MARKETING_PUSAT_2","PIMPINAN_CABANG","DIREKSI","DIREKTUR","SUPERADMIN","KASUBAG_REMEDIAL", "SPI"], icon: LayoutDashboard, module: 'collecting' },
  { href: '/collecting/lapangan', label: 'Mode Lapangan (Offline)', roles: ["MARKETING","AO","MO","SUPERADMIN"], icon: Activity, module: 'collecting' },
  { href: '/collecting/upload', label: 'Upload Nominatif', roles: ['SUPERADMIN', 'KASUBAG_KREDIT', 'KASUBAG_KREDIT_PUSAT_1', 'KASUBAG_KREDIT_PUSAT_2', 'KASUBAG_KREDIT_CABANG'], icon: PlusCircle, module: 'collecting' },

  { href: '/kpi/mo-realisasi', label: 'MO (Realisasi) - Ranking', roles: ["MARKETING","AO","MO","KEPALA_KAS","KASUBAG_KREDIT","KASUBAG_KREDIT_PUSAT_1","KASUBAG_KREDIT_PUSAT_2","KASUBAG_KREDIT_CABANG","KABAG_MARKETING","PIMPINAN_CABANG","DIREKSI","DIREKTUR","SUPERADMIN", "SPI"], icon: Trophy, module: 'kpi' },
  { href: '/kpi', label: 'Dashboard KPI', roles: ["TELLER","MARKETING","AO","MO","ADM_KREDIT","CS","KEPALA_KAS","KASUBAG_OPERASIONAL","KASUBAG_PUSAT","KASUBAG_CABANG","KASUBAG_KREDIT","KASUBAG_KREDIT_PUSAT_1","KASUBAG_KREDIT_PUSAT_2","KASUBAG_KREDIT_CABANG","KABAG_OPERASIONAL","KABAG_MARKETING","KABAG_MARKETING_PUSAT_1","KABAG_MARKETING_PUSAT_2","PIMPINAN_CABANG","DIREKSI","DIREKTUR","SUPERADMIN", "SPI"], icon: LayoutDashboard, module: 'kpi' },
  { href: '/kpi/checklist', label: 'Cek List Aktivitas', roles: 'all', icon: ClipboardCheck, module: 'kpi' },
  { href: '/kpi/teller/dashboard', label: 'Dashboard Teller', roles: ["TELLER","KEPALA_KAS","KASUBAG_OPERASIONAL","KASUBAG_PUSAT","KASUBAG_CABANG","KABAG_OPERASIONAL","PIMPINAN_CABANG","DIREKSI","DIREKTUR","SUPERADMIN", "SPI"], icon: LayoutDashboard, module: 'kpi', submenu: 'Teller' },
  { href: '/kpi/teller/transaksi-harian', label: 'Teller (Transaksi Harian)', roles: ["TELLER","KEPALA_KAS","KASUBAG_OPERASIONAL","KASUBAG_PUSAT","KASUBAG_CABANG","KABAG_OPERASIONAL","PIMPINAN_CABANG","DIREKSI","DIREKTUR","SUPERADMIN", "SPI"], icon: FileText, module: 'kpi', submenu: 'Teller' },
  { href: '/kpi/upload-pembayaran', label: 'Upload Pembayaran Collecting', roles: ['SUPERADMIN', 'TELLER'], icon: FileSpreadsheet, module: 'kpi', submenu: 'Teller' },
  { href: '/kpi/teller/kesalahan', label: 'Daftar Kesalahan', roles: ["TELLER","KEPALA_KAS","KASUBAG_OPERASIONAL","KASUBAG_PUSAT","KASUBAG_CABANG","KABAG_OPERASIONAL","PIMPINAN_CABANG","DIREKSI","DIREKTUR","SUPERADMIN", "SPI"], icon: ShieldCheck, module: 'kpi', submenu: 'Teller' },
  { href: '/kpi/performa-karyawan', label: 'Performa Karyawan', roles: ["TELLER","MARKETING","AO","MO","ADM_KREDIT","CS","KEPALA_KAS","KASUBAG_OPERASIONAL","KASUBAG_PUSAT","KASUBAG_CABANG","KASUBAG_KREDIT","KASUBAG_KREDIT_PUSAT_1","KASUBAG_KREDIT_PUSAT_2","KASUBAG_KREDIT_CABANG","KABAG_OPERASIONAL","KABAG_MARKETING","KABAG_MARKETING_PUSAT_1","KABAG_MARKETING_PUSAT_2","PIMPINAN_CABANG","DIREKSI","DIREKTUR","SUPERADMIN", "SPI"], icon: Users, module: 'kpi', submenu: 'Teller' },

  { href: '/performa/kolektibilitas', label: 'Laporan Kolektibilitas', roles: ['SUPERADMIN', 'KASUBAG_KREDIT_PUSAT_1', 'KASUBAG_KREDIT_PUSAT_2', 'KASUBAG_KREDIT_CABANG', 'KABAG_MARKETING_PUSAT_1', 'KABAG_MARKETING_PUSAT_2', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI', 'KABAG_OPERASIONAL', 'KEPALA_KAS', 'KASUBAG_PUSAT', 'KASUBAG_CABANG',"KASUBAG_REMEDIAL", "SPI"], icon: FileText, module: 'performa' },
  { href: '/performa', label: 'Dashboard Performa', roles: ["KEPALA_KAS","KASUBAG_KREDIT","KASUBAG_KREDIT_PUSAT_1","KASUBAG_KREDIT_PUSAT_2","KASUBAG_KREDIT_CABANG","KABAG_MARKETING","KABAG_MARKETING_PUSAT_1","KABAG_MARKETING_PUSAT_2","KABAG_OPERASIONAL","PIMPINAN_CABANG","DIREKSI","DIREKTUR","SUPERADMIN","KASUBAG_REMEDIAL", "SPI"], icon: LayoutDashboard, module: 'performa' },
  { href: '/admin/settings', label: 'Pengaturan Bucket', roles: ['SUPERADMIN',"KASUBAG_REMEDIAL"], icon: Settings, module: 'performa' },
  { href: '/admin/ao', label: 'Mapping AO', roles: ['SUPERADMIN',"KASUBAG_REMEDIAL"], icon: UserCog, module: 'performa' },
];

export default function ModuleSidebar({
  userNama,
  userRole,
}: {
  userNama: string;
  userRole: string;
}) {
  const pathname = usePathname();
  const [openSubmenus, setOpenSubmenus] = React.useState<Record<string, boolean>>({ Teller: true });
  const toggleSubmenu = (name: string) => setOpenSubmenus(prev => ({ ...prev, [name]: !prev[name] }));

  const visibleMenuAll = MENU_CONFIG.filter((item) => item.roles === 'all' || item.roles.includes(userRole) || userRole === 'SUPERADMIN');

  const visibleModules = MODULES.filter((m) => visibleMenuAll.some((item) => item.module === m.key));

  let activeModuleKey = visibleMenuAll.find(item => item.href !== '/' && pathname.startsWith(item.href))?.module;
  if (!activeModuleKey && pathname === '/') {
    activeModuleKey = visibleModules.some((m) => m.key === 'agunan') ? 'agunan' : visibleModules[0]?.key;
  }
  if (!activeModuleKey) {
    activeModuleKey = visibleModules[0]?.key;
  }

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
        {(() => {
          const grouped: { [key: string]: typeof visibleMenu } = {};
          const standalone: typeof visibleMenu = [];
          
          visibleMenu.forEach(item => {
            if ((item as any).submenu) {
              const sm = (item as any).submenu;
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
                {Object.keys(grouped).map(groupName => {
                   const isOpen = openSubmenus[groupName];
                   return (
                     <div key={groupName} style={{ marginTop: 12 }}>
                        <button 
                          onClick={() => toggleSubmenu(groupName)}
                          style={{ 
                            width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', 
                            padding: '8px 12px', background: 'transparent', border: 'none', cursor: 'pointer',
                            color: '#64748b', fontWeight: 600, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em'
                          }}
                        >
                          {groupName}
                          {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </button>
                        {isOpen && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4, paddingLeft: 12, borderLeft: '2px solid #e2e8f0', marginLeft: 16 }}>
                            {grouped[groupName].map((item) => {
                              const Icon = item.icon;
                              const isActive = pathname === item.href;
                              return (
                                <Link key={item.href} href={item.href} className={`sidebar-link ${isActive ? 'active' : ''}`} style={{ padding: '8px 12px', fontSize: '0.9rem' }}>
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