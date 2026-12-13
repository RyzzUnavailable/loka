// LOKA - aplikasi Express. Dipisah dari server.js supaya bisa dites
// tanpa membaca .env dan tanpa membuka port tetap.

const path = require("path");
const express = require("express");
const { SUMBER } = require("./cache");
const keamanan = require("./keamanan");
const { buatKompresi } = require("./kompres");

// Balas isi cache. Tidak pernah memanggil MAGMA.
function sajikan(cache) {
  return (req, res) => {
    res.set("Cache-Control", "no-store");
    const isi = cache.ambil();
    if (!isi) {
      return res.status(503).json({
        sumber: SUMBER,
        diambil_pada: null,
        data: null,
        pesan: "Data belum tersedia",
      });
    }
    res.json({ sumber: isi.sumber, diambil_pada: isi.diambil_pada, data: isi.data });
  };
}

// Konfigurasi publik untuk halaman. Dibaca dari environment tiap permintaan, hanya dua
// nilai KRB. Variabel lain tidak pernah ikut. Tidak dicatat di log.
function bacaKonfigurasi(env = process.env) {
  const url = String(env.KRB_WMS_URL || "").trim();
  const layer = String(env.KRB_LAYER_NAMA || "").trim();
  let sah = false;
  try {
    sah = /^https?:$/.test(new URL(url).protocol);
  } catch {
    sah = false;
  }
  return { krb: sah && layer ? { url, layer } : null };
}

function buatApp({
  cacheStatus,
  cacheGunung,
  cacheLaporan,
  publicDir = path.join(__dirname, "..", "public"),
  leafletDir = path.join(__dirname, "..", "node_modules", "leaflet", "dist"),
  env = process.env,
  batasLaju = {},
}) {
  const app = express();

  // Header keamanan di semua balasan. X-Powered-By dimatikan.
  app.disable("x-powered-by");
  // Di balik proxy (misalnya Fly.io) isi TRUST_PROXY dengan jumlah proxy, supaya req.ip dan req.secure benar.
  const jumlahProxy = keamanan.bacaTrustProxy(env);
  if (jumlahProxy > 0) app.set("trust proxy", jumlahProxy);
  app.use(keamanan.buatHeader(env));
  // Kompresi gzip untuk respons teks. Hanya membungkus pengiriman, isi tidak berubah.
  app.use(buatKompresi());

  // Batas laju dan pembatasan metode hanya untuk /api, bukan berkas statis.
  app.use("/api", keamanan.buatBatasLaju(batasLaju), keamanan.hanyaBaca);

  // Leaflet disajikan dari server sendiri (paket npm), bukan CDN.
  app.use("/vendor/leaflet", express.static(leafletDir, { dotfiles: "ignore", index: false }));

  // Service worker harus dari root (scope "/") dan tidak boleh di-cache lama, supaya versi baru cepat terpasang.
  app.get("/sw.js", (req, res) => {
    res.set("Cache-Control", "no-cache");
    res.set("Service-Worker-Allowed", "/");
    res.type("application/javascript");
    res.sendFile("sw.js", { root: publicDir });
  });

  // Sajikan isi folder public/ (index.html, style.css, app.js, dst.)
  // Hanya folder public/, berkas titik tidak dilayani, tanpa listing direktori.
  app.use(express.static(publicDir, { dotfiles: "ignore" }));

  // Cek apakah server hidup
  app.get("/api/health", (req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/konfigurasi", (req, res) => {
    res.set("Cache-Control", "no-store");
    res.json(bacaKonfigurasi());
  });

  // Versi aplikasi untuk jendela "Tentang LOKA": satu sumber, package.json. Tidak memanggil MAGMA.
  app.get("/api/versi", (req, res) => {
    res.set("Cache-Control", "no-store");
    res.json({ versi: String(require("../package.json").version) });
  });

  app.get("/api/status-gunung", sajikan(cacheStatus));
  app.get("/api/gunung", sajikan(cacheGunung));
  app.get("/api/laporan-gunung", sajikan(cacheLaporan));

  app.use("/api", keamanan.apiTidakDikenal);
  app.use(keamanan.penangan);

  return app;
}

module.exports = { buatApp, bacaKonfigurasi };
