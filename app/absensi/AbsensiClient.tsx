'use client';

import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  MapPin,
  Camera,
  ShieldCheck,
  ShieldAlert,
  Clock,
  RefreshCw,
  CheckCircle2,
  LogIn,
  LogOut,
  Navigation,
  Briefcase,
  Lock,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { hitungJarakMeter, type GpsSample } from '@/lib/absensi';

type LokasiKantor = {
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

type AbsensiLogItem = {
  id: number;
  tanggal: string;
  tipe: string;
  waktuServer: string;
  statusKehadiran: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  jarakMeter: number;
  namaLokasi: string | null;
  antiFakeStatus: string;
  antiFakeScore: number;
  antiFakeNotes: string | null;
  catatan: string | null;
};

type Props = {
  currentUser: {
    id: number;
    nama: string;
    role: string;
    kantor?: string | null;
    subKantor?: string | null;
  };
};

export default function AbsensiClient({ currentUser }: Props) {
  const isReadOnly = currentUser.role.toUpperCase() === 'SPI';

  const [nowClock, setNowClock] = useState<Date>(new Date());
  const [locations, setLocations] = useState<LokasiKantor[]>([]);
  const [todayLogs, setTodayLogs] = useState<AbsensiLogItem[]>([]);
  const [recentLogs, setRecentLogs] = useState<AbsensiLogItem[]>([]);
  const [todayStr, setTodayStr] = useState<string>('');
  const [loadingData, setLoadingData] = useState(true);

  // GPS Multi-sample Anti-Fake state
  const [gpsStatus, setGpsStatus] = useState<'IDLE' | 'SCANNING' | 'READY' | 'ERROR'>('IDLE');
  const [gpsError, setGpsError] = useState<string>('');
  const [gpsSamples, setGpsSamples] = useState<GpsSample[]>([]);
  const watchIdRef = useRef<number | null>(null);

  // Live Camera state (Anti-Gallery Spoofing)
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [selfieDataUrl, setSelfieDataUrl] = useState<string>('');

  // Form options
  const [modeDinasLuar, setModeDinasLuar] = useState(false);
  const [catatan, setCatatan] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNowClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const loadTodayData = async () => {
    setLoadingData(true);
    try {
      const res = await fetch('/api/absensi?mode=today', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat data absensi.');
      setTodayStr(data.today || '');
      setTodayLogs(data.todayLogs || []);
      setRecentLogs(data.recentLogs || []);
      setLocations(data.locations || []);
    } catch (err: any) {
      toast.error(err.message || 'Gagal memuat data absensi.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadTodayData();
    startGpsVerification();
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startGpsVerification = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setGpsStatus('ERROR');
      setGpsError('Perangkat/browser tidak mendukung GPS Geolocation.');
      return;
    }

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    setGpsStatus('SCANNING');
    setGpsError('');
    setGpsSamples([]);

    const collected: GpsSample[] = [];
    const wid = navigator.geolocation.watchPosition(
      (pos) => {
        const sample: GpsSample = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          altitude: pos.coords.altitude,
          speed: pos.coords.speed,
          timestamp: pos.timestamp || Date.now(),
        };
        collected.push(sample);
        if (collected.length > 5) collected.shift();
        setGpsSamples([...collected]);
        if (collected.length >= 2 || pos.coords.accuracy <= 60) {
          setGpsStatus('READY');
        }
      },
      (err) => {
        setGpsStatus('ERROR');
        if (err.code === 1) {
          setGpsError('Izin akses lokasi ditolak. Aktifkan izin lokasi (GPS Akurasi Tinggi) pada browser.');
        } else if (err.code === 2) {
          setGpsError('Sinyal GPS tidak tersedia. Pastikan GPS perangkat menyala.');
        } else {
          setGpsError('Waktu pencarian sinyal GPS habis. Coba muat ulang posisi.');
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 15000,
      }
    );

    watchIdRef.current = wid;
  };

  const latestGps = gpsSamples.length > 0 ? gpsSamples[gpsSamples.length - 1] : null;

  const nearestOffice = useMemo(() => {
    if (!latestGps || locations.length === 0) return null;
    let best: { loc: LokasiKantor; jarak: number } | null = null;
    for (const loc of locations) {
      const jarak = hitungJarakMeter(latestGps.latitude, latestGps.longitude, loc.latitude, loc.longitude);
      if (!best || jarak < best.jarak) {
        best = { loc, jarak };
      }
    }
    return best;
  }, [latestGps, locations]);

  const isWithinRadius = nearestOffice ? nearestOffice.jarak <= nearestOffice.loc.radiusMeter : false;

  const clientAntiFakeWarning = useMemo(() => {
    if (!latestGps) return null;
    if (latestGps.accuracy <= 0 || latestGps.accuracy < 0.5) {
      return 'Indikasi Fake GPS terdeteksi (akurasi 0m / tidak wajar). Matikan Mock Location!';
    }
    if (latestGps.accuracy > 250) {
      return `Akurasi GPS masih rendah (${Math.round(latestGps.accuracy)}m). Pindah ke area terbuka untuk akurasi optimal.`;
    }
    return null;
  }, [latestGps]);

  const startCamera = async () => {
    setCameraError('');
    setSelfieDataUrl('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);
    } catch {
      setCameraError('Gagal mengakses kamera. Pastikan izin kamera aktif di browser Anda.');
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const captureSelfie = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    const w = 640;
    const h = 480;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, w, h);

    // Burn live anti-fake watermark directly onto photo
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(0, h - 72, w, 72);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`${currentUser.nama} (${currentUser.role})`, 14, h - 48);
    ctx.font = '13px monospace';
    const timeLabel = nowClock.toLocaleString('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'medium',
    });
    ctx.fillText(`Waktu: ${timeLabel} WIB`, 14, h - 28);
    if (latestGps) {
      ctx.fillText(
        `GPS: ${latestGps.latitude.toFixed(6)}, ${latestGps.longitude.toFixed(6)} (±${Math.round(latestGps.accuracy)}m) | Jarak: ${nearestOffice?.jarak ?? '-'}m`,
        14,
        h - 10
      );
    }

    const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    setSelfieDataUrl(dataUrl);
    stopCamera();
    toast.success('Foto selfie live berhasil diambil!');
  };

  const masukLog = todayLogs.find((l) => l.tipe === 'MASUK');
  const pulangLog = todayLogs.find((l) => l.tipe === 'PULANG');

  const handleSubmitAbsen = async (tipe: 'MASUK' | 'PULANG') => {
    if (isReadOnly) {
      toast.error('Role SPI hanya dapat melihat laporan (Read-Only).');
      return;
    }
    if (!latestGps || gpsSamples.length === 0) {
      toast.error('Lokasi GPS belum terkunci. Silakan tunggu atau muat ulang GPS.');
      return;
    }
    if (!selfieDataUrl) {
      toast.error('Ambil foto selfie langsung dari kamera terlebih dahulu.');
      return;
    }
    if (!isWithinRadius && !modeDinasLuar) {
      toast.error('Anda berada di luar radius kantor. Aktifkan mode Dinas Luar jika sedang bertugas di lapangan.');
      return;
    }
    if (modeDinasLuar && catatan.trim().length < 5) {
      toast.error('Isi keterangan lokasi/tujuan Dinas Luar minimal 5 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/absensi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipe,
          samples: gpsSamples,
          clientTimestamp: Date.now(),
          fotoSelfie: selfieDataUrl,
          modeDinasLuar,
          catatan,
          lokasiKantorId: nearestOffice?.loc.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gagal menyimpan absensi.');

      toast.success(
        `Absen ${tipe === 'MASUK' ? 'Masuk' : 'Pulang'} berhasil tercatat! (Skor Anti-Fake: ${json.antiFake?.score ?? 100}%)`
      );
      setSelfieDataUrl('');
      setCatatan('');
      setModeDinasLuar(false);
      loadTodayData();
    } catch (err: any) {
      toast.error(err.message || 'Gagal mencatat absensi.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatWibTime = (iso: string) =>
    new Date(iso).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'Asia/Jakarta',
    });

  return (
    <div className="container" style={{ maxWidth: '1240px', paddingBottom: '60px' }}>
      {/* Hero Header with Live Clock */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #2563eb 100%)',
          color: 'white',
          borderRadius: 18,
          padding: '24px 28px',
          marginBottom: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
          boxShadow: '0 10px 30px rgba(37, 99, 235, 0.22)',
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.14)', padding: '4px 12px', borderRadius: 99, fontSize: '0.78rem', fontWeight: 600, marginBottom: 8 }}>
            <ShieldCheck size={14} />
            Absensi GPS Akurasi Tinggi & Anti-Fake Location
          </div>
          <h1 style={{ margin: 0, fontSize: '1.65rem', fontWeight: 800 }}>
            Halo, {currentUser.nama}
          </h1>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.88rem', color: '#bfdbfe' }}>
            {currentUser.role} {todayStr ? `• ${todayStr}` : ''}
          </p>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '0.04em', fontVariantNumeric: 'tabular-nums', lineHeight: 1.1 }}>
            {nowClock.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Jakarta' })}
            <span style={{ fontSize: '0.9rem', fontWeight: 600, marginLeft: 6, opacity: 0.85 }}>WIB</span>
          </div>
          <div style={{ fontSize: '0.84rem', color: '#dbeafe', marginTop: 4 }}>
            {nowClock.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })}
          </div>
        </div>
      </div>

      {isReadOnly && (
        <div
          style={{
            marginBottom: 16,
            padding: '10px 14px',
            background: '#fef3c7',
            border: '1px solid #fde68a',
            color: '#92400e',
            borderRadius: 10,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: '0.86rem',
            fontWeight: 600,
          }}
        >
          <Lock size={16} />
          Mode Lihat Saja (SPI): Anda dapat memantau seluruh laporan absensi & cuti di menu Rekap dan Cuti.
        </div>
      )}

      {/* Today Status Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div className="card" style={{ padding: 16, borderLeft: `4px solid ${masukLog ? '#16a34a' : '#94a3b8'}` }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Absen Masuk Hari Ini</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: masukLog ? '#15803d' : '#94a3b8', marginTop: 4 }}>
            {masukLog ? `${formatWibTime(masukLog.waktuServer)} WIB` : 'Belum Absen'}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: 4 }}>
            {masukLog ? `${masukLog.statusKehadiran} • ${masukLog.namaLokasi || '-'}` : 'Batas jam masuk: 07:30 WIB'}
          </div>
        </div>

        <div className="card" style={{ padding: 16, borderLeft: `4px solid ${pulangLog ? '#2563eb' : '#94a3b8'}` }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Absen Pulang Hari Ini</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: pulangLog ? '#1d4ed8' : '#94a3b8', marginTop: 4 }}>
            {pulangLog ? `${formatWibTime(pulangLog.waktuServer)} WIB` : 'Belum Absen'}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: 4 }}>
            {pulangLog ? `${pulangLog.statusKehadiran} • ${pulangLog.namaLokasi || '-'}` : 'Jam pulang standar: 16:00 WIB'}
          </div>
        </div>

        <div className="card" style={{ padding: 16, borderLeft: `4px solid ${isWithinRadius ? '#16a34a' : '#f59e0b'}` }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Jarak ke Kantor Terdekat</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: isWithinRadius ? '#15803d' : '#b45309', marginTop: 4 }}>
            {nearestOffice ? `${nearestOffice.jarak.toLocaleString('id-ID')} meter` : 'Mendeteksi...'}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: 4 }}>
            {nearestOffice
              ? `${nearestOffice.loc.namaKantor} (Radius: ${nearestOffice.loc.radiusMeter}m)`
              : 'Menunggu sinyal satelit GPS'}
          </div>
        </div>
      </div>

      {/* Main 2-Column Interactive Attendance Panel */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 18, marginBottom: 24 }}>
        {/* Left: Live GPS & Anti-Fake Radar + Map */}
        <div className="card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: '#0f172a' }}>
              <Navigation size={18} color="#2563eb" />
              1. Verifikasi Lokasi GPS (Anti-Fake)
            </div>
            <button
              type="button"
              onClick={startGpsVerification}
              className="button secondary"
              style={{ padding: '5px 10px', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <RefreshCw size={13} />
              Perbarui GPS
            </button>
          </div>

          {gpsError ? (
            <div style={{ padding: 14, borderRadius: 10, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '0.84rem', marginBottom: 12 }}>
              <strong>GPS Gagal:</strong> {gpsError}
            </div>
          ) : (
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: clientAntiFakeWarning ? '#fffbeb' : '#f0fdf4',
                border: `1px solid ${clientAntiFakeWarning ? '#fde68a' : '#bbf7d0'}`,
                marginBottom: 12,
                fontSize: '0.82rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: clientAntiFakeWarning ? '#92400e' : '#15803d', marginBottom: 6 }}>
                {clientAntiFakeWarning ? <ShieldAlert size={16} /> : <ShieldCheck size={16} />}
                {gpsStatus === 'SCANNING'
                  ? `Mengkalibrasi sinyal GPS (${gpsSamples.length} sampel)...`
                  : clientAntiFakeWarning || 'Sinyal GPS Terverifikasi Asli (Anti-Fake Aktif)'}
              </div>
              {latestGps && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, color: '#334155', fontFamily: 'monospace', fontSize: '0.78rem' }}>
                  <div>Lat: {latestGps.latitude.toFixed(6)}</div>
                  <div>Lng: {latestGps.longitude.toFixed(6)}</div>
                  <div>Akurasi: ±{Math.round(latestGps.accuracy)} m</div>
                  <div>Sampel: {gpsSamples.length}x baca</div>
                </div>
              )}
            </div>
          )}

          {/* Embedded OpenStreetMap Live Pin */}
          {latestGps ? (
            <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid #cbd5e1', height: 220, marginBottom: 12 }}>
              <iframe
                title="Peta Lokasi Absensi"
                width="100%"
                height="220"
                style={{ border: 0 }}
                loading="lazy"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${latestGps.longitude - 0.004}%2C${latestGps.latitude - 0.003}%2C${latestGps.longitude + 0.004}%2C${latestGps.latitude + 0.003}&layer=mapnik&marker=${latestGps.latitude}%2C${latestGps.longitude}`}
              />
            </div>
          ) : (
            <div style={{ height: 220, borderRadius: 10, background: '#f8fafc', border: '1px dashed #cbd5e1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#64748b', marginBottom: 12 }}>
              <MapPin size={28} />
              <span style={{ fontSize: '0.84rem', marginTop: 8 }}>Menunggu koordinat GPS presisi tinggi...</span>
            </div>
          )}

          {/* Dinas Luar Toggle */}
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 10,
              background: modeDinasLuar ? '#eff6ff' : '#f8fafc',
              border: `1px solid ${modeDinasLuar ? '#93c5fd' : '#e2e8f0'}`,
              cursor: 'pointer',
              fontSize: '0.84rem',
              fontWeight: 600,
              color: '#1e293b',
            }}
          >
            <input
              type="checkbox"
              checked={modeDinasLuar}
              onChange={(e) => setModeDinasLuar(e.target.checked)}
              style={{ width: 16, height: 16 }}
            />
            <Briefcase size={16} color="#2563eb" />
            Mode Dinas Luar / Kunjungan Lapangan (di luar radius kantor)
          </label>

          <div style={{ marginTop: 10 }}>
            <input
              type="text"
              className="inputField"
              placeholder={
                modeDinasLuar
                  ? 'Wajib isi tujuan/lokasi Dinas Luar (contoh: Kunjungan Nasabah Pasar Ngemplak)...'
                  : 'Catatan opsional (contoh: Shift pagi / tugas khusus)...'
              }
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
            />
          </div>
        </div>

        {/* Right: Live Camera Selfie (Anti-Gallery) & Action Buttons */}
        <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: '#0f172a' }}>
                <Camera size={18} color="#2563eb" />
                2. Selfie Kamera Langsung (Watermark GPS)
              </div>
              {selfieDataUrl && (
                <button
                  type="button"
                  onClick={startCamera}
                  className="button secondary"
                  style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                >
                  Ambil Ulang
                </button>
              )}
            </div>

            {cameraError && (
              <div style={{ padding: 10, borderRadius: 8, background: '#fef2f2', color: '#b91c1c', fontSize: '0.82rem', marginBottom: 10 }}>
                {cameraError}
              </div>
            )}

            <div
              style={{
                borderRadius: 12,
                overflow: 'hidden',
                border: '1px solid #cbd5e1',
                background: '#0f172a',
                height: 270,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                marginBottom: 14,
              }}
            >
              {selfieDataUrl ? (
                <img
                  src={selfieDataUrl}
                  alt="Selfie Absensi"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : cameraActive ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <button
                    type="button"
                    onClick={captureSelfie}
                    style={{
                      position: 'absolute',
                      bottom: 14,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      background: '#2563eb',
                      color: 'white',
                      border: '2px solid white',
                      borderRadius: 99,
                      padding: '8px 20px',
                      fontWeight: 700,
                      fontSize: '0.86rem',
                      cursor: 'pointer',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
                    }}
                  >
                    Ambil Foto Selfie
                  </button>
                </>
              ) : (
                <div style={{ textAlign: 'center', color: '#cbd5e1', padding: 20 }}>
                  <Camera size={36} style={{ marginBottom: 8, opacity: 0.8 }} />
                  <div style={{ fontSize: '0.85rem', marginBottom: 12 }}>
                    Foto wajib diambil langsung dari kamera (tidak dapat unggah dari galeri).
                  </div>
                  <button
                    type="button"
                    onClick={startCamera}
                    disabled={isReadOnly}
                    className="button"
                    style={{ background: '#2563eb', padding: '8px 18px', fontSize: '0.85rem' }}
                  >
                    Buka Kamera Live
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Check-in / Check-out Buttons */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <button
              type="button"
              disabled={isReadOnly || submitting || Boolean(masukLog)}
              onClick={() => handleSubmitAbsen('MASUK')}
              className="button"
              style={{
                background: masukLog ? '#cbd5e1' : '#16a34a',
                color: masukLog ? '#475569' : 'white',
                padding: '13px 16px',
                fontSize: '0.95rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <LogIn size={18} />
              {masukLog ? 'Sudah Masuk ✓' : submitting ? 'Memproses...' : 'Absen Masuk'}
            </button>

            <button
              type="button"
              disabled={isReadOnly || submitting || !masukLog || Boolean(pulangLog)}
              onClick={() => handleSubmitAbsen('PULANG')}
              className="button"
              style={{
                background: pulangLog || !masukLog ? '#cbd5e1' : '#2563eb',
                color: pulangLog || !masukLog ? '#475569' : 'white',
                padding: '13px 16px',
                fontSize: '0.95rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <LogOut size={18} />
              {pulangLog ? 'Sudah Pulang ✓' : submitting ? 'Memproses...' : 'Absen Pulang'}
            </button>
          </div>
        </div>
      </div>

      {/* Recent Personal Attendance History */}
      <div className="card" style={{ padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>
          <Clock size={18} color="#2563eb" />
          Riwayat Absensi Terakhir Anda
        </div>
        {loadingData ? (
          <div style={{ color: '#64748b', fontSize: '0.86rem' }}>Memuat riwayat absensi...</div>
        ) : recentLogs.length === 0 ? (
          <div style={{ color: '#64748b', fontSize: '0.86rem' }}>Belum ada riwayat absensi tercatat.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.83rem' }}>
              <thead>
                <tr style={{ background: '#f1f5f9', color: '#334155' }}>
                  <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>Tanggal</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>Tipe</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>Waktu Server (WIB)</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>Status</th>
                  <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid #cbd5e1' }}>Lokasi & Jarak</th>
                  <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid #cbd5e1' }}>Verifikasi GPS</th>
                </tr>
              </thead>
              <tbody>
                {recentLogs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '8px 10px', fontWeight: 600 }}>{log.tanggal}</td>
                    <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 99,
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          background: log.tipe === 'MASUK' ? '#dcfce7' : '#dbeafe',
                          color: log.tipe === 'MASUK' ? '#15803d' : '#1d4ed8',
                        }}
                      >
                        {log.tipe}
                      </span>
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'center', fontFamily: 'monospace', fontWeight: 600 }}>
                      {formatWibTime(log.waktuServer)}
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: 99,
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          background:
                            log.statusKehadiran === 'HADIR'
                              ? '#dcfce7'
                              : log.statusKehadiran === 'TERLAMBAT'
                              ? '#fef3c7'
                              : '#e0e7ff',
                          color:
                            log.statusKehadiran === 'HADIR'
                              ? '#15803d'
                              : log.statusKehadiran === 'TERLAMBAT'
                              ? '#92400e'
                              : '#3730a3',
                        }}
                      >
                        {log.statusKehadiran}
                      </span>
                    </td>
                    <td style={{ padding: '8px 10px', color: '#475569' }}>
                      {log.namaLokasi || '-'} ({Math.round(log.jarakMeter)}m, ±{Math.round(log.accuracy)}m)
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '2px 8px',
                          borderRadius: 99,
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          background:
                            log.antiFakeStatus === 'VERIFIED'
                              ? '#dcfce7'
                              : log.antiFakeStatus === 'WARNING'
                              ? '#fef3c7'
                              : '#fee2e2',
                          color:
                            log.antiFakeStatus === 'VERIFIED'
                              ? '#15803d'
                              : log.antiFakeStatus === 'WARNING'
                              ? '#92400e'
                              : '#b91c1c',
                        }}
                      >
                        <CheckCircle2 size={12} />
                        {log.antiFakeStatus} ({log.antiFakeScore}%)
                      </span>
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
