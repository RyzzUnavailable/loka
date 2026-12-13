# Pemakaian AI

Catatan bagian mana dari LOKA yang dibantu AI. Semua kode ditinjau, dites, dan dijelaskan oleh Ryzz sebelum di-commit.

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

## Aturan pemakaian

- AI tidak memanggil API MAGMA dan tidak membaca rahasia (`.env`, token, respons asli API).
- AI tidak menambah dependensi tanpa persetujuan.
- AI tidak commit atau push tanpa persetujuan.
- Setiap baris baru di tabel ditambahkan pada cabang fitur yang sama.
