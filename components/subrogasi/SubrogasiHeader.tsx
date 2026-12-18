'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Scale, Users, Wallet, FileCheck2, Lock, PlusCircle } from 'lucide-react';

type Props = {
  userNama: string;
  userRole: string;
};

export default function SubrogasiHeader({ userNama, userRole }: Props) {
  const pathname = usePathname();
  const isReadOnly = userRole.toUpperCase() === 'SPI';

  const navItems = [
    { href: '/subrogasi', label: 'Daftar Nasabah Subrogasi', icon: Users },
    ...(!isReadOnly ? [{ href: '/subrogasi/input-angsuran', label: 'Input Angsuran', icon: PlusCircle }] : []),
    { href: '/subrogasi/angsuran-asli', label: 'Angsuran Asli', icon: Wallet },
    { href: '/subrogasi/angsuran-subro', label: 'Angsuran Subro', icon: FileCheck2 },
  ];

  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              background: 'linear-gradient(135deg, #0f172a 0%, #1e40af 100%)',
              padding: 10,
              borderRadius: 12,
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Scale size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.55rem', fontWeight: 700, color: '#0f172a' }}>
              Subrogasi Kredit
            </h1>
            <p style={{ margin: '2px 0 0 0', color: '#64748b', fontSize: '0.88rem' }}>
              Pengelolaan daftar nasabah subrogasi serta pencatatan Angsuran Asli &amp; Angsuran Subro
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {isReadOnly && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: '#fef3c7',
                color: '#92400e',
                border: '1px solid #fde68a',
                padding: '6px 12px',
                borderRadius: 10,
                fontSize: '0.8rem',
                fontWeight: 700,
              }}
            >
              <Lock size={14} />
              Mode Lihat Saja (SPI)
            </span>
          )}
          <div
            style={{
              background: 'white',
              border: '1px solid #e2e8f0',
              padding: '6px 14px',
              borderRadius: 10,
              fontSize: '0.85rem',
            }}
          >
            <span style={{ color: '#64748b' }}>Peran: </span>
            <strong style={{ color: '#2563eb' }}>{userRole}</strong>
            <span style={{ margin: '0 6px', color: '#cbd5e1' }}>|</span>
            <span style={{ color: '#334155' }}>{userNama}</span>
          </div>
        </div>
      </div>

      {/* Sub-menu Navigation Tabs */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          borderBottom: '2px solid #e2e8f0',
          marginTop: 20,
          overflowX: 'auto',
        }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 18px',
                background: active ? '#2563eb' : 'transparent',
                color: active ? 'white' : '#64748b',
                borderRadius: '10px 10px 0 0',
                fontWeight: 600,
                fontSize: '0.9rem',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              <Icon size={17} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
