# Dokumentasi Resmi Aplikasi Lomba — SIGAP
## MAGMA API Hackathon 2026 (PVMBG — Badan Geologi, Kementerian ESDM)

> **Catatan Pengumpulan**: Dokumen ini disusun sesuai dengan seluruh butir pada *Peraturan dan Ketentuan MAGMA API Hackathon 2026* (Bagian 6) serta *Ketentuan Teknis dan Keamanan MAGMA API Hackathon 2026* (Bagian 7, 8, 9, dan 10).

---

## 1. Identitas & Deskripsi Aplikasi

| Atribut | Keterangan |
| :--- | :--- |
| **Nama Aplikasi** | **SIGAP** — *Sistem Informasi Kebencanaan Geologi Indonesia* |
| **Tema Kompetisi** | Ketangguhan Masyarakat Menghadapi Bencana Geologi (*Geological Disaster Resilience*) |
| **Platform** | Aplikasi Web *Mobile-First* (Progressive Web App / Responsive Desktop & Mobile) |
| **Repositori Frontend (`magma-app`)** | `<Isi Tautan Repository GitHub Anda di Sini>` |
| **Arsitektur Server** | Terpisah (*Client–Server*): Frontend (`magma-app`) berkomunikasi dengan Backend Proxy (`magma-backend`) agar seluruh kredensial MAGMA tetap berada di sisi server |

**Deskripsi Singkat**:  
**SIGAP** adalah aplikasi informasi kebencanaan geologi berbasis web yang dirancang khusus agar **warga awam, keluarga, lansia, dan anak-anak** dapat langsung mengetahui kondisi keselamatan di lokasi mereka tanpa harus memahami istilah teknis vulkanologi yang rumit. SIGAP mengintegrasikan **seluruh 44 endpoint resmi MAGMA Open API v2 (PVMBG)** bersama data terbuka **BMKG** ke dalam antarmuka modern bertema *Liquid Glass* yang ringan, responsif di ponsel, serta mendukung navigasi gestur sentuh, panduan suara, dan notifikasi Web Push.

---

## 2. Permasalahan yang Ingin Diselesaikan

1. **Kesenjangan Bahasa Teknis Kebencanaan**: Data vulkanologi & geologi resmi (seperti laporan VAR, VEN, VONA, SCNL seismik, tingkat KRB, dan XML CAP v1.2) sangat bernilai, namun sering sulit ditafsirkan secara cepat oleh masyarakat umum saat terjadi krisis.
2. **Kebutuhan Jawaban Cepat Saat Darurat**: Warga membutuhkan jawaban instan saat membuka aplikasi: *"Apakah saya aman di posisi sekarang, gunung mana yang terdekat, apa statusnya, dan langkah apa yang harus dilakukan?"*
3. **Risiko Salah Arah Saat Evakuasi Abu Vulkanik**: Warga di lereng gunung kerap tidak mengetahui ke mana arah tiupan angin membawa abu vulkanik sehingga berisiko mengungsi ke arah sebaran abu.
4. **Kepatuhan Keamanan Kredensial API**: Aplikasi publik tidak boleh menyimpan `App ID`, `Secret Key`, atau Bearer token di browser/kode sumber frontend, sekaligus harus hemat kuota API dengan caching sisi server.

---

## 3. Fitur Utama dan Cara Kerja Aplikasi

### 3.1 Layar Pembuka & Panduan Warga (`SplashScreen`, `OnboardingGuide`)
- **Splash Screen**: Tampilan pembuka *observatory* singkat saat aplikasi dimuat, dilengkapi tombol *"Masuk Sekarang"* agar pengguna dapat langsung menuju informasi keselamatan tanpa hambatan.
- **Panduan 3 Langkah**: Modal pengenalan ringkas saat pertama kali dibuka (dapat dilewati kapan saja) yang menjelaskan cara cek lokasi, membaca arti warna Level I–IV, dan mengaktifkan notifikasi.

### 3.2 Beranda — Pemeriksaan Keselamatan Instan (`Beranda.jsx`)
- **Kartu Utama "Apakah Saya Aman?"**: Mendeteksi koordinat GPS pengguna (atau menggunakan titik koordinat uji) lalu memanggil backend `/api/system/sigap/safety` untuk mengecek:
  - Zona KRB Gunung Api, Kerentanan Gerakan Tanah, Zona Gempa, dan Zona Tsunami (`/api/public/geohazard/my-location`).
  - Gunung api terdekat beserta jarak (km) dan status Level I–IV (`/api/v2/volcano/list`).
  - Saran tindakan dalam bahasa sehari-hari sesuai level aktivitas resmi.
