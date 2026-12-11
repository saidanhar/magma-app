import { useState } from 'react'
import { KeyRound, Map, Play, RefreshCw, Server, Trash2 } from 'lucide-react'
import {
  clearSystemAuth,
  clearSystemCache,
  getCities,
  getDistricts,
  getProvinces,
  getSystemStatus,
  rawApiRequest,
  saveSystemAuth,
  setSystemMode,
} from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { ErrorBox, Loading } from '../components/Status'

const SAMPLE_ENDPOINTS = [
  '/v2/volcano/list',
  '/v2/volcano/list/status-date',
  '/v2/home/esdm',
  '/v2/geohazard-dashboard/gunung-api',
  '/v2/geohazard-dashboard/rektek',
  '/v2/geohazard-dashboard/statistics?period=7',
  '/v2/volcano/var',
  '/v2/volcano/var/KRA',
  '/v2/volcano/ven/latest',
  '/v2/volcano/vona/latest',
  '/v2/volcano/visual?page=0&size=5',
  '/v2/volcano/helicorder?page=0&size=5',
  '/v2/ground-movement/latest',
  '/v2/earthquake-tsunami/latest',
  '/v2/press-release?limit=5',
  '/v2/area/provinces',
  '/public/geohazard/my-location?lat=-7.542&lng=110.446',
  '/public/geohazard/map-layer/layers',
  '/public/cap/feed',
  '/public/cap/vona/latest/264020',
]

