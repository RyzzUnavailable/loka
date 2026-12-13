# LOKA

Info bahaya geologi untuk masyarakat, memakai data MAGMA Indonesia, PVMBG. Tim Velography. **Draf v3**, uji coba palet Zaitun lapangan.

## Prinsip

1. **Jelas dulu.** Status dan jarak terbaca sekilas di HP.
2. **Tenang.** Informasi tanpa menakut-nakuti. Warna merah hanya kalau datanya memang begitu.
3. **Jujur soal sumber dan waktu.** Setiap info bahaya memuat sumber, waktu update (WIB), dan "bukan kanal peringatan resmi PVMBG".

## Warna

Palet **Zaitun lapangan** (uji coba): dua warna utama, satu pencuri perhatian. Ditulis dalam OKLCH.

| Peran | Hex | Token |
| --- | --- | --- |
| Utama 1 | #414833 | `utama` |
| Utama 2 | #E9EDC9 | `latar` |
| Eye-catching | #BC6C25 | `aksen`, tombol: `aksen-tombol` |

- Teks putih di #BC6C25 hanya 3,95:1, jadi tombol memakai versi sedikit lebih gelap.
- Rona aksen (57) hampir sama dengan level 3 Siaga (55). Aksen tidak dipakai pada penanda, legenda, atau status.
- `level-1` sampai `level-4` hanya untuk status gunung dari data resmi.
- Baru ada tema terang.

## Tipografi

Dua font, keduanya lisensi SIL OFL 1.1 dan disajikan dari server sendiri.

- **League Spartan** khusus logo, yaitu tulisan LOKA.
- **Plus Jakarta Sans** untuk semua yang lain: judul, teks, tombol, dan angka.

| Istilah | Aturan LOKA |
| --- | --- |
| Kerning | `font-kerning: normal`, tidak diatur manual per huruf. |
| Tracking | display -0.02em, judul -0.01em, lainnya normal. |
| Leading | Kelipatan 8: 16, 24, 32, 40. |
| x-height | Plus Jakarta Sans x-height-nya 0,536 em; teks terkecil tetap 12px. |
| Line length | Maksimal 65 karakter per baris. |
| Widow | Judul `text-wrap: balance`, paragraf `text-wrap: pretty`. |
| Tabular numbers | Angka jarak, jumlah, dan waktu pakai `tabular-nums`. |

## Jarak dan layout

- Semua margin dan gap kelipatan 8: `jarak-8` sampai `jarak-64`.
- HP dulu. PC dan tablet mulai 768px.
- **Safe area:** pakai `env(safe-area-inset-*)`. Elemen melayang tidak menutupi tombol zoom dan popup.
- **Touch target:** minimal 48px.
- **Optical centre:** ikon dan dialog ditaruh pas di mata, boleh sedikit di atas atau digeser dari tengah hitungan.
- **Layout shift:** sediakan ruang sebelum data datang (kerangka dengan tinggi tetap).

## Bentuk dan lapisan

**Sudut dalam = sudut luar - padding.** Selalu, untuk kotak di dalam kotak.

| Wadah | Sudut luar | Padding | Sudut dalam |
| --- | --- | --- | --- |
| Sheet | 32 | 16 | 16 |
| Kartu | 24 | 16 | 8 |
| Daftar pilihan | 24 | 8 | 16 |

Padding wadah yang berisi kotak harus lebih kecil dari sudut luarnya. Lingkaran penanda dan chip tetap bulat penuh. Bayangan hanya untuk yang melayang.

## Interaksi

| Istilah | Aturan LOKA |
| --- | --- |
| Affordance | Yang bisa diketuk terlihat bisa diketuk: bentuk tombol, bayangan, atau warna aksen. |
| Progressive disclosure | Status dan jarak dulu, rincian setelah diketuk. |
| Chunking | Info dikelompokkan maksimal 3 bagian: status, rincian, sumber. |
| Recognition over recall | Legenda dan pilihan terlihat; tidak perlu dihafal. |
| Combobox | Cari wilayah sambil mengetik, bisa dipakai dengan keyboard. |
| Inline validation | Galat muncul di bawah kolom setelah selesai diisi, dengan cara memperbaikinya. |
| Change blindness | Kalau data berubah, tandai yang berubah dan tulis dengan kata. |
| Optimistic update | Hanya untuk hal lokal seperti menaruh pin. **Tidak pernah** untuk status bahaya. "Hapus data saya" baru dinyatakan berhasil setelah server mengonfirmasi. |

## Gerak

| Istilah | Aturan LOKA |
| --- | --- |
| Durasi | Tekan 120ms, popup 200ms, sheet 320ms. |
| Origin-aware animation | Popup dan menu tumbuh dari tombol atau penanda yang diketuk. |
| Stagger | Selang 40ms, maksimal 5 item. Peringatan muncul langsung. |
| Interruptible animation | Pakai transition, bisa dibalik di tengah jalan. |
| Shared element transition | Penanda berlanjut jadi kartu rincian, kalau browser mendukung. |
| Reduced motion | Ikuti `prefers-reduced-motion`. |

## Pola

- Izin lokasi dan notifikasi opsional, diminta setelah peta terbuka, dengan penjelasan manfaat.
- Kosong, data basi, dan galat selalu menyebut langkah berikutnya.
- Data dari cache diberi label waktu dan tidak ditampilkan seolah terkini.

## Gaya bahasa

Bahasa Indonesia sehari-hari yang sopan, sapaan "kamu". Kalimat pendek, kata kerja di tombol. Jarak ditulis "12 km", waktu "10.00 WIB", ketinggian "mdpl". Tanpa tanda pisah panjang.

## Aksesibilitas

Kontras teks minimal 4,5:1, batas kontrol dan fokus 3:1. Area sentuh 48px. Fokus keyboard terlihat. Warna tidak pernah jadi satu-satunya penanda.

## Referensi belajar

Yang diambil prinsipnya, bukan menyalin aset atau tampilannya.

| Bidang | Referensi | Yang diambil |
| --- | --- | --- |
| Animasi | Apple | Gerak halus yang bisa disela. |
| Onboarding | Duolingo | Satu hal per layar, ditemani maskot, tanpa membuat bersalah kalau dilewati. |
| UI design | Linear | Rapat, tenang, garis tipis, warna hemat. |
| Typography | Pentagram | Hierarki huruf yang tegas. |
| Minimalism | Muji | Buang yang tidak membantu. |
| Search dan filter | Airbnb | Pencarian jadi pintu utama, filter berupa chip. |
| Art direction | Aesop | Konsisten dan lapang. |
| Dashboard | Notion | Blok yang modular. |
| Micro-interaction | Framer | Respons kecil saat ditekan. |
