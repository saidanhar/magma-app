import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, WMSTileLayer, CircleMarker, Popup, useMap, useMapEvents } from 'react-leaflet'
import { useSearchParams } from 'react-router-dom'
import { BookmarkPlus, Crosshair, Layers, MapPin, Mountain, ShieldAlert, Trash2 } from 'lucide-react'
import {
  WMS_URL,
  addWatchLocation,
  getBmkgEarthquakes,
  getEarthquakes,
  getGroundMovements,
  getLocationHazard,
  getMapLayers,
  getMapVolcanoes,
  getWatchlist,
  recordLocationHistory,
  removeWatchLocation,
} from '../api/client'
import { useAsync } from '../hooks/useAsync'
import { LEVELS, formatDateTime } from '../lib/levels'
import { DataUnavailable, Loading } from '../components/Status'
import VolcanoMarkerLayer from '../components/VolcanoMarkerLayer'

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
  const mapVolcanoes = useAsync(getMapVolcanoes, [])
  const eqs = useAsync(() => getEarthquakes(1), [])
  const gms = useAsync(() => getGroundMovements(1), [])
  const bmkg = useAsync(getBmkgEarthquakes, [])
  const layersInfo = useAsync(getMapLayers, [])
  const watchlist = useAsync(getWatchlist, [])

  const [point, setPoint] = useState(null)
  const [flyTo, setFlyTo] = useState(null)
  const [manualLat, setManualLat] = useState('-7.542')
  const [manualLng, setManualLng] = useState('110.446')
  const [saveName, setSaveName] = useState('')
  const [hasil, setHasil] = useState({ data: null, loading: false, error: null })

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
      .then((data) => {
        setHasil({ data, loading: false, error: null })
        if (data) {
          recordLocationHistory({
            lat: la,
            lng: ln,
            kab_kota: data.kab_kota,
            provinsi: data.provinsi,
            volcanoName: data.volcano?.namobj || null,
            krb: data.volcano?.indga || null,
            groundMovement: data.ground_movement?.unsur || null,
            earthquake: data.earthquake?.kelas || null,
            tsunami: Boolean(data.tsunami),
          }).catch(() => {})
        }
      })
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

  const handleUseGps = () => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (pos) => checkLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setHasil({ data: null, loading: false, error: new Error('Izin GPS ditolak oleh browser.') }),
    )
  }

  const handleSaveLocation = async () => {
    if (!point) return
    try {
      const label = saveName.trim() || `${hasil.data?.kab_kota || 'Titik Pantau'} (${point[0]}, ${point[1]})`
      await addWatchLocation({ name: label, lat: point[0], lng: point[1] })
      setSaveName('')
      watchlist.reload()
    } catch (err) {
      setHasil((prev) => ({ ...prev, error: err }))
    }
  }

  const d = hasil.data
  const workspaces = layersInfo.data?.data?.workspaces || []
  const bmkgLatest = bmkg.data?.latest
  const bmkgCoords = bmkgLatest?.Coordinates?.split(',').map(Number)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">Peta Sebaran &amp; Cek Lokasi</h1>
          <p className="mt-1 text-base text-slate-600">
            Ketuk titik mana saja di peta Indonesia untuk mengecek zona bahaya resmi di lokasi tersebut.
          </p>
        </div>
        <button
          onClick={handleUseGps}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-sky-700 px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-sky-600"
        >
          <Crosshair className="h-4 w-4" />
          <span>Gunakan GPS Saya</span>
        </button>
      </div>

      {/* Map Controls */}
      <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:grid-cols-2">
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-slate-500">
            <Layers className="h-4 w-4 text-sky-700" />
            <span>Lapisan Peta</span>
          </p>
          <div className="flex flex-wrap gap-3 text-sm font-semibold text-slate-700">
            <label className="inline-flex min-h-[36px] items-center gap-2">
              <input type="checkbox" checked={showVolcanoes} onChange={(e) => setShowVolcanoes(e.target.checked)} />
              <span>Gunung Api</span>
            </label>
            <label className="inline-flex min-h-[36px] items-center gap-2">
              <input type="checkbox" checked={showEq} onChange={(e) => setShowEq(e.target.checked)} />
              <span>Gempa Bumi</span>
            </label>
            <label className="inline-flex min-h-[36px] items-center gap-2">
              <input type="checkbox" checked={showGm} onChange={(e) => setShowGm(e.target.checked)} />
              <span>Gerakan Tanah</span>
            </label>
            <label className="inline-flex min-h-[36px] items-center gap-2">
              <input type="checkbox" checked={showWms} onChange={(e) => setShowWms(e.target.checked)} />
              <span>Zonasi WMS PVMBG</span>
            </label>
          </div>
          {showWms && (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <input
                value={wmsLayer}
                onChange={(e) => setWmsLayer(e.target.value)}
                placeholder="workspace:nama_layer"
                className="min-w-[200px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 font-mono"
              />
              {workspaces.length > 0 && (
                <span className="text-slate-500">Workspaces: {workspaces.join(', ')}</span>
              )}
              <input
                type="range"
                min="0.2"
                max="1"
                step="0.05"
                value={wmsOpacity}
                onChange={(e) => setWmsOpacity(Number(e.target.value))}
                className="w-24"
              />
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            checkLocation({ lat: Number(manualLat), lng: Number(manualLng) })
          }}
          className="flex flex-wrap items-end gap-2"
        >
          <div className="flex-1 min-w-[110px]">
            <label className="block text-xs font-bold text-slate-600">Latitude (-11.5 .. 6.5)</label>
            <input
              value={manualLat}
              onChange={(e) => setManualLat(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 font-mono text-sm"
            />
          </div>
          <div className="flex-1 min-w-[110px]">
            <label className="block text-xs font-bold text-slate-600">Longitude (94.5 .. 141.5)</label>
            <input
              value={manualLng}
              onChange={(e) => setManualLng(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 font-mono text-sm"
            />
          </div>
          <button
            type="submit"
            className="min-h-[42px] rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
          >
            Cek Titik
          </button>
        </form>
      </div>

      {/* Map + Result Panel */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {/* Quick Volcano Chips + Map Legend */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-900">
                <Mountain className="h-4 w-4 text-orange-600" />
                <span>Gunung Api Terpantau di Peta ({(mapVolcanoes.data?.volcanoes || []).length})</span>
              </span>
              <div className="flex flex-wrap items-center gap-3 font-semibold text-slate-600">
                {[1, 2, 3, 4].map((lvl) => (
                  <span key={lvl} className="inline-flex items-center gap-1">
                    <span className={`h-2.5 w-2.5 rounded-full ${LEVELS[lvl].dot}`} />
                    <span>Lv {lvl} {LEVELS[lvl].short}</span>
                  </span>
                ))}
              </div>
            </div>

            {(mapVolcanoes.data?.volcanoes || []).length > 0 && (
              <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                {mapVolcanoes.data.volcanoes.slice(0, 14).map((v, idx) => (
                  <button
                    key={`${v.name}-${idx}`}
                    onClick={() => checkLocation({ lat: v.lat, lng: v.lng })}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-800 hover:border-sky-400 hover:bg-sky-50"
                  >
                    <span className={`h-2 w-2 rounded-full ${LEVELS[v.level]?.dot || 'bg-emerald-500'}`} />
                    <span>G. {v.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
            <MapContainer center={[-2.5, 118]} zoom={5} className="h-[55vh] min-h-[360px] w-full lg:h-[65vh]">
              <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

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

              {showVolcanoes && (
                <VolcanoMarkerLayer
                  volcanoes={mapVolcanoes.data?.volcanoes || []}
                  onSelectCoords={checkLocation}
                />
              )}

            {showEq && bmkgCoords?.length === 2 && Number.isFinite(bmkgCoords[0]) && (
              <CircleMarker
                center={bmkgCoords}
                radius={10}
                pathOptions={{ color: '#0284c7', fillColor: '#38bdf8', fillOpacity: 0.65 }}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-bold">BMKG Gempa M {bmkgLatest.Magnitude}</p>
                    <p>{bmkgLatest.Wilayah}</p>
                    <p>{bmkgLatest.Potensi}</p>
                  </div>
                </Popup>
              </CircleMarker>
            )}

            {showEq &&
              (eqs.data?.data || []).map((eq) => (
                <CircleMarker
                  key={eq.id}
                  center={[eq.latitude, eq.longitude]}
                  radius={Math.max(6, Math.round(eq.magnitude * 1.6))}
                  pathOptions={{
                    color: eq.berpotensi_tsunami ? '#dc2626' : '#0369a1',
                    fillColor: eq.berpotensi_tsunami ? '#ef4444' : '#38bdf8',
                    fillOpacity: 0.45,
                  }}
                >
                  <Popup>
                    <div className="text-xs">
                      <p className="font-bold">Gempa M {eq.magnitude} — {eq.lokasi}</p>
                      <p>Kedalaman: {eq.kedalaman} km</p>
                      <p>{eq.local_datetime} {eq.time_zone}</p>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}

            {showGm &&
              (gms.data?.data || [])
                .filter((gm) => gm.latitude && gm.longitude)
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
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}

            {point && (
              <CircleMarker
                center={point}
                radius={9}
                pathOptions={{ color: '#0f172a', fillColor: '#1d4ed8', fillOpacity: 0.95 }}
              />
            )}
          </MapContainer>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <ShieldAlert className="h-5 w-5 text-sky-700" />
              <span>Hasil Cek Lokasi</span>
            </h2>

            {!point && (
              <p className="mt-2 text-sm text-slate-600">
                Ketuk titik di peta atau tekan tombol GPS di atas untuk memeriksa zona bahaya.
              </p>
            )}
            {point && (
              <p className="mt-1 font-mono text-xs text-slate-500">
                Koordinat: {point[0]}, {point[1]}
              </p>
            )}

            {hasil.loading && <Loading text="Memeriksa zona bahaya..." />}
            {hasil.error && (
              <div className="mt-3">
                <DataUnavailable error={hasil.error} />
              </div>
            )}

            {d && (
              <div className="mt-4 space-y-3 text-sm">
                <div className="rounded-2xl bg-slate-100 p-3.5">
                  <p className="text-xs font-bold uppercase text-slate-500">Wilayah</p>
                  <p className="font-extrabold text-slate-900">
                    {d.kab_kota}, {d.provinsi}
                  </p>
                </div>

                <div className={`rounded-2xl border p-3.5 ${d.volcano ? 'border-orange-300 bg-orange-50' : 'border-slate-200'}`}>
                  <p className="font-extrabold text-slate-900">Gunung Api (KRB)</p>
                  {d.volcano ? (
                    <>
                      <p className="mt-1 font-bold text-orange-900">
                        {d.volcano.namobj} — KRB {d.volcano.indga}
                      </p>
                      <p className="mt-0.5 text-xs text-orange-900">{d.volcano.remark}</p>
                    </>
                  ) : (
                    <p className="mt-1 text-slate-600">Di luar zona rawan gunung api</p>
                  )}
                  {d.volcano_advisory && (
                    <p className="mt-2 rounded-xl bg-amber-100 p-2 text-xs font-bold text-amber-950">
                      {d.volcano_advisory.remark}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 p-3.5">
                  <p className="font-extrabold text-slate-900">Gerakan Tanah (Longsor)</p>
                  {d.ground_movement ? (
                    <>
                      <p className="mt-1 font-bold text-amber-800">Kerentanan: {d.ground_movement.unsur}</p>
                      <p className="mt-0.5 text-xs text-slate-600">{d.ground_movement.keterangan}</p>
                    </>
                  ) : (
                    <p className="mt-1 text-slate-600">Di luar zona kerentanan</p>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 p-3.5">
                  <p className="font-extrabold text-slate-900">Gempa Bumi &amp; Tsunami</p>
                  <p className="mt-1 text-slate-700">{d.earthquake ? d.earthquake.kelas : 'Di luar zona KRB gempa'}</p>
                  <p className="mt-1 font-bold text-slate-900">
                    Tsunami: {d.tsunami ? 'Dalam Zona Rawan Tsunami' : 'Di luar zona tsunami'}
                  </p>
                </div>

                <div className="flex gap-2 pt-1">
                  <input
                    value={saveName}
                    onChange={(e) => setSaveName(e.target.value)}
                    placeholder="Nama lokasi (mis. Rumah)"
                    className="min-h-[42px] flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <button
                    onClick={handleSaveLocation}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    <BookmarkPlus className="h-4 w-4" />
                    <span>Simpan</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <MapPin className="h-4 w-4 text-sky-700" />
              <span>Lokasi Tersimpan</span>
            </h3>
            <div className="mt-3 space-y-2">
              {(watchlist.data?.locations || []).length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada lokasi tersimpan.</p>
              ) : (
                watchlist.data.locations.map((loc) => (
                  <div
                    key={loc.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <button
                      onClick={() => checkLocation({ lat: loc.lat, lng: loc.lng })}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate font-bold text-slate-900">{loc.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {loc.lat}, {loc.lng}
                      </p>
                    </button>
                    <button
                      onClick={async () => {
                        await removeWatchLocation(loc.id)
                        watchlist.reload()
                      }}
                      className="inline-flex items-center gap-1 rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Hapus</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>

      {mapVolcanoes.data && !mapVolcanoes.data.available && (
        <DataUnavailable
          title="Daftar Gunung Api di Peta: Data tidak tersedia"
          lastUpdatedAt={mapVolcanoes.data.lastUpdatedAt}
          onRetry={mapVolcanoes.reload}
        />
      )}
      {bmkg.data && !bmkg.data.available && (
        <DataUnavailable
          title="Data Gempa BMKG: Data tidak tersedia"
          lastUpdatedAt={bmkg.data.lastUpdatedAt}
        />
      )}
      <p className="text-xs text-slate-500">
        Waktu pembaruan peta terakhir: {formatDateTime(bmkg.data?.fetchedAt || new Date().toISOString())}
      </p>
    </div>
  )
}