- **Ringkasan Kondisi Terkini**:
  - Kartu jumlah gunung api per level (Level IV Awas, III Siaga, II Waspada, I Normal) yang dapat diklik untuk menampilkan daftar gunung beserta tanggal penetapannya (`/v2/volcano/list/status-date`).
  - **Statistik Pelaporan PVMBG** interaktif dengan pilihan rentang **1, 7, atau 30 hari terakhir** (`/v2/geohazard-dashboard/statistics`).
  - **Sorotan Geohazard Terkini** (`/v2/home/esdm`) mencakup ringkasan gunung api, gerakan tanah, dan gempa bumi terbaru.
  - **Rekomendasi Teknis Terbaru (Rektek)** (`/v2/geohazard-dashboard/rektek`) untuk laporan khusus, gerakan tanah, dan analisis geologi gempa.
  - **Status Gempa & Potensi Tsunami BMKG** (`/api/system/bmkg/gempa`) dengan pencantuman sumber `BMKG` dan waktu pembaruan.
  - **Peta Sebaran Ringkas** + tombol cepat *"Buka Peta Lengkap"*.

### 3.3 Peta Interaktif, Rute Anti-Abu, & Radar Keluarga (`Peta.jsx`)
- **Overlay Multi-Layer Resmi**: Menampilkan lokasi gunung api aktif (berdasarkan `/v2/volcano/list` dan feed/poligon CAP publik), overlay **WMS Layer MAGMA** (`/public/geohazard/map-layer/wms` & daftar layer `/layers`), kejadian gempa PVMBG, dan titik gerakan tanah.
- **Ketuk Titik Lokasi & Simpan Watchlist**: Pengguna dapat mengetuk peta atau mengetik koordinat untuk melihat rincian zona KRB setempat dan menyimpannya ke daftar lokasi pantauan.
- **Rute Anti-Abu Vulkanik Berbasis Arah Angin (`WindEvacuationLayer`, `WindCompassRose`)**: Menggabungkan data arah & kecepatan angin untuk menggambar kerucut sebaran abu dan merekomendasikan titik kumpul evakuasi yang **melawan atau menyamping arah angin**, lengkap dengan panduan suara (*Web Speech API*).
- **Radar Pantau Keluarga & Lapor Aman WA**: Fitur di halaman Peta & Riwayat untuk memantau titik lokasi anggota keluarga terhadap radius bahaya/kerucut abu dan mengirim laporan status aman cepat melalui WhatsApp.

### 3.4 Informasi Gunung Api Lengkap (`GunungApi.jsx`, `DetailGunung.jsx`)
Menyediakan eksplorasi menyeluruh seluruh fitur data gunung api PVMBG melalui 7 tab dan halaman detail per gunung (`/gunung/:code`):
1. **Daftar Gunung Api**: Filter nama, kode (contoh: `MER`, `SMR`, `KRA`), level aktivitas, dan filter *"Hanya Punya VONA"*, lengkap dengan elevasi, pos pengamatan, `smithsonian_id`, dan tanggal penetapan status (`since.date`).
2. **VAR (Volcano Activity Report)**: Daftar terkini, riwayat per gunung, detail per `noticenumber` (foto visual, deskripsi visual/klimatologi, data kegempaan, dan rekomendasi), serta pencarian rentang tanggal.
3. **VEN (Volcano Eruption Notice)**: Daftar kejadian letusan, kejadian letusan terkini, filter kode/tanggal, dan modal detail (pelapor, foto, deskripsi visual & instrumental, rekomendasi).
4. **VONA (Volcano Observatory Notice for Aviation)**: Daftar & pencarian VONA, lencana warna penerbangan (`GREEN`/`YELLOW`/`ORANGE`/`RED`), tinggi kolom abu (ASL & summit), dan informasi penerbangan lengkap.
5. **Visual Monitoring (CCTV / Thermal)** & **Seismik (Helicorder)**: Galeri kamera pemantau & rekaman seismogram dengan paginasi 0-indexed, filter stasiun/kode gunung, serta tampilan detail resolusi penuh.
6. **Laporan Khusus / Siaran Pers**: Daftar, filter tanggal/kata kunci/limit halaman, dan tampilan HTML konten lengkap beserta dokumen, peta lampiran, gambar, kategori, dan tag.
7. **Common Alerting Protocol (CAP XML v1.2)**: Pembaca *ATOM Feed* `/public/cap/feed`, pencarian langsung berdasarkan `Smithsonian ID`, `Notice Number` VONA, atau `UUID` VEN, penampil Raw XML, salin, dan unduh file `.xml`.

