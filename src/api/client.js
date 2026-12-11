import volcanoes from '../data/volcanoes.json'

// true = pakai data contoh. Atur lewat VITE_USE_DUMMY di file .env
export const USE_DUMMY = import.meta.env.VITE_USE_DUMMY !== 'false'

// Endpoint yang butuh token: lewat proxy (development) atau perantara (setelah deploy).
// Token TIDAK PERNAH ditaruh di kode frontend.
const API_BASE = import.meta.env.VITE_API_BASE || '/magma/api'

// Endpoint publik (tanpa token)
export const PUBLIC_BASE = import.meta.env.DEV
  ? '/magma/api'
  : 'https://vsi.esdm.go.id/data/api'

export const WMS_URL = `${PUBLIC_BASE}/public/geohazard/map-layer/wms`

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

function pesanError(status) {
  if (status === 401) return 'Akses ditolak (token tidak valid atau kedaluwarsa)'
  if (status === 403) return 'Akses ditolak (akun tidak aktif)'
  if (status === 404) return 'Data tidak ditemukan'
  if (status === 429) return 'Terlalu banyak permintaan, coba lagi sebentar'
  return `Permintaan gagal (kode ${status})`
}

async function get(path) {
  const res = await fetch(`${API_BASE}${path}`)
  if (!res.ok) throw new Error(pesanError(res.status))
  return res.json()
}

// ---------- Gunung api ----------

export async function getVolcanoList() {
  if (USE_DUMMY) {
    await wait(300)
    return volcanoes
  }
  return get('/v2/volcano/list')
}

export async function getVolcano(code) {
  const list = await getVolcanoList()
  const found = list.find((v) => v.ga_code === code)
  if (!found) throw new Error('Gunung api tidak ditemukan')
  return found
}

export async function getLatestReport(code) {
  if (USE_DUMMY) {
    await wait(300)
    return { noticenumber: '202612101200', tanggal: '2026-12-10' }
  }
  // Laporan per gunung: dibungkus data/links/meta, terbaru di urutan pertama
  const json = await get(`/v2/volcano/var/${code}`)
  const item = json.data?.[0]
  if (!item) throw new Error('Belum ada laporan untuk gunung ini')
  // Nama field ini mengikuti dokumentasi; cek respons aslinya setelah token tersedia
  return {
    noticenumber: item.laporan_terakhir?.noticenumber ?? '-',
    tanggal: item.laporan_terakhir?.tanggal ?? '-',
  }
}

// ---------- Cek lokasi (data ASLI, tanpa token) ----------

export async function getLocationHazard(lat, lng) {
  const res = await fetch(
    `${PUBLIC_BASE}/public/geohazard/my-location?lat=${lat}&lng=${lng}`,
  )
  if (res.status === 400) throw new Error('Titik berada di luar wilayah Indonesia')
  if (res.status === 429) throw new Error(pesanError(429))
  if (!res.ok) throw new Error(pesanError(res.status))
  const json = await res.json()
  return json.data
}