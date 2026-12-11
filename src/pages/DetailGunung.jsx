import { Link, useParams } from 'react-router-dom'
import { getVolcano, getLatestReport } from '../api/client'
import { useAsync } from '../hooks/useAsync'
import LevelBadge from '../components/LevelBadge'
import { Loading, ErrorBox } from '../components/Status'

export default function DetailGunung() {
  const { code } = useParams()
  const gunung = useAsync(() => getVolcano(code), [code])
  const laporan = useAsync(() => getLatestReport(code), [code])

  if (gunung.loading) return <Loading />
  if (gunung.error) return <ErrorBox error={gunung.error} />
  const v = gunung.data

  return (
    <div className="space-y-4">
      <Link to="/gunung" className="text-sm text-slate-500">← Kembali</Link>

      <div className="rounded-xl border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold">{v.ga_nama_gapi}</h1>
          <LevelBadge level={v.ga_status} />
        </div>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-slate-500">Lokasi</dt><dd>{v.ga_kab_gapi}, {v.ga_prov_gapi}</dd></div>
          <div><dt className="text-slate-500">Ketinggian</dt><dd>{v.ga_elev_gapi} mdpl</dd></div>
          <div><dt className="text-slate-500">Koordinat</dt><dd>{v.ga_lat_gapi}, {v.ga_lon_gapi}</dd></div>
          <div><dt className="text-slate-500">Kota terdekat</dt><dd>{v.ga_koter_gapi}</dd></div>
        </dl>
      </div>

      <div className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">Laporan aktivitas terbaru</h2>
        {laporan.loading && <Loading />}
        {laporan.error && <ErrorBox error={laporan.error} />}
        {laporan.data && (
          <p className="mt-2 text-sm text-slate-600">
            Nomor laporan: {laporan.data.noticenumber} · Tanggal: {laporan.data.tanggal}
          </p>
        )}
      </div>
    </div>
  )
}