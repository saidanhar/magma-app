import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getVolcanoList } from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { LEVELS } from '../lib/levels'
import LevelBadge from '../components/LevelBadge'
import { Loading, ErrorBox } from '../components/Status'

export default function DaftarGunung() {
  const { data, loading, error } = useAsync(getVolcanoList)
  const [q, setQ] = useState('')
  const [level, setLevel] = useState('semua')

  if (loading) return <Loading />
  if (error) return <ErrorBox error={error} />

  const hasil = data.filter(
    (v) =>
      v.ga_nama_gapi.toLowerCase().includes(q.toLowerCase()) &&
      (level === 'semua' || v.ga_status === Number(level)),
  )

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Daftar Gunung Api</h1>

      <div className="flex flex-wrap gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari nama gunung..."
          className="w-full rounded-lg border px-3 py-2 md:w-72"
        />
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="rounded-lg border px-3 py-2"
        >
          <option value="semua">Semua level</option>
          {[1, 2, 3, 4].map((l) => (
            <option key={l} value={l}>{LEVELS[l].label}</option>
          ))}
        </select>
      </div>

      {hasil.length === 0 ? (
        <p className="py-8 text-center text-slate-500">Tidak ada gunung api yang cocok.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {hasil.map((v) => (
            <Link
              key={v.ga_code}
              to={`/gunung/${v.ga_code}`}
              className="rounded-xl border bg-white p-4 hover:shadow"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold">{v.ga_nama_gapi}</h2>
                <LevelBadge level={v.ga_status} />
              </div>
              <p className="mt-2 text-sm text-slate-600">
                {v.ga_kab_gapi}, {v.ga_prov_gapi}
              </p>
              <p className="text-sm text-slate-500">{v.ga_elev_gapi} mdpl</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}