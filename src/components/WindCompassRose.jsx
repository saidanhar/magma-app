import { RefreshCw, Wind } from 'lucide-react'

const CARDINALS = [
  { label: 'U', deg: 0, major: true },
  { label: 'TL', deg: 45, major: false },
  { label: 'T', deg: 90, major: true },
  { label: 'TG', deg: 135, major: false },
  { label: 'S', deg: 180, major: true },
  { label: 'BD', deg: 225, major: false },
  { label: 'B', deg: 270, major: true },
  { label: 'BL', deg: 315, major: false },
]

function formatClock(isoStr) {
  if (!isoStr) return '-'
  const d = new Date(isoStr)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export default function WindCompassRose({
  plan,
  windData,
  isLive = true,
  refreshing = false,
  onRefresh,
}) {
  if (!plan) return null

  const plumeDeg = Math.round(plan.plumeBearing ?? 0)
  const fromDeg = Math.round(plan.windFromDeg ?? 0)

  return (
    <div className="glass-card rounded-3xl border border-amber-200/80 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <Wind className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              Kompas Arah Mata Angin Abu Vulkanik
            </h3>
            <p className="text-[11px] font-semibold text-slate-500">
              G. {plan.volcanoName} · {windData?.source || 'Real-Time'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
              isLive ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-950'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isLive ? 'animate-pulse bg-emerald-600' : 'bg-amber-600'
              }`}
            />
            <span>{isLive ? 'REAL-TIME (30s)' : 'SIMULASI'}</span>
          </span>
          {onRefresh && (
            <button
              type="button"
              disabled={refreshing}
              onClick={onRefresh}
              className="glass-pill inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold text-sky-800 hover:bg-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Segarkan</span>
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
        {/* SVG 8-Point Compass Rose */}
        <div className="relative h-36 w-36 shrink-0">
          <svg viewBox="0 0 160 160" className="h-full w-full drop-shadow-xs">
            <circle cx="80" cy="80" r="74" fill="#ffffff" fillOpacity="0.9" stroke="#cbd5e1" strokeWidth="1.5" />
            <circle cx="80" cy="80" r="52" fill="none" stroke="#e2e8f0" strokeDasharray="3 3" strokeWidth="1" />

            {/* Tick marks every 30 deg */}
            {Array.from({ length: 12 }, (_, idx) => {
              const deg = idx * 30
              const rad = ((deg - 90) * Math.PI) / 180
              const x1 = 80 + Math.cos(rad) * 66
              const y1 = 80 + Math.sin(rad) * 66
              const x2 = 80 + Math.cos(rad) * 72
              const y2 = 80 + Math.sin(rad) * 72
              return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#94a3b8" strokeWidth="1.2" />
            })}

            {/* Ash plume wedge inside compass */}
            <g transform={`rotate(${plumeDeg} 80 80)`}>
              <path
                d="M80 80 L61 24 A60 60 0 0 1 99 24 Z"
                fill="#f59e0b"
                fillOpacity="0.26"
              />
              {/* Plume destination arrow */}
              <line x1="80" y1="80" x2="80" y2="23" stroke="#d97706" strokeWidth="3.5" strokeLinecap="round" />
              <polygon points="80,14 73,28 87,28" fill="#ea580c" />
            </g>

            {/* Wind source tail marker */}
            <g transform={`rotate(${fromDeg} 80 80)`}>
              <circle cx="80" cy="30" r="4" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
            </g>

            {/* Center pivot */}
            <circle cx="80" cy="80" r="5" fill="#0f172a" stroke="#ffffff" strokeWidth="2" />

            {/* Cardinal labels */}
            {CARDINALS.map((c) => {
              const rad = ((c.deg - 90) * Math.PI) / 180
              const r = 60
              const x = 80 + Math.cos(rad) * r
              const y = 80 + Math.sin(rad) * r + 3.5
              return (
                <text
                  key={c.label}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  fontSize={c.major ? '10' : '8'}
                  fontWeight={c.major ? '800' : '700'}
                  fill={c.label === 'U' ? '#dc2626' : '#334155'}
                >
                  {c.label}
                </text>
              )
            })}
          </svg>
        </div>

        {/* Directional Telemetry Readout */}
        <div className="grid w-full flex-1 gap-2.5 sm:grid-cols-2">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/85 p-3">
            <p className="text-[11px] font-bold uppercase text-amber-900">Arah Sebaran Abu</p>
            <p className="mt-0.5 text-base font-extrabold text-slate-900">
              Ke {plan.plumeToLabel} ({plumeDeg}°)
            </p>
            <p className="mt-0.5 text-[11px] text-amber-900">
              Estimasi jangkauan ±{plan.ashLengthKm} km
            </p>
          </div>

          <div className="rounded-2xl border border-sky-200 bg-sky-50/80 p-3">
            <p className="text-[11px] font-bold uppercase text-sky-900">Sumber &amp; Laju Angin</p>
            <p className="mt-0.5 text-base font-extrabold text-slate-900">
              {plan.windSpeedKmh} km/jam
            </p>
            <p className="mt-0.5 text-[11px] text-sky-900">
              Dari {plan.windFromLabel} ({fromDeg}°)
              {Number.isFinite(plan.windGustsKmh) ? ` · Gust ${plan.windGustsKmh} km/j` : ''}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white/80 px-3 py-2 text-[11px] text-slate-600 sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Titik panah <b className="text-orange-700">oranye</b> = arah terbawanya abu vulkanik · Titik{' '}
                <b className="text-sky-700">biru</b> = arah datangnya angin
              </span>
              <span className="font-mono font-bold text-slate-700">
                Update: {formatClock(windData?.fetchedAt)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
