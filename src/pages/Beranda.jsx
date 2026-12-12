import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet'
import VolcanoConditionSection from '../components/VolcanoConditionSection'
import {
  CheckCircle2,
  Compass,
  Copy,
  Crosshair,
  Flame,
  HeartPulse,
  HelpCircle,
  MapPin,
  MessageCircle,
  Moon,
  Navigation,
  PhoneCall,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react'
import {
  getMapVolcanoes,
  getSigapSafety,
  recordLocationHistory,
} from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { useSigap } from '../context/useSigap'
import { LEVELS, buildWhatsAppSafeUrl } from '../lib/levels'
import { DataUnavailable, Loading } from '../components/Status'
import OnboardingGuide from '../components/OnboardingGuide'
import VolcanoMarkerLayer from '../components/VolcanoMarkerLayer'
import WindEvacuationLayer from '../components/WindEvacuationLayer'
import FamilyRadarSection from '../components/FamilyRadarSection'
import TasSiagaChecklist from '../components/TasSiagaChecklist'
import MedicalIdCard from '../components/MedicalIdCard'

function MiniMapRecenter({ center, zoom }) {
  const map = useMap()
  useEffect(() => {
    if (center && Number.isFinite(center[0]) && Number.isFinite(center[1])) {
      map.setView(center, zoom)
    }
  }, [center, zoom, map])
  return null
}

export default function Beranda() {
  const {
    effectiveCoords,
    setUserCoords,
    demoMode,
    activeScenario,
    setDemoPanelOpen,
    selectDemoScenario,
    primaryVolcano,
    effectiveVolcanoes,
    effectiveWind,
    evacuationPlan,
    evaluatedFamily,
    familyAlerts,
    recordSafeReport,
    voiceAuto,
    setVoiceAuto,
    isSpeaking,
    sirenActive,
    speakCurrentStatus,
    stopAllAudio,
    darkEmergencyMode,
    setDarkEmergencyMode,
  } = useSigap()

  const [gpsStatus, setGpsStatus] = useState('')
  const [waCopied, setWaCopied] = useState(false)
  const [showMedicalEditor, setShowMedicalEditor] = useState(false)
  const [showGuide, setShowGuide] = useState(() => !localStorage.getItem('sigap_guide_done'))
  const autoLocatedRef = useRef(false)

  const safety = useAsync(
    () => getSigapSafety(effectiveCoords.lat, effectiveCoords.lng),
    [effectiveCoords.lat, effectiveCoords.lng],
  )
  const mapVolcanoes = useAsync(getMapVolcanoes, [])

  useEffect(() => {
    if (!showGuide) {
      localStorage.setItem('sigap_guide_done', '1')
    }
  }, [showGuide])

  const closeGuide = () => {
    localStorage.setItem('sigap_guide_done', '1')
    setShowGuide(false)
  }

  const detectCurrentLocation = useCallback(
    ({ isAuto = false } = {}) => {
      if (!navigator.geolocation) {
        if (!isAuto) setGpsStatus('Browser tidak mendukung GPS.')
        return
      }
      if (!isAuto && demoMode !== 'live') {
        selectDemoScenario('live')
      }
      setGpsStatus(isAuto ? 'Mendeteksi lokasi Anda secara otomatis...' : 'Mencari lokasi GPS Anda...')

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const la = Number(pos.coords.latitude.toFixed(5))
          const ln = Number(pos.coords.longitude.toFixed(5))

          getSigapSafety(la, ln)
            .then((res) => {
              const loc = res?.location?.data
              const regionText = loc
                ? `${loc.kab_kota}, ${loc.provinsi}`
                : 'Lokasi GPS Anda saat ini'

              setUserCoords({
                lat: la,
                lng: ln,
                label: regionText,
              })
              setGpsStatus(`Lokasi terdeteksi otomatis: ${regionText}`)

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
            .catch(() => {
              setUserCoords({
                lat: la,
                lng: ln,
                label: 'Lokasi GPS Anda saat ini',
              })
              setGpsStatus('Lokasi GPS berhasil diperbarui.')
            })
        },
        () => {
          setGpsStatus(
            isAuto
              ? 'Izin lokasi otomatis belum diaktifkan di browser. Anda tetap bisa menekan "Perbarui Lokasi GPS Saya" atau memilih titik di Peta.'
              : 'Izin GPS belum aktif. Anda bisa memilih titik langsung di halaman Peta.',
          )
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        },
      )
    },
    [demoMode, selectDemoScenario, setUserCoords],
  )

  const handleCheckMyGps = () => detectCurrentLocation({ isAuto: false })

  useEffect(() => {
    if (demoMode === 'live' && !autoLocatedRef.current) {
      autoLocatedRef.current = true
      detectCurrentLocation({ isAuto: true })
    }
  }, [demoMode, detectCurrentLocation])

  const locData = safety.data?.location
  const volInfo = safety.data?.volcanoList

  const locZone = locData?.available ? locData.data : null
  const nearest =
    demoMode !== 'live' && activeScenario.volcanoOverride
      ? activeScenario.volcanoOverride
      : volInfo?.nearest || primaryVolcano

  const activeLevel = Number(nearest?.ga_status || (locZone?.volcano ? 2 : 1))
  const levelMeta = LEVELS[activeLevel] || LEVELS[1]
  const isCritical = activeLevel >= 4 || demoMode === 'kritis'
  const isYellowOrHigher = activeLevel >= 2 || Boolean(evacuationPlan?.userInAshCone)

  const displayRegion =
    demoMode !== 'live' && activeScenario.kab_kota
      ? `${activeScenario.kab_kota}, ${activeScenario.provinsi}`
      : locZone
        ? `${locZone.kab_kota}, ${locZone.provinsi}`
        : effectiveCoords.label

  let actionAdvice = levelMeta.action
  if (isCritical) {
    actionAdvice = `DARURAT ERUPSI: Jarak Anda hanya ${nearest?.distanceKm ?? evacuationPlan?.userDistFromVolcano} km dari kawah G. ${nearest?.ga_nama_gapi}. ${
      evacuationPlan?.userInAshCone
        ? 'Arah angin membawa abu pekat menuju lokasi Anda! '
        : ''
    }${
      evacuationPlan?.bestShelter
        ? `Segera evakuasi ke ${evacuationPlan.bestShelter.name} (${evacuationPlan.bestShelter.distFromUser} km arah ${evacuationPlan.bestShelter.moveDirection}) yang aman dari sebaran abu.`
        : levelMeta.action
    }`
  } else if (evacuationPlan?.userInAshCone && activeLevel >= 2) {
    actionAdvice = `WASPADA HUJAN ABU: Angin ${effectiveWind.windSpeedKmh} km/jam mengarah ke lokasi Anda dari G. ${nearest?.ga_nama_gapi} (${nearest?.distanceKm} km). Siapkan masker, kacamata, tas siaga, dan pantau rute ke ${evacuationPlan.bestShelter?.name || 'arah berlawanan angin'}.`
  } else if (locZone?.volcano) {
    actionAdvice = `Lokasi berada dalam Kawasan Rawan Bencana G. ${locZone.volcano.namobj} (KRB ${locZone.volcano.indga}). ${levelMeta.action}`
  } else if (nearest) {
    actionAdvice = `Gunung api terdekat adalah G. ${nearest.ga_nama_gapi} (${nearest.distanceKm} km, ${levelMeta.label}). ${levelMeta.action}`
  }

  const safeStatusText = isCritical
    ? 'BUTUH PANTAUAN / SEDANG EVAKUASI'
    : evacuationPlan?.userInAshCone
      ? 'AMAN NAMUN WASPADA ABU'
      : 'AMAN'

  const waSafe = buildWhatsAppSafeUrl({
    statusText: safeStatusText,
    volcanoName: nearest?.ga_nama_gapi || 'Gunung Api',
    distanceKm: nearest?.distanceKm ?? evacuationPlan?.userDistFromVolcano,
    level: activeLevel,
    lat: effectiveCoords.lat,
    lng: effectiveCoords.lng,
    shelterName: isCritical ? evacuationPlan?.bestShelter?.name : '',
    isEmergency: isCritical,
  })

  const handleLogSafeReport = (actionType) => {
    recordSafeReport({
      actionType,
      statusLabel: safeStatusText,
      volcanoName: nearest?.ga_nama_gapi || 'Gunung Api',
      level: activeLevel,
      distanceKm: nearest?.distanceKm ?? evacuationPlan?.userDistFromVolcano,
      lat: effectiveCoords.lat,
      lng: effectiveCoords.lng,
      region: displayRegion,
      message: waSafe.message,
    })
  }

  const handleCopyWaText = async () => {
    handleLogSafeReport('Salin Pesan')
    try {
      await navigator.clipboard.writeText(waSafe.message)
      setWaCopied(true)
      setTimeout(() => setWaCopied(false), 2500)
    } catch {
      // ignore
    }
  }

  const rawMapVolcanoes = mapVolcanoes.data?.volcanoes || []
  const mergedMapVolcanoes =
    demoMode !== 'live' && activeScenario.volcanoOverride
      ? effectiveVolcanoes.map((v) => ({
          code: v.ga_code,
          name: v.ga_nama_gapi,
          level: v.ga_status,
          colorCode: v.vonaColor || (v.ga_status >= 4 ? 'RED' : v.ga_status >= 3 ? 'ORANGE' : v.ga_status === 2 ? 'YELLOW' : 'GREEN'),
          lat: v.ga_lat_gapi,
          lng: v.ga_lon_gapi,
          radiusKm: v.radiusKm || (v.ga_status >= 4 ? 6.5 : 4.5),
          polygons: [],
          areaDesc: `${v.ga_kab_gapi}, ${v.ga_prov_gapi}`,
          elevation: v.ga_elev_gapi,
          description: v.description,
          source: 'Simulasi Skenario Juri',
        }))
      : rawMapVolcanoes

  const miniMapCenter = [effectiveCoords.lat, effectiveCoords.lng]
  const miniMapZoom = demoMode !== 'live' ? 11 : 9

  return (
    <div className="space-y-8">
      <OnboardingGuide open={showGuide} onClose={closeGuide} />

      {/* SECTION BARU: KONDISI GUNUNG SAAT INI (GAYA BMKG) */}
      <VolcanoConditionSection
        volcanoes={effectiveVolcanoes}
        userCoords={effectiveCoords}
        regionLabel={displayRegion}
        darkEmergencyMode={darkEmergencyMode}
      />

      {/* PILAR 1: HERO CARD "Apakah Saya Aman?" */}
      <section
        className={`rounded-3xl border p-5 shadow-sm transition-colors sm:p-8 ${
          darkEmergencyMode
            ? 'border-amber-400/50 bg-slate-950 text-white'
            : 'border-slate-200 bg-white'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-extrabold ${
                darkEmergencyMode ? 'bg-amber-400 text-slate-950' : 'bg-sky-100 text-sky-900'
              }`}
            >
              <ShieldAlert className="h-4 w-4" />
              <span>Penerjemah Status Gunung Api Real-Time</span>
            </span>

            {demoMode !== 'live' && (
              <button
                onClick={() => setDemoPanelOpen(true)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${activeScenario.badgeClass}`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Demo Aktif: {activeScenario.label}</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setDarkEmergencyMode((v) => !v)}
              title="Kontras tinggi untuk listrik padam / kondisi gelap"
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold transition ${
                darkEmergencyMode
                  ? 'border-amber-400 bg-amber-400 text-slate-950'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>{darkEmergencyMode ? 'Mode Gelap Aktif' : 'Mode Gelap / Listrik Padam'}</span>
            </button>

            <button
              onClick={() => setShowMedicalEditor((v) => !v)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-800 hover:bg-rose-100"
            >
              <HeartPulse className="h-3.5 w-3.5" />
              <span>Kartu Medis Lansia</span>
            </button>

            <button
              onClick={() => setDemoPanelOpen(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <Sparkles className="h-3.5 w-3.5 text-sky-700" />
              <span>Simulasi Skenario</span>
            </button>

            <button
              onClick={() => setShowGuide(true)}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold ${
                darkEmergencyMode ? 'text-sky-300 hover:bg-slate-800' : 'text-sky-700 hover:bg-sky-50'
              }`}
            >
              <HelpCircle className="h-4 w-4" />
              <span>Panduan</span>
            </button>
          </div>
        </div>

        <h1
          className={`mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl ${
            darkEmergencyMode ? 'text-white' : 'text-slate-900'
          }`}
        >
          Apakah Saya Aman?
        </h1>
        <p className={`mt-1.5 max-w-2xl text-base ${darkEmergencyMode ? 'text-slate-300' : 'text-slate-600'}`}>
          Ketahui jarak aman dari kawah gunung api terdekat, arah angin abu vulkanik, rute posko aman, dan kabari keluarga dalam 1 ketukan.
        </p>

        {safety.loading && demoMode === 'live' ? (
          <Loading text="Memeriksa kondisi sekitar lokasi..." />
        ) : safety.error && demoMode === 'live' ? (
          <div className="mt-5">
            <DataUnavailable error={safety.error} onRetry={safety.reload} />
          </div>
        ) : (
          <div className="mt-6 grid gap-5 lg:grid-cols-3">
            {/* FULL-COLOR HERO STATUS CARD */}
            <div className={`rounded-3xl border-2 p-5 sm:p-6 lg:col-span-2 ${levelMeta.heroSurface}`}>
              {isCritical && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-950/35 px-4 py-3 text-white ring-1 ring-white/30">
                  <div className="flex items-center gap-2.5">
                    <Flame className="h-5 w-5 shrink-0 animate-bounce text-amber-300" />
                    <span className="text-sm font-extrabold uppercase tracking-wide">
                      Status Kritis Level IV Awas — Segera Evakuasi
                    </span>
                  </div>
                  {(isSpeaking || sirenActive) && (
                    <button
                      onClick={stopAllAudio}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1 text-xs font-extrabold text-rose-800"
                    >
                      <VolumeX className="h-3.5 w-3.5" />
                      <span>Hentikan Suara/Sirine</span>
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider opacity-85">
                    Lokasi Diperiksa
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-xl font-extrabold sm:text-2xl">
                    <MapPin className="h-5 w-5 shrink-0" />
                    <span>{displayRegion}</span>
                  </p>
                  <p className="mt-0.5 font-mono text-xs opacity-85">
                    Koordinat: {effectiveCoords.lat}, {effectiveCoords.lng}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <span
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-extrabold ${levelMeta.heroPill}`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${activeLevel === 2 ? 'bg-slate-950' : 'bg-white'} ${activeLevel >= 3 ? 'animate-ping' : ''}`} />
                    <span>{levelMeta.label}</span>
                  </span>
                  {evacuationPlan?.userInAshCone && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/80 px-3 py-1 text-xs font-extrabold text-amber-300">
                      <Wind className="h-3.5 w-3.5" />
                      <span>Arah Angin Abu Menuju Anda</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className={`rounded-2xl border p-3.5 ${levelMeta.heroSubCard}`}>
                  <p className="text-[11px] font-extrabold uppercase opacity-80">Gunung Api Terdekat</p>
                  <p className="mt-1 text-lg font-extrabold leading-snug">
                    G. {nearest?.ga_nama_gapi || '-'}
                  </p>
                  <p className="text-sm font-bold opacity-90">
                    Jarak: {nearest?.distanceKm ?? evacuationPlan?.userDistFromVolcano ?? '-'} km dari kawah
                  </p>
                </div>

                <div className={`rounded-2xl border p-3.5 ${levelMeta.heroSubCard}`}>
                  <p className="text-[11px] font-extrabold uppercase opacity-80">Angin & Sebaran Abu</p>
                  <p className="mt-1 flex items-center gap-1.5 text-base font-extrabold">
                    <Wind className="h-4 w-4 shrink-0" />
                    <span>Ke {evacuationPlan?.plumeToLabel || '-'}</span>
                  </p>
                  <p className="text-xs font-bold opacity-90">
                    Kecepatan {effectiveWind.windSpeedKmh} km/jam · {effectiveWind.source}
                  </p>
                </div>

                <div className={`rounded-2xl border p-3.5 ${levelMeta.heroSubCard}`}>
                  <p className="text-[11px] font-extrabold uppercase opacity-80">Zona Lokasi & Radar</p>
                  <p className="mt-1 text-sm font-bold">
                    {locZone?.volcano
                      ? `KRB ${locZone.volcano.indga} (${locZone.volcano.namobj})`
                      : 'Di luar KRB langsung'}
                  </p>
                  <p className="mt-0.5 text-xs font-semibold opacity-90">
                    Keluarga Terpantau: {evaluatedFamily.length} titik ({familyAlerts.length} waspada)
                  </p>
                </div>
              </div>

              <div className={`mt-4 rounded-2xl p-4 sm:p-5 ${levelMeta.heroAdvice}`}>
                <div className="flex-1">
                  <p className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-700" />
                    <span>Apa yang Harus Dilakukan Sekarang:</span>
                  </p>
                  <p className="mt-1 text-sm font-medium leading-relaxed text-slate-800">{actionAdvice}</p>
                </div>

                {evacuationPlan?.bestShelter && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
                    <div className="flex items-start gap-2">
                      <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      <div>
                        <p className="font-extrabold">
                          Rekomendasi Titik Kumpul Anti-Abu: {evacuationPlan.bestShelter.name}
                        </p>
                        <p className="text-emerald-900">
                          {evacuationPlan.bestShelter.distFromUser} km ke arah {evacuationPlan.bestShelter.moveDirection} (±{evacuationPlan.bestShelter.motorMins} mnt motor) · {evacuationPlan.bestShelter.windStatusLabel}
                        </p>
                      </div>
                    </div>
                    <Link
                      to={`/peta?lat=${effectiveCoords.lat}&lng=${effectiveCoords.lng}&evac=1`}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 font-extrabold text-white hover:bg-emerald-600"
                    >
                      <span>Lihat Rute Peta →</span>
                    </Link>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-slate-200 pt-4">
                  <button
                    onClick={() => (isSpeaking ? stopAllAudio() : speakCurrentStatus())}
                    className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-extrabold shadow-xs transition sm:flex-none ${
                      isSpeaking
                        ? 'bg-slate-900 text-amber-300'
                        : 'bg-sky-700 text-white hover:bg-sky-600'
                    }`}
                  >
                    {isSpeaking ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                    <span>{isSpeaking ? 'Hentikan Panduan Suara' : 'Dengarkan Panduan Suara'}</span>
                  </button>

                  <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={voiceAuto}
                      onChange={(e) => setVoiceAuto(e.target.checked)}
                    />
                    <span>Suara Otomatis (Lansia)</span>
                  </label>

                  {isCritical && (
                    <>
                      <a
                        href="tel:115"
                        className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-rose-700 px-4 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-rose-600"
                      >
                        <PhoneCall className="h-4 w-4" />
                        <span>Panggil SAR (115)</span>
                      </a>
                      <a
                        href="tel:112"
                        className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border-2 border-rose-700 bg-white px-3.5 py-2 text-sm font-extrabold text-rose-800 hover:bg-rose-50"
                      >
                        <PhoneCall className="h-4 w-4" />
                        <span>Darurat 112</span>
                      </a>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT ACTION CARD: GPS + 1-Tap WhatsApp Lapor Aman */}
            <div
              className={`flex flex-col justify-between gap-4 rounded-3xl border p-5 ${
                darkEmergencyMode
                  ? 'border-slate-700 bg-slate-900 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-900'
              }`}
            >
              <div>
                <h2 className="text-lg font-extrabold">Tindakan Cepat</h2>
                <p className={`mt-1 text-sm ${darkEmergencyMode ? 'text-slate-300' : 'text-slate-600'}`}>
                  Lokasi GPS terdeteksi otomatis, atau perbarui manual dan kirim kabar kondisi aman ke keluarga lewat WhatsApp.
                </p>
                {gpsStatus && (
                  <p className="mt-2 rounded-xl bg-sky-100 px-3 py-1.5 text-xs font-bold text-sky-900">
                    {gpsStatus}
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                <a
                  href={waSafe.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => handleLogSafeReport('WhatsApp')}
                  className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-base font-extrabold text-white shadow-md transition hover:bg-emerald-500"
                >
                  <MessageCircle className="h-5 w-5 shrink-0" />
                  <span>{isCritical ? 'Lapor Aman / Evakuasi WA' : 'Lapor Aman via WhatsApp'}</span>
                </a>

                <button
                  onClick={handleCopyWaText}
                  className={`inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    darkEmergencyMode
                      ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{waCopied ? 'Tersalin & Tercatat di Riwayat!' : 'Salin Pesan + Link Maps'}</span>
                </button>

                <button
                  onClick={handleCheckMyGps}
                  className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-sky-700 px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-sky-600"
                >
                  <Crosshair className="h-5 w-5" />
                  <span>Perbarui Lokasi GPS Saya</span>
                </button>

                <Link
                  to={`/peta?lat=${effectiveCoords.lat}&lng=${effectiveCoords.lng}&evac=1`}
                  className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold ${
                    darkEmergencyMode
                      ? 'border-slate-700 bg-slate-800 text-white hover:bg-slate-700'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <Compass className="h-4 w-4" />
                  <span>Buka Peta & Rute Angin Abu</span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {isYellowOrHigher && (
          <p className={`mt-3 text-xs font-semibold ${darkEmergencyMode ? 'text-amber-300' : 'text-slate-500'}`}>
            Tips Aksesibilitas: Tekan “Dengarkan Panduan Suara” atau aktifkan “Suara Otomatis” agar lansia & warga saat listrik padam tetap menerima panduan suara jelas.
          </p>
        )}
      </section>

      {/* KARTU IDENTITAS MEDIS DARURAT LANSIA */}
      <MedicalIdCard
        key={`${activeLevel}-${showMedicalEditor ? 'edit' : 'view'}`}
        activeLevel={activeLevel}
        forceShowEditor={showMedicalEditor}
        onCloseEditor={() => setShowMedicalEditor(false)}
      />

      {/* PILAR 2: PETA RINGKAS ARAH ANGIN & EVAKUASI */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Peta Ringkas Arah Angin & Evakuasi</h2>
            <p className="text-sm text-slate-600">
              Kerucut sebaran abu ({evacuationPlan?.plumeToLabel || '-'}), rute ke posko aman berlawanan angin, serta lokasi Radar Keluarga.
            </p>
          </div>
          <Link
            to={`/peta?lat=${effectiveCoords.lat}&lng=${effectiveCoords.lng}&evac=1`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
          >
            <MapPin className="h-4 w-4" />
            <span>Buka Peta Evakuasi Lengkap</span>
          </Link>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200">
          <MapContainer center={miniMapCenter} zoom={miniMapZoom} className="h-[360px] w-full sm:h-[420px]">
            <TileLayer attribution="© OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <MiniMapRecenter center={miniMapCenter} zoom={miniMapZoom} />

            <VolcanoMarkerLayer volcanoes={mergedMapVolcanoes} />

            <WindEvacuationLayer
              evacuationPlan={evacuationPlan}
              userPoint={[effectiveCoords.lat, effectiveCoords.lng]}
              familyMembers={evaluatedFamily}
              showWind={true}
              showShelters={true}
              showFamily={true}
            />

            <CircleMarker
              center={[effectiveCoords.lat, effectiveCoords.lng]}
              radius={9}
              pathOptions={{ color: '#0f172a', fillColor: '#1d4ed8', fillOpacity: 0.95 }}
            >
              <Popup>
                Posisi Anda ({effectiveCoords.lat}, {effectiveCoords.lng})
              </Popup>
            </CircleMarker>
          </MapContainer>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm border border-amber-800 bg-amber-400/50" />
            <span>Kerucut Sebaran Abu</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-emerald-600" />
            <span>Posko Aman (Lawan Angin)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-rose-600" />
            <span>Titik Pantau Keluarga</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-blue-700" />
            <span>Posisi Anda</span>
          </span>
        </div>
      </section>

      {/* PILAR 3: RADAR PANTAU KELUARGA */}
      <FamilyRadarSection />

      {/* PILAR 4: CHECKLIST TAS SIAGA OFFLINE INTERAKTIF */}
      <TasSiagaChecklist />
    </div>
  )
}