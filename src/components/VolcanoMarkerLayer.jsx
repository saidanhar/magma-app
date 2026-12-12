import L from 'leaflet'
import { Marker, Polygon, Popup, Circle } from 'react-leaflet'
import { Link } from 'react-router-dom'
import { LEVELS } from '../lib/levels'

function createVolcanoIcon(name, level, colorCode) {
  const info = LEVELS[Number(level)] || LEVELS[1]
  const pulse = Number(level) >= 3 ? 'animate-ping' : ''
  const label = String(name || '').replace(/[<>&'"]/g, '')
  const badgeText = colorCode || info.short

  return L.divIcon({
    className: 'sigap-volcano-icon',
    iconSize: [36, 36],
    iconAnchor: [18, 28],
    popupAnchor: [0, -26],
    html: `
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;">
        ${pulse ? `<span style="position:absolute;top:2px;width:28px;height:28px;border-radius:9999px;background:${info.color};opacity:0.35;" class="${pulse}"></span>` : ''}
        <div style="position:relative;display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:#ffffff;border:3px solid ${info.color};box-shadow:0 2px 8px rgba(15,23,42,0.35);">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="${info.color}" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 3L2 20H22L12 3Z"/>
          </svg>
        </div>
        <div style="margin-top:2px;white-space:nowrap;border:1px solid rgba(255,255,255,0.96);border-radius:6px;background:rgba(15,23,42,0.92);padding:1px 6px;font-size:10px;font-weight:700;color:#ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.4);">
          ${label} (${badgeText})
        </div>
      </div>
    `,
  })
}

export default function VolcanoMarkerLayer({
  volcanoes = [],
  onSelectCoords,
  forceRadiusCircles = false,
}) {
  return (
    <>
      {volcanoes.map((v, idx) => {
        if (!Number.isFinite(v.lat) || !Number.isFinite(v.lng)) return null
        const info = LEVELS[Number(v.level)] || LEVELS[1]
        const key = `${v.code || v.name}-${idx}`
        return (
          <div key={key}>
            {Array.isArray(v.polygons) &&
              v.polygons.map((poly, pIdx) => (
                <Polygon
                  key={`${key}-poly-${pIdx}`}
                  positions={poly}
                  pathOptions={{
                    className: 'sigap-map-contrast',
                    color: info.color,
                    weight: 2,
                    fillColor: info.color,
                    fillOpacity: 0.28,
                  }}
                />
              ))}

            {Number.isFinite(v.radiusKm) &&
              v.radiusKm > 0 &&
              (forceRadiusCircles || !v.polygons || v.polygons.length === 0) && (
                <Circle
                  center={[v.lat, v.lng]}
                  radius={v.radiusKm * 1000}
                  pathOptions={{
                    className: 'sigap-map-contrast',
                    color: info.color,
                    weight: forceRadiusCircles ? 2 : 1.5,
                    dashArray: forceRadiusCircles ? undefined : '4 4',
                    fillColor: info.color,
                    fillOpacity: forceRadiusCircles ? 0.16 : 0.12,
                  }}
                />
              )}

            <Marker position={[v.lat, v.lng]} icon={createVolcanoIcon(v.name, v.level, v.colorCode)}>
              <Popup>
                <div className="min-w-[200px] space-y-1.5 text-xs">
                  <p className="text-sm font-extrabold text-slate-900">
                    Gunung {v.name} {v.code ? `(${v.code})` : ''}
                  </p>
                  <p className="font-bold" style={{ color: info.color }}>
                    {info.label} {v.colorCode ? `· VONA ${v.colorCode}` : ''}
                  </p>
                  {v.areaDesc && <p className="text-slate-600">{v.areaDesc}</p>}
                  {v.elevation && <p className="text-slate-500">Ketinggian: {v.elevation} mdpl</p>}
                  {v.description && <p className="line-clamp-3 text-slate-700">{v.description}</p>}
                  <p className="text-[11px] text-slate-400">Sumber: {v.source}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {onSelectCoords && (
                      <button
                        onClick={() => onSelectCoords({ lat: v.lat, lng: v.lng })}
                        className="rounded-lg bg-sky-700 px-2.5 py-1 font-bold text-white"
                      >
                        Cek Zona Ini
                      </button>
                    )}
                    {v.code && (
                      <Link
                        to={`/gunung/${v.code}`}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 font-bold text-slate-800"
                      >
                        Detail Gunung →
                      </Link>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          </div>
        )
      })}
    </>
  )
}
