import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Activity,
  Camera,
  FileText,
  Flame,
  Mountain,
  Newspaper,
  Plane,
  Radio,
  Search,
} from 'lucide-react'
import {
  filterVar,
  filterVen,
  filterVona,
  getHelicorderDetail,
  getHelicorders,
  getPressReleaseDetail,
  getPressReleases,
  getVarDetail,
  getVarLatestAll,
  getVenDetail,
  getVenLatest,
  getVenList,
  getVisualCameras,
  getVisualDetail,
  getVolcanoList,
  getVonaDetail,
  getVonaLatest,
  getVonaList,
} from '../api/client'
import { getCapFeed, getCapVenByUuid, getCapVonaByNotice, getCapVonaByVolcano } from '../api/cap'
import { useAsync } from '../hooks/useAsync'
import { ACTIVE_VOLCANOES_38, LEVEL_PLAIN_LANGUAGE, PROVINCES_38 } from '../data/volcano38Data'
import { LEVELS, formatDateTime } from '../lib/levels'
import LevelBadge, { VonaBadge } from '../components/LevelBadge'
import { DataUnavailable, EmptyState, Loading, Modal, Pagination } from '../components/Status'

const SUB_TABS = [
  { id: 'daftar', label: 'Daftar Gunung', icon: Mountain },
  { id: 'var', label: 'Laporan (VAR)', icon: FileText },
  { id: 'ven', label: 'Letusan (VEN)', icon: Flame },
  { id: 'vona', label: 'Penerbangan (VONA)', icon: Plane },
  { id: 'cctv', label: 'CCTV & Thermal', icon: Camera },
  { id: 'seismik', label: 'Seismik', icon: Activity },
  { id: 'lapsus', label: 'Laporan Khusus', icon: Newspaper },
  { id: 'cap', label: 'Peringatan CAP', icon: Radio },
]

