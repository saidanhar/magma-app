import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Camera, ExternalLink, FileText, Flame, MapPin, Plane, Radio, Search, ShieldCheck } from 'lucide-react'
import {
  filterVar,
  filterVen,
  filterVona,
  getHelicorderDetail,
  getHelicorders,
  getVarByVolcano,
  getVarDetail,
  getVenDetail,
  getVisualCameras,
  getVisualDetail,
  getVolcanoList,
  getVonaDetail,
} from '../api/client'
import { getCapVonaByVolcano } from '../api/cap'
import { useAsync } from '../hooks/useAsync'
import { LEVELS, formatDateTime } from '../lib/levels'
import LevelBadge, { VonaBadge } from '../components/LevelBadge'
import { DataUnavailable, EmptyState, Loading, Modal, Pagination } from '../components/Status'

export default function DetailGunung() {
  const { code } = useParams()
  const upperCode = (code || '').toUpperCase()
  const [tab, setTab] = useState('var')
  const [varPage, setVarPage] = useState(1)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [filterApplied, setFilterApplied] = useState(false)
  const [modalContent, setModalContent] = useState(null)
  const [actionError, setActionError] = useState(null)

  const list = useAsync(getVolcanoList, [])
  const varReports = useAsync(
    () =>
      filterApplied
        ? filterVar({ code: upperCode, start_date: startDate, end_date: endDate, page: varPage })
        : getVarByVolcano(upperCode, varPage),
    [upperCode, varPage, filterApplied, startDate, endDate],
  )
  const venList = useAsync(() => filterVen({ code: upperCode }), [upperCode])
  const vonaList = useAsync(() => filterVona({ code: upperCode }), [upperCode])
  const cameras = useAsync(() => getVisualCameras({ volcano_code: upperCode, page: 0, size: 12 }), [upperCode])
  const helicorders = useAsync(() => getHelicorders({ volcano_code: upperCode, page: 0, size: 12 }), [upperCode])

  const volcano = Array.isArray(list.data) ? list.data.find((v) => v.ga_code === upperCode) : null
  const capVona = useAsync(
    () => (volcano?.smithsonian_id ? getCapVonaByVolcano(volcano.smithsonian_id) : Promise.resolve(null)),
    [volcano?.smithsonian_id],
  )

  const openModalSafe = async (loader) => {
    setActionError(null)
    try {
      const content = await loader()
      setModalContent(content)
    } catch (err) {
      setActionError(err)
    }
  }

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
        <Link to="/gunung" className="glass-pill inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3 text-sm font-bold text-slate-700">
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Daftar Gunung Api</span>
        </Link>
        <Link
          to={`/peta?lat=${volcano.ga_lat_gapi}&lng=${volcano.ga_lon_gapi}`}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-700 px-4 py-2 text-sm font-bold text-white shadow-md shadow-sky-600/20"
        >
          <MapPin className="h-4 w-4" />
          <span>Lihat di Peta</span>
        </Link>
      </div>

      <section className={`rounded-3xl border-2 p-6 backdrop-blur-xl ${levelMeta.bg}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">Gunung {volcano.ga_nama_gapi} ({volcano.ga_code})</h1>
            <p className="mt-1 text-sm font-medium opacity-85">
              {volcano.ga_kab_gapi}, {volcano.ga_prov_gapi} · {volcano.ga_elev_gapi} mdpl · Kota Terdekat: {volcano.ga_koter_gapi}
            </p>
            <p className="mt-1 font-mono text-xs opacity-75">
              Koordinat: {volcano.ga_lat_gapi}, {volcano.ga_lon_gapi} · Smithsonian ID: {volcano.smithsonian_id || '-'} · Sejak: {volcano.since?.date || '-'}
            </p>
          </div>
          <LevelBadge level={volcano.ga_status} />
        </div>

        <div className="mt-4 rounded-2xl border border-white/80 bg-white/85 p-4 text-sm text-slate-900">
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
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-4 py-2 text-sm font-bold ${
                tab === t.id ? 'bg-gradient-to-r from-sky-600 to-blue-700 text-white' : 'glass-pill text-slate-700'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
            </button>
          )
        })}
      </div>

      {tab === 'var' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setVarPage(1)
              setFilterApplied(true)
            }}
            className="glass-card flex flex-wrap items-end gap-3 rounded-3xl p-4"
          >
            <div>
              <label className="block text-xs font-bold text-slate-600">Dari Tanggal</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-1 min-h-[40px] rounded-xl border border-white/80 bg-white/80 px-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Sampai Tanggal</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="mt-1 min-h-[40px] rounded-xl border border-white/80 bg-white/80 px-3 text-sm" />
            </div>
            <button type="submit" className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-sky-700 px-4 text-xs font-bold text-white">
              <Search className="h-3.5 w-3.5" /> Filter VAR
            </button>
            {filterApplied && (
              <button
                type="button"
                onClick={() => {
                  setStartDate('')
                  setEndDate('')
                  setFilterApplied(false)
                }}
                className="glass-pill min-h-[40px] rounded-xl px-3 text-xs font-bold"
              >
                Reset
              </button>
            )}
          </form>

          {varReports.loading ? (
            <Loading />
          ) : varReports.error ? (
            <DataUnavailable title="Laporan Aktivitas (VAR): Data tidak tersedia" error={varReports.error} onRetry={varReports.reload} />
          ) : (
            <div className="space-y-3">
              {(varReports.data?.data || []).map((item) => {
                const r = item.laporan_terakhir
                return (
                  <div key={r.noticenumber} className="glass-card rounded-3xl p-5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-mono text-xs text-slate-500">Notice #{r.noticenumber} · {r.tanggal} · {r.dibuat_oleh}</p>
                      <button
                        onClick={() => openModalSafe(async () => ({ kind: 'var', data: await getVarDetail(upperCode, r.noticenumber) }))}
                        className="glass-pill rounded-xl px-3 py-1.5 text-xs font-bold"
                      >
                        Detail Lengkap VAR
                      </button>
                    </div>
                    <p className="text-sm text-slate-800">{r.visual?.deskripsi}</p>
                    <div className="rounded-2xl bg-amber-50/90 p-3 text-xs text-amber-950 whitespace-pre-line">{r.rekomendasi}</div>
                  </div>
                )
              })}
              <Pagination meta={varReports.data?.meta} page={varPage} onPageChange={setVarPage} />
            </div>
          )}
        </div>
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
              <div key={ven.id} className="glass-card rounded-3xl p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-slate-900">{ven.local_datetime} {ven.time_zone}</p>
                  <button
                    onClick={() => openModalSafe(async () => ({ kind: 'ven', data: (await getVenDetail(ven.id)).data }))}
                    className="glass-pill rounded-xl px-3 py-1.5 text-xs font-bold"
                  >
                    Detail Letusan
                  </button>
                </div>
                <p className="text-sm text-slate-700">{ven.deskripsi?.visual}</p>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'vona' && (
        <div className="space-y-4">
          {capVona.data && (
            <div className="glass-card rounded-3xl border border-sky-200/80 bg-sky-50/75 p-5 space-y-2">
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
          {(vonaList.data?.data || []).map((vona) => (
            <div key={vona.uuid} className="glass-card rounded-3xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-mono text-xs text-slate-500">{vona.noticenumber} · {vona.issued_utc}</p>
                <div className="flex items-center gap-2">
                  <VonaBadge code={vona.cu_code} />
                  <button
                    onClick={() => openModalSafe(async () => ({ kind: 'vona', data: (await getVonaDetail(vona.uuid)).data }))}
                    className="glass-pill rounded-xl px-3 py-1.5 text-xs font-bold"
                  >
                    Detail VONA
                  </button>
                </div>
              </div>
              <p className="text-sm text-slate-800">{vona.description}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'sensors' && (
        <div className="space-y-4">
          {cameras.error && <DataUnavailable title="Kamera CCTV: Data tidak tersedia" error={cameras.error} />}
          {helicorders.error && <DataUnavailable title="Seismik Helicorder: Data tidak tersedia" error={helicorders.error} />}
          <div className="grid gap-4 md:grid-cols-2">
            {(cameras.data?.data?.data || []).map((cam) => (
              <div key={cam.id} className="glass-card overflow-hidden rounded-3xl">
                <img src={cam.urls?.[0]} alt={cam.id} referrerPolicy="no-referrer" className="aspect-video w-full bg-slate-900 object-cover" />
                <div className="flex items-center justify-between p-3">
                  <p className="text-xs font-bold">{cam.station} · {cam.sensor} · {formatDateTime(cam.captured_at)}</p>
                  <button onClick={() => openModalSafe(async () => ({ kind: 'cctv', data: (await getVisualDetail(cam.id)).data }))} className="glass-pill rounded-xl px-2.5 py-1 text-xs font-bold">
                    Perbesar
                  </button>
                </div>
              </div>
            ))}
            {(helicorders.data?.data?.data || []).map((h) => (
              <div key={h.scnl} className="glass-card overflow-hidden rounded-3xl">
                <img src={h.preview?.url} alt={h.scnl} referrerPolicy="no-referrer" className="w-full" />
                <div className="flex items-center justify-between p-3">
                  <p className="font-mono text-xs font-bold">{h.scnl}</p>
                  <button onClick={() => openModalSafe(async () => ({ kind: 'seismik', data: (await getHelicorderDetail(h.scnl)).data }))} className="glass-pill rounded-xl px-2.5 py-1 text-xs font-bold">
                    Ukuran Penuh
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {actionError && <DataUnavailable title="Detail tidak tersedia" error={actionError} />}

      <Modal open={Boolean(modalContent)} onClose={() => setModalContent(null)} title="Detail Laporan Resmi PVMBG">
        {modalContent?.kind === 'var' && (
          <div className="space-y-3 text-sm">
            {modalContent.data.laporan_terakhir?.visual?.foto && (
              <img src={modalContent.data.laporan_terakhir.visual.foto} alt="Visual VAR" referrerPolicy="no-referrer" className="aspect-video w-full rounded-2xl object-cover" />
            )}
            <p>{modalContent.data.laporan_terakhir?.visual?.deskripsi}</p>
            <p>{modalContent.data.laporan_terakhir?.klimatologi?.deskripsi}</p>
            <ul className="list-disc pl-5 text-xs">
              {(modalContent.data.laporan_terakhir?.gempa?.deskripsi || []).map((g, i) => <li key={i}>{g}</li>)}
            </ul>
            <div className="rounded-xl bg-amber-50 p-3 text-xs whitespace-pre-line">{modalContent.data.laporan_terakhir?.rekomendasi}</div>
            {modalContent.data.share?.url && (
              <a href={modalContent.data.share.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-sky-700">
                <ExternalLink className="h-3.5 w-3.5" /> Buka di MAGMA
              </a>
            )}
          </div>
        )}
        {modalContent?.kind === 'ven' && (
          <div className="space-y-3 text-sm">
            <p className="text-xs text-slate-500">
              {modalContent.data?.local_datetime} {modalContent.data?.time_zone} · {modalContent.data?.tingkat_aktivitas} · Pelapor: {modalContent.data?.pelapor}
            </p>
            {modalContent.data?.foto && <img src={modalContent.data.foto} alt="Letusan" referrerPolicy="no-referrer" className="aspect-video w-full rounded-2xl object-cover" />}
            <p>{modalContent.data?.deskripsi?.visual}</p>
            <p className="text-xs text-slate-600">{modalContent.data?.deskripsi?.instrumental}</p>
            <div className="rounded-xl bg-amber-50 p-3 text-xs whitespace-pre-line">{modalContent.data?.rekomendasi}</div>
            {modalContent.data?.share?.url && (
              <a href={modalContent.data.share.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-sky-700">
                <ExternalLink className="h-3.5 w-3.5" /> Buka di MAGMA
              </a>
            )}
          </div>
        )}
        {modalContent?.kind === 'vona' && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <p className="font-extrabold">Notice #{modalContent.data?.noticenumber}</p>
              <VonaBadge code={modalContent.data?.cu_code} />
            </div>
            <p className="font-bold">{modalContent.data?.vas}</p>
            <p>{modalContent.data?.description}</p>
            {modalContent.data?.remarks && <p className="text-xs text-slate-600">Remarks: {modalContent.data.remarks}</p>}
            <dl className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-50 p-3 text-xs">
              <div><dt className="text-slate-500">Issued UTC</dt><dd className="font-mono">{modalContent.data?.issued_utc || modalContent.data?.issued}</dd></div>
              <div><dt className="text-slate-500">Tinggi Abu ASL/Summit</dt><dd className="font-bold">{modalContent.data?.vch_asl}m / {modalContent.data?.vch_summit}m</dd></div>
            </dl>
            {modalContent.data?.share?.url && (
              <a href={modalContent.data.share.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-sky-700">
                <ExternalLink className="h-3.5 w-3.5" /> Buka di MAGMA
              </a>
            )}
          </div>
        )}
        {modalContent?.kind === 'cctv' && (
          <div className="space-y-3">
            {(modalContent.data?.urls || []).map((u, idx) => (
              <img key={idx} src={u} alt={`${modalContent.data?.id}-${idx}`} referrerPolicy="no-referrer" className="w-full rounded-2xl" />
            ))}
            <p className="text-xs text-slate-600">
              Stasiun: {modalContent.data?.station || '-'} · Sensor: {modalContent.data?.sensor || '-'} · Diambil: {formatDateTime(modalContent.data?.captured_at)} · Hit: {modalContent.data?.hit ?? 0}
            </p>
          </div>
        )}
        {modalContent?.kind === 'seismik' && (
          <div className="space-y-3">
            <img src={modalContent.data?.preview?.url} alt={modalContent.data?.scnl} referrerPolicy="no-referrer" className="w-full rounded-2xl" />
            <p className="font-mono text-xs text-slate-600">
              SCNL: {modalContent.data?.scnl} · Stasiun: {modalContent.data?.station} · Channel: {modalContent.data?.channel} · Network: {modalContent.data?.network} · Hit: {modalContent.data?.hit ?? 0}
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}
