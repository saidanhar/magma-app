import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FALLBACK_VOLCANOES } from '../data/fallbackData'
import { getVolcanoList } from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { DEFAULT_FAMILY_MEMBERS, DEFAULT_USER_COORDS, DEMO_SCENARIOS } from '../lib/scenarios'
import {
  computeWindAwareEvacuation,
  distanceKm,
  fetchWindForPoint,
  isPointInAshCone,
  windPlumeBearing,
} from '../lib/windRouting'
import {
  buildVoiceMessage,
  playGentleSiren,
  speakGuidance,
  stopSiren,
  stopSpeech,
} from '../lib/voiceAlert'
import { SigapContext } from './useSigap'

const FAMILY_STORAGE_KEY = 'sigap_family_radar_v1'
const VOICE_AUTO_STORAGE_KEY = 'sigap_voice_auto_v1'
const MEDICAL_ID_STORAGE_KEY = 'sigap_medical_id_v1'
const SAFE_REPORTS_STORAGE_KEY = 'sigap_safe_reports_v1'

const DEFAULT_MEDICAL_ID = {
  enabled: true,
  name: 'Ibu Siti Aminah (68 thn)',
  bloodType: 'O+',
  conditions: 'Asma & Hipertensi ringan',
  emergencyContact: '0812-3456-7890 (Anak — Rantau)',
  notes: 'Membutuhkan masker N95, inhaler, dan pendampingan evakuasi cepat.',
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

export function SigapProvider({ children }) {
  const [userCoords, setUserCoords] = useState(DEFAULT_USER_COORDS)
  const [gpsState, setGpsState] = useState(() => {
    const supported = typeof navigator !== 'undefined' && Boolean(navigator.geolocation)
    return {
      status: supported ? 'detecting' : 'unsupported',
      accuracy: null,
      updatedAt: null,
      message: supported
        ? 'Mendeteksi lokasi GPS Anda secara otomatis...'
        : 'Browser belum mendukung deteksi GPS otomatis.',
    }
  })
  const lastGpsRef = useRef(null)
  const [demoMode, setDemoMode] = useState('live')
  const [demoPanelOpen, setDemoPanelOpen] = useState(false)
  const [familyList, setFamilyList] = useState(() => {
    const loaded = loadJson(FAMILY_STORAGE_KEY, DEFAULT_FAMILY_MEMBERS)
    return Array.isArray(loaded) ? loaded : DEFAULT_FAMILY_MEMBERS
  })
  const [medicalId, setMedicalId] = useState(() => {
    const loaded = loadJson(MEDICAL_ID_STORAGE_KEY, DEFAULT_MEDICAL_ID)
    return loaded && typeof loaded === 'object' ? { ...DEFAULT_MEDICAL_ID, ...loaded } : DEFAULT_MEDICAL_ID
  })
  const [safeReports, setSafeReports] = useState(() => {
    const loaded = loadJson(SAFE_REPORTS_STORAGE_KEY, [])
    return Array.isArray(loaded) ? loaded : []
  })
  const [voiceAuto, setVoiceAuto] = useState(() => localStorage.getItem(VOICE_AUTO_STORAGE_KEY) === '1')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [sirenActive, setSirenActive] = useState(false)
  const [darkEmergencyMode, setDarkEmergencyMode] = useState(false)
  const [liveWind, setLiveWind] = useState({
    windFromDeg: 120,
    windSpeedKmh: 16,
    plumeBearing: 300,
    source: 'Memuat angin...',
  })

  const volcanoListRes = useAsync(getVolcanoList, [])
  const baseVolcanoes = useMemo(
    () =>
      Array.isArray(volcanoListRes.data) && volcanoListRes.data.length > 0
        ? volcanoListRes.data
        : FALLBACK_VOLCANOES,
    [volcanoListRes.data],
  )

  const applyGpsPosition = useCallback((pos) => {
    const la = Number(pos.coords.latitude.toFixed(5))
    const ln = Number(pos.coords.longitude.toFixed(5))
    if (!Number.isFinite(la) || !Number.isFinite(ln)) return
    const accuracy = Number.isFinite(pos.coords.accuracy) ? Math.round(pos.coords.accuracy) : null
    const nowIso = new Date().toISOString()

    setGpsState({
      status: 'active',
      accuracy,
      updatedAt: nowIso,
      message: accuracy
        ? `Lokasi GPS terdeteksi otomatis (akurasi ±${accuracy} m).`
        : 'Lokasi GPS terdeteksi otomatis.',
    })

    const prev = lastGpsRef.current
    if (!prev || Math.abs(prev.lat - la) > 0.0004 || Math.abs(prev.lng - ln) > 0.0004) {
      lastGpsRef.current = { lat: la, lng: ln }
      setUserCoords({
        lat: la,
        lng: ln,
        label: 'Lokasi GPS Anda saat ini (Otomatis)',
      })
    }
  }, [])

  const handleGpsError = useCallback((err) => {
    const isDenied = err?.code === 1
    setGpsState((prev) => {
      if (prev.status === 'active') return prev
      return {
        status: isDenied ? 'denied' : 'error',
        accuracy: null,
        updatedAt: null,
        message: isDenied
          ? 'Izin GPS belum aktif — menampilkan lokasi contoh. Aktifkan izin lokasi di browser atau ketuk titik di Peta.'
          : 'Sinyal GPS belum tersedia — menampilkan lokasi contoh.',
      }
    })
  }, [])

  const requestGpsRefresh = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return
    setGpsState((prev) => ({
      ...prev,
      status: 'detecting',
      message: 'Mendeteksi ulang lokasi GPS secara otomatis...',
    }))
    navigator.geolocation.getCurrentPosition(applyGpsPosition, handleGpsError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 15000,
    })
  }, [applyGpsPosition, handleGpsError])

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return undefined
    const opts = { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    navigator.geolocation.getCurrentPosition(applyGpsPosition, handleGpsError, opts)
    const watchId = navigator.geolocation.watchPosition(applyGpsPosition, handleGpsError, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 30000,
    })
    return () => navigator.geolocation.clearWatch(watchId)
  }, [applyGpsPosition, handleGpsError])

  const activeScenario = DEMO_SCENARIOS[demoMode] || DEMO_SCENARIOS.live
  const effectiveCoords = activeScenario.coords || userCoords

  useEffect(() => {
    try {
      localStorage.setItem(FAMILY_STORAGE_KEY, JSON.stringify(familyList))
    } catch {
      // ignore
    }
  }, [familyList])

  useEffect(() => {
    try {
      localStorage.setItem(MEDICAL_ID_STORAGE_KEY, JSON.stringify(medicalId))
    } catch {
      // ignore
    }
  }, [medicalId])

  useEffect(() => {
    try {
      localStorage.setItem(SAFE_REPORTS_STORAGE_KEY, JSON.stringify(safeReports))
    } catch {
      // ignore
    }
  }, [safeReports])

  useEffect(() => {
    try {
      localStorage.setItem(VOICE_AUTO_STORAGE_KEY, voiceAuto ? '1' : '0')
    } catch {
      // ignore
    }
  }, [voiceAuto])

  useEffect(() => {
    if (demoMode !== 'live') return
    let cancelled = false
    fetchWindForPoint(effectiveCoords.lat, effectiveCoords.lng).then((w) => {
      if (!cancelled) setLiveWind(w)
    })
    return () => {
      cancelled = true
    }
  }, [demoMode, effectiveCoords.lat, effectiveCoords.lng])

  const effectiveVolcanoes = useMemo(() => {
    if (!activeScenario.volcanoOverride) return baseVolcanoes
    const ov = activeScenario.volcanoOverride
    const exists = baseVolcanoes.some((v) => v.ga_code === ov.ga_code)
    if (!exists) return [ov, ...baseVolcanoes]
    return baseVolcanoes.map((v) => (v.ga_code === ov.ga_code ? { ...v, ...ov } : v))
  }, [baseVolcanoes, activeScenario])

  const effectiveWind = useMemo(() => {
    if (activeScenario.windOverride) {
      return {
        ...activeScenario.windOverride,
        plumeBearing: windPlumeBearing(activeScenario.windOverride.windFromDeg),
      }
    }
    return liveWind
  }, [activeScenario, liveWind])

  const primaryVolcano = useMemo(() => {
    if (activeScenario.volcanoOverride) return activeScenario.volcanoOverride
    const ranked = effectiveVolcanoes
      .map((v) => ({
        ...v,
        distanceKm: Number(distanceKm(effectiveCoords.lat, effectiveCoords.lng, v.ga_lat_gapi, v.ga_lon_gapi).toFixed(1)),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
    return ranked[0] || FALLBACK_VOLCANOES[0]
  }, [activeScenario, effectiveVolcanoes, effectiveCoords.lat, effectiveCoords.lng])

  const evacuationPlan = useMemo(
    () =>
      computeWindAwareEvacuation({
        userLat: effectiveCoords.lat,
        userLng: effectiveCoords.lng,
        volcano: primaryVolcano,
        windFromDeg: effectiveWind.windFromDeg,
        windSpeedKmh: effectiveWind.windSpeedKmh,
      }),
    [effectiveCoords.lat, effectiveCoords.lng, primaryVolcano, effectiveWind],
  )

  const evaluatedFamily = useMemo(() => {
    return familyList.map((member) => {
      const ranked = effectiveVolcanoes
        .map((v) => ({
          ...v,
          distKm: Number(distanceKm(member.lat, member.lng, v.ga_lat_gapi, v.ga_lon_gapi).toFixed(1)),
        }))
        .sort((a, b) => a.distKm - b.distKm)

      const nearest = ranked[0]
      const radiusKm = Number(nearest?.radiusKm || (nearest?.ga_status >= 4 ? 7 : nearest?.ga_status >= 3 ? 5 : 3))
      const isWindTarget =
        nearest &&
        nearest.ga_code === primaryVolcano?.ga_code &&
        isPointInAshCone(
          member.lat,
          member.lng,
          nearest.ga_lat_gapi,
          nearest.ga_lon_gapi,
          effectiveWind.plumeBearing,
          25,
          30,
        )

      const inDangerRadius = nearest ? nearest.distKm <= radiusKm + (nearest.ga_status >= 3 ? 2 : 0) : false
      const nearActive = nearest ? nearest.ga_status >= 3 && nearest.distKm <= 15 : false

      let riskLevel = 'aman'
      let statusLabel = 'Aman Terpantau'
      let alertReason = `Berjarak ${nearest?.distKm ?? '-'} km dari G. ${nearest?.ga_nama_gapi || '-'}`

      if (nearest && ((nearest.ga_status >= 4 && nearest.distKm <= radiusKm + 3) || (inDangerRadius && nearest.ga_status >= 3))) {
        riskLevel = 'bahaya'
        statusLabel = 'BAHAYA — Radius Erupsi'
        alertReason = `G. ${nearest.ga_nama_gapi} berstatus ${nearest.ga_status === 4 ? 'Level IV (Awas)' : 'Level III (Siaga)'} dalam jarak ${nearest.distKm} km${isWindTarget ? ' & searah angin abu!' : '!'}`
      } else if (isWindTarget && nearest && nearest.ga_status >= 2 && nearest.distKm <= 25) {
        riskLevel = 'waspada'
        statusLabel = 'WASPADA — Jalur Abu Vulkanik'
        alertReason = `Arah angin membawa sebaran abu G. ${nearest.ga_nama_gapi} menuju rumah keluarga (${nearest.distKm} km).`
      } else if (nearActive) {
        riskLevel = 'waspada'
        statusLabel = 'WASPADA — Pantau Ketat'
        alertReason = `Berjarak ${nearest.distKm} km dari G. ${nearest.ga_nama_gapi} (Level ${nearest.ga_status}).`
      }

      return {
        ...member,
        nearestVolcano: nearest,
        distanceKm: nearest?.distKm ?? null,
        isWindTarget: Boolean(isWindTarget),
        riskLevel,
        statusLabel,
        alertReason,
      }
    })
  }, [familyList, effectiveVolcanoes, primaryVolcano, effectiveWind.plumeBearing])

  const familyAlerts = useMemo(
    () => evaluatedFamily.filter((f) => f.riskLevel === 'bahaya' || f.riskLevel === 'waspada'),
    [evaluatedFamily],
  )

  const addFamilyMember = useCallback((member) => {
    const newItem = {
      id: `fam-${Date.now()}`,
      name: String(member.name || 'Rumah Keluarga').trim(),
      relation: member.relation || 'Orang Tua',
      lat: Number(Number(member.lat).toFixed(5)),
      lng: Number(Number(member.lng).toFixed(5)),
      phone: String(member.phone || '').trim(),
      isSample: false,
    }
    setFamilyList((prev) => [newItem, ...prev])
    return newItem
  }, [])

  const removeFamilyMember = useCallback((id) => {
    setFamilyList((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const updateMedicalId = useCallback((nextData) => {
    setMedicalId((prev) => ({ ...prev, ...nextData }))
  }, [])

  const recordSafeReport = useCallback((report) => {
    const entry = {
      id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      actionType: report.actionType || 'WhatsApp',
      statusLabel: report.statusLabel || 'AMAN',
      volcanoName: report.volcanoName || 'Gunung Api Terdekat',
      level: Number(report.level || 1),
      distanceKm: report.distanceKm ?? null,
      lat: Number(report.lat),
      lng: Number(report.lng),
      region: report.region || '',
      message: report.message || '',
    }
    setSafeReports((prev) => [entry, ...prev].slice(0, 50))
    return entry
  }, [])

  const clearSafeReports = useCallback(() => {
    setSafeReports([])
  }, [])

  const speakCurrentStatus = useCallback(
    (customOverride = null) => {
      const targetVol = customOverride?.volcanoOverride || primaryVolcano
      const targetPlan = customOverride?.evacuationPlan || evacuationPlan
      const targetAlerts = customOverride?.familyAlertCount ?? familyAlerts.length
      const msg = buildVoiceMessage({
        volcanoName: targetVol?.ga_nama_gapi,
        level: targetVol?.ga_status || 1,
        distanceKm: targetVol?.distanceKm ?? targetPlan?.userDistFromVolcano,
        windInAshCone: targetPlan?.userInAshCone,
        plumeToLabel: targetPlan?.plumeToLabel,
        bestShelter: targetPlan?.bestShelter,
        familyAlertCount: targetAlerts,
      })

      speakGuidance(msg, {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      })
    },
    [primaryVolcano, evacuationPlan, familyAlerts.length],
  )

  const stopAllAudio = useCallback(() => {
    stopSpeech()
    stopSiren()
    setIsSpeaking(false)
    setSirenActive(false)
  }, [])

  const selectDemoScenario = useCallback(
    (scenarioId) => {
      const target = DEMO_SCENARIOS[scenarioId] || DEMO_SCENARIOS.live
      setDemoMode(target.id)
      stopAllAudio()

      if (target.id === 'live') {
        return
      }

      const targetPlume = windPlumeBearing(target.windOverride.windFromDeg)
      const scenarioAlerts = familyList.filter((m) => {
        const d = distanceKm(m.lat, m.lng, target.volcanoOverride.ga_lat_gapi, target.volcanoOverride.ga_lon_gapi)
        const inCone = isPointInAshCone(
          m.lat,
          m.lng,
          target.volcanoOverride.ga_lat_gapi,
          target.volcanoOverride.ga_lon_gapi,
          targetPlume,
          25,
          30,
        )
        return (target.volcanoOverride.ga_status >= 3 && d <= 15) || (inCone && d <= 25)
      }).length

      const plan = computeWindAwareEvacuation({
        userLat: target.coords.lat,
        userLng: target.coords.lng,
        volcano: target.volcanoOverride,
        windFromDeg: target.windOverride.windFromDeg,
        windSpeedKmh: target.windOverride.windSpeedKmh,
      })

      if (target.id === 'kritis') {
        playGentleSiren({ cycles: 3 })
        setSirenActive(true)
        setTimeout(() => setSirenActive(false), 3800)

        const msg = buildVoiceMessage({
          volcanoName: target.volcanoOverride.ga_nama_gapi,
          level: target.volcanoOverride.ga_status,
          distanceKm: target.volcanoOverride.distanceKm,
          windInAshCone: plan?.userInAshCone,
          plumeToLabel: plan?.plumeToLabel,
          bestShelter: plan?.bestShelter,
          familyAlertCount: scenarioAlerts,
        })
        setTimeout(() => {
          speakGuidance(msg, {
            onStart: () => setIsSpeaking(true),
            onEnd: () => setIsSpeaking(false),
          })
        }, 650)
      } else if (target.id === 'waspada' || voiceAuto) {
        const msg = buildVoiceMessage({
          volcanoName: target.volcanoOverride.ga_nama_gapi,
          level: target.volcanoOverride.ga_status,
          distanceKm: target.volcanoOverride.distanceKm,
          windInAshCone: plan?.userInAshCone,
          plumeToLabel: plan?.plumeToLabel,
          bestShelter: plan?.bestShelter,
          familyAlertCount: scenarioAlerts,
        })
        speakGuidance(msg, {
          onStart: () => setIsSpeaking(true),
          onEnd: () => setIsSpeaking(false),
        })
      }
    },
    [stopAllAudio, voiceAuto, familyList],
  )

  const value = {
    userCoords,
    setUserCoords,
    effectiveCoords,
    gpsState,
    requestGpsRefresh,
    demoMode,
    activeScenario,
    demoPanelOpen,
    setDemoPanelOpen,
    selectDemoScenario,
    effectiveVolcanoes,
    primaryVolcano,
    effectiveWind,
    evacuationPlan,
    familyList,
    evaluatedFamily,
    familyAlerts,
    addFamilyMember,
    removeFamilyMember,
    medicalId,
    updateMedicalId,
    safeReports,
    recordSafeReport,
    clearSafeReports,
    voiceAuto,
    setVoiceAuto,
    isSpeaking,
    sirenActive,
    speakCurrentStatus,
    stopAllAudio,
    darkEmergencyMode,
    setDarkEmergencyMode,
  }

  return <SigapContext.Provider value={value}>{children}</SigapContext.Provider>
}
