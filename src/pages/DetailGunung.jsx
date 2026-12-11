import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  Camera,
  FileText,
  Flame,
  MapPin,
  Plane,
  Radio,
  Search,
  Star,
} from 'lucide-react'
import {
  filterVar,
  filterVen,
  filterVona,
  getHelicorders,
  getVarByVolcano,
  getVarDetail,
  getVisualCameras,
  getVolcanoList,
  getWatchlist,
  toggleWatchVolcano,
} from '../api/client'
import { getCapVonaByVolcano } from '../api/cap'
import { useAsync } from '../hooks/useAsync'
import LevelBadge, { VonaBadge } from '../components/LevelBadge'
import { EmptyState, ErrorBox, Loading, Modal, Pagination } from '../components/Status'

export default function DetailGunung() {
  const { code } = useParams()
  const upperCode = (code || '').toUpperCase()

  const [tab, setTab] = useState('var')
  const [varPage, setVarPage] = useState(1)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [filteredVar, setFilteredVar] = useState(null)
  const [selectedNotice, setSelectedNotice] = useState(null)

  const list = useAsync(getVolcanoList, [])
  const watchlist = useAsync(getWatchlist, [])
  const varReports = useAsync(() => getVarByVolcano(upperCode, varPage), [upperCode, varPage])
  const venList = useAsync(() => filterVen({ code: upperCode }), [upperCode])
  const vonaList = useAsync(() => filterVona({ code: upperCode }), [upperCode])
  const cameras = useAsync(() => getVisualCameras({ volcano_code: upperCode, page: 0, size: 20 }), [upperCode])
  const helicorders = useAsync(() => getHelicorders({ volcano_code: upperCode, page: 0, size: 20 }), [upperCode])

  const volcano = (list.data || []).find((v) => v.ga_code === upperCode)
  const capVona = useAsync(
    () => (volcano?.smithsonian_id ? getCapVonaByVolcano(volcano.smithsonian_id) : Promise.resolve(null)),
    [volcano?.smithsonian_id],
  )

  if (list.loading) return <Loading />
  if (list.error) return <ErrorBox error={list.error} />
  if (!volcano) {
    return (
      <div className="space-y-4">
        <Link to="/gunung" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> Kembali ke daftar gunung api
        </Link>
        <ErrorBox error={new Error(`Gunung api dengan kode ${upperCode} tidak ditemukan.`)} />
      </div>
    )
  }

  const isWatched = (watchlist.data?.volcanoes || []).includes(upperCode)

  const handleToggleWatch = async () => {
    await toggleWatchVolcano(upperCode)
    watchlist.reload()
  }

  const handleVarSearch = async (e) => {
    e.preventDefault()
    if (!startDate && !endDate) {
      setFilteredVar(null)
      return
    }
    const res = await filterVar({ code: upperCode, start_date: startDate, end_date: endDate, page: 1 })
    setFilteredVar(res)
  }

  const openNoticeDetail = async (noticeNumber) => {
    const detail = await getVarDetail(upperCode, noticeNumber)
    setSelectedNotice(detail)
  }

  const varItems = filteredVar ? filteredVar.data : varReports.data?.data || []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/gunung" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> Kembali ke Direktori Gunung Api
        </Link>
        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleWatch}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              isWatched
                ? 'border-amber-300 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Star className={`h-4 w-4 ${isWatched ? 'fill-amber-400 text-amber-500' : ''}`} />
            {isWatched ? 'Dalam Watchlist' : 'Pantau Gunung Ini'}
          </button>
          <Link
            to={`/peta?lat=${volcano.ga_lat_gapi}&lng=${volcano.ga_lon_gapi}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <MapPin className="h-3.5 w-3.5" /> Cek Zona Bahaya
          </Link>
        </div>
      </div>

      {/* Header Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-slate-900">Gunung {volcano.ga_nama_gapi}</h1>
              <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                {volcano.ga_code}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {volcano.ga_kab_gapi}, {volcano.ga_prov_gapi}
            </p>
          </div>
          <LevelBadge level={volcano.ga_status} />
        </div>

        <dl className="mt-5 grid gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <dt className="text-xs text-slate-500">Ketinggian</dt>
            <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">{volcano.ga_elev_gapi} mdpl</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Koordinat</dt>
            <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-900">
              {volcano.ga_lat_gapi}, {volcano.ga_lon_gapi}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Kota Terdekat</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">{volcano.ga_koter_gapi}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Smithsonian ID</dt>
            <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-900">{volcano.smithsonian_id || '-'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Status Berlaku Sejak</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">{volcano.since?.date || '-'}</dd>
          </div>
        </dl>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'var', label: 'Laporan Aktivitas (VAR)', icon: FileText },
          { id: 'ven', label: `Letusan (VEN: ${venList.data?.data?.length || 0})`, icon: Flame },
          { id: 'vona', label: `VONA & CAP (${vonaList.data?.data?.length || 0})`, icon: Plane },
          { id: 'sensors', label: `CCTV (${cameras.data?.data?.total || 0}) & Seismik (${helicorders.data?.data?.total || 0})`, icon: Camera },
        ].map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                tab === t.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* TAB 1: VAR */}
      {tab === 'var' && (
        <div className="space-y-4">
          <form onSubmit={handleVarSearch} className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div>
              <label className="block text-xs font-medium text-slate-500">Dari Tanggal</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500">Sampai Tanggal</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500"
            >
              <Search className="h-3.5 w-3.5" /> Filter VAR
            </button>
            {filteredVar && (
              <button
                type="button"
                onClick={() => {
                  setStartDate('')
                  setEndDate('')
                  setFilteredVar(null)
                }}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Reset
              </button>
            )}
          </form>

          {varReports.loading ? (
            <Loading />
          ) : varItems.length === 0 ? (
            <EmptyState icon={FileText} title="Belum ada laporan VAR" description="Tidak ada laporan aktivitas ditemukan untuk filter ini." />
          ) : (
            <div className="space-y-3">
              {varItems.map((item) => {
                const rep = item.laporan_terakhir
                return (
                  <div key={rep.noticenumber} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <span className="font-mono text-xs font-bold text-orange-600">#{rep.noticenumber}</span>
                        <h3 className="font-bold text-slate-900">Tanggal {rep.tanggal}</h3>
                        <p className="text-xs text-slate-500">Penyusun: {rep.dibuat_oleh}</p>
                      </div>
                      <button
                        onClick={() => openNoticeDetail(rep.noticenumber)}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Detail Lengkap VAR →
                      </button>
                    </div>
                    <div className="mt-3 grid gap-4 md:grid-cols-2">
                      <div>
                        <p className="text-xs font-bold uppercase text-slate-500">Pengamatan Visual</p>
                        <p className="mt-1 text-sm text-slate-700">{rep.visual?.deskripsi}</p>
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase text-slate-500">Kegempaan</p>
                        <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-700">
                          {(rep.gempa?.deskripsi || []).slice(0, 4).map((g, idx) => (
                            <li key={idx}>{g}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )
              })}
              {!filteredVar && (
                <Pagination meta={varReports.data?.meta} page={varPage} onPageChange={setVarPage} />
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: VEN */}
      {tab === 'ven' && (
        <div className="space-y-3">
          {venList.loading ? (
            <Loading />
          ) : (venList.data?.data || []).length === 0 ? (
            <EmptyState icon={Flame} title="Tidak ada catatan letusan (VEN)" description="Belum ada catatan letusan tercatat pada periode data saat ini." />
          ) : (
            venList.data.data.map((ven) => (
              <div key={ven.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      Erupsi {ven.nama_gunung_api} — {ven.local_datetime} {ven.time_zone}
                    </h3>
                    <p className="text-xs text-slate-500">Pelapor: {ven.pelapor}</p>
                  </div>
                  <LevelBadge level={ven.tingkat_aktivitas.includes('IV') ? 4 : ven.tingkat_aktivitas.includes('III') ? 3 : 2} size="xs" />
                </div>
                <p className="mt-3 text-sm text-slate-700">{ven.deskripsi?.visual}</p>
                {ven.rekomendasi && (
                  <p className="mt-3 whitespace-pre-line rounded-xl bg-amber-50 p-3 text-xs text-amber-950">
                    {ven.rekomendasi}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: VONA & CAP */}
      {tab === 'vona' && (
        <div className="space-y-4">
          {capVona.data && (
            <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-sky-800">
                  <Radio className="h-4 w-4" /> CAP v1.2 Live Notice (Smithsonian #{volcano.smithsonian_id})
                </span>
                <VonaBadge code={capVona.data.params.aviation_color_code} />
              </div>
              <h3 className="mt-2 font-bold text-slate-900">{capVona.data.headline}</h3>
              <p className="mt-1 text-sm text-slate-700">{capVona.data.description}</p>
              <p className="mt-2 font-mono text-xs text-slate-500">
                Effective: {capVona.data.effective} · Expires: {capVona.data.expires}
              </p>
            </div>
          )}

          {(vonaList.data?.data || []).length === 0 ? (
            <EmptyState icon={Plane} title="Tidak ada riwayat VONA" description="Belum ada VONA tercatat untuk gunung api ini." />
          ) : (
            vonaList.data.data.map((vona) => (
              <div key={vona.uuid} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-slate-500">{vona.noticenumber}</span>
                    <h4 className="font-bold text-slate-900">{vona.vas}</h4>
                  </div>
                  <VonaBadge code={vona.cu_code} />
                </div>
                <p className="mt-2 text-sm text-slate-700">{vona.description}</p>
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500 tabular-nums">
                  <span>Issued UTC: {vona.issued_utc}</span>
                  <span>Ash ASL: {vona.vch_asl} m</span>
                  {vona.vch_other && <span>Catatan: {vona.vch_other}</span>}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: CCTV & Helicorder */}
      {tab === 'sensors' && (
        <div className="space-y-6">
          <section>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
              <Camera className="h-4 w-4 text-orange-600" /> Kamera Pemantauan Visual (CCTV / Thermal)
            </h3>
            {(cameras.data?.data?.data || []).length === 0 ? (
              <EmptyState icon={Camera} title="Tidak ada kamera aktif" description="Tidak ada stasiun visual terdaftar untuk gunung ini." />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {cameras.data.data.data.map((cam) => (
                  <div key={cam.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                    <img src={cam.urls?.[0]} alt={cam.id} className="aspect-video w-full bg-slate-900 object-cover" />
                    <div className="flex items-center justify-between px-4 py-2.5 text-xs">
                      <span className="font-bold text-slate-900">{cam.station} · {cam.sensor}</span>
                      <span className="font-mono text-slate-500">{cam.id}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
              <Activity className="h-4 w-4 text-orange-600" /> Seismogram Helicorder
            </h3>
            {(helicorders.data?.data?.data || []).length === 0 ? (
              <EmptyState icon={Activity} title="Tidak ada stasiun seismik" description="Tidak ada seismometer helicorder terdaftar untuk gunung ini." />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {helicorders.data.data.data.map((h) => (
                  <div key={h.scnl} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                    <img src={h.preview?.url} alt={h.scnl} className="w-full bg-white object-contain" />
                    <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5 text-xs">
                      <span className="font-mono font-bold text-slate-900">{h.scnl}</span>
                      <span className="text-slate-500">Stasiun {h.station} ({h.channel})</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* VAR Detail Modal */}
      <Modal
        open={Boolean(selectedNotice)}
        onClose={() => setSelectedNotice(null)}
        title={`Laporan Aktivitas (VAR) — ${selectedNotice?.gunung_api?.nama}`}
        subtitle={`Notice #${selectedNotice?.laporan_terakhir?.noticenumber} · Tanggal ${selectedNotice?.laporan_terakhir?.tanggal}`}
      >
        {selectedNotice && (
          <div className="space-y-4 text-sm">
            {selectedNotice.laporan_terakhir.visual?.foto && (
              <img
                src={selectedNotice.laporan_terakhir.visual.foto}
                alt="Visual Gunung Api"
                className="aspect-video w-full rounded-xl object-cover"
              />
            )}
            <div>
              <h4 className="font-bold text-slate-900">Visual</h4>
              <p className="mt-1 text-slate-700">{selectedNotice.laporan_terakhir.visual?.deskripsi}</p>
              <p className="mt-1 text-xs text-slate-500">Keterangan lain: {selectedNotice.laporan_terakhir.visual?.lainnya}</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900">Klimatologi</h4>
              <p className="mt-1 text-slate-700">{selectedNotice.laporan_terakhir.klimatologi?.deskripsi}</p>
            </div>
            <div>
              <h4 className="font-bold text-slate-900">Kegempaan</h4>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-slate-700">
                {(selectedNotice.laporan_terakhir.gempa?.deskripsi || []).map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl bg-amber-50 p-4 text-amber-950">
              <h4 className="font-bold">Rekomendasi PVMBG</h4>
              <p className="mt-1 whitespace-pre-line text-xs leading-relaxed">
                {selectedNotice.laporan_terakhir.rekomendasi}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
