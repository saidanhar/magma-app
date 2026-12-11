export const API_BASE = (import.meta.env.VITE_API_BASE || '/api').replace(/\/+$/, '')

export const WMS_URL = `${API_BASE}/public/geohazard/map-layer/wms`

function buildQuery(params = {}) {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
  }
  const s = qs.toString()
  return s ? `?${s}` : ''
}

function errorMessage(status, payload) {
  if (payload?.message) return payload.message
  if (status === 400) return 'Parameter permintaan tidak valid'
  if (status === 401) return 'Akses ditolak (token tidak valid atau kedaluwarsa)'
  if (status === 403) return 'Akses ditolak (akun tidak aktif)'
  if (status === 404) return 'Data tidak ditemukan'
  if (status === 429) return 'Terlalu banyak permintaan, coba lagi sebentar'
  return `Permintaan gagal (kode ${status})`
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  })
  const text = await res.text()
  let payload
  try {
    payload = text ? JSON.parse(text) : null
  } catch {
    payload = { message: text }
  }
  if (!res.ok) {
    throw new Error(errorMessage(res.status, payload))
  }
  return {
    data: payload,
    source: res.headers.get('X-Magma-Source') || 'api',
  }
}

async function getJson(path, params) {
  const { data } = await request(`${path}${buildQuery(params)}`)
  return data
}

// =========================================================
// System / Backend Manager
// =========================================================
export const getSystemStatus = () => getJson('/system/status')
export const setSystemMode = (mode) =>
  request('/system/mode', { method: 'POST', body: JSON.stringify({ mode }) }).then((r) => r.data)
export const saveSystemAuth = (body) =>
  request('/system/auth/token', { method: 'POST', body: JSON.stringify(body) }).then((r) => r.data)
export const clearSystemAuth = () =>
  request('/system/auth/token', { method: 'DELETE' }).then((r) => r.data)
export const clearSystemCache = () =>
  request('/system/cache/clear', { method: 'POST' }).then((r) => r.data)

export const getWatchlist = () => getJson('/system/watchlist')
export const toggleWatchVolcano = (code) =>
  request('/system/watchlist/volcano', { method: 'POST', body: JSON.stringify({ code }) }).then((r) => r.data)
export const addWatchLocation = (payload) =>
  request('/system/watchlist/location', { method: 'POST', body: JSON.stringify(payload) }).then((r) => r.data)
export const removeWatchLocation = (id) =>
  request(`/system/watchlist/location/${encodeURIComponent(id)}`, { method: 'DELETE' }).then((r) => r.data)
export const getExportUrl = (dataset, format = 'csv') =>
  `${API_BASE}/system/export/${encodeURIComponent(dataset)}?format=${encodeURIComponent(format)}`

// =========================================================
// 1. Authentication (Postman direct endpoint)
// =========================================================
export const loginStakeholder = (app_id, secret_key) =>
  request(`/login/stakeholder${buildQuery({ app_id, secret_key })}`, { method: 'POST' }).then((r) => r.data)

// =========================================================
// 2. Status & Informasi
// =========================================================
export const getPressReleases = (params) => getJson('/v2/press-release', params)
export const getPressReleaseDetail = (route) => getJson(`/v2/press-release/${encodeURIComponent(route)}`)
export const getVolcanoList = () => getJson('/v2/volcano/list')
export const getVolcanoStatus = () => getJson('/v2/volcano/list/status')
export const getVolcanoStatusDate = () => getJson('/v2/volcano/list/status-date')
export const getHighlights = () => getJson('/v2/home/esdm')

// =========================================================
// 3. Gunung Api > VAR
// =========================================================
export const getVarLatestAll = () => getJson('/v2/volcano/var')
export const getVarByVolcano = (code, page = 1) =>
  getJson(`/v2/volcano/var/${encodeURIComponent(code)}`, { page })
export const getVarDetail = (code, noticenumber) =>
  getJson(`/v2/volcano/var/${encodeURIComponent(code)}/${encodeURIComponent(noticenumber)}`)
