# Halaman peta

Peta fullscreen yang menampilkan gunung api di Indonesia, satu penanda per gunung, dibedakan per level. Dibuat dengan [Leaflet](https://leafletjs.com) dan peta dasar [OpenStreetMap](https://www.openstreetmap.org/copyright). Data berasal dari MAGMA Indonesia (PVMBG) lewat cache server LOKA, lihat [CARA-KERJA-DATA.md](CARA-KERJA-DATA.md).

> LOKA **bukan kanal peringatan resmi PVMBG**. Status ditampilkan persis seperti dari MAGMA: tidak ditafsirkan ulang dan tidak diprediksi.

## Yang tampil di layar

| Bagian | Isi |
| --- | --- |
| Peta | Memenuhi layar. Awalnya menyesuaikan diri ke semua gunung yang bisa ditampilkan. |
| Legenda (atas) | Empat level dengan warna, angka, label, dan **jumlah gunung**. Level yang tidak punya gunung tetap tampil dengan jumlah 0. |
| Penanda | Lingkaran berwarna dengan **angka level** di dalamnya. Area ketuk 48px. |
| Popup (ketuk penanda) | Nama, kabupaten, provinsi, elevasi (dalam mdpl), dan status. Di dasarnya: sumber, waktu pengambilan data (WIB), dan penafian. |
| Bilah info (bawah, selalu tampak) | "Sumber: MAGMA Indonesia, PVMBG", waktu pengambilan data dengan zona waktu, dan "Bukan kanal peringatan resmi PVMBG". Tidak bisa ditutup atau dilipat. |
| Atribusi (pojok peta) | "© OpenStreetMap contributors". |

## Level, warna, dan label

Warna dan angka dipakai **bersamaan**, jadi pembedaan level tidak bergantung pada warna saja.

| Level | Label (persis seperti MAGMA) | Warna | Angka di penanda |
| --- | --- | --- | --- |
| 1 | Level I (Normal) | Hijau | 1 |
| 2 | Level II (Waspada) | Kuning | 2 |
| 3 | Level III (Siaga) | Oranye | 3 |
| 4 | Level IV (Awas) | Merah | 4 |

Kontras angka terhadap warna latarnya dihitung dan dijaga tes (WCAG, minimal 4,5:1):

| Level | Warna angka | Kontras |
| --- | --- | --- |
| 1 | Putih | sekitar 5,7:1 |
| 2 | Gelap | sekitar 11,2:1 |
| 3 | Gelap | sekitar 6,2:1 |
| 4 | Putih | sekitar 6,7:1 |

Kalau penanda bertumpuk, penanda level lebih tinggi ditaruh di atas.

## Kondisi khusus

| Kondisi | Yang terjadi |
| --- | --- |
| Memuat | Bilah info menulis "Memuat data gunung...". Peta tetap tampil. |
| Cache server kosong | Pesan "Data gunung belum tersedia". Peta tetap bisa dipakai dan data dicoba lagi tiap 15 detik. |
| Server LOKA tidak terjangkau | Data terakhir yang berhasil dimuat tetap tampil, disertai pesan dan waktu ambilnya. Tidak ditampilkan seolah terkini. |
| Data lebih tua dari 15 menit | Muncul peringatan "Data mungkin tertinggal". Ini soal usia data, bukan penilaian bahaya. |
| Koordinat tidak valid | Penanda tidak dibuat. Muncul catatan jumlah dan daftar nama gunung yang tidak ditampilkan. |
| Level di luar 1 sampai 4 | Diperlakukan sama: tidak ditampilkan dan masuk catatan. Level yang tidak dikenal tidak ditafsirkan. |
| Level tanpa gunung | Legenda menampilkan jumlah 0. |
| Elevasi, kabupaten, atau provinsi kosong | Tertulis "Tidak tersedia". |

Koordinat dianggap valid kalau berupa angka hingga dengan lintang di antara -90 dan 90 serta bujur di antara -180 dan 180. Pasangan tepat (0, 0) dianggap tidak valid karena biasanya hanya pengisi kosong. Angka yang tertulis sebagai teks (misalnya `"-7.5"`) diterima.

Elevasi ditampilkan dengan satuan **mdpl** (meter di atas permukaan laut), sesuai dokumentasi resmi, misalnya "2.968 mdpl". Kalau elevasi tidak tersedia, tertulis "Tidak tersedia" tanpa satuan.

## Popup dan legenda di layar sempit

Di layar lebih sempit dari 768px, legenda menutupi judul dan tombol tutup popup. Karena itu:

| Keadaan | Yang terjadi |
| --- | --- |
| Popup terbuka (layar sempit) | Legenda disembunyikan. Tinggal nama LOKA di pojok kiri atas. |
| Popup ditutup | Legenda tampil lagi. |
| Layar lebar (768px ke atas) | Legenda tetap tampil karena hanya satu baris di atas dan tidak menutupi popup. |

Popup tidak dibiarkan mepet tepi. Saat dibuka, peta bergeser otomatis supaya popup punya jarak aman dari tepi peta:

| Sisi | Jarak aman | Alasan |
| --- | --- | --- |
| Atas, layar sempit | 56px | Melewati nama LOKA (legenda sedang tersembunyi) |
| Atas, layar lebar | 112px | Melewati nama LOKA dan baris legenda |
| Kiri | 16px | |
| Kanan | 64px | Ruang untuk tombol zoom |
| Bawah | 16px | |

Tampilan awal peta (yang menyesuaikan diri ke semua gunung) juga menyisakan ruang di atas supaya gunung paling utara tidak tertutup nama LOKA dan legenda. Legenda belum tersembunyi saat itu, jadi di layar sempit ruangnya lebih besar:

| Layar | Ruang atas tampilan awal | Isi yang dilewati |
| --- | --- | --- |
| Sempit | 152px | Nama LOKA, jarak, dan legenda dua baris (sekitar 142px) |
| Lebar | 112px | Nama LOKA dan legenda satu baris (sekitar 100px) |

Aturannya dijaga tes: aturan CSS penyembunyian legenda hanya ada di blok layar sempit, dan `app.js` memasang kelas `popup-terbuka` saat popup dibuka atau ditutup.

## Keamanan tampilan

Semua teks dari API ditulis ke halaman lewat `createElement` dan `textContent`. Penanda dan popup diberikan ke Leaflet sebagai elemen DOM, bukan teks HTML. `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, dan `eval` tidak dipakai di `public/` dan dijaga oleh tes. Nama gunung berisi `<img onerror=...>` tampil sebagai teks biasa.

Leaflet dan OpenStreetMap:
- Leaflet disajikan dari server LOKA sendiri di `/vendor/leaflet/` (dari paket npm), bukan dari CDN.
- Gambar peta dasar diambil browser langsung dari server tile OpenStreetMap. Kebijakan pemakaian tile OSM untuk pemakaian ringan, jadi kalau LOKA kelak ramai, perlu penyedia tile lain.

## Struktur berkas

| Berkas | Fungsi |
| --- | --- |
| `public/index.html` | Kerangka halaman: peta, legenda, bilah info, skrip lokal |
| `public/style.css` | Tampilan (HP dulu), warna OKLCH, jarak kelipatan 8px |
| `public/gunung.js` | Logika data tanpa DOM: validasi koordinat dan level, label, hitung per level, format waktu WIB, usia data |
| `public/tampilan.js` | Pembangun elemen (penanda, popup, legenda, catatan) dengan `textContent` |
| `public/app.js` | Perangkai: membuat peta Leaflet, mengambil `/api/gunung` tiap 60 detik, menggambar penanda |

## Melihat dengan data contoh

Tanpa `.env` dan tanpa MAGMA:

```
npm run contoh
```

Lalu buka `http://localhost:3100`. Server MAGMA **tiruan** dinyalakan di komputer ini dan `server.js` dijalankan dari folder sementara tanpa `.env`, dengan kredensial palsu dan folder data terpisah. Data karangan, semua nama berakhiran "(sample)", dan sengaja memuat:

- 13 gunung yang bisa ditampilkan, di semua level
- satu gunung yang angkanya tertulis sebagai teks
- 3 koordinat rusak dan 1 level tidak dikenal (harus muncul di catatan "tidak ditampilkan")
- satu nama berisi HTML (harus tampil sebagai teks biasa)

Opsi:

| Perintah | Hasil |
| --- | --- |
| `npm run contoh` | Data contoh lengkap |
| `npm run contoh -- kosong` | Data tidak pernah tersedia (uji tampilan "belum tersedia") |
| `npm run contoh -- --port=3200` | Ganti port (bawaan 3100) |

Setiap nama gunung contoh diakhiri tepat satu "(sample)" supaya tidak tertukar dengan data asli (dijaga tes). Tekan Ctrl+C untuk berhenti.

### Daftar centang untuk dilihat di browser

- [ ] HP (lebar 360px) dan PC: peta memenuhi layar, bilah info di bawah tidak menutupi atribusi OpenStreetMap
- [ ] Legenda: empat level, level 4 berjumlah sesuai data, dan angka terbaca di semua warna
- [ ] Ketuk penanda: nama, kabupaten, provinsi, elevasi (berakhiran "mdpl"), label level, sumber, waktu WIB, dan penafian muncul
- [ ] HP (lebar 360px): saat popup terbuka legenda hilang, judul dan tombol tutup popup terlihat jelas, dan popup tidak mepet tepi. Setelah ditutup, legenda kembali
- [ ] Ketuk penanda di dekat tepi atas, kiri, dan kanan layar: peta bergeser sehingga popup tidak menempel ke tepi atau tombol zoom
- [ ] Layar lebar (768px ke atas): legenda tetap tampil saat popup terbuka dan tidak menutupi popup
- [ ] Catatan "gunung tidak ditampilkan" muncul di bilah info dan bisa dibuka
- [ ] Nama berisi `<img ...>` tampil sebagai teks, tidak ada gambar rusak atau jendela peringatan
- [ ] Mode `kosong`: peta tetap tampil, pesan "Data gunung belum tersedia" muncul
- [ ] Penanda bisa dijangkau dengan tombol Tab dan dibuka dengan Enter

## Tes

```
npm test
```

| Berkas tes | Yang diuji |
| --- | --- |
| `test/gunung.test.js` | Validasi koordinat dan level, label persis, hitung per level (termasuk 0), format WIB, usia data, data rusak |
| `test/tampilan.test.js` | Popup, legenda, penanda, dan catatan dengan DOM palsu yang melempar error kalau `innerHTML` disentuh. Data berisi HTML tetap jadi teks |
| `test/halaman.test.js` | Tanpa `innerHTML` dan sejenisnya, skrip lokal tanpa CDN, tanpa skrip inline, kontras warna minimal 4,5:1, warna hanya OKLCH, jarak kelipatan 8px |
| `test/api.test.js` | `/api/gunung` hanya membaca cache, Leaflet disajikan dari server sendiri |

Tampilan di browser sungguhan tidak dites otomatis (tidak menambah dependensi), jadi dicek lewat daftar centang di atas.
