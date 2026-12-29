'use client';

import React, { useEffect, useState } from 'react';
import { MapPin, Crosshair, Save } from 'lucide-react';
import toast from 'react-hot-toast';

type LokasiItem = {
  id: number;
  kodeKantor: string;
  namaKantor: string;
  alamat: string | null;
  latitude: number;
  longitude: number;
  radiusMeter: number;
  jamMasuk: string;
  jamPulang: string;
};

export default function LokasiKantorClient() {
  const [locations, setLocations] = useState<LokasiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);

  const loadLocations = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/absensi/lokasi', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat lokasi.');
      setLocations(data.locations || []);
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat lokasi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLocations();
  }, []);

  const updateField = (id: number, field: keyof LokasiItem, value: any) => {
    setLocations((prev) => prev.map((l) => (l.id === id ? { ...l, [field]: value } : l)));
  };

  const handleUseMyGps = (id: number) => {
    if (!navigator.geolocation) {
      toast.error('Browser tidak mendukung GPS.');
      return;
    }
    toast.loading('Mengambil titik GPS akurasi tinggi...', { id: 'gps-cal' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateField(id, 'latitude', Number(pos.coords.latitude.toFixed(6)));
        updateField(id, 'longitude', Number(pos.coords.longitude.toFixed(6)));
        toast.success(`Koordinat berhasil diambil (±${Math.round(pos.coords.accuracy)}m). Klik Simpan!`, { id: 'gps-cal' });
      },
      () => {
        toast.error('Gagal mengambil lokasi GPS.', { id: 'gps-cal' });
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
    );
  };

  const handleSave = async (loc: LokasiItem) => {
    setSavingId(loc.id);
    try {
      const res = await fetch('/api/absensi/lokasi', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loc),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan.');
      toast.success(`Lokasi ${loc.namaKantor} berhasil diperbarui!`);
    } catch (err: any) {
      toast.error(err.message || 'Gagal menyimpan.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="container" style={{ maxWidth: '1240px', paddingBottom: '60px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div style={{ background: '#2563eb', color: 'white', padding: 10, borderRadius: 12, display: 'flex' }}>
          <MapPin size={24} />
        </div>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#0f172a' }}>
            Pengaturan Lokasi & Radius Kantor (Geofence)
          </h1>
          <p style={{ margin: '2px 0 0 0', fontSize: '0.86rem', color: '#64748b' }}>
            Kalibrasi koordinat GPS, batas radius absensi (meter), dan jam masuk/pulang untuk 14 Kantor Kas
          </p>
        </div>
      </div>

      <div className="card" style={{ padding: 16 }}>
        {loading ? (
          <div style={{ color: '#64748b' }}>Memuat daftar kantor...</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: '#f1f5f9', color: '#334155' }}>
                  <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>Kantor</th>
                  <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>Latitude</th>
                  <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>Longitude</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>Radius (m)</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>Jam Masuk</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>Jam Pulang</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {locations.map((loc) => (
                  <tr key={loc.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '8px 10px', minWidth: 200 }}>
                      <div style={{ fontWeight: 700 }}>[{loc.kodeKantor}] {loc.namaKantor}</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{loc.alamat}</div>
                    </td>
                    <td style={{ padding: '8px 6px' }}>
                      <input
                        type="number"
                        step="0.000001"
                        className="inputField"
                        value={loc.latitude}
                        onChange={(e) => updateField(loc.id, 'latitude', Number(e.target.value))}
                        style={{ width: 120, padding: '5px 8px', fontSize: '0.8rem' }}
                      />
                    </td>
                    <td style={{ padding: '8px 6px' }}>
                      <input
                        type="number"
                        step="0.000001"
                        className="inputField"
                        value={loc.longitude}
                        onChange={(e) => updateField(loc.id, 'longitude', Number(e.target.value))}
                        style={{ width: 125, padding: '5px 8px', fontSize: '0.8rem' }}
                      />
                    </td>
                    <td style={{ padding: '8px 6px', textAlign: 'center' }}>
                      <input
                        type="number"
                        className="inputField"
                        value={loc.radiusMeter}
                        onChange={(e) => updateField(loc.id, 'radiusMeter', Number(e.target.value))}
                        style={{ width: 78, padding: '5px 8px', fontSize: '0.8rem', textAlign: 'center' }}
                      />
                    </td>
                    <td style={{ padding: '8px 6px', textAlign: 'center' }}>
                      <input
                        type="time"
                        className="inputField"
                        value={loc.jamMasuk}
                        onChange={(e) => updateField(loc.id, 'jamMasuk', e.target.value)}
                        style={{ width: 95, padding: '5px 6px', fontSize: '0.8rem' }}
                      />
                    </td>
                    <td style={{ padding: '8px 6px', textAlign: 'center' }}>
                      <input
                        type="time"
                        className="inputField"
                        value={loc.jamPulang}
                        onChange={(e) => updateField(loc.id, 'jamPulang', e.target.value)}
                        style={{ width: 95, padding: '5px 6px', fontSize: '0.8rem' }}
                      />
                    </td>
                    <td style={{ padding: '8px 6px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => handleUseMyGps(loc.id)}
                        title="Ambil titik GPS saya sekarang"
                        style={{ border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', borderRadius: 6, padding: '5px 8px', cursor: 'pointer', marginRight: 5, display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', fontWeight: 600 }}
                      >
                        <Crosshair size={13} /> GPS Saya
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSave(loc)}
                        disabled={savingId === loc.id}
                        style={{ border: 'none', background: '#16a34a', color: 'white', borderRadius: 6, padding: '5px 10px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', fontWeight: 600 }}
                      >
                        <Save size={13} /> {savingId === loc.id ? '...' : 'Simpan'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
