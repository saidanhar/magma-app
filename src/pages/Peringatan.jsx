import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Code2, Copy, Download, Radio, RefreshCw } from 'lucide-react'
import { getCapFeed, getCapVenByUuid, getCapVonaByNotice, getCapVonaByVolcano } from '../api/cap'
import { getVolcanoList } from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { VonaBadge } from '../components/LevelBadge'
import { ErrorBox, Loading } from '../components/Status'

export default function Peringatan() {
  const [searchParams] = useSearchParams()
  const initialVona = searchParams.get('vona')

  const feed = useAsync(getCapFeed, [])
  const volcanoes = useAsync(getVolcanoList, [])

  const [manualCap, setManualCap] = useState(null)
  const [capLoading, setCapLoading] = useState(false)
  const [capError, setCapError] = useState(null)
  const [showXml, setShowXml] = useState(false)
  const [smithsonianId, setSmithsonianId] = useState('264020')
  const [copied, setCopied] = useState(false)

  const defaultCap = useAsync(async () => {
    if (initialVona) return getCapVonaByNotice(initialVona)
    if (feed.data?.entries?.length) {
      const first = feed.data.entries[0]
      return first.kind === 'ven' ? getCapVenByUuid(first.refId) : getCapVonaByNotice(first.refId)
    }
    return null
  }, [initialVona, feed.data])

  const selectedCap = manualCap || defaultCap.data

  const loadCap = async (loader) => {
    setCapLoading(true)
    setCapError(null)
    try {
      const res = await loader()
      setManualCap(res)
    } catch (e) {
      setCapError(e)
    } finally {
      setCapLoading(false)
    }
  }

  const handleCopyXml = () => {
    if (!selectedCap?.rawXml) return
    navigator.clipboard.writeText(selectedCap.rawXml)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const handleDownloadXml = () => {
    if (!selectedCap?.rawXml) return
    const blob = new Blob([selectedCap.rawXml], { type: 'application/xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cap-${selectedCap.identifier || 'alert'}.xml`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Peringatan Dini CAP v1.2 &amp; Atom Feed</h1>
          <p className="text-sm text-slate-600">
            Standar Common Alerting Protocol (XML) untuk sistem peringatan penerbangan &amp; kedaruratan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={smithsonianId}
            onChange={(e) => setSmithsonianId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium"
          >
            {(volcanoes.data || []).map((v) => (
              <option key={v.ga_code} value={v.smithsonian_id}>
                VONA Latest: {v.ga_nama_gapi} ({v.smithsonian_id})
              </option>
            ))}
          </select>
          <button
            onClick={() => loadCap(() => getCapVonaByVolcano(smithsonianId))}
            className="rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-500"
          >
            Cek VONA Gunung
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Atom Feed List */}
        <div className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <Radio className="h-4 w-4 text-orange-600" /> Curated Atom Feed
            </h2>
            <button onClick={feed.reload} className="text-xs font-semibold text-slate-500 hover:text-slate-900">
              <RefreshCw className="inline h-3.5 w-3.5" /> Refresh
            </button>
          </div>

          {feed.loading ? (
            <Loading text="Memuat Atom feed..." />
          ) : feed.error ? (
            <ErrorBox error={feed.error} onRetry={feed.reload} />
          ) : (
            <div className="space-y-2.5">
              {feed.data.entries.map((entry) => (
                <button
                  key={entry.id}
                  onClick={() =>
                    loadCap(() =>
                      entry.kind === 'ven' ? getCapVenByUuid(entry.refId) : getCapVonaByNotice(entry.refId),
                    )
                  }
                  className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-orange-300 hover:shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-slate-700">
                      {entry.kind}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">{entry.updated}</span>
                  </div>
                  <p className="mt-2 font-bold text-slate-900">{entry.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{entry.summary}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Selected CAP Alert Inspector */}
        <div className="lg:col-span-3">
          {capLoading ? (
            <Loading text="Mengurai XML CAP v1.2..." />
          ) : capError ? (
            <ErrorBox error={capError} />
          ) : selectedCap ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="font-mono text-xs text-slate-500">Identifier: {selectedCap.identifier}</span>
                  <h2 className="mt-1 text-xl font-extrabold text-slate-900">{selectedCap.headline}</h2>
                  <p className="text-xs text-slate-500">{selectedCap.area}</p>
                </div>
                <div className="flex items-center gap-2">
                  {selectedCap.params?.aviation_color_code && (
                    <VonaBadge code={selectedCap.params.aviation_color_code} />
                  )}
                  <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                    {selectedCap.severity}
                  </span>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-700">{selectedCap.description}</p>

              <dl className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
                <div><dt className="text-slate-500">Event / Urgency</dt><dd className="font-semibold">{selectedCap.event} · {selectedCap.urgency}</dd></div>
                <div><dt className="text-slate-500">Certainty</dt><dd className="font-semibold">{selectedCap.certainty}</dd></div>
                <div><dt className="text-slate-500">Effective</dt><dd className="font-mono">{selectedCap.effective}</dd></div>
                <div><dt className="text-slate-500">Expires</dt><dd className="font-mono">{selectedCap.expires}</dd></div>
                {selectedCap.circle && (
                  <div><dt className="text-slate-500">Area Circle</dt><dd className="font-mono">{selectedCap.circle}</dd></div>
                )}
                {Object.entries(selectedCap.params || {}).map(([k, v]) => (
                  <div key={k}><dt className="text-slate-500">{k}</dt><dd className="font-mono font-semibold">{v}</dd></div>
                ))}
              </dl>

              {selectedCap.instruction && (
                <div className="mt-4 rounded-xl bg-amber-50 p-4 text-xs text-amber-950">
                  <p className="mb-1 font-bold">Instruksi Keselamatan:</p>
                  <p className="whitespace-pre-line leading-relaxed">{selectedCap.instruction}</p>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                <button
                  onClick={() => setShowXml((s) => !s)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Code2 className="h-4 w-4" /> {showXml ? 'Sembunyikan Raw XML' : 'Lihat Raw XML'}
                </button>
                <div className="flex gap-2">
                  <button
                    onClick={handleCopyXml}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Copy className="h-3.5 w-3.5" /> {copied ? 'Tersalin!' : 'Salin XML'}
                  </button>
                  <button
                    onClick={handleDownloadXml}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" /> Unduh .xml
                  </button>
                </div>
              </div>

              {showXml && (
                <pre className="mt-4 max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs text-emerald-300">
                  {selectedCap.rawXml}
                </pre>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
