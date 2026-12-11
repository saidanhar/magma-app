import { distanceKm } from '../lib/windRouting'
import { ACTIVE_VOLCANOES_38, PROVINCES_38 } from './volcano38Data'

const STORAGE_WATCHLIST = 'sigap_watchlist_v1'
const STORAGE_HISTORY = 'sigap_loc_history_v1'

export const FALLBACK_VOLCANOES = ACTIVE_VOLCANOES_38

export const FALLBACK_BMKG = {
  available: true,
  isFallback: true,
  source: 'BMKG (Simulasi/Cadangan Lokal)',
  fetchedAt: '2026-12-11T17:30:00+07:00',
  latest: {
    Tanggal: '11 Des 2026',
    Jam: '23:14:22 WIB',
    DateTime: '2026-12-11T16:14:22+00:00',
    Coordinates: '-8.42,110.18',
    Lintang: '8.42 LS',
    Bujur: '110.18 BT',
    Magnitude: '4.8',
    Kedalaman: '18 km',
    Wilayah: '62 km BaratDaya BANTUL-DIY',
    Potensi: 'Tidak berpotensi TSUNAMI',
    Dirasakan: 'II–III Bantul, II Sleman, II Kulon Progo',
    Shakemap: '',
  },
  felt: [
    {
      Tanggal: '11 Des 2026',
      Jam: '23:14:22 WIB',
      DateTime: '2026-12-11T16:14:22+00:00',
      Coordinates: '-8.42,110.18',
      Magnitude: '4.8',
      Kedalaman: '18 km',
      Wilayah: '62 km BaratDaya BANTUL-DIY',
      Potensi: 'Tidak berpotensi TSUNAMI',
      Dirasakan: 'II–III Bantul, II Sleman',
    },
    {
      Tanggal: '11 Des 2026',
      Jam: '14:05:11 WIB',
      DateTime: '2026-12-11T07:05:11+00:00',
      Coordinates: '-0.52,100.12',
      Magnitude: '4.3',
      Kedalaman: '12 km',
      Wilayah: '28 km BaratDaya PARIAMAN-SUMBAR',
      Potensi: 'Tidak berpotensi TSUNAMI',
      Dirasakan: 'III Pariaman, II Bukittinggi',
    },
    {
      Tanggal: '10 Des 2026',
      Jam: '19:42:08 WIB',
      DateTime: '2026-12-10T12:42:08+00:00',
      Coordinates: '-7.81,107.15',
      Magnitude: '5.1',
      Kedalaman: '24 km',
      Wilayah: '89 km BaratDaya KAB-SUKABUMI-JABAR',
      Potensi: 'Tidak berpotensi TSUNAMI',
      Dirasakan: 'III Pelabuhanratu, II Garut',
    },
  ],
  strong: [
    {
      Tanggal: '10 Des 2026',
      Jam: '19:42:08 WIB',
      DateTime: '2026-12-10T12:42:08+00:00',
      Coordinates: '-7.81,107.15',
      Magnitude: '5.1',
      Kedalaman: '24 km',
      Wilayah: '89 km BaratDaya KAB-SUKABUMI-JABAR',
      Potensi: 'Tidak berpotensi TSUNAMI',
    },
    {
      Tanggal: '09 Des 2026',
      Jam: '06:18:45 WIB',
      DateTime: '2026-12-08T23:18:45+00:00',
      Coordinates: '1.35,126.92',
      Magnitude: '5.4',
      Kedalaman: '35 km',
      Wilayah: '74 km BaratLaut HALMAHERABARAT-MALUT',
      Potensi: 'Tidak berpotensi TSUNAMI',
    },
  ],
}

