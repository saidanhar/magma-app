import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  History,
  Home,
  Lock,
  MapPin,
  Menu,
  Mountain,
  MountainSnow,
  X,
} from 'lucide-react'
import { SigapEmblem, SigapWordmark } from './SigapBrandLogo'

const MENU_ITEMS = [
  { to: '/', label: 'Beranda', short: 'Beranda', icon: Home, end: true },
  { to: '/peta', label: 'Peta', short: 'Peta', icon: MapPin },
  { to: '/gunung', label: 'Gunung Api', short: 'Gunung', icon: Mountain },
  { to: '/gempa', label: 'Gempa & Tsunami', short: 'Gempa', icon: Activity },
  { to: '/gerakan-tanah', label: 'Gerakan Tanah', short: 'Longsor', icon: MountainSnow },
  { to: '/belajar', label: 'Belajar', short: 'Belajar', icon: BookOpen },
]

function getActiveMenuIndex(pathname) {
  return MENU_ITEMS.findIndex((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to),
  )
}

function shouldIgnoreSwipe(target) {
  if (!target || typeof target.closest !== 'function') return false
  if (target.closest('.leaflet-container, [data-no-swipe], input, textarea, select')) {
    return true
  }
  let el = target
  for (let i = 0; i < 6 && el; i += 1) {
    if (el.scrollWidth > el.clientWidth + 6) {
      const style = window.getComputedStyle(el)
      if (style.overflowX === 'auto' || style.overflowX === 'scroll') {
        return true
      }
    }
    el = el.parentElement
  }
  return false
}

