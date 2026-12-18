'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import SubrogasiHeader from '@/components/subrogasi/SubrogasiHeader';
import KartuAngsuranView from '@/components/subrogasi/KartuAngsuranView';

type Props = {
  initialNasabah: any;
  userNama: string;
  userRole: string;
  initialJenis: 'ASLI' | 'SUBRO';
};

export default function KartuAngsuranPageClient({
  initialNasabah,
  userNama,
  userRole,
  initialJenis,
}: Props) {
  const [nasabah, setNasabah] = useState<any>(initialNasabah);

  const reloadNasabah = async () => {
    try {
      const res = await fetch(`/api/subrogasi/nasabah/${nasabah.id}`);
      if (!res.ok) throw new Error('Gagal memuat ulang data kartu angsuran.');
      const json = await res.json();
      if (json.data) setNasabah(json.data);
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyegarkan data.');
    }
  };

  return (
    <div className="container" style={{ maxWidth: '1320px', paddingBottom: '60px' }}>
      <div className="no-print">
        <SubrogasiHeader userNama={userNama} userRole={userRole} />

        <div style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <Link
            href="/subrogasi"
            className="button secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', fontSize: '0.84rem' }}
          >
            <ArrowLeft size={15} />
            Kembali ke Daftar Nasabah Subrogasi
          </Link>
        </div>
      </div>

      <KartuAngsuranView
        nasabah={nasabah}
        userNama={userNama}
        userRole={userRole}
        initialJenis={initialJenis}
        onDataUpdated={reloadNasabah}
        allowSwitchJenis={true}
      />
    </div>
  );
}
