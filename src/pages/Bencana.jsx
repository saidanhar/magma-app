import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Activity, AlertTriangle, Download, MountainSnow, Search, Waves } from 'lucide-react'
import {
  filterEarthquake,
  filterGroundMovement,
  getCities,
  getEarthquakeDetail,
  getEarthquakeLatest,
  getEarthquakes,
  getExportUrl,
  getGroundMovementDetail,
  getGroundMovementLatest,
  getGroundMovements,
  getProvinces,
} from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { EmptyState, ErrorBox, Loading, Modal, Pagination } from '../components/Status'

export default function Bencana() {
  const [searchParams, setSearchParams] = useSearchParams()
  const paramTab = searchParams.get('tab')
  const tab = ['gempa', 'longsor'].includes(paramTab) ? paramTab : 'gempa'

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [provinceId, setProvinceId] = useState('')
  const [cityId, setCityId] = useState('')
  const [filterOn, setFilterOn] = useState(false)

  const [detail, setDetail] = useState(null)

  const provinces = useAsync(getProvinces, [])
  const cities = useAsync(() => (provinceId ? getCities(provinceId) : Promise.resolve({ data: [] })), [provinceId])
  const eqLatest = useAsync(getEarthquakeLatest, [])
  const gmLatest = useAsync(getGroundMovementLatest, [])

  const switchTab = (next) => {
    setPage(1)
    setFilterOn(false)
    setSearchParams({ tab: next })
  }

  const listRes = useAsync(async () => {
    if (tab === 'gempa') {
      if (filterOn) return filterEarthquake({ start_date: startDate, end_date: endDate, search, page })
      return getEarthquakes(page)
    }
    if (filterOn) {
      return filterGroundMovement({
        start_date: startDate,
        end_date: endDate,
        search,
        province_id: provinceId,
        city_id: cityId,
        page,
      })
    }
    return getGroundMovements(page)
  }, [tab, page, filterOn, startDate, endDate, search, provinceId, cityId])

  const handleFilter = (e) => {
    e.preventDefault()
    setPage(1)
    setFilterOn(true)
  }

  const handleReset = () => {
    setSearch('')
    setStartDate('')
    setEndDate('')
    setProvinceId('')
    setCityId('')
    setPage(1)
    setFilterOn(false)
  }

  const items = listRes.data?.data || []

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gempa Bumi, Tsunami &amp; Gerakan Tanah</h1>
          <p className="text-sm text-slate-600">
            Kajian geologi gempa bumi (&gt; M 5.0 / dirasakan) serta laporan penyelidikan gerakan tanah PVMBG.
          </p>
        </div>
        <a
          href={getExportUrl(tab === 'gempa' ? 'earthquakes' : 'ground-movements', 'csv')}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-4 w-4" /> Ekspor CSV
        </a>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => switchTab('gempa')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
            tab === 'gempa' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Activity className="h-4 w-4" /> Kajian Gempa Bumi &amp; Tsunami
        </button>
        <button
          onClick={() => switchTab('longsor')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
            tab === 'longsor' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <MountainSnow className="h-4 w-4" /> Tanggapan Gerakan Tanah
        </button>
      </div>

      {/* Latest Highlight Banner */}
      {tab === 'gempa' && eqLatest.data?.data && (
        <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-sky-900">
              Gempa Terkini: M {eqLatest.data.data.magnitude} — {eqLatest.data.data.kota_terdekat}
            </span>
            <span className="font-mono text-xs text-sky-800">
              {eqLatest.data.data.local_datetime} {eqLatest.data.data.time_zone} · Kedalaman {eqLatest.data.data.kedalaman} km
            </span>
          </div>
        </div>
      )}

      {tab === 'longsor' && gmLatest.data?.data?.laporan && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-amber-950">
              Tanggapan Terkini: {gmLatest.data.data.laporan.judul}
            </span>
            <span className="font-mono text-xs text-amber-900">
              {gmLatest.data.data.laporan.local_datetime} {gmLatest.data.data.laporan.time_zone}
            </span>
          </div>
        </div>
      )}

      {/* Search & Cascading Administrative Filter */}
      <form onSubmit={handleFilter} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-500">Kata Kunci Lokasi / Judul</label>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tab === 'gempa' ? 'Misal: Tanimbar, Sukabumi, Maluku...' : 'Misal: Majalengka, Batahan...'}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Dari Tanggal</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500">Sampai Tanggal</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {tab === 'longsor' && (
          <div className="mt-3 grid gap-3 border-t border-slate-100 pt-3 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-500">Provinsi (Wilayah Administratif)</label>
              <select
                value={provinceId}
                onChange={(e) => {
                  setProvinceId(e.target.value)
                  setCityId('')
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              >
                <option value="">Semua Provinsi</option>
                {(provinces.data?.data || []).map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500">Kabupaten / Kota</label>
              <select
                value={cityId}
                disabled={!provinceId}
                onChange={(e) => setCityId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm disabled:opacity-50"
              >
                <option value="">Semua Kabupaten/Kota</option>
                {(cities.data?.data || []).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="mt-3 flex gap-2">
          <button
            type="submit"
            className="rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500"
          >
            Terapkan Filter
          </button>
          {filterOn && (
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Reset
            </button>
          )}
        </div>
      </form>

      {/* Results */}
      {listRes.loading ? (
        <Loading />
      ) : listRes.error ? (
        <ErrorBox error={listRes.error} onRetry={listRes.reload} />
      ) : items.length === 0 ? (
        <EmptyState icon={AlertTriangle} title="Tidak ada data kejadian" description="Ubah filter pencarian untuk melihat kejadian lainnya." />
      ) : (
        <div className="space-y-3">
          {tab === 'gempa' &&
            items.map((eq) => (
              <div key={eq.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                        M {eq.magnitude}
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        Kedalaman {eq.kedalaman} km
                      </span>
                      {eq.berpotensi_tsunami && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                          <Waves className="h-3.5 w-3.5" /> Berpotensi Tsunami
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{eq.judul}</h3>
                    <p className="font-mono text-xs text-slate-500">
                      {eq.local_datetime} {eq.time_zone} · {eq.kota_terdekat} · ({eq.latitude}, {eq.longitude})
                    </p>
                  </div>
                  <button
                    onClick={async () => {
                      const d = await getEarthquakeDetail(eq.id)
                      setDetail({ kind: 'gempa', data: d.data })
                    }}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Baca Kajian Geologi
                  </button>
                </div>
              </div>
            ))}

          {tab === 'longsor' &&
            items.map((gm) => (
              <div key={gm.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="max-w-3xl space-y-1">
                    <h3 className="text-base font-bold text-slate-900">{gm.judul}</h3>
                    <p className="text-xs font-medium text-amber-800">
                      {gm.kecamatan}, {gm.kabupaten_kota}, {gm.provinsi}
                    </p>
                    <p className="font-mono text-xs text-slate-500">
                      {gm.local_datetime} {gm.time_zone} · Pelapor: {gm.pelapor}
                    </p>
                    <p className="pt-1 text-sm text-slate-600">{gm.deskripsi}</p>
                  </div>
                  <button
                    onClick={async () => {
                      const d = await getGroundMovementDetail(gm.id)
                      setDetail({ kind: 'longsor', data: d.data })
                    }}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Detail Laporan
                  </button>
                </div>
              </div>
            ))}

          <Pagination meta={listRes.data?.meta} page={page} onPageChange={setPage} />
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.kind === 'gempa' ? detail.data.judul : detail?.data?.laporan?.judul}
        subtitle={
          detail?.kind === 'gempa'
            ? `${detail.data.local_datetime} ${detail.data.time_zone} · M ${detail.data.magnitude}`
            : detail?.data?.laporan?.updated_at
        }
      >
        {detail?.kind === 'gempa' && (
          <div className="space-y-4 text-sm">
            {detail.data.thumbnail && (
              <img src={detail.data.thumbnail} alt="Peta Gempa" className="aspect-video w-full rounded-xl object-cover" />
            )}
            <div className="report-html text-slate-700" dangerouslySetInnerHTML={{ __html: detail.data.deskripsi }} />
            <div className="rounded-xl bg-amber-50 p-4">
              <h4 className="mb-2 font-bold text-amber-950">Rekomendasi PVMBG</h4>
              <div className="report-html text-xs text-amber-950" dangerouslySetInnerHTML={{ __html: detail.data.rekomendasi }} />
            </div>
          </div>
        )}

        {detail?.kind === 'longsor' && (
          <div className="space-y-4 text-sm">
            {detail.data.laporan?.foto_kejadian?.[0] && (
              <img
                src={detail.data.laporan.foto_kejadian[0]}
                alt="Foto Kejadian"
                className="aspect-video w-full rounded-xl object-cover"
              />
            )}
            <div
              className="report-html text-slate-700"
              dangerouslySetInnerHTML={{ __html: detail.data.laporan?.deskripsi || '' }}
            />
            {detail.data.rekomendasi && (
              <div className="rounded-xl bg-amber-50 p-4">
                <h4 className="mb-2 font-bold text-amber-950">Rekomendasi Teknis</h4>
                <div
                  className="report-html text-xs text-amber-950"
                  dangerouslySetInnerHTML={{ __html: detail.data.rekomendasi.join('') }}
                />
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
