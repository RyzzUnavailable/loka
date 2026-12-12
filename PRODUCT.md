# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Pengguna utama (MDPL):** pendaki yang sedang merencanakan naik gunung dan membuka LOKA di HP sebelum berangkat, di rumah atau di basecamp. Pekerjaannya: tahu status resmi gunung, rekomendasi resmi, dan jarak lokasinya ke bahaya, lalu memutuskan sendiri.
- **Pengguna berikutnya (belum dibangun):** orang yang mendengar kabar soal gunung dan mau cek data resminya (Kata Siapa), dan orang yang menimbang lokasi untuk menetap (Pijak).
- Tanpa login. Data lokasi disimpan di server hanya kalau pengguna setuju notifikasi, dan bisa dihapus lewat tombol hapus data saya. Titik GPS tidak pernah disimpan. Titik manual disimpan hanya di perangkat (localStorage, kunci `loka-titik-manual`) dan bisa dihapus lewat "Hapus data saya".

## Product Purpose

LOKA adalah webapp (PWA) info bahaya geologi untuk masyarakat, memakai data MAGMA Indonesia (PVMBG). Menu punya tiga fitur: **MDPL** (Mendaki Dengan Perasaan Lega), **Kata Siapa**, dan **Pijak**. Yang dibangun sekarang hanya MDPL; dua lainnya tampil di menu berlabel "Segera".

Tagline MDPL: "Lega karena tahu, bukan karena dijamin aman." Kata Siapa: "Dari kata ke data." Pijak: "Bijak sebelum berpijak."

Keberhasilan: pengguna bisa melihat status resmi dan jarak ke bahaya sekilas di HP, dengan sumber dan waktu yang jelas. Konteks lomba: MAGMA API Hackathon 2026, tim Velography, batas kumpul 13 Desember 2026, 23.59 WIB.

## Positioning

LOKA jujur soal sumber dan waktu. Setiap tampilan info bahaya memuat sumber "MAGMA Indonesia, PVMBG", waktu update (WIB), dan "bukan kanal peringatan resmi PVMBG". Status ditampilkan persis seperti MAGMA, tidak ditafsirkan ulang dan tidak diprediksi. Tidak ada klaim "aman", "dibuka", atau "ditutup". Rasa lega datang dari pengetahuan, bukan jaminan.

## Operating Context

- Dipakai di HP dulu, lalu tablet dan PC. Sebelum berangkat, sering dengan sinyal lemah dan data terbatas.
- Data diambil server LOKA dari API MAGMA (dengan cache dan batas panggilan), bukan oleh browser pengguna. Satu pengecualian: layer KRB lewat WMS publik MAGMA dipanggil browser dari Leaflet.
- Jalur pendakian dari OpenStreetMap lewat Overpass, diambil server dan disimpan per gunung.
- Server sementara di PC pemilik repo, nanti pindah ke VPS.
- Dinilai juri lomba lewat source code beserta riwayat git, aplikasi online, dokumentasi, video demo, dan daftar komponen dan lisensi.

## Capabilities and Constraints

- Stack: Node.js + Express, HTML/CSS/JavaScript tanpa framework, Leaflet + OpenStreetMap, SQLite, web-push. Tanpa framework atau dependensi baru tanpa persetujuan. Semua komponen runtime open source berlisensi jelas dan dicatat di `docs/KOMPONEN.md`.
- Urutan fitur: v0.1.0 kerangka server dan cache, v0.2.0 peta fullscreen dan layer bahaya, v0.3.0 lokasi dan jarak ke bahaya dan hapus data saya, v0.4.0 notifikasi, v0.5.0 tur izin dan panduan. Sisipan: rombak tampilan (cabang `feat/desain`), lalu MDPL (cabang `feat/mdpl`).
- Aturan data wajib (syarat lomba): data cache diberi label waktu dan tidak tampil seolah terkini; jarak diberi label sebagai jarak, bukan tingkat bahaya resmi; rekomendasi resmi tampil apa adanya dengan tanggal dan nomor laporan; jalur OSM selalu beratribusi "© OpenStreetMap contributors" dengan catatan bisa tidak lengkap atau usang, dan "jalur belum tersedia" kalau belum ada; gunung di luar data MAGMA tidak diberi status.
- Dilarang memakai logo PVMBG, Badan Geologi, atau ESDM.
- Izin lokasi dan notifikasi opsional, diminta setelah peta tampil dan user mengetuk tombol. Kalau ditolak, pin manual tetap bisa dipakai, dengan panduan per perangkat (iPhone, Android, PC).
- Server hanya menyimpan koordinat dan alamat notifikasi, dengan persetujuan dan tombol hapus.
- Teks aplikasi dan dokumentasi tanpa em-dash. Bahasa Indonesia sehari-hari, sapaan "kamu".
- Belum diputuskan: nomor tag untuk rombak tampilan dan MDPL (ditentukan pemilik repo).

## Brand Commitments

- Nama LOKA, tim Velography.
- Font: League Spartan khusus logo, Plus Jakarta Sans untuk selebihnya, keduanya SIL OFL 1.1 dan disajikan dari server sendiri.
- Sistem tampilan yang berlaku tercatat di `docs/desain/` (DESAIN.md, tokens.json, komponen.css). Draf v3 masih uji coba palet Zaitun lapangan. PRODUCT.md tidak menduplikasi isinya.

## Evidence on Hand

- Dokumen: `docs/desain/DESAIN.md`, `docs/CARA-KERJA-DATA.md`, `docs/PETA.md`, `docs/KOMPONEN.md`, `docs/PEMAKAIAN-AI.md`.
- Kode: `server.js`, `src/`, `public/`, tes di `test/`.
- Belum ada: README yang berisi (baru satu baris), screenshot, testimoni, atau angka pengguna. Jangan mengarang.
- Dokumentasi API MAGMA bersifat rahasia dan tidak disalin ke dokumen mana pun.

## Product Principles

1. **Jelas dulu.** Status dan jarak terbaca sekilas di HP.
2. **Tenang.** Informasi tanpa menakut-nakuti; merah hanya kalau datanya memang begitu.
3. **Jujur soal sumber dan waktu.** Sumber, waktu update WIB, dan "bukan kanal peringatan resmi PVMBG" selalu menyertai info bahaya.
4. **Tidak menafsirkan.** Status persis seperti MAGMA; LOKA tidak memprediksi dan tidak menjamin.
5. **Tahan sinyal lemah.** Tetap berguna dengan data cache yang diberi label waktunya, dan ringan dimuat.

## Accessibility & Inclusion

- Kontras teks minimal 4,5:1, batas kontrol dan fokus 3:1, area sentuh 48px, fokus keyboard terlihat, warna tidak pernah jadi satu-satunya penanda (sesuai DESAIN.md).
- Dapat dipakai dengan satu tangan: kontrol utama mudah dijangkau jempol.
- Berfungsi dengan sinyal lemah dan data terbatas.
- Ikuti `prefers-reduced-motion`.
