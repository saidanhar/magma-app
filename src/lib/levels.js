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
  },
  2: {
    level: 2,
    short: 'Waspada',
    label: 'Level II (Waspada)',
    meaning: 'Ada peningkatan aktivitas di atas kondisi normal.',
    action: 'Jangan mendekati kawah sesuai radius rekomendasi resmi PVMBG.',
    color: '#eab308',
    bg: 'bg-yellow-50 border-yellow-300 text-yellow-950',
    badge: 'bg-yellow-100 text-yellow-900 border-yellow-300',
    dot: 'bg-yellow-500',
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
  },
  4: {
    level: 4,
    short: 'Awas',
    label: 'Level IV (Awas)',
    meaning: 'Erupsi sedang berlangsung atau sangat mungkin segera terjadi.',
    action: 'Segera menjauh ke tempat aman / pos pengungsian sesuai arahan petugas & orang tua.',
    color: '#dc2626',
    bg: 'bg-rose-50 border-rose-300 text-rose-950',
    badge: 'bg-rose-100 text-rose-900 border-rose-300',
    dot: 'bg-rose-600',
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
