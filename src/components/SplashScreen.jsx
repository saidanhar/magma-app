import { useEffect, useRef, useState } from 'react'
import { ArrowRight, MapPin } from 'lucide-react'
import { SigapEmblem, SigapWordmark } from './SigapBrandLogo'

export default function SplashScreen({ onDone }) {
  const [exiting, setExiting] = useState(false)
  const timersRef = useRef([])

  useEffect(() => {
    const tExit = setTimeout(() => setExiting(true), 2300)
    const tDone = setTimeout(() => onDone?.(), 2720)
    timersRef.current = [tExit, tDone]

    return () => {
      timersRef.current.forEach(clearTimeout)
      timersRef.current = []
    }
  }, [onDone])

  const handleSkip = () => {
    timersRef.current.forEach(clearTimeout)
    setExiting(true)
    const tSkip = setTimeout(() => onDone?.(), 280)
    timersRef.current = [tSkip]
  }

  return (
    <div
      role="status"
      aria-label="Memuat aplikasi SIGAP"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-white px-6 text-slate-900 transition-all duration-400 ease-out ${
        exiting ? 'pointer-events-none scale-105 opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      {/* Ultra-subtle soft ambient vignette on clean white canvas (matching video) */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-sky-100/70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-cyan-100/60 blur-3xl" />

      {/* Center Brand Stack (Video Choreography + SIGAP Logo Identity) */}
      <div className="relative flex w-full max-w-md flex-col items-center text-center">
        {/* 1. Shield Emblem + Orbital Halo + Radar Signal */}
        <div className="relative flex items-center justify-center">
          <div className="pointer-events-none absolute inset-6 rounded-full bg-sky-200/35 blur-2xl" />
          <SigapEmblem variant="light" className="relative h-44 w-56 drop-shadow-[0_14px_26px_rgba(15,23,42,0.12)] sm:h-48 sm:w-64" />
        </div>

        {/* 2. Bold Vector SIGAP Wordmark */}
        <div
          className="animate-splash-reveal -mt-2"
          style={{ animationDelay: '0.35s' }}
        >
          <SigapWordmark variant="light" className="h-11 w-auto sm:h-14" />
        </div>

        {/* 3. Flanking Cyan Divider Lines + Official Subtitle */}
        <div
          className="animate-splash-reveal mt-3.5 flex w-full items-center justify-center gap-3"
          style={{ animationDelay: '0.5s' }}
        >
          <span className="h-px flex-1 bg-gradient-to-r from-transparent via-sky-400/50 to-sky-600/80" />
          <p className="max-w-[250px] text-xs font-bold leading-snug tracking-wide text-slate-700 sm:max-w-xs sm:text-sm">
            Sistem Informasi Kebencanaan Geologi Indonesia
          </p>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent via-sky-400/50 to-sky-600/80" />
        </div>

        {/* 4. Video-Style Capsule Surveillance Pill */}
        <div
          className="animate-splash-reveal mt-5 inline-flex items-center gap-2 rounded-full border border-sky-200/90 bg-sky-50/90 px-4 py-1.5 text-[11px] font-extrabold tracking-wider text-sky-900 shadow-xs"
          style={{ animationDelay: '0.68s' }}
        >
          <span className="relative flex h-2.5 w-2.5 items-center justify-center">
            <span className="animate-radar absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span>SMART GEOLOGY SURVEILLANCE CENTER</span>
        </div>

        {/* 5. Video-Style Location & Source Sub-caption */}
        <p
          className="animate-splash-reveal mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500"
          style={{ animationDelay: '0.82s' }}
        >
          <MapPin className="h-3.5 w-3.5 text-sky-600" />
          <span>Indonesia · PVMBG (MAGMA) &amp; BMKG Real-Time</span>
        </p>

        {/* 6. Horizon Sky Flare + Progress Bar */}
        <div
          className="animate-splash-reveal mt-6 w-60 sm:w-72"
          style={{ animationDelay: '0.9s' }}
        >
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/90 p-0.5 ring-1 ring-slate-300/60">
            <div className="animate-splash-bar h-full w-full rounded-full bg-gradient-to-r from-sky-600 via-cyan-500 to-emerald-500" />
          </div>
          <div className="animate-splash-horizon relative mx-auto mt-4 h-px w-full bg-gradient-to-r from-transparent via-sky-400/70 to-transparent">
            <span className="absolute left-1/2 top-1/2 h-1.5 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-400/50 blur-xs" />
          </div>
        </div>

        {/* 7. Quick Skip Pill */}
        <button
          type="button"
          onClick={handleSkip}
          className="animate-splash-reveal group mt-6 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:border-sky-300 hover:bg-sky-50 active:scale-95"
          style={{ animationDelay: '1.0s' }}
        >
          <span>Masuk Sekarang</span>
          <ArrowRight className="h-3.5 w-3.5 text-sky-700 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  )
}