### 3.5 Gempa Bumi & Potensi Tsunami (`GempaTsunami.jsx`)
- **Bagian 1 — Data Terbuka BMKG**: Menampilkan gempa terkini, magnitudo, kedalaman, wilayah, intensitas (MMI), field resmi **`Potensi`** tsunami, daftar gempa dirasakan & M 5.0+, serta **Peta Episentrum BMKG** (dan proxy *shakemap* same-origin melalui backend sehingga bebas error `ERR_BLOCKED_BY_RESPONSE.NotSameOrigin`).
- **Bagian 2 — Kajian Geologi Gempa PVMBG**: Menampilkan kajian gempa terkini (`/v2/earthquake-tsunami/latest`), daftar berkala, pencarian rentang tanggal & wilayah (`/filter`), serta modal detail (`thumbnail`, `intensitas`, `berpotensi_tsunami`, deskripsi, rekomendasi, dan tautan resmi).

### 3.6 Gerakan Tanah / Tanah Longsor (`GerakanTanah.jsx`)
- Menampilkan laporan kejadian terbaru (`/v2/ground-movement/latest`), daftar tanggapan gerakan tanah, pencarian berdasarkan tanggal, kata kunci, dan filter wilayah administratif bertingkat (**Provinsi → Kabupaten/Kota → Kecamatan** dari `/v2/area/**`), serta modal detail lengkap (foto kejadian, foto sosialisasi, peta, deskripsi, tingkat kerentanan, dan rekomendasi).

### 3.7 Belajar & Ensiklopedia 38 Provinsi (`Belajar.jsx`, `volcano38Data.js`)
- **Jelajah Gunung Api 38 Provinsi**: Data gunung api aktif maupun tidak aktif/purba di seluruh 38 provinsi Indonesia.
- **Linimasa Sejarah Letusan**: Kronologi sejarah letusan monumental Indonesia dari masa ke masa.
- **Edukasi Anak & Keluarga**: Penjelasan sederhana Level 1–4 (Hijau, Kuning, Oranye, Merah), panduan saat hujan abu/awan panas, cerita bergambar ramah anak, dan kuis interaktif kesiapsiagaan.

### 3.8 Riwayat, Notifikasi Web Push, & Status Auth Server (`Riwayat.jsx`, `NotificationDrawer.jsx`, `LoginStakeholder.jsx`)
- **Riwayat**: Menyimpan riwayat Lapor Aman WhatsApp dan riwayat pengecekan lokasi GPS.
- **Notifikasi Web Push**: Backend melakukan pengecekan berkala (interval ≥ 30 detik, default 120 detik) dan mengirim notifikasi hanya saat ada perubahan level gunung api, letusan baru, atau gempa baru tanpa duplikasi.
- **Halaman `/#/login` (Stakeholder Auth Status)**: Memungkinkan pengelola atau juri melihat status token server backend (`GET /api/system/status`), menguji autentikasi `POST /api/login/stakeholder` secara *server-side*, dan melihat pemetaan lengkap 44 endpoint tanpa pernah membuka `Secret Key` di klien.

### 3.9 Desain UI/UX *Liquid Glass* & Navigasi Geser Mobile
- **Navigasi Mobile Kapsul *Dark Glassmorphism***: Bilah navigasi bawah melayang dengan indikator pill biru pegas (*spring curve*) yang dapat **digeser langsung dengan jari (*finger scrub*)** serta mendukung **gestur swipe kiri/kanan antar halaman** di ponsel.
- **Aksesibilitas & Bahasa**: Menggunakan tipografi `Plus Jakarta Sans` + angka `tabular-nums`, tombol sentuh minimal `44px`, dan bahasa Indonesia sehari-hari yang mudah dipahami.

---

## 4. Arsitektur & Pemanfaatan API MAGMA (44/44 Endpoint)

### 4.1 Diagram Arsitektur Sistem

