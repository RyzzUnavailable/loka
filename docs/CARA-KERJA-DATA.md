# Cara kerja pengambilan data

Server LOKA mengambil data gunung api dari MAGMA Indonesia (PVMBG) **sendirian**, lalu menyimpannya sebagai cache. Pengguna tidak pernah memanggil MAGMA langsung. Permintaan pengguna hanya membaca cache.

| Pertanyaan | Jawabannya |
| --- | --- |
| Siapa yang memanggil MAGMA? | Hanya server, satu putaran tiap 5 menit |
| Data apa saja yang diambil? | Daftar gunung (untuk peta), ringkasan status gunung, dan laporan aktivitas terakhir per gunung |
| Pengguna bisa memicu panggilan ke MAGMA? | Tidak |
| Kalau MAGMA gagal dihubungi? | Data lama tetap tampil, lengkap dengan waktu ambilnya |
| Apa yang disimpan di `data/`? | Token, catatan percobaan login, catatan tunggu, dan tiga cache |

> Dokumentasi API MAGMA bersifat rahasia, jadi halaman ini hanya menjelaskan cara kerja LOKA, tanpa detail endpoint, nama field, atau contoh respons asli.

## Gambaran alur

```mermaid
flowchart TD
    A[Pengguna membuka LOKA] --> B["GET /api/gunung"]
    B --> C[(Cache di data/)]
    C --> B
    T[Penjadwal, tiap 5 menit] --> D{Token masih berlaku?}
    D -- ya --> F[Ambil data dari MAGMA]
    D -- tidak --> E{Jeda login sudah lewat?}
    E -- belum --> X[Pakai cache lama]
    E -- sudah --> L[Login ke MAGMA]
    L -- sukses --> F
    L -- gagal --> X
    F -- balasan valid --> W[Tulis cache baru + waktu ambil]
    F -- 401 atau 403 --> E
    F -- gagal, 429, atau tidak valid --> X
    W --> C
```

Garis atas adalah jalur pengguna (hanya membaca). Garis bawah adalah jalur server.

## Penjadwal: tiga jenis data, berurutan

Satu putaran memperbarui tiga cache **berurutan**, dengan jeda minimal 3 detik di antaranya (aturan: polling tidak kurang dari 3 detik):

| Urutan | Cache | File | Dipakai oleh |
| --- | --- | --- | --- |
| 1 | Daftar gunung | `data/cache-gunung.json` | Peta (`/api/gunung`) |
| 2 | Status gunung | `data/cache-status.json` | `/api/status-gunung` |
| 3 | Laporan aktivitas terakhir per gunung (dipakai untuk rekomendasi resmi) | `data/cache-laporan.json` | `/api/laporan-gunung` |

Ketiganya memakai token yang sama, jadi satu putaran hanya membutuhkan satu kali login (kalau token memang perlu diperbarui). Batas "tunggu sesuai `Retry-After`" juga berlaku untuk ketiga jenis data. Putaran tidak pernah tumpang tindih.

## Token dan login

- Token disimpan di `data/token.json` dan dipakai ulang, termasuk setelah server restart.
- Token dianggap berlaku sampai **00:00 UTC sehari setelah tanggal kedaluwarsanya**. Kalau tanggalnya tidak bisa dibaca, token dipakai sampai MAGMA menolaknya.
- Waktu percobaan login dicatat di `data/login-state.json` **sebelum** MAGMA dipanggil. Jadi kalau server mati di tengah login, percobaan itu tetap tercatat.

| Keadaan | Jeda sebelum login berikutnya |
| --- | --- |
| Login sukses | 60 menit |
| Login gagal | 10 menit |
| Percobaan terpotong (server mati saat login) | 10 menit (dihitung gagal) |
| Login ditolak 429 | Yang lebih lama antara 10 menit dan `Retry-After` |

Jeda tetap berlaku walau server di-restart, karena disimpan di file. Hanya satu login boleh berjalan pada satu waktu.

## Kalau MAGMA membalas tidak biasa

| Kejadian | Tindakan server |
| --- | --- |
| 401 atau 403 saat ambil data | Buang token. Kalau jeda login sudah lewat, login sekali lalu coba ambil data sekali lagi. Kalau belum, pakai cache. |
| 429 | Tunggu sesuai `Retry-After` (angka detik atau tanggal HTTP, kalau tidak ada: 60 detik). Waktu tunggu disimpan di `data/data-state.json`. |
| Error server (5xx), timeout 15 detik, jaringan putus | Pakai cache, coba lagi di putaran berikutnya |
| Balasan 200 yang bukan JSON valid | Dihitung **gagal**. Cache tidak ditimpa. |
| Balasan 200 yang bentuknya tidak sesuai atau tanpa isi | Dihitung **gagal**. Cache tidak ditimpa. |
| Login 200 tanpa token | Dihitung **gagal**, dan jeda 10 menit berlaku |

