# Daftar komponen dan lisensi

Semua komponen runtime berikut open source dengan lisensi yang jelas.
Versi diambil dari `package-lock.json` (LOKA v2.0.1). Semua paket npm bersumber dari registry npm, `https://www.npmjs.com/package/<nama>`. Kata Siapa tidak menambah komponen baru dan tidak memakai AI di dalam aplikasi.

## Dependensi langsung

| Nama | Versi | Lisensi |
| --- | --- | --- |
| express | 5.3.0 | MIT |
| dotenv | 18.0.10 | BSD-2-Clause |
| leaflet | 1.9.4 | BSD-2-Clause |

Leaflet (pustaka peta) tidak membawa dependensi turunan. Berkasnya disajikan dari server LOKA sendiri di `/vendor/leaflet/`, bukan dari CDN. Versi 1.9.4 adalah rilis stabil terbaru, versi 2.0 masih alpha dan beta sehingga tidak dipakai.

## Dependensi turunan (dibawa oleh express dan dotenv)

| Nama | Versi | Lisensi |
| --- | --- | --- |
| accepts | 2.0.0 | MIT |
| body-parser | 2.4.0 | MIT |
| bytes | 3.1.2 | MIT |
| call-bind-apply-helpers | 1.0.2 | MIT |
| call-bound | 1.0.4 | MIT |
| content-disposition | 2.0.1 | MIT |
| content-type | 2.1.0 | MIT |
| cookie | 0.7.2 | MIT |
| cookie-signature | 1.2.2 | MIT |
| debug | 4.4.3 | MIT |
| depd | 2.0.0 | MIT |
| dunder-proto | 1.0.1 | MIT |
| ee-first | 1.1.1 | MIT |
| encodeurl | 2.0.3 | MIT |
| es-define-property | 1.0.1 | MIT |
| es-errors | 1.3.0 | MIT |
| es-object-atoms | 1.1.2 | MIT |
| escape-html | 1.0.3 | MIT |
| etag | 1.8.1 | MIT |
| finalhandler | 2.1.1 | MIT |
| forwarded | 0.2.0 | MIT |
| fresh | 2.0.0 | MIT |
| function-bind | 1.1.2 | MIT |
| get-intrinsic | 1.3.0 | MIT |
| get-proto | 1.0.1 | MIT |
| gopd | 1.2.0 | MIT |
| has-symbols | 1.1.0 | MIT |
| hasown | 2.0.4 | MIT |
| http-errors | 2.0.1 | MIT |
| iconv-lite | 0.7.3 | MIT |
| inherits | 2.0.4 | ISC |
| ipaddr.js | 1.9.1 | MIT |
| is-promise | 4.0.0 | MIT |
| math-intrinsics | 1.1.0 | MIT |
| media-typer | 1.1.1 | MIT |
| merge-descriptors | 2.0.0 | MIT |
| mime-db | 1.54.0 | MIT |
| mime-types | 3.0.2 | MIT |
| ms | 2.1.3 | MIT |
| negotiator | 1.1.0 | MIT |
| object-inspect | 1.14.0 | MIT |
| on-finished | 2.4.2 | MIT |
| once | 1.4.0 | ISC |
| parseurl | 1.3.3 | MIT |
| path-to-regexp | 8.4.2 | MIT |
| proxy-addr | 2.0.8 | MIT |
| qs | 6.17.2 | BSD-3-Clause |
| range-parser | 1.3.0 | MIT |
| raw-body | 3.0.2 | MIT |
| router | 2.3.0 | MIT |
| safer-buffer | 2.1.2 | MIT |
| send | 1.2.1 | MIT |
| serve-static | 2.2.1 | MIT |
| setprototypeof | 1.2.0 | ISC |
| side-channel | 1.1.1 | MIT |
| side-channel-list | 1.0.1 | MIT |
| side-channel-map | 1.0.1 | MIT |
| side-channel-weakmap | 1.0.2 | MIT |
| statuses | 2.0.2 | MIT |
| toidentifier | 1.0.1 | MIT |
| type-is | 2.1.0 | MIT |
| unpipe | 1.0.0 | MIT |
| vary | 1.1.2 | MIT |
| wrappy | 1.0.2 | ISC |

## Font (disajikan dari server LOKA sendiri)

Berkas ada di `public/fonts/` dan dimuat lewat `@font-face` di `public/style.css`, bukan dari CDN.

| Nama | Dipakai untuk | Berkas | Lisensi | Hak cipta dan sumber |
| --- | --- | --- | --- | --- |
| Plus Jakarta Sans 2.071 | Semua teks: judul, isi, tombol, angka | `pjs-400-latin.woff2`, `pjs-600-latin.woff2`, `pjs-800-latin.woff2` (woff2 subset latin, tebal 400, 600, 800, total 35.900 B) | SIL Open Font License 1.1 | The Plus Jakarta Sans Project Authors, <https://github.com/tokotype/PlusJakartaSans> |
| League Spartan 2.002 (sementara) | Khusus tulisan LOKA, sampai diganti wordmark SVG (DESIGN v1.1 bagian 4.1) | `league-spartan-latin-700-normal.woff2` (woff2 subset latin, tebal 700) | SIL Open Font License 1.1 | The League Spartan Project Authors, <https://github.com/theleagueof/league-spartan> |

