import { LEVELS, VONA_COLORS } from '../lib/levels'

export default function LevelBadge({ level, size = 'sm' }) {
  const info = LEVELS[Number(level)] || LEVELS[1]
  const pad = size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${pad} ${info.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${info.dot}`} />
      {info.label}
    </span>
  )
}

export function VonaBadge({ code }) {
  const key = String(code || 'GREEN').toUpperCase()
  const info = VONA_COLORS[key] || VONA_COLORS.GREEN
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold tracking-wide ${info.badge}`}>
      {info.label}
    </span>
  )
}
