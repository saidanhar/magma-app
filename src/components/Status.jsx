import { createPortal } from 'react-dom'
import { AlertCircle, ChevronLeft, ChevronRight, Clock, RefreshCw, X } from 'lucide-react'
import { useOverlayEffects } from '../hooks/useOverlayEffects'
import { formatDateTime } from '../lib/levels'

export function Loading({ text = 'Memuat data resmi...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-slate-600">
      <div className="h-9 w-9 animate-spin rounded-full border-3 border-white/70 border-t-sky-600 shadow-xs" />
      <p className="text-base font-semibold">{text}</p>
    </div>
  )
}

export function DataUnavailable({ error, lastUpdatedAt, title = 'Data tidak tersedia', onRetry }) {
  const timestamp = error?.lastUpdatedAt || lastUpdatedAt || null
  return (
    <div className="glass-card rounded-3xl p-5 text-slate-800">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-slate-200/70 p-2 text-slate-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
          </div>
          <div>
            <p className="text-base font-extrabold text-slate-900">{title}</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-600">
              <Clock className="h-4 w-4 shrink-0" />
              <span>Waktu data terakhir: {formatDateTime(timestamp)}</span>
            </p>
            {error?.reason && <p className="mt-1 text-xs text-slate-500">{error.reason}</p>}
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="group inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-sky-200/80 bg-gradient-to-b from-white to-sky-50/80 px-4 py-2 text-xs font-extrabold text-sky-800 shadow-xs transition-all duration-200 hover:border-sky-300 hover:shadow-md active:scale-95"
          >
            <RefreshCw className="h-3.5 w-3.5 text-sky-600 transition-transform duration-500 group-hover:rotate-180" />
            <span>Coba Muat Ulang</span>
          </button>
        )}
      </div>
    </div>
  )
}

export function ErrorBox({ error, onRetry }) {
  return <DataUnavailable error={error} onRetry={onRetry} />
}

export function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="glass-card flex flex-col items-center justify-center rounded-3xl border-dashed px-6 py-10 text-center">
      {Icon && (
        <div className="mb-3 rounded-2xl bg-white/80 p-3 text-slate-500 shadow-xs">
          <Icon className="h-7 w-7" />
        </div>
      )}
      <p className="text-base font-extrabold text-slate-900">{title}</p>
      {description && <p className="mt-1 max-w-md text-sm text-slate-600">{description}</p>}
    </div>
  )
}

export function Pagination({ meta, page, onPageChange }) {
  if (!meta || meta.last_page <= 1) return null
  return (
    <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm">
      <span className="font-semibold text-slate-700 tabular-nums">
        Halaman <b>{meta.current_page}</b> dari <b>{meta.last_page}</b> ({meta.total} data)
      </span>
      <div className="flex items-center gap-2">
        <button
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="glass-pill inline-flex min-h-[42px] items-center gap-1 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-800 hover:bg-white disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Sebelumnya</span>
        </button>
        <button
          disabled={page >= meta.last_page}
          onClick={() => onPageChange(page + 1)}
          className="glass-pill inline-flex min-h-[42px] items-center gap-1 rounded-xl px-3.5 py-2 text-sm font-bold text-slate-800 hover:bg-white disabled:opacity-40"
        >
          <span>Berikutnya</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

export function Modal({ open, onClose, title, subtitle, children, maxWidth = 'max-w-3xl' }) {
  useOverlayEffects(open, onClose)

  if (!open || typeof document === 'undefined') return null
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className={`animate-modal-pop relative flex max-h-[90dvh] w-full sm:max-h-[88dvh] ${maxWidth} flex-col overflow-hidden rounded-t-3xl border border-white/80 bg-white/95 shadow-2xl backdrop-blur-2xl sm:rounded-3xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200/70 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h3 className="text-lg font-extrabold text-slate-900">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-600">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="glass-pill inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-white"
          >
            <X className="h-4 w-4" />
            <span>Tutup</span>
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
