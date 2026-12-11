import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  History,
  MapPin,
  MessageCircle,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { clearLocationHistory, getHistory } from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { useSigap } from '../context/useSigap'
import { LEVELS, formatDateTime } from '../lib/levels'
import { EmptyState, Loading } from '../components/Status'

const TABS = [
  { id: 'lapor', label: 'Riwayat Lapor Aman Saya', icon: MessageCircle },
  { id: 'lokasi', label: 'Riwayat Cek Lokasi GPS', icon: MapPin },
]

export default function Riwayat() {
  const { safeReports, clearSafeReports } = useSigap()
  const [tab, setTab] = useState('lapor')
  const [copiedId, setCopiedId] = useState(null)

  const hist = useAsync(getHistory, [])

  const handleClearLocations = async () => {
    await clearLocationHistory()
    hist.reload()
  }

  const handleCopyReport = async (rep) => {
    try {
      await navigator.clipboard.writeText(rep.message)
      setCopiedId(rep.id)
      setTimeout(() => setCopiedId(null), 2000)
    } catch {
      // ignore
    }
  }

  const locList = hist.data?.locationHistory || []

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-extrabold text-emerald-900">
          <History className="h-4 w-4" />
          <span>Log Kesiapsiagaan Lokal (Offline-Ready)</span>
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Riwayat Lapor Aman Saya
        </h1>
        <p className="mt-1 text-base text-slate-600">
          Setiap kali Anda mengirim kabar <b>Lapor Aman via WhatsApp</b> atau menyalin pesan koordinat darurat, catatannya otomatis tersimpan di perangkat ini.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => {
          const Icon = t.icon
          const count = t.id === 'lapor' ? safeReports.length : locList.length
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
                tab === t.id
                  ? 'bg-sky-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{t.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  tab === t.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* TAB 1: Riwayat Lapor Aman Saya */}
      {tab === 'lapor' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-slate-700">
              Total laporan aman tersimpan: {safeReports.length}
            </p>
            {safeReports.length > 0 && (
              <button
                onClick={clearSafeReports}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-4 w-4" />
                <span>Bersihkan Log Lapor Aman</span>
              </button>
            )}
          </div>

          {safeReports.length === 0 ? (
            <EmptyState
              icon={MessageCircle}
              title="Belum ada riwayat Lapor Aman"
              description="Tekan tombol 'Lapor Aman via WhatsApp' atau 'Salin Pesan + Link Maps' di Beranda atau Peta untuk mencatat laporan keselamatan Anda di sini."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {safeReports.map((rep) => {
                const lvl = LEVELS[Number(rep.level)] || LEVELS[1]
                const isEmerg = Number(rep.level) >= 3 || String(rep.statusLabel).includes('DARURAT')
                const mapsLink =
                  Number.isFinite(rep.lat) && Number.isFinite(rep.lng)
                    ? `https://maps.google.com/?q=${rep.lat.toFixed(5)},${rep.lng.toFixed(5)}`
                    : null

                return (
                  <div
                    key={rep.id}
                    className={`flex flex-col justify-between rounded-2xl border-2 bg-white p-5 shadow-xs ${
                      isEmerg ? 'border-rose-300' : 'border-emerald-200'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
                            isEmerg ? 'bg-rose-100 text-rose-900' : 'bg-emerald-100 text-emerald-900'
                          }`}
                        >
                          {isEmerg ? <ShieldAlert className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                          <span>{rep.statusLabel}</span>
                        </span>

                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{formatDateTime(rep.timestamp)}</span>
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                          Via {rep.actionType}
                        </span>
                        <span className={`rounded-lg border px-2.5 py-0.5 text-xs font-bold ${lvl.badge}`}>
                          G. {rep.volcanoName} · {lvl.label}
                        </span>
                        {rep.distanceKm !== null && (
                          <span className="text-xs font-bold text-slate-700">
                            Jarak kawah: {rep.distanceKm} km
                          </span>
                        )}
                      </div>

                      {rep.region && (
                        <p className="mt-2 text-sm font-extrabold text-slate-900">{rep.region}</p>
                      )}
                      <p className="mt-0.5 font-mono text-xs text-slate-500">
                        Koordinat: {rep.lat}, {rep.lng}
                      </p>

                      {rep.message && (
                        <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                          {rep.message}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                      {mapsLink && (
                        <a
                          href={mapsLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-sky-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-600"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Buka Google Maps</span>
                        </a>
                      )}
                      <button
                        onClick={() => handleCopyReport(rep)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{copiedId === rep.id ? 'Tersalin!' : 'Salin Ulang'}</span>
                      </button>
                      <Link
                        to={`/peta?lat=${rep.lat}&lng=${rep.lng}`}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span>Lihat di Peta</span>
                      </Link>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Riwayat Cek Lokasi GPS */}
      {tab === 'lokasi' && (
        <div className="space-y-4">
          {hist.loading ? (
            <Loading text="Memuat riwayat lokasi..." />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-700">
                  Total pemeriksaan GPS tersimpan: {locList.length}
                </p>
                {locList.length > 0 && (
                  <button
                    onClick={handleClearLocations}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Bersihkan Riwayat Lokasi</span>
                  </button>
                )}
              </div>

              {locList.length === 0 ? (
                <EmptyState
                  icon={MapPin}
                  title="Belum ada riwayat cek lokasi GPS"
                  description="Setiap kali Anda mengecek koordinat via GPS di Beranda atau mengetuk titik di Peta, riwayatnya otomatis tersimpan di sini."
                />
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {locList.map((item) => (
                    <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-base font-extrabold text-slate-900">
                            {item.kab_kota}, {item.provinsi}
                          </p>
                          <p className="font-mono text-xs text-slate-500">
                            {item.lat}, {item.lng}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{formatDateTime(item.checkedAt)}</span>
                        </span>
                      </div>

                      <div className="mt-3 space-y-1 text-xs text-slate-700">
                        <p>
                          <b>Gunung Api:</b>{' '}
                          {item.volcanoName ? `${item.volcanoName} (KRB ${item.krb})` : 'Di luar zona KRB'}
                        </p>
                      </div>

                      <Link
                        to={`/peta?lat=${item.lat}&lng=${item.lng}`}
                        className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-sky-700 px-3.5 text-xs font-bold text-white hover:bg-sky-600"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span>Buka Kembali di Peta</span>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
