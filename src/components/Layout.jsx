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
    `inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-bold transition-all ${
      isActive
        ? 'bg-gradient-to-r from-sky-600 to-blue-700 text-white shadow-md shadow-sky-600/20'
        : 'text-slate-700 hover:bg-white/75 hover:text-slate-900'
    }`

  const bottomLinkClass = ({ isActive }) =>
    `flex flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-bold transition-all ${
      isActive
        ? 'bg-sky-600/15 text-sky-800 shadow-xs ring-1 ring-sky-500/30'
        : 'text-slate-600 hover:text-slate-900'
    }`

  return (
    <div className="flex min-h-screen flex-col text-slate-900">
      {/* Liquid Glass Top Navigation */}
      <header className="glass-surface sticky top-0 z-40 border-x-0 border-t-0">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <NavLink to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-600 to-indigo-700 text-white shadow-md shadow-sky-600/25">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-extrabold leading-none tracking-tight text-slate-900">SIGAP</p>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-600">Info Kebencanaan Geologi</p>
            </div>
          </NavLink>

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

          <div className="flex items-center gap-2">
            <NavLink
              to="/riwayat"
              className={({ isActive }) =>
                `inline-flex min-h-[42px] items-center gap-2 rounded-2xl px-3 py-2 text-sm font-bold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-sky-600 to-blue-700 text-white shadow-md shadow-sky-600/20'
                    : 'glass-pill text-slate-800 hover:bg-white'
                }`
              }
            >
              <History className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Riwayat</span>
            </NavLink>

            <button
              onClick={onOpenNotifications}
              className="glass-pill relative inline-flex min-h-[42px] items-center gap-2 rounded-2xl px-3 py-2 text-sm font-bold text-slate-800 hover:bg-white"
            >
              <Bell className="h-4 w-4 text-sky-700" />
              <span className="hidden sm:inline">Notifikasi</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="glass-pill inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl px-3 py-2 text-sm font-bold text-slate-800 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              <span>Menu</span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="grid grid-cols-2 gap-2 border-t border-white/60 bg-white/75 p-3 backdrop-blur-xl lg:hidden">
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

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-28 sm:px-6 lg:pb-10">
        {children}
      </main>

      <footer className="glass-surface border-x-0 border-b-0 px-4 py-5 pb-28 text-center text-sm text-slate-600 lg:pb-6">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/70 bg-amber-100/80 px-3.5 py-1.5 text-xs font-bold text-amber-950 backdrop-blur-md">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>Aplikasi ini bukan kanal peringatan resmi pemerintah.</span>
          </div>
          <p className="text-xs text-slate-600">
            Sumber data: PVMBG (MAGMA Indonesia) dan BMKG (data.bmkg.go.id). Selalu ikuti arahan petugas, BPBD, dan kanal resmi dalam keadaan darurat.
          </p>
        </div>
      </footer>

      {/* Floating Liquid Glass Bottom Nav for Mobile */}
      <nav className="fixed bottom-2 left-2 right-2 z-40 grid grid-cols-6 rounded-3xl border border-white/80 bg-white/80 px-1.5 py-1.5 shadow-xl shadow-slate-900/10 backdrop-blur-2xl lg:hidden">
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
