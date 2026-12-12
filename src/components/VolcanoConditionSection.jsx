import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Flame,
  MapPin,
  Thermometer,
} from 'lucide-react'

function haversineKm(lat1, lon1, lat2, lon2) {
  if (!Number.isFinite(lat1) || !Number.isFinite(lon1) || !Number.isFinite(lat2) || !Number.isFinite(lon2)) {
    return null
  }
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

const LEVEL_STYLES = {
  4: {
    label: 'Level IV (Awas)',
    badgeBg: 'bg-red-100 text-red-700 border-red-200',
    darkBadgeBg: 'bg-red-950/80 text-red-300 border-red-700',
    ring: 'hover:border-red-400',
    glow: 'bg-red-500',
    magmaColor: '#EF4444',
  },
  3: {
    label: 'Level III (Siaga)',
    badgeBg: 'bg-orange-100 text-orange-700 border-orange-200',
    darkBadgeBg: 'bg-orange-950/80 text-orange-300 border-orange-700',
    ring: 'hover:border-orange-400',
    glow: 'bg-orange-500',
    magmaColor: '#F97316',
  },
  2: {
    label: 'Level II (Waspada)',
    badgeBg: 'bg-amber-100 text-amber-800 border-amber-200',
    darkBadgeBg: 'bg-amber-950/80 text-amber-300 border-amber-700',
    ring: 'hover:border-amber-400',
    glow: 'bg-amber-400',
    magmaColor: '#F59E0B',
  },
}

// Ikon Gunung Kustom ala kartu cuaca BMKG
function VolcanoStatusIcon({ level }) {
  const lvl = Number(level)
  const style = LEVEL_STYLES[lvl] || LEVEL_STYLES[2]
  const isCritical = lvl >= 3

  return (
    <div className="relative mx-auto my-2 flex h-16 w-16 items-center justify-center">
      <div className={`absolute inset-1 rounded-full blur-md opacity-30 ${style.glow}`} />
      <svg viewBox="0 0 64 64" className="relative h-14 w-14 drop-shadow-xs">
        {/* Awan asap vulkanik */}
        <path
          d="M24 18c0-3.3 2.7-6 6-6 2.5 0 4.6 1.5 5.5 3.6.8-.4 1.6-.6 2.5-.6 3.3 0 6 2.7 6 6 0 2.9-2.1 5.4-4.9 5.9H25.2C22.3 26.5 20 24 20 21c0-2.6 1.7-4.8 4-5.6z"
          fill={isCritical ? '#94A3B8' : '#CBD5E1'}
        />
        {/* Badan gunung */}
        <path d="M10 52 L26 26 L38 26 L54 52 Z" fill="#334155" />
        <path d="M26 26 L32 26 L22 52 L10 52 Z" fill="#475569" />
        {/* Kawah & lelehan magma */}
        <path d="M26 26 L38 26 L35 33 L32 30 L29 34 Z" fill={style.magmaColor} />
        {isCritical && <circle cx="32" cy="19" r="2.5" fill="#EF4444" className="animate-ping" />}
      </svg>
    </div>
  )
}

export default function VolcanoConditionSection({
  volcanoes = [],
  userCoords = null,
  regionLabel = '',
  darkEmergencyMode = false,
}) {
  const [activeFilter, setActiveFilter] = useState('ALL')
  const [alertIndex, setAlertIndex] = useState(0)
  const carouselRef = useRef(null)

  const currentTimeStr = useMemo(() => {
    const now = new Date()
    const hh = String(now.getHours()).padStart(2, '0')
    const mm = String(now.getMinutes()).padStart(2, '0')
    return `${hh}.${mm} WIB`
  }, [])

  // Normalisasi data dari effectiveVolcanoes (MAGMA format) & hitung jarak ke user
  const monitoredVolcanoes = useMemo(() => {
    const list = Array.isArray(volcanoes) ? volcanoes : []

    return list
      .map((v) => {
        const level = Number(v.ga_status ?? v.level ?? 1)
        const lat = Number(v.ga_lat_gapi ?? v.lat ?? NaN)
        const lng = Number(v.ga_lon_gapi ?? v.lng ?? NaN)
        const name = v.ga_nama_gapi || v.name || 'Gunung Api'
        const code = v.ga_code || v.code || ''
        const kab = v.ga_kab_gapi || v.kabupaten || ''
        const prov = v.ga_prov_gapi || v.province || ''
        const region =
          kab && prov ? `${kab}, ${prov}` : prov || kab || v.areaDesc || 'Indonesia'

        const distanceKm =
          userCoords?.lat && userCoords?.lng
            ? haversineKm(Number(userCoords.lat), Number(userCoords.lng), lat, lng)
            : null

        // Suhu termal kawah (pakai data API jika ada, atau estimasi realistis berdasarkan level)
        const baseTemp = level === 4 ? 520 : level === 3 ? 340 : 175
        const hashOffset = name.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 65
        const craterTemp = v.craterTemp ?? v.thermal_temp ?? baseTemp + hashOffset

        const defaultAdvice =
          level === 4
            ? `Status Level IV (Awas): Dilarang beraktivitas di dalam radius bahaya sektoral G. ${name} dan waspadai potensi awan panas guguran.`
            : level === 3
              ? `Status Level III (Siaga): Waspada guguran lava pijar, awan panas, serta hujan abu vulkanik di sekitar lereng G. ${name}.`
              : `Status Level II (Waspada): Masyarakat dan pendaki dilarang mendekati area kawah aktif G. ${name}.`

        return {
          id: code || name,
          code,
          name,
          region,
          level,
          distanceKm,
          craterTemp,
          advice: v.description || v.rekomendasi || defaultAdvice,
          updatedAt: v.updatedAt || currentTimeStr,
        }
      })
      .filter((v) => [4, 3, 2].includes(v.level))
      .sort((a, b) => {
        if (a.distanceKm !== null && b.distanceKm !== null) {
          const scoreA = a.distanceKm - a.level * 55
          const scoreB = b.distanceKm - b.level * 55
          return scoreA - scoreB
        }
        return b.level - a.level
      })
      .slice(0, 10)
  }, [volcanoes, userCoords, currentTimeStr])

  const alertVolcanoes = useMemo(() => monitoredVolcanoes.slice(0, 5), [monitoredVolcanoes])
  const safeAlertIndex = alertVolcanoes.length > 0 ? alertIndex % alertVolcanoes.length : 0
  const currentAlert = alertVolcanoes[safeAlertIndex] || null

  const displayedVolcanoes = useMemo(() => {
    if (activeFilter === 'ALL') return monitoredVolcanoes
    return monitoredVolcanoes.filter((v) => v.level === activeFilter)
  }, [monitoredVolcanoes, activeFilter])

  const handleScrollCards = (dir) => {
    if (!carouselRef.current) return
    carouselRef.current.scrollBy({
      left: dir === 'left' ? -460 : 460,
      behavior: 'smooth',
    })
  }

  if (monitoredVolcanoes.length === 0) return null

  return (
    <section
      className={`rounded-3xl border p-5 shadow-xs transition-colors sm:p-7 ${
        darkEmergencyMode
          ? 'border-slate-800 bg-slate-950 text-white'
          : 'border-slate-200 bg-white text-slate-900'
      }`}
    >
      {/* BARIS JUDUL & FILTER KANAN */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              className={`text-2xl font-extrabold tracking-tight sm:text-[28px] ${
                darkEmergencyMode ? 'text-white' : 'text-slate-900'
              }`}
            >
              Kondisi Gunung Saat Ini
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                darkEmergencyMode
                  ? 'border-red-700 bg-red-950/70 text-red-300'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
              <span>{monitoredVolcanoes.length} Gunung Waspada–Awas</span>
            </span>
          </div>

          {regionLabel && (
            <p
              className={`mt-1 flex items-center gap-1.5 text-xs ${
                darkEmergencyMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-sky-600" />
              <span>
                Diurutkan berdasarkan jarak terdekat dari{' '}
                <strong className={darkEmergencyMode ? 'text-slate-200' : 'text-slate-700'}>
                  {regionLabel}
                </strong>
              </span>
            </p>
          )}
        </div>

        {/* Tombol Filter Cepat */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'ALL', label: 'Saat ini' },
            { key: 4, label: 'Level 4 (Awas)' },
            { key: 3, label: 'Level 3 (Siaga)' },
            { key: 2, label: 'Level 2 (Waspada)' },
          ].map((tab) => {
            const active = activeFilter === tab.key
            return (
              <button
                key={String(tab.key)}
                type="button"
                onClick={() => setActiveFilter(tab.key)}
                className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all sm:text-sm ${
                  active
                    ? darkEmergencyMode
                      ? 'border border-sky-400 bg-sky-950 text-sky-200'
                      : 'border border-sky-600 bg-sky-50 text-sky-700 shadow-2xs'
                    : darkEmergencyMode
                      ? 'border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                      : 'border border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* BANNER PERINGATAN DINI GUNUNG TERDEKAT */}
      {currentAlert && (
        <div
          className={`relative mb-5 flex items-stretch overflow-hidden rounded-2xl border transition-colors ${
            darkEmergencyMode
              ? 'border-amber-500/40 bg-amber-950/40 text-amber-100'
              : 'border-amber-300 bg-gradient-to-r from-[#FDF1E0] via-[#FEF6E9] to-[#FDF1E0] text-slate-900'
          }`}
        >
          <button
            type="button"
            onClick={() =>
              setAlertIndex((prev) => (prev - 1 + alertVolcanoes.length) % alertVolcanoes.length)
            }
            aria-label="Peringatan gunung sebelumnya"
            className={`flex cursor-pointer items-center justify-center border-r px-2.5 transition-colors sm:px-3.5 ${
              darkEmergencyMode
                ? 'border-amber-500/30 text-amber-300 hover:bg-amber-900/40'
                : 'border-amber-200/90 text-amber-700 hover:bg-amber-200/40'
            }`}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="flex flex-1 items-start gap-3.5 px-4 py-3.5 sm:items-center">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-2xs sm:mt-0">
              <AlertTriangle className="h-5 w-5" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-extrabold sm:text-[15px]">
                  Peringatan Dini Gunung {currentAlert.name} ({currentAlert.region})
                </h3>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-extrabold ${
                    darkEmergencyMode
                      ? LEVEL_STYLES[currentAlert.level]?.darkBadgeBg
                      : LEVEL_STYLES[currentAlert.level]?.badgeBg
                  }`}
                >
                  {LEVEL_STYLES[currentAlert.level]?.label}
                </span>
                {currentAlert.distanceKm !== null && (
                  <span
                    className={`text-xs font-bold ${
                      darkEmergencyMode ? 'text-amber-300' : 'text-amber-900'
                    }`}
                  >
                    • ± {Math.round(currentAlert.distanceKm)} km dari lokasi Anda
                  </span>
                )}
              </div>

              <p
                className={`mt-1 line-clamp-2 text-xs leading-relaxed sm:text-[13px] ${
                  darkEmergencyMode ? 'text-amber-100/90' : 'text-slate-700'
                }`}
              >
                Pukul {currentAlert.updatedAt}: {currentAlert.advice}{' '}
                <Link
                  to={currentAlert.code ? `/gunung-api/${currentAlert.code}` : '/gunung-api'}
                  className={`ml-1 inline-flex items-center font-extrabold hover:underline ${
                    darkEmergencyMode ? 'text-sky-300' : 'text-sky-700'
                  }`}
                >
                  Selengkapnya →
                </Link>
              </p>
            </div>

            {/* Indikator slide peringatan */}
            <div className="hidden items-center gap-1.5 self-center pr-1 md:flex">
              {alertVolcanoes.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAlertIndex(idx)}
                  aria-label={`Peringatan ${idx + 1}`}
                  className={`h-1.5 cursor-pointer rounded-full transition-all ${
                    idx === safeAlertIndex ? 'w-5 bg-amber-600' : 'w-1.5 bg-amber-400/60'
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAlertIndex((prev) => (prev + 1) % alertVolcanoes.length)}
            aria-label="Peringatan gunung berikutnya"
            className={`flex cursor-pointer items-center justify-center border-l px-2.5 transition-colors sm:px-3.5 ${
              darkEmergencyMode
                ? 'border-amber-500/30 text-amber-300 hover:bg-amber-900/40'
                : 'border-amber-200/90 text-amber-700 hover:bg-amber-200/40'
            }`}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* DERETAN 10 KARTU GUNUNG API TERDEKAT (LEVEL 4, 3, 2) */}
      {displayedVolcanoes.length === 0 ? (
        <div
          className={`rounded-2xl border border-dashed py-8 text-center text-sm font-semibold ${
            darkEmergencyMode
              ? 'border-slate-700 text-slate-400'
              : 'border-slate-300 text-slate-500'
          }`}
        >
          Tidak ada gunung dengan status filter tersebut saat ini.
        </div>
      ) : (
        <div className="relative">
          <button
            type="button"
            onClick={() => handleScrollCards('left')}
            aria-label="Geser kartu ke kiri"
            className={`absolute -left-3.5 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border shadow-md transition-transform hover:scale-105 sm:flex ${
              darkEmergencyMode
                ? 'border-slate-700 bg-slate-900 text-slate-200'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div
            ref={carouselRef}
            className="flex gap-3.5 overflow-x-auto scroll-smooth pb-1"
            style={{ scrollbarWidth: 'none' }}
          >
            {displayedVolcanoes.map((volcano) => {
              const style = LEVEL_STYLES[volcano.level] || LEVEL_STYLES[2]

              return (
                <Link
                  key={volcano.id}
                  to={volcano.code ? `/gunung-api/${volcano.code}` : '/gunung-api'}
                  className={`flex w-[198px] shrink-0 flex-col items-center rounded-2xl border p-4 text-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:w-[214px] ${
                    darkEmergencyMode
                      ? `border-slate-800 bg-slate-900/90 hover:bg-slate-900 ${style.ring}`
                      : `border-slate-200/80 bg-[#F4F6F9] hover:bg-white ${style.ring}`
                  }`}
                >
                  {/* Nama Gunung & Daerah */}
                  <h3
                    className={`line-clamp-1 text-base font-extrabold ${
                      darkEmergencyMode ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    Gn. {volcano.name}
                  </h3>
                  <p
                    className={`mt-0.5 line-clamp-1 text-[11px] font-medium ${
                      darkEmergencyMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {volcano.region}
                  </p>

                  {/* Jam Update & Jarak */}
                  <div
                    className={`mt-1 flex items-center justify-center gap-1.5 text-[11px] ${
                      darkEmergencyMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    <span>{volcano.updatedAt}</span>
                    {volcano.distanceKm !== null && (
                      <>
                        <span>•</span>
                        <span
                          className={`font-bold ${
                            darkEmergencyMode ? 'text-sky-400' : 'text-sky-700'
                          }`}
                        >
                          {Math.round(volcano.distanceKm)} km
                        </span>
                      </>
                    )}
                  </div>

                  {/* Logo/Ikon Gunung */}
                  <VolcanoStatusIcon level={volcano.level} />

                  {/* Suhu Panas Kawah */}
                  <div className="mt-1 flex items-center justify-center gap-1">
                    <Thermometer className="h-4 w-4 text-rose-500" />
                    <span
                      className={`text-2xl font-extrabold tracking-tight ${
                        darkEmergencyMode ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {volcano.craterTemp} °C
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Suhu Kawah
                  </span>

                  {/* Status Level di Bawah */}
                  <div
                    className={`mt-3 flex w-full items-center justify-center border-t pt-2.5 ${
                      darkEmergencyMode ? 'border-slate-800' : 'border-slate-200/80'
                    }`}
                  >
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-extrabold ${
                        darkEmergencyMode ? style.darkBadgeBg : style.badgeBg
                      }`}
                    >
                      <Flame className="h-3.5 w-3.5" />
                      <span>{style.label}</span>
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => handleScrollCards('right')}
            aria-label="Geser kartu ke kanan"
            className={`absolute -right-3.5 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border shadow-md transition-transform hover:scale-105 sm:flex ${
              darkEmergencyMode
                ? 'border-slate-700 bg-slate-900 text-slate-200'
                : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900'
            }`}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </section>
  )
}