export default function Layout({ children, unreadCount = 0, onOpenNotifications }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [slideDir, setSlideDir] = useState('fade')
  const [scrubPos, setScrubPos] = useState(null)
  const [swipeDeltaX, setSwipeDeltaX] = useState(0)
  const [snappingBack, setSnappingBack] = useState(false)

  const location = useLocation()
  const navigate = useNavigate()

  const navTrackRef = useRef(null)
  const navTouchRef = useRef({ active: false, startX: 0, moved: false })
  const pageTouchRef = useRef({ active: false, startX: 0, startY: 0, locked: null })
  const snapTimerRef = useRef(null)

  useEffect(() => {
    return () => clearTimeout(snapTimerRef.current)
  }, [])

  const activeIndex = getActiveMenuIndex(location.pathname)

  const goToMenuIndex = (targetIdx, forcedDir = null) => {
    const clamped = Math.max(0, Math.min(MENU_ITEMS.length - 1, targetIdx))
    const target = MENU_ITEMS[clamped]
    if (!target) return
    if (clamped === activeIndex && location.pathname === target.to) return
    const dir =
      forcedDir ||
      (activeIndex >= 0
        ? clamped > activeIndex
          ? 'right'
          : clamped < activeIndex
            ? 'left'
            : 'fade'
        : 'fade')
    clearTimeout(snapTimerRef.current)
    setSnappingBack(false)
    setSwipeDeltaX(0)
    setSlideDir(dir)
    navigate(target.to)
  }

  // Bottom capsule touch scrub handlers (geser langsung di bar bawah)
  const computeScrubPos = (clientX) => {
    const el = navTrackRef.current
    if (!el) return null
    const rect = el.getBoundingClientRect()
    if (!rect.width) return null
    const raw = ((clientX - rect.left) / rect.width) * MENU_ITEMS.length - 0.5
    return Math.max(0, Math.min(MENU_ITEMS.length - 1, raw))
  }

  const handleNavTouchStart = (e) => {
    const t = e.touches?.[0]
    if (!t) return
    navTouchRef.current = { active: true, startX: t.clientX, moved: false }
  }

  const handleNavTouchMove = (e) => {
    if (!navTouchRef.current.active) return
    const t = e.touches?.[0]
    if (!t) return
    const dx = Math.abs(t.clientX - navTouchRef.current.startX)
    if (dx > 8 || navTouchRef.current.moved) {
      navTouchRef.current.moved = true
      const pos = computeScrubPos(t.clientX)
      if (pos !== null) setScrubPos(pos)
    }
  }

  const handleNavTouchEnd = () => {
    const { moved } = navTouchRef.current
    navTouchRef.current.active = false
    if (moved && scrubPos !== null) {
      const targetIdx = Math.round(scrubPos)
      setScrubPos(null)
      goToMenuIndex(targetIdx)
    } else {
      setScrubPos(null)
    }
  }

  // Full-page horizontal swipe handlers (geser kiri/kanan antar halaman di HP)
  const handleMainTouchStart = (e) => {
    if (activeIndex < 0 || e.touches?.length !== 1) return
    if (shouldIgnoreSwipe(e.target)) return
    clearTimeout(snapTimerRef.current)
    setSnappingBack(false)
    const t = e.touches[0]
    pageTouchRef.current = { active: true, startX: t.clientX, startY: t.clientY, locked: null }
  }

  const handleMainTouchMove = (e) => {
    const state = pageTouchRef.current
    if (!state.active || e.touches?.length !== 1) return
    const t = e.touches[0]
    const dx = t.clientX - state.startX
    const dy = t.clientY - state.startY

    if (!state.locked) {
      if (Math.abs(dy) > 14 && Math.abs(dy) >= Math.abs(dx)) {
        state.active = false
        return
      }
      if (Math.abs(dx) > 18 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        state.locked = 'x'
      } else {
        return
      }
    }

    // Resist edge swipes when already at first or last tab
    const atLeftEdge = activeIndex <= 0 && dx > 0
    const atRightEdge = activeIndex >= MENU_ITEMS.length - 1 && dx < 0
    const factor = atLeftEdge || atRightEdge ? 0.14 : 0.42
    const clamped = Math.max(-72, Math.min(72, dx * factor))
    setSwipeDeltaX(clamped)
  }

  const handleMainTouchEnd = () => {
    const state = pageTouchRef.current
    pageTouchRef.current.active = false
    if (state.locked === 'x' && Math.abs(swipeDeltaX) >= 34 && activeIndex >= 0) {
      const step = swipeDeltaX < 0 ? 1 : -1
      const targetIdx = activeIndex + step
      if (targetIdx >= 0 && targetIdx < MENU_ITEMS.length) {
        clearTimeout(snapTimerRef.current)
        setSnappingBack(false)
        setSwipeDeltaX(0)
        goToMenuIndex(targetIdx, step > 0 ? 'right' : 'left')
        return
      }
    }
    if (swipeDeltaX !== 0) {
      setSnappingBack(true)
      setSwipeDeltaX(0)
      clearTimeout(snapTimerRef.current)
      snapTimerRef.current = setTimeout(() => setSnappingBack(false), 260)
    } else {
      setSwipeDeltaX(0)
    }
  }

  const topLinkClass = ({ isActive }) =>
    `group inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-bold transition-all duration-200 active:scale-95 ${
      isActive
        ? 'bg-gradient-to-r from-slate-900 via-sky-900 to-sky-800 text-white shadow-md shadow-sky-900/20 ring-1 ring-inset ring-white/15'
        : 'text-slate-700 hover:bg-white/80 hover:text-slate-950'
    }`

  const pageAnimClass =
    slideDir === 'right'
      ? 'animate-slide-right'
      : slideDir === 'left'
        ? 'animate-slide-left'
        : 'animate-page-enter'

  // Live pill position blends activeIndex with finger scrub or page swipe
  let pillPos = activeIndex
  if (scrubPos !== null) {
    pillPos = scrubPos
  } else if (activeIndex >= 0 && swipeDeltaX !== 0) {
    const shift = Math.max(-0.65, Math.min(0.65, -swipeDeltaX / 110))
    pillPos = Math.max(0, Math.min(MENU_ITEMS.length - 1, activeIndex + shift))
  }

  const highlightedIndex = scrubPos !== null ? Math.round(scrubPos) : activeIndex
  const swipePreviewTarget =
    Math.abs(swipeDeltaX) > 16 && activeIndex >= 0
      ? MENU_ITEMS[activeIndex + (swipeDeltaX < 0 ? 1 : -1)] || null
      : null

  const mainSwipeStyle =
    swipeDeltaX !== 0
      ? {
          transform: `translate3d(${swipeDeltaX}px, 0, 0)`,
          transition: 'none',
        }
      : snappingBack
        ? {
            transform: 'translate3d(0, 0, 0)',
            transition: 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
          }
        : undefined

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip text-slate-900">
      {/* Liquid Glass Top Navigation */}
      <header className="glass-surface sticky top-0 z-40 border-x-0 border-t-0">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <NavLink
            to="/"
            onClick={() => setSlideDir('left')}
            className="group flex shrink-0 items-center gap-2.5"
          >
            <SigapEmblem
              compact
              animated={false}
              variant="light"
              className="h-10 w-10 shrink-0 drop-shadow-[0_4px_10px_rgba(15,23,42,0.18)] transition-transform duration-200 group-hover:scale-105 group-active:scale-95"
            />
            <div className="shrink-0">
              <SigapWordmark variant="light" className="h-[18px] w-auto" />
              <p className="mt-0.5 whitespace-nowrap text-[11px] font-semibold text-slate-600">
                Info Kebencanaan Geologi
              </p>
            </div>
          </NavLink>

          <nav className="hidden items-center gap-1 lg:flex">
            {MENU_ITEMS.map((item, idx) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => {
                    if (activeIndex >= 0 && idx !== activeIndex) {
                      setSlideDir(idx > activeIndex ? 'right' : 'left')
                    } else {
                      setSlideDir('fade')
                    }
                  }}
                  className={topLinkClass}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            <NavLink
              to="/riwayat"
              onClick={() => setSlideDir('fade')}
              className={({ isActive }) =>
                `group inline-flex min-h-[40px] items-center gap-2 rounded-full px-3.5 py-2 text-xs font-extrabold transition-all duration-200 active:scale-95 ${
                  isActive
                    ? 'bg-gradient-to-r from-slate-900 via-sky-900 to-sky-800 text-white shadow-md shadow-sky-900/20 ring-1 ring-inset ring-white/15'
                    : 'border border-sky-200/80 bg-gradient-to-b from-white to-sky-50/80 text-slate-800 shadow-xs hover:border-sky-300 hover:shadow-md'
                }`
              }
            >
              <History className="h-3.5 w-3.5 shrink-0 transition-transform duration-300 group-hover:-rotate-12" />
              <span className="hidden sm:inline">Riwayat</span>
            </NavLink>

            <button
              type="button"
              onClick={onOpenNotifications}
              className="group relative inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-sky-200/80 bg-gradient-to-b from-white to-sky-50/80 px-3.5 py-2 text-xs font-extrabold text-sky-900 shadow-xs transition-all duration-200 hover:border-sky-300 hover:shadow-md active:scale-95"
            >
              <Bell className="h-3.5 w-3.5 text-sky-700 transition-transform duration-200 group-hover:rotate-12" />
              <span className="hidden sm:inline">Notifikasi</span>
              {unreadCount > 0 && (
                <span className="relative flex items-center justify-center rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="group inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-sky-200/80 bg-gradient-to-b from-white to-sky-50/80 px-3.5 py-2 text-xs font-extrabold text-sky-900 shadow-xs transition-all duration-200 hover:border-sky-300 hover:shadow-md active:scale-95 lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4 transition-transform duration-200 group-hover:rotate-90" />
              ) : (
                <Menu className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
              )}
              <span>Menu</span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="animate-tab-reveal grid grid-cols-2 gap-2 border-t border-white/60 bg-white/85 p-3 backdrop-blur-xl lg:hidden">
            {MENU_ITEMS.map((item, idx) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => {
                    setMobileMenuOpen(false)
                    if (activeIndex >= 0 && idx !== activeIndex) {
                      setSlideDir(idx > activeIndex ? 'right' : 'left')
                    }
                  }}
                  className={topLinkClass}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
            <NavLink
              to="/riwayat"
              onClick={() => {
                setMobileMenuOpen(false)
                setSlideDir('fade')
              }}
              className={topLinkClass}
            >
              <History className="h-4 w-4 shrink-0" />
              <span>Riwayat</span>
            </NavLink>
            <NavLink
              to="/login"
              onClick={() => {
                setMobileMenuOpen(false)
                setSlideDir('fade')
              }}
              className={topLinkClass}
            >
              <Lock className="h-4 w-4 shrink-0" />
              <span>Auth &amp; API Server</span>
            </NavLink>
          </nav>
        )}
      </header>

      {/* Edge Swipe Preview Hint on Mobile */}
      {swipePreviewTarget && (
        <div
          className={`pointer-events-none fixed top-1/2 z-40 -translate-y-1/2 lg:hidden ${
            swipeDeltaX < 0 ? 'right-3' : 'left-3'
          }`}
        >
          <div className="flex items-center gap-2 rounded-full border border-white/25 bg-slate-900/90 px-3.5 py-2 text-xs font-extrabold text-white shadow-xl backdrop-blur-xl">
            {swipeDeltaX > 0 && <ArrowLeft className="h-3.5 w-3.5 text-sky-400" />}
            <span>{swipePreviewTarget.label}</span>
            {swipeDeltaX < 0 && <ArrowRight className="h-3.5 w-3.5 text-sky-400" />}
          </div>
        </div>
      )}

      <main
        key={location.pathname}
        onTouchStart={handleMainTouchStart}
        onTouchMove={handleMainTouchMove}
        onTouchEnd={handleMainTouchEnd}
        onTouchCancel={handleMainTouchEnd}
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget && e.propertyName === 'transform' && swipeDeltaX === 0) {
            clearTimeout(snapTimerRef.current)
            setSnappingBack(false)
          }
        }}
        style={mainSwipeStyle}
        className={`${pageAnimClass} page-stagger mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-28 sm:px-6 lg:pb-10`}
      >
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
          <NavLink
            to="/login"
            onClick={() => setSlideDir('fade')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-800 hover:underline"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Status Autentikasi Stakeholder &amp; Pemetaan 44 Endpoint API</span>
          </NavLink>
        </div>
      </footer>

      {/* Floating Dark Glassmorphism Capsule Bottom Nav with Gliding Spring Pill & Finger Scrub */}
      <nav
        aria-label="Navigasi Utama Mobile"
        className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md select-none rounded-3xl border border-white/15 bg-slate-900/90 p-1.5 shadow-[0_12px_32px_rgba(15,23,42,0.35)] backdrop-blur-xl lg:hidden"
      >
        {/* Floating Label Bubble while sliding/scrubbing across the capsule */}
        {scrubPos !== null && MENU_ITEMS[highlightedIndex] && (
          <div
            style={{
              left: `${((scrubPos + 0.5) / MENU_ITEMS.length) * 100}%`,
            }}
            className="pointer-events-none absolute -top-10 -translate-x-1/2 rounded-full border border-white/20 bg-slate-900/95 px-3 py-1 text-[11px] font-extrabold whitespace-nowrap text-white shadow-lg backdrop-blur-xl transition-all duration-75"
          >
            {MENU_ITEMS[highlightedIndex].label}
          </div>
        )}

        <div
          ref={navTrackRef}
          onTouchStart={handleNavTouchStart}
          onTouchMove={handleNavTouchMove}
          onTouchEnd={handleNavTouchEnd}
          onTouchCancel={handleNavTouchEnd}
          className="relative grid grid-cols-6 touch-pan-y"
        >
          {/* Gliding Spring Active Glow Pill */}
          {(activeIndex >= 0 || scrubPos !== null) && (
            <div
              aria-hidden="true"
              style={{
                width: 'calc(100% / 6)',
                transform: `translate3d(${Math.max(0, pillPos) * 100}%, 0, 0) scale(${
                  scrubPos !== null ? 1.06 : 1
                })`,
              }}
              className={`pointer-events-none absolute inset-y-0 left-0 rounded-2xl bg-gradient-to-b from-sky-400 via-sky-500 to-blue-600 shadow-[0_4px_16px_rgba(14,165,233,0.5)] ring-1 ring-inset ring-white/25 ${
                scrubPos !== null || swipeDeltaX !== 0
                  ? 'transition-transform duration-75 ease-out'
                  : 'transition-transform duration-350 ease-[cubic-bezier(0.34,1.35,0.64,1)]'
              }`}
            />
          )}

          {MENU_ITEMS.map((item, idx) => {
            const Icon = item.icon
            const isHighlighted = idx === highlightedIndex
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={(e) => {
                  e.preventDefault()
                  goToMenuIndex(idx)
                }}
                className={`group relative z-10 flex flex-col items-center justify-center rounded-2xl py-2 text-[10px] font-bold transition-all duration-200 active:scale-90 ${
                  isHighlighted
                    ? 'text-white'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                }`}
              >
                <Icon
                  className={`mb-0.5 h-4 w-4 shrink-0 transition-transform duration-300 ${
                    isHighlighted
                      ? '-translate-y-0.5 scale-110 text-white'
                      : 'group-hover:-translate-y-0.5'
                  }`}
                />
                <span className="max-w-full truncate px-0.5">{item.short}</span>
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
