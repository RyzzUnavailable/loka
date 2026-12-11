// LOKA - aplikasi Express. Dipisah dari server.js supaya bisa dites
// tanpa membaca .env dan tanpa membuka port tetap.

const path = require("path");
const express = require("express");
const { SUMBER } = require("./cache");

function buatApp({ cache, publicDir = path.join(__dirname, "..", "public") }) {
  const app = express();

  // Sajikan isi folder public/ (index.html, style.css, app.js, favicon.svg)
  app.use(express.static(publicDir));

  // Cek apakah server hidup
  app.get("/api/health", (req, res) => {
    res.json({ ok: true });
  });

  // Hanya membaca cache. Tidak pernah memanggil MAGMA.
  app.get("/api/status-gunung", (req, res) => {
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
  });

  return app;
}

module.exports = { buatApp };
