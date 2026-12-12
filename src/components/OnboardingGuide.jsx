import { useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, Bell, CheckCircle2, MapPin, ShieldCheck, X } from 'lucide-react'
import { useOverlayEffects } from '../hooks/useOverlayEffects'

const STEPS = [
  {
    step: 1,
    icon: MapPin,
    title: 'Lokasi Terdeteksi Otomatis',
    desc: 'SIGAP otomatis membaca lokasi GPS Anda saat beranda dibuka agar status bahaya di sekitar langsung tampil.',
  },
  {
    step: 2,
    icon: ShieldCheck,
    title: 'Kenali Level & Peta',
    desc: 'Pahami arti warna Normal (Hijau), Waspada (Kuning), Siaga (Oranye), dan Awas (Merah) beserta batas aman resmi.',
  },
  {
    step: 3,
    icon: Bell,
    title: 'Aktifkan Notifikasi',
    desc: 'Terima kabar otomatis jika ada perubahan level gunung, letusan baru, atau gempa baru.',
  },
]

export default function OnboardingGuide({ open, onClose }) {
  const [stepIdx, setStepIdx] = useState(0)
  useOverlayEffects(open, onClose)

  if (!open || typeof document === 'undefined') return null

  const current = STEPS[stepIdx]
  const Icon = current.icon

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop max-h-[90dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl border border-white/85 bg-white/95 p-6 shadow-2xl backdrop-blur-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-sky-100/90 px-3.5 py-1 text-xs font-extrabold text-sky-900">
            Panduan 3 Langkah · {stepIdx + 1} dari 3
          </span>
          <button
            type="button"
            onClick={onClose}
            className="glass-pill inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold text-slate-700 hover:bg-white"
          >
            <X className="h-4 w-4" />
            <span>Lewati</span>
          </button>
        </div>

        <div className="my-6 flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-900 via-sky-900 to-cyan-800 text-white shadow-lg shadow-slate-900/20 ring-1 ring-inset ring-white/20">
            <Icon className="h-8 w-8 text-sky-300" />
          </div>
          <h2 className="mt-4 text-2xl font-extrabold text-slate-900">{current.title}</h2>
          <p className="mt-2 text-base leading-relaxed text-slate-600">{current.desc}</p>
        </div>

        <div className="mb-5 flex justify-center gap-2">
          {STEPS.map((s, idx) => (
            <span
              key={s.step}
              className={`h-2 rounded-full transition-all ${idx === stepIdx ? 'w-8 bg-sky-600' : 'w-2 bg-slate-300'}`}
            />
          ))}
        </div>

        <div className="flex items-center gap-3">
          {stepIdx > 0 && (
            <button
              onClick={() => setStepIdx((i) => i - 1)}
              className="glass-pill min-h-[48px] flex-1 rounded-2xl px-4 py-3 text-base font-bold text-slate-800 hover:bg-white"
            >
              Kembali
            </button>
          )}
          {stepIdx < 2 ? (
            <button
              onClick={() => setStepIdx((i) => i + 1)}
              className="cta-sheen group inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 px-4 py-3 text-base font-extrabold text-white shadow-md shadow-slate-900/20 ring-1 ring-inset ring-white/15 transition-all duration-200 hover:shadow-lg active:scale-[0.98]"
            >
              <span>Lanjut</span>
              <ArrowRight className="h-5 w-5 text-sky-300 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          ) : (
            <button
              onClick={onClose}
              className="cta-sheen group inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 px-4 py-3 text-base font-extrabold text-white shadow-md shadow-emerald-700/25 ring-1 ring-inset ring-white/20 transition-all duration-200 hover:shadow-lg active:scale-[0.98]"
            >
              <CheckCircle2 className="h-5 w-5 transition-transform duration-200 group-hover:scale-110" />
              <span>Mulai Pakai SIGAP</span>
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