export const filterVar = (params) => getJson('/v2/volcano/var/filter', params)

// =========================================================
// 4. Gunung Api > VEN
// =========================================================
export const getVenList = (page = 1) => getJson('/v2/volcano/ven', { page })
export const getVenLatest = () => getJson('/v2/volcano/ven/latest')
export const getVenDetail = (id) => getJson(`/v2/volcano/ven/${encodeURIComponent(id)}`)
export const filterVen = (params) => getJson('/v2/volcano/ven/filter', params)

// =========================================================
// 5. Gunung Api > VONA
// =========================================================
export const getVonaList = (page = 1) => getJson('/v2/volcano/vona', { page })
export const getVonaLatest = () => getJson('/v2/volcano/vona/latest')
export const getVonaDetail = (uuid) => getJson(`/v2/volcano/vona/${encodeURIComponent(uuid)}`)
export const filterVona = (params) => getJson('/v2/volcano/vona/filter', params)

// =========================================================
// 6. Gunung Api > Visual (CCTV / IRCAM / Thermal)
// =========================================================
export const getVisualCameras = (params) => getJson('/v2/volcano/visual', params)
export const getVisualDetail = (id) => getJson(`/v2/volcano/visual/${encodeURIComponent(id)}/detail`)

// =========================================================
// 7. Gunung Api > Seismik (Helicorder)
// =========================================================
export const getHelicorders = (params) => getJson('/v2/volcano/helicorder', params)
export const getHelicorderDetail = (scnl) => getJson(`/v2/volcano/helicorder/${encodeURIComponent(scnl)}/detail`)

// =========================================================
// 8. Gerakan Tanah
// =========================================================
export const getGroundMovements = (page = 1) => getJson('/v2/ground-movement', { page })
export const getGroundMovementLatest = () => getJson('/v2/ground-movement/latest')
export const getGroundMovementDetail = (id) => getJson(`/v2/ground-movement/${encodeURIComponent(id)}`)
export const filterGroundMovement = (params) => getJson('/v2/ground-movement/filter', params)

// =========================================================
// 9. Gempa Bumi & Tsunami
// =========================================================
export const getEarthquakes = (page = 1) => getJson('/v2/earthquake-tsunami', { page })
export const getEarthquakeLatest = () => getJson('/v2/earthquake-tsunami/latest')
export const getEarthquakeDetail = (id) => getJson(`/v2/earthquake-tsunami/${encodeURIComponent(id)}`)
export const filterEarthquake = (params) => getJson('/v2/earthquake-tsunami/filter', params)

// =========================================================
// 10. Geohazard Dashboard
// =========================================================
export const getDashboardVolcanoes = () => getJson('/v2/geohazard-dashboard/gunung-api')
export const getDashboardRektek = () => getJson('/v2/geohazard-dashboard/rektek')
export const getDashboardStatistics = (period = 1) =>
  getJson('/v2/geohazard-dashboard/statistics', { period })

// =========================================================
// 11. Wilayah Administratif
// =========================================================
export const getProvinces = () => getJson('/v2/area/provinces')
export const getCities = (provinceId) => getJson(`/v2/area/provinces/${encodeURIComponent(provinceId)}/cities`)
export const getDistricts = (cityId) => getJson(`/v2/area/cities/${encodeURIComponent(cityId)}/districts`)

// =========================================================
// 12. Geospatial API
// =========================================================
export const getLocationHazard = async (lat, lng) => {
  const res = await getJson('/public/geohazard/my-location', { lat, lng })
  return res.data
}
export const getMapLayers = () => getJson('/public/geohazard/map-layer/layers')

// Raw endpoint tester for API Playground
export const rawApiRequest = async (path, method = 'GET') => {
  const res = await fetch(`${API_BASE}${path}`, { method })
  const text = await res.text()
  return {
    status: res.status,
    source: res.headers.get('X-Magma-Source') || 'api',
    contentType: res.headers.get('content-type') || '',
    body: text,
  }
}
