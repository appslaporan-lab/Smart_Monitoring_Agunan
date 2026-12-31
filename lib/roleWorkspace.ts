export type RoleWorkspaceMeta = {
  label: string;
  shortGroup: string;
  accent: string;
  softBg: string;
  defaultHome: string;
};

const ROLE_META_MAP: Record<string, RoleWorkspaceMeta> = {
  SUPERADMIN: {
    label: 'Superadmin',
    shortGroup: 'Administrator',
    accent: '#7c3aed',
    softBg: '#f5f3ff',
    defaultHome: '/performa/pencapaian',
  },
  DIREKTUR: {
    label: 'Direktur',
    shortGroup: 'Pimpinan & Manajemen',
    accent: '#0f172a',
    softBg: '#f1f5f9',
    defaultHome: '/performa/pencapaian',
  },
  DIREKSI: {
    label: 'Direksi',
    shortGroup: 'Pimpinan & Manajemen',
    accent: '#0f172a',
    softBg: '#f1f5f9',
    defaultHome: '/performa/pencapaian',
  },
  PIMPINAN_CABANG: {
    label: 'Pimpinan Cabang',
    shortGroup: 'Pimpinan & Manajemen',
    accent: '#1e3a8a',
    softBg: '#eff6ff',
    defaultHome: '/performa/dashboard-pimpinan',
  },
  KABAG_OPERASIONAL: {
    label: 'Kabag Operasional',
    shortGroup: 'Pimpinan & Manajemen',
    accent: '#0369a1',
    softBg: '#f0f9ff',
    defaultHome: '/performa/pencapaian',
  },
  KABAG_MARKETING_PUSAT_1: {
    label: 'Kabag Marketing Pusat 1',
    shortGroup: 'Pimpinan & Manajemen',
    accent: '#1d4ed8',
    softBg: '#eff6ff',
    defaultHome: '/performa/dashboard-pimpinan',
  },
  KABAG_MARKETING_PUSAT_2: {
    label: 'Kabag Marketing Pusat 2',
    shortGroup: 'Pimpinan & Manajemen',
    accent: '#1d4ed8',
    softBg: '#eff6ff',
    defaultHome: '/performa/dashboard-pimpinan',
  },
  KASUBAG_KREDIT_PUSAT_1: {
    label: 'Kasubag Kredit Pusat 1',
    shortGroup: 'Pimpinan & Manajemen',
    accent: '#2563eb',
    softBg: '#eff6ff',
    defaultHome: '/performa/dashboard-pimpinan',
  },
  KASUBAG_KREDIT_PUSAT_2: {
    label: 'Kasubag Kredit Pusat 2',
    shortGroup: 'Pimpinan & Manajemen',
    accent: '#2563eb',
    softBg: '#eff6ff',
    defaultHome: '/performa/dashboard-pimpinan',
  },
  KASUBAG_KREDIT_CABANG: {
    label: 'Kasubag Kredit Cabang',
    shortGroup: 'Pimpinan & Manajemen',
    accent: '#2563eb',
    softBg: '#eff6ff',
    defaultHome: '/performa/dashboard-pimpinan',
  },
  KEPALA_KAS: {
    label: 'Kepala Kas',
    shortGroup: 'Pimpinan & Manajemen',
    accent: '#0284c7',
    softBg: '#f0f9ff',
    defaultHome: '/performa/dashboard-pimpinan',
  },
  KASUBAG_PUSAT: {
    label: 'Kasubag Ops Pusat',
    shortGroup: 'Operasional & Agunan',
    accent: '#4f46e5',
    softBg: '#eef2ff',
    defaultHome: '/?view=agunan',
  },
  KASUBAG_CABANG: {
    label: 'Kasubag Ops Cabang',
    shortGroup: 'Operasional & Agunan',
    accent: '#4f46e5',
    softBg: '#eef2ff',
    defaultHome: '/?view=agunan',
  },
  ADM_KREDIT_PUSAT: {
    label: 'Admin Kredit Pusat',
    shortGroup: 'Admin Kredit & Agunan',
    accent: '#4338ca',
    softBg: '#eef2ff',
    defaultHome: '/?view=agunan',
  },
  ADM_KREDIT_CABANG: {
    label: 'Admin Kredit Cabang',
    shortGroup: 'Admin Kredit & Agunan',
    accent: '#4338ca',
    softBg: '#eef2ff',
    defaultHome: '/?view=agunan',
  },
  KASUBAG_REMEDIAL: {
    label: 'Kasubag Remedial',
    shortGroup: 'Remedial & Subrogasi',
    accent: '#b45309',
    softBg: '#fffbeb',
    defaultHome: '/subrogasi',
  },
  MO: {
    label: 'Marketing Officer (MO)',
    shortGroup: 'Marketing (MO / FO)',
    accent: '#2563eb',
    softBg: '#eff6ff',
    defaultHome: '/marketing/dashboard',
  },
  FO: {
    label: 'Funding Officer (FO)',
    shortGroup: 'Marketing (MO / FO)',
    accent: '#2563eb',
    softBg: '#eff6ff',
    defaultHome: '/marketing/dashboard',
  },
  TELLER: {
    label: 'Teller',
    shortGroup: 'Teller',
    accent: '#0d9488',
    softBg: '#f0fdfa',
    defaultHome: '/kpi/teller/dashboard',
  },
  SPI: {
    label: 'SPI (Read-Only)',
    shortGroup: 'Pengawasan & Audit',
    accent: '#dc2626',
    softBg: '#fef2f2',
    defaultHome: '/performa/pencapaian',
  },
  CS: {
    label: 'Customer Service (CS)',
    shortGroup: 'Pegawai',
    accent: '#0891b2',
    softBg: '#ecfeff',
    defaultHome: '/absensi',
  },
  AKUNTING_PUSAT: {
    label: 'Akunting Pusat',
    shortGroup: 'Operasional',
    accent: '#0f766e',
    softBg: '#f0fdfa',
    defaultHome: '/rab',
  },
  STAF_LEGAL: {
    label: 'Staf Legal',
    shortGroup: 'Pegawai',
    accent: '#475569',
    softBg: '#f8fafc',
    defaultHome: '/absensi',
  },
  STAF_IT: {
    label: 'Staf IT',
    shortGroup: 'Pegawai',
    accent: '#475569',
    softBg: '#f8fafc',
    defaultHome: '/absensi',
  },
  STAF_UMUM: {
    label: 'Staf Umum',
    shortGroup: 'Pegawai',
    accent: '#475569',
    softBg: '#f8fafc',
    defaultHome: '/absensi',
  },
  STAF_KEPATUHAN: {
    label: 'Staf Kepatuhan',
    shortGroup: 'Kepatuhan',
    accent: '#475569',
    softBg: '#f8fafc',
    defaultHome: '/absensi',
  },
  STAF_AUDIT_SAF: {
    label: 'Staf Audit & SAF',
    shortGroup: 'Audit & SAF',
    accent: '#475569',
    softBg: '#f8fafc',
    defaultHome: '/absensi',
  },
  KABAG_KEPATUHAN: {
    label: 'Kabag Kepatuhan',
    shortGroup: 'Kepatuhan',
    accent: '#334155',
    softBg: '#f1f5f9',
    defaultHome: '/absensi',
  },
  KABAG_AUDIT_INTERNAL_SAF: {
    label: 'Kabag Audit Internal & SAF',
    shortGroup: 'Audit & SAF',
    accent: '#334155',
    softBg: '#f1f5f9',
    defaultHome: '/absensi',
  },
  SATPAM: {
    label: 'Satpam',
    shortGroup: 'Pegawai',
    accent: '#475569',
    softBg: '#f8fafc',
    defaultHome: '/absensi',
  },
  OB: {
    label: 'Office Boy (OB)',
    shortGroup: 'Pegawai',
    accent: '#475569',
    softBg: '#f8fafc',
    defaultHome: '/absensi',
  },
};

export function getRoleWorkspaceMeta(role: string): RoleWorkspaceMeta {
  const key = (role || '').toUpperCase();
  return (
    ROLE_META_MAP[key] || {
      label: key.replace(/_/g, ' '),
      shortGroup: 'Pegawai',
      accent: '#2563eb',
      softBg: '#eff6ff',
      defaultHome: '/absensi',
    }
  );
}
