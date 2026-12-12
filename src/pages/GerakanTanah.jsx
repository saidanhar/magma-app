import { useState } from 'react'
import { ExternalLink, MountainSnow, Search } from 'lucide-react'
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
        <div className="rounded-3xl border border-amber-300/80 bg-amber-50/85 p-4 text-sm font-bold text-amber-950 backdrop-blur-md">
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
        className="glass-card space-y-3 rounded-3xl p-4"
      >
        <div className="grid gap-3 sm:grid-cols-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari lokasi, pelapor, atau judul laporan..."
            className="min-h-[44px] rounded-2xl border border-white/80 bg-white/75 px-3 text-sm sm:col-span-2"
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
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <select
            value={provinceId}
            onChange={(e) => {
              setProvinceId(e.target.value)
              setCityId('')
            }}
            className="min-h-[44px] rounded-2xl border border-white/80 bg-white/75 px-3 text-sm font-semibold"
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
            className="min-h-[44px] rounded-2xl border border-white/80 bg-white/75 px-3 text-sm font-semibold disabled:opacity-50"
          >
            <option value="">Semua Kabupaten / Kota</option>
            {(cities.data?.data || []).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-700 px-4 text-sm font-bold text-white shadow-md shadow-sky-600/20"
          >
            <Search className="h-4 w-4" />
            <span>Terapkan Filter</span>
          </button>
        </div>

        {cityId && (districts.data?.data || []).length > 0 && (
          <p className="text-xs text-slate-600">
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
            <div key={gm.id} className="glass-card flex flex-col gap-4 rounded-3xl p-5 sm:flex-row">
              {gm.thumbnail && (
                <img
                  src={gm.thumbnail}
                  alt={gm.judul}
                  referrerPolicy="no-referrer"
                  className="aspect-video w-full shrink-0 rounded-2xl object-cover sm:w-52"
                />
              )}
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-extrabold text-slate-900">{gm.judul}</h2>
                <p className="mt-1 text-xs font-bold text-amber-800">
                  {[gm.kelurahan, gm.kecamatan, gm.kabupaten_kota, gm.provinsi].filter(Boolean).join(', ')}
                </p>
                <p className="mt-1 font-mono text-xs text-slate-500">
                  {gm.local_datetime} {gm.time_zone} · Pelapor: {gm.pelapor}
                </p>
                <p className="mt-2 text-sm text-slate-700">{gm.deskripsi}</p>
                {gm.kerentanan && (
                  <p className="mt-1 text-xs text-slate-600"><b>Kerentanan:</b> {gm.kerentanan}</p>
                )}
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
                  className="glass-pill mt-3 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-white"
                >
                  Baca Laporan Lengkap
                </button>
              </div>
            </div>
          ))}
          {detailError && <DataUnavailable title="Detail laporan tidak tersedia" error={detailError} />}
          <Pagination meta={list.data?.meta} page={page} onPageChange={setPage} />
        </div>
      )}

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.laporan?.judul} subtitle={detail?.laporan?.updated_at}>
        {detail && (
          <div className="space-y-4 text-sm">
            {Array.isArray(detail.laporan?.foto_kejadian) && detail.laporan.foto_kejadian.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2">
                {detail.laporan.foto_kejadian.map((url, idx) => (
                  <img key={idx} src={url} alt={`Kejadian ${idx + 1}`} referrerPolicy="no-referrer" className="aspect-video w-full rounded-2xl object-cover" />
                ))}
              </div>
            )}
            {detail.laporan?.foto_sosialisasi && (
              <img src={detail.laporan.foto_sosialisasi} alt="Foto Sosialisasi" referrerPolicy="no-referrer" className="aspect-video w-full rounded-2xl object-cover" />
            )}
            <div className="report-html" dangerouslySetInnerHTML={{ __html: detail.laporan?.deskripsi || '' }} />
            {detail.rekomendasi && (
              <div className="rounded-2xl bg-amber-50 p-4">
                <p className="mb-1 font-bold">Rekomendasi PVMBG:</p>
                <div className="report-html text-xs" dangerouslySetInnerHTML={{ __html: detail.rekomendasi.join('') }} />
              </div>
            )}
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
