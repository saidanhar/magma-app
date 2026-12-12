import { useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet'
import { Activity, ExternalLink, MapPin, Search, Waves } from 'lucide-react'
import {
  filterEarthquake,
  getBmkgEarthquakes,
  getEarthquakeDetail,
  getEarthquakeLatest,
  getEarthquakes,
} from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { formatDateTime } from '../lib/levels'
import { DataUnavailable, EmptyState, Loading, Modal, Pagination } from '../components/Status'

function parseBmkgCoords(coordStr) {
  if (!coordStr) return null
  const [la, ln] = String(coordStr).split(',').map(Number)
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null
  return [la, ln]
}

export default function GempaTsunami() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [filterOn, setFilterOn] = useState(false)
  const [detail, setDetail] = useState(null)
  const [detailError, setDetailError] = useState(null)
  const [shakemapError, setShakemapError] = useState(false)

  const bmkg = useAsync(getBmkgEarthquakes, [])
  const eqLatest = useAsync(getEarthquakeLatest, [])
  const eqList = useAsync(
    () => (filterOn ? filterEarthquake({ start_date: startDate, end_date: endDate, search, page }) : getEarthquakes(page)),
    [page, filterOn, startDate, endDate, search],
  )

  const bmkgData = bmkg.data
  const latestBmkg = bmkgData?.latest
  const bmkgPoint = parseBmkgCoords(latestBmkg?.Coordinates)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Gempa Bumi &amp; Peringatan Tsunami</h1>
        <p className="mt-1 text-base text-slate-600">
          Informasi gempa bumi terkini beserta status potensi tsunami resmi dari BMKG dan kajian geologi dari PVMBG.
        </p>
      </div>

      {/* Bagian 1: Data Gempa & Tsunami Terbuka BMKG */}
      <section className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <Waves className="h-5 w-5 text-sky-700" />
            <span>Status Gempa &amp; Potensi Tsunami (BMKG)</span>
          </h2>
          <span className="glass-pill rounded-full px-3 py-1 text-xs font-bold text-sky-900">
            Sumber: BMKG (data.bmkg.go.id)
          </span>
        </div>

        {bmkg.loading ? (
          <Loading text="Memuat data terbuka BMKG..." />
        ) : !bmkgData?.available || !latestBmkg ? (
          <div className="mt-4">
            <DataUnavailable
              title="Data Gempa BMKG: Data tidak tersedia"
              lastUpdatedAt={bmkgData?.lastUpdatedAt}
              onRetry={bmkg.reload}
            />
          </div>
        ) : (
          <div className="mt-4 space-y-5">
            <div className="grid gap-4 rounded-3xl border border-sky-200/80 bg-sky-50/75 p-4 sm:grid-cols-3">
              <div className="space-y-2 sm:col-span-2">
                <p className="text-xs font-bold uppercase text-sky-900">
                  Waktu Kejadian: {latestBmkg.Tanggal}, {latestBmkg.Jam}
                </p>
                <p className="text-2xl font-extrabold text-slate-900">
                  Magnitudo {latestBmkg.Magnitude} · Kedalaman {latestBmkg.Kedalaman}
                </p>
                <p className="text-base font-bold text-slate-800">{latestBmkg.Wilayah}</p>
                <div className="rounded-2xl border border-white/80 bg-white/85 p-3 text-sm text-slate-900">
                  <span className="font-extrabold">Potensi (BMKG): </span>
                  <span>{latestBmkg.Potensi || 'Tidak ada keterangan'}</span>
                </div>
                {latestBmkg.Dirasakan && (
                  <p className="text-xs font-semibold text-slate-700">Dirasakan (MMI): {latestBmkg.Dirasakan}</p>
                )}
              </div>
              {bmkgData.shakemapAvailable && bmkgData.shakemapUrl && !shakemapError ? (
                <div className="overflow-hidden rounded-2xl border border-white/80 bg-white/90">
                  <img
                    src={bmkgData.shakemapUrl}
                    alt="Peta Guncangan BMKG"
                    onError={() => setShakemapError(true)}
                    className="h-full max-h-56 w-full object-contain"
                  />
                </div>
              ) : bmkgPoint ? (
                <div className="flex flex-col overflow-hidden rounded-2xl border border-white/80 bg-white/90 shadow-xs">
                  <div className="flex items-center justify-between border-b border-slate-200/70 bg-slate-50/80 px-3 py-1.5 text-[11px] font-bold text-slate-700">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-sky-600" />
                      Peta Episentrum BMKG
                    </span>
                    <span className="font-mono text-slate-500">{latestBmkg.Coordinates}</span>
                  </div>
                  <div className="h-44 w-full sm:h-full sm:min-h-[180px]">
                    <MapContainer center={bmkgPoint} zoom={6} scrollWheelZoom={false} className="h-full w-full">
                      <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                      <CircleMarker
                        center={bmkgPoint}
                        radius={11}
                        pathOptions={{ color: '#0284c7', fillColor: '#ef4444', fillOpacity: 0.7 }}
                      >
                        <Popup>
                          <div className="text-xs">
                            <p className="font-bold">Gempa BMKG M {latestBmkg.Magnitude}</p>
                            <p>{latestBmkg.Wilayah}</p>
                            <p>{latestBmkg.Kedalaman}</p>
                          </div>
                        </Popup>
                      </CircleMarker>
                    </MapContainer>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-white/80 bg-white/65 p-4">
                <h3 className="text-sm font-extrabold text-slate-900">Gempa Dirasakan Terbaru (BMKG)</h3>
                <div className="mt-3 space-y-2.5 text-xs">
                  {(bmkgData.felt || []).slice(0, 5).map((g, idx) => (
                    <div key={idx} className="border-b border-slate-200/70 pb-2 last:border-0">
                      <p className="font-bold text-slate-900">M {g.Magnitude} — {g.Wilayah}</p>
                      <p className="text-slate-600">{g.Tanggal} {g.Jam} · Kedalaman {g.Kedalaman}</p>
                      <p className="font-semibold text-sky-900">Potensi: {g.Potensi || g.Dirasakan}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/80 bg-white/65 p-4">
                <h3 className="text-sm font-extrabold text-slate-900">Gempa M 5.0+ Terbaru (BMKG)</h3>
                <div className="mt-3 space-y-2.5 text-xs">
                  {(bmkgData.strong || []).slice(0, 5).map((g, idx) => (
                    <div key={idx} className="border-b border-slate-200/70 pb-2 last:border-0">
                      <p className="font-bold text-slate-900">M {g.Magnitude} — {g.Wilayah}</p>
                      <p className="text-slate-600">{g.Tanggal} {g.Jam} · Kedalaman {g.Kedalaman}</p>
                      <p className="font-semibold text-sky-900">Potensi: {g.Potensi}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Sumber: BMKG ({bmkgData.source}) · Waktu pembaruan data: {formatDateTime(bmkgData.fetchedAt)}
            </p>
          </div>
        )}
      </section>

      {/* Bagian 2: Kajian Geologi Gempa Bumi & Tsunami PVMBG */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
          <Activity className="h-5 w-5 text-orange-600" />
          <span>Kajian Geologi Gempa Bumi (PVMBG)</span>
        </h2>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            setPage(1)
            setFilterOn(true)
          }}
          className="glass-card grid gap-3 rounded-3xl p-4 sm:grid-cols-4"
        >
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari wilayah (mis. Tanimbar, Sukabumi)..."
            className="min-h-[44px] rounded-2xl border border-white/80 bg-white/75 px-3 text-sm"
          />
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
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-700 px-4 text-sm font-bold text-white shadow-md shadow-sky-600/20"
          >
            <Search className="h-4 w-4" />
            <span>Cari Kajian</span>
          </button>
        </form>

        {eqLatest.data?.data && (
          <div className="rounded-3xl border border-amber-300/80 bg-amber-50/85 p-4 text-sm font-bold text-amber-950 backdrop-blur-md">
            Kajian PVMBG Terkini: {eqLatest.data.data.judul} (M {eqLatest.data.data.magnitude})
          </div>
        )}

        {eqList.loading ? (
          <Loading />
        ) : eqList.error ? (
          <DataUnavailable title="Kajian Gempa PVMBG: Data tidak tersedia" error={eqList.error} onRetry={eqList.reload} />
        ) : (eqList.data?.data || []).length === 0 ? (
          <EmptyState icon={Activity} title="Tidak ada kajian ditemukan" description="Ubah kata kunci atau rentang tanggal." />
        ) : (
          <div className="space-y-3">
            {eqList.data.data.map((eq) => (
              <div key={eq.id} className="glass-card rounded-3xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-xl bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-white">
                      M {eq.magnitude} · {eq.kedalaman} km
                    </span>
                    {eq.intensitas && (
                      <span className="glass-pill rounded-xl px-2.5 py-1 text-xs font-bold text-slate-700">
                        {eq.intensitas}
                      </span>
                    )}
                  </div>
                  {eq.berpotensi_tsunami && (
                    <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">
                      Berpotensi Tsunami
                    </span>
                  )}
                </div>
                <h3 className="mt-2 text-base font-extrabold text-slate-900">{eq.judul}</h3>
                <p className="mt-1 font-mono text-xs text-slate-500">
                  {eq.local_datetime} {eq.time_zone} · {eq.kota_terdekat} · ({eq.latitude}, {eq.longitude})
                </p>
                <button
                  onClick={async () => {
                    setDetailError(null)
                    try {
                      const d = await getEarthquakeDetail(eq.id)
                      setDetail(d.data)
                    } catch (err) {
                      setDetailError(err)
                    }
                  }}
                  className="glass-pill mt-3 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-white"
                >
                  Baca Kajian Lengkap
                </button>
              </div>
            ))}
            {detailError && <DataUnavailable title="Detail kajian tidak tersedia" error={detailError} />}
            <Pagination meta={eqList.data?.meta} page={page} onPageChange={setPage} />
          </div>
        )}
      </section>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.judul}>
        {detail && (
          <div className="space-y-4 text-sm">
            {detail.thumbnail && (
              <img
                src={detail.thumbnail}
                alt="Peta Kajian Gempa"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.style.display = 'none'
                }}
                className="aspect-video w-full rounded-2xl object-cover"
              />
            )}
            <dl className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-50 p-3 text-xs sm:grid-cols-4">
              <div><dt className="text-slate-500">Magnitudo</dt><dd className="font-bold">M {detail.magnitude}</dd></div>
              <div><dt className="text-slate-500">Kedalaman</dt><dd className="font-bold">{detail.kedalaman} km</dd></div>
              <div><dt className="text-slate-500">Intensitas</dt><dd className="font-bold">{detail.intensitas || '-'}</dd></div>
              <div><dt className="text-slate-500">Potensi Tsunami</dt><dd className="font-bold">{detail.berpotensi_tsunami ? 'Ya' : 'Tidak'}</dd></div>
            </dl>
            <div className="report-html" dangerouslySetInnerHTML={{ __html: detail.deskripsi }} />
            <div className="rounded-2xl bg-amber-50 p-4">
              <p className="mb-1 font-bold">Rekomendasi PVMBG:</p>
              <div className="report-html text-xs" dangerouslySetInnerHTML={{ __html: detail.rekomendasi }} />
            </div>
            {detail.share?.url && (
              <a href={detail.share.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700">
                <ExternalLink className="h-3.5 w-3.5" /> Buka di MAGMA Indonesia
              </a>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