```mermaid
flowchart LR
    U["Pengguna / Warga (Mobile & Desktop)"] --> FE["Frontend: magma-app (React 19 + Vite + Leaflet)"]
    FE -->|"/api/* & /api/system/*"| BE["Backend: magma-backend (Express + Cache + Poller)"]
    BE -->|"ENV: App ID & Secret Key (Login max 1x/jam)"| MAGMA["MAGMA Open API v2 (vsi.esdm.go.id/data)"]
    BE -->|"Open Data TEWS"| BMKG["BMKG (data.bmkg.go.id)"]
    BE -->|"Web Push VAPID"| SW["Service Worker (/sw.js)"]
    FE -->|"Prakiraan Angin"| METEO["Open-Meteo API"]
    FE -->|"Peta Dasar"| OSM["OpenStreetMap Tiles"]
```

### 4.2 Pemetaan Seluruh Endpoint Resmi MAGMA Open API v2

Aplikasi memanfaatkan seluruh **44 endpoint** dari koleksi Postman resmi panitia melalui proxy backend (`magma-backend`):

| Kategori Postman | Jumlah | Endpoint Backend Proxy (`magma-backend`) | Halaman / Fitur di `magma-app` |
| :--- | :---: | :--- | :--- |
| **Authentication** | **1** | `POST /api/login/stakeholder` | Otomatis di backend (`.env`) & halaman `/#/login` ([LoginStakeholder.jsx](src/pages/LoginStakeholder.jsx)) |
| **Geohazard — Status & Informasi** | **6** | `GET /api/v2/press-release`, `/press-release/:route`, `/volcano/list`, `/volcano/list/status`, `/volcano/list/status-date`, `/home/esdm` | [Beranda.jsx](src/pages/Beranda.jsx), [GunungApi.jsx](src/pages/GunungApi.jsx), [DetailGunung.jsx](src/pages/DetailGunung.jsx), [Peta.jsx](src/pages/Peta.jsx) |
| **Geohazard — VAR** | **4** | `GET /api/v2/volcano/var`, `/var/:code`, `/var/:code/:noticenumber`, `/var/filter` | [GunungApi.jsx](src/pages/GunungApi.jsx), [DetailGunung.jsx](src/pages/DetailGunung.jsx) |
| **Geohazard — VEN** | **4** | `GET /api/v2/volcano/ven`, `/ven/:id`, `/ven/latest`, `/ven/filter` | [GunungApi.jsx](src/pages/GunungApi.jsx), [DetailGunung.jsx](src/pages/DetailGunung.jsx) |
| **Geohazard — VONA** | **4** | `GET /api/v2/volcano/vona`, `/vona/:uuid`, `/vona/latest`, `/vona/filter` | [GunungApi.jsx](src/pages/GunungApi.jsx), [DetailGunung.jsx](src/pages/DetailGunung.jsx) |
| **Geohazard — Visual & Seismik** | **4** | `GET /api/v2/volcano/visual`, `/visual/:id/detail`, `/helicorder`, `/helicorder/:scnl/detail` | [GunungApi.jsx](src/pages/GunungApi.jsx), [DetailGunung.jsx](src/pages/DetailGunung.jsx) |
| **Geohazard — Gerakan Tanah** | **4** | `GET /api/v2/ground-movement`, `/ground-movement/:id`, `/ground-movement/latest`, `/ground-movement/filter` | [GerakanTanah.jsx](src/pages/GerakanTanah.jsx), [Peta.jsx](src/pages/Peta.jsx) |
| **Geohazard — Gempa Bumi** | **4** | `GET /api/v2/earthquake-tsunami`, `/earthquake-tsunami/:id`, `/earthquake-tsunami/latest`, `/earthquake-tsunami/filter` | [GempaTsunami.jsx](src/pages/GempaTsunami.jsx), [Peta.jsx](src/pages/Peta.jsx) |
| **Geohazard — Dashboard** | **3** | `GET /api/v2/geohazard-dashboard/gunung-api`, `/rektek`, `/statistics` | [Beranda.jsx](src/pages/Beranda.jsx) |
| **Wilayah Administratif** | **3** | `GET /api/v2/area/provinces`, `/provinces/:province_id/cities`, `/cities/:city_id/districts` | [GerakanTanah.jsx](src/pages/GerakanTanah.jsx) |
| **Geospatial API (Publik)** | **3** | `GET /api/public/geohazard/my-location`, `/map-layer/wms`, `/map-layer/layers` | [Beranda.jsx](src/pages/Beranda.jsx), [Peta.jsx](src/pages/Peta.jsx) |
| **CAP XML v1.2 (Publik)** | **4** | `GET /api/public/cap/feed`, `/vona/latest/:smithsonianId`, `/vona/:noticeNumber`, `/ven/:uuid` | [GunungApi.jsx](src/pages/GunungApi.jsx), [DetailGunung.jsx](src/pages/DetailGunung.jsx), [Peta.jsx](src/pages/Peta.jsx) |
| **Total** | **44** | **Seluruh endpoint Postman terintegrasi penuh** | — |

