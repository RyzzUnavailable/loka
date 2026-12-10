# LOKA - aturan untuk Claude Code

Proyek: LOKA, PWA kesiapsiagaan bencana untuk MAGMA API Hackathon 2026 (tim Velography).
Pemilik repo: Ryzz, ketua tim, belum fasih coding.

## Cara bekerja dengan Ryzz
- Bahasa Indonesia santai dan sederhana
- Sebelum menjalankan perintah atau mengubah file, jelaskan singkat apa yang akan dilakukan dan kenapa
- Satu langkah satu waktu; tunggu persetujuan untuk perubahan besar
- Jangan menebak: cek file atau data dulu, dan bilang kalau tidak tahu

## Aturan Git (wajib, tanpa pengecualian)
Commit
- Format baris pertama: `tipe: ringkasan`
- Tipe yang boleh: feat, fix, docs, style, refactor, test, chore
- Ringkasan bahasa Indonesia, huruf kecil di awal, maksimal 60 karakter, tanpa titik di akhir, tanpa emoji
- Satu commit satu perubahan. Isi panjang hanya kalau benar-benar perlu
- Jangan tambahkan Co-Authored-By atau baris atribusi apa pun
- Benar: `fix: label sumber tertutup kartu di HP`
- Salah: `Fixed bug`, `feat: Tambah peta.`, `update`

Cabang
- Dilarang commit langsung ke main
- Nama cabang: feat/..., fix/..., docs/..., chore/... (satu fitur satu cabang)
- Perubahan dokumen ikut di cabang yang sama dengan kodenya

Dilarang keras
- git push, merge ke main, force push, rebase cabang yang sudah di-push (Ryzz sendiri yang push dan merge lewat PR squash)
- git commit --no-verify, atau mematikan hook dengan cara apa pun
- Membuat tag versi (Ryzz sendiri yang memberi tag, mulai v0.1.0)

Kalau commit ditolak hook
1. Baca pesan penolakannya, ia menjelaskan apa yang salah
2. Perbaiki kalimat commit sesuai contoh di pesan itu
3. Ulangi commit. Jangan pernah bypass. Kalau tetap ditolak setelah dua kali, berhenti dan tanya Ryzz

## Rahasia dan data
- Jangan baca, tampilkan, atau commit .env, App ID, Secret Key, token, dan rekaman respons asli API
- Hanya .env.example (tanpa nilai) yang boleh masuk repo
- Pengembangan tampilan memakai data contoh yang berlabel sample
- Isi dokumentasi API MAGMA dan NDA bersifat rahasia: jangan tulis detail endpoint atau contoh respons asli ke repo atau dokumen publik tanpa izin Ryzz

## Aturan lomba yang harus selalu terpenuhi
- Tiap tampilan info bencana memuat sumber "MAGMA Indonesia, PVMBG", waktu update (WIB), dan "bukan kanal peringatan resmi PVMBG"
- Status sama persis dengan MAGMA, tidak ditafsirkan ulang. Data tersimpan berlabel waktu dan tidak ditampilkan sebagai terkini
- Dilarang memakai logo PVMBG, Badan Geologi, ESDM
- Komponen runtime wajib open source berlisensi jelas, dicatat di docs/KOMPONEN.md. Pemakaian AI dicatat di docs/PEMAKAIAN-AI.md
- Login MAGMA hanya dari server (maksimal 1 kali per jam). Semua panggilan dibungkus try-catch. Respons 403 berarti token kedaluwarsa: login ulang satu kali. Polling tidak kurang dari 3 detik
- Dilarang scanning atau uji penetrasi ke API MAGMA

## Dokumentasi
- Setiap fitur selesai wajib menyertakan pembaruan docs/ di cabang yang sama
- Jangan memasang hook atau alat otomatis lain tanpa persetujuan Ryzz
