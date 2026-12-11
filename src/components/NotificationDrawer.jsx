import { useState } from 'react'
import { AlertTriangle, Bell, BellOff, HeartHandshake, RefreshCw, X } from 'lucide-react'
import { subscribePush, triggerNotificationCheck, unsubscribePush } from '../api/client'
import { useSigap } from '../context/useSigap'
import { formatDateTime } from '../lib/levels'

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const arr = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i)
  return arr
}

export default function NotificationDrawer({ open, onClose, pushData, onRefresh }) {
  const { familyAlerts } = useSigap()
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [subscribed, setSubscribed] = useState(
    () => typeof Notification !== 'undefined' && Notification.permission === 'granted',
  )

  if (!open) return null

  const handleEnablePush = async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      setFeedback('Browser ini belum mendukung Web Push.')
      return
    }
    setBusy(true)
    setFeedback('')
    try {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        setFeedback('Izin notifikasi ditolak.')
        return
      }
      const reg = await navigator.serviceWorker.register('/sw.js')
      await navigator.serviceWorker.ready
      const existing = await reg.pushManager.getSubscription()
      const sub =
        existing ||
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(pushData?.vapidPublicKey || ''),
        }))
      await subscribePush(sub.toJSON())
      setSubscribed(true)
      setFeedback('Notifikasi Web Push aktif!')
      onRefresh()
    } catch (err) {
      setFeedback(`Gagal mengaktifkan notifikasi: ${err.message}`)
    } finally {
      setBusy(false)
    }
  }

  const handleDisablePush = async () => {
    setBusy(true)
    setFeedback('')
    try {
      const reg = await navigator.serviceWorker.getRegistration('/sw.js')
      const sub = await reg?.pushManager?.getSubscription()
      if (sub) {
        await unsubscribePush(sub.endpoint)
        await sub.unsubscribe()
      }
      setSubscribed(false)
      setFeedback('Notifikasi Web Push dimatikan.')
      onRefresh()
    } catch (err) {
      setFeedback(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleCheckNow = async () => {
    setBusy(true)
    setFeedback('')
    try {
      const res = await triggerNotificationCheck()
      onRefresh()
      setFeedback(
        res.newEvents?.length > 0
          ? `Ditemukan ${res.newEvents.length} pembaruan baru.`
          : 'Semua pantauan sudah mutakhir.',
      )
    } catch (err) {
      setFeedback(err.message)
    } finally {
      setBusy(false)
    }
  }

  const history = pushData?.history || []

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-sky-700" />
            <h2 className="text-lg font-extrabold text-slate-900">Notifikasi Kebencanaan</h2>
          </div>
          <button
            onClick={onClose}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-700"
          >
            <X className="h-4 w-4" />
            <span>Tutup</span>
          </button>
        </div>

        <div className="border-b border-slate-200 bg-amber-50 px-5 py-3 text-xs font-bold text-amber-950">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Aplikasi ini bukan kanal peringatan resmi. Notifikasi dikirim saat level gunung berubah, ada erupsi/gempa baru, atau radius bahaya mendekati Radar Keluarga.
            </span>
          </div>
        </div>

        <div className="space-y-3 border-b border-slate-200 p-5">
          <div className="flex flex-wrap gap-2">
            {subscribed ? (
              <button
                disabled={busy}
                onClick={handleDisablePush}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                <BellOff className="h-4 w-4" />
                <span>Matikan Web Push</span>
              </button>
            ) : (
              <button
                disabled={busy}
                onClick={handleEnablePush}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 text-sm font-bold text-white hover:bg-sky-600"
              >
                <Bell className="h-4 w-4" />
                <span>Aktifkan Web Push</span>
              </button>
            )}

            <button
              disabled={busy}
              onClick={handleCheckNow}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 text-sm font-bold text-slate-800 hover:bg-slate-100"
            >
              <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
              <span>Cek Sekarang</span>
            </button>
          </div>

          {feedback && <p className="text-xs font-bold text-sky-800">{feedback}</p>}
          <p className="text-xs text-slate-500">
            Pemeriksaan terakhir: {formatDateTime(pushData?.lastCheckedAt)} · Pelanggan aktif:{' '}
            {pushData?.subscriberCount ?? 0}
          </p>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {/* Family Radar Alerts */}
          {familyAlerts.length > 0 && (
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-rose-700">
                <HeartHandshake className="h-4 w-4" />
                <span>Peringatan Radar Keluarga ({familyAlerts.length})</span>
              </p>
              {familyAlerts.map((fam) => (
                <div
                  key={fam.id}
                  className={`rounded-2xl border-2 p-4 text-sm ${
                    fam.riskLevel === 'bahaya'
                      ? 'border-rose-400 bg-rose-50'
                      : 'border-amber-300 bg-amber-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="rounded-full bg-rose-700 px-2.5 py-0.5 font-extrabold text-white">
                      RADAR KELUARGA
                    </span>
                    <span className="font-bold text-slate-700">{fam.statusLabel}</span>
                  </div>
                  <p className="mt-2 font-extrabold text-slate-900">{fam.name}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-800">{fam.alertReason}</p>
                </div>
              ))}
            </div>
          )}

          {history.length === 0 && familyAlerts.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Belum ada catatan notifikasi. Tekan &ldquo;Cek Sekarang&rdquo; atau tunggu pemeriksaan berkala.
            </p>
          ) : (
            history.map((ev) => (
              <div key={ev.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-bold text-slate-700 ring-1 ring-slate-200">
                    {ev.source}
                  </span>
                  <span className="text-slate-500">{ev.eventTime}</span>
                </div>
                <p className="mt-2 font-extrabold text-slate-900">{ev.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">{ev.body}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
