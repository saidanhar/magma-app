import { useState } from 'react'
import { Newspaper, Search } from 'lucide-react'
import { getPressReleaseDetail, getPressReleases, getVolcanoList } from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { formatDateTime } from '../lib/levels'
import { EmptyState, ErrorBox, Loading, Modal, Pagination } from '../components/Status'

export default function PressRelease() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [volcode, setVolcode] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [applied, setApplied] = useState({})
  const [article, setArticle] = useState(null)

  const volcanoes = useAsync(getVolcanoList, [])
  const list = useAsync(
    () => getPressReleases({ page, limit: 12, ...applied }),
    [page, applied],
  )

  const handleSearch = (e) => {
    e.preventDefault()
    setPage(1)
    setApplied({ search, volcode, start_date: startDate, end_date: endDate })
  }

  const handleOpen = async (route) => {
    const res = await getPressReleaseDetail(route)
    setArticle(res.data)
  }

  const items = list.data?.data || []

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Laporan Khusus &amp; Siaran Pers PVMBG</h1>
        <p className="text-sm text-slate-600">
          Klarifikasi resmi, kajian cepat, dan perkembangan status aktivitas geologi dari Badan Geologi.
        </p>
      </div>

      <form onSubmit={handleSearch} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs md:grid-cols-5">
        <div className="md:col-span-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul laporan khusus..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm"
            />
          </div>
        </div>
        <select
          value={volcode}
          onChange={(e) => setVolcode(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
        >
          <option value="">Semua Gunung Api</option>
          {(volcanoes.data || []).map((v) => (
            <option key={v.ga_code} value={v.ga_code}>{v.ga_nama_gapi}</option>
          ))}
        </select>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
        />
        <div className="flex gap-2">
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500"
          >
            Cari
          </button>
        </div>
      </form>

      {list.loading ? (
        <Loading />
      ) : list.error ? (
        <ErrorBox error={list.error} onRetry={list.reload} />
      ) : items.length === 0 ? (
        <EmptyState icon={Newspaper} title="Tidak ada laporan khusus" description="Coba ubah filter atau kata kunci pencarian." />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {items.map((pr) => (
              <article
                key={pr.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md"
              >
                {pr.thumbnail && (
                  <img src={pr.thumbnail} alt={pr.title} className="aspect-video w-full object-cover" />
                )}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                      <span>{pr.letter_number}</span>
                      {pr.volcano?.code && (
                        <span className="rounded bg-orange-50 px-1.5 py-0.5 font-semibold text-orange-700">
                          {pr.volcano.code}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2 line-clamp-2 text-sm font-bold text-slate-900">{pr.title}</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatDateTime(pr.date)} · {pr.author}
                    </p>
                  </div>
                  <button
                    onClick={() => handleOpen(pr.route)}
                    className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                  >
                    Baca Laporan Lengkap
                  </button>
                </div>
              </article>
            ))}
          </div>
          <Pagination meta={list.data?.meta} page={page} onPageChange={setPage} />
        </div>
      )}

      <Modal
        open={Boolean(article)}
        onClose={() => setArticle(null)}
        title={article?.title}
        subtitle={`${article?.letter_number} · ${article?.author} · ${formatDateTime(article?.date)}`}
      >
        {article && (
          <div className="space-y-4 text-sm">
            {article.thumbnail && (
              <img src={article.thumbnail} alt={article.title} className="aspect-video w-full rounded-xl object-cover" />
            )}
            <div className="report-html text-slate-700" dangerouslySetInnerHTML={{ __html: article.content }} />
          </div>
        )}
      </Modal>
    </div>
  )
}
