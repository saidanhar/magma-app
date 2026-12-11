import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet'
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Compass,
  Crosshair,
  HelpCircle,
  MapPin,
  Mountain,
  MountainSnow,
  ShieldAlert,
  Waves,
} from 'lucide-react'
import {
  getBmkgEarthquakes,
  getDashboardStatistics,
  getDashboardVolcanoes,
  getMapVolcanoes,
  getSigapSafety,
  recordLocationHistory,
} from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { LEVELS, formatDateTime } from '../lib/levels'
import LevelBadge from '../components/LevelBadge'
import { DataUnavailable, Loading } from '../components/Status'
import OnboardingGuide from '../components/OnboardingGuide'
import VolcanoMarkerLayer from '../components/VolcanoMarkerLayer'

const DEFAULT_COORDS = { lat: -7.542, lng: 110.446, label: 'Contoh: Lereng Merapi, Magelang' }

function parseBmkgCoords(coordStr) {
  if (!coordStr) return null
  const [la, ln] = String(coordStr).split(',').map(Number)
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null
  return [la, ln]
}

export default function Beranda() {
  const [coords, setCoords] = useState(DEFAULT_COORDS)
  const [gpsStatus, setGpsStatus] = useState('')
  const [showGuide, setShowGuide] = useState(() => !localStorage.getItem('sigap_guide_done'))

  const safety = useAsync(() => getSigapSafety(coords.lat, coords.lng), [coords.lat, coords.lng])
  const dashVol = useAsync(getDashboardVolcanoes, [])
  const stats = useAsync(() => getDashboardStatistics(7), [])
  const mapVolcanoes = useAsync(getMapVolcanoes, [])
  const bmkg = useAsync(getBmkgEarthquakes, [])

  useEffect(() => {
    if (!showGuide) {
      localStorage.setItem('sigap_guide_done', '1')
    }
  }, [showGuide])

  const closeGuide = () => {
    localStorage.setItem('sigap_guide_done', '1')
    setShowGuide(false)
  }

  const handleCheckMyGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Browser tidak mendukung GPS.')
      return
    }
    setGpsStatus('Mencari lokasi Anda...')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const la = Number(pos.coords.latitude.toFixed(5))
        const ln = Number(pos.coords.longitude.toFixed(5))
        setGpsStatus('Lokasi GPS berhasil diperbarui.')
        setCoords({
          lat: la,
          lng: ln,
          label: 'Lokasi GPS Anda saat ini',
        })
        getSigapSafety(la, ln)
          .then((res) => {
            const loc = res?.location?.data
            if (loc) {
              recordLocationHistory({
                lat: la,
                lng: ln,
                kab_kota: loc.kab_kota,
                provinsi: loc.provinsi,
                volcanoName: loc.volcano?.namobj || null,
                krb: loc.volcano?.indga || null,
                groundMovement: loc.ground_movement?.unsur || null,
                earthquake: loc.earthquake?.kelas || null,
                tsunami: Boolean(loc.tsunami),
              }).catch(() => {})
            }
          })
          .catch(() => {})
      },
      () => {
        setGpsStatus('Izin lokasi belum aktif. Anda bisa memilih titik di halaman Peta.')
      },
    )
  }

  const locData = safety.data?.location
  const volInfo = safety.data?.volcanoList
  const nearest = volInfo?.nearest
  const bmkgData = safety.data?.bmkg || bmkg.data
  const latestBmkg = bmkgData?.latest
  const bmkgPoint = parseBmkgCoords(latestBmkg?.Coordinates)

  // Determine overall safety guidance from real API data
  const locZone = locData?.available ? locData.data : null
  const activeLevel = nearest?.ga_status || (locZone?.volcano ? 2 : 1)
  const levelMeta = LEVELS[activeLevel] || LEVELS[1]

  let actionAdvice = 'Pantau informasi resmi PVMBG dan BMKG secara berkala.'
  if (locZone?.volcano) {
    actionAdvice = `Lokasi berada dalam Kawasan Rawan Bencana Gunung Api ${locZone.volcano.namobj} (KRB ${locZone.volcano.indga}). ${levelMeta.action}`
  } else if (nearest) {
    actionAdvice = `Gunung api terdekat adalah G. ${nearest.ga_nama_gapi} (${nearest.distanceKm} km, ${LEVELS[nearest.ga_status]?.label}). ${levelMeta.action}`
  } else if (locZone) {
    actionAdvice = 'Lokasi Anda di luar zona rawan letusan langsung gunung api. Tetap waspada terhadap gempa dan cuaca ekstrem.'
  }

  const levelCounts = dashVol.data?.latest || []

  return (
    <div className="space-y-8">
      <OnboardingGuide open={showGuide} onClose={closeGuide} />

      {/* 1. BAGIAN UTAMA BERJUDUL BESAR: "Apakah saya aman?" */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-sky-100 px-3.5 py-1 text-xs font-bold text-sky-900">
            <ShieldAlert className="h-4 w-4" />
            <span>Pemeriksaan Keselamatan Geologi</span>
          </span>
          <button
            onClick={() => setShowGuide(true)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold text-sky-700 hover:bg-sky-50"
          >
            <HelpCircle className="h-4 w-4" />
            <span>Panduan 3 Langkah</span>
          </button>
        </div>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Apakah Saya Aman?
        </h1>
        <p className="mt-2 max-w-2xl text-base text-slate-600">
          Ketahui kondisi gunung api terdekat, zona bahaya di sekitar Anda, dan langkah aman yang harus dilakukan.
        </p>

        {safety.loading ? (
          <Loading text="Memeriksa kondisi sekitar lokasi..." />
        ) : safety.error ? (
          <div className="mt-5">
            <DataUnavailable error={safety.error} onRetry={safety.reload} />
          </div>
        ) : (
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {/* Status Card */}
            <div className={`rounded-2xl border-2 p-5 lg:col-span-2 ${levelMeta.bg}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider opacity-75">Lokasi Diperiksa</p>
                  <p className="mt-1 flex items-center gap-2 text-lg font-extrabold">
                    <MapPin className="h-5 w-5 shrink-0" />
                    <span>
                      {locZone
                        ? `${locZone.kab_kota}, ${locZone.provinsi}`
                        : locData?.available === false
                          ? 'Data lokasi tidak tersedia'
                          : coords.label}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs opacity-75">
                    Koordinat: {coords.lat}, {coords.lng}
                  </p>
                </div>

                {volInfo?.available && nearest ? (
                  <LevelBadge level={nearest.ga_status} />
                ) : (
                  <span className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-700">
                    Level gunung: Data tidak tersedia
                  </span>
                )}
              </div>

              <div className="mt-4 grid gap-3 border-t border-black/10 pt-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold uppercase opacity-75">Gunung Api Terdekat</p>
                  {volInfo?.available && nearest ? (
                    <p className="mt-1 text-base font-bold">
                      G. {nearest.ga_nama_gapi} ({nearest.distanceKm} km)
                    </p>
                  ) : (
                    <div className="mt-1 text-sm">
                      <p className="font-bold">Data tidak tersedia</p>
                      <p className="text-xs opacity-75">
                        Waktu data terakhir: {formatDateTime(volInfo?.lastUpdatedAt)}
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <p className="text-xs font-bold uppercase opacity-75">Zona Lokasi Anda</p>
                  {locData?.available && locZone ? (
                    <ul className="mt-1 space-y-0.5 text-sm font-semibold">
                      <li>Gunung Api: {locZone.volcano ? `${locZone.volcano.namobj} (KRB ${locZone.volcano.indga})` : 'Di luar zona KRB'}</li>
                      <li>Gerakan Tanah: {locZone.ground_movement?.unsur || 'Di luar zona'}</li>
                      <li>Gempa: {locZone.earthquake?.kelas || 'Di luar zona'}</li>
                      <li>Tsunami: {locZone.tsunami ? 'Dalam zona rawan' : 'Di luar zona'}</li>
                    </ul>
                  ) : (
                    <div className="mt-1 text-sm">
                      <p className="font-bold">Data tidak tersedia</p>
                      <p className="text-xs opacity-75">
                        Waktu data terakhir: {formatDateTime(locData?.lastUpdatedAt)}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-white/80 p-4 text-slate-900">
                <p className="flex items-center gap-2 text-sm font-extrabold">
                  <CheckCircle2 className="h-4 w-4 text-sky-700" />
                  <span>Apa yang Harus Dilakukan:</span>
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-800">{actionAdvice}</p>
              </div>
            </div>

            {/* Primary CTA Card */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Cek Posisi Anda</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Gunakan GPS HP Anda atau buka peta untuk mengetuk titik rumah, sekolah, atau kantor Anda.
                </p>
                {gpsStatus && <p className="mt-2 text-xs font-semibold text-sky-800">{gpsStatus}</p>}
              </div>

              <div className="space-y-2.5">
                <button
                  onClick={handleCheckMyGps}
                  className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-sky-700 px-5 py-3 text-base font-extrabold text-white shadow-sm hover:bg-sky-600"
                >
                  <Crosshair className="h-5 w-5" />
                  <span>Cek Lokasi Saya Sekarang</span>
                </button>
                <Link
                  to={`/peta?lat=${coords.lat}&lng=${coords.lng}`}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-100"
                >
                  <Compass className="h-4 w-4" />
                  <span>Pilih Titik di Peta</span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 2. KARTU RINGKASAN ANGKA */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Ringkasan Kondisi Terkini</h2>

        {/* Volcano Status Level 4 -> 1 */}
        {dashVol.loading ? (
          <Loading text="Memuat ringkasan gunung api..." />
        ) : dashVol.error ? (
          <DataUnavailable
            title="Ringkasan Status Gunung Api: Data tidak tersedia"
            error={dashVol.error}
            onRetry={dashVol.reload}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[4, 3, 2, 1].map((lvl) => {
              const g = levelCounts.find((x) => x.level === lvl)
              const meta = LEVELS[lvl]
              return (
                <Link
                  key={lvl}
                  to={`/gunung?level=${lvl}`}
                  className={`rounded-2xl border p-4 transition hover:shadow-sm ${meta.bg}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase">{meta.short}</span>
                    <span className={`h-3 w-3 rounded-full ${meta.dot}`} />
                  </div>
                  <p className="mt-2 text-3xl font-extrabold tabular-nums">{g?.jumlah ?? 0}</p>
                  <p className="mt-0.5 text-sm font-bold">{meta.label}</p>
                </Link>
              )
            })}
          </div>
        )}

        {/* BMKG Earthquake + MAGMA Statistics */}
        <div className="grid gap-4 lg:grid-cols-2">
          {/* BMKG Gempa & Potensi Tsunami */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Waves className="h-5 w-5 text-sky-700" />
                <span>Gempa Terbaru &amp; Status Tsunami</span>
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                Sumber: BMKG
              </span>
            </div>

            {bmkg.loading ? (
              <Loading text="Memuat data terbuka BMKG..." />
            ) : !bmkgData?.available || !latestBmkg ? (
              <div className="mt-3">
                <DataUnavailable
                  title="Data gempa BMKG tidak tersedia"
                  lastUpdatedAt={bmkgData?.lastUpdatedAt}
                  onRetry={bmkg.reload}
                />
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-2xl font-extrabold text-slate-900">M {latestBmkg.Magnitude}</p>
                  <p className="text-sm font-semibold text-slate-600">
                    {latestBmkg.Tanggal}, {latestBmkg.Jam}
                  </p>
                </div>
                <p className="text-base font-bold text-slate-800">{latestBmkg.Wilayah}</p>
                <div className="rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-sm text-sky-950">
                  <p className="font-extrabold">Keterangan Potensi (BMKG):</p>
                  <p className="mt-0.5 font-medium">{latestBmkg.Potensi || 'Tidak ada keterangan potensi'}</p>
                </div>
                <p className="text-xs text-slate-500">
                  Kedalaman: {latestBmkg.Kedalaman} · Dirasakan: {latestBmkg.Dirasakan || '-'} · Diperbarui:{' '}
                  {formatDateTime(bmkgData.fetchedAt)}
                </p>
              </div>
            )}
          </div>

          {/* Statistik Pelaporan PVMBG */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Activity className="h-5 w-5 text-orange-600" />
                <span>Laporan Aktivitas 7 Hari Terakhir</span>
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                Sumber: PVMBG
              </span>
            </div>

            {stats.loading ? (
              <Loading text="Memuat statistik pelaporan..." />
            ) : stats.error ? (
              <div className="mt-3">
                <DataUnavailable
                  title="Statistik Pelaporan: Data tidak tersedia"
                  error={stats.error}
                  onRetry={stats.reload}
                />
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-3xl font-extrabold text-slate-900 tabular-nums">{stats.data?.var ?? 0}</p>
                  <p className="mt-1 text-xs font-bold text-slate-600">Laporan Aktivitas (VAR)</p>
                </div>
                <div className="rounded-2xl bg-orange-50 p-4">
                  <p className="text-3xl font-extrabold text-orange-900 tabular-nums">{stats.data?.ven ?? 0}</p>
                  <p className="mt-1 text-xs font-bold text-orange-800">Kejadian Letusan (VEN)</p>
                </div>
                <div className="rounded-2xl bg-rose-50 p-4">
                  <p className="text-3xl font-extrabold text-rose-900 tabular-nums">{stats.data?.vona ?? 0}</p>
                  <p className="mt-1 text-xs font-bold text-rose-800">Notice Penerbangan (VONA)</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. PETA SEBARAN RINGKAS */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Peta Sebaran Geologi</h2>
            <p className="text-sm text-slate-600">Sebaran lokasi pantauan, gempa terbaru BMKG, dan gunung api aktif.</p>
          </div>
          <Link
            to="/peta"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
          >
            <MapPin className="h-4 w-4" />
            <span>Buka Peta Lengkap</span>
          </Link>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200">
          <MapContainer center={[-2.5, 118]} zoom={5} className="h-[340px] w-full sm:h-[400px]">
            <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

            <VolcanoMarkerLayer volcanoes={mapVolcanoes.data?.volcanoes || []} />

            {bmkgPoint && (
              <CircleMarker
                center={bmkgPoint}
                radius={10}
                pathOptions={{ color: '#0284c7', fillColor: '#38bdf8', fillOpacity: 0.65 }}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-bold">Gempa BMKG M {latestBmkg.Magnitude}</p>
                    <p>{latestBmkg.Wilayah}</p>
                    <p>{latestBmkg.Potensi}</p>
                  </div>
                </Popup>
              </CircleMarker>
            )}

            <CircleMarker
              center={[coords.lat, coords.lng]}
              radius={8}
              pathOptions={{ color: '#0f172a', fillColor: '#1d4ed8', fillOpacity: 0.9 }}
            >
              <Popup>Lokasi diperiksa ({coords.lat}, {coords.lng})</Popup>
            </CircleMarker>
          </MapContainer>
        </div>
      </section>

      {/* 4. KARTU KATEGORI */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Jelajahi Informasi Bencana</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              to: '/gunung',
              icon: Mountain,
              title: 'Gunung Api',
              desc: 'Status 1–4, laporan harian (VAR), letusan (VEN), VONA, CCTV, dan seismik.',
              accent: 'bg-orange-50 text-orange-700',
            },
            {
              to: '/gempa',
              icon: Activity,
              title: 'Gempa & Tsunami',
              desc: 'Kajian gempa PVMBG serta data gempa dan potensi tsunami dari BMKG.',
              accent: 'bg-sky-50 text-sky-700',
            },
            {
              to: '/gerakan-tanah',
              icon: MountainSnow,
              title: 'Gerakan Tanah',
              desc: 'Laporan tanggapan tanah longsor lengkap dengan filter provinsi dan kota.',
              accent: 'bg-amber-50 text-amber-700',
            },
            {
              to: '/belajar',
              icon: BookOpen,
              title: 'Belajar untuk Anak',
              desc: 'Cerita bergambar, arti warna level 1–4, dan kuis kesiapsiagaan bencana.',
              accent: 'bg-emerald-50 text-emerald-700',
            },
          ].map((card) => {
            const Icon = card.icon
            return (
              <Link
                key={card.to}
                to={card.to}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-sky-400 hover:shadow-md"
              >
                <div>
                  <div className={`inline-flex rounded-2xl p-3 ${card.accent}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold text-slate-900">{card.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{card.desc}</p>
                </div>
                <span className="mt-4 text-sm font-bold text-sky-700">Buka halaman →</span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* 5. PANDUAN 3 LANGKAH (RINGKAS) */}
      <section className="rounded-3xl border border-slate-200 bg-slate-900 p-6 text-white sm:p-8">
        <h2 className="text-xl font-extrabold sm:text-2xl">Panduan 3 Langkah Menggunakan SIGAP</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {[
            {
              no: '1',
              title: 'Cek Lokasi Anda',
              text: 'Tekan tombol GPS atau ketuk titik di Peta untuk melihat kondisi zona rawan di sekitar Anda.',
            },
            {
              no: '2',
              title: 'Pahami Level & Radius',
              text: 'Kenali warna Hijau, Kuning, Oranye, Merah dan ikuti radius bahaya resmi tiap gunung api.',
            },
            {
              no: '3',
              title: 'Nyalakan Notifikasi',
              text: 'Aktifkan notifikasi agar langsung tahu bila ada perubahan level, letusan, atau gempa baru.',
            },
          ].map((item) => (
            <div key={item.no} className="rounded-2xl border border-slate-800 bg-slate-800/60 p-5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-sky-600 text-sm font-extrabold">
                {item.no}
              </span>
              <h3 className="mt-3 text-base font-extrabold">{item.title}</h3>
              <p className="mt-1 text-sm text-slate-300">{item.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
