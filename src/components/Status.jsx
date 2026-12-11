import { AlertCircle, ChevronLeft, ChevronRight, Clock, RefreshCw, X } from 'lucide-react'
import { formatDateTime } from '../lib/levels'

export function Loading({ text = 'Memuat data resmi...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-slate-600">
      <div className="h-9 w-9 animate-spin rounded-full border-3 border-slate-200 border-t-sky-700" />
      <p className="text-base font-medium">{text}</p>
    </div>
  )
}

export function DataUnavailable({ error, lastUpdatedAt, title = 'Data tidak tersedia', onRetry }) {
  const timestamp = error?.lastUpdatedAt || lastUpdatedAt || null
  return (
    <div className="rounded-2xl border border-slate-300 bg-slate-100 p-5 text-slate-800">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-slate-600" />
          <div>
            <p className="text-base font-bold text-slate-900">{title}</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
              <Clock className="h-4 w-4 shrink-0" />
              <span>Waktu data terakhir: {formatDateTime(timestamp)}</span>
            </p>
            {error?.reason && <p className="mt-1 text-xs text-slate-500">{error.reason}</p>}
          </div>
        </div>
        {onRetry && (
          <button
            onClick={onRetry}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" />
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
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
      {Icon && (
        <div className="mb-3 rounded-full bg-slate-100 p-3 text-slate-500">
          <Icon className="h-7 w-7" />
        </div>
      )}
      <p className="text-base font-bold text-slate-900">{title}</p>
      {description && <p className="mt-1 max-w-md text-sm text-slate-600">{description}</p>}
    </div>
  )
}

export function Pagination({ meta, page, onPageChange }) {
  if (!meta || meta.last_page <= 1) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
      <span className="font-medium text-slate-700 tabular-nums">
        Halaman <b>{meta.current_page}</b> dari <b>{meta.last_page}</b> ({meta.total} data)
      </span>
      <div className="flex items-center gap-2">
        <button
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Sebelumnya</span>
        </button>
        <button
          disabled={page >= meta.last_page}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40"
        >
          <span>Berikutnya</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

export function Modal({ open, onClose, title, subtitle, children, maxWidth = 'max-w-3xl' }) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className={`relative flex max-h-[92vh] w-full ${maxWidth} flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-600">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
            <span>Tutup</span>
          </button>
        </div>
        <div className="overflow-y-auto p-5 sm:p-6">{children}</div>
      </div>
    </div>
  )
}
