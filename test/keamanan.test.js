// Tes keamanan dasar: header, CSP, batas laju, metode, berkas statis, penangan galat.
// Tanpa jaringan luar dan tanpa membaca .env. Semua data berlabel sample.

const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const keamanan = require("../src/keamanan");
const { buatApp } = require("../src/app");

const CACHE_KOSONG = { ambil: () => null };
const ASAL_KRB_SAMPLE = "https://wms.contoh-sample.test";
const ENV_KRB = { KRB_WMS_URL: ASAL_KRB_SAMPLE + "/ows?x=1", KRB_LAYER_NAMA: "layer-sample" };

async function mulai(t, opsi = {}) {
  const app = buatApp({
    cacheStatus: CACHE_KOSONG,
    cacheGunung: CACHE_KOSONG,
    cacheLaporan: CACHE_KOSONG,
    env: {},
    ...opsi,
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((selesai) => server.once("listening", selesai));
  t.after(() => new Promise((selesai) => {
    server.closeAllConnections();
    server.close(selesai);
  }));
  return { app, port: server.address().port, alamat: "http://127.0.0.1:" + server.address().port };
}

// Permintaan dengan path mentah (fetch merapikan ../ sebelum dikirim).
function mentah(port, method, jalur, header = {}) {
  return new Promise((selesai, gagal) => {
    const req = http.request({ host: "127.0.0.1", port, method, path: jalur, headers: header }, (res) => {
      let isi = "";
      res.on("data", (d) => (isi += d));
      res.on("end", () => selesai({ status: res.statusCode, headers: res.headers, isi }));
    });
    req.on("error", gagal);
    req.end();
  });
}

function resPalsu() {
  return {
    kode: 200, header: {}, badan: null,
    set(k, v) { this.header[k] = v; return this; },
    status(k) { this.kode = k; return this; },
    json(b) { this.badan = b; return this; },
  };
}

test("semua balasan membawa header keamanan lengkap dan tanpa X-Powered-By", async (t) => {
  const { alamat } = await mulai(t);
  for (const jalur of ["/", "/api/health", "/tidak-ada", "/sw.js"]) {
    const res = await fetch(alamat + jalur);
    assert.ok(res.headers.get("content-security-policy"), jalur);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff", jalur);
    assert.equal(res.headers.get("referrer-policy"), "strict-origin-when-cross-origin", jalur);
    assert.equal(res.headers.get("x-frame-options"), "DENY", jalur);
    assert.equal(res.headers.get("cross-origin-opener-policy"), "same-origin", jalur);
    assert.equal(
      res.headers.get("permissions-policy"),
      "geolocation=(self), camera=(), microphone=(), payment=(), usb=()",
      jalur
    );
    assert.equal(res.headers.get("x-powered-by"), null, jalur);
  }
});

test("CSP tanpa unsafe-inline dan unsafe-eval, dengan arahan yang diminta", () => {
  const csp = keamanan.susunCsp({});
  assert.ok(!csp.includes("unsafe-inline"));
  assert.ok(!csp.includes("unsafe-eval"));
  for (const arahan of [
    "default-src 'none'", "script-src 'self'", "style-src 'self'",
    "img-src 'self' data: https://tile.openstreetmap.org",
    "font-src 'self'", "connect-src 'self' https://tile.openstreetmap.org", "manifest-src 'self'", "worker-src 'self'",
    "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'",
  ]) {
    assert.ok(csp.split("; ").includes(arahan), arahan);
  }
});

test("connect-src hanya asal sendiri dan tile OSM selama fasilitas mati, tanpa wildcard dan tanpa asal KRB", () => {
  for (const env of [{}, ENV_KRB]) {
    const csp = keamanan.susunCsp(env);
    const connect = csp.split("; ").find((a) => a.startsWith("connect-src "));
    assert.equal(connect, "connect-src 'self' https://tile.openstreetmap.org");
    assert.ok(!csp.includes("overpass"));
    assert.ok(keamanan.susunCsp(env, true).includes("connect-src 'self' https://tile.openstreetmap.org https://overpass.private.coffee;"));
    assert.ok(!connect.includes("*"));
    assert.ok(!connect.includes(ASAL_KRB_SAMPLE));
  }
});

test("asal KRB masuk img-src hanya kalau valid https, dan tidak dicatat di log", async (t) => {
  assert.ok(keamanan.susunCsp(ENV_KRB).includes("img-src 'self' data: https://tile.openstreetmap.org " + ASAL_KRB_SAMPLE + ";"));
  assert.ok(!keamanan.susunCsp({ KRB_WMS_URL: "http://wms.contoh-sample.test/ows" }).includes("contoh-sample"));
  assert.ok(!keamanan.susunCsp({ KRB_WMS_URL: "bukan url" }).includes("bukan"));
  assert.ok(!keamanan.susunCsp({ KRB_WMS_URL: "javascript:alert(1)" }).includes("javascript"));
  assert.ok(!keamanan.susunCsp({}).includes("contoh-sample"));

  const log = [];
  const asli = { log: console.log, error: console.error, warn: console.warn };
  console.log = console.error = console.warn = (...a) => log.push(a.join(" "));
  try {
    const { alamat } = await mulai(t, { env: ENV_KRB });
    const res = await fetch(alamat + "/api/health");
    assert.ok(res.headers.get("content-security-policy").includes(ASAL_KRB_SAMPLE));
  } finally {
    Object.assign(console, asli);
  }
  assert.ok(!log.join("\n").includes("contoh-sample"));
});

test("HSTS hanya saat permintaan aman (lewat proxy tepercaya)", async (t) => {
  // Tanpa TRUST_PROXY: header X-Forwarded-Proto diabaikan, tidak ada HSTS.
  const a = await mulai(t);
  const polos = await mentah(a.port, "GET", "/api/health", { "X-Forwarded-Proto": "https" });
  assert.equal(polos.headers["strict-transport-security"], undefined);

  // Dengan TRUST_PROXY=1 dan X-Forwarded-Proto: https, HSTS muncul.
  const b = await mulai(t, { env: { TRUST_PROXY: "1" } });
  const aman = await mentah(b.port, "GET", "/api/health", { "X-Forwarded-Proto": "https" });
  assert.equal(aman.headers["strict-transport-security"], "max-age=15552000");
  const http1 = await mentah(b.port, "GET", "/api/health", { "X-Forwarded-Proto": "http" });
  assert.equal(http1.headers["strict-transport-security"], undefined);

  // TRUST_PROXY bukan angka: tidak aktif.
  assert.equal(keamanan.bacaTrustProxy({ TRUST_PROXY: "true" }), 0);
  assert.equal(keamanan.bacaTrustProxy({ TRUST_PROXY: "" }), 0);
  assert.equal(keamanan.bacaTrustProxy({ TRUST_PROXY: "1" }), 1);
});

test("batas laju: 120 permintaan lolos, ke-121 jadi 429 dengan Retry-After", async (t) => {
  const { alamat } = await mulai(t);
  for (let i = 0; i < 120; i++) {
    const res = await fetch(alamat + "/api/health");
    assert.equal(res.status, 200, "permintaan ke-" + (i + 1));
  }
  const res = await fetch(alamat + "/api/health");
  assert.equal(res.status, 429);
  assert.ok(Number(res.headers.get("retry-after")) >= 1);
  assert.deepEqual(await res.json(), { galat: "Terlalu banyak permintaan" });
  // Berkas statis tidak dibatasi.
  assert.equal((await fetch(alamat + "/")).status, 200);
});

test("batas laju: kunci per IP dan jendela bisa reset", () => {
  let waktu = 1000;
  const batas = keamanan.buatBatasLaju({ maks: 2, jendelaMs: 60000, sekarang: () => waktu });
  const panggil = (ip) => { const r = resPalsu(); let lanjut = false; batas({ ip }, r, () => { lanjut = true; }); return { r, lanjut }; };

  assert.ok(panggil("1.1.1.1").lanjut);
  assert.ok(panggil("1.1.1.1").lanjut);
  const ditolak = panggil("1.1.1.1");
  assert.equal(ditolak.lanjut, false);
  assert.equal(ditolak.r.kode, 429);
  assert.equal(ditolak.r.header["Retry-After"], "60");
  assert.ok(panggil("2.2.2.2").lanjut, "IP lain tidak ikut terhitung");

  waktu += 60000;
  assert.ok(panggil("1.1.1.1").lanjut, "jendela baru");
  waktu += 60000;
  batas.bersihkan();
  assert.equal(batas.jumlahEntri(), 0, "entri kedaluwarsa dibersihkan");
  batas.berhenti();
});

test("/api hanya GET dan HEAD: metode lain 405 dengan Allow", async (t) => {
  const { port } = await mulai(t);
  for (const metode of ["POST", "PUT", "DELETE", "PATCH"]) {
    const res = await mentah(port, metode, "/api/health");
    assert.equal(res.status, 405, metode);
    assert.equal(res.headers.allow, "GET, HEAD");
  }
  assert.equal((await mentah(port, "HEAD", "/api/health")).status, 200);
});

test("/api yang tidak dikenal 404 berupa JSON", async (t) => {
  const { alamat } = await mulai(t);
  const res = await fetch(alamat + "/api/tidak-ada");
  assert.equal(res.status, 404);
  assert.match(res.headers.get("content-type"), /application\/json/);
  assert.deepEqual(await res.json(), { galat: "Tidak ditemukan" });
});

test("berkas titik dan path ../ tidak dilayani", async (t) => {
  const { port } = await mulai(t);
  for (const jalur of ["/.env", "/.git/config", "/../.env", "/../package.json", "/..%2fpackage.json", "/%2e%2e/package.json", "/data/token.json", "/src/app.js", "/server.js"]) {
    const res = await mentah(port, "GET", jalur);
    assert.ok(res.status >= 400, jalur + " status " + res.status);
    assert.ok(!res.isi.includes("dotenv") && !res.isi.includes("buatApp"), jalur);
  }
  // Folder tanpa index tidak menampilkan daftar isi.
  const dir = await mentah(port, "GET", "/fonts/");
  assert.ok(!dir.isi.includes(".woff2"));
});

test("penangan galat tidak membocorkan stack atau pesan internal", async (t) => {
  const app = express();
  app.get("/rusak", () => { throw new Error("RAHASIA-INTERNAL di C:\\jalur\\pribadi"); });
  app.get("/rusak-4xx", (req, res, next) => next(Object.assign(new Error("RAHASIA-4XX"), { status: 400 })));
  app.use(keamanan.penangan);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((s) => server.once("listening", s));
  t.after(() => new Promise((s) => { server.closeAllConnections(); server.close(s); }));
  const port = server.address().port;

  const log = [];
  const asli = console.error;
  console.error = (...a) => log.push(a.join(" "));
  let res, res4;
  try {
    res = await mentah(port, "GET", "/rusak");
    res4 = await mentah(port, "GET", "/rusak-4xx");
  } finally {
    console.error = asli;
  }
  assert.equal(res.status, 500);
  assert.deepEqual(JSON.parse(res.isi), { galat: "Terjadi kesalahan pada server" });
  assert.ok(!res.isi.includes("RAHASIA") && !res.isi.includes("at "));
  assert.equal(res4.status, 400);
  assert.ok(!res4.isi.includes("RAHASIA"));
  assert.ok(!log.join("\n").includes("RAHASIA"), "log hanya memuat jenis galat");
  assert.match(log.join("\n"), /Error/);
});
