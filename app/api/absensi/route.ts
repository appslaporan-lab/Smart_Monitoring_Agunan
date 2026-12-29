import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/session';
import {
  ABSENSI_SUPERVISOR_ROLES,
  evaluasiAntiFakeGps,
  getWibDateParts,
  hitungJarakMeter,
  type GpsSample,
} from '@/lib/absensi';
import { ensureSeededLokasi } from './lokasi/route';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('mode') || 'today'; // 'today' | 'rekap'
  const bulan = searchParams.get('bulan') || getWibDateParts().tanggal.slice(0, 7); // YYYY-MM
  const filterUserId = searchParams.get('userId');
  const isSupervisor = ABSENSI_SUPERVISOR_ROLES.includes(user.role.toUpperCase());

  try {
    const locations = await ensureSeededLokasi();
    const { tanggal: todayStr } = getWibDateParts();

    if (mode === 'today') {
      const todayLogs = await prisma.absensiLog.findMany({
        where: { userId: user.id, tanggal: todayStr },
        orderBy: { waktuServer: 'asc' },
      });

      const recentLogs = await prisma.absensiLog.findMany({
        where: { userId: user.id },
        orderBy: { waktuServer: 'desc' },
        take: 14,
      });

      return NextResponse.json({
        today: todayStr,
        serverTimeMs: Date.now(),
        todayLogs,
        recentLogs,
        locations,
      });
    }

    // Rekap bulanan
    const whereClause: any = {
      tanggal: { startsWith: bulan },
    };

    if (!isSupervisor) {
      whereClause.userId = user.id;
    } else if (filterUserId && filterUserId !== 'ALL') {
      whereClause.userId = Number(filterUserId);
    }

    const logs = await prisma.absensiLog.findMany({
      where: whereClause,
      include: {
        user: {
          select: { id: true, nama: true, role: true, kantor: true, subKantor: true },
        },
      },
      orderBy: [{ tanggal: 'desc' }, { waktuServer: 'desc' }],
    });

    return NextResponse.json({ logs, bulan, isSupervisor });
  } catch (error: any) {
    console.error('Error fetching absensi:', error);
    return NextResponse.json({ error: error.message || 'Gagal memuat data absensi.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role.toUpperCase() === 'SPI') {
    return NextResponse.json({ error: 'Role SPI berada dalam mode Read-Only.' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const {
      tipe, // 'MASUK' | 'PULANG'
      samples,
      clientTimestamp,
      fotoSelfie,
      modeDinasLuar,
      catatan,
      lokasiKantorId,
    }: {
      tipe: 'MASUK' | 'PULANG';
      samples: GpsSample[];
      clientTimestamp: number;
      fotoSelfie: string;
      modeDinasLuar?: boolean;
      catatan?: string;
      lokasiKantorId?: number;
    } = body;

    if (tipe !== 'MASUK' && tipe !== 'PULANG') {
      return NextResponse.json({ error: 'Tipe absensi tidak valid (MASUK / PULANG).' }, { status: 400 });
    }

    if (!fotoSelfie || !fotoSelfie.startsWith('data:image/')) {
      return NextResponse.json(
        { error: 'Foto selfie langsung dari kamera wajib dilampirkan untuk verifikasi kehadiran.' },
        { status: 400 }
      );
    }

    const now = new Date();
    const serverMs = now.getTime();
    const wib = getWibDateParts(now);

    // Cek apakah sudah absen tipe yang sama hari ini
    const existingSame = await prisma.absensiLog.findUnique({
      where: {
        userId_tanggal_tipe: {
          userId: user.id,
          tanggal: wib.tanggal,
          tipe,
        },
      },
    });

    if (existingSame) {
      return NextResponse.json(
        { error: `Anda sudah melakukan Absen ${tipe === 'MASUK' ? 'Masuk' : 'Pulang'} hari ini.` },
        { status: 409 }
      );
    }

    // Jika absen pulang, pastikan sudah absen masuk dulu
    const prevLogToday = await prisma.absensiLog.findFirst({
      where: { userId: user.id, tanggal: wib.tanggal },
      orderBy: { waktuServer: 'desc' },
    });

    if (tipe === 'PULANG' && !prevLogToday) {
      return NextResponse.json(
        { error: 'Anda belum melakukan Absen Masuk hari ini.' },
        { status: 400 }
      );
    }

    // 1. Evaluasi Anti-Fake GPS (server-side)
    const antiFake = evaluasiAntiFakeGps({
      samples: Array.isArray(samples) ? samples : [],
      clientTimestamp: Number(clientTimestamp) || serverMs,
      serverTimestamp: serverMs,
      prevLog: prevLogToday
        ? {
            latitude: prevLogToday.latitude,
            longitude: prevLogToday.longitude,
            waktuServer: prevLogToday.waktuServer,
          }
        : null,
    });

    if (antiFake.blocked) {
      return NextResponse.json(
        {
          error: antiFake.blockReason || 'Absensi ditolak oleh sistem Anti-Fake GPS.',
          antiFake,
        },
        { status: 403 }
      );
    }

    const latestSample = samples[samples.length - 1];

    // 2. Hitung jarak ke kantor terdekat / kantor yang dipilih
    const locations = await ensureSeededLokasi();
    let targetLokasi = lokasiKantorId
      ? locations.find((l) => l.id === Number(lokasiKantorId))
      : null;

    let nearestDist = Infinity;
    if (!targetLokasi && locations.length > 0) {
      for (const loc of locations) {
        const d = hitungJarakMeter(
          latestSample.latitude,
          latestSample.longitude,
          loc.latitude,
          loc.longitude
        );
        if (d < nearestDist) {
          nearestDist = d;
          targetLokasi = loc;
        }
      }
    } else if (targetLokasi) {
      nearestDist = hitungJarakMeter(
        latestSample.latitude,
        latestSample.longitude,
        targetLokasi.latitude,
        targetLokasi.longitude
      );
    }

    const radiusAllowed = targetLokasi?.radiusMeter || 150;
    const isWithinRadius = nearestDist <= radiusAllowed;

    if (!isWithinRadius && !modeDinasLuar) {
      return NextResponse.json(
        {
          error: `Posisi Anda berada ${nearestDist} meter dari ${targetLokasi?.namaKantor || 'kantor'} (batas radius ${radiusAllowed} meter). Silakan mendekat ke area kantor atau aktifkan mode "Dinas Luar / Kunjungan Lapangan" dengan keterangan wajib.`,
          jarakMeter: nearestDist,
          radiusAllowed,
        },
        { status: 400 }
      );
    }

    if (modeDinasLuar && (!catatan || catatan.trim().length < 5)) {
      return NextResponse.json(
        { error: 'Mode Dinas Luar wajib mencantumkan keterangan tujuan/lokasi tugas (minimal 5 karakter).' },
        { status: 400 }
      );
    }

    // 3. Tentukan status kehadiran (HADIR / TERLAMBAT / DINAS_LUAR)
    const jamMasukLimit = targetLokasi?.jamMasuk || '07:30';
    let statusKehadiran = 'HADIR';
    if (modeDinasLuar && !isWithinRadius) {
      statusKehadiran = 'DINAS_LUAR';
    } else if (tipe === 'MASUK' && wib.jamMenit > jamMasukLimit) {
      statusKehadiran = 'TERLAMBAT';
    }

    const forwarded = request.headers.get('x-forwarded-for');
    const ipAddress = forwarded ? forwarded.split(',')[0].trim() : request.headers.get('x-real-ip') || 'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';

    const saved = await prisma.absensiLog.create({
      data: {
        userId: user.id,
        tanggal: wib.tanggal,
        tipe,
        waktuServer: now,
        statusKehadiran,
        latitude: latestSample.latitude,
        longitude: latestSample.longitude,
        accuracy: latestSample.accuracy,
        jarakMeter: Number.isFinite(nearestDist) ? nearestDist : 0,
        lokasiKantorId: targetLokasi?.id || null,
        namaLokasi: modeDinasLuar && !isWithinRadius
          ? `Dinas Luar (${nearestDist}m dari ${targetLokasi?.namaKantor || 'Kantor'})`
          : targetLokasi?.namaKantor || 'Kantor',
        fotoSelfie,
        catatan: catatan?.trim() || null,
        antiFakeStatus: antiFake.status,
        antiFakeScore: antiFake.score,
        antiFakeNotes: antiFake.flags.length > 0 ? antiFake.flags.join(' | ') : 'GPS Terverifikasi Asli',
        ipAddress,
        userAgent: userAgent.slice(0, 240),
      },
    });

    return NextResponse.json({
      success: true,
      log: saved,
      antiFake,
    });
  } catch (error: any) {
    console.error('Error saving absensi:', error);
    return NextResponse.json({ error: error.message || 'Gagal menyimpan absensi.' }, { status: 500 });
  }
}
