import { createPortal } from 'react-dom'
import { CheckCircle2, Flame, Radio, ShieldCheck, Sparkles, Volume2, VolumeX, Wind, X } from 'lucide-react'
import { useSigap } from '../context/useSigap'
import { useOverlayEffects } from '../hooks/useOverlayEffects'
import { DEMO_SCENARIOS } from '../lib/scenarios'

const SCENARIO_ORDER = ['live', 'normal', 'waspada', 'kritis']

export default function DemoJuriPanel() {
  const {
    demoMode,
    demoPanelOpen,
    setDemoPanelOpen,
    selectDemoScenario,
    isSpeaking,
    sirenActive,
    speakCurrentStatus,
    stopAllAudio,
  } = useSigap()

  useOverlayEffects(demoPanelOpen, () => setDemoPanelOpen(false))

  if (!demoPanelOpen || typeof document === 'undefined') return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={() => setDemoPanelOpen(false)}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-4 text-white sm:px-6">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-base font-extrabold sm:text-lg">Mode Demo Juri — Simulasi Skenario Bencana</h2>
              <p className="text-xs text-slate-300">
                Uji respons SIGAP pada kondisi Normal, Waspada Abu, hingga Erupsi Kritis secara instan.
              </p>
            </div>
          </div>
          <button
            onClick={() => setDemoPanelOpen(false)}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
          >
            <X className="h-4 w-4" />
            <span>Tutup</span>
          </button>
        </div>

        <div className="max-h-[75vh] space-y-3 overflow-y-auto p-5 sm:p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            {SCENARIO_ORDER.map((id) => {
              const sc = DEMO_SCENARIOS[id]
              const selected = demoMode === id
              const Icon =
                id === 'kritis'
                  ? Flame
                  : id === 'waspada'
                    ? Wind
                    : id === 'normal'
                      ? ShieldCheck
                      : Radio

              const cardStyle = selected
                ? id === 'kritis'
                  ? 'border-rose-600 bg-rose-50 ring-2 ring-rose-300'
                  : id === 'waspada'
                    ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-200'
                    : id === 'normal'
                      ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-200'
                      : 'border-sky-700 bg-sky-50 ring-2 ring-sky-200'
                : 'border-slate-200 bg-white hover:border-slate-400'

              return (
                <button
                  key={id}
                  onClick={() => {
                    selectDemoScenario(id)
                    setDemoPanelOpen(false)
                  }}
                  className={`flex flex-col justify-between rounded-2xl border-2 p-4 text-left transition ${cardStyle}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold ${sc.badgeClass}`}>
                        <Icon className="h-3.5 w-3.5" />
                        <span>{sc.short}</span>
                      </span>
                      {selected && (
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-900">
                          <CheckCircle2 className="h-4 w-4 text-sky-700" />
                          <span>Aktif</span>
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2.5 text-base font-extrabold text-slate-900">{sc.label}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{sc.description}</p>
                  </div>
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-semibold text-slate-600">
              Catatan: Memilih <b>Skenario Erupsi Kritis</b> otomatis membunyikan sirine lembut, suara panduan lansia, dan membuka tombol darurat SAR + WhatsApp.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => speakCurrentStatus()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-sky-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-600"
              >
                <Volume2 className="h-4 w-4" />
                <span>Tes Suara Panduan</span>
              </button>
              {(isSpeaking || sirenActive) && (
                <button
                  onClick={stopAllAudio}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-600"
                >
                  <VolumeX className="h-4 w-4" />
                  <span>Matikan Suara/Sirine</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
