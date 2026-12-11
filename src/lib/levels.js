export const LEVELS = {
  1: {
    level: 1,
    short: 'Normal',
    label: 'Level I (Normal)',
    color: '#10b981',
    bg: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  2: {
    level: 2,
    short: 'Waspada',
    label: 'Level II (Waspada)',
    color: '#f59e0b',
    bg: 'bg-amber-50 border-amber-200 text-amber-950',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
  },
  3: {
    level: 3,
    short: 'Siaga',
    label: 'Level III (Siaga)',
    color: '#f97316',
    bg: 'bg-orange-50 border-orange-200 text-orange-950',
    badge: 'bg-orange-100 text-orange-800 border-orange-200',
    dot: 'bg-orange-500',
  },
  4: {
    level: 4,
    short: 'Awas',
    label: 'Level IV (Awas)',
    color: '#ef4444',
    bg: 'bg-rose-50 border-rose-200 text-rose-950',
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
    dot: 'bg-rose-600',
  },
}

export const VONA_COLORS = {
  GREEN: {
    label: 'GREEN',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    bar: 'bg-emerald-500',
  },
  YELLOW: {
    label: 'YELLOW',
    badge: 'bg-amber-100 text-amber-800 border-amber-300',
    bar: 'bg-amber-500',
  },
  ORANGE: {
    label: 'ORANGE',
    badge: 'bg-orange-100 text-orange-800 border-orange-300',
    bar: 'bg-orange-500',
  },
  RED: {
    label: 'RED',
    badge: 'bg-rose-100 text-rose-800 border-rose-300',
    bar: 'bg-rose-600',
  },
}

export function levelFromString(text = '') {
  if (text.includes('IV') || text.includes('Awas')) return 4
  if (text.includes('III') || text.includes('Siaga')) return 3
  if (text.includes('II') || text.includes('Waspada')) return 2
  return 1
}

export function formatDateTime(str) {
  if (!str) return '-'
  const d = new Date(str.includes('T') ? str : str.replace(' ', 'T'))
  if (Number.isNaN(d.getTime())) return str
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function stripHtml(html = '') {
  return String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}
