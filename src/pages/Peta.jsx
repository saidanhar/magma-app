import { useEffect, useState } from 'react'
import {
  MapContainer,
  TileLayer,
  WMSTileLayer,
  CircleMarker,
  Popup,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import { Link, useSearchParams } from 'react-router-dom'
import { BookmarkPlus, Crosshair, Layers, MapPin, ShieldAlert, Trash2 } from 'lucide-react'
import {
  WMS_URL,
  addWatchLocation,
  getEarthquakes,
  getGroundMovements,
  getLocationHazard,
  getMapLayers,
  getVolcanoList,
  getWatchlist,
  removeWatchLocation,
} from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { LEVELS } from '../lib/levels'
import { Loading } from '../components/Status'

function MapController({ center }) {
  const map = useMap()
  useEffect(() => {
    if (center) map.setView(center, Math.max(map.getZoom(), 9))
  }, [center, map])
  return null
}

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng) })
  return null
}

export default function Peta() {
  const [searchParams] = useSearchParams()
  const volcanoes = useAsync(getVolcanoList, [])
  const eqs = useAsync(() => getEarthquakes(1), [])
  const gms = useAsync(() => getGroundMovements(1), [])
  const layersInfo = useAsync(getMapLayers, [])
  const watchlist = useAsync(getWatchlist, [])

  const [point, setPoint] = useState(null)
  const [flyTo, setFlyTo] = useState(null)
  const [manualLat, setManualLat] = useState('-7.542')
  const [manualLng, setManualLng] = useState('110.446')
  const [saveName, setSaveName] = useState('')
  const [hasil, setHasil] = useState({ data: null, loading: false, error: null })

  // Layer toggles
  const [showVolcanoes, setShowVolcanoes] = useState(true)
  const [showEq, setShowEq] = useState(true)
  const [showGm, setShowGm] = useState(true)
  const [showWms, setShowWms] = useState(false)
  const [wmsLayer, setWmsLayer] = useState('stakeholder_pvmbg:Jabar_Zonasi')
  const [wmsOpacity, setWmsOpacity] = useState(0.65)

  const checkLocation = ({ lat, lng }) => {
    const la = Number(Number(lat).toFixed(5))
    const ln = Number(Number(lng).toFixed(5))
    setPoint([la, ln])
    setFlyTo([la, ln])
    setManualLat(String(la))
    setManualLng(String(ln))
    setHasil({ data: null, loading: true, error: null })
    getLocationHazard(la, ln)
      .then((data) => setHasil({ data, loading: false, error: null }))
      .catch((error) => setHasil({ data: null, loading: false, error }))
  }

  useEffect(() => {
    const qLat = searchParams.get('lat')
    const qLng = searchParams.get('lng')
    if (!qLat || !qLng) return
    let cancelled = false
    const la = Number(Number(qLat).toFixed(5))
    const ln = Number(Number(qLng).toFixed(5))
    Promise.resolve()
      .then(() => {
        if (cancelled) return null
        setPoint([la, ln])
        setFlyTo([la, ln])
        setManualLat(String(la))
        setManualLng(String(ln))
        setHasil({ data: null, loading: true, error: null })
        return getLocationHazard(la, ln)
      })
      .then((data) => {
        if (!cancelled && data) setHasil({ data, loading: false, error: null })
      })
      .catch((error) => {
        if (!cancelled) setHasil({ data: null, loading: false, error })
      })
    return () => {
      cancelled = true
    }
  }, [searchParams])

  const handleManualSubmit = (e) => {
    e.preventDefault()
    checkLocation({ lat: Number(manualLat), lng: Number(manualLng) })
  }

  const handleUseGps = () => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => checkLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setHasil({ data: null, loading: false, error: new Error('Izin lokasi GPS ditolak browser') }),
    )
  }

  const handleSaveLocation = async () => {
    if (!point) return
    const label = saveName.trim() || `${hasil.data?.kab_kota || 'Titik Pantau'} (${point[0]}, ${point[1]})`
    await addWatchLocation({ name: label, lat: point[0], lng: point[1] })
    setSaveName('')
    watchlist.reload()
  }

  const d = hasil.data
  const workspaces = layersInfo.data?.data?.workspaces || ['pmbgi', 'stakeholder_pvmbg']

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Peta Multi-Bahaya &amp; Location Awareness</h1>
          <p className="text-sm text-slate-600">
            Klik titik mana saja di wilayah Indonesia untuk mengecek zona gunung api, gerakan tanah, gempa, dan tsunami.
          </p>
        </div>
        <button
          onClick={handleUseGps}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Crosshair className="h-4 w-4" /> Gunakan GPS Saya
        </button>
      </div>

      {/* Map Layers & Coordinate Search Bar */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
            <Layers className="h-3.5 w-3.5" /> Lapisan Peta &amp; GeoServer WMS
          </div>
          <div className="flex flex-wrap gap-3 text-xs font-medium text-slate-700">
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={showVolcanoes} onChange={(e) => setShowVolcanoes(e.target.checked)} />
              Gunung Api ({volcanoes.data?.length || 0})
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={showEq} onChange={(e) => setShowEq(e.target.checked)} />
              Gempa Bumi ({eqs.data?.data?.length || 0})
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={showGm} onChange={(e) => setShowGm(e.target.checked)} />
              Gerakan Tanah ({gms.data?.data?.length || 0})
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={showWms} onChange={(e) => setShowWms(e.target.checked)} />
              Zonasi WMS
            </label>
          </div>
          {showWms && (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <input
                value={wmsLayer}
                onChange={(e) => setWmsLayer(e.target.value)}
                placeholder="workspace:layer"
                className="min-w-[220px] flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono"
              />
              <span className="text-slate-500">Workspaces: {workspaces.join(', ')}</span>
              <input
                type="range"
                min="0.2"
                max="1"
                step="0.05"
                value={wmsOpacity}
                onChange={(e) => setWmsOpacity(Number(e.target.value))}
                className="w-20"
              />
            </div>
          )}
        </div>

        <form onSubmit={handleManualSubmit} className="flex flex-wrap items-end gap-2">
          <div className="flex-1">
            <label className="block text-[11px] font-medium text-slate-500">Latitude (-11.5 .. 6.5)</label>
            <input
              value={manualLat}
              onChange={(e) => setManualLat(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
          <div className="flex-1">
            <label className="block text-[11px] font-medium text-slate-500">Longitude (94.5 .. 141.5)</label>
            <input
              value={manualLng}
              onChange={(e) => setManualLng(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500"
          >
            Cek Koordinat
          </button>
        </form>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Map Canvas */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-2">
          <MapContainer center={[-2.5, 118]} zoom={5} className="h-[68vh] w-full">
            <TileLayer
              attribution="&copy; OpenStreetMap"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {showWms && (
              <WMSTileLayer
                url={WMS_URL}
                layers={wmsLayer}
                format="image/png"
                transparent={true}
                version="1.1.1"
                tiled={true}
                opacity={wmsOpacity}
              />
            )}

            <MapController center={flyTo} />
            <ClickHandler onPick={checkLocation} />

            {showVolcanoes &&
              volcanoes.data?.map((v) => (
                <CircleMarker
                  key={v.ga_code}
                  center={[v.ga_lat_gapi, v.ga_lon_gapi]}
                  radius={v.ga_status >= 3 ? 10 : 7}
                  pathOptions={{
                    color: LEVELS[v.ga_status]?.color || '#10b981',
                    fillColor: LEVELS[v.ga_status]?.color || '#10b981',
                    fillOpacity: 0.8,
                  }}
                >
                  <Popup>
                    <div className="text-xs">
                      <p className="font-bold">G. {v.ga_nama_gapi} ({v.ga_code})</p>
                      <p>{LEVELS[v.ga_status]?.label}</p>
                      <p className="text-slate-500">{v.ga_elev_gapi} mdpl</p>
                      <Link to={`/gunung/${v.ga_code}`} className="mt-1 inline-block font-semibold text-orange-600">
                        Buka detail →
                      </Link>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}

            {showEq &&
              eqs.data?.data?.map((eq) => (
                <CircleMarker
                  key={eq.id}
                  center={[eq.latitude, eq.longitude]}
                  radius={Math.max(6, Math.round(eq.magnitude * 1.8))}
                  pathOptions={{
                    color: eq.berpotensi_tsunami ? '#dc2626' : '#0284c7',
                    fillColor: eq.berpotensi_tsunami ? '#ef4444' : '#38bdf8',
                    fillOpacity: 0.45,
                  }}
                >
                  <Popup>
                    <div className="text-xs">
                      <p className="font-bold">Gempa M {eq.magnitude} — {eq.lokasi}</p>
                      <p>Kedalaman: {eq.kedalaman} km</p>
                      <p>{eq.local_datetime} {eq.time_zone}</p>
                      {eq.berpotensi_tsunami && (
                        <p className="font-bold text-rose-600">BERPOTENSI TSUNAMI</p>
                      )}
                    </div>
                  </Popup>
                </CircleMarker>
              ))}

            {showGm &&
              gms.data?.data
                ?.filter((gm) => gm.latitude && gm.longitude)
                .map((gm) => (
                  <CircleMarker
                    key={gm.id}
                    center={[gm.latitude, gm.longitude]}
                    radius={7}
                    pathOptions={{ color: '#d97706', fillColor: '#fbbf24', fillOpacity: 0.75 }}
                  >
                    <Popup>
                      <div className="text-xs">
                        <p className="font-bold">Gerakan Tanah</p>
                        <p>{gm.kabupaten_kota}, {gm.provinsi}</p>
                        <p className="text-slate-500">{gm.local_datetime}</p>
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}

            {point && (
              <CircleMarker
                center={point}
                radius={8}
                pathOptions={{ color: '#1d4ed8', fillColor: '#3b82f6', fillOpacity: 0.9 }}
              />
            )}
          </MapContainer>
        </div>

        {/* Location Awareness Sidebar */}
        <aside className="flex flex-col gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm shadow-xs">
            <h2 className="flex items-center gap-2 font-bold text-slate-900">
              <ShieldAlert className="h-4 w-4 text-orange-600" /> Hasil Analisis Lokasi
            </h2>
            {!point && (
              <p className="mt-2 text-xs text-slate-500">
                Klik titik di peta atau masukkan koordinat untuk melihat zonasi bahaya geologi.
              </p>
            )}
            {point && (
              <p className="mt-1 font-mono text-xs text-slate-500">
                Koordinat: {point[0]}, {point[1]}
              </p>
            )}

            {hasil.loading && <Loading text="Menganalisis poligon bahaya..." />}
            {hasil.error && (
              <p className="mt-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{hasil.error.message}</p>
            )}

            {d && (
              <div className="mt-4 space-y-3 text-xs">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-slate-500">Wilayah Administratif</p>
                  <p className="font-bold text-slate-900">
                    {d.kab_kota}, {d.provinsi}
                  </p>
                </div>

                <div className={`rounded-xl border p-3 ${d.volcano ? 'border-orange-200 bg-orange-50' : 'border-slate-200 bg-white'}`}>
                  <p className="font-bold text-slate-900">Kawasan Rawan Bencana Gunung Api</p>
                  {d.volcano ? (
                    <>
                      <p className="mt-1 font-semibold text-orange-900">
                        {d.volcano.namobj} — KRB {d.volcano.indga}
                      </p>
                      <p className="mt-0.5 text-orange-800">{d.volcano.remark}</p>
                    </>
                  ) : (
                    <p className="mt-1 text-slate-500">Di luar zona KRB gunung api</p>
                  )}
                  {d.volcano_advisory && (
                    <p className="mt-2 rounded-lg bg-amber-100 p-2 font-medium text-amber-900">
                      {d.volcano_advisory.remark}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="font-bold text-slate-900">Gerakan Tanah (Longsor)</p>
                  {d.ground_movement ? (
                    <>
                      <p className="mt-1 font-semibold text-amber-700">Kerentanan: {d.ground_movement.unsur}</p>
                      <p className="mt-0.5 text-slate-600">{d.ground_movement.keterangan}</p>
                    </>
                  ) : (
                    <p className="mt-1 text-slate-500">Di luar zona kerentanan</p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="font-bold text-slate-900">Gempa Bumi &amp; Tsunami</p>
                  <p className="mt-1 text-slate-700">
                    {d.earthquake ? d.earthquake.kelas : 'Di luar zona KRB gempa'}
                  </p>
                  <p className="mt-1 font-semibold text-slate-800">
                    Tsunami: {d.tsunami ? 'Dalam Zona Rawan Tsunami' : 'Di luar zona tsunami'}
                  </p>
                </div>

                <div className="flex gap-2 pt-1">
                  <input
                    value={saveName}
                    onChange={(e) => setSaveName(e.target.value)}
                    placeholder="Label lokasi (opsional)..."
                    className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    onClick={handleSaveLocation}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" /> Simpan
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Saved Watchlist Locations */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-orange-600" /> Lokasi Tersimpan
            </h3>
            <div className="mt-2.5 space-y-2">
              {(watchlist.data?.locations || []).length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada lokasi tersimpan.</p>
              ) : (
                watchlist.data.locations.map((loc) => (
                  <div
                    key={loc.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <button
                      onClick={() => checkLocation({ lat: loc.lat, lng: loc.lng })}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate font-semibold text-slate-800 hover:text-orange-600">{loc.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {loc.lat}, {loc.lng}
                      </p>
                    </button>
                    <button
                      onClick={async () => {
                        await removeWatchLocation(loc.id)
                        watchlist.reload()
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Hapus"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
