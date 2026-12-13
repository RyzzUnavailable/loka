# LOKA - panduan untuk Claude Code

Baca file ini sebelum mengerjakan apa pun di repo.

## Proyek

- **LOKA**: webapp (PWA) info bahaya geologi untuk masyarakat, memakai data MAGMA Indonesia.
- LOKA punya menu tiga fitur: **MDPL** (Mendaki Dengan Perasaan Lega, tagline "Lega karena tahu, bukan karena dijamin aman."), **Kata Siapa** ("Dari kata ke data."), dan **Pijak** ("Bijak sebelum berpijak."). Yang dibangun sekarang MDPL. Dua lainnya tampil di menu dengan label "Segera".
- Aplikasi memakai data asli. Data contoh hanya untuk tes otomatis.
- Lomba: MAGMA API Hackathon 2026, tim **Velography**.
- Batas kumpul: 13 Desember 2026, 23.59 WIB. Target selesai Minggu siang untuk rekam video.
- Pemilik repo: Ryzz, satu-satunya yang ngoding dan masih belajar. Lionel membantu tes dan dokumentasi.
- Yang dikumpulkan: source code beserta riwayat git, aplikasi online, dokumentasi, video demo, daftar komponen dan lisensi.

## Cara bekerja dengan Ryzz

- Bahasa Indonesia santai dan sederhana.
- Sebelum menjalankan perintah atau mengubah file, jelaskan singkat apa dan kenapa.
- Satu langkah satu waktu. Untuk perubahan besar, tulis rencana dulu dan tunggu persetujuan.
- Jangan menebak. Cek file atau data dulu, dan bilang kalau tidak tahu.
- Setelah selesai, jelaskan cara kerja kodenya dan cara mengetesnya. Ryzz harus bisa menjelaskan semua kode kalau lolos final.

## Stack

| Bagian | Pakai |
| --- | --- |
| Backend | Node.js + Express |
| Tampilan | HTML, CSS, JavaScript tanpa framework |
| Peta | Leaflet + OpenStreetMap |
| Jalur pendakian | OpenStreetMap lewat Overpass API, diambil server dan disimpan per gunung |
| Font | Plus Jakarta Sans dan League Spartan (SIL OFL 1.1), disajikan dari server sendiri |
| Database | SQLite |
| Notifikasi | web-push |

- Jangan menambah framework atau dependensi tanpa persetujuan.
- Semua komponen runtime wajib open source berlisensi jelas, dicatat di `docs/KOMPONEN.md` (nama, versi, lisensi).
- Server sementara jalan di PC Ryzz, nanti pindah ke VPS. Alamat, port, dan rahasia diatur lewat `.env`, jangan ditulis di kode.

## Urutan fitur

| Versi | Isi |
| --- | --- |
| v0.1.0 | Kerangka server, login API dari server, cache |
| v0.2.0 | Peta dan desain v1.1 |
| v0.3.0 | Lokasi otomatis atau pin manual, jarak ke bahaya, hapus data saya |
| v0.4.0 | Notifikasi |
| v0.5.0 | Tur izin dan panduan pengguna |
| v1.0.0 | LOKA: MDPL matang |
| v2.0.0 | LOKA: Kata Siapa |
| v3.0.0 | LOKA: Pijak |

Kerjakan berurutan. Jangan menambah fitur di luar daftar tanpa diminta.

Sisipan sebelum v0.3.0: rombak tampilan sesuai `docs/desain/` (cabang `feat/desain`), lalu fitur MDPL (cabang `feat/mdpl`). Nomor tag untuk keduanya ditentukan Ryzz.

## Tampilan

- HP dulu, lalu tablet dan PC.
- Jarak antar elemen kelipatan 8px. Warna pakai OKLCH.
- Token warna, jarak, sudut, dan komponen mengikuti `docs/desain/`. Font disajikan dari `public/fonts/`.
- Prompt izin lokasi dan notifikasi baru muncul setelah peta tampil dan user mengetuk tombol.
- Izin bersifat opsional. Kalau ditolak, pin manual tetap bisa dipakai dan ada panduan mengaktifkannya (beda untuk iPhone, Android, PC).
- Penanda wilayah user melayang di layar, bisa diketuk untuk ganti lokasi.
- Tanpa login. Simpan di perangkat. Server hanya menyimpan koordinat dan alamat notifikasi, dengan persetujuan dan tombol hapus. Titik GPS tidak pernah disimpan. Titik manual disimpan hanya di perangkat (localStorage, kunci `loka-titik-manual`, isi `{v,lat,lon}`) dan bisa dihapus lewat "Hapus data saya".
- Jangan pakai em-dash di teks aplikasi dan dokumentasi.

## Aturan data (wajib, syarat lomba)

