import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Bell, BellOff, ChevronRight, RefreshCw, X } from 'lucide-react'
import { subscribePush, triggerNotificationCheck, unsubscribePush } from '../api/client'
import { useOverlayEffects } from '../hooks/useOverlayEffects'
import { formatDateTime } from '../lib/levels'

function getNotificationPath(event) {
  const content = `${event.source || ''} ${event.title || ''} ${event.body || ''}`.toLowerCase()
  if (/(gerakan tanah|tanah longsor|longsor)/.test(content)) return '/gerakan-tanah'
  if (/(gempa|tsunami|bmkg)/.test(content)) return '/gempa'
  if (/(gunung api|pvmbg|magma|erupsi|letusan)/.test(content)) return '/gunung'
  return '/'
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const arr = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i)
  return arr
}

export default function NotificationDrawer({ open, onClose, pushData, onRefresh }) {
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState('')
  const navigate = useNavigate()
  const [subscribed, setSubscribed] = useState(
    () => typeof Notification !== 'undefined' && Notification.permission === 'granted',
  )

  useOverlayEffects(open, onClose)

  if (!open || typeof document === 'undefined') return null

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
          : 'Tidak ada perubahan level, erupsi baru, atau gempa baru.',
      )
    } catch (err) {
      setFeedback(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleNotificationClick = (event) => {
    onClose()
    navigate(getNotificationPath(event))
  }

  const history = pushData?.history || []

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] flex justify-end bg-slate-950/50 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop flex h-full w-full max-w-md flex-col border-l border-white/80 bg-white/92 shadow-2xl backdrop-blur-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200/70 px-5 py-4">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-sky-700" />
            <h2 className="text-lg font-extrabold text-slate-900">Notifikasi Kebencanaan</h2>
          </div>
          <button
            onClick={onClose}
            className="glass-pill inline-flex min-h-[40px] items-center gap-1 rounded-xl px-3 text-xs font-bold text-slate-700"
          >
            <X className="h-4 w-4" />
            <span>Tutup</span>
          </button>
        </div>

        <div className="border-b border-amber-200/70 bg-amber-50/85 px-5 py-3 text-xs font-bold text-amber-950">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Aplikasi ini bukan kanal peringatan resmi. Notifikasi dikirim hanya saat level gunung berubah, ada erupsi baru, atau gempa baru (tanpa duplikat).
            </span>
          </div>
        </div>

        <div className="space-y-3 border-b border-slate-200/70 p-5">
          <div className="flex flex-wrap gap-2">
            {subscribed ? (
              <button
                disabled={busy}
                onClick={handleDisablePush}
                className="glass-pill inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold text-slate-800 hover:bg-white"
              >
                <BellOff className="h-4 w-4" />
                <span>Matikan Web Push</span>
              </button>
            ) : (
              <button
                disabled={busy}
                onClick={handleEnablePush}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-700 px-4 text-sm font-extrabold text-white shadow-md shadow-sky-600/20 hover:brightness-110"
              >
                <Bell className="h-4 w-4" />
                <span>Aktifkan Web Push</span>
              </button>
            )}

            <button
              disabled={busy}
              onClick={handleCheckNow}
              className="glass-pill inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold text-slate-800 hover:bg-white"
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
          {history.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Belum ada catatan notifikasi. Tekan &ldquo;Cek Sekarang&rdquo; atau tunggu pemeriksaan berkala.
            </p>
          ) : (
            history.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => handleNotificationClick(ev)}
                className="group flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-white/70 bg-white/75 p-4 text-left text-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_4px_14px_-10px_rgba(15,23,42,0.22)] backdrop-blur-xl transition-all duration-300 hover:scale-[1.01] hover:bg-white hover:shadow-md active:scale-[0.99]"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2 text-xs">
                    <span className="rounded-full bg-white/90 px-2.5 py-0.5 font-bold text-slate-700 ring-1 ring-slate-200/80">
                      {ev.source}
                    </span>
                    <span className="text-right text-slate-500">{ev.eventTime}</span>
                  </span>
                  <span className="mt-2 block font-extrabold text-slate-900">{ev.title}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-slate-700">{ev.body}</span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-sky-700" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
