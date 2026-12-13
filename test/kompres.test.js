// Tes kompresi gzip: tipe, syarat klien, ukuran minimum, Vary, ETag/304, HEAD, batas cache.
// Semua data karangan (berlabel sample). Tanpa jaringan luar.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const http = require("node:http");
const zlib = require("node:zlib");
const { buatApp } = require("../src/app");
const { buatKompresi, terimaGzip } = require("../src/kompres");

const BESAR = "sample ".repeat(600); // sekitar 4 KB
const KECIL = "sample kecil";
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(4000, 7)]);

const DATA_API = { sumber: "sample", diambil_pada: "2026-12-11T03:00:00Z", data: Array.from({ length: 80 }, (_, i) => ({ id: i, nama: "gunung sample " + i })) };
const CACHE_API = { ambil: () => DATA_API };
const CACHE_KOSONG = { ambil: () => null };

function siapkanPublik() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "loka-kompres-"));
  fs.writeFileSync(path.join(dir, "index.html"), "<!doctype html><p>" + BESAR + "</p>");
  fs.writeFileSync(path.join(dir, "gaya.css"), "/* " + BESAR + " */");
  fs.writeFileSync(path.join(dir, "skrip.js"), "// " + BESAR);
  fs.writeFileSync(path.join(dir, "ikon.svg"), "<svg xmlns='http://www.w3.org/2000/svg'><!-- " + BESAR + " --></svg>");
  fs.writeFileSync(path.join(dir, "app.webmanifest"), JSON.stringify({ name: "sample", d: BESAR }));
  fs.writeFileSync(path.join(dir, "kecil.css"), "a{}" + KECIL);
  fs.writeFileSync(path.join(dir, "foto.png"), PNG);
  fs.writeFileSync(path.join(dir, "font.woff2"), Buffer.alloc(4000, 3));
  fs.writeFileSync(path.join(dir, "sw.js"), "// " + BESAR);
  return dir;
}

