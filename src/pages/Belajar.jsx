import { useState } from 'react'
import {
  Activity,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Mountain,
  RotateCcw,
  ShieldCheck,
  Users,
  Waves,
} from 'lucide-react'
import { LEVELS } from '../lib/levels'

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
        caption: 'Jika turun hujan abu, kita harus memakai masker, kacamata, dan baju lengan panjang agar mata serta napas tetap sehat.',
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
  {
    id: 'gempa',
    title: 'Cerita 2: Bumi Bergoyang (Gempa Bumi)',
    icon: Activity,
    color: 'from-sky-600 to-blue-700',
    pages: [
      {
        caption: 'Tiba-tiba lantai bergetar dan lampu goyang! Itu tandanya gempa bumi. Jangan panik dan jangan berlari terburu-buru.',
        tip: 'Ingat 3 kata: Berlutut, Lindungi Kepala, Bertahan!',
        svg: (
          <svg viewBox="0 0 320 180" className="w-full rounded-2xl bg-sky-50">
            <rect width="320" height="180" fill="#f0f9ff" />
            <rect x="75" y="95" width="170" height="12" rx="3" fill="#92400e" />
            <rect x="85" y="107" width="12" height="53" fill="#78350f" />
            <rect x="223" y="107" width="12" height="53" fill="#78350f" />
            <circle cx="160" cy="128" r="14" fill="#fed7aa" />
            <path d="M140 155 C140 138 180 138 180 155 Z" fill="#16a34a" />
            <rect y="160" width="320" height="20" fill="#cbd5e1" />
          </svg>
        ),
      },
      {
        caption: 'Bersembunyilah di bawah meja yang kuat sambil melindungi kepala. Setelah getaran berhenti, berjalanlah keluar ke lapangan terbuka bersama orang tua atau guru.',
        tip: 'Jauhi kaca jendela, lemari tinggi, dan tiang listrik.',
        svg: (
          <svg viewBox="0 0 320 180" className="w-full rounded-2xl bg-emerald-50">
            <rect width="320" height="180" fill="#ecfdf5" />
            <circle cx="60" cy="40" r="20" fill="#fde047" />
            <rect x="25" y="145" width="270" height="35" fill="#22c55e" />
            <circle cx="130" cy="110" r="14" fill="#fed7aa" />
            <rect x="118" y="124" width="24" height="28" rx="6" fill="#0284c7" />
            <circle cx="180" cy="100" r="16" fill="#fed7aa" />
            <rect x="165" y="116" width="30" height="36" rx="6" fill="#f97316" />
          </svg>
        ),
      },
    ],
  },
  {
    id: 'tsunami',
    title: 'Cerita 3: Gelombang Besar dari Laut (Tsunami)',
    icon: Waves,
    color: 'from-cyan-600 to-teal-700',
    pages: [
      {
        caption: 'Jika terjadi gempa kuat di dekat pantai atau ada peringatan tsunami resmi, kita harus segera bersiap menjauh dari pantai.',
        tip: 'Jangan menonton air laut yang surut! Segera menjauh.',
        svg: (
          <svg viewBox="0 0 320 180" className="w-full rounded-2xl bg-cyan-50">
            <rect width="320" height="180" fill="#ecfeff" />
            <path d="M0 120 Q50 85 110 115 T220 110 T320 130 L320 180 L0 180 Z" fill="#0284c7" />
            <polygon points="210,180 270,80 320,80 320,180" fill="#15803d" />
            <circle cx="275" cy="60" r="10" fill="#fed7aa" />
            <rect x="268" y="70" width="14" height="18" rx="4" fill="#ef4444" />
          </svg>
        ),
      },
      {
        caption: 'Ikuti papan petunjuk jalur evakuasi menuju bukit atau bangunan tinggi yang aman, dan selalu pegang tangan orang tua atau guru.',
        tip: 'Tunggu sampai petugas menyatakan kondisi sudah aman.',
        svg: (
          <svg viewBox="0 0 320 180" className="w-full rounded-2xl bg-emerald-50">
            <rect width="320" height="180" fill="#f0fdf4" />
            <polygon points="0,180 180,65 320,65 320,180" fill="#16a34a" />
            <rect x="105" y="110" width="8" height="40" fill="#475569" />
            <rect x="90" y="95" width="46" height="22" rx="4" fill="#0284c7" />
            <path d="M100 106 L126 106 L120 100 M126 106 L120 112" stroke="#ffffff" strokeWidth="2.5" fill="none" />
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
    explain: 'Level 4 (Awas) berwarna merah. Artinya sangat berbahaya dan kita harus segera menjauh ke pos aman bersama orang tua, guru, atau petugas.',
  },
  {
    q: 'Berapa jarak aman saat gunung api sedang berstatus Waspada, Siaga, atau Awas?',
    options: [
      'Bebas asal tidak hujan',
      'Selalu 100 meter saja',
      'Mengikuti radius bahaya resmi yang diumumkan untuk tiap gunung',
    ],
    answer: 2,
    explain: 'Setiap gunung api punya bentuk dan bahaya yang berbeda, jadi jarak aman selalu mengikuti rekomendasi resmi tiap gunung.',
  },
  {
    q: 'Saat terjadi gempa bumi di dalam ruangan, apa tindakan pertama yang paling aman?',
    options: [
      'Berlutut di bawah meja kuat dan lindungi kepala',
      'Berdiri di dekat kaca jendela besar',
      'Naik lift supaya cepat turun',
    ],
    answer: 0,
    explain: 'Berlutut, lindungi kepala di bawah meja yang kokoh, dan bertahan hingga getaran berhenti.',
  },
  {
    q: 'Saat berada di pantai lalu terasa gempa kuat, ke mana kita harus pergi?',
    options: [
      'Mendekati air laut untuk melihat ikan',
      'Segera menuju tempat tinggi mengikuti jalur evakuasi bersama orang tua/petugas',
      'Tetap duduk di tepi pantai',
    ],
    answer: 1,
    explain: 'Setelah gempa kuat di pesisir, segera menjauh dari pantai menuju dataran tinggi tanpa menunggu.',
  },
  {
    q: 'Saat terjadi bencana, arahan siapa yang harus kita ikuti?',
    options: [
      'Kabar yang belum jelas di media sosial',
      'Orang tua, guru, dan petugas resmi',
      'Menebak-nebak sendiri',
    ],
    answer: 1,
    explain: 'Selalu ikuti arahan orang tua, guru di sekolah, dan petugas resmi kebencanaan.',
  },
]

export default function Belajar() {
  const [storyIdx, setStoryIdx] = useState(0)
  const [pageIdx, setPageIdx] = useState(0)

  const [quizIdx, setQuizIdx] = useState(0)
  const [selectedOpt, setSelectedOpt] = useState(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)

  const story = STORIES[storyIdx]
  const page = story.pages[pageIdx]
  const StoryIcon = story.icon

  const currentQ = QUIZ[quizIdx]

  const handleSelectOption = (idx) => {
    if (selectedOpt !== null) return
    setSelectedOpt(idx)
    if (idx === currentQ.answer) setScore((s) => s + 1)
  }

  const handleNextQuiz = () => {
    if (quizIdx + 1 >= QUIZ.length) {
      setFinished(true)
    } else {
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
    <div className="space-y-8">
      <div>
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-extrabold text-emerald-900">
          <BookOpen className="h-4 w-4" />
          <span>Belajar Kesiapsiagaan untuk Anak</span>
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Yuk Kenali Alam &amp; Cara Menjaga Diri!
        </h1>
        <p className="mt-1 text-base text-slate-600">
          Baca cerita bergambar, pahami 4 warna status gunung api, dan coba kuis singkatnya.
        </p>
      </div>

      {/* Reminder Banner */}
      <section className="rounded-2xl border-2 border-sky-300 bg-sky-50 p-5">
        <div className="flex items-start gap-3">
          <Users className="mt-0.5 h-6 w-6 shrink-0 text-sky-700" />
          <div className="text-sm leading-relaxed text-sky-950">
            <p className="text-base font-extrabold">Ingat Pesan Penting Ini:</p>
            <p className="mt-1 font-semibold">
              Selalu ikuti arahan <b>orang tua, guru, dan petugas</b> saat terjadi bencana. Jarak aman atau radius bahaya gunung api selalu mengikuti <b>rekomendasi resmi tiap gunung</b>.
            </p>
          </div>
        </div>
      </section>

      {/* 4 Level Gunung Api */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900">Mengenal 4 Warna Status Gunung Api</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((lvl) => {
            const info = LEVELS[lvl]
            return (
              <div key={lvl} className={`rounded-2xl border-2 p-5 ${info.bg}`}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold uppercase">Level {lvl}</span>
                  <span className={`h-4 w-4 rounded-full ${info.dot}`} />
                </div>
                <h3 className="mt-2 text-lg font-extrabold">{info.label}</h3>
                <p className="mt-2 text-sm font-semibold">Arti: {info.meaning}</p>
                <div className="mt-3 rounded-xl bg-white/80 p-3 text-xs font-bold text-slate-900">
                  Yang harus dilakukan: {info.action}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Cerita Bergambar */}
      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
          <BookOpen className="h-5 w-5 text-sky-700" />
          <span>Cerita Bergambar</span>
        </h2>

        <div className="flex flex-wrap gap-2">
          {STORIES.map((s, idx) => {
            const Icon = s.icon
            return (
              <button
                key={s.id}
                onClick={() => {
                  setStoryIdx(idx)
                  setPageIdx(0)
                }}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
                  storyIdx === idx
                    ? 'bg-sky-700 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{s.id === 'gunung' ? 'Gunung Meletus' : s.id === 'gempa' ? 'Gempa Bumi' : 'Tsunami'}</span>
              </button>
            )
          })}
        </div>

        <div className="grid items-center gap-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-6 md:grid-cols-2">
          <div>{page.svg}</div>
          <div className="space-y-4">
            <div className={`inline-flex items-center gap-2 rounded-full bg-gradient-to-r px-3 py-1 text-xs font-bold text-white ${story.color}`}>
              <StoryIcon className="h-3.5 w-3.5" />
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
                <span>Halaman Sebelumnya</span>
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

      {/* Kuis Singkat */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
          <HelpCircle className="h-5 w-5 text-emerald-600" />
          <span>Kuis Singkat Siaga Bencana</span>
        </h2>

        {finished ? (
          <div className="mt-5 flex flex-col items-center rounded-2xl bg-emerald-50 p-8 text-center">
            <Award className="h-14 w-14 text-emerald-600" />
            <h3 className="mt-3 text-2xl font-extrabold text-emerald-950">
              Hebat! Nilai Kamu: {score} dari {QUIZ.length}
            </h3>
            <p className="mt-2 max-w-md text-sm font-medium text-emerald-900">
              Terus ingat pesan aman: dengarkan orang tua, guru, dan petugas, serta patuhi radius aman resmi tiap gunung!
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
  )
}
