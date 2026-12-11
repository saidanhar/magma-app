import { HashRouter, Routes, Route, NavLink } from 'react-router-dom'
import { USE_DUMMY } from './api/client'
import Beranda from './pages/Beranda'
import DaftarGunung from './pages/DaftarGunung'
import DetailGunung from './pages/DetailGunung'
import Peta from './pages/Peta'

const navClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium ${
    isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
  }`

export default function App() {
  return (
    <HashRouter>
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <header className="border-b bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
            <span className="text-lg font-bold">🌋 Pantau Geohazard</span>
            <nav className="flex gap-1">
              <NavLink to="/" end className={navClass}>Beranda</NavLink>
              <NavLink to="/gunung" className={navClass}>Gunung Api</NavLink>
              <NavLink to="/peta" className={navClass}>Peta</NavLink>
            </nav>
          </div>
        </header>

        {USE_DUMMY && (
          <div className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
            Mode data contoh: sebagian data bukan data asli.
          </div>
        )}

        <main className="mx-auto max-w-6xl px-4 py-6">
          <Routes>
            <Route path="/" element={<Beranda />} />
            <Route path="/gunung" element={<DaftarGunung />} />
            <Route path="/gunung/:code" element={<DetailGunung />} />
            <Route path="/peta" element={<Peta />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  )
}