Aturan "valid" tiap jenis data:

| Data | Valid kalau |
| --- | --- |
| Daftar gunung | Berupa daftar (array) yang tidak kosong |
| Status gunung | Berupa objek yang memuat daftar ringkasan yang tidak kosong |
| Laporan aktivitas | Berupa daftar (array) yang tidak kosong |

Cache hanya ditimpa kalau balasan MAGMA valid. Isi data disimpan **apa adanya**, tidak ditafsirkan ulang. Pemeriksaan per gunung (koordinat, level) dilakukan di tampilan, sehingga satu data rusak tidak membuang seluruh daftar. Lihat [PETA.md](PETA.md).

## Cache

- Diperbarui server tiap 5 menit (tidak pernah kurang dari 3 detik).
- Saat server baru menyala, pembaruan langsung hanya dilakukan kalau ada cache yang sudah lebih tua dari 5 menit. Kalau semuanya masih segar, server menunggu sisa waktunya. Restart berulang tidak membebani MAGMA.
- Disimpan beserta waktu ambil (`diambil_pada`, format ISO UTC).

## Endpoint untuk pengguna

Tiga endpoint, bentuknya sama. Semuanya hanya membaca cache.

| Endpoint | Isi `data` |
| --- | --- |
| `GET /api/gunung` | Daftar gunung dari MAGMA, apa adanya |
| `GET /api/status-gunung` | Ringkasan status gunung dari MAGMA, apa adanya |
| `GET /api/laporan-gunung` | Laporan aktivitas terakhir per gunung dari MAGMA, apa adanya |

```json
{
  "sumber": "MAGMA Indonesia, PVMBG",
  "diambil_pada": "2026-12-11T03:05:00.000Z",
  "data": "... isi dari MAGMA, apa adanya ..."
}
```

| Status | Arti |
| --- | --- |
| 200 | Cache tersedia. `diambil_pada` adalah waktu server mengambil data, bukan waktu kejadian. |
| 503 | Cache belum ada (belum pernah berhasil mengambil data). `diambil_pada` dan `data` bernilai `null`. |

Aturan tampilan: setiap tampilan info bahaya wajib memuat sumber, waktu update dalam WIB, dan tulisan "bukan kanal peringatan resmi PVMBG". Data dari cache diberi label waktu dan tidak ditampilkan seolah terkini. Penerapannya di halaman peta dijelaskan di [PETA.md](PETA.md).

## Pengaturan (`.env`)

| Variabel | Fungsi | Bawaan kalau kosong |
| --- | --- | --- |
| `MAGMA_APP_ID`, `MAGMA_SECRET_KEY` | Kredensial dari panitia | Kosong: server tetap jalan, tapi tidak mengambil data |
| `MAGMA_BASE_URL` | Alamat dasar MAGMA | Alamat resmi MAGMA |
| `DATA_DIR` | Folder token dan cache | `data/` di folder proyek |
| `PORT` | Port server | 3000 |
| `LOKA_MODE` | `arsip` untuk mode arsip, lihat bagian Mode arsip | Kosong: mode biasa |
| `TRUST_PROXY` | Jumlah proxy di depan server (angka), lihat bagian Keamanan | Kosong: proxy tidak dipercaya |

## Mode arsip

Mode arsip menjalankan server **tanpa pernah login atau memanggil MAGMA**. Server hanya menyajikan berkas cache yang sudah ada di `DATA_DIR`.

**Cara menjalankan**

```
npm run arsip
```

Atau isi `LOKA_MODE=arsip` di environment server (misalnya di `.env` atau di pengaturan hosting). Argumen `--arsip` dan `LOKA_MODE=arsip` sama saja. Nilai lain dianggap mode biasa.

**Kapan dipakai**

- Development lokal tanpa risiko token: kredensial tidak dibaca sama sekali, walau ada di `.env`.
- Setelah kredensial MAGMA tidak berlaku: aplikasi tetap tampil dengan data terakhir yang tersimpan.

**Yang terjadi di mode ini**

- Tidak ada klien login, tidak ada penjadwal, dan tidak ada token yang ditulis. Server mencetak satu baris log tetap: `[LOKA] mode arsip: tidak memanggil MAGMA`.
- Tiga berkas cache dimuat dari `DATA_DIR`: `cache-gunung.json`, `cache-status.json`, `cache-laporan.json`.
- Kalau ada yang tidak ada, endpoint terkait membalas 503 (seperti cache kosong) dan log menyebut nama berkasnya saja. Server tidak crash.
- Pengaturan peta KRB dibaca seperti biasa.
- Label waktu tetap memakai `diambil_pada` asli di berkas. Data lama tampil sebagai data lama, tidak menyamar sebagai data terkini.

