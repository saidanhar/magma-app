import { useEffect, useState } from 'react'
import { Activity, Camera, Maximize2, RefreshCw, Search } from 'lucide-react'
import {
  getHelicorderDetail,
  getHelicorders,
  getVisualCameras,
  getVisualDetail,
  getVolcanoList,
} from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { formatDateTime } from '../lib/levels'
import { EmptyState, ErrorBox, Loading, Modal } from '../components/Status'

export default function Monitoring() {
  const [tab, setTab] = useState('visual')
  const [volcanoCode, setVolcanoCode] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const [tick, setTick] = useState(0)
  const [selectedVisual, setSelectedVisual] = useState(null)
  const [selectedHeli, setSelectedHeli] = useState(null)

  const volcanoes = useAsync(getVolcanoList, [])

  useEffect(() => {
    if (!autoRefresh) return
    const timer = setInterval(() => setTick((t) => t + 1), 30000)
    return () => clearInterval(timer)
  }, [autoRefresh])

  const visual = useAsync(
    () =>
      tab === 'visual'
        ? getVisualCameras({ volcano_code: volcanoCode, search, page, size: 12 })
        : Promise.resolve(null),
    [tab, volcanoCode, search, page, tick],
  )

  const helicorder = useAsync(
    () =>
      tab === 'seismik'
        ? getHelicorders({ volcano_code: volcanoCode, search, page, size: 12 })
        : Promise.resolve(null),
    [tab, volcanoCode, search, page, tick],
  )

  const openVisualModal = async (id) => {
    const res = await getVisualDetail(id)
    setSelectedVisual(res.data)
  }

  const openHeliModal = async (scnl) => {
    const res = await getHelicorderDetail(scnl)
    setSelectedHeli(res.data)
  }

  const vPayload = visual.data?.data
  const hPayload = helicorder.data?.data
  const activePayload = tab === 'visual' ? vPayload : hPayload
  const total = activePayload?.total || 0
  const limit = activePayload?.limit || 12
  const totalPages = Math.max(1, Math.ceil(total / limit))

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pemantauan Visual &amp; Seismik Real-Time</h1>
          <p className="text-sm text-slate-600">
            Aliran frame CCTV/IRCAM/Thermal serta rekaman seismogram helicorder stasiun PVMBG.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            Auto-refresh 30s
          </label>
          <button
            onClick={() => setTick((t) => t + 1)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Muat Ulang
          </button>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex gap-2">
          <button
            onClick={() => {
              setTab('visual')
              setPage(0)
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'visual' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Camera className="h-4 w-4" /> CCTV &amp; Thermal
          </button>
          <button
            onClick={() => {
              setTab('seismik')
              setPage(0)
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'seismik' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Activity className="h-4 w-4" /> Seismik Helicorder
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(0)
              }}
              placeholder="Cari gunung atau stasiun..."
              className="rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={volcanoCode}
            onChange={(e) => {
              setVolcanoCode(e.target.value)
              setPage(0)
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm"
          >
            <option value="">Semua Gunung Api</option>
            {(volcanoes.data || []).map((v) => (
              <option key={v.ga_code} value={v.ga_code}>
                {v.ga_nama_gapi} ({v.ga_code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Visual Grid */}
      {tab === 'visual' && (
        <>
          {visual.loading ? (
            <Loading text="Memuat kamera CCTV & Thermal..." />
          ) : visual.error ? (
            <ErrorBox error={visual.error} onRetry={visual.reload} />
          ) : (vPayload?.data || []).length === 0 ? (
            <EmptyState icon={Camera} title="Tidak ada kamera ditemukan" description="Ubah filter gunung api atau kata kunci." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {vPayload.data.map((cam) => (
                <div key={cam.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md">
                  <div className="relative aspect-video bg-slate-900">
                    <img src={cam.urls?.[0]} alt={cam.id} className="h-full w-full object-cover" />
                    <span className="absolute left-3 top-3 rounded-md bg-slate-950/75 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                      {cam.sensor}
                    </span>
                    <button
                      onClick={() => openVisualModal(cam.id)}
                      className="absolute right-3 top-3 rounded-lg bg-slate-950/75 p-1.5 text-white opacity-90 hover:bg-orange-600"
                      title="Perbesar"
                    >
                      <Maximize2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-slate-900">
                        {cam.volcano_name} <span className="font-mono text-xs text-slate-500">({cam.volcano_code})</span>
                      </p>
                      <span className="font-mono text-slate-500">{cam.station}</span>
                    </div>
                    <p className="mt-1 text-slate-500">
                      Frame: {cam.captured_at ? formatDateTime(cam.captured_at) : 'N/A'} · Hit: {cam.hit}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Seismik Helicorder Grid */}
      {tab === 'seismik' && (
        <>
          {helicorder.loading ? (
            <Loading text="Memuat rekaman helicorder..." />
          ) : helicorder.error ? (
            <ErrorBox error={helicorder.error} onRetry={helicorder.reload} />
          ) : (hPayload?.data || []).length === 0 ? (
            <EmptyState icon={Activity} title="Tidak ada seismometer ditemukan" description="Ubah filter gunung api atau kata kunci." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {hPayload.data.map((h) => (
                <div key={h.scnl} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md">
                  <div className="relative bg-slate-50">
                    <img src={h.preview?.url} alt={h.scnl} className="w-full object-contain" />
                    <button
                      onClick={() => openHeliModal(h.scnl)}
                      className="absolute right-3 top-3 rounded-lg bg-slate-900/80 p-1.5 text-white hover:bg-orange-600"
                      title="Render ukuran penuh"
                    >
                      <Maximize2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-xs">
                    <div>
                      <p className="font-bold text-slate-900">
                        {h.volcano_name} ({h.volcano_code})
                      </p>
                      <p className="font-mono text-slate-500">
                        SCNL: {h.scnl} · {h.station}/{h.channel}/{h.network}/{h.location}
                      </p>
                    </div>
                    <button
                      onClick={() => openHeliModal(h.scnl)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Render Full
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* 0-indexed Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
          <span className="text-slate-600">
            Halaman <b>{page + 1}</b> dari <b>{totalPages}</b> · Total <b>{total}</b> stasiun
          </span>
          <div className="flex gap-2">
            <button
              disabled={page <= 0}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <button
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}

      {/* Visual Detail Modal */}
      <Modal
        open={Boolean(selectedVisual)}
        onClose={() => setSelectedVisual(null)}
        title={`Kamera ${selectedVisual?.volcano_name} — ${selectedVisual?.station}`}
        subtitle={`ID: ${selectedVisual?.id} · Sensor: ${selectedVisual?.sensor}`}
        maxWidth="max-w-4xl"
      >
        {selectedVisual && (
          <div className="space-y-3">
            <img src={selectedVisual.urls?.[0]} alt={selectedVisual.id} className="w-full rounded-xl bg-slate-900" />
            <div className="flex flex-wrap justify-between text-xs text-slate-600">
              <span>Diambil: {formatDateTime(selectedVisual.captured_at)}</span>
              <span>Total tayangan (hit): {selectedVisual.hit}</span>
            </div>
          </div>
        )}
      </Modal>

      {/* Helicorder Full Render Modal */}
      <Modal
        open={Boolean(selectedHeli)}
        onClose={() => setSelectedHeli(null)}
        title={`Seismogram Full Render — ${selectedHeli?.volcano_name}`}
        subtitle={`SCNL: ${selectedHeli?.scnl}`}
        maxWidth="max-w-4xl"
      >
        {selectedHeli && (
          <div className="space-y-3">
            <img src={selectedHeli.preview?.url} alt={selectedHeli.scnl} className="w-full rounded-xl border border-slate-200" />
            <div className="flex flex-wrap gap-4 text-xs text-slate-600">
              <span>Stasiun: <b>{selectedHeli.station}</b></span>
              <span>Channel: <b>{selectedHeli.channel}</b></span>
              <span>Network: <b>{selectedHeli.network}</b></span>
              <span>Location: <b>{selectedHeli.location}</b></span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
