# DESIGN.md - LOKA (redesain tampilan HP dan PC)

Versi 1.1 - 12 Des 2026 - Tim Velography (Ryzz, Lionel)
Status: draf Tahap 1, menunggu persetujuan sebelum dibuat di Figma.

## Daftar perubahan v1.1

Prinsip baru: HP dan PC setara dalam kualitas tapi beda tugas. HP kelas bawah harus ringan dan cepat lebih dulu, PC boleh mendapat UI paling lengkap (progressive enhancement). Semua tambahan diberi prioritas P0/P1/P2 supaya bisa dipotong sebelum freeze fitur Minggu 12.00.

```
| No  | Bagian            | Perubahan                                                                                   |
|-----|-------------------|---------------------------------------------------------------------------------------------|
| C01 | 1.2               | P1 punya versi PC (21.8). Prinsip baru P6 "Ringan dulu, mewah menyusul"                      |
| C02 | 1.5               | K8: di PC, sheet mengambang diganti panel kiri permanen                                      |
| C03 | 4.1, 4.3, 4.6     | Bobot font dari 5 jadi 3 (400, 600, 800), tabel tipe ditulis ulang, aturan muat font baru, League Spartan tidak dimuat |
| C04 | 5.1, 5.7          | Breakpoint lebar 1024 dan 1440, breakpoint tinggi; E7 mencakup bayangan Hemat                |
| C05 | 6                 | Bayangan mengikuti tier                                                                     |
| C06 | 7.1               | Resep filter hanya untuk Normal dan Penuh; Hemat di 19.4                                    |
| C07 | 8.x               | Catatan "Hemat:" seperlunya; menu tambah "Cari gunung" dan "Tampilan" (tinggi 320); papan status dan sheet varian Padat; ringkas ke penuh tanpa animasi tinggi; bobot font di komponen disesuaikan |
| C08 | 9.x               | Pengantar aturan layar pendek; 9.3 menu baru; 9.10 diganti bagian 21; tabel 9.11 dan 9.12 diperbarui |
| C09 | 10                | Momen khas jadi berurutan (pan, lalu sheet, lalu kontur), pan 320ms, hanya transform/opacity, gerak per tier |
| C10 | 11, 12            | Urutan tab PC, pintasan keyboard, teks UI baru                                              |
| C11 | 14                | Tambah R11-R13                                                                              |
| C12 | 15                | data-tier, CSS per tier (15.4), kelas komponen baru, urutan penerapan baru                  |
| C13 | 16                | Token baru: lapisan overlay, ukuran panel, gerak pan, bobot font, opacity basemap Hemat     |
| C14 | 17                | Frame layar pendek, landscape, PC 1024/1280/1440, varian tier; komponen baru                |
| C15 | 18                | Asumsi dan pertanyaan diperbarui                                                            |
| C16 | 19, 20, 21        | Bagian baru: tier, layar pendek dan landscape, PC dan layar lebar                           |
| C17 | Penutup           | Jadi empat risiko, tambah risiko performa HP murah dan cara mengukurnya                     |
```

Keputusan yang menyimpang dari brief revisi (dengan alasan):
- Opacity tile Hemat 0.85, bukan 0.8. Pada 0.8 label kota turun ke 6,22:1, di bawah batas 7:1 di 7.1 (hitungan di 19.4).
- State hover dan tekan dibuat dengan lapisan overlay yang opacity-nya berubah, bukan mengganti warna latar, supaya patuh aturan "hanya animasikan transform dan opacity". Warna di bagian 8 tetap berlaku sebagai target visual.
- Baris terpilih di daftar PC memakai zaitun-700, bukan zaitun-200, karena teks redup di atas zaitun-200 hanya 4,41:1.

Cara baca dokumen ini:
- Semua angka jarak dalam px dan kelipatan 8. Pengecualian ditulis di 5.7.
- Nama token ditulis dengan garis miring untuk Figma (`warna/permukaan/dasar`) dan tanda hubung untuk CSS (`--warna-permukaan-dasar`). Isinya sama.
- Label P0/P1/P2 di bagian 19-21 adalah prioritas potong: P2 dipotong duluan kalau waktu habis.
- Data contoh di semua layar: Gunung Kelimutu, Kabupaten Ende, NTT, 1.639 mdpl, Level I (Normal). Jumlah per level: I 42, II 24, III 3, IV 0. Waktu data: 12 Des 2026 01.26 WIB.

---

## 1. Ringkasan dan kepribadian

### 1.1 Satu kalimat

LOKA terasa seperti peta kertas pendaki yang dicetak rapi oleh lembaga resmi: hangat warnanya, tajam garisnya, dan selalu bilang dari mana datanya.

### 1.2 Prinsip desain (bisa diuji)

```
| ID | Prinsip | Cara menguji (lulus kalau...) |
|---|---|---|
| P1 | Peta dulu, kontrol minimal | Di layar peta awal 360x800, total area kontrol mengambang (plakat, zoom, legenda, bar, strip) maksimal 25% layar. Hitungan: plakat 144x48 + zoom 48x96 + legenda 272x48 + bar 328x64 + strip 360x64 = 6.528 + 4.608 + 13.056 + 20.992 + 23.040 = 68.224 px2 = 23,7% dari 288.000. Lulus. PC dengan panel kiri memakai versi lain: area peta bebas minimal 50% layar dan kontrol di atas area peta maksimal 10% dari area peta (hitungan 21.8). |
| P2 | Satu peran, satu bentuk | Setiap komponen bisa ditebak perannya dari bentuknya saja (uji: screenshot grayscale + blur 8px, orang lain bisa menunjuk mana tombol, mana info, mana toggle). Pil hanya ada di bar fitur. |
| P3 | Fakta dulu, langkah berikutnya | Setiap teks status punya pola "fakta. langkah." Tidak ada kata "aman", "bahaya", "dibuka", "ditutup" dari kita. Cek dengan cari teks di kode. |
| P4 | Sumber selalu terlihat | Strip sumber tampil di 100% layar yang menampilkan data gunung, termasuk saat menu, legenda, atau sheet terbuka. Strip tidak pernah tertutup scrim. |
| P5 | Jempol di bawah, mata di atas | Semua aksi yang sering (ganti fitur, tutup sheet, lihat detail) ada di sepertiga bawah layar (y > 533 di frame 360x800). Kontrol atas hanya untuk hal yang jarang (menu, zoom, legenda). |
| P6 | Ringan dulu, mewah menyusul | Paksa tier Hemat lewat menu Tampilan di HP kelas bawah (atau DevTools CPU 6x + Slow 4G). Semua tugas inti tetap bisa: lihat status semua gunung, pilih gunung, baca papan status, ganti fitur, baca strip sumber, buka data simpanan saat offline. Anggaran 19.8 terpenuhi. |
```

### 1.3 Kata sifat

Tenang, hangat, tajam, tepercaya, berani, minimal.
Dalam praktik:
- Tenang = warna peta diredam, hanya marker dan bar fitur yang kontras tinggi.
- Hangat = latar zaitun krem (bukan putih murni, bukan abu dingin), sudut membulat yang cukup besar di panel (32).
- Tajam = garis 1px yang jelas, stroke marker 2px gelap, angka tabular, huruf besar dengan letter-spacing rapat.
- Tepercaya = strip sumber permanen, nama level resmi lengkap, waktu WIB selalu ada.
- Berani = bar fitur gelap pekat di bawah, wordmark dengan huruf A berbentuk puncak, marker berbentuk gunung (bukan bulatan).
- Minimal = maksimal 5 kelompok kontrol di layar awal.

### 1.4 Bukan ini (anti-pola template)

```
| Anti-pola | Kenapa terasa template | Gantinya |
|---|---|---|
| Semua kontrol pil 48 putih dengan bayangan sama | Itu default kit UI, tidak ada hierarki | Tata bahasa bentuk di bagian 2 |
| Marker lingkaran angka | Bentuk bawaan contoh Leaflet dan app peta umum | Marker puncak (siluet huruf A wordmark) |
| Basemap OSM warna asli | Langsung terbaca "demo Leaflet" | Filter zaitun pada tile pane (bagian 7) |
| Kartu putih + grid tile info 2x2 seragam | Pola dashboard generik | Sheet dengan papan status + daftar data, tanpa tile seragam |
| Gradien warna-warni, glassmorphism, blur latar | Gaya "AI-generated" | Warna padat, garis 1px, bayangan 2 tingkat saja |
| Emoji atau ikon gunung clipart | Murahan dan tidak resmi | Ikon garis 24 dengan stroke 2, bentuk dari geometri sendiri |
| Teks "Aman untuk didaki!" | Menafsirkan status | "Level I (Normal). Cek lagi sebelum berangkat." |
| Warna oranye untuk peringatan | Bentrok dengan warna Level III | Oranye hanya untuk dekorasi dan tombol aksi |
| Ruang kosong besar tanpa tujuan, atau sebaliknya semua ditumpuk | Ritme tidak konsisten | Skala jarak 8 dengan aturan per tingkat (5.4) |
```

### 1.5 Keputusan desain (perubahan dari Arah D)

Arah D dipakai sebagai dasar. Yang saya ubah:

```
| No | Arah D | Diubah jadi | Alasan |
|---|---|---|---|
| K1 | Pil mengambang kiri atas (hamburger + LOKA) | Plakat kotak membulat radius 16, 144x48 | Pil hanya untuk toggle segmen (P2). Plakat atas adalah kontrol peta, jadi ikut keluarga kontrol peta. |
| K2 | Chip legenda dengan empat lingkaran | Chip legenda 248x48 (U17) berisi empat tile persegi 32x32 bertuliskan angka romawi + jumlah ("I 42") | Lingkaran warna saja melanggar aturan "warna + angka". Tile memuat level dan jumlah sekaligus. Lebar dihitung supaya tidak tabrakan dengan zoom di 320 (5.3). |
| K3 | Posisi legenda tidak ditentukan | Baris kedua kiri, di bawah plakat (y 72) | Zoom di kanan atas tingginya 96, jadi legenda tidak boleh sebaris dengan zoom di layar kecil. |
| K4 | Popup marker | Di HP: ketuk marker langsung membuka sheet; popup diganti label nama kecil di atas marker terpilih. Di desktop popup tampil saat hover/fokus. | Popup Leaflet di HP kecil, menutupi marker lain, dan duplikat dengan sheet. |
| K5 | Atribusi OSM di pojok peta (bawaan Leaflet) | Atribusi pindah ke strip sumber baris ke-3 | Satu tempat untuk semua sumber. Kontrol atribusi bawaan bertabrakan dengan bar fitur. |
| K6 | Segmen "Segera" | Tetap bisa diketuk, membuka sheet info "Segera", bukan abu-abu mati | Tombol mati terasa rusak. Sheet info memberi tahu tagline fitur dan mengarahkan balik ke MDPL. |
| K7 | Marker tidak ditentukan | Marker berbentuk puncak yang sama dengan huruf A di wordmark | Satu bentuk dipakai di logo, marker, dan ikon app. Ini yang membuat LOKA terasa punya identitas sendiri. |
| K8 | Sheet gunung mengambang juga di desktop | PC (>= 1024, hover + pointer halus): panel kiri 400 permanen berisi cari + daftar gunung, detail tampil di panel yang sama | Di PC mouse dan layar lebar membuat daftar lebih cepat dari mencari marker satu-satu. Detail di 21. |
```

---

## 2. Tata bahasa bentuk (jawaban R02)

Aturannya: bentuk menjelaskan peran. Kalau dua hal punya peran beda, bentuknya harus beda.

```
| Peran                | Contoh komponen                    | Bentuk                       | Radius | Tinggi | Bobot visual                                   |
|----------------------|------------------------------------|------------------------------|--------|--------|------------------------------------------------|
| Toggle segmen        | Bar fitur (MDPL, Kata Siapa, Pijak)| Pil (wadah) + pil (segmen)   | pil    | 64/48  | Paling berat: latar zaitun-700 padat, bayang-2 |
| Kontrol peta         | Plakat atas, zoom, chip legenda    | Kotak membulat               | 16     | 48     | Sedang: latar zaitun-50, garis 1px, bayang-1   |
| Aksi utama           | "Coba lagi", "Izinkan lokasi"      | Kotak membulat padat         | 16     | 48     | Berat: latar aksen-tombol, teks putih          |
| Aksi tegas           | "Lihat detail" di sheet gunung     | Kotak membulat padat gelap   | 16     | 48     | Berat: latar zaitun-700, teks zaitun-50        |
| Aksi sekunder        | "Bagikan", "Batal"                 | Kotak membulat garis         | 16     | 48     | Ringan: tanpa isi, garis 1px zaitun-300        |
| Aksi ghost           | "Sumber di MAGMA", item menu       | Tanpa wadah, wadah muncul saat pressed/fokus | 16 | 48 | Paling ringan: teks saja + ikon               |
| Info (bukan tombol)  | Papan status, badge level, strip   | Pita persegi / tanpa wadah   | 0-16   | bebas  | Tanpa bayangan, tanpa chevron, tanpa garis bawah |
| Panel                | Sheet gunung, sheet Segera         | Kotak membulat besar         | 32     | isi    | latar zaitun-50, bayang-2                      |
| Popover              | Menu hamburger, legenda terbuka    | Kotak membulat sedang        | 24     | isi    | latar zaitun-50, garis 1px, bayang-2           |
| Marker               | Gunung tunggal                     | Puncak (segitiga + kawah)    | -      | 24 (hit 48) | Fill warna level, stroke 2px zaitun-900   |
| Klaster              | Kumpulan gunung                    | Plakat kecil 2 bagian        | 8      | 32 (hit 48) | latar zaitun-50 + tile level             |
| Toast                | Pesan singkat                      | Kotak membulat               | 16     | 48     | latar zaitun-900, teks zaitun-50               |
```

Aturan turunan:
1. Pil = "pilih salah satu". Tidak ada tombol aksi berbentuk pil. Tidak ada info berbentuk pil.
2. Info tidak boleh punya bayangan. Kalau sesuatu punya bayangan, berarti mengambang di atas peta dan bisa disentuh.
3. Hanya satu tombol padat (utama atau tegas) per panel. Sisanya garis atau ghost.
4. Badge level selalu persegi radius 8, tidak pernah pil, supaya tidak tertukar dengan toggle.

---

## 3. Warna

### 3.1 Primitif: skala zaitun

Nilai yang sudah ada di repo dipakai apa adanya (ditandai *). Langkah 300, 400, 500, 800 diturunkan di oklch dengan hue dan chroma yang mengikuti tetangganya, lalu dikonversi ke hex.

```
| Token              | Hex      | oklch                  | Asal / pemakaian utama                     |
|--------------------|----------|------------------------|--------------------------------------------|
| warna/zaitun/50    | #FCFDF5  | oklch(0.991 0.011 112.4) | * permukaan: sheet, kontrol, popover     |
| warna/zaitun/100   | #E9EDC9  | oklch(0.934 0.047 112.5) | * latar: halaman, papan status, loading  |
| warna/zaitun/200   | #D3D8B7  | oklch(0.870 0.044 114.3) | * garis halus, teks di bar gelap         |
| warna/zaitun/300   | #B4BA9C  | oklch(0.776 0.042 116.6) | garis tombol sekunder, kontur dekorasi   |
| warna/zaitun/400   | #949B7F  | oklch(0.676 0.041 118.9) | dekorasi saja (tidak untuk teks)         |
| warna/zaitun/500   | #757D63  | oklch(0.576 0.040 121.5) | ikon nonaktif di latar terang (bukan teks)|
| warna/zaitun/600   | #59614A  | oklch(0.479 0.037 123.4) | * teks redup                              |
| warna/zaitun/700   | #414833  | oklch(0.389 0.035 123.0) | * utama: bar fitur, tombol tegas          |
| warna/zaitun/800   | #2E3322  | oklch(0.311 0.030 121.5) | pressed di bar, pita data lama            |
| warna/zaitun/900   | #1D2114  | oklch(0.239 0.024 122.1) | * teks utama, stroke marker, toast        |
| warna/aksen/dekor  | #BC6C25  | oklch(0.609 0.130 57.3)  | * aksen: dekorasi saja                    |
| warna/aksen/tombol | #B16217  | oklch(0.576 0.130 57.3)  | * aksen-tombol: latar tombol utama        |
| warna/dasar/putih  | #FFFFFF  | oklch(1.000 0.000 0)     | teks di atas aksen-tombol dan level I/IV  |
```

Dua warna utama + satu aksen: zaitun-700 (utama), zaitun-100 (latar), aksen oranye. Skala lain hanya turunan zaitun.

### 3.2 Level (tetap, tidak boleh diubah)

```
| Token                | Latar   | oklch                    | Teks (token)                         | Nama resmi          |
|----------------------|---------|--------------------------|--------------------------------------|---------------------|
| warna/level/1/latar  | #137738 | oklch(0.500 0.130 150.0) | warna-teks-di-level-1 = zaitun-50    | Level I (Normal)    |
| warna/level/2/latar  | #FBD530 | oklch(0.880 0.170 94.9)  | warna-teks-di-level-2 = zaitun-900   | Level II (Waspada)  |
| warna/level/3/latar  | #EC7C0E | oklch(0.700 0.170 55.0)  | warna-teks-di-level-3 = zaitun-900   | Level III (Siaga)   |
| warna/level/4/latar  | #BB0916 | oklch(0.501 0.200 26.9)  | warna-teks-di-level-4 = zaitun-50    | Level IV (Awas)     |
```