---

## 5. Kepatuhan Keamanan, Akurasi Informasi, & Atribusi

Sesuai *Ketentuan Teknis dan Keamanan MAGMA API Hackathon 2026*:

1. **Keamanan Kredensial & Server Backend**:
   - `MAGMA_APP_ID`, `MAGMA_SECRET_KEY`, dan Bearer token **tidak pernah disimpan** di kode sumber frontend (`magma-app`) maupun dikirim ke repositori publik.
   - Seluruh login dan permintaan API MAGMA dilakukan dari sisi backend (`magma-backend`) dengan pembatasan login **maksimal 1 permintaan per jam per kredensial** serta penyimpanan token untuk dipakai ulang.
   - Berkas `.gitignore` mengecualikan `.env`, `node_modules/`, dan `data/` (`store.json`, `last-known.json`), serta disediakan [.env.example](.env.example) pada frontend maupun `../magma-backend/.env.example` pada backend.
2. **Cache & Pembatasan Polling**:
   - Backend menerapkan cache memori bertingkat (`CACHE_TTL_SHORT=60s`, `CACHE_TTL_MEDIUM=300s`, `CACHE_TTL_LONG=3600s`) dan snapshot terakhir (`last-known.json`).
   - Interval polling notifikasi backend dibatasi minimal **30 detik** (default `120 detik`), jauh di atas batas larangan polling < 3 detik.
3. **Validasi Input & Proteksi Endpoint**:
   - Endpoint koordinat (`/api/public/geohazard/my-location`) memvalidasi batas geografis Indonesia (`lat: -11.5..6.5`, `lng: 94.5..141.5`).
   - Proxy gambar *shakemap* BMKG memvalidasi pola nama file aman (`/^[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp|gif)$/i`) untuk mencegah *path traversal* maupun SSRF.
   - Aplikasi tidak menyediakan fitur unggah file publik ke server.
4. **Akurasi Data, Atribusi Sumber, & Disclaimer**:
   - Setiap tampilan data mencantumkan sumber resmi (**MAGMA Indonesia, PVMBG** dan **BMKG**), waktu pembaruan terakhir, serta keterangan bahwa **aplikasi ini bukan kanal peringatan resmi pemerintah / PVMBG**.
   - Aplikasi **tidak menggunakan logo resmi** PVMBG, Badan Geologi, Kementerian ESDM, maupun BNPB.
   - Aplikasi tidak memodifikasi atau memprediksi status tingkat aktivitas gunung api; seluruh level dan rekomendasi mengikuti data sumber resmi. Jika data gagal dimuat, tampilan menampilkan *"Data tidak tersedia"* beserta waktu data terakhir.
5. **HTTPS pada Demonstrasi Daring**:
   - Aplikasi mendukung reverse proxy / hosting HTTPS untuk produksi dan diperlukan oleh *Web Push API* (`Service Worker`) serta *Geolocation API*.

---

## 6. Hasil Pemindaian Kerentanan Dependensi (`npm audit`)

Sesuai *Ketentuan Teknis dan Keamanan Bagian 7 Butir 2*, berikut hasil pemindaian kerentanan dependensi menggunakan `npm audit` pada tanggal **12 Desember 2026**:

### 6.1 Frontend (`magma-app`)
Perintah dijalankan: `npm audit` di direktori `d:\projek magma\magma-app`
```text
found 0 vulnerabilities
```
*(Exit code: `0` — 0 kerentanan ditemukan)*

### 6.2 Backend (`magma-backend`)
Perintah dijalankan: `npm audit` di direktori `d:\projek magma\magma-backend`
```text
found 0 vulnerabilities
```
*(Exit code: `0` — 0 kerentanan ditemukan)*

