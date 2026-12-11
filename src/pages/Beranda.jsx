import { Link } from 'react-router-dom'
import { getVolcanoList } from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { LEVELS } from '../lib/levels'
import { Loading, ErrorBox } from '../components/Status'

export default function Beranda() {
  const { data, loading, error } = useAsync(getVolcanoList)
  if (loading) return <Loading />
  if (error) return <ErrorBox error={error} />

  const count = (lvl) => data.filter((v) => v.ga_status === lvl).length

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-bold">Informasi Geohazard Indonesia</h1>
        <p className="mt-1 text-slate-600">
          Pantau status gunung api dan cek potensi bahaya di lokasimu.
        </p>
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[1, 2, 3, 4].map((lvl) => (
          <div key={lvl} className={`rounded-xl p-4 ${LEVELS[lvl].cls}`}>
            <p className="text-3xl font-bold">{count(lvl)}</p>
            <p className="text-sm">{LEVELS[lvl].label}</p>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap gap-3">
        <Link to="/gunung" className="rounded-lg bg-slate-900 px-4 py-2 text-white">
          Lihat daftar gunung api
        </Link>
        <Link to="/peta" className="rounded-lg border bg-white px-4 py-2">
          Buka peta dan cek lokasi
        </Link>
      </div>
    </div>
  )
}