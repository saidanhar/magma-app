export function Loading() {
  return <p className="py-10 text-center text-slate-500">Memuat data...</p>
}

export function ErrorBox({ error }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
      Terjadi kesalahan: {error?.message || 'tidak diketahui'}
    </div>
  )
}