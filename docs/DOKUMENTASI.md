<div align="center">

# Dokumentasi LOKA

**Lega karena tahu, bukan karena dijamin aman.**

![Versi](https://img.shields.io/badge/versi-2.0.1-6B7A4A?style=flat-square&labelColor=1D2114)
![Tim](https://img.shields.io/badge/tim-Velography-6B7A4A?style=flat-square&labelColor=1D2114)
![Lomba](https://img.shields.io/badge/MAGMA_API_Hackathon-2026-6B7A4A?style=flat-square&labelColor=1D2114)

</div>

> [!IMPORTANT]
> LOKA **bukan kanal peringatan resmi PVMBG**. Untuk keputusan keselamatan, rujuk MAGMA Indonesia, PVMBG.

Video demonstrasi: [TAUTAN DIISI SEBELUM KIRIM]

## Daftar isi

1. [Ringkasan](#1-ringkasan)
2. [Fitur](#2-fitur)
3. [Kepatuhan aturan hackathon](#3-kepatuhan-aturan-hackathon)
4. [Arsitektur](#4-arsitektur)
5. [Cara menjalankan](#5-cara-menjalankan)
6. [Keamanan](#6-keamanan)
7. [Komponen](#7-komponen)
8. [Pemakaian AI](#8-pemakaian-ai)
9. [Batasan dan rencana pengembangan](#9-batasan-dan-rencana-pengembangan)

## 1. Ringkasan

| Hal | Isi |
| --- | --- |
| Nama | LOKA, webapp (PWA) info bahaya geologi untuk masyarakat |
| Tim | Velography: Muhammad Rizky Handoko (Ryzz, ketua) dan Lionel Azarya Londongbassi |
| Aplikasi online | https://loka.lat |
| Versi yang dikumpulkan | v2.0.1 |
| Sumber data | MAGMA Indonesia, PVMBG |
| Status | Bukan kanal peringatan resmi PVMBG |

LOKA menampilkan data resmi gunung api dalam satu peta yang ringan di layar HP, selalu dengan sumber dan waktu pembaruannya.

## 2. Fitur

Bar fitur memuat tiga bagian: **MDPL**, **Kata Siapa**, dan **Pijak** (versi minimal).

### MDPL (Mendaki Dengan Perasaan Lega)

| Fitur | Keterangan |
| --- | --- |
| Peta | Satu penanda per gunung api. Gunung yang berdekatan digabung dan terurai saat diperbesar |
| Level | Level I Normal sampai Level IV Awas, dibedakan dengan warna dan angka romawi, beserta jumlah gunung tiap level |
| Detail | Nama, wilayah, ketinggian, status, waktu data, dan sumber. Sheet di HP, panel di PC |
| Rekomendasi resmi | Dari laporan MAGMA, ditampilkan apa adanya beserta sumber dan tanggalnya. Kalau belum ada, tertulis belum tersedia |
| Jarak | Jarak garis lurus, dihitung di perangkat. Ini jarak, bukan tingkat bahaya |
| Layer KRB | Peta Kawasan Rawan Bencana gunung api, bisa dinyalakan dan dimatikan, dengan legenda resmi layer |
| Cari | Cari gunung berdasarkan nama |
| Daftar | Gunung dikelompokkan per level, bisa dipakai dengan keyboard |

### Kata Siapa ("Dari kata ke data.")

Pengguna mengetik pertanyaan singkat atau menempel kabar, lalu LOKA mencocokkannya dengan data resmi. Pembacaannya memakai aturan kata di browser, **tanpa AI**. **Teks yang diketik tidak dikirim ke server dan tidak disimpan.**

| Fitur | Keterangan |
| --- | --- |
| Cek kabar | Nama gunung di dalam kabar dikenali, lalu tampil data resminya. LOKA tidak menilai kabar itu benar atau salah |
| Terdekat | Tiga gunung terdekat dengan jarak garis lurus |
| Level | Gunung menurut level dan ringkasan jumlah per level |
| Elevasi | Gunung tertinggi, terendah, atau di atas dan di bawah elevasi tertentu |
| Provinsi dan pulau | Gunung di satu provinsi atau pulau |
| Bandingkan | Dua gunung berdampingan |
| Peta menyaring | Peta hanya menampilkan gunung yang cocok dengan jawaban |

Pertanyaan soal prakiraan dijawab bahwa LOKA tidak memprediksi.

### Pijak ("Bijak sebelum berpijak.")

Satu titik lokasi, lalu data resmi di sekitarnya apa adanya. LOKA tidak menilai lokasi. Jarak dihitung di perangkat, tanpa endpoint baru di server LOKA dan tanpa AI. Satu layanan luar dipakai hanya atas persetujuan: Overpass API (OpenStreetMap) untuk fasilitas terdekat.

```mermaid
flowchart LR
    T[Titik: ketuk peta, GPS, atau titik tersimpan] --> J[jarak.js: jarak lurus]
    G[(Data gunung dari server LOKA)] --> J
    J --> D[3 gunung terdekat + garis di peta]
    L[(Laporan resmi dari server LOKA)] --> K[Kutipan utuh, cincin bila ada angka]
    D --> K
```

| Bagian | Cara kerja | Berkas |
| --- | --- | --- |
| 3 gunung terdekat | Jarak haversine ke semua gunung, diurutkan, diambil tiga | `public/pijak.js` (`tigaTerdekat`) |
| Cincin | Hanya angka yang menempel pada kata "radius" di rekomendasi. Angka sektoral, berarah, atau dari tepi sungai tidak digambar | `public/pijak.js` (`jarakResmi`) |
| Garis dan cincin di peta | Penggambar yang sama dengan Kata Siapa | `public/peta-kabar.js`, `public/app.js` |
| Titik | Titik manual memakai kunci `loka-titik-manual` yang sudah ada; titik GPS tidak disimpan | `public/jarak.js` |
| Fasilitas terdekat | Tombol, dialog persetujuan (berlaku selama halaman terbuka), lalu satu permintaan POST ke Overpass dengan titik dibulatkan ke 3 desimal, pencarian 5 km, batas waktu 35 detik dengan tombol Batal. Gagal: tombol Coba lagi. Hasil tidak disimpan | `public/fasilitas.js` |

```mermaid
sequenceDiagram
    participant P as Pengguna
    participant L as LOKA di perangkat
    participant O as Server Overpass (luar LOKA)
    P->>L: Lihat fasilitas terdekat
    L->>P: Dialog: titik dibulatkan akan dikirim
    P->>L: Lanjutkan
    L->>O: Titik dibulatkan (3 desimal)
    O-->>L: Data OpenStreetMap (tak tepercaya)
    L->>P: Terdekat per kelompok, jarak lurus dari titik persis
```

Nama dari OpenStreetMap dibersihkan (karakter kontrol dibuang, maksimal 80 karakter) dan hanya ditulis lewat `textContent`. CSP `connect-src` memuat satu host Overpass secara persis. Service worker tidak menyimpan balasan lintas-asal.

**Cara pakai:** ketuk **Pijak**, ketuk peta (atau "Pakai lokasiku"), baca daftar, buka "Rekomendasi resmi", dan nyalakan layer KRB bila perlu. Tutup dengan X atau Esc.

**Cara mengetes:** `npm test`, lalu `npm run arsip` dan buka `/pijak`.

### Menu

| Menu | Isi |
| --- | --- |
| Kontak Darurat | Nomor layanan umum yang bisa diketuk |
| Pengaturan | Pilihan kinerja peta dan "Hapus data saya" |
| Syarat dan Ketentuan | Batas tanggung jawab dan sumber |
| Privasi dan Penyimpanan | Apa yang disimpan di perangkat dan apa yang keluar dari perangkat |
| Tentang, Cara Pakai, Sumber data dan lisensi | Versi aplikasi, panduan singkat, dan daftar lisensi |

### Izin lokasi

- Lokasi hanya diperlukan untuk fitur jarak. Sebelum browser meminta izin, LOKA menjelaskan dulu kegunaannya.
- "Nanti saja" tidak meminta apa pun. Kalau izin ditolak, pengguna bisa memilih titik di peta.
- Kalau izin sudah pernah diberikan, lokasi dibaca lagi saat LOKA mulai.
- Titik GPS tidak dikirim ke server LOKA dan tidak disimpan. Titik manual hanya tersimpan di perangkat dan bisa dihapus.

## 3. Kepatuhan aturan hackathon

| Aturan | Penerapan di LOKA |
| --- | --- |
| Status persis seperti MAGMA | Label level tidak ditafsirkan ulang dan tidak diprediksi |
| Waktu data | Ditampilkan dalam WIB, bersama sumber "MAGMA Indonesia, PVMBG" |
| Penanda data lama | Data dari cache menampilkan waktu pembaruannya. Lebih tua dari 15 menit, muncul "Data mungkin tertinggal" |
| Bukan kanal resmi | Keterangan "Bukan kanal peringatan resmi PVMBG" menyertai info bahaya |
| Tanpa logo instansi | Tidak memakai logo PVMBG, Badan Geologi, atau ESDM |
| Rahasia | Secret Key hanya di server dan tidak pernah dimasukkan ke repo atau riwayatnya. Repo hanya memuat `.env.example` tanpa rahasia |
| HTTPS | Aplikasi online memakai HTTPS |
| Tanpa uji serang | Tidak ada pemindaian atau pengujian penetrasi ke MAGMA. Tes otomatis memakai server tiruan |
| Batas login | Jeda 60 menit setelah login berhasil dan 10 menit setelah gagal. Token disimpan dan dipakai ulang |
| Hemat panggilan | Server memperbarui cache tiap 5 menit, berurutan dengan jeda minimal 3 detik. Balasan 429 dipatuhi |

## 4. Arsitektur

```mermaid
flowchart LR
    M[(MAGMA Indonesia)] -->|diambil berkala oleh server| S[Server LOKA]
    S --> C[(Cache dan waktu ambil)]
    C --> B[Browser pengguna]
    O[(OpenStreetMap)] -->|gambar peta dasar| B
    M -->|gambar layer KRB, hanya kalau dinyalakan| B
```

| Bagian | Teknologi dan tugas |
| --- | --- |
| Server | Node.js dan Express. Login, ambil data, simpan cache, sajikan halaman |
| Tampilan | HTML, CSS, JavaScript tanpa framework. Peta memakai Leaflet |
| Offline | Service worker dan web app manifest (PWA) |
| Penyebaran | Docker di Fly.io, satu mesin dengan penyimpanan tetap untuk token dan cache |

Permintaan pengguna hanya membaca cache dan tidak memicu panggilan data ke MAGMA. Satu pengecualian yang diizinkan panitia: gambar layer KRB dimuat browser langsung dari layanan peta publik MAGMA. Kalau pengambilan gagal, data terakhir tetap tampil dengan waktunya.

## 5. Cara menjalankan

Prasyarat: Node.js 26 atau lebih baru, dan kredensial API MAGMA dari panitia (tidak diperlukan untuk tes dan mode arsip).

```bash
git clone https://github.com/RyzzUnavailable/loka.git
cd loka
npm install
cp .env.example .env
npm start
```

Lalu buka `http://localhost:3000`. Isi `.env` sesuai nama variabel di `.env.example` (`.env` tidak masuk git):

| Variabel | Fungsi |
| --- | --- |
| `MAGMA_APP_ID` | Kredensial dari panitia |
| `MAGMA_SECRET_KEY` | Kredensial dari panitia |
| `MAGMA_BASE_URL` | Alamat dasar API. Kosong berarti bawaan |
| `DATA_DIR` | Folder token dan cache. Kosong berarti `data/` |
| `PORT` | Port server. Kosong berarti 3000 |
| `KRB_WMS_URL` | Alamat layanan peta KRB |
| `KRB_LAYER_NAMA` | Nama layer KRB. Kalau alamat atau nama kosong, tombol KRB tidak muncul |
| `TRUST_PROXY` | Jumlah proxy HTTPS di depan server |
| `CANONICAL_HOST` | Nama host utama untuk pengalihan. Kosong berarti tidak aktif |

**Mode arsip.** `npm run arsip` tidak pernah login atau memanggil MAGMA. Server hanya menyajikan cache yang sudah ada di `DATA_DIR`, lengkap dengan umur datanya. Tanpa berkas cache, peta tidak punya data gunung.

**Tes.** `npm test` memakai server tiruan dan kredensial palsu, tidak membaca `.env`, dan tidak memanggil MAGMA.

## 6. Keamanan

| Pemeriksaan | Hasil |
| --- | --- |
| `npm audit` (13 Desember 2026) | `found 0 vulnerabilities` |
| Riwayat git | Pemeriksaan manual oleh ketua tim pada 13 Desember 2026: tidak ada nilai rahasia dan tidak ada berkas sensitif di riwayat semua cabang. AI tidak membaca `.env` |

| Perlindungan | Keterangan |
| --- | --- |
| Header keamanan | Content Security Policy tanpa `unsafe-inline` dan `unsafe-eval`, HSTS saat lewat HTTPS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, tanpa `X-Powered-By` |
| Batas laju | 120 permintaan per menit per alamat IP untuk jalur data, disimpan sebentar di memori |
| Metode | Jalur data hanya menerima GET dan HEAD |
| Log bersih | Hanya kalimat tetap dan kode status, tanpa URL, token, secret, atau App ID. Dijaga tes otomatis |
| Tanpa unggahan | Tidak ada unggahan berkas, masukan bebas ke server, atau halaman admin |

## 7. Komponen

Disalin dari [KOMPONEN.md](KOMPONEN.md). Semua komponen runtime open source dengan lisensi yang jelas.

### Dependensi langsung

| Nama | Versi | Sumber | Lisensi |
| --- | --- | --- | --- |
| express | 5.3.0 | https://www.npmjs.com/package/express | MIT |
| dotenv | 18.0.10 | https://www.npmjs.com/package/dotenv | BSD-2-Clause |
| leaflet | 1.9.4 | https://www.npmjs.com/package/leaflet | BSD-2-Clause |

### Dependensi turunan

<details>
<summary>Daftar paket yang dibawa express dan dotenv</summary>

| Nama | Versi | Sumber | Lisensi |
| --- | --- | --- | --- |
| accepts | 2.0.0 | https://www.npmjs.com/package/accepts | MIT |
| body-parser | 2.4.0 | https://www.npmjs.com/package/body-parser | MIT |
| bytes | 3.1.2 | https://www.npmjs.com/package/bytes | MIT |
| call-bind-apply-helpers | 1.0.2 | https://www.npmjs.com/package/call-bind-apply-helpers | MIT |
| call-bound | 1.0.4 | https://www.npmjs.com/package/call-bound | MIT |
| content-disposition | 2.0.1 | https://www.npmjs.com/package/content-disposition | MIT |
| content-type | 2.1.0 | https://www.npmjs.com/package/content-type | MIT |
| cookie | 0.7.2 | https://www.npmjs.com/package/cookie | MIT |
| cookie-signature | 1.2.2 | https://www.npmjs.com/package/cookie-signature | MIT |
| debug | 4.4.3 | https://www.npmjs.com/package/debug | MIT |
| depd | 2.0.0 | https://www.npmjs.com/package/depd | MIT |
| dunder-proto | 1.0.1 | https://www.npmjs.com/package/dunder-proto | MIT |
| ee-first | 1.1.1 | https://www.npmjs.com/package/ee-first | MIT |
| encodeurl | 2.0.3 | https://www.npmjs.com/package/encodeurl | MIT |
| es-define-property | 1.0.1 | https://www.npmjs.com/package/es-define-property | MIT |
| es-errors | 1.3.0 | https://www.npmjs.com/package/es-errors | MIT |
| es-object-atoms | 1.1.2 | https://www.npmjs.com/package/es-object-atoms | MIT |
| escape-html | 1.0.3 | https://www.npmjs.com/package/escape-html | MIT |
| etag | 1.8.1 | https://www.npmjs.com/package/etag | MIT |
| finalhandler | 2.1.1 | https://www.npmjs.com/package/finalhandler | MIT |
| forwarded | 0.2.0 | https://www.npmjs.com/package/forwarded | MIT |
| fresh | 2.0.0 | https://www.npmjs.com/package/fresh | MIT |
| function-bind | 1.1.2 | https://www.npmjs.com/package/function-bind | MIT |
| get-intrinsic | 1.3.0 | https://www.npmjs.com/package/get-intrinsic | MIT |
| get-proto | 1.0.1 | https://www.npmjs.com/package/get-proto | MIT |
| gopd | 1.2.0 | https://www.npmjs.com/package/gopd | MIT |
| has-symbols | 1.1.0 | https://www.npmjs.com/package/has-symbols | MIT |
| hasown | 2.0.4 | https://www.npmjs.com/package/hasown | MIT |
| http-errors | 2.0.1 | https://www.npmjs.com/package/http-errors | MIT |
| iconv-lite | 0.7.3 | https://www.npmjs.com/package/iconv-lite | MIT |
| inherits | 2.0.4 | https://www.npmjs.com/package/inherits | ISC |
| ipaddr.js | 1.9.1 | https://www.npmjs.com/package/ipaddr.js | MIT |
| is-promise | 4.0.0 | https://www.npmjs.com/package/is-promise | MIT |
| math-intrinsics | 1.1.0 | https://www.npmjs.com/package/math-intrinsics | MIT |
| media-typer | 1.1.1 | https://www.npmjs.com/package/media-typer | MIT |
| merge-descriptors | 2.0.0 | https://www.npmjs.com/package/merge-descriptors | MIT |
| mime-db | 1.54.0 | https://www.npmjs.com/package/mime-db | MIT |
| mime-types | 3.0.2 | https://www.npmjs.com/package/mime-types | MIT |
| ms | 2.1.3 | https://www.npmjs.com/package/ms | MIT |
| negotiator | 1.1.0 | https://www.npmjs.com/package/negotiator | MIT |
| object-inspect | 1.14.0 | https://www.npmjs.com/package/object-inspect | MIT |
| on-finished | 2.4.2 | https://www.npmjs.com/package/on-finished | MIT |
| once | 1.4.0 | https://www.npmjs.com/package/once | ISC |
| parseurl | 1.3.3 | https://www.npmjs.com/package/parseurl | MIT |
| path-to-regexp | 8.4.2 | https://www.npmjs.com/package/path-to-regexp | MIT |
| proxy-addr | 2.0.8 | https://www.npmjs.com/package/proxy-addr | MIT |
| qs | 6.17.2 | https://www.npmjs.com/package/qs | BSD-3-Clause |
| range-parser | 1.3.0 | https://www.npmjs.com/package/range-parser | MIT |
| raw-body | 3.0.2 | https://www.npmjs.com/package/raw-body | MIT |
| router | 2.3.0 | https://www.npmjs.com/package/router | MIT |
| safer-buffer | 2.1.2 | https://www.npmjs.com/package/safer-buffer | MIT |
| send | 1.2.1 | https://www.npmjs.com/package/send | MIT |
| serve-static | 2.2.1 | https://www.npmjs.com/package/serve-static | MIT |
| setprototypeof | 1.2.0 | https://www.npmjs.com/package/setprototypeof | ISC |
| side-channel | 1.1.1 | https://www.npmjs.com/package/side-channel | MIT |
| side-channel-list | 1.0.1 | https://www.npmjs.com/package/side-channel-list | MIT |
| side-channel-map | 1.0.1 | https://www.npmjs.com/package/side-channel-map | MIT |
| side-channel-weakmap | 1.0.2 | https://www.npmjs.com/package/side-channel-weakmap | MIT |
| statuses | 2.0.2 | https://www.npmjs.com/package/statuses | MIT |
| toidentifier | 1.0.1 | https://www.npmjs.com/package/toidentifier | MIT |
| type-is | 2.1.0 | https://www.npmjs.com/package/type-is | MIT |
| unpipe | 1.0.0 | https://www.npmjs.com/package/unpipe | MIT |
| vary | 1.1.2 | https://www.npmjs.com/package/vary | MIT |
| wrappy | 1.0.2 | https://www.npmjs.com/package/wrappy | ISC |

</details>

### Font

| Nama | Versi | Sumber | Lisensi |
| --- | --- | --- | --- |
| Plus Jakarta Sans | 2.071 | <https://github.com/tokotype/PlusJakartaSans> | SIL Open Font License 1.1 |
| League Spartan | 2.002 (sementara) | <https://github.com/theleagueof/league-spartan> | SIL Open Font License 1.1 |

### Lingkungan

| Nama | Versi | Sumber | Lisensi |
| --- | --- | --- | --- |
| Node.js | 26 atau lebih baru | https://nodejs.org | MIT |

### Aset

| Aset | Berkas | Sumber | Lisensi |
| --- | --- | --- | --- |
| Ikon aplikasi | `public/ikon/` | Dibuat sendiri oleh `scripts/buat-ikon.js` (kecuali ikon GitHub di bawah) | Bagian dari karya LOKA |
| Favicon | `public/favicon.svg` | Berkas SVG di repo ini | Bagian dari karya LOKA |
| Ikon antarmuka | Path SVG di `public/index.html` dan `public/*.js` | Ditulis langsung di kode, tanpa memasang pustaka ikon | Bagian dari karya LOKA |
| Ikon GitHub (Octicons `mark-github`, `@primer/octicons` 19.43.0) | `public/ikon/mark-github.svg` | Salinan `build/svg/mark-github-24.svg` dari <https://www.npmjs.com/package/@primer/octicons>, aset statis, bukan dependensi runtime | MIT, teks di `public/ikon/LICENSE-octicons.txt`. Dipakai hanya untuk menaut ke repositori GitHub tim, mengikuti pedoman merek GitHub |
| Logo Politeknik Sinar Mas Berau Coal | `public/assets/logo-kampus.png` | Berkas dari kampus, hanya diperkecil jadi tinggi 80 piksel | Milik Politeknik Sinar Mas Berau Coal, dipakai untuk atribusi pembuat. Bukan bagian lisensi karya LOKA |

### Layanan dan data eksternal

| Nama | Dipakai untuk | Lisensi data | Syarat |
| --- | --- | --- | --- |
| Data dan layer peta KRB MAGMA Indonesia, PVMBG | Data gunung api, laporan, dan layer KRB | Milik PVMBG, Badan Geologi | Dipakai sesuai ketentuan MAGMA API Hackathon 2026, dengan atribusi "MAGMA Indonesia, PVMBG" |
| OpenStreetMap (tile peta di `tile.openstreetmap.org`) | Gambar peta dasar | ODbL 1.0 | Wajib menampilkan atribusi "© OpenStreetMap contributors" (ada di pojok peta). Server tile OSM untuk pemakaian ringan, mengikuti kebijakan pemakaian tile OSM. Kalau trafik membesar, perlu penyedia tile lain. |

### Alat bantu pengembangan

| Nama | Dipakai untuk | Lisensi |
| --- | --- | --- |
| `node:test` (bawaan Node.js) | Menjalankan tes lewat `npm test`, tanpa paket tambahan | MIT (bagian dari Node.js) |

## 8. Pemakaian AI

Ringkasnya:

- **Claude (chat):** perencanaan, keputusan, desain, dan tinjauan. Keputusan akhir tetap di tim.
- **Claude Code (Sonnet 5.5):** kode, tes, dan dokumentasi.
- **ChatGPT** hanya tanya jawab konsep dan **Gemini** hanya arti istilah. Tidak ada kode atau teks dari keduanya yang dipakai.
- Aplikasi LOKA sendiri tidak memakai AI.

Tabel lengkap, disalin dari [PEMAKAIAN-AI.md](PEMAKAIAN-AI.md):

| Tanggal | Alat | Bagian | Peran AI | Peran manusia |
| --- | --- | --- | --- | --- |
| 2026-12-11 | Claude Code (Sonnet 5.5) | Kerangka server (v0.1.0): `package.json`, `server.js`, `public/`, `.env.example`, `docs/` | Menulis draf kode dan dokumentasi sesuai rencana yang disetujui | Menentukan tugas dan batasan, menyetujui rencana, mengecek di browser, memutuskan commit |
| 2026-12-11 | Claude (chat, claude.ai) | Perencanaan, penyusunan CLAUDE.md dan prompt, review kode | Membantu merencanakan, menyusun CLAUDE.md dan prompt, serta mereview kode | Menentukan arah proyek dan memutuskan hasil akhir |
| 2026-12-11 | Claude Code (Sonnet 5.5) | Login MAGMA, token, cache, `/api/status-gunung`, favicon, tes otomatis (`src/`, `test/`, `docs/CARA-KERJA-DATA.md`) | Menulis draf kode, tes, dan dokumentasi sesuai rencana yang disetujui. Tidak membaca `.env` dan tidak memanggil MAGMA asli | Menentukan aturan login dan jeda, menyetujui rencana, menambah aturan balasan 200 tidak valid, mengetes dan memutuskan commit |
| 2026-12-11 | Claude Code (Sonnet 5.5) | Peta v0.2.0: daftar gunung dan cache, penjadwal, `/api/gunung`, halaman Leaflet (`public/`, `src/`, `scripts/`, `test/`, `docs/PETA.md`) | Menulis draf kode, tes, skrip data contoh, dan dokumentasi sesuai rencana yang disetujui. Tidak membaca `.env` dan tidak memanggil MAGMA asli | Menentukan lingkup, bentuk data dari dokumentasi resmi, urutan warna level, menyetujui rencana, mengecek di browser, memutuskan commit |
| 2026-12-12 | Claude Code (Sonnet 5.5) | Rombak tampilan (Tahap A): token desain, font lokal dan lisensinya, menu tiga fitur, tes, pembaruan `CLAUDE.md`, penghapusan skrip data contoh (`public/`, `test/`, `docs/`) | Menulis draf kode, tes, dan dokumentasi sesuai rencana yang disetujui. Mengambil teks lisensi font dari repo sumbernya. Mencoba mengecek jalur OpenStreetMap lewat Overpass publik (belum berhasil, server penuh). Tidak membaca `.env` dan tidak memanggil MAGMA | Menyiapkan desain dan token, menentukan arah baru (tiga fitur, data asli), menjawab pertanyaan teknis, menyetujui rencana, memutuskan commit |
| 2026-12-12 | Impeccable 4.13.8 (skill desain untuk Claude Code, Apache 2.0, dipasang di `.claude/`) | Panduan desain tampilan: berkas konteks produk `PRODUCT.md` | Skill berisi panduan dan perintah untuk merancang, mengkritik, mengaudit, dan memoles antarmuka web, dipakai lewat Claude Code. Bagian lain yang dipakai: belum diketahui | Ryzz menentukan arah desain dan memutuskan hasil akhir |
| 2026-12-13 | Claude Code (Sonnet 5.5) | Revisi Kata Siapa: rekomendasi resmi dilipat, tata letak landscape pendek (`public/`, `scripts/`, `test/`, `docs/`) | Menulis draf kode, tes, dan dokumentasi, mengukur tampilan di Chrome headless dengan host luar diblokir. Tidak membaca `.env` dan tidak memanggil MAGMA | Menentukan masalah dan batasan, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | Kata Siapa gaya "tanya LOKA": pembaca perintah dengan aturan kata, kolom ketik di bawah, saran (`public/`, `scripts/`, `test/`, `docs/`). Aplikasinya sendiri tidak memakai AI | Menulis draf kode, tes, dan dokumentasi, mengukur tampilan di Chrome headless dengan host luar diblokir. Tidak membaca `.env` dan tidak memanggil MAGMA | Menentukan tujuan dan batasan, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | Peta ikut menjawab di Kata Siapa: garis jarak, cincin, dan penyesuaian tampilan (`public/`, `scripts/`, `test/`, `docs/`) | Menulis draf kode, tes, dan dokumentasi, mengukur tampilan di Chrome headless dengan host luar diblokir. Tidak membaca `.env` dan tidak memanggil MAGMA | Menentukan tujuan dan batasan, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | Kata Siapa mulai di tengah, saran dibungkus, dan animasi pill ke kartu ke panel (`public/`, `scripts/`, `test/`, `docs/`) | Menulis draf kode, tes, dan dokumentasi, mengukur tampilan dan animasi di Chrome headless dalam mode arsip. Tidak membaca `.env` dan tidak memanggil MAGMA | Menentukan tujuan dan batasan, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | Kata Siapa jadi wadah bawah yang tumbuh, bukan modal (`public/`, `scripts/`, `test/`, `docs/`) | Menulis draf kode, tes, dan dokumentasi, mengukur dan menguji tampilan di Chrome headless dalam mode arsip. Tidak membaca `.env` dan tidak memanggil MAGMA | Menentukan desain dan batasan, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | Susun ulang wadah Kata Siapa jadi satu baris dengan tab judul, mengikuti desain pemilik (`public/`, `scripts/`, `test/`, `docs/`) | Menulis draf kode, tes, dan dokumentasi, mengukur dan memotret tampilan di Chrome headless dalam mode arsip. Tidak membaca `.env` dan tidak memanggil MAGMA | Membuat desain dan batasan, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | Perbaikan Kata Siapa menutup lapisan lain, perintah elevasi, provinsi, dan ringkasan, serta morph dari pil bar fitur (`public/`, `scripts/`, `test/`, `docs/`) | Mereproduksi bug, menulis draf kode, tes, dan dokumentasi, mengukur dan memotret tampilan di Chrome headless dalam mode arsip. Tidak membaca `.env` dan tidak memanggil MAGMA | Melaporkan bug, menentukan desain dan batasan, mengecek hasil |
| 2026-12-11 sampai 2026-12-13 | Claude (chat, claude.ai) | Perencanaan, prompt tugas, dan review selama pengembangan sampai rilis | Membantu menyusun rencana dan prompt serta mereview hasil | Menentukan arah proyek dan memutuskan hasil akhir |
| 2026-12-13 | Claude (lewat browser) | Tag dan rilis di GitHub | Membantu membuat tag dan rilis lewat browser | Menentukan nomor versi dan menyetujui rilis |
| Desember 2026 | Claude (chat, claude.ai) | Draf surat pernyataan untuk lomba | Membuat draf surat | Memeriksa, menyunting, dan memutuskan isi akhir |
| Desember 2026 | ChatGPT | Hanya tanya jawab konsep umum. Tidak ada kode atau teks darinya yang masuk hasil karya | Menjawab pertanyaan konsep umum | Bertanya untuk memahami konsep |
| Desember 2026 | Gemini | Hanya menanyakan arti istilah. Tidak ada kode atau teks darinya yang masuk hasil karya | Menjelaskan arti istilah | Bertanya untuk memahami istilah |
| 2026-12-13 | Claude Code (Sonnet 5.5) | Persiapan rilis v2.0.0: pemeriksaan riwayat git, nomor versi, `README.md`, `docs/` | Memeriksa riwayat berdasarkan pola tanpa membaca `.env`, menjalankan tes, menulis draf dokumentasi, membuat commit sesuai instruksi | Menentukan langkah dan batasan, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | R9: bar cari dan legenda saat menu terbuka, transisi ke Pijak, tab Kata Siapa satu bentuk, animasi saran, sheet Segera (`public/`, `scripts/`, `test/`, `docs/`) | Mereproduksi bug, menulis draf kode, tes, dan dokumentasi, memotret dan mengukur di Chrome headless dalam mode arsip dengan `.env` tidak dimuat. Tidak membaca `.env` dan tidak memanggil MAGMA | Melaporkan bug, menentukan desain dan batasan, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | R10: redirect host kanonik ke loka.lat (`src/app.js`, `fly.toml`, `.env.example`, `test/`, `docs/`) | Menulis draf kode, tes, dan dokumentasi, menjalankan tes. Tidak membaca `.env` dan tidak memanggil MAGMA | Menentukan aturan redirect dan batasan, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | R11: morph segmen Kata Siapa menjadi tab, perintah baru, dan daftar contoh (`public/`, `scripts/`, `test/`, `docs/`) | Menulis draf kode, tes, dan dokumentasi, memotret dan mengukur di Chrome headless dalam mode arsip (tanpa MAGMA). AI tidak membuka `.env` | Menentukan desain, perintah, dan batasan, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | R12: hierarki tombol Pijak, warna aksi hapus, penanda peta mengikuti jawaban, kartu ringkasan Kata Siapa, pudar placeholder dan Kirim (`public/`, `scripts/`, `test/`, `docs/`) | Menulis draf kode, tes, dan dokumentasi, mengukur dan memotret di Chrome headless dalam mode arsip. AI tidak membuka `.env`, tanpa MAGMA | Menentukan perubahan dan batasan, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | R13: ritme jarak teks di panel Kata Siapa (`public/`, `scripts/`, `test/`, `docs/`) | Menulis draf perbaikan dan dokumentasi, menjalankan tes, mengukur di Chrome headless dalam mode arsip. AI tidak membuka `.env`, tanpa MAGMA | Melaporkan masalah, menentukan aturan jarak, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | R14: menu tiga kelompok, Kontak Darurat, Syarat, Privasi, penjelasan izin lokasi, ikon tombol KRB (`public/`, `scripts/`, `test/`, `docs/`, `README.md`) | Menulis draf kode, tes, teks Syarat dan Privasi dari audit kode, dan dokumentasi; mengukur dan memotret di Chrome headless dalam mode arsip; membaca halaman kebijakan OpenTopoMap. AI tidak membuka `.env`, tanpa MAGMA | Menentukan isi, urutan, dan batasan, meninjau teks hukum, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | R15: ikon GitHub, warna logo kampus, tampilan Kontak Darurat, tombol Hapus data saya (`public/`, `scripts/`, `test/`, `docs/`) | Menulis draf kode, tes, keterangan tiap layanan darurat, dan dokumentasi; mengukur dan memotret di Chrome headless dalam mode arsip. AI tidak membuka `.env`, tanpa MAGMA | Menentukan isi dan batasan, memverifikasi nomor darurat, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | R16: rencana pengembangan di `README.md`, `docs/DOKUMENTASI.md`, pemindaian sebelum repo dibuat publik (`README.md`, `docs/`) | Menulis draf dokumentasi, memindai pola di berkas tanpa menampilkan isinya, menjalankan `npm audit` dan tes. AI tidak membuka `.env`, tanpa MAGMA | Menentukan isi dan batasan, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | R17: ikon GitHub dari Octicons di kaki menu, ukuran teks pembuat, perbaikan dokumentasi (`public/`, `test/`, `docs/`, `README.md`) | Menulis draf perubahan, mengunduh `@primer/octicons` untuk mengambil satu berkas SVG, mengukur tepi logo, menjalankan tes dan audit kontras, memotret di Chrome headless dalam mode arsip, membuat commit. AI tidak membuka `.env`, tanpa MAGMA | Menentukan isi dan batasan, menjalankan pemeriksaan riwayat git, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | R18: tautan GitHub berlabel dan logo kampus rata kanan di kaki menu, SW 58 (`public/`, `test/`, `docs/`) | Menulis draf perubahan, menjalankan tes dan audit kontras, memotret di Chrome headless dalam mode arsip, membuat commit, memindai pola rahasia di berkas yang dilacak git. AI tidak membuka `.env`, tanpa MAGMA | Menentukan isi dan batasan, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | R19: perbaikan tampilan HP v2.0.1: saran Kata Siapa saat jawaban tampil, bar fitur lebih kecil, header saat keyboard terbuka, SW 59 (`public/`, `test/`, `docs/`, `README.md`) | Mereproduksi bug keyboard di Chrome headless (mode arsip), menulis draf perbaikan, tes, dan dokumentasi, memotret sebelum dan sesudah, menjalankan tes dan audit kontras, membuat commit. AI tidak membuka `.env`, tanpa MAGMA | Melaporkan bug, menentukan perbaikan dan batasan, mengecek hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | P1: fitur Pijak versi minimal: satu titik, 3 gunung terdekat, rekomendasi resmi, cincin, layer KRB, SW 60 (`public/`, `scripts/`, `test/`, `docs/`, `README.md`) | Menulis draf kode, tes, dan dokumentasi, memotret di Chrome headless (mode arsip, alamat KRB tiruan), menjalankan tes dan audit kontras, membuat commit. AI tidak membuka `.env`, tanpa MAGMA | Menentukan konsep, aturan kata, dan batasan; memeriksa hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | P2: fasilitas terdekat di Pijak (Overpass/OpenStreetMap sebagai sumber data, bukan AI), dialog persetujuan, Privasi dan Syarat, perapian tata letak Pijak, tes, SW 61 (`public/`, `src/`, `test/`, `docs/`, `README.md`) | Menulis draf kode, tes, dan dokumentasi; memotret di Chrome headless dengan data sample dan Overpass tiruan; satu panggilan nyata ke Overpass tanpa menyimpan isi (balasan bukan JSON); membuat commit. AI tidak membuka `.env`, tanpa MAGMA | Menentukan fitur, aturan privasi, aturan kata, dan batasan; memeriksa hasil |
| 2026-12-13 | Claude Code (Sonnet 5.5) | P3: perbaikan fasilitas terdekat setelah tes nyata (batas waktu, kueri, satu server, tombol Batal), panel Pijak diringkas, aturan Overpass di `CLAUDE.md`, SW 62 (`public/`, `src/`, `test/`, `docs/`) | Menulis draf perubahan, menjalankan tes dan audit kontras, memeriksa CSP dan tampilan di Chrome headless dengan host luar diblokir, membuat commit. AI tidak membuka `.env`, tanpa MAGMA, tanpa panggilan Overpass | Mengetes dengan panggilan nyata, menentukan perbaikan, memeriksa hasil |

## 9. Batasan dan rencana pengembangan

- Di layar sangat pendek (misalnya 360x640), panel Kata Siapa dapat menutupi tombol lapisan peta. Menutup panel mengembalikannya.
- Di layar 320x568, menu perlu digulir sedikit selama pita "Data mungkin tertinggal" tampil.
- Pijak versi minimal: cincin hanya untuk angka jarak yang ditulis sebagai "radius" di rekomendasi. Angka lain hanya terbaca di kutipan.
- Di layar sangat pendek (tinggi di bawah 600, atau landscape) panel Pijak hanya memuat 2 gunung tanpa digulir.
- Fasilitas terdekat bergantung pada server Overpass publik dan kelengkapan data OpenStreetMap. Server bisa butuh belasan detik (tes nyata: 14,5 detik untuk Yogyakarta, sebelum kueri dipercepat).
- Data mengikuti MAGMA dan bisa tertunda.
- Gambar peta dasar memakai server ubin OpenStreetMap yang ditujukan untuk pemakaian ringan.

Rencana berikutnya ada di [README, bagian Rencana pengembangan](../README.md#rencana-pengembangan).
