import { getVonaTerkini } from '../api/cap'
import { useAsync } from '../hooks/useAsync'
import { Loading, ErrorBox } from '../components/Status'

export default function Peringatan() {
  // 264020 = Agung (contoh dari dokumentasi); ID gunung lain bisa ditambah nanti
  const { data, loading, error } = useAsync(() => getVonaTerkini('264020'))

  if (loading) return <Loading />
  if (error) return <ErrorBox error={error} />

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Peringatan Terkini</h1>
      <div className="rounded-xl border bg-white p-5">
        <h2 className="font-semibold">{data.headline}</h2>
        <p className="mt-1 text-sm text-slate-500">{data.area}</p>
        <p className="mt-3 text-sm">{data.description}</p>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <div><dt className="text-slate-500">Kode warna penerbangan</dt><dd>{data.params.aviation_color_code}</dd></div>
          <div><dt className="text-slate-500">Berlaku hingga</dt><dd>{data.expires}</dd></div>
        </dl>
        {data.instruction && (
          <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{data.instruction}</p>
        )}
      </div>
    </div>
  )
}