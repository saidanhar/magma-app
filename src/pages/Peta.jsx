import { useEffect, useMemo, useState } from 'react'
import { MapContainer, TileLayer, WMSTileLayer, CircleMarker, Popup, useMap, useMapEvents } from 'react-leaflet'
import { useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  BookmarkPlus,
  Compass,
  Crosshair,
  HeartHandshake,
  Info,
  Layers,
  MapPin,
  MessageCircle,
  Mountain,
  Navigation,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react'
import {
  WMS_URL,
  addWatchLocation,
  getBmkgEarthquakes,
  getEarthquakes,
  getGroundMovements,
  getLocationHazard,
  getMapLayers,
  getMapVolcanoes,
  getWatchlist,
  recordLocationHistory,
  removeWatchLocation,
} from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { useSigap } from '../context/useSigap'
import { LEVELS, buildWhatsAppSafeUrl, formatDateTime } from '../lib/levels'
import { computeWindAwareEvacuation, distanceKm, fetchWindForPoint } from '../lib/windRouting'
import { buildVoiceMessage, speakGuidance, stopSpeech } from '../lib/voiceAlert'
import { DataUnavailable, Loading } from '../components/Status'
import VolcanoMarkerLayer from '../components/VolcanoMarkerLayer'
import WindEvacuationLayer from '../components/WindEvacuationLayer'

function MapController({ center, zoom = 10 }) {
  const map = useMap()
  useEffect(() => {
    if (center && Number.isFinite(center[0]) && Number.isFinite(center[1])) {
      map.setView(center, Math.max(map.getZoom(), zoom))
    }
  }, [center, zoom, map])
  return null
}

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng) })
  return null
}

