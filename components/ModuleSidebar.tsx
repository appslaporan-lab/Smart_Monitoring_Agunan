'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LogOut,
  Trophy,
  Shield,
  LayoutDashboard,
  PlusCircle,
  FileSpreadsheet,
  Users,
  ClipboardCheck,
  FileText,
  ShieldCheck,
  Archive,
  FileSignature,
  PackageOpen,
  CheckCircle2,
  UserCog,
  Wallet,
  TrendingUp,
  BarChart3,
  Settings,
  Activity,
  FileCheck2,
  Scale,
  MapPin,
  CalendarDays,
  Briefcase,
  FolderKanban,
  Building2,
  Landmark,
  UserCheck,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { getRoleWorkspaceMeta } from '@/lib/roleWorkspace';

type MenuItem = {
  href: string;
  label: string;
  roles: string[] | 'all';
  icon: any;
  module: string;
  submenu?: string;
};
type ModuleDef = { key: string; label: string; icon: any; pathPrefix: string };

const MANAGEMENT_ROLES = [
  'SUPERADMIN',
  'DIREKTUR',
  'DIREKSI',
  'PIMPINAN_CABANG',
  'KABAG_OPERASIONAL',
  'KABAG_MARKETING',
  'KABAG_MARKETING_PUSAT_1',
  'KABAG_MARKETING_PUSAT_2',
  'KASUBAG_KREDIT',
  'KASUBAG_KREDIT_PUSAT_1',
  'KASUBAG_KREDIT_PUSAT_2',
  'KASUBAG_KREDIT_CABANG',
  'KEPALA_KAS',
  'KASUBAG_REMEDIAL',
  'SPI',
];

const MARKETING_ROLES = ['MO', 'MARKETING', 'AO', 'FO', ...MANAGEMENT_ROLES];

const TELLER_ROLES = [
  'TELLER',
  'KEPALA_KAS',
  'KASUBAG_OPERASIONAL',
  'KASUBAG_PUSAT',
  'KASUBAG_CABANG',
  'KABAG_OPERASIONAL',
  'PIMPINAN_CABANG',
  'DIREKSI',
  'DIREKTUR',
  'SUPERADMIN',
  'SPI',
];

const AGUNAN_ROLES = [
  'ADM_KREDIT_PUSAT',
  'ADM_KREDIT_CABANG',
  'KASUBAG_PUSAT',
  'KASUBAG_CABANG',
  'KASUBAG_KREDIT_PUSAT_1',
  'KASUBAG_KREDIT_PUSAT_2',
  'KASUBAG_KREDIT_CABANG',
  'KEPALA_KAS',
  'KABAG_OPERASIONAL',
  'PIMPINAN_CABANG',
  'SPI',
  'DIREKTUR',
  'DIREKSI',
  'SUPERADMIN',
];

const SUBROGASI_ROLES = [
  'SUPERADMIN',
  'KASUBAG_REMEDIAL',
  'ADM_KREDIT_PUSAT',
  'ADM_KREDIT_CABANG',
  'KASUBAG_PUSAT',
  'KASUBAG_CABANG',
  'KASUBAG_KREDIT',
  'KASUBAG_KREDIT_PUSAT_1',
  'KASUBAG_KREDIT_PUSAT_2',
  'KASUBAG_KREDIT_CABANG',
  'KEPALA_KAS',
  'KABAG_OPERASIONAL',
  'KABAG_MARKETING',
  'KABAG_MARKETING_PUSAT_1',
  'KABAG_MARKETING_PUSAT_2',
  'PIMPINAN_CABANG',
  'DIREKTUR',
  'DIREKSI',
  'SPI',
];

const MODULES: ModuleDef[] = [
  { key: 'manajemen', label: 'Pimpinan & Manajemen', icon: Building2, pathPrefix: '/performa' },
  { key: 'marketing_mo', label: 'Marketing (MO / FO)', icon: Briefcase, pathPrefix: '/marketing' },
  { key: 'teller', label: 'Teller', icon: Landmark, pathPrefix: '/kpi/teller' },
  { key: 'adm_kredit', label: 'Admin Kredit & Agunan', icon: Shield, pathPrefix: '/' },
  { key: 'remedial', label: 'Remedial & Subrogasi', icon: Scale, pathPrefix: '/subrogasi' },
  { key: 'umum', label: 'Umum / Pegawai', icon: UserCheck, pathPrefix: '/absensi' },
  { key: 'admin', label: 'Administrator', icon: Settings, pathPrefix: '/superadmin' },
];

