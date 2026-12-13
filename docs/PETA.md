# Halaman peta

Peta fullscreen yang menampilkan gunung api di Indonesia, satu penanda per gunung, dibedakan per level. Dibuat dengan [Leaflet](https://leafletjs.com) dan peta dasar [OpenStreetMap](https://www.openstreetmap.org/copyright). Data berasal dari MAGMA Indonesia (PVMBG) lewat cache server LOKA, lihat [CARA-KERJA-DATA.md](CARA-KERJA-DATA.md).

> LOKA **bukan kanal peringatan resmi PVMBG**. Status ditampilkan persis seperti dari MAGMA: tidak ditafsirkan ulang dan tidak diprediksi.

Tampilannya mengikuti [desain LOKA](desain/DESAIN.md): token warna, jarak, sudut, dan bayangan ada di `public/style.css` dan dijaga tes agar sama dengan [tokens.json](desain/tokens.json). Huruf disajikan dari server sendiri, lihat [KOMPONEN.md](KOMPONEN.md).

## Yang tampil di layar

| Bagian | Isi |
| --- | --- |
| Peta | Memenuhi layar. Awalnya menyesuaikan diri ke semua gunung yang bisa ditampilkan. |
| Tulisan LOKA (kiri atas) | Nama aplikasi berhuruf League Spartan dalam chip bulat. |
| Legenda (atas) | Empat level dengan penanda warna beserta angka level, nama, dan **jumlah gunung**, tiap level satu chip pil 48px dengan huruf 14px. Di HP berupa 2x2 (tinggi 104px) dengan nama pendek (Normal, Waspada, Siaga, Awas). Mulai 768px satu baris dengan nama pendek yang sama. Mulai 960px satu baris dengan label utuh persis seperti MAGMA ("Level II (Waspada)"). Di layar yang memakai nama pendek, label utuh tetap dibaca pembaca layar. Level yang tidak punya gunung tetap tampil dengan jumlah 0. |
| Tombol Menu (kiri bawah) | Chip bulat dengan area ketuk 48px. Membuka menu tiga fitur. |
| Penanda | Lingkaran berwarna dengan **angka level** di dalamnya. Area ketuk selalu 48px. Ukuran gambarnya 24px saat peta di-zoom jauh (di bawah zoom 8) supaya angka tidak saling tindih, dan 32px dari zoom 8. Warna level tidak berubah. |
| Popup (ketuk penanda) | Lebar maksimal 288px, padding 16px. Nama dan tombol tutup 48px satu baris, lalu kabupaten, provinsi, elevasi (dalam mdpl), dan status. Di dasarnya, 8px di bawah tabel: sumber, waktu pengambilan data (WIB), dan penafian dalam huruf 12px. |
| Bilah info (bawah, selalu tampak) | Dua baris, padding 8/16. Baris 1: sumber "MAGMA Indonesia, PVMBG" dan waktu pengambilan data (WIB), huruf 12px. Baris 2: "Bukan kanal peringatan resmi PVMBG". Di HP kata pengantar "Sumber:" dan "Diambil dari MAGMA:" disembunyikan secara visual (pembaca layar tetap membacanya) supaya baris 1 muat satu baris. Di layar 768px ke atas kata pengantar tampil. Tidak bisa ditutup atau dilipat. |
| Atribusi (pojok peta) | "© OpenStreetMap contributors". |

## Menu fitur

Ketuk **Menu** untuk membuka bottom sheet (sudut 32px, kartu di dalamnya 16px). Tingginya dibatasi `calc(100% - 96px)` (di layar lebar `calc(100% - 144px)` karena header PC lebih tinggi) sehingga tidak menutupi header, dan daftarnya bisa digulir. Di pojok sheet ada tombol tutup 48px. Di layar sempit legenda disembunyikan selama menu terbuka. Isinya tiga fitur LOKA:

| Fitur | Teks di kartu | Status |
| --- | --- | --- |
| MDPL | "Mendaki Dengan Perasaan Lega" dan "Lega karena tahu, bukan karena dijamin aman." | Aktif. Halaman MDPL dibangun di tahap berikutnya, sementara memilihnya menutup menu dan menaruh `#mdpl` di alamat |
| Kata Siapa | "Dari kata ke data." | Berlabel **Segera**, tidak bisa dibuka |
| Pijak | "Bijak sebelum berpijak." | Berlabel **Segera**, tidak bisa dibuka |

Fitur yang belum jadi memakai `aria-disabled="true"` (bukan `disabled`), jadi tetap bisa difokuskan dan pembaca layar membacanya sebagai "Segera". Menu menutup kalau tombol Menu diketuk lagi, area gelap di luar sheet diketuk, atau tombol Esc ditekan. Setelah menutup, fokus kembali ke tombol Menu. Di layar lebar sheet melayang di kiri bawah.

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

Di layar lebih sempit dari 768px, legenda (2x2, tinggi 104px) menutupi judul dan tombol tutup popup. Karena itu:

| Keadaan | Yang terjadi |
| --- | --- |
| Popup terbuka (layar sempit) | Legenda disembunyikan. Tinggal nama LOKA di pojok kiri atas. |
| Popup ditutup | Legenda tampil lagi. |
| Layar lebar (768px ke atas) | Legenda tetap tampil karena hanya satu baris di atas dan tidak menutupi popup. |
| Menu terbuka (layar sempit) | Legenda disembunyikan juga, karena sheet menu mulai dekat header. |

Popup tidak dibiarkan mepet tepi. Saat dibuka, peta bergeser otomatis supaya popup punya jarak aman dari tepi peta:

| Sisi | Jarak aman | Alasan |
| --- | --- | --- |
| Atas, layar sempit | 56px | Melewati nama LOKA (legenda sedang tersembunyi) |
| Atas, layar lebar | 128px | Melewati nama LOKA dan baris legenda |
| Kiri, layar sempit | 8px | Margin tepi layar HP |
| Kiri, layar lebar | 16px | Margin tepi layar PC |
| Kanan, layar sempit | 64px | 8 + tombol zoom 48 + 8 |
| Kanan, layar lebar | 80px | 16 + tombol zoom 48 + 16 |
| Bawah | 16px | |

Tampilan awal peta (yang menyesuaikan diri ke semua gunung) juga menyisakan ruang di atas supaya gunung paling utara tidak tertutup nama LOKA dan legenda. Legenda belum tersembunyi saat itu, jadi di layar sempit ruangnya lebih besar:

| Layar | Ruang atas tampilan awal | Isi yang dilewati |
| --- | --- | --- |
| Sempit | 176px | Nama LOKA (8 + 48), jarak 8, legenda 2x2 (2 x 48 + 8 = 104), lalu 8 |
| Lebar | 128px | Nama LOKA (16 + 48), jarak 8, legenda satu baris (48), lalu 8 |

Lebar legenda diukur di halaman uji statis (huruf 14px, tidak dikecilkan). Di 360px ruang untuk legenda 288px (360 dikurangi 8 kiri dan 64 kanan untuk tombol zoom). Legenda 2x2 selebar 278px kalau Level I tiga digit, jadi muat dengan sisa 10px. Padding pil 8 kiri dan kanan, karena dengan padding kanan 16 tiga digit jadi 294px dan tidak muat. **Di 320px legenda tidak muat** (ruang 248px) dan melewati tombol zoom; versi satu baris juga tidak muat (282,8px). Dari 768px, sisi kanan area legenda 80px (16 + 48 + 16), jadi legenda tidak menyentuh tombol zoom.

Aturannya dijaga tes: aturan CSS penyembunyian legenda hanya ada di blok layar sempit, dan `app.js` memasang kelas `popup-terbuka` saat popup dibuka atau ditutup.

## Lokasi dan titik manual

| Hal | Perilaku |
| --- | --- |
| Titik GPS | Hanya di memori halaman. Tidak pernah disimpan dan tidak dikirim ke server. |
| Titik manual | Disimpan hanya di perangkat (`localStorage`, kunci `loka-titik-manual`, isi `{"v":1,"lat":..,"lon":..}`). Tidak dikirim ke server. |
| Saat halaman dibuka | Titik manual yang valid dipulihkan (penanda M, jarak terhitung) dan lokasi otomatis tidak dijalankan. Isi yang tidak valid diabaikan dan dihapus. |
| Tombol Lokasiku | Kalau sudah ada titik (asal apa pun): hanya menggeser peta, tidak meminta GPS dan tidak mengubah titik. Kalau belum ada: minta GPS satu kali, gagal berarti mode pilih titik manual. |
| Tombol Pakai GPS | Ada di popup titik manual dan di baris jarak. Berhasil: titik GPS menggantikan titik manual dan yang tersimpan dihapus. Gagal: titik manual tetap dan muncul pesan "Lokasi tidak tersedia". |
| Toast | Saat titik manual ditetapkan: "Titik manualmu disimpan di perangkat ini. Hapus lewat Menu, Hapus data saya." |
| Hapus data saya | Menghapus kunci `loka-titik-manual` dan semua kunci berawalan `loka-`. |
| Penyimpanan diblokir | Semua akses dibungkus try/catch. Titik tetap bekerja di memori. |

## Gerak

Hanya satu set durasi, disimpan sebagai token di `:root` (`--gerak-tekan`, `--gerak-popup`, `--gerak-sheet`), dan semua `transition` dan `animation` wajib memakainya:

| Gerak | Durasi |
| --- | --- |
| Tekan (chip, kartu menu, tombol zoom, tombol tutup) | 120ms |
| Popup muncul, legenda muncul (gaya sama: pudar masuk) | 200ms |
| Sheet menu naik, tirai gelap muncul | 320ms |

Kalau perangkat memakai "kurangi gerakan" (`prefers-reduced-motion`), semua animasi dan transisi CSS mati lewat satu aturan untuk semua elemen. Animasi peta yang digerakkan JavaScript Leaflet (zoom, pudar, geser otomatis popup, tampilan awal) dimatikan lewat opsi peta di `app.js`.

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
| `public/menu.js` | Menu fitur: daftar tiga fitur, pembangun kartu, dan pemasang buka/tutup sheet |
| `public/app.js` | Perangkai: membuat peta Leaflet, memasang menu, mengambil `/api/gunung` tiap 60 detik, menggambar penanda |
| `public/fonts/` | Berkas huruf (woff2) beserta teks lisensi SIL OFL |

## Melihat di browser

Aplikasi memakai **data asli** dari MAGMA lewat server LOKA. Data contoh (semua nama berakhiran "(sample)") hanya dipakai tes otomatis dan tidak ada di aplikasi.

```
npm start
```

Lalu buka `http://localhost:3000` (atau port dari `.env`). `.env` harus terisi seperti `.env.example`. Tanpa kredensial, peta tetap tampil tetapi tanpa gunung, dan bilah info menulis "Data gunung belum tersedia".

### Daftar centang untuk dilihat di browser

- [ ] HP (lebar 360px) dan PC: peta memenuhi layar, bilah info di bawah tidak menutupi atribusi OpenStreetMap
- [ ] Huruf termuat: tulisan LOKA berhuruf League Spartan, teks lain Plus Jakarta Sans (bukan huruf bawaan sistem)
- [ ] Legenda: empat level, jumlah sesuai data, dan angka terbaca di semua warna
- [ ] Ketuk penanda: nama, kabupaten, provinsi, elevasi (berakhiran "mdpl"), label level, sumber, waktu WIB, dan penafian muncul
- [ ] HP (lebar 360px): saat popup terbuka legenda hilang, judul dan tombol tutup popup terlihat jelas, dan popup tidak mepet tepi. Setelah ditutup, legenda kembali
- [ ] Ketuk penanda di dekat tepi atas, kiri, dan kanan layar: peta bergeser sehingga popup tidak menempel ke tepi atau tombol zoom
- [ ] Layar lebar (768px ke atas): legenda tetap tampil saat popup terbuka dan tidak menutupi popup
- [ ] Legenda di HP 360px: 2x2, tiap pil berisi penanda, nama pendek dalam satu baris dengan huruf 14px, dan jumlah. Tidak menyentuh tombol zoom dan tidak menutupi gunung di tampilan awal
- [ ] Legenda di lebar 768 sampai 959px: satu baris nama pendek, tidak menyentuh tombol zoom. Mulai 960px: label utuh "Level II (Waspada)"
- [ ] Zoom keluar sampai jauh: penanda mengecil jadi 24px dan angka tetap terbaca. Zoom mendekat: 32px
- [ ] Menu terbuka: sheet tidak menutupi header, daftar bisa digulir, dan tombol tutup (kanan atas sheet) menutup menu
- [ ] Popup: judul dan tombol tutup sejajar satu baris, lebar tidak lebih dari 288px, catatan sumber terpisah 8px dari tabel
- [ ] Bilah info: dua baris rapi di HP 360px dan 320px, tanpa teks yang patah di tengah
- [ ] Menu: ketuk "Menu", sheet naik dari bawah dengan tiga kartu. MDPL bisa diketuk (menu menutup), Kata Siapa dan Pijak berlabel "Segera" dan tidak berefek
- [ ] Menu: ketuk area gelap di luar sheet atau tekan Esc menutup menu, dan fokus kembali ke tombol Menu
- [ ] Tombol Menu dan tombol tutup popup mudah diketuk dengan jempol (area 48px)
- [ ] Aktifkan "kurangi gerakan" di pengaturan perangkat: sheet, legenda, popup, dan zoom peta tanpa animasi
- [ ] Catatan "gunung tidak ditampilkan" muncul di bilah info dan bisa dibuka (kalau ada data yang dilewati)
- [ ] Penanda dan tombol Menu bisa dijangkau dengan tombol Tab dan dibuka dengan Enter

## Tes

```
npm test
```

| Berkas tes | Yang diuji |
| --- | --- |
| `test/gunung.test.js` | Validasi koordinat dan level, label persis, hitung per level (termasuk 0), format WIB, usia data, data rusak |
| `test/tampilan.test.js` | Popup, legenda, penanda, dan catatan dengan DOM palsu yang melempar error kalau `innerHTML` disentuh. Data berisi HTML tetap jadi teks |
| `test/halaman.test.js` | Tanpa `innerHTML` dan sejenisnya, skrip lokal tanpa CDN, tanpa skrip inline, warna hanya OKLCH, jarak kelipatan 8px. Desain: semua token sama dengan `tokens.json`, kontras pasangan warna desain (teks 4,5:1, batas kontrol 3:1), `@font-face` dan berkas font valid, teks lisensi font ada, League Spartan hanya untuk tulisan LOKA, elemen menu di HTML, chip seragam, kontrol zoom, tinggi sheet, bilah info dua baris, popup, satu set gerak (120/200/320ms) dan reduced-motion, font legenda |
| `test/menu.test.js` | Tiga fitur berurutan dengan teks persis, hanya MDPL yang memanggil aksi, label "Segera" pada dua lainnya, teks menu tidak jadi HTML, buka/tutup menu (tombol, Esc, area luar) dan fokus |
| `test/api.test.js` | `/api/gunung` hanya membaca cache, Leaflet disajikan dari server sendiri |

Tampilan di browser sungguhan tidak dites otomatis (tidak menambah dependensi), jadi dicek lewat daftar centang di atas.
