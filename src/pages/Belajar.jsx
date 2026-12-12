import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Globe2,
  HelpCircle,
  History,
  Info,
  MapPin,
  Mountain,
  RotateCcw,
  Search,
  ShieldCheck,
  Users,
  Wind,
} from 'lucide-react'
import {
  ACTIVE_VOLCANOES_38,
  LEVEL_PLAIN_LANGUAGE,
  NON_ACTIVE_VOLCANOES_38,
  PROVINCES_38,
  VOLCANO_TIMELINE_MILESTONES,
} from '../data/volcano38Data'
import { LEVELS } from '../lib/levels'
import { Modal } from '../components/Status'

const MAIN_TABS = [
  { id: 'jelajah', label: 'Jelajah 38 Provinsi', icon: Globe2 },
  { id: 'sejarah', label: 'Sejarah & Linimasa Letusan', icon: History },
  { id: 'edukasi', label: 'Panduan Edukasi & Kuis', icon: BookOpen },
]

const STORIES = [
  {
    id: 'gunung',
    title: 'Cerita 1: Saat Gunung Api Batuk (Meletus)',
    icon: Mountain,
    color: 'from-orange-500 to-amber-500',
    pages: [
      {
        caption: 'Di dalam perut bumi ada batuan panas bernama magma. Kadang gunung api mengeluarkan asap, abu, dan batu pijar.',
        tip: 'Jangan mendekat ke puncak gunung api!',
        svg: (
          <svg viewBox="0 0 320 180" className="w-full rounded-2xl bg-sky-100">
            <rect width="320" height="180" fill="#e0f2fe" />
            <circle cx="265" cy="40" r="22" fill="#fde047" />
            <path d="M145 65 Q135 35 160 20 Q190 12 195 38 Q180 55 170 65 Z" fill="#94a3b8" />
            <polygon points="30,170 135,62 175,62 290,170" fill="#78350f" />
            <polygon points="135,62 155,75 175,62 195,95 115,95" fill="#f97316" />
            <rect y="160" width="320" height="20" fill="#16a34a" />
          </svg>
        ),
      },
      {
        caption: 'Jika turun hujan abu, kita harus memakai masker, kacamata, dan baju lengan panjang serta mengikuti arah evakuasi yang berlawanan dengan angin.',
        tip: 'Radius bahaya selalu mengikuti pengumuman resmi tiap gunung.',
        svg: (
          <svg viewBox="0 0 320 180" className="w-full rounded-2xl bg-amber-50">
            <rect width="320" height="180" fill="#fef3c7" />
            <circle cx="160" cy="75" r="34" fill="#fed7aa" />
            <rect x="135" y="75" width="50" height="24" rx="8" fill="#38bdf8" />
            <rect x="132" y="60" width="24" height="12" rx="4" fill="#0f172a" opacity="0.8" />
            <rect x="164" y="60" width="24" height="12" rx="4" fill="#0f172a" opacity="0.8" />
            <path d="M120 155 C120 118 200 118 200 155 Z" fill="#0284c7" />
            <circle cx="60" cy="40" r="4" fill="#64748b" />
            <circle cx="250" cy="50" r="5" fill="#64748b" />
            <circle cx="95" cy="95" r="3" fill="#64748b" />
          </svg>
        ),
      },
    ],
  },
]

