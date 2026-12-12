import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet'
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Crosshair,
  Eye,
  FileCheck2,
  HelpCircle,
  History,
  Map as MapIcon,
  MapPin,
  Mountain,
  MountainSnow,
  Satellite,
  ShieldAlert,
  Sparkles,
  Waves,
} from 'lucide-react'
import {
  getBmkgEarthquakes,
  getDashboardRektek,
  getDashboardStatistics,
  getDashboardVolcanoes,
  getHighlights,
  getMapVolcanoes,
  getSigapSafety,
  getVolcanoStatusDate,
  recordLocationHistory,
} from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { useSigap } from '../context/useSigap'
import { LEVELS, formatDateTime } from '../lib/levels'
import LevelBadge from '../components/LevelBadge'
import { DataUnavailable, Loading } from '../components/Status'
import OnboardingGuide from '../components/OnboardingGuide'
import VolcanoMarkerLayer from '../components/VolcanoMarkerLayer'

function parseBmkgCoords(coordStr) {
  if (!coordStr) return null
  const [la, ln] = String(coordStr).split(',').map(Number)
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null
  return [la, ln]
}

export default function Beranda() {
  const { effectiveCoords, gpsState, requestGpsRefresh, demoMode } = useSigap()
  const coords = effectiveCoords
  const [statPeriod, setStatPeriod] = useState(7)
  const [mapStyle, setMapStyle] = useState('satellite')
  const [selectedLevel, setSelectedLevel] = useState(null)
  const [showGuide, setShowGuide] = useState(() => !localStorage.getItem('sigap_guide_done'))
  const lastRecordedCoordRef = useRef('')

  const safety = useAsync(() => getSigapSafety(coords.lat, coords.lng), [coords.lat, coords.lng])
  const statusDate = useAsync(getVolcanoStatusDate, [])
  const dashVol = useAsync(getDashboardVolcanoes, [])
  const stats = useAsync(() => getDashboardStatistics(statPeriod), [statPeriod])
  const highlights = useAsync(getHighlights, [])
  const rektek = useAsync(getDashboardRektek, [])
  const mapVolcanoes = useAsync(getMapVolcanoes, [])
  const bmkg = useAsync(getBmkgEarthquakes, [])

  useEffect(() => {
    if (!showGuide) {
      localStorage.setItem('sigap_guide_done', '1')
    }
  }, [showGuide])

  useEffect(() => {
    const loc = safety.data?.location?.data
    if (!loc || demoMode !== 'live' || gpsState.status !== 'active') return
    const key = `${coords.lat.toFixed(3)},${coords.lng.toFixed(3)}`
    if (lastRecordedCoordRef.current === key) return
    lastRecordedCoordRef.current = key
    recordLocationHistory({
      lat: coords.lat,
      lng: coords.lng,
      kab_kota: loc.kab_kota,
      provinsi: loc.provinsi,
      volcanoName: loc.volcano?.namobj || null,
      krb: loc.volcano?.indga || null,
      groundMovement: loc.ground_movement?.unsur || null,
      earthquake: loc.earthquake?.kelas || null,
      tsunami: Boolean(loc.tsunami),
    }).catch(() => {})
  }, [coords.lat, coords.lng, demoMode, gpsState.status, safety.data])

  const closeGuide = () => {
    localStorage.setItem('sigap_guide_done', '1')
    setShowGuide(false)
  }

  const locData = safety.data?.location
  const volInfo = safety.data?.volcanoList
  const nearest = volInfo?.nearest
  const bmkgData = safety.data?.bmkg || bmkg.data
  const latestBmkg = bmkgData?.latest
  const bmkgPoint = parseBmkgCoords(latestBmkg?.Coordinates)

  const locZone = locData?.available ? locData.data : null
  const activeLevel = nearest?.ga_status || (locZone?.volcano ? 2 : 1)
  const levelMeta = LEVELS[activeLevel] || LEVELS[1]
  const statusPanelTone = {
    1: 'border-emerald-200/80 bg-gradient-to-br from-emerald-100/75 to-white/55 text-emerald-950',
    2: 'border-amber-200/80 bg-gradient-to-br from-amber-100/80 to-white/55 text-amber-950',
    3: 'border-orange-200/80 bg-gradient-to-br from-orange-100/80 to-white/55 text-orange-950',
    4: 'border-rose-200/80 bg-gradient-to-br from-rose-100/80 to-white/55 text-rose-950',
  }
  const statusCardStyles = {
    4: {
      icon: ShieldAlert,
      surface: 'border-rose-200/80 bg-gradient-to-br from-rose-100/80 via-white/75 to-rose-50/60 text-rose-950',
      iconSurface: 'bg-rose-500/10 text-rose-800 ring-rose-200/80',
    },
    3: {
      icon: Activity,
      surface: 'border-orange-200/80 bg-gradient-to-br from-orange-100/80 via-white/75 to-orange-50/60 text-orange-950',
      iconSurface: 'bg-orange-500/10 text-orange-800 ring-orange-200/80',
    },
    2: {
      icon: Eye,
      surface: 'border-amber-200/80 bg-gradient-to-br from-amber-100/80 via-white/75 to-amber-50/60 text-amber-950',
      iconSurface: 'bg-amber-500/10 text-amber-800 ring-amber-200/80',
    },
    1: {
      icon: CheckCircle2,
      surface: 'border-emerald-200/80 bg-gradient-to-br from-emerald-100/80 via-white/75 to-emerald-50/60 text-emerald-950',
      iconSurface: 'bg-emerald-500/10 text-emerald-800 ring-emerald-200/80',
    },
  }
  const distanceKm = Number(nearest?.distanceKm)
  const distanceProgress = Number.isFinite(distanceKm)
    ? Math.min(100, Math.max(8, distanceKm))
    : 0

  let actionAdvice = 'Pantau informasi resmi PVMBG dan BMKG secara berkala.'
  if (locZone?.volcano) {
    actionAdvice = `Lokasi berada dalam Kawasan Rawan Bencana Gunung Api ${locZone.volcano.namobj} (KRB ${locZone.volcano.indga}). ${levelMeta.action}`
  } else if (nearest) {
    actionAdvice = `Gunung api terdekat adalah G. ${nearest.ga_nama_gapi} (${nearest.distanceKm} km, ${LEVELS[nearest.ga_status]?.label}). ${levelMeta.action}`
  } else if (locZone) {
    actionAdvice = 'Lokasi Anda di luar zona rawan letusan langsung gunung api. Tetap waspada terhadap gempa dan cuaca ekstrem.'
  }
  const actionPoints = actionAdvice
    .split(/(?<=[.!?])(?<!G\.)\s+/)
    .map((point) => point.trim())
    .filter(Boolean)

  const levelCounts = statusDate.data?.latest || dashVol.data?.latest || []
  const selectedLevelGroup = selectedLevel ? levelCounts.find((g) => g.level === selectedLevel) : null

  return (
    <div className="bubble-stagger space-y-8">
      <OnboardingGuide open={showGuide} onClose={closeGuide} />

      {/* 1. HERO: "Apakah Saya Aman?" (Liquid Glass) */}
      <section className="glass-card glass-card-hover rounded-3xl p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-extrabold text-sky-900">
            <span className="relative flex h-2.5 w-2.5 items-center justify-center">
              <span className="animate-radar absolute inline-flex h-full w-full rounded-full bg-sky-500 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-600" />
            </span>
            <ShieldAlert className="h-3.5 w-3.5 text-sky-600" />
            <span>Pemeriksaan Keselamatan Geologi</span>
          </span>
          <div className="flex items-center gap-2">
            <Link
              to="/riwayat"
              className="group inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-sky-200/80 bg-gradient-to-b from-white to-sky-50/80 px-3.5 py-1 text-xs font-extrabold text-slate-700 shadow-xs transition-all duration-200 hover:border-sky-300 hover:shadow-md active:scale-95"
            >
              <History className="h-3.5 w-3.5 text-sky-700 transition-transform duration-300 group-hover:-rotate-12" />
              <span>Riwayat</span>
            </Link>
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="group inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-sky-200/80 bg-gradient-to-b from-white to-sky-50/80 px-3.5 py-1 text-xs font-extrabold text-sky-800 shadow-xs transition-all duration-200 hover:border-sky-300 hover:shadow-md active:scale-95"
            >
              <HelpCircle className="h-3.5 w-3.5 text-sky-600 transition-transform duration-200 group-hover:scale-110" />
              <span>Panduan 3 Langkah</span>
            </button>
          </div>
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
          <div className="mt-6 grid items-start gap-5 lg:grid-cols-3">
            <div className={`overflow-hidden rounded-3xl border-2 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-xl sm:p-5 lg:col-span-2 ${statusPanelTone[activeLevel] || statusPanelTone[1]}`}>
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
                  <p className="mt-0.5 font-mono text-xs opacity-75">
                    Koordinat: {coords.lat}, {coords.lng}
                  </p>
                </div>

                {volInfo?.available && nearest ? (
                  <LevelBadge level={nearest.ga_status} />
                ) : (
                  <span className="glass-pill rounded-full px-3 py-1 text-xs font-bold text-slate-700">
                    Level gunung: Data tidak tersedia
                  </span>
                )}
              </div>

              <div className="bubble-stagger mt-4 grid gap-3 border-t border-black/10 pt-4 sm:grid-cols-2">
                <div className="group rounded-2xl border border-white/75 bg-white/65 p-4 text-slate-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.015] hover:bg-white/80 hover:shadow-md active:scale-[0.98]">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-slate-600">
                    <span className="rounded-xl bg-emerald-100 p-2 text-emerald-800 transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-105">
                      <Mountain className="h-4 w-4" />
                    </span>
                    <span>Gunung Api Terdekat</span>
                  </div>
                  {volInfo?.available && nearest ? (
                    <>
                      <p className="mt-3 truncate text-base font-extrabold text-slate-900">
                        G. {nearest.ga_nama_gapi}
                      </p>
                      <p className="mt-0.5 text-3xl font-extrabold tracking-tight text-emerald-800 tabular-nums">
                        {nearest.distanceKm} <span className="text-base font-bold">km</span>
                      </p>
                      <div className="mt-3">
                        <div
                          role="img"
                          aria-label={`Representasi visual jarak ${nearest.distanceKm} km; bukan radius aman atau rekomendasi evakuasi`}
                          className="h-2 overflow-hidden rounded-full bg-slate-200"
                        >
                          <span
                            className="block h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-600 transition-[width] duration-700"
                            style={{ width: `${distanceProgress}%` }}
                          />
                        </div>
                        <p className="mt-1.5 text-[11px] font-semibold text-slate-600">
                          Indikator jarak visual · bukan radius evakuasi
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="mt-3 text-sm text-slate-800">
                      <p className="font-bold">Data tidak tersedia</p>
                      <p className="mt-1 text-xs text-slate-600">
                        Waktu data terakhir: {formatDateTime(volInfo?.lastUpdatedAt)}
                      </p>
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-white/75 bg-white/65 p-4 text-slate-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-slate-600">
                    Zona Lokasi Anda
                  </p>
                  {locData?.available && locZone ? (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {[
                        {
                          label: 'Gunung Api',
                          icon: Mountain,
                          value: locZone.volcano
                            ? `${locZone.volcano.namobj} (KRB ${locZone.volcano.indga})`
                            : 'Di luar zona KRB',
                          tone: locZone.volcano ? 'amber' : 'emerald',
                        },
                        {
                          label: 'Gerakan Tanah',
                          icon: MountainSnow,
                          value: locZone.ground_movement?.unsur || 'Di luar zona',
                          tone: locZone.ground_movement?.unsur ? 'amber' : 'emerald',
                        },
                        {
                          label: 'Gempa',
                          icon: Activity,
                          value: locZone.earthquake?.kelas || 'Di luar zona',
                          tone: locZone.earthquake?.kelas ? 'amber' : 'emerald',
                        },
                        {
                          label: 'Tsunami',
                          icon: Waves,
                          value: locZone.tsunami ? 'Dalam zona rawan' : 'Di luar zona',
                          tone: locZone.tsunami ? 'rose' : 'emerald',
                        },
                      ].map(({ label, icon: Icon, value, tone }) => {
                        const toneStyles = {
                          emerald: 'border-emerald-200/80 bg-emerald-50/90 text-emerald-950',
                          amber: 'border-amber-200/90 bg-amber-50/95 text-amber-950',
                          rose: 'border-rose-200/90 bg-rose-50/95 text-rose-950',
                        }
                        const iconStyles = {
                          emerald: 'bg-emerald-100 text-emerald-800',
                          amber: 'bg-amber-100 text-amber-800',
                          rose: 'bg-rose-100 text-rose-800',
                        }
                        return (
                          <div
                            key={label}
                            title={`${label}: ${value}`}
                            className={`group min-h-[100px] rounded-xl border p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition-all duration-300 hover:-translate-y-0.5 hover:scale-[1.015] hover:shadow-md active:scale-[0.98] sm:p-3 ${toneStyles[tone]}`}
                          >
                            <span className={`inline-flex rounded-lg p-1.5 transition-transform duration-300 group-hover:scale-110 ${iconStyles[tone]}`}>
                              <Icon className="h-4 w-4" />
                            </span>
                            <p className="mt-2 text-[11px] font-extrabold leading-tight">{label}</p>
                            <p className="mt-1 text-xs font-semibold leading-snug">{value}</p>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="mt-3 rounded-xl border border-slate-200/80 bg-white/75 p-3 text-sm text-slate-800">
                      <p className="font-bold">Data tidak tersedia</p>
                      <p className="mt-1 text-xs text-slate-600">
                        Waktu data terakhir: {formatDateTime(locData?.lastUpdatedAt)}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-emerald-200/80 border-l-4 border-l-emerald-600 bg-gradient-to-r from-emerald-50/95 to-white/85 p-4 text-slate-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-xl transition-all duration-300 hover:shadow-md sm:p-5">
                <p className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <span className="rounded-xl bg-emerald-100 p-2 text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <span>Apa yang Harus Dilakukan</span>
                </p>
                <ul className="mt-3 space-y-2">
                  {actionPoints.map((point, index) => (
                    <li key={`${index}-${point}`} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-800">
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="glass-surface glass-card-hover h-fit self-start flex flex-col justify-between gap-4 rounded-3xl border border-white/70 bg-white/75 p-5 shadow-sm backdrop-blur-xl">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-slate-900">Lokasi GPS Otomatis</h2>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                      gpsState.status === 'active'
                        ? 'bg-emerald-100 text-emerald-900'
                        : gpsState.status === 'detecting'
                          ? 'bg-sky-100 text-sky-900'
                          : 'bg-amber-100 text-amber-950'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        gpsState.status === 'active'
                          ? 'bg-emerald-500 animate-pulse'
                          : gpsState.status === 'detecting'
                            ? 'bg-sky-500 animate-ping'
                            : 'bg-amber-500'
                      }`}
                    />
                    <span>
                      {gpsState.status === 'active'
                        ? 'GPS Aktif Otomatis'
                        : gpsState.status === 'detecting'
                          ? 'Mendeteksi GPS...'
                          : 'Mode Lokasi Contoh'}
                    </span>
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  Lokasi GPS Anda dideteksi secara otomatis tanpa perlu menekan tombol. Anda juga dapat memilih titik rumah, sekolah, atau kantor di Peta.
                </p>
                <p
                  className={`mt-2.5 rounded-xl px-3 py-2 text-xs font-bold ${
                    gpsState.status === 'active'
                      ? 'bg-emerald-50/90 text-emerald-900'
                      : gpsState.status === 'detecting'
                        ? 'bg-sky-50/90 text-sky-900'
                        : 'bg-amber-50/90 text-amber-950'
                  }`}
                >
                  {gpsState.message}
                </p>
              </div>

              <div className="space-y-2.5">
                <Link
                  to={`/peta?lat=${coords.lat}&lng=${coords.lng}`}
                  className="cta-sheen group relative inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-sky-600 via-sky-700 to-blue-700 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-sky-700/25 ring-1 ring-inset ring-white/20 transition-all duration-200 hover:shadow-xl hover:brightness-105 active:scale-[0.98]"
                >
                  <Compass className="h-5 w-5 transition-transform duration-300 group-hover:rotate-45" />
                  <span>Buka Peta &amp; Pantau Sebaran Abu</span>
                </Link>
                {(gpsState.status === 'denied' || gpsState.status === 'error') && (
                  <button
                    type="button"
                    onClick={requestGpsRefresh}
                    className="group inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-sky-200/80 bg-gradient-to-b from-white to-sky-50/80 px-4 py-2 text-xs font-extrabold text-sky-900 shadow-xs transition-all duration-200 hover:border-sky-300 hover:shadow-md active:scale-[0.98]"
                  >
                    <Crosshair className="h-4 w-4 text-sky-700" />
                    <span>Coba Deteksi Ulang GPS</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 2. KARTU RINGKASAN ANGKA */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Ringkasan Kondisi Terkini</h2>

        {statusDate.loading && dashVol.loading ? (
          <Loading text="Memuat ringkasan gunung api..." />
        ) : statusDate.error && dashVol.error ? (
          <DataUnavailable
            title="Ringkasan Status Gunung Api: Data tidak tersedia"
            error={statusDate.error || dashVol.error}
            onRetry={() => {
              statusDate.reload()
              dashVol.reload()
            }}
          />
        ) : (
          <div className="space-y-3">
            <div className="bubble-stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[4, 3, 2, 1].map((lvl) => {
                const g = levelCounts.find((x) => x.level === lvl)
                const meta = LEVELS[lvl]
                const cardStyle = statusCardStyles[lvl]
                const Icon = cardStyle.icon
                const isSelected = selectedLevel === lvl
                return (
                  <button
                    type="button"
                    key={lvl}
                    onClick={() => setSelectedLevel(isSelected ? null : lvl)}
                    aria-pressed={isSelected}
                    className={`group cursor-pointer rounded-3xl border p-4 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_8px_24px_-14px_rgba(15,23,42,0.2)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-md active:scale-[0.98] ${cardStyle.surface} ${
                      isSelected ? 'ring-2 ring-slate-900 shadow-md' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase">{meta.short}</span>
                      <span className={`inline-flex h-10 w-10 items-center justify-center rounded-full ring-1 ring-inset ${cardStyle.iconSurface}`}>
                        <Icon className="h-5 w-5 transition-transform duration-300 group-hover:scale-110" />
                      </span>
                    </div>
                    <p className="mt-3 text-4xl font-extrabold tracking-tight tabular-nums">{g?.jumlah ?? 0}</p>
                    <p className="mt-1 text-sm font-bold">{meta.label}</p>
                    <p className="mt-1.5 text-xs leading-relaxed opacity-80">{meta.meaning}</p>
                  </button>
                )
              })}
            </div>

            {selectedLevelGroup && (
              <div className="glass-card animate-tab-reveal rounded-3xl p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-slate-900">
                    Gunung Api {LEVELS[selectedLevel]?.label} ({selectedLevelGroup.jumlah})
                  </p>
                  <Link to={`/gunung?level=${selectedLevel}`} className="text-xs font-bold text-sky-700 hover:underline">
                    Buka di Gunung Api →
                  </Link>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(selectedLevelGroup.daftar_gunungapi || []).map((item, idx) => {
                    const name = typeof item === 'string' ? item : item.name
                    const date = typeof item === 'string' ? null : item.date
                    return (
                      <span key={idx} className="glass-pill rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800">
                        {name} {date ? <span className="font-normal text-slate-500">({date})</span> : ''}
                      </span>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* BMKG Earthquake + MAGMA Statistics */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="glass-card rounded-3xl p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Waves className="h-5 w-5 text-sky-700" />
                <span>Gempa Terbaru &amp; Status Tsunami</span>
              </span>
              <span className="glass-pill rounded-full px-2.5 py-1 text-xs font-bold text-slate-700">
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
                <div className="rounded-2xl border border-sky-200/80 bg-sky-50/80 p-3.5 text-sm text-sky-950">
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

          <div className="glass-card rounded-3xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Activity className="h-5 w-5 text-orange-600" />
                <span>Statistik Pelaporan PVMBG</span>
              </span>
              <select
                value={statPeriod}
                onChange={(e) => setStatPeriod(Number(e.target.value))}
                className="glass-pill rounded-xl px-3 py-1 text-xs font-bold text-slate-800"
              >
                <option value={1}>1 Hari Terakhir</option>
                <option value={7}>7 Hari Terakhir</option>
                <option value={30}>30 Hari Terakhir</option>
              </select>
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
                <div className="rounded-2xl border border-white/80 bg-white/70 p-4">
                  <p className="text-3xl font-extrabold text-slate-900 tabular-nums">{stats.data?.var ?? 0}</p>
                  <p className="mt-1 text-xs font-bold text-slate-600">Laporan Aktivitas (VAR)</p>
                </div>
                <div className="rounded-2xl border border-orange-200/70 bg-orange-50/75 p-4">
                  <p className="text-3xl font-extrabold text-orange-900 tabular-nums">{stats.data?.ven ?? 0}</p>
                  <p className="mt-1 text-xs font-bold text-orange-800">Kejadian Letusan (VEN)</p>
                </div>
                <div className="rounded-2xl border border-rose-200/70 bg-rose-50/75 p-4">
                  <p className="text-3xl font-extrabold text-rose-900 tabular-nums">{stats.data?.vona ?? 0}</p>
                  <p className="mt-1 text-xs font-bold text-rose-800">Notice Penerbangan (VONA)</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Highlights ESDM & Rekomendasi Teknis (rektek) */}
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="glass-card rounded-3xl p-5">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Sparkles className="h-4 w-4 text-amber-600" />
              <span>Sorotan Geohazard Terkini (Highlights)</span>
            </h3>
            {highlights.loading ? (
              <Loading text="Memuat sorotan..." />
            ) : highlights.error ? (
              <div className="mt-3">
                <DataUnavailable title="Sorotan Terkini: Data tidak tersedia" error={highlights.error} onRetry={highlights.reload} />
              </div>
            ) : (
              <div className="mt-3 space-y-2.5 text-sm">
                <div className="rounded-2xl border border-white/70 bg-white/65 p-3">
                  <p className="text-xs font-bold uppercase text-slate-500">Gunung Api Terkini</p>
                  <p className="font-bold text-slate-900">
                    {highlights.data?.gunung_api?.lokasi ||
                      highlights.data?.gunung_api?.judul ||
                      highlights.data?.gunung_api?.nama ||
                      'Belum ada data'}
                  </p>
                  {highlights.data?.gunung_api?.date && (
                    <p className="text-xs text-slate-500">
                      {highlights.data.gunung_api.date} {highlights.data.gunung_api.zone || ''}
                    </p>
                  )}
                </div>
                <div className="rounded-2xl border border-white/70 bg-white/65 p-3">
                  <p className="text-xs font-bold uppercase text-slate-500">Gerakan Tanah Terkini</p>
                  <p className="font-bold text-slate-900">{highlights.data?.gerakan_tanah?.lokasi || 'Belum ada data'}</p>
                  {highlights.data?.gerakan_tanah?.date && (
                    <p className="text-xs text-slate-500">
                      {highlights.data.gerakan_tanah.date} {highlights.data.gerakan_tanah.zone}
                    </p>
                  )}
                </div>
                <div className="rounded-2xl border border-white/70 bg-white/65 p-3">
                  <p className="text-xs font-bold uppercase text-slate-500">Gempa Bumi Terkini (PVMBG)</p>
                  <p className="font-bold text-slate-900">{highlights.data?.gempa_bumi?.lokasi || 'Belum ada data'}</p>
                  {highlights.data?.gempa_bumi?.date && (
                    <p className="text-xs text-slate-500">
                      {highlights.data.gempa_bumi.date} {highlights.data.gempa_bumi.zone}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="glass-card rounded-3xl p-5">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <FileCheck2 className="h-4 w-4 text-sky-700" />
              <span>Rekomendasi Teknis Terbaru (Rektek)</span>
            </h3>
            {rektek.loading ? (
              <Loading text="Memuat rekomendasi teknis..." />
            ) : rektek.error ? (
              <div className="mt-3">
                <DataUnavailable title="Rekomendasi Teknis: Data tidak tersedia" error={rektek.error} onRetry={rektek.reload} />
              </div>
            ) : (
              <div className="mt-3 space-y-2 text-xs">
                {[
                  { key: 'lapsus', label: 'Laporan Khusus' },
                  { key: 'gerakan-tanah', label: 'Gerakan Tanah' },
                  { key: 'analisis-geologi', label: 'Analisis Geologi Gempa' },
                ].map((item) => {
                  const entry = rektek.data?.[item.key]
                  return (
                    <div key={item.key} className="rounded-2xl border border-white/70 bg-white/65 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-sky-900">{item.label}</span>
                        {entry?.date && <span className="text-slate-500">{entry.date}</span>}
                      </div>
                      <p className="mt-1 line-clamp-2 font-medium text-slate-800">
                        {entry?.context || 'Belum ada data'}
                      </p>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. PETA SEBARAN RINGKAS */}
      <section className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Peta Sebaran Geologi</h2>
            <p className="text-sm text-slate-600">Sebaran lokasi pantauan, gempa terbaru BMKG, dan gunung api aktif.</p>
          </div>
          <Link
            to="/peta"
            className="cta-sheen group relative inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-slate-900/20 ring-1 ring-inset ring-white/15 transition-all duration-200 hover:shadow-xl active:scale-[0.98] sm:w-auto"
          >
            <MapPin className="h-4 w-4 text-sky-400 transition-transform duration-200 group-hover:scale-110" />
            <span>Buka Peta Lengkap</span>
            <ArrowRight className="h-4 w-4 text-sky-300 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-white/80 shadow-inner">
          <MapContainer center={[-2.5, 118]} zoom={5} className="h-[340px] w-full sm:h-[400px]">
            {mapStyle === 'satellite' ? (
              <TileLayer
                key="satellite"
                attribution="&copy; Google Maps"
                url="https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"
                subdomains={['mt0', 'mt1', 'mt2', 'mt3']}
                maxZoom={20}
              />
            ) : (
              <TileLayer
                key="standard"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                maxZoom={19}
              />
            )}

            <VolcanoMarkerLayer volcanoes={mapVolcanoes.data?.volcanoes || []} />

            {bmkgPoint && (
              <CircleMarker
                center={bmkgPoint}
                radius={10}
                pathOptions={{
                  className: 'sigap-map-contrast',
                  color: '#ffffff',
                  weight: 3,
                  fillColor: '#38bdf8',
                  fillOpacity: 0.8,
                }}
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
              pathOptions={{
                className: 'sigap-map-contrast',
                color: '#ffffff',
                weight: 4,
                fillColor: '#1d4ed8',
                fillOpacity: 0.98,
              }}
            >
              <Popup>Lokasi diperiksa ({coords.lat}, {coords.lng})</Popup>
            </CircleMarker>
          </MapContainer>
          <div
            role="tablist"
            aria-label="Jenis tampilan peta"
            className="absolute right-4 top-4 z-[1000] inline-flex items-center gap-1 rounded-xl border border-white/70 bg-white/85 p-1 shadow-md backdrop-blur-md"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mapStyle === 'satellite'}
              onClick={() => setMapStyle('satellite')}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-extrabold transition-colors ${
                mapStyle === 'satellite'
                  ? 'bg-sky-700 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              <Satellite className="h-4 w-4" />
              <span>Satelit</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mapStyle === 'standard'}
              onClick={() => setMapStyle('standard')}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-extrabold transition-colors ${
                mapStyle === 'standard'
                  ? 'bg-sky-700 text-white shadow-sm'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              <MapIcon className="h-4 w-4" />
              <span>Peta</span>
            </button>
          </div>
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
              accent: 'bg-orange-100/90 text-orange-700',
            },
            {
              to: '/gempa',
              icon: Activity,
              title: 'Gempa & Tsunami',
              desc: 'Kajian gempa PVMBG serta data gempa dan potensi tsunami dari BMKG.',
              accent: 'bg-sky-100/90 text-sky-700',
            },
            {
              to: '/gerakan-tanah',
              icon: MountainSnow,
              title: 'Gerakan Tanah',
              desc: 'Laporan tanggapan tanah longsor lengkap dengan filter provinsi dan kota.',
              accent: 'bg-amber-100/90 text-amber-700',
            },
            {
              to: '/belajar',
              icon: BookOpen,
              title: 'Belajar untuk Anak',
              desc: 'Cerita bergambar, arti warna level 1–4, dan kuis kesiapsiagaan bencana.',
              accent: 'bg-emerald-100/90 text-emerald-700',
            },
          ].map((card) => {
            const Icon = card.icon
            return (
              <Link
                key={card.to}
                to={card.to}
                className="glass-card glass-card-hover group flex flex-col justify-between rounded-3xl p-5 active:scale-[0.98]"
              >
                <div>
                  <div className={`inline-flex rounded-2xl p-3 transition-transform duration-200 group-hover:scale-110 ${card.accent}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold text-slate-900">{card.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{card.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-sky-700">
                  <span>Buka halaman</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* 5. PANDUAN 3 LANGKAH */}
      <section className="glass-card rounded-3xl border border-slate-200/80 bg-gradient-to-br from-sky-50/80 via-white/75 to-emerald-50/70 p-6 text-slate-800 sm:p-8">
        <h2 className="text-xl font-extrabold text-slate-800 sm:text-2xl">Panduan 3 Langkah Menggunakan SIGAP</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {[
            {
              no: '1',
              title: 'Lokasi Terdeteksi Otomatis',
              text: 'GPS lokasi Anda dicek otomatis saat membuka Beranda, atau ketuk titik mana saja di halaman Peta.',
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
            <div key={item.no} className="rounded-2xl border border-slate-200/80 bg-white/75 p-5 text-slate-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-sky-100 text-sm font-extrabold text-sky-900 ring-1 ring-inset ring-sky-200/80">
                {item.no}
              </span>
              <h3 className="mt-3 text-base font-extrabold">{item.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{item.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
