import { buildSigapSafetyFallback, resolveFallback } from '../data/fallbackData'

export const API_BASE = (import.meta.env.VITE_API_BASE || '/api').replace(/\/+$/, '')

export const WMS_URL = `${API_BASE}/public/geohazard/map-layer/wms`

const FORCE_DUMMY = import.meta.env.VITE_USE_DUMMY === 'true'
let backendDownUntil = 0

function buildQuery(params = {}) {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
  }
  const s = qs.toString()
  return s ? `?${s}` : ''
}

export class ApiUnavailableError extends Error {
  constructor(message, { status, lastUpdatedAt, reason } = {}) {
    super(message || 'Data tidak tersedia')
    this.name = 'ApiUnavailableError'
    this.status = status
    this.lastUpdatedAt = lastUpdatedAt || null
    this.reason = reason || null
  }
}

async function fetchJson(path, params, options = {}) {
  const tryFallback = () => {
    const fb = resolveFallback(path, params, options)
    if (fb !== null && fb !== undefined) {
      return { data: fb, fetchedAt: new Date().toISOString(), isFallback: true }
    }
    return null
  }

  if (FORCE_DUMMY || Date.now() < backendDownUntil) {
    const fbRes = tryFallback()
    if (fbRes) return fbRes
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 2800)

  try {
    const res = await fetch(`${API_BASE}${path}${buildQuery(params)}`, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'X-Sigap-Ui': '1',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
    })
    clearTimeout(timer)

    const lastUpdatedHeader = res.headers.get('X-Magma-Last-Updated')
    const text = await res.text()
    let payload
    try {
      payload = text ? JSON.parse(text) : null
    } catch {
      payload = null
    }

    if (!res.ok || !payload || payload?.available === false) {
      if (res.status >= 500 || !payload) {
        backendDownUntil = Date.now() + 30000
      }
      const fbRes = tryFallback()
      if (fbRes) return fbRes

      throw new ApiUnavailableError('Data tidak tersedia', {
        status: res.status,
        lastUpdatedAt: payload?.lastUpdatedAt || lastUpdatedHeader || null,
        reason: payload?.reason || payload?.message || null,
      })
    }

    return {
      data: payload,
      fetchedAt: lastUpdatedHeader || null,
    }
  } catch (err) {
    clearTimeout(timer)
    backendDownUntil = Date.now() + 30000
    const fbRes = tryFallback()
    if (fbRes) return fbRes
    if (err instanceof ApiUnavailableError) throw err
    throw new ApiUnavailableError('Data tidak tersedia', { reason: err?.message })
  }
}

async function getData(path, params) {
  const res = await fetchJson(path, params)
  return res.data
}

// =========================================================
// SIGAP Aggregated, BMKG, & System Endpoints
// =========================================================
export const getSigapSafety = async (lat, lng) => {
  const res = await getData('/system/sigap/safety', { lat, lng })
  const fb = buildSigapSafetyFallback(lat, lng)
  return {
    ...res,
    location: res?.location?.available && res?.location?.data ? res.location : fb.location,
    volcanoList: res?.volcanoList?.available && res?.volcanoList?.nearest ? res.volcanoList : fb.volcanoList,
    bmkg: res?.bmkg?.available && res?.bmkg?.latest ? res.bmkg : fb.bmkg,
  }
}

export const getMapVolcanoes = async () => {
  const res = await getData('/system/map/volcanoes')
  if (!res?.available || !Array.isArray(res?.volcanoes) || res.volcanoes.length === 0) {
    return resolveFallback('/system/map/volcanoes')
  }
  return res
}

export const getHistory = () => getData('/system/history')
export const recordLocationHistory = (payload) =>
  fetchJson('/system/history/location', {}, { method: 'POST', body: JSON.stringify(payload) }).then((r) => r.data)
export const clearLocationHistory = () =>
  fetchJson('/system/history/location', {}, { method: 'DELETE' }).then((r) => r.data)
export const getBmkgEarthquakes = async () => {
  const res = await getData('/system/bmkg/gempa')
  if (!res?.available || !res?.latest) return resolveFallback('/system/bmkg/gempa')
  return res
}
export const getSystemStatus = () => getData('/system/status')

export const loginStakeholderServer = async ({ app_id = '', secret_key = '' } = {}) => {
  const res = await fetch(`${API_BASE}/login/stakeholder`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...(app_id ? { app_id } : {}),
      ...(secret_key ? { secret_key } : {}),
    }),
  })
  const text = await res.text()
  let payload
  try {
    payload = text ? JSON.parse(text) : null
  } catch {
    payload = null
  }
  return { ok: res.ok, status: res.status, data: payload }
}

export const getWatchlist = () => getData('/system/watchlist')
export const addWatchLocation = (payload) =>
  fetchJson('/system/watchlist/location', {}, { method: 'POST', body: JSON.stringify(payload) }).then((r) => r.data)
