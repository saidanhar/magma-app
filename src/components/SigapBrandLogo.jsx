import { useId } from 'react'

export function SigapEmblem({
  className = 'h-48 w-56 sm:h-52 sm:w-64',
  variant = 'light',
  animated = true,
  compact = false,
}) {
  const uid = useId().replace(/:/g, '')
  const shieldGradId = `sigap-shield-${uid}`
  const shieldBodyId = `sigap-body-${uid}`
  const waveGradId = `sigap-wave-${uid}`
  const signalGradId = `sigap-signal-${uid}`
  const orbitGradId = `sigap-orbit-${uid}`
  const orbitGlowId = `sigap-orbit-glow-${uid}`
  const clipId = `sigap-clip-${uid}`

  const isLight = variant === 'light'

  return (
    <svg
      viewBox={compact ? '68 20 124 148' : '0 0 260 210'}
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={shieldGradId} x1="15%" y1="10%" x2="88%" y2="90%">
          {isLight ? (
            <>
              <stop offset="0%" stopColor="#0f294a" />
              <stop offset="42%" stopColor="#0369a1" />
              <stop offset="72%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#38bdf8" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="44%" stopColor="#e0f2fe" />
              <stop offset="68%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </>
          )}
        </linearGradient>

        <linearGradient id={shieldBodyId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0b2447" />
          <stop offset="100%" stopColor="#071730" />
        </linearGradient>

        <linearGradient id={waveGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="50%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#0369a1" />
        </linearGradient>

        <linearGradient id={signalGradId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>

        <linearGradient id={orbitGradId} x1="0%" y1="50%" x2="100%" y2="50%">
          {isLight ? (
            <>
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
              <stop offset="40%" stopColor="#0284c7" stopOpacity="0.85" />
              <stop offset="82%" stopColor="#0ea5e9" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.95" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.15" />
              <stop offset="35%" stopColor="#0ea5e9" stopOpacity="0.7" />
              <stop offset="82%" stopColor="#7dd3fc" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.95" />
            </>
          )}
        </linearGradient>

        <filter id={orbitGlowId} x="-30%" y="-40%" width="160%" height="180%">
          <feGaussianBlur stdDeviation={isLight ? '1.4' : '2.6'} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <clipPath id={clipId}>
          <path d="M130 33 L177 51 L177 92 C177 123 154 144 130 156 C106 144 83 123 83 92 L83 51 Z" />
        </clipPath>
      </defs>

      {/* Back half of tilted orbital rings (passes behind shield) */}
      {!compact && (
        <g className={animated ? 'animate-splash-orbit' : undefined}>
          <g transform="rotate(-10 130 108)">
            <path
              d="M 18 108 A 112 31 0 0 1 242 108"
              stroke={`url(#${orbitGradId})`}
              strokeWidth="1.8"
              strokeOpacity={isLight ? '0.6' : '0.65'}
              strokeLinecap="round"
            />
            <path
              d="M 38 112 A 92 24 0 0 1 222 112"
              stroke={isLight ? '#0284c7' : '#38bdf8'}
              strokeWidth="1.2"
              strokeOpacity={isLight ? '0.35' : '0.4'}
              strokeLinecap="round"
            />
          </g>
        </g>
      )}

      {/* Shield Body & Interior Iconography */}
      <g className={animated ? 'animate-splash-shield' : undefined}>
        <path
          d="M130 26 L183 46 L183 91 C183 127 157 150 130 163 C103 150 77 127 77 91 L77 46 Z"
          fill={`url(#${shieldBodyId})`}
          stroke={`url(#${shieldGradId})`}
          strokeWidth="6.5"
          strokeLinejoin="round"
        />

        <g clipPath={`url(#${clipId})`}>
          {/* Ocean / Earth Strata Waves */}
          <path
            d="M74 118 Q102 105 130 118 T188 115 L188 128 Q158 133 130 125 T74 128 Z"
            fill={`url(#${waveGradId})`}
          />
          <path
            d="M74 134 Q104 124 132 136 T188 133 L188 166 L74 166 Z"
            fill={`url(#${waveGradId})`}
            opacity="0.92"
          />

          {/* Erupting Volcano Silhouette */}
          <path
            d="M84 114 C99 104 112 91 122 80 L130 83 L138 80 C148 92 162 104 176 113 C158 108 144 108 130 112 C116 108 100 109 84 114 Z"
            fill="#ffffff"
          />
          {/* Volcano Ridge Shadows */}
          <path
            d="M130 83 L134 103 L146 108 L138 92 Z"
            fill="#0a2042"
            opacity="0.88"
          />
          <path
            d="M123 84 L112 104 L120 107 L127 93 Z"
            fill="#0a2042"
            opacity="0.72"
          />
          <path
            d="M145 91 L160 108 L151 108 Z"
            fill="#0a2042"
            opacity="0.7"
          />

          {/* Volcanic Ash Plume */}
          <g className={animated ? 'animate-splash-plume' : undefined}>
            <circle cx="127" cy="72" r="4.2" fill="#e2e8f0" />
            <circle cx="124" cy="65" r="6" fill="#f1f5f9" />
            <circle cx="118" cy="57" r="7.5" fill="#ffffff" />
            <circle cx="111" cy="52" r="6.8" fill="#ffffff" />
            <circle cx="121" cy="49" r="6.4" fill="#f8fafc" />
            <circle cx="114" cy="45" r="5.5" fill="#ffffff" />
          </g>

          {/* 3 Radar Signal Waves */}
          <circle cx="139" cy="76" r="3" fill="#e0f2fe" />
          <path
            d="M139 63 A13 13 0 0 1 152 76"
            stroke={`url(#${signalGradId})`}
            strokeWidth="4.8"
            strokeLinecap="round"
            className={animated ? 'animate-splash-signal-1' : undefined}
          />
          <path
            d="M139 52 A24 24 0 0 1 163 76"
            stroke={`url(#${signalGradId})`}
            strokeWidth="4.8"
            strokeLinecap="round"
            className={animated ? 'animate-splash-signal-2' : undefined}
          />
          <path
            d="M139 41 A35 35 0 0 1 174 76"
            stroke={`url(#${signalGradId})`}
            strokeWidth="4.8"
            strokeLinecap="round"
            className={animated ? 'animate-splash-signal-3' : undefined}
          />
        </g>
      </g>

      {/* Front half of tilted orbital rings (sweeps in front of shield) */}
      {!compact && (
        <g className={animated ? 'animate-splash-orbit' : undefined}>
          <g transform="rotate(-10 130 108)">
            <path
              d="M 242 108 A 112 31 0 0 1 18 108"
              stroke={`url(#${orbitGradId})`}
              strokeWidth="2.4"
              strokeLinecap="round"
              filter={`url(#${orbitGlowId})`}
            />
            <path
              d="M 222 112 A 92 24 0 0 1 38 112"
              stroke={isLight ? '#0ea5e9' : '#7dd3fc'}
              strokeWidth="1.4"
              strokeOpacity={isLight ? '0.55' : '0.6'}
              strokeLinecap="round"
            />
            {/* Orbiting highlight node on right arc */}
            <circle
              cx="238"
              cy="112"
              r="4.5"
              fill={isLight ? '#0ea5e9' : '#e0f2fe'}
              filter={`url(#${orbitGlowId})`}
            />
            <circle cx="238" cy="112" r="2.2" fill="#ffffff" />
            {/* Secondary amber telemetry node on lower-left arc */}
            <circle cx="38" cy="118" r="3" fill="#f59e0b" filter={`url(#${orbitGlowId})`} />
          </g>
        </g>
      )}
    </svg>
  )
}

export function SigapWordmark({
  className = 'h-12 w-auto sm:h-14',
  variant = 'light',
}) {
  const uid = useId().replace(/:/g, '')
  const letterGradId = `sigap-letter-${uid}`
  const deltaLeftId = `sigap-delta-l-${uid}`
  const deltaRightId = `sigap-delta-r-${uid}`

  const isLight = variant === 'light'

  return (
    <svg
      viewBox="0 0 422 68"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="SIGAP"
    >
      <defs>
        <linearGradient id={letterGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          {isLight ? (
            <>
              <stop offset="0%" stopColor="#0a192f" />
              <stop offset="62%" stopColor="#0f294a" />
              <stop offset="100%" stopColor="#1e3a5f" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#f1f5f9" />
              <stop offset="100%" stopColor="#bae6fd" />
            </>
          )}
        </linearGradient>
        <linearGradient id={deltaLeftId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <linearGradient id={deltaRightId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>

      {/* S */}
      <path
        d="M82 4 L25 4 Q10 4 10 19 L10 24 Q10 39 25 39 L66 39 Q71 39 71 44 L71 47 Q71 52 66 52 L12 52 L12 64 L68 64 Q84 64 84 49 L84 42 Q84 27 68 27 L27 27 Q23 27 23 22 L23 20 Q23 16 27 16 L82 16 Z"
        fill={`url(#${letterGradId})`}
      />

      {/* I */}
      <rect x="106" y="4" width="14" height="60" rx="2.5" fill={`url(#${letterGradId})`} />

      {/* G */}
      <path
        d="M216 4 L160 4 Q142 4 142 22 L142 46 Q142 64 160 64 L204 64 Q220 64 220 48 L220 31 L180 31 L180 42 L207 42 L207 47 Q207 52 201 52 L161 52 Q155 52 155 46 L155 22 Q155 16 161 16 L216 16 Z"
        fill={`url(#${letterGradId})`}
      />

      {/* A (open chevron with dual-tone cyan/blue delta triangle) */}
      <path
        d="M273 4 L291 4 L326 64 L310 64 L282 17 L254 64 L238 64 Z"
        fill={`url(#${letterGradId})`}
      />
      <path d="M282 34 L263 64 L282 64 Z" fill={`url(#${deltaLeftId})`} />
      <path d="M282 34 L282 64 L301 64 Z" fill={`url(#${deltaRightId})`} />

      {/* P */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M346 4 L396 4 Q412 4 412 20 L412 24 Q412 40 396 40 L359 40 L359 64 L346 64 Z M359 16 L394 16 Q399 16 399 21 L399 23 Q399 28 394 28 L359 28 Z"
        fill={`url(#${letterGradId})`}
      />
    </svg>
  )
}