### 6.3 Verifikasi Build & Kualitas Kode Terbaru
- `npm run build` (`vite build` di `magma-app`): **Sukses** (exit code `0`).
- `npm run lint` (`eslint .` di `magma-app`): **Sukses** (`0` error, `0` warning).
- `node --check` pada seluruh file `.js` di `magma-backend`: **Sukses** (`0` error).

---

## 7. Petunjuk Instalasi dan Penggunaan

### Prasyarat
- **Node.js** versi 18 LTS atau lebih baru (diuji pada Node.js v24.14.1) & **npm**.
- Kredensial **MAGMA Open API v2** (`MAGMA_APP_ID` dan `MAGMA_SECRET_KEY`) dari panitia.

### Langkah 1 — Menjalankan Backend (`magma-backend`)
```bash
cd magma-backend
cp .env.example .env
# Edit .env dan isi MAGMA_APP_ID serta MAGMA_SECRET_KEY
npm install
npm start
```
Backend akan aktif di `http://localhost:4000` (endpoint cek kesehatan: `GET /health` dan `GET /api/system/status`).

### Langkah 2 — Menjalankan Frontend (`magma-app`)
```bash
cd magma-app
cp .env.example .env
npm install
npm run dev
```
Buka browser di `http://localhost:5173`. Proxy di `vite.config.js` otomatis meneruskan seluruh panggilan `/api/*` ke `http://localhost:4000`.

### Langkah 3 — Build Produksi Frontend
```bash
cd magma-app
npm run build
npm run preview
```

---

## 8. Penggunaan Asisten Kecerdasan Artifisial (AI)

Sesuai *Ketentuan Teknis dan Keamanan Bagian 9*:

- **Asisten AI yang Digunakan**: **Google Antigravity (model Gemini)** sebagai asisten pemrograman (*AI coding assistant*).
- **Kegunaan dalam Pengembangan**:
  1. Membantu perancangan struktur komponen React, sistem styling *Liquid Glass* Tailwind CSS, serta mikro-animasi navigasi mobile.
  2. Membantu pemetaan dan verifikasi integrasi seluruh 44 endpoint Postman MAGMA API v2 beserta parameter query/path-nya.
  3. Membantu penyusunan proxy backend Express, mekanisme cache/token server-side, serta perbaikan kendala teknis (seperti penanganan *CORS/NotSameOrigin* peta guncangan BMKG dan penanganan timeout login upstream).
  4. Membantu penyusunan dokumentasi teknis dan pemeriksaan kelengkapan syarat lomba.
- **Tanggung Jawab Tim**: Seluruh kode sumber, konfigurasi keamanan `.env`, arsitektur, lisensi dependensi, serta alur logika aplikasi telah ditinjau, diuji, dan sepenuhnya dipertanggungjawabkan oleh tim untuk dipresentasikan serta dijelaskan kepada dewan juri.

---

## 9. Daftar Komponen Perangkat Lunak, Dataset, & Lisensi

Sesuai *Ketentuan Hasil Karya Bagian 6 Butir 5* dan *Ketentuan Komponen Perangkat Lunak Bagian 10*, berikut seluruh library, framework, dataset, dan API pihak ketiga yang digunakan beserta versi terpasang, sumber, dan lisensinya:

### 9.1 Dependensi Utama Frontend (`magma-app` — Produksi)

| Nama Komponen | Versi | Sumber / Repositori | Jenis Lisensi | Kegunaan |
| :--- | :---: | :--- | :---: | :--- |
| `react` | `19.3.1` | https://github.com/facebook/react | **MIT** | Framework UI berbasis komponen |
| `react-dom` | `19.3.1` | https://github.com/facebook/react | **MIT** | Renderer DOM untuk React |
| `react-router-dom` | `7.18.7` | https://github.com/remix-run/react-router | **MIT** | Routing antar halaman aplikasi |
| `tailwindcss` | `4.3.5` | https://github.com/tailwindlabs/tailwindcss | **MIT** | Utilitas styling & desain responsif |
| `@tailwindcss/vite` | `4.3.5` | https://github.com/tailwindlabs/tailwindcss | **MIT** | Integrasi Tailwind CSS v4 dengan Vite |
| `leaflet` | `1.9.4` | https://github.com/Leaflet/Leaflet | **BSD-2-Clause** | Engine peta interaktif & WMS/GeoJSON |
| `react-leaflet` | `5.0.0` | https://github.com/PaulLeCam/react-leaflet | **Hippocratic-2.1** | Binding komponen React untuk Leaflet |
| `lucide-react` | `1.90.0` | https://github.com/lucide-icons/lucide | **ISC** | Paket ikon vektor SVG antarmuka |

