import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RefreshCw,
  Server,
  ShieldCheck,
} from 'lucide-react'
import { getSystemStatus, loginStakeholderServer } from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { formatDateTime } from '../lib/levels'
import { Loading } from '../components/Status'

const ENDPOINT_GROUPS = [
  {
    folder: 'Authentication (1 Endpoint)',
    route: '/login',
    routeLabel: 'Halaman ini (/login)',
    items: ['POST /api/login/stakeholder — Autentikasi token server backend'],
  },
  {
    folder: 'Geohazard API (36 Endpoint)',
    route: '/gunung',
    routeLabel: 'Beranda, Gunung Api, Gempa, Longsor',
    items: [
      'Status & Informasi: Press Release (daftar & detail), Volcano List, Status, Status-Date, Highlights ESDM',
      'Gunung Api: VAR (all, per gunung, code+noticenumber, filter), VEN (daftar, detail, terkini, filter), VONA (daftar, detail, terkini, filter), Visual Monitoring & Detail, Seismik Helicorder & Render',
      'Gerakan Tanah & Gempa Bumi: Daftar, Detail, Terkini, Filter',
      'Dashboard & Wilayah: Gunung Api Dashboard, Rektek, Statistics, Provinsi, Kabupaten/Kota, Kecamatan',
    ],
  },
  {
    folder: 'Geospatial API (3 Endpoint)',
    route: '/peta',
    routeLabel: 'Beranda & Peta (/peta)',
    items: [
      'GET /api/public/geohazard/my-location — Cek lokasi koordinat',
      'WMS Layer & Workspaces/Layers — Overlay lapisan geospasial MAGMA di peta Leaflet',
    ],
  },
  {
    folder: 'Common Alerting Protocol / CAP (4 Endpoint)',
    route: '/gunung',
    routeLabel: 'Gunung Api (Tab CAP XML)',
    items: [
      'CAP Feed XML/ATOM, VONA by Notice Number, VONA by Volcano (Smithsonian ID), VEN by UUID',
    ],
  },
]