async function mulai(t, opsi = {}) {
  const publicDir = siapkanPublik();
  const app = buatApp({
    cacheStatus: CACHE_API,
    cacheGunung: CACHE_KOSONG,
    cacheLaporan: CACHE_API,
    publicDir,
    env: {},
    ...opsi,
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((selesai) => server.once("listening", selesai));
  t.after(() => {
    fs.rmSync(publicDir, { recursive: true, force: true });
    return new Promise((selesai) => {
      server.closeAllConnections();
      server.close(selesai);
    });
  });
  return server.address().port;
}

// Permintaan mentah: tanpa dekompresi otomatis, supaya byte yang dikirim terlihat apa adanya.
function minta(port, jalur, { method = "GET", header = {} } = {}) {
  return new Promise((selesai, gagal) => {
    const req = http.request({ host: "127.0.0.1", port, method, path: jalur, headers: header }, (res) => {
      const bagian = [];
      res.on("data", (d) => bagian.push(d));
      res.on("end", () => selesai({ status: res.statusCode, headers: res.headers, isi: Buffer.concat(bagian) }));
    });
    req.on("error", gagal);
    req.end();
  });
}

const GZIP = { "Accept-Encoding": "gzip, deflate, br" };

test("terimaGzip membaca Accept-Encoding dengan benar", () => {
  assert.equal(terimaGzip("gzip"), true);
  assert.equal(terimaGzip("deflate, GZIP;q=0.5"), true);
  assert.equal(terimaGzip("*"), true);
  assert.equal(terimaGzip("gzip;q=0"), false);
  assert.equal(terimaGzip("br, deflate"), false);
  assert.equal(terimaGzip(""), false);
  assert.equal(terimaGzip(undefined), false);
});

for (const [jalur, tipe] of [
  ["/index.html", /text\/html/],
  ["/gaya.css", /text\/css/],
  ["/skrip.js", /javascript/],
  ["/ikon.svg", /image\/svg\+xml/],
  ["/app.webmanifest", /json/],
  ["/api/laporan-gunung", /application\/json/],
  ["/api/status-gunung", /application\/json/],
]) {
  test("terkompres saat diminta gzip, isi sama persis: " + jalur, async (t) => {
    const port = await mulai(t);
    const polos = await minta(port, jalur);
    const gz = await minta(port, jalur, { header: GZIP });
    assert.equal(polos.status, 200);
    assert.equal(polos.headers["content-encoding"], undefined);
    assert.equal(gz.status, 200);
    assert.match(gz.headers["content-type"], tipe);
    assert.equal(gz.headers["content-encoding"], "gzip");
    assert.equal(Number(gz.headers["content-length"]), gz.isi.length, "Content-Length harus cocok dengan byte terkirim");
    assert.ok(gz.isi.length < polos.isi.length, "harus lebih kecil");
    assert.ok(gz.headers.etag, "ETag tetap ada");
    assert.deepEqual(zlib.gunzipSync(gz.isi), polos.isi);
    assert.equal(Number(polos.headers["content-length"]), polos.isi.length);
  });
}

test("tanpa Accept-Encoding tidak dikompres, Vary tetap ada", async (t) => {
  const port = await mulai(t);
  for (const jalur of ["/index.html", "/api/laporan-gunung"]) {
    const res = await minta(port, jalur);
    assert.equal(res.headers["content-encoding"], undefined);
    assert.match(res.headers.vary, /Accept-Encoding/i);
  }
  const tanpaGzip = await minta(port, "/index.html", { header: { "Accept-Encoding": "br" } });
  assert.equal(tanpaGzip.headers["content-encoding"], undefined);
  const nolQ = await minta(port, "/index.html", { header: { "Accept-Encoding": "gzip;q=0" } });
  assert.equal(nolQ.headers["content-encoding"], undefined);
});

test("Vary ada di semua jenis balasan: terkompres, tidak terkompres, 404, 304", async (t) => {
  const port = await mulai(t);
  const daftar = [
    await minta(port, "/index.html", { header: GZIP }),
    await minta(port, "/kecil.css", { header: GZIP }),
    await minta(port, "/foto.png", { header: GZIP }),
    await minta(port, "/tidak-ada.html", { header: GZIP }),
    await minta(port, "/api/tidak-ada", { header: GZIP }),
    await minta(port, "/api/gunung", { header: GZIP }),
  ];
  for (const res of daftar) assert.match(res.headers.vary || "", /Accept-Encoding/i);
  const pertama = await minta(port, "/index.html", { header: GZIP });
  const kedua = await minta(port, "/index.html", { header: { ...GZIP, "If-None-Match": pertama.headers.etag } });
  assert.equal(kedua.status, 304);
  assert.match(kedua.headers.vary, /Accept-Encoding/i);
});

test("isi di bawah 1 KB tidak dikompres", async (t) => {
  const port = await mulai(t);
  const res = await minta(port, "/kecil.css", { header: GZIP });
  assert.equal(res.status, 200);
  assert.equal(res.headers["content-encoding"], undefined);
  assert.equal(Number(res.headers["content-length"]), res.isi.length);
  const api = await minta(port, "/api/health", { header: GZIP });
  assert.equal(api.headers["content-encoding"], undefined);
  assert.deepEqual(JSON.parse(api.isi), { ok: true });
});

test("png dan woff2 tidak dikompres, byte sama persis", async (t) => {
  const port = await mulai(t);
  const png = await minta(port, "/foto.png", { header: GZIP });
  assert.equal(png.headers["content-encoding"], undefined);
  assert.deepEqual(png.isi, PNG);
  const font = await minta(port, "/font.woff2", { header: GZIP });
  assert.equal(font.headers["content-encoding"], undefined);
  assert.equal(font.isi.length, 4000);
});

test("304 tetap jalan lewat ETag, tanpa isi", async (t) => {
  const port = await mulai(t);
  for (const jalur of ["/index.html", "/api/laporan-gunung"]) {
    const pertama = await minta(port, jalur, { header: GZIP });
    assert.equal(pertama.headers["content-encoding"], "gzip");
    const kedua = await minta(port, jalur, { header: { ...GZIP, "If-None-Match": pertama.headers.etag } });
    assert.equal(kedua.status, 304, jalur);
    assert.equal(kedua.isi.length, 0);
    assert.equal(kedua.headers["content-encoding"], undefined);
  }
});

test("HEAD tanpa isi dan tidak merusak permintaan berikutnya", async (t) => {
  const port = await mulai(t);
  for (const jalur of ["/index.html", "/api/laporan-gunung"]) {
    const head = await minta(port, jalur, { method: "HEAD", header: GZIP });
    assert.equal(head.status, 200);
    assert.equal(head.isi.length, 0);
    assert.match(head.headers.vary, /Accept-Encoding/i);
    const get = await minta(port, jalur, { header: GZIP });
    assert.equal(get.headers["content-encoding"], "gzip");
    assert.ok(zlib.gunzipSync(get.isi).length > 1024);
  }
});

test("header keamanan dan Cache-Control tetap ada di balasan terkompres", async (t) => {
  const port = await mulai(t);
  const html = await minta(port, "/index.html", { header: GZIP });
  assert.match(html.headers["content-security-policy"], /default-src 'none'/);
  assert.equal(html.headers["x-content-type-options"], "nosniff");
  const api = await minta(port, "/api/laporan-gunung", { header: GZIP });
  assert.equal(api.headers["cache-control"], "no-store");
  assert.equal(api.headers["x-content-type-options"], "nosniff");
  const sw = await minta(port, "/sw.js", { header: GZIP });
  assert.equal(sw.headers["content-encoding"], "gzip");
  assert.equal(sw.headers["cache-control"], "no-cache");
  assert.equal(sw.headers["service-worker-allowed"], "/");
});

test("isi API berubah: ETag baru, isi baru terkompres benar", async (t) => {
  let versi = 1;
  const cache = { ambil: () => ({ ...DATA_API, data: DATA_API.data.concat([{ id: 999, nama: "sample v" + versi }]) }) };
  const port = await mulai(t, { cacheGunung: cache });
  const a = await minta(port, "/api/gunung", { header: GZIP });
  versi = 2;
  const b = await minta(port, "/api/gunung", { header: GZIP });
  assert.notEqual(a.headers.etag, b.headers.etag);
  assert.match(zlib.gunzipSync(a.isi).toString(), /sample v1/);
  assert.match(zlib.gunzipSync(b.isi).toString(), /sample v2/);
});

test("cache kompresi dibatasi jumlah dan ukurannya", async () => {
  const kompresi = buatKompresi({ maksEntri: 3, maksByte: 1024 * 1024 });
  const express = require("express");
  const app = express();
  app.use(kompresi);
  app.get("/p/:n", (req, res) => res.type("text/plain").send(req.params.n + " " + BESAR));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((s) => server.once("listening", s));
  try {
    const port = server.address().port;
    for (let i = 0; i < 10; i++) await minta(port, "/p/" + i, { header: GZIP });
    assert.equal(kompresi.jumlahEntri(), 3);
    assert.ok(kompresi.totalByte() > 0 && kompresi.totalByte() <= 1024 * 1024);
    // isi yang sama dua kali: tetap benar dan jumlah entri tidak bertambah
    const ulang = await minta(port, "/p/9", { header: GZIP });
    assert.equal(kompresi.jumlahEntri(), 3);
    assert.match(zlib.gunzipSync(ulang.isi).toString(), /^9 sample/);
  } finally {
    server.closeAllConnections();
    await new Promise((s) => server.close(s));
  }
});

test("balasan yang sudah punya Content-Encoding atau no-transform tidak disentuh", async () => {
  const express = require("express");
  const app = express();
  app.use(buatKompresi());
  const sudah = zlib.gzipSync(Buffer.from(BESAR));
  app.get("/sudah", (req, res) => res.set({ "Content-Encoding": "gzip", "Content-Type": "text/plain" }).send(sudah));
  app.get("/nt", (req, res) => res.set("Cache-Control", "no-transform").type("text/plain").send(BESAR));
  const server = app.listen(0, "127.0.0.1");
  await new Promise((s) => server.once("listening", s));
  try {
    const port = server.address().port;
    const a = await minta(port, "/sudah", { header: GZIP });
    assert.deepEqual(a.isi, sudah);
    const b = await minta(port, "/nt", { header: GZIP });
    assert.equal(b.headers["content-encoding"], undefined);
    assert.equal(b.isi.toString(), BESAR);
  } finally {
    server.closeAllConnections();
    await new Promise((s) => server.close(s));
  }
});
