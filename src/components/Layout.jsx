import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Activity,
  AlertOctagon,
  Camera,
  FileText,
  Flame,
  LayoutDashboard,
  MapPin,
  Menu,
  Mountain,
  Newspaper,
  Radio,
  Server,
  Settings,
  X,
} from 'lucide-react'
import { getSystemStatus } from '../api/client'
import { useAsync } from '../hooks/useAsync'

const NAV_ITEMS = [
  { to: '/', label: 'Command Center', icon: LayoutDashboard, end: true },
  { to: '/gunung', label: 'Gunung Api', icon: Mountain },
  { to: '/peta', label: 'Peta & Cek Lokasi', icon: MapPin },
  { to: '/monitoring', label: 'CCTV & Seismik', icon: Camera },
  { to: '/laporan', label: 'VAR, VEN & VONA', icon: FileText },
  { to: '/bencana', label: 'Gempa & Longsor', icon: Activity },
  { to: '/press-release', label: 'Laporan Khusus', icon: Newspaper },
  { to: '/peringatan', label: 'Peringatan CAP XML', icon: Radio },
  { to: '/pengaturan', label: 'API & Pengaturan', icon: Settings },
]

export default function Layout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const sys = useAsync(getSystemStatus, [])

  const mode = sys.data?.mode || 'hybrid'
  const hasToken = sys.data?.auth?.hasToken

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-orange-600 text-white shadow-sm'
        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
    }`

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-slate-950 text-slate-100">
      <div>
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-rose-600 text-white shadow">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-white">MAGMA Indonesia</p>
              <p className="text-[11px] text-slate-400">PVMBG Open API v2</p>
            </div>
          </div>
          <button
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={linkClass}
                onClick={() => setMobileOpen(false)}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>
      </div>

      <div className="border-t border-slate-800 p-4 text-xs">
        <div className="rounded-xl bg-slate-900 p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-semibold text-slate-300">
              <Server className="h-3.5 w-3.5 text-orange-400" /> Backend Mode
            </span>
            <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[11px] uppercase text-orange-300">
              {mode}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-slate-400">
            <span>Token PVMBG</span>
            <span className={`inline-flex items-center gap-1 font-medium ${hasToken ? 'text-emerald-400' : 'text-amber-400'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${hasToken ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              {hasToken ? 'Aktif' : 'Demo / Fallback'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-slate-800 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-68 shrink-0 shadow-2xl">{sidebarContent}</div>
          <div className="flex-1 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                aria-label="Menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <AlertOctagon className="h-4 w-4 text-orange-600" />
                <span>Multi-Hazard Early Warning &amp; Geohazard Operations</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {sys.error ? (
                <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
                  Backend Offline
                </span>
              ) : (
                <NavLink
                  to="/pengaturan"
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  API: <span className="font-mono uppercase">{mode}</span>
                </NavLink>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  )
}