function makeCameraSvg(name, mode) {
  const bg = mode === 'Thermal' ? '#1e1b4b' : '#0f172a'
  const glow = mode === 'Thermal' ? '#f97316' : '#94a3b8'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
    <rect width="640" height="360" fill="${bg}"/>
    <path d="M0 310 L210 140 L320 175 L430 135 L640 310 L640 360 L0 360 Z" fill="#1e293b"/>
    <ellipse cx="320" cy="140" rx="58" ry="26" fill="${glow}" opacity="0.5"/>
    <path d="M295 160 Q285 95 335 70 Q380 80 355 155 Z" fill="#cbd5e1" opacity="0.45"/>
    <rect x="18" y="18" width="230" height="32" rx="8" fill="#000000" opacity="0.55"/>
    <text x="30" y="39" fill="#ffffff" font-family="monospace" font-size="14" font-weight="bold">PVMBG ${mode.toUpperCase()} · ${name}</text>
  </svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function makeHelicorderSvg(scnl) {
  const lines = [60, 110, 160, 210, 260]
    .map((y, idx) => {
      let d = `M 20 ${y}`
      for (let x = 25; x <= 620; x += 12) {
        const amp = (idx === 2 && x > 220 && x < 340) ? 16 : 3
        const dy = Math.sin(x * 0.4 + idx) * amp
        d += ` L ${x} ${(y + dy).toFixed(1)}`
      }
      return `<path d="${d}" stroke="#0284c7" stroke-width="1.6" fill="none"/>`
    })
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 320">
    <rect width="640" height="320" fill="#ffffff"/>
    <text x="20" y="28" fill="#0f172a" font-family="monospace" font-size="14" font-weight="bold">SEISMOGRAF HELICORDER · ${scnl}</text>
    ${lines}
  </svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

const FALLBACK_VAR = [
  {
    gunung_api: { code: 'MAR', nama: 'Marapi', status: 3 },
    laporan_terakhir: {
      noticenumber: '20261211-MAR-01',
      tanggal: '2026-12-11',
      dibuat_oleh: 'Pos PGA Bukittinggi (PVMBG)',
      visual: {
        deskripsi: 'Gunung api terlihat jelas hingga kabut 0-II. Teramati asap kawah utama berwarna putih dengan intensitas sedang tinggi sekitar 250 meter di atas puncak.',
      },
      klimatologi: {
        deskripsi: 'Cuaca cerah hingga berawan, angin bertiup lemah hingga sedang ke arah timur laut dan selatan. Suhu udara sekitar 19-24°C.',
      },
      rekomendasi: '1. Masyarakat di sekitar G. Marapi tidak diperbolehkan memasuki radius 4,5 km dari pusat erupsi.\n2. Waspadai potensi lahar dingin di sungai berhulu puncak saat hujan lebat.\n3. Gunakan masker jika terjadi hujan abu vulkanik.',
    },
  },
  {
    gunung_api: { code: 'MER', nama: 'Merapi', status: 3 },
    laporan_terakhir: {
      noticenumber: '20261211-MER-01',
      tanggal: '2026-12-11',
      dibuat_oleh: 'BPPTKG Yogyakarta (PVMBG)',
      visual: {
        deskripsi: 'Asap kawah bertekanan lemah teramati berwarna putih dengan intensitas sedang dan tinggi 100 m di atas puncak. Teramati guguran lava ke arah barat daya sejauh 1.400 meter.',
      },
      klimatologi: {
        deskripsi: 'Cuaca cerah hingga mendung. Angin bertiup lemah ke arah selatan dan barat daya.',
      },
      rekomendasi: 'Potensi bahaya saat ini berupa guguran lava dan awanpanas pada sektor selatan-barat daya sejauh maksimal 5-7 km. Masyarakat agar tidak melakukan kegiatan di daerah potensi bahaya.',
    },
  },
  {
    gunung_api: { code: 'LWO', nama: 'Lewotobi Laki-Laki', status: 4 },
    laporan_terakhir: {
      noticenumber: '20261211-LWO-02',
      tanggal: '2026-12-11',
      dibuat_oleh: 'Pos PGA Pululera (PVMBG)',
      visual: {
        deskripsi: 'Teramati kolom abu kelabu tebal mencapai 1.200 meter di atas puncak condong ke arah barat daya.',
      },
      klimatologi: {
        deskripsi: 'Angin sedang ke arah barat daya dan barat.',
      },
      rekomendasi: 'Masyarakat di sekitar G. Lewotobi Laki-Laki dan wisatawan tidak melakukan aktivitas dalam radius 7 km dari pusat erupsi serta mematuhi arahan BPBD setempat.',
    },
  },
  {
    gunung_api: { code: 'SMR', nama: 'Semeru', status: 3 },
    laporan_terakhir: {
      noticenumber: '20261211-SMR-01',
      tanggal: '2026-12-11',
      dibuat_oleh: 'Pos PGA Gunung Sawur (PVMBG)',
      visual: {
        deskripsi: 'Terjadi letusan dengan tinggi kolom abu 700 meter di atas puncak berwarna putih hingga kelabu condong ke arah utara.',
      },
      klimatologi: {
        deskripsi: 'Cuaca berawan, angin lemah ke arah utara.',
      },
      rekomendasi: 'Tidak beraktivitas di sektor tenggara sepanjang Besuk Kobokan sejauh 8 km dari puncak dan tidak beraktivitas pada jarak 500 meter dari tepi sungai.',
    },
  },
]

const FALLBACK_VEN = [
  {
    id: 'ven-mar-20261211',
    ga_code: 'MAR',
    nama_gunung_api: 'Marapi',
    local_datetime: '2026-12-11 16:45:00',
    time_zone: 'WIB',
    deskripsi: {
      visual: 'Terjadi erupsi G. Marapi dengan tinggi kolom abu teramati ± 600 m di atas puncak (± 3.491 m di atas permukaan laut) condong ke arah barat daya.',
    },
    rekomendasi: 'Masyarakat di sekitar G. Marapi agar menjauhi radius 4,5 km dari Kawah Verbeek dan menggunakan masker apabila terjadi hujan abu.',
  },
  {
    id: 'ven-lwo-20261211',
    ga_code: 'LWO',
    nama_gunung_api: 'Lewotobi Laki-Laki',
    local_datetime: '2026-12-11 11:20:00',
    time_zone: 'WITA',
    deskripsi: {
      visual: 'Terjadi erupsi G. Lewotobi Laki-Laki dengan tinggi kolom abu teramati ± 1.200 m di atas puncak berwarna kelabu dengan intensitas tebal ke arah barat daya.',
    },
    rekomendasi: 'Jauhi radius bahaya 7 km dan waspadai potensi banjir lahar hujan.',
  },
  {
    id: 'ven-smr-20261210',
    ga_code: 'SMR',
    nama_gunung_api: 'Semeru',
    local_datetime: '2026-12-10 08:15:00',
    time_zone: 'WIB',
    deskripsi: {
      visual: 'Erupsi G. Semeru menghasilkan kolom letusan setinggi ± 800 m di atas puncak berwarna putih hingga kelabu.',
    },
    rekomendasi: 'Waspadai awan panas guguran dan lahar di sepanjang aliran sungai yang berhulu di puncak G. Semeru.',
  },
]

const FALLBACK_VONA = [
  {
    uuid: 'vona-lwo-01',
    ga_code: 'LWO',
    volcano: 'Lewotobi Laki-Laki',
    noticenumber: '20261211/0320Z',
    issued_utc: '2026-12-11 03:20 UTC',
    cu_code: 'RED',
    description: 'Continuous volcanic ash emission observed up to FL100 (3000 m), moving SW at 15 kt.',
    remarks: 'Alert Level IV (Awas). Aviation routes near Flores Timur advised to avoid ash plume.',
  },
  {
    uuid: 'vona-mar-01',
    ga_code: 'MAR',
    volcano: 'Marapi',
    noticenumber: '20261211/0945Z',
    issued_utc: '2026-12-11 09:45 UTC',
    cu_code: 'ORANGE',
    description: 'Volcanic ash cloud observed up to 11.400 ft (3491 m) above sea level, drifting SW.',
    remarks: 'Status Siaga (Level III).',
  },
  {
    uuid: 'vona-ibu-01',
    ga_code: 'IBU',
    volcano: 'Ibu',
    noticenumber: '20261210/2210Z',
    issued_utc: '2026-12-10 22:10 UTC',
    cu_code: 'ORANGE',
    description: 'Discrete ash emission reached 900 m above summit moving toward NW.',
    remarks: 'Status Siaga (Level III).',
  },
]

const FALLBACK_EARTHQUAKES = [
  {
    id: 'eq-pvmbg-1',
    judul: 'Kajian Geologi Gempabumi Bantul — D.I. Yogyakarta M 4.8',
    magnitude: 4.8,
    kedalaman: 18,
    latitude: -8.42,
    longitude: 110.18,
    local_datetime: '2026-12-11 23:14:22',
    time_zone: 'WIB',
    kota_terdekat: 'Bantul, DI Yogyakarta',
    berpotensi_tsunami: false,
    lokasi: '62 km BaratDaya Bantul',
    deskripsi: '<p>Gempabumi dangkal akibat aktivitas sesar aktif di zona lepas pantai selatan Jawa dengan mekanisme sesar naik miring. Berdasarkan lokasi dan kedalaman, gempa ini <strong>tidak memicu tsunami</strong>.</p>',
    rekomendasi: '<p>Masyarakat diimbau tetap tenang, periksa struktur bangunan rumah sebelum kembali masuk, dan waspadai potensi gempa susulan berkekuatan lebih kecil.</p>',
  },
  {
    id: 'eq-pvmbg-2',
    judul: 'Tanggapan Gempabumi Sukabumi — Jawa Barat M 5.1',
    magnitude: 5.1,
    kedalaman: 24,
    latitude: -7.81,
    longitude: 107.15,
    local_datetime: '2026-12-10 19:42:08',
    time_zone: 'WIB',
    kota_terdekat: 'Sukabumi, Jawa Barat',
    berpotensi_tsunami: false,
    lokasi: '89 km BaratDaya Kab. Sukabumi',
    deskripsi: '<p>Kejadian gempa berasal dari zona subduksi Lempeng Indo-Australia di selatan Jawa Barat. Guncangan dirasakan ringan–sedang di pesisir Sukabumi dan Cianjur Selatan.</p>',
    rekomendasi: '<p>Tetap waspada terhadap lereng tebing yang labil di kawasan selatan Jawa Barat saat hujan deras.</p>',
  },
]

const FALLBACK_GROUND_MOVEMENTS = [
  {
    id: 'gm-1',
    judul: 'Laporan Tanggapan Gerakan Tanah di Kec. Cugenang, Kab. Cianjur',
    kecamatan: 'Cugenang',
    kabupaten_kota: 'Kab. Cianjur',
    provinsi: 'Jawa Barat',
    province_id: '32',
    city_id: '3203',
    local_datetime: '2026-12-10 15:20:00',
    time_zone: 'WIB',
    pelapor: 'Tim Tanggap Darurat PVMBG',
    latitude: -6.794,
    longitude: 107.078,
    deskripsi: 'Gerakan tanah tipe rayapan dan longsoran bahan rombakan pada lereng curam setelah curah hujan tinggi selama 3 hari berturut-turut.',
    rekomendasi: ['<p>Evakuasi sementara warga yang bermukim tepat di kaki tebing dengan kemiringan &gt; 30° saat hujan lebat berlangsung.</p><p>Perbaiki saluran drainase lereng agar tidak menginfiltrasi bidang gelincir.</p>'],
  },
  {
    id: 'gm-2',
    judul: 'Pemeriksaan Lahan Retakan Tanah di Kec. Sungai Pua, Kab. Agam',
    kecamatan: 'Sungai Pua',
    kabupaten_kota: 'Kab. Agam',
    provinsi: 'Sumatera Barat',
    province_id: '13',
    city_id: '1306',
    local_datetime: '2026-12-09 10:15:00',
    time_zone: 'WIB',
    pelapor: 'Pos Pengamatan PVMBG Sumatera Barat',
    latitude: -0.341,
    longitude: 100.435,
    deskripsi: 'Ditemukan retakan memanjang di jalur aliran sungai berhulu G. Marapi yang berpotensi memicu aliran lahar hujan bila curah hujan intensif.',
    rekomendasi: ['<p>Jauhi sempadan sungai berhulu G. Marapi saat mendung pekat di bagian puncak.</p>'],
  },
]

const FALLBACK_PRESS = [
  {
    id: 'pr-1',
    letter_number: '112.Lap/GL.03/BGV/2026',
    date: '2026-12-11T10:00:00+07:00',
    title: 'Evaluasi Aktivitas Gunung Marapi Level III (Siaga) & Antisipasi Hujan Abu dan Lahar',
    route: 'evaluasi-marapi-des-2026',
    volcode: 'MAR',
    content: '<p>Pusat Vulkanologi dan Mitigasi Bencana Geologi (PVMBG) terus memantau aktivitas Gunung Marapi secara menerus 24 jam. Masyarakat diimbau menjaga jarak aman 4,5 km dari kawah aktif dan mewaspadai arah angin pembawa abu vulkanik.</p>',
  },
  {
    id: 'pr-2',
    letter_number: '110.Lap/GL.03/BGV/2026',
    date: '2026-12-10T14:00:00+07:00',
    title: 'Pemutakhiran Radius Bahaya Gunung Lewotobi Laki-Laki Level IV (Awas)',
    route: 'update-lewotobi-des-2026',
    volcode: 'LWO',
    content: '<p>Status aktivitas Gunung Lewotobi Laki-Laki ditetapkan pada Level IV (Awas) dengan radius rekomendasi larangan aktivitas sejauh 7 km dari pusat erupsi.</p>',
  },
]

const FALLBACK_CAP_FEED = {
  title: 'MAGMA Indonesia CAP Feed (Cadangan Referensi)',
  updated: '2026-12-11T17:30:00+07:00',
  available: true,
  entries: [
    {
      id: 'urn:magma:ven:ven-mar-20261211',
      kind: 'ven',
      refId: 'ven-mar-20261211',
      title: 'Letusan G. Marapi — Kolom Abu 600 m (Level III Siaga)',
      updated: '2026-12-11 16:45 WIB',
      href: '/cap/ven/ven-mar-20261211',
      summary: 'Kolom abu teramati setinggi ±600 m di atas puncak condong ke barat daya.',
    },
    {
      id: 'urn:magma:vona:vona-lwo-01',
      kind: 'vona',
      refId: 'vona-lwo-01',
      title: 'VONA RED — G. Lewotobi Laki-Laki (Level IV Awas)',
      updated: '2026-12-11 10:20 WITA',
      href: '/cap/vona/vona-lwo-01',
      summary: 'Emisi abu vulkanik terus teramati hingga 3.000 m dpl bergerak ke barat daya.',
    },
  ],
}

function readJsonStorage(key, defaultVal) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : defaultVal
  } catch {
    return defaultVal
  }
}