const MENU_CONFIG: MenuItem[] = [
  // =========================================================================
  // 1. PIMPINAN & MANAJEMEN
  // =========================================================================
  {
    href: '/performa/dashboard-pimpinan',
    label: 'Dashboard Pimpinan (Performa)',
    roles: [...MANAGEMENT_ROLES, 'KASUBAG_PUSAT', 'KASUBAG_CABANG'],
    icon: LayoutDashboard,
    module: 'manajemen',
    submenu: 'Performa Kantor',
  },
  {
    href: '/performa/pencapaian',
    label: 'Dashboard Pencapaian KTD',
    roles: [...MANAGEMENT_ROLES, 'KASUBAG_PUSAT', 'KASUBAG_CABANG'],
    icon: TrendingUp,
    module: 'manajemen',
    submenu: 'Performa Kantor',
  },
  {
    href: '/performa',
    label: 'Dashboard Performa',
    roles: MANAGEMENT_ROLES,
    icon: BarChart3,
    module: 'manajemen',
    submenu: 'Performa Kantor',
  },
  {
    href: '/performa/kolektibilitas',
    label: 'Laporan Kolektibilitas',
    roles: [...MANAGEMENT_ROLES, 'KASUBAG_PUSAT', 'KASUBAG_CABANG'],
    icon: FileText,
    module: 'manajemen',
    submenu: 'Performa Kantor',
  },
  {
    href: '/kpi',
    label: 'Dashboard KPI',
    roles: [...MANAGEMENT_ROLES, 'KASUBAG_PUSAT', 'KASUBAG_CABANG', 'KASUBAG_OPERASIONAL'],
    icon: Trophy,
    module: 'manajemen',
    submenu: 'Monitoring KPI',
  },
  {
    href: '/absensi/lokasi',
    label: 'Lokasi & Radius Kantor',
    roles: ['SUPERADMIN', 'KABAG_OPERASIONAL', 'DIREKTUR', 'DIREKSI'],
    icon: MapPin,
    module: 'manajemen',
    submenu: 'Pengaturan Kantor',
  },

  // =========================================================================
  // 2. MARKETING (MO / FO)
  // =========================================================================
  {
    href: '/marketing/dashboard',
    label: 'Dashboard MO',
    roles: MARKETING_ROLES,
    icon: LayoutDashboard,
    module: 'marketing_mo',
  },
  {
    href: '/marketing/os-harian',
    label: 'OS Harian & Mingguan MO',
    roles: MARKETING_ROLES,
    icon: TrendingUp,
    module: 'marketing_mo',
    submenu: 'Kelolaan & Aktivitas',
  },
  {
    href: '/kelolaan',
    label: 'Kelolaan Kredit, Deposito & Tabungan',
    roles: MARKETING_ROLES,
    icon: FolderKanban,
    module: 'marketing_mo',
    submenu: 'Kelolaan & Aktivitas',
  },
  {
    href: '/marketing',
    label: 'Aktivitas Marketing Harian',
    roles: MARKETING_ROLES,
    icon: Briefcase,
    module: 'marketing_mo',
    submenu: 'Kelolaan & Aktivitas',
  },
  {
    href: '/kpi/mo-realisasi',
    label: 'MO (Realisasi) - Ranking',
    roles: MARKETING_ROLES,
    icon: Trophy,
    module: 'marketing_mo',
    submenu: 'Kelolaan & Aktivitas',
  },
  {
    href: '/collecting',
    label: 'Dashboard Collecting',
    roles: MARKETING_ROLES,
    icon: Wallet,
    module: 'marketing_mo',
    submenu: 'Collecting Kredit',
  },
  {
    href: '/collecting/lapangan',
    label: 'Mode Lapangan (Offline)',
    roles: ['MARKETING', 'AO', 'MO', 'FO', 'SUPERADMIN'],
    icon: Activity,
    module: 'marketing_mo',
    submenu: 'Collecting Kredit',
  },
  {
    href: '/collecting/upload',
    label: 'Upload Nominatif',
    roles: [
      'SUPERADMIN',
      'KASUBAG_KREDIT',
      'KASUBAG_KREDIT_PUSAT_1',
      'KASUBAG_KREDIT_PUSAT_2',
      'KASUBAG_KREDIT_CABANG',
    ],
    icon: PlusCircle,
    module: 'marketing_mo',
    submenu: 'Collecting Kredit',
  },

  // =========================================================================
  // 3. TELLER
  // =========================================================================
  {
    href: '/kpi/teller/dashboard',
    label: 'Dashboard Teller',
    roles: TELLER_ROLES,
    icon: LayoutDashboard,
    module: 'teller',
  },
  {
    href: '/kpi/teller/transaksi-harian',
    label: 'Transaksi Harian Teller',
    roles: TELLER_ROLES,
    icon: FileText,
    module: 'teller',
    submenu: 'Operasional Teller',
  },
  {
    href: '/kpi/upload-pembayaran',
    label: 'Upload Pembayaran Collecting',
    roles: ['SUPERADMIN', 'TELLER'],
    icon: FileSpreadsheet,
    module: 'teller',
    submenu: 'Operasional Teller',
  },
  {
    href: '/kpi/teller/kesalahan',
    label: 'Daftar Kesalahan Teller',
    roles: TELLER_ROLES,
    icon: ShieldCheck,
    module: 'teller',
    submenu: 'Operasional Teller',
  },
  {
    href: '/kpi/performa-karyawan',
    label: 'Performa Karyawan',
    roles: TELLER_ROLES,
    icon: Users,
    module: 'teller',
    submenu: 'Operasional Teller',
  },

  // =========================================================================
  // 4. ADMIN KREDIT & AGUNAN
  // =========================================================================
  {
    href: '/?view=agunan',
    label: 'Dashboard Agunan',
    roles: AGUNAN_ROLES,
    icon: LayoutDashboard,
    module: 'adm_kredit',
  },
  {
    href: '/nasabah',
    label: 'Data Nasabah',
    roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KEPALA_KAS', 'KASUBAG_PUSAT', 'KASUBAG_CABANG'],
    icon: Users,
    module: 'adm_kredit',
    submenu: 'Data & Administrasi',
  },
  {
    href: '/agunan',
    label: 'Data Agunan',
    roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KEPALA_KAS', 'KASUBAG_PUSAT', 'KASUBAG_CABANG'],
    icon: Archive,
    module: 'adm_kredit',
    submenu: 'Data & Administrasi',
  },
  {
    href: '/create',
    label: 'Tambah Agunan',
    roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KEPALA_KAS'],
    icon: PlusCircle,
    module: 'adm_kredit',
    submenu: 'Data & Administrasi',
  },
  {
    href: '/pengambilan',
    label: 'Pengambilan Agunan',
    roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KEPALA_KAS'],
    icon: PackageOpen,
    module: 'adm_kredit',
    submenu: 'Data & Administrasi',
  },
  {
    href: '/berita-acara',
    label: 'Penyerahan Agunan',
    roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KEPALA_KAS', 'KASUBAG_PUSAT', 'KASUBAG_CABANG'],
    icon: FileSignature,
    module: 'adm_kredit',
    submenu: 'Berita Acara & Approval',
  },
  {
    href: '/berita-acara-lintas-kantor',
    label: 'BA Lintas Kantor',
    roles: ['ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG', 'KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI'],
    icon: FileSignature,
    module: 'adm_kredit',
    submenu: 'Berita Acara & Approval',
  },
  {
    href: '/approval',
    label: 'Approval Agunan',
    roles: ['KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI', 'ADM_KREDIT_PUSAT', 'ADM_KREDIT_CABANG'],
    icon: CheckCircle2,
    module: 'adm_kredit',
    submenu: 'Berita Acara & Approval',
  },
  {
    href: '/stock-opname',
    label: 'Stock Opname',
    roles: ['KASUBAG_PUSAT', 'KASUBAG_CABANG', 'KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI', 'SPI'],
    icon: ClipboardCheck,
    module: 'adm_kredit',
    submenu: 'Kontrol & Audit Agunan',
  },
  {
    href: '/reports',
    label: 'Laporan Agunan',
    roles: ['KASUBAG_PUSAT', 'KASUBAG_CABANG', 'KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI', 'SPI'],
    icon: FileText,
    module: 'adm_kredit',
    submenu: 'Kontrol & Audit Agunan',
  },
  {
    href: '/audit',
    label: 'Audit Agunan',
    roles: ['KABAG_OPERASIONAL', 'PIMPINAN_CABANG', 'DIREKTUR', 'DIREKSI', 'SPI'],
    icon: ShieldCheck,
    module: 'adm_kredit',
    submenu: 'Kontrol & Audit Agunan',
  },

  // =========================================================================
  // 5. REMEDIAL & SUBROGASI
  // =========================================================================
  {
    href: '/subrogasi',
    label: 'Daftar Nasabah Subrogasi',
    roles: SUBROGASI_ROLES,
    icon: Users,
    module: 'remedial',
    submenu: 'Subrogasi',
  },
  {
    href: '/subrogasi/input-angsuran',
    label: 'Input Angsuran',
    roles: SUBROGASI_ROLES.filter((r) => r !== 'SPI'),
    icon: PlusCircle,
    module: 'remedial',
    submenu: 'Subrogasi',
  },
  {
    href: '/subrogasi/angsuran-asli',
    label: 'Angsuran Asli',
    roles: SUBROGASI_ROLES,
    icon: Wallet,
    module: 'remedial',
    submenu: 'Subrogasi',
  },
  {
    href: '/subrogasi/angsuran-subro',
    label: 'Angsuran Subro',
    roles: SUBROGASI_ROLES,
    icon: FileCheck2,
    module: 'remedial',
    submenu: 'Subrogasi',
  },
  {
    href: '/admin/settings',
    label: 'Pengaturan Bucket',
    roles: ['SUPERADMIN', 'KASUBAG_REMEDIAL'],
    icon: Settings,
    module: 'remedial',
    submenu: 'Pengaturan Remedial',
  },
  {
    href: '/admin/ao',
    label: 'Mapping AO',
    roles: ['SUPERADMIN', 'KASUBAG_REMEDIAL'],
    icon: UserCog,
    module: 'remedial',
    submenu: 'Pengaturan Remedial',
  },

  // =========================================================================
  // 6. UMUM / PEGAWAI (Semua Jabatan)
  // =========================================================================
  {
    href: '/absensi',
    label: 'Absensi Harian (GPS)',
    roles: 'all',
    icon: MapPin,
    module: 'umum',
    submenu: 'Absensi & Cuti',
  },
  {
    href: '/absensi/cuti',
    label: 'Pengajuan & Saldo Cuti',
    roles: 'all',
    icon: CalendarDays,
    module: 'umum',
    submenu: 'Absensi & Cuti',
  },
  {
    href: '/absensi/rekap',
    label: 'Rekap & Audit Absensi',
    roles: 'all',
    icon: ClipboardCheck,
    module: 'umum',
    submenu: 'Absensi & Cuti',
  },
  {
    href: '/kpi/checklist',
    label: 'Cek List Aktivitas (KPI)',
    roles: 'all',
    icon: ClipboardCheck,
    module: 'umum',
    submenu: 'Aktivitas & RAB',
  },
  {
    href: '/rab',
    label: 'Alur Pengajuan RAB',
    roles: 'all',
    icon: FileCheck2,
    module: 'umum',
    submenu: 'Aktivitas & RAB',
  },
  {
    href: '/auth/change-password',
    label: 'Ganti Password',
    roles: 'all',
    icon: Shield,
    module: 'umum',
    submenu: 'Akun',
  },

  // =========================================================================
  // 7. ADMINISTRATOR
  // =========================================================================
  {
    href: '/superadmin/users',
    label: 'Approval & Manajemen User',
    roles: ['SUPERADMIN'],
    icon: UserCog,
    module: 'admin',
  },
  {
    href: '/superadmin/audit-log',
    label: 'Log Aktivitas Sistem',
    roles: ['SUPERADMIN', 'DIREKTUR', 'DIREKSI'],
    icon: Activity,
    module: 'admin',
  },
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

  const roleMeta = getRoleWorkspaceMeta(userRole);

  const visibleMenuAll = MENU_CONFIG.filter(
    (item) => item.roles === 'all' || item.roles.includes(userRole) || userRole === 'SUPERADMIN'
  );

  const visibleModules = MODULES.filter((m) =>
    visibleMenuAll.some((item) => item.module === m.key)
  );

  // Pencocokan prefix terpanjang agar route aktif selalu masuk ke kelompok jabatan yang tepat
  const bestMatch = [...visibleMenuAll]
    .filter((item) => {
      const cleanHref = item.href.split('?')[0];
      return cleanHref !== '/' && (pathname === cleanHref || pathname.startsWith(cleanHref + '/'));
    })
    .sort((a, b) => b.href.split('?')[0].length - a.href.split('?')[0].length)[0];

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
      {/* Header Logo + Jabatan Badge */}
      <div className="app-sidebar-header">
        <div className="app-logo">
          <div className="app-logo-icon" style={{ background: 'transparent', color: 'inherit', boxShadow: 'none' }}>
            <img src="/logo-bpr-resmi.png" alt="Logo BPR" style={{ width: '44px', height: 'auto', objectFit: 'contain' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
            <span style={{ fontSize: '1.12rem', fontWeight: 800, color: '#0f172a' }}>Smart Monitoring</span>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', letterSpacing: '0.03em' }}>
              PT BPR BANK TULUNGAGUNG
            </span>
          </div>
        </div>

        {/* Badge Jabatan Aktif */}
        <div
          style={{
            marginTop: 12,
            padding: '8px 10px',
            borderRadius: 11,
            background: roleMeta.softBg,
            border: `1px solid ${roleMeta.accent}28`,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: roleMeta.accent,
              flexShrink: 0,
            }}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.64rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Workspace Jabatan
            </div>
            <div
              style={{
                fontSize: '0.79rem',
                fontWeight: 800,
                color: roleMeta.accent,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {roleMeta.label}
            </div>
          </div>
        </div>
      </div>

      {/* Switcher Kelompok Jabatan (hanya tampil bila user punya > 1 kelompok) */}
      {visibleModules.length > 1 && (
        <div className="module-switcher">
          <div
            style={{
              fontSize: '0.65rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: '#94a3b8',
              padding: '0 4px 4px',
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
                style={isActive ? { background: roleMeta.accent, color: 'white' } : undefined}
                title={m.label}
              >
                <ModIcon size={15} />
                <span>{m.label}</span>
              </Link>
            );
          })}
        </div>
      )}

      {/* Menu & Submenu Aktif */}
      <nav className="app-sidebar-nav">
        {activeModuleDef && (
          <div
            style={{
              fontSize: '0.65rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: '#94a3b8',
              padding: '2px 10px 4px',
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
                const cleanHref = item.href.split('?')[0];
                const isActive = pathname === cleanHref;
                return (
                  <Link key={item.href} href={item.href} className={`sidebar-link ${isActive ? 'active' : ''}`}>
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              {Object.keys(grouped).map((groupName) => {
                const isOpen = openSubmenus[groupName] ?? true;
                return (
                  <div key={groupName} style={{ marginTop: 8 }}>
                    <button
                      onClick={() => toggleSubmenu(groupName)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '6px 10px',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#64748b',
                        fontWeight: 700,
                        fontSize: '0.72rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      <span>{groupName}</span>
                      {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    </button>
                    {isOpen && (
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 2,
                          marginTop: 2,
                          paddingLeft: 10,
                          borderLeft: '2px solid #e2e8f0',
                          marginLeft: 12,
                        }}
                      >
                        {grouped[groupName].map((item) => {
                          const Icon = item.icon;
                          const cleanHref = item.href.split('?')[0];
                          const isActive = pathname === cleanHref;
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              className={`sidebar-link ${isActive ? 'active' : ''}`}
                              style={{ padding: '7px 10px', fontSize: '0.84rem' }}
                            >
                              <Icon size={15} />
                              <span>{item.label}</span>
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

      {/* Footer Profil & Logout */}
      <div className="app-sidebar-footer">
        <div className="user-profile-widget">
          <div
            className="user-avatar"
            style={{ background: roleMeta.softBg, color: roleMeta.accent }}
          >
            {userNama.charAt(0).toUpperCase()}
          </div>
          <div className="user-info" style={{ minWidth: 0 }}>
            <span className="user-name" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {userNama}
            </span>
            <span className="user-role">{roleMeta.label}</span>
          </div>
        </div>
        <form method="post" action="/auth/logout/api" style={{ marginTop: '12px' }}>
          <button
            type="submit"
            className="button secondary"
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              padding: '9px 14px',
              fontSize: '0.85rem',
            }}
          >
            <LogOut size={16} />
            Logout
          </button>
        </form>
      </div>
    </aside>
  );
}