**Mengambil snapshot**

Jalankan server biasa (mode live) sampai ketiga cache terisi, lalu simpan balasan endpoint publik server LOKA sendiri ke `data/`:

| Endpoint LOKA | Simpan sebagai |
| --- | --- |
| `/api/gunung` | `data/cache-gunung.json` |
| `/api/status-gunung` | `data/cache-status.json` |
| `/api/laporan-gunung` | `data/cache-laporan.json` |

Isi berkas sama dengan balasan endpoint LOKA sendiri (`sumber`, `diambil_pada`, `data`), bukan balasan endpoint MAGMA. Cara paling mudah: salin berkas `cache-*.json` dari `DATA_DIR` server live, atau unduh ketiga endpoint di atas dari server sendiri.

**Yang tidak ikut**

- Folder `data/` tidak masuk git dan tidak masuk image Docker.
- `token.json` dan `login-state.json` tidak pernah disalin ke arsip. Mode arsip tidak membutuhkannya.

Tesnya di `test/mode-arsip.test.js`: server dijalankan sebagai proses dengan kredensial sentinel dan alamat MAGMA yang menunjuk ke listener lokal penghitung sambungan. Hasil yang diharapkan: sambungan masuk nol.

## Log

Log hanya berisi kalimat tetap dan kode status, misalnya `login: gagal (status 403)`. Log tidak pernah memuat URL, token, secret, App ID, atau pesan error mentah, dan ini dijaga oleh tes otomatis.

## Keamanan

Kode ada di `src/keamanan.js`, tanpa dependensi tambahan. Tesnya di `test/keamanan.test.js`.

**Header di semua balasan**

| Header | Nilai |
| --- | --- |
| Content-Security-Policy | lihat di bawah |
| X-Content-Type-Options | nosniff |
| Referrer-Policy | strict-origin-when-cross-origin |
| X-Frame-Options | DENY |
| Cross-Origin-Opener-Policy | same-origin |
| Permissions-Policy | geolocation=(self), camera=(), microphone=(), payment=(), usb=() |
| Strict-Transport-Security | max-age=15552000 (tanpa includeSubDomains), hanya kalau permintaan aman |

X-Powered-By dimatikan. HSTS tidak dikirim lewat http biasa, jadi localhost tidak terganggu.

**CSP.** Semua dimulai dari `default-src 'none'`. Skrip, gaya, font, manifest, dan worker hanya dari asal sendiri (`'self'`). Koneksi (`connect-src`) mengizinkan asal sendiri dan tile OpenStreetMap, karena service worker mengunduh tile lewat `fetch()`. Tidak ada wildcard, dan asal layer WMS tidak termasuk di sini. Gambar boleh dari asal sendiri, `data:`, tile OpenStreetMap, dan asal layer WMS publik kalau alamatnya diisi di `.env` dan memakai https. Tidak ada `unsafe-inline` dan `unsafe-eval`, jadi halaman tidak boleh punya skrip inline atau atribut `style="..."`. Gaya Leaflet lewat JavaScript tetap boleh. Nilai CSP dihitung sekali saat server start dan asal WMS tidak pernah dicetak ke log.

**Batas laju.** Hanya untuk jalur `/api`, di memori, per IP: maksimal 120 permintaan per 60 detik. Lewat batas, server membalas 429 dengan header `Retry-After`. Berkas statis tidak dibatasi. Entri lama dibersihkan berkala.

**Metode.** `/api` hanya melayani GET dan HEAD. Metode lain dibalas 405 dengan header `Allow`. Jalur `/api` yang tidak dikenal dibalas 404 berupa JSON.

**Berkas statis.** Hanya folder `public/` (dan paket peta dari `node_modules`) yang dilayani. Berkas titik seperti `.env` tidak pernah dilayani dan folder tidak ditampilkan daftar isinya.

**Galat.** Balasan galat berupa JSON generik tanpa stack trace. Log hanya mencatat jenis galat.

**Di balik proxy (Fly.io).** Di balik proxy, IP pengunjung ada di header yang dikirim proxy. Isi `TRUST_PROXY` di `.env` dengan jumlah proxy di depan server, misalnya `TRUST_PROXY=1` untuk Fly.io. Efeknya: batas laju menghitung IP pengunjung yang asli (bukan IP proxy), dan HSTS dikirim karena permintaan dikenali aman. Kalau kosong atau bukan angka, proxy tidak dipercaya. Jangan diisi kalau server dibuka langsung tanpa proxy, karena header itu bisa dipalsukan pengunjung.

