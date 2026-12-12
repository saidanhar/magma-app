import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  HeartHandshake,
  MapPin,
  Plus,
  ShieldAlert,
  Trash2,
  Wind,
} from 'lucide-react'
import { useSigap } from '../context/useSigap'
import { ACTIVE_VOLCANOES_38, PROVINCES_38 } from '../data/volcano38Data'

export default function FamilyRadarSection() {
  const {
    evaluatedFamily,
    familyAlerts,
    addFamilyMember,
    removeFamilyMember,
  } = useSigap()

  const [formOpen, setFormOpen] = useState(false)
  const [name, setName] = useState('')
  const [relation, setRelation] = useState('Orang Tua')
  const [selectedProv, setSelectedProv] = useState('')
  const [selectedVolCode, setSelectedVolCode] = useState('')
  const [lat, setLat] = useState('')
  const [lng, setLng] = useState('')
  const [formMsg, setFormMsg] = useState('')

  const activeProvinces = useMemo(
    () =>
      PROVINCES_38.filter((p) =>
        ACTIVE_VOLCANOES_38.some((v) => v.provinceName === p.name),
      ),
    [],
  )

  const filteredActiveVolcanoes = useMemo(
    () =>
      selectedProv
        ? ACTIVE_VOLCANOES_38.filter((v) => v.provinceName === selectedProv)
        : ACTIVE_VOLCANOES_38,
    [selectedProv],
  )

  const handleSelectProvince = (provName) => {
    setSelectedProv(provName)
    setSelectedVolCode('')
    setFormMsg('')

    if (!provName) {
      setLat('')
      setLng('')
      return
    }

    const volsInProv = ACTIVE_VOLCANOES_38.filter((v) => v.provinceName === provName)
    if (volsInProv.length > 0) {
      const primaryVol = [...volsInProv].sort((a, b) => Number(b.ga_status) - Number(a.ga_status))[0]
      setSelectedVolCode(primaryVol.ga_code)
      setLat(String(Number(primaryVol.ga_lat_gapi).toFixed(4)))
      setLng(String(Number(primaryVol.ga_lon_gapi).toFixed(4)))
      if (!name.trim()) {
        setName(`Rumah Keluarga (${provName})`)
      }
    }
  }

  const handleSelectActiveVolcano = (code) => {
    setSelectedVolCode(code)
    const vol = ACTIVE_VOLCANOES_38.find((v) => v.ga_code === code)
    if (!vol) return
    setSelectedProv(vol.provinceName)
    setLat(String(Number(vol.ga_lat_gapi).toFixed(4)))
    setLng(String(Number(vol.ga_lon_gapi).toFixed(4)))
    if (!name.trim()) {
      setName(`Rumah Keluarga (G. ${vol.ga_nama_gapi})`)
    }
    setFormMsg('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const numLat = Number(lat)
    const numLng = Number(lng)
    if (!name.trim() || !Number.isFinite(numLat) || !Number.isFinite(numLng)) {
      setFormMsg('Mohon isi nama lokasi dan koordinat yang valid.')
      return
    }
    addFamilyMember({ name, relation, lat: numLat, lng: numLng, phone: '' })
    setName('')
    setSelectedProv('')
    setSelectedVolCode('')
    setLat('')
    setLng('')
    setFormMsg('')
    setFormOpen(false)
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-rose-100 px-3.5 py-1 text-xs font-extrabold text-rose-900">
            <HeartHandshake className="h-4 w-4" />
            <span>Radar Pantau Keluarga / Jaga Orang Tua</span>
          </span>
          <h2 className="mt-3 text-xl font-extrabold text-slate-900 sm:text-2xl">
            Pantau Rumah Keluarga
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          aria-expanded={formOpen}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-extrabold text-white shadow-xs transition-all duration-200 hover:bg-slate-800 active:scale-[0.98]"
        >
          <Plus
            className={`h-4 w-4 transition-transform duration-300 ${
              formOpen ? 'rotate-45 text-rose-300' : 'rotate-0'
            }`}
          />
          <span>{formOpen ? 'Tutup Form' : 'Tambah Titik Keluarga'}</span>
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-300 ${
              formOpen ? 'rotate-180' : 'rotate-0'
            }`}
          />
        </button>
      </div>

      {/* Urgent Alert Banner */}
      {familyAlerts.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-rose-400 bg-rose-50 p-4 text-rose-950">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 animate-pulse text-rose-600" />
            <div>
              <p className="text-sm font-extrabold sm:text-base">
                PERINGATAN RADAR KELUARGA: {familyAlerts.length} Lokasi Orang Tua / Keluarga Memasuki Zona Rawan!
              </p>
              <p className="mt-0.5 text-xs font-medium text-rose-900">
                Segera hubungi keluarga yang tercantum di bawah atau cek titik lokasi di peta.
              </p>
            </div>
          </div>
          <Link
            to={`/peta?lat=${familyAlerts[0].lat}&lng=${familyAlerts[0].lng}`}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-rose-700 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-rose-600"
          >
            <MapPin className="h-4 w-4" />
            <span>Cek di Peta</span>
          </Link>
        </div>
      )}

      {/* Animated Dropdown Form */}
      <div
        className={`grid transition-all duration-300 ease-in-out ${
          formOpen ? 'mt-5 grid-rows-[1fr] opacity-100' : 'mt-0 grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 sm:p-5"
          >
            {/* Pilihan Provinsi & Koordinat Gunung Api Aktif */}
            <div className="grid gap-3 rounded-xl border border-sky-200 bg-white p-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700">Provinsi</label>
                <select
                  value={selectedProv}
                  onChange={(e) => handleSelectProvince(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-bold"
                >
                  <option value="">Semua Provinsi ({activeProvinces.length})</option>
                  {activeProvinces.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Koordinat gunung api aktif
                </label>
                <select
                  value={selectedVolCode}
                  onChange={(e) => handleSelectActiveVolcano(e.target.value)}
                  className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-bold"
                >
                  <option value="">-- Pilih Gunung Api Aktif --</option>
                  {filteredActiveVolcanoes.map((v) => (
                    <option key={v.ga_code} value={v.ga_code}>
                      G. {v.ga_nama_gapi} ({v.provinceName} · Lv {v.ga_status})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <label className="block text-xs font-bold text-slate-700">Nama Lokasi / Rumah</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Mis. Rumah Ibu di Bukittinggi"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">Hubungan</label>
                <select
                  value={relation}
                  onChange={(e) => setRelation(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
                >
                  <option value="Orang Tua">Orang Tua</option>
                  <option value="Lansia">Lansia</option>
                  <option value="Kakek / Nenek">Kakek / Nenek</option>
                  <option value="Keluarga">Keluarga</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">Latitude</label>
                <input
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  placeholder="-0.338"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">Longitude</label>
                <input
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  placeholder="100.442"
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                {formMsg && <p className="text-xs font-bold text-rose-700">{formMsg}</p>}
              </div>

              <button
                type="submit"
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-sky-700 px-5 text-sm font-extrabold text-white transition hover:bg-sky-600"
              >
                <Plus className="h-4 w-4" />
                <span>Simpan Pantauan</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Family List Grid */}
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {evaluatedFamily.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 md:col-span-2">
            Belum ada titik keluarga dipantau. Tekan “Tambah Titik Keluarga” untuk memulai.
          </div>
        ) : (
          evaluatedFamily.map((fam) => {
            const isDanger = fam.riskLevel === 'bahaya'
            const isWarn = fam.riskLevel === 'waspada'
            const cardTheme = isDanger
              ? 'border-rose-400 bg-rose-50/90'
              : isWarn
                ? 'border-amber-400 bg-amber-50/90'
                : 'border-emerald-200 bg-emerald-50/50'

            const badgeTheme = isDanger
              ? 'bg-rose-600 text-white'
              : isWarn
                ? 'bg-amber-400 text-slate-950'
                : 'bg-emerald-600 text-white'

            return (
              <div
                key={fam.id}
                className={`flex flex-col justify-between rounded-2xl border-2 p-4 transition ${cardTheme}`}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-extrabold text-slate-700 ring-1 ring-slate-200">
                          {fam.relation}
                        </span>
                        {fam.isSample && (
                          <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            Contoh Pantauan
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-base font-extrabold text-slate-900">{fam.name}</h3>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${badgeTheme}`}
                    >
                      {isDanger ? (
                        <ShieldAlert className="h-3.5 w-3.5" />
                      ) : isWarn ? (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      <span>{fam.statusLabel}</span>
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-semibold text-slate-800">{fam.alertReason}</p>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="font-mono">
                      {fam.lat}, {fam.lng}
                    </span>
                    {fam.isWindTarget && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-200 px-2.5 py-0.5 font-extrabold text-amber-950">
                        <Wind className="h-3 w-3" />
                        <span>Searah Arah Angin Abu</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-end gap-2 border-t border-black/10 pt-3">
                  <Link
                    to={`/peta?lat=${fam.lat}&lng=${fam.lng}`}
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>Lihat di Peta</span>
                  </Link>

                  <button
                    onClick={() => removeFamilyMember(fam.id)}
                    aria-label={`Hapus ${fam.name}`}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </section>
  )
}