import { useEffect, useState } from 'react'
import { ArrowRight, Shield } from 'lucide-react'

export default function SplashScreen({ onDone }) {
  const [exiting, setExiting] = useState(false)

  useEffect(() => {
    const tExit = setTimeout(() => setExiting(true), 1350)
    const tDone = setTimeout(() => onDone?.(), 1750)
    return () => {
      clearTimeout(tExit)
      clearTimeout(tDone)
    }
  }, [onDone])

  const handleSkip = () => {
    setExiting(true)
    setTimeout(() => onDone?.(), 260)
  }

  return (
    <div
      role="status"
      aria-label="Memuat aplikasi SIGAP"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-[#0a192f] to-slate-950 px-6 text-white transition-all duration-400 ease-out ${
        exiting ? 'pointer-events-none scale-105 opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      {/* Ambient Observatory Glows (no generic purple) */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-sky-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-500/10 blur-3xl" />

      {/* Center Emblem */}
      <div className="relative flex flex-col items-center text-center">
        <div className="relative flex h-24 w-24 items-center justify-center">
          <span className="animate-radar absolute inset-0 rounded-3xl border border-sky-400/50 bg-sky-500/10" />
          <span
            className="animate-radar absolute inset-2 rounded-3xl border border-cyan-300/40"
            style={{ animationDelay: '0.55s' }}
          />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl border border-white/25 bg-gradient-to-br from-slate-900 via-sky-900 to-cyan-800 shadow-[0_16px_40px_rgba(14,165,233,0.35)] ring-1 ring-inset ring-white/25 backdrop-blur-xl">
            <Shield className="h-10 w-10 text-sky-300" />
          </div>
        </div>

        <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          SIGAP
        </h1>
        <p className="mt-2 max-w-xs text-sm font-semibold text-sky-200/90 sm:max-w-md sm:text-base">
          Sistem Informasi Kebencanaan Geologi Indonesia
        </p>

        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-[11px] font-bold tracking-wide text-slate-200 backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span>PVMBG (MAGMA Indonesia) · BMKG</span>
        </div>

        {/* Smooth Hardware-Accelerated Progress Bar */}
        <div className="mt-8 w-56 sm:w-64">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15 p-0.5">
            <div className="animate-splash-bar h-full w-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-400" />
          </div>
          <p className="mt-2.5 text-xs font-medium text-slate-400">
            Menyiapkan peta sebaran &amp; pemantauan langsung...
          </p>
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="group mt-7 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-slate-200 backdrop-blur-md transition hover:bg-white/20 active:scale-95"
        >
          <span>Masuk Sekarang</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  )
}
