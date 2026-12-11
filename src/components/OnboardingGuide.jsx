import { useState } from 'react'
import { ArrowRight, Bell, CheckCircle2, MapPin, ShieldCheck, X } from 'lucide-react'

const STEPS = [
  {
    step: 1,
    icon: MapPin,
    title: 'Cek Lokasi Anda',
    desc: 'Tekan tombol cek lokasi agar Anda langsung tahu status bahaya di sekitar tempat tinggal Anda.',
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
  if (!open) return null

  const current = STEPS[stepIdx]
  const Icon = current.icon

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="w-full max-w-lg rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-900">
            Panduan 3 Langkah · {stepIdx + 1} dari 3
          </span>
          <button
            onClick={onClose}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
            <span>Lewati</span>
          </button>
        </div>

        <div className="my-6 flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-700 text-white shadow-md">
            <Icon className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-2xl font-extrabold text-slate-900">{current.title}</h2>
          <p className="mt-2 text-base leading-relaxed text-slate-600">{current.desc}</p>
        </div>

        <div className="mb-5 flex justify-center gap-2">
          {STEPS.map((s, idx) => (
            <span
              key={s.step}
              className={`h-2 rounded-full transition-all ${idx === stepIdx ? 'w-8 bg-sky-700' : 'w-2 bg-slate-300'}`}
            />
          ))}
        </div>

        <div className="flex items-center gap-3">
          {stepIdx > 0 && (
            <button
              onClick={() => setStepIdx((i) => i - 1)}
              className="min-h-[48px] flex-1 rounded-2xl border border-slate-300 px-4 py-3 text-base font-bold text-slate-700 hover:bg-slate-50"
            >
              Kembali
            </button>
          )}
          {stepIdx < 2 ? (
            <button
              onClick={() => setStepIdx((i) => i + 1)}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-sky-700 px-4 py-3 text-base font-bold text-white hover:bg-sky-600"
            >
              <span>Lanjut</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          ) : (
            <button
              onClick={onClose}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-base font-bold text-white hover:bg-emerald-500"
            >
              <CheckCircle2 className="h-5 w-5" />
              <span>Mulai Pakai SIGAP</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
