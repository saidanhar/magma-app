import { useEffect, useState } from 'react'
import { Backpack, CheckCircle2, RotateCcw, WifiOff } from 'lucide-react'

const STORAGE_KEY = 'sigap_tas_siaga_v1'

const TAS_SIAGA_ITEMS = [
  {
    id: 'ktp',
    title: 'KTP, KK & Dokumen Penting',
    desc: 'Simpan KTP, Kartu Keluarga, BPJS, dan surat berharga dalam map plastik kedap air.',
  },
  {
    id: 'masker',
    title: 'Masker N95 / Kain Basah & Kacamata',
    desc: 'Lindungi saluran napas dan mata dari partikel halus abu vulkanik tajam.',
  },
  {
    id: 'obat',
    title: 'Obat-obatan Pribadi & P3K',
    desc: 'Obat rutin lansia (asma, hipertensi, jantung), inhaler, plester, dan antiseptik.',
  },
  {
    id: 'senter',
    title: 'Senter LED & Baterai Cadangan',
    desc: 'Penting saat listrik padam atau kondisi gelap akibat hujan abu pekat.',
  },
  {
    id: 'makanan',
    title: 'Air Minum & Makanan Tahan Lama',
    desc: 'Minimal 2 liter air minum per orang serta biskuit/makanan siap santap untuk 3 hari.',
  },
  {
    id: 'uang',
    title: 'Uang Tunai & Powerbank Penuh',
    desc: 'Uang pecahan kecil dan powerbank terisi penuh untuk komunikasi darurat saat ATM mati.',
  },
]

function loadCheckedMap() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ktp: true, masker: true, obat: true }
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export default function TasSiagaChecklist() {
  const [checked, setChecked] = useState(loadCheckedMap)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checked))
    } catch {
      // ignore storage quota errors
    }
  }, [checked])

  const total = TAS_SIAGA_ITEMS.length
  const doneCount = TAS_SIAGA_ITEMS.filter((item) => Boolean(checked[item.id])).length
  const percent = Math.round((doneCount / total) * 100)

  const toggleItem = (id) => {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const checkAll = () => {
    const all = {}
    for (const item of TAS_SIAGA_ITEMS) all[item.id] = true
    setChecked(all)
  }

  const resetAll = () => {
    setChecked({})
  }

  const progressColor =
    percent === 100 ? 'bg-emerald-600' : percent >= 60 ? 'bg-sky-600' : 'bg-amber-500'

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3.5 py-1 text-xs font-extrabold text-amber-950">
              <Backpack className="h-4 w-4" />
              <span>Checklist Tas Siaga Gunung Api</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
              <WifiOff className="h-3 w-3" />
              <span>Tersimpan Offline</span>
            </span>
          </div>
          <h2 className="mt-3 text-xl font-extrabold text-slate-900 sm:text-2xl">
            Siapkan Perlengkapan Darurat Sebelum Evakuasi
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Centang barang yang sudah siap di dalam tas. Perubahan otomatis tersimpan di HP Anda meskipun tanpa internet.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={checkAll}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-900 hover:bg-emerald-100"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Tandai Semua</span>
          </button>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-extrabold">
          <span className="text-slate-900">
            Kesiapan Tas Siaga Anda: <span className="text-sky-700 tabular-nums">{percent}%</span>
          </span>
          <span className="text-xs font-bold text-slate-600 tabular-nums">
            {doneCount} dari {total} perlengkapan siap
          </span>
        </div>
        <div className="mt-2.5 h-3.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className={`h-full rounded-full transition-all duration-300 ${progressColor}`}
            style={{ width: `${percent}%` }}
          />
        </div>
        {percent === 100 && (
          <p className="mt-2 text-xs font-extrabold text-emerald-700">
            Mantap! Seluruh perlengkapan dasar Tas Siaga Anda sudah lengkap dan siap dibawa kapan saja.
          </p>
        )}
      </div>

      {/* Interactive Checklist Items */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TAS_SIAGA_ITEMS.map((item) => {
          const isChecked = Boolean(checked[item.id])
          return (
            <label
              key={item.id}
              className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition ${
                isChecked
                  ? 'border-emerald-400 bg-emerald-50/70'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <input
                type="checkbox"
                checked={isChecked}
                onChange={() => toggleItem(item.id)}
                className="mt-1 h-5 w-5 shrink-0 accent-emerald-600"
              />
              <div>
                <p
                  className={`text-sm font-extrabold ${
                    isChecked ? 'text-emerald-950 line-through decoration-emerald-600/50' : 'text-slate-900'
                  }`}
                >
                  {item.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            </label>
          )
        })}
      </div>
    </section>
  )
}
