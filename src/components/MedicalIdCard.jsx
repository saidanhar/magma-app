import { useState } from 'react'
import { Edit3, HeartPulse, PhoneCall, Save, ShieldAlert, UserCheck, X } from 'lucide-react'
import { useSigap } from '../context/useSigap'

const BLOOD_TYPES = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'Belum Tahu']

export default function MedicalIdCard({ activeLevel = 1, forceShowEditor = false, onCloseEditor }) {
  const { medicalId, updateMedicalId } = useSigap()
  const [editing, setEditing] = useState(forceShowEditor)
  const [form, setForm] = useState(medicalId)

  const isAlertLevel = Number(activeLevel) >= 3
  const showCard = isAlertLevel && medicalId.enabled

  const openEditor = () => {
    setForm(medicalId)
    setEditing(true)
  }

  const handleSave = (e) => {
    e.preventDefault()
    updateMedicalId({
      ...form,
      enabled: true,
    })
    setEditing(false)
    onCloseEditor?.()
  }

  const cleanPhone = String(medicalId.emergencyContact || '').replace(/[^\d+]/g, '')

  if (!showCard && !editing && !forceShowEditor) {
    return null
  }

  return (
    <section
      className={`rounded-3xl border-2 p-5 shadow-md sm:p-6 ${
        isAlertLevel
          ? 'border-amber-400 bg-slate-950 text-white'
          : 'border-sky-300 bg-white text-slate-900'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              isAlertLevel ? 'bg-rose-600 text-white' : 'bg-rose-100 text-rose-700'
            }`}
          >
            <HeartPulse className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[11px] font-extrabold uppercase ${
                  isAlertLevel ? 'bg-amber-400 text-slate-950' : 'bg-rose-100 text-rose-900'
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Kartu Identitas Medis Darurat (Tim SAR / Relawan)</span>
              </span>
            </div>
            <h3 className="mt-1.5 text-lg font-extrabold sm:text-xl">
              {medicalId.name || 'Identitas Medis Lansia / Rentan'}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!editing ? (
            <button
              type="button"
              onClick={openEditor}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                isAlertLevel
                  ? 'bg-white/15 text-white hover:bg-white/25'
                  : 'border border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100'
              }`}
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Ubah Data Medis</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setEditing(false)
                onCloseEditor?.()
              }}
              className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold ${
                isAlertLevel
                  ? 'bg-white/15 text-white'
                  : 'border border-slate-200 bg-slate-100 text-slate-700'
              }`}
            >
              <X className="h-4 w-4" />
              <span>Tutup</span>
            </button>
          )}
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="mt-4 space-y-3 rounded-2xl bg-slate-100 p-4 text-slate-900">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">Nama Lengkap &amp; Usia</label>
              <input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Mis. Ibu Siti Aminah (68 thn)"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">Golongan Darah</label>
              <select
                value={form.bloodType}
                onChange={(e) => setForm((f) => ({ ...f, bloodType: e.target.value }))}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold"
              >
                {BLOOD_TYPES.map((bt) => (
                  <option key={bt} value={bt}>{bt}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Riwayat Penyakit Bawaan / Alergi
              </label>
              <input
                value={form.conditions}
                onChange={(e) => setForm((f) => ({ ...f, conditions: e.target.value }))}
                placeholder="Mis. Asma, Jantung, Hipertensi"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                Nomor Kontak Keluarga / Darurat
              </label>
              <input
                value={form.emergencyContact}
                onChange={(e) => setForm((f) => ({ ...f, emergencyContact: e.target.value }))}
                placeholder="Mis. 081234567890 (Anak)"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">Catatan Obat / Kebutuhan Khusus</label>
            <input
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Mis. Membawa inhaler salbutamol & membutuhkan kursi roda"
              className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
              <input
                type="checkbox"
                checked={form.enabled}
                onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))}
              />
              <span>Tampilkan otomatis saat Level Siaga (3) atau Awas (4)</span>
            </label>

            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-sky-700 px-5 text-sm font-extrabold text-white hover:bg-sky-600"
            >
              <Save className="h-4 w-4" />
              <span>Simpan Kartu Medis</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <div
            className={`rounded-2xl p-3.5 ${
              isAlertLevel ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-950'
            }`}
          >
            <p className="text-[11px] font-extrabold uppercase opacity-85">Golongan Darah</p>
            <p className="mt-1 text-2xl font-extrabold">{medicalId.bloodType || '-'}</p>
          </div>

          <div
            className={`rounded-2xl p-3.5 sm:col-span-2 ${
              isAlertLevel ? 'bg-slate-900 ring-1 ring-amber-400/50' : 'bg-slate-50'
            }`}
          >
            <p className={`text-[11px] font-extrabold uppercase ${isAlertLevel ? 'text-amber-300' : 'text-slate-500'}`}>
              Riwayat Penyakit Bawaan &amp; Catatan
            </p>
            <p className="mt-1 text-sm font-extrabold">
              {medicalId.conditions || 'Tidak ada riwayat tercatat'}
            </p>
            {medicalId.notes && (
              <p className={`mt-1 text-xs ${isAlertLevel ? 'text-slate-300' : 'text-slate-600'}`}>
                {medicalId.notes}
              </p>
            )}
          </div>

          <div
            className={`flex flex-col justify-between rounded-2xl p-3.5 ${
              isAlertLevel ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-950'
            }`}
          >
            <div>
              <p className="text-[11px] font-extrabold uppercase opacity-85">Kontak Keluarga</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-extrabold">
                <UserCheck className="h-4 w-4 shrink-0" />
                <span>{medicalId.emergencyContact || '-'}</span>
              </p>
            </div>
            {cleanPhone && (
              <a
                href={`tel:${cleanPhone}`}
                className={`mt-2 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl px-3 py-1 text-xs font-extrabold ${
                  isAlertLevel ? 'bg-white text-emerald-900' : 'bg-emerald-700 text-white'
                }`}
              >
                <PhoneCall className="h-3.5 w-3.5" />
                <span>Hubungi Kontak</span>
              </a>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
