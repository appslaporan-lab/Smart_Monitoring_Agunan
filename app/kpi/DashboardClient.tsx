'use client';

import React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell
} from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8b5cf6', '#ef4444', '#10b981'];

export default function DashboardClient({
  moChartData,
  tellerLineData,
  tellerKesalahanData,
    tellerErrorRankingData,
    tellerRankingData,
    collectingKpiData = [],
    bulan,
  tahun,
}: {
  moChartData: any[];
  tellerLineData: any[];
  tellerKesalahanData: any[];
    tellerErrorRankingData: any[];
    tellerRankingData: any[];
    collectingKpiData?: {
      nama: string;
      role: string;
      subKantor: string;
      totalKunjungan: number;
      berhasilBayar: number;
      totalNominal: number;
    }[];
    bulan: number;
  tahun: number;
}) {
  const router = useRouter();

  const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const name = e.target.name;
    const value = e.target.value;
    const currentBulan = name === 'bulan' ? value : bulan;
    const currentTahun = name === 'tahun' ? value : tahun;
    router.push(`/kpi?bulan=${currentBulan}&tahun=${currentTahun}`);
  };

  const formatCurrency = (value: number) => {
    if (value >= 1000000) return `Rp ${(value / 1000000).toFixed(1)} Jt`;
    return `Rp ${value.toLocaleString('id-ID')}`;
  };

  return (
    <main className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1>Dashboard KPI</h1>
          <p style={{ color: '#64748b' }}>Ringkasan Performa MO & Teller</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <select name="bulan" value={bulan} onChange={handleFilterChange} className="inputField" style={{ minWidth: 120 }}>
            {[...Array(12)].map((_, i) => (
              <option key={i + 1} value={i + 1}>
                {new Date(0, i).toLocaleString('id-ID', { month: 'long' })}
              </option>
            ))}
          </select>
          <select name="tahun" value={tahun} onChange={handleFilterChange} className="inputField" style={{ minWidth: 100 }}>
            {[2023, 2024, 2025, 2026, 2027].map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 24 }}>
        
        {/* MO CHART */}
        <section className="card" style={{ padding: 24 }}>
          <h2 style={{ marginBottom: 16, fontSize: '1.2rem' }}>Pencapaian Realisasi MO</h2>
          {moChartData.length === 0 ? (
            <p style={{ color: '#64748b', textAlign: 'center', padding: '40px 0' }}>Tidak ada data MO di periode ini.</p>
          ) : (
            <div style={{ height: 350 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={moChartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="nama" tick={{fontSize: 12}} />
                  <YAxis tickFormatter={formatCurrency} width={80} />
                  <RechartsTooltip formatter={(val: any) => `Rp ${Number(val).toLocaleString('id-ID')}`} />
                  <Legend />
                  <Bar dataKey="pencairan" name="Total Realisasi" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* TELLER RANKING CHART */}
          <section className="card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Ranking Aktivitas Teller</h2>
            </div>
            {tellerRankingData.length === 0 ? (
              <p style={{ color: '#64748b', textAlign: 'center', padding: '40px 0' }}>Tidak ada data aktivitas Teller.</p>
            ) : (
              <div style={{ height: 350 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={tellerRankingData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="nama" tick={{fontSize: 11}} interval={0} />
                    <YAxis tickFormatter={(val) => val} />
                    <RechartsTooltip cursor={{fill: '#f1f5f9'}} formatter={(val) => [val, 'Total Aktivitas']} />
                    <Bar dataKey="total" name="Total Aktivitas (Transaksi + Desk Call)" fill="#10b981" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* TELLER LINE CHART */}
        <section className="card" style={{ padding: 24 }}>
          <h2 style={{ marginBottom: 16, fontSize: '1.2rem' }}>Aktivitas Harian Teller (Transaksi)</h2>
          {tellerLineData.length === 0 ? (
            <p style={{ color: '#64748b', textAlign: 'center', padding: '40px 0' }}>Tidak ada data aktivitas Teller.</p>
          ) : (
            <div style={{ height: 350 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={tellerLineData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="tanggal" tick={{fontSize: 12}} />
                  <YAxis />
                  <RechartsTooltip />
                  <Legend />
                  {Object.keys(tellerLineData[0] || {}).filter(k => k !== 'tanggal').map((key, index) => (
                    <Line key={key} type="monotone" dataKey={key} stroke={COLORS[index % COLORS.length]} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* TELLER KESALAHAN RANKING */}
          <section className="card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Ranking Kesalahan Teller</h2>
            </div>
            {tellerErrorRankingData.length === 0 ? (
              <p style={{ color: '#64748b', textAlign: 'center', padding: '40px 0' }}>Tidak ada data kesalahan Teller tercatat.</p>
            ) : (
              <div style={{ height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={tellerErrorRankingData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" />
                    <YAxis type="category" dataKey="nama" width={120} tick={{fontSize: 11}} />
                    <RechartsTooltip cursor={{fill: '#f1f5f9'}} formatter={(val) => [val, 'Total Kesalahan']} />
                    <Bar dataKey="total" name="Total Kesalahan" fill="#ef4444" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* TELLER KESALAHAN CHART */}
        <section className="card" style={{ padding: 24 }}>
          <h2 style={{ marginBottom: 16, fontSize: '1.2rem' }}>Komposisi Kesalahan Teller</h2>
          {tellerKesalahanData.length === 0 || tellerKesalahanData.every(d => d.value === 0) ? (
            <p style={{ color: '#64748b', textAlign: 'center', padding: '40px 0' }}>Tidak ada data kesalahan Teller tercatat.</p>
          ) : (
            <div style={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={tellerKesalahanData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                    {tellerKesalahanData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* REKAP COLLECTING KREDIT TERCATAT DI KPI */}
        <section className="card" style={{ padding: 24, gridColumn: '1 / -1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                Aktivitas Collecting Kredit Tercatat di KPI (Lintas Jabatan)
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                Otomatis terekap dari input Collecting Kredit oleh MO, Kepala Kas, Kasubag Kredit, Kabag Kredit/Marketing, Pimpinan Cabang, dan Direksi
              </p>
            </div>
          </div>
          {collectingKpiData.length === 0 ? (
            <p style={{ color: '#64748b', textAlign: 'center', padding: '24px 0' }}>
              Belum ada aktivitas Collecting Kredit tercatat pada bulan ini.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ background: '#f1f5f9' }}>
                    <th style={{ padding: '9px 10px', border: '1px solid #cbd5e1', textAlign: 'center', width: 50 }}>No</th>
                    <th style={{ padding: '9px 10px', border: '1px solid #cbd5e1', textAlign: 'left' }}>Nama Petugas</th>
                    <th style={{ padding: '9px 10px', border: '1px solid #cbd5e1', textAlign: 'left' }}>Jabatan</th>
                    <th style={{ padding: '9px 10px', border: '1px solid #cbd5e1', textAlign: 'center' }}>Total Aktivitas Collecting</th>
                    <th style={{ padding: '9px 10px', border: '1px solid #cbd5e1', textAlign: 'center' }}>Berhasil Bayar</th>
                    <th style={{ padding: '9px 10px', border: '1px solid #cbd5e1', textAlign: 'right' }}>Total Nominal Tertagih</th>
                  </tr>
                </thead>
                <tbody>
                  {collectingKpiData.map((row, idx) => (
                    <tr key={`${row.nama}-${idx}`}>
                      <td style={{ padding: '8px 10px', border: '1px solid #e2e8f0', textAlign: 'center' }}>{idx + 1}</td>
                      <td style={{ padding: '8px 10px', border: '1px solid #e2e8f0', fontWeight: 700 }}>{row.nama}</td>
                      <td style={{ padding: '8px 10px', border: '1px solid #e2e8f0', color: '#475569' }}>{row.role.replace(/_/g, ' ')}</td>
                      <td style={{ padding: '8px 10px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 800, color: '#1d4ed8' }}>{row.totalKunjungan}</td>
                      <td style={{ padding: '8px 10px', border: '1px solid #e2e8f0', textAlign: 'center', fontWeight: 700, color: '#047857' }}>{row.berhasilBayar}</td>
                      <td style={{ padding: '8px 10px', border: '1px solid #e2e8f0', textAlign: 'right', fontWeight: 700 }}>
                        Rp {Math.round(row.totalNominal).toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
