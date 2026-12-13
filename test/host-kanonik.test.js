// Tes redirect host kanonik. Tanpa jaringan luar dan tanpa membaca .env.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const http = require("node:http");
const { buatApp } = require("../src/app");

const CACHE_KOSONG = { ambil: () => null };
const AKTIF = { CANONICAL_HOST: "loka.lat", TRUST_PROXY: "1" };

async function mulai(t, env) {
  const app = buatApp({ cacheStatus: CACHE_KOSONG, cacheGunung: CACHE_KOSONG, cacheLaporan: CACHE_KOSONG, env });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((selesai) => server.once("listening", selesai));
  t.after(() => new Promise((selesai) => {
    server.closeAllConnections();
    server.close(selesai);
  }));
  return server.address().port;
}

function minta(port, host, jalur = "/", method = "GET") {
  return new Promise((selesai, gagal) => {
    const req = http.request({ host: "127.0.0.1", port, method, path: jalur, headers: { Host: host } }, (res) => {
      res.resume();
      res.on("end", () => selesai({ status: res.statusCode, lokasi: res.headers.location }));
    });
    req.on("error", gagal);
    req.end();
  });
}

test("host .fly.dev dan www dialihkan 301, path dan query terbawa", async (t) => {
  const port = await mulai(t, AKTIF);
  for (const host of ["loka-velography.fly.dev", "LOKA-Velography.FLY.DEV:443", "www.loka.lat"]) {
    for (const metode of ["GET", "HEAD"]) {
      const res = await minta(port, host, "/kata-siapa?q=a%20b&x=1", metode);
      assert.equal(res.status, 301, host + " " + metode);
      assert.equal(res.lokasi, "https://loka.lat/kata-siapa?q=a%20b&x=1");
    }
  }
  for (const jalur of ["/", "/style.css", "/sw.js", "/api/gunung", "//contoh-sample.test/x"]) {
    assert.equal((await minta(port, "www.loka.lat", jalur)).lokasi, "https://loka.lat" + jalur, jalur);
  }
});

test("host kanonik dan host lain tidak dialihkan", async (t) => {
  const port = await mulai(t, AKTIF);
  for (const host of ["loka.lat", "localhost", "127.0.0.1", "fly.dev.contoh-sample.test"]) {
    const res = await minta(port, host);
    assert.equal(res.status, 200, host);
    assert.equal(res.lokasi, undefined, host);
  }
});

test("/api/health, metode selain GET/HEAD, dan URL bentuk absolut tidak dialihkan", async (t) => {
  const port = await mulai(t, AKTIF);
  const sehat = await minta(port, "loka-velography.fly.dev", "/api/health?x=1");
  assert.equal(sehat.status, 200);
  assert.equal(sehat.lokasi, undefined);
  for (const metode of ["POST", "PUT", "DELETE", "OPTIONS"]) {
    const res = await minta(port, "www.loka.lat", "/api/gunung", metode);
    assert.equal(res.status, 405, metode);
    assert.equal(res.lokasi, undefined, metode);
  }
  assert.equal((await minta(port, "www.loka.lat", "http://contoh-sample.test/")).lokasi, undefined);
});

test("tanpa CANONICAL_HOST (atau nilainya tidak sah) redirect tidak aktif", async (t) => {
  for (const env of [{}, { CANONICAL_HOST: "" }, { CANONICAL_HOST: "https://loka.lat/" }]) {
    const port = await mulai(t, env);
    for (const host of ["loka-velography.fly.dev", "www.loka.lat"]) {
      const res = await minta(port, host);
      assert.equal(res.status, 200, host);
      assert.equal(res.lokasi, undefined, host);
    }
  }
});

test("CANONICAL_HOST hanya di fly.toml live, tidak di pre-live", () => {
  const baca = (nama) => fs.readFileSync(path.join(__dirname, "..", nama), "utf8");
  assert.match(baca("fly.toml"), /\[env\][^[]*CANONICAL_HOST = "loka\.lat"/);
  assert.ok(!baca("fly.prelive.toml").includes("CANONICAL_HOST"));
});
