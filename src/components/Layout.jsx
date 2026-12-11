import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  AlertTriangle,
  Bell,
  BookOpen,
  History,
  Home,
  MapPin,
  Menu,
  Mountain,
  Shield,
  Sparkles,
  VolumeX,
  X,
} from 'lucide-react'
import { useSigap } from '../context/useSigap'
import DemoJuriPanel from './DemoJuriPanel'

const MENU_ITEMS = [
  { to: '/', label: 'Beranda', icon: Home, end: true },
  { to: '/peta', label: 'Peta', icon: MapPin },
  { to: '/gunung', label: 'Gunung Api', icon: Mountain },
  { to: '/belajar', label: 'Belajar', icon: BookOpen },
]

export default function Layout({ children, unreadCount = 0, onOpenNotifications }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const {
    demoMode,
    activeScenario,
    setDemoPanelOpen,
    selectDemoScenario,
    familyAlerts,
    isSpeaking,
    sirenActive,
    stopAllAudio,
  } = useSigap()

  const totalAlerts = unreadCount + familyAlerts.length

  const topLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-bold transition ${
      isActive ? 'bg-sky-700 text-white shadow-xs' : 'text-slate-700 hover:bg-slate-100'
    }`

  const bottomLinkClass = ({ isActive }) =>
    `flex flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-1.5 text-[11px] font-bold transition ${
      isActive ? 'text-sky-700 bg-sky-50' : 'text-slate-600 hover:text-slate-900'
    }`

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        {demoMode !== 'live' && (
          <div className={`px-4 py-1.5 text-center text-xs font-extrabold ${activeScenario.badgeClass}`}>
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-3">
              <span>MODE DEMO JURI AKTIF: {activeScenario.label}</span>
              <button
                onClick={() => setDemoPanelOpen(true)}
                className="rounded-lg bg-black/20 px-2.5 py-0.5 underline hover:bg-black/30"
              >
                Ganti Skenario
              </button>
              <button
                onClick={() => selectDemoScenario('live')}
                className="rounded-lg bg-white/20 px-2.5 py-0.5 hover:bg-white/30"
              >
                Kembali ke Live
              </button>
              {(isSpeaking || sirenActive) && (
                <button
                  onClick={stopAllAudio}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-0.5 text-slate-900"
                >
                  <VolumeX className="h-3.5 w-3.5" />
                  <span>Stop Audio</span>
                </button>
              )}
            </div>
          </div>
        )}

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <NavLink to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-700 text-white shadow-xs">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-extrabold leading-none tracking-tight text-slate-900">SIGAP</p>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-500">Penerjemah Data Gunung Api</p>
            </div>
          </NavLink>

          {/* Focused Volcano Mitigation Desktop Navigation */}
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

          {/* Right actions: Riwayat Lapor Aman + Notifikasi + Mobile menu */}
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
              <span className="hidden sm:inline">Riwayat Lapor</span>
            </NavLink>

            <button
              onClick={onOpenNotifications}
              className="relative inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-800 hover:bg-slate-100"
            >
              <Bell className={`h-4 w-4 ${familyAlerts.length > 0 ? 'text-rose-600 animate-bounce' : 'text-sky-700'}`} />
              <span className="hidden sm:inline">Notifikasi</span>
              {totalAlerts > 0 && (
                <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[11px] font-bold text-white">
                  {totalAlerts}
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
              <span>Riwayat Lapor Aman</span>
            </NavLink>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 pb-24 sm:px-6 lg:pb-10">
        {children}
      </main>

      {/* Disclaimer Footer + Info Geologi Lainnya + Jury Scenario Simulator Trigger */}
      <footer className="border-t border-slate-200 bg-white px-4 py-5 pb-24 text-center text-sm text-slate-600 lg:pb-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex flex-col items-center gap-2 sm:items-start sm:text-left">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>Aplikasi ini bukan kanal peringatan resmi pemerintah.</span>
            </div>
            <p className="text-xs text-slate-500">
              Sumber data: PVMBG (MAGMA Indonesia), BMKG, &amp; Open-Meteo Wind. Selalu ikuti arahan petugas, BPBD, dan Basarnas (115) dalam keadaan darurat.
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-bold text-slate-600">Info Geologi Lainnya:</span>
              <NavLink to="/gempa" className="font-semibold text-sky-700 underline hover:text-sky-900">
                Gempa &amp; Tsunami
              </NavLink>
              <span>·</span>
              <NavLink to="/gerakan-tanah" className="font-semibold text-sky-700 underline hover:text-sky-900">
                Gerakan Tanah (Longsor)
              </NavLink>
            </div>
          </div>

          <button
            onClick={() => setDemoPanelOpen(true)}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl border border-slate-300 bg-slate-900 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-slate-800"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>Simulasi Skenario</span>
          </button>
        </div>
      </footer>

      <DemoJuriPanel />

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-1 py-1.5 backdrop-blur-md lg:hidden">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon
          const shortLabel = item.label === 'Gunung Api' ? 'Gunung' : item.label
          return (
            <NavLink key={item.to} to={item.to} end={item.end} className={bottomLinkClass}>
              <Icon className="h-5 w-5 shrink-0" />
              <span className="truncate">{shortLabel}</span>
            </NavLink>
          )
        })}
        <NavLink to="/riwayat" className={bottomLinkClass}>
          <History className="h-5 w-5 shrink-0" />
          <span className="truncate">Riwayat</span>
        </NavLink>
      </nav>
    </div>
  )
}