- Tiap tampilan info bahaya memuat sumber "MAGMA Indonesia, PVMBG", waktu update (WIB), dan "bukan kanal peringatan resmi PVMBG".
- Status ditampilkan persis seperti MAGMA. Tidak ditafsirkan ulang dan tidak diprediksi.
- Jarak diberi label sebagai jarak, bukan tingkat bahaya resmi.
- Data dari cache diberi label waktu dan tidak ditampilkan seolah terkini.
- Jangan memakai logo PVMBG, Badan Geologi, atau ESDM.
- Aplikasi memakai data asli. Data contoh (berlabel sample) hanya dipakai di tes otomatis.
- Rekomendasi resmi ditampilkan apa adanya, lengkap dengan tanggal dan nomor laporannya.
- Tidak ada klaim "rute aman" dan tidak ada klaim jalur pendakian buka atau tutup. Tampilan tidak memakai kata "aman", "dibuka", atau "ditutup", kecuali tagline MDPL di atas.
- Jalur pendakian berasal dari OpenStreetMap. Selalu tampil atribusi "© OpenStreetMap contributors" dan catatan bahwa datanya bisa tidak lengkap atau usang. Kalau jalur belum ada, tampil "jalur belum tersedia".
- Gunung yang tidak ada di data MAGMA tidak diberi status apa pun.

## Akses API MAGMA

- Semua panggilan lewat server sendiri, pakai cache, dibungkus try-catch.
- Login sukses maksimal 1 kali per jam. Setelah gagal tunggu 10 menit. Token disimpan di `data/` dan dipakai ulang, jangan login setiap server restart.
- Respons 403 berarti token kedaluwarsa: login ulang satu kali. Kalau gagal, tampilkan data cache.
- Respons 429: tunggu sesuai `Retry-After`.
- Polling tidak kurang dari 3 detik. Server yang mengambil data untuk semua user.
- Dilarang scanning, fuzzing, uji penetrasi, atau memanggil endpoint di luar dokumentasi resmi.
- Satu pengecualian: layer KRB lewat WMS publik MAGMA boleh dipanggil browser langsung dari Leaflet (diizinkan panitia). Alamatnya di `.env`, bukan di kode.
- Data per gunung (misalnya rekomendasi resmi) tetap lewat server, di-cache per gunung, dan tunduk pada aturan jeda yang sama.

## Data OpenStreetMap

- Jalur pendakian diambil dari Overpass API lewat server, bukan dari browser.
- Hasil disimpan per gunung di `data/` dan tidak diambil berulang. Beri jeda antar panggilan, tunggu 10 menit setelah gagal, dan patuhi `Retry-After`.
- Hanya gunung yang ada di data MAGMA yang boleh memicu pengambilan jalur.
- Fasilitas terdekat (Pijak) dipanggil langsung dari browser. Titik pengguna hanya dikirim setelah persetujuan (berlaku per sesi), dibulatkan 3 desimal, dan tidak disimpan. Alamat server Overpass ditulis di kode (`public/fasilitas.js` dan CSP di `src/keamanan.js`).
- Selain itu jangan kirim data pengguna ke Overpass. Pakai nama klien yang umum, bukan nama atau email pribadi.

## Rahasia

- Jangan membaca, menampilkan, atau commit `.env`, App ID, Secret Key, token, dan respons asli API.
- Hanya `.env.example` (tanpa nilai) yang masuk repo.
- Folder `data/` dan file `*.db` tidak masuk repo.
- Dokumentasi API MAGMA bersifat rahasia: jangan salin detailnya atau contoh respons asli ke dokumen.

## Aturan git

**Commit**
- Format baris pertama: `tipe: ringkasan`
- Tipe: feat, fix, docs, style, refactor, test, chore
- Ringkasan bahasa Indonesia, huruf kecil di awal, maksimal 60 karakter, tanpa titik di akhir, tanpa emoji
- Satu commit satu perubahan
- Jangan menambah Co-Authored-By atau baris atribusi
- Benar: `fix: label sumber tertutup kartu di HP`
- Salah: `Fixed bug`, `feat: Tambah peta.`, `update`

**Cabang**
- Dilarang commit langsung ke main
- Nama: `feat/...`, `fix/...`, `docs/...`, `chore/...` (satu fitur satu cabang)

**Push**
- Sebelum push: tampilkan `git status` dan daftar commit, lalu tanya Ryzz
- Push hanya cabang fitur, dan hanya setelah Ryzz setuju untuk push itu
- Merge ke main (PR squash) dan tag versi dilakukan Ryzz sendiri
- Judul PR mengikuti format commit

**Dilarang keras**
- push ke main, force push, `reset --hard`, `clean -fd`, rebase cabang yang sudah di-push, hapus cabang atau tag
- `git commit --no-verify` atau mematikan hook dengan cara apa pun

Untuk membatalkan perubahan yang sudah di-push, pakai `git revert`.

**Kalau commit ditolak hook**: baca pesannya, perbaiki kalimat commit, ulangi. Kalau dua kali tetap ditolak, berhenti dan tanya Ryzz.

**Tag**: `v0.x.x` selama belum stabil, `v1.x.x` rilis stabil, angka tengah untuk fitur besar, angka akhir untuk perubahan kecil.

## Dokumentasi

- Tiap fitur selesai, perbarui `docs/` di cabang yang sama.
- Pemakaian AI dicatat di `docs/PEMAKAIAN-AI.md`.
- README dan dokumentasi harus menarik: banner, badge, screenshot, tabel, diagram. Bukan teks polos.
- Wajib ada panduan pengguna, di aplikasi (saat pertama buka dan di Settings) dan di `docs/`.
- Lampirkan hasil `npm audit` sebelum kumpul.
- Jangan memasang hook atau alat otomatis lain tanpa persetujuan Ryzz.
