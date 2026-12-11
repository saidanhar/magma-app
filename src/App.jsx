import { HashRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Beranda from './pages/Beranda'
import DaftarGunung from './pages/DaftarGunung'
import DetailGunung from './pages/DetailGunung'
import Peta from './pages/Peta'
import Monitoring from './pages/Monitoring'
import Laporan from './pages/Laporan'
import Bencana from './pages/Bencana'
import PressRelease from './pages/PressRelease'
import Peringatan from './pages/Peringatan'
import Pengaturan from './pages/Pengaturan'

export default function App() {
  return (
    <HashRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Beranda />} />
          <Route path="/gunung" element={<DaftarGunung />} />
          <Route path="/gunung/:code" element={<DetailGunung />} />
          <Route path="/peta" element={<Peta />} />
          <Route path="/monitoring" element={<Monitoring />} />
          <Route path="/laporan" element={<Laporan />} />
          <Route path="/bencana" element={<Bencana />} />
          <Route path="/press-release" element={<PressRelease />} />
          <Route path="/peringatan" element={<Peringatan />} />
          <Route path="/pengaturan" element={<Pengaturan />} />
        </Routes>
      </Layout>
    </HashRouter>
  )
}
