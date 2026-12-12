import L from 'leaflet'
import { Circle, CircleMarker, Marker, Polygon, Polyline, Popup } from 'react-leaflet'

function createFamilyPin(name, riskLevel) {
  const color =
    riskLevel === 'bahaya' ? '#dc2626' : riskLevel === 'waspada' ? '#d97706' : '#059669'
  const safeName = String(name || 'Keluarga').replace(/[<>&'"]/g, '').slice(0, 22)
  return L.divIcon({
    className: 'sigap-family-pin',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;">
        <div style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;box-shadow:0 0 0 1.5px rgba(15,23,42,0.38),0 2px 6px rgba(15,23,42,0.4);color:#ffffff;font-size:12px;font-weight:800;">
          ♥
        </div>
        <div style="margin-top:2px;white-space:nowrap;border:1px solid rgba(255,255,255,0.96);border-radius:5px;background:rgba(15,23,42,0.92);padding:1px 5px;font-size:10px;font-weight:700;color:#ffffff;box-shadow:0 2px 5px rgba(15,23,42,0.45);">
          ${safeName}
        </div>
      </div>
    `,
  })
}

function createShelterPin(isBest, isUpwindSafe) {
  const bg = isBest ? '#059669' : isUpwindSafe ? '#0284c7' : '#64748b'
  const ring = isBest ? '3px solid #fde047' : '2px solid #ffffff'
  const label = isBest ? 'POSKO AMAN' : isUpwindSafe ? 'Posko' : 'Zona Abu'
  return L.divIcon({
    className: 'sigap-shelter-pin',
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -14],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;">
        <div style="display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:8px;background:${bg};border:${ring};box-shadow:0 0 0 1.5px #ffffff,0 2px 6px rgba(15,23,42,0.45);color:#ffffff;font-size:12px;font-weight:900;">
          ▲
        </div>
        <div style="margin-top:2px;white-space:nowrap;border:1px solid rgba(255,255,255,0.96);border-radius:5px;background:${bg};padding:1px 5px;font-size:9px;font-weight:800;color:#ffffff;box-shadow:0 2px 5px rgba(15,23,42,0.45);">
          ${label}
        </div>
      </div>
    `,
  })
}

function createWindArrowIcon(bearingDeg) {
  const deg = Math.round(Number(bearingDeg || 0))
  return L.divIcon({
    className: 'sigap-wind-arrow',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    html: `
      <div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:rgba(255,255,255,0.92);border:2px solid #ea580c;box-shadow:0 2px 8px rgba(15,23,42,0.3);transform:rotate(${deg}deg);">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="#ea580c" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2L19.5 20L12 15.8L4.5 20L12 2Z"/>
        </svg>
      </div>
    `,
  })
}

function createPlumeLabelIcon(plumeToLabel, bearingDeg, windSpeedKmh) {
  const safeDir = String(plumeToLabel || '').replace(/[<>&'"]/g, '')
  const deg = Math.round(Number(bearingDeg || 0))
  const speed = Math.round(Number(windSpeedKmh || 0))
  return L.divIcon({
    className: 'sigap-plume-label',
    iconSize: [170, 28],
    iconAnchor: [85, 14],
    html: `
      <div style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap;border-radius:9999px;background:rgba(124,45,18,0.94);border:1.5px solid #ffffff;padding:3px 10px;font-size:11px;font-weight:800;color:#ffffff;box-shadow:0 0 0 1px rgba(15,23,42,0.5),0 4px 10px rgba(15,23,42,0.4);">
        <span>Abu → ${safeDir} (${deg}°) · ${speed} km/j</span>
      </div>
    `,
  })
}

export default function WindEvacuationLayer({
  evacuationPlan,
  selectedShelter,
  userPoint,
  familyMembers = [],
  viewMode = 'radius',
  showWind = true,
  showShelters = true,
  showFamily = true,
}) {
  const best = selectedShelter || evacuationPlan?.bestShelter
  const isRadiusMode = viewMode === 'radius'
  const isWindMode = viewMode === 'wind'

  return (
    <>
      {/* OPSI 1: Jangkauan Bulat Terdampak (3 concentric rings around focused volcano) */}
      {isRadiusMode &&
        evacuationPlan &&
        (evacuationPlan.impactZones || []).map((zone) => (
          <Circle
            key={zone.id}
            center={[evacuationPlan.volcanoLat, evacuationPlan.volcanoLng]}
            radius={zone.radiusKm * 1000}
            pathOptions={{
              className: 'sigap-map-contrast',
              color: zone.color,
              weight: zone.id === 'core' ? 2.5 : 1.75,
              dashArray: zone.dashArray || undefined,
              fillColor: zone.color,
              fillOpacity: zone.fillOpacity,
            }}
          >
            <Popup>
              <div className="space-y-1 text-xs">
                <p className="font-extrabold text-slate-900">{zone.label}</p>
                <p>
                  G. {evacuationPlan.volcanoName} · Radius <b>{zone.radiusKm} km</b> dari kawah
                </p>
                <p className="text-slate-600">
                  Jarak titik Anda saat ini: <b>{evacuationPlan.userDistFromVolcano} km</b>
                </p>
              </div>
            </Popup>
          </Circle>
        ))}

      {/* Subtle radial distance line in Radius mode */}
      {isRadiusMode &&
        evacuationPlan &&
        userPoint &&
        evacuationPlan.userDistFromVolcano > 0.2 &&
        evacuationPlan.userDistFromVolcano <= 120 && (
          <Polyline
            positions={[
              [evacuationPlan.volcanoLat, evacuationPlan.volcanoLng],
              userPoint,
            ]}
            pathOptions={{
              className: 'sigap-map-contrast',
              color: evacuationPlan.userInDangerRadius ? '#f43f5e' : '#0891b2',
              weight: 2.5,
              dashArray: '4 6',
              opacity: 0.65,
            }}
          />
        )}

      {/* OPSI 2: Arah Mata Angin & Sebaran Abu Vulkanik Real-Time */}
      {isWindMode && showWind && evacuationPlan && (
        <>
          {/* Baseline core crater danger ring for context */}
          <Circle
            center={[evacuationPlan.volcanoLat, evacuationPlan.volcanoLng]}
            radius={evacuationPlan.dangerRadiusKm * 1000}
            pathOptions={{
              className: 'sigap-map-contrast',
              color: '#dc2626',
              weight: 1.5,
              dashArray: '4 4',
              fillColor: '#ef4444',
              fillOpacity: 0.14,
            }}
          />

          {/* Layered ash dispersion cones (tipis -> sedang -> pekat) */}
          {[...(evacuationPlan.ashZones || [])].reverse().map((z) => {
            const styleByZone =
              z.id === 'pekat'
                ? { className: 'sigap-map-contrast', color: '#c2410c', weight: 2, fillColor: '#ea580c', fillOpacity: 0.34, dashArray: undefined }
                : z.id === 'sedang'
                  ? { className: 'sigap-map-contrast', color: '#d97706', weight: 1.75, fillColor: '#f59e0b', fillOpacity: 0.2, dashArray: '5 4' }
                  : { className: 'sigap-map-contrast', color: '#f59e0b', weight: 1.5, fillColor: '#fbbf24', fillOpacity: 0.14, dashArray: '6 5' }
            return (
              <Polygon key={z.id} positions={z.polygon} pathOptions={styleByZone}>
                <Popup>
                  <div className="space-y-1 text-xs">
                    <p className="font-extrabold text-amber-950">
                      {z.label} — G. {evacuationPlan.volcanoName}
                    </p>
                    <p>
                      Angin dari arah <b>{evacuationPlan.windFromLabel}</b> ({evacuationPlan.windSpeedKmh} km/jam).
                    </p>
                    <p>
                      Abu bertiup ke arah <b>{evacuationPlan.plumeToLabel}</b> ({Math.round(evacuationPlan.plumeBearing)}°), proyeksi ±{z.radiusKm} km.
                    </p>
                  </div>
                </Popup>
              </Polygon>
            )
          })}

          {/* Centerline wind trajectory & directional arrow */}
          {evacuationPlan.plumeTipCoords && (
            <Polyline
              positions={[
                [evacuationPlan.volcanoLat, evacuationPlan.volcanoLng],
                evacuationPlan.plumeTipCoords,
              ]}
              pathOptions={{
                className: 'sigap-map-contrast',
                color: '#f97316',
                weight: 3,
                dashArray: '8 6',
                opacity: 0.9,
              }}
            />
          )}

          {evacuationPlan.plumeMidCoords && (
            <Marker
              position={evacuationPlan.plumeMidCoords}
              icon={createWindArrowIcon(evacuationPlan.plumeBearing)}
              interactive={false}
            />
          )}

          {evacuationPlan.plumeTipCoords && (
            <Marker
              position={evacuationPlan.plumeTipCoords}
              icon={createPlumeLabelIcon(
                evacuationPlan.plumeToLabel,
                evacuationPlan.plumeBearing,
                evacuationPlan.windSpeedKmh,
              )}
              interactive={false}
            />
          )}
        </>
      )}

      {/* Safe Wind-Aware Evacuation Route Line */}
      {showShelters && userPoint && best && (
        <Polyline
          positions={[userPoint, [best.lat, best.lng]]}
          pathOptions={{
            className: 'sigap-map-contrast',
            color: '#10b981',
            weight: 4,
            dashArray: '8 6',
            opacity: 0.9,
          }}
        />
      )}

      {/* Evacuation Shelters */}
      {showShelters &&
        (evacuationPlan?.shelters || []).map((s) => {
          const isBest = best?.id === s.id
          return (
            <Marker
              key={s.id}
              position={[s.lat, s.lng]}
              icon={createShelterPin(isBest, s.isUpwindSafe)}
            >
              <Popup>
                <div className="min-w-[200px] space-y-1 text-xs">
                  <p className="text-sm font-extrabold text-slate-900">{s.name}</p>
                  <p className="text-slate-600">{s.area}</p>
                  <p
                    className={`font-bold ${
                      s.isUpwindSafe ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {s.windStatusLabel}
                  </p>
                  <p>
                    Jarak: <b>{s.distFromUser} km</b> (Arah {s.moveDirection}) · ±{s.motorMins} mnt motor / {s.walkMins} mnt jalan
                  </p>
                  <p className="text-slate-500">Kapasitas: {s.capacity}</p>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white"
                  >
                    Rute Google Maps →
                  </a>
                </div>
              </Popup>
            </Marker>
          )
        })}

      {/* Family Radar Pins */}
      {showFamily &&
        familyMembers.map((fam) => (
          <Marker
            key={fam.id}
            position={[fam.lat, fam.lng]}
            icon={createFamilyPin(fam.name, fam.riskLevel)}
          >
            <Popup>
              <div className="min-w-[190px] space-y-1 text-xs">
                <p className="font-extrabold text-slate-900">{fam.name}</p>
                <p className="font-bold text-slate-700">Status: {fam.statusLabel}</p>
                <p className="text-slate-600">{fam.alertReason}</p>
              </div>
            </Popup>
          </Marker>
        ))}

      {/* Subtle highlight ring around best shelter */}
      {showShelters && best && (
        <CircleMarker
          center={[best.lat, best.lng]}
          radius={14}
          pathOptions={{
            className: 'sigap-map-contrast',
            color: '#ffffff',
            weight: 4,
            fillColor: '#10b981',
            fillOpacity: 0.2,
          }}
        />
      )}
    </>
  )
}