export default function Pengaturan() {
  const status = useAsync(getSystemStatus, [])
  const provinces = useAsync(getProvinces, [])

  const [appId, setAppId] = useState('')
  const [secretKey, setSecretKey] = useState('')
  const [manualToken, setManualToken] = useState('')
  const [feedback, setFeedback] = useState(null)

  // Area explorer
  const [provId, setProvId] = useState('11')
  const [cityId, setCityId] = useState('1107')
  const cities = useAsync(() => (provId ? getCities(provId) : Promise.resolve({ data: [] })), [provId])
  const districts = useAsync(() => (cityId ? getDistricts(cityId) : Promise.resolve({ data: [] })), [cityId])

  // Playground
  const [testPath, setTestPath] = useState(SAMPLE_ENDPOINTS[0])
  const [testResult, setTestResult] = useState(null)
  const [testing, setTesting] = useState(false)

  const handleModeChange = async (mode) => {
    setFeedback(null)
    await setSystemMode(mode)
    status.reload()
    setFeedback(`Mode backend diubah ke "${mode.toUpperCase()}".`)
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setFeedback(null)
    try {
      const res = await saveSystemAuth({ app_id: appId, secret_key: secretKey })
      status.reload()
      setFeedback(`Login PVMBG berhasil! Token berlaku ${res.days_remaining ?? '-'} hari.`)
    } catch (err) {
      setFeedback(`Error: ${err.message}`)
    }
  }

  const handleSaveManualToken = async (e) => {
    e.preventDefault()
    setFeedback(null)
    try {
      await saveSystemAuth({ token: manualToken })
      status.reload()
      setFeedback('Bearer token manual berhasil disimpan.')
    } catch (err) {
      setFeedback(`Error: ${err.message}`)
    }
  }

  const runPlayground = async () => {
    setTesting(true)
    try {
      const res = await rawApiRequest(testPath)
      setTestResult(res)
    } finally {
      setTesting(false)
    }
  }

  if (status.loading) return <Loading />
  if (status.error) return <ErrorBox error={status.error} onRetry={status.reload} />

  const sys = status.data

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Kredensial PVMBG, Wilayah &amp; API Playground</h1>
        <p className="text-sm text-slate-600">
          Kelola mode backend, autentikasi stakeholder PVMBG, cache server, dan uji coba seluruh endpoint secara langsung.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm font-medium text-orange-900">
          {feedback}
        </div>
      )}

      {/* Mode & Token Status */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold text-slate-900">
              <Server className="h-4 w-4 text-orange-600" /> Mode Sumber Data Backend
            </h2>
            <button
              onClick={async () => {
                await clearSystemCache()
                status.reload()
                setFeedback('Cache memori backend dibersihkan.')
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Clear Cache ({sys.cache?.entries || 0})
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'hybrid', title: 'Hybrid', desc: 'Live jika token/publik aktif, fallback lokal' },
              { id: 'mock', title: 'Mock Lokal', desc: '100% dataset lokal offline lengkap' },
              { id: 'upstream', title: 'Live PVMBG', desc: 'Langsung ke server vsi.esdm.go.id' },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => handleModeChange(m.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  sys.mode === m.id
                    ? 'border-orange-500 bg-orange-50 ring-1 ring-orange-500'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <p className="text-xs font-bold text-slate-900">{m.title}</p>
                <p className="mt-1 text-[11px] text-slate-500">{m.desc}</p>
              </button>
            ))}
          </div>

          <dl className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
            <div><dt className="text-slate-500">Upstream URL</dt><dd className="font-mono truncate">{sys.upstreamBase}</dd></div>
            <div><dt className="text-slate-500">Cache Hits / Misses</dt><dd className="font-mono">{sys.cache?.hits} / {sys.cache?.misses}</dd></div>
            <div><dt className="text-slate-500">Token Aktif</dt><dd className="font-semibold">{sys.auth?.hasToken ? 'Ya' : 'Belum dikonfigurasi'}</dd></div>
            <div><dt className="text-slate-500">Masa Berlaku Token</dt><dd>{sys.auth?.expired_at || '-'}</dd></div>
          </dl>
        </section>

        {/* Stakeholder Auth Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold text-slate-900">
              <KeyRound className="h-4 w-4 text-orange-600" /> Autentikasi Stakeholder PVMBG
            </h2>
            {sys.auth?.hasToken && (
              <button
                onClick={async () => {
                  await clearSystemAuth()
                  status.reload()
                  setFeedback('Token berhasil dihapus dari backend.')
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" /> Hapus Token
              </button>
            )}
          </div>

          <form onSubmit={handleLogin} className="grid gap-2 sm:grid-cols-2">
            <input
              value={appId}
              onChange={(e) => setAppId(e.target.value)}
              placeholder="app_id (UUID dari PVMBG)"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            />
            <input
              type="password"
              value={secretKey}
              onChange={(e) => setSecretKey(e.target.value)}
              placeholder="secret_key"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="sm:col-span-2 rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              POST /api/login/stakeholder &amp; Simpan Token
            </button>
          </form>

          <form onSubmit={handleSaveManualToken} className="flex gap-2 border-t border-slate-100 pt-3">
            <input
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
              placeholder="Atau tempel Bearer token yang sudah ada..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Simpan
            </button>
          </form>
        </section>
      </div>

      {/* Wilayah Administratif Explorer */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <h2 className="flex items-center gap-2 font-bold text-slate-900">
          <Map className="h-4 w-4 text-orange-600" /> Explorer Wilayah Administratif (Provinsi → Kab/Kota → Kecamatan)
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-500">1. Provinsi</label>
            <select
              value={provId}
              onChange={(e) => {
                setProvId(e.target.value)
                setCityId('')
              }}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            >
              {(provinces.data?.data || []).map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.id}] {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500">2. Kabupaten / Kota</label>
            <select
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            >
              <option value="">-- Pilih Kab/Kota --</option>
              {(cities.data?.data || []).map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.id}] {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500">3. Kecamatan ({districts.data?.data?.length || 0})</label>
            <div className="mt-1 max-h-28 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs">
              {(districts.data?.data || []).length === 0 ? (
                <span className="text-slate-400">Pilih kabupaten/kota terlebih dahulu</span>
              ) : (
                districts.data.data.map((d) => (
                  <div key={d.id} className="py-0.5 font-mono text-slate-700">
                    [{d.id}] {d.name}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* API Endpoint Playground */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <h2 className="flex items-center gap-2 font-bold text-slate-900">
          <Play className="h-4 w-4 text-orange-600" /> Interactive MAGMA API v2 Playground
        </h2>
        <div className="flex flex-wrap gap-2">
          <select
            value={testPath}
            onChange={(e) => setTestPath(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs"
          >
            {SAMPLE_ENDPOINTS.map((ep) => (
              <option key={ep} value={ep}>{ep}</option>
            ))}
          </select>
          <input
            value={testPath}
            onChange={(e) => setTestPath(e.target.value)}
            className="min-w-[260px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs"
          />
          <button
            onClick={runPlayground}
            disabled={testing}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500"
          >
            <Play className="h-3.5 w-3.5" /> {testing ? 'Mengirim...' : 'Kirim GET'}
          </button>
        </div>

        {testResult && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-3 text-xs font-mono">
              <span className="rounded bg-slate-100 px-2 py-0.5">Status: {testResult.status}</span>
              <span className="rounded bg-emerald-50 px-2 py-0.5 text-emerald-700">Source: {testResult.source}</span>
              <span className="rounded bg-slate-100 px-2 py-0.5">{testResult.contentType}</span>
            </div>
            <pre className="max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs text-slate-200">
              {(() => {
                try {
                  return JSON.stringify(JSON.parse(testResult.body), null, 2)
                } catch {
                  return testResult.body
                }
              })()}
            </pre>
          </div>
        )}
      </section>
    </div>
  )
}