export const removeWatchLocation = (id) =>
  fetchJson(`/system/watchlist/location/${encodeURIComponent(id)}`, {}, { method: 'DELETE' }).then((r) => r.data)

// Notifications / Web Push
export const getPushStatus = () => getData('/system/notifications/status')
export const subscribePush = (subscription) =>
  fetchJson('/system/notifications/subscribe', {}, { method: 'POST', body: JSON.stringify(subscription) }).then(
    (r) => r.data,
  )
export const unsubscribePush = (endpoint) =>
  fetchJson('/system/notifications/unsubscribe', {}, { method: 'POST', body: JSON.stringify({ endpoint }) }).then(
    (r) => r.data,
  )
export const triggerNotificationCheck = () =>
  fetchJson('/system/notifications/check-now', {}, { method: 'POST' }).then((r) => r.data)

// =========================================================
// 1. Status & Informasi
// =========================================================
export const getPressReleases = (params) => getData('/v2/press-release', params)
export const getPressReleaseDetail = (route) => getData(`/v2/press-release/${encodeURIComponent(route)}`)
export const getVolcanoList = () => getData('/v2/volcano/list')
export const getVolcanoStatus = () => getData('/v2/volcano/list/status')
export const getVolcanoStatusDate = () => getData('/v2/volcano/list/status-date')
export const getHighlights = () => getData('/v2/home/esdm')

// =========================================================
// 2. Gunung Api > VAR, VEN, VONA, Visual, Seismik
// =========================================================
export const getVarLatestAll = () => getData('/v2/volcano/var')
export const getVarByVolcano = (code, page = 1) => getData(`/v2/volcano/var/${encodeURIComponent(code)}`, { page })
export const getVarDetail = (code, noticenumber) =>
  getData(`/v2/volcano/var/${encodeURIComponent(code)}/${encodeURIComponent(noticenumber)}`)
export const filterVar = (params) => getData('/v2/volcano/var/filter', params)

export const getVenList = (page = 1) => getData('/v2/volcano/ven', { page })
export const getVenLatest = () => getData('/v2/volcano/ven/latest')
export const getVenDetail = (id) => getData(`/v2/volcano/ven/${encodeURIComponent(id)}`)
export const filterVen = (params) => getData('/v2/volcano/ven/filter', params)

export const getVonaList = (page = 1) => getData('/v2/volcano/vona', { page })
export const getVonaLatest = () => getData('/v2/volcano/vona/latest')
export const getVonaDetail = (uuid) => getData(`/v2/volcano/vona/${encodeURIComponent(uuid)}`)
export const filterVona = (params) => getData('/v2/volcano/vona/filter', params)

export const getVisualCameras = (params) => getData('/v2/volcano/visual', params)
export const getVisualDetail = (id) => getData(`/v2/volcano/visual/${encodeURIComponent(id)}/detail`)

export const getHelicorders = (params) => getData('/v2/volcano/helicorder', params)
export const getHelicorderDetail = (scnl) => getData(`/v2/volcano/helicorder/${encodeURIComponent(scnl)}/detail`)

// =========================================================
// 3. Gerakan Tanah & Gempa Bumi
// =========================================================
export const getGroundMovements = (page = 1) => getData('/v2/ground-movement', { page })
export const getGroundMovementLatest = () => getData('/v2/ground-movement/latest')
export const getGroundMovementDetail = (id) => getData(`/v2/ground-movement/${encodeURIComponent(id)}`)
export const filterGroundMovement = (params) => getData('/v2/ground-movement/filter', params)

export const getEarthquakes = (page = 1) => getData('/v2/earthquake-tsunami', { page })
export const getEarthquakeLatest = () => getData('/v2/earthquake-tsunami/latest')
export const getEarthquakeDetail = (id) => getData(`/v2/earthquake-tsunami/${encodeURIComponent(id)}`)
export const filterEarthquake = (params) => getData('/v2/earthquake-tsunami/filter', params)

// =========================================================
// 4. Geohazard Dashboard & Wilayah Administratif
// =========================================================
export const getDashboardVolcanoes = () => getData('/v2/geohazard-dashboard/gunung-api')
export const getDashboardRektek = () => getData('/v2/geohazard-dashboard/rektek')
export const getDashboardStatistics = (period = 1) => getData('/v2/geohazard-dashboard/statistics', { period })

export const getProvinces = () => getData('/v2/area/provinces')
export const getCities = (provinceId) => getData(`/v2/area/provinces/${encodeURIComponent(provinceId)}/cities`)
export const getDistricts = (cityId) => getData(`/v2/area/cities/${encodeURIComponent(cityId)}/districts`)

// =========================================================
// 5. Geospatial API (Publik)
// =========================================================
export const getLocationHazard = async (lat, lng) => {
  const res = await getData('/public/geohazard/my-location', { lat, lng })
  return res.data
}
export const getMapLayers = () => getData('/public/geohazard/map-layer/layers')