function writeJsonStorage(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val))
  } catch {
    // ignore storage quota errors
  }
}

export function buildLocationHazardForPoint(lat, lng) {
  const nearestVol = FALLBACK_VOLCANOES.map((v) => ({
    ...v,
    distanceKm: Number(distanceKm(lat, lng, v.ga_lat_gapi, v.ga_lon_gapi).toFixed(1)),
  })).sort((a, b) => a.distanceKm - b.distanceKm)[0]

  // Determine Indonesian region label reasonably from nearest volcano or coordinates
  let kab_kota = 'Wilayah Indonesia'
  let provinsi = 'Indonesia'
  if (nearestVol && nearestVol.distanceKm <= 120) {
    kab_kota = `Sekitar ${nearestVol.ga_koter_gapi || nearestVol.ga_kab_gapi}`
    provinsi = nearestVol.ga_prov_gapi
  } else if (lat < -6 && lng > 105 && lng < 114.5) {
    kab_kota = 'Wilayah Pulau Jawa'
    provinsi = 'Jawa'
  } else if (lat > -6 && lat < 5.5 && lng < 106) {
    kab_kota = 'Wilayah Sumatera'
    provinsi = 'Sumatera'
  }

  const inDanger = nearestVol && nearestVol.distanceKm <= (nearestVol.radiusKm + 4)
  const krbLabel =
    nearestVol.distanceKm <= nearestVol.radiusKm
      ? 'III'
      : nearestVol.distanceKm <= nearestVol.radiusKm + 4
        ? 'II'
        : 'I'

  return {
    kab_kota,
    provinsi,
    volcano:
      nearestVol && nearestVol.distanceKm <= 18
        ? {
            namobj: nearestVol.ga_nama_gapi,
            indga: krbLabel,
            remark: nearestVol.description,
          }
        : null,
    volcano_advisory: inDanger
      ? {
          remark: `Waspada: Lokasi berjarak ${nearestVol.distanceKm} km dari kawah G. ${nearestVol.ga_nama_gapi} (Status Level ${nearestVol.ga_status}).`,
        }
      : null,
    ground_movement:
      nearestVol && nearestVol.distanceKm <= 25
        ? {
            unsur: 'Menengah',
            keterangan: 'Perhatikan lereng curam dan sempadan sungai berhulu puncak saat hujan lebat.',
          }
        : null,
    earthquake: { kelas: 'Zona Kerentanan Gempa Sedang' },
    tsunami: false,
  }
}