export default function LoginStakeholder() {
  const status = useAsync(getSystemStatus, [])
  const [appId, setAppId] = useState('')
  const [secretKey, setSecretKey] = useState('')
  const [showSecret, setShowSecret] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setFeedback(null)
    try {
      const res = await loginStakeholderServer({
        app_id: appId.trim(),
        secret_key: secretKey.trim(),
      })
      if (res.ok) {
        setFeedback({
          ok: true,
          text: `Login stakeholder berhasil via backend. Token tersimpan di server${
            res.data?.expired_at ? ` (berlaku s/d ${formatDateTime(res.data.expired_at)})` : ''
          }.`,
        })
        setSecretKey('')
        status.reload()
      } else {
        setFeedback({
          ok: false,
          text: res.data?.message || `Gagal login (HTTP ${res.status}).`,
        })
      }
    } catch (err) {
      setFeedback({ ok: false, text: err.message || 'Backend tidak dapat dihubungi.' })
    } finally {
      setSubmitting(false)
    }
  }

  const auth = status.data?.auth

  return (
    <div className="space-y-6">
      <section className="glass-card rounded-3xl p-6 sm:p-8">
        <span className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-extrabold text-sky-900">
          <Lock className="h-3.5 w-3.5 text-sky-700" />
          <span>Autentikasi API Server &amp; Status Koneksi</span>
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Login Stakeholder MAGMA API &amp; Status Backend
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Warga umum <b>tidak perlu login</b> untuk melihat status gunung api, gempa, atau peta bahaya. Sesuai ketentuan
          keamanan panitia MAGMA API Hackathon 2026, endpoint <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs">POST /login/stakeholder</code>{' '}
          dijalankan dari sisi server backend menggunakan <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs">App ID</code> dan{' '}
          <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs">Secret Key</code> yang disimpan aman di file{' '}
          <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs">.env</code> backend (batas login 1 permintaan/jam).
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Status Token Backend */}
        <section className="glass-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <Server className="h-5 w-5 text-sky-700" />
              <span>Status Token di Server Backend</span>
            </h2>
            <button
              type="button"
              onClick={status.reload}
              className="group inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-sky-200/80 bg-gradient-to-b from-white to-sky-50/80 px-3.5 py-1.5 text-xs font-extrabold text-sky-800 shadow-xs transition hover:border-sky-300 hover:shadow-md active:scale-95"
            >
              <RefreshCw className="h-3.5 w-3.5 text-sky-600 transition-transform duration-500 group-hover:rotate-180" />
              <span>Muat Ulang</span>
            </button>
          </div>

          {status.loading ? (
            <Loading text="Memeriksa status autentikasi backend..." />
          ) : status.error ? (
            <p className="mt-4 rounded-2xl border border-rose-200 bg-rose-50/80 p-4 text-sm font-bold text-rose-900">
              Server backend tidak terjangkau ({status.error.reason || 'Data tidak tersedia'}).
            </p>
          ) : (
            <div className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/80 bg-white/75 p-3.5">
                  <p className="text-xs font-bold text-slate-500">Kredensial .env / Server</p>
                  <p className="mt-1 font-extrabold text-slate-900">
                    {auth?.configured ? 'Terkonfigurasi' : 'Belum diisi'}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/80 bg-white/75 p-3.5">
                  <p className="text-xs font-bold text-slate-500">Status Token Bearer</p>
                  <p className={`mt-1 font-extrabold ${auth?.hasToken ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {auth?.hasToken ? 'Aktif Tersimpan' : 'Belum Ada Token'}
                  </p>
                </div>
              </div>

              <dl className="space-y-1.5 rounded-2xl border border-white/80 bg-white/70 p-4 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Upstream API</dt>
                  <dd className="font-mono font-bold text-slate-800">{status.data?.upstreamBase}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Diperoleh Pada</dt>
                  <dd className="font-semibold text-slate-800">{formatDateTime(auth?.obtained_at)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Berlaku Hingga</dt>
                  <dd className="font-semibold text-slate-800">{formatDateTime(auth?.expired_at)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Sisa Masa Aktif</dt>
                  <dd className="font-bold text-slate-900">
                    {auth?.days_remaining !== null && auth?.days_remaining !== undefined
                      ? `${auth.days_remaining} hari`
                      : '-'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Cache Backend (Keys / Hits)</dt>
                  <dd className="font-mono font-semibold text-slate-800">
                    {status.data?.cache?.keys ?? 0} keys / {status.data?.cache?.hits ?? 0} hits
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </section>

        {/* Form Login Stakeholder Server-Side */}
        <section className="glass-card rounded-3xl p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <KeyRound className="h-5 w-5 text-amber-600" />
            <span>Login Stakeholder (`POST /login/stakeholder`)</span>
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Opsional untuk pengelola/tim: kirim kredensial langsung ke server backend agar token diperbarui tanpa menyimpan{' '}
            <b>Secret Key</b> di browser. Jika dikosongkan, backend akan memakai kredensial dari file <code className="font-mono">.env</code>.
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700">App ID (opsional jika sudah di .env)</label>
              <input
                type="text"
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                placeholder="Kosongkan untuk pakai MAGMA_APP_ID di .env"
                autoComplete="off"
                className="mt-1 min-h-[44px] w-full rounded-2xl border border-white/80 bg-white/85 px-3.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">Secret Key (opsional jika sudah di .env)</label>
              <div className="relative mt-1">
                <input
                  type={showSecret ? 'text' : 'password'}
                  value={secretKey}
                  onChange={(e) => setSecretKey(e.target.value)}
                  placeholder="Kosongkan untuk pakai MAGMA_SECRET_KEY di .env"
                  autoComplete="off"
                  className="min-h-[44px] w-full rounded-2xl border border-white/80 bg-white/85 px-3.5 pr-11 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl p-2 text-slate-500 hover:bg-slate-100"
                  aria-label="Tampilkan atau sembunyikan Secret Key"
                >
                  {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {feedback && (
              <div
                className={`rounded-2xl border p-3 text-xs font-bold ${
                  feedback.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-rose-200 bg-rose-50 text-rose-900'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="cta-sheen inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 px-5 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-slate-900/20 ring-1 ring-inset ring-white/15 transition active:scale-[0.98] disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4 text-sky-400" />
              <span>{submitting ? 'Memproses Login di Server...' : 'Hubungkan / Verifikasi Token Server'}</span>
            </button>
          </form>
        </section>
      </div>

      {/* Ringkasan Cakupan 44 Endpoint Postman */}
      <section className="glass-card rounded-3xl p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <Database className="h-5 w-5 text-emerald-600" />
          <span>Pemetaan Seluruh 44 Endpoint Postman Panitia</span>
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {ENDPOINT_GROUPS.map((grp) => (
            <div key={grp.folder} className="rounded-2xl border border-white/80 bg-white/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>{grp.folder}</span>
                </p>
                <Link to={grp.route} className="text-xs font-bold text-sky-700 hover:underline">
                  {grp.routeLabel} →
                </Link>
              </div>
              <ul className="mt-2.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-700">
                {grp.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
