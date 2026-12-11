import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  Bell,
  Clock,
  History,
  MapPin,
  Mountain,
  Radio,
  Trash2,
  Waves,
} from 'lucide-react'
import { clearLocationHistory, getHistory } from '../api/client'
import { getCapVenByUuid, getCapVonaByNotice } from '../api/cap'
import { useAsync } from '../hooks/useAsync'
import { formatDateTime } from '../lib/levels'
import { DataUnavailable, EmptyState, Loading, Modal } from '../components/Status'

const TABS = [
  { id: 'lokasi', label: 'Cek Lokasi Saya', icon: MapPin },
  { id: 'gunung', label: 'Letusan & VONA (PVMBG)', icon: Mountain },
  { id: 'gempa', label: 'Gempa Bumi (BMKG)', icon: Activity },
  { id: 'notifikasi', label: 'Notifikasi Terdeteksi', icon: Bell },
]

export default function Riwayat() {
  const [tab, setTab] = useState('lokasi')
  const [capFilter, setCapFilter] = useState('semua')
  const [capSearch, setCapSearch] = useState('')
  const [capModal, setCapModal] = useState(null)
  const [capError, setCapError] = useState(null)

  const hist = useAsync(getHistory, [])

  const handleClearLocations = async () => {
    await clearLocationHistory()
    hist.reload()
  }

  const handleOpenCap = async (entry) => {
    setCapError(null)
    try {
      const data =
        entry.kind === 'ven' ? await getCapVenByUuid(entry.refId) : await getCapVonaByNotice(entry.refId)
      setCapModal(data)
    } catch (err) {
      setCapError(err)
    }
  }

  const locList = hist.data?.locationHistory || []
  const notifList = hist.data?.notificationHistory || []
  const capFeed = hist.data?.capFeed
  const bmkg = hist.data?.bmkg

  const filteredCap = (capFeed?.entries || []).filter((e) => {
    if (capFilter !== 'semua' && e.kind !== capFilter) return false
    if (capSearch && !e.title.toLowerCase().includes(capSearch.toLowerCase())) return false
    return true
  })

  const bmkgCombined = [...(bmkg?.felt || []), ...(bmkg?.strong || [])]

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-flex items-center gap-2 rounded-full bg-sky-100 px-3.5 py-1 text-xs font-extrabold text-sky-900">
          <History className="h-4 w-4" />
          <span>Riwayat Aktivitas &amp; Kejadian</span>
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Riwayat Pemeriksaan &amp; Bencana Geologi
        </h1>
        <p className="mt-1 text-base text-slate-600">
          Lihat riwayat lokasi yang pernah Anda periksa, catatan letusan &amp; VONA terbaru PVMBG, serta riwayat gempa BMKG.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => {
          const Icon = t.icon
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
            </button>
          )
        })}
      </div>

      {hist.loading ? (
        <Loading text="Memuat riwayat..." />
      ) : hist.error ? (
        <DataUnavailable title="Riwayat tidak tersedia" error={hist.error} onRetry={hist.reload} />
      ) : (
        <>
          {/* TAB 1: Riwayat Cek Lokasi Saya */}
          {tab === 'lokasi' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-700">
                  Total pemeriksaan tersimpan: {locList.length}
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
                  title="Belum ada riwayat cek lokasi"
                  description="Setiap kali Anda mengecek lokasi di Beranda atau Peta, riwayatnya otomatis tersimpan di sini."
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
                        <p><b>Gerakan Tanah:</b> {item.groundMovement || 'Di luar zona'}</p>
                        <p><b>Gempa Bumi:</b> {item.earthquake || 'Di luar zona'}</p>
                        <p><b>Tsunami:</b> {item.tsunami ? 'Dalam zona rawan' : 'Di luar zona'}</p>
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
            </div>
          )}

          {/* TAB 2: Riwayat Letusan & VONA PVMBG (CAP Feed) */}
          {tab === 'gunung' && (
            <div className="space-y-4">
              {!capFeed?.available ? (
                <DataUnavailable
                  title="Riwayat Peringatan PVMBG: Data tidak tersedia"
                  lastUpdatedAt={capFeed?.lastUpdatedAt}
                  onRetry={hist.reload}
                />
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={capSearch}
                      onChange={(e) => setCapSearch(e.target.value)}
                      placeholder="Cari nama gunung (mis. Ibu, Semeru, Lewotobi)..."
                      className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm"
                    />
                    <select
                      value={capFilter}
                      onChange={(e) => setCapFilter(e.target.value)}
                      className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold"
                    >
                      <option value="semua">Semua Jenis ({capFeed.entries.length})</option>
                      <option value="ven">Letusan (VEN)</option>
                      <option value="vona">Penerbangan (VONA)</option>
                    </select>
                  </div>

                  {capError && <DataUnavailable title="Detail CAP tidak tersedia" error={capError} />}

                  <div className="space-y-3">
                    {filteredCap.map((entry) => (
                      <div key={entry.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-bold uppercase text-slate-700">
                            {entry.kind === 'ven' ? 'Letusan (VEN)' : 'Penerbangan (VONA)'}
                          </span>
                          <span className="font-mono text-xs text-slate-500">{entry.updated}</span>
                        </div>
                        <h3 className="mt-2 text-base font-extrabold text-slate-900">{entry.title}</h3>
                        <p className="mt-1 text-sm text-slate-600">{entry.summary}</p>
                        <button
                          onClick={() => handleOpenCap(entry)}
                          className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                        >
                          <Radio className="h-3.5 w-3.5 text-sky-700" />
                          <span>Lihat Detail CAP Resmi</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 3: Riwayat Gempa Bumi BMKG */}
          {tab === 'gempa' && (
            <div className="space-y-4">
              {!bmkg?.available ? (
                <DataUnavailable
                  title="Riwayat Gempa BMKG: Data tidak tersedia"
                  lastUpdatedAt={bmkg?.lastUpdatedAt}
                  onRetry={hist.reload}
                />
              ) : (
                <>
                  <p className="text-xs font-bold text-slate-600">
                    Sumber: {bmkg.source} · Diperbarui: {formatDateTime(bmkg.fetchedAt)}
                  </p>
                  <div className="space-y-3">
                    {bmkgCombined.map((g, i) => (
                      <div key={`${g.DateTime}-${i}`} className="rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-100 px-2.5 py-1 text-xs font-extrabold text-sky-900">
                            <Waves className="h-3.5 w-3.5" />
                            <span>M {g.Magnitude} · Kedalaman {g.Kedalaman}</span>
                          </span>
                          <span className="text-xs font-bold text-slate-500">
                            {g.Tanggal}, {g.Jam}
                          </span>
                        </div>
                        <p className="mt-2 text-base font-extrabold text-slate-900">{g.Wilayah}</p>
                        <p className="mt-1 text-sm font-semibold text-sky-900">
                          Potensi (BMKG): {g.Potensi || g.Dirasakan || '-'}
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 4: Riwayat Notifikasi Terdeteksi */}
          {tab === 'notifikasi' && (
            <div className="space-y-3">
              {notifList.length === 0 ? (
                <EmptyState
                  icon={Bell}
                  title="Belum ada riwayat notifikasi"
                  description="Buka menu Notifikasi di pojok kanan atas untuk memeriksa pembaruan sekarang."
                />
              ) : (
                notifList.map((ev) => (
                  <div key={ev.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-bold text-slate-700">
                        {ev.source}
                      </span>
                      <span className="text-slate-500">{ev.eventTime}</span>
                    </div>
                    <p className="mt-2 font-extrabold text-slate-900">{ev.title}</p>
                    <p className="mt-1 text-sm text-slate-700">{ev.body}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}

      <Modal open={Boolean(capModal)} onClose={() => setCapModal(null)} title={capModal?.headline}>
        {capModal && (
          <div className="space-y-3 text-sm">
            <p className="font-semibold text-slate-600">{capModal.area}</p>
            <p className="text-slate-800">{capModal.description}</p>
            {capModal.instruction && (
              <div className="rounded-xl bg-amber-50 p-4 text-xs whitespace-pre-line text-amber-950">
                {capModal.instruction}
              </div>
            )}
            <p className="font-mono text-xs text-slate-500">
              Berlaku: {capModal.effective} s/d {capModal.expires}
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}
