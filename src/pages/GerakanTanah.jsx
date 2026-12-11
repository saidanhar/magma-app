import { useState } from 'react'
import { MountainSnow, Search } from 'lucide-react'
import {
  filterGroundMovement,
  getCities,
  getDistricts,
  getGroundMovementDetail,
  getGroundMovementLatest,
  getGroundMovements,
  getProvinces,
} from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { DataUnavailable, EmptyState, Loading, Modal, Pagination } from '../components/Status'

export default function GerakanTanah() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [provinceId, setProvinceId] = useState('')
  const [cityId, setCityId] = useState('')
  const [filterOn, setFilterOn] = useState(false)
  const [detail, setDetail] = useState(null)
  const [detailError, setDetailError] = useState(null)

  const provinces = useAsync(getProvinces, [])
  const cities = useAsync(() => (provinceId ? getCities(provinceId) : Promise.resolve({ data: [] })), [provinceId])
  const districts = useAsync(() => (cityId ? getDistricts(cityId) : Promise.resolve({ data: [] })), [cityId])
  const latest = useAsync(getGroundMovementLatest, [])
  const list = useAsync(
    () =>
      filterOn
        ? filterGroundMovement({
            start_date: startDate,
            end_date: endDate,
            search,
            province_id: provinceId,
            city_id: cityId,
            page,
          })
        : getGroundMovements(page),
    [page, filterOn, startDate, endDate, search, provinceId, cityId],
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Gerakan Tanah (Tanah Longsor)</h1>
        <p className="mt-1 text-base text-slate-600">
          Laporan tanggapan kejadian tanah longsor dan pemeriksaan lahan oleh tim geologi PVMBG.
        </p>
      </div>

      {latest.data?.data?.laporan && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm font-bold text-amber-950">
          Tanggapan Terkini: {latest.data.data.laporan.judul} ({latest.data.data.laporan.local_datetime} {latest.data.data.laporan.time_zone})
        </div>
      )}

      {/* Filter & Wilayah Administratif */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setPage(1)
          setFilterOn(true)
        }}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <div className="grid gap-3 sm:grid-cols-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari lokasi atau judul laporan..."
            className="min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm sm:col-span-2"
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
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <select
            value={provinceId}
            onChange={(e) => {
              setProvinceId(e.target.value)
              setCityId('')
            }}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm"
          >
            <option value="">Semua Provinsi</option>
            {(provinces.data?.data || []).map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          <select
            value={cityId}
            disabled={!provinceId}
            onChange={(e) => setCityId(e.target.value)}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm disabled:opacity-50"
          >
            <option value="">Semua Kabupaten / Kota</option>
            {(cities.data?.data || []).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 text-sm font-bold text-white"
          >
            <Search className="h-4 w-4" />
            <span>Terapkan Filter</span>
          </button>
        </div>

        {cityId && (districts.data?.data || []).length > 0 && (
          <p className="text-xs text-slate-500">
            Kecamatan di wilayah terpilih: {districts.data.data.map((d) => d.name).join(', ')}
          </p>
        )}
      </form>

      {list.loading ? (
        <Loading />
      ) : list.error ? (
        <DataUnavailable title="Data Gerakan Tanah: Data tidak tersedia" error={list.error} onRetry={list.reload} />
      ) : (list.data?.data || []).length === 0 ? (
        <EmptyState icon={MountainSnow} title="Tidak ada laporan ditemukan" description="Ubah filter pencarian untuk melihat data lain." />
      ) : (
        <div className="space-y-3">
          {list.data.data.map((gm) => (
            <div key={gm.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-extrabold text-slate-900">{gm.judul}</h2>
              <p className="mt-1 text-xs font-bold text-amber-800">
                {gm.kecamatan}, {gm.kabupaten_kota}, {gm.provinsi}
              </p>
              <p className="mt-1 text-xs text-slate-500">{gm.local_datetime} {gm.time_zone} · Pelapor: {gm.pelapor}</p>
              <p className="mt-2 text-sm text-slate-700">{gm.deskripsi}</p>
              <button
                onClick={async () => {
                  setDetailError(null)
                  try {
                    const d = await getGroundMovementDetail(gm.id)
                    setDetail(d.data)
                  } catch (err) {
                    setDetailError(err)
                  }
                }}
                className="mt-3 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold"
              >
                Baca Laporan Lengkap
              </button>
            </div>
          ))}
          {detailError && <DataUnavailable title="Detail laporan tidak tersedia" error={detailError} />}
          <Pagination meta={list.data?.meta} page={page} onPageChange={setPage} />
        </div>
      )}

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.laporan?.judul}>
        {detail && (
          <div className="space-y-4 text-sm">
            <div className="report-html" dangerouslySetInnerHTML={{ __html: detail.laporan?.deskripsi || '' }} />
            {detail.rekomendasi && (
              <div className="rounded-xl bg-amber-50 p-4">
                <p className="mb-1 font-bold">Rekomendasi PVMBG:</p>
                <div className="report-html text-xs" dangerouslySetInnerHTML={{ __html: detail.rekomendasi.join('') }} />
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