Aturan teks di atas level (pengganti #FFFFFF, #272110, #26160E; v1.1 revisi kontras):
- Satu aturan: teks memakai zaitun-50 (terang) atau zaitun-900 (gelap), mana yang rasio kontrasnya lebih tinggi terhadap latar level. Tidak ada warna teks lepas.
- Hasil hitung (WCAG): level 1 terang 5.51 (gelap 2.91), level 2 gelap 11.46 (terang 1.40), level 3 gelap 5.83 (terang 2.75), level 4 terang 6.48 (gelap 2.47). Semuanya di atas 4.5:1.
- Dipakai lewat token `--warna-teks-di-level-1..4` di legenda, marker, klaster, papan status, dan baris daftar. Hitung ulang dengan `node scripts/audit-kontras.js`.

Aturan level:
- Warna level hanya muncul bersama angka romawi atau nama level. Tidak pernah sendirian.
- Warna level tidak boleh dibuat transparan, di-tint, atau dicampur. Kalau butuh versi "lembut", pakai zaitun-100 sebagai latar dan taruh tile level padat di dalamnya.
- Oranye aksen (#BC6C25, #B16217) tidak boleh muncul di marker, legenda, badge, papan status, atau penanda status apa pun. Alasan tambahan: aksen dan Level III sama-sama oranye, jadi kalau dicampur orang bisa salah baca.

### 3.3 Semantik

```
| Token semantik                 | Nilai (alias)          | Hex      | Dipakai di                                  |
|--------------------------------|------------------------|----------|---------------------------------------------|
| warna/permukaan/dasar          | zaitun/50              | #FCFDF5  | sheet, popover, kontrol peta, strip         |
| warna/permukaan/latar          | zaitun/100             | #E9EDC9  | latar app, papan status, latar peta kosong  |
| warna/permukaan/gelap          | zaitun/700             | #414833  | bar fitur, tombol tegas                     |
| warna/permukaan/gelap-tekan    | zaitun/800             | #2E3322  | segmen pressed, pita data lama/offline      |
| warna/permukaan/terbalik       | zaitun/900             | #1D2114  | toast, label nama marker                    |
| warna/teks/utama               | zaitun/900             | #1D2114  | judul, isi                                  |
| warna/teks/redup               | zaitun/600             | #59614A  | keterangan, waktu, teks sekunder            |
| warna/teks/terbalik            | zaitun/50              | #FCFDF5  | teks di bar, toast, tombol tegas            |
| warna/teks/terbalik-redup      | zaitun/200             | #D3D8B7  | segmen tidak aktif, label "Segera"          |
| warna/teks/di-aksi             | dasar/putih            | #FFFFFF  | teks di tombol utama oranye                 |
| warna/garis/halus              | zaitun/200             | #D3D8B7  | pembatas, garis kontrol                     |
| warna/garis/kuat               | zaitun/300             | #B4BA9C  | garis tombol sekunder                       |
| warna/garis/marker             | zaitun/900             | #1D2114  | stroke marker 2px                           |
| warna/aksi/utama               | aksen/tombol           | #B16217  | tombol utama                                |
| warna/aksi/utama-tekan         | (efek) overlay zaitun/900 16% | -   | pressed tombol utama, lihat catatan di bawah |
| warna/aksi/tegas               | zaitun/700             | #414833  | tombol tegas                                |
| warna/fokus/cincin             | zaitun/900             | #1D2114  | outline fokus di latar terang               |
| warna/fokus/cincin-terbalik    | zaitun/50              | #FCFDF5  | outline fokus di bar gelap dan toast        |
| warna/dekor/aksen              | aksen/dekor            | #BC6C25  | titik matahari di ikon app, garis kontur aksen loading |
```

Catatan: `warna/teks/di-aksi` sengaja #FFFFFF, bukan zaitun-50. Zaitun-50 di atas #B16217 hanya 4,43:1 (gagal AA), putih 4,54:1 (lulus).

Untuk pressed tombol utama, Figma tidak bisa alias campuran, jadi pakai effect/overlay: layer isi #1D2114 opacity 16% di atas tombol. Di CSS: `background-image: linear-gradient(rgb(29 33 20 / 0.16), rgb(29 33 20 / 0.16))`.

### 3.4 Perlakuan peta (ringkas, detail di bagian 7)

- Tile pane diberi filter: `grayscale(0.85) sepia(0.35) hue-rotate(15deg) contrast(0.92) brightness(1.02)`.
- Hasil simulasi: daratan OSM #F2EFE9 jadi #F5FAE6 (oklch 0.98 0.027 118, sejalan dengan hue zaitun 112-123), hutan #ADD19E jadi #D2D4BB, air #AAD3DF jadi #D9D9C6.
- Latar kontainer peta sebelum tile muncul: zaitun-100.

### 3.5 Tabel kontras WCAG (sudah dihitung)

Rumus WCAG 2.x relative luminance. AA teks normal 4,5:1, teks besar (18 bold / 24 regular) 3:1, elemen non-teks 3:1.

```
| Teks / depan          | Latar                 | Rasio  | Dipakai untuk                          | Hasil          |
|-----------------------|-----------------------|--------|----------------------------------------|----------------|
| #1D2114 zaitun-900    | #FCFDF5 zaitun-50     | 16.02  | teks utama di sheet, kontrol           | AAA            |
| #1D2114 zaitun-900    | #E9EDC9 zaitun-100    | 13.61  | teks di papan status, loading          | AAA            |
| #1D2114 zaitun-900    | #D3D8B7 zaitun-200    | 11.15  | teks di tile terpilih (jarang)         | AAA            |
| #59614A zaitun-600    | #FCFDF5 zaitun-50     |  6.34  | teks redup di sheet, strip             | AA (AAA besar) |
| #59614A zaitun-600    | #E9EDC9 zaitun-100    |  5.39  | teks redup di papan status             | AA             |
| #414833 zaitun-700    | #FCFDF5 zaitun-50     |  9.32  | ikon kontrol, link                     | AAA            |
| #414833 zaitun-700    | #E9EDC9 zaitun-100    |  7.92  | ikon di latar                          | AAA            |
| #FCFDF5 zaitun-50     | #414833 zaitun-700    |  9.32  | teks tombol tegas, label di bar        | AAA            |
| #D3D8B7 zaitun-200    | #414833 zaitun-700    |  6.49  | label segmen tidak aktif, "Segera"     | AA             |
| #B4BA9C zaitun-300    | #414833 zaitun-700    |  4.75  | TIDAK dipakai untuk teks (cadangan)    | AA tipis       |
| #FCFDF5 zaitun-50     | #2E3322 zaitun-800    | 12.72  | pita data lama/offline, segmen pressed | AAA            |
| #D3D8B7 zaitun-200    | #2E3322 zaitun-800    |  8.85  | teks redup di pita                     | AAA            |
| #FCFDF5 zaitun-50     | #1D2114 zaitun-900    | 16.02  | toast, label nama marker               | AAA            |
| #FFFFFF putih         | #B16217 aksen-tombol  |  4.54  | teks tombol utama (wajib w600, 16)     | AA             |
| #FCFDF5 zaitun-50     | #B16217 aksen-tombol  |  4.43  | DILARANG (gagal AA)                    | gagal          |
| #FFFFFF putih         | #137738 level I       |  5.64  | angka/teks level I                     | AA             |
| #272110               | #FBD530 level II      | 11.18  | angka/teks level II                    | AAA            |
| #26160E               | #EC7C0E level III     |  6.20  | angka/teks level III                   | AA             |
| #FFFFFF putih         | #BB0916 level IV      |  6.64  | angka/teks level IV                    | AA             |
```

Segmen aktif di bar memakai teks zaitun-900 di atas pil zaitun-50 (16,02:1).

Non-teks (3:1, elemen grafis penting):

```
| Elemen                       | Terhadap                 | Rasio  | Keputusan                                   |
|------------------------------|--------------------------|--------|---------------------------------------------|
| Level II #FBD530             | zaitun-50 / peta terang  |  1.40  | Gagal sendiri, makanya marker WAJIB stroke 2px zaitun-900 |
| Level III #EC7C0E            | zaitun-50                |  2.75  | Gagal sendiri, ditolong stroke yang sama    |
| Level I #137738              | zaitun-50                |  5.51  | Lulus                                       |
| Level IV #BB0916             | zaitun-50                |  6.48  | Lulus                                       |
| Stroke marker #1D2114        | daratan terfilter #F5FAE6| ~15    | Lulus, ini batas marker yang sebenarnya     |
| Garis halus #D3D8B7          | zaitun-50                |  ~1.4  | Dekoratif saja, kontrol tidak bergantung garis ini (ada bayangan + ikon 9.32:1) |
| Outline fokus #1D2114        | zaitun-50 dan peta       | 16.02  | Lulus                                       |
| Outline fokus #FCFDF5        | zaitun-700 (bar)         |  9.32  | Lulus                                       |
| zaitun-400 #949B7F           | zaitun-50                |  2.83  | Tidak boleh untuk ikon yang punya arti      |
| zaitun-500 #757D63           | zaitun-50                |  4.21  | Boleh untuk ikon nonaktif (>= 3:1)          |
```

---

## 4. Tipografi

### 4.1 Keluarga

- League Spartan: HANYA wordmark "LOKA" (dan itu pun sebagai outline SVG, bukan teks hidup). Tidak dipakai untuk judul, angka, atau apa pun.
- Plus Jakarta Sans: semua teks lain. Bobot yang dipakai (v1.1): 400, 600, 800 saja. Tiga file statis woff2, subset Latin (4.6). Tidak ada 300 ke bawah (terlalu tipis di bawah matahari). Bobot 500 dan 700 dihapus demi anggaran font 60 KB.
- League Spartan tidak dimuat sebagai font sama sekali: tidak ada `@font-face`, tidak ada link font. Wordmark adalah path SVG.
- Angka: selalu `font-variant-numeric: tabular-nums` di jumlah, waktu, dan ketinggian supaya kolom tidak goyang.

### 4.2 Kenapa skala lama terasa kaku

Skala lama: display 32/40, judul 24/32, subjudul 20/32, isi 16/24, kecil 14/24, label 14/16 w500, catatan 12/16.
Masalah: 20/32 terlalu longgar (subjudul terlihat melayang), 14/16 w500 dan 16/24 w400 bobotnya hampir sama sehingga tidak ada hierarki, tidak ada letter-spacing negatif di ukuran besar (huruf besar Plus Jakarta terlihat renggang dan dingin), dan tidak ada gaya kapital kecil untuk label resmi.

### 4.3 Skala baru (basis 360, bobot v1.1)

Ukuran font dan letter-spacing bukan jarak, jadi tidak wajib kelipatan 8 (lihat E4). Line-height tetap kelipatan 8.

```
| Text style (Figma)   | CSS kelas        | Ukuran/LH | Bobot | Letter-spacing    | Pakai untuk                                  |
|----------------------|------------------|-----------|-------|-------------------|----------------------------------------------|
| teks/tampilan        | .t-tampilan      | 32/40     | 800   | -0.02em           | judul loading (nama gunung di detail: .t-halaman) |
| teks/halaman         | .t-halaman       | 32/40     | 800   | -0.02em           | nama gunung di detail penuh, HP dan panel PC  |
| teks/judul           | .t-judul         | 24/32     | 800   | -0.015em          | nama gunung di sheet ringkas, judul sheet    |
| teks/subjudul        | .t-subjudul      | 18/24     | 800   | -0.005em          | nama level di papan status, judul panel PC   |
| teks/isi             | .t-isi           | 16/24     | 400   | 0                 | paragraf, item menu, input cari              |
| teks/isi-tebal       | .t-isi-tebal     | 16/24     | 600   | 0                 | label tombol, nilai data, nama di daftar PC  |
| teks/kecil           | .t-kecil         | 14/24     | 400   | 0                 | langkah berikutnya, keterangan               |
| teks/label           | .t-label         | 14/16     | 600   | 0.005em           | label segmen, label legenda                  |
| teks/catatan         | .t-catatan       | 12/16     | 400   | 0.01em            | strip baris 2-3, waktu, wilayah              |
| teks/catatan-tebal   | .t-catatan-tebal | 12/16     | 600   | 0.01em            | strip baris 1, label nama, sublabel penting  |
| teks/kapital         | .t-kapital       | 12/16     | 800   | 0.08em (CAPS)     | judul kelompok: "STATUS", "DATA", "MENU"     |
| teks/angka           | .t-angka         | 12/16     | 800   | 0 + tabular       | jumlah di legenda, angka romawi di marker    |
| teks/angka-besar     | .t-angka-besar   | 24/32     | 800   | -0.01em + tabular | angka romawi di tile papan status            |
```

Pemetaan dari v1.0: 500 jadi 400 (kecil, catatan), 700 jadi 800 (judul, subjudul, kapital, angka, badge). Label dan isi-tebal tetap 600.

.t-halaman (U9) tetap 32/40 di semua lebar: tidak turun ke 28/32 di 320 dan tidak naik ke 40/48 di 768+ seperti .t-tampilan. Dipakai hanya untuk nama gunung di detail penuh.

Cek hierarki setelah bobot dikurangi. Tiga bobot punya tugas tetap:
- 800 = yang dicari mata: nama gunung, nama level, angka. Dibedakan antar-sesamanya oleh ukuran (32, 24, 18, 12).
- 600 = yang bisa disentuh dan label: tombol, segmen, label legenda, nilai data.
- 400 = keterangan: paragraf, waktu, wilayah, langkah berikutnya.
- Pasangan yang paling rawan tertukar: subjudul 18/800 dan isi-tebal 16/600 (beda ukuran 2 dan beda bobot 2 tingkat, aman); kecil 14/400 dan label 14/16/600 (beda bobot dan line-height, aman); judul 24/800 dan tampilan 32/800 (beda ukuran 8, aman).

Cek kontras setelah bobot dikurangi: warna tidak berubah, jadi semua rasio di 3.5 tetap. Yang berubah adalah ketebalan. Aturannya: teks 400 di ukuran 12 dan 14 hanya boleh memakai zaitun-900 atau zaitun-600 di atas zaitun-50 (6,34:1) atau zaitun-100 (5,39:1), dan zaitun-200 di atas zaitun-700 atau 800 (6,49 dan 8,85:1). Teks 400 tidak boleh di atas zaitun-200 dengan warna zaitun-600 (4,41:1, gagal).

Kontras ukuran: tampilan 32 vs catatan 12 = 2,67x, ditambah beda bobot 800 vs 400.

### 4.4 Perilaku per lebar layar

```
| Style            | 320       | 360 (basis) | 390       | 768       | 1280      |
|------------------|-----------|-------------|-----------|-----------|-----------|
| teks/tampilan    | 28/32     | 32/40       | 32/40     | 40/48     | 40/48     |
| teks/judul       | 20/24     | 24/32       | 24/32     | 24/32     | 28/32     |
| teks/subjudul    | 16/24     | 18/24       | 18/24     | 18/24     | 20/24     |
| teks/isi         | 16/24     | 16/24       | 16/24     | 16/24     | 16/24     |
| teks/kecil       | 14/24     | 14/24       | 14/24     | 14/24     | 14/24     |
| teks/label       | 14/16     | 14/16       | 14/16     | 14/16     | 14/16     |
| teks/catatan     | 12/16     | 12/16       | 12/16     | 14/24     | 14/24     |
| teks/kapital     | 12/16     | 12/16       | 12/16     | 12/16     | 12/16     |
| Strip sumber     | 4 baris (80) | 3 baris (64) | 3 baris (64) | 1 baris (40) | 1 baris (40) |
```

Aturan:
- Isi tidak pernah di bawah 16 (mencegah zoom otomatis iOS di input dan tetap terbaca di luar ruangan).
- Pakai `rem` di CSS supaya ukuran ikut setelan huruf sistem. Layout harus tetap jalan sampai 200% (lihat 11.6).
- Di 768 ke atas, catatan naik ke 14/24 karena strip jadi 1 baris dan jarak baca lebih jauh.

### 4.5 Aturan wordmark

- Hanya ditulis "LOKA", huruf kapital semua, tidak pernah "Loka" atau "loka" sebagai logo. Di kalimat biasa boleh "LOKA".
- Selalu sebagai SVG outline (tidak bergantung font termuat).
- Tinggi minimum 16 (tinggi huruf kapital). Di plakat atas tingginya 16, lebar 64.
- Ruang kosong di sekeliling minimal 8 (setara setengah tinggi huruf).
- Warna: zaitun-900 di latar terang, zaitun-50 di latar gelap. Tidak pernah oranye, tidak pernah warna level.
- Nama fitur ditulis "LOKA: MDPL", "LOKA: Kata Siapa", "LOKA: Pijak" memakai Plus Jakarta Sans, bukan wordmark.

### 4.6 Pemuatan font (v1.1)

- Tiga file: `pjs-400-latin.woff2`, `pjs-600-latin.woff2`, `pjs-800-latin.woff2`, disimpan di repo (self-hosted, lisensi OFL). Tidak memakai Google Fonts (satu koneksi lagi, lebih lambat di 3G).
- Total maksimal 60 KB. Perkiraan sekitar 20 KB per file setelah subset, wajib dicek di DevTools.
- Alternatif yang boleh: satu variable font subset (wght 400-800) kalau ukurannya lebih kecil dari total tiga file statis dan tetap di bawah 60 KB. Pilih yang lebih kecil setelah diukur.
- Preload satu file (400), disisipkan oleh skrip tier (19.2), hanya di Normal dan Penuh.

Cara membuat subset (sekali saja, di PC):
```
pip install fonttools brotli
pyftsubset PlusJakartaSans-Regular.ttf --unicodes="U+0000-00FF,U+2000-206F,U+20AC,U+2122,U+2212" --layout-features="kern,liga,tnum" --flavor=woff2 --output-file=pjs-400-latin.woff2
```
Ulangi untuk SemiBold (600) dan ExtraBold (800). Fitur `tnum` wajib ikut, karena angka tabular dipakai di jumlah, waktu, dan ketinggian. Rentang U+0000-00FF sudah memuat "·" dan "©".

```css
@font-face {
  font-family: "Plus Jakarta Sans";
  src: url("/font/pjs-400-latin.woff2") format("woff2");
  font-weight: 400; font-style: normal; font-display: swap;
}
/* ulangi untuk 600 dan 800 */
body { font-family: "Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
```

Konfirmasi League Spartan: di Network tab DevTools dengan filter "Font", hanya boleh ada file `pjs-*.woff2`. Kalau muncul League Spartan, berarti masih ada `@font-face` atau link lama yang harus dihapus.

---

## 5. Layout dan grid (jawaban R03)

### 5.1 Margin tepi dan breakpoint

```
| Lebar layar | Margin tepi | Kolom konten         | Catatan                                         |
|-------------|-------------|----------------------|-------------------------------------------------|
| 320         | 16          | 288                  | label "Level" di chip legenda disembunyikan     |
| 360         | 16          | 328                  | basis desain                                    |
| 390         | 16          | 358 (fluid, E5)      | komponen lebar tetap sama dengan 360            |
| 768         | 24          | 720                  | bar dan sheet maks 400, di tengah               |
| 1024        | 24          | panel 400 + peta     | tata letak PC kalau hover + pointer halus (21)  |
| 1280        | 24          | panel 400/800 + peta | detail 2 kolom mulai dari sini (21.4)           |
| 1440        | 24          | panel 400/800 + peta | sama dengan 1280, area peta lebih lebar         |
```

Breakpoint tinggi (v1.1, detail di 20):

```
| Kondisi                                         | Aturan                                                   |
|-------------------------------------------------|----------------------------------------------------------|
| (max-height: 711px)                             | L1: sheet ringkas varian Padat (232)                     |
| (max-height: 679px)                             | L2: bar fitur disembunyikan selama sheet terbuka; L4 kalau pita aktif |
| (max-height: 607px)                             | L3: legenda dan zoom disembunyikan selama sheet terbuka  |
| (max-height: 551px), potret                     | L5: sheet di-scroll                                      |
| (max-height: 479px) and (orientation: landscape)| tata letak landscape: panel kiri 320 (20.5)              |
```

Satu margin untuk semua elemen di satu lebar layar. Tidak ada elemen yang punya jarak tepi sendiri.

### 5.2 Safe area

- Atas: elemen baris pertama ada di `top: calc(env(safe-area-inset-top) + 16px)`.
- Bawah: strip sumber punya `padding-bottom: calc(env(safe-area-inset-bottom) + 8px)`. Elemen lain diukur dari atas strip, jadi otomatis ikut naik.
- Kiri/kanan: `calc(env(safe-area-inset-left) + 16px)` untuk HP landscape.
- Nilai `env()` dari sistem tidak kelipatan 8 (E6), tapi yang kita tambahkan selalu kelipatan 8.
- Meta viewport wajib `viewport-fit=cover`.

### 5.3 Posisi tetap elemen mengambang (frame 360x800, tanpa safe area)

```
| Elemen              | x   | y   | Lebar | Tinggi | Jangkar                    |
|---------------------|-----|-----|-------|--------|----------------------------|
| Plakat atas         | 16  | 16  | 144   | 48     | kiri atas                  |
| Kontrol zoom        | 296 | 16  | 48    | 96     | kanan atas                 |
| Chip legenda        | 16  | 72  | 248   | 48     | kiri atas, di bawah plakat; teks Level di x 32 = garis hamburger (U17) |
| Toast               | 16  | 72  | 328   | 48     | menutupi legenda sementara |
| Sheet gunung (ringkas) | 16 | 384 | 328 | 264    | bawah, 8 di atas bar       |
| Bar fitur           | 16  | 656 | 328   | 64     | bawah, 16 di atas strip    |
| Strip sumber        | 0   | 736 | 360   | 64     | bawah penuh                |
```

Cek tabrakan legenda vs zoom:
- 360: legenda kanan = 16 + 248 = 264, zoom kiri = 296. Celah 32. Aman.
- 320: label "Level" hilang, legenda 200, kanan = 216, zoom kiri = 320 - 16 - 48 = 256. Celah 40. Aman.
- 390: legenda kanan 264, zoom kiri 326. Aman.

Padding untuk `map.fitBounds` dan `panTo` (menggantikan padding atas 176 yang lama):
- `paddingTopLeft: [16, 136]` (16 + 48 + 8 + 48 + 16)
- `paddingBottomRight: [16, 160]` (strip 64 + 16 + bar 64 + 16)
- Saat sheet ringkas terbuka: `paddingBottomRight: [16, 432]` (160 + 8 + 264)

### 5.4 Skala jarak dan kapan dipakai

```
| Token     | Nilai | Dipakai untuk                                                         |
|-----------|-------|-----------------------------------------------------------------------|
| jarak/8   | 8     | ikon ke teks, antar tile legenda, padding dalam wadah kecil (bar, chip), jarak sheet ke bar |
| jarak/16  | 16    | margin tepi HP, padding panel, antar kelompok di dalam panel, bar ke strip |
| jarak/24  | 24    | margin tepi tablet/desktop, padding popover besar, antar seksi di sheet penuh |
| jarak/32  | 32    | antar blok di state kosong/error, padding atas layar loading           |
| jarak/40  | 40    | tinggi strip 1 baris (768+)                                           |
| jarak/48  | 48    | tinggi kontrol, target sentuh, tinggi baris menu                       |
| jarak/56  | 56    | lebar tile klaster                                                    |
| jarak/64  | 64    | tinggi bar fitur, tinggi strip 3 baris, tinggi papan status           |
```

Aturan ritme (supaya tidak "kadang padat kadang kosong"):
1. Di dalam satu komponen: 8.
2. Antar bagian di dalam satu panel: 16.
3. Antar panel atau dari panel ke tepi layar: 16 (HP) / 24 (tablet, desktop).
4. Ruang kosong lebih dari 32 hanya boleh di state kosong, error, dan loading, dan harus ada isinya di tengah (ilustrasi kontur + teks).

### 5.5 Zona jempol (HP satu tangan, 360x800)

```
y 0   +--------------------------------+
      |  ZONA SULIT (0-266)            |  plakat, zoom, legenda: jarang dipakai
y 266 +--------------------------------+
      |  ZONA SEDANG (266-533)         |  peta, isi sheet bagian atas
y 533 +--------------------------------+
      |  ZONA MUDAH (533-800)          |  bar fitur, tombol sheet, tutup sheet
y 800 +--------------------------------+
```

- Tombol "Lihat detail" di sheet ringkas ada di y 584-632. Zona mudah.
- Tombol tutup sheet di y 400-448 (zona sedang). Sebagai cadangan satu tangan: ketuk area peta di luar sheet juga menutup sheet, dan swipe ke bawah pada sheet menutupnya.

### 5.6 Radius bersarang

Rumus: radius dalam = radius luar - padding (minimum 0).

**Pembaruan U10 (menang atas tabel lama di bawah).** Satu keluarga wadah melayang memakai token `--radius-wadah` = 16: kartu PC, layar cari HP, kartu search, legenda terbuka, menu utilitas, jendela lisensi, sheet Segera, popup titik lokasi, bottom sheet, sheet gunung, dan kartu KRB. Alasannya: sudut 24 di kartu search jauh lebih bulat daripada plakat dan chip (16) di belakangnya. Bar fitur tetap kapsul (32, segmen 24). Radius isi tetap dari rumus:

```
| Wadah (radius 16)             | Padding | Isi langsung                         | Radius isi |
|-------------------------------|---------|--------------------------------------|------------|
| Kartu PC                      | 8       | Kolom cari (40), tombol ciutkan (40) | 16 - 8 = 8 |
| Kartu PC, isi (padding 8 + 8) | 16      | Baris gunung, papan status, tombol   | 16 - 16 = 0 |
| Layar cari HP (U18: padding 16)| 16      | Kolom cari 48, tombol tutup          | 0 (sengaja 8, lihat U18) |
| Sheet gunung, sheet, Segera   | 16      | Papan status, tombol, tutup, ikon    | 0          |
| Menu utilitas                 | 8       | Item menu 48                         | 8          |
| Popup titik lokasi            | 8       | Tombol                               | 8          |
| Legenda terbuka               | 8       | Baris level, tile, tombol tutup      | 8          |
| Kartu KRB                     | 16      | Gambar legenda (tanpa sudut)         | 0          |
```

Kartu search PC (U10): kolom cari, tombol hapus, dan tombol ciutkan 40 (token `--tinggi-cari-pc`), ikon 24, padding kiri 8, kartu ciut 56 (8 + 40 + 8). Layar cari HP tetap 48. Plakat (U10): hamburger path 5..19 (tinta 16), pembatas 3 dengan garis 1px di tengah; tinta 16 | hamburger 16 | 17 | garis | 17 | LOKA | 16.

```
| Komponen luar         | R luar | Padding | Komponen dalam           | R dalam (hitung)   |
|-----------------------|--------|---------|--------------------------|--------------------|
| Bar fitur (64)        | 32     | 8       | Segmen aktif (48)        | 32 - 8 = 24 (= pil 48) |
| Plakat atas           | 16     | 0       | Area tekan hamburger     | 16 - 0 = 16 (sisi kiri), 0 di sisi kanan |
| Kontrol zoom (48x96)  | 16     | 0       | Tombol + dan -           | 16 - 0 = 16 di sudut luar, 0 di sudut tengah |
| Chip legenda          | 16     | 8       | Tile level 40x32         | 16 - 8 = 8         |
| Legenda terbuka       | 24     | 8       | Baris level (48)         | 24 - 8 = 16        |
| Baris level           | 16     | 8       | Tile level 32x32         | 16 - 8 = 8         |
| Popover menu          | 24     | 8       | Item menu (48)           | 24 - 8 = 16        |
| Sheet gunung          | 32     | 16      | Papan status, tombol     | 32 - 16 = 16       |
| Papan status (64)     | 16     | 8       | Tile angka level 48x48   | 16 - 8 = 8         |
| Sheet penuh, blok data| 16     | 16      | Baris data               | 16 - 16 = 0        |
| Panel desktop         | 32     | 16      | Papan status, tombol     | 32 - 16 = 16       |
| Toast                 | 16     | 8       | Tombol aksi toast (ghost)| 16 - 8 = 8         |
| Pita data lama (48)   | 16     | 0 kanan | Tombol "Muat ulang" 48   | 16 - 0 = 16 di sudut kanan |
| Klaster 56x32         | 8      | 0       | Tile level 32x32 kiri    | 8 - 0 = 8 di sisi kiri, 0 di sisi kanan |
| State error (kartu)   | 32     | 24      | Tombol "Coba lagi"       | 32 - 24 = 8        |
```

Catatan state error: tombol di dalamnya memakai radius 8 (hasil hitung), bukan 16 seperti tombol biasa. Ini disengaja karena aturan radius bersarang lebih tinggi dari aturan tombol.

**Pembaruan U11.**
- Kepala jendela dan sheet berjudul (aturan bersama `.sheet-kepala`): ditarik 8 ke atas dan kanan ke dalam padding 16. Kotak judul 16 dari tepi atas dan kiri; tombol tutup 48 duduk 8 dari tepi atas dan kanan (radius 8 = 16 - 8). Sebelumnya judul 24 dari atas.
- Tombol tutup: satu ikon X SVG 24 (path `M6 6l12 12M18 6L6 18`, stroke 2, ujung bulat) di semua tempat. Huruf "×" diganti karena duduk 6 px terlalu rendah. Pusat tinta terhadap pusat kotak: 0 px di semua tombol tutup.
- Token `--warna-bahaya` #9E2A1F (merah bata, bukan Level IV #BB0916) dan `--warna-teks-di-bahaya`. Kontras 7,3:1 di zaitun-50, 6,2:1 di zaitun-100. Dipakai hanya untuk item "Hapus data saya" dan tombol "Hapus" di dialog.
- Dialog hapus data: `role="alertdialog"`, wadah 16, padding 16, tombol Batal (sekunder, fokus awal) dan Hapus (bahaya), sudut tombol 0. Esc dan klik di luar membatalkan, fokus kembali ke item menu. Toast sesudah hapus: "Data di perangkat ini sudah dihapus".
- Pita data: tombol "Muat ulang" lebar mengikuti isi (nowrap, min 48 x 48); teks di kirinya yang membungkus.

**Isi menu (U11, kelompok B).** Urutan: Cara pakai, Pengaturan, Tentang LOKA, Sumber data dan lisensi, pemisah, Hapus data saya (bahaya). Semua jendela memakai wadah `#sheet-lisensi` dan kepala bersama: di PC menempel di samping menu (menu tetap terbuka, Esc menutup jendela, item aktif ditandai), di HP naik sebagai bottom sheet.
- Cara pakai: lima langkah (peta dan klaster, level, cari, detail dan jarak, layer KRB) dan dua kalimat tetap.
- Pengaturan: satu kelompok radio "Kinerja peta" (Otomatis, Hemat, Normal, Penuh), tinggi baris minimal 48, satu kalimat penjelasan per pilihan, tombol Selesai. Disimpan di kunci `loka-tampilan` (dibaca tier.js), halaman dimuat ulang karena peta membaca tier sekali saat mulai. Hapus data saya menghapus kunci ini.
- Tentang LOKA: nama, tim Velography, MAGMA API Hackathon 2026, versi (dari package.json lewat /api/versi, tampil setelah diterima), sumber data, penafian, tombol ke jendela lisensi.

### 5.7 Daftar pengecualian kelipatan 8

```
| ID | Pengecualian                                   | Nilai           | Alasan                                          |
|----|------------------------------------------------|-----------------|-------------------------------------------------|
| E1 | Garis dan border                               | 1px             | pembatas, garis kontrol; aturan pemilik proyek  |
| E2 | Stroke marker, outline fokus, offset fokus     | 2px             | garis; 2px minimum supaya terlihat di matahari  |
| E3 | Bagian dalam ikon dan path wordmark/marker     | koordinat pecahan | geometri ikon, bukan jarak layout             |
| E4 | Ukuran font dan letter-spacing                 | 12, 14, 18, 20, 28 dan em | tipografi, bukan jarak. Line-height tetap kelipatan 8 |
| E5 | Lebar fluid yang mengisi sisa layar            | mis. 358 di 390 | lebar viewport sendiri bukan kelipatan 8        |
| E6 | Nilai env(safe-area-inset-*)                   | dari sistem     | tidak bisa dikontrol, kita tambah kelipatan 8   |
| E7 | Offset dan blur bayangan                       | 0 1px 4px (Hemat), 0 2px 8px, 0 8px 24px | bayangan, bukan jarak             |
| E8 | Skala tekan                                    | scale(0.96)     | transformasi gerak, bukan jarak                 |
| E9 | Batas media query dan radius pil               | 711, 679, 607, 551, 479px; 999px | batas layar dan penanda "pil", bukan jarak (v1.1) |
```

Tidak ada pengecualian lain. Kalau ketemu nilai 4, 12, 20, atau 176 di CSS, itu bug.

---

## 6. Elevasi dan layer (z-order)

Kontainer peta diberi `isolation: isolate` dan `z-index: 0`, sehingga z-index internal Leaflet (200 sampai 1000) tidak bocor dan tidak bertabrakan dengan UI kita.

```
| Lapis | Nama             | z-index | Bayangan  | Isi                                              |
|-------|------------------|---------|-----------|--------------------------------------------------|
| 0     | peta             | 0       | -         | kontainer Leaflet (tile 200, marker 600 di dalamnya) |
| 1     | kontrol          | 100     | bayang-1  | plakat atas, zoom, chip legenda                  |
| 2     | bar              | 200     | bayang-2  | bar fitur                                        |
| 3     | sheet            | 300     | bayang-2  | sheet gunung, sheet Segera, sheet Tampilan, pita, panel daftar PC |
| 4     | scrim            | 400     | -         | zaitun-900 opacity 24%, hanya saat menu atau legenda terbuka di HP |
| 5     | strip            | 500     | -         | strip sumber: SELALU di atas scrim, tidak pernah redup |
| 6     | popover          | 600     | bayang-2  | menu hamburger, legenda terbuka                  |
| 7     | toast            | 700     | bayang-2  | toast                                            |
| 8     | dialog           | 800     | bayang-2  | konfirmasi "Hapus data saya"                     |
```

Bayangan (tetap 2 tingkat):
- `bayang/1`: `0 2px 8px rgb(29 33 20 / 0.12)` untuk kontrol yang menempel di peta.
- `bayang/2`: `0 8px 24px rgb(29 33 20 / 0.20)` untuk yang mengambang tinggi (bar, sheet, popover, toast).
- Info (papan status, badge, strip) tidak pernah berbayangan.
- Per tier (19.3): Hemat memakai border 1px garis/kuat + `0 1px 4px` 16%, Normal memakai bayang/1 untuk semua yang mengambang, hanya Penuh yang memakai bayang/2.

Strip ada di atas scrim tapi di bawah popover. Popover tidak pernah menutupi strip karena tinggi maksimal popover dihitung sampai 16 di atas strip.

---

## 7. Peta (jawaban R01 dan R05)

### 7.1 Resep basemap

Tetap tile OSM standar (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`). Tidak ada penyedia baru, tidak ada API key.

```css
.leaflet-container {
  background: var(--warna-permukaan-latar); /* #E9EDC9 sebelum tile muncul */
}
.leaflet-tile-pane {
  filter: grayscale(0.85) sepia(0.35) hue-rotate(15deg) contrast(0.92) brightness(1.02);
}
```

Kenapa di `.leaflet-tile-pane` dan bukan di tiap `img`: satu filter untuk satu lapisan lebih ringan di HP daripada ratusan filter per tile, dan marker (di marker pane) tidak ikut terfilter.

Kenapa tidak pakai overlay `mix-blend-mode: multiply`: overlay harus ada di dalam map pane supaya ada di antara tile dan marker, tapi pane Leaflet ikut bergeser saat peta digeser, sehingga overlay ukuran layar akan ikut tergeser dan meninggalkan celah. Filter tidak punya masalah itu.

Hasil simulasi warna (hitung matriks filter CSS):

```
| Elemen OSM      | Asli     | Setelah filter | oklch hasil         |
|-----------------|----------|----------------|---------------------|
| Daratan         | #F2EFE9  | #F5FAE6        | 0.98 0.027 118      |
| Air             | #AAD3DF  | #D9D9C6        | 0.88 0.026 107      |
| Hutan           | #ADD19E  | #D2D4BB        | 0.86 0.034 111      |
| Jalan tol       | #E892A2  | #BBB19F        | 0.76 0.028 82       |
| Label kota      | #333333  | #3F3E39        | 0.36 0.009 98       |
| Label air       | #4D80B3  | #84857E        | 0.61 0.010 113      |
```

Kontras setelah filter vs asli:
- Label kota terhadap daratan: 10,05:1 (asli 11,01:1).
- Label air terhadap air: 2,61:1 (asli 2,59:1, jadi tidak lebih buruk).
- Air terhadap daratan: 1,34:1 (asli 1,40:1). Air tetap bisa dibedakan dari darat, tapi tipis. Ini yang paling perlu dicek mata.

Cara menyetel (urut dari yang paling berpengaruh):

```
| Fungsi       | Awal  | Rentang aman | Efek kalau dinaikkan                          | Batas yang tidak boleh dilewati                |
|--------------|-------|--------------|-----------------------------------------------|------------------------------------------------|
| grayscale    | 0.85  | 0.70 - 1.00  | warna OSM makin hilang                         | di atas 0.95 air dan darat hampir sama         |
| sepia        | 0.35  | 0.20 - 0.50  | makin hangat/coklat                            | di atas 0.50 jadi terlalu coklat, keluar dari zaitun |
| hue-rotate   | 15deg | 5 - 30deg    | geser dari coklat ke hijau zaitun              | di atas 30deg daratan jadi hijau muda          |
| contrast     | 0.92  | 0.85 - 1.00  | turun = peta makin kalem                       | di bawah 0.85 label kota < 7:1                 |
| brightness   | 1.02  | 0.98 - 1.06  | naik = peta makin terang                       | di atas 1.06 jalan kecil putih hilang          |
```

Batas aman yang dicek (dengan DevTools, ambil warna pakai eyedropper):
1. Label kota vs daratan minimal 7:1.
2. Label air vs air tidak lebih rendah dari aslinya (2,5:1).
3. Garis tepi jalan (casing abu) masih terlihat di zoom 14.

Per tier: resep filter ini untuk Normal dan Penuh. Hemat tidak memakai filter, hanya `opacity: 0.85` pada tile pane (19.4).

### 7.2 Kerapatan label

Label di tile OSM standar sudah tercetak di gambar, jadi tidak bisa dihapus satu-satu. Yang kita kontrol:
- Zoom awal 5 (seluruh Indonesia), di mana OSM hanya menampilkan label negara, provinsi, dan kota besar.
- `contrast(0.92)` membuat label sedikit mundur dibanding marker yang stroke-nya pekat.
- Zoom (U6): `minZoom: 3`, `maxZoom: 19` (batas tile OSM). Sebelumnya 4 sampai 16 dan terasa kurang leluasa. 3 memperlihatkan seluruh kepulauan plus sekitarnya di HP (lebar 360 mencakup sekitar 63 derajat bujur). `zoomSnap` dan `zoomDelta` tetap bawaan Leaflet (1). Zoom awal tidak berubah: `minZoom` 4 dipakai selama `fitBounds` awal dan penyesuaian ke gunung, lalu diturunkan ke 3.
- `maxBounds` (U6): `[[-25, 80], [20, 155]]`, yaitu batas lama `[[-15, 90], [10, 145]]` ditambah 10 derajat di tiap sisi, tetap berpusat di Indonesia. `maxBoundsViscosity: 0.5` (sebelumnya 0.8) supaya tepi terasa empuk, tidak mengunci keras. Semua gunung harus di dalam batas ini (dites).
- Efek samping: di PC pusat awal ikut posisi hasil `fitBounds` ke gunung. Batas lama lebih sempit daripada layar PC, jadi pusat terjepit ke tengah batas.

### 7.2a Layer KRB di atas basemap (U6)

- U10, tombol KRB: tulisan "KRB" diganti ikon layer (gambar sendiri, SVG inline 24, stroke 2, ujung bulat, tiga lapis berbentuk belah ketupat). aria-label tetap "Layer KRB gunung api", tooltip hover "Layer KRB". Menyala: latar zaitun-100, garis kuat, dan lapis atas terisi 20 persen (tidak hanya warna). Bukan ikon bergaya logo instansi.
- U10, Detail PC di jendela pendek (tinggi 719 ke bawah): semua isi di bawah kolom cari menjadi satu area gulir (`.panel-detail`), baris atas (Daftar, Bagikan) menempel di atas, subjudul disembunyikan (nilainya ada di DATA), dan DATA ikut menggulir tanpa gulir bersarang. Di 1044x542 DATA terlihat 229 px setelah digulir (77 px sebelum digulir), di 1280x650 185 px sebelum dan 337 px sesudah digulir. Kolom cari tetap tampil.
- U10, gulir halaman: `.aplikasi` memakai `overflow: clip`, dan area sentuh tautan OSM tidak meluber ke bawah strip, jadi `scrollHeight` dokumen selalu sama dengan `innerHeight`.
- U13, tombol sekunder di jendela pendek: `.tombol-sekunder` kini ber-`min-height` 48 (tingginya sebelumnya ditekan flex-shrink jadi 26 di Pengaturan dan Tentang saat jendela pendek: 1044x542, 1366x650, 320x640, landscape). Yang meluap menggulir di dalam jendela. Baris radio Pengaturan sudah label seluruhnya (tinggi 65 sampai 89), diuji dengan klik nyata di tepi kanan baris: sah, tidak diubah.
- U13, area ketuk OSM di landscape HP sempit (lebar < 768, tinggi < 480): baris OSM 16 dengan `::before` -16/-8 hanya 40. Sekarang `top: -24px`, jadi 48, hanya meluber ke atas (tidak ke bawah, supaya `scrollHeight` tetap sama dengan `innerHeight`). Portrait HP dan PC tidak berubah (sudah 48).
- U13, pesan data lama (`#info-pesan`) di landscape: tidak menimpa apa pun. Panel gunung menggulir di dalam (overflow-y auto, sudah rancangan U7); setelah digulir semua tombol (Lihat detail, Muat ulang data, Bagikan) terjangkau dan tidak beririsan dengan pesan atau strip. Temuan audit tadinya berasal dari kotak tombol yang sedang tergulir keluar panel. Tidak diubah, pesan tetap tampil penuh.
- U13, urutan z jendela menu dan pita data: jendela di atas pita (PC z-popover 1250, HP z-sheet 1200, pita z-bar 1150). Hit-test di irisan 9 dari 9 titik mengenai jendela. Sah, tidak diubah.

- Layer KRB (WMS publik MAGMA) punya pane sendiri `krb` (z-index 250): di atas tile pane (200), di bawah marker. Sebelumnya layer ini ada di tile pane yang sama dengan basemap sehingga ikut terkena filter 7.1 (grayscale, sepia, hue-rotate) dan warnanya cokelat keabu-abuan, tidak cocok dengan legenda resmi.
- Opasitas layer 1 (sebelumnya 0.6). Tidak ada filter, hue, tint, atau opasitas CSS pada pane KRB. Warna layer = warna legenda resmi PVMBG. Dites.
- Supaya menonjol, yang diredupkan hanya basemap: saat KRB menyala `krb.js` memasang kelas `krb-aktif` di wadah peta, dan tile pane mendapat `saturate(0.6) brightness(0.3)` setelah resep 7.1 (U16: sapuan 0,3 sampai 1,1 memberi rasio terendah terbaik di 0,3; sebelumnya 1,08 lalu 0,4) (token `--basemap-krb-saturasi`, `--basemap-krb-cerah`). Hemat: tanpa filter, opacity tile pane 0.7 (`--basemap-krb-opacity-hemat`).
- Kartu legenda KRB (di bawah tombol KRB): lebar 272, padding 16, jarak isi 8, sudut 16. Isi: judul "Kawasan Rawan Bencana gunung api" (label 14/16), pengantar "Arti kode dan warna mengikuti legenda resmi layer. LOKA tidak menafsirkannya ulang.", atribusi MAGMA Indonesia, PVMBG dan "Bukan kanal peringatan resmi PVMBG" (satu kali), lalu gambar legenda layer apa adanya (tidak diperbesar, tidak lebih lebar dari kartu). Arti tiap kode tidak ditulis karena arti resminya belum kita miliki. Teks kartu memakai `.t-catatan-tetap` (12/16 di semua lebar).

### 7.3 Dekorasi kontur

- Tidak ada hillshade atau kontur palsu di atas peta. Alasan: kontur yang tidak berasal dari data elevasi asli akan menyesatkan pendaki. Tile OSM standar tidak punya data elevasi, dan menambah sumber tile lain dilarang.
- Kontur dipakai hanya di UI sebagai motif: header sheet penuh, layar loading, state kosong/error. Motifnya SVG garis (stroke 1px zaitun-300, 4 sampai 6 garis lengkung konsentris tidak beraturan) yang digambar sendiri.
- Kontur motif tidak pernah diberi warna level atau oranye, kecuali satu garis aksen di layar loading (dekorasi, boleh oranye).

### 7.4 Marker

Bentuk: puncak gunung dengan kawah, siluet yang sama dengan huruf A di wordmark (bagian 13).

```
Marker normal: visual 32x24, kotak sentuh 48x48

        ___  __  ___        <- puncak datar dengan takik kawah
       /   \/  \/   \
      /              \
     /      I         \     <- angka romawi, teks/angka 12/16 w800, warna teks level
    /__________________\
     ^ titik jangkar = tengah alas = lokasi gunung
```

Path SVG marker (viewBox `0 0 32 24`):

```svg
<path d="M1 23 L12 1 H14 L16 4 L18 1 H20 L31 23 Z"
      fill="var(--warna-level-1-latar)"
      stroke="#1D2114" stroke-width="2" stroke-linejoin="round"/>
<text x="16" y="20" text-anchor="middle"
      font-family="Plus Jakarta Sans" font-weight="800" font-size="12"
      fill="#FFFFFF">I</text>
```

(Koordinat 1 dan 23 supaya stroke 2px tidak terpotong viewBox. Ini bagian dalam ikon, E3.)

Ukuran per keadaan:

```
| Keadaan         | Visual | Kotak sentuh | iconAnchor | Isi                                        |
|-----------------|--------|--------------|------------|--------------------------------------------|
| Normal          | 32x24  | 48x48        | [24, 36]   | fill level + angka romawi                  |
| Terpilih        | 40x32  | 48x48        | [24, 40]   | lebih besar + cincin bawah (elips 40x8, zaitun-900 24%) + label nama |
| Fokus keyboard  | 32x24  | 48x48        | [24, 36]   | outline 2px zaitun-900, offset 2px di kotak sentuh |
| Klaster         | 56x32  | 64x48        | [32, 24]   | lihat 7.5                                  |
```

Dibuat dengan `L.divIcon` (sudah bawaan Leaflet, bukan plugin). Kelas: `.marker-gunung`, `.marker-gunung--terpilih`, `.marker-gunung--level-1` sampai `--level-4`.

Urutan tumpuk: `zIndexOffset` = level x 100, jadi Level III/IV selalu di atas Level I kalau bertumpuk. Marker terpilih `zIndexOffset: 1000`.

Urutan tambah ke peta (dan urutan Tab): level tertinggi dulu, lalu nama A-Z.

### 7.5 Klaster tanpa plugin (grid sederhana)

Total gunung di data contoh 69. Klaster grid cukup dan bisa ditulis sekitar 40 baris JS.

Aturan:
1. Setiap `zoomend` dan `moveend`, proyeksikan semua gunung ke piksel layar dengan `map.latLngToLayerPoint`.
2. Kelompokkan per sel grid 48x48 (`Math.floor(x/48)`, `Math.floor(y/48)`).
3. Sel berisi 1 gunung: tampilkan marker biasa.
4. Sel berisi 2+ gunung: tampilkan satu klaster di titik rata-rata anggotanya.
5. Di zoom 10 ke atas: matikan klaster (gunung sudah jauh satu sama lain). Tier Hemat: sel 64 dan klaster aktif sampai zoom 11 supaya jumlah elemen DOM lebih sedikit (19.3).
6. Ketuk klaster: `map.fitBounds(bounds anggota, padding sesuai 5.3)`. Kalau anggota masih di titik yang sama setelah zoom 10, buka daftar kecil di sheet (kasus langka).

Tampilan klaster (visual 56x32, kotak sentuh 64x48):

```
+--------+------------+
|  II    |     12     |   <- kiri: tile 32x32 warna level TERTINGGI di klaster + angka romawi
+--------+------------+      kanan: 24x32 zaitun-50, jumlah anggota, teks/angka 12/16
 radius 8, stroke 2px zaitun-900, bayang-1
```

Label ARIA klaster: "12 gunung, level tertinggi Level II (Waspada). Ketuk untuk memperbesar."

Kenapa level tertinggi yang ditampilkan: pendaki perlu tahu apakah ada yang naik level di area itu tanpa harus zoom. Ini bukan tafsiran, hanya ringkasan data.

### 7.6 Keadaan terpilih

- Marker membesar (normal ke terpilih), label nama kecil muncul di atasnya (8.15), sheet naik.
- Peta bergeser supaya gunung ada di tengah area peta yang terlihat (antara bawah legenda y 120 dan atas sheet y 384, jadi tengahnya y 252), bukan tengah layar.
- Marker lain tidak diredupkan (semua status tetap terbaca).

### 7.7 Atribusi

- `attributionControl: false` di Leaflet.
- Teks "© OpenStreetMap contributors (ODbL)" ditulis di strip sumber baris 3, berupa link ke `https://www.openstreetmap.org/copyright`.
- Ukuran 12/16 w400 zaitun-600 di zaitun-50 (6,34:1). Terbaca, bukan tulisan kecil abu.
- Halaman "Sumber data dan lisensi" (menu) menyebut Leaflet, OSM, MAGMA Indonesia, PVMBG, League Spartan dan Plus Jakarta Sans (OFL).

---

## 8. Komponen

Format tiap komponen: anatomi, dimensi, token, state, perilaku, aksesibilitas. Semua dimensi di frame 360 kecuali disebut lain.

### 8.1 Plakat atas (hamburger + LOKA)

Anatomi:
```
+--------+--+----------+--------+
| [ikon] |  |  LOKA    |        |
|   ≡    |1px wordmark | pad 16 |
+--------+--+----------+--------+
  48       8    64        16      = 144 x 48 (lebar token --lebar-plakat 144: hamburger 48 + pembatas 4 + LOKA, tinta simetris)
```
- Kiri: area tekan hamburger 48x48, ikon menu 24 (3 garis, stroke 2, ujung bulat) zaitun-900.
- Pembatas: garis vertikal 1px zaitun-200 setinggi 24, di tengah celah 8 (E1).
- Wordmark SVG tinggi 16, lebar 64, zaitun-900.
- Wordmark bukan tombol. Ketuk wordmark tidak melakukan apa-apa (menghindari salah ketuk).

Token: `warna/permukaan/dasar`, `warna/garis/halus` (border 1px), `radius/16`, `bayang/1`, `warna/teks/utama`.

State hamburger: default; pressed = latar zaitun-100 pada area 48x48 (radius 16 kiri, 0 kanan), ikon scale 0.96; fokus = outline 2px zaitun-900 offset 2px mengelilingi seluruh plakat; terbuka = ikon berubah jadi X 24, latar area zaitun-100.

Aksesibilitas: `<button aria-label="Buka menu" aria-expanded="false" aria-controls="menu-utilitas">`. Wordmark `<img alt="LOKA">` atau `<svg role="img" aria-label="LOKA">`.

Hemat: bayangan diganti border 1px garis/kuat + `0 1px 4px` (19.3). Aturan ini sama untuk zoom, legenda, sheet, menu, dan panel, jadi tidak diulang di tiap komponen.

### 8.2 Popover menu (hamburger)

Anatomi (lebar 280, muncul di x 16, y 72):
```
+----------------------------------+  radius 24, padding 8
| [ikon] Cari gunung               |  P2 (21.6): hilang kalau P2 dipotong
| [ikon] Panduan penggunaan        |  item 48, radius 16, padding x 16, gap ikon-teks 16
| [ikon] Tampilan        Otomatis  |  nilai sekarang di kanan, teks/catatan zaitun-600 (19.9)
| [ikon] Lokasi dan notifikasi     |
| [ikon] Sumber data dan lisensi   |
|  ------------------------------  |  pemisah: elemen tinggi 16, garis 1px zaitun-200 di tengah
| [ikon] Hapus data saya           |
+----------------------------------+
 tinggi: 8 + 5 x 48 + 16 + 48 + 8 = 320 (272 tanpa "Cari gunung")
```
- Di layar pendek, tinggi dibatasi sampai 16 di atas strip dan isi di-scroll.
- "Hapus data saya" ditaruh paling bawah setelah pemisah karena tindakan permanen. Warna teks tetap zaitun-900 (bukan merah, merah adalah Level IV). Ikon tempat sampah.
- Ikon 24 zaitun-700.

Token: `warna/permukaan/dasar`, `warna/garis/halus`, `radius/24`, `radius/16`, `bayang/2`, `teks/isi`.

State item: default transparan; pressed latar zaitun-100; fokus outline 2px zaitun-900 offset -2px (di dalam item supaya tidak terpotong popover).

Perilaku: buka 200ms (gerak 10.2). Di HP ada scrim zaitun-900 24% di bawahnya (strip tetap terang di atas scrim). Tutup dengan ketuk scrim, Esc, tombol X di plakat, atau memilih item. "Hapus data saya" membuka dialog konfirmasi (8.20).

Aksesibilitas: `<nav id="menu-utilitas" aria-label="Menu utilitas">` berisi `<ul>` link/tombol biasa (bukan role menu, karena isinya navigasi). Fokus pindah ke item pertama saat dibuka, kembali ke tombol hamburger saat ditutup. Trap fokus selama terbuka.

### 8.2a Menu dan jendela "Sumber data dan lisensi" di PC (U5)

Hanya di blok media PC (`min-width: 1024px`, `hover: hover`, `pointer: fine`). HP dan tablet tetap: menu menutup, sheet naik dari bawah dengan scrim.

- Memilih "Sumber data dan lisensi": menu TETAP terbuka, jendela (`.sheet-lisensi`) muncul sebagai popover di kanan menu. Sisi atas sejajar menu (y 80), tepi kiri jendela = tepi kanan menu + 16 (x 320, lebar 400). Radius 24, padding 16, radius dalam 8. Lapis `z-popover`, jadi boleh menimpa kartu panel kiri dan bar fitur. Tinggi maksimal sampai 16 di atas strip (`100%` area peta, strip ada di luarnya), isinya digulir, kepala dan tombol X tetap.
- Item aktif: `aria-current="true"`, latar zaitun-100, teks tebal (kelas `t-isi-tebal`), blok 4 x 16 zaitun-700 di tepi kiri item (latar berlapis, bukan `::before` karena `.dapat-ditekan` sudah memakainya). Kontras blok 7+ : 1 terhadap zaitun-100 dan zaitun-50 (diaudit di `scripts/audit-kontras.js`, ambang 3:1). Hanya item yang membuka jendela yang bisa aktif; "Hapus data saya" tidak pernah.
- Tutup: Esc atau X menutup jendela saja, menu tetap, penanda hilang, fokus kembali ke item menu. Esc kedua menutup menu dan fokus ke hamburger. Hamburger, ketuk di luar (scrim menu), atau memilih item lain menutup keduanya dan fokus ke hamburger.
- Jendela tidak modal di PC (`aria-modal="false"`), Tab berputar di hamburger, item menu, dan jendela.
- Scrim: scrim menu transparan di PC dan tetap menangkap ketuk di luar. Scrim sheet tidak dipakai untuk jendela ini.
- Animasi: popover muncul 200ms dari kiri atas (sama dengan menu). Hemat: memudar 120ms. Kurangi gerakan: tanpa animasi, perilaku sama.

### 8.3 Kontrol zoom

Anatomi: kotak 48x96 radius 16, dua tombol 48x48 tanpa padding, garis pemisah horizontal 1px zaitun-200 (lebar 24, di tengah).
Ikon: plus dan minus 24, stroke 2, zaitun-900.

Token: `warna/permukaan/dasar`, `warna/garis/halus`, `radius/16`, `bayang/1`.

State tiap tombol: default; pressed latar zaitun-100 (radius 16 di sudut luar, 0 di sudut tengah); fokus outline 2px; nonaktif (di minZoom/maxZoom) ikon zaitun-500 (4,21:1, masih terlihat), `aria-disabled="true"`.

Perilaku: satu ketukan = satu level zoom, animasi zoom bawaan Leaflet (dimatikan saat reduced-motion, 10.4). Kontrol zoom bawaan Leaflet dimatikan (`zoomControl: false`), ini tombol kita sendiri yang memanggil `map.zoomIn()` / `map.zoomOut()`.

Aksesibilitas: `aria-label="Perbesar peta"` dan `aria-label="Perkecil peta"`.

### 8.4 Chip legenda (tertutup)

Anatomi (272x48):
```
+-------+---+------+---+------+---+-------+---+------+---+----+---+
| pad 8 |Level 40| 8 | I/42 | 8 | II/24| 8 |III/3 | 8 | IV/0 | 8 | v  | 8 |  (a/b: romawi atas, jumlah bawah)
+-------+-------+---+------+---+------+---+-------+---+------+---+----+---+
 8 + 40 + 8 + (4 x 40 + 3 x 8) + 8 + 16 + 8 = 272
```
- Label "Level": teks/kapital 12/16, zaitun-600. Disembunyikan di lebar < 360 (chip jadi 224).
- Tile level: 40x32, radius 8, latar warna level, romawi (w800) di atas, garis tipis 1px inset 8 di tengah, jumlah (w600) di bawah, keduanya 12/16 tabular dan satu baris 16 (total 32), warna teks dari token teks-di-level. Padding 0, isi di tengah, ukuran sama untuk semua level.
- Chevron bawah 16, zaitun-700.

Token: `warna/permukaan/dasar`, `warna/garis/halus`, `radius/16`, `radius/8`, `warna/level/*`, `bayang/1`.

State: default; pressed latar zaitun-100; fokus outline 2px; terbuka (lihat 8.5).

Aksesibilitas: `<button aria-expanded="false" aria-controls="legenda-panel" aria-label="Legenda level. Level I Normal 42 gunung, Level II Waspada 24 gunung, Level III Siaga 3 gunung, Level IV Awas 0 gunung. Ketuk untuk detail.">`. Isi visual `aria-hidden="true"`.

Level IV dengan jumlah 0 tetap tampil dengan warna penuh. Tidak diredupkan, supaya skala level selalu utuh.

### 8.5 Legenda terbuka

U6: label "Level II (Waspada)" sempat terpecah dua baris di PC karena jumlah (catatan) naik jadi 14/24 di 768+ sementara lebar popover tetap 272. Perbaikan: jumlah memakai `.t-catatan-tetap` (12/16 di semua lebar), jarak tile ke nama 8 (sebelumnya 16), nama dan jumlah `nowrap`. Diukur di Edge: "Level II (Waspada)" 123 px, ruang nama 131 px (138 untuk level lain), cukup juga untuk jumlah tiga digit. Teks label tetap persis dari MAGMA.

Anatomi (popover 272 x 256, di x 16, y 72, menggantikan chip):
```
+------------------------------------+  radius 16, padding 8
| LEVEL AKTIVITAS             [ ^ ]  |  baris judul 48: teks/kapital + tombol tutup 48
| [ I ]  Level I (Normal)   42 gunung|  baris 48, radius 16, padding 8
| [ II]  Level II (Waspada) 24 gunung|  tile 32x32 radius 8
| [III]  Level III (Siaga)   3 gunung|  nama: teks/label 14/16 w600 zaitun-900
| [ IV]  Level IV (Awas)     0 gunung|  jumlah: teks/catatan-tetap 12/16 tabular zaitun-600, rata kanan (tidak naik di 768+, U6)
+------------------------------------+
 8 + 48 + 4 x 48 + 8 = 256
```
- Baris level tidak bisa diketuk (info). Tidak ada latar pressed, tidak ada chevron.
- Gap tile ke nama: 16.

Perilaku (U3, morph): legenda terbuka BUKAN jendela terpisah. Wadah `.legenda` yang sama mengembang dari chip (272 x 48) ke 272 x 256, jangkar kiri atas, sudut 16, padding 8. Hanya ukuran yang dianimasikan (`height`, dan `width` di bawah 360 yang chipnya 224), token `--gerak-panel` dan `--kurva-standar` yang sama dengan kartu PC. Isi tidak di-fade: isi chip dan isi panel berganti lewat `visibility` seketika di awal transisi, dan atribut `inert` menutup fokus isi yang tersembunyi. Hemat dan kurangi gerakan: 0ms (token), perilaku sama. Bayangan tetap bayang-1 (tidak berganti saat terbuka).

| Aksi | Hasil |
| --- | --- |
| Ketuk chip | membuka, fokus ke tombol ^ |
| Ketuk di luar (peta, kartu, tombol lain, strip) | menutup; fokus ke chip kecuali pindah ke kontrol lain |
| Ketuk di dalam legenda | tetap terbuka |
| Esc atau tombol ^ | menutup, fokus ke chip |
| Pointer bergeser lebih dari 8 px (geser peta) | tetap terbuka |

Scrim legenda dihapus (HP dan PC): peta tetap bisa digeser saat legenda terbuka.

Aksesibilitas: `role="dialog" aria-labelledby` ke judul, daftar memakai `<dl>` atau `<ul>` biasa.

### 8.6 Bar fitur (toggle segmen)

Posisi di PC: pill tepat di tengah area peta yang kelihatan. Dasarnya di tengah layar penuh, lalu digeser translateX setengah dari variabel --lebar-panel-terpakai (440 saat kartu panel terbuka, 0 saat ciut), jadi ikut transisi kartu. HP dan tablet: tepat di tengah layar.

Anatomi (328x64 di 360; fluid di 390; maks 400 di 768+):
```
+--------------------------------------------------------------+  radius pil (32), padding 8
| (   MDPL   )  |  Kata Siapa   |     Pijak                   |  segmen: tinggi 48, lebar sama rata (flex 1)
|   aktif      |   Segera      |     Segera                   |
+--------------------------------------------------------------+
```
- Isi segmen: label teks/label 14/16 w600 + (khusus "Segera") sublabel "Segera" teks/catatan 12/16 w400 di bawahnya. Tumpukan 16 + 16 = 32 di tengah tinggi 48.
- Tidak ada ikon di segmen. Alasan: label 3 fitur sudah pendek dan ikon menambah kesan template.

```
| State         | Latar segmen         | Teks                     | Lainnya                            |
|---------------|----------------------|--------------------------|------------------------------------|
| Aktif         | zaitun-50, pil 24    | zaitun-900 (16,02:1)     | bayang tidak ada                    |
| Default       | transparan           | zaitun-50 (9,32:1)       | -                                  |
| Segera        | transparan           | label zaitun-200 (6,49:1), sublabel "Segera" zaitun-200 | tetap bisa diketuk |
| Pressed       | zaitun-800, pil 24   | sama dengan state asal   | durasi 120ms                       |
| Fokus         | -                    | -                        | outline 2px zaitun-50, offset -2px di segmen |
```

Token: `warna/permukaan/gelap`, `warna/permukaan/gelap-tekan`, `warna/permukaan/dasar`, `warna/teks/terbalik`, `warna/teks/terbalik-redup`, `radius/pil`, `bayang/2`.

Perilaku:
- Ketuk MDPL saat aktif: tidak terjadi apa-apa.
- Ketuk Kata Siapa atau Pijak: segmen MDPL tetap aktif, sheet Segera muncul (8.9). Toggle tidak pindah karena fiturnya belum ada.
- Pil aktif bergeser antar segmen 200ms saat nanti fitur lain aktif.

Aksesibilitas: `<nav aria-label="Fitur LOKA">` berisi 3 `<button>`. MDPL `aria-current="page"`. Kata Siapa dan Pijak `aria-describedby="label-segera"` (teks "Segera hadir"). Tidak pakai `disabled` supaya tetap bisa difokus dan diketuk.

Hemat: tanpa border (bar gelap sudah kontras dengan peta), bayangan `0 1px 4px`. Layar pendek: disembunyikan selama sheet gunung terbuka (20.2 L2).

### 8.7 Strip sumber

Anatomi HP (360x64 + safe area bawah):
```
+--------------------------------------------------------------+  padding: 8 atas, 16 kiri-kanan, 8 + safe-area bawah
| MAGMA Indonesia, PVMBG · 12 Des 2026 01.26 WIB               |  baris 1: teks/catatan w600 zaitun-900
| Bukan kanal peringatan resmi PVMBG                           |  baris 2: teks/catatan w400 zaitun-600
| © OpenStreetMap contributors (ODbL)                          |  baris 3: teks/catatan w400 zaitun-600, link
+--------------------------------------------------------------+
 8 + 16 + 16 + 16 + 8 = 64
```
Lebar 320: baris 1 dipecah jadi dua ("MAGMA Indonesia, PVMBG" dan "12 Des 2026 01.26 WIB"), strip jadi 4 baris = 8 + 64 + 8 = 80. Semua elemen bawah ikut naik 16.

Landscape HP: 2 baris, tinggi 48 (20.5).

Tablet/desktop (40, satu baris, teks 14/24):
```
| MAGMA Indonesia, PVMBG · 12 Des 2026 01.26 WIB · Bukan kanal peringatan resmi PVMBG · © OpenStreetMap contributors (ODbL) |
```

Token: `warna/permukaan/dasar`, garis atas 1px `warna/garis/halus`, `teks/catatan`. Tanpa bayangan (info).

State:
- Normal: seperti di atas.
- Memuat: baris 1 jadi "MAGMA Indonesia, PVMBG · memuat waktu data".
- Data lama / offline: strip TIDAK berubah warna (strip selalu netral). Peringatan ditaruh di pita terpisah (8.19). Waktu di baris 1 diberi ikon jam 16 di depannya.

Perilaku: tidak pernah disembunyikan, tidak bisa ditutup, tidak tertutup scrim (z 500). Tidak ada animasi.

Aksesibilitas: `<footer role="contentinfo">`. Waktu memakai `<time datetime="2026-12-11T18:26:00Z">12 Des 2026 01.26 WIB</time>`. Link OSM punya target sentuh 48 dengan padding vertikal transparan yang meluber ke atas (tinggi visual baris 16, area sentuh 48 lewat `::before`).

### 8.8 Sheet gunung terpilih

Ringkas (328x264, x 16, y 384):
```
+--------------------------------------------------------+  radius 24, padding 16
| Gunung Kelimutu                               [ X ]    |  teks/judul 24/32 w800 + tutup 48
| Kabupaten Ende, NTT · 1.639 mdpl                       |  teks/catatan 12/16 zaitun-600
|                                                        |  gap 16
| +----------------------------------------------------+ |  papan status 64 (8.14)
| | [ I ] | Level I (Normal)                           | |
| |       | Data 12 Des 2026 01.26 WIB                 | |
| +----------------------------------------------------+ |
|                                                        |  gap 16
| Cek lagi sebelum berangkat.                            |  teks/kecil 14/24 w400 zaitun-600
|                                                        |  gap 16
| [      Lihat detail       ]  [ Bagikan ]               |  tombol tegas (fill) + tombol sekunder ikon 48
+--------------------------------------------------------+
 16 + 48 + 16 + 64 + 16 + 24 + 16 + 48 + 16 = 264
```

Penuh (328x520, x 16, y 128 sampai 648):
```
+--------------------------------------------------------+  radius 24, padding 16
| ~ motif kontur 160x96 di pojok kanan atas (dekorasi) ~ |
| [ v ]                                         [ X ]    |  ciutkan 48 + tutup 48 (U9: judul turun ke bawahnya)
| Gunung Kelimutu                                        |  t-halaman 32/40, 8 di bawah baris tombol, maks 2 baris
| Kabupaten Ende, NTT                                    |  t-kecil, hanya wilayah (U9), 8 di bawah judul
| papan status 64                                        |  gap 16
|                                                        |  gap 24
| DATA                                                   |  teks/kapital 16 + gap 8
| Ketinggian ........................... 1.639 mdpl      |  baris data 48 (8.13)
| Wilayah ...................... Kabupaten Ende, NTT     |
| Status ......................... Level I (Normal)      |
| Waktu data ............. 12 Des 2026 01.26 WIB         |
| Sumber ................ MAGMA Indonesia, PVMBG         |
|                                                        |  gap 24
| KETERANGAN RESMI                                       |  teks/kapital
| [teks dari data MAGMA, ditampilkan apa adanya]         |  teks/isi 16/24
|                                                        |
| [ Sumber di MAGMA  ↗ ]   [ Bagikan ]                   |  sticky bawah: ghost + sekunder
+--------------------------------------------------------+
```
- Bagian tengah bisa di-scroll. Header (judul + papan status) dan baris aksi tetap.
- Motif kontur juga ada di sheet ringkas: 160x48 di pojok kanan atas, di belakang judul dan tombol tutup, stroke 1px zaitun-200 (dekorasi, tidak mengganggu teks karena kontras garis ke latar hanya ~1,4:1). Motif ini yang tergambar di momen khas (10.1).
- Sheet penuh berhenti di y 128 supaya plakat dan legenda tetap terlihat (orientasi) dan zoom tidak tertutup tombol.

Token: `warna/permukaan/dasar`, `radius/24`, `radius/8`, `bayang/2`, `jarak/16`, `jarak/24`.

State: tertutup; ringkas; penuh; memuat (judul skeleton 160x24 dan papan status skeleton, latar zaitun-100); data lama (pita 8.19 muncul di atas sheet, bukan di dalamnya).

Perilaku:
- Ketuk marker: sheet ringkas naik 320ms (momen khas, 10.1).
- "Lihat detail" atau swipe ke atas: penuh.
- Swipe ke bawah, X, ketuk peta: tutup. Esc juga menutup.
- Layar pendek (20.2): varian Padat 232, kalimat langkah pindah ke papan status. Bar, legenda, zoom, dan pita bisa disembunyikan selama sheet terbuka.
- Ringkas ke penuh: tinggi tidak dianimasikan. Sheet penuh adalah lapisan sendiri yang naik dengan transform, sheet ringkas memudar (19.5).
- Hemat: sheet naik 200ms (transform + opacity), tanpa kontur terbit.
- Nama gunung panjang (lebih dari 1 baris di judul 24/32): judul boleh 2 baris, sheet bertambah 32 jadi 296.
- Sheet penuh di HP (U9): judul 32/40 tidak muat di antara dua tombol 48 (sisa 184 di 360 dan 136 di 320, kata terpanjang "Sangeangapi" 199), jadi turun ke bawah baris tombol, lebar penuh. Tinggi 679 ke bawah: subjudul wilayah disembunyikan (wilayah sudah di DATA, sama seperti 607 ke bawah) supaya tinggi kepala tetap seperti sebelum U9.
- Ganti gunung saat sheet terbuka: isi berganti dengan fade 120ms, sheet tidak turun-naik.

Aksesibilitas: `role="dialog" aria-modal="false" aria-labelledby="sheet-judul"`. Saat terbuka fokus pindah ke judul (`tabindex="-1"`). Saat ditutup fokus kembali ke marker asal. Perubahan isi diumumkan lewat judul, tidak pakai `aria-live` berulang.

### 8.9 Sheet Segera

Muncul di posisi sheet ringkas (x 16, y 408, 328x240):
```
+--------------------------------------------------------+  radius 24, padding 16
| SEGERA                                        [ X ]    |  teks/kapital 16 zaitun-600 + tutup 48
| LOKA: Kata Siapa                                       |  teks/judul 24/32 (blok 16 + 32 = 48)
|                                                        |  gap 8
| Dari kata ke data.                                     |  teks/isi 16/24 zaitun-900, blok 48 (maks 2 baris)
|                                                        |  gap 16
| Untuk sekarang, pakai MDPL dulu.                       |  teks/kecil 14/24 zaitun-600
|                                                        |  gap 16
| [            Kembali ke MDPL             ]             |  tombol tegas, lebar penuh, 48
+--------------------------------------------------------+
 16 + 48 + 8 + 48 + 16 + 24 + 16 + 48 + 16 = 240
```
Untuk Pijak: judul "LOKA: Pijak", tagline "Bijak sebelum berpijak."

### 8.10 Popup marker dan label nama

HP: tidak ada popup Leaflet. Yang ada label nama di atas marker terpilih:
```
 +----------------------------+  tinggi 32, radius 8, padding x 8
 | Kelimutu · Level I         |  teks/catatan 12/16 w600, zaitun-50 di zaitun-900
 +----------------------------+
            \/                   ujung segitiga 8x8 (bagian dalam bentuk, E3)
```
Desktop: label yang sama muncul saat hover atau fokus keyboard pada marker mana pun, setelah jeda 200ms. Klik membuka panel kiri.

Label ini info, tidak bisa diketuk (`pointer-events: none`). Aksesibilitas: isi yang sama sudah ada di `aria-label` marker: "Gunung Kelimutu, Level I (Normal). Ketuk untuk detail."

### 8.11 Tombol

```
| Varian    | Latar          | Teks / ikon                 | Garis                | Tinggi | Radius | Pakai di                         |
|-----------|----------------|-----------------------------|----------------------|--------|--------|----------------------------------|
| Utama     | #B16217        | #FFFFFF teks/isi-tebal       | -                    | 48     | 16     | "Coba lagi", "Izinkan lokasi"    |
| Tegas     | zaitun-700     | zaitun-50 teks/isi-tebal     | -                    | 48     | 16     | "Lihat detail", "Kembali ke MDPL"|
| Sekunder  | transparan     | zaitun-900 teks/isi-tebal    | 1px zaitun-300       | 48     | 16     | "Bagikan", "Batal"               |
| Ghost     | transparan     | zaitun-700 teks/isi-tebal    | -                    | 48     | 16     | "Sumber di MAGMA", aksi toast    |
| Ikon      | transparan     | ikon 24 zaitun-900           | -                    | 48x48  | 16     | tutup, ciutkan                   |
| Ikon garis| transparan     | ikon 24 zaitun-900           | 1px zaitun-300       | 48x48  | 16     | "Bagikan" di sheet ringkas       |
```
Padding horizontal: 24 (utama, tegas, sekunder), 16 (ghost). Ikon di dalam tombol: 24, gap ke teks 8.

States semua varian:
- Pressed: overlay zaitun-900 16% + scale(0.96), 120ms.
- Fokus: outline 2px `warna/fokus/cincin` offset 2px (di latar gelap: `cincin-terbalik`).
- Nonaktif: opacity tidak dipakai (bikin kontras gagal). Ganti dengan latar zaitun-100, teks zaitun-600, `aria-disabled="true"`.
- Memuat: teks diganti "Memuat...", lebar tetap, `aria-busy="true"`.

Aturan: maksimal satu tombol Utama atau Tegas per panel. Tombol Utama oranye tidak ditaruh di panel yang memuat warna Level III (sheet gunung), karena dua oranye berdampingan bisa dikira status. Itu sebabnya sheet gunung memakai Tegas.

### 8.12 Pengganti tile info: baris data

Tile info 2x2 yang lama dihapus. Gantinya baris data:
```
| Ketinggian                                    1.639 mdpl |  tinggi 48, padding y 8, x 0
|----------------------------------------------------------|  garis bawah 1px zaitun-200 (kecuali baris terakhir)
```
- Label kiri: teks/kecil 14/24 zaitun-600, rata ATAS dalam kolom lebar tetap 112 (--lebar-label-data), jadi semua baris sejajar. Label panjang ("Jarak dari lokasimu") turun ke dua baris di dalam kolomnya.
- Nilai kanan: teks/isi-tebal 16/24 zaitun-900, tabular, rata kanan, text-wrap balance. Jarak kolom label ke nilai 16.
- Nilai lebih dari 20 karakter menumpuk (U9): label di atas, nilai di bawahnya selebar penuh, rata kiri (text-wrap pretty). Batas 20 karena nilai 22 karakter ("MAGMA Indonesia, PVMBG") sudah tiga baris di 320 kalau di samping label. Aturannya sama di semua lebar supaya bentuk baris tidak berubah-ubah.
- Bukan tombol: tanpa latar, tanpa chevron, tanpa bayangan.
- Baris "Jarak dari lokasimu" memakai komponen yang sama: label kiri, angka jarak kanan (dengan asal titik kecil di bawah angka). Di bawah baris, selebar penuh dan rata kiri: catatan (t-kecil), pesan, lalu tombol. Tombol 48: satu tombol selebar penuh, atau dua tombol sama lebar sebaris (grid 2 kolom, gap 8). Pasangan "Coba lagi" dan "Pilih titik di peta" ditumpuk satu kolom di bawah 768 karena teks kedua tidak muat satu baris di tombol setengah lebar.

Aksesibilitas: `<dl>` dengan `<dt>` dan `<dd>`.

### 8.13 Badge level

Dipakai di teks berjalan, daftar, dialog (bukan di peta).
```
+-------------+   tinggi 24, padding x 8, radius 8
| Level I     |   teks/label 14/16 w800, warna teks level, latar warna level
+-------------+
```
Varian: `Badge/Level` dengan properti Level=1|2|3|4 dan Isi=Pendek ("Level I") | Lengkap ("Level I (Normal)").
Tinggi 24 bukan target sentuh karena badge tidak pernah interaktif.

### 8.14 Papan status

Info paling penting di sheet. Bukan tombol.
```
+--------+-------------------------------------------+   tinggi 64, radius 16, padding 8, latar zaitun-100
|  [ I ] | Level I (Normal)                          |   tile 48x48 radius 8, warna level, angka romawi teks/angka-besar 24/32
|        | Data 12 Des 2026 01.26 WIB                |   nama: teks/subjudul 18/24 w800 zaitun-900
+--------+-------------------------------------------+   waktu: teks/catatan zaitun-600; gap tile ke teks 16
```
- Latar zaitun-100 (bukan warna level) supaya warna level tidak diubah dan teks utama tetap 13,61:1.
- Tidak ada ikon peringatan, tidak ada kata sifat tambahan.
- Varian Padat (72) untuk layar pendek: tiga baris (nama level, waktu, langkah berikutnya). Anatomi di 20.2.

### 8.15 Toast

```
+-----------------------------------------------------+  328x48, radius 16, padding kiri 16, kanan 8
| Lokasi tidak diizinkan. Peta tetap bisa dipakai. [Atur] |  teks/kecil 14/24 zaitun-50 di zaitun-900
+-----------------------------------------------------+  aksi: ghost di latar gelap (teks zaitun-50), tinggi 32 visual, area sentuh 48
```
- Posisi: x 16, y 72 (menutupi legenda sementara, bukan bar).
- PC: toast dan petunjuk titik berada di tengah area peta (bergeser setengah lebar panel terpakai, seperti bar fitur), atau di tengah layar penuh saat kartu panel ciut. Hanya transform yang beranimasi (token gerak-panel).
- Tampil 4 detik, atau sampai ditutup kalau ada aksi. Maksimal satu toast sekaligus.
- Aksesibilitas: `role="status" aria-live="polite"`. Toast tidak pernah dipakai untuk status gunung.

### 8.16 State kosong

Terjadi saat data berhasil dimuat tapi daftar gunung kosong.
```
+--------------------------------------+  kartu 296 lebar, radius 32, padding 24, di tengah area peta
|   ~ motif kontur 96x64 ~             |
|   Belum ada data gunung dari         |  teks/subjudul
|   MAGMA Indonesia saat ini.          |
|   Coba muat ulang beberapa menit     |  teks/kecil zaitun-600
|   lagi.                              |
|   [ Muat ulang ]                     |  tombol sekunder, radius 8 (32 - 24)
+--------------------------------------+
```

### 8.17 Loading awal

Layar penuh zaitun-100:
- Wordmark LOKA tinggi 32 (zaitun-900) di tengah, y 320.
- Di bawahnya (gap 24) motif kontur 160x64. Penuh: tergambar berulang (stroke-dashoffset, 1200ms loop). Normal: statis dengan opacity 0.4 ke 1 berulang. Hemat: statis. Satu garis kontur oranye (dekorasi).
- Teks "Memuat data gunung api dari MAGMA Indonesia..." teks/kecil zaitun-600, gap 16.
- Strip sumber sudah tampil di bawah dengan "memuat waktu data".
- Setelah 8 detik tanpa hasil: teks berganti "Masih memuat. Sinyal lemah bisa bikin ini lebih lama." tanpa menghentikan proses.

Peta di belakangnya mulai dimuat bersamaan. Begitu data gunung siap, layar loading fade out 200ms.

### 8.18 Error (gagal memuat, tidak ada data simpanan)

Kartu seperti state kosong:
- Judul: "Data gunung belum termuat."
- Isi: "Cek koneksi internet, lalu coba lagi."
- Tombol Utama oranye "Coba lagi" (radius 8 karena di kartu radius 32 padding 24).
- Strip sumber tetap tampil dengan "waktu data tidak tersedia".

### 8.19 Pita offline dan data lama

Pita di atas bar fitur (x 16, y 600, 328x48), di bawah sheet kalau sheet terbuka (sheet naik 56: 48 + 8).
```
+------------------------------------------------+--------+   radius 16, latar zaitun-800
| (jam) Data 12 Des 2026 01.26 WIB, lebih dari   | Muat   |   teks/catatan 12/16 zaitun-50, 2 baris
|       6 jam lalu. Muat ulang sebelum berangkat.| ulang  |   tombol ghost terbalik 48x48 di kanan
+------------------------------------------------+--------+
 padding kiri 16, atas-bawah 8, kanan 0
```

```
| Kondisi     | Syarat                                     | Teks                                                         |
|-------------|--------------------------------------------|--------------------------------------------------------------|
| Offline     | `navigator.onLine === false` dan ada cache | "Kamu sedang offline. Ini data simpanan 12 Des 2026 01.26 WIB." |
| Data lama   | online, waktu data > 6 jam dari sekarang   | "Data 12 Des 2026 01.26 WIB, lebih dari 6 jam lalu. Muat ulang sebelum berangkat." |
| Offline + lama | keduanya                                | "Kamu sedang offline. Data simpanan dari 12 Des 2026 01.26 WIB, lebih dari 6 jam lalu." |
```
- Warna netral gelap, bukan oranye, bukan warna level (aturan aksen dan aturan level).
- Ikon jam 16 (bukan segitiga peringatan, supaya tidak panik).
- Aksesibilitas: `role="status"`, diumumkan sekali saat muncul.

### 8.20 Dialog konfirmasi "Hapus data saya"

```
+----------------------------------------+  296 lebar, radius 32, padding 24, di tengah, scrim 24%
| Hapus data LOKA di HP ini?             |  teks/judul 20/24 (ukuran 320) atau 24/32
| Lokasi tersimpan, pengaturan notifikasi|  teks/kecil zaitun-600
| dan data simpanan akan dihapus. Ini    |
| tidak bisa dibatalkan.                 |
| [ Batal ]  [ Hapus data ]              |  sekunder + tegas, radius 8, gap 8
+----------------------------------------+
```
Fokus awal di "Batal". Esc = Batal.

### 8.21 Komponen baru v1.1 (didefinisikan di bagian lain)

- Sheet Tampilan dan radio pilihan tier: 19.9.
- Papan status Padat dan sheet ringkas Padat: 20.2.
- Cari/Input, Daftar/Baris, Daftar/JudulKelompok, Panel/Daftar: 21.2 dan 21.3.
- Tooltip tombol ikon: 8.22.

### 8.22 Tooltip tombol ikon

Satu komponen untuk semua tombol yang hanya berisi ikon (`public/tooltip.js`). Satu elemen `role="tooltip"` dibuat sekali, teks lewat `textContent`, listener di `document` (event delegation). Tombol memakai atribut `data-tip` (teks) dan `data-tip-sisi` (atas, bawah, kiri, kanan). `data-tip` kosong berarti teks diambil dari `aria-label` saat tampil, jadi label dinamis (tombol ciutkan panel) ikut berganti. `aria-label` tetap ada sebagai nama aksesibel, tanpa `aria-describedby` supaya tidak terbaca dua kali.

| Aspek | Nilai |
| --- | --- |
| Bentuk | pil kecil, latar zaitun-900, teks zaitun-50, t-kecil 14/24, tinggi min 32, padding horizontal 16, radius 8, bayangan `--bayang-1`, maks lebar 240 (boleh 2 baris), tanpa panah, tanpa warna level |
| Layer | `--z-dialog`, di atas sheet dan popup |
| Gerak | opacity dan geser 4px selama `--gerak-tekan`; tanpa transisi saat prefers-reduced-motion (token Hemat juga 0ms) |
| PC (mouse, pena) | tampil 500ms setelah pointer masuk; kalau tooltip lain baru tampil atau baru hilang (300ms), pindah tanpa jeda. Fokus keyboard (focus-visible) 300ms. Hilang saat pointer keluar, blur, klik, scroll, roda, tombol keyboard (selain Tab dan Shift), atau tekan di peta |
| HP (sentuh) | tekan-tahan 500ms menampilkan sekitar 2 detik. Jari bergerak lebih dari 10px membatalkan. Ketukan biasa normal. Setelah tekan-tahan berhasil, click berikutnya diabaikan sekali dan menu konteks dicegah hanya untuk elemen `data-tip` (touch-callout none, user-select none) |
| Posisi | `hitungPosisi(kotak, ukuranTooltip, ukuranViewport, sisiUtama, dpr)` menghasilkan `{x, y, width, height, sisi}`. Jarak ke tombol 8. Tidak muat: sisi seberang, lalu dua sisi lain, lalu sisi utama. Digeser (clamp) dengan margin 8 dari tepi viewport, margin juga di piksel perangkat |
| Pusat di zoom < 100% (U5) | Browser memaku tepi kotak ke piksel perangkat satu per satu. `hitungPosisi` memakai `devicePixelRatio`: lebar dan tinggi dibulatkan ke atas sampai kelipatan 2 piksel perangkat (dipasang ke elemen), posisi dibulatkan ke piksel perangkat, bukan piksel CSS. Pusat meleset paling jauh 0,5 piksel perangkat di semua zoom (dites). Label nama marker (8.10) murni CSS (`left: 50%` dan `translateX(-50%)`): layout selalu tepat di tengah, sisa selisih sampai 1 piksel perangkat di zoom 67% adalah pemakuan piksel browser dan tidak diubah |
| Tooltip Leaflet | "Lokasi kamu" dan "Titik pilihanmu" memakai blok CSS yang sama (`.tooltip-tombol, .tooltip-lokasi`), panah Leaflet dimatikan |
| Popup titik lokasi | Judul "Titik lokasi" (teks/kapital). Wadah radius 24, padding 8, tombol di dalamnya radius 16 (24 - 8). |

Teks dan sisi per tombol:

| Tombol | Teks | Sisi |
| --- | --- | --- |
| Zoom masuk, keluar | Perbesar peta, Perkecil peta | kiri |
| Lokasiku | Ke lokasiku | kiri |
| KRB | Layer KRB gunung api: nyalakan atau matikan | kiri |
| Hamburger | Menu | bawah |
| Chip legenda | Legenda level aktivitas | bawah |
| Ciutkan panel PC (di kepala kartu) | (ikut aria-label) | bawah |
| Tutup (sheet, panel, legenda, sheet Segera dan lisensi) | Tutup | atas, bawah di legenda dan sheet Segera |
| Kembali di panel Detail | Kembali ke daftar | atas |
| Bagikan (sheet ringkas, ikon saja) | Bagikan status | atas |
| Hapus pencarian | Hapus pencarian | bawah |

Privasi: tanpa fetch dan tanpa storage. Timer dibersihkan saat tooltip disembunyikan.

---

## 9. Layar dan wireframe

Wireframe ASCII skala kasar (1 karakter kira-kira 8px). Yang mengikat adalah angka y dan dimensi di sampingnya, bukan jumlah karakter. Semua layar data punya strip sumber di bawah, dicek di 9.12.

Layar di bagian ini berlaku untuk tinggi minimal 712. Tinggi di bawahnya memakai urutan pelepasan 20.2 (wireframe 20.6). Landscape HP di 20.5, PC di 21.7.

Simbol: `^I` = marker Level I, `(II|12)` = klaster 12 gunung dengan level tertinggi II, `[ ]` = tombol, `( )` = segmen aktif.

### 9.1 Peta awal (HP 360x800)

```
y   0 +----------------------------------------------+
      |                                              |
   16 | +----------------+                   +-----+ |  plakat 144x48 (x16) | zoom 48x96 (x296)
      | | ≡ | LOKA       |                   |  +  | |
   64 | +----------------+                   |-----| |
   72 | +---------------------------------+  |  -  | |  chip legenda 272x48 (x16, y72)
      | |LEVEL [I 42][II 24][III 3][IV 0] v|  +-----+ |  zoom berakhir y112
  120 | +---------------------------------+          |
      |                                              |
      |              ^II                             |
      |         ^I          (II|12)                  |  peta: tile OSM + filter zaitun
      |                                              |  zoom 5, seluruh Indonesia
      |    ^I        (I|8)          ^III             |
      |                      ^I                      |
      |                                              |
      |                  (II|6)         ^I           |
      |                                              |
      |                                              |
  656 | +------------------------------------------+ |  bar fitur 328x64 (x16, y656)
      | |(  MDPL  )   Kata Siapa      Pijak        | |  segmen 104x48 masing-masing
      | |             Segera          Segera       | |
  720 | +------------------------------------------+ |  gap 16
  736 +----------------------------------------------+
      | MAGMA Indonesia, PVMBG · 12 Des 2026 01.26 WIB|  strip 360x64 (y736)
      | Bukan kanal peringatan resmi PVMBG           |
      | © OpenStreetMap contributors (ODbL)          |
  800 +----------------------------------------------+
```
Komponen: Plakat/Default, Zoom/Default, Legenda/Tertutup, Marker/*, Klaster/*, Bar/Default (MDPL aktif), Strip/Normal.
Jarak: margin 16 semua sisi; plakat-legenda 8; legenda kanan ke zoom kiri 8; bar-strip 16.

### 9.2 Gunung terpilih (360x800)

```
y   0 +----------------------------------------------+
   16 | +----------------+                   +-----+ |
      | | ≡ | LOKA       |                   |  +  | |
   72 | +---------------------------------+  |  -  | |
      | |LEVEL [I 42][II 24][III 3][IV 0] v|  +-----+ |
  120 | +---------------------------------+          |
      |        +----------------------+               |  label nama 32 tinggi
      |        | Kelimutu · Level I   |               |
      |        +----------\/----------+               |
  252 |                  ^I  (terpilih 40x32)         |  pusat area terlihat (120..384)
      |                                              |
  384 | +------------------------------------------+ |  sheet ringkas 328x264
      | | Gunung Kelimutu                     [X]  | |
      | | Kabupaten Ende, NTT · 1.639 mdpl         | |
      | | +--------------------------------------+ | |
      | | |[ I ]| Level I (Normal)               | | |  papan status 64
      | | |     | Data 12 Des 2026 01.26 WIB     | | |
      | | +--------------------------------------+ | |
      | | Cek lagi sebelum berangkat.              | |
      | | [     Lihat detail     ]  [ ⇪ ]          | |  tegas fill + ikon garis 48
  648 | +------------------------------------------+ |  gap 8
  656 | |(  MDPL  )   Kata Siapa      Pijak        | |
  720 | +------------------------------------------+ |
  736 | MAGMA Indonesia, PVMBG · 12 Des 2026 01.26 WIB|
      | Bukan kanal peringatan resmi PVMBG           |
      | © OpenStreetMap contributors (ODbL)          |
  800 +----------------------------------------------+
```
Komponen: + Sheet/Ringkas, Marker/Terpilih, LabelNama.
Jarak: sheet-bar 8; isi sheet 16/16/16/16; peta digeser ke y 252.

Varian penuh: sheet dari y 128 sampai 648 (8.8). Legenda dan plakat tetap terlihat di atasnya.

### 9.3 Menu terbuka (360x800)

```
y   0 +----------------------------------------------+
   16 | +----------------+   scrim zaitun-900 24%    |
      | | X | LOKA       |   di atas peta, bar,      |  plakat tetap di atas scrim (z popover)
   64 | +----------------+   kontrol                 |
   72 | +------------------------------+             |  popover 280x320 (x16, y72)
      | | [/] Cari gunung              |             |
      | | [?] Panduan penggunaan       |             |
      | | [*] Tampilan        Otomatis |             |
      | | [o] Lokasi dan notifikasi    |             |
      | | [i] Sumber data dan lisensi  |             |
      | |  --------------------------  |             |
      | | [ ] Hapus data saya          |             |
  392 | +------------------------------+             |
      |                                              |
      |          (peta + bar redup oleh scrim)       |
      |                                              |
  736 +----------------------------------------------+
      | MAGMA Indonesia, PVMBG · 12 Des 2026 01.26 WIB|  strip z500 di atas scrim, tetap terang
      | Bukan kanal peringatan resmi PVMBG           |
      | © OpenStreetMap contributors (ODbL)          |
  800 +----------------------------------------------+
```
Komponen: Plakat/Terbuka, Menu/Popover, Scrim, Strip/Normal.
Jarak: plakat-popover 8; padding popover 8; item 48; tinggi 320.

### 9.4 Legenda terbuka (360x800)

```
y   0 +----------------------------------------------+
   16 | +----------------+     scrim 24%     +-----+ |
      | | ≡ | LOKA       |                   |  +  | |  zoom ikut redup (di bawah scrim)
   72 | +---------------------------------+  |  -  | |  legenda 272x256 (x16, y72)
      | | LEVEL AKTIVITAS             [^]  |  +-----+ |
      | | [ I ] Level I (Normal)  42 gunung|         |
      | | [II ] Level II (Waspada)24 gunung|         |
      | | [III] Level III (Siaga)  3 gunung|         |
      | | [IV ] Level IV (Awas)    0 gunung|         |
  328 | +---------------------------------+          |
      |                                              |
  736 +----------------------------------------------+
      | strip 3 baris (tetap terang)                 |
  800 +----------------------------------------------+
```
Jarak: padding 8, baris 48, tile 32, tile-teks 16.

### 9.5 Fitur "Segera" (360x800, setelah ketuk Kata Siapa)

```
y   0 +----------------------------------------------+
   16 | plakat                                 zoom  |
   72 | legenda                                      |
      |                                              |
      |   peta tetap seperti peta awal               |
      |                                              |
  408 | +------------------------------------------+ |  sheet Segera 328x240
      | | SEGERA                              [X]  | |
      | | LOKA: Kata Siapa                         | |
      | | Dari kata ke data.                       | |
      | |                                          | |
      | | Untuk sekarang, pakai MDPL dulu.         | |
      | | [         Kembali ke MDPL         ]      | |
  648 | +------------------------------------------+ |
  656 | |(  MDPL  )  [Kata Siapa]    Pijak         | |  MDPL tetap aktif; Kata Siapa state pressed sesaat
      | |             Segera          Segera       | |
  720 | +------------------------------------------+ |
  736 | strip 3 baris                                |
  800 +----------------------------------------------+
```

### 9.6 Offline / data lama (360x800)

```
y   0 +----------------------------------------------+
   16 | plakat                                 zoom  |
   72 | legenda (jumlah dari data simpanan)          |
      |                                              |
      |   peta: tile yang sudah ada di cache tampil, |
      |   tile yang belum ada = latar zaitun-100     |
      |   marker dari data simpanan                  |
      |                                              |
  600 | +--------------------------------------+---+ |  pita 328x48, zaitun-800
      | |(jam) Kamu sedang offline. Ini data   |Muat| |
      | |      simpanan 12 Des 2026 01.26 WIB. |ulang| |
  648 | +--------------------------------------+---+ |  gap 8
  656 | bar fitur                                    |
  736 | (jam) MAGMA Indonesia, PVMBG · 12 Des 2026   |  strip: ikon jam di baris 1
      | 01.26 WIB / Bukan kanal ... / © OSM ...      |
  800 +----------------------------------------------+
```
Kalau sheet gunung terbuka: pita di y 600, sheet naik ke y 328 (384 - 56).

### 9.7 Loading awal (360x800)

```
y   0 +----------------------------------------------+
      |                                              |  latar zaitun-100 penuh
      |                                              |
  320 |                  L O K A                     |  wordmark tinggi 32
      |                                              |  gap 24
  376 |            ~~~~~~~~~~~~~~~~~~~~              |  motif kontur 160x64, tergambar berulang
      |              ~~~~~~~~~~~~~~~~                |
  440 |                                              |  gap 16
  456 |   Memuat data gunung api dari                |  teks/kecil zaitun-600, rata tengah
      |   MAGMA Indonesia...                         |
      |                                              |
  736 +----------------------------------------------+
      | MAGMA Indonesia, PVMBG · memuat waktu data   |
      | Bukan kanal peringatan resmi PVMBG           |
      | © OpenStreetMap contributors (ODbL)          |
  800 +----------------------------------------------+
```

### 9.8 Perbedaan di HP 390x844

```
| Elemen            | 360x800              | 390x844                          |
|-------------------|----------------------|----------------------------------|
| Margin            | 16                   | 16                               |
| Plakat, zoom, legenda | sama             | sama ukuran; zoom di x 326       |
| Bar fitur         | 328, segmen 104      | 358 fluid (E5), segmen sama rata |
| Sheet ringkas     | 328x264, y 384       | 358x264, y 428                   |
| Bar               | y 656                | y 700                            |
| Strip             | y 736                | y 780                            |
| Pusat area peta saat terpilih | y 252    | y 274 (antara 120 dan 428)       |
```
Semua tinggi komponen sama. Ruang tambahan 44 jatuh ke area peta.

### 9.9 Tablet 768x1024

Peta awal:
```
y    0 +------------------------------------------------------------------+
    24 | +----------------+                                       +-----+ |  margin 24
       | | ≡ | LOKA       |                                       |  +  | |
    80 | +---------------------------------------+                |  -  | |  legenda y 80 (24+48+8)
       | | LEVEL [I 42] [II 24] [III 3] [IV 0] v  |               +-----+ |
   128 | +---------------------------------------+                        |
       |                                                                  |
       |                   peta (lebih luas, zoom awal 5)                 |
       |                                                                  |
   904 |                +--------------------------------+                |  bar maks 400 x 64, tengah (x 184)
       |                |(  MDPL  )  Kata Siapa   Pijak  |                |
   968 |                +--------------------------------+                |  gap 16
   984 +------------------------------------------------------------------+
       | MAGMA Indonesia, PVMBG · 12 Des 2026 01.26 WIB · Bukan kanal peringatan resmi PVMBG · © OpenStreetMap contributors (ODbL) |
  1024 +------------------------------------------------------------------+  strip 40
```
Strip y 984-1024 (40). Bar y 904-968. Celah bar-strip 16.

Gunung terpilih: sheet 400 lebar, rata tengah dengan bar (x 184), bawah di y 896 (8 di atas bar). Tinggi ringkas tetap 264. Teks tampilan di sheet penuh 40/48.

### 9.10 Desktop

Diganti bagian 21 di v1.1: panel kiri 400 permanen berisi cari dan daftar gunung, detail tampil di panel yang sama. Wireframe 1024x768, 1280x800, dan 1440x900 ada di 21.7.

### 9.11 Layar lain di tablet dan PC

```
| Layar            | 768                                          | PC >= 1024 (21)                                       |
|------------------|----------------------------------------------|-------------------------------------------------------|
| Menu terbuka     | popover 280 di x 24, y 80, scrim 24%         | popover 280 di x 24, y 80, tanpa scrim, di atas panel |
| Legenda terbuka  | popover 272 di x 24, y 80, scrim             | popover di x 176, y 24 (menggantikan chip), tanpa scrim |
| Segera           | sheet Segera 400, tengah, di atas bar        | sheet Segera 400 di atas bar, tengah area peta        |
| Tampilan         | sheet Tampilan 400 di atas bar               | sheet Tampilan 400 di atas bar                        |
| Offline/lama     | pita 400 di atas bar                         | pita 400 di atas bar, tengah area peta                |
| Loading          | sama, wordmark 32, kontur 160                | sama                                                  |
| Error/kosong     | kartu 296 di tengah                          | kartu 296 di tengah area peta                         |
```

### 9.12 Cek strip sumber per layar

```
| Layar                 | Strip tampil | Waktu WIB         | "Bukan kanal..." | Atribusi OSM | Di atas scrim |
|-----------------------|--------------|-------------------|------------------|--------------|---------------|
| 9.1 Peta awal         | ya           | ya                | ya               | ya           | -             |
| 9.2 Gunung terpilih   | ya           | ya (+ di papan)   | ya               | ya           | -             |
| 9.3 Menu terbuka      | ya           | ya                | ya               | ya           | ya            |
| 9.4 Legenda terbuka   | ya           | ya                | ya               | ya           | ya            |
| 9.5 Segera            | ya           | ya                | ya               | ya           | -             |
| 9.6 Offline/lama      | ya           | ya + ikon jam     | ya               | ya           | -             |
| 9.7 Loading           | ya           | "memuat waktu data" | ya             | ya           | -             |
| 8.18 Error            | ya           | "tidak tersedia"  | ya               | ya           | -             |
| 8.20 Dialog hapus     | ya           | ya                | ya               | ya           | ya            |
| 19.9 Tampilan         | ya           | ya                | ya               | ya           | -             |
| 20.6 Layar pendek     | ya (3-4 baris) | ya              | ya               | ya           | -             |
| 20.5 Landscape        | ya (2 baris) | ya                | ya               | ya           | -             |
| 21.7 PC               | ya (1 baris) | ya (+ di panel)   | ya               | ya           | -             |
```

---

## 10. Gerak (jawaban R10)

### 10.0 Aturan dasar (v1.1)

- Hanya `transform` dan `opacity` yang dianimasikan. `stroke-dashoffset` hanya boleh di tier Penuh (19.5).
- Maksimal 2 animasi berjalan bersamaan.
- Gerak mengikuti tier (10.5). Momen khas lengkap hanya ada di Penuh.

### 10.1 Satu momen khas: "Kontur terbit" (tier Penuh)

Dipilih karena terjadi tepat di aksi paling penting (memilih gunung) dan langsung menyambung ke identitas (kontur = peta topografi = gunung).

Urutan saat marker diketuk (v1.1: berurutan, bukan bersamaan):

```
| t (ms) | Apa yang terjadi                                                        | Durasi    | Easing                     | Animasi berjalan |
|--------|-------------------------------------------------------------------------|-----------|----------------------------|------------------|
| 0      | marker: scale 0.96 lalu membesar ke ukuran terpilih (transform)          | 120 + 200 | gerak/tekan, gerak/standar | 2 (marker + pan) |
| 0      | peta bergeser (panTo, Leaflet memakai transform)                         | 320       | gerak/standar              |                  |
| 320    | setelah event moveend: sheet ringkas naik, translateY(24px) ke 0 + opacity | 320     | gerak/standar              | 1                |
| 640    | setelah sheet selesai: motif kontur tergambar (stroke-dashoffset 100% ke 0) | 480    | gerak/standar              | 1                |
| 1120   | selesai                                                                 |           |                            |                  |
```

- Label nama di atas marker muncul langsung tanpa animasi, supaya animasi yang berjalan tetap maksimal 2.
- Kalau gunung sudah dekat pusat area terlihat (geser kurang dari 48), pan dilewati dan sheet mulai di t 0. Total 800.
- Isi sheet sudah terbaca sejak t 640 (atau 320 tanpa pan). Kontur hanya hiasan penutup, jadi tidak menunda informasi.
- Kode: `peta.once('moveend', bukaSheet); peta.panTo(titik, opsiPan);` lalu kontur dimulai di event `transitionend` sheet.
- Momen ini hanya saat sheet dibuka dari keadaan tertutup. Ganti gunung saat sheet sudah terbuka hanya fade isi 120ms (tidak ada kontur ulang), supaya tidak melelahkan.
- Normal: urutan sama tanpa kontur (pan 320, lalu sheet 320, total 640). Hemat: tanpa pan, sheet 200 (total 200).

### 10.2 Respons ketukan (sisanya)

```
| Token             | Durasi | Easing                          | Dipakai di                                       |
|-------------------|--------|---------------------------------|--------------------------------------------------|
| gerak/tekan       | 120ms  | cubic-bezier(0.3, 0, 0.3, 1)    | overlay tekan dan scale tombol, segmen, kontrol  |
| gerak/isi         | 120ms  | linear                          | fade ganti isi sheet, toast keluar               |
| gerak/popup       | 200ms  | cubic-bezier(0.2, 0, 0, 1)      | popover menu, legenda, toast masuk, label nama   |
| gerak/sheet       | 320ms  | cubic-bezier(0.2, 0, 0, 1)      | sheet naik, lapisan sheet penuh naik             |
| gerak/sheet-tutup | 200ms  | cubic-bezier(0.3, 0, 1, 1)      | sheet turun (keluar lebih cepat dari masuk)      |
| gerak/khas-pan    | 320ms  | Leaflet easeLinearity 0.25      | panTo ke gunung terpilih (v1.1, sebelumnya 480)  |
| gerak/khas        | 480ms  | cubic-bezier(0.2, 0, 0, 1)      | kontur terbit (hanya Penuh)                      |
| gerak/hemat-sheet | 200ms  | cubic-bezier(0.2, 0, 0, 1)      | sheet naik di tier Hemat                         |
| gerak/loading     | 1200ms | linear, loop                    | kontur di layar loading (Penuh), opacity (Normal)|
```

Easing bernama untuk Figma Smart Animate: "Standar" = Custom bezier 0.2, 0, 0, 1; "Keluar" = 0.3, 0, 1, 1.

Yang dilarang: bounce, overshoot, parallax, animasi angka berjalan, marker berdenyut terus-menerus (pulse), animasi tinggi atau bayangan. Status gunung tidak pernah dianimasikan.

### 10.3 Leaflet

- `peta.panTo(titik, opsiPan)` dengan `opsiPan` per tier (19.3): Hemat `{ animate: false }`, Normal dan Penuh `{ duration: 0.32, easeLinearity: 0.25 }`.
- Zoom pakai animasi bawaan Leaflet di Normal dan Penuh. Di Hemat `zoomAnimation`, `fadeAnimation`, dan `markerZoomAnimation` dimatikan.
- Jangan `flyTo` jauh (zoom out lalu in) karena di sinyal lemah tile belum termuat dan peta jadi kosong sesaat.

### 10.4 Reduced motion

`prefers-reduced-motion: reduce` membuat tier otomatis jadi Hemat (19.2). Kalau pengguna memilih tier secara manual, media query di bawah tetap mematikan gerak, jadi reduced motion selalu menang untuk urusan gerak.

```css
@media (prefers-reduced-motion: reduce) {
  :root {
    --gerak-tekan: 0ms;
    --gerak-popup: 0ms;
    --gerak-sheet: 0ms;
    --gerak-khas-pan: 0ms;
    --gerak-khas: 0ms;
  }
  .kontur__garis { stroke-dashoffset: 0; animation: none; }
}
```

```
| Elemen             | Tanpa reduced motion           | Reduced motion                                  |
|--------------------|--------------------------------|-------------------------------------------------|
| Pressed            | overlay + scale 0.96, 120ms    | overlay langsung, tanpa scale                   |
| Popover, legenda   | skala + fade 200ms             | muncul langsung                                 |
| Sheet              | naik 320ms                     | muncul langsung (opacity 0 ke 1 120ms boleh)    |
| Kontur terbit      | tergambar 480ms (Penuh)        | sudah tergambar penuh                           |
| Pan peta           | 320ms                          | `animate: false`, langsung pindah               |
| Zoom peta          | animasi Leaflet                | `zoomAnimation`, `fadeAnimation`, `markerZoomAnimation` false |
| Loading            | kontur loop                    | kontur statis + teks "Memuat..."                |
```

Di JS: `const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)').matches;` dipakai bersama `data-tier` saat membuat peta dan memanggil `panTo`.

### 10.5 Gerak per tier

```
| Gerak                 | Hemat                         | Normal                         | Penuh                                  |
|-----------------------|-------------------------------|--------------------------------|----------------------------------------|
| Tekan                 | overlay langsung, tanpa scale | overlay 120ms + scale 0.96     | sama dengan Normal                     |
| Popover               | opacity 120ms                 | opacity + scale 200ms          | sama dengan Normal                     |
| Sheet naik            | 200ms                         | 320ms                          | 320ms                                  |
| Pan ke gunung         | tanpa animasi                 | 320ms                          | 320ms                                  |
| Zoom peta             | tanpa animasi                 | animasi Leaflet                | animasi Leaflet                        |
| Kontur di sheet       | statis                        | statis                         | kontur terbit 480ms                    |
| Loading               | statis                        | opacity loop 1200ms            | stroke-dashoffset loop 1200ms          |
| Hover (PC)            | langsung                      | overlay 120ms                  | overlay 120ms                          |
| Total pilih gunung    | 200ms                         | 640ms                          | 1120ms (sheet terbaca di 640)          |
```

---

## 11. Aksesibilitas

### 11.1 Fokus terlihat

- Semua elemen interaktif: `outline: 2px solid var(--warna-fokus-cincin); outline-offset: 2px;`
- Di latar gelap (bar, toast, pita): `--warna-fokus-cincin-terbalik`.
- Di dalam popover dan bar (yang punya padding 8): offset -2px supaya outline tidak terpotong.
- Pakai `:focus-visible`, bukan `:focus`, supaya outline tidak muncul saat diketuk jari.
- Jangan pernah `outline: none` tanpa pengganti.

### 11.2 Label ARIA untuk ikon

```
| Elemen               | aria-label                                                      |
|----------------------|-----------------------------------------------------------------|
| Hamburger (tertutup) | "Buka menu"                                                     |
| Hamburger (terbuka)  | "Tutup menu"                                                    |
| Zoom +               | "Perbesar peta"                                                 |
| Zoom -               | "Perkecil peta"                                                 |
| Chip legenda         | "Legenda level. Level I Normal 42 gunung, Level II Waspada 24 gunung, Level III Siaga 3 gunung, Level IV Awas 0 gunung. Ketuk untuk detail." |
| Tutup legenda        | "Tutup legenda"                                                 |
| Marker               | "Gunung Kelimutu, Level I (Normal). Ketuk untuk detail."        |
| Klaster              | "12 gunung, level tertinggi Level II (Waspada). Ketuk untuk memperbesar." |
| Tutup sheet          | "Tutup detail Gunung Kelimutu"                                  |
| Ciutkan sheet        | "Ciutkan detail"                                                |
| Bagikan              | "Bagikan status Gunung Kelimutu"                                |
| Muat ulang (pita)    | "Muat ulang data gunung"                                        |
| Wordmark             | "LOKA"                                                          |
```
Ikon dekoratif (kontur, ikon di dalam tombol yang sudah berlabel teks): `aria-hidden="true"`.

### 11.3 Urutan tab

1. Link lewati: "Lewati ke fitur" (muncul saat fokus, lompat ke bar fitur).
2. Hamburger.
3. Chip legenda.
4. Zoom +, zoom -.
5. Marker dan klaster (urut level tertinggi dulu, lalu nama A-Z, sesuai urutan tambah ke peta).
6. Sheet (kalau terbuka; fokus otomatis pindah ke judul sheet saat dibuka).
7. Bar fitur: MDPL, Kata Siapa, Pijak.
8. Strip: link OSM.

Urutan di PC (21): link lewati, hamburger, chip legenda, zoom, Cari/Input, daftar (satu tab stop, pindah baris dengan panah), isi detail di panel, marker, bar fitur, link strip.

Di DOM, urutan elemen ditulis sesuai urutan di atas (bukan diatur dengan `tabindex` positif).

### 11.4 Ukuran sentuh

- Semua target minimal 48x48. Elemen yang visualnya lebih kecil (marker 32x24, link strip tinggi 16, aksi toast 32) diperluas area sentuhnya lewat kotak transparan atau `::before`.
- Jarak antar target minimal 8 (contoh: legenda ke zoom 8, tombol di sheet 8).

### 11.5 Mode satu tangan

- Semua aksi yang sering ada di zona mudah (5.5).
- Sheet bisa ditutup dengan: swipe bawah, ketuk peta, tombol X. Dua cara pertama tidak butuh jempol sampai atas.
- Bar fitur di y 656-720: terjangkau jempol kanan dan kiri.
- Menu dan zoom sengaja di atas karena jarang dipakai. Pinch zoom tetap aktif sebagai alternatif tombol zoom.

### 11.6 Terbaca di bawah sinar matahari

- Teks penting (nama gunung, level, waktu) minimal 7:1. Nama gunung 16,02:1, nama level di papan status 13,61:1, waktu di strip baris 1 16,02:1.
- Bobot 400 hanya untuk keterangan (isi 16, kecil 14, catatan 12), selalu dengan warna minimal 5,39:1 (aturan di 4.3). Nama, level, dan angka selalu 800.
- Tidak ada teks di atas peta langsung. Semua teks ada di wadah zaitun-50 atau zaitun-900.
- Marker pakai stroke 2px zaitun-900 supaya Level II kuning tetap kelihatan di peta terang.
- Uji dengan browser zoom 200% dan setelan huruf besar: strip boleh jadi lebih tinggi (rem), bar dan kontrol tidak boleh tumpang tindih; kalau tumpang tindih, sheet ringkas berubah jadi penuh (scroll).

### 11.7 Lain-lain

- `<html lang="id">`.
- Perubahan status data (offline, data lama) diumumkan sekali lewat `role="status"`.
- Jangan pakai `title` sebagai satu-satunya label.

### 11.8 Keyboard (PC)

Pintasan di 21.5: "/" cari, Esc tutup, "+" dan "-" zoom, panah atas/bawah di daftar, Enter pilih. Pintasan satu huruf tidak aktif saat fokus di kolom teks, dan semua pintasan dijelaskan di Panduan penggunaan.

---

## 12. Copywriting

### 12.1 Nada

Seperti petugas pos pendakian yang kenal kamu: singkat, jelas, tidak menggurui, tidak bercanda soal bahaya. Kalimat aktif, kata "kamu". Pola wajib untuk status: fakta dulu, lalu langkah berikutnya.

### 12.2 Aturan tidak membuat panik

1. Tidak menafsirkan status. Kata yang dilarang muncul dari LOKA: "aman", "tidak aman", "berbahaya", "dibuka", "ditutup", "boleh didaki", "jangan mendaki". Kalau kata itu ada di teks resmi dari data MAGMA, tampilkan apa adanya di bagian "Keterangan resmi" dan beri tanda bahwa itu dari sumber.
2. Tidak ada tanda seru di teks status.
3. Tidak ada kata yang menenangkan berlebihan: "tenang saja", "jangan khawatir".
4. Selalu sebut waktu data.
5. Nama level selalu lengkap pada penyebutan pertama: "Level II (Waspada)", bukan "Waspada" saja atau "Level 2".
6. Error dan offline: bilang apa yang terjadi, apa yang masih bisa dipakai, lalu apa yang bisa dilakukan.

### 12.3 Daftar teks UI

```
| Tempat                     | Teks                                                                 |
|----------------------------|----------------------------------------------------------------------|
| Bar fitur                  | MDPL / Kata Siapa / Pijak                                            |
| Sublabel segera            | Segera                                                               |
| Sheet Segera Kata Siapa    | LOKA: Kata Siapa / Dari kata ke data. / Untuk sekarang, pakai MDPL dulu. / [Kembali ke MDPL] |
| Sheet Segera Pijak         | LOKA: Pijak / Bijak sebelum berpijak. / Untuk sekarang, pakai MDPL dulu. / [Kembali ke MDPL] |
| Menu                       | Cari gunung / Panduan penggunaan / Tampilan / Lokasi dan notifikasi / Sumber data dan lisensi / Hapus data saya |
| Legenda                    | LEVEL AKTIVITAS / Level I (Normal) 42 gunung / ... / Level IV (Awas) 0 gunung |
| Sheet ringkas              | Gunung Kelimutu / Kabupaten Ende, NTT · 1.639 mdpl / Level I (Normal) / Data 12 Des 2026 01.26 WIB / Cek lagi sebelum berangkat. / [Lihat detail] |
| Sheet penuh                | DATA / Ketinggian / Wilayah / Status / Waktu data / Sumber / KETERANGAN RESMI / [Sumber di MAGMA] / [Bagikan] |
| Teks bagikan               | Gunung Kelimutu: Level I (Normal), data MAGMA Indonesia 12 Des 2026 01.26 WIB. Cek lagi sebelum berangkat. Bukan kanal peringatan resmi PVMBG. |
| Strip                      | MAGMA Indonesia, PVMBG · 12 Des 2026 01.26 WIB / Bukan kanal peringatan resmi PVMBG / © OpenStreetMap contributors (ODbL) |
| Loading                    | Memuat data gunung api dari MAGMA Indonesia...                       |
| Loading lama (8 detik)     | Masih memuat. Sinyal lemah bisa bikin ini lebih lama.                |
| Kosong                     | Belum ada data gunung dari MAGMA Indonesia saat ini. / Coba muat ulang beberapa menit lagi. / [Muat ulang] |
| Error                      | Data gunung belum termuat. / Cek koneksi internet, lalu coba lagi. / [Coba lagi] |
| Offline                    | Kamu sedang offline. Ini data simpanan 12 Des 2026 01.26 WIB.        |
| Data lama                  | Data 12 Des 2026 01.26 WIB, lebih dari 6 jam lalu. Muat ulang sebelum berangkat. |
| Toast lokasi ditolak       | Lokasi tidak diizinkan. Peta tetap bisa dipakai. [Atur]              |
| Toast tersalin             | Teks status tersalin.                                                |
| Dialog hapus               | Hapus data LOKA di HP ini? / Lokasi tersimpan, pengaturan notifikasi dan data simpanan akan dihapus. Ini tidak bisa dibatalkan. / [Batal] [Hapus data] |
| Toast setelah hapus        | Data LOKA di HP ini sudah dihapus.                                   |
| Sheet Tampilan             | TAMPILAN / Otomatis (Sekarang: Normal) / Hemat: Peta lebih ringan, tanpa animasi. Untuk HP lama atau sinyal lemah. / Normal / Penuh: Efek lengkap. Untuk PC atau HP yang kencang. / [Simpan dan muat ulang] |
| Panel PC                   | Gunung api / LEVEL III (SIAGA) · 3 / [<- Daftar] / RIWAYAT LAPORAN / [Lihat di MAGMA] |
| Cari                       | placeholder: Cari nama gunung / label tersembunyi: Cari gunung       |
| Cari tanpa hasil           | Tidak ada gunung bernama "xyz". / Coba nama lain atau hapus pencarian. / [Hapus pencarian] |
| Toast tautan               | Tautan tersalin.                                                     |
| Panduan: keyboard          | Di PC: tekan / untuk mencari, panah atas dan bawah untuk memilih di daftar, Enter untuk membuka, Esc untuk menutup, + dan - untuk zoom. |
| Papan Padat baris 3 (L4)   | Offline, data simpanan. / Lebih dari 6 jam lalu.                     |
| Tagline MDPL (panduan)     | LOKA: MDPL - Mendaki Dengan Perasaan Lega. Lega karena tahu, bukan karena dijamin aman. |
```

### 12.4 Contoh sebelum dan sesudah

Kolom "sebelum" adalah contoh gaya yang dihindari, bukan kutipan dari UI sekarang (repo tidak terlihat).

```
| Sebelum (gaya yang dihindari)                  | Sesudah                                                       |
|------------------------------------------------|---------------------------------------------------------------|
| Gunung Kelimutu aman untuk didaki!             | Level I (Normal). Cek lagi sebelum berangkat.                 |
| WASPADA! Gunung ini berbahaya.                 | Level II (Waspada). Baca keterangan resmi sebelum berangkat.  |
| Status: 1                                      | Level I (Normal)                                              |
| Error 503. Gagal fetch data.                   | Data gunung belum termuat. Cek koneksi internet, lalu coba lagi. |
| Tidak ada koneksi internet.                    | Kamu sedang offline. Ini data simpanan 12 Des 2026 01.26 WIB. |
| Fitur tidak tersedia.                          | Untuk sekarang, pakai MDPL dulu.                              |
| Update terakhir: 2026-12-11T18:26:00Z          | Data 12 Des 2026 01.26 WIB                                    |
```

Format waktu: "12 Des 2026 01.26 WIB" (bulan singkatan 3 huruf, jam pakai titik, selalu WIB). Format angka: titik ribuan "1.639 mdpl".

---

## 13. Logo dan identitas (jawaban R07)

Semua usulan memakai League Spartan Bold (700) untuk huruf L, O, K (diubah ke outline di Figma), lalu satu bagian digambar ulang. Grid: tinggi huruf kapital 24 unit.

### 13.1 Usulan A: "Kawah" (dipilih)

Huruf A tanpa palang, puncaknya datar dengan takik kawah. Huruf lain normal.

```
 #       ###   #  #     /\/\
 #      #   #  # #     /    \
 #      #   #  ##     /  /\  \
 #      #   #  # #   /  /  \  \
 ####    ###   #  # /__/    \__\
```

Path huruf A (viewBox `0 0 24 24`):
```svg
<path d="M0 24 L8.5 0 H10 L12 3.5 L14 0 H15.5 L24 24 H18 L12 7.5 L6 24 Z" fill="currentColor"/>
```
- Ketebalan kaki di alas: 6 unit, disamakan dengan stem L League Spartan Bold di ukuran ini (cek visual di Figma, geser titik 6 dan 18 kalau perlu).
- Takik kawah: lebar 4 unit (10 ke 14), dalam 3,5 unit.
- Jarak A ke K: sama dengan jarak K ke O setelah kerning League Spartan (atur visual, kira-kira 2 unit).

### 13.2 Usulan B: "Kontur"

Huruf O diganti 3 cincin konsentris (stroke 2 unit, jarak antar cincin 2 unit), seperti puncak di peta topografi.

```svg
<g fill="none" stroke="currentColor" stroke-width="2">
  <ellipse cx="12" cy="12" rx="11" ry="11"/>
  <ellipse cx="12.5" cy="12.5" rx="7" ry="6.5"/>
  <ellipse cx="13" cy="13" rx="3" ry="2.5"/>
</g>
```
Kelemahan: di tinggi 16 (plakat), cincin dalam hilang jadi bercak. Bobot O jadi lebih ringan dari L dan K.

### 13.3 Usulan C: "Punggungan"

Wordmark LOKA normal, di bawahnya satu garis 2 unit yang mulai datar di bawah L lalu naik membentuk dua punggung gunung di bawah K dan A.

```svg
<path d="M0 30 H30 L42 26 L50 29 L62 24 L74 30 H96" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
```
Kelemahan: menambah tinggi logo 8 unit sehingga tidak muat di plakat 48 dengan ruang kosong 8. Garis di bawah teks juga sering dibaca sebagai link.

### 13.4 Kenapa A

1. Satu perubahan, tetap terbaca "LOKA" di tinggi 16 (diuji: huruf A tanpa palang masih dibaca A dalam konteks kata).
2. Bentuk A = bentuk marker (7.4). Logo dan peta pakai satu siluet, jadi identitas terbawa ke seluruh app tanpa ilustrasi tambahan.
3. Kawah langsung bilang "gunung api", bukan gunung biasa, sesuai data MAGMA.
4. Tidak menambah tinggi atau elemen terpisah.
5. Orisinal: digambar dari geometri sendiri, tidak mengambil logo pihak mana pun.

### 13.5 Turunan

- Wordmark plakat: tinggi 16, lebar 64, zaitun-900.
- Wordmark loading: tinggi 32, lebar 128.
- Ikon app (manifest PWA, 512x512): latar zaitun-700, radius 112 (maskable: isi di zona aman 80% tengah), siluet A-kawah zaitun-50 setinggi 256 di tengah, satu lingkaran "matahari" diameter 64 aksen #BC6C25 di kanan atas puncak (dekorasi, boleh oranye). Versi 192 dan ikon favicon 32 tanpa matahari.
- Larangan: wordmark tidak diberi gradien, bayangan, outline, atau warna level; A-kawah tidak dipakai sendirian sebagai pengganti tulisan LOKA di plakat.

---

## 14. Daftar revisi

```
| ID  | Masalah                                    | Bukti                                                        | Perbaikan                                                                 | Komponen                         | Prio |
|-----|--------------------------------------------|--------------------------------------------------------------|---------------------------------------------------------------------------|----------------------------------|------|
| R01 | Basemap terasa demo Leaflet                | Tile OSM penuh warna (hijau, kuning, biru pastel) bentrok dengan zaitun | Filter tile pane (7.1), latar peta zaitun-100, zoom awal 5, maxZoom 16 | Peta/Basemap                     | P0   |
| R02 | Semua kontrol pil 48 seragam               | Bobot visual sama untuk toggle, kontrol, aksi, info          | Tata bahasa bentuk (2): pil hanya bar fitur, kontrol radius 16, info tanpa wadah tombol | Plakat, Zoom, Legenda, Bar, Tombol | P0   |
| R03 | Jarak berantakan                           | 8/12/16 bercampur, padding atas 176, jarak tepi beda, radius bersarang tidak konsisten | Skala 8 (5.4), margin tunggal per lebar (5.1), padding fitBounds dihitung (5.3), tabel radius (5.6) | Semua                            | P0   |
| R04 | Legenda makan tempat, tabrakan di 320      | 4 chip bertumpuk, menabrak zoom di 320                        | Satu chip 272x48 (224 di 320), terbuka jadi popover 272x256 (8.4, 8.5)    | Legenda                          | P0   |
| R05 | Marker seragam dan menumpuk                | Lingkaran angka 24 sama semua, menumpuk di zoom jauh, belum ada klaster | Marker puncak 32x24 + stroke, klaster grid 48 tanpa plugin, zIndex per level (7.4, 7.5) | Marker, Klaster                  | P0   |
| R06 | Tiga fitur tersembunyi                     | Fitur hanya ada di menu                                      | Bar fitur di bawah, menu hanya utilitas (8.6, 8.2)                        | Bar, Menu                        | P0   |
| R07 | Logo lemah                                 | Wordmark tidak terasa gunung atau alam                       | Wordmark A-kawah (13), ikon app turunan                                   | Plakat, Loading, Ikon app        | P1   |
| R08 | Sheet dan popup standar                    | Kartu putih, tile info seragam, tanpa hierarki               | Sheet radius 24 dengan papan status + baris data, popup jadi label nama (8.8, 8.10, 8.12, 8.14) | Sheet, Label nama                | P1   |
| R09 | Tipografi kaku dan dingin                  | Kontras ukuran dan bobot kurang, 20/32 terlalu longgar       | Skala baru dengan bobot 400/600/800, letter-spacing negatif di ukuran besar, gaya kapital (4.3) | Semua teks                       | P1   |
| R10 | Gerak generik                              | Semua transisi sama                                          | Satu momen khas "kontur terbit", sisanya respons ketukan, reduced motion (10) | Sheet, Marker, Loading           | P2   |
| R11 | Berat di HP kelas bawah (v1.1)             | Filter, bayangan blur besar, 5 bobot font, animasi bersamaan di HP RAM 2-3 GB | Tier Hemat/Normal/Penuh, anggaran performa, service worker (19)            | Semua, Peta, SW                  | P0   |
| R12 | Sheet menutup peta di layar pendek (v1.1)  | 360x640 sisa 104, 320x568 sisa 16, landscape sheet keluar layar | Urutan pelepasan L1-L5 dan tata letak landscape (20)                   | Sheet, Bar, Legenda, Pita        | P0   |
| R13 | PC hanya HP yang dibesarkan (v1.1)         | Di layar lebar tidak ada daftar, cari, atau keyboard     | Panel daftar permanen, detail 2 kolom, tautan dalam, keyboard (21)         | Panel/Daftar, Cari, Daftar/Baris | P0-P2 |
```

Sengaja TIDAK diubah:
- Palet zaitun dan dua aksen oranye (nilai hex tetap).
- Empat warna level dan warna teksnya.
- Font: League Spartan hanya wordmark, Plus Jakarta Sans untuk sisanya.
- Leaflet 1.9.4 + tile OSM standar.
- Durasi dasar 120 / 200 / 320ms.
- Bayangan 2 tingkat (nilai sama).
- Nama fitur, tagline, dan isi menu hamburger.
- Line-height lama yang sudah kelipatan 8 (32/40, 24/32, 16/24, 14/24, 12/16).

---

## 15. Pemetaan ke kode

### 15.1 CSS custom properties

```css
:root {
  /* Primitif */
  --warna-zaitun-50: #FCFDF5;   /* oklch(0.991 0.011 112.4) */
  --warna-zaitun-100: #E9EDC9;  /* oklch(0.934 0.047 112.5) */
  --warna-zaitun-200: #D3D8B7;  /* oklch(0.870 0.044 114.3) */
  --warna-zaitun-300: #B4BA9C;  /* oklch(0.776 0.042 116.6) */
  --warna-zaitun-400: #949B7F;  /* oklch(0.676 0.041 118.9) */
  --warna-zaitun-500: #757D63;  /* oklch(0.576 0.040 121.5) */
  --warna-zaitun-600: #59614A;  /* oklch(0.479 0.037 123.4) */
  --warna-zaitun-700: #414833;  /* oklch(0.389 0.035 123.0) */
  --warna-zaitun-800: #2E3322;  /* oklch(0.311 0.030 121.5) */
  --warna-zaitun-900: #1D2114;  /* oklch(0.239 0.024 122.1) */
  --warna-aksen-dekor: #BC6C25;
  --warna-aksen-tombol: #B16217;
  --warna-dasar-putih: #FFFFFF;

  --warna-level-1-latar: #137738;  --warna-teks-di-level-1: var(--warna-zaitun-50);
  --warna-level-2-latar: #FBD530;  --warna-teks-di-level-2: var(--warna-zaitun-900);
  --warna-level-3-latar: #EC7C0E;  --warna-teks-di-level-3: var(--warna-zaitun-900);
  --warna-level-4-latar: #BB0916;  --warna-teks-di-level-4: var(--warna-zaitun-50);

  /* Semantik */
  --warna-permukaan-dasar: var(--warna-zaitun-50);
  --warna-permukaan-latar: var(--warna-zaitun-100);
  --warna-permukaan-gelap: var(--warna-zaitun-700);
  --warna-permukaan-gelap-tekan: var(--warna-zaitun-800);
  --warna-permukaan-terbalik: var(--warna-zaitun-900);
  --warna-teks-utama: var(--warna-zaitun-900);
  --warna-teks-redup: var(--warna-zaitun-600);
  --warna-teks-terbalik: var(--warna-zaitun-50);
  --warna-teks-terbalik-redup: var(--warna-zaitun-200);
  --warna-teks-di-aksi: var(--warna-dasar-putih);
  --warna-garis-halus: var(--warna-zaitun-200);
  --warna-garis-kuat: var(--warna-zaitun-300);
  --warna-garis-marker: var(--warna-zaitun-900);
  --warna-aksi-utama: var(--warna-aksen-tombol);
  --warna-aksi-tegas: var(--warna-zaitun-700);
  --warna-fokus-cincin: var(--warna-zaitun-900);
  --warna-fokus-cincin-terbalik: var(--warna-zaitun-50);
  --warna-dekor-aksen: var(--warna-aksen-dekor);
  --warna-scrim: rgb(29 33 20 / 0.24);
  --warna-tekan-overlay: rgb(29 33 20 / 0.16);
  --warna-lapis: #1D2114;            /* warna overlay hover/tekan, opacity diatur terpisah */
  --lapis-hover-terang: 0.08;  --lapis-tekan-terang: 0.16;
  --lapis-hover-gelap: 0.24;   --lapis-tekan-gelap: 0.40;

  /* Jarak */
  --jarak-8: 8px;   --jarak-16: 16px;  --jarak-24: 24px;  --jarak-32: 32px;
  --jarak-40: 40px; --jarak-48: 48px;  --jarak-56: 56px;  --jarak-64: 64px;
  --jarak-tepi: var(--jarak-16);  /* 24px di >= 768 */

  /* Radius */
  --radius-8: 8px;  --radius-16: 16px;  --radius-24: 24px;  --radius-32: 32px;  --radius-pil: 999px;

  /* Bayangan */
  --bayang-1: 0 2px 8px rgb(29 33 20 / 0.12);
  --bayang-2: 0 8px 24px rgb(29 33 20 / 0.20);
  --bayang-hemat: 0 1px 4px rgb(29 33 20 / 0.16);

  /* Layer */
  --lapis-kontrol: 100; --lapis-bar: 200; --lapis-sheet: 300; --lapis-scrim: 400;
  --lapis-strip: 500; --lapis-popover: 600; --lapis-toast: 700; --lapis-dialog: 800;

  /* Gerak */
  --gerak-tekan: 120ms;  --gerak-isi: 120ms;  --gerak-popup: 200ms;
  --gerak-sheet: 320ms;  --gerak-sheet-tutup: 200ms;  --gerak-khas: 480ms;
  --gerak-khas-pan: 320ms;
  --kurva-standar: cubic-bezier(0.2, 0, 0, 1);
  --kurva-keluar: cubic-bezier(0.3, 0, 1, 1);
  --kurva-tekan: cubic-bezier(0.3, 0, 0.3, 1);

  /* Ukuran panel */
  --lebar-panel: 400px;  --lebar-panel-2-kolom: 800px;  --lebar-panel-landscape: 320px;

  /* Tipografi */
  --font-teks: "Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --bobot-biasa: 400;  --bobot-tebal: 600;  --bobot-pekat: 800;
}
@media (min-width: 768px) {
  :root { --jarak-tepi: var(--jarak-24); }
}
```

Kalau repo sudah memakai oklch di CSS, boleh tetap oklch di primitif. Nilai oklch ada di komentar dan di tabel 3.1. Hex tetap jadi acuan Figma.

### 15.2 Pola nama kelas

Pola: `blok__elemen--varian`, bahasa Indonesia, huruf kecil, tanda hubung. State dari JS memakai atribut `data-keadaan`, bukan kelas, supaya CSS-nya rapi.

```
| Komponen         | Blok              | Contoh elemen / varian                                         |
|------------------|-------------------|----------------------------------------------------------------|
| Plakat atas      | .plakat           | .plakat__menu, .plakat__wordmark                               |
| Popover menu     | .menu-utilitas    | .menu-utilitas__item, .menu-utilitas__pemisah                  |
| Zoom             | .kontrol-zoom     | .kontrol-zoom__tombol                                          |
| Legenda          | .legenda          | .legenda__tile, .legenda__tile--level-2, .legenda__panel       |
| Bar fitur        | .bar-fitur        | .bar-fitur__segmen, .bar-fitur__segmen--segera                 |
| Strip            | .strip-sumber     | .strip-sumber__baris                                           |
| Sheet            | .sheet            | .sheet--gunung, .sheet--segera, .sheet__judul, .sheet__aksi    |
| Papan status     | .papan-status     | .papan-status__tile, .papan-status__nama                       |
| Baris data       | .baris-data       | .baris-data__label, .baris-data__nilai                         |
| Badge            | .badge-level      | .badge-level--1 sampai --4                                     |
| Tombol           | .tombol           | .tombol--utama, --tegas, --sekunder, --ghost, --ikon           |
| Marker           | .marker-gunung    | .marker-gunung--level-1, .marker-gunung--terpilih              |
| Klaster          | .klaster          | .klaster__tile, .klaster__jumlah                               |
| Toast            | .toast            | -                                                              |
| Pita             | .pita-status      | .pita-status--offline, --lama                                  |
| Kontur           | .kontur           | .kontur__garis                                                 |
| Panel PC         | .panel-daftar     | .panel-daftar__kepala, .panel-daftar--detail, .panel-daftar--2-kolom |
| Cari             | .cari             | .cari__input, .cari__hapus                                     |
| Baris daftar     | .daftar-baris     | .daftar-baris--terpilih, .daftar-baris--aktif                  |
| Judul kelompok   | .daftar-kelompok  | .daftar-kelompok--level-3                                      |
| Pilihan tampilan | .pilihan-tampilan | .pilihan-tampilan__opsi                                        |
| Varian padat     | .papan-status--padat, .sheet--padat | -                                            |
| Overlay tekan    | .dapat-ditekan    | .dapat-ditekan--gelap (bar, tombol tegas, baris terpilih)      |
| Teks             | .t-...            | .t-judul, .t-catatan, dst (4.3)                                |
```
Contoh state: `<div class="sheet sheet--gunung" data-keadaan="ringkas">` dengan nilai `tertutup | ringkas | penuh`.

Atribut global di `<html>`: `data-tier="hemat | normal | penuh"` dan `data-tampilan="otomatis | hemat | normal | penuh"` (diisi skrip 19.2).

### 15.3 Urutan penerapan yang aman (v1.1)

Tiap langkah bisa di-commit sendiri dan app tetap jalan. Label prioritas ikut 19-21.

1. P0 `tokens.css`: tempel 15.1. Belum mengubah tampilan.
2. P0 Skrip tier (19.2) inline di `<head>`. Belum ada CSS yang memakainya, jadi aman.
3. P0 Font: 3 file woff2 + `@font-face` (4.6), hapus League Spartan dan bobot lain. Ukur ukurannya.
4. P0 Tipografi: kelas `.t-*`.
5. P0 Strip sumber + matikan `attributionControl`.
6. P0 Basemap per tier (15.4) + opsi tile per tier (19.3).
7. P0 Bar fitur, menu jadi utilitas.
8. P0 Plakat + zoom kustom, legenda.
9. P0 Marker puncak + klaster grid (sel per tier).
10. P0 Sheet gunung + papan status + baris data + tombol, lalu varian Padat dan aturan layar pendek (20.2).
11. P0 Bayangan dan gerak per tier (15.4).
12. P0 Service worker: app shell + respons API, pita offline/data lama.
13. P0 Ukur anggaran (19.8) di profil uji. Potong dari bawah kalau lewat.
14. P0 PC: panel daftar + cari + detail 1 kolom (21.2, 21.3).
15. P1 Landscape (20.5), menu Tampilan (19.9), cache tile.
16. P1 PC: detail 2 kolom, tautan dalam, hover, keyboard.
17. P1 Sheet Segera, toast, state kosong/error, loading, wordmark, ikon app.
18. P2 Momen khas lengkap di Penuh, cari di HP lewat menu.

### 15.4 CSS per tier

```css
/* Bayangan: Normal adalah dasar */
.plakat, .kontrol-zoom, .legenda, .bar-fitur, .sheet, .menu-utilitas,
.toast, .pita-status, .panel-daftar { box-shadow: var(--bayang-1); }

[data-tier="penuh"] :is(.bar-fitur, .sheet, .panel-daftar, .menu-utilitas, .legenda__panel, .toast) {
  box-shadow: var(--bayang-2);
}
[data-tier="hemat"] :is(.plakat, .kontrol-zoom, .legenda, .sheet, .menu-utilitas, .panel-daftar) {
  box-shadow: var(--bayang-hemat);
  border: 1px solid var(--warna-garis-kuat);
}
[data-tier="hemat"] :is(.bar-fitur, .toast, .pita-status) { box-shadow: var(--bayang-hemat); }

/* Basemap */
.leaflet-container { background: var(--warna-permukaan-latar); }
.leaflet-tile-pane { filter: grayscale(0.85) sepia(0.35) hue-rotate(15deg) contrast(0.92) brightness(1.02); }
[data-tier="hemat"] .leaflet-tile-pane { filter: none; opacity: 0.85; }

/* Gerak */
[data-tier="hemat"]  { --gerak-tekan: 0ms; --gerak-popup: 120ms; --gerak-sheet: 200ms; --gerak-khas-pan: 0ms; --gerak-khas: 0ms; }
[data-tier="normal"] { --gerak-khas: 0ms; }
[data-tier="hemat"] .dapat-ditekan:active { transform: none; }

/* Hover dan tekan lewat overlay (hanya opacity yang berubah) */
.dapat-ditekan { position: relative; }
.dapat-ditekan::after {
  content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  background: var(--warna-lapis); opacity: 0;
  transition: opacity var(--gerak-tekan) var(--kurva-tekan);
}
@media (hover: hover) { .dapat-ditekan:hover::after { opacity: var(--lapis-hover-terang); } }
.dapat-ditekan:active::after { opacity: var(--lapis-tekan-terang); }
@media (hover: hover) { .dapat-ditekan--gelap:hover::after { opacity: var(--lapis-hover-gelap); } }
.dapat-ditekan--gelap:active::after { opacity: var(--lapis-tekan-gelap); }
.dapat-ditekan:active { transform: scale(0.96); transition: transform var(--gerak-tekan) var(--kurva-tekan); }

/* Reduced motion tetap menang walau tier dipilih manual */
@media (prefers-reduced-motion: reduce) {
  :root { --gerak-tekan: 0ms; --gerak-popup: 0ms; --gerak-sheet: 0ms; --gerak-khas-pan: 0ms; --gerak-khas: 0ms; }
}
```

---

## 16. Lampiran A: tokens.json

Versi 1.1 (token baru: warna/lapis/*, ukuran/*, gerak/khas-pan, gerak/hemat-sheet, tipe/bobot/*, tier/basemap-opacity-hemat, warna/daftar/*, warna/input/*). Siap dimasukkan ke Figma Variables (manual atau lewat plugin import variabel). Dua koleksi: "Primitif" dan "Semantik", masing-masing satu mode "Default". Semua warna hex. Jarak, radius, durasi gerak, ukuran dan tinggi baris tipe sebagai number. Field `alias` di Semantik menunjuk variabel Primitif yang harus dihubungkan (di Figma: klik nilai, pilih variabel, jangan ketik hex). Nilai hex di Semantik tetap ditulis sebagai cadangan kalau alias gagal.

```json
{
  "$catatan": "Versi 1.1. Untuk Figma Variables. Warna hex (8 digit = dengan alpha), jarak, radius, ukuran, durasi dan bobot sebagai number. Field alias = nama variabel Primitif yang harus dihubungkan (Figma: Create alias).",
  "koleksi": [
    {
      "nama": "Primitif",
      "mode": ["Default"],
      "variabel": [
        {"name": "warna/zaitun/50", "type": "COLOR", "value": "#FCFDF5"},
        {"name": "warna/zaitun/100", "type": "COLOR", "value": "#E9EDC9"},
        {"name": "warna/zaitun/200", "type": "COLOR", "value": "#D3D8B7"},
        {"name": "warna/zaitun/300", "type": "COLOR", "value": "#B4BA9C"},
        {"name": "warna/zaitun/400", "type": "COLOR", "value": "#949B7F"},
        {"name": "warna/zaitun/500", "type": "COLOR", "value": "#757D63"},
        {"name": "warna/zaitun/600", "type": "COLOR", "value": "#59614A"},
        {"name": "warna/zaitun/700", "type": "COLOR", "value": "#414833"},
        {"name": "warna/zaitun/800", "type": "COLOR", "value": "#2E3322"},
        {"name": "warna/zaitun/900", "type": "COLOR", "value": "#1D2114"},
        {"name": "warna/aksen/dekor", "type": "COLOR", "value": "#BC6C25"},
        {"name": "warna/aksen/tombol", "type": "COLOR", "value": "#B16217"},
        {"name": "warna/dasar/putih", "type": "COLOR", "value": "#FFFFFF"},
        {"name": "warna/lapis/hover-terang", "type": "COLOR", "value": "#1D211414"},
        {"name": "warna/lapis/tekan-terang", "type": "COLOR", "value": "#1D211429"},
        {"name": "warna/lapis/hover-gelap", "type": "COLOR", "value": "#1D21143D"},
        {"name": "warna/lapis/tekan-gelap", "type": "COLOR", "value": "#1D211466"},
        {"name": "warna/lapis/scrim", "type": "COLOR", "value": "#1D21143D"},
        {"name": "warna/level/1/latar", "type": "COLOR", "value": "#137738"},
        {"name": "warna/level/1/teks", "type": "COLOR", "value": "#FFFFFF"},
        {"name": "warna/level/2/latar", "type": "COLOR", "value": "#FBD530"},
        {"name": "warna/level/2/teks", "type": "COLOR", "value": "#272110"},
        {"name": "warna/level/3/latar", "type": "COLOR", "value": "#EC7C0E"},
        {"name": "warna/level/3/teks", "type": "COLOR", "value": "#26160E"},
        {"name": "warna/level/4/latar", "type": "COLOR", "value": "#BB0916"},
        {"name": "warna/level/4/teks", "type": "COLOR", "value": "#FFFFFF"},
        {"name": "jarak/8", "type": "FLOAT", "value": 8},
        {"name": "jarak/16", "type": "FLOAT", "value": 16},
        {"name": "jarak/24", "type": "FLOAT", "value": 24},
        {"name": "jarak/32", "type": "FLOAT", "value": 32},
        {"name": "jarak/40", "type": "FLOAT", "value": 40},
        {"name": "jarak/48", "type": "FLOAT", "value": 48},
        {"name": "jarak/56", "type": "FLOAT", "value": 56},
        {"name": "jarak/64", "type": "FLOAT", "value": 64},
        {"name": "radius/8", "type": "FLOAT", "value": 8},
        {"name": "radius/16", "type": "FLOAT", "value": 16},
        {"name": "radius/24", "type": "FLOAT", "value": 24},
        {"name": "radius/32", "type": "FLOAT", "value": 32},
        {"name": "radius/pil", "type": "FLOAT", "value": 999},
        {"name": "ukuran/320", "type": "FLOAT", "value": 320},
        {"name": "ukuran/376", "type": "FLOAT", "value": 376},
        {"name": "ukuran/400", "type": "FLOAT", "value": 400},
        {"name": "ukuran/800", "type": "FLOAT", "value": 800},
        {"name": "gerak/tekan", "type": "FLOAT", "value": 120},
        {"name": "gerak/isi", "type": "FLOAT", "value": 120},
        {"name": "gerak/popup", "type": "FLOAT", "value": 200},
        {"name": "gerak/sheet", "type": "FLOAT", "value": 320},
        {"name": "gerak/sheet-tutup", "type": "FLOAT", "value": 200},
        {"name": "gerak/khas", "type": "FLOAT", "value": 480},
        {"name": "gerak/khas-pan", "type": "FLOAT", "value": 320},
        {"name": "gerak/hemat-sheet", "type": "FLOAT", "value": 200},
        {"name": "gerak/loading", "type": "FLOAT", "value": 1200},
        {"name": "tipe/ukuran/tampilan", "type": "FLOAT", "value": 32},
        {"name": "tipe/tinggi-baris/tampilan", "type": "FLOAT", "value": 40},
        {"name": "tipe/ukuran/judul", "type": "FLOAT", "value": 24},
        {"name": "tipe/tinggi-baris/judul", "type": "FLOAT", "value": 32},
        {"name": "tipe/ukuran/subjudul", "type": "FLOAT", "value": 18},
        {"name": "tipe/tinggi-baris/subjudul", "type": "FLOAT", "value": 24},
        {"name": "tipe/ukuran/isi", "type": "FLOAT", "value": 16},
        {"name": "tipe/tinggi-baris/isi", "type": "FLOAT", "value": 24},
        {"name": "tipe/ukuran/kecil", "type": "FLOAT", "value": 14},
        {"name": "tipe/tinggi-baris/kecil", "type": "FLOAT", "value": 24},
        {"name": "tipe/ukuran/label", "type": "FLOAT", "value": 14},
        {"name": "tipe/tinggi-baris/label", "type": "FLOAT", "value": 16},
        {"name": "tipe/ukuran/catatan", "type": "FLOAT", "value": 12},
        {"name": "tipe/tinggi-baris/catatan", "type": "FLOAT", "value": 16},
        {"name": "tipe/ukuran/catatan-tebal", "type": "FLOAT", "value": 12},
        {"name": "tipe/tinggi-baris/catatan-tebal", "type": "FLOAT", "value": 16},
        {"name": "tipe/ukuran/kapital", "type": "FLOAT", "value": 12},
        {"name": "tipe/tinggi-baris/kapital", "type": "FLOAT", "value": 16},
        {"name": "tipe/ukuran/angka", "type": "FLOAT", "value": 12},
        {"name": "tipe/tinggi-baris/angka", "type": "FLOAT", "value": 16},
        {"name": "tipe/ukuran/angka-besar", "type": "FLOAT", "value": 24},
        {"name": "tipe/tinggi-baris/angka-besar", "type": "FLOAT", "value": 32},
        {"name": "tipe/bobot/biasa", "type": "FLOAT", "value": 400},
        {"name": "tipe/bobot/tebal", "type": "FLOAT", "value": 600},
        {"name": "tipe/bobot/pekat", "type": "FLOAT", "value": 800},
        {"name": "tier/basemap-opacity-hemat", "type": "FLOAT", "value": 0.85}
      ]
    },
    {
      "nama": "Semantik",
      "mode": ["Default"],
      "variabel": [
        {"name": "warna/permukaan/dasar", "type": "COLOR", "value": "#FCFDF5", "alias": "warna/zaitun/50"},
        {"name": "warna/permukaan/latar", "type": "COLOR", "value": "#E9EDC9", "alias": "warna/zaitun/100"},
        {"name": "warna/permukaan/gelap", "type": "COLOR", "value": "#414833", "alias": "warna/zaitun/700"},
        {"name": "warna/permukaan/gelap-tekan", "type": "COLOR", "value": "#2E3322", "alias": "warna/zaitun/800"},
        {"name": "warna/permukaan/terbalik", "type": "COLOR", "value": "#1D2114", "alias": "warna/zaitun/900"},
        {"name": "warna/teks/utama", "type": "COLOR", "value": "#1D2114", "alias": "warna/zaitun/900"},
        {"name": "warna/teks/redup", "type": "COLOR", "value": "#59614A", "alias": "warna/zaitun/600"},
        {"name": "warna/teks/terbalik", "type": "COLOR", "value": "#FCFDF5", "alias": "warna/zaitun/50"},
        {"name": "warna/teks/terbalik-redup", "type": "COLOR", "value": "#D3D8B7", "alias": "warna/zaitun/200"},
        {"name": "warna/teks/di-aksi", "type": "COLOR", "value": "#FFFFFF", "alias": "warna/dasar/putih"},
        {"name": "warna/garis/halus", "type": "COLOR", "value": "#D3D8B7", "alias": "warna/zaitun/200"},
        {"name": "warna/garis/kuat", "type": "COLOR", "value": "#B4BA9C", "alias": "warna/zaitun/300"},
        {"name": "warna/garis/marker", "type": "COLOR", "value": "#1D2114", "alias": "warna/zaitun/900"},
        {"name": "warna/aksi/utama", "type": "COLOR", "value": "#B16217", "alias": "warna/aksen/tombol"},
        {"name": "warna/aksi/tegas", "type": "COLOR", "value": "#414833", "alias": "warna/zaitun/700"},
        {"name": "warna/fokus/cincin", "type": "COLOR", "value": "#1D2114", "alias": "warna/zaitun/900"},
        {"name": "warna/fokus/cincin-terbalik", "type": "COLOR", "value": "#FCFDF5", "alias": "warna/zaitun/50"},
        {"name": "warna/dekor/aksen", "type": "COLOR", "value": "#BC6C25", "alias": "warna/aksen/dekor"},
        {"name": "warna/status/level-1/latar", "type": "COLOR", "value": "#137738", "alias": "warna/level/1/latar"},
        {"name": "warna/status/level-1/teks", "type": "COLOR", "value": "#FFFFFF", "alias": "warna/level/1/teks"},
        {"name": "warna/status/level-2/latar", "type": "COLOR", "value": "#FBD530", "alias": "warna/level/2/latar"},
        {"name": "warna/status/level-2/teks", "type": "COLOR", "value": "#272110", "alias": "warna/level/2/teks"},
        {"name": "warna/status/level-3/latar", "type": "COLOR", "value": "#EC7C0E", "alias": "warna/level/3/latar"},
        {"name": "warna/status/level-3/teks", "type": "COLOR", "value": "#26160E", "alias": "warna/level/3/teks"},
        {"name": "warna/status/level-4/latar", "type": "COLOR", "value": "#BB0916", "alias": "warna/level/4/latar"},
        {"name": "warna/status/level-4/teks", "type": "COLOR", "value": "#FFFFFF", "alias": "warna/level/4/teks"},
        {"name": "jarak/tepi-hp", "type": "FLOAT", "value": 16, "alias": "jarak/16"},
        {"name": "jarak/tepi-lebar", "type": "FLOAT", "value": 24, "alias": "jarak/24"},
        {"name": "jarak/dalam", "type": "FLOAT", "value": 8, "alias": "jarak/8"},
        {"name": "jarak/panel", "type": "FLOAT", "value": 16, "alias": "jarak/16"},
        {"name": "jarak/seksi", "type": "FLOAT", "value": 24, "alias": "jarak/24"},
        {"name": "ukuran/sentuh", "type": "FLOAT", "value": 48, "alias": "jarak/48"},
        {"name": "ukuran/bar", "type": "FLOAT", "value": 64, "alias": "jarak/64"},
        {"name": "radius/kontrol", "type": "FLOAT", "value": 16, "alias": "radius/16"},
        {"name": "radius/popover", "type": "FLOAT", "value": 24, "alias": "radius/24"},
        {"name": "radius/panel", "type": "FLOAT", "value": 24, "alias": "radius/24"},
        {"name": "radius/badge", "type": "FLOAT", "value": 8, "alias": "radius/8"},
        {"name": "radius/toggle", "type": "FLOAT", "value": 999, "alias": "radius/pil"},
        {"name": "warna/permukaan/scrim", "type": "COLOR", "value": "#1D21143D", "alias": "warna/lapis/scrim"},
        {"name": "warna/daftar/terpilih", "type": "COLOR", "value": "#414833", "alias": "warna/zaitun/700"},
        {"name": "warna/daftar/terpilih-teks", "type": "COLOR", "value": "#FCFDF5", "alias": "warna/zaitun/50"},
        {"name": "warna/daftar/terpilih-redup", "type": "COLOR", "value": "#D3D8B7", "alias": "warna/zaitun/200"},
        {"name": "warna/input/garis", "type": "COLOR", "value": "#B4BA9C", "alias": "warna/zaitun/300"},
        {"name": "warna/input/garis-hover", "type": "COLOR", "value": "#757D63", "alias": "warna/zaitun/500"},
        {"name": "ukuran/baris-daftar", "type": "FLOAT", "value": 56, "alias": "jarak/56"},
        {"name": "ukuran/panel", "type": "FLOAT", "value": 400, "alias": "ukuran/400"},
        {"name": "ukuran/panel-2-kolom", "type": "FLOAT", "value": 800, "alias": "ukuran/800"},
        {"name": "ukuran/panel-landscape", "type": "FLOAT", "value": 320, "alias": "ukuran/320"},
        {"name": "ukuran/kolom-detail", "type": "FLOAT", "value": 376, "alias": "ukuran/376"},
        {"name": "radius/input", "type": "FLOAT", "value": 16, "alias": "radius/16"}
      ]
    }
  ]
}
```

---

## 17. Lampiran B: rencana pembuatan Figma

### 17.1 Page

```
| Page                    | Isi                                                                     |
|-------------------------|-------------------------------------------------------------------------|
| 00 Sampul               | judul, versi, tanggal, link ke DESIGN.md, daftar perubahan              |
| 01 Fondasi              | swatch warna (terikat variabel), contoh tipe, skala jarak, radius, bayangan, tabel kontras |
| 02 Logo                 | 3 usulan wordmark, versi terpilih, ikon app 512/192/32, aturan ruang kosong |
| 03 Ikon                 | set ikon 24 (stroke 2)                                                  |
| 04 Komponen             | semua component set dari 17.3                                           |
| 05 Layar HP             | frame 360x800 dan 390x844                                               |
| 06 Layar Tablet Desktop | frame 768x1024 dan 1280x800                                             |
| 07 Prototype            | alur: pilih gunung, buka menu, buka legenda, ketuk Segera, offline       |
| 99 Arsip                | screenshot UI lama untuk perbandingan (R01-R10)                         |
```

### 17.2 Frame

Nama frame: `{Perangkat}/{Nomor} {Layar}`.

```
| Frame                         | Ukuran    | Layar (bagian 9)        |
|-------------------------------|-----------|-------------------------|
| HP360/01 Peta awal            | 360x800   | 9.1                     |
| HP360/01h Peta awal Hemat     | 360x800   | 9.1 + tier Hemat (19.3) |
| HP360/02 Gunung terpilih      | 360x800   | 9.2                     |
| HP360/02h Gunung terpilih Hemat | 360x800 | 9.2 + tier Hemat        |
| HP360/02b Gunung terpilih penuh | 360x800 | 9.2 varian penuh        |
| HP360/03 Menu terbuka         | 360x800   | 9.3 (menu 320)          |
| HP360/04 Legenda terbuka      | 360x800   | 9.4                     |
| HP360/05 Segera Kata Siapa    | 360x800   | 9.5                     |
| HP360/06 Offline              | 360x800   | 9.6                     |
| HP360/06b Data lama + sheet   | 360x800   | 9.6 dengan sheet        |
| HP360/07 Loading awal         | 360x800   | 9.7                     |
| HP360/08 Error                | 360x800   | 8.18                    |
| HP360/09 Dialog hapus         | 360x800   | 8.20                    |
| HP360/10 Tampilan             | 360x800   | 19.9                    |
| HP360/11 Cari gunung (P2)     | 360x800   | 21.6                    |
| HP390/01 sampai 07            | 390x844   | sama, aturan 9.8        |
| HP360x640/01 Peta awal        | 360x640   | 9.1 di tinggi 640       |
| HP360x640/02 Gunung terpilih  | 360x640   | 20.6 (L1 + L2)          |
| HP360x640/03 Terpilih + offline | 360x640 | 20.2 L4                 |
| HP320x568/01 Peta awal        | 320x568   | legenda 224, strip 80   |
| HP320x568/02 Gunung terpilih  | 320x568   | 20.6 (L1 + L2 + L3)     |
| HP640x360/01 Landscape peta awal | 640x360 | 20.5                   |
| HP640x360/02 Landscape terpilih  | 640x360 | 20.5                   |
| Tablet/01 Peta awal           | 768x1024  | 9.9                     |
| Tablet/02 Gunung terpilih     | 768x1024  | 9.9                     |
| PC1024/01 Daftar              | 1024x768  | 21.7                    |
| PC1024/02 Detail 1 kolom      | 1024x768  | 21.2                    |
| PC1280/01 Daftar              | 1280x800  | 21.7                    |
| PC1280/02 Detail 2 kolom      | 1280x800  | 21.4, 21.7              |
| PC1280/03 Cari tanpa hasil    | 1280x800  | 21.3                    |
| PC1440/01 Daftar              | 1440x900  | 21.7                    |
| PC1440/02 Detail 2 kolom      | 1440x900  | 21.7                    |
```

Frame "HP320/01 Cek sempit" dari v1.0 dihapus, diganti HP320x568/01 dan /02.

Isi peta di frame: screenshot tile OSM asli (zoom 5 Indonesia dan zoom 9 sekitar Flores) yang sudah diberi filter 7.1 lewat browser, ditempel sebagai gambar dan dikunci di layer paling bawah bernama "Peta (screenshot)". Jangan menggambar peta palsu.

Setiap frame layar: layout grid 4 kolom, margin 16 (HP) / 24 (lebar), gutter 16, plus grid baris 8.

### 17.3 Komponen

Pola nama: `Komponen/Varian` di nama layer; varian diatur lewat properti component set.

```
| Component set     | Properti variant                                       | Auto layout                                   | Ukuran          |
|-------------------|--------------------------------------------------------|-----------------------------------------------|-----------------|
| Ikon              | Nama = menu, tutup, plus, minus, chevron-bawah, chevron-atas, jam, bagikan, tautan-luar, panduan, lokasi, info, hapus | - (frame 24) | 24x24 |
| Wordmark          | Ukuran = 16, 32; Warna = Gelap, Terang                 | -                                             | 64x16 / 128x32  |
| Tombol            | Varian = Utama, Tegas, Sekunder, Ghost, Ikon, IkonGaris; Keadaan = Default, Pressed, Fokus, Nonaktif, Memuat; Latar = Terang, Gelap | horizontal, gap 8, padding 0/24 (Ghost 0/16, Ikon 0), tengah | tinggi 48, lebar hug (Ikon 48) |
| Badge/Level       | Level = 1, 2, 3, 4; Isi = Pendek, Lengkap              | horizontal, padding 0/8, tengah               | tinggi 24       |
| TileLevel         | Level = 1-4; Ukuran = 40x32, 32x32, 48x48; Isi = Romawi, RomawiJumlah | horizontal, tengah, padding 0          | sesuai ukuran   |
| Plakat            | Keadaan = Default, Pressed, Fokus, Terbuka             | horizontal, gap 8, padding kanan 16           | 144x48          |
| Menu/Item         | Tipe = Biasa, Hapus; Keadaan = Default, Pressed, Fokus | horizontal, gap 16, padding 0/16              | fill x 48       |
| Menu              | -                                                      | vertikal, gap 0, padding 8                    | 280 x hug       |
| Zoom/Tombol       | Arah = Plus, Minus; Keadaan = Default, Pressed, Fokus, Nonaktif | tengah                               | 48x48           |
| Zoom              | -                                                      | vertikal, gap 0 (pemisah 1px absolut)         | 48x96           |
| Legenda           | Keadaan = Tertutup, Terbuka; Lebar = Normal, Sempit    | Tertutup: horizontal gap 8 padding 8. Terbuka: vertikal gap 0 padding 8 | 272x48 / 224x48 / 272x256 |
| Legenda/Baris     | Level = 1-4                                            | horizontal, gap 16, padding 8                 | fill x 48       |
| Bar/Segmen        | Keadaan = Aktif, Default, Segera, Pressed, Fokus       | vertikal, gap 0, tengah                       | fill x 48       |
| Bar               | Aktif = MDPL                                           | horizontal, gap 0, padding 8                  | fill x 64       |
| Strip             | Lebar = HP, HP320, Lebar; Keadaan = Normal, Memuat, Lama, Error | vertikal, gap 0, padding 8/16/8/16    | fill x 64/80/40 |
| PapanStatus       | Level = 1-4                                            | horizontal, gap 16, padding 8                 | fill x 64       |
| BarisData         | Terakhir = Ya, Tidak; Nilai = SatuBaris, DuaBaris      | horizontal, space between, padding 8/0        | fill x 48/64    |
| Sheet/Gunung      | Keadaan = Ringkas, Penuh, Memuat; Level = 1-4          | vertikal, gap 16, padding 16                  | 328 x 264 / 520 |
| Sheet/Segera      | Fitur = KataSiapa, Pijak                               | vertikal, gap 16, padding 16                  | 328x240         |
| Marker            | Level = 1-4; Keadaan = Normal, Terpilih, Fokus         | - (frame 48x48, visual di tengah)             | 48x48           |
| Klaster           | Level = 1-4                                            | horizontal, gap 0, padding 0                  | 56x32 (hit 64x48)|
| LabelNama         | -                                                      | horizontal, padding 0/8, tengah               | hug x 32        |
| Toast             | Aksi = Ada, Tidak                                      | horizontal, gap 8, padding 0/8/0/16           | fill x 48       |
| Pita              | Jenis = Offline, Lama, OfflineLama                     | horizontal, gap 8, padding 8/0/8/16           | fill x 48       |
| StateKartu        | Jenis = Kosong, Error                                  | vertikal, gap 16, padding 24, tengah          | 296 x hug       |
| Dialog/Hapus      | -                                                      | vertikal, gap 16, padding 24                  | 296 x hug       |
| Kontur            | Ukuran = 160x48, 160x64, 160x96, 96x64; Gerak = Diam, Tergambar | -                                    | sesuai ukuran   |
| Scrim             | -                                                      | -                                             | fill frame      |
| PapanStatus (tambahan v1.1) | Varian = Biasa, Padat                        | Padat: horizontal, gap 16, padding 8          | fill x 64 / 72  |
| Sheet/Gunung (tambahan v1.1) | Varian = Biasa, Padat                       | sama                                          | 264 / 232       |
| Sheet/Tampilan    | -                                                      | vertikal, gap 0, padding 16                   | 328 x 392       |
| Radio             | Keadaan = Mati, Pilih, Fokus                           | horizontal, gap 16, tengah vertikal           | fill x 48       |
| Cari/Input        | Keadaan = Default, Hover, Fokus, Berisi                | horizontal, gap 8, padding 0/0/0/16           | fill x 48       |
| Daftar/Baris      | Level = 1-4; Keadaan = Default, Hover, Aktif, Terpilih | horizontal, gap 16, padding 8                 | fill x 56       |
| Daftar/JudulKelompok | Level = 1-4                                         | horizontal, padding 8/8                       | fill x 32       |
| Panel/Daftar      | Keadaan = Daftar, Detail, Detail2Kolom, Kosong         | vertikal, gap 16, padding 16 (2 kolom: horizontal, gap 16) | 400 / 800 x fill |
| Strip (tambahan v1.1) | Lebar = Landscape                                  | vertikal, padding 8/16                        | fill x 48       |
```

Komponen yang punya bayangan (Plakat, Zoom, Legenda, Bar, Sheet, Menu, Toast, Pita, Panel/Daftar) diberi properti tambahan Tier = Hemat, Normal, Penuh, sesuai tabel 19.3.

Semua warna, jarak, padding, gap, dan radius di komponen diikat ke variabel Semantik (bukan Primitif, bukan hex manual). Khusus warna level di marker, tile, badge: ikat ke `warna/status/level-n/*`.

### 17.4 Text style dan effect style

Text style (nama = kolom pertama 4.3), dibuat dua set:
- `teks/hp/...` untuk 320-390 (nilai 360; untuk 320 cukup catatan di frame HP320).
- `teks/lebar/...` untuk 768 dan 1280 (tampilan 40/48, catatan 14/24; judul 28/32 dan subjudul 20/24 khusus desktop ditulis sebagai `teks/desktop/judul` dan `teks/desktop/subjudul`).
Semua: Plus Jakarta Sans bobot 400 (Regular), 600 (SemiBold), atau 800 (ExtraBold) saja, sesuai 4.3. Line-height dalam px (bukan %), letter-spacing dalam %: -2% (tampilan), -1% (judul, angka-besar), -0,5% (subjudul), 0,5% (label), 1% (catatan), 8% (kapital).

Effect style:
- `bayang/1`: drop shadow x 0, y 2, blur 8, spread 0, #1D2114 12%.
- `bayang/2`: drop shadow x 0, y 8, blur 24, spread 0, #1D2114 20%.
- `bayang/hemat`: drop shadow x 0, y 1, blur 4, spread 0, #1D2114 16% (dipakai bersama stroke 1px garis/kuat di komponen varian Tier=Hemat).

Fokus tidak dibuat effect style. Buat sebagai varian "Fokus" dengan stroke luar 2px `warna/fokus/cincin` di frame pembungkus yang melebar ke tiap sisi sebesar offset 2px ditambah stroke 2px. Ini bagian dari garis (E2).

### 17.5 Urutan kerja

1. Buat file "LOKA - Redesain HP", buat semua page 17.1.
2. Import variabel dari tokens.json ke koleksi Primitif dan Semantik. Hubungkan alias Semantik ke Primitif.
3. Pasang font Plus Jakarta Sans dan League Spartan. Buat text style 17.4.
4. Buat effect style bayang/1 dan bayang/2.
5. Page 01 Fondasi: swatch, contoh tipe, tabel kontras (salin dari 3.5).
6. Page 02 Logo: tulis "LOK" League Spartan Bold, Outline stroke/Flatten, gambar path A-kawah (13.1), rapikan jarak. Buat component Wordmark. Buat ikon app.
7. Page 03 Ikon: gambar 13 ikon 24 dengan stroke 2, ujung bulat, sudut bulat. Jadikan component set Ikon.
8. Komponen atom: TileLevel, Badge/Level, Tombol, Marker, Klaster, LabelNama, Kontur.
9. Komponen kontrol: Plakat, Zoom, Legenda (+Baris), Bar (+Segmen), Strip.
10. Komponen panel: PapanStatus, BarisData, Sheet/Gunung, Sheet/Segera, Menu (+Item), Toast, Pita, StateKartu, Dialog/Hapus.
11. Ambil screenshot peta terfilter dari browser (zoom 5 dan zoom 9), tempel ke frame.
12. Susun HP360/01 sampai 09 sesuai posisi 5.3. Cek tiap frame dengan checklist 9.12.
13. Duplikat ke HP390 dan HP320, sesuaikan aturan 9.8.
14. Susun Tablet dan Desktop.
15. Prototype: Smart Animate dengan easing "Standar" dan durasi dari 10.2 untuk alur pilih gunung (HP360/01 ke 02 ke 02b).
16. Varian tier: duplikat HP360/01 dan HP360/02 jadi versi Hemat (screenshot peta tanpa filter dengan opacity 0.85 di atas zaitun-100, komponen Tier=Hemat).
17. Layar pendek dan landscape: HP360x640, HP320x568, HP640x360 sesuai 20.
18. PC: komponen Cari/Input, Daftar/Baris, Daftar/JudulKelompok, Panel/Daftar, lalu frame PC1024, PC1280, PC1440 sesuai 21.7.
19. Prototype PC: klik baris daftar ke detail; tombol "<- Daftar" kembali. Catat pintasan keyboard di deskripsi frame (Figma tidak bisa mensimulasikan semuanya).
20. Review: semua layer terikat variabel (pakai fitur "Selection colors" dan cari nilai yang belum terikat), semua jarak kelipatan 8.

---

## 18. Asumsi dan pertanyaan terbuka

Asumsi yang saya pakai tanpa bertanya:
- File font Plus Jakarta Sans bisa diambil dari sumber resminya (OFL) lalu di-subset sendiri. Tidak ada font baru.
- PWA sudah punya manifest. Service worker ditulis manual tanpa library (Workbox atau sejenisnya dihitung dependensi baru).
- Data API MAGMA memberi: kode/ID gunung, nama, wilayah, ketinggian, level, waktu data. Field lain ditampilkan apa adanya.
- Keputusan v1.0 yang tetap: aksi sheet ringkas "Lihat detail" + "Bagikan"; tidak ada mode gelap untuk versi hackathon; tombol zoom tetap ada di HP.
- Kelimutu hanya data contoh untuk mockup.
- Header CORS tile OSM dicek dulu sebelum memakai `crossOrigin` (19.7).

Pertanyaan (maksimal 5), masing-masing dengan jawaban default yang saya pakai:

```
| No | Pertanyaan                                                                 | Default yang dipakai                                                   |
|----|----------------------------------------------------------------------------|------------------------------------------------------------------------|
| Q1 | Berapa lama data dianggap "lama"?                                           | 6 jam sejak waktu data. Satu konstanta di JS.                          |
| Q2 | Apakah API MAGMA punya teks keterangan resmi dan riwayat laporan per gunung?| Kalau ada, tampil apa adanya (KETERANGAN RESMI, RIWAYAT LAPORAN maks 5). Kalau tidak, bagian itu disembunyikan. |
| Q3 | Kode apa yang dipakai di tautan dalam #/gunung/<kode>?                      | Kode/ID gunung dari data MAGMA. Kalau tidak ada, slug nama: huruf kecil, tanpa "gunung", spasi jadi tanda hubung (contoh: kelimutu). |
| Q4 | Safari dan Firefox di PC otomatis dapat Normal, bukan Penuh. Oke?           | Oke. Pengguna bisa pilih Penuh sendiri di menu Tampilan.               |
| Q5 | Batas cache tile 300 dan umur 7 hari cukup?                                 | Cukup untuk satu area pendakian di beberapa zoom. Satu konstanta di service worker. |
```

---

## 19. Tingkat tampilan (tier): Hemat, Normal, Penuh

### 19.1 Prinsip

Semua fungsi inti ada di ketiga tier: lihat status semua gunung, pilih gunung, baca papan status, ganti fitur, baca strip sumber, pakai data simpanan saat offline. Tier hanya mengatur seberapa mewah tampilannya. Hemat harus ringan di HP RAM 2-3 GB dengan 3G atau 4G lemah. Penuh boleh memakai efek yang paling berat.

Tata letak PC (panel daftar, bagian 21) ditentukan oleh lebar layar dan jenis pointer, bukan oleh tier. Jadi PC lama yang masuk Hemat tetap dapat panel daftar, hanya tanpa efek.

Prioritas (potong dari bawah kalau waktu habis sebelum freeze fitur Minggu 12.00):

```
| Prio | Item                                                                 | Bagian |
|------|----------------------------------------------------------------------|--------|
| P0   | Skrip tier + atribut data-tier, tanpa menu (otomatis saja)           | 19.2   |
| P0   | Hemat: basemap tanpa filter, bayangan ringan, gerak minimal          | 19.3   |
| P0   | Opsi tile Leaflet per tier                                           | 19.7   |
| P0   | Service worker: app shell + respons API terakhir                     | 19.7   |
| P0   | Font 3 bobot woff2 subset                                            | 4.6    |
| P0   | Ukur anggaran performa sekali di profil uji                          | 19.8   |
| P1   | Menu "Tampilan" untuk memilih tier manual                            | 19.9   |
| P1   | Cache tile yang pernah dilihat (maks 300)                            | 19.7   |
| P2   | Penuh: momen khas 10.1 lengkap dengan kontur terbit                  | 10.1   |
```

### 19.2 Cara menentukan tier

Urutan, dari yang paling berkuasa:
1. Pilihan manual di menu Tampilan (Hemat, Normal, Penuh). Pilihan "Otomatis" berarti lanjut ke aturan 2.
2. `navigator.connection.saveData`, `prefers-reduced-motion: reduce`, atau `prefers-reduced-data: reduce`. Kalau salah satu aktif, hasilnya Hemat.
3. `deviceMemory <= 2`, `hardwareConcurrency <= 4`, atau `effectiveType` 2g/3g. Kalau salah satu terpenuhi, hasilnya Hemat.
4. Lebar minimal 1024 dan `(hover: hover) and (pointer: fine)` dan `deviceMemory` diketahui. Kalau terpenuhi, hasilnya Penuh.
5. Selain itu Normal. Ini juga hasil untuk Safari dan Firefox, karena keduanya tidak punya `deviceMemory` dan `connection`, sehingga perangkatnya tidak bisa dibuktikan kuat.

Efek samping yang sudah diterima: laptop lama dengan 4 thread akan masuk Hemat. Penggunanya bisa pilih Penuh sendiri di menu Tampilan.

Skrip ditaruh inline di `<head>`, sebelum CSS, supaya tidak ada kedip tampilan:

```html
<script>
(function () {
  var html = document.documentElement;
  function cocok(q) { return !!(window.matchMedia && matchMedia(q).matches); }
  var pilihan = 'otomatis';
  try { pilihan = localStorage.getItem('loka-tampilan') || 'otomatis'; } catch (e) {}

  var tier = 'normal';
  if (pilihan === 'hemat' || pilihan === 'normal' || pilihan === 'penuh') {
    tier = pilihan;                                              // 1. manual
  } else {
    var c = navigator.connection || {};
    var mem = navigator.deviceMemory;                            // undefined di Safari/Firefox
    var cpu = navigator.hardwareConcurrency;
    var jaringan = c.effectiveType || '';
    if (c.saveData || cocok('(prefers-reduced-motion: reduce)') || cocok('(prefers-reduced-data: reduce)')) {
      tier = 'hemat';                                            // 2. sistem minta hemat
    } else if ((mem && mem <= 2) || (cpu && cpu <= 4) || /2g|3g/.test(jaringan)) {
      tier = 'hemat';                                            // 3. perangkat/jaringan lemah
    } else if (mem && cocok('(min-width: 1024px) and (hover: hover) and (pointer: fine)')) {
      tier = 'penuh';                                            // 4. PC yang terbukti kuat
    }                                                            // 5. selain itu normal
  }
  html.setAttribute('data-tier', tier);
  html.setAttribute('data-tampilan', pilihan);

  if (tier !== 'hemat') {                                        // preload font hanya di Normal/Penuh
    var l = document.createElement('link');
    l.rel = 'preload'; l.as = 'font'; l.type = 'font/woff2'; l.crossOrigin = '';
    l.href = '/font/pjs-400-latin.woff2';
    document.head.appendChild(l);
  }
})();
</script>
```

Tier dihitung sekali saat halaman dibuka. Kalau pengguna mengganti pilihan di menu Tampilan, simpan ke `localStorage` lalu muat ulang halaman (lebih sederhana dan pasti benar daripada mengganti tier di tengah jalan).

### 19.3 Tabel per tier

```
| Aspek          | Hemat                                                      | Normal                                         | Penuh                                           |
|----------------|------------------------------------------------------------|------------------------------------------------|-------------------------------------------------|
| Basemap        | filter: none; .leaflet-tile-pane { opacity: 0.85 } di atas latar zaitun-100 (hipotesis, 19.4) | filter 7.1                    | filter 7.1                                      |
| Bayangan       | permukaan terang: border 1px garis/kuat + box-shadow 0 1px 4px rgb(29 33 20 / 0.16). Bar gelap: tanpa border, shadow sama | bayang/1 untuk semua yang mengambang | bayang/1 untuk kontrol, bayang/2 untuk bar, sheet, panel, popover, toast |
| Gerak tekan    | ganti warna langsung (0ms), tanpa scale                    | overlay opacity 120ms + scale 0.96             | sama dengan Normal                              |
| Popover        | opacity 120ms                                              | opacity + scale 200ms                          | sama dengan Normal                              |
| Sheet          | transform + opacity 200ms                                  | transform + opacity 320ms                      | 320ms                                           |
| Pan ke gunung  | panTo animate: false                                       | panTo 320ms                                    | panTo 320ms                                     |
| Zoom Leaflet   | zoomAnimation, fadeAnimation, markerZoomAnimation: false   | semua true                                     | semua true                                      |
| Kontur sheet   | statis (sudah tergambar)                                   | statis                                         | kontur terbit 480ms (stroke-dashoffset)          |
| Loading        | kontur statis + teks                                       | kontur statis, opacity 0.4 ke 1 loop 1200ms    | kontur tergambar loop 1200ms                    |
| Marker         | sama bentuk; terpilih tanpa elips bayangan                 | sesuai 7.4                                     | 7.4 + label nama saat hover (PC)                |
| Klaster        | sel grid 64, aktif sampai zoom 11                          | sel 48, aktif sampai zoom 9                    | sel 48, aktif sampai zoom 9                     |
| Label nama     | hanya untuk marker terpilih                                | hanya untuk marker terpilih                    | terpilih + hover/fokus                          |
| Font           | 3 file woff2, tanpa preload                                | preload pjs-400, 2 file lain biasa             | sama dengan Normal                              |
| Tile           | keepBuffer 1, updateWhenIdle true, updateWhenZooming false | keepBuffer 2, updateWhenIdle true, updateWhenZooming false | keepBuffer 2, updateWhenIdle false, updateWhenZooming false |
| Tile (semua)   | tileSize 256, detectRetina false, maxZoom 16               | sama                                           | sama                                            |
| Scrim          | warna 24%, tanpa blur                                      | sama                                           | sama (blur latar tetap dilarang, 1.4)           |
| Hover PC       | ganti warna langsung                                       | overlay opacity 120ms                          | overlay opacity 120ms                           |
```

Catatan nilai "0 1px 4px": ini bayangan, bukan jarak (E7).

Kode Leaflet per tier:

```js
const tier = document.documentElement.dataset.tier;
const hemat = tier === 'hemat';
const penuh = tier === 'penuh';

const peta = L.map('peta', {
  zoomControl: false,
  attributionControl: false,
  zoomAnimation: !hemat,
  fadeAnimation: !hemat,
  markerZoomAnimation: !hemat,
  minZoom: 4, maxZoom: 16,
  maxBounds: [[-15, 90], [10, 145]], maxBoundsViscosity: 0.8
});

L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  tileSize: 256,
  detectRetina: false,
  maxZoom: 16,
  updateWhenIdle: !penuh,
  updateWhenZooming: false,
  keepBuffer: hemat ? 1 : 2,
  crossOrigin: 'anonymous',          // lihat 19.7 sebelum memakai
  errorTileUrl: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22256%22 height=%22256%22%3E%3Crect width=%22256%22 height=%22256%22 fill=%22%23E9EDC9%22/%3E%3C/svg%3E'
}).addTo(peta);

const SEL_KLASTER = hemat ? 64 : 48;
const ZOOM_KLASTER_MAKS = hemat ? 11 : 9;
const opsiPan = hemat ? { animate: false } : { duration: 0.32, easeLinearity: 0.25 };
```

### 19.4 Basemap Hemat: hipotesis yang wajib diukur

Alasan: `filter` dengan banyak fungsi di lapisan tile menambah kerja GPU setiap kali peta digeser. `opacity` jauh lebih murah. Di Hemat, tile tampil apa adanya tapi sedikit tembus pandang di atas latar zaitun-100, sehingga warnanya ikut hangat tanpa filter.

Hitungan (campur warna sRGB: hasil = opacity x tile + (1 - opacity) x #E9EDC9):

```
| Opacity | Daratan  | Label kota/darat | Label air/air | Air/darat | Keputusan                                 |
|---------|----------|------------------|---------------|-----------|-------------------------------------------|
| 1.00    | #F2EFE9  | 11.01            | 2.59          | 1.40      | tile asli (pembanding)                    |
| 0.80    | #F0EFE3  |  6.22            | 2.07          | 1.31      | DITOLAK: label kota di bawah 7:1 (7.1)    |
| 0.85    | #F1EFE4  |  7.16            | 2.20          | 1.33      | DIPAKAI sebagai nilai awal                |
| 0.90    | #F1EFE6  |  8.26            | 2.32          | 1.35      | cadangan kalau 0.85 terasa pudar di luar  |
```

Jadi saya mengubah usulan 0.8 menjadi 0.85. Pada 0.8, label kota turun ke 6,22:1 dan label air ke 2,07:1 (lebih buruk dari tile asli), sedangkan batas aman di 7.1 adalah 7:1 untuk label kota.

Efek lain yang perlu diketahui:
- Warna hutan dan taman tetap hijau (hutan #B9D7A7, oklch 0.84 0.072 134), air tetap biru muda (#B7D8DB). Peta Hemat jadi lebih "berwarna" dibanding Normal. Ini harga yang diterima untuk kecepatan.
- Stroke marker zaitun-900 terhadap daratan Hemat: 14,19:1. Marker Level II kuning tetap terbaca karena stroke.
- Cara ukur: lihat 19.8 langkah 6 (bandingkan fps geser peta antara Hemat dan Normal). Kalau selisihnya di bawah 5 fps di profil uji, pakai filter 7.1 juga di Hemat (tampilan seragam lebih baik).

### 19.5 Aturan gerak untuk semua tier

1. Hanya `transform` dan `opacity` yang dianimasikan. Dilarang menganimasikan `height`, `width`, `top`, `box-shadow`, `filter`, `background-color`, dan `stroke-dashoffset`. Satu-satunya pengecualian: `stroke-dashoffset` untuk kontur di tier Penuh.
2. State hover dan pressed dibuat dengan lapisan `::after` berwarna gelap yang opacity-nya berubah (0, 0.08 hover, 0.16 tekan di permukaan terang; 0, 0.24, 0.40 di permukaan gelap). Warna latar komponen tidak pernah ditransisikan. Hasil visualnya setara dengan nilai di bagian 8 (misalnya bar pressed: zaitun-700 + 40% zaitun-900 = sekitar #33382A, dekat zaitun-800).
3. Maksimal 2 animasi berjalan bersamaan.
4. Sheet ringkas ke penuh tidak menganimasikan tinggi. Sheet penuh adalah lapisan sendiri yang naik dengan `translateY(100%)` ke 0, sheet ringkas memudar (opacity) di bawahnya.
5. `will-change: transform` hanya dipasang saat animasi berjalan, lalu dilepas.

### 19.6 Font

Ringkasan (detail di 4.1, 4.3, 4.6):
- Plus Jakarta Sans 3 bobot statis: 400, 600, 800. Format woff2, subset Latin, `font-display: swap`.
- Preload satu file (pjs-400-latin.woff2), hanya di Normal dan Penuh.
- League Spartan tidak dimuat sama sekali. Wordmark adalah path SVG.

### 19.7 Tile dan service worker

Opsi tile: lihat 19.3. Satu tambahan: `crossOrigin: 'anonymous'` dipasang supaya service worker menerima respons tile yang tidak "opaque" (bisa dibaca status dan ukurannya). Sebelum memakainya, cek di DevTools Network bahwa respons tile punya header `access-control-allow-origin`. Kalau tidak ada, hapus opsi ini dan cache tile sebagai respons opaque.

Service worker:

```
| Jenis      | Nama cache          | Strategi                                                   | Batas                         | Kapan dipakai                               |
|------------|---------------------|------------------------------------------------------------|-------------------------------|---------------------------------------------|
| App shell  | loka-shell-v{versi} | precache saat install (HTML, CSS, JS, 3 font, SVG, manifest); cache dulu | 1 versi; versi lama dihapus saat activate | selalu                           |
| API MAGMA  | loka-api            | jaringan dulu, batas waktu 8 detik (Hemat 12 detik), lalu cache | 1 respons terakhir per endpoint | jaringan gagal atau lewat batas waktu     |
| Tile OSM   | loka-tile           | cache dulu untuk tile yang umurnya < 7 hari, selain itu jaringan lalu simpan | 300 tile; buang yang paling lama disimpan | tile yang pernah dilihat saja       |
```

Aturan:
1. Tidak ada prefetch tile massal: tidak ada tombol "unduh area", tidak mengambil tile di sekitar layar, tidak mengambil zoom lain. Kebijakan tile OSM melarang unduhan massal, dan cache LOKA hanya berisi tile yang memang pernah diminta Leaflet saat pengguna melihat peta.
2. Saat menyimpan respons API ke cache, service worker menambah header `X-Loka-Sumber: cache` pada respons yang diambil dari cache. Kode app membaca header ini.
3. Pita offline (8.19) muncul kalau `navigator.onLine === false` ATAU respons API datang dari cache (`X-Loka-Sumber: cache`). Pita data lama muncul kalau waktu data lebih dari 6 jam, dari mana pun datanya.
4. Tile yang diambil dari cache tidak memunculkan pita apa pun (peta bukan data bahaya). Tile yang tidak ada di cache saat offline tampil sebagai kotak zaitun-100 (`errorTileUrl`, SVG, bukan raster).
5. "Hapus data saya" juga menghapus `loka-api` dan `loka-tile` (bukan `loka-shell`).
6. Perkiraan ukuran: 300 tile x sekitar 15-25 KB = 4,5-7,5 MB. Ini perkiraan, cek di DevTools Application > Storage.

### 19.8 Anggaran performa

```
| Ukuran                                   | Anggaran awal       | Catatan                                            |
|------------------------------------------|---------------------|----------------------------------------------------|
| Transfer awal tanpa tile                 | <= 250 KB gzip      | HTML + CSS + JS (Leaflet + sendiri) + font + respons API |
| JS buatan sendiri                        | <= 60 KB gzip       | tidak termasuk Leaflet                             |
| Font                                     | <= 60 KB total      | 3 file woff2                                       |
| Gambar raster di UI                      | 0                   | ikon PNG di manifest PWA tidak dihitung (tidak tampil di UI) |
| Peta interaktif                          | <= 5 detik          | dari mulai muat sampai marker tampil dan peta bisa digeser |
| Geser peta                               | >= 30 fps           | frame <= 33 ms sebagian besar waktu                |
```

Perkiraan isi 250 KB (wajib diukur ulang, bukan fakta): Leaflet JS + CSS sekitar 45 KB gzip, JS sendiri maksimal 60, font maksimal 60, HTML + CSS sendiri sekitar 20, sisa sekitar 65 untuk respons API.

Profil uji: Chrome DevTools, CPU 6x slowdown + jaringan Slow 4G. Setelah itu HP Android kelas bawah asli kalau ada (lewat `chrome://inspect` di PC).

Langkah ukur:
1. Tambah penanda di kode, tepat setelah marker pertama kali tampil: `performance.mark('loka-peta-siap');`.
2. Buka LOKA di Chrome (jendela Incognito supaya ekstensi tidak ikut), DevTools, mode perangkat 360x800.
3. Tab Network: centang "Disable cache", pilih "Slow 4G". Tab Performance: ikon gerigi, CPU "6x slowdown".
4. Transfer awal: di Network ketik filter `-domain:tile.openstreetmap.org`, muat ulang, baca angka "transferred" di bawah. Untuk JS sendiri dan font, klik kolom Type, jumlahkan baris JS milik LOKA dan baris font.
5. Peta interaktif: tab Performance, tombol rekam muat ulang (ikon panah melingkar). Cari `loka-peta-siap` di jalur Timings. Angkanya harus <= 5 detik.
6. FPS: tab Performance, rekam, geser peta terus selama 5 detik, stop. Lihat jalur Frames: hitung frame merah atau kuning; atau buka Rendering > Frame Rendering Stats untuk angka fps langsung. Ulangi dengan tier Hemat dan Normal (pilih lewat menu Tampilan) dan catat keduanya.
7. Lighthouse: tab Lighthouse, mode Navigation, perangkat Mobile, jalankan 3 kali, ambil nilai tengah. Catat LCP, TBT, dan total byte.
8. Tulis hasilnya di tabel di README (tanggal, profil, angka). Kalau ada yang melewati anggaran, potong dari daftar prioritas 19.1 dari bawah.

#### Hasil ukur 13 Desember 2026 (kompresi gzip di server)

Alat: Chrome headless lewat CDP, 360x800 DPR 2, cache dimatikan, tile dan host luar diblokir, 5 putaran, nilai tengah. Profil lambat: CPU 4x, 1,6 Mbps, RTT 150 ms. Server `npm run arsip`. Marker diukur dari kemunculan elemen `.marker-gunung` pertama (belum ada `performance.mark`).

| Ukuran                    | Sebelum (tanpa gzip) | Sesudah (gzip) | Catatan                          |
|---------------------------|----------------------|----------------|----------------------------------|
| Transfer awal tanpa tile  | 697.246 B            | 230.734 B      | turun 66,9%, termasuk header HTTP |
| FCP, normal               | 100 ms               | 92 ms          | selisih di dalam derau           |
| LCP, normal               | 120 ms               | 120 ms         | sama                             |
| Marker tampil, normal     | 115 ms               | 108 ms         | selisih di dalam derau           |
| FCP, lambat               | 2484 ms              | 992 ms         |                                  |
| LCP, lambat               | 3008 ms              | 1476 ms        |                                  |
| Marker tampil, lambat     | 3347 ms              | 1684 ms        | anggaran 5 detik terpenuhi       |

Terhadap anggaran (ukuran badan respons gzip, tanpa header): JS buatan sendiri 55,9 KB dari 60 KB (sisa sekitar 4 KB, tipis); font 47,6 KB dari 60 KB; total HTML + CSS + JS + font + 4 respons API sekitar 206 KB badan, 230,7 KB di kabel, dari 250 KB. `/api/laporan-gunung` 23,2 KB gzip (140 KB mentah) dan akan tumbuh bersama data. Filter basemap tidak diubah (belum terbukti jadi penyebab).

Garis putih antar tile: tidak terbukti ada pada DPR 0,67; 0,8; 1; 1,25; 1,5; 2, KRB mati maupun nyala (zoom awal, 1000x700, tier Normal). Alat ukur diuji dengan celah 1 px buatan: terdeteksi saat KRB mati, tidak terdeteksi saat KRB nyala karena daratan tertutup isi putih layer KRB dan latar peta hampir sama dengan warna laut. Belum diuji: zoom lain, saat animasi geser atau zoom, tier Hemat, perangkat asli.

### 19.9 Menu "Tampilan"

Item baru di menu hamburger (8.2). Membuka sheet pilihan (posisi sheet ringkas, x 16, 328 lebar):

```
+--------------------------------------------------------+  radius 24, padding 16
| TAMPILAN                                      [ X ]    |  teks/kapital + tutup 48
|                                                        |  gap 8
| (o) Otomatis                    Sekarang: Normal       |  baris pilihan 48, radio 24, gap 16
| ( ) Hemat                                              |
|     Peta lebih ringan, tanpa animasi. Untuk HP lama    |  keterangan teks/catatan zaitun-600, 2 baris = 32
|     atau sinyal lemah.                                 |
| ( ) Normal                                             |
| ( ) Penuh                                              |
|     Efek lengkap. Untuk PC atau HP yang kencang.       |  keterangan 1 baris = 16
|                                                        |  gap 16
| [           Simpan dan muat ulang            ]         |  tombol tegas
+--------------------------------------------------------+
 16 + 48 + 8 + 48 + 48 + 32 + 48 + 48 + 16 + 16 + 48 + 16 = 392
```
Kalau 392 tidak muat (layar pendek), sheet dibatasi sampai y 128 dan daftar pilihan di-scroll; tombol tetap di bawah.
Radio memakai warna zaitun-900 (bukan oranye, ini bukan tombol aksi). `role="radiogroup"`. Pilihan disimpan di `localStorage` kunci `loka-tampilan`.

---

## 20. Layar pendek dan landscape

### 20.1 Masalahnya

Prinsip: saat sheet ringkas terbuka, tinggi peta yang terlihat minimal 160. Peta terlihat = jarak dari bawah kontrol atas (y 120, atau 64 kalau legenda dan zoom disembunyikan) sampai atas sheet.

Hitungan v1.0 (sheet 264, bar 64, celah 8 dan 16, strip 64 atau 80 di lebar 320), sudah dicek ulang:

```
| Layar     | Strip | Atas sheet                           | Peta terlihat | Status        |
|-----------|-------|--------------------------------------|---------------|---------------|
| 360x800   | 64    | 800 - 64 - 16 - 64 - 8 - 264 = 384   | 384 - 120 = 264 | lulus       |
| 360x720   | 64    | 304                                  | 184           | lulus         |
| 360x640   | 64    | 224                                  | 104           | GAGAL         |
| 320x568   | 80    | 136                                  | 16            | GAGAL         |
| 640x360   | 48    | sheet keluar layar                   | -             | GAGAL         |
```

### 20.2 Urutan pelepasan

Dilepas satu per satu sesuai tinggi layar. Strip sumber tidak pernah ikut dilepas.

```
| Langkah | Apa yang dilepas                                                                 | Hemat tinggi | Berlaku saat                 |
|---------|----------------------------------------------------------------------------------|--------------|------------------------------|
| L1      | Kalimat langkah pindah ke papan status (varian Padat 72). Sheet 264 jadi 232     | 32           | (max-height: 711px)          |
| L2      | Bar fitur disembunyikan selama sheet terbuka. Sheet duduk 16 di atas strip       | 72           | (max-height: 679px)          |
| L3      | Legenda dan zoom disembunyikan selama sheet terbuka. Batas atas jadi y 64         | 56           | (max-height: 607px)          |
| L4      | Pita offline/data lama disembunyikan selama sheet terbuka; isinya pindah ke baris 3 papan status | 56 | (max-height: 679px) dan pita aktif |
| L5      | Sheet ringkas diberi max-height dan isi di-scroll, baris aksi tetap di bawah     | -            | (max-height: 551px), potret  |
```

Batas media query dihitung dari kasus terburuk (strip 80 di lebar 320), supaya satu set aturan cocok untuk semua lebar:
- Tanpa langkah butuh H - 552 >= 160, jadi H >= 712.
- Dengan L1 butuh H - 552 + 32 >= 160, jadi H >= 680.
- Dengan L1 + L2 butuh H - 552 + 104 >= 160, jadi H >= 608.
- Dengan L1 + L2 + L3 butuh H - 552 + 160 >= 160, jadi H >= 552.

(Angka media query seperti 711 dan 679 adalah batas layar, bukan jarak, jadi tidak ikut aturan kelipatan 8.)

Cara bar dan legenda disembunyikan: `transform: translateY(...)` + `opacity: 0`, lalu `visibility: hidden` setelah animasi selesai supaya tidak bisa difokus. Saat sheet ditutup, keduanya kembali. Untuk ganti fitur di layar pendek, pengguna menutup sheet dulu (satu ketukan di peta atau swipe bawah).

Papan status Padat (dipakai di L1):
```
+--------+-------------------------------------------+   tinggi 72, radius 16, padding 8, latar zaitun-100
|  [ I ] | Level I (Normal)                          |   teks/subjudul 18/24
|        | Data 12 Des 2026 01.26 WIB.               |   teks/catatan 12/16 zaitun-600
|        | Cek lagi sebelum berangkat.               |   teks/catatan 12/16 zaitun-600
+--------+-------------------------------------------+   8 + 24 + 16 + 16 + 8 = 72; tile 48 di tengah vertikal
```
Saat L4 aktif, baris 3 berganti "Offline, data simpanan." atau "Lebih dari 6 jam lalu." dengan ikon jam 16, dan tombol "Muat ulang" pindah ke baris aksi sheet sebagai tombol ikon garis 48.

Sheet ringkas Padat: 16 + 48 + 16 + 72 + 16 + 48 + 16 = 232.

### 20.3 Hitung ulang setelah aturan diterapkan

```
| Layar     | Strip | Langkah aktif | Atas sheet                        | Batas atas | Peta terlihat | Status |
|-----------|-------|---------------|-----------------------------------|------------|---------------|--------|
| 390x844   | 64    | -             | 844 - 64 - 16 - 64 - 8 - 264 = 428 | 120       | 308           | lulus  |
| 360x800   | 64    | -             | 384                               | 120        | 264           | lulus  |
| 360x720   | 64    | -             | 304                               | 120        | 184           | lulus  |
| 360x680   | 64    | L1            | 680 - 64 - 16 - 64 - 8 - 232 = 296 | 120       | 176           | lulus  |
| 360x640   | 64    | L1, L2        | 640 - 64 - 16 - 232 = 328         | 120        | 208           | lulus  |
| 320x640   | 80    | L1, L2        | 640 - 80 - 16 - 232 = 312         | 120        | 192           | lulus  |
| 360x600   | 64    | L1, L2, L3    | 600 - 64 - 16 - 232 = 288         | 64         | 224           | lulus  |
| 320x568   | 80    | L1, L2, L3    | 568 - 80 - 16 - 232 = 240         | 64         | 176           | lulus  |
| 360x640 + pita offline | 64 | L1, L2, L4 | 328 (pita pindah ke papan)     | 120        | 208           | lulus  |
| 640x360   | 48    | landscape     | lihat 20.5                        | 64         | 168           | lulus  |
| 568x320   | 48    | landscape + bar disembunyikan | lihat 20.5        | 64         | 192           | lulus  |
```

Catatan sheet Segera (240) di layar pendek: bar tidak disembunyikan karena sheet itu dibuka dari bar. Tidak ada marker yang perlu terlihat, jadi aturan 160 tidak berlaku.

### 20.4 Strip sumber tetap lengkap

- Strip tidak pernah masuk urutan pelepasan. Di semua tinggi layar, tiga isi wajib (MAGMA Indonesia, PVMBG + waktu WIB; "Bukan kanal peringatan resmi PVMBG"; "© OpenStreetMap contributors (ODbL)") tetap tampil penuh tanpa disingkat.
- Tinggi strip hanya bergantung pada lebar: 80 (lebar 320, 4 baris), 64 (HP potret, 3 baris), 48 (landscape, 2 baris), 40 (768 ke atas, 1 baris).
- Kalau teks tetap tidak muat (misalnya ukuran huruf sistem diperbesar), strip boleh bertambah baris (kelipatan 16) dan yang dilepas lebih dulu adalah elemen lain sesuai 20.2, bukan strip.

### 20.5 Landscape HP (tinggi < 480)

Media query: `(max-height: 479px) and (orientation: landscape)`. Tata letak mengikuti desktop: detail gunung tampil di panel kiri, bukan sheet bawah.

```
| Elemen            | Posisi di 640x360                          | Ukuran      |
|-------------------|--------------------------------------------|-------------|
| Plakat            | x 16, y 16                                 | 144x48      |
| Legenda (sempit)  | x 168, y 16                                | 224x48      |
| Zoom              | x 576, y 16                                | 48x96       |
| Panel kiri        | x 16, y 72, sampai 8 di atas strip         | 320x232     |
| Bar fitur         | kolom kanan: x 352 sampai 624, y 232       | 272x64      |
| Strip             | bawah penuh, y 312                         | 640x48      |
```

- Strip 2 baris: baris 1 "MAGMA Indonesia, PVMBG · 12 Des 2026 01.26 WIB · Bukan kanal peringatan resmi PVMBG", baris 2 "© OpenStreetMap contributors (ODbL)". Tinggi 8 + 16 + 16 + 8 = 48. Kalau baris 1 tidak muat (lebar < 600), jadi 3 baris (64).
- Panel kiri berisi sheet ringkas varian Padat (232) persis. Panel radius 24, padding 16. Panel hanya muncul saat gunung dipilih. Tombol "Lihat detail" membuat isi panel bisa di-scroll (bukan panel baru).
- Peta terlihat di kolom kanan: dari y 64 sampai atas bar y 232 = 168.
- Tinggi < 400 (contoh 568x320): bar disembunyikan selama panel terbuka. Peta terlihat dari y 64 sampai 16 di atas strip (y 256) = 192.
- Menu dan legenda terbuka diberi `max-height: calc(100dvh - 72px - strip - 16px)` dan isi di-scroll.
- Safe area kiri (notch) ditambah ke x semua elemen kiri.

Perubahan U7 (hasil audit ukur di Chrome headless, 11 viewport x 4 keadaan). Yang dibangun menyimpang dari tabel di atas pada empat hal, dan inilah yang berlaku:

```
| Elemen            | Dibangun (U7)                                                                              |
|-------------------|--------------------------------------------------------------------------------------------|
| Media query       | (max-height: 479px) and (orientation: landscape) and (max-width: 1023.98px). Lebar 1024+   |
|                   | dengan hover dan pointer halus memakai tata letak PC (panel 400), bukan blok ini.          |
| Panel gunung      | x 16, bawah 8 di atas strip, lebar --lebar-panel-landscape (320), atas dibatasi y 72.      |
|                   | Ringkas dan penuh memakai kotak yang sama. Isi yang meluap menggulir SELURUH panel         |
|                   | (bukan hanya bagian atas), jadi papan status dan tombol Bagikan tetap terjangkau.          |
| Bar fitur         | 272 x 64, kolom kanan, 8 di kiri kolom kontrol (right = tepi + 48 + 8). Tetap disembunyikan|
|                   | selama panel terbuka (L2), jadi bar dan panel tidak pernah bersamaan. Pita data sejajar.   |
| Legenda           | Tetap di bawah plakat (x 16, y 72), bukan di samping plakat: tombol cari sudah di sana.    |
|                   | Terbuka: max-height sampai 16 di atas strip, daftar digulir di dalam kartu.                |
| Kartu KRB         | Layar min-width 640 dan max-height 719: ke KIRI tombol KRB, rata atas dengan zoom (y 16),  |
|                   | sampai 8 di atas bar, digulir di dalam. Selain itu di bawah tombol, juga sampai 8 di atas  |
|                   | bar (wadah .kontrol-krb membentang ke situ). Teks atribusi dan penafian di atas gambar     |
|                   | legenda, jadi selalu terlihat tanpa gulir.                                                 |
| Sheet Segera      | Bawah 8, atas dibatasi y 72 (bar sudah pindah, jadi tidak perlu duduk di atasnya).         |
| Strip sumber      | Bagian mengalir ke samping (flex-wrap) seperti 768+: 2 baris (48) di 640, bukan 3 (64).    |
| Geser ke gunung   | app.js: area terlihat = kolom di kanan panel, dari bawah plakat sampai 16 di atas strip.   |
```

Catatan: pesan "Data mungkin tertinggal" di atas strip (40) ikut memakan tinggi area peta. Di 640x360 dengan pesan itu, panel gunung hanya 192 dan digulir; tanpa pesan 232 sesuai tabel.

Wireframe 640x360 (gunung terpilih):
```
y   0 +------------------------------------------------------------------------------+
   16 | +--------------+ +---------------------------+                       +-----+ |
      | | ≡ | LOKA     | | [I 42][II 24][III 3][IV 0]v|                      |  +  | |
   64 | +--------------+ +---------------------------+                       |  -  | |
   72 | +--------------------------------------+                            +-----+ |  zoom sampai y 112
      | | Gunung Kelimutu               [X]    |      peta terlihat               |
      | | Kabupaten Ende, NTT · 1.639 mdpl     |      kolom kanan 272 x 168       |
      | | +----------------------------------+ |            ^I terpilih           |
      | | |[ I ]| Level I (Normal)           | |                                  |
      | | |     | Data 12 Des 2026 01.26 WIB.| |                                  |
      | | |     | Cek lagi sebelum berangkat.| |                                  |
  232 | | +----------------------------------+ |  +------------------------------+ |
      | | [   Lihat detail   ]  [ ⇪ ]          |  |(  MDPL  ) Kata Siapa  Pijak  | |  bar 272x64
  296 | |                                      |  +------------------------------+ |
  304 | +--------------------------------------+                                  |  celah 8 ke strip
  312 +------------------------------------------------------------------------------+
      | MAGMA Indonesia, PVMBG · 12 Des 2026 01.26 WIB · Bukan kanal peringatan resmi PVMBG |
      | © OpenStreetMap contributors (ODbL)                                          |
  360 +------------------------------------------------------------------------------+
```

### 20.6 Wireframe layar pendek potret

360x640, gunung terpilih (L1 + L2):
```
y   0 +----------------------------------------------+
   16 | +----------------+                   +-----+ |
      | | ≡ | LOKA       |                   |  +  | |
   72 | +---------------------------------+  |  -  | |
      | |LEVEL [I 42][II 24][III 3][IV 0] v|  +-----+ |
  120 | +---------------------------------+          |
      |        | Kelimutu · Level I   |               |
  224 |                  ^I  terpilih                 |  pusat area terlihat (120..328)
      |                                              |
  328 | +------------------------------------------+ |  sheet Padat 328x232
      | | Gunung Kelimutu                     [X]  | |
      | | Kabupaten Ende, NTT · 1.639 mdpl         | |
      | | +--------------------------------------+ | |
      | | |[ I ]| Level I (Normal)               | | |  papan Padat 72
      | | |     | Data 12 Des 2026 01.26 WIB.    | | |
      | | |     | Cek lagi sebelum berangkat.    | | |
      | | +--------------------------------------+ | |
      | | [     Lihat detail     ]  [ ⇪ ]          | |
  560 | +------------------------------------------+ |  bar disembunyikan (L2), celah 16
  576 +----------------------------------------------+
      | MAGMA Indonesia, PVMBG · 12 Des 2026 01.26 WIB|  strip 64
      | Bukan kanal peringatan resmi PVMBG           |
      | © OpenStreetMap contributors (ODbL)          |
  640 +----------------------------------------------+
```

320x568, gunung terpilih (L1 + L2 + L3):
```
y   0 +----------------------------------------+
   16 | +----------------+                     |  legenda dan zoom disembunyikan (L3)
      | | ≡ | LOKA       |                     |
   64 | +----------------+                     |
      |      | Kelimutu · Level I |            |
  152 |               ^I terpilih              |  pusat area terlihat (64..240)
      |                                        |
  240 | +------------------------------------+ |  sheet Padat 288x232
      | | Gunung Kelimutu               [X]  | |
      | | Kabupaten Ende, NTT · 1.639 mdpl   | |
      | | |[ I ]| Level I (Normal)         | | |
      | | |     | Data 12 Des 2026 01.26 WIB.| |
      | | |     | Cek lagi sebelum berangkat.| |
      | | [   Lihat detail   ]  [ ⇪ ]        | |
  472 | +------------------------------------+ |  celah 16
  488 +----------------------------------------+
      | MAGMA Indonesia, PVMBG                 |  strip 4 baris = 80
      | 12 Des 2026 01.26 WIB                  |
      | Bukan kanal peringatan resmi PVMBG     |
      | © OpenStreetMap contributors (ODbL)    |
  568 +----------------------------------------+
```

### 20.7 Frame baru

HP360x640, HP320x568 (versi benar, menggantikan "HP320/01 Cek sempit"), HP640x360 landscape. Rincian di 17.2.

---

## 21. PC dan layar lebar

Berlaku saat `(min-width: 1024px) and (hover: hover) and (pointer: fine)`. Tablet besar dengan layar sentuh (pointer coarse) tetap memakai tata letak tablet 9.9. Semua komponen memakai token dan tata bahasa bentuk yang sama (bagian 2), tidak ada bentuk baru.

### 21.1 Prioritas

```
| Prio | Item                                                                      | Bagian |
|------|---------------------------------------------------------------------------|--------|
| P0   | Panel kiri 400 permanen: cari + daftar gunung; pilih baris = pilih marker | 21.2, 21.3 |
| P0   | Detail gunung di panel kiri (1 kolom) dengan tombol kembali ke daftar     | 21.2   |
| P1   | Detail 2 kolom (data | keterangan resmi + riwayat laporan) di >= 1280     | 21.4   |
| P1   | Tautan dalam #/gunung/<kode>, Bagikan menyalin tautan                     | 21.4   |
| P1   | Hover label nama, tooltip legenda, state hover/active semua komponen      | 21.4   |
| P1   | Pintasan keyboard                                                         | 21.5   |
| P2   | HP: item menu "Cari gunung" yang membuka sheet daftar                     | 21.6   |
```

### 21.2 Panel kiri (P0)

Satu kartu dengan kotak cari yang bisa ciut dan mengembang ke bawah (PC saja).
Posisi: x 24, y 88 (24 + 48 + 16), lebar 400. Radius 32, padding 8, latar zaitun-50, lapis sheet (z 300), bayangan per tier (19.3).
Tinggi: ciut 64 (padding 8 + 48 + 8). Terbuka sampai 16 di atas strip: 624 (1024x768), 656 (1280x800), 756 (1440x900).

Kepala (tetap di atas, tidak bergerak saat kartu mengembang atau menciut): kotak cari di kiri dan tombol ciutkan 48x48 di kanan, jarak 8. Tombol ciutkan ada di dalam kartu (tidak ada tombol melayang di luar kartu), ikon chevron (ke atas saat terbuka, berputar 180 saat ciut), aria-expanded, aria-controls ke isi kartu, data-tip kosong supaya tooltip ikut aria-label "Ciutkan panel gunung" / "Buka panel gunung", sisi bawah, fokus cincin 2px.
Di bawah kepala ada isi: judul "Gunung api" + jumlah, daftar, atau Detail.

Keadaan kartu (hanya di memori halaman, tidak ditulis ke storage; awal = CIUT):
- Ciut: hanya kepala. Kotak cari tampil sebagai tombol "ikon + label Cari gunung" (seperti kotak cari Windows). Isi tersembunyi dan inert.
- Terbuka (mengembang) saat: kotak cari diketuk atau difokus keyboard lalu Enter atau spasi (kolom Cari langsung difokus), tombol ciutkan diketuk, atau sebuah gunung dibuka (ketuk marker atau pilih dari daftar).
- Ciut saat: tombol ciutkan diketuk, atau Esc ditekan ketika fokus di dalam kartu dan kolom Cari kosong. Esc bertahap: di Detail kembali ke Daftar, lalu menghapus teks cari, lalu menciutkan. Ketuk peta TIDAK menciutkan.
- Mengetik atau panah atas/bawah di kolom Cari saat Detail terbuka membawa kembali ke Daftar.

Animasi: kartu mengembang dan menciut dari atas ke bawah lewat tinggi (transition height, token gerak-panel 240ms, kurva standar). Isi tidak di-fade (opacity tidak dianimasikan), kepala tidak bergerak. visibility hidden pada isi berlaku setelah transisi (step-end) dan atribut inert dipasang seketika, jadi isi yang tidak terlihat tidak bisa difokus. Tier Hemat dan prefers-reduced-motion: 0ms. Satu-satunya transisi height di aplikasi (pengecualian dari 19.5).

Peta tidak di-zoom atau di-fit ulang saat kartu mengembang atau menciut. Variabel --lebar-panel-terpakai: 440 saat kartu terbuka, 0 saat ciut (kepala ciut di atas, tidak berbenturan dengan bar fitur di bawah), jadi pill fitur penuh di tengah layar saat ciut dan di tengah area peta saat terbuka, dengan transisi yang sama. Padding pembukaan gunung berikutnya mengikuti: ciut berarti tanpa padding kiri. Bagian pengaturan sidebar ditunda sampai v1.0.0.

Keadaan panel:
- Daftar (awal saat terbuka): judul + jumlah + daftar (kolom Cari ada di kepala kartu).
- Detail: isi sheet penuh (8.8) dalam 1 kolom. Posisi scroll daftar disimpan. Rata kiri di x 16 dari tepi kartu.
  - Baris atas 48: "[<- Daftar]" (tombol ghost, ikon dan teks sejajar tengah, tinggi 48, radius 16 = 24 - 8) di kiri, tombol ikon Bagikan 48 (garis 1px, radius 16, tooltip "Bagikan") di kanan. Baris atas ditarik 8 ke kiri dan kanan sehingga sejajar tepi kolom cari; panah Daftar (padding kiri 8) jatuh di garis teks judul.
  - TIDAK ada tombol tutup (X). Satu cara kembali: "Daftar", atau Esc (fokus kembali ke baris gunung tadi). Tombol ciutkan kartu tetap di kepala kartu. Di HP, tombol tutup sheet gunung tetap ada karena itu satu-satunya tombol untuk menutup sheet.
  - Judul: t-halaman (32/40, tetap di semua lebar), bobot 800, 8 di bawah baris atas, paling banyak 2 baris lalu elipsis (U9; sebelumnya t-judul 24/32). Jangan t-tampilan (40/48 di 768+, terlalu besar untuk kartu 400).
  - Subjudul (hanya wilayah, ketinggian ada di DATA): t-kecil, 8 di bawah judul, maksimal 2 baris lalu elipsis. Isi tidak diubah (huruf kapital dari MAGMA tetap); nilai penuh ada di bagian DATA. Papan status 16 di bawah subjudul.
  - Tidak ada baris aksi di dasar kartu: Bagikan ada di baris atas, jadi area DATA mengambil seluruh sisa tinggi (1280x800, Merapi: 207 menjadi 279).
- Detail 2 kolom (P1, lihat 21.4).

Anatomi keadaan Daftar:
```
+--------------------------------------------------+  400 lebar, radius 24, padding 16
| Gunung api                                69     |  header 48: teks/subjudul 18/24 + teks/angka zaitun-600
|                                                  |  gap 16
| [ (cari)  Cari nama gunung                   ]   |  Cari/Input 48
|                                                  |  gap 16
| LEVEL III (SIAGA) · 3                            |  judul kelompok 32, teks/kapital, menempel (sticky)
| [III] Nama gunung                                |  Daftar/Baris 56
|       Wilayah                                    |
| ...                                              |
| LEVEL II (WASPADA) · 24                          |
| ...                                              |
| LEVEL I (NORMAL) · 42                            |
| [ I ] Kelimutu                                   |
|       Kabupaten Ende, NTT                        |
+--------------------------------------------------+
```
Level IV dengan 0 gunung: judul kelompok tetap tampil "LEVEL IV (AWAS) · 0" tanpa baris, supaya skala lengkap.

Urutan dan filter:
```js
const urut = (a, b) => b.level - a.level || a.nama.localeCompare(b.nama, 'id');
function saring(daftar, kata) {
  const k = kata.trim().toLowerCase().replace(/^gunung\s+/, '');
  return k ? daftar.filter(g => g.nama.toLowerCase().replace(/^gunung\s+/, '').includes(k)) : daftar;
}
```
Pilih baris = `pilihGunung(kode)`, fungsi yang sama yang dipanggil saat marker diketuk. Pilih marker = baris yang sama ikut terpilih dan digulir ke tengah daftar (`scrollIntoView({ block: 'nearest' })`, tanpa smooth di Hemat).

### 21.3 Komponen baru

Cari/Input:
```
+------------------------------------------------+  368 x 48 (fill), radius mengikuti wadah (lihat aturan di bawah), border 1px zaitun-300
| (ikon cari 24)  Cari nama gunung      (X 48)   |  padding kiri 16, gap 8; teks/isi 16/24
+------------------------------------------------+  placeholder zaitun-600 (6,34:1); tombol hapus muncul kalau ada isi
```
```
| State     | Tampilan                                                                     |
|-----------|------------------------------------------------------------------------------|
| Default   | latar zaitun-50, border 1px zaitun-300                                       |
| Hover     | border 1px zaitun-500                                                        |
| Fokus     | outline 2px zaitun-900 offset 2px, border tetap                              |
| Berisi    | tombol ikon hapus (X) 48 di kanan                                            |
| Kosong hasil | daftar menampilkan state kosong (bawah)                                   |
```
Aturan sudut kolom cari: radius dalam = radius luar - padding wadah. Semua wadah besar (kartu PC, layar cari HP, sheet gunung, sheet lisensi, sheet Segera) berradius 24.
- Di kartu PC (padding 8): kolom cari dan tombol buka radius 16 (24 - 8).
- Di layar cari HP (padding 16): kolom cari radius 8 (24 - 16). CSS: `.cari-hp .panel-cari`.
- Tombol hapus dan tombol buka ikut sudut kolom cari (inherit).
- Isi sheet, kartu PC, dan layar cari HP (tombol, ikon, papan status, baris daftar) maksimal 8; tile di dalam papan status atau baris daftar (padding 8) radius 0. Popup titik lokasi (24, padding 8): tombol 16.
- Pengecualian: bar fitur tetap radius 32 (kapsul setinggi 64, segmen 24 = 32 - 8).

Aksesibilitas: `<input type="search" role="combobox" aria-expanded="true" aria-controls="daftar-gunung" aria-autocomplete="list" aria-activedescendant="...">`, label tersembunyi "Cari gunung".

Daftar/Baris:
```
+----------------------------------------------+   fill x 56, radius 16 (32 - 16), padding 8
| [tile] | Kelimutu                            |   tile 32x32 radius 8 (16 - 8), gap 16
|        | Kabupaten Ende, NTT                 |   nama teks/isi-tebal 16/24, wilayah teks/catatan 12/16
+----------------------------------------------+   8 + 24 + 16 + 8 = 56
```
Nama ditampilkan tanpa awalan "Gunung" supaya daftar lebih ringkas (judul panel sudah "Gunung api").

```
| State     | Latar                         | Nama        | Wilayah     | Kontras                       |
|-----------|-------------------------------|-------------|-------------|-------------------------------|
| Default   | transparan (zaitun-50)        | zaitun-900  | zaitun-600  | 16,02 / 6,34                  |
| Hover     | overlay zaitun-900 8%         | zaitun-900  | zaitun-600  | setara di atas zaitun-100     |
| Aktif (keyboard, aria-activedescendant) | outline 2px zaitun-900 offset -2px | sama | sama | 16,02             |
| Terpilih  | zaitun-700                    | zaitun-50   | zaitun-200  | 9,32 / 6,49                   |
| Kosong    | (lihat Panel/Daftar kosong)   |             |             |                               |
```
Kenapa terpilih memakai zaitun-700 dan bukan zaitun-200: teks wilayah zaitun-600 di atas zaitun-200 hanya 4,41:1 (gagal AA untuk 12/16). Zaitun-700 dengan teks zaitun-50/200 lulus dan lebih tegas.

Panel/Daftar kosong (hasil cari tidak ada):
```
| Tidak ada gunung bernama "xyz".                  |  teks/isi zaitun-900
| Coba nama lain atau hapus pencarian.             |  teks/kecil zaitun-600
| [ Hapus pencarian ]                              |  tombol sekunder, radius 16
```
Padding atas 32 dari Cari/Input (ruang kosong di state kosong boleh, 5.4 aturan 4).

### 21.4 P1: detail 2 kolom, tautan dalam, hover

Detail 2 kolom (lebar layar >= 1280):
- Panel melebar dari 400 ke 800: 16 + 376 + 16 + 376 + 16 = 800. Lebar berubah langsung (tidak dianimasikan, 19.5). Kolom kanan muncul dengan opacity 200ms (Normal/Penuh).
- Kolom kiri: header gunung, papan status, DATA (baris data).
- Kolom kanan: KETERANGAN RESMI (teks dari data, apa adanya), RIWAYAT LAPORAN (baris: waktu WIB teks/catatan-tebal + isi laporan teks/isi, dipisah garis 1px; maksimal 5 terbaru, tombol ghost "Lihat di MAGMA" untuk sisanya).
- Kalau data riwayat tidak tersedia dari API, judul RIWAYAT LAPORAN tidak ditampilkan (tidak ada state kosong palsu).
- Di 1024 detail tetap 1 kolom 400.

Tautan dalam:
- Format: `#/gunung/<kode>`, `<kode>` dari data MAGMA (pertanyaan Q3 di bagian 18).
- Saat halaman dibuka dengan hash, tunggu data siap, lalu `pilihGunung(kode)`. Dengarkan `hashchange`.
- Pilih gunung mengubah hash dengan `history.replaceState` (tidak menumpuk riwayat back).
- Tombol Bagikan di PC: salin `location.origin + location.pathname + '#/gunung/' + kode` ke clipboard, lalu toast "Tautan tersalin." Di HP: Web Share API dengan teks 12.3 + tautan.

Hover dan active semua komponen (hanya di `(hover: hover)`, dibuat dengan overlay 19.5):
```
| Komponen            | Hover                                   | Active (ditekan)               | Fokus                                |
|---------------------|-----------------------------------------|--------------------------------|--------------------------------------|
| Plakat (menu)       | overlay 8%                              | overlay 16%, scale 0.96        | outline 2px zaitun-900               |
| Zoom                | overlay 8%                              | overlay 16%                    | outline 2px zaitun-900               |
| Chip legenda        | overlay 8% + tooltip per tile           | overlay 16%                    | outline 2px zaitun-900               |
| Bar segmen          | overlay gelap 24% (kecuali aktif)       | overlay gelap 40%              | outline 2px zaitun-50 offset -2px    |
| Tombol utama        | overlay 8%                              | overlay 16%, scale 0.96        | outline 2px zaitun-900 offset 2px    |
| Tombol tegas        | overlay gelap 24%                       | overlay gelap 40%              | outline 2px zaitun-900 offset 2px    |
| Tombol sekunder/ghost/ikon | overlay 8%                       | overlay 16%                    | outline 2px zaitun-900               |
| Menu item           | overlay 8%                              | overlay 16%                    | outline 2px offset -2px              |
| Daftar/Baris        | overlay 8%                              | overlay 16%                    | outline 2px offset -2px              |
| Daftar/Baris terpilih | overlay gelap 24%                     | overlay gelap 40%              | outline 2px zaitun-900 offset 2px (di luar, di atas panel terang) |
| Cari/Input          | border zaitun-500                       | -                              | outline 2px zaitun-900               |
| Marker              | label nama muncul setelah 200ms, cursor pointer | -                      | outline 2px + label nama             |
| Klaster             | label "12 gunung, tertinggi Level II"   | -                              | outline 2px + label                  |
| Link strip          | garis bawah                             | -                              | outline 2px zaitun-900               |
| Baris legenda, papan status, baris data | tidak ada (info)    | -                              | tidak bisa difokus                   |
```

Tooltip legenda: hover tile di chip legenda tertutup menampilkan label (gaya LabelNama 8.10) "Level II (Waspada) · 24 gunung" di bawah tile, setelah 200ms.

Kontras fokus: outline zaitun-900 terhadap zaitun-50 16,02:1, terhadap peta terfilter sekitar 15:1, terhadap daratan Hemat 14,19:1; outline zaitun-50 terhadap bar zaitun-700 9,32:1. Semua jauh di atas 3:1.

### 21.5 P1: keyboard

```
| Tombol      | Aksi                                                                 | Kapan aktif                          |
|-------------|----------------------------------------------------------------------|--------------------------------------|
| /           | fokus ke Cari/Input                                                  | fokus tidak sedang di kolom teks     |
| Esc         | urutan: tutup popover/menu, lalu kosongkan cari, lalu tutup detail   | selalu                               |
| + atau =    | perbesar peta                                                        | fokus tidak di kolom teks            |
| -           | perkecil peta                                                        | fokus tidak di kolom teks            |
| Panah atas/bawah | pindah baris aktif di daftar (aria-activedescendant)            | fokus di Cari/Input atau daftar      |
| Enter       | pilih baris aktif                                                    | ada baris aktif                      |
```
Teks di Panduan penggunaan: lihat 12.3.

### 21.6 Cari di HP dan tablet (layar pencarian)

Berlaku di bawah kondisi PC (lebar kurang dari 1024, atau tanpa hover dan pointer halus). Di PC tombol dan layar ini tidak ada (display none), karena kartu PC sudah punya kotak cari.

- Tombol pembuka: ikon kaca pembesar 48 x 48 (aria-label dan tooltip "Cari gunung", tooltip di bawah), di baris plakat, 8 di kanan plakat (x = tepi + 144 + 8, y = tepi). Gaya kotak sama dengan tombol Lokasiku. Muat di lebar 320 (x 160 sampai 208, zoom mulai 256) sampai 1023. Tidak menimpa plakat, chip legenda (baris di bawahnya), zoom, atau Lokasiku.
- Layar pencarian: satu panel mengambang, margin 16 dari semua tepi area peta (strip sumber tetap terlihat), radius 24 (padding 16, isi 8), latar zaitun-50, bayangan sheet (bayang-1, penuh bayang-2, hemat garis 1px). Lapis di atas sheet gunung dan scrim (z-dialog). Tinggi dibatasi 100dvh dikurangi 32, dengan cadangan 100vh, supaya keyboard virtual tidak memotong daftar.
- Isi: baris atas (kolom Cari + tombol "Tutup pencarian" 48), judul "Gunung api" dengan jumlah, lalu daftar yang bisa digulir. Daftar, urutan, kelompok, saring, dan baris sama dengan panel PC (panel.js instans kedua, awalan id "cari-hp-").
- Fokus: role dialog, aria-modal true, aria-labelledby ke judul. Fokus masuk ke kolom Cari saat dibuka (keyboard HP terbuka), terkunci di dalam, bagian lain inert, fokus kembali ke tombol pembuka saat ditutup. Esc: hapus teks dulu, lalu tutup.
- Pilih baris: layar tutup, lalu gunung dibuka persis seperti ketuk marker (sheet ringkas, momen khas berlaku). Kata pencarian dikosongkan saat ditutup.
- Gerak: buka geser naik dari bawah (transform, token gerak-sheet, kurva-standar), tutup geser turun (token gerak-sheet-tutup, kurva-keluar). Hanya transform, tanpa fade. Hemat dan reduced motion: tanpa animasi.
- Data sama dengan marker, tanpa panggilan API baru dan tanpa storage.

### 21.7 Wireframe

1024x768:
```
y   0 +----------------------------------------------------------------+
   24 | +-------------+ +-------------------------+              +---+ |
      | |≡ | LOKA     | |LEVEL [I 42][II 24]...  v|              | + | |  legenda x 176
   72 | +-------------+ +-------------------------+              | - | |
   88 | +---------------------------+                             +---+ |
      | | Gunung api           69   |                                   |  panel 400 x 624
      | | [ Cari nama gunung     ]  |          peta                     |  area peta x 440..1000
      | | LEVEL III (SIAGA) · 3     |                                   |
      | | [III] ...                 |        ^II      (I|8)            |
      | | LEVEL II (WASPADA) · 24   |                                   |
      | | [II ] ...                 |    ^I       ^III                  |
      | | LEVEL I (NORMAL) · 42     |                                   |
      | | [ I ] Kelimutu            |                                   |
  648 | |                           |   +-------------------------+     |  bar 400, x 520, y 648
      | |                           |   |(MDPL) Kata Siapa  Pijak |     |
  712 | +---------------------------+   +-------------------------+     |
  728 +----------------------------------------------------------------+
      | MAGMA Indonesia, PVMBG · 12 Des 2026 01.26 WIB · Bukan kanal ... · © OpenStreetMap contributors (ODbL) |
  768 +----------------------------------------------------------------+
```

1280x800 (detail 2 kolom terbuka):
```
y   0 +------------------------------------------------------------------------------------+
   24 | +-------------+ +-------------------------+                                  +---+ |
      | |≡ | LOKA     | |LEVEL [I 42][II 24]...  v|                                  | + | |
   72 | +-------------+ +-------------------------+                                  | - | |
   88 | +------------------------------------------------+                           +---+ |
      | | [<- Daftar]                              [X]   |                                 |  panel 800 x 656
      | | Gunung Kelimutu         | KETERANGAN RESMI     |                                 |  kolom 376 | 376
      | | Kab. Ende, NTT · 1.639  | [teks dari data]     |      peta x 840..1256           |
      | | [papan status 64]       |                      |          ^I terpilih            |
      | | DATA                    | RIWAYAT LAPORAN      |                                 |
      | | Ketinggian   1.639 mdpl | 12 Des 2026 01.26 WIB|                                 |
      | | Wilayah  Kab. Ende, NTT | [isi laporan]        |                                 |
      | | Status  Level I (Normal)| ...                  |                                 |
      | | Waktu data  ...         |                      |  +------------------------+     |  bar 400 di tengah area peta
  680 | | Sumber  MAGMA ...       | [Lihat di MAGMA]     |  |(MDPL) Kata Siapa Pijak |     |  x 848, y 680
  744 | +------------------------------------------------+  +------------------------+     |
  760 +------------------------------------------------------------------------------------+
      | MAGMA Indonesia, PVMBG · 12 Des 2026 01.26 WIB · Bukan kanal peringatan resmi PVMBG · © OpenStreetMap contributors (ODbL) |
  800 +------------------------------------------------------------------------------------+
```
(Tanpa detail: panel 400, area peta x 440..1256, bar di x 648.)

1440x900 (daftar):
```
y   0 +------------------------------------------------------------------------------------------+
   24 | +-------------+ +-------------------------+                                        +---+ |
      | |≡ | LOKA     | |LEVEL [I 42][II 24]...  v|                                        | + | |  zoom x 1368
   72 | +-------------+ +-------------------------+                                        | - | |
   88 | +---------------------------+                                                      +---+ |
      | | Gunung api           69   |                                                            |  panel 400 x 756
      | | [ Cari nama gunung     ]  |                                                            |  area peta x 440..1416
      | | daftar (sekitar 10 baris) |                         peta                               |
      | |                           |                                                            |
  780 | |                           |                +------------------------------+            |  bar 400, x 728, y 780
      | |                           |                |(MDPL)   Kata Siapa    Pijak  |            |
  844 | +---------------------------+                +------------------------------+            |
  860 +------------------------------------------------------------------------------------------+
      | strip 1 baris (40)                                                                         |
  900 +------------------------------------------------------------------------------------------+
```
Detail 2 kolom di 1440: panel 800 (x 24..824), area peta x 840..1416, bar di x 928.

### 21.8 Prinsip P1 untuk PC (pengganti batas 25%)

Dengan panel permanen, batas "kontrol maksimal 25% layar" tidak masuk akal di PC. Penggantinya:
- (a) Area peta bebas (di luar kolom panel dan strip) minimal 50% layar.
- (b) Kontrol yang mengambang di atas area peta (zoom, bar, bagian legenda yang masuk area peta) maksimal 10% dari area peta.

```
| Layar      | Kolom panel (x 0..440) | Strip   | Area peta              | (a)    | Kontrol di area peta          | (b)   |
|------------|------------------------|---------|------------------------|--------|-------------------------------|-------|
| 1024x768   | 440 x 728 = 320.320    | 40.960  | 584 x 728 = 425.152    | 54,1%  | 4.608 + 25.600 + 384 = 30.592 | 7,2%  |
| 1280x800   | 440 x 760 = 334.400    | 51.200  | 840 x 760 = 638.400    | 62,3%  | 30.592                        | 4,8%  |
| 1440x900   | 440 x 860 = 378.400    | 57.600  | 1.000 x 860 = 860.000  | 66,4%  | 30.592                        | 3,6%  |
| 1280x800 detail 2 kolom | 840 x 760 = 638.400 | 51.200 | 440 x 760 = 334.400 | 32,7% | 4.608 + 25.600 = 30.208 (legenda di luar area) | 9,0%  |
```
Detail 2 kolom melanggar (a) di 1280. Ini disengaja: pengguna sendiri yang membuka detail, dan peta tetap terlihat di kanan. Aturan (a) hanya untuk keadaan Daftar. Di 1024 detail 2 kolom tidak dipakai.

Perubahan U9 (halaman detail gunung, hasil audit ukur di Chrome headless 320x640, 360x800, 1280x720):

```
| Temuan | Sebelum                                           | Sesudah (berlaku)                                              |
|--------|---------------------------------------------------|----------------------------------------------------------------|
| 1      | Baris DATA rata tengah, label ikut turun, nilai    | Grid dua kolom, rata atas, kolom label 112, nilai rata kanan   |
|        | 3 sampai 4 baris rata kanan                       | balance; nilai lebih dari 20 karakter ditumpuk di bawah label  |
| 2      | Catatan jarak 3 baris rata kanan di kolom nilai   | Label kiri, angka kanan; catatan t-kecil di bawah, lebar penuh |
| 3      | Ketinggian dua kali (subjudul dan DATA)           | Subjudul detail hanya wilayah; kartu ringkas tetap memuatnya    |
| 4      | Dua tombol bertumpuk rata kanan                   | Grid 2 kolom sama lebar (48); GPS aktif: satu tombol penuh     |
| 5      | Judul 24/32 di panel PC, 28/32 di HP 320, di HP   | .t-halaman 32/40 di semua lebar, di bawah baris tombol, maks 2 |
|        | 360 sudah 32/40 tapi diapit dua tombol            | baris                                                          |
```

---

## Empat hal paling berisiko salah dan cara mengeceknya

Pertama, performa di HP murah: semua anggaran di 19.8 masih angka awal, dan yang paling mungkin jebol adalah fps saat menggeser peta (filter tile pane dan 69 marker SVG) serta waktu sampai peta interaktif di 3G. Cara cek: tambahkan `performance.mark('loka-peta-siap')`, lalu di Chrome DevTools pilih CPU 6x slowdown + Slow 4G, rekam muat ulang di tab Performance (target `loka-peta-siap` <= 5 detik), rekam lagi sambil menggeser peta 5 detik dan lihat jalur Frames (target >= 30 fps), bandingkan tier Hemat dan Normal lewat menu Tampilan, jalankan Lighthouse Mobile 3 kali dan ambil nilai tengah, lalu ulangi di HP Android kelas bawah asli lewat `chrome://inspect`. Kalau Hemat dan Normal hampir sama, pakai filter juga di Hemat; kalau Normal di bawah 30 fps, turunkan Normal jadi tanpa filter. Kedua, warna basemap: filter Normal dihitung dari warna OSM rata-rata (air vs darat hanya 1,34:1), dan opacity Hemat 0.85 baru hipotesis (label kota 7,16:1 di atas kertas). Cara cek: buka zoom 5, 9, dan 14 di sekitar Flores dan Jawa, nyalakan dan matikan baris `filter` atau `opacity` di panel Styles, ambil warna label dan latar dengan eyedropper untuk cek rasio (label kota minimal 7:1), lalu lihat di HP sendiri di luar ruangan. Ketiga, tumpukan elemen di layar pendek: aturan L1 sampai L5 bergantung pada media query tinggi, sehingga safe area iPhone, bar alamat browser yang muncul-hilang, atau huruf sistem yang diperbesar bisa membuat peta terlihat di bawah 160. Cara cek: DevTools ukuran 360x640, 320x568, dan 640x360, nyalakan mode offline di tab Network supaya pita ikut muncul, buka sheet, ukur jarak bawah legenda ke atas sheet dengan ruler, lalu ulangi dengan zoom browser 200%. Pakai `dvh` (bukan `vh`) untuk tinggi supaya bar alamat ikut dihitung. Keempat, klaster grid dan area sentuh marker 48: di zoom 6-9 sekitar Jawa, kotak sentuh marker yang lolos klaster bisa saling tumpuk sehingga ketukan kena gunung yang salah. Cara cek: di Console jalankan `document.querySelectorAll('.marker-gunung').forEach(m => m.style.outline = '1px solid red')`, geser zoom pelan dari 5 ke 10, dan kalau ada kotak yang saling tumpuk lebih dari setengah, naikkan sel grid (48 ke 64 di Normal).

## U14: perbaikan tampilan HP (audit Ryzz)

- **Jendela menu (HP)**: Cara pakai, Pengaturan, Tentang, dan Sumber data dan lisensi melayang di tengah area peta, lebar maksimal 480, margin 16, tinggi maksimal 100dvh - 32, latar redup menutupi plakat dan kontrol. Kepala tetap, isi digulir. Tablet dan PC tidak berubah.
- **Layar cari (HP)**: padding wadah 8, kolom cari, tombol X, dan baris daftar bersudut 8 (16 - 8), tinggi kolom tetap 48. Judul "Gunung api" dan jumlahnya memakai token t-subjudul (18/24).
- **Pita data**: pesan "Data mungkin tertinggal, diambil N jam lalu." dan tombol Muat ulang satu baris (teks 12/16, tombol 32 dengan area ketuk 48). Pita melayang untuk data lama saja dihapus, pita offline tetap.
- **Menu fitur (HP)**: kapsul 56, padding 8, segmen 40 (sudut 20), kapsul sudut 28, lebar maksimal 320. Diam: latar kapsul opacity 0,88 (bukan seluruh kapsul, supaya teks tetap 4,5:1). Disentuh, hover, atau fokus: penuh, redup lagi 3 detik kemudian.
- **Legenda level (tertutup)**: padding 8 kiri dan kanan, chevron digeser 4 supaya jarak visual kiri dan kanan sama.
- **Legenda KRB (HP)**: tertutup sebagai baris 48 "Legenda KRB" + chevron, lebar 200, terbuka maksimal 40% tinggi layar dan bisa digulir. Gambar legenda tetap dari layer resmi, tidak dipecah.

- **U15 kelompok 1**: token `--tinggi-menu-fitur` (64 dasar, 56 di HP) jadi satu-satunya dasar offset sheet, pita data, dan kontrol KRB. Basemap saat KRB menyala: brightness 0,4 (dulu 1,08). Kontras diukur di 390x844 terhadap laut/darat/hutan: 0603 2,0 (laut 1,91, darat 1,95, hutan 2,27), 0602 3,4, 0601 6,0, 0701 6,0, 0702 4,6, 0703 2,8 sampai 3,3. 0603 dan 0703 belum 3:1 di semua latar.

## U16: tombol Muat ulang, legenda level, legenda KRB di HP

- Pita data: padding kiri dan kanan 16. Tombol Muat ulang sekunder ringan: tinggi 32, garis 1px zaitun-300, teks zaitun-900 tebal, sudut 8, padding 12, area ketuk 48 (pseudo-element, pita di atas peta dan strip: z-index --z-atas). Token baru `--jarak-12`.
- Legenda level tertutup: geseran chevron 4 dibuang. Padding wadah 8, semua jarak 8. Lebar 272 (224 di bawah 360). Radius tile 8 = 16 - 8.
- Legenda KRB di HP: kartu lipat dihapus. Tombol ikon info 48 di bawah tombol layer (landscape pendek: di kiri tombol Lokasiku), tampil selama layer menyala. Ketuk membuka jendela di tengah (komponen `.sheet-lisensi`). Tersembunyi saat detail gunung terbuka di tinggi <= 679. Tablet dan PC tetap memakai kartu.
- Kecerahan basemap saat KRB menyala: 0,3 (sapuan 0,3 sampai 1,1: rasio terendah enam warna 2,73 di 0,3).

## U17: perataan legenda, chip persegi, pita data, safe area

- Legenda tertutup: 248 x 48 (200 di bawah 360 tanpa label). Padding kiri 16 menaruh tulisan Level di x 32, garis visual yang sama dengan tiga garis ikon hamburger plakat (kotak ikon 12 + garis mulai 5 - ujung bulat 1 = 16 dari tepi plakat). Jarak plakat ke legenda 8, tinggi 48 sama dengan plakat. Tile level persegi 32 x 32, sudut 8 (16 - padding 8).
- Pita data (footer HP): dua sel. Kiri pesan (padding kiri 16 atau safe area kiri), kanan tombol Muat ulang setinggi pita, menempel ke tepi kanan, tanpa margin, sudut, kotak, dan latar gelap, dengan garis pemisah 1px di kiri (warna garis pita). Tinggi pita minimal 48 + garis atas 1. Token --jarak-12 dihapus.
- Safe area: env() hanya dibaca di tokens.css (--aman-*). Komponen di tepi atas, kiri, kanan memakai --tepi-atas/kiri/kanan = max(--jarak-tepi, safe area). Footer penuh lebar memakai --isi-kiri dan --isi-kanan. Tepi bawah komponen peta tetap --jarak-tepi karena strip sumber (di bawah peta) sudah memegang safe area bawah. viewport-fit=cover sudah ada di index.html.

## U18: jarak kolom cari di layar cari HP dan area ketuk menu fitur

- Layar cari HP: padding kartu 16 (U14 menurunkannya ke 8, sehingga baris cari hanya 8 dari tepi: terukur atas 8, kiri 8, kanan X 8, kolom ke judul 16, judul ke daftar 80 di 320x568, 360x640, 390x844). Sekarang atas, kiri, kanan baris cari 16, kolom ke judul "Gunung api" 16, judul ke daftar 16. Kolom cari dan tombol X tinggi 48 dan rounded 8: pengecualian sengaja dari rumus radius luar - padding, karena jaraknya 16 (sudut tetap satu keluarga dengan kartu PC). Daftar gunung tetap 8 dari tepi kartu (padding baris 8, radius 8) lewat margin negatif 8 pada area gulir. Judul "Gunung api" tanpa padding tambahan, sejajar kolom cari (16).
- Tepi kartu mengikuti `--tepi-atas`, `--tepi-kiri`, `--tepi-kanan` (safe area), bawah 16. Dicek dengan inset 47,0,34,0: kartu mulai di y 47, jarak dalam tetap 16.
- Menu fitur HP: segmen tetap tampil 40, area ketuk 48 lewat `::after` yang meluber 4 ke atas dan bawah (di dalam padding kapsul 56, tidak menimpa segmen lain atau sheet Segera).
- Skrip ukur: aksi `cari-hp-terbuka` (hanya kartu yang diukur, mencetak jarak dalam kartu dan memeriksa 16/16/16/16 dan tinggi 48). Tidak lagi menandai x/y absolut komponen yang dipusatkan, menempel di safe area, atau berjarak kelipatan 8 ke komponen tetangga; ukuran yang membentang di antara dua jarak tepi kelipatan 8 juga lolos. Teks dengan ellipsis tidak dihitung meluber.

## U19: teks rata tengah vertikal

- Penyebab tooltip (label nama gunung) turun ke bawah: di lebar 768 ke atas `body` memberi line-height 24, sedangkan kotak tooltip tingginya hanya cukup untuk isi 16. Baris teks 24 di kotak setinggi isi 16 membuat tinta jatuh lebih rendah dari tengah.
- Aturan: line-height kotak teks dikunci sesuai isi. Kotak yang tinggi dan sudutnya ditentukan sendiri (tooltip, chip, tile, label bar) memakai line-height yang sama dengan tinggi isinya, bukan warisan dari `body`.
- Token `--koreksi-teks-vertikal` (0.0417em, di `tokens.css`): koreksi kecil untuk keseimbangan margin tinta atas dan bawah pada Plus Jakarta Sans, satu sumber untuk semua komponen yang perlu.
- Alat ukur: `node scripts/ukur-tampilan.js --aksi tooltip` mengukur margin tinta atas dan bawah tiap kotak teks; selisih lebih dari 1px dianggap gagal.

## U20: routing, halaman 404, penguncian jalur private

- Rute dikenal (GET dan HEAD, 200, menyajikan `index.html`): `/`, `/mdpl`, `/kata-siapa`, `/pijak`. Metode lain pada rute ini dijawab 405 dengan `Allow: GET, HEAD`.
- Redirect kanonik (301, tabel tetap di `src/app.js`, query string dibuang): `/index.html` ke `/`; `/MDPL`, `/Mdpl`, `/mdpl/` ke `/mdpl`; `/KataSiapa`, `/katasiapa`, `/kata_siapa`, `/Kata-Siapa`, `/kata-siapa/` ke `/kata-siapa`; `/Pijak`, `/PIJAK`, `/pijak/` ke `/pijak`. Selain tabel tidak ada redirect (redirect folder bawaan berkas statis dimatikan).
- Klien: `app.js` membaca `location.pathname` saat mulai. `/kata-siapa` dan `/pijak` membuka sheet Segera dan menyorot segmennya, `/` dan `/mdpl` menampilkan peta. Ketuk segmen memakai `pushState` ke jalur kanoniknya, tombol Back (`popstate`) mengikuti. Semua aset di `index.html` dan `style.css` memakai URL absolut (diawali `/`), manifest `start_url` dan `scope` tetap `/`.
- Service worker (versi 36): navigasi ke rute dikenal dijawab shell. Navigasi ke jalur tak dikenal memakai jaringan dulu; saat offline dijawab `404.html` dari cache dengan status 404. `404.html` dipasang terpisah dari `addAll` karena jawabannya berstatus 404.
- Halaman 404 (`public/404.html`): memakai `tokens.css`, `tipografi.css`, `style.css`, tanpa skrip dan tanpa gaya inline (patuh CSP). Judul "Halaman tidak ditemukan", satu kalimat, satu tombol "Kembali ke peta" (tinggi 48, sudut 16), `noindex`. Kartu mulai 64 dari atas (bukan dipusatkan) supaya jarak tetap kelipatan 8 di semua tinggi layar. Jalur yang diketik tidak ditampilkan.
- Semua jalur non-`/api` yang tak dikenal, termasuk jalur private (`/.env`, `/data/...`, `/src/...`, enkode, titik nol, enkode ganda, huruf besar), menjawab badan dan header yang sama dengan jalur acak. Galat 4xx dari jalur rusak juga jadi 404 yang sama. `/api/*` tak dikenal tetap JSON 404. Dikunci di `test/u20-rute.test.js`.
- HSTS: `max-age=15552000` (6 bulan), tanpa includeSubDomains dan tanpa preload, hanya saat `req.secure` (lewat proxy HTTPS dan `TRUST_PROXY` terisi; `fly.toml` mengisinya 1). Di http lokal tidak dikirim.
- Alat ukur: aksi `halaman-404` membuka jalur yang tidak ada dan mengukur tombol.

## U21: menutup sheet Segera mengembalikan alamat ke /mdpl

- Masalah dari U20: setelah sheet Segera ditutup, alamat tetap `/pijak` atau `/kata-siapa` dan segmennya tetap tersorot padahal yang tampil peta.
- Satu titik: `tutupSheet` di `menu.js`. Tombol X, ketuk scrim, Esc, dan "Kembali ke MDPL" semuanya memanggilnya. Kalau yang ditutup sheet Segera, ia memanggil `saatTutupSegera` (diberikan `app.js`).
- `app.js`: callback menyorot segmen MDPL (`aria-current=page`, lainnya tidak) dan, hanya jika jalur bukan `/mdpl`, memanggil `history.replaceState({fitur:"mdpl"}, "", "/mdpl")`. Tanpa riwayat ganda.
- Berganti dari Kata Siapa ke Pijak (sesama sheet Segera) tidak dianggap menutup. Popstate memanggil `terapkanRute` dengan penanda `dariRiwayat`, jadi tidak ada `replaceState` dan tidak ada loop.
- Ketuk segmen MDPL: alamat didorong dulu (`pushState`), baru sheet ditutup.
- Logika murni (tanpa DOM): `Menu.rencanaTutupSegera(jalur)` dan `Menu.statusSegmen(id, daftar)`. Tes: `test/u21-tutup-segera.test.js`.
- Service worker naik ke versi 37. Tampilan tidak berubah.

## U22: penyelarasan panel gunung, pudar tepi gulir, scrollbar

- Kartu PC: padding 16 (sama dengan layar cari HP), area gulir ditarik margin -8 kiri, kanan, dan bawah. Kolom cari, judul "Gunung api", judul grup, dan tile baris pertama sama-sama 16 dari tepi kiri kartu. Jumlah dan tombol ciutkan 16 dari tepi kanan. Kartu ciut 72 (16 + 40 + 16). Kolom cari rounded 8: pengecualian sengaja dari rumus radius (16 - 16 = 0).
- Judul dan jumlah satu kelas (t-subjudul) di semua tier; baris judul setinggi kolom cari (48 di layar cari HP, 40 di kartu PC).
- Layar cari HP: jarak kolom cari ke tombol X 16.
- Pudar 24 (--tinggi-pudar) di tepi atas dan bawah area gulir lewat mask-image dan atribut data-gulir (public/gulir.js). Pudar atas mulai di bawah judul grup yang menempel (--awal-pudar 32). Kartu yang menggulir dirinya (menu utilitas, info KRB, dialog hapus, lapis sheet gunung) belum dipasangi: mask ikut memudarkan garis tepi dan bayangan, perlu pembungkus isi.
- Scrollbar: scrollbar-width thin, scrollbar-color zaitun-400 di atas jalur transparan (token --warna-scrollbar, --warna-scrollbar-jalur); jalur dipesan (scrollbar-gutter: stable) di area gulir dalam kartu.
- 404: "Kembali ke peta" menuju /mdpl ("/" tetap menyajikan peta).

### U23: legenda vs kartu gunung, dialog Pengaturan, pre-live

- Legenda terbuka di PC menyingkirkan kartu gunung (ciut maupun terbuka): `visibility hidden`, `opacity 0`, `pointer-events none`, atribut `inert` pada `#panel-gunung`, transisi `--gerak-popup` (0 di reduced motion). Bukan `display none`, jadi gulir dan teks cari bertahan. Keputusan ada di fungsi murni `Panel.rencanaKartuSaatLegenda`. Di HP dan tablet sentuh tidak ada perubahan. Ukur sebelum: irisan legenda x kartu gunung 240x72 (ciut) dan 240x192 (terbuka) di 1044x542 dan 1327x1380; sesudah: 0.
- Radio Pengaturan: cincin fokus pindah dari radio ke barisnya (`outline-offset: -2px`), karena radio menempel di tepi kiri `.sheet-daftar` (overflow auto) dan cincin di luar radio terpotong 4 px. Sesudah: terpotong 0, tata letak tidak bergeser.
- Tombol "Selesai" (radius 0) sengaja: `.tombol-sekunder` di dalam wadah 16 berpadding 16 berradius 16 - 16 = 0, sama dengan tombol Batal dan Hapus di dialog Hapus data dan tombol di jendela Tentang. Tombol ikon tutup radius 8 (16 - 8).
- Pre-live: `fly.prelive.toml` (app terpisah, `LOKA_MODE=arsip`, volume sendiri, mesin boleh berhenti saat sepi). Dockerfile sama dengan live.
- SW VERSI 39. Alat ukur: aksi `legenda-pc`, `legenda-pc-panel` (mouse), `dialog-menu`.

### K1: logika Kata Siapa (`public/kabar.js`)

- Modul murni (tanpa DOM, jaringan, storage), `Kabar`, dimuat setelah `jarak.js` dan sebelum `app.js`. Belum dipanggil `app.js`. SW VERSI 40. Tampilan tidak berubah.
- `cariGunung(teks, daftar)` mengembalikan `{ jenis, gunung, prakiraan }` (jenis: cocok, mirip, nama-tak-dikenal, tanpa-nama). Teks pengguna tidak dikirim, tidak disimpan, tidak dikembalikan.
- `urutkanTerdekat` memakai `Jarak.hitungJarakKm`; `gunungTertinggi` memakai `Panel.urut`.
- Semua kalimat tampil ada di `TEKS_KABAR` (dibekukan). Aturan kata: tanpa em-dash; tanpa "aman", "bahaya", "dibuka", "ditutup", "hoaks", "palsu", "asli"; tanpa ajakan atau saran keselamatan buatan sendiri. Dikunci di `test/k1-kabar.test.js`.

### K2: alias nama sebagian (`public/kabar.js`)

- Nama gunung berkata banyak membuat alias otomatis dari data: tiap kata berhuruf 5 atau lebih menjadi alias ke gunung itu (Lewotobi ke dua gunung Lewotobi, Krakatau ke Anak Krakatau). Tanpa daftar tulisan tangan. Kata umum dan nama ambigu tidak dijadikan alias, alias tidak ikut koreksi salah ketik.
- Kecocokan baru `"sebagian"`. Jenis `"cocok"` hanya bila semua hasil `"tepat"`, selain itu `"mirip"`. Nama penuh pada gunung yang sama menang atas alias, tanpa duplikat. Maksimal 5 hasil.
- `TEKS_KABAR.miripBanyak`: "Maksudmu salah satu dari ini?" untuk lebih dari satu kandidat.
- `Lamongan` masuk `NAMA_AMBIGU` (nama kabupaten). `perempuan` masuk `KATA_UMUM` supaya tidak jadi alias. SW VERSI 41.

## Kata Siapa (K3)

Tampilan Kata Siapa memakai komponen yang sudah ada, tanpa gaya baru selain kolom isian dan tata letak sheet.

| Bagian | Isi |
| --- | --- |
| Wadah | `#sheet-kata-siapa` (`.sheet .sheet-kabar`), dialog modal dengan scrim, dikelola menu.js seperti sheet Segera. |
| HP (< 768) | Sheet bawah selebar bar, 8 di atas bar fitur (naik di atas pita offline bila ada). Atas dibatasi 16 di bawah plakat. |
| Tablet (768 sampai 1023) | Rata kiri 24, 8 di atas bar fitur, lebar 400. |
| PC | Panel kiri: x 24, y 88, lebar 400, sampai 16 di atas strip. Kartu daftar gunung disembunyikan (visibility) selama terbuka. |
| Kolom isian | `textarea` 4 baris (tinggi minimal 128), garis 1px zaitun-300, radius 0 (16 - padding 16), maxlength 500, tanpa autofocus. |
| Tombol | "Cek kabar" = `.tombol-tegas` 48. "Hapus isi" = `.tombol-sekunder` 48. "Lihat di peta" = `.tombol-tegas` 48. |
| Hasil | Judul "Data resmi untuk kabar ini" (`tabindex=-1`, fokus pindah ke sini), catatan, catatan prakiraan, kalimat konfirmasi, lalu kartu maksimal 5. |
| Kartu | Nama, wilayah, papan status (8.14), bagian Rekomendasi resmi utuh (nomor, tanggal, pembuat, teks, sumber), tombol Lihat di peta. |
| Rute | `/kata-siapa` membuka sheet langsung. Menutup sheet (X, Esc, ketuk latar) mengembalikan sorotan dan alamat ke MDPL, fokus ke segmen Kata Siapa. |
| Privasi | Teks hanya dibaca lewat `.value` saat tombol ditekan. Tidak dikirim, tidak disimpan, tidak masuk DOM sebagai HTML. Sheet dikosongkan saat ditutup. |

Ukuran terukur (`node scripts/ukur-tampilan.js --aksi kata-siapa-hasil`, `kata-siapa-pc`, mode arsip, data lama):

| Layar | Sheet (x, y, lebar x tinggi) | Catatan |
| --- | --- | --- |
| 360 x 740 | 16, 80, 328 x 467 | bawah 547, bar mulai 555 (jarak 8) |
| 390 x 844 | 16, 80, 358 x 571 | bawah 651, bar mulai 659 (jarak 8) |
| 768 x 1024 | 24, 88, 400 x 727 | bawah 815, bar mulai 823 (jarak 8) |
| 1280 x 800 | 24, 88, 400 x 607 | bawah 695, strip dan pesan data mulai 711 |

Semua tombol minimal 48. Sheet tidak menimpa plakat, pesan "Data mungkin tertinggal", maupun strip sumber.

## Gunung terdekat di Kata Siapa (K4)

Blok kedua di panel Kata Siapa, memakai pengendali jarak yang sudah ada (`kendaliJarak`). Tanpa endpoint baru, tanpa penyimpanan baru, lokasi dan teks pengguna tidak dikirim ke server mana pun. SW VERSI 43.

| Bagian | Isi |
| --- | --- |
| Urutan | Kolom dan tombol, lalu hasil kabar, lalu blok "Gunung terdekat dari kamu" (garis halus 1px di atasnya, jarak 16). Dipilih karena fokus Cek kabar pindah ke judul hasil dan kabar adalah tujuan utama panel. Sebelum ada hasil kabar, blok terdekat langsung di bawah tombol Cek kabar dan Hapus isi. Urutan Tab sama dengan urutan layar. |
| Tombol | Satu tombol `.tombol-sekunder` 48 selebar penuh, teks "Lihat jarak" (`Jarak.TEKS.tombol`). Lokasi hanya diminta saat tombol diketuk. Membuka panel tidak meminta apa pun. Izin yang sudah diberikan tetap ditangani `app.js` saat halaman dibuka (jalur "Lihat jarak" yang ada). |
| Keadaan | Awal: tombol. Memuat: "Mencari lokasi..." (fokus di pesan, `role=status`). Ditolak atau tidak tersedia: pesan `Jarak.TEKS` dan "Coba lagi". Tidak didukung: pesan saja. Berhasil: asal titik ("Titik dari GPS" atau "Titik pilihanmu"), catatan, tiga kartu, fokus ke judul blok. Titik manual tersimpan (`loka-titik-manual`) langsung dipakai dan hilang lewat "Hapus data saya". |
| Kartu | Sama dengan kartu hasil kabar: nama, wilayah, papan status (level persis MAGMA, waktu data WIB), baris jarak, rekomendasi resmi (teks dilipat, lihat R1), "Lihat di peta". Tiga gunung dari `Kabar.urutkanTerdekat`. |
| Baris jarak | Komponen baris data: label "Jarak garis lurus" (14/24 redup), nilai `Jarak.teksJarak` (isi-tebal), tinggi 48, di antara papan status dan rekomendasi. Catatan satu kali per blok: "Jarak garis lurus ke titik gunung, bukan jarak tempuh." Tanpa warna level, tanpa perbandingan dengan radius atau zona. |
| Jarak di kartu kabar | Bila posisi sudah diketahui, kartu hasil kabar memuat baris jarak yang sama. Bila belum, tidak ada baris dan tidak ada permintaan lokasi. |
| Pembaruan | `Jarak.ikuti(fungsi)` (baru) memanggil pendengar tiap keadaan atau posisi berubah dan mengembalikan fungsi berhenti. Blok terdekat dibangun ulang; kartu kabar hanya ikut kalau titiknya berubah; isi kolom tidak disentuh. `menu.js` memanggil `isi.lepas()` tiap sheet ditutup, jadi buka tutup berulang tidak menumpuk pendengar. `Jarak.posisi()` (baru) memberi salinan `{lat, lon, asal}`. |
| Luring | Panel bekerja dari data tersimpan. Pesan data lama tampil di blok kabar dan blok terdekat. |

Ukuran terukur (`node scripts/ukur-tampilan.js --aksi kata-siapa-terdekat`, `kata-siapa-terdekat-pc`, mode arsip, titik manual palsu di Jawa Tengah, tanpa GPS):

| Layar | Sheet (x, y, lebar x tinggi) | Catatan |
| --- | --- | --- |
| 360 x 740 | 16, 80, 328 x 467 | bawah 547, bar mulai 555. Kartu 296 lebar, kanan 16 dari tepi sheet |
| 390 x 844 | 16, 80, 358 x 571 | bawah 651, bar mulai 659 |
| 768 x 1024 | 24, 88, 400 x 727 | bawah 815, bar mulai 823 |
| 1280 x 800 | 24, 88, 400 x 607 | bawah 695, strip dan pesan data mulai 711 |
| 360 x 640 | 16, 80, 328 x 367 | bawah 447, bar mulai 455 |
| 640 x 360 (landscape) | 120, 72, 400 x 183 | bawah 255, pesan data mulai 263. Angka lama: sudah diganti aturan R1 di bawah |

Baris jarak 48 tinggi, semua tombol (Lihat jarak, Lihat di peta) 48. Isi digulir di dalam sheet sampai tombol kartu terakhir terlihat. Tidak ada yang menimpa plakat, pesan "Data mungkin tertinggal", strip sumber, atau bar fitur. Landscape pendek mengikuti R1 di bawah.

Perapian K4: radius dalam tetap 0 (16 - padding 16), semua jarak CSS baru kelipatan 8 (dijaga tes), warna hanya token, teks 16 di kolom (iOS tidak memperbesar), fokus berpindah ke judul blok atau judul hasil bila bagian yang difokus dibangun ulang.

Tidak bisa dicek tanpa perangkat nyata: keyboard virtual (iOS dan Android) menutupi tombol atau tidak, perilaku Back sistem Android di PWA terpasang, dialog izin lokasi asli beserta GPS, pembaca layar nyata (TalkBack, VoiceOver) untuk pengumuman `role=status`, gulir sentuh momentum di sheet, ukuran area aman (notch) di perangkat.

## Revisi Kata Siapa (R1)

SW VERSI 44.

| Bagian | Isi |
| --- | --- |
| Rekomendasi resmi | Khusus kartu di panel Kata Siapa (hasil kabar dan gunung terdekat). Teks disembunyikan di balik satu tombol `.tombol-sekunder` selebar kartu, minimal 48: "Lihat rekomendasi resmi" atau "Tutup rekomendasi", dengan `aria-expanded` dan `aria-controls`. Bawaan tertutup, status tidak disimpan (kartu yang dibangun ulang kembali tertutup). Teks tidak diringkas atau diubah. Nomor laporan, tanggal, pembuat, sumber, papan status, dan jarak selalu terlihat. Sheet dan panel gunung tidak berubah. |
| Landscape pendek | `(max-height: 479px) and (orientation: landscape) and (max-width: 1023.98px)`: sheet di kiri bar fitur (x tepi, lebar maksimal 400, jarak 8 ke bar), dari 16 di atas sampai 8 di atas batas bawah area peta. Plakat disembunyikan selama sheet terbuka. Tombol cari di belakang sheet. Pita offline berada di kolom bar, jadi tidak tertutup. |
| Landscape sempit | Lebar di bawah 600: teks papan status turun ke bawah kotak level. |

Ukuran terukur (mode arsip, `--aksi kata-siapa-hasil`):

| Layar | Sheet sebelum | Isi terlihat sebelum | Sheet sesudah | Isi terlihat sesudah | Kartu pertama |
| --- | --- | --- | --- | --- | --- |
| 640 x 360 | 120, 72, 400 x 183 (menimpa bar) | 103 | 16, 16, 272 x 239 | 159 | 1160 ke 722 |
| 360 x 740 | 16, 80, 328 x 467 | 387 | sama | 387 | 1280 ke 632 |

## Kata Siapa gaya "tanya LOKA" (R2)

SW VERSI 45. Menggantikan tata letak Kata Siapa di K3, K4, dan R1 (rekomendasi dilipat tetap berlaku).

| Bagian | Isi |
| --- | --- |
| Susunan | Kepala, hasil (digulir), saran, kolom ketik. Kolom ketik paling bawah. |
| Posisi | HP dan tablet: sheet di dasar area peta, di tempat bar fitur (16 atau 24 dari bawah), radius 16 di semua sudut. PC: panel kiri, kolom ketik di bawah panel. Landscape pendek: kiri, lebar maksimal 400, plakat disembunyikan, saran disembunyikan setelah ada hasil. |
| Bar fitur | Turun keluar layar (transform dan opacity, `--gerak-popup`), kembali saat ditutup. Pita offline turun ke tempat bar. Masuknya sheet paling lama 240 ms. Reduced motion: 0 ms. |
| Fokus | Kolom ketik difokus saat dibuka. Setelah kirim, fokus ke judul hasil. Urutan Tab: tutup, tombol hasil, saran, kolom, Kirim, Hapus isi. |
| Keyboard virtual | `visualViewport`: `--tumpang-keyboard` mengangkat sheet; plakat dan saran (setelah ada hasil) disembunyikan. |
| Kolom | Tinggi 48, tumbuh sampai 96 (`field-sizing`), teks 16. Enter mengirim, Shift+Enter baris baru. Kirim dan Hapus isi tombol ikon 48 x 48 dengan `aria-label`; Hapus isi tampil setelah ada hasil. |
| Saran | Gunung api terdekat, Gunung level tertinggi, Gunung level Siaga, Cek kabar gunung. Digulir mendatar. |
| Perintah | `public/perintah.js`: nama gunung menang atas kata perintah; kata perintah hanya berlaku di kalimat sampai 6 kata; nama tepat membuang hasil mirip. |
| Level | Daftar baris (nama, label level MAGMA, wilayah), waktu data WIB, sumber, penafian. Diketuk membuka gunung di peta. |
| Terdekat | Lokasi diminta hanya setelah perintah. Blok terdekat lama yang selalu tampil dihapus. |
| Tak dikenal | Bantuan netral berisi contoh perintah, tanpa kartu. |
| R3 | Lihat "Peta ikut menjawab (R3)" di bawah. |

## Peta ikut menjawab (R3)

SW VERSI 46. Perhitungan di `public/peta-kabar.js` (murni), lapisan Leaflet di `app.js`. Semua di sisi klien.

| Bagian | Isi |
| --- | --- |
| Lapisan | Satu layerGroup di pane `kabar` (z 450: di atas tile, di bawah penanda gunung), tidak interaktif. Warna zaitun-900 (garis, titik) dan zaitun-700 (cincin), tanpa warna level. |
| Terdekat | Titik pengguna, tiga garis putus 8/8 dengan label jarak di tengah, tergambar 400 ms sesudah peta bergeser. Cincin 10, 25, 50 km hanya bila gunung terdekat paling jauh 100 km, dengan catatan "Cincin jarak diukur dari titikmu, bukan batas wilayah resmi." |
| Nama | Titik kecil di tiap gunung, peta ke sana (satu gunung zoom 11). Sheet tetap terbuka. |
| Level | Sampai 10 gunung: peta memuat semuanya. Lebih: peta tidak bergerak. |
| Gerak | `fitBounds` (bukan flyTo, 10.3), paling lama 800 ms. Hemat dan reduced motion: tanpa animasi. |
| Ruang aman | `paddingSheet`: sheet di bawah mengisi padding bawah, sheet di kiri mengisi padding kiri. Kanan 72 untuk kolom tombol. |
| Sheet HP dan tablet | Selama jawaban tampil di peta: tepi atas di y 272 (tinggi minimal 320), latar redup bening. Ketuk latar tetap menutup. |
| Batas peta | Selama jawaban tampil: batas geser dilepas dan zoom minimum 2; dikembalikan saat dibersihkan. |
| Pembersihan | Perintah baru, Hapus isi, tutup sheet, Hapus data saya. Penyegaran data dengan jawaban sama tidak menggambar ulang. |

## Kata Siapa mulai di tengah (R4)

SW VERSI 47. Menggantikan posisi sheet dan baris saran di R2. Atribut `data-keadaan` di `.kabar-isi`: `awal` atau `dok`.

| Bagian | Isi |
| --- | --- |
| Awal | Kartu di tengah area peta, lebar min(560px, 100% - 32px), tinggi mengikuti isi, latar `--warna-scrim` tanpa blur. Urutan: judul, tagline, kolom dan Kirim, saran. Naik di atas keyboard (`--tumpang-keyboard`), dan di atas pita data kalau ada. |
| Dok | Setelah perintah pertama (kolom kosong tidak dihitung). HP dan tablet di bawah, PC panel kiri dengan tinggi mengikuti isi sampai 16 di atas batas bawah area peta. |
| Hapus isi | Kembali ke awal, peta dibersihkan, fokus ke kolom. |
| Landscape pendek (tinggi < 480) | Tidak ada keadaan tengah, tetap tata letak dok. |
| Saran | Dibungkus ke beberapa baris, tombol minimal 48. Tampil hanya kalau seluruh isi muat tanpa gulir, kalau tidak disembunyikan utuh. |
| Urutan Tab | Tutup, tombol hasil, kolom, Kirim, Hapus isi, saran. |
| Gerak | FLIP dengan transform, opacity, dan clip-path. Durasi `--gerak-sheet` (maksimal 400 ms), isi memudar masuk setelah sepertiga awal (maksimal 240 ms). Buka: segmen bar menjadi kartu. Tutup: tiruan kartu (`.kabar-bayang`, tanpa id, `inert`) menyusut ke segmen lalu dibuang. Reduced motion: tanpa animasi. |

## Kata Siapa wadah bawah (R6)

SW VERSI 48. Menggantikan tata letak sheet, keadaan `awal` dan `dok`, panel kiri PC, dan animasi FLIP (R2 dan R4). Logika hasil, pembaca perintah, dan lapisan peta tidak berubah.

| Bagian | Isi |
| --- | --- |
| Wadah | `#sheet-kata-siapa.sheet-kabar`, `role="region"`, bukan modal: tanpa scrim, tanpa jebakan Tab, ketuk dan geser peta tidak menutup. Lebar area peta dikurangi tepi. Radius 32, padding 8, anak 24, isi panel 8. Isi dibatasi 720 dan dipusatkan. |
| Urutan di layar (atas ke bawah) | Panel hasil, saran, baris judul (MDPL, "Kata Siapa", Pijak), kolom ketik, Kirim, Hapus isi. |
| Urutan DOM dan Tab | MDPL, Pijak, kolom, Kirim, Hapus isi, saran, tombol hasil. |
| Panel hasil | Muncul setelah perintah pertama. Maksimal 38,2% tinggi area peta (50% bila tinggi < 480), digulir di dalam, dan tidak sampai menutupi kontrol peta kanan. |
| Saran | Disembunyikan utuh bila wadah tidak muat, panel hasil tidak mendapat 240 px, keyboard virtual tampil, atau tinggi < 480. |
| Menutup | MDPL atau Esc. Pijak membuka sheet Segera. Membuka detail gunung, legenda, layar cari, atau menu juga menutup, seperti sebelumnya. |
| Tinggi < 480 | Plakat, tombol cari, legenda, dan kontrol peta disembunyikan selama terbuka. Lebar 600 ke atas: baris judul dan kolom sejajar, peta disisakan 80 px. |
| Gerak | Wadah dan panel naik (opacity dan transform), bar fitur turun dan kembali. Hapus isi: panel turun. Tutup: wadah langsung hilang, bar naik. Reduced motion: tanpa animasi. |

## R7: Kata Siapa satu baris dengan tab judul (SW VERSI 49)

Mengikuti desain pemilik. Menggantikan urutan layar, urutan Tab, radius, lebar, dan tata letak landscape di bagian R6 di atas. Logika perintah, peta, jarak, dan teks resmi tidak berubah.

```
   [chip saran, dibungkus]
   [panel hasil]                  <- di atas chip
      ╭ Kata Siapa ╮              <- tab, tepi kiri rata dengan kolom
   ╭──┴────────────┴──────────────────╮
   │ (MDPL) (Tanya atau kabar ↑) (Pijak) │
   ╰──────────────────────────────────╯
```

| Bagian | Isi |
| --- | --- |
| Kapsul | Warna sama dengan bar fitur, di tempat bar. Padding 8, pil dan kolom 64, tinggi 80, radius 40 = 32 + 8. Maksimal 880, dipusatkan. |
| Pil | 56 di lebar < 480, 96 di atasnya. Latar zaitun-800. Pijak memuat "Segera". |
| Kolom | Kotak terang radius 32 berisi textarea dan Kirim 48 (radius 24 = 32 - 8). Tumbuh sampai 96; di tinggi < 480 tetap satu baris. |
| Tab judul | `h2`, tinggi 32, sudut atas 16, permukaan sama dengan kapsul. Bukan tombol. |
| Chip | Permukaan terang sendiri, garis zaitun-200 dan bayangan. Aturan sembunyi sama dengan R6. |
| Panel hasil | Kartu terang radius 24 padding 16 (8 di layar pendek). Kepalanya memuat judul dan Hapus isi 48. Tanpa pudar gulir (mask memudarkan kartunya sendiri), memakai scrollbar tipis. |
| Urutan Tab | MDPL, kolom, Kirim, Pijak, chip, Hapus isi, tombol hasil. |
| Gerak | Kapsul naik 200 ms, lalu tab keluar dari tepi atasnya 120 ms. Reduced motion: tanpa animasi. |

## R8: perbaikan Kata Siapa, saran baru, dan morph dari pil (SW VERSI 50)

**Lapisan lain.** Membuka Kata Siapa menutup detail gunung (panel PC dan sheet), menu, legenda, layar cari HP, dan mode pilih titik. Seluruh isi kartu panel disembunyikan selama Kata Siapa terbuka.

**Garis putus-putus di laut.** Garis yang memancar dari pelabuhan adalah gambar bawaan ubin OpenStreetMap (rute feri), bukan lapisan LOKA. Lapisan jawaban selalu hanya memuat satu jawaban.

**Saran (urutan).** Gunung api terdekat, Gunung level Siaga, Gunung api tertinggi, Gunung di Jawa Timur, Cek kabar gunung. Di bawah 480 px berbentuk grid dua kolom (tinggi 64, sudut 16), tombol terakhir selebar penuh.

**Perintah baru.**

| Ketikan | Jawaban |
| --- | --- |
| gunung api tertinggi, elevasi tertinggi | tiga gunung dengan elevasi terbesar, urut menurun, ditulis "Elevasi ... mdpl" |
| gunung di Jawa Timur | gunung di provinsi itu, maksimal 6 kartu, sisanya dihitung. Salah ketik ringan diterima |
| ringkasan level | jumlah gunung per level, label persis MAGMA, tanpa gerak peta |

"level tertinggi" dan "tertinggi" saja tetap berarti level.

**Morph.** FLIP pada elemen asli, hanya transform, opacity, dan clip-path (tanpa scale, tanpa tiruan). Total 480 ms (dua kali `--gerak-panel`), kurva `cubic-bezier(0.3, 1.2, 0.4, 1)`.

| Bagian | Waktu |
| --- | --- |
| Kapsul tumbuh, pil MDPL dan Pijak bergeser, judul naik jadi tab, permukaan terang melebar jadi kolom | 0 sampai 360 ms |
| Placeholder dan tombol Kirim memudar masuk | 264 sampai 384 ms |
| Saran muncul | 360 sampai 480 ms |

Menutup lewat MDPL atau Esc memutar garis waktu yang sama terbalik. Tanpa animasi: reduced motion, tier hemat, alamat `/kata-siapa` yang dibuka langsung, tombol Back dan Forward, dan pindah ke jendela lain.

Animasi naik lama (`kabar-naik`, `kabar-tab`) dihapus. Panel hasil hanya memudar masuk, dan tingginya hanya menghindari tombol peta yang beririsan mendatar dengan wadah.

## R9: menu, Pijak, tab satu bentuk, saran, dan sheet Segera (SW VERSI 51)

**Menu.** Selama menu terbuka, bar cari (kartu PC, tombol kaca pembesar HP dan tablet) memudar 200 ms dan kembali saat menu menutup. Di bawah 1024 px chip legenda memudar di tempatnya.

**Menu saat Kata Siapa terbuka.** Kata Siapa tetap terbuka. Scrim menu berada di atas kapsul, jadi ketukan di luar menu hanya menutup menu. Esc menutup menu dulu, Esc berikutnya menutup Kata Siapa. Item menu yang membuka jendela tetap menutup Kata Siapa.

**Ke Pijak.** Kapsul morph balik ke pil dengan laju 1,5x (320 ms), lalu sheet Segera naik (320 ms). Total sekitar 660 ms. Sorotan segmen langsung di Pijak.

**Tab judul.** Tidak lagi terbang dari segmen. Kakinya selalu di tepi atas kapsul yang sedang tumbuh, tingginya keluar dari tepi itu, dengan waktu dan kurva yang sama. Lengkung 8 px di kedua kaki membuatnya terbaca satu bentuk. Kartu cari PC memudar dan bergeser 16 px ke kiri selama 360 ms, dan mulai kembali saat kapsul menutup.

**Saran.** Tiap baris masuk dengan pudar dan geser 32 px: baris ganjil dari kiri, genap dari kanan, bertahap 40 ms, 160 ms per baris, selesai di 480 ms. Menutup memutar balik, jadi tiap baris keluar ke sisi asalnya. Hanya transform dan opacity. Reduced motion dan tier hemat: tanpa animasi.

**Sheet Segera.**

| Bagian | Ukuran |
| --- | --- |
| Wadah | radius 16, padding 8. Di PC duduk 8 di atas bar fitur |
| Chip "Segera" | tinggi 32, radius pil, latar zaitun gelap |
| Judul | "LOKA: <nama>", 8 di bawah chip |
| Kalimat | tagline fitur, teks 16 dari tepi wadah |
| Tombol | "Kembali ke MDPL", tinggi 48, radius 8 (16 - 8), 24 di bawah kalimat |

Kalimat "Untuk sekarang, pakai MDPL dulu." dihapus.

## R11: segmen terbang menjadi tab, perintah baru, dan daftar contoh (SW VERSI 52)

**Tab judul.** Menggantikan gerak R9. Tab berangkat dari kotak segmen "Kata Siapa" (posisi, ukuran, sudut, huruf) dan mendarat di tepi atas kapsul, 0 sampai 360 ms, kurva sama dengan kapsul. Yang dianimasikan lebar, tinggi, margin atas, padding, sudut, dan huruf asli, tanpa scale dan tanpa clip-path. Margin atas mengimbangi tinggi supaya elemen lain tidak bergeser. Kaki lengkung 8 memudar masuk di 240 sampai 360 ms. Selama morph ada bayangan sewarna 8 di bawah tab untuk menutup celah akibat kurva yang lewat sedikit. Menutup memutar balik.

**Perintah baru** (aturan kata di `perintah.js`, tanpa AI, hanya data yang sudah dimuat).

| Perintah | Jawaban |
| --- | --- |
| "gunung terendah" | 6 kartu dari elevasi terendah, sisanya dihitung |
| "elevasi di atas 3000", "di bawah 1.000 mdpl" | jumlah dan maksimal 6 kartu |
| "gunung di Sumatera" (juga Jawa, Bali, Nusa Tenggara, Sulawesi, Maluku, Kalimantan, Papua) | jumlah dan maksimal 6 kartu. Aktif hanya kalau semua provinsi di data ada di tabel |
| "bandingkan Merapi dan Semeru" | dua kartu berdampingan: level, elevasi, provinsi, waktu data |
| "berapa gunung level Siaga" | jumlah dari data |
| "data diperbarui kapan" | waktu data WIB dan sumber |
| teks berisi banyak nama | 3 kartu, "dan N gunung lainnya" |
| tidak dikenali | "Belum bisa menjawab itu.", tiga contoh termirip, tombol "Contoh lain" |

**Contoh lain.** Chip keenam. Panel menampilkan 11 contoh dalam kelompok Dekat, Level, Wilayah, Elevasi, Nama, Bandingkan. Mengetuk contoh mengisi kolom lalu menjalankannya. Di HP chip menjadi grid dua kolom, tiga baris. Di layar pendek chip disembunyikan (seperti sebelumnya), daftar dibuka lewat tombol pada jawaban "tidak dikenali".

## R12: tombol Pijak, warna hapus, peta mengikuti jawaban, kartu ringkasan, pudar kolom (SW VERSI 53)

**A. Tombol Pijak / Segera.** Judul 16/20 tebal, subteks 12/16 biasa di semua lebar (rasio 1,33), jarak antar baris 0, blok di tengah. Aturan yang sama dipakai semua segmen bar dan pil kapsul supaya judulnya sejajar. Tinggi (40, 48, 64) dan radius tidak berubah. Koreksi optis `padding-top` pada segmen Segera dihapus.

| Tombol | Sebelum (judul / subteks) | Sesudah (judul / subteks, atas / bawah blok) |
| --- | --- | --- |
| Bar HP 40 (360, 390) | 14/16 dan 12/16 | 16/20 dan 12/16, 2 / 2 |
| Bar 1280, 48 | 14/16 dan 14/24, atas 4,8 bawah 3,2 | 16/20 dan 12/16, 6 / 6 |
| Pil Kata Siapa 64 | 14/16 dan 12 atau 14 | 16/20 dan 12/16, 14 / 14 |

**B. Warna aksi hapus.** Token `--warna-hapus` #BB0916 (merah Level IV, keputusan Ryzz di R12) menggantikan `--warna-bahaya`. Kontras 6,48:1 di zaitun-50 dan 5,51:1 di zaitun-100. Dipakai pada: tombol tempat sampah Kata Siapa, "Hapus data saya" di menu, tombol "Hapus" di dialog, silang hapus pencarian (panel PC dan layar cari), dan "Hapus pencarian" pada hasil kosong. Hover dan tekan berlatar merah 12%.

**C. Peta mengikuti jawaban.** Jawaban berupa himpunan gunung menyisakan hanya penanda yang cocok (semua yang cocok, bukan hanya yang jadi kartu). Penyaringan dilakukan sebelum pengelompokan, jadi klaster dan angkanya dihitung dari yang cocok saja. Ringkasan level, jumlah tanpa level, waktu data, dan bantuan tidak menyaring. Hapus, mengubah isi kolom, dan menutup Kata Siapa mengembalikan semua penanda (pudar 160 ms; tanpa gerak di tier hemat dan reduced motion). Satu gunung yang sudah terlihat tidak mengubah zoom. Lebih dari 10 gunung: peta tetap menyesuaikan, tanpa titik penanda tambahan.

**D. Kartu ringkasan.** Pita level (label persis MAGMA), nama, elevasi, provinsi, waktu data WIB, jarak bila titik diketahui, lalu "Lihat di MDPL". Sumber dan "bukan kanal peringatan resmi" tampil di atas daftar. Rekomendasi resmi tidak lagi diulang di Kata Siapa. "Lihat di MDPL" memutar balik morph lalu membuka detail lengkap lewat jalur pilih yang sama dengan daftar. Kartu bersudut 8 (panel 24 dikurangi padding 16).

**E. Pudar kolom dan Kirim.** Buka: mulai 200 ms, lama 160 ms. Tutup: pudar 120 ms dulu, baru morph balik (menuju sheet Segera dipercepat dua kali). Kolom kosong membuat ikon Kirim pudar, transisi 120 ms. MDPL tidak punya kolom di dasar layar, jadi tidak ada pergantian teks placeholder di tempat yang sama: placeholder Kata Siapa hanya memudar masuk dan keluar.

**F. Ritme teks panel hasil (R13, SW VERSI 54).** Berlaku di semua keadaan panel dan semua lebar.

| Pasangan | Jarak | Sebelum |
| --- | --- | --- |
| Judul ke teks pendukung | 8 | 20 |
| Antar baris teks pendukung (sumber, hitungan, waktu) | 4 | 8 |
| Teks ke daftar, kartu, ringkasan, atau contoh (dan sebaliknya) | 16 | 0 sampai 28 |

- Teks pendukung memakai `.t-kecil` (14/24). Judul `.t-subjudul` 18 atau 20, rasio 1,29 sampai 1,43. Di bawah 360 judul 16, rasio 1,14.
- Baris judul setinggi judulnya (minimal 36). Tombol hapus tetap 48, diposisikan di pojok kanan di luar aliran, tengahnya sejajar tengah judul. Tanpa margin negatif.

## R14: menu tiga kelompok, Kontak Darurat, Syarat, Privasi, dan izin lokasi (SW VERSI 55)

**Menu.** Kelompok 1: Kontak Darurat, Pengaturan. Kelompok 2: Tentang LOKA, Syarat dan Ketentuan, Privasi dan Penyimpanan, Cara Pakai, Sumber data dan lisensi. Kelompok 3 (kaki): tautan GitHub, logo kampus, keterangan pembuat. Pemisah 1px `--warna-garis-halus`, jarak 16 atas dan bawah. "Hapus data saya" pindah ke Pengaturan (dan ada juga di Privasi).

**Layar pendek** (tinggi di bawah 720, lebar di bawah 768): item kelompok 1 dan 2 jadi dua kolom tanpa ikon, tinggi tetap 48. Tentang LOKA selebar penuh. Di 320x568 dengan pita data lama, menu masih bergulir 45px (394 dari 349). Di layar pendek menu menumpuk di atas bar fitur (13px di 360x640).

**Logo kampus** berwarna putih, jadi diberi alas `--warna-permukaan-gelap`. Tampil hanya setelah berkas termuat; gagal dimuat: elemen dilepas.

**Izin lokasi.** Dialog memakai wadah dialog hapus. Diingat hanya selama halaman hidup, dan hanya setelah "Izinkan lokasi". "Nanti saja", Esc, dan ketuk latar tidak memanggil geolokasi. Izin yang sudah granted tidak memunculkan dialog. Keadaan baru pengendali jarak: `ditunda`.

**Ikon tombol KRB:** peta lipat, panel tengah terisi saat aktif. Perilaku layer tidak berubah.

**Audit penyimpanan (dasar teks Privasi).**

| Apa | Di mana | Tujuan | Lama |
| --- | --- | --- | --- |
| Titik manual `{v,lat,lon}` | localStorage `loka-titik-manual` | jarak tanpa GPS | sampai diganti GPS atau dihapus |
| Pilihan kinerja peta | localStorage `loka-tampilan` | tampilan | sampai Otomatis dipilih atau dihapus |
| Berkas aplikasi | Cache `loka-shell-v55` | tetap terbuka tanpa jaringan | sampai versi baru |
| Respons data publik terakhir | Cache `loka-api` | sinyal lemah | sampai diganti |
| Potongan peta OSM (maks 300) dan waktu simpannya | Cache `loka-tile` | sinyal lemah | sampai tergeser batas |
| Posisi GPS dan teks Kata Siapa | memori halaman | jarak, jawaban | sampai halaman ditutup |
| IP dan hitungan permintaan `/api` | memori server | batas laju | jendela 60 detik, dibersihkan berkala |

Cookie, sessionStorage, dan IndexedDB: tidak ditulis kode (sessionStorage hanya ikut disapu oleh "Hapus data saya"). Tidak ada analitik. Server tidak menulis log akses. Permintaan keluar dari browser: ubin OpenStreetMap, dan WMS KRB saat layernya dinyalakan. Tidak ada banner cookie karena penyimpanan hanya untuk fungsi.

**Belum dikerjakan:** tombol "Medan". OpenTopoMap (CC-BY-SA) boleh dipakai dengan atribusi, tanpa jaminan layanan, dan README proyeknya menyebut ubin raster lama usang. Tombol keempat di kolom kanan juga perlu diatur ulang di layar pendek.

## R15: kaki menu, logo kampus, Kontak Darurat, dan tombol hapus (SW VERSI 56)

**Kaki menu.** Tautan GitHub jadi tombol ikon 48x48 (ikon "kode" `</>` buatan sendiri, bukan logo GitHub), dengan `aria-label` dan tooltip "GitHub loka". Sebaris dengan logo, jarak 16. Ikonnya berkelas `menu-kaki__ikon` supaya tidak ikut disembunyikan di layar pendek.

**Logo kampus** satu warna (putih di atas transparan). Digambar ulang `--warna-zaitun-700` lewat CSS `mask`, tanpa alas, tinggi 40. Kontras 9,32:1. Berkas tidak diubah; `<img>` tetap ada (tembus pandang) untuk ukuran dan teks `alt`.

**Kontak Darurat.** Tiga kelompok berlabel. Tiap baris minimal 64: nomor (kolom 72, angka tabular), nama tebal dan keterangan 14 redup, kotak ikon telepon 40 (sudut 0 = wadah 16 dikurang jarak 16). Ambulans satu baris dengan dua tombol 56x48 (118 dan 119).

**Hapus data saya.** Tinggi 48, garis 1px, teks, dan ikon `--warna-hapus`, latar transparan; hover dan tekan merah 12% (5,22:1). Selektor memakai dua kelas karena `.tombol-sekunder` ditulis lebih bawah.

**Ukuran (Chrome headless, mode arsip).**

| Layar | Tinggi baris Kontak | Isi / ruang sheet Kontak | Menu (isi / ruang) |
| --- | --- | --- | --- |
| 320x568 | 72 sampai 97 | 603 / 327, bergulir di dalam | 394 / 349, bergulir |
| 360x640 | 64 sampai 96 | 571 / 415, bergulir di dalam | 394 / 394 |
| 390x844 | 64 sampai 65 | 507 / 507 | 546 / 546 |
| 1280x800 | 64 sampai 65 | 531 / 531 | 602 / 602 |

Semua target ketuk di menu dan sheet Kontak minimal 48.

## R18: baris kaki menu (SW VERSI 58)

**Tautan GitHub.** Ikon `mark-github` 24 dan tulisan "GitHub" (jarak 8) dalam satu tautan, tinggi minimal 48, gaya teks `t-isi` seperti item menu, warna `--warna-zaitun-700`. `aria-label` dan tooltip tetap "GitHub loka".

**Baris.** Tautan di kiri, logo kampus di kanan, sejajar tengah. Kalau tidak muat, logo turun ke baris berikutnya dan tetap rata kanan. Jarak dalam memakai padding 8, tanpa margin negatif.

## R19: perbaikan tampilan HP (v2.0.1, SW VERSI 59)

**Kata Siapa.** Di bawah 768, saran (termasuk chip "Contoh lain") disembunyikan selama panel menjawab isi kolom, dan tampil lagi di keadaan awal atau saat kolom kosong. Tinggi panel tetap 38,2% area peta.

**Bar fitur di HP.** Lebar `clamp(288px, 75vw, 320px)`, padding samping segmen 0. Area ketuk tetap 48.

**Header.** Plakat tidak lagi disembunyikan saat keyboard terbuka. Di layar pendek tetap disembunyikan selama Kata Siapa terbuka, kecuali kolom tanya sedang fokus. `--geser-atas` (dari `visualViewport.offsetTop`) menahan plakat di iOS. Layar cari HP mulai 8 di bawah plakat.