const QUIZ = [
  {
    q: 'Gunung api berstatus Level 4 (Awas) berwarna apa dan apa yang harus kita lakukan?',
    options: [
      'Hijau — Bermain di dekat puncak gunung',
      'Merah — Segera mengungsi ke tempat aman sesuai arahan petugas & orang tua',
      'Kuning — Mendekat untuk berfoto di kawah',
    ],
    answer: 1,
    explain: 'Level 4 (Awas) berwarna merah. Artinya sangat berbahaya dan warga di zona rawan harus segera menuju titik kumpul aman.',
  },
  {
    q: 'Jika terjadi hujan abu vulkanik, ke arah mana rute evakuasi yang paling aman dipilih?',
    options: [
      'Menuju tempat yang melawan atau menyamping dari arah tiupan angin abu',
      'Mengikuti arah hembusan angin supaya cepat',
      'Masuk ke aliran sungai berhulu puncak gunung',
    ],
    answer: 0,
    explain: 'Rute berlawanan atau menyamping arah angin menghindarkan kita dari hujan abu pekat, jarak pandang nol, dan gangguan pernapasan.',
  },
  {
    q: 'Apa perbedaan Gunung Api Aktif (Tipe A) dengan Gunung Api Tidak Aktif / Purba?',
    options: [
      'Keduanya sama-sama sering meletus setiap tahun',
      'Gunung Aktif masih dipantau level 1–4 karena berpotensi erupsi, sedangkan Gunung Purba sudah tidak beraktivitas magmatik modern',
      'Gunung Purba selalu lebih berbahaya daripada Tipe A',
    ],
    answer: 1,
    explain: 'Gunung Api Tidak Aktif / Purba (seperti Toba, Muria, Nglanggeran, Baluran) tidak memicu status bahaya erupsi modern.',
  },
]

