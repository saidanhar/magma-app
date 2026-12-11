import L from 'leaflet'
import { CircleMarker, Marker, Polygon, Polyline, Popup } from 'react-leaflet'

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
        <div style="display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.4);color:#ffffff;font-size:12px;font-weight:800;">
          ♥
        </div>
        <div style="margin-top:2px;white-space:nowrap;border-radius:5px;background:rgba(15,23,42,0.88);padding:1px 5px;font-size:10px;font-weight:700;color:#ffffff;">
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
        <div style="display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:8px;background:${bg};border:${ring};box-shadow:0 2px 6px rgba(15,23,42,0.35);color:#ffffff;font-size:12px;font-weight:900;">
          ▲
        </div>
        <div style="margin-top:2px;white-space:nowrap;border-radius:5px;background:${bg};padding:1px 5px;font-size:9px;font-weight:800;color:#ffffff;">
          ${label}
        </div>
      </div>
    `,
  })
}

export default function WindEvacuationLayer({
  evacuationPlan,
  userPoint,
  familyMembers = [],
  showWind = true,
  showShelters = true,
  showFamily = true,
}) {
  const best = evacuationPlan?.bestShelter

  return (
    <>
      {/* 1. Volcanic Ash Dispersion Cone */}
      {showWind && evacuationPlan?.ashCone?.length > 2 && (
        <Polygon
          positions={evacuationPlan.ashCone}
          pathOptions={{
            color: '#92400e',
            weight: 2,
            dashArray: '6 5',
            fillColor: '#f59e0b',
            fillOpacity: 0.24,
          }}
        >
          <Popup>
            <div className="text-xs space-y-1">
              <p className="font-extrabold text-amber-950">
                Zona Kerucut Sebaran Abu — G. {evacuationPlan.volcanoName}
              </p>
              <p>
                Angin dari arah <b>{evacuationPlan.windFromLabel}</b> ({evacuationPlan.windSpeedKmh} km/jam).
              </p>
              <p>
                Abu bertiup ke arah <b>{evacuationPlan.plumeToLabel}</b> ({evacuationPlan.plumeBearing}°).
              </p>
              <p className="text-amber-800 font-semibold">
                Hindari rute evakuasi di dalam area kerucut oranye ini.
              </p>
            </div>
          </Popup>
        </Polygon>
      )}

      {/* 2. Safe Wind-Aware Evacuation Route Line */}
      {showShelters && userPoint && best && (
        <Polyline
          positions={[userPoint, [best.lat, best.lng]]}
          pathOptions={{
            color: '#059669',
            weight: 4,
            dashArray: '8 6',
            opacity: 0.9,
          }}
        />
      )}

      {/* 3. Evacuation Shelters */}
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

      {/* 4. Family Radar Pins */}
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
          pathOptions={{ color: '#059669', weight: 2, fillOpacity: 0.08 }}
        />
      )}
    </>
  )
}
