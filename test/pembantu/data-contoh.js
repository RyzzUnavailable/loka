// Data karangan untuk tes dan tampilan. Semua berlabel "sample".
// Tidak ada data asli MAGMA di sini. Nama, kabupaten, provinsi, koordinat,
// dan elevasi dikarang dan tidak merujuk ke gunung sungguhan.

function gunung(kode, nama, lat, lon, elev, status) {
  return {
    ga_code: kode,
    ga_nama_gapi: nama + " (sample)",
    ga_kab_gapi: "Kabupaten Contoh (sample)",
    ga_prov_gapi: "Provinsi Contoh (sample)",
    ga_elev_gapi: elev,
    ga_lat_gapi: lat,
    ga_lon_gapi: lon,
    ga_status: status,
  };
}

// Daftar bersih untuk tes server. Level 4 sengaja tidak punya gunung.
const DAFTAR_CONTOH = [
  gunung("CT1", "Gunung Contoh A", -7.5, 110.4, 2968, 1),
  gunung("CT2", "Gunung Contoh B", -8.2, 114.0, 2330, 1),
  gunung("CT3", "Gunung Contoh C", -0.9, 100.5, 2891, 2),
  gunung("CT4", "Gunung Contoh D", 1.2, 124.8, 1784, 3),
];

// Daftar lengkap untuk tes (bukan untuk aplikasi). Memuat semua level,
// serta beberapa data rusak untuk menguji penanganan kondisi khusus.
const DAFTAR_DEMO = [
  gunung("DM01", "Gunung Contoh Satu", 3.2, 98.5, 2460, 1),
  gunung("DM02", "Gunung Contoh Dua", -0.4, 100.3, 2891, 2),
  gunung("DM03", "Gunung Contoh Tiga", -2.8, 101.3, 3805, 1),
  gunung("DM04", "Gunung Contoh Empat", -6.8, 107.6, 2084, 3),
  gunung("DM05", "Gunung Contoh Lima", -7.3, 110.4, 2968, 4),
  gunung("DM06", "Gunung Contoh Enam", -7.9, 112.6, 3676, 2),
  gunung("DM07", "Gunung Contoh Tujuh", -8.3, 115.5, 1717, 1),
  gunung("DM08", "Gunung Contoh Delapan", -8.5, 118.0, 2850, 3),
  gunung("DM09", "Gunung Contoh Sembilan", 1.4, 124.9, 1784, 2),
  gunung("DM10", "Gunung Contoh Sepuluh", 0.8, 127.4, 1730, 4),
  gunung("DM11", "Gunung Contoh Sebelas", -3.6, 128.3, 640, 1),
  // Angka dalam bentuk teks (dokumentasi tidak menyebut tipe field)
  { ...gunung("DM12", "Gunung Contoh Duabelas", 0, 0, 0, 0), ga_lat_gapi: "-5.1", ga_lon_gapi: "105.3", ga_elev_gapi: "1281", ga_status: "2" },
  // Data rusak, harus ditangani tanpa merusak halaman
  { ...gunung("RK01", "Gunung Rusak Koordinat", 0, 0, 100, 1), ga_lat_gapi: "bukan angka", ga_lon_gapi: null },
  gunung("RK02", "Gunung Rusak Nol", 0, 0, 100, 2),
  gunung("RK03", "Gunung Rusak Di Luar Bumi", 123.4, 500, 100, 3),
  gunung("RK04", "Gunung Level Aneh", -2.0, 103.0, 100, 9),
  // Nama berisi HTML, harus tampil sebagai teks biasa
  gunung("XS01", "<img src=x onerror=alert(1)> Gunung Uji HTML", -4.0, 122.0, 900, 2),
];

// Laporan aktivitas terakhir per gunung (karangan, berlabel sample).
const LAPORAN_CONTOH = [
  {
    gunung_api: { code: "CT1" },
    laporan_terakhir: {
      noticenumber: "SAMPLE-001",
      tanggal: "2026-12-10",
      dibuat_oleh: "Petugas Contoh (sample)",
      rekomendasi: "Rekomendasi contoh untuk tes (sample).",
    },
  },
  {
    gunung_api: { code: "CT3" },
    laporan_terakhir: {
      noticenumber: "SAMPLE-002",
      tanggal: "2026-12-11",
      dibuat_oleh: "Petugas Contoh (sample)",
      rekomendasi: "Rekomendasi contoh kedua (sample).",
    },
  },
];

module.exports = { DAFTAR_CONTOH, DAFTAR_DEMO, LAPORAN_CONTOH };
