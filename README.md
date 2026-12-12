# SIGAP — Sistem Informasi Kebencanaan Geologi Indonesia

Aplikasi web *mobile-first* berbasis **React + Vite** untuk **MAGMA API Hackathon 2026** (tema *Geological Disaster Resilience*).  
SIGAP membantu masyarakat awam memahami status bahaya gunung api, gempa bumi, potensi tsunami, dan gerakan tanah di sekitar lokasi mereka dalam satu layar yang cepat dan mudah dipahami.

> **Dokumentasi Lengkap Lomba**: Lihat [DOKUMENTASI_LOMBA.md](./DOKUMENTASI_LOMBA.md) untuk dokumen pengumpulan resmi yang mencakup seluruh persyaratan *Peraturan & Ketentuan* serta *Ketentuan Teknis & Keamanan MAGMA API Hackathon 2026* (arsitektur, pemetaan 44/44 endpoint MAGMA, hasil `npm audit`, deklarasi AI, dan daftar lisensi komponen).

---

## Ringkasan Fitur Utama

- **Beranda ("Apakah Saya Aman?")**: Deteksi lokasi GPS/koordinat untuk melihat zona bahaya terdekat (KRB Gunung Api, Gerakan Tanah, Gempa, Tsunami), level gunung api I–IV, statistik pelaporan PVMBG, sorotan geohazard, rekomendasi teknis, dan gempa/potensi tsunami BMKG.
- **Peta Interaktif & Rute Anti-Abu**: Peta Leaflet dengan marker gunung api, layer WMS MAGMA, titik gempa & longsor, estimasi sebaran abu vulkanik berbasis arah angin untuk menentukan posko aman berlawanan arah angin, radar pantau keluarga, dan tombol *Lapor Aman WhatsApp*.
- **Gunung Api Lengkap**: Data status 1–4, VAR, VEN, VONA, Kamera Visual/CCTV, Seismogram Helicorder, Laporan Khusus/Siaran Pers, serta pembaca & pengunduh **CAP XML v1.2**.
- **Gempa & Tsunami + Gerakan Tanah**: Data terbuka BMKG (`Potensi`, dirasakan, M 5.0+, peta episentrum) beserta kajian gempa & tanggapan gerakan tanah PVMBG dengan filter wilayah administratif bertingkat (Provinsi → Kabupaten/Kota → Kecamatan).
- **Edukasi Warga & Anak (`Belajar`)**: Ensiklopedia gunung api di 38 provinsi, linimasa sejarah letusan, penjelasan warna status 1–4, cerita bergambar anak, dan kuis kesiapsiagaan.
- **Notifikasi Web Push & Riwayat**: Peringatan otomatis berbasis backend saat ada perubahan level gunung, erupsi baru, atau gempa baru tanpa duplikasi.

---

## Instalasi & Menjalankan Frontend (`magma-app`)

Pastikan **backend (`magma-backend`)** sudah berjalan di `http://localhost:4000` (lihat dokumentasi di `../magma-backend/README.md`).

```bash
cd magma-app
cp .env.example .env
npm install
npm run dev
```

Aplikasi berjalan di `http://localhost:5173`. Untuk memverifikasi build & kualitas kode:

```bash
npm run build
npm run lint
npm audit
```

---

## Atribusi Sumber & Keterangan Resmi

- **Sumber Data**: `MAGMA Indonesia, PVMBG` (Badan Geologi — Kementerian ESDM) dan `BMKG` (`data.bmkg.go.id`).
- **Disclaimer**: Aplikasi ini **bukan kanal peringatan resmi pemerintah / PVMBG**. Selalu ikuti arahan petugas, BPBD, dan kanal informasi resmi saat keadaan darurat.