### 9.2 Perkakas Pengembangan Frontend (`magma-app` — `devDependencies`)

| Nama Komponen | Versi | Sumber / Repositori | Jenis Lisensi |
| :--- | :---: | :--- | :---: |
| `vite` | `8.4.2` | https://github.com/vitejs/vite | **MIT** |
| `@vitejs/plugin-react` | `6.3.1` | https://github.com/vitejs/vite-plugin-react | **MIT** |
| `eslint` | `10.16.0` | https://github.com/eslint/eslint | **MIT** |
| `@eslint/js` | `10.0.1` | https://github.com/eslint/eslint | **MIT** |
| `eslint-plugin-react-hooks` | `7.1.1` | https://github.com/facebook/react | **MIT** |
| `eslint-plugin-react-refresh` | `0.5.8` | https://github.com/ArnaudBarre/eslint-plugin-react-refresh | **MIT** |
| `@types/react` | `19.3.3` | https://github.com/DefinitelyTyped/DefinitelyTyped | **MIT** |
| `@types/react-dom` | `19.3.0` | https://github.com/DefinitelyTyped/DefinitelyTyped | **MIT** |
| `globals` | `17.15.0` | https://github.com/sindresorhus/globals | **MIT** |

### 9.3 Dependensi Backend Pendukung (`magma-backend`)

| Nama Komponen | Versi | Sumber / Repositori | Jenis Lisensi | Kegunaan |
| :--- | :---: | :--- | :---: | :--- |
| `express` | `4.22.3` | https://github.com/expressjs/express | **MIT** | Server HTTP & router API proxy |
| `cors` | `2.8.6` | https://github.com/expressjs/cors | **MIT** | Middleware CORS antara frontend & backend |
| `dotenv` | `16.6.1` | https://github.com/motdotla/dotenv | **BSD-2-Clause** | Pembaca variabel lingkungan `.env` |
| `web-push` | `4.0.0` | https://github.com/web-push-libs/web-push | **MPL-2.0** | Pengirim notifikasi Web Push (VAPID) |

### 9.4 API Eksternal, Peta Dasar, & Aset Tipografi

| Nama Layanan / Dataset | Sumber | Lisensi / Ketentuan | Kegunaan dalam Aplikasi |
| :--- | :--- | :--- | :--- |
| **MAGMA Open API v2** | PVMBG — Badan Geologi, Kementerian ESDM (`https://vsi.esdm.go.id/data`) | API Resmi Kompetisi MAGMA API Hackathon 2026 | Sumber utama status gunung api, VAR, VEN, VONA, Visual, Seismik, Gerakan Tanah, Gempa, Dashboard, KRB Lokasi, WMS, & CAP XML |
| **BMKG Open Data TEWS** | BMKG (`https://data.bmkg.go.id/DataMKG/TEWS/`) | Data Terbuka BMKG | Data gempa terkini, dirasakan, M 5.0+, koordinat episentrum, dan field `Potensi` tsunami |
| **OpenStreetMap Tile Layer** | OpenStreetMap (`https://tile.openstreetmap.org`) | **ODbL** (*Open Database License*) | Peta dasar (*basemap*) interaktif pada Leaflet |
| **Open-Meteo Weather API** | Open-Meteo (`https://api.open-meteo.com`) | **CC BY 4.0** (Gratis untuk non-komersial / terbuka) | Data arah & kecepatan angin real-time untuk fitur rute evakuasi anti-abu vulkanik |
| **Google Fonts (`Plus Jakarta Sans`, `JetBrains Mono`)** | Google Fonts (`https://fonts.google.com`) | **SIL Open Font License 1.1 (OFL)** | Tipografi antarmuka dan penomoran *tabular* |
| **Dataset Edukasi Gunung Api 38 Provinsi** | Kompilasi internal tim (`src/data/volcano38Data.js`) berdasarkan referensi geologi & sejarah letusan publik | Bagian dari kode sumber karya tim | Materi edukasi warga pada halaman *Belajar* |
