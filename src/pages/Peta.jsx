import { useState } from 'react'
import {
  MapContainer, TileLayer, WMSTileLayer, CircleMarker, Popup, useMapEvents,
} from 'react-leaflet'
import { Link } from 'react-router-dom'
import { getVolcanoList, getLocationHazard, WMS_URL } from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { LEVELS } from '../lib/levels'
import { Loading } from '../components/Status'

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng) })
  return null
}

export default function Peta() {
  const gunung = useAsync(getVolcanoList)
  const [titik, setTitik] = useState(null)
  const [hasil, setHasil] = useState({ data: null, loading: false, error: null })
  const [zona, setZona] = useState(true)

  const cekLokasi = ({ lat, lng }) => {
    const la = Number(lat.toFixed(5))
    const ln = Number(lng.toFixed(5))
    setTitik([la, ln])
    setHasil({ data: null, loading: true, error: null })
    getLocationHazard(la, ln)
      .then((data) => setHasil({ data, loading: false, error: null }))
      .catch((error) => setHasil({ data: null, loading: false, error }))
  }

  const d = hasil.data

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Peta dan Cek Lokasi</h1>
      <p className="text-sm text-slate-600">Klik titik mana saja di peta untuk melihat potensi bahayanya.</p>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={zona} onChange={(e) => setZona(e.target.checked)} />
        Tampilkan lapisan zonasi (contoh: Jawa Barat)
      </label>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <MapContainer center={[-2.5, 118]} zoom={5} className="h-[70vh] w-full rounded-xl">
            <TileLayer
              attribution="&copy; OpenStreetMap"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {zona && (
              <WMSTileLayer
                url={WMS_URL}
                layers="stakeholder_pvmbg:Jabar_Zonasi"
                format="image/png"
                transparent={true}
                version="1.1.1"
                tiled={true}
                opacity={0.7}
              />
            )}

            <ClickHandler onPick={cekLokasi} />

            {gunung.data?.map((v) => (
              <CircleMarker
                key={v.ga_code}
                center={[v.ga_lat_gapi, v.ga_lon_gapi]}
                radius={9}
                pathOptions={{ color: LEVELS[v.ga_status]?.color, fillOpacity: 0.8 }}
              >
                <Popup>
                  <strong>{v.ga_nama_gapi}</strong><br />
                  {LEVELS[v.ga_status]?.label}<br />
                  <Link to={`/gunung/${v.ga_code}`}>Lihat detail</Link>
                </Popup>
              </CircleMarker>
            ))}

            {titik && (
              <CircleMarker center={titik} radius={7} pathOptions={{ color: '#2563eb' }} />
            )}
          </MapContainer>
        </div>

        <aside className="rounded-xl border bg-white p-4 text-sm">
          <h2 className="font-semibold">Hasil cek lokasi</h2>
          {!titik && <p className="mt-2 text-slate-500">Belum ada titik dipilih.</p>}
          {titik && <p className="mt-1 text-slate-500">Koordinat: {titik[0]}, {titik[1]}</p>}
          {hasil.loading && <Loading />}
          {hasil.error && <p className="mt-2 text-red-600">{hasil.error.message}</p>}
          {d && (
            <ul className="mt-3 space-y-2">
              <li><b>Wilayah:</b> {d.kab_kota}, {d.provinsi}</li>
              <li>
                <b>Gunung api:</b>{' '}
                {d.volcano ? `${d.volcano.namobj} (KRB ${d.volcano.indga})` : 'Di luar zona'}
              </li>
              {d.volcano_advisory && (
                <li className="text-amber-700">
                  <b>Pemodelan (sementara):</b> {d.volcano_advisory.remark}
                </li>
              )}
              <li>
                <b>Gerakan tanah:</b>{' '}
                {d.ground_movement ? d.ground_movement.unsur : 'Di luar zona'}
              </li>
              <li>
                <b>Gempa bumi:</b> {d.earthquake ? d.earthquake.kelas : 'Di luar zona'}
              </li>
              <li><b>Tsunami:</b> {d.tsunami ? 'Dalam zona' : 'Di luar zona'}</li>
            </ul>
          )}
        </aside>
      </div>
    </div>
  )
}