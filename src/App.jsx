import { useState } from 'react'
import { HashRouter, Routes, Route } from 'react-router-dom'
import { getPushStatus } from './api/client'
import { useAsync } from './hooks/useAsync'
import { SigapProvider } from './context/SigapContext'
import ErrorBoundary from './components/ErrorBoundary'
import Layout from './components/Layout'
import NotificationDrawer from './components/NotificationDrawer'
import Beranda from './pages/Beranda'
import Peta from './pages/Peta'
import GunungApi from './pages/GunungApi'
import DetailGunung from './pages/DetailGunung'
import GempaTsunami from './pages/GempaTsunami'
import GerakanTanah from './pages/GerakanTanah'
import Belajar from './pages/Belajar'
import Riwayat from './pages/Riwayat'

export default function App() {
  const [notifOpen, setNotifOpen] = useState(false)
  const pushStatus = useAsync(getPushStatus, [])

  return (
    <SigapProvider>
      <HashRouter>
        <Layout
          unreadCount={pushStatus.data?.history?.length || 0}
          onOpenNotifications={() => setNotifOpen(true)}
        >
          <ErrorBoundary>
            <Routes>
              <Route path="/" element={<Beranda />} />
              <Route path="/peta" element={<Peta />} />
              <Route path="/gunung" element={<GunungApi />} />
              <Route path="/gunung/:code" element={<DetailGunung />} />
              <Route path="/gempa" element={<GempaTsunami />} />
              <Route path="/gerakan-tanah" element={<GerakanTanah />} />
              <Route path="/belajar" element={<Belajar />} />
              <Route path="/riwayat" element={<Riwayat />} />
            </Routes>
          </ErrorBoundary>
        </Layout>

        <NotificationDrawer
          open={notifOpen}
          onClose={() => setNotifOpen(false)}
          pushData={pushStatus.data}
          onRefresh={pushStatus.reload}
        />
      </HashRouter>
    </SigapProvider>
  )
}