export default function Belajar() {
  const [mainTab, setMainTab] = useState('jelajah')

  // Tab 1: 38 Provinces Encyclopedia State
  const [selectedProvince, setSelectedProvince] = useState('semua')
  const [statusFilter, setStatusFilter] = useState('semua') // semua | aktif | nonaktif
  const [searchText, setSearchText] = useState('')
  const [detailVolcano, setDetailVolcano] = useState(null)

  // Tab 3: Story + Quiz State
  const [pageIdx, setPageIdx] = useState(0)
  const [quizIdx, setQuizIdx] = useState(0)
  const [selectedOpt, setSelectedOpt] = useState(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)

  // Combine Active + Non-Active cleanly ONLY inside Belajar Encyclopedia
  const allEncyclopediaVolcanoes = useMemo(() => {
    const activeItems = ACTIVE_VOLCANOES_38.map((v) => ({
      id: `act-${v.ga_code}`,
      code: v.ga_code,
      name: v.ga_nama_gapi,
      provinceName: v.provinceName,
      kabupaten: v.ga_kab_gapi,
      elevation: v.ga_elev_gapi,
      lat: v.ga_lat_gapi,
      lng: v.ga_lon_gapi,
      isActive: true,
      level: v.ga_status,
      volcanoType: v.volcanoType || 'Tipe A',
      radiusKm: v.radiusKm,
      description: v.description,
      currentCondition: v.currentCondition,
      eruptionHistory: v.eruptionHistory || [],
    }))

    const nonActiveItems = NON_ACTIVE_VOLCANOES_38.map((v) => ({
      ...v,
      isActive: false,
      level: null,
      radiusKm: null,
    }))

    return [...activeItems, ...nonActiveItems]
  }, [])

  const selectedProvInfo = PROVINCES_38.find((p) => p.name === selectedProvince) || null

  const filteredEncyclopedia = useMemo(() => {
    return allEncyclopediaVolcanoes.filter((v) => {
      if (selectedProvince !== 'semua' && v.provinceName !== selectedProvince) return false
      if (statusFilter === 'aktif' && !v.isActive) return false
      if (statusFilter === 'nonaktif' && v.isActive) return false
      if (searchText.trim()) {
        const q = searchText.toLowerCase()
        const hay = `${v.name} ${v.provinceName} ${v.kabupaten} ${v.volcanoType}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [allEncyclopediaVolcanoes, selectedProvince, statusFilter, searchText])

  const filteredTimelineItems = useMemo(() => {
    if (!searchText.trim()) return allEncyclopediaVolcanoes
    const q = searchText.toLowerCase()
    return allEncyclopediaVolcanoes.filter((v) =>
      `${v.name} ${v.provinceName} ${v.eruptionHistory.map((h) => `${h.year} ${h.title}`).join(' ')}`
        .toLowerCase()
        .includes(q),
    )
  }, [allEncyclopediaVolcanoes, searchText])

  const hasActiveFilter =
    selectedProvince !== 'semua' || statusFilter !== 'semua' || searchText.trim() !== ''

  const handleResetFilters = () => {
    setSelectedProvince('semua')
    setStatusFilter('semua')
    setSearchText('')
  }

  const story = STORIES[0]
  const page = story.pages[pageIdx]
  const currentQ = QUIZ[quizIdx]

  const handleSelectOption = (idx) => {
    if (selectedOpt !== null) return
    setSelectedOpt(idx)
    if (idx === currentQ.answer) setScore((s) => s + 1)
  }

  const handleNextQuiz = () => {
    if (quizIdx + 1 >= QUIZ.length) setFinished(true)
    else {
      setQuizIdx((i) => i + 1)
      setSelectedOpt(null)
    }
  }

  const handleResetQuiz = () => {
    setQuizIdx(0)
    setSelectedOpt(null)
    setScore(0)
    setFinished(false)
  }

  return (
    <div className="space-y-6">
      <section className="glass-card relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 left-10 h-40 w-40 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="relative">
          <span className="glass-pill inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3.5 py-1 text-xs font-extrabold text-emerald-900">
            <BookOpen className="h-4 w-4" />
            <span>Ensiklopedia Vulkanologi 38 Provinsi &amp; Edukasi Warga</span>
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Belajar Gunung Api Indonesia &amp; Sejarah Letusan
          </h1>
          <p className="mt-1 max-w-3xl text-base text-slate-600">
            Jelajahi gunung api aktif dan tidak aktif/purba di seluruh 38 provinsi Indonesia, pelajari sejarah letusan dari masa ke masa, serta pahami cara menyelamatkan diri.
          </p>
        </div>
      </section>

      {/* 3 Main Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {MAIN_TABS.map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setMainTab(t.id)}
              className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 rounded-2xl px-4 py-2 text-sm font-bold transition ${
                mainTab === t.id
                  ? 'bg-gradient-to-r from-sky-700 to-cyan-600 text-white shadow-md shadow-sky-900/15'
                  : 'glass-card text-slate-700 hover:bg-white/90'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          )
        })}
      </div>

      {/* TAB 1: JELAJAH GUNUNG API 38 PROVINSI (AKTIF & NON-AKTIF) */}
      {mainTab === 'jelajah' && (
        <div className="space-y-5">
          <div className="glass-card grid gap-3 rounded-3xl p-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-slate-600">Pilih Provinsi (38 Provinsi)</label>
              <select
                value={selectedProvince}
                onChange={(e) => setSelectedProvince(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-bold"
              >
                <option value="semua">Semua Provinsi (38 Provinsi)</option>
                {PROVINCES_38.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name} ({p.region})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600">Filter Status Vulkanik</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-bold"
              >
                <option value="semua">Semua Status (Aktif &amp; Non-Aktif)</option>
                <option value="aktif">Masih Aktif (Tipe A / B)</option>
                <option value="nonaktif">Tidak Aktif / Purba / Dormant</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600">Cari Nama Gunung / Daerah</label>
              <div className="relative mt-1">
                <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Mis. Toba, Lawu, Merapi, Tambora..."
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Province Geological Summary Card */}
          {selectedProvInfo && (
            <div
              className={`rounded-2xl border-2 p-5 ${
                selectedProvInfo.isVolcanic
                  ? 'border-sky-200 bg-sky-50 text-sky-950'
                  : 'border-slate-300 bg-slate-100 text-slate-900'
              }`}
            >
              <div className="flex items-start gap-3">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-extrabold">
                      Profil Geologi: Provinsi {selectedProvInfo.name} ({selectedProvInfo.region})
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                        selectedProvInfo.isVolcanic
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-700 text-white'
                      }`}
                    >
                      {selectedProvInfo.isVolcanic ? 'Kawasan Vulkanik' : 'Non-Vulkanik / Paparan Benua'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed">{selectedProvInfo.geologyNote}</p>
                </div>
              </div>
            </div>
          )}

          {/* Compact Summary & Quick Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-bold text-slate-600">
            <span>
              Menampilkan <span className="text-slate-900">{filteredEncyclopedia.length}</span> dari{' '}
              <span className="text-slate-900">{allEncyclopediaVolcanoes.length}</span> gunung api
              {selectedProvInfo ? ` di ${selectedProvInfo.name}` : ' seluruh Indonesia'}
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="glass-pill inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-extrabold text-sky-800 hover:bg-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Filter</span>
              </button>
            )}
          </div>

          {/* Volcano Cards Grid */}
          {filteredEncyclopedia.length === 0 ? (
            <div className="glass-card rounded-3xl border border-dashed border-slate-300/80 p-8 text-center">
              <Compass className="mx-auto h-10 w-10 text-slate-400" />
              <p className="mt-3 text-base font-extrabold text-slate-900">
                {selectedProvInfo && !selectedProvInfo.isVolcanic
                  ? `Tidak Ada Gunung Berapi di Provinsi ${selectedProvInfo.name}`
                  : 'Tidak ada data gunung yang sesuai filter'}
              </p>
              <p className="mx-auto mt-1 max-w-xl text-sm text-slate-600">
                {selectedProvInfo && !selectedProvInfo.isVolcanic
                  ? selectedProvInfo.geologyNote
                  : 'Coba ubah pilihan provinsi, status aktif/non-aktif, atau kata kunci pencarian.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredEncyclopedia.map((v) => {
                const lvlMeta = v.isActive ? LEVELS[Number(v.level)] || LEVELS[1] : null
                return (
                  <div
                    key={v.id}
                    className={`glass-card glass-card-hover flex flex-col justify-between rounded-3xl p-5 ${
                      v.isActive ? '' : 'opacity-95'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        {v.isActive ? (
                          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-extrabold ${lvlMeta.badge}`}>
                            <span className={`h-2 w-2 rounded-full ${lvlMeta.dot}`} />
                            <span>AKTIF · {lvlMeta.label}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-200 px-3 py-1 text-[11px] font-extrabold text-slate-800">
                            <span>{v.category.toUpperCase()}</span>
                          </span>
                        )}
                        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                          {v.volcanoType}
                        </span>
                      </div>

                      <h3 className="mt-3 text-lg font-extrabold text-slate-900">{v.name}</h3>
                      <p className="text-xs font-semibold text-slate-500">
                        {v.kabupaten} · Provinsi {v.provinceName}
                      </p>
                      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-700">{v.description}</p>
                    </div>

                    <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-600 tabular-nums">
                        <span>Ketinggian: {v.elevation} mdpl</span>
                        <span>{v.eruptionHistory.length} catatan sejarah</span>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailVolcano(v)}
                          className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-extrabold text-white transition hover:bg-sky-600"
                        >
                          <History className="h-3.5 w-3.5" />
                          <span>Lihat Sejarah &amp; Data</span>
                        </button>
                        {v.isActive && v.code && (
                          <Link
                            to={`/gunung/${v.code}`}
                            className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-slate-300 px-3 text-xs font-bold text-slate-800 hover:bg-slate-50"
                          >
                            Status Live →
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SEJARAH & LINIMASA LETUSAN DARI MASA KE MASA */}
      {mainTab === 'sejarah' && (
        <div className="space-y-6">
          {/* Monumental Indonesian Volcanology Timeline */}
          <section className="glass-card rounded-3xl p-5 sm:p-7">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
              <Clock className="h-5 w-5 text-orange-600" />
              <span>Linimasa Sejarah Vulkanologi Indonesia</span>
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Jejak letusan besar dari era prasejarah hingga modern yang membentuk bentang alam serta sistem mitigasi Indonesia.
            </p>

            <div className="mt-5 space-y-4 border-l-2 border-sky-200 pl-5">
              {VOLCANO_TIMELINE_MILESTONES.map((item) => (
                <div key={`${item.year}-${item.volcano}`} className="relative rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <span className="absolute -left-[29px] top-5 h-3.5 w-3.5 rounded-full border-2 border-white bg-sky-700 shadow-xs" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-slate-900 px-3 py-0.5 font-mono text-xs font-extrabold text-white">
                      {item.year}
                    </span>
                    <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-extrabold text-orange-900">
                      {item.vei}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-extrabold text-slate-900">
                    {item.volcano} — <span className="font-semibold text-slate-600">{item.province}</span>
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">{item.summary}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Searchable Per-Volcano History Cards */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Arsip Sejarah per Gunung Api</h2>
                <p className="text-sm text-slate-600">Klik kartu gunung untuk melihat riwayat letusan, skala VEI, dan kondisinya kini.</p>
              </div>
              <div className="relative min-w-[260px]">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Cari tahun atau nama gunung..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTimelineItems.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setDetailVolcano(v)}
                  className="glass-card glass-card-hover flex cursor-pointer flex-col justify-between rounded-3xl p-4 text-left hover:border-sky-400/70"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-sky-800">{v.provinceName}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          v.isActive ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-200 text-slate-800'
                        }`}
                      >
                        {v.isActive ? 'Aktif' : 'Non-Aktif / Purba'}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-extrabold text-slate-900">{v.name}</h3>
                    {v.eruptionHistory[0] && (
                      <p className="mt-1.5 text-xs text-slate-600">
                        <b>Catatan Utama ({v.eruptionHistory[0].year}):</b> {v.eruptionHistory[0].title}
                      </p>
                    )}
                  </div>
                  <span className="mt-3 text-xs font-extrabold text-sky-700">Buka Sejarah Lengkap →</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: PANDUAN EDUKASI & KESIAPSIAGAAN WARGA */}
      {mainTab === 'edukasi' && (
        <div className="space-y-8">
          {/* Plain-language Level 1-4 */}
          <section className="space-y-4">
            <h2 className="text-xl font-extrabold text-slate-900">Arti 4 Warna Status Gunung Api (Bahasa Sederhana)</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((lvl) => {
                const info = LEVELS[lvl]
                return (
                  <div key={lvl} className={`flex flex-col justify-between rounded-2xl border-2 p-5 ${info.bg}`}>
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold uppercase">Level {lvl}</span>
                        <span className={`h-4 w-4 rounded-full ${info.dot}`} />
                      </div>
                      <h3 className="mt-2 text-lg font-extrabold">{info.label}</h3>
                      <p className="mt-2 text-sm font-semibold">{LEVEL_PLAIN_LANGUAGE[lvl]}</p>
                    </div>
                    <div className="mt-3 rounded-xl bg-white/85 p-3 text-xs font-bold text-slate-900">
                      Langkah Warga: {info.action}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Active vs Non-Active + Ash/Pyroclastic Safety */}
          <section className="grid gap-4 md:grid-cols-2">
            <div className="glass-card rounded-3xl p-5">
              <h3 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                <Mountain className="h-5 w-5 text-orange-600" />
                <span>Gunung Api Aktif vs Tidak Aktif / Purba</span>
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                <li>
                  <b>Gunung Aktif (Tipe A, B, C):</b> Masih memiliki dapur magma aktif dan catatan letusan atau hembusan fumarol modern sehingga statusnya dipantau PVMBG Level I–IV.
                </li>
                <li>
                  <b>Gunung Tidak Aktif / Purba:</b> Bekas gunung berapi masa lalu (seperti Kaldera Toba, Muria, Baluran, Nglanggeran) yang tidak lagi memicu status bahaya letusan modern.
                </li>
                <li>
                  <b>Wilayah Non-Vulkanik:</b> Pulau Kalimantan dan Papua berada di paparan benua stabil tanpa gunung berapi.
                </li>
              </ul>
            </div>

            <div className="glass-card rounded-3xl p-5">
              <h3 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                <Wind className="h-5 w-5 text-sky-700" />
                <span>Langkah Selamat Saat Hujan Abu &amp; Awan Panas</span>
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                <li>
                  <b>Saat Hujan Abu:</b> Pakai masker N95/kain basah, kacamata rapat, baju lengan panjang, dan matikan AC yang menyedot udara luar.
                </li>
                <li>
                  <b>Pilih Rute Melawan Angin:</b> Cek fitur Peta SIGAP untuk menuju titik kumpul yang berlawanan dengan arah tiupan angin abu.
                </li>
                <li>
                  <b>Waspada Banjir Lahar Dingin:</b> Jauhi jembatan rendah dan sempadan sungai berhulu puncak gunung saat hujan deras turun setelah erupsi.
                </li>
              </ul>
            </div>
          </section>

          {/* Child-Friendly Illustrated Story */}
          <section className="glass-card space-y-4 rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
                <Users className="h-5 w-5 text-sky-700" />
                <span>Cerita Bergambar untuk Anak &amp; Keluarga</span>
              </h2>
            </div>

            <div className="grid items-center gap-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-6 md:grid-cols-2">
              <div>{page.svg}</div>
              <div className="space-y-4">
                <div className={`inline-flex items-center gap-2 rounded-full bg-gradient-to-r px-3 py-1 text-xs font-bold text-white ${story.color}`}>
                  <Mountain className="h-3.5 w-3.5" />
                  <span>{story.title}</span>
                </div>
                <p className="text-lg font-bold leading-relaxed text-slate-900">{page.caption}</p>
                <div className="rounded-xl bg-amber-100 p-3 text-sm font-extrabold text-amber-950">
                  Tips Aman: {page.tip}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    disabled={pageIdx === 0}
                    onClick={() => setPageIdx((p) => p - 1)}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Sebelumnya</span>
                  </button>
                  <span className="text-xs font-bold text-slate-500">
                    Halaman {pageIdx + 1} / {story.pages.length}
                  </span>
                  <button
                    disabled={pageIdx + 1 >= story.pages.length}
                    onClick={() => setPageIdx((p) => p + 1)}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-sky-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
                  >
                    <span>Lanjut</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Quiz */}
          <section className="glass-card rounded-3xl p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
              <HelpCircle className="h-5 w-5 text-emerald-600" />
              <span>Kuis Singkat Kesiapsiagaan Gunung Api</span>
            </h2>

            {finished ? (
              <div className="mt-5 flex flex-col items-center rounded-2xl bg-emerald-50 p-8 text-center">
                <Award className="h-14 w-14 text-emerald-600" />
                <h3 className="mt-3 text-2xl font-extrabold text-emerald-950">
                  Hebat! Nilai Kamu: {score} dari {QUIZ.length}
                </h3>
                <p className="mt-2 max-w-md text-sm font-medium text-emerald-900">
                  Selalu ikuti arahan petugas resmi, pilih rute melawan arah angin abu, dan siapkan Tas Siaga!
                </p>
                <button
                  onClick={handleResetQuiz}
                  className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-extrabold text-white hover:bg-emerald-500"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Main Kuis Lagi</span>
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                  <span>Pertanyaan {quizIdx + 1} dari {QUIZ.length}</span>
                  <span>Skor saat ini: {score}</span>
                </div>
                <p className="text-lg font-extrabold text-slate-900">{currentQ.q}</p>
                <div className="space-y-2.5">
                  {currentQ.options.map((opt, idx) => {
                    const isSelected = selectedOpt === idx
                    const isCorrect = idx === currentQ.answer
                    let cls = 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    if (selectedOpt !== null) {
                      if (isCorrect) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950'
                      else if (isSelected) cls = 'border-rose-400 bg-rose-50 text-rose-950'
                    }
                    return (
                      <button
                        key={idx}
                        onClick={() => handleSelectOption(idx)}
                        className={`flex min-h-[50px] w-full items-center justify-between rounded-2xl border-2 px-4 py-3 text-left text-sm font-bold transition ${cls}`}
                      >
                        <span>{opt}</span>
                        {selectedOpt !== null && isCorrect && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
                      </button>
                    )
                  })}
                </div>
                {selectedOpt !== null && (
                  <div className="rounded-2xl bg-sky-50 p-4 text-sm text-sky-950">
                    <p className="flex items-center gap-2 font-extrabold">
                      <ShieldCheck className="h-4 w-4 text-sky-700" />
                      <span>Penjelasan:</span>
                    </p>
                    <p className="mt-1">{currentQ.explain}</p>
                    <button
                      onClick={handleNextQuiz}
                      className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sky-700 px-4 py-2 text-sm font-bold text-white"
                    >
                      <span>{quizIdx + 1 >= QUIZ.length ? 'Lihat Nilai Akhir' : 'Pertanyaan Berikutnya'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Historical Detail Modal */}
      <Modal
        open={Boolean(detailVolcano)}
        onClose={() => setDetailVolcano(null)}
        title={detailVolcano ? `Sejarah & Data: ${detailVolcano.name}` : ''}
        subtitle={
          detailVolcano
            ? `${detailVolcano.kabupaten}, Provinsi ${detailVolcano.provinceName} · ${detailVolcano.elevation} mdpl · ${detailVolcano.volcanoType}`
            : ''
        }
      >
        {detailVolcano && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              {detailVolcano.isActive ? (
                <span className={`rounded-full border px-3 py-1 text-xs font-extrabold ${(LEVELS[detailVolcano.level] || LEVELS[1]).badge}`}>
                  MASIH AKTIF — {(LEVELS[detailVolcano.level] || LEVELS[1]).label}
                </span>
              ) : (
                <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-extrabold text-slate-800">
                  {detailVolcano.category}
                </span>
              )}
              {detailVolcano.radiusKm && (
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-950">
                  Radius Rekomendasi: {detailVolcano.radiusKm} km
                </span>
              )}
            </div>

            <p className="leading-relaxed text-slate-800">{detailVolcano.description}</p>

            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sky-950">
              <p className="text-xs font-extrabold uppercase">Kondisi Terkini:</p>
              <p className="mt-1 text-sm font-semibold">{detailVolcano.currentCondition}</p>
            </div>

            <div>
              <h4 className="text-sm font-extrabold text-slate-900">Sejarah Letusan dari Masa ke Masa:</h4>
              {(detailVolcano.eruptionHistory || []).length === 0 ? (
                <p className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
                  Belum ada catatan letusan historis yang terdokumentasi.
                </p>
              ) : (
                <div className="mt-3 space-y-3 border-l-2 border-orange-300 pl-4">
                  {detailVolcano.eruptionHistory.map((h, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-extrabold text-slate-900">{h.year}</span>
                        <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-extrabold text-orange-900">
                          {h.vei}
                        </span>
                      </div>
                      <p className="mt-1 font-extrabold text-slate-900">{h.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-700">{h.impact}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {Number.isFinite(detailVolcano.lat) && Number.isFinite(detailVolcano.lng) && (
              <div className="flex flex-wrap gap-2 pt-2">
                <Link
                  to={`/peta?lat=${detailVolcano.lat}&lng=${detailVolcano.lng}`}
                  onClick={() => setDetailVolcano(null)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-sky-700 px-4 text-xs font-extrabold text-white"
                >
                  <MapPin className="h-4 w-4" />
                  <span>Lihat Lokasi di Peta</span>
                </Link>
                {detailVolcano.isActive && detailVolcano.code && (
                  <Link
                    to={`/gunung/${detailVolcano.code}`}
                    onClick={() => setDetailVolcano(null)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-800"
                  >
                    <span>Pantau Detail Live →</span>
                  </Link>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
