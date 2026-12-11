import { LEVELS } from '../lib/levels'

export default function LevelBadge({ level }) {
  const info = LEVELS[level]
  if (!info) return null
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${info.cls}`}>
      {info.label}
    </span>
  )
}