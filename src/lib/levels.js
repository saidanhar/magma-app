export const LEVELS = {
  1: {
    level: 1,
    short: 'Normal',
    label: 'Level I (Normal)',
    meaning: 'Aktivitas gunung api berada pada kondisi dasar / normal.',
    action: 'Beraktivitas seperti biasa, tetap patuhi batas aman kawah dan ikuti info resmi.',
    color: '#16a34a',
    bg: 'bg-emerald-50 border-emerald-300 text-emerald-950',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    dot: 'bg-emerald-600',
    heroSurface:
      'bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 border-emerald-500 text-white shadow-lg shadow-emerald-900/15',
    heroPill: 'bg-white/20 text-white border-white/30',
    heroSubCard: 'bg-emerald-950/25 border-white/15 text-white',
    heroAdvice: 'bg-white text-slate-900 shadow-sm',
  },
  2: {
    level: 2,
    short: 'Waspada',
    label: 'Level II (Waspada)',
    meaning: 'Ada peningkatan aktivitas di atas kondisi normal.',
    action: 'Jangan mendekati kawah sesuai radius rekomendasi resmi PVMBG dan waspadai arah angin abu.',
    color: '#eab308',
    bg: 'bg-yellow-50 border-yellow-300 text-yellow-950',
    badge: 'bg-yellow-100 text-yellow-900 border-yellow-300',
    dot: 'bg-yellow-500',
    heroSurface:
      'bg-gradient-to-br from-amber-400 via-yellow-400 to-amber-500 border-amber-500 text-slate-950 shadow-lg shadow-amber-900/15',
    heroPill: 'bg-slate-950/12 text-slate-950 border-slate-950/20',
    heroSubCard: 'bg-white/60 border-amber-900/15 text-slate-950',
    heroAdvice: 'bg-white text-slate-950 shadow-sm',
  },
  3: {
    level: 3,
    short: 'Siaga',
    label: 'Level III (Siaga)',
    meaning: 'Aktivitas meningkat nyata dan berpotensi mengancam area sekitar.',
    action: 'Siapkan tas darurat, jauhi zona rawan dan alur sungai berhulu puncak, ikuti arahan petugas.',
    color: '#f97316',
    bg: 'bg-orange-50 border-orange-300 text-orange-950',
    badge: 'bg-orange-100 text-orange-900 border-orange-300',
    dot: 'bg-orange-500',
    heroSurface:
      'bg-gradient-to-br from-orange-500 via-orange-600 to-amber-600 border-orange-400 text-white shadow-lg shadow-orange-900/20',
    heroPill: 'bg-white/20 text-white border-white/30',
    heroSubCard: 'bg-orange-950/25 border-white/15 text-white',
    heroAdvice: 'bg-white text-slate-900 shadow-sm',
  },
  4: {
    level: 4,
    short: 'Awas',
    label: 'Level IV (Awas)',
    meaning: 'Erupsi sedang berlangsung atau sangat mungkin segera terjadi.',
    action: 'SEGERA EVAKUASI ke titik kumpul aman yang berlawanan dengan arah angin abu dan hubungi keluarga.',
    color: '#dc2626',
    bg: 'bg-rose-50 border-rose-300 text-rose-950',
    badge: 'bg-rose-100 text-rose-900 border-rose-300',
    dot: 'bg-rose-600',
    heroSurface:
      'bg-gradient-to-br from-rose-600 via-red-700 to-rose-900 border-red-400 text-white shadow-xl shadow-rose-950/30',
    heroPill: 'bg-white/20 text-white border-white/30',
    heroSubCard: 'bg-rose-950/35 border-white/20 text-white',
    heroAdvice: 'bg-white text-slate-950 shadow-md',
  },
}

export const VONA_COLORS = {
  GREEN: { label: 'GREEN', badge: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  YELLOW: { label: 'YELLOW', badge: 'bg-yellow-100 text-yellow-900 border-yellow-300' },
  ORANGE: { label: 'ORANGE', badge: 'bg-orange-100 text-orange-900 border-orange-300' },
  RED: { label: 'RED', badge: 'bg-rose-100 text-rose-900 border-rose-300' },
}

export function formatDateTime(str) {
  if (!str) return 'Belum pernah tersedia'
  const normalized = str.includes('T') ? str : str.replace(' ', 'T')
  const d = new Date(normalized)
  if (Number.isNaN(d.getTime())) return str
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function buildWhatsAppSafeUrl({
  phone = '',
  statusText = 'AMAN',
  volcanoName = 'Gunung Api Terdekat',
  distanceKm,
  level = 1,
  lat,
  lng,
  shelterName = '',
  isEmergency = false,
}) {
  const lvl = LEVELS[Number(level)] || LEVELS[1]
  const nowStr = new Date().toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
  const distStr = Number.isFinite(Number(distanceKm)) ? `${distanceKm} km dari ` : 'dekat '
  const mapsUrl =
    Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))
      ? `https://maps.google.com/?q=${Number(lat).toFixed(5)},${Number(lng).toFixed(5)}`
      : ''

  const header = isEmergency ? '[SIGAP DARURAT]' : '[SIGAP INFO]'
  const shelterLine = shelterName ? ` Menuju titik aman: ${shelterName}.` : ''
  const msg = `${header} Saya saat ini berada dalam kondisi ${statusText} (${distStr}Gunung ${volcanoName}, Status ${lvl.label}).${shelterLine} Waktu: ${nowStr}. Lokasi terkini saya: ${mapsUrl}`

  const cleanPhone = String(phone || '').replace(/[^\d]/g, '')
  const normalizedPhone = cleanPhone.startsWith('0')
    ? `62${cleanPhone.slice(1)}`
    : cleanPhone
  const base = normalizedPhone ? `https://wa.me/${normalizedPhone}` : 'https://wa.me/'
  return {
    url: `${base}?text=${encodeURIComponent(msg)}`,
    message: msg,
  }
}
