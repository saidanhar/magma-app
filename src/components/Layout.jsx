import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  Bell,
  BookOpen,
  History,
  Home,
  MapPin,
  Menu,
  Mountain,
  MountainSnow,
  Shield,
  X,
} from 'lucide-react'

const MENU_ITEMS = [
  { to: '/', label: 'Beranda', icon: Home, end: true },
  { to: '/peta', label: 'Peta', icon: MapPin },
  { to: '/gunung', label: 'Gunung Api', icon: Mountain },
  { to: '/gempa', label: 'Gempa & Tsunami', icon: Activity },
  { to: '/gerakan-tanah', label: 'Gerakan Tanah', icon: MountainSnow },
  { to: '/belajar', label: 'Belajar', icon: BookOpen },
]

export default function Layout({ children, unreadCount = 0, onOpenNotifications }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const topLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-bold transition ${
      isActive ? 'bg-sky-700 text-white shadow-xs' : 'text-slate-700 hover:bg-slate-100'
    }`

  const bottomLinkClass = ({ isActive }) =>
    `flex flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-1.5 text-[11px] font-bold transition ${
      isActive ? 'text-sky-700 bg-sky-50' : 'text-slate-600 hover:text-slate-900'
    }`

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Bar inspired by disaster data portal layout (without BNPB identity) */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <NavLink to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-700 text-white shadow-xs">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-extrabold leading-none tracking-tight text-slate-900">SIGAP</p>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-500">Info Kebencanaan Geologi</p>
            </div>
          </NavLink>

          {/* Desktop Top Navigation */}
          <nav className="hidden items-center gap-1 lg:flex">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <NavLink key={item.to} to={item.to} end={item.end} className={topLinkClass}>
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>

          {/* Right actions: History + Notification bell + Mobile menu button */}
          <div className="flex items-center gap-2">
            <NavLink
              to="/riwayat"
              className={({ isActive }) =>
                `inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition ${
                  isActive
                    ? 'border-sky-700 bg-sky-700 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                }`
              }
            >
              <History className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Riwayat</span>
            </NavLink>

            <button
              onClick={onOpenNotifications}
              className="relative inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-800 hover:bg-slate-100"
            >
              <Bell className="h-4 w-4 text-sky-700" />
              <span className="hidden sm:inline">Notifikasi</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[11px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              <span>Menu</span>
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Dropdown Menu */}
        {mobileMenuOpen && (
          <nav className="grid grid-cols-2 gap-2 border-t border-slate-200 bg-white p-3 lg:hidden">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={topLinkClass}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
            <NavLink to="/riwayat" onClick={() => setMobileMenuOpen(false)} className={topLinkClass}>
              <History className="h-4 w-4 shrink-0" />
              <span>Riwayat</span>
            </NavLink>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 pb-24 sm:px-6 lg:pb-10">
        {children}
      </main>

      {/* Disclaimer Footer */}
      <footer className="border-t border-slate-200 bg-white px-4 py-5 pb-24 text-center text-sm text-slate-600 lg:pb-6">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>Aplikasi ini bukan kanal peringatan resmi pemerintah.</span>
          </div>
          <p className="text-xs text-slate-500">
            Sumber data: PVMBG (MAGMA Indonesia) dan BMKG (data.bmkg.go.id). Selalu ikuti arahan petugas, BPBD, dan kanal resmi dalam keadaan darurat.
          </p>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (Always icon + text) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-6 border-t border-slate-200 bg-white/95 px-1 py-1.5 backdrop-blur-md lg:hidden">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon
          const shortLabel =
            item.label === 'Gempa & Tsunami'
              ? 'Gempa'
              : item.label === 'Gerakan Tanah'
                ? 'Longsor'
                : item.label === 'Gunung Api'
                  ? 'Gunung'
                  : item.label
          return (
            <NavLink key={item.to} to={item.to} end={item.end} className={bottomLinkClass}>
              <Icon className="h-5 w-5 shrink-0" />
              <span className="truncate">{shortLabel}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
