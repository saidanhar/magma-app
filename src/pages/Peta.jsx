import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { MapContainer, TileLayer, WMSTileLayer, CircleMarker, Popup, useMap, useMapEvents } from 'react-leaflet'
import { useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ChevronDown,
  CircleDot,
  Compass,
  Crosshair,
  ChevronRight,
  HeartHandshake,
  Info,
  Layers,
  LoaderCircle,
  Map as MapIcon,
  MapPin,
  Mountain,
  Navigation,
  RefreshCw,
  Search,
  Satellite,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react'
import {
  WMS_URL,
  getBmkgEarthquakes,
  getEarthquakes,
  getGroundMovements,
  getLocationHazard,
  getMapLayers,
  getMapVolcanoes,
  recordLocationHistory,
} from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { useSigap } from '../context/useSigap'
import { LEVELS, formatDateTime } from '../lib/levels'
import { computeWindAwareEvacuation, distanceKm, fetchWindForPoint } from '../lib/windRouting'
import { buildVoiceMessage, speakGuidance, stopSpeech } from '../lib/voiceAlert'
import { DataUnavailable, Loading } from '../components/Status'
import VolcanoMarkerLayer from '../components/VolcanoMarkerLayer'
import WindCompassRose from '../components/WindCompassRose'
import WindEvacuationLayer from '../components/WindEvacuationLayer'

const SAVED_LOCATIONS_STORAGE_KEY = 'sigap_saved_family_locations_v1'

function loadSavedLocations() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED_LOCATIONS_STORAGE_KEY) || '[]')
    if (!Array.isArray(saved)) return []
    return saved.filter(
      (location) =>
        location &&
        typeof location.id === 'string' &&
        typeof location.name === 'string' &&
        typeof location.statusLabel === 'string' &&
        Number.isFinite(Number(location.lat)) &&
        Number.isFinite(Number(location.lng)) &&
        (location.distanceKm === null || Number.isFinite(Number(location.distanceKm))),
    )
  } catch {
    return []
  }
}

function uniqueAddressParts(parts) {
  return [...new Set(parts.map((part) => String(part || '').trim()).filter(Boolean))]
}

function normalizePhotonResults(features = []) {
  return features
    .map((feature, index) => {
      const properties = feature.properties || {}
      const street = uniqueAddressParts([properties.housenumber, properties.street]).join(' ')
      const title = properties.name || street || properties.locality || properties.city || properties.county
      const subtitle = uniqueAddressParts([
        properties.district,
        properties.county,
        properties.city,
        properties.locality,
        properties.state,
        properties.country,
      ]).filter((part) => part !== title).join(', ')
      const [lng, lat] = feature.geometry?.coordinates || []
      return {
        id: `photon-${properties.osm_id || index}`,
        title,
        subtitle,
        label: uniqueAddressParts([title, subtitle]).join(', '),
        lat: Number(lat),
        lng: Number(lng),
      }
    })
    .filter((result) => result.title && Number.isFinite(result.lat) && Number.isFinite(result.lng))
}

function normalizeNominatimResults(results = []) {
  return results
    .map((result, index) => {
      const address = result.address || {}
      const street = uniqueAddressParts([address.house_number, address.road]).join(' ')
      const title =
        street ||
        result.name ||
        address.amenity ||
        address.village ||
        address.town ||
        address.city ||
        address.county ||
        result.display_name?.split(',')[0]
      const subtitle = uniqueAddressParts([
        address.city_district,
        address.county,
        address.state_district,
        address.state,
      ]).filter((part) => part !== title).join(', ') ||
        uniqueAddressParts(result.display_name?.split(',').slice(1, 4) || []).join(', ')
      const lat = Number(result.lat)
      const lng = Number(result.lon)
      return {
        id: `nominatim-${result.place_id || index}`,
        title,
        subtitle,
        label: uniqueAddressParts([title, subtitle]).join(', '),
        lat,
        lng,
      }
    })
    .filter((result) => result.title && Number.isFinite(result.lat) && Number.isFinite(result.lng))
}

function MapController({ center, zoom = 10, exactZoom = false }) {
  const map = useMap()
  useEffect(() => {
    if (center && Number.isFinite(center[0]) && Number.isFinite(center[1])) {
      map.flyTo(center, exactZoom ? zoom : Math.max(map.getZoom(), zoom), {
        animate: true,
        duration: 1.2,
      })
    }
  }, [center, zoom, exactZoom, map])
  return null
}

function RouteFocusController({ request }) {
  const map = useMap()
  useEffect(() => {
    if (request) {
      map.flyToBounds([request.start, request.end], {
        padding: [48, 48],
        maxZoom: 12,
        duration: 1.2,
      })
    }
  }, [request, map])
  return null
}

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng) })
  return null
}

