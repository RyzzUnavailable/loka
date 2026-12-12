<div align="center">

# LOKA

### Lega karena tahu, bukan karena dijamin aman.

Info bahaya geologi untuk masyarakat, memakai data **MAGMA Indonesia (PVMBG)**.

<br>

![Node.js](https://img.shields.io/badge/Node.js-26%2B-6B7A4A?style=flat-square&logo=nodedotjs&logoColor=white&labelColor=1D2114)

**Tim Velography** | MAGMA API Hackathon 2026 | Geological Disaster Resilience

[Aplikasi online](#tautan) | [Video demo](#tautan) | [Dokumentasi](#daftar-isi) | [Panduan](#panduan-penggunaan-singkat)

</div>

<br>

> [!IMPORTANT]
> LOKA **bukan kanal peringatan resmi PVMBG**. Status gunung api ditampilkan persis seperti dari MAGMA Indonesia, PVMBG. LOKA tidak menafsirkan ulang, tidak memprediksi, dan tidak menjamin keamanan.

> [!WARNING]
> README ini **masih sementara dan diperbarui terus** sampai pengumpulan. Bagian bertanda 🚧 belum final. Daftar kelengkapan ada di bagian [Status kelengkapan](#status-kelengkapan).

<!-- [ISI: screenshot HP, simpan di docs/gambar/ lalu tampilkan di sini]
<div align="center">
  <img src="docs/gambar/peta.png" alt="Peta gunung api LOKA di layar HP" width="280">
  <img src="docs/gambar/popup.png" alt="Popup status gunung di LOKA" width="280">
</div>
-->

## Tautan

| | |
| --- | --- |
| 🌐 **Aplikasi online** | 🚧 Menyusul, setelah hosting dipilih |
| 💻 **Kode sumber** | 🚧 Menyusul, URL repository |
| 🎬 **Video demo** | 🚧 Menyusul, setelah video jadi |
| 👥 **Tim** | Muhammad Rizky Handoko (ketua) dan Lionel Azarya Londongbassi, D3 Survei dan Pemetaan, Politeknik Sinar Mas Berau Coal |

## Daftar isi

- [Masalah yang ingin diselesaikan](#masalah-yang-ingin-diselesaikan)
- [Fitur utama dan cara kerja](#fitur-utama-dan-cara-kerja)
- [Pemanfaatan API MAGMA](#pemanfaatan-api-magma)
- [Akurasi dan atribusi informasi](#akurasi-dan-atribusi-informasi)
- [Teknologi yang digunakan](#teknologi-yang-digunakan)
- [Petunjuk instalasi](#petunjuk-instalasi)
- [Panduan penggunaan singkat](#panduan-penggunaan-singkat)
- [Keamanan](#keamanan)
- [Komponen, lisensi, dan pemakaian AI](#komponen-lisensi-dan-pemakaian-ai)
- [Hak kekayaan intelektual](#hak-kekayaan-intelektual)

## Masalah yang ingin diselesaikan

Sebelum naik gunung, pendaki biasanya mencari kabar lewat grup chat, media sosial, atau potongan tangkapan layar. Kabar itu sering tanpa sumber dan tanpa waktu, sehingga sulit dibedakan mana yang resmi dan mana yang sudah usang. Data resminya ada di MAGMA Indonesia, tetapi tidak selalu mudah dibuka sekilas di HP, terutama dengan sinyal lemah.

LOKA menampilkan data resmi itu dalam satu peta yang ringan dan tenang di layar HP, selalu dengan sumber dan waktu pembaruannya. Rasa lega datang dari tahu, bukan dari jaminan.

## Fitur utama dan cara kerja

LOKA adalah aplikasi web (PWA) yang dipakai terutama di HP. Menu fitur memuat tiga bagian:

| Fitur | Status | Tagline |
| --- | --- | --- |
| 🥾 **MDPL** (Mendaki Dengan Perasaan Lega) | 🔨 Sedang Dibangun | Lega karena tahu, bukan karena dijamin aman. |
| 🗣️ **Kata Siapa** | ⏳ Segera | Dari kata ke data. |
| 📍 **Pijak** | ⏳ Segera |  Bijak sebelum berpijak. |

### Yang sudah berjalan

| | Fitur | Keterangan |
| --- | --- | --- |
| 🗺️ | **Peta gunung api Indonesia** | Satu layar penuh. Tiap gunung satu lingkaran, dibedakan per level dengan **warna dan angka sekaligus**, jadi tidak bergantung pada warna saja |
| 🎨 | **Legenda** | Empat level (Level I Normal sampai Level IV Awas) beserta jumlah gunung di tiap level |
| 💬 | **Popup gunung** | Muncul saat penanda diketuk: nama, kabupaten, provinsi, elevasi, status, sumber, dan waktu data |
| 🧾 | **Strip sumber** | Selalu tampak di bawah: "MAGMA Indonesia, PVMBG", waktu data diambil (WIB), dan "Bukan kanal peringatan resmi PVMBG" |
| 🕒 | **Cache berlabel waktu** | Saat MAGMA tidak bisa dihubungi, data terakhir tetap tampil lengkap dengan waktu pengambilannya, tidak pernah ditampilkan seolah terkini |

<!-- [ISI: tambahkan fitur MDPL yang benar-benar selesai sebelum pengumpulan, misalnya jalur pendakian, jarak ke bahaya, atau layer KRB. Hapus baris yang tidak jadi.] -->

### Cara kerja singkat

```mermaid
flowchart LR
    M[(MAGMA Indonesia)] -->|server, tiap 5 menit| S[Server LOKA]
    S --> C[(Cache + waktu ambil)]
    U[Browser pengguna] -->|hanya membaca| C
```

Server LOKA mengambil data dari MAGMA secara berkala dan menyimpannya sebagai cache. Browser pengguna hanya membaca cache itu dan tidak pernah memanggil MAGMA. Penjelasan lengkap ada di [docs/CARA-KERJA-DATA.md](docs/CARA-KERJA-DATA.md), dan tampilan peta di [docs/PETA.md](docs/PETA.md).

## Pemanfaatan API MAGMA

Data MAGMA adalah sumber utama LOKA. Server memakai API MAGMA untuk dua jenis data:

| Data dari MAGMA | Dipakai untuk |
| --- | --- |
| Daftar gunung api | Penanda di peta: nama, lokasi, level |
| Ringkasan status gunung api | Status yang tampil di popup |

**Ketentuan pemakaian yang dijalankan:**

- 🔐 **Semua panggilan dari server (backend).** Browser pengguna tidak pernah memanggil API MAGMA dan tidak pernah memegang App ID, Secret Key, atau token.
- 🔑 **Login hemat.** Token disimpan dan dipakai ulang, termasuk setelah server dimulai ulang. Jeda antar-login 60 menit setelah berhasil dan 10 menit setelah gagal, jauh di bawah batas 1 login per jam. Waktu percobaan dicatat sebelum login dipanggil.
- 📦 **Cache dan batas panggilan.** Pembaruan tiap 5 menit, dua jenis data diambil berurutan dengan jeda minimal 3 detik. Permintaan pengguna tidak pernah memicu panggilan ke MAGMA.
- ⏱️ **Menghormati batas dari MAGMA.** Balasan 429 dihormati lewat `Retry-After`. Balasan 200 yang tidak valid tidak menimpa cache.
- 🚫 **Tanpa pengujian keamanan terhadap MAGMA.** Hanya endpoint yang tercantum di dokumentasi resmi yang dipanggil. Tes otomatis memakai server MAGMA tiruan, bukan MAGMA asli.

> [!NOTE]
> Dokumentasi API MAGMA bersifat rahasia, jadi repository ini tidak memuat detail endpoint atau contoh respons aslinya.

## Akurasi dan atribusi informasi

- Setiap tampilan informasi bahaya memuat sumber **"MAGMA Indonesia, PVMBG"**, waktu pembaruan dalam WIB, dan keterangan **"Bukan kanal peringatan resmi PVMBG"**.
- Level ditampilkan dengan label persis seperti MAGMA ("Level II (Waspada)" dan seterusnya). Tidak ada klaim "aman", "dibuka", atau "ditutup".
- Data cache selalu menyertakan waktu pengambilan.
- LOKA tidak memakai logo PVMBG, Badan Geologi, atau Kementerian ESDM.

## Teknologi yang digunakan

| Bagian | Teknologi |
| --- | --- |
| Server | Node.js 26 atau lebih baru, Express 5 |
| Tampilan | HTML, CSS, dan JavaScript tanpa framework |
| Peta | Leaflet 1.9.4 dengan peta dasar OpenStreetMap |
| Font | Plus Jakarta Sans dan League Spartan (SIL OFL 1.1), disajikan dari server sendiri |
| Tes | `node:test` bawaan Node.js |

Daftar lengkap komponen beserta versi dan lisensinya ada di [docs/KOMPONEN.md](docs/KOMPONEN.md).

## Petunjuk instalasi

**Prasyarat:** Node.js 26 atau lebih baru, dan kredensial API MAGMA dari panitia.

```bash
git clone <URL-repository>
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

> [!TIP]
> Folder `DATA_DIR` harus berada di penyimpanan yang awet (bukan yang dihapus saat restart), supaya token tidak hilang dan login tidak terulang. 🚧 Panduan deploy menyusul setelah hosting dipilih.

## Panduan penggunaan singkat

1. Buka tautan aplikasi di browser HP. Peta langsung menampilkan gunung api di Indonesia.
2. Baca **legenda** di atas peta: warna dan angka menunjukkan level, beserta jumlah gunung di tiap level.
3. **Ketuk penanda** untuk melihat nama gunung, lokasi, elevasi, dan status resmi dari MAGMA.
4. Perhatikan **strip di bagian bawah**: sumber, waktu data, dan keterangan bahwa LOKA bukan kanal peringatan resmi. Untuk kabar terbaru, selalu cek MAGMA Indonesia.
5. Ketuk **menu** (ikon di pojok kiri atas) untuk melihat sumber data dan lisensi.
6. Di bar bawah, **MDPL** adalah fitur yang aktif. **Kata Siapa** dan **Pijak** berlabel Segera.

<!-- [ISI: tautan ke panduan lengkap, docs/PANDUAN.md] -->

## Keamanan

| | |
| --- | --- |
| 🔒 **Rahasia hanya di server** | App ID, Secret Key, dan token disimpan di environment variable (`.env`, masuk `.gitignore`) dan berkas token di `DATA_DIR`. Tidak ada rahasia di kode sumber, riwayat git, maupun sisi klien. Contoh konfigurasi: `.env.example` |
| 🧼 **Log bersih** | Hanya kalimat tetap dan kode status, tanpa URL, token, secret, atau App ID. Dijaga tes otomatis |
| 📵 **Tanpa unggah dan administrasi** | LOKA saat ini tidak menerima unggahan berkas atau masukan bebas dari pengguna |
| 🔐 **HTTPS** | Aplikasi online wajib memakai HTTPS. 🚧 Menyusul, dikonfirmasi setelah hosting. |
| 🛡️ **Pemindaian dependensi** | Hasil `npm audit`: 🚧 menyusul, dilampirkan sebelum pengumpulan. |

## Komponen, lisensi, dan pemakaian AI

- **Komponen dan lisensi:** nama, versi, sumber, dan lisensi semua komponen ada di [docs/KOMPONEN.md](docs/KOMPONEN.md). Semua komponen runtime open source dengan lisensi yang jelas.
- **Peta dasar:** OpenStreetMap, atribusi "© OpenStreetMap contributors" tampil di pojok peta.
- **Pemakaian asisten AI:** Claude Code dan Claude (chat) membantu menulis draf kode, tes, dokumentasi, dan prompt, serta mereview kode. Semua keputusan, pengecekan, dan commit dilakukan anggota tim, dan tim bertanggung jawab penuh atas seluruh kode yang diserahkan. AI tidak memanggil API MAGMA dan tidak membaca rahasia. Rincian per bagian ada di [docs/PEMAKAIAN-AI.md](docs/PEMAKAIAN-AI.md).

## Status kelengkapan

Bagian di bawah ini diperbarui seiring pekerjaan, dan akan dihapus saat README final.

- [x] Masalah, fitur yang sudah berjalan, dan cara kerja
- [x] Pemanfaatan API MAGMA dan atribusi informasi
- [x] Teknologi, komponen, lisensi, dan pemakaian AI
- [x] Petunjuk instalasi
- [ ] 🚧 Tautan aplikasi online (HTTPS) dan panduan deploy
- [ ] 🚧 URL repository di tabel Tautan dan langkah instalasi
- [ ] 🚧 Video demo
- [ ] 🚧 Screenshot aplikasi
- [ ] 🚧 Hasil `npm audit`
- [ ] 🚧 Fitur MDPL tambahan yang sempat selesai
- [ ] 🚧 Panduan penggunaan lengkap (`docs/PANDUAN.md`)
- [ ] 🚧 Surat pernyataan pengalihan hak ekonomi (dikumpulkan terpisah)

## Hak kekayaan intelektual | Fix

Sesuai Peraturan dan Ketentuan MAGMA API Hackathon 2026, hak ekonomi atas karya ini dialihkan kepada PVMBG - Badan Geologi - Kementerian ESDM melalui surat pernyataan yang ditandatangani seluruh anggota tim. Hak moral tetap pada pencipta. Komponen pihak ketiga tetap tunduk pada lisensinya masing-masing.

<br>

<div align="center">

**LOKA** oleh Tim Velography | Data: MAGMA Indonesia, PVMBG | Peta: © OpenStreetMap contributors

</div>
