import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Camera, FileText, Flame, MapPin, Plane, Radio, ShieldCheck } from 'lucide-react'
import {
  filterVen,
  filterVona,
  getHelicorders,
  getVarByVolcano,
  getVisualCameras,
  getVolcanoList,
} from '../api/client'
import { getCapVonaByVolcano } from '../api/cap'
import { useAsync } from '../hooks/useAsync'
import { LEVELS } from '../lib/levels'
import LevelBadge, { VonaBadge } from '../components/LevelBadge'
import { DataUnavailable, EmptyState, Loading, Pagination } from '../components/Status'

export default function DetailGunung() {
  const { code } = useParams()
  const upperCode = (code || '').toUpperCase()
  const [tab, setTab] = useState('var')
  const [varPage, setVarPage] = useState(1)

  const list = useAsync(getVolcanoList, [])
  const varReports = useAsync(() => getVarByVolcano(upperCode, varPage), [upperCode, varPage])
  const venList = useAsync(() => filterVen({ code: upperCode }), [upperCode])
  const vonaList = useAsync(() => filterVona({ code: upperCode }), [upperCode])
  const cameras = useAsync(() => getVisualCameras({ volcano_code: upperCode, page: 0, size: 12 }), [upperCode])
  const helicorders = useAsync(() => getHelicorders({ volcano_code: upperCode, page: 0, size: 12 }), [upperCode])

  const volcano = Array.isArray(list.data) ? list.data.find((v) => v.ga_code === upperCode) : null
  const capVona = useAsync(
    () => (volcano?.smithsonian_id ? getCapVonaByVolcano(volcano.smithsonian_id) : Promise.resolve(null)),
    [volcano?.smithsonian_id],
  )

  if (list.loading) return <Loading />
  if (list.error) {
    return (
      <div className="space-y-4">
        <Link to="/gunung" className="inline-flex items-center gap-2 text-sm font-bold text-slate-700">
          <ArrowLeft className="h-4 w-4" /> Kembali ke Gunung Api
        </Link>
        <DataUnavailable title="Detail Gunung Api: Data tidak tersedia" error={list.error} onRetry={list.reload} />
      </div>
    )
  }

  if (!volcano) {
    return (
      <div className="space-y-4">
        <Link to="/gunung" className="inline-flex items-center gap-2 text-sm font-bold text-slate-700">
          <ArrowLeft className="h-4 w-4" /> Kembali ke Gunung Api
        </Link>
        <EmptyState title={`Gunung api ${upperCode} tidak ditemukan`} description="Periksa kembali kode gunung api." />
      </div>
    )
  }

  const levelMeta = LEVELS[volcano.ga_status] || LEVELS[1]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/gunung" className="inline-flex min-h-[40px] items-center gap-2 text-sm font-bold text-slate-700 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Daftar Gunung Api</span>
        </Link>
        <Link
          to={`/peta?lat=${volcano.ga_lat_gapi}&lng=${volcano.ga_lon_gapi}`}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sky-700 px-4 py-2 text-sm font-bold text-white"
        >
          <MapPin className="h-4 w-4" />
          <span>Lihat di Peta</span>
        </Link>
      </div>

      <section className={`rounded-3xl border-2 p-6 ${levelMeta.bg}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">Gunung {volcano.ga_nama_gapi}</h1>
            <p className="mt-1 text-sm font-medium opacity-85">
              {volcano.ga_kab_gapi}, {volcano.ga_prov_gapi} · {volcano.ga_elev_gapi} mdpl
            </p>
          </div>
          <LevelBadge level={volcano.ga_status} />
        </div>

        <div className="mt-4 rounded-2xl bg-white/85 p-4 text-sm text-slate-900">
          <p className="flex items-center gap-2 font-extrabold">
            <ShieldCheck className="h-4 w-4 text-sky-700" />
            <span>Arti Status &amp; Langkah Aman:</span>
          </p>
          <p className="mt-1">{levelMeta.meaning} {levelMeta.action}</p>
          <p className="mt-1 text-xs font-semibold text-slate-600">
            Catatan: Radius bahaya resmi mengikuti rekomendasi PVMBG di tiap laporan aktivitas terbaru.
          </p>
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'var', label: 'Laporan Aktivitas (VAR)', icon: FileText },
          { id: 'ven', label: 'Kejadian Letusan (VEN)', icon: Flame },
          { id: 'vona', label: 'VONA & CAP', icon: Plane },
          { id: 'sensors', label: 'CCTV & Seismik', icon: Camera },
        ].map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
                tab === t.id ? 'bg-sky-700 text-white' : 'border border-slate-200 bg-white text-slate-700'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
            </button>
          )
        })}
      </div>

      {tab === 'var' && (
        varReports.loading ? (
          <Loading />
        ) : varReports.error ? (
          <DataUnavailable title="Laporan Aktivitas (VAR): Data tidak tersedia" error={varReports.error} onRetry={varReports.reload} />
        ) : (
          <div className="space-y-3">
            {(varReports.data?.data || []).map((item) => {
              const r = item.laporan_terakhir
              return (
                <div key={r.noticenumber} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
                  <p className="font-mono text-xs text-slate-500">Notice #{r.noticenumber} · {r.tanggal} · {r.dibuat_oleh}</p>
                  <p className="text-sm text-slate-800">{r.visual?.deskripsi}</p>
                  <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-950 whitespace-pre-line">{r.rekomendasi}</div>
                </div>
              )
            })}
            <Pagination meta={varReports.data?.meta} page={varPage} onPageChange={setVarPage} />
          </div>
        )
      )}

      {tab === 'ven' && (
        venList.loading ? (
          <Loading />
        ) : venList.error ? (
          <DataUnavailable title="Kejadian Letusan (VEN): Data tidak tersedia" error={venList.error} onRetry={venList.reload} />
        ) : (venList.data?.data || []).length === 0 ? (
          <EmptyState icon={Flame} title="Tidak ada data letusan" description="Belum ada catatan letusan tercatat." />
        ) : (
          <div className="space-y-3">
            {venList.data.data.map((ven) => (
              <div key={ven.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
                <p className="font-bold text-slate-900">{ven.local_datetime} {ven.time_zone}</p>
                <p className="text-sm text-slate-700">{ven.deskripsi?.visual}</p>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'vona' && (
        <div className="space-y-4">
          {capVona.data && (
            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-900">
                  <Radio className="h-4 w-4" /> CAP XML Terkini (Publik)
                </span>
                <VonaBadge code={capVona.data.params?.aviation_color_code} />
              </div>
              <p className="font-bold text-slate-900">{capVona.data.headline}</p>
              <p className="text-sm text-slate-700">{capVona.data.description}</p>
            </div>
          )}
          {vonaList.error && (
            <DataUnavailable title="Riwayat VONA: Data tidak tersedia" error={vonaList.error} onRetry={vonaList.reload} />
          )}
        </div>
      )}

      {tab === 'sensors' && (
        <div className="space-y-4">
          {cameras.error && <DataUnavailable title="Kamera CCTV: Data tidak tersedia" error={cameras.error} />}
          {helicorders.error && <DataUnavailable title="Seismik Helicorder: Data tidak tersedia" error={helicorders.error} />}
          <div className="grid gap-4 md:grid-cols-2">
            {(cameras.data?.data?.data || []).map((cam) => (
              <div key={cam.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <img src={cam.urls?.[0]} alt={cam.id} className="aspect-video w-full bg-slate-900 object-cover" />
                <p className="p-3 text-xs font-bold">{cam.station} · {cam.sensor}</p>
              </div>
            ))}
            {(helicorders.data?.data?.data || []).map((h) => (
              <div key={h.scnl} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <img src={h.preview?.url} alt={h.scnl} className="w-full" />
                <p className="p-3 font-mono text-xs font-bold">{h.scnl}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
