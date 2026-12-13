// LOKA - keamanan dasar server, tanpa dependensi tambahan.
// Isi: header keamanan (termasuk CSP), batas laju untuk /api, pembatasan metode /api,
// dan penangan galat akhir. Semuanya fungsi biasa supaya mudah dites.

const { FASILITAS_AKTIF } = require("../public/fitur");

const ASAL_TILE_OSM = "https://tile.openstreetmap.org";
// Server Overpass untuk fasilitas terdekat di Pijak (public/fasilitas.js). Persis, tanpa wildcard. Hanya masuk CSP kalau
// saklar FASILITAS_AKTIF (public/fitur.js) menyala.
const ASAL_OVERPASS = "https://overpass.private.coffee";

// Asal (origin) alamat WMS KRB, hanya kalau valid dan https. Selain itu null.
// Nilainya tidak pernah dicetak ke log.
function asalKrb(env = process.env) {
  const url = String(env.KRB_WMS_URL || "").trim();
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? u.origin : null;
  } catch {
    return null;
  }
}

// Susun nilai Content-Security-Policy. Tanpa 'unsafe-inline' dan 'unsafe-eval'.
function susunCsp(env = process.env, fasilitas = FASILITAS_AKTIF) {
  const gambar = ["'self'", "data:", ASAL_TILE_OSM];
  const krb = asalKrb(env);
  if (krb) gambar.push(krb);
  return [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src " + gambar.join(" "),
    "font-src 'self'",
    "connect-src 'self' " + ASAL_TILE_OSM + (fasilitas ? " " + ASAL_OVERPASS : ""),
    "manifest-src 'self'",
    "worker-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");
}

// TRUST_PROXY harus angka (jumlah proxy di depan server). Selain itu: tidak aktif.
function bacaTrustProxy(env = process.env) {
  const nilai = String(env.TRUST_PROXY || "").trim();
  return /^\d{1,2}$/.test(nilai) ? Number(nilai) : 0;
}

// Middleware header. CSP dihitung sekali di sini, bukan tiap permintaan.
function buatHeader(env = process.env) {
  const csp = susunCsp(env);
  return (req, res, next) => {
    res.set({
      "Content-Security-Policy": csp,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Frame-Options": "DENY",
      "Cross-Origin-Opener-Policy": "same-origin",
      "Permissions-Policy": "geolocation=(self), camera=(), microphone=(), payment=(), usb=()",
    });
    // HSTS 6 bulan, tanpa includeSubDomains dan tanpa preload. Hanya lewat koneksi aman, supaya
    // localhost (http) tidak terganggu. req.secure benar di balik proxy HTTPS hanya kalau
    // TRUST_PROXY diisi (x-forwarded-proto dipercaya).
    if (req.secure) {
      res.set("Strict-Transport-Security", "max-age=15552000");
    }
    next();
  };
}

// Batas laju di memori: per IP, jendela tetap. Hanya dipasang untuk /api.
function buatBatasLaju({ maks = 120, jendelaMs = 60 * 1000, sekarang = Date.now } = {}) {
  const entri = new Map(); // ip -> { mulai, jumlah }

  function bersihkan() {
    const t = sekarang();
    for (const [ip, e] of entri) {
      if (t - e.mulai >= jendelaMs) entri.delete(ip);
    }
  }

  // Pembersih berkala. unref supaya tidak menahan proses (dan tes) tetap hidup.
  const timer = setInterval(bersihkan, jendelaMs);
  timer.unref();

  function middleware(req, res, next) {
    const t = sekarang();
    const ip = req.ip || "tidak-diketahui";
    let e = entri.get(ip);
    if (!e || t - e.mulai >= jendelaMs) {
      e = { mulai: t, jumlah: 0 };
      entri.set(ip, e);
    }
    e.jumlah += 1;
    if (e.jumlah > maks) {
      const sisaDetik = Math.max(1, Math.ceil((e.mulai + jendelaMs - t) / 1000));
      res.set("Retry-After", String(sisaDetik));
      return res.status(429).json({ galat: "Terlalu banyak permintaan" });
    }
    next();
  }

  middleware.bersihkan = bersihkan;
  middleware.jumlahEntri = () => entri.size;
  middleware.berhenti = () => clearInterval(timer);
  return middleware;
}

// /api hanya melayani GET dan HEAD.
function hanyaBaca(req, res, next) {
  if (req.method === "GET" || req.method === "HEAD") return next();
  res.set("Allow", "GET, HEAD");
  res.status(405).json({ galat: "Metode tidak diizinkan" });
}

// /api yang tidak dikenal: JSON, bukan halaman HTML bawaan.
function apiTidakDikenal(req, res) {
  res.status(404).json({ galat: "Tidak ditemukan" });
}

// Penangan galat akhir. Balasan generik, tanpa stack dan tanpa pesan internal.
// Log hanya jenis galat.
function penangan(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status = Number.isInteger(err && err.status) && err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) {
    console.error("[LOKA] galat server: " + ((err && err.name) || "Error"));
  }
  res.status(status).json({ galat: status === 500 ? "Terjadi kesalahan pada server" : "Permintaan tidak valid" });
}

module.exports = {
  asalKrb,
  susunCsp,
  bacaTrustProxy,
  buatHeader,
  buatBatasLaju,
  hanyaBaca,
  apiTidakDikenal,
  penangan,
};