export function buildSigapSafetyFallback(lat, lng) {
  const ranked = FALLBACK_VOLCANOES.map((v) => ({
    ...v,
    distanceKm: Number(distanceKm(lat, lng, v.ga_lat_gapi, v.ga_lon_gapi).toFixed(1)),
  })).sort((a, b) => a.distanceKm - b.distanceKm)

  const nearest = ranked[0]
  const locData = buildLocationHazardForPoint(lat, lng)

  return {
    isFallback: true,
    location: {
      available: true,
      lastUpdatedAt: new Date().toISOString(),
      data: locData,
    },
    volcanoList: {
      available: true,
      lastUpdatedAt: new Date().toISOString(),
      nearest,
    },
    bmkg: FALLBACK_BMKG,
  }
}

export function getMapVolcanoesFallback() {
  return {
    available: true,
    isFallback: true,
    lastUpdatedAt: new Date().toISOString(),
    volcanoes: FALLBACK_VOLCANOES.map((v) => ({
      code: v.ga_code,
      name: v.ga_nama_gapi,
      level: v.ga_status,
      colorCode: v.vonaColor,
      lat: v.ga_lat_gapi,
      lng: v.ga_lon_gapi,
      radiusKm: v.radiusKm,
      polygons: [],
      areaDesc: `${v.ga_kab_gapi}, ${v.ga_prov_gapi}`,
      elevation: v.ga_elev_gapi,
      description: v.description,
      source: 'PVMBG MAGMA (Data Referensi)',
    })),
  }
}