export default function GunungApi() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialLevel = searchParams.get('level') || 'semua'
  const [tab, setTab] = useState('daftar')
  const [q, setQ] = useState('')
  const [level, setLevel] = useState(initialLevel)
  const [provinceFilter, setProvinceFilter] = useState('semua')
  const [page, setPage] = useState(1)
  const [sensorPage, setSensorPage] = useState(0)

  // Date filter state for VAR/VEN/VONA
  const [filterCode, setFilterCode] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [filterApplied, setFilterApplied] = useState(false)

  // Modals
  const [modalContent, setModalContent] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [capDetail, setCapDetail] = useState(null)
  const [capLoading, setCapLoading] = useState(false)
  const [capError, setCapError] = useState(null)

  const openModalSafe = async (loader) => {
    setActionError(null)
    try {
      const content = await loader()
      setModalContent(content)
    } catch (err) {
      setActionError(err)
    }
  }

  const openCapSafe = async (loader) => {
    setCapLoading(true)
    setCapError(null)
    try {
      const c = await loader()
      setCapDetail(c)
    } catch (err) {
      setCapError(err)
    } finally {
      setCapLoading(false)
    }
  }

  const volcanoes = useAsync(getVolcanoList, [])
  const varAll = useAsync(() => (tab === 'var' ? (filterApplied && filterCode ? filterVar({ code: filterCode, start_date: startDate, end_date: endDate, page }) : getVarLatestAll()) : Promise.resolve(null)), [tab, page, filterApplied, filterCode, startDate, endDate])
  const venLatest = useAsync(() => (tab === 'ven' ? getVenLatest() : Promise.resolve(null)), [tab])
  const venList = useAsync(() => (tab === 'ven' ? (filterApplied && filterCode ? filterVen({ code: filterCode, start_date: startDate, end_date: endDate, page }) : getVenList(page)) : Promise.resolve(null)), [tab, page, filterApplied, filterCode, startDate, endDate])
  const vonaLatest = useAsync(() => (tab === 'vona' ? getVonaLatest() : Promise.resolve(null)), [tab])
  const vonaList = useAsync(() => (tab === 'vona' ? (filterApplied && filterCode ? filterVona({ code: filterCode, start_date: startDate, end_date: endDate, page }) : getVonaList(page)) : Promise.resolve(null)), [tab, page, filterApplied, filterCode, startDate, endDate])
  const visual = useAsync(() => (tab === 'cctv' ? getVisualCameras({ volcano_code: filterCode, search: q, page: sensorPage, size: 12 }) : Promise.resolve(null)), [tab, filterCode, q, sensorPage])
  const helicorder = useAsync(() => (tab === 'seismik' ? getHelicorders({ volcano_code: filterCode, search: q, page: sensorPage, size: 12 }) : Promise.resolve(null)), [tab, filterCode, q, sensorPage])
  const press = useAsync(() => (tab === 'lapsus' ? getPressReleases({ page, limit: 12, volcode: filterCode, search: q, start_date: startDate, end_date: endDate }) : Promise.resolve(null)), [tab, page, filterCode, q, startDate, endDate])
  const capFeed = useAsync(() => (tab === 'cap' ? getCapFeed() : Promise.resolve(null)), [tab])

  const switchTab = (next) => {
    setTab(next)
    setPage(1)
    setSensorPage(0)
    setFilterApplied(false)
  }

  const rawVolArray = Array.isArray(volcanoes.data) ? volcanoes.data : ACTIVE_VOLCANOES_38
  // Keep strictly Active Volcanoes in GunungApi, enriched with 38-province metadata
  const volArray = rawVolArray.map((v) => {
    const meta = ACTIVE_VOLCANOES_38.find((a) => a.ga_code === v.ga_code)
    return meta ? { ...meta, ...v, provinceName: meta.provinceName } : v
  })
  const selectedProvMeta = PROVINCES_38.find((p) => p.name === provinceFilter)

  const filteredVolcanoes = volArray.filter((v) => {
    const matchQ =
      v.ga_nama_gapi.toLowerCase().includes(q.toLowerCase()) ||
      v.ga_code.toLowerCase().includes(q.toLowerCase()) ||
      (v.ga_prov_gapi || '').toLowerCase().includes(q.toLowerCase())
    const matchLvl = level === 'semua' || v.ga_status === Number(level)
    const matchProv =
      provinceFilter === 'semua' ||
      v.provinceName === provinceFilter ||
      (v.ga_prov_gapi || '').toLowerCase().includes(provinceFilter.toLowerCase())
    return matchQ && matchLvl && matchProv
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Informasi Gunung Api Indonesia</h1>
        <p className="mt-1 text-base text-slate-600">
          Pantau status level 1–4, laporan harian, kejadian letusan, peringatan penerbangan, kamera, seismik, hingga CAP XML.
        </p>
      </div>

      {/* Horizontal Scrollable Sub-Tabs (Mobile friendly) */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {SUB_TABS.map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              onClick={() => switchTab(t.id)}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                tab === t.id
                  ? 'bg-sky-700 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          )
        })}
      </div>

      {/* TAB: Daftar Gunung Api Aktif (38 Provinsi) */}
      {tab === 'daftar' && (
        <div className="space-y-4">
          <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
            <div className="relative sm:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari nama gunung aktif, kode, atau provinsi..."
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm"
              />
            </div>
            <select
              value={provinceFilter}
              onChange={(e) => setProvinceFilter(e.target.value)}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold"
            >
              <option value="semua">Semua Provinsi (38 Provinsi)</option>
              {PROVINCES_38.map((p) => (
                <option key={p.id} value={p.name}>{p.name}</option>
              ))}
            </select>
            <select
              value={level}
              onChange={(e) => {
                setLevel(e.target.value)
                setSearchParams(e.target.value === 'semua' ? {} : { level: e.target.value })
              }}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold"
            >
              <option value="semua">Semua Level Aktivitas</option>
              {[4, 3, 2, 1].map((l) => (
                <option key={l} value={l}>{LEVELS[l].label}</option>
              ))}
            </select>
          </div>

          {selectedProvMeta && filteredVolcanoes.length === 0 && (
            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-5 text-sm text-sky-950">
              <p className="font-extrabold">Catatan Geologis Provinsi {selectedProvMeta.name}:</p>
              <p className="mt-1 font-medium">{selectedProvMeta.geologyNote}</p>
              <p className="mt-2 text-xs text-sky-800">
                Untuk mempelajari gunung berapi purba / tidak aktif di seluruh 38 provinsi, buka menu{' '}
                <Link to="/belajar" className="font-extrabold underline">Belajar &amp; Ensiklopedia</Link>.
              </p>
            </div>
          )}

          {volcanoes.loading ? (
            <Loading />
          ) : volcanoes.error ? (
            <DataUnavailable title="Daftar Gunung Api: Data tidak tersedia" error={volcanoes.error} onRetry={volcanoes.reload} />
          ) : filteredVolcanoes.length === 0 ? (
            !selectedProvMeta && (
              <EmptyState icon={Mountain} title="Tidak ada gunung aktif yang cocok" description="Ubah kata kunci pencarian, provinsi, atau filter level." />
            )
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredVolcanoes.map((v) => (
                <Link
                  key={v.ga_code}
                  to={`/gunung/${v.ga_code}`}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-sky-400 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-700">
                            {v.volcanoType || 'Tipe A'}
                          </span>
                          {v.radiusKm && (
                            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                              Radius {v.radiusKm} km
                            </span>
                          )}
                        </div>
                        <h2 className="mt-1 text-lg font-extrabold text-slate-900">G. {v.ga_nama_gapi}</h2>
                        <p className="text-xs font-medium text-slate-500">
                          {v.ga_kab_gapi}, {v.ga_prov_gapi}
                        </p>
                      </div>
                      <LevelBadge level={v.ga_status} size="xs" />
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                      {LEVEL_PLAIN_LANGUAGE[Number(v.ga_status)] || v.description}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-slate-600 tabular-nums">
                    <span>{v.ga_elev_gapi} mdpl</span>
                    <span className="font-mono">Kode: {v.ga_code}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Date Filter Bar for VAR / VEN / VONA / Lapsus */}
      {['var', 'ven', 'vona', 'lapsus'].includes(tab) && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setPage(1)
            setFilterApplied(true)
          }}
          className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4"
        >
          <input
            value={filterCode}
            onChange={(e) => setFilterCode(e.target.value.toUpperCase())}
            placeholder="Kode Gunung (mis. SMR, KRA)"
            className="min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm"
          />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm"
          />
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 text-sm font-bold text-white hover:bg-sky-600"
          >
            <Search className="h-4 w-4" />
            <span>Cari Data</span>
          </button>
        </form>
      )}

      {/* TAB: VAR */}
      {tab === 'var' && (
        varAll.loading || !varAll.data ? (
          varAll.error ? (
            <DataUnavailable title="Laporan Aktivitas (VAR): Data tidak tersedia" error={varAll.error} onRetry={varAll.reload} />
          ) : (
            <Loading />
          )
        ) : (
          <div className="space-y-3">
            {(Array.isArray(varAll.data) ? varAll.data : varAll.data?.data || []).map((item) => {
              const g = item.gunung_api
              const l = item.laporan_terakhir
              return (
                <div key={`${g?.code}-${l?.noticenumber}`} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-extrabold text-slate-900">G. {g?.nama}</h3>
                      <p className="text-xs text-slate-500">
                        Tanggal {l?.tanggal} · Notice #{l?.noticenumber} · {l?.dibuat_oleh}
                      </p>
                    </div>
                    <LevelBadge level={g?.status} size="xs" />
                  </div>
                  <p className="mt-3 text-sm text-slate-700">{l?.visual?.deskripsi}</p>
                  <button
                    onClick={() => openModalSafe(async () => ({ kind: 'var', data: await getVarDetail(g.code, l.noticenumber) }))}
                    className="mt-3 inline-flex min-h-[40px] items-center rounded-xl border border-slate-300 px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                  >
                    Baca Laporan Lengkap
                  </button>
                </div>
              )
            })}
            {!Array.isArray(varAll.data) && (
              <Pagination meta={varAll.data?.meta} page={page} onPageChange={setPage} />
            )}
          </div>
        )
      )}

      {/* TAB: VEN */}
      {tab === 'ven' && (
        venList.loading || !venList.data ? (
          venList.error ? (
            <DataUnavailable title="Kejadian Letusan (VEN): Data tidak tersedia" error={venList.error} onRetry={venList.reload} />
          ) : (
            <Loading />
          )
        ) : (
          <div className="space-y-3">
            {venLatest.data?.data && (
              <div className="rounded-2xl border border-orange-300 bg-orange-50 p-4 text-sm">
                <p className="font-extrabold text-orange-950">
                  Letusan Terkini: G. {venLatest.data.data.nama_gunung_api} ({venLatest.data.data.local_datetime} {venLatest.data.data.time_zone})
                </p>
              </div>
            )}
            {(venList.data?.data || []).map((ven) => (
              <div key={ven.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-extrabold text-slate-900">G. {ven.nama_gunung_api}</h3>
                  <span className="text-xs font-bold text-slate-600">
                    {ven.local_datetime} {ven.time_zone}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-700">{ven.deskripsi?.visual}</p>
                <button
                  onClick={() => openModalSafe(async () => ({ kind: 'ven', data: (await getVenDetail(ven.id)).data }))}
                  className="mt-3 inline-flex min-h-[40px] items-center rounded-xl border border-slate-300 px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  Detail Letusan
                </button>
              </div>
            ))}
            <Pagination meta={venList.data?.meta} page={page} onPageChange={setPage} />
          </div>
        )
      )}

      {/* TAB: VONA */}
      {tab === 'vona' && (
        vonaList.loading || !vonaList.data ? (
          vonaList.error ? (
            <DataUnavailable title="Notice Penerbangan (VONA): Data tidak tersedia" error={vonaList.error} onRetry={vonaList.reload} />
          ) : (
            <Loading />
          )
        ) : (
          <div className="space-y-3">
            {vonaLatest.data?.data && (
              <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm">
                <p className="font-extrabold text-sky-950">
                  VONA Terkini: G. {vonaLatest.data.data.volcano} ({vonaLatest.data.data.cu_code}) — {vonaLatest.data.data.issued_utc}
                </p>
              </div>
            )}
            {(vonaList.data?.data || []).map((vona) => (
              <div key={vona.uuid} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">G. {vona.volcano}</h3>
                    <p className="font-mono text-xs text-slate-500">{vona.noticenumber} · {vona.issued_utc}</p>
                  </div>
                  <VonaBadge code={vona.cu_code} />
                </div>
                <p className="mt-2 text-sm text-slate-700">{vona.description}</p>
                <button
                  onClick={() => openModalSafe(async () => ({ kind: 'vona', data: (await getVonaDetail(vona.uuid)).data }))}
                  className="mt-3 inline-flex min-h-[40px] items-center rounded-xl border border-slate-300 px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  Detail VONA
                </button>
              </div>
            ))}
            <Pagination meta={vonaList.data?.meta} page={page} onPageChange={setPage} />
          </div>
        )
      )}

      {/* TAB: CCTV */}
      {tab === 'cctv' && (
        visual.loading || !visual.data ? (
          visual.error ? (
            <DataUnavailable title="Kamera CCTV & Thermal: Data tidak tersedia" error={visual.error} onRetry={visual.reload} />
          ) : (
            <Loading />
          )
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(visual.data?.data?.data || []).map((cam) => (
              <div key={cam.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <img src={cam.urls?.[0]} alt={cam.id} className="aspect-video w-full bg-slate-900 object-cover" />
                <div className="flex items-center justify-between p-4 text-sm">
                  <div>
                    <p className="font-bold text-slate-900">{cam.volcano_name}</p>
                    <p className="text-xs text-slate-500">{cam.station} · {cam.sensor}</p>
                  </div>
                  <button
                    onClick={() => openModalSafe(async () => ({ kind: 'cctv', data: (await getVisualDetail(cam.id)).data }))}
                    className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold"
                  >
                    Perbesar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* TAB: Seismik Helicorder */}
      {tab === 'seismik' && (
        helicorder.loading || !helicorder.data ? (
          helicorder.error ? (
            <DataUnavailable title="Seismik Helicorder: Data tidak tersedia" error={helicorder.error} onRetry={helicorder.reload} />
          ) : (
            <Loading />
          )
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {(helicorder.data?.data?.data || []).map((h) => (
              <div key={h.scnl} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <img src={h.preview?.url} alt={h.scnl} className="w-full object-contain" />
                <div className="flex items-center justify-between border-t border-slate-100 p-4 text-sm">
                  <div>
                    <p className="font-bold text-slate-900">{h.volcano_name}</p>
                    <p className="font-mono text-xs text-slate-500">{h.scnl}</p>
                  </div>
                  <button
                    onClick={() => openModalSafe(async () => ({ kind: 'seismik', data: (await getHelicorderDetail(h.scnl)).data }))}
                    className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold"
                  >
                    Ukuran Penuh
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* TAB: Laporan Khusus / Press Release */}
      {tab === 'lapsus' && (
        press.loading || !press.data ? (
          press.error ? (
            <DataUnavailable title="Laporan Khusus: Data tidak tersedia" error={press.error} onRetry={press.reload} />
          ) : (
            <Loading />
          )
        ) : (
          <div className="space-y-3">
            {(press.data?.data || []).map((pr) => (
              <div key={pr.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="font-mono text-xs text-slate-500">{pr.letter_number} · {formatDateTime(pr.date)}</p>
                <h3 className="mt-1 text-base font-extrabold text-slate-900">{pr.title}</h3>
                <button
                  onClick={() => openModalSafe(async () => ({ kind: 'lapsus', data: (await getPressReleaseDetail(pr.route)).data }))}
                  className="mt-3 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold"
                >
                  Baca Siaran Pers
                </button>
              </div>
            ))}
            <Pagination meta={press.data?.meta} page={page} onPageChange={setPage} />
          </div>
        )
      )}

      {/* TAB: CAP XML (Publik tanpa token!) */}
      {tab === 'cap' && (
        capFeed.loading || !capFeed.data ? (
          capFeed.error ? (
            <DataUnavailable title="Feed CAP XML: Data tidak tersedia" error={capFeed.error} onRetry={capFeed.reload} />
          ) : (
            <Loading text="Memuat feed CAP publik PVMBG..." />
          )
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-slate-900">Peringatan Terbaru (Atom CAP Feed)</h2>
                <button
                  onClick={() => openCapSafe(() => getCapVonaByVolcano('264020'))}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold"
                >
                  Cek VONA G. Agung (264020)
                </button>
              </div>
              {(capFeed.data?.entries || []).map((entry) => (
                <button
                  key={entry.id}
                  onClick={() =>
                    openCapSafe(() =>
                      entry.kind === 'ven' ? getCapVenByUuid(entry.refId) : getCapVonaByNotice(entry.refId),
                    )
                  }
                  className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-sky-400"
                >
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold uppercase">{entry.kind}</span>
                  <p className="mt-1.5 font-extrabold text-slate-900">{entry.title}</p>
                  <p className="mt-1 text-xs text-slate-600">{entry.summary}</p>
                </button>
              ))}
            </div>

            <div>
              {capLoading ? (
                <Loading text="Memuat detail CAP v1.2..." />
              ) : capError ? (
                <DataUnavailable title="Detail CAP XML: Data tidak tersedia" error={capError} />
              ) : capDetail ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                  <h3 className="text-lg font-extrabold text-slate-900">{capDetail.headline}</h3>
                  <p className="text-sm text-slate-700">{capDetail.description}</p>
                  {capDetail.instruction && (
                    <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-950 whitespace-pre-line">
                      {capDetail.instruction}
                    </div>
                  )}
                  <p className="font-mono text-xs text-slate-500">
                    Berlaku: {capDetail.effective} s/d {capDetail.expires}
                  </p>
                </div>
              ) : (
                <EmptyState icon={Radio} title="Pilih satu peringatan" description="Ketuk peringatan di sebelah kiri untuk membaca isi lengkap CAP v1.2." />
              )}
            </div>
          </div>
        )
      )}

      {actionError && <DataUnavailable title="Detail tidak tersedia" error={actionError} />}

      {/* Universal Detail Modal */}
      <Modal
        open={Boolean(modalContent)}
        onClose={() => setModalContent(null)}
        title="Detail Informasi Resmi PVMBG"
      >
        {modalContent?.kind === 'var' && (
          <div className="space-y-3 text-sm">
            <p className="font-bold text-slate-900">G. {modalContent.data.gunung_api?.nama} — {modalContent.data.laporan_terakhir?.tanggal}</p>
            <p>{modalContent.data.laporan_terakhir?.visual?.deskripsi}</p>
            <p>{modalContent.data.laporan_terakhir?.klimatologi?.deskripsi}</p>
            <div className="rounded-xl bg-amber-50 p-4 text-xs whitespace-pre-line">
              {modalContent.data.laporan_terakhir?.rekomendasi}
            </div>
          </div>
        )}
        {modalContent?.kind === 'ven' && (
          <div className="space-y-3 text-sm">
            <p className="font-bold">G. {modalContent.data?.nama_gunung_api}</p>
            <p>{modalContent.data?.deskripsi?.visual}</p>
            <div className="rounded-xl bg-amber-50 p-4 text-xs whitespace-pre-line">{modalContent.data?.rekomendasi}</div>
          </div>
        )}
        {modalContent?.kind === 'vona' && (
          <div className="space-y-3 text-sm">
            <p className="font-bold">G. {modalContent.data?.volcano} ({modalContent.data?.cu_code})</p>
            <p>{modalContent.data?.description}</p>
            {modalContent.data?.remarks && <p className="text-xs text-slate-600">{modalContent.data.remarks}</p>}
          </div>
        )}
        {modalContent?.kind === 'cctv' && (
          <img src={modalContent.data?.urls?.[0]} alt={modalContent.data?.id} className="w-full rounded-xl" />
        )}
        {modalContent?.kind === 'seismik' && (
          <img src={modalContent.data?.preview?.url} alt={modalContent.data?.scnl} className="w-full rounded-xl" />
        )}
        {modalContent?.kind === 'lapsus' && (
          <div className="report-html text-sm" dangerouslySetInnerHTML={{ __html: modalContent.data?.content || '' }} />
        )}
      </Modal>
    </div>
  )
}