## Deploy dengan Docker

Berkas `Dockerfile` dan `.dockerignore` ada di akar proyek. Tesnya di `test/docker.test.js` (hanya membaca berkas, tidak menjalankan Docker).

```
docker build -t loka .
```

- Image memakai Node versi yang sama dengan `engines` di `package.json`, varian slim. Hanya `server.js`, `src/`, dan `public/` yang disalin, dependensi dipasang dengan `npm ci --omit=dev`.
- **Rahasia tidak ada di image.** `.env` dan folder `data/` dikecualikan oleh `.dockerignore`. Kredensial dan pengaturan lain diberikan lewat variabel lingkungan saat kontainer jalan (di Fly.io lewat `fly secrets`).
- Server di kontainer memakai port 8080 dan tetap jalan sebagai user `node` (bukan root).
- **Kenapa ada entrypoint.** Volume baru di Fly.io dimiliki root, jadi user `node` tidak bisa menulis token dan cache di `/data`. `docker-entrypoint.sh` jalan sebagai root hanya untuk `chown -R node:node /data`, lalu `exec runuser -u node -- ...` menjalankan server sebagai `node`. Skripnya ada di akar proyek (bukan `scripts/`, karena folder itu dikecualikan `.dockerignore`) dan harus berakhiran baris LF. `.gitattributes` memaksanya supaya tidak rusak oleh CRLF saat deploy dari Windows.
- Token dan cache disimpan di `/data`. Pasang volume di folder itu supaya tidak hilang saat kontainer diganti, jadi server tidak perlu login ulang setiap deploy.
- Isi `TRUST_PROXY=1` saat di balik proxy Fly.io, lihat bagian Keamanan.
- Pemeriksaan kesehatan kontainer memanggil `/api/health` memakai Node.

**Fly.io (`fly.toml`).** Berisi nama app (sementara, boleh diganti), region `sin`, volume `loka_data` di `/data`, dan pemeriksaan `/api/health`. Hanya nilai non-rahasia yang ada di berkas ini: `TRUST_PROXY`, `PORT`, dan `DATA_DIR`.

- **Hanya satu mesin.** Jangan scale lebih dari 1: data login dan volume tidak boleh dipakai dua mesin. Mesin tidak boleh berhenti otomatis (`auto_stop_machines = "off"`, `min_machines_running = 1`) karena penjadwal pengambilan data harus terus jalan.
- **Rahasia lewat `fly secrets`.** Kredensial dan pengaturan peta KRB dipasang dengan `fly secrets set`, tidak pernah ditulis di `fly.toml`. Nama variabelnya ada di `.env.example`.
- Membuat volume: `fly volumes create loka_data --region sin --size 1`.

## Cara mengetes

```
npm test
```

Tes memakai **server MAGMA tiruan** di komputer sendiri, folder data sementara, kredensial palsu, dan jam palsu (jadi jeda 60 menit bisa dites dalam sekejap). Tes tidak membaca `.env` dan tidak memanggil MAGMA asli.

| Berkas tes | Yang diuji |
| --- | --- |
| `test/login.test.js` | Login, token dipakai ulang, batas 00:00 UTC, catatan waktu sebelum panggilan, jeda 60 dan 10 menit, percobaan terpotong, balasan login tidak valid |
| `test/data.test.js` | Cache status, balasan 200 tidak valid tidak menimpa cache, 401, 403, 429, timeout |
| `test/gunung-server.test.js` | Cache daftar gunung (valid hanya array tidak kosong), 401, 403, 429 bersama, penjadwal berurutan dengan jeda 3 detik |
| `test/api.test.js` | `/api/gunung` dan `/api/status-gunung` hanya membaca cache, Leaflet dari server sendiri, tanpa CDN, favicon |
| `test/laporan-server.test.js` | Cache laporan (valid, tidak valid, 401, 403, 429, jaringan putus), urutan penjadwal tiga cache, log bersih |
| `test/log.test.js` | Log bersih dari URL, token, dan secret |
| `test/docker.test.js` | Dockerfile dan .dockerignore: tanpa rahasia, tanpa salin semua, user non-root |
| `test/server.test.js` | `server.js` sungguhan sebagai proses terpisah, tanpa `.env` asli |
| `test/gunung.test.js`, `test/tampilan.test.js`, `test/halaman.test.js` | Logika tampilan peta, lihat [PETA.md](PETA.md) |
