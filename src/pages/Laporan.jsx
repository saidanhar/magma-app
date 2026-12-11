import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Download, FileText, Flame, Plane, Search } from 'lucide-react'
import {
  filterVar,
  filterVen,
  filterVona,
  getExportUrl,
  getVarDetail,
  getVarLatestAll,
  getVenDetail,
  getVenList,
  getVolcanoList,
  getVonaDetail,
  getVonaList,
} from '../api/client'
import { useAsync } from '../hooks/useAsync'
import LevelBadge, { VonaBadge } from '../components/LevelBadge'
import { EmptyState, ErrorBox, Loading, Modal, Pagination } from '../components/Status'

export default function Laporan() {
  const [searchParams, setSearchParams] = useSearchParams()
  const paramTab = searchParams.get('tab')
  const tab = ['var', 'ven', 'vona'].includes(paramTab) ? paramTab : 'var'

  const [page, setPage] = useState(1)
  const [code, setCode] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [filterMode, setFilterMode] = useState(false)

  const [detailModal, setDetailModal] = useState(null)

  const volcanoes = useAsync(getVolcanoList, [])

  const switchTab = (next) => {
    setPage(1)
    setFilterMode(false)
    setSearchParams({ tab: next })
  }

  const fetcher = async () => {
    if (tab === 'var') {
      if (filterMode && code) {
        return filterVar({ code, start_date: startDate, end_date: endDate, page })
      }
      const arr = await getVarLatestAll()
      return { data: arr, meta: null }
    }
    if (tab === 'ven') {
      if (filterMode && code) {
        return filterVen({ code, start_date: startDate, end_date: endDate, page })
      }
      return getVenList(page)
    }
    if (filterMode && code) {
      return filterVona({ code, start_date: startDate, end_date: endDate, page })
    }
    return getVonaList(page)
  }

  const res = useAsync(fetcher, [tab, page, filterMode, code, startDate, endDate])

  const handleApplyFilter = (e) => {
    e.preventDefault()
    if (!code) return
    setPage(1)
    setFilterMode(true)
  }

  const handleReset = () => {
    setCode('')
    setStartDate('')
    setEndDate('')
    setPage(1)
    setFilterMode(false)
  }

  const items = res.data?.data || []

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Laporan Vulkanologi (VAR, VEN &amp; VONA)</h1>
          <p className="text-sm text-slate-600">
            Laporan aktivitas periodik (VAR), kejadian letusan (VEN), dan notice penerbangan (VONA).
          </p>
        </div>
        <a
          href={getExportUrl(tab, 'csv')}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-4 w-4" /> Ekspor {tab.toUpperCase()} (CSV)
        </a>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'var', label: 'VAR (Aktivitas)', icon: FileText },
          { id: 'ven', label: 'VEN (Letusan)', icon: Flame },
          { id: 'vona', label: 'VONA (Penerbangan)', icon: Plane },
        ].map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              onClick={() => switchTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
                tab === t.id ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* Filter Bar */}
      <form onSubmit={handleApplyFilter} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs md:grid-cols-4">
        <div>
          <label className="block text-xs font-medium text-slate-500">Gunung Api (Wajib untuk filter)</label>
          <select
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
          >
            <option value="">-- Pilih Gunung Api --</option>
            {(volcanoes.data || []).map((v) => (
              <option key={v.ga_code} value={v.ga_code}>
                {v.ga_nama_gapi} ({v.ga_code})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500">Tanggal Mulai</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500">Tanggal Akhir</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex items-end gap-2">
          <button
            type="submit"
            disabled={!code}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-500 disabled:opacity-40"
          >
            <Search className="h-4 w-4" /> Cari
          </button>
          {filterMode && (
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Reset
            </button>
          )}
        </div>
      </form>

      {/* Content */}
      {res.loading ? (
        <Loading />
      ) : res.error ? (
        <ErrorBox error={res.error} onRetry={res.reload} />
      ) : items.length === 0 ? (
        <EmptyState icon={FileText} title="Tidak ada laporan ditemukan" description="Coba ubah rentang tanggal atau pilih gunung api lain." />
      ) : (
        <div className="space-y-3">
          {tab === 'var' &&
            items.map((item) => {
              const g = item.gunung_api
              const l = item.laporan_terakhir
              return (
                <div key={`${g.code}-${l.noticenumber}`} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Link to={`/gunung/${g.code}`} className="text-lg font-bold text-slate-900 hover:text-orange-600">
                          G. {g.nama}
                        </Link>
                        <LevelBadge level={g.status} size="xs" />
                      </div>
                      <p className="mt-0.5 font-mono text-xs text-slate-500">
                        Notice #{l.noticenumber} · Tanggal {l.tanggal} · {l.dibuat_oleh}
                      </p>
                    </div>
                    <button
                      onClick={async () => {
                        const d = await getVarDetail(g.code, l.noticenumber)
                        setDetailModal({ kind: 'var', data: d })
                      }}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Lihat Detail VAR
                    </button>
                  </div>
                  <p className="mt-3 text-sm text-slate-700">{l.visual?.deskripsi}</p>
                </div>
              )
            })}

          {tab === 'ven' &&
            items.map((ven) => (
              <div key={ven.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Link to={`/gunung/${ven.code_ga}`} className="text-lg font-bold text-slate-900 hover:text-orange-600">
                        G. {ven.nama_gunung_api}
                      </Link>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">
                        {ven.tingkat_aktivitas}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-slate-500">
                      {ven.local_datetime} {ven.time_zone} · Pelapor: {ven.pelapor}
                    </p>
                  </div>
                  <button
                    onClick={async () => {
                      const d = await getVenDetail(ven.id)
                      setDetailModal({ kind: 'ven', data: d.data })
                    }}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Detail Letusan
                  </button>
                </div>
                <p className="mt-3 text-sm text-slate-700">{ven.deskripsi?.visual}</p>
              </div>
            ))}

          {tab === 'vona' &&
            items.map((vona) => (
              <div key={vona.uuid} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Link to={`/gunung/${vona.code_id}`} className="text-lg font-bold text-slate-900 hover:text-orange-600">
                        G. {vona.volcano}
                      </Link>
                      <VonaBadge code={vona.cu_code} />
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-slate-500">
                      {vona.noticenumber} · {vona.issued_utc} · ASL: {vona.vch_asl} m
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      to={`/peringatan?vona=${vona.noticenumber}`}
                      className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                    >
                      CAP XML
                    </Link>
                    <button
                      onClick={async () => {
                        const d = await getVonaDetail(vona.uuid)
                        setDetailModal({ kind: 'vona', data: d.data })
                      }}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Detail VONA
                    </button>
                  </div>
                </div>
                <p className="mt-3 text-sm text-slate-700">{vona.description}</p>
              </div>
            ))}

          <Pagination meta={res.data?.meta} page={page} onPageChange={setPage} />
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        open={Boolean(detailModal)}
        onClose={() => setDetailModal(null)}
        title={
          detailModal?.kind === 'var'
            ? `VAR ${detailModal.data.gunung_api.nama} (#${detailModal.data.laporan_terakhir.noticenumber})`
            : detailModal?.kind === 'ven'
              ? `VEN ${detailModal.data.nama_gunung_api}`
              : `VONA ${detailModal?.data?.volcano} (${detailModal?.data?.noticenumber})`
        }
      >
        {detailModal?.kind === 'var' && (
          <div className="space-y-4 text-sm">
            <p className="text-slate-600">{detailModal.data.gunung_api.deskripsi}</p>
            <div>
              <h4 className="font-bold">Visual &amp; Klimatologi</h4>
              <p className="mt-1 text-slate-700">{detailModal.data.laporan_terakhir.visual.deskripsi}</p>
              <p className="mt-1 text-slate-700">{detailModal.data.laporan_terakhir.klimatologi.deskripsi}</p>
            </div>
            <div>
              <h4 className="font-bold">Kegempaan</h4>
              <ul className="mt-1 list-disc pl-5 text-slate-700">
                {detailModal.data.laporan_terakhir.gempa.deskripsi.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl bg-amber-50 p-4 text-xs text-amber-950 whitespace-pre-line">
              {detailModal.data.laporan_terakhir.rekomendasi}
            </div>
          </div>
        )}

        {detailModal?.kind === 'ven' && (
          <div className="space-y-4 text-sm">
            {detailModal.data.foto && (
              <img src={detailModal.data.foto} alt="Erupsi" className="aspect-video w-full rounded-xl object-cover" />
            )}
            <p className="text-slate-700">{detailModal.data.deskripsi?.visual}</p>
            <p className="text-xs text-slate-500">Instrumental: {detailModal.data.deskripsi?.instrumental}</p>
            <div className="rounded-xl bg-amber-50 p-4 text-xs text-amber-950 whitespace-pre-line">
              {detailModal.data.rekomendasi}
            </div>
          </div>
        )}

        {detailModal?.kind === 'vona' && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2">
              <VonaBadge code={detailModal.data.cu_code} />
              <span className="text-xs text-slate-500">Sebelumnya: {detailModal.data.prev_code}</span>
            </div>
            <p className="font-semibold text-slate-900">{detailModal.data.vas}</p>
            <p className="text-slate-700">{detailModal.data.description}</p>
            {detailModal.data.remarks && (
              <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">Remarks: {detailModal.data.remarks}</p>
            )}
            <dl className="grid grid-cols-2 gap-2 border-t pt-3 text-xs">
              <div><dt className="text-slate-500">Lokasi DMS</dt><dd className="font-mono">{detailModal.data.location}</dd></div>
              <div><dt className="text-slate-500">Tinggi Abu ASL / Summit</dt><dd>{detailModal.data.vch_asl} m / {detailModal.data.vch_summit} m</dd></div>
            </dl>
          </div>
        )}
      </Modal>
    </div>
  )
}
