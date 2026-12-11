import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Compass,
  FileCheck2,
  Flame,
  Mountain,
  Plane,
  Star,
} from 'lucide-react'
import {
  getDashboardRektek,
  getDashboardStatistics,
  getDashboardVolcanoes,
  getHighlights,
  getVenLatest,
  getVolcanoList,
  getVolcanoStatusDate,
  getVonaLatest,
  getWatchlist,
} from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { LEVELS, formatDateTime } from '../lib/levels'
import LevelBadge, { VonaBadge } from '../components/LevelBadge'
import { ErrorBox, Loading } from '../components/Status'

export default function Beranda() {
  const [period, setPeriod] = useState(7)
  const [selectedLevel, setSelectedLevel] = useState(4)

  const volcanoes = useAsync(getVolcanoList, [])
  const statusDate = useAsync(getVolcanoStatusDate, [])
  const dashVolcanoes = useAsync(getDashboardVolcanoes, [])
  const highlights = useAsync(getHighlights, [])
  const rektek = useAsync(getDashboardRektek, [])
  const stats = useAsync(() => getDashboardStatistics(period), [period])
  const venLatest = useAsync(getVenLatest, [])
  const vonaLatest = useAsync(getVonaLatest, [])
  const watchlist = useAsync(getWatchlist, [])

  if (volcanoes.loading && statusDate.loading) return <Loading />
  if (volcanoes.error) return <ErrorBox error={volcanoes.error} onRetry={volcanoes.reload} />

  const statusGroups = statusDate.data?.latest || dashVolcanoes.data?.latest || []
  const sortedGroups = [...statusGroups].sort((a, b) => b.level - a.level)
  const activeGroup = sortedGroups.find((g) => g.level === selectedLevel) || sortedGroups[0]

  const statData = stats.data || { var: 0, ven: 0, vona: 0 }
  const statMax = Math.max(1, statData.var, statData.ven, statData.vona)

  const watchedCodes = watchlist.data?.volcanoes || []
  const watchedVolcanoes = (volcanoes.data || []).filter((v) => watchedCodes.includes(v.ga_code))

  const latestVen = venLatest.data?.data
  const latestVona = vonaLatest.data?.data
  const hl = highlights.data

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-orange-950 p-6 text-white shadow-lg">
        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/15 px-3 py-1 text-xs font-semibold text-orange-300">
              <Flame className="h-3.5 w-3.5" /> PVMBG — Badan Geologi ESDM
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Pusat Pemantauan Geohazard Indonesia
            </h1>
            <p className="text-sm text-slate-300">
              Pemantauan terpadu aktivitas gunung api (VAR, VEN, VONA), CCTV &amp; seismogram helicorder, kajian gempa bumi, gerakan tanah, serta peringatan dini CAP XML.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/peta"
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-orange-500"
            >
              <Compass className="h-4 w-4" /> Cek Bahaya Lokasi
            </Link>
            <Link
              to="/monitoring"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-slate-100 hover:bg-slate-800"
            >
              <Activity className="h-4 w-4" /> Live CCTV &amp; Seismik
            </Link>
          </div>
        </div>
      </section>

      {/* Level IV -> I Status Summary Cards */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[4, 3, 2, 1].map((lvl) => {
          const grp = statusGroups.find((g) => g.level === lvl)
          const count = grp?.jumlah ?? (volcanoes.data || []).filter((v) => v.ga_status === lvl).length
          const meta = LEVELS[lvl]
          const isSelected = selectedLevel === lvl
          return (
            <button
              key={lvl}
              onClick={() => setSelectedLevel(lvl)}
              className={`group rounded-2xl border p-4 text-left transition-all ${meta.bg} ${
                isSelected ? 'ring-2 ring-slate-900 shadow-md' : 'hover:shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider opacity-75">Level {lvl}</span>
                <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
              </div>
              <p className="mt-2 text-3xl font-extrabold tabular-nums">{count}</p>
              <p className="mt-0.5 text-xs font-semibold">{meta.label}</p>
            </button>
          )
        })}
      </section>

      {/* Selected Level Volcanoes + Activity Statistics */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Mountain className="h-5 w-5 text-orange-600" />
              <h2 className="font-bold text-slate-900">
                Daftar Gunung Api — {LEVELS[selectedLevel]?.label}
              </h2>
            </div>
            <Link to="/gunung" className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline">
              Lihat semua gunung <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {!activeGroup || activeGroup.daftar_gunungapi.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Tidak ada gunung api pada status {LEVELS[selectedLevel]?.label}.
            </p>
          ) : (
            <div className="mt-4 grid gap-2 sm:grid-cols-2 md:grid-cols-3">
              {activeGroup.daftar_gunungapi.map((entry) => {
                const name = typeof entry === 'string' ? entry : entry.name
                const date = typeof entry === 'string' ? null : entry.date
                const match = (volcanoes.data || []).find(
                  (v) => v.ga_nama_gapi.toLowerCase() === name.toLowerCase(),
                )
                return (
                  <Link
                    key={name}
                    to={match ? `/gunung/${match.ga_code}` : '/gunung'}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm hover:border-orange-300 hover:bg-orange-50/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">{name}</p>
                      {date && <p className="text-[11px] text-slate-500">Sejak {date}</p>}
                    </div>
                    {match && (
                      <span className="ml-2 rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
                        {match.ga_code}
                      </span>
                    )}
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {/* Statistics Widget */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-orange-600" />
              <h2 className="font-bold text-slate-900">Statistik Pelaporan</h2>
            </div>
            <select
              value={period}
              onChange={(e) => setPeriod(Number(e.target.value))}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
            >
              <option value={1}>Hari ini (1 hr)</option>
              <option value={7}>7 hari terakhir</option>
              <option value={30}>30 hari terakhir</option>
            </select>
          </div>

          {stats.loading ? (
            <Loading text="Menghitung statistik..." />
          ) : (
            <div className="mt-4 space-y-4">
              {[
                { key: 'var', label: 'VAR (Laporan Aktivitas)', value: statData.var, bar: 'bg-sky-500' },
                { key: 'ven', label: 'VEN (Kejadian Letusan)', value: statData.ven, bar: 'bg-orange-500' },
                { key: 'vona', label: 'VONA (Peringatan Penerbangan)', value: statData.vona, bar: 'bg-rose-600' },
              ].map((row) => (
                <div key={row.key}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600">{row.label}</span>
                    <span className="font-bold text-slate-900 tabular-nums">{row.value}</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${row.bar} transition-all duration-500`}
                      style={{ width: `${Math.max(6, Math.round((row.value / statMax) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
              <p className="pt-2 text-[11px] text-slate-500">
                Sumber: <code className="rounded bg-slate-100 px-1">/v2/geohazard-dashboard/statistics</code>
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Latest VEN, VONA, Earthquake, & Ground Movement */}
      <section className="grid gap-4 md:grid-cols-2">
        {/* Latest Eruption Notice (VEN) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-600">
              <AlertTriangle className="h-4 w-4" /> Kejadian Letusan Terkini (VEN)
            </span>
            {latestVen && <LevelBadge level={latestVen.tingkat_aktivitas.includes('IV') ? 4 : latestVen.tingkat_aktivitas.includes('III') ? 3 : 2} size="xs" />}
          </div>
          {latestVen ? (
            <div className="mt-3 space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-lg font-bold text-slate-900">G. {latestVen.nama_gunung_api}</h3>
                <span className="font-mono text-xs text-slate-500">
                  {latestVen.local_datetime} {latestVen.time_zone}
                </span>
              </div>
              <p className="line-clamp-3 text-sm text-slate-600">{latestVen.deskripsi?.visual}</p>
              <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
                <span>Pelapor: {latestVen.pelapor}</span>
                <Link to="/laporan?tab=ven" className="font-semibold text-orange-600 hover:underline">
                  Semua VEN →
                </Link>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">Memuat data letusan terkini...</p>
          )}
        </div>

        {/* Latest VONA */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-600">
              <Plane className="h-4 w-4" /> VONA Penerbangan Terkini
            </span>
            {latestVona && <VonaBadge code={latestVona.cu_code} />}
          </div>
          {latestVona ? (
            <div className="mt-3 space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-lg font-bold text-slate-900">
                  G. {latestVona.volcano} <span className="font-mono text-xs font-normal text-slate-500">({latestVona.noticenumber})</span>
                </h3>
                <span className="font-mono text-xs text-slate-500">{formatDateTime(latestVona.issued_utc)} UTC</span>
              </div>
              <p className="line-clamp-3 text-sm text-slate-600">{latestVona.description}</p>
              <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
                <span>Ketinggian Abu ASL: {latestVona.vch_asl} m</span>
                <Link to="/laporan?tab=vona" className="font-semibold text-orange-600 hover:underline">
                  Semua VONA →
                </Link>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">Memuat data VONA terkini...</p>
          )}
        </div>
      </section>

      {/* Highlights & Rekomendasi Teknis */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Gempa Bumi Terkini</h3>
          {hl?.gempa_bumi ? (
            <div className="mt-2 space-y-1.5">
              <p className="font-bold text-slate-900">{hl.gempa_bumi.lokasi}</p>
              <p className="font-mono text-xs text-slate-500">
                {hl.gempa_bumi.date} {hl.gempa_bumi.zone}
              </p>
              <Link to="/bencana?tab=gempa" className="inline-block pt-1 text-xs font-semibold text-orange-600 hover:underline">
                Lihat kajian gempa →
              </Link>
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-500">Tidak ada data terbaru.</p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Gerakan Tanah Terkini</h3>
          {hl?.gerakan_tanah ? (
            <div className="mt-2 space-y-1.5">
              <p className="line-clamp-2 font-bold text-slate-900">{hl.gerakan_tanah.lokasi}</p>
              <p className="font-mono text-xs text-slate-500">
                {hl.gerakan_tanah.date} {hl.gerakan_tanah.zone}
              </p>
              <Link to="/bencana?tab=longsor" className="inline-block pt-1 text-xs font-semibold text-orange-600 hover:underline">
                Lihat tanggapan gerakan tanah →
              </Link>
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-500">Tidak ada data terbaru.</p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <FileCheck2 className="h-4 w-4 text-orange-600" /> Rekomendasi Teknis Terbaru
          </div>
          {rektek.data ? (
            <ul className="mt-2 space-y-2 text-xs">
              {rektek.data.lapsus && (
                <li className="border-l-2 border-sky-500 pl-2.5">
                  <span className="font-semibold text-slate-800">Lapsus:</span>{' '}
                  <span className="line-clamp-1 text-slate-600">{rektek.data.lapsus.context}</span>
                </li>
              )}
              {rektek.data['gerakan-tanah'] && (
                <li className="border-l-2 border-amber-500 pl-2.5">
                  <span className="font-semibold text-slate-800">Gerakan Tanah:</span>{' '}
                  <span className="line-clamp-1 text-slate-600">{rektek.data['gerakan-tanah'].context}</span>
                </li>
              )}
              {rektek.data['analisis-geologi'] && (
                <li className="border-l-2 border-rose-500 pl-2.5">
                  <span className="font-semibold text-slate-800">Gempa:</span>{' '}
                  <span className="line-clamp-1 text-slate-600">{rektek.data['analisis-geologi'].context}</span>
                </li>
              )}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">Memuat rekomendasi teknis...</p>
          )}
        </div>
      </section>

      {/* Watchlist Quick Access */}
      {watchedVolcanoes.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Star className="h-4 w-4 fill-amber-400 text-amber-500" /> Gunung Api Pantauan Anda (Watchlist)
            </h2>
            <Link to="/gunung" className="text-xs font-semibold text-orange-600 hover:underline">
              Kelola watchlist →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {watchedVolcanoes.map((v) => (
              <Link
                key={v.ga_code}
                to={`/gunung/${v.ga_code}`}
                className="flex flex-col justify-between rounded-xl border border-slate-200 p-3.5 transition hover:border-orange-300 hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">{v.ga_nama_gapi}</p>
                    <p className="text-xs text-slate-500">{v.ga_prov_gapi}</p>
                  </div>
                  <LevelBadge level={v.ga_status} size="xs" />
                </div>
                <p className="mt-3 font-mono text-[11px] text-slate-500 tabular-nums">
                  {v.ga_elev_gapi} mdpl · {v.ga_code}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
