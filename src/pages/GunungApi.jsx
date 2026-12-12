import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Activity,
  Camera,
  Code2,
  Copy,
  Download,
  ExternalLink,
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
  getVolcanoStatus,
  getVolcanoStatusDate,
  getVonaDetail,
  getVonaLatest,
  getVonaList,
} from '../api/client'
import { getCapFeed, getCapVenByUuid, getCapVonaByNotice, getCapVonaByVolcano } from '../api/cap'
import { useAsync } from '../hooks/useAsync'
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
  const [onlyVona, setOnlyVona] = useState(false)
  const [page, setPage] = useState(1)
  const [sensorPage, setSensorPage] = useState(0)
  const [lapsusLimit, setLapsusLimit] = useState(12)

  // Filter state
  const [filterCode, setFilterCode] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [filterApplied, setFilterApplied] = useState(false)

  // Modals & CAP state
  const [modalContent, setModalContent] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [capDetail, setCapDetail] = useState(null)
  const [capLoading, setCapLoading] = useState(false)
  const [capError, setCapError] = useState(null)
  const [showRawXml, setShowRawXml] = useState(false)
  const [capQuery, setCapQuery] = useState('264020')
  const [capQueryType, setCapQueryType] = useState('smithsonian')
  const [copiedXml, setCopiedXml] = useState(false)

  const volcanoes = useAsync(getVolcanoList, [])
  const statusList = useAsync(getVolcanoStatus, [])
  const statusDate = useAsync(getVolcanoStatusDate, [])
  const varAll = useAsync(
    () =>
      tab === 'var'
        ? filterApplied && filterCode
          ? filterVar({ code: filterCode, start_date: startDate, end_date: endDate, page })
          : getVarLatestAll()
        : Promise.resolve(null),
    [tab, page, filterApplied, filterCode, startDate, endDate],
  )
  const venLatest = useAsync(() => (tab === 'ven' ? getVenLatest() : Promise.resolve(null)), [tab])
  const venList = useAsync(
    () =>
      tab === 'ven'
        ? filterApplied && filterCode
          ? filterVen({ code: filterCode, start_date: startDate, end_date: endDate, page })
          : getVenList(page)
        : Promise.resolve(null),
    [tab, page, filterApplied, filterCode, startDate, endDate],
  )
  const vonaLatest = useAsync(() => (tab === 'vona' ? getVonaLatest() : Promise.resolve(null)), [tab])
  const vonaList = useAsync(
    () =>
      tab === 'vona'
        ? filterApplied && filterCode
          ? filterVona({ code: filterCode, start_date: startDate, end_date: endDate, page })
          : getVonaList(page)
        : Promise.resolve(null),
    [tab, page, filterApplied, filterCode, startDate, endDate],
  )
  const visual = useAsync(
    () => (tab === 'cctv' ? getVisualCameras({ volcano_code: filterCode, search: q, page: sensorPage, size: 12 }) : Promise.resolve(null)),
    [tab, filterCode, q, sensorPage],
  )
  const helicorder = useAsync(
    () => (tab === 'seismik' ? getHelicorders({ volcano_code: filterCode, search: q, page: sensorPage, size: 12 }) : Promise.resolve(null)),
    [tab, filterCode, q, sensorPage],
  )
  const press = useAsync(
    () =>
      tab === 'lapsus'
        ? getPressReleases({ page, limit: lapsusLimit, volcode: filterCode, search: q, start_date: startDate, end_date: endDate })
        : Promise.resolve(null),
    [tab, page, lapsusLimit, filterCode, q, startDate, endDate],
  )
  const capFeed = useAsync(() => (tab === 'cap' ? getCapFeed() : Promise.resolve(null)), [tab])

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

  const switchTab = (next) => {
    setTab(next)
    setPage(1)
    setSensorPage(0)
    setFilterApplied(false)
    setActionError(null)
  }

  const volArray = Array.isArray(volcanoes.data) ? volcanoes.data : []
  const filteredVolcanoes = volArray.filter((v) => {
    const matchQ =
      v.ga_nama_gapi.toLowerCase().includes(q.toLowerCase()) ||
      v.ga_code.toLowerCase().includes(q.toLowerCase()) ||
      (v.ga_kab_gapi || '').toLowerCase().includes(q.toLowerCase()) ||
      (v.ga_prov_gapi || '').toLowerCase().includes(q.toLowerCase())
    const matchLvl = level === 'semua' || v.ga_status === Number(level)
    const matchVona = !onlyVona || Boolean(v.has_vona)
    return matchQ && matchLvl && matchVona
  })

  const statusGroups = statusDate.data?.latest || statusList.data?.latest || []

  const handleCapLookup = (e) => {
    e.preventDefault()
    const val = capQuery.trim()
    if (!val) return
    if (capQueryType === 'smithsonian') openCapSafe(() => getCapVonaByVolcano(val))
    else if (capQueryType === 'notice') openCapSafe(() => getCapVonaByNotice(val))
    else openCapSafe(() => getCapVenByUuid(val))
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Informasi Gunung Api Indonesia</h1>
        <p className="mt-1 text-base text-slate-600">
          Seluruh fitur data gunung api PVMBG: status 1–4, VAR, VEN, VONA, CCTV/Thermal, Seismik, Siaran Pers, dan CAP XML.
        </p>
      </div>

      {/* Liquid Glass Scrollable Sub-Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {SUB_TABS.map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              onClick={() => switchTab(t.id)}
              className={`group inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-bold transition-all duration-200 active:scale-95 ${
                tab === t.id
                  ? 'bg-gradient-to-r from-slate-900 via-sky-900 to-sky-800 text-white shadow-md shadow-sky-900/20 ring-1 ring-inset ring-white/15'
                  : 'glass-pill text-slate-700 hover:bg-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          )
        })}
      </div>

      {/* TAB: Daftar Gunung Api + Status-Date */}
      {tab === 'daftar' && (
        <div className="space-y-4">
          {statusGroups.length > 0 && (
            <div className="glass-card rounded-3xl p-4">
              <p className="mb-2.5 text-xs font-extrabold uppercase text-slate-500">
                Ringkasan Tingkat Aktivitas &amp; Tanggal Berlaku
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[4, 3, 2, 1].map((lvl) => {
                  const grp = statusGroups.find((g) => g.level === lvl)
                  const m = LEVELS[lvl]
                  return (
                    <button
                      key={lvl}
                      onClick={() => setLevel(String(lvl))}
                      className={`rounded-2xl border p-3 text-left transition ${m.bg} ${
                        level === String(lvl) ? 'ring-2 ring-slate-900' : ''
                      }`}
                    >
                      <p className="text-xs font-extrabold">{m.label}</p>
                      <p className="mt-1 text-2xl font-extrabold tabular-nums">{grp?.jumlah ?? 0}</p>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="glass-card grid gap-3 rounded-3xl p-4 sm:grid-cols-4">
            <div className="relative sm:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari nama gunung, kode (KRA/SMR), kabupaten, atau provinsi..."
                className="min-h-[44px] w-full rounded-2xl border border-white/80 bg-white/75 py-2 pl-9 pr-3 text-sm"
              />
            </div>
            <select
              value={level}
              onChange={(e) => {
                setLevel(e.target.value)
                setSearchParams(e.target.value === 'semua' ? {} : { level: e.target.value })
              }}
              className="min-h-[44px] rounded-2xl border border-white/80 bg-white/75 px-3 py-2 text-sm font-bold"
            >
              <option value="semua">Semua Level Aktivitas</option>
              {[4, 3, 2, 1].map((l) => (
                <option key={l} value={l}>{LEVELS[l].label}</option>
              ))}
            </select>
            <label className="glass-pill inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-2xl px-3 text-xs font-bold text-slate-800">
              <input type="checkbox" checked={onlyVona} onChange={(e) => setOnlyVona(e.target.checked)} />
              <span>Hanya Punya VONA</span>
            </label>
          </div>

          {volcanoes.loading ? (
            <Loading />
          ) : volcanoes.error ? (
            <DataUnavailable title="Daftar Gunung Api: Data tidak tersedia" error={volcanoes.error} onRetry={volcanoes.reload} />
          ) : filteredVolcanoes.length === 0 ? (
            <EmptyState icon={Mountain} title="Tidak ada gunung yang cocok" description="Ubah pencarian atau filter level." />
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredVolcanoes.map((v) => (
                <Link
                  key={v.ga_code}
                  to={`/gunung/${v.ga_code}`}
                  className="glass-card glass-card-hover flex flex-col justify-between rounded-3xl p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-extrabold text-slate-900">G. {v.ga_nama_gapi}</h2>
                        <p className="text-xs font-medium text-slate-600">
                          {v.ga_kab_gapi}, {v.ga_prov_gapi}
                        </p>
                      </div>
                      <LevelBadge level={v.ga_status} size="xs" />
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-bold">
                      {v.has_vona && (
                        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-sky-900">VONA Aktif</span>
                      )}
                      {v.since?.date && (
                        <span className="rounded-full bg-white/80 px-2 py-0.5 text-slate-600">
                          Sejak {v.since.date}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-200/60 pt-3 text-xs font-semibold text-slate-600 tabular-nums">
                    <span>{v.ga_elev_gapi} mdpl · {v.ga_koter_gapi}</span>
                    <span className="font-mono">{v.ga_code}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Search & Filter Bar for VAR / VEN / VONA / Lapsus / Visual / Seismik */}
      {['var', 'ven', 'vona', 'lapsus'].includes(tab) && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setPage(1)
            setFilterApplied(true)
          }}
          className="glass-card grid gap-3 rounded-3xl p-4 sm:grid-cols-5"
        >
          <input
            value={filterCode}
            onChange={(e) => setFilterCode(e.target.value.toUpperCase())}
            placeholder="Kode Gunung (mis. SMR, KRA)"
            className="min-h-[44px] rounded-2xl border border-white/80 bg-white/75 px-3 text-sm"
          />
          {tab === 'lapsus' && (
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari judul laporan..."
              className="min-h-[44px] rounded-2xl border border-white/80 bg-white/75 px-3 text-sm"
            />
          )}
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="min-h-[44px] rounded-2xl border border-white/80 bg-white/75 px-3 text-sm"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="min-h-[44px] rounded-2xl border border-white/80 bg-white/75 px-3 text-sm"
          />
          {tab === 'lapsus' && (
            <select
              value={lapsusLimit}
              onChange={(e) => setLapsusLimit(Number(e.target.value))}
              className="min-h-[44px] rounded-2xl border border-white/80 bg-white/75 px-3 text-sm font-bold"
            >
              <option value={10}>10 / halaman</option>
              <option value={15}>15 / halaman</option>
              <option value={30}>30 / halaman</option>
            </select>
          )}
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-700 px-4 text-sm font-bold text-white shadow-md shadow-sky-600/20"
          >
            <Search className="h-4 w-4" />
            <span>Cari Data</span>
          </button>
        </form>
      )}

      {['cctv', 'seismik'].includes(tab) && (
        <div className="glass-card grid gap-3 rounded-3xl p-4 sm:grid-cols-3">
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setSensorPage(0)
            }}
            placeholder="Cari nama gunung atau stasiun..."
            className="min-h-[44px] rounded-2xl border border-white/80 bg-white/75 px-3 text-sm sm:col-span-2"
          />
          <input
            value={filterCode}
            onChange={(e) => {
              setFilterCode(e.target.value.toUpperCase())
              setSensorPage(0)
            }}
            placeholder="Filter kode gunung (mis. KRA, SMR)"
            className="min-h-[44px] rounded-2xl border border-white/80 bg-white/75 px-3 text-sm"
          />
        </div>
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
                <div key={`${g?.code}-${l?.noticenumber}`} className="glass-card rounded-3xl p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-extrabold text-slate-900">G. {g?.nama} ({g?.code})</h3>
                      <p className="text-xs text-slate-500">
                        Tanggal {l?.tanggal} · Notice #{l?.noticenumber} · Penyusun: {l?.dibuat_oleh}
                      </p>
                    </div>
                    <LevelBadge level={g?.status} size="xs" />
                  </div>
                  <p className="mt-3 text-sm text-slate-700">{l?.visual?.deskripsi}</p>
                  <button
                    onClick={() => openModalSafe(async () => ({ kind: 'var', data: await getVarDetail(g.code, l.noticenumber) }))}
                    className="glass-pill mt-3 inline-flex min-h-[40px] items-center rounded-xl px-3.5 text-xs font-bold text-slate-800 hover:bg-white"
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
              <div className="rounded-3xl border border-orange-300/80 bg-orange-50/85 p-4 text-sm backdrop-blur-md">
                <p className="font-extrabold text-orange-950">
                  Letusan Terkini: G. {venLatest.data.data.nama_gunung_api} ({venLatest.data.data.local_datetime} {venLatest.data.data.time_zone})
                </p>
              </div>
            )}
            {(venList.data?.data || []).map((ven) => (
              <div key={ven.id} className="glass-card rounded-3xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">G. {ven.nama_gunung_api} ({ven.code_ga})</h3>
                    <p className="text-xs text-slate-500">
                      {ven.local_datetime} {ven.time_zone} · {ven.tingkat_aktivitas} · Pelapor: {ven.pelapor}
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-sm text-slate-700">{ven.deskripsi?.visual}</p>
                <button
                  onClick={() => openModalSafe(async () => ({ kind: 'ven', data: (await getVenDetail(ven.id)).data }))}
                  className="glass-pill mt-3 inline-flex min-h-[40px] items-center rounded-xl px-3.5 text-xs font-bold text-slate-800 hover:bg-white"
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
              <div className="rounded-3xl border border-sky-200/80 bg-sky-50/85 p-4 text-sm backdrop-blur-md">
                <p className="font-extrabold text-sky-950">
                  VONA Terkini: G. {vonaLatest.data.data.volcano} ({vonaLatest.data.data.cu_code}) — {vonaLatest.data.data.issued_utc}
                </p>
              </div>
            )}
            {(vonaList.data?.data || []).map((vona) => (
              <div key={vona.uuid} className="glass-card rounded-3xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">G. {vona.volcano} ({vona.code_id})</h3>
                    <p className="font-mono text-xs text-slate-500">
                      {vona.noticenumber} · {vona.issued_utc} · ASL: {vona.vch_asl} m (Summit: {vona.vch_summit} m)
                    </p>
                  </div>
                  <VonaBadge code={vona.cu_code} />
                </div>
                <p className="mt-2 text-sm text-slate-700">{vona.description}</p>
                <button
                  onClick={() => openModalSafe(async () => ({ kind: 'vona', data: (await getVonaDetail(vona.uuid)).data }))}
                  className="glass-pill mt-3 inline-flex min-h-[40px] items-center rounded-xl px-3.5 text-xs font-bold text-slate-800 hover:bg-white"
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
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(visual.data?.data?.data || []).map((cam) => (
                <div key={cam.id} className="glass-card overflow-hidden rounded-3xl">
                  <img src={cam.urls?.[0]} alt={cam.id} referrerPolicy="no-referrer" className="aspect-video w-full bg-slate-900 object-cover" />
                  <div className="flex items-center justify-between p-4 text-sm">
                    <div>
                      <p className="font-bold text-slate-900">{cam.volcano_name} ({cam.volcano_code})</p>
                      <p className="text-xs text-slate-500">
                        {cam.station} · {cam.sensor} · Hit: {cam.hit}
                      </p>
                      <p className="text-[11px] text-slate-400">{formatDateTime(cam.captured_at)}</p>
                    </div>
                    <button
                      onClick={() => openModalSafe(async () => ({ kind: 'cctv', data: (await getVisualDetail(cam.id)).data }))}
                      className="glass-pill rounded-xl px-3 py-1.5 text-xs font-bold"
                    >
                      Perbesar
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {(visual.data?.data?.total || 0) > (visual.data?.data?.limit || 12) && (
              <div className="glass-card flex items-center justify-between rounded-2xl px-4 py-3 text-xs font-bold">
                <span>Halaman {sensorPage + 1} · Total {visual.data.data.total} kamera</span>
                <div className="flex gap-2">
                  <button
                    disabled={sensorPage <= 0}
                    onClick={() => setSensorPage((p) => p - 1)}
                    className="glass-pill rounded-xl px-3 py-1.5 disabled:opacity-40"
                  >
                    Sebelumnya
                  </button>
                  <button
                    disabled={(sensorPage + 1) * (visual.data.data.limit || 12) >= visual.data.data.total}
                    onClick={() => setSensorPage((p) => p + 1)}
                    className="glass-pill rounded-xl px-3 py-1.5 disabled:opacity-40"
                  >
                    Berikutnya
                  </button>
                </div>
              </div>
            )}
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
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              {(helicorder.data?.data?.data || []).map((h) => (
                <div key={h.scnl} className="glass-card overflow-hidden rounded-3xl">
                  <img src={h.preview?.url} alt={h.scnl} referrerPolicy="no-referrer" className="w-full bg-white object-contain" />
                  <div className="flex items-center justify-between border-t border-slate-200/60 p-4 text-sm">
                    <div>
                      <p className="font-bold text-slate-900">{h.volcano_name} ({h.volcano_code})</p>
                      <p className="font-mono text-xs text-slate-500">
                        {h.scnl} · {h.station}/{h.channel}/{h.network}/{h.location}
                      </p>
                    </div>
                    <button
                      onClick={() => openModalSafe(async () => ({ kind: 'seismik', data: (await getHelicorderDetail(h.scnl)).data }))}
                      className="glass-pill rounded-xl px-3 py-1.5 text-xs font-bold"
                    >
                      Ukuran Penuh
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {(helicorder.data?.data?.total || 0) > (helicorder.data?.data?.limit || 12) && (
              <div className="glass-card flex items-center justify-between rounded-2xl px-4 py-3 text-xs font-bold">
                <span>Halaman {sensorPage + 1} · Total {helicorder.data.data.total} stasiun</span>
                <div className="flex gap-2">
                  <button
                    disabled={sensorPage <= 0}
                    onClick={() => setSensorPage((p) => p - 1)}
                    className="glass-pill rounded-xl px-3 py-1.5 disabled:opacity-40"
                  >
                    Sebelumnya
                  </button>
                  <button
                    disabled={(sensorPage + 1) * (helicorder.data.data.limit || 12) >= helicorder.data.data.total}
                    onClick={() => setSensorPage((p) => p + 1)}
                    className="glass-pill rounded-xl px-3 py-1.5 disabled:opacity-40"
                  >
                    Berikutnya
                  </button>
                </div>
              </div>
            )}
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
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {(press.data?.data || []).map((pr) => (
                <article key={pr.id} className="glass-card flex flex-col overflow-hidden rounded-3xl">
                  {pr.thumbnail && (
                    <img src={pr.thumbnail} alt={pr.title} referrerPolicy="no-referrer" className="aspect-video w-full object-cover" />
                  )}
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                        <span>{pr.letter_number}</span>
                        {pr.volcano?.code && (
                          <span className="rounded bg-orange-100 px-1.5 py-0.5 font-bold text-orange-800">{pr.volcano.code}</span>
                        )}
                      </div>
                      <h3 className="mt-2 line-clamp-2 text-base font-extrabold text-slate-900">{pr.title}</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatDateTime(pr.date)} · {pr.author}
                      </p>
                    </div>
                    <button
                      onClick={() => openModalSafe(async () => ({ kind: 'lapsus', data: (await getPressReleaseDetail(pr.route)).data }))}
                      className="glass-pill mt-4 w-full rounded-xl py-2 text-xs font-bold text-slate-800 hover:bg-white"
                    >
                      Baca Siaran Pers
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <Pagination meta={press.data?.meta} page={page} onPageChange={setPage} />
          </div>
        )
      )}

      {/* TAB: CAP XML (Publik tanpa token) */}
      {tab === 'cap' && (
        capFeed.loading || !capFeed.data ? (
          capFeed.error ? (
            <DataUnavailable title="Feed CAP XML: Data tidak tersedia" error={capFeed.error} onRetry={capFeed.reload} />
          ) : (
            <Loading text="Memuat feed CAP publik PVMBG..." />
          )
        ) : (
          <div className="space-y-4">
            {/* Direct CAP Lookup (Smithsonian ID / Notice Number / VEN UUID) */}
            <form onSubmit={handleCapLookup} className="glass-card flex flex-wrap items-center gap-2 rounded-3xl p-4">
              <select
                value={capQueryType}
                onChange={(e) => setCapQueryType(e.target.value)}
                className="min-h-[42px] rounded-2xl border border-white/80 bg-white/80 px-3 text-xs font-bold"
              >
                <option value="smithsonian">VONA by Smithsonian ID</option>
                <option value="notice">VONA by Notice Number</option>
                <option value="ven">VEN by UUID</option>
              </select>
              <input
                value={capQuery}
                onChange={(e) => setCapQuery(e.target.value)}
                placeholder="Misal: 264020, 2026IBU319, atau UUID..."
                className="min-h-[42px] flex-1 rounded-2xl border border-white/80 bg-white/80 px-3 font-mono text-xs"
              />
              <button
                type="submit"
                className="min-h-[42px] rounded-2xl bg-gradient-to-r from-sky-600 to-blue-700 px-4 text-xs font-bold text-white"
              >
                Cari CAP XML
              </button>
            </form>

            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-3">
                <h2 className="text-base font-extrabold text-slate-900">
                  Peringatan Terbaru (Atom CAP Feed · {capFeed.data.entries.length})
                </h2>
                {(capFeed.data?.entries || []).map((entry) => (
                  <button
                    key={entry.id}
                    onClick={() =>
                      openCapSafe(() =>
                        entry.kind === 'ven' ? getCapVenByUuid(entry.refId) : getCapVonaByNotice(entry.refId),
                      )
                    }
                    className="glass-card glass-card-hover w-full rounded-3xl p-4 text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-white/90 px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-slate-700">
                        {entry.kind} · {entry.refId}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">{entry.updated}</span>
                    </div>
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
                  <div className="glass-card sticky top-20 space-y-3 rounded-3xl p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs text-slate-500">ID: {capDetail.identifier}</span>
                        <h3 className="text-lg font-extrabold text-slate-900">{capDetail.headline}</h3>
                        <p className="text-xs font-semibold text-slate-600">{capDetail.area}</p>
                      </div>
                      {capDetail.params?.aviation_color_code && (
                        <VonaBadge code={capDetail.params.aviation_color_code} />
                      )}
                    </div>
                    <p className="text-sm text-slate-700">{capDetail.description}</p>

                    <dl className="grid grid-cols-2 gap-2 rounded-2xl bg-white/70 p-3 text-xs">
                      <div><dt className="text-slate-500">Event / Urgency</dt><dd className="font-bold">{capDetail.event} · {capDetail.urgency}</dd></div>
                      <div><dt className="text-slate-500">Severity / Certainty</dt><dd className="font-bold">{capDetail.severity} · {capDetail.certainty}</dd></div>
                      {Object.entries(capDetail.params || {}).map(([k, v]) => (
                        <div key={k}><dt className="text-slate-500">{k}</dt><dd className="font-mono font-bold">{v}</dd></div>
                      ))}
                    </dl>

                    {capDetail.instruction && (
                      <div className="rounded-2xl bg-amber-50/90 p-3 text-xs whitespace-pre-line text-amber-950">
                        {capDetail.instruction}
                      </div>
                    )}
                    <p className="font-mono text-xs text-slate-500">
                      Berlaku: {capDetail.effective} s/d {capDetail.expires}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        onClick={() => setShowRawXml((s) => !s)}
                        className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold"
                      >
                        <Code2 className="h-3.5 w-3.5" />
                        <span>{showRawXml ? 'Tutup XML' : 'Lihat Raw XML'}</span>
                      </button>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(capDetail.rawXml || '')
                          setCopiedXml(true)
                          setTimeout(() => setCopiedXml(false), 1500)
                        }}
                        className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{copiedXml ? 'Tersalin!' : 'Salin XML'}</span>
                      </button>
                      <button
                        onClick={() => {
                          const blob = new Blob([capDetail.rawXml || ''], { type: 'application/xml' })
                          const url = URL.createObjectURL(blob)
                          const a = document.createElement('a')
                          a.href = url
                          a.download = `cap-${capDetail.identifier || 'alert'}.xml`
                          a.click()
                          URL.revokeObjectURL(url)
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Unduh .xml</span>
                      </button>
                    </div>

                    {showRawXml && (
                      <pre className="max-h-80 overflow-auto rounded-2xl bg-slate-950 p-3 font-mono text-xs text-emerald-300">
                        {capDetail.rawXml}
                      </pre>
                    )}
                  </div>
                ) : (
                  <EmptyState icon={Radio} title="Pilih satu peringatan" description="Ketuk peringatan di sebelah kiri untuk membaca isi lengkap CAP v1.2." />
                )}
              </div>
            </div>
          </div>
        )
      )}

      {actionError && <DataUnavailable title="Detail tidak tersedia" error={actionError} />}

      {/* Universal Detail Modal with Full Postman Fields */}
      <Modal
        open={Boolean(modalContent)}
        onClose={() => setModalContent(null)}
        title="Detail Informasi Resmi PVMBG"
      >
        {modalContent?.kind === 'var' && (
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-lg font-extrabold text-slate-900">
                G. {modalContent.data.gunung_api?.nama} — {modalContent.data.laporan_terakhir?.tanggal}
              </p>
              <p className="text-xs text-slate-500">
                Notice #{modalContent.data.laporan_terakhir?.noticenumber} · Penyusun: {modalContent.data.laporan_terakhir?.dibuat_oleh}
              </p>
            </div>
            {modalContent.data.laporan_terakhir?.visual?.foto && (
              <img src={modalContent.data.laporan_terakhir.visual.foto} alt="Visual VAR" referrerPolicy="no-referrer" className="aspect-video w-full rounded-2xl object-cover" />
            )}
            <div>
              <p className="font-bold text-slate-900">Pengamatan Visual</p>
              <p className="text-slate-700">{modalContent.data.laporan_terakhir?.visual?.deskripsi}</p>
              {modalContent.data.laporan_terakhir?.visual?.lainnya && (
                <p className="mt-1 text-xs text-slate-500">Lainnya: {modalContent.data.laporan_terakhir.visual.lainnya}</p>
              )}
            </div>
            <div>
              <p className="font-bold text-slate-900">Klimatologi</p>
              <p className="text-slate-700">{modalContent.data.laporan_terakhir?.klimatologi?.deskripsi}</p>
            </div>
            {Array.isArray(modalContent.data.laporan_terakhir?.gempa?.deskripsi) && (
              <div>
                <p className="font-bold text-slate-900">Kegempaan</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-slate-700">
                  {modalContent.data.laporan_terakhir.gempa.deskripsi.map((g, i) => (
                    <li key={i}>{g}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="rounded-2xl bg-amber-50 p-4 text-xs whitespace-pre-line text-amber-950">
              {modalContent.data.laporan_terakhir?.rekomendasi}
            </div>
            {modalContent.data.share?.url && (
              <a href={modalContent.data.share.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700">
                <ExternalLink className="h-3.5 w-3.5" /> Buka di MAGMA Indonesia
              </a>
            )}
          </div>
        )}

        {modalContent?.kind === 'ven' && (
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-lg font-extrabold">G. {modalContent.data?.nama_gunung_api} ({modalContent.data?.code_ga})</p>
              <p className="text-xs text-slate-500">
                {modalContent.data?.local_datetime} {modalContent.data?.time_zone} · {modalContent.data?.tingkat_aktivitas} · Pelapor: {modalContent.data?.pelapor}
              </p>
            </div>
            {modalContent.data?.foto && (
              <img src={modalContent.data.foto} alt="Letusan" referrerPolicy="no-referrer" className="aspect-video w-full rounded-2xl object-cover" />
            )}
            <p className="text-slate-800">{modalContent.data?.deskripsi?.visual}</p>
            {modalContent.data?.deskripsi?.instrumental && (
              <p className="text-xs text-slate-600">Instrumental: {modalContent.data.deskripsi.instrumental}</p>
            )}
            <div className="rounded-2xl bg-amber-50 p-4 text-xs whitespace-pre-line">{modalContent.data?.rekomendasi}</div>
            {modalContent.data?.share?.url && (
              <a href={modalContent.data.share.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700">
                <ExternalLink className="h-3.5 w-3.5" /> Buka di MAGMA Indonesia
              </a>
            )}
          </div>
        )}

        {modalContent?.kind === 'vona' && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <p className="text-lg font-extrabold">G. {modalContent.data?.volcano} ({modalContent.data?.noticenumber})</p>
              <VonaBadge code={modalContent.data?.cu_code} />
            </div>
            <p className="font-bold text-slate-800">{modalContent.data?.vas}</p>
            <p className="text-slate-700">{modalContent.data?.description}</p>
            {modalContent.data?.volcano_information && (
              <p className="rounded-xl bg-sky-50 p-3 text-xs text-sky-950">Info Gunung: {modalContent.data.volcano_information}</p>
            )}
            {modalContent.data?.remarks && (
              <p className="rounded-xl bg-slate-100 p-3 text-xs text-slate-700">Remarks: {modalContent.data.remarks}</p>
            )}
            <dl className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-50 p-3 text-xs">
              <div><dt className="text-slate-500">Previous Color</dt><dd className="font-bold">{modalContent.data?.prev_code}</dd></div>
              <div><dt className="text-slate-500">Smithsonian ID</dt><dd className="font-mono font-bold">{modalContent.data?.smithsonian_id}</dd></div>
              <div><dt className="text-slate-500">Tinggi Abu ASL / Summit</dt><dd className="font-bold">{modalContent.data?.vch_asl} m / {modalContent.data?.vch_summit} m</dd></div>
              <div><dt className="text-slate-500">Lokasi DMS</dt><dd className="font-mono">{modalContent.data?.location}</dd></div>
              <div><dt className="text-slate-500">Issued UTC</dt><dd className="font-mono">{modalContent.data?.issued_utc || modalContent.data?.issued}</dd></div>
              <div><dt className="text-slate-500">Tipe / Sent</dt><dd className="font-bold">{modalContent.data?.type || '-'} {modalContent.data?.sent ? '· Sent' : ''}</dd></div>
            </dl>
            {modalContent.data?.vch_other && (
              <p className="text-xs text-slate-600">Keterangan Tinggi Abu Lainnya: {modalContent.data.vch_other}</p>
            )}
            {modalContent.data?.share?.url && (
              <a href={modalContent.data.share.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700">
                <ExternalLink className="h-3.5 w-3.5" /> Buka di MAGMA Indonesia
              </a>
            )}
          </div>
        )}

        {modalContent?.kind === 'cctv' && (
          <div className="space-y-3">
            <div className="grid gap-2">
              {(modalContent.data?.urls || []).map((u, idx) => (
                <img key={idx} src={u} alt={`${modalContent.data?.id}-${idx}`} referrerPolicy="no-referrer" className="w-full rounded-2xl" />
              ))}
            </div>
            <p className="text-sm font-extrabold text-slate-900">
              {modalContent.data?.volcano_name ? `G. ${modalContent.data.volcano_name}` : ''} ({modalContent.data?.volcano_code || '-'})
            </p>
            <p className="text-xs text-slate-600">
              Kamera: {modalContent.data?.id} · Stasiun: {modalContent.data?.station || '-'} · Sensor: {modalContent.data?.sensor || '-'} · Diambil: {formatDateTime(modalContent.data?.captured_at)} · Hit: {modalContent.data?.hit ?? 0}
            </p>
          </div>
        )}

        {modalContent?.kind === 'seismik' && (
          <div className="space-y-3">
            <img src={modalContent.data?.preview?.url} alt={modalContent.data?.scnl} referrerPolicy="no-referrer" className="w-full rounded-2xl border" />
            <p className="text-sm font-extrabold text-slate-900">
              {modalContent.data?.volcano_name ? `G. ${modalContent.data.volcano_name}` : ''} ({modalContent.data?.volcano_code || '-'})
            </p>
            <p className="font-mono text-xs text-slate-600">
              SCNL: {modalContent.data?.scnl} · Stasiun: {modalContent.data?.station} · Channel: {modalContent.data?.channel} · Network: {modalContent.data?.network} · Location: {modalContent.data?.location || '-'} · Hit: {modalContent.data?.hit ?? 0}
            </p>
          </div>
        )}

        {modalContent?.kind === 'lapsus' && (
          <div className="space-y-4 text-sm">
            {modalContent.data?.thumbnail && (
              <img src={modalContent.data.thumbnail} alt={modalContent.data?.title} referrerPolicy="no-referrer" className="aspect-video w-full rounded-2xl object-cover" />
            )}
            <div>
              <h3 className="text-lg font-extrabold">{modalContent.data?.title}</h3>
              <p className="text-xs text-slate-500">
                {modalContent.data?.letter_number} · {modalContent.data?.author} · {formatDateTime(modalContent.data?.date)} · Hit: {modalContent.data?.hit ?? 0}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
                {modalContent.data?.volcano && (
                  <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-orange-900">
                    {typeof modalContent.data.volcano === 'string' ? modalContent.data.volcano : modalContent.data.volcano?.nama || modalContent.data.volcano?.ga_nama_gapi}
                  </span>
                )}
                {(modalContent.data?.categories || []).map((c, idx) => (
                  <span key={idx} className="rounded-full bg-sky-100 px-2.5 py-0.5 text-sky-900">
                    {typeof c === 'string' ? c : c.name || c.title}
                  </span>
                ))}
                {(modalContent.data?.tags || []).map((t, idx) => (
                  <span key={idx} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">
                    #{typeof t === 'string' ? t : t.name || t.tag}
                  </span>
                ))}
              </div>
            </div>
            <div className="report-html" dangerouslySetInnerHTML={{ __html: modalContent.data?.content || '' }} />
            {Array.isArray(modalContent.data?.images) && modalContent.data.images.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2">
                {modalContent.data.images.map((img, i) => (
                  <img key={i} src={typeof img === 'string' ? img : img.url} alt={`Lampiran ${i + 1}`} referrerPolicy="no-referrer" className="w-full rounded-2xl border object-cover" />
                ))}
              </div>
            )}
            {Array.isArray(modalContent.data?.maps) && modalContent.data.maps.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-700">Peta Lampiran:</p>
                {modalContent.data.maps.map((m, i) => (
                  <a key={i} href={typeof m === 'string' ? m : m.url} target="_blank" rel="noreferrer" className="block text-xs font-bold text-sky-700 hover:underline">
                    {(typeof m === 'object' && m.title) || `Peta #${i + 1}`} →
                  </a>
                ))}
              </div>
            )}
            {Array.isArray(modalContent.data?.documents) && modalContent.data.documents.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-700">Dokumen Terlampir:</p>
                {modalContent.data.documents.map((doc, i) => (
                  <a key={i} href={typeof doc === 'string' ? doc : doc.url} target="_blank" rel="noreferrer" className="block text-xs font-bold text-sky-700 hover:underline">
                    {(typeof doc === 'object' && (doc.title || doc.name)) || `Dokumen #${i + 1}`} →
                  </a>
                ))}
              </div>
            )}
            {modalContent.data?.detail_url && (
              <a href={modalContent.data.detail_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700">
                <ExternalLink className="h-3.5 w-3.5" /> Buka Siaran Pers Resmi
              </a>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
