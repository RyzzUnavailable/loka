// LOKA - titik masuk server.
// Memuat .env, merakit modul, lalu membuka port.

require("dotenv").config();

const path = require("path");
const { buatMagma } = require("./src/magma");
const { buatCache } = require("./src/cache");
const { buatPenjadwal } = require("./src/penjadwal");
const { buatApp } = require("./src/app");
const { bacaMode } = require("./src/mode");

const PORT = process.env.PORT || 3000;
const BASE_URL = process.env.MAGMA_BASE_URL || "https://vsi.esdm.go.id/data";
const DATA_DIR = path.resolve(process.env.DATA_DIR || "data");
const ARSIP = bacaMode(process.argv.slice(2), process.env) === "arsip";

// Mode arsip: kredensial tidak dibaca sama sekali dan dibuang dari environment proses.
if (ARSIP) {
  delete process.env.MAGMA_APP_ID;
  delete process.env.MAGMA_SECRET_KEY;
}
const APP_ID = ARSIP ? "" : process.env.MAGMA_APP_ID || "";
const SECRET_KEY = ARSIP ? "" : process.env.MAGMA_SECRET_KEY || "";

// Di mode arsip tidak ada klien login. Pengambilan tidak pernah dipanggil, jaga-jaga selalu gagal.
const magma = ARSIP
  ? {
      ambilDaftarGunung: async () => ({ ok: false }),
      ambilStatus: async () => ({ ok: false }),
      ambilLaporan: async () => ({ ok: false }),
    }
  : buatMagma({
      baseUrl: BASE_URL,
      appId: APP_ID,
      secretKey: SECRET_KEY,
      dataDir: DATA_DIR,
    });

// Satu cache per jenis data. Urutan di daftar = urutan pengambilan.
const cacheGunung = buatCache({
  dataDir: DATA_DIR,
  namaFile: "cache-gunung.json",
  ambilData: magma.ambilDaftarGunung,
  label: "cache gunung",
});
const cacheStatus = buatCache({
  dataDir: DATA_DIR,
  namaFile: "cache-status.json",
  ambilData: magma.ambilStatus,
  label: "cache status",
});

const cacheLaporan = buatCache({
  dataDir: DATA_DIR,
  namaFile: "cache-laporan.json",
  ambilData: magma.ambilLaporan,
  label: "cache laporan",
});

const penjadwal = buatPenjadwal({ daftarCache: [cacheGunung, cacheStatus, cacheLaporan] });
const app = buatApp({ cacheStatus, cacheGunung, cacheLaporan });

if (ARSIP) {
  console.log("[LOKA] mode arsip: tidak memanggil MAGMA");
  const berkas = [
    ["cache-gunung.json", cacheGunung],
    ["cache-status.json", cacheStatus],
    ["cache-laporan.json", cacheLaporan],
  ];
  for (const [nama, cache] of berkas) {
    if (!cache.ambil()) console.log("[LOKA] mode arsip: berkas " + nama + " tidak ada atau tidak valid");
  }
} else if (APP_ID && SECRET_KEY) {
  penjadwal.mulai();
} else {
  console.log("[LOKA] kredensial belum diisi, pengambilan data MAGMA tidak dijalankan");
}

app.listen(PORT, () => {
  console.log(`LOKA jalan di http://localhost:${PORT}`);
});
