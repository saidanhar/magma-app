import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Mountain, Plane, Search, Star } from 'lucide-react'
import { getExportUrl, getVolcanoList, getWatchlist, toggleWatchVolcano } from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { LEVELS } from '../lib/levels'
import LevelBadge from '../components/LevelBadge'
import { EmptyState, ErrorBox, Loading } from '../components/Status'

export default function DaftarGunung() {
  const { data, loading, error, reload } = useAsync(getVolcanoList, [])
  const watchlist = useAsync(getWatchlist, [])

  const [q, setQ] = useState('')
  const [level, setLevel] = useState('semua')
  const [province, setProvince] = useState('semua')
  const [onlyVona, setOnlyVona] = useState(false)
  const [onlyWatch, setOnlyWatch] = useState(false)
  const [sortBy, setSortBy] = useState('status')

  const provinces = useMemo(() => {
    if (!data) return []
    return [...new Set(data.map((v) => v.ga_prov_gapi).filter(Boolean))].sort()
  }, [data])

  const watchedSet = new Set(watchlist.data?.volcanoes || [])

  const handleToggleWatch = async (e, code) => {
    e.preventDefault()
    e.stopPropagation()
    await toggleWatchVolcano(code)
    watchlist.reload()
  }

  if (loading) return <Loading />
  if (error) return <ErrorBox error={error} onRetry={reload} />

  const filtered = (data || [])
    .filter((v) => {
      const needle = q.toLowerCase()
      const matchText =
        v.ga_nama_gapi.toLowerCase().includes(needle) ||
        v.ga_code.toLowerCase().includes(needle) ||
        (v.ga_kab_gapi || '').toLowerCase().includes(needle) ||
        (v.ga_prov_gapi || '').toLowerCase().includes(needle)
      if (!matchText) return false
      if (level !== 'semua' && v.ga_status !== Number(level)) return false
      if (province !== 'semua' && v.ga_prov_gapi !== province) return false
      if (onlyVona && !v.has_vona) return false
      if (onlyWatch && !watchedSet.has(v.ga_code)) return false
      return true
    })
    .sort((a, b) => {
      if (sortBy === 'status') return b.ga_status - a.ga_status || a.ga_nama_gapi.localeCompare(b.ga_nama_gapi)
      if (sortBy === 'elev') return (b.ga_elev_gapi || 0) - (a.ga_elev_gapi || 0)
      return a.ga_nama_gapi.localeCompare(b.ga_nama_gapi)
    })

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Direktori Gunung Api Aktif</h1>
          <p className="text-sm text-slate-600">
            Menampilkan {filtered.length} dari {data.length} gunung api terpantau PVMBG.
          </p>
        </div>
        <a
          href={getExportUrl('volcanoes', 'csv')}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
        >
          <Download className="h-4 w-4" /> Ekspor CSV
        </a>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama, kode (SMR/MER/KRA), atau wilayah..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-orange-500 focus:bg-white focus:outline-hidden"
            />
          </div>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
          >
            <option value="semua">Semua Level Aktivitas</option>
            {[4, 3, 2, 1].map((l) => (
              <option key={l} value={l}>{LEVELS[l].label}</option>
            ))}
          </select>
          <select
            value={province}
            onChange={(e) => setProvince(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
          >
            <option value="semua">Semua Provinsi</option>
            {provinces.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700">
              <input type="checkbox" checked={onlyVona} onChange={(e) => setOnlyVona(e.target.checked)} className="rounded" />
              Memiliki VONA Aktif
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-700">
              <input type="checkbox" checked={onlyWatch} onChange={(e) => setOnlyWatch(e.target.checked)} className="rounded" />
              Hanya Watchlist ({watchedSet.size})
            </label>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-500">Urutkan:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700"
            >
              <option value="status">Level Tertinggi</option>
              <option value="name">Nama A–Z</option>
              <option value="elev">Elevasi Tertinggi</option>
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Mountain}
          title="Tidak ada gunung api yang cocok"
          description="Coba ubah kata kunci pencarian atau filter level aktivitas."
        />
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((v) => {
            const watched = watchedSet.has(v.ga_code)
            return (
              <Link
                key={v.ga_code}
                to={`/gunung/${v.ga_code}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-orange-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="truncate text-base font-bold text-slate-900 group-hover:text-orange-600">
                          {v.ga_nama_gapi}
                        </h2>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                          {v.ga_code}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {v.ga_kab_gapi}, {v.ga_prov_gapi}
                      </p>
                    </div>
                    <button
                      onClick={(e) => handleToggleWatch(e, v.ga_code)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                      title={watched ? 'Hapus dari Watchlist' : 'Tambah ke Watchlist'}
                    >
                      <Star className={`h-4 w-4 ${watched ? 'fill-amber-400 text-amber-500' : ''}`} />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <LevelBadge level={v.ga_status} size="xs" />
                    {v.has_vona && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
                        <Plane className="h-3 w-3" /> VONA
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 tabular-nums">
                  <span>{v.ga_elev_gapi} mdpl</span>
                  <span>
                    {v.ga_lat_gapi?.toFixed(3)}, {v.ga_lon_gapi?.toFixed(3)}
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
