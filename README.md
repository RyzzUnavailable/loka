<div align="center">

# LOKA

### Lega karena tahu, bukan karena dijamin aman.

Info bahaya geologi untuk masyarakat, memakai data **MAGMA Indonesia (PVMBG)**.

<br>

![Versi](https://img.shields.io/badge/versi-3.0.0-6B7A4A?style=flat-square&labelColor=1D2114)
![Node.js](https://img.shields.io/badge/Node.js-26%2B-6B7A4A?style=flat-square&logo=nodedotjs&logoColor=white&labelColor=1D2114)
![Express](https://img.shields.io/badge/Express-5-6B7A4A?style=flat-square&logo=express&logoColor=white&labelColor=1D2114)
![Leaflet](https://img.shields.io/badge/Leaflet-1.9.4-6B7A4A?style=flat-square&logo=leaflet&logoColor=white&labelColor=1D2114)
![PWA](https://img.shields.io/badge/PWA-mobile--first-6B7A4A?style=flat-square&logo=pwa&logoColor=white&labelColor=1D2114)

**Tim Velography** | MAGMA API Hackathon 2026 | Geological Disaster Resilience

[Aplikasi online](#tautan) | [Video demo](#tautan) | [Dokumentasi](docs/DOKUMENTASI.md) | [Cara pakai](#cara-pakai-singkat)

</div>

<br>

> [!IMPORTANT]
> LOKA **bukan kanal peringatan resmi PVMBG**. Status gunung api ditampilkan persis seperti dari MAGMA Indonesia, PVMBG. LOKA tidak menafsirkan ulang, tidak memprediksi, dan tidak menjamin keamanan. Untuk keputusan keselamatan, rujuk MAGMA Indonesia, PVMBG.

<!-- Screenshot: simpan di docs/gambar/ lalu tampilkan di sini setelah tersedia.
<div align="center">
  <img src="docs/gambar/peta.png" alt="Peta gunung api LOKA di layar HP" width="280">
  <img src="docs/gambar/detail.png" alt="Detail gunung di LOKA" width="280">
</div>
-->

## Tautan

| | |
| --- | --- |
| 🌐 **Aplikasi online** | https://loka.lat/ (HTTPS) |
| 📘 **Dokumentasi tertulis** | [docs/DOKUMENTASI.md](docs/DOKUMENTASI.md) |
| 💻 **Kode sumber** | https://github.com/RyzzUnavailable/loka |
| 🎬 **Video demo** | [Folder Google Drive](https://drive.google.com/drive/folders/1nZ8f-ekEUQg-eWMfXcAxIOg5oBdkOY2D?usp=drive_link) |
| 👥 **Tim** | Muhammad Rizky Handoko (ketua) dan Lionel Azarya Londongbassi, D3 Survei dan Pemetaan, Politeknik Sinar Mas Berau Coal |

## Daftar isi

- [Masalah yang ingin diselesaikan](#masalah-yang-ingin-diselesaikan)
- [Fitur utama](#fitur-utama)
- [Riwayat versi dan rencana](#riwayat-versi-dan-rencana)
- [Cara kerja data](#cara-kerja-data)
- [Pemanfaatan API MAGMA](#pemanfaatan-api-magma)
- [Akurasi dan atribusi informasi](#akurasi-dan-atribusi-informasi)
- [Teknologi yang digunakan](#teknologi-yang-digunakan)
- [Petunjuk instalasi](#petunjuk-instalasi)
- [Cara pakai singkat](#cara-pakai-singkat)
- [Keamanan dan privasi](#keamanan-dan-privasi)
- [Komponen, lisensi, dan pemakaian AI](#komponen-lisensi-dan-pemakaian-ai)
- [Hak kekayaan intelektual](#hak-kekayaan-intelektual)

## Masalah yang ingin diselesaikan

Sebelum naik gunung, pendaki biasanya mencari kabar lewat grup chat, media sosial, atau potongan tangkapan layar. Kabar itu sering tanpa sumber dan tanpa waktu, sehingga sulit dibedakan mana yang resmi dan mana yang sudah usang. Data resminya ada di MAGMA Indonesia, tetapi tidak selalu mudah dibuka sekilas di HP, terutama dengan sinyal lemah.

LOKA menampilkan data resmi itu dalam satu peta yang ringan dan tenang di layar HP, selalu dengan sumber dan waktu pembaruannya. Rasa lega datang dari tahu, bukan dari jaminan.

## Fitur utama

LOKA adalah aplikasi web (PWA) yang dirancang mobile-first dan tetap nyaman di PC. Bar fitur memuat tiga bagian:

| Fitur | Tagline | Status |
| --- | --- | --- |
| 🥾 **MDPL** (Mendaki Dengan Perasaan Lega) | Lega karena tahu, bukan karena dijamin aman. | ✅ Tersedia sejak v1.0.0 |
| 🗣️ **Kata Siapa** | Dari kata ke data. | ✅ Tersedia di v2.0.0 |
| 📍 **Pijak** | Bijak sebelum berpijak. | ✅ Versi minimal (v3.0.0) |

### Yang sudah berjalan di MDPL

| | Fitur | Keterangan |
| --- | --- | --- |
| 🗺️ | **Peta gunung api Indonesia** | Tiap gunung satu penanda. Level dibedakan dengan **warna dan angka romawi sekaligus**, jadi tidak bergantung pada warna saja. Gunung yang berdekatan digabung dalam satu penanda berisi jumlah, dan terurai saat peta diperbesar |
| 🎨 | **Legenda level** | Empat level (Level I Normal sampai Level IV Awas) beserta jumlah gunung di tiap level, selalu tampak di kiri atas |
| 🔎 | **Pencarian gunung** | Cari berdasarkan nama, lalu pilih dari daftar yang dikelompokkan per level. Bisa dipakai dengan keyboard |
| 📄 | **Detail gunung** | Nama, wilayah, ketinggian, status persis seperti MAGMA, waktu data, dan sumber. Di HP tampil sebagai sheet, di PC sebagai panel |
| 📋 | **Rekomendasi resmi** | Rekomendasi dari laporan MAGMA untuk gunung terpilih, ditampilkan apa adanya beserta sumber dan tanggalnya. Kalau belum ada, tertulis belum tersedia |
| 📏 | **Jarak dari lokasimu** | Dihitung di perangkatmu. Lokasi hanya diminta saat kamu mengetuk "Lihat jarak" (atau otomatis kalau izinnya sudah kamu berikan). Kalau izin ditolak, kamu bisa memilih titik di peta. Posisi tidak dikirim ke server |
| 🌋 | **Layer KRB** | Peta Kawasan Rawan Bencana gunung api, bisa dinyalakan dan dimatikan, lengkap dengan legenda resmi layernya. LOKA tidak menafsirkan ulang arti warnanya |
| 📲 | **Dipasang sebagai aplikasi** | Bisa ditambahkan ke layar utama. Tetap bisa dibuka tanpa jaringan dan menampilkan data tersimpan terakhir |
| 🧾 | **Strip sumber** | Selalu tampak di bawah: "MAGMA Indonesia, PVMBG", waktu data (WIB), dan "Bukan kanal peringatan resmi PVMBG" |
| ⏳ | **Penanda data lama** | Saat data sudah lama atau server MAGMA tidak terjangkau, tampil pesan "Data mungkin tertinggal" beserta umurnya. Data lama tidak pernah ditampilkan seolah terkini |
| 🔗 | **Bagikan** | Teks ringkas berisi nama, level, waktu WIB, dan sumber, tanpa tafsiran |
| ⚙️ | **Menu** | Kontak Darurat (nomor layanan umum yang bisa diketuk), Pengaturan (Hapus data saya dan kinerja peta), Tentang LOKA, Syarat dan Ketentuan, Privasi dan Penyimpanan, Cara Pakai, serta Sumber data dan lisensi |
| 🙋 | **Penjelasan sebelum izin lokasi** | Sebelum browser meminta izin, LOKA menjelaskan dulu untuk apa lokasi dipakai. "Nanti saja" tidak meminta apa pun, dan titik manual tetap bisa dipilih |

### Yang sudah berjalan di Kata Siapa

Tanya singkat atau tempel kabar yang kamu terima, lalu cocokkan dengan data resmi. Teksnya dibaca dengan aturan kata sederhana di perangkatmu, **tanpa AI**.

| | Fitur | Keterangan |
| --- | --- | --- |
| 💬 | **Cek kabar** | Nama gunung di dalam kabar dikenali, lalu tampil ringkasan resminya: level, elevasi, provinsi, waktu data, dan sumber. Rekomendasi resmi ada di detail MDPL. Salah ketik kecil ditanyakan ulang dengan "Maksudmu ..." |
| 📍 | **Gunung terdekat** | Tiga gunung terdekat dengan jarak garis lurus. Peta ikut menarik garis dan cincin jarak dari titikmu |
| 🚦 | **Menurut level** | Misalnya "level Siaga", "gunung level tertinggi", atau "ringkasan" jumlah gunung per level |
| ⛰️ | **Menurut elevasi dan provinsi** | Misalnya "gunung api tertinggi" atau "gunung di Jawa Timur" |
| 🔮 | **Tanpa ramalan** | Pertanyaan soal prakiraan dijawab bahwa LOKA tidak memprediksi, lalu yang tampil hanya status resmi saat ini |
| 🗺️ | **Peta tetap hidup** | Kata Siapa berupa wadah di bagian bawah, bukan jendela yang menutup peta. Peta hanya menampilkan gunung yang cocok dengan jawaban, dan tiap kartu punya tombol "Lihat di MDPL" |

Teks yang kamu ketik tidak dikirim ke server dan tidak disimpan.

### Yang sudah berjalan di Pijak

Di mana kita berpijak, kita harus bijak. Taruh satu titik (misalnya calon kos, kontrakan, atau lahan), lalu lihat data resmi di sekitarnya, apa adanya. **LOKA tidak menilai lokasi.**

| | Fitur | Keterangan |
| --- | --- | --- |
| 📍 | **Satu titik** | Ketuk peta, "Pakai lokasiku", atau titik manual yang tersimpan di perangkat |
| 🌋 | **3 gunung terdekat** | Jarak lurus, level persis seperti MAGMA, waktu data WIB, dan garis di peta |
| 📋 | **Rekomendasi resmi** | Kutipan utuh dengan nomor dan tanggal laporan. Cincin digambar hanya kalau angka jaraknya (ke segala arah) tertulis di kutipan |
| 🗺️ | **Layer KRB** | Bisa dinyalakan dari panel. LOKA tidak menyatakan titik ada di dalam atau di luar kawasan |

Rencana berikutnya ada di [Riwayat versi dan rencana](#riwayat-versi-dan-rencana). Fitur fasilitas terdekat belum aktif (dimatikan lewat penanda fitur).

### Batasan yang diketahui

- Di layar sangat pendek (misalnya 360x640), panel Kata Siapa dapat menutupi tombol lapisan peta; menutup panel mengembalikannya.
- Di layar 320x568, menu perlu digulir sedikit selama pita "Data mungkin tertinggal" tampil.

**Alamat:** `/mdpl` adalah fitur MDPL. `/kata-siapa` adalah fitur Kata Siapa. `/pijak` adalah fitur Pijak. Alamat yang tidak dikenal mendapat halaman 404 yang sama.

## Riwayat versi dan rencana

Tiap fitur besar dikerjakan di satu cabang (branch) dari `main` yang bersih, lalu dirilis sebagai satu versi bertag.

| Versi | Isi | Cabang | Status |
| --- | --- | --- | --- |
| **LOKA v0.1.0: Fondasi** | Kerangka server Express, login MAGMA, cache status gunung | `feat/kerangka-server`, `feat/login-cache` | Rilis |
| **LOKA v1.0.0: MDPL** | Desain v1.1: legenda level, layer KRB, menu cara pakai, pengaturan dan tentang, rute `/mdpl` `/kata-siapa` `/pijak`, halaman 404, mode arsip pra-tayang | `feat/desain-v1-1` | Rilis, tayang |
| **LOKA v2.0.0: Kata Siapa** | Kata Siapa, menu disusun ulang, kontak darurat, syarat, privasi, dan penjelasan izin lokasi | `feat/kata-siapa-pintar` | Rilis, tayang |
| **LOKA v2.0.1: Perbaikan Mobile** | Bar fitur HP lebih kecil, header tetap tampil saat keyboard HP terbuka, saran disembunyikan saat jawaban tampil | `fix/mobile-ui` | Rilis |
| **LOKA v3.0.0: Pijak** | Jarak ke 3 gunung terdekat, level resmi, rekomendasi resmi, garis jarak, dan layer KRB | `feat/pijak` | Rilis, tayang |
| **LOKA v3.1.0: Arsip Data** | Unduh semua data API sebagai cadangan offline, /api/arsip, dan label "Data arsip" | `feat/arsip` | Rencana |
| **LOKA v3.2.0: Mobile dan Grid** | Panel bisa digulir, tampilan HP lebih kecil, grid 4px, sudut membulat 4/8/12/16 dan pil | `feat/mobile-grid` | Rencana |
| **LOKA v3.3.0: Saran dan Mode Pengembang** | Kotak saran dan panel pengembang (ketuk versi 7 kali) | `feat/saran-dev` | Rencana |
| **LOKA v3.4.0: Peta Dasar** | Ganti peta dasar | `feat/basemap` | Rencana |
| **LOKA v3.5.0: Mode Gelap** | Tema gelap | `feat/dark-mode` | Rencana |
| **LOKA v3.6.0: Data MAGMA Lain** | Gempa dan tsunami, gerakan tanah, VEN, VONA | `feat/data-lain` | Rencana |
| **LOKA v3.7.0: Kamera Gunung** | Gambar CCTV dan IRCAM resmi MAGMA | `feat/kamera` | Rencana |
| **LOKA v3.8.0: Pijak Lanjutan** | Cek titik di dalam KRB lewat my-location | `feat/pijak-krb` | Rencana |
| **LOKA v3.9.0: Jalur Pendakian** | Jalur pendakian (data statis) | `feat/jalur` | Rencana |
| **LOKA v3.10.0: Notifikasi Lokal** | Notifikasi di perangkat | `feat/notifikasi` | Rencana |
| **LOKA v4.0.0: Setelah Penilaian** | Tampilan 3D/DEM, pemeriksaan keamanan, dan Cloudflare | `feat/v4` | Rencana |

Ide lain yang belum dijadwalkan: kontak BPBD per wilayah, jalur evakuasi (MAGMA tidak menyediakan data ini, sumber yang dijajaki: Satu Data Bencana BNPB, dan diberi label bukan data PVMBG), serta bagikan dengan gambar.

### Aturan rilis

1. Satu fitur utama = satu cabang dari `main` yang bersih.
2. Rilis hanya jika tes, audit kontras, dan cek tampilan (HP, tablet, desktop) lolos.
3. Uji dulu di server pra-tayang, lalu rilis sekali ke loka.lat dengan versi sebelumnya siap dipulihkan.
4. Commit dan tag bertanda tangan (lencana Verified), digabung lewat permintaan tarik (pull request).
5. Perubahan dicatat di tabel ini lewat cabang `docs/*` dan permintaan tarik.

Skema tag: x.1.0 untuk fitur besar, x.x.1 untuk perbaikan kecil.

Status gunung tetap ditampilkan apa adanya dari MAGMA Indonesia, PVMBG, tanpa tafsiran dan tanpa prediksi.

## Cara kerja data

```mermaid
flowchart LR
    M[(MAGMA Indonesia)] -->|server saja, tiap 5 menit| S[Server LOKA]
    S --> C[(Cache + waktu ambil)]
    U[Browser pengguna] -->|hanya membaca| C
```

Server LOKA mengambil data dari MAGMA secara berkala dan menyimpannya sebagai cache beserta waktu pengambilannya. Browser pengguna hanya membaca cache itu dan tidak pernah memanggil MAGMA. Penjelasan lengkap ada di [docs/CARA-KERJA-DATA.md](docs/CARA-KERJA-DATA.md), dan tampilan peta di [docs/PETA.md](docs/PETA.md).

## Pemanfaatan API MAGMA

Data MAGMA adalah sumber utama LOKA. Server memakai API MAGMA untuk tiga jenis data:

| Data dari MAGMA | Dipakai untuk |
| --- | --- |
| Daftar gunung api | Penanda di peta: nama, lokasi, wilayah, ketinggian |
| Ringkasan status gunung api | Level dan waktu data di legenda, penanda, dan detail |
| Laporan gunung api | Rekomendasi resmi di detail gunung |

Layer KRB berasal dari layanan peta MAGMA dan dimuat langsung oleh peta. Atribusinya tampil di keterangan layer.

**Ketentuan pemakaian yang dijalankan:**

- 🔐 **Semua panggilan data dari server (backend).** Browser pengguna tidak pernah memanggil API MAGMA dan tidak pernah memegang App ID, Secret Key, atau token.
- 🔑 **Login hemat.** Token disimpan dan dipakai ulang, termasuk setelah server dimulai ulang. Jeda antar-login 60 menit setelah berhasil dan 10 menit setelah gagal, jauh di bawah batas 1 login per jam. Waktu percobaan dicatat sebelum login dipanggil.
- 📦 **Cache dan batas panggilan.** Pembaruan tiap 5 menit, jenis data diambil berurutan dengan jeda minimal 3 detik. Permintaan pengguna tidak pernah memicu panggilan ke MAGMA.
- ⏱️ **Menghormati batas dari MAGMA.** Balasan 429 dihormati lewat `Retry-After`. Balasan 200 yang tidak valid tidak menimpa cache.
- 🚫 **Tanpa pengujian keamanan terhadap MAGMA.** Hanya endpoint yang tercantum di dokumentasi resmi yang dipanggil. Tes otomatis memakai server MAGMA tiruan, bukan MAGMA asli.

> [!NOTE]
> Kredensial MAGMA (app id, secret, dan token) bersifat rahasia dan tidak pernah disimpan di repository ini. Dokumentasi endpoint dapat dibaca lewat koleksi Postman resmi dari panitia, tetapi dokumen di sini tidak memuat contoh respons aslinya.

## Akurasi dan atribusi informasi

- Setiap tampilan informasi bahaya memuat sumber **"MAGMA Indonesia, PVMBG"**, waktu pembaruan dalam WIB, dan keterangan **"Bukan kanal peringatan resmi PVMBG"**.
- Level ditampilkan dengan label persis seperti MAGMA ("Level II (Waspada)" dan seterusnya). Tidak ada klaim "aman", "dibuka", atau "ditutup", dan tidak ada ramalan.
- Data dari cache selalu menyertakan waktu pengambilan. Pesan "Data mungkin tertinggal" tidak pernah disembunyikan.
- LOKA tidak memakai logo PVMBG, Badan Geologi, atau Kementerian ESDM.

## Teknologi yang digunakan

| Bagian | Teknologi |
| --- | --- |
| Server | Node.js 26 atau lebih baru, Express 5 |
| Tampilan | HTML, CSS, dan JavaScript tanpa framework |
| Peta | Leaflet 1.9.4 dengan peta dasar OpenStreetMap |
| Font | Plus Jakarta Sans dan League Spartan (SIL OFL 1.1), disajikan dari server sendiri |
| Offline | Service worker dan web app manifest (PWA) |
| Tes | `node:test` bawaan Node.js, 929 tes otomatis di v3.0.0 |
| Penyebaran | Docker, di-host di Fly.io (HTTPS) |

Daftar lengkap komponen beserta versi dan lisensinya ada di [docs/KOMPONEN.md](docs/KOMPONEN.md).

## Petunjuk instalasi

**Prasyarat:** Node.js 26 atau lebih baru, dan kredensial API MAGMA dari panitia.

```bash
git clone https://github.com/RyzzUnavailable/loka.git
cd loka
npm install
cp .env.example .env
```

Isi `.env` (berkas ini tidak masuk git):

<details>
<summary><b>Daftar variabel .env</b></summary>

<br>

| Variabel | Fungsi |
| --- | --- |
| `MAGMA_APP_ID`, `MAGMA_SECRET_KEY` | Kredensial dari panitia. Kalau kosong, server tetap jalan tetapi tidak mengambil data |
| `MAGMA_BASE_URL` | Alamat dasar API. Kosong berarti alamat bawaan |
| `DATA_DIR` | Folder token dan cache. Kosong berarti `data/` |
| `PORT` | Port server. Kosong berarti 3000 |
| `KRB_WMS_URL`, `KRB_LAYER_NAMA` | Alamat dan nama layer peta KRB. Kalau salah satu kosong, tombol layer KRB tidak muncul |
| `TRUST_PROXY` | Isi `1` kalau server di belakang proxy HTTPS (misalnya di Fly.io), supaya HSTS dan deteksi HTTPS bekerja |
| `LOKA_MODE` | Isi `arsip` untuk mode arsip (lihat di bawah) |

</details>

Jalankan:

```bash
npm start
```

Buka `http://localhost:3000`. Untuk menjalankan tes:

```bash
npm test
```

Tes memakai server MAGMA tiruan dan kredensial palsu, tidak membaca `.env`, dan tidak memanggil MAGMA asli.

### Mode arsip (tanpa kredensial)

```bash
npm run arsip
```

Mode ini tidak pernah memanggil MAGMA. Server hanya menyajikan berkas cache yang sudah ada di `DATA_DIR` (hasil pengambilan data sebelumnya), dan selalu menampilkan umur datanya. Berguna untuk pengembangan dan untuk demo setelah kredensial berakhir.

### Penyebaran dengan Docker

Repository memuat `Dockerfile`. Image yang sama bisa dijalankan di Fly.io (konfigurasi di `fly.toml`) maupun di server atau VPS mana pun yang memakai Docker. Image hanya berisi kode aplikasi, tanpa `.env`, `data/`, tes, dan dokumen.

> [!TIP]
> `DATA_DIR` harus berada di penyimpanan yang awet (bukan yang dihapus saat restart), supaya token tidak hilang dan login tidak terulang. Di Fly.io, folder itu dipasang sebagai volume di `/data`. Kredensial diisi lewat secret platform, bukan lewat berkas.

## Cara pakai singkat

1. Buka tautan aplikasi di browser HP. Peta langsung menampilkan gunung api di Indonesia.
2. Baca **legenda level** di kiri atas: warna dan angka romawi menunjukkan level, beserta jumlah gunung tiap level.
3. **Cari gunung** lewat kotak cari (di HP, ikon kaca pembesar di samping LOKA), atau ketuk penandanya di peta.
4. Di detail gunung, lihat status resmi, waktu data, dan rekomendasi. Ketuk **Lihat jarak** untuk jarak dari lokasimu.
5. Ketuk tombol **lapisan** di kanan untuk menyalakan layer KRB.
6. Perhatikan **strip bawah**: sumber, waktu data, dan keterangan bahwa LOKA bukan kanal peringatan resmi. Untuk kabar terbaru, selalu cek MAGMA Indonesia.
7. Ketuk **menu** (pojok kiri atas) untuk Kontak Darurat, Pengaturan (termasuk Hapus data saya), Privasi, Cara Pakai, serta sumber data dan lisensi.
8. Pilih **Kata Siapa** di bar fitur, lalu ketik atau tempel kabar, atau ketuk salah satu contoh perintah.

## Keamanan dan privasi

| | |
| --- | --- |
| 🔒 **Rahasia hanya di server** | App ID, Secret Key, dan token disimpan di environment variable (`.env`, masuk `.gitignore`) dan berkas token di `DATA_DIR`. Tidak ada rahasia di kode sumber, riwayat git, maupun sisi klien. Contoh konfigurasi: `.env.example` |
| ✅ **Validasi dan batas akses** | API hanya menerima GET dan HEAD, ada batas 120 permintaan per menit per alamat, dan jalur berkas internal menjawab 404 |
| 🛡️ **Header keamanan** | Content Security Policy tanpa `unsafe-inline` dan `unsafe-eval`, HSTS saat lewat HTTPS, tanpa `X-Powered-By`, dan tanpa skrip dari luar |
| 🧼 **Log bersih** | Hanya kalimat tetap dan kode status, tanpa URL, token, secret, atau App ID. Dijaga tes otomatis |
| 📵 **Tanpa unggah dan administrasi** | Server LOKA tidak menerima unggahan berkas atau masukan bebas, dan tidak ada halaman admin. Teks di Kata Siapa diproses di browser saja |
| 🔐 **HTTPS** | Aplikasi online memakai HTTPS dan mengalihkan HTTP ke HTTPS |
| 📍 **Privasi lokasi** | Titik GPS tidak dikirim ke server LOKA dan tidak disimpan. Kalau peta digeser ke lokasimu, gambar peta daerah itu diminta dari OpenStreetMap. Hanya titik manual yang kamu pilih tersimpan di perangkatmu, dan bisa dihapus lewat **Hapus data saya** |
| 🧪 **Pemindaian dependensi** | `npm audit`: 0 kerentanan pada pemeriksaan terakhir |

## Komponen, lisensi, dan pemakaian AI

- **Komponen dan lisensi:** nama, versi, sumber, dan lisensi semua komponen ada di [docs/KOMPONEN.md](docs/KOMPONEN.md). Semua komponen runtime open source dengan lisensi yang jelas.
- **Peta dasar:** OpenStreetMap, atribusi "© OpenStreetMap contributors" tampil di pojok peta.
- **Pemakaian asisten AI:** Claude Code dan Claude (chat) membantu menulis draf kode, tes, dokumentasi, dan prompt, serta mereview kode. Draf surat pernyataan juga dibuat lewat Claude (chat). ChatGPT dipakai hanya untuk tanya jawab konsep umum dan Gemini hanya untuk menanyakan arti istilah, tidak ada kode atau teks dari keduanya yang masuk hasil karya. Semua keputusan, pengecekan, dan commit dilakukan anggota tim, dan tim bertanggung jawab penuh atas seluruh kode yang diserahkan. AI tidak memanggil API MAGMA dan tidak membaca rahasia. Rincian ada di [docs/PEMAKAIAN-AI.md](docs/PEMAKAIAN-AI.md).

## Hak kekayaan intelektual

Sesuai Peraturan dan Ketentuan MAGMA API Hackathon 2026, hak ekonomi atas karya ini dialihkan kepada PVMBG - Badan Geologi - Kementerian ESDM melalui surat pernyataan yang ditandatangani seluruh anggota tim. Hak moral tetap pada pencipta. Komponen pihak ketiga tetap tunduk pada lisensinya masing-masing.

<br>

<div align="center">

**LOKA** oleh Tim Velography | Data: MAGMA Indonesia, PVMBG | Peta: © OpenStreetMap contributors

</div>