export function resolveFallback(path, params = {}, options = {}) {
  const cleanPath = String(path || '').split('?')[0]
  const method = (options.method || 'GET').toUpperCase()

  if (cleanPath === '/system/sigap/safety') {
    const la = Number(params.lat ?? -7.664)
    const ln = Number(params.lng ?? 110.422)
    return buildSigapSafetyFallback(la, ln)
  }

  if (cleanPath === '/system/map/volcanoes') {
    return getMapVolcanoesFallback()
  }

  if (cleanPath === '/system/bmkg/gempa') {
    return FALLBACK_BMKG
  }

  if (cleanPath === '/system/status') {
    return { ok: true, mode: 'fallback', updatedAt: new Date().toISOString() }
  }

  if (cleanPath === '/system/watchlist') {
    return { locations: readJsonStorage(STORAGE_WATCHLIST, []) }
  }

  if (cleanPath === '/system/watchlist/location' && method === 'POST') {
    const body = options.body ? JSON.parse(options.body) : {}
    const list = readJsonStorage(STORAGE_WATCHLIST, [])
    const entry = {
      id: `wl-${Date.now()}`,
      name: body.name || 'Titik Pantau',
      lat: Number(body.lat),
      lng: Number(body.lng),
    }
    const next = [entry, ...list]
    writeJsonStorage(STORAGE_WATCHLIST, next)
    return { ok: true, location: entry, locations: next }
  }

  if (cleanPath.startsWith('/system/watchlist/location/') && method === 'DELETE') {
    const id = decodeURIComponent(cleanPath.replace('/system/watchlist/location/', ''))
    const list = readJsonStorage(STORAGE_WATCHLIST, []).filter((x) => x.id !== id)
    writeJsonStorage(STORAGE_WATCHLIST, list)
    return { ok: true, locations: list }
  }

  if (cleanPath === '/system/history') {
    return {
      locationHistory: readJsonStorage(STORAGE_HISTORY, []),
      notificationHistory: [
        {
          id: 'notif-1',
          source: 'PVMBG',
          eventTime: '11 Des 2026, 16:45 WIB',
          title: 'G. Marapi — Status Level III (Siaga)',
          body: 'Teramati hembusan asap & erupsi abu 600 m di atas puncak. Jauhi radius 4,5 km.',
        },
        {
          id: 'notif-2',
          source: 'BMKG',
          eventTime: '11 Des 2026, 23:14 WIB',
          title: 'Gempa M 4.8 — BaratDaya Bantul DIY',
          body: 'Tidak berpotensi tsunami. Dirasakan II–III MMI di Bantul & Sleman.',
        },
      ],
      capFeed: FALLBACK_CAP_FEED,
      bmkg: FALLBACK_BMKG,
    }
  }

  if (cleanPath === '/system/history/location' && method === 'POST') {
    const body = options.body ? JSON.parse(options.body) : {}
    const list = readJsonStorage(STORAGE_HISTORY, [])
    const item = { id: `hist-${Date.now()}`, checkedAt: new Date().toISOString(), ...body }
    const next = [item, ...list].slice(0, 20)
    writeJsonStorage(STORAGE_HISTORY, next)
    return { ok: true, item }
  }

  if (cleanPath === '/system/history/location' && method === 'DELETE') {
    writeJsonStorage(STORAGE_HISTORY, [])
    return { ok: true }
  }

  if (cleanPath === '/system/notifications/status') {
    return {
      vapidPublicKey: '',
      lastCheckedAt: new Date().toISOString(),
      subscriberCount: 1,
      history: [
        {
          id: 'push-1',
          source: 'PVMBG',
          eventTime: '11 Des 2026 · 16:45 WIB',
          title: 'G. Marapi (Level III Siaga)',
          body: 'Kolom abu ±600 m condong ke barat daya. Perhatikan arah angin sebelum evakuasi.',
        },
        {
          id: 'push-2',
          source: 'BMKG',
          eventTime: '11 Des 2026 · 23:14 WIB',
          title: 'Gempa M 4.8 — Bantul, DIY',
          body: 'Kedalaman 18 km, tidak berpotensi tsunami.',
        },
      ],
    }
  }

  if (cleanPath.startsWith('/system/notifications/')) {
    return { ok: true, newEvents: [] }
  }

  if (cleanPath === '/v2/volcano/list') {
    return FALLBACK_VOLCANOES
  }

  if (cleanPath === '/v2/geohazard-dashboard/gunung-api') {
    const counts = [4, 3, 2, 1].map((lvl) => ({
      level: lvl,
      jumlah: FALLBACK_VOLCANOES.filter((v) => v.ga_status === lvl).length,
    }))
    return { latest: counts }
  }

  if (cleanPath === '/v2/geohazard-dashboard/statistics') {
    return { var: 142, ven: 18, vona: 24 }
  }

  if (cleanPath === '/public/geohazard/my-location') {
    const la = Number(params.lat ?? -7.664)
    const ln = Number(params.lng ?? 110.422)
    return { data: buildLocationHazardForPoint(la, ln) }
  }

  if (cleanPath === '/public/geohazard/map-layer/layers') {
    return { data: { workspaces: ['stakeholder_pvmbg'] } }
  }

  if (cleanPath === '/v2/volcano/var' || cleanPath === '/v2/volcano/var/filter') {
    const code = (params.code || '').toUpperCase()
    const filtered = code ? FALLBACK_VAR.filter((x) => x.gunung_api.code === code) : FALLBACK_VAR
    return filtered
  }

  if (cleanPath.startsWith('/v2/volcano/var/')) {
    const parts = cleanPath.replace('/v2/volcano/var/', '').split('/')
    const code = decodeURIComponent(parts[0] || '').toUpperCase()
    if (parts.length >= 2) {
      const match = FALLBACK_VAR.find((x) => x.gunung_api.code === code) || FALLBACK_VAR[0]
      return match
    }
    const items = FALLBACK_VAR.filter((x) => x.gunung_api.code === code)
    return {
      data: items.length > 0 ? items : [FALLBACK_VAR[0]],
      meta: { current_page: 1, last_page: 1, total: items.length || 1 },
    }
  }

  if (cleanPath === '/v2/volcano/ven/latest') {
    return { data: FALLBACK_VEN[0] }
  }
  if (cleanPath === '/v2/volcano/ven' || cleanPath === '/v2/volcano/ven/filter') {
    const code = (params.code || '').toUpperCase()
    const items = code ? FALLBACK_VEN.filter((x) => x.ga_code === code) : FALLBACK_VEN
    return { data: items, meta: { current_page: 1, last_page: 1, total: items.length } }
  }
  if (cleanPath.startsWith('/v2/volcano/ven/')) {
    const id = decodeURIComponent(cleanPath.replace('/v2/volcano/ven/', ''))
    return { data: FALLBACK_VEN.find((x) => x.id === id) || FALLBACK_VEN[0] }
  }

  if (cleanPath === '/v2/volcano/vona/latest') {
    return { data: FALLBACK_VONA[0] }
  }
  if (cleanPath === '/v2/volcano/vona' || cleanPath === '/v2/volcano/vona/filter') {
    const code = (params.code || '').toUpperCase()
    const items = code ? FALLBACK_VONA.filter((x) => x.ga_code === code) : FALLBACK_VONA
    return { data: items, meta: { current_page: 1, last_page: 1, total: items.length } }
  }
  if (cleanPath.startsWith('/v2/volcano/vona/')) {
    const uuid = decodeURIComponent(cleanPath.replace('/v2/volcano/vona/', ''))
    return { data: FALLBACK_VONA.find((x) => x.uuid === uuid) || FALLBACK_VONA[0] }
  }

  if (cleanPath === '/v2/volcano/visual') {
    const code = (params.volcano_code || '').toUpperCase()
    const cams = [
      { id: 'cam-mar-1', volcano_code: 'MAR', volcano_name: 'G. Marapi', station: 'Pos PGA Bukittinggi', sensor: 'Visual HD', urls: [makeCameraSvg('G. Marapi', 'Visual')] },
      { id: 'cam-mer-1', volcano_code: 'MER', volcano_name: 'G. Merapi', station: 'Pos Pengamatan Kaliurang', sensor: 'Thermal IR', urls: [makeCameraSvg('G. Merapi', 'Thermal')] },
      { id: 'cam-smr-1', volcano_code: 'SMR', volcano_name: 'G. Semeru', station: 'Pos PGA Gunung Sawur', sensor: 'Visual HD', urls: [makeCameraSvg('G. Semeru', 'Visual')] },
    ].filter((c) => !code || c.volcano_code === code)
    return { data: { data: cams } }
  }
  if (cleanPath.startsWith('/v2/volcano/visual/')) {
    return { data: { id: 'cam-mar-1', volcano_name: 'G. Marapi', urls: [makeCameraSvg('G. Marapi', 'Visual')] } }
  }

  if (cleanPath === '/v2/volcano/helicorder') {
    const code = (params.volcano_code || '').toUpperCase()
    const list = [
      { scnl: 'MAR.EHZ.VG.00', volcano_code: 'MAR', volcano_name: 'G. Marapi', preview: { url: makeHelicorderSvg('MAR.EHZ.VG.00') } },
      { scnl: 'MER.HHZ.VG.00', volcano_code: 'MER', volcano_name: 'G. Merapi', preview: { url: makeHelicorderSvg('MER.HHZ.VG.00') } },
    ].filter((h) => !code || h.volcano_code === code)
    return { data: { data: list } }
  }
  if (cleanPath.startsWith('/v2/volcano/helicorder/')) {
    const scnl = decodeURIComponent(cleanPath.replace('/v2/volcano/helicorder/', '').replace('/detail', ''))
    return { data: { scnl, preview: { url: makeHelicorderSvg(scnl) } } }
  }

  if (cleanPath === '/v2/press-release') {
    return { data: FALLBACK_PRESS, meta: { current_page: 1, last_page: 1, total: FALLBACK_PRESS.length } }
  }
  if (cleanPath.startsWith('/v2/press-release/')) {
    const route = decodeURIComponent(cleanPath.replace('/v2/press-release/', ''))
    return { data: FALLBACK_PRESS.find((p) => p.route === route) || FALLBACK_PRESS[0] }
  }

  if (cleanPath === '/v2/earthquake-tsunami/latest') {
    return { data: FALLBACK_EARTHQUAKES[0] }
  }
  if (cleanPath === '/v2/earthquake-tsunami' || cleanPath === '/v2/earthquake-tsunami/filter') {
    const q = (params.search || '').toLowerCase()
    const items = q
      ? FALLBACK_EARTHQUAKES.filter((e) => `${e.judul} ${e.kota_terdekat}`.toLowerCase().includes(q))
      : FALLBACK_EARTHQUAKES
    return { data: items, meta: { current_page: 1, last_page: 1, total: items.length } }
  }
  if (cleanPath.startsWith('/v2/earthquake-tsunami/')) {
    const id = decodeURIComponent(cleanPath.replace('/v2/earthquake-tsunami/', ''))
    return { data: FALLBACK_EARTHQUAKES.find((x) => x.id === id) || FALLBACK_EARTHQUAKES[0] }
  }

  if (cleanPath === '/v2/ground-movement/latest') {
    return { data: { laporan: FALLBACK_GROUND_MOVEMENTS[0] } }
  }
  if (cleanPath === '/v2/ground-movement' || cleanPath === '/v2/ground-movement/filter') {
    const q = (params.search || '').toLowerCase()
    const items = q
      ? FALLBACK_GROUND_MOVEMENTS.filter((g) => `${g.judul} ${g.kabupaten_kota} ${g.provinsi}`.toLowerCase().includes(q))
      : FALLBACK_GROUND_MOVEMENTS
    return { data: items, meta: { current_page: 1, last_page: 1, total: items.length } }
  }
  if (cleanPath.startsWith('/v2/ground-movement/')) {
    const id = decodeURIComponent(cleanPath.replace('/v2/ground-movement/', ''))
    const item = FALLBACK_GROUND_MOVEMENTS.find((x) => x.id === id) || FALLBACK_GROUND_MOVEMENTS[0]
    return { data: { laporan: item, rekomendasi: item.rekomendasi } }
  }

  if (cleanPath === '/v2/area/provinces') {
    return {
      data: PROVINCES_38.map((p) => ({ id: p.id, name: p.name })),
    }
  }
  if (cleanPath.includes('/cities')) {
    return {
      data: [
        { id: '1306', name: 'Kab. Agam' },
        { id: '3203', name: 'Kab. Cianjur' },
        { id: '3404', name: 'Kab. Sleman' },
        { id: '3508', name: 'Kab. Lumajang' },
      ],
    }
  }
  if (cleanPath.includes('/districts')) {
    return {
      data: [
        { id: '1', name: 'Sungai Pua' },
        { id: '2', name: 'Pakem' },
        { id: '3', name: 'Cugenang' },
      ],
    }
  }

  return null
}

export function resolveCapFallback(path) {
  if (path === '/public/cap/feed') return FALLBACK_CAP_FEED
  return {
    identifier: 'urn:magma:cap:fallback',
    headline: 'Peringatan Aktivitas Vulkanik PVMBG',
    area: 'Sekitar Kawah Gunung Api Aktif',
    description: 'Terpantau peningkatan aktivitas vulkanik dan potensi sebaran abu. Ikuti radius rekomendasi resmi PVMBG.',
    instruction: 'Gunakan masker, kacamata pelindung, siapkan tas siaga, dan evakuasi menjauh dari arah sebaran abu.',
    effective: '2026-12-11T16:45:00+07:00',
    expires: '2026-12-12T16:45:00+07:00',
    params: { aviation_color_code: 'ORANGE' },
  }
}