export default function Peta() {
  const [searchParams] = useSearchParams()
  const {
    effectiveCoords,
    demoMode,
    activeScenario,
    setDemoPanelOpen,
    effectiveVolcanoes,
    effectiveWind,
    evaluatedFamily,
    addFamilyMember,
    recordSafeReport,
  } = useSigap()

  const mapVolcanoes = useAsync(getMapVolcanoes, [])
  const eqs = useAsync(() => getEarthquakes(1), [])
  const gms = useAsync(() => getGroundMovements(1), [])
  const bmkg = useAsync(getBmkgEarthquakes, [])
  const layersInfo = useAsync(getMapLayers, [])
  const watchlist = useAsync(getWatchlist, [])

  const [point, setPoint] = useState([effectiveCoords.lat, effectiveCoords.lng])
  const [flyTo, setFlyTo] = useState(
    demoMode !== 'live' ? [effectiveCoords.lat, effectiveCoords.lng] : null,
  )
  const [manualLat, setManualLat] = useState(String(effectiveCoords.lat))
  const [manualLng, setManualLng] = useState(String(effectiveCoords.lng))
  const [saveName, setSaveName] = useState('')
  const [saveMsg, setSaveMsg] = useState('')
  const [hasil, setHasil] = useState({ data: null, loading: false, error: null })
  const [pointWind, setPointWind] = useState(null)
  const [speakingEvac, setSpeakingEvac] = useState(false)

  const [showVolcanoes, setShowVolcanoes] = useState(true)
  const [showWind, setShowWind] = useState(true)
  const [showShelters, setShowShelters] = useState(true)
  const [showFamily, setShowFamily] = useState(true)
  const [showEq, setShowEq] = useState(true)
  const [showGm, setShowGm] = useState(true)
  const [showWms, setShowWms] = useState(false)
  const [wmsLayer, setWmsLayer] = useState('stakeholder_pvmbg:Jabar_Zonasi')
  const [wmsOpacity, setWmsOpacity] = useState(0.65)

  const checkLocation = ({ lat, lng }) => {
    const la = Number(Number(lat).toFixed(5))
    const ln = Number(Number(lng).toFixed(5))
    if (!Number.isFinite(la) || !Number.isFinite(ln)) return
    setPoint([la, ln])
    setFlyTo([la, ln])
    setManualLat(String(la))
    setManualLng(String(ln))
    setSaveMsg('')
    setHasil({ data: null, loading: true, error: null })

    if (demoMode === 'live') {
      fetchWindForPoint(la, ln).then((w) => setPointWind(w))
    }

    getLocationHazard(la, ln)
      .then((data) => {
        setHasil({ data, loading: false, error: null })
        if (data) {
          recordLocationHistory({
            lat: la,
            lng: ln,
            kab_kota: data.kab_kota,
            provinsi: data.provinsi,
            volcanoName: data.volcano?.namobj || null,
            krb: data.volcano?.indga || null,
            groundMovement: data.ground_movement?.unsur || null,
            earthquake: data.earthquake?.kelas || null,
            tsunami: Boolean(data.tsunami),
          }).catch(() => {})
        }
      })
      .catch((error) => setHasil({ data: null, loading: false, error }))
  }

  useEffect(() => {
    const qLat = searchParams.get('lat')
    const qLng = searchParams.get('lng')
    const la = qLat ? Number(Number(qLat).toFixed(5)) : effectiveCoords.lat
    const ln = qLng ? Number(Number(qLng).toFixed(5)) : effectiveCoords.lng

    let cancelled = false
    Promise.resolve()
      .then(() => {
        if (cancelled) return null
        setPoint([la, ln])
        if (qLat || demoMode !== 'live') {
          setFlyTo([la, ln])
        }
        setManualLat(String(la))
        setManualLng(String(ln))
        setHasil({ data: null, loading: true, error: null })
        if (demoMode === 'live') {
          fetchWindForPoint(la, ln).then((w) => {
            if (!cancelled) setPointWind(w)
          })
        }
        return getLocationHazard(la, ln)
      })
      .then((data) => {
        if (!cancelled && data) setHasil({ data, loading: false, error: null })
      })
      .catch((error) => {
        if (!cancelled) setHasil({ data: null, loading: false, error })
      })

    return () => {
      cancelled = true
    }
  }, [searchParams, demoMode, effectiveCoords.lat, effectiveCoords.lng])

  const handleUseGps = () => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => checkLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setHasil({ data: null, loading: false, error: new Error('Izin GPS ditolak oleh browser.') }),
    )
  }

  const handleSaveLocation = async () => {
    if (!point) return
    try {
      const label = saveName.trim() || `${hasil.data?.kab_kota || 'Titik Pantau'} (${point[0]}, ${point[1]})`
      await addWatchLocation({ name: label, lat: point[0], lng: point[1] })
      setSaveName('')
      setSaveMsg('Tersimpan di Lokasi Tersimpan.')
      watchlist.reload()
    } catch (err) {
      setHasil((prev) => ({ ...prev, error: err }))
    }
  }

  const handleSaveToFamilyRadar = () => {
    if (!point) return
    const label = saveName.trim() || `Rumah Keluarga (${hasil.data?.kab_kota || `${point[0]}, ${point[1]}`})`
    addFamilyMember({
      name: label,
      relation: 'Orang Tua',
      lat: point[0],
      lng: point[1],
    })
    setSaveName('')
    setSaveMsg('Ditambahkan ke Radar Pantau Keluarga!')
  }

  const activePoint = useMemo(
    () => point || [effectiveCoords.lat, effectiveCoords.lng],
    [point, effectiveCoords.lat, effectiveCoords.lng],
  )
  const activeWind = demoMode !== 'live' ? effectiveWind : pointWind || effectiveWind

  const nearestVolcano = useMemo(() => {
    if (demoMode !== 'live' && activeScenario.volcanoOverride) {
      return activeScenario.volcanoOverride
    }
    const ranked = effectiveVolcanoes
      .map((v) => ({
        ...v,
        distanceKm: Number(distanceKm(activePoint[0], activePoint[1], v.ga_lat_gapi, v.ga_lon_gapi).toFixed(1)),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
    return ranked[0] || null
  }, [demoMode, activeScenario, effectiveVolcanoes, activePoint])

  const mapEvacPlan = useMemo(
    () =>
      computeWindAwareEvacuation({
        userLat: activePoint[0],
        userLng: activePoint[1],
        volcano: nearestVolcano,
        windFromDeg: activeWind.windFromDeg,
        windSpeedKmh: activeWind.windSpeedKmh,
      }),
    [activePoint, nearestVolcano, activeWind],
  )

  const handleSpeakEvac = () => {
    if (speakingEvac) {
      stopSpeech()
      setSpeakingEvac(false)
      return
    }
    const text = buildVoiceMessage({
      volcanoName: nearestVolcano?.ga_nama_gapi,
      level: nearestVolcano?.ga_status || 1,
      distanceKm: mapEvacPlan?.userDistFromVolcano,
      windInAshCone: mapEvacPlan?.userInAshCone,
      plumeToLabel: mapEvacPlan?.plumeToLabel,
      bestShelter: mapEvacPlan?.bestShelter,
      familyAlertCount: 0,
    })
    speakGuidance(text, {
      onStart: () => setSpeakingEvac(true),
      onEnd: () => setSpeakingEvac(false),
    })
  }

  const waSafe = buildWhatsAppSafeUrl({
    statusText: mapEvacPlan?.userInDangerRadius
      ? 'DARURAT / MENUJU POSKO AMAN'
      : mapEvacPlan?.userInAshCone
        ? 'AMAN NAMUN WASPADA ABU'
        : 'AMAN',
    volcanoName: nearestVolcano?.ga_nama_gapi || 'Gunung Api',
    distanceKm: mapEvacPlan?.userDistFromVolcano,
    level: nearestVolcano?.ga_status || 1,
    lat: activePoint[0],
    lng: activePoint[1],
    shelterName: mapEvacPlan?.bestShelter?.name || '',
    isEmergency: Number(nearestVolcano?.ga_status || 1) >= 4,
  })

  const mergedMapVolcanoes = useMemo(() => {
    const raw = mapVolcanoes.data?.volcanoes || []
    if (demoMode === 'live' || !activeScenario.volcanoOverride) return raw
    return effectiveVolcanoes.map((v) => ({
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
  }, [mapVolcanoes.data, demoMode, activeScenario, effectiveVolcanoes])

  const d = hasil.data
  const workspaces = layersInfo.data?.data?.workspaces || []
  const bmkgLatest = bmkg.data?.latest
  const bmkgCoords = bmkgLatest?.Coordinates?.split(',').map(Number)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Peta Jalur Evakuasi & Arah Angin Abu
          </h1>
          <p className="mt-1 text-base text-slate-600">
            Ketuk titik mana saja di peta untuk mengecek zona bahaya, kerucut sebaran abu vulkanik, dan rute posko yang melawan arah angin.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {demoMode !== 'live' && (
            <button
              onClick={() => setDemoPanelOpen(true)}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-extrabold ${activeScenario.badgeClass}`}
            >
              <Sparkles className="h-4 w-4" />
              <span>Demo: {activeScenario.short}</span>
            </button>
          )}
          <button
            onClick={handleUseGps}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-sky-700 px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-sky-600"
          >
            <Crosshair className="h-4 w-4" />
            <span>Gunakan GPS Saya</span>
          </button>
        </div>
      </div>

      {/* Map Controls */}
      <div className="glass-card grid gap-4 rounded-3xl p-4 lg:grid-cols-2">
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-slate-500">
            <Layers className="h-4 w-4 text-sky-700" />
            <span>Lapisan Peta & Evakuasi</span>
          </p>
          <div className="flex flex-wrap gap-3 text-sm font-semibold text-slate-700">
            <label className="inline-flex min-h-[36px] items-center gap-2">
              <input type="checkbox" checked={showVolcanoes} onChange={(e) => setShowVolcanoes(e.target.checked)} />
              <span>Gunung Api</span>
            </label>
            <label className="inline-flex min-h-[36px] items-center gap-2">
              <input type="checkbox" checked={showWind} onChange={(e) => setShowWind(e.target.checked)} />
              <span>Kerucut Angin Abu</span>
            </label>
            <label className="inline-flex min-h-[36px] items-center gap-2">
              <input type="checkbox" checked={showShelters} onChange={(e) => setShowShelters(e.target.checked)} />
              <span>Rute & Posko Aman</span>
            </label>
            <label className="inline-flex min-h-[36px] items-center gap-2">
              <input type="checkbox" checked={showFamily} onChange={(e) => setShowFamily(e.target.checked)} />
              <span>Radar Keluarga</span>
            </label>
            <label className="inline-flex min-h-[36px] items-center gap-2">
              <input type="checkbox" checked={showEq} onChange={(e) => setShowEq(e.target.checked)} />
              <span>Gempa</span>
            </label>
            <label className="inline-flex min-h-[36px] items-center gap-2">
              <input type="checkbox" checked={showGm} onChange={(e) => setShowGm(e.target.checked)} />
              <span>Longsor</span>
            </label>
            <label className="inline-flex min-h-[36px] items-center gap-2">
              <input type="checkbox" checked={showWms} onChange={(e) => setShowWms(e.target.checked)} />
              <span>WMS PVMBG</span>
            </label>
          </div>
          {showWms && (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <input
                value={wmsLayer}
                onChange={(e) => setWmsLayer(e.target.value)}
                placeholder="workspace:nama_layer"
                className="min-w-[200px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 font-mono"
              />
              {workspaces.length > 0 && (
                <span className="text-slate-500">Workspaces: {workspaces.join(', ')}</span>
              )}
              <input
                type="range"
                min="0.2"
                max="1"
                step="0.05"
                value={wmsOpacity}
                onChange={(e) => setWmsOpacity(Number(e.target.value))}
                className="w-24"
              />
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            checkLocation({ lat: Number(manualLat), lng: Number(manualLng) })
          }}
          className="flex flex-wrap items-end gap-2"
        >
          <div className="min-w-[110px] flex-1">
            <label className="block text-xs font-bold text-slate-600">Latitude (-11.5 .. 6.5)</label>
            <input
              value={manualLat}
              onChange={(e) => setManualLat(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 font-mono text-sm"
            />
          </div>
          <div className="min-w-[110px] flex-1">
            <label className="block text-xs font-bold text-slate-600">Longitude (94.5 .. 141.5)</label>
            <input
              value={manualLng}
              onChange={(e) => setManualLng(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 font-mono text-sm"
            />
          </div>
          <button
            type="submit"
            className="min-h-[42px] rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
          >
            Cek Titik
          </button>
        </form>
      </div>

      {/* Map + Result + Wind-Aware Evacuation Panel */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          {/* Quick Volcano Chips + Map Legend */}
          <div className="glass-card rounded-3xl p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-900">
                <Mountain className="h-4 w-4 text-orange-600" />
                <span>Gunung Api Terpantau ({mergedMapVolcanoes.length})</span>
              </span>
              <div className="flex flex-wrap items-center gap-3 font-semibold text-slate-600">
                {[1, 2, 3, 4].map((lvl) => (
                  <span key={lvl} className="inline-flex items-center gap-1">
                    <span className={`h-2.5 w-2.5 rounded-full ${LEVELS[lvl].dot}`} />
                    <span>Lv {lvl} {LEVELS[lvl].short}</span>
                  </span>
                ))}
              </div>
            </div>

            {mergedMapVolcanoes.length > 0 && (
              <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                {mergedMapVolcanoes.slice(0, 14).map((v, idx) => (
                  <button
                    key={`${v.name}-${idx}`}
                    onClick={() => checkLocation({ lat: v.lat, lng: v.lng })}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-800 hover:border-sky-400 hover:bg-sky-50"
                  >
                    <span className={`h-2 w-2 rounded-full ${LEVELS[v.level]?.dot || 'bg-emerald-500'}`} />
                    <span>G. {v.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Interactive Leaflet Map */}
          <div className="glass-card overflow-hidden rounded-3xl p-1">
            <MapContainer center={activePoint} zoom={10} className="h-[55vh] min-h-[380px] w-full lg:h-[68vh]">
              <TileLayer attribution="© OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

              {showWms && (
                <WMSTileLayer
                  url={WMS_URL}
                  layers={wmsLayer}
                  format="image/png"
                  transparent={true}
                  version="1.1.1"
                  tiled={true}
                  opacity={wmsOpacity}
                />
              )}

              <MapController center={flyTo} zoom={11} />
              <ClickHandler onPick={checkLocation} />

              {showVolcanoes && (
                <VolcanoMarkerLayer
                  volcanoes={mergedMapVolcanoes}
                  onSelectCoords={checkLocation}
                />
              )}

              <WindEvacuationLayer
                evacuationPlan={mapEvacPlan}
                userPoint={activePoint}
                familyMembers={evaluatedFamily}
                showWind={showWind}
                showShelters={showShelters}
                showFamily={showFamily}
              />

              {showEq && bmkgCoords?.length === 2 && Number.isFinite(bmkgCoords[0]) && (
                <CircleMarker
                  center={bmkgCoords}
                  radius={10}
                  pathOptions={{ color: '#0284c7', fillColor: '#38bdf8', fillOpacity: 0.65 }}
                >
                  <Popup>
                    <div className="text-xs">
                      <p className="font-bold">BMKG Gempa M {bmkgLatest.Magnitude}</p>
                      <p>{bmkgLatest.Wilayah}</p>
                      <p>{bmkgLatest.Potensi}</p>
                    </div>
                  </Popup>
                </CircleMarker>
              )}

              {showEq &&
                (eqs.data?.data || []).map((eq) => (
                  <CircleMarker
                    key={eq.id}
                    center={[eq.latitude, eq.longitude]}
                    radius={Math.max(6, Math.round(eq.magnitude * 1.6))}
                    pathOptions={{
                      color: eq.berpotensi_tsunami ? '#dc2626' : '#0369a1',
                      fillColor: eq.berpotensi_tsunami ? '#ef4444' : '#38bdf8',
                      fillOpacity: 0.45,
                    }}
                  >
                    <Popup>
                      <div className="text-xs">
                        <p className="font-bold">Gempa M {eq.magnitude} — {eq.lokasi}</p>
                        <p>Kedalaman: {eq.kedalaman} km</p>
                        <p>{eq.local_datetime} {eq.time_zone}</p>
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}

              {showGm &&
                (gms.data?.data || [])
                  .filter((gm) => gm.latitude && gm.longitude)
                  .map((gm) => (
                    <CircleMarker
                      key={gm.id}
                      center={[gm.latitude, gm.longitude]}
                      radius={7}
                      pathOptions={{ color: '#d97706', fillColor: '#fbbf24', fillOpacity: 0.75 }}
                    >
                      <Popup>
                        <div className="text-xs">
                          <p className="font-bold">Gerakan Tanah</p>
                          <p>{gm.kabupaten_kota}, {gm.provinsi}</p>
                        </div>
                      </Popup>
                    </CircleMarker>
                  ))}

              {point && (
                <CircleMarker
                  center={point}
                  radius={9}
                  pathOptions={{ color: '#0f172a', fillColor: '#1d4ed8', fillOpacity: 0.95 }}
                >
                  <Popup>Titik Diperiksa ({point[0]}, {point[1]})</Popup>
                </CircleMarker>
              )}
            </MapContainer>
          </div>

          {/* KARTU TELEMETRI CEPAT & LEGENDA SIMBOL PETA (PENGISI RUANG BAWAH PETA) */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-slate-500">
                <Wind className="h-4 w-4 text-sky-600" />
                <span>Arah & Laju Angin</span>
              </div>
              <p className="mt-1.5 text-lg font-extrabold text-slate-900">
                Ke {mapEvacPlan?.plumeToLabel || '-'}
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-600">
                Kecepatan {activeWind.windSpeedKmh} km/jam (dari {mapEvacPlan?.windFromLabel || '-'})
              </p>
            </div>

            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-slate-500">
                <Mountain className="h-4 w-4 text-orange-600" />
                <span>Jarak ke Kawah</span>
              </div>
              <p className="mt-1.5 text-lg font-extrabold text-slate-900">
                {mapEvacPlan?.userDistFromVolcano ?? '-'} km
              </p>
              <p className="mt-0.5 truncate text-xs font-medium text-slate-600">
                Dari G. {nearestVolcano?.ga_nama_gapi || '-'} ({LEVELS[nearestVolcano?.ga_status || 1]?.short})
              </p>
            </div>

            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-slate-500">
                <Compass className="h-4 w-4 text-emerald-600" />
                <span>Posko Aman Terdekat</span>
              </div>
              <p className="mt-1.5 text-lg font-extrabold text-emerald-700">
                {mapEvacPlan?.bestShelter ? `${mapEvacPlan.bestShelter.distFromUser} km` : '-'}
              </p>
              <p className="mt-0.5 truncate text-xs font-medium text-slate-600">
                {mapEvacPlan?.bestShelter
                  ? `±${mapEvacPlan.bestShelter.motorMins} mnt motor · ${mapEvacPlan.bestShelter.name}`
                  : 'Ketuk titik peta untuk rute'}
              </p>
            </div>
          </div>

          {/* LEGENDA SIMBOL & PANDUAN BACA JALUR EVAKUASI */}
          <div className="glass-card rounded-3xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Info className="h-4 w-4 text-sky-700" />
                <span>Panduan Simbol & Jalur Evakuasi Peta</span>
              </h3>
              <span className="text-xs font-semibold text-slate-500">
                Ketuk mana saja di peta untuk memindahkan titik pemeriksaan
              </span>
            </div>

            <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs">
                <span className="h-4 w-4 shrink-0 rounded-full border-2 border-slate-900 bg-blue-700" />
                <div>
                  <p className="font-extrabold text-slate-900">Titik Biru (Posisi Anda)</p>
                  <p className="text-slate-600">Koordinat aktif yang sedang diperiksa</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs">
                <span className="h-4 w-4 shrink-0 rounded-md bg-emerald-600" />
                <div>
                  <p className="font-extrabold text-slate-900">Pin Posko Aman</p>
                  <p className="text-slate-600">Titik kumpul aman di luar arah angin abu</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs">
                <span className="w-5 shrink-0 border-t-2 border-dashed border-emerald-600" />
                <div>
                  <p className="font-extrabold text-slate-900">Garis Putus Hijau</p>
                  <p className="text-slate-600">Jalur rekomendasi menuju posko terdekat</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs">
                <span className="h-4 w-4 shrink-0 rounded-sm border border-amber-700 bg-amber-400/50" />
                <div>
                  <p className="font-extrabold text-slate-900">Kerucut Sebaran Abu</p>
                  <p className="text-slate-600">Area proyeksi arah tiupan abu vulkanik</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs">
                <span className="h-4 w-4 shrink-0 rounded-full bg-rose-600" />
                <div>
                  <p className="font-extrabold text-slate-900">Radar Keluarga</p>
                  <p className="text-slate-600">Titik rumah orang tua / anggota keluarga</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs">
                <span className="h-4 w-4 shrink-0 rounded-full border border-sky-700 bg-sky-400/60" />
                <div>
                  <p className="font-extrabold text-slate-900">Lingkaran Gempa / Longsor</p>
                  <p className="text-slate-600">Titik kejadian gempa BMKG & gerakan tanah</p>
                </div>
              </div>
            </div>

            <div
              className={`mt-3.5 flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs ${
                mapEvacPlan?.userInAshCone
                  ? 'border-amber-300 bg-amber-50 text-amber-950'
                  : 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
              }`}
            >
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <p className="leading-relaxed">
                <strong>Catatan Keselamatan:</strong> Saat terjadi hujan abu vulkanik, selalu bergerak{' '}
                <strong>menyamping atau melawan arah angin</strong> (menjauhi kerucut kuning di peta), gunakan masker basah/N95 serta kacamata pelindung, dan hindari lembah sungai yang berhulu di puncak gunung.
              </p>
            </div>
          </div>
        </div>

        <aside className="min-w-0 space-y-4">
          {/* WIND-AWARE EVACUATION ROUTING CARD */}
          {mapEvacPlan && (
            <div className="glass-card rounded-3xl border-2 border-emerald-300/80 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-950">
                    <Wind className="h-3.5 w-3.5" />
                    <span>Rute Anti-Abu Vulkanik</span>
                  </span>
                  <h2 className="mt-2 text-lg font-extrabold text-slate-900">
                    Evakuasi G. {mapEvacPlan.volcanoName}
                  </h2>
                </div>
                <span className="rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                  {mapEvacPlan.userDistFromVolcano} km
                </span>
              </div>

              <div className="mt-3 rounded-2xl bg-slate-50 p-3 text-xs text-slate-700">
                <p className="font-bold text-slate-900">
                  Angin dari {mapEvacPlan.windFromLabel} ({mapEvacPlan.windSpeedKmh} km/jam)
                </p>
                <p className="mt-0.5">
                  Kerucut sebaran abu bergerak menuju <b>{mapEvacPlan.plumeToLabel}</b> ({mapEvacPlan.plumeBearing}°).{' '}
                  <span className="text-slate-500">({activeWind.source})</span>
                </p>
              </div>

              {mapEvacPlan.userInAshCone && (
                <div className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs font-bold text-amber-950">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    Titik Anda berada di jalur tiupan angin abu! Pilih titik kumpul hijau yang melawan/menyamping arah angin.
                  </span>
                </div>
              )}

              <div className="mt-3 space-y-2">
                {mapEvacPlan.shelters.slice(0, 4).map((s, idx) => (
                  <div
                    key={s.id}
                    className={`rounded-2xl border p-3 text-xs ${
                      idx === 0 && s.isUpwindSafe
                        ? 'border-emerald-400 bg-emerald-50/80'
                        : s.isUpwindSafe
                          ? 'border-sky-200 bg-sky-50/40'
                          : 'border-rose-200 bg-rose-50/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-extrabold text-slate-900">
                        {idx === 0 ? '★ ' : ''}{s.name}
                      </p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          s.isUpwindSafe
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        {s.isUpwindSafe ? 'AMAN' : 'SEARAH ABU'}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">
                      {s.distFromUser} km ke {s.moveDirection} · ±{s.motorMins} mnt motor / {s.walkMins} mnt jalan
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-700">{s.windStatusLabel}</p>
                    {idx === 0 && (
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1 font-extrabold text-white hover:bg-emerald-600"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        <span>Buka Rute Google Maps</span>
                      </a>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={handleSpeakEvac}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-600"
                >
                  {speakingEvac ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  <span>{speakingEvac ? 'Stop Suara' : 'Panduan Suara'}</span>
                </button>
                <a
                  href={waSafe.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() =>
                    recordSafeReport({
                      actionType: 'WhatsApp (Peta)',
                      statusLabel: mapEvacPlan?.userInDangerRadius
                        ? 'DARURAT / MENUJU POSKO AMAN'
                        : mapEvacPlan?.userInAshCone
                          ? 'AMAN NAMUN WASPADA ABU'
                          : 'AMAN',
                      volcanoName: nearestVolcano?.ga_nama_gapi || 'Gunung Api',
                      level: nearestVolcano?.ga_status || 1,
                      distanceKm: mapEvacPlan?.userDistFromVolcano,
                      lat: activePoint[0],
                      lng: activePoint[1],
                      region: hasil.data ? `${hasil.data.kab_kota}, ${hasil.data.provinsi}` : 'Titik Peta',
                      message: waSafe.message,
                    })
                  }
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-extrabold text-white hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Lapor Aman WA</span>
                </a>
              </div>
            </div>
          )}

          {/* HASIL CEK LOKASI */}
          <div className="glass-card rounded-3xl p-5">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <ShieldAlert className="h-5 w-5 text-sky-700" />
              <span>Hasil Cek Lokasi</span>
            </h2>

            {point && (
              <p className="mt-1 font-mono text-xs text-slate-500">
                Koordinat: {point[0]}, {point[1]}
              </p>
            )}

            {hasil.loading && <Loading text="Memeriksa zona bahaya..." />}
            {hasil.error && (
              <div className="mt-3">
                <DataUnavailable error={hasil.error} />
              </div>
            )}

            {d && (
              <div className="mt-4 space-y-3 text-sm">
                <div className="rounded-2xl bg-slate-100 p-3.5">
                  <p className="text-xs font-bold uppercase text-slate-500">Wilayah</p>
                  <p className="font-extrabold text-slate-900">
                    {d.kab_kota}, {d.provinsi}
                  </p>
                </div>

                <div className={`rounded-2xl border p-3.5 ${d.volcano ? 'border-orange-300 bg-orange-50' : 'border-slate-200'}`}>
                  <p className="font-extrabold text-slate-900">Gunung Api (KRB)</p>
                  {d.volcano ? (
                    <>
                      <p className="mt-1 font-bold text-orange-900">
                        {d.volcano.namobj} — KRB {d.volcano.indga}
                      </p>
                      <p className="mt-0.5 text-xs text-orange-900">{d.volcano.remark}</p>
                    </>
                  ) : (
                    <p className="mt-1 text-slate-600">Di luar zona rawan gunung api</p>
                  )}
                  {d.volcano_advisory && (
                    <p className="mt-2 rounded-xl bg-amber-100 p-2 text-xs font-bold text-amber-950">
                      {d.volcano_advisory.remark}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 p-3.5">
                  <p className="font-extrabold text-slate-900">Gerakan Tanah (Longsor)</p>
                  {d.ground_movement ? (
                    <>
                      <p className="mt-1 font-bold text-amber-800">Kerentanan: {d.ground_movement.unsur}</p>
                      <p className="mt-0.5 text-xs text-slate-600">{d.ground_movement.keterangan}</p>
                    </>
                  ) : (
                    <p className="mt-1 text-slate-600">Di luar zona kerentanan</p>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 p-3.5">
                  <p className="font-extrabold text-slate-900">Gempa Bumi & Tsunami</p>
                  <p className="mt-1 text-slate-700">{d.earthquake ? d.earthquake.kelas : 'Di luar zona KRB gempa'}</p>
                  {d.earthquake?.namobj && (
                    <p className="mt-0.5 text-xs text-slate-600">{d.earthquake.namobj}</p>
                  )}
                  <p className="mt-1 font-bold text-slate-900">
                    Tsunami: {d.tsunami ? 'Dalam Zona Rawan Tsunami' : 'Di luar zona tsunami'}
                  </p>
                </div>

                <div className="space-y-2 pt-1">
                  <input
                    value={saveName}
                    onChange={(e) => setSaveName(e.target.value)}
                    placeholder="Label titik (mis. Rumah Ibu)"
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleSaveToFamilyRadar}
                      className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-rose-500"
                    >
                      <HeartHandshake className="h-4 w-4" />
                      <span>Pantau Keluarga</span>
                    </button>
                    <button
                      onClick={handleSaveLocation}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      <BookmarkPlus className="h-4 w-4" />
                      <span>Simpan</span>
                    </button>
                  </div>
                  {saveMsg && <p className="text-xs font-bold text-emerald-700">{saveMsg}</p>}
                </div>
              </div>
            )}
          </div>

          <div className="glass-card rounded-3xl p-5">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <MapPin className="h-4 w-4 text-sky-700" />
              <span>Lokasi Tersimpan</span>
            </h3>
            <div className="mt-3 space-y-2">
              {(watchlist.data?.locations || []).length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada lokasi tersimpan.</p>
              ) : (
                watchlist.data.locations.map((loc) => (
                  <div
                    key={loc.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <button
                      onClick={() => checkLocation({ lat: loc.lat, lng: loc.lng })}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate font-bold text-slate-900">{loc.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {loc.lat}, {loc.lng}
                      </p>
                    </button>
                    <button
                      onClick={async () => {
                        await removeWatchLocation(loc.id)
                        watchlist.reload()
                      }}
                      className="inline-flex items-center gap-1 rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Hapus</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>

      {mapVolcanoes.data && !mapVolcanoes.data.available && (
        <DataUnavailable
          title="Daftar Gunung Api di Peta: Data tidak tersedia"
          lastUpdatedAt={mapVolcanoes.data.lastUpdatedAt}
          onRetry={mapVolcanoes.reload}
        />
      )}
      {bmkg.data && !bmkg.data.available && (
        <DataUnavailable
          title="Data Gempa BMKG: Data tidak tersedia"
          lastUpdatedAt={bmkg.data.lastUpdatedAt}
        />
      )}
      <p className="text-xs text-slate-500">
        Waktu pembaruan peta terakhir: {formatDateTime(bmkg.data?.fetchedAt || new Date().toISOString())}
      </p>
    </div>
  )
}