function getNearestSafeShelter(shelters) {
  return (
    [...shelters]
      .filter((shelter) => shelter.isUpwindSafe)
      .sort((a, b) => a.distFromUser - b.distFromUser)[0] ||
    shelters[0] ||
    null
  )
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
  } = useSigap()

  const mapVolcanoes = useAsync(getMapVolcanoes, [])
  const eqs = useAsync(() => getEarthquakes(1), [])
  const gms = useAsync(() => getGroundMovements(1), [])
  const bmkg = useAsync(getBmkgEarthquakes, [])
  const layersInfo = useAsync(getMapLayers, [])

  const [point, setPoint] = useState([effectiveCoords.lat, effectiveCoords.lng])
  const [flyTo, setFlyTo] = useState(
    demoMode !== 'live' ? [effectiveCoords.lat, effectiveCoords.lng] : null,
  )
  const [flyToZoom, setFlyToZoom] = useState(11)
  const [flyToExactZoom, setFlyToExactZoom] = useState(false)
  const [manualLat, setManualLat] = useState(String(effectiveCoords.lat))
  const [manualLng, setManualLng] = useState(String(effectiveCoords.lng))
  const [showManualCoordinates, setShowManualCoordinates] = useState(false)
  const [addressQuery, setAddressQuery] = useState('')
  const [addressResults, setAddressResults] = useState([])
  const [addressSearchLoading, setAddressSearchLoading] = useState(false)
  const [addressSearchError, setAddressSearchError] = useState('')
  const [showAddressResults, setShowAddressResults] = useState(false)
  const [saveName, setSaveName] = useState('')
  const [saveMsg, setSaveMsg] = useState('')
  const [savedLocations, setSavedLocations] = useState(loadSavedLocations)
  const addressSearchContainer = useRef(null)
  const addressSearchRequest = useRef(0)
  const addressSearchTimer = useRef(null)
  const skipNextAddressQuery = useRef(false)
  const hazardCheckRequest = useRef(0)
  const savedLocationIdPrefix = useId()
  const savedLocationIdCounter = useRef(
    savedLocations.reduce((nextId, location) => {
      const suffix = Number(location.id.slice(location.id.lastIndexOf('-') + 1))
      return Number.isInteger(suffix) ? Math.max(nextId, suffix + 1) : nextId
    }, 0),
  )
  const [hasil, setHasil] = useState({ data: null, loading: false, error: null })
  const [pointWind, setPointWind] = useState(null)
  const [speakingEvac, setSpeakingEvac] = useState(false)

  const [mapViewMode, setMapViewMode] = useState('radius') // 'radius' | 'wind'
  const [mapStyle, setMapStyle] = useState('satellite')
  const [routeFocusRequest, setRouteFocusRequest] = useState(null)
  const [windRefreshing, setWindRefreshing] = useState(false)
  const [showVolcanoes, setShowVolcanoes] = useState(true)
  const [showShelters, setShowShelters] = useState(true)
  const [showFamily, setShowFamily] = useState(true)
  const [showEq, setShowEq] = useState(true)
  const [showGm, setShowGm] = useState(true)
  const [showWms, setShowWms] = useState(false)
  const [wmsLayer, setWmsLayer] = useState('stakeholder_pvmbg:Jabar_Zonasi')
  const [wmsOpacity, setWmsOpacity] = useState(0.65)

  const searchAddresses = useCallback(async (query) => {
    const normalizedQuery = query.trim()
    if (normalizedQuery.length < 2) return

    const requestId = ++addressSearchRequest.current
    setAddressSearchLoading(true)
    setAddressSearchError('')
    setShowAddressResults(true)

    try {
      let results = []
      try {
        const photonUrl = new URL('https://photon.komoot.io/api/')
        photonUrl.searchParams.set('q', normalizedQuery)
        photonUrl.searchParams.set('limit', '5')
        photonUrl.searchParams.set('lang', 'id')
        const response = await fetch(photonUrl)
        if (!response.ok) throw new Error('Photon tidak merespons.')
        const data = await response.json()
        results = normalizePhotonResults(data.features).slice(0, 5)
      } catch {
        results = []
      }

      if (results.length === 0) {
        const nominatimUrl = new URL('https://nominatim.openstreetmap.org/search')
        nominatimUrl.searchParams.set('format', 'json')
        nominatimUrl.searchParams.set('addressdetails', '1')
        nominatimUrl.searchParams.set('q', normalizedQuery)
        nominatimUrl.searchParams.set('countrycodes', 'id')
        nominatimUrl.searchParams.set('limit', '5')
        const response = await fetch(nominatimUrl, {
          headers: { Accept: 'application/json' },
        })
        if (!response.ok) throw new Error('Nominatim tidak merespons.')
        results = normalizeNominatimResults(await response.json()).slice(0, 5)
      }

      if (requestId !== addressSearchRequest.current) return
      setAddressResults(results)
      if (results.length === 0) setAddressSearchError('Lokasi tidak ditemukan. Coba kata kunci lain.')
    } catch {
      if (requestId !== addressSearchRequest.current) return
      setAddressResults([])
      setAddressSearchError('Pencarian lokasi gagal. Periksa koneksi, lalu coba lagi.')
    } finally {
      if (requestId === addressSearchRequest.current) setAddressSearchLoading(false)
    }
  }, [])

  useEffect(() => {
    if (skipNextAddressQuery.current) {
      skipNextAddressQuery.current = false
      addressSearchRequest.current += 1
      return undefined
    }

    addressSearchRequest.current += 1
    setAddressSearchLoading(false)
    setAddressSearchError('')
    setAddressResults([])
    setShowAddressResults(false)

    const query = addressQuery.trim()
    if (query.length < 2) return undefined

    addressSearchTimer.current = setTimeout(() => searchAddresses(query), 400)
    return () => clearTimeout(addressSearchTimer.current)
  }, [addressQuery, searchAddresses])

  useEffect(() => {
    const closeResultsOnOutsideClick = (event) => {
      if (!addressSearchContainer.current?.contains(event.target)) {
        setShowAddressResults(false)
      }
    }

    document.addEventListener('pointerdown', closeResultsOnOutsideClick)
    return () => document.removeEventListener('pointerdown', closeResultsOnOutsideClick)
  }, [])

  const persistSavedLocations = (locations) => {
    setSavedLocations(locations)
    try {
      localStorage.setItem(SAVED_LOCATIONS_STORAGE_KEY, JSON.stringify(locations))
      return true
    } catch {
      return false
    }
  }

  const checkLocation = ({ lat, lng, zoom = 11, exactZoom = false }) => {
    const la = Number(Number(lat).toFixed(5))
    const ln = Number(Number(lng).toFixed(5))
    if (!Number.isFinite(la) || !Number.isFinite(ln)) return
    const requestId = ++hazardCheckRequest.current
    setPoint([la, ln])
    setFlyTo([la, ln])
    setFlyToZoom(zoom)
    setFlyToExactZoom(exactZoom)
    setManualLat(String(la))
    setManualLng(String(ln))
    setSaveMsg('')
    setHasil({ data: null, loading: true, error: null })

    getLocationHazard(la, ln)
      .then((data) => {
        if (requestId !== hazardCheckRequest.current) return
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
      .catch((error) => {
        if (requestId === hazardCheckRequest.current) {
          setHasil({ data: null, loading: false, error })
        }
      })
  }

  useEffect(() => {
    const qLat = searchParams.get('lat')
    const qLng = searchParams.get('lng')
    const la = qLat ? Number(Number(qLat).toFixed(5)) : effectiveCoords.lat
    const ln = qLng ? Number(Number(qLng).toFixed(5)) : effectiveCoords.lng

    let cancelled = false
    const requestId = ++hazardCheckRequest.current
    Promise.resolve()
      .then(() => {
        if (cancelled) return null
        setPoint([la, ln])
        setFlyTo([la, ln])
        setFlyToZoom(11)
        setFlyToExactZoom(false)
        setManualLat(String(la))
        setManualLng(String(ln))
        setHasil({ data: null, loading: true, error: null })
        return getLocationHazard(la, ln)
      })
      .then((data) => {
        if (!cancelled && requestId === hazardCheckRequest.current && data) {
          setHasil({ data, loading: false, error: null })
        }
      })
      .catch((error) => {
        if (!cancelled && requestId === hazardCheckRequest.current) {
          setHasil({ data: null, loading: false, error })
        }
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

  const handleSelectAddress = (result) => {
    clearTimeout(addressSearchTimer.current)
    addressSearchRequest.current += 1
    if (addressQuery !== result.label) {
      skipNextAddressQuery.current = true
      setAddressQuery(result.label)
    }
    setAddressResults([])
    setShowAddressResults(false)
    setAddressSearchError('')
    setSaveName(result.label)
    checkLocation({ lat: result.lat, lng: result.lng, zoom: 14, exactZoom: true })
  }

  const activePoint = useMemo(
    () => point || [effectiveCoords.lat, effectiveCoords.lng],
    [point, effectiveCoords.lat, effectiveCoords.lng],
  )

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

  const handleSaveLocation = () => {
    if (!point) return
    let defaultNameNumber = savedLocations.length + 1
    while (savedLocations.some((location) => location.name === `Lokasi Keluarga ${defaultNameNumber}`)) {
      defaultNameNumber += 1
    }
    const name = saveName.trim() || `Lokasi Keluarga ${defaultNameNumber}`
    const nearestDistance = Number(nearestVolcano?.distanceKm)
    const distance = Number.isFinite(nearestDistance) ? nearestDistance : null
    const level = Number(nearestVolcano?.ga_status || 0)
    const radiusKm = Number(nearestVolcano?.radiusKm || (level >= 4 ? 7 : level >= 3 ? 5 : 3))
    const inDangerRadius = distance !== null && distance <= radiusKm + (level >= 3 ? 2 : 0)
    const isDanger = (level >= 4 && distance !== null && distance <= radiusKm + 3) || (inDangerRadius && level >= 3)
    const isNearActiveVolcano = level >= 3 && distance !== null && distance <= 15
    const statusLabel = distance === null
      ? 'Jarak belum tersedia'
      : isDanger
        ? 'BAHAYA — Radius Erupsi'
        : isNearActiveVolcano
          ? 'WASPADA — Pantau Ketat'
          : 'Aman · Di luar radius'
    const location = {
      id: `${savedLocationIdPrefix}-${savedLocationIdCounter.current++}`,
      name,
      lat: point[0],
      lng: point[1],
      nearestVolcanoName: nearestVolcano?.ga_nama_gapi || null,
      distanceKm: distance,
      statusLabel,
    }
    const persisted = persistSavedLocations([location, ...savedLocations])
    setFlyTo([point[0], point[1]])
    setShowFamily(true)
    setSaveName('')
    setSaveMsg(
      persisted
        ? `${name} disimpan ke Radar Keluarga.`
        : `${name} ditambahkan sementara; penyimpanan browser tidak tersedia.`,
    )
  }

  const handleDeleteSavedLocation = (id) => {
    const remaining = savedLocations.filter((location) => location.id !== id)
    const persisted = persistSavedLocations(remaining)
    setSaveMsg(
      persisted
        ? 'Lokasi dihapus dari Radar Keluarga.'
        : 'Lokasi dihapus dari tampilan, tetapi penyimpanan browser tidak tersedia.',
    )
  }

  const volcanoWindLat = nearestVolcano?.ga_lat_gapi ?? activePoint[0]
  const volcanoWindLng = nearestVolcano?.ga_lon_gapi ?? activePoint[1]

  // Real-time wind polling at the focused volcano coordinates every 30s
  useEffect(() => {
    if (demoMode !== 'live') return undefined
    let cancelled = false

    const syncWind = (forceRefresh = false) => {
      fetchWindForPoint(volcanoWindLat, volcanoWindLng, { forceRefresh }).then((w) => {
        if (!cancelled) setPointWind(w)
      })
    }

    syncWind(false)
    const timer = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        syncWind(true)
      }
    }, 30000)

    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [demoMode, volcanoWindLat, volcanoWindLng])

  const handleRefreshWindNow = () => {
    if (demoMode !== 'live') return
    setWindRefreshing(true)
    fetchWindForPoint(volcanoWindLat, volcanoWindLng, { forceRefresh: true })
      .then((w) => setPointWind(w))
      .finally(() => setWindRefreshing(false))
  }

  const activeWind = demoMode !== 'live' ? effectiveWind : pointWind || effectiveWind

  const mapEvacPlan = useMemo(
    () =>
      computeWindAwareEvacuation({
        userLat: activePoint[0],
        userLng: activePoint[1],
        volcano: nearestVolcano,
        windFromDeg: activeWind.windFromDeg,
        windSpeedKmh: activeWind.windSpeedKmh,
        windGustsKmh: activeWind.windGustsKmh ?? null,
      }),
    [activePoint, nearestVolcano, activeWind],
  )

  const availableShelters = mapEvacPlan?.shelters.slice(0, 4) || []
  const [selectedShelterId, setSelectedShelterId] = useState(
    () => getNearestSafeShelter(availableShelters)?.id || null,
  )
  const selectedShelter =
    availableShelters.find((shelter) => shelter.id === selectedShelterId) ||
    getNearestSafeShelter(availableShelters)

  const handleSelectShelter = (shelter) => {
    setSelectedShelterId(shelter.id)
    setShowShelters(true)
    setRouteFocusRequest({
      start: activePoint,
      end: [shelter.lat, shelter.lng],
    })
  }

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
      bestShelter: selectedShelter?.isUpwindSafe
        ? selectedShelter
        : mapEvacPlan?.bestShelter,
      familyAlertCount: 0,
    })
    speakGuidance(text, {
      onStart: () => setSpeakingEvac(true),
      onEnd: () => setSpeakingEvac(false),
    })
  }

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

      {/* 2 OPSI TAMPILAN PETA + LAYER CONTROLS */}
      <div className="glass-card space-y-4 rounded-3xl p-4 sm:p-5">
        <div ref={addressSearchContainer} className="relative z-[1000]">
          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault()
              clearTimeout(addressSearchTimer.current)
              searchAddresses(addressQuery)
            }}
          >
            <div className="flex min-h-[52px] items-center gap-3 rounded-xl border border-slate-200/80 bg-white/85 px-3.5 shadow-sm backdrop-blur-xl focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-100">
              <Search className="h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
              <input
                type="text"
                value={addressQuery}
                onChange={(event) => setAddressQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') setShowAddressResults(false)
                }}
                placeholder="Cari alamat, kecamatan, kota, atau tempat (mis. Lhokseumawe, Redelong)..."
                autoComplete="off"
                aria-label="Cari alamat atau lokasi"
                aria-autocomplete="list"
                aria-expanded={showAddressResults}
                aria-controls="address-search-results"
                className="min-w-0 flex-1 bg-transparent py-3 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-500"
              />
              {addressSearchLoading ? (
                <LoaderCircle className="h-5 w-5 shrink-0 animate-spin text-sky-700" aria-label="Mencari lokasi" />
              ) : addressQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    clearTimeout(addressSearchTimer.current)
                    addressSearchRequest.current += 1
                    setAddressQuery('')
                    setAddressResults([])
                    setAddressSearchError('')
                    setShowAddressResults(false)
                  }}
                  aria-label="Hapus pencarian"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </form>

          {showAddressResults && (
            <div
              id="address-search-results"
              role="listbox"
              aria-label="Hasil pencarian lokasi"
              className="absolute left-0 right-0 top-full z-[1000] mt-2 max-h-72 overflow-y-auto rounded-2xl border border-white/80 bg-white/95 p-2 shadow-xl shadow-slate-900/10 backdrop-blur-xl"
            >
              {addressSearchLoading ? (
                <p className="px-3 py-3 text-sm font-medium text-slate-600" role="status">
                  Mencari alamat...
                </p>
              ) : addressSearchError ? (
                <p className="px-3 py-3 text-sm font-medium text-slate-600" role="status">
                  {addressSearchError}
                </p>
              ) : (
                <div className="space-y-1">
                  {addressResults.map((result) => (
                    <button
                      key={result.id}
                      type="button"
                      role="option"
                      aria-selected="false"
                      onClick={() => handleSelectAddress(result)}
                      className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-sky-50 focus-visible:bg-sky-50 focus-visible:outline-none"
                    >
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold text-slate-900">{result.title}</span>
                        {result.subtitle && (
                          <span className="mt-0.5 block truncate text-xs text-slate-600">{result.subtitle}</span>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
            Pilih Mode Tampilan Dampak Gunung Api
          </p>
          <button
            type="button"
            aria-expanded={showManualCoordinates}
            onClick={() => setShowManualCoordinates((visible) => !visible)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold text-slate-600 transition-colors hover:bg-white/70 hover:text-slate-900"
          >
            <span>{showManualCoordinates ? 'Tutup Input Koordinat Manual' : 'Input Koordinat Manual'}</span>
            <ChevronDown className={`h-4 w-4 transition-transform ${showManualCoordinates ? 'rotate-180' : ''}`} />
          </button>
        </div>

        <div>
          <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMapViewMode('radius')}
              className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-3.5 text-left transition-all ${
                mapViewMode === 'radius'
                  ? 'border-rose-500 bg-gradient-to-br from-rose-50 via-orange-50 to-white shadow-md shadow-rose-900/10'
                  : 'border-slate-200/80 bg-white/75 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <div
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  mapViewMode === 'radius' ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <CircleDot className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-extrabold text-slate-900">
                    1. Jangkauan Bulat Terdampak
                  </span>
                  {mapViewMode === 'radius' && (
                    <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                      AKTIF
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  Lingkaran radius terdampak (zona inti, menengah, dan pantauan luas) di sekitar kawah gunung api.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMapViewMode('wind')}
              className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-3.5 text-left transition-all ${
                mapViewMode === 'wind'
                  ? 'border-amber-500 bg-gradient-to-br from-amber-50 via-orange-50 to-white shadow-md shadow-amber-900/10'
                  : 'border-slate-200/80 bg-white/75 hover:border-slate-300 hover:bg-white'
              }`}
            >
              <div
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  mapViewMode === 'wind' ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <Wind className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-extrabold text-slate-900">
                    2. Arah Mata Angin Abu (Real-Time)
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-900">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-600" />
                    <span>LIVE</span>
                  </span>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  Arah mata angin &amp; kerucut sebaran abu vulkanik yang terbawa angin secara real-time.
                </p>
              </div>
            </button>
          </div>
        </div>

        <div className="grid gap-4 border-t border-slate-200/70 pt-3.5 lg:grid-cols-2">
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-slate-500">
              <Layers className="h-4 w-4 text-sky-700" />
              <span>Lapisan Pendukung Peta</span>
            </p>
            <div className="flex flex-wrap gap-3 text-sm font-semibold text-slate-700">
              <label className="inline-flex min-h-[36px] items-center gap-2">
                <input type="checkbox" checked={showVolcanoes} onChange={(e) => setShowVolcanoes(e.target.checked)} />
                <span>Gunung Api</span>
              </label>
              <label className="inline-flex min-h-[36px] items-center gap-2">
                <input type="checkbox" checked={showShelters} onChange={(e) => setShowShelters(e.target.checked)} />
                <span>Rute &amp; Posko Aman</span>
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

          {showManualCoordinates && (
            <form
              onSubmit={(event) => {
                event.preventDefault()
                checkLocation({ lat: Number(manualLat), lng: Number(manualLng) })
              }}
              className="flex flex-wrap items-end gap-2 border-t border-slate-200/70 pt-3"
            >
              <div className="min-w-[110px] flex-1">
                <label className="block text-xs font-bold text-slate-600">Latitude (-11.5 .. 6.5)</label>
                <input
                  value={manualLat}
                  onChange={(event) => setManualLat(event.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 font-mono text-sm"
                />
              </div>
              <div className="min-w-[110px] flex-1">
                <label className="block text-xs font-bold text-slate-600">Longitude (94.5 .. 141.5)</label>
                <input
                  value={manualLng}
                  onChange={(event) => setManualLng(event.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 font-mono text-sm"
                />
              </div>
              <button
                type="submit"
                className="min-h-[42px] cursor-pointer rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
              >
                Cek Titik
              </button>
            </form>
          )}
        </div>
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
          <div className="glass-card relative overflow-hidden rounded-3xl p-1">
            <MapContainer center={activePoint} zoom={10} className="h-[55vh] min-h-[380px] w-full lg:h-[68vh]">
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

              <MapController center={flyTo} zoom={flyToZoom} exactZoom={flyToExactZoom} />
              <RouteFocusController request={routeFocusRequest} />
              <ClickHandler onPick={checkLocation} />

              {showVolcanoes && (
                <VolcanoMarkerLayer
                  volcanoes={mergedMapVolcanoes}
                  onSelectCoords={checkLocation}
                  forceRadiusCircles={mapViewMode === 'radius'}
                />
              )}

              <WindEvacuationLayer
                evacuationPlan={mapEvacPlan}
                selectedShelter={selectedShelter}
                userPoint={activePoint}
                familyMembers={evaluatedFamily}
                viewMode={mapViewMode}
                showWind={mapViewMode === 'wind'}
                showShelters={showShelters}
                showFamily={showFamily}
              />

              {showFamily &&
                savedLocations.map((location) => (
                  <CircleMarker
                    key={location.id}
                    center={[location.lat, location.lng]}
                    radius={9}
                    pathOptions={{
                      className: 'sigap-map-contrast',
                      color: '#ffffff',
                      weight: 3,
                      fillColor: '#dc2626',
                      fillOpacity: 0.95,
                    }}
                  >
                    <Popup>
                      <div className="space-y-1 text-xs">
                        <p className="font-extrabold text-rose-800">Radar Keluarga · {location.name}</p>
                        <p>{location.statusLabel}</p>
                        <p>
                          {location.distanceKm === null
                            ? 'Jarak gunung terdekat tidak tersedia'
                            : `${location.distanceKm} km ke G. ${location.nearestVolcanoName || 'terdekat'}`}
                        </p>
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}

              {showEq && bmkgCoords?.length === 2 && Number.isFinite(bmkgCoords[0]) && (
                <CircleMarker
                  center={bmkgCoords}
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
                      className: 'sigap-map-contrast',
                      color: eq.berpotensi_tsunami ? '#dc2626' : '#0369a1',
                      weight: 3,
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
                      pathOptions={{
                        className: 'sigap-map-contrast',
                        color: '#ffffff',
                        weight: 3,
                        fillColor: '#fbbf24',
                        fillOpacity: 0.9,
                      }}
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
                  pathOptions={{
                    className: 'sigap-map-contrast',
                    color: '#ffffff',
                    weight: 4,
                    fillColor: '#1d4ed8',
                    fillOpacity: 0.98,
                  }}
                >
                  <Popup>Titik Diperiksa ({point[0]}, {point[1]})</Popup>
                </CircleMarker>
              )}
            </MapContainer>
            <div
              role="tablist"
              aria-label="Jenis tampilan peta"
              className="absolute right-4 top-4 z-[1000] inline-flex items-center gap-1 rounded-xl border border-white/70 bg-white/85 p-1 shadow-lg backdrop-blur-md"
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

          {/* KOMPAS REAL-TIME ARAH MATA ANGIN (SAAT OPSI 2 AKTIF) */}
          {mapViewMode === 'wind' && mapEvacPlan && (
            <WindCompassRose
              plan={mapEvacPlan}
              windData={activeWind}
              isLive={demoMode === 'live'}
              refreshing={windRefreshing}
              onRefresh={demoMode === 'live' ? handleRefreshWindNow : undefined}
            />
          )}

          {/* KARTU TELEMETRI CEPAT & LEGENDA SIMBOL PETA */}
          <div className="grid gap-3 sm:grid-cols-3">
            {mapViewMode === 'radius' ? (
              <div className="glass-card rounded-2xl p-4">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-slate-500">
                  <CircleDot className="h-4 w-4 text-rose-600" />
                  <span>Jangkauan Bulat Inti</span>
                </div>
                <p className="mt-1.5 text-lg font-extrabold text-slate-900">
                  Radius {mapEvacPlan?.dangerRadiusKm ?? '-'} km
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-600">
                  Menengah {mapEvacPlan?.bufferRadiusKm ?? '-'} km · Pantauan {mapEvacPlan?.watchRadiusKm ?? '-'} km
                </p>
              </div>
            ) : (
              <div className="glass-card rounded-2xl p-4">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-slate-500">
                  <Wind className="h-4 w-4 text-amber-600" />
                  <span>Arah &amp; Laju Angin Abu</span>
                </div>
                <p className="mt-1.5 text-lg font-extrabold text-slate-900">
                  Ke {mapEvacPlan?.plumeToLabel || '-'} ({Math.round(mapEvacPlan?.plumeBearing ?? 0)}°)
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-600">
                  {activeWind.windSpeedKmh} km/jam (dari {mapEvacPlan?.windFromLabel || '-'})
                </p>
              </div>
            )}

            <div className="glass-card rounded-2xl p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-slate-500">
                <Mountain className="h-4 w-4 text-orange-600" />
                <span>Jarak Titik ke Kawah</span>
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
                <span>Titik Kumpul Dipilih</span>
              </div>
              <p
                className={`mt-1.5 text-lg font-extrabold ${
                  selectedShelter?.isUpwindSafe
                    ? 'text-emerald-700'
                    : selectedShelter?.inAshCone
                      ? 'text-rose-700'
                      : 'text-amber-700'
                }`}
              >
                {selectedShelter ? `${selectedShelter.distFromUser} km` : '-'}
              </p>
              <p className="mt-0.5 truncate text-xs font-medium text-slate-600">
                {selectedShelter
                  ? `±${selectedShelter.motorMins} mnt motor · ${selectedShelter.name}`
                  : 'Ketuk titik peta untuk rute'}
              </p>
            </div>
          </div>

          {/* LEGENDA SIMBOL & PANDUAN BACA JALUR EVAKUASI */}
          <div className="glass-card rounded-3xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Info className="h-4 w-4 text-sky-700" />
                <span>
                  {mapViewMode === 'radius'
                    ? 'Panduan Simbol Jangkauan Bulat Terdampak'
                    : 'Panduan Simbol Arah Mata Angin Abu & Evakuasi'}
                </span>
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

              {mapViewMode === 'radius' ? (
                <>
                  <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs">
                    <span className="h-4 w-4 shrink-0 rounded-full border-2 border-rose-600 bg-rose-500/30" />
                    <div>
                      <p className="font-extrabold text-slate-900">Lingkaran Merah (Inti)</p>
                      <p className="text-slate-600">Zona radius bahaya langsung kawah</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs">
                    <span className="h-4 w-4 shrink-0 rounded-full border-2 border-dashed border-amber-600 bg-amber-400/25" />
                    <div>
                      <p className="font-extrabold text-slate-900">Lingkaran Oranye &amp; Biru</p>
                      <p className="text-slate-600">Zona terdampak menengah &amp; pantauan luas</p>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs">
                    <span className="h-4 w-4 shrink-0 rounded-sm border border-amber-700 bg-amber-400/50" />
                    <div>
                      <p className="font-extrabold text-slate-900">Kerucut Sebaran Abu</p>
                      <p className="text-slate-600">Zona abu pekat, sedang &amp; sebaran angin</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs">
                    <span className="w-5 shrink-0 border-t-2 border-dashed border-orange-600" />
                    <div>
                      <p className="font-extrabold text-slate-900">Panah Arah Mata Angin</p>
                      <p className="text-slate-600">Arah real-time bertiupnya abu vulkanik</p>
                    </div>
                  </div>
                </>
              )}

              <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs">
                <span className="h-4 w-4 shrink-0 rounded-md bg-emerald-600" />
                <div>
                  <p className="font-extrabold text-slate-900">Pin Posko Aman</p>
                  <p className="text-slate-600">Titik kumpul aman di luar zona bahaya</p>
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
                <span className="h-4 w-4 shrink-0 rounded-full bg-rose-600" />
                <div>
                  <p className="font-extrabold text-slate-900">Radar Keluarga</p>
                  <p className="text-slate-600">Titik rumah orang tua / anggota keluarga</p>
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
          {/* MODE-AWARE IMPACT & EVACUATION PANEL */}
          {mapEvacPlan && (
            <div className="glass-card rounded-3xl border-2 border-emerald-300/80 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                      mapViewMode === 'radius'
                        ? 'bg-rose-100 text-rose-900'
                        : 'bg-amber-100 text-amber-950'
                    }`}
                  >
                    {mapViewMode === 'radius' ? (
                      <>
                        <CircleDot className="h-3.5 w-3.5" />
                        <span>Jangkauan Bulat Terdampak</span>
                      </>
                    ) : (
                      <>
                        <Wind className="h-3.5 w-3.5" />
                        <span>Arah Mata Angin Abu Real-Time</span>
                      </>
                    )}
                  </span>
                  <h2 className="mt-2 text-lg font-extrabold text-slate-900">
                    G. {mapEvacPlan.volcanoName}
                  </h2>
                </div>
                <span className="rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                  {mapEvacPlan.userDistFromVolcano} km
                </span>
              </div>

              {mapViewMode === 'radius' ? (
                <div className="mt-3 space-y-2 text-xs">
                  <div className="grid grid-cols-3 gap-1.5 text-center">
                    <div className="rounded-xl border border-rose-200 bg-rose-50/90 p-2">
                      <p className="font-extrabold text-rose-900">{mapEvacPlan.dangerRadiusKm} km</p>
                      <p className="text-[10px] font-bold text-rose-700">Inti Bahaya</p>
                    </div>
                    <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-2">
                      <p className="font-extrabold text-amber-900">{mapEvacPlan.bufferRadiusKm} km</p>
                      <p className="text-[10px] font-bold text-amber-700">Menengah</p>
                    </div>
                    <div className="rounded-xl border border-sky-200 bg-sky-50/90 p-2">
                      <p className="font-extrabold text-sky-900">{mapEvacPlan.watchRadiusKm} km</p>
                      <p className="text-[10px] font-bold text-sky-700">Pantauan Luas</p>
                    </div>
                  </div>
                  <div
                    className={`rounded-2xl border p-3 font-bold ${
                      mapEvacPlan.userInDangerRadius
                        ? 'border-rose-300 bg-rose-50 text-rose-950'
                        : mapEvacPlan.userInBufferRadius
                          ? 'border-amber-300 bg-amber-50 text-amber-950'
                          : mapEvacPlan.userInWatchRadius
                            ? 'border-sky-300 bg-sky-50 text-sky-950'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-950'
                    }`}
                  >
                    {mapEvacPlan.userInDangerRadius
                      ? `Titik berada DI DALAM radius bahaya inti (${mapEvacPlan.dangerRadiusKm} km). Segera menuju posko aman!`
                      : mapEvacPlan.userInBufferRadius
                        ? `Titik berada pada jangkauan terdampak menengah (≤${mapEvacPlan.bufferRadiusKm} km). Tetap siaga.`
                        : mapEvacPlan.userInWatchRadius
                          ? `Titik berada pada zona pantauan terdampak luas (≤${mapEvacPlan.watchRadiusKm} km).`
                          : `Titik berada di luar jangkauan bulat terdampak utama (> ${mapEvacPlan.watchRadiusKm} km).`}
                  </div>
                </div>
              ) : (
                <>
                  <div className="mt-3 rounded-2xl bg-slate-50 p-3 text-xs text-slate-700">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-slate-900">
                        Angin dari {mapEvacPlan.windFromLabel} ({mapEvacPlan.windSpeedKmh} km/jam)
                      </p>
                      {demoMode === 'live' && (
                        <button
                          type="button"
                          onClick={handleRefreshWindNow}
                          disabled={windRefreshing}
                          className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-extrabold text-sky-700 hover:underline disabled:opacity-50"
                        >
                          <RefreshCw className={`h-3 w-3 ${windRefreshing ? 'animate-spin' : ''}`} />
                          <span>Live</span>
                        </button>
                      )}
                    </div>
                    <p className="mt-0.5">
                      Abu vulkanik bergerak ke <b>{mapEvacPlan.plumeToLabel}</b> ({Math.round(mapEvacPlan.plumeBearing)}°) hingga ±{mapEvacPlan.ashLengthKm} km.{' '}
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
                </>
              )}

              <div className="mt-3 space-y-2">
                {availableShelters.map((s) => {
                  const isSelected = selectedShelter?.id === s.id
                  const statusLabel = s.isUpwindSafe ? 'AMAN' : s.inAshCone ? 'SEARAH ABU' : 'WASPADA'
                  const cardStyle = isSelected
                    ? s.isUpwindSafe
                      ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-100'
                      : s.inAshCone
                        ? 'border-rose-500 bg-rose-50 ring-2 ring-rose-100'
                        : 'border-amber-500 bg-amber-50 ring-2 ring-amber-100'
                    : s.isUpwindSafe
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : s.inAshCone
                        ? 'border-rose-200 bg-rose-50/50'
                        : 'border-amber-200 bg-amber-50/50'

                  return (
                    <div
                      key={s.id}
                      className={`cursor-pointer rounded-2xl border p-3 text-xs transition-all duration-200 hover:scale-[1.01] hover:shadow-md ${cardStyle}`}
                    >
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleSelectShelter(s)}
                        className="w-full cursor-pointer text-left"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-extrabold text-slate-900">{s.name}</p>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                              s.isUpwindSafe
                                ? 'bg-emerald-700 text-white'
                                : s.inAshCone
                                  ? 'bg-rose-700 text-white'
                                  : 'bg-amber-600 text-white'
                            }`}
                          >
                            {isSelected ? 'DIPILIH · ' : ''}{statusLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600">
                          {s.distFromUser} km ke {s.moveDirection} · ±{s.motorMins} mnt motor / {s.walkMins} mnt jalan
                        </p>
                        <p className="mt-0.5 flex items-center justify-between gap-2 font-semibold text-slate-700">
                          <span>{s.windStatusLabel}</span>
                          <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                        </p>
                      </button>
                      {isSelected && (
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className={`mt-2 inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1 font-extrabold text-white ${
                            s.isUpwindSafe
                              ? 'bg-emerald-700 hover:bg-emerald-600'
                              : s.inAshCone
                                ? 'bg-rose-700 hover:bg-rose-600'
                                : 'bg-amber-700 hover:bg-amber-600'
                          }`}
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          <span>Buka Rute Google Maps</span>
                        </a>
                      )}
                    </div>
                  )
                })}
              </div>

              <div className="mt-3">
                <button
                  onClick={handleSpeakEvac}
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white hover:bg-sky-600"
                >
                  {speakingEvac ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  <span>{speakingEvac ? 'Stop Suara' : 'Panduan Suara'}</span>
                </button>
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
                  <button
                    type="button"
                    onClick={handleSaveLocation}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 px-4 py-2.5 text-sm font-extrabold text-white shadow-md shadow-rose-700/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98]"
                  >
                    <HeartHandshake className="h-4 w-4" />
                    <span>Simpan ke Radar Keluarga</span>
                  </button>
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
              {savedLocations.length === 0 ? (
                <p className="text-xs leading-relaxed text-slate-500">
                  Belum ada lokasi tersimpan. Pilih titik pada peta, lalu simpan ke Radar Keluarga.
                </p>
              ) : (
                savedLocations.map((loc) => (
                  <div
                    key={loc.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/75 bg-white/70 px-3 py-2.5 text-xs shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setFlyTo([loc.lat, loc.lng])
                        setShowFamily(true)
                      }}
                      className="min-w-0 flex-1 text-left transition-colors hover:text-sky-800"
                    >
                      <p className="truncate font-bold text-slate-900">{loc.name}</p>
                      <p className={`mt-0.5 font-bold ${
                        loc.statusLabel.startsWith('BAHAYA')
                          ? 'text-rose-700'
                          : loc.statusLabel.startsWith('WASPADA')
                            ? 'text-amber-700'
                            : loc.statusLabel === 'Jarak belum tersedia'
                              ? 'text-slate-500'
                              : 'text-emerald-700'
                      }`}>
                        {loc.statusLabel}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                        {loc.distanceKm === null
                          ? 'Jarak gunung terdekat tidak tersedia'
                          : `${loc.distanceKm} km ke G. ${loc.nearestVolcanoName || 'terdekat'}`}
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus ${loc.name} dari Radar Keluarga`}
                      onClick={() => handleDeleteSavedLocation(loc.id)}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-rose-600 transition-colors hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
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