// LOKA - aplikasi Express. Dipisah dari server.js supaya bisa dites
// tanpa membaca .env dan tanpa membuka port tetap.

const fs = require("fs");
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

// Rute halaman yang dikenal: semuanya menyajikan index.html (aplikasi satu halaman).
const RUTE_DIKENAL = new Set(["/", "/mdpl", "/kata-siapa", "/pijak"]);

// Tabel redirect kanonik. Tetap, bukan dihitung dari input, jadi tidak ada open redirect.
// Alamat tujuan selalu dari nilai tabel, query string dibuang.
const REDIRECT_KANONIK = new Map([
  ["/index.html", "/"],
  ["/MDPL", "/mdpl"],
  ["/Mdpl", "/mdpl"],
  ["/mdpl/", "/mdpl"],
  ["/KataSiapa", "/kata-siapa"],
  ["/katasiapa", "/kata-siapa"],
  ["/kata_siapa", "/kata-siapa"],
  ["/Kata-Siapa", "/kata-siapa"],
  ["/kata-siapa/", "/kata-siapa"],
  ["/Pijak", "/pijak"],
  ["/PIJAK", "/pijak"],
  ["/pijak/", "/pijak"],
]);

// Redirect host kanonik (misalnya dari *.fly.dev dan www). Aktif hanya kalau CANONICAL_HOST
// berupa nama host yang sah, selain itu null. Tujuannya selalu nilai dari environment.
// Host diambil dari req.hostname, mengikuti pengaturan trust proxy di atas.
function buatRedirectHost(env = process.env) {
  const kanonik = String(env.CANONICAL_HOST || "").trim().toLowerCase();
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(kanonik)) return null;
  return (req, res, next) => {
    const host = String(req.hostname || "").toLowerCase().replace(/\.$/, "");
    const lama = host !== kanonik && (host.endsWith(".fly.dev") || host === "www." + kanonik);
    const bacaSaja = req.method === "GET" || req.method === "HEAD";
    // originalUrl yang tidak diawali "/" (bentuk absolut) tidak boleh disambung ke host.
    if (!lama || !bacaSaja || req.path === "/api/health" || !req.originalUrl.startsWith("/")) return next();
    res.redirect(301, "https://" + kanonik + req.originalUrl);
  };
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

  // Halaman 404 dibaca sekali. Semua jalur tak dikenal (selain /api) memakai badan dan header yang sama,
  // tanpa memantulkan jalur yang diminta.
  let halaman404;
  try {
    halaman404 = fs.readFileSync(path.join(publicDir, "404.html"));
  } catch {
    halaman404 = Buffer.from("<!DOCTYPE html><title>Halaman tidak ditemukan</title><p>Halaman tidak ditemukan.</p>");
  }
  const kirim404 = (res) => {
    res.set("Cache-Control", "no-cache");
    res.status(404).type("html").send(halaman404);
  };

  // Header keamanan di semua balasan. X-Powered-By dimatikan.
  app.disable("x-powered-by");
  // Di balik proxy (misalnya Fly.io) isi TRUST_PROXY dengan jumlah proxy, supaya req.ip dan req.secure benar.
  const jumlahProxy = keamanan.bacaTrustProxy(env);
  if (jumlahProxy > 0) app.set("trust proxy", jumlahProxy);
  app.use(keamanan.buatHeader(env));
  const redirectHost = buatRedirectHost(env);
  if (redirectHost) app.use(redirectHost);
  // Kompresi gzip untuk respons teks. Hanya membungkus pengiriman, isi tidak berubah.
  app.use(buatKompresi());

  // Batas laju dan pembatasan metode hanya untuk /api, bukan berkas statis.
  app.use("/api", keamanan.buatBatasLaju(batasLaju), keamanan.hanyaBaca);

  // Leaflet disajikan dari server sendiri (paket npm), bukan CDN.
  app.use("/vendor/leaflet", express.static(leafletDir, { dotfiles: "ignore", index: false, redirect: false }));

  // Service worker harus dari root (scope "/") dan tidak boleh di-cache lama, supaya versi baru cepat terpasang.
  app.get("/sw.js", (req, res) => {
    res.set("Cache-Control", "no-cache");
    res.set("Service-Worker-Allowed", "/");
    res.type("application/javascript");
    res.sendFile("sw.js", { root: publicDir });
  });

  // Routing halaman. Pencocokan memakai jalur mentah persis (huruf besar dan garis miring akhir dibedakan),
  // bukan pengaturan Express, supaya perilaku /api tidak berubah.
  app.use((req, res, next) => {
    const jalur = req.path;
    const bacaSaja = req.method === "GET" || req.method === "HEAD";
    if (bacaSaja && REDIRECT_KANONIK.has(jalur)) return res.redirect(301, REDIRECT_KANONIK.get(jalur));
    if (RUTE_DIKENAL.has(jalur)) {
      if (!bacaSaja) {
        res.set("Allow", "GET, HEAD");
        return res.status(405).json({ galat: "Metode tidak diizinkan" });
      }
      res.set("Cache-Control", "no-cache");
      return res.sendFile("index.html", { root: publicDir });
    }
    // 404.html tidak disajikan sebagai berkas biasa: permintaan langsung tetap 404.
    if (jalur.toLowerCase() === "/404.html") return kirim404(res);
    next();
  });

  // Sajikan isi folder public/ (style.css, app.js, dst.)
  // Hanya folder public/, berkas titik tidak dilayani, tanpa listing direktori dan tanpa redirect folder.
  app.use(express.static(publicDir, { dotfiles: "ignore", index: false, redirect: false }));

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

  // Jalur lain yang tak dikenal: halaman 404 statis. Galat 4xx dari jalur non-/api (jalur rusak,
  // enkode aneh) juga jadi 404 yang sama, supaya tidak bisa dibedakan dari jalur acak.
  app.use((req, res) => kirim404(res));
  app.use((err, req, res, next) => {
    const status = Number.isInteger(err && err.status) ? err.status : 500;
    if (!res.headersSent && status >= 400 && status < 500 && !/^\/api(\/|$)/.test(req.path)) return kirim404(res);
    next(err);
  });
  app.use(keamanan.penangan);

  return app;
}

module.exports = { buatApp, bacaKonfigurasi };