- Teks lisensi lengkap ada di `public/fonts/OFL-PlusJakartaSans.txt` dan `public/fonts/OFL-LeagueSpartan.txt`. Keduanya diambil dari repo sumber masing-masing, bukan ditulis ulang. Pernyataan hak cipta di berkas itu tidak memuat "Reserved Font Name".
- Berkas Plus Jakarta Sans diambil dari paket npm `@fontsource/plus-jakarta-sans` versi 5.3.1 (OFL-1.1), berkas `plus-jakarta-sans-latin-{400,600,800}-normal.woff2`, lalu diganti nama. Paket hanya diunduh dengan `npm pack` untuk diambil berkasnya, tidak dipasang sebagai dependensi. Isinya sudah dicek dengan fontTools: fitur `kern` dan `tnum` ada, dan glyph "·", "©", "−", "€" ada.
- Berkas League Spartan diterima apa adanya dari `docs/desain/fonts/` dan belum dicek terhadap rilis resminya.
- Salinan font di `docs/desain/fonts/` hanya acuan desain dan memakai lisensi yang sama.
- OFL mengizinkan font dipakai, disalin, dan disajikan dengan syarat teks lisensi dan hak ciptanya ikut disertakan, dan font tidak dijual berdiri sendiri.

## Aset

| Aset | Berkas | Sumber | Lisensi |
| --- | --- | --- | --- |
| Ikon aplikasi | `public/ikon/` | Dibuat sendiri oleh `scripts/buat-ikon.js` (kecuali ikon GitHub di bawah) | Bagian dari karya LOKA |
| Favicon | `public/favicon.svg` | Berkas SVG di repo ini | Bagian dari karya LOKA |
| Ikon antarmuka | Path SVG di `public/index.html` dan `public/*.js` | Ditulis langsung di kode, tanpa memasang pustaka ikon | Bagian dari karya LOKA |
| Ikon GitHub (Octicons `mark-github`, `@primer/octicons` 19.43.0) | `public/ikon/mark-github.svg` | Salinan `build/svg/mark-github-24.svg` dari <https://www.npmjs.com/package/@primer/octicons>, aset statis, bukan dependensi runtime | MIT, teks di `public/ikon/LICENSE-octicons.txt`. Dipakai hanya untuk menaut ke repositori GitHub tim, mengikuti pedoman merek GitHub |
| Logo Politeknik Sinar Mas Berau Coal | `public/assets/logo-kampus.png` | Berkas dari kampus, hanya diperkecil jadi tinggi 80 piksel | Milik Politeknik Sinar Mas Berau Coal, dipakai untuk atribusi pembuat. Bukan bagian lisensi karya LOKA |

Penanda hak atas karya LOKA mengikuti bagian "Hak kekayaan intelektual" di README.

## Lingkungan

| Nama | Versi | Lisensi |
| --- | --- | --- |
| Node.js | 26 atau lebih baru | MIT |

## Layanan dan data eksternal

Ini bukan paket yang dipasang, tetapi data dan layanan yang dipakai aplikasi.

| Nama | Dipakai untuk | Lisensi data | Syarat |
| --- | --- | --- | --- |
| Data dan layer peta KRB MAGMA Indonesia, PVMBG | Data gunung api, laporan, dan layer KRB | Milik PVMBG, Badan Geologi | Dipakai sesuai ketentuan MAGMA API Hackathon 2026, dengan atribusi "MAGMA Indonesia, PVMBG" |
| OpenStreetMap (tile peta di `tile.openstreetmap.org`) | Gambar peta dasar | ODbL 1.0 | Wajib menampilkan atribusi "© OpenStreetMap contributors" (ada di pojok peta). Server tile OSM untuk pemakaian ringan, mengikuti kebijakan pemakaian tile OSM. Kalau trafik membesar, perlu penyedia tile lain. |

| OpenStreetMap lewat Overpass API (`overpass.private.coffee`, cadangan `overpass-api.de`) | Fasilitas terdekat di Pijak | ODbL 1.0 | Atribusi "OpenStreetMap contributors (ODbL)" tampil di panel. Dipanggil dari perangkat pengguna hanya setelah disetujui, dengan titik yang dibulatkan. `overpass-api.de` tidak dianjurkan pengelolanya untuk aplikasi publik, jadi hanya cadangan. |

## Alat bantu pengembangan (tidak dibawa ke runtime)

| Nama | Dipakai untuk | Lisensi |
| --- | --- | --- |
| `node:test` (bawaan Node.js) | Menjalankan tes lewat `npm test`, tanpa paket tambahan | MIT (bagian dari Node.js) |

## Catatan

- Daftar ini diperbarui setiap kali ada dependensi baru, dengan persetujuan Ryzz.
- Komponen yang akan dipakai di versi berikutnya (SQLite, web-push) belum dipasang dan belum dicatat di sini.
