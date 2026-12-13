const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { buatApp } = require("../src/app");
const { buatLingkungan, DATA_CONTOH, DAFTAR_CONTOH, LAPORAN_CONTOH } = require("./pembantu/lingkungan");

async function jalankan(env, t) {
  const magma = env.buatMagma();
  const cacheStatus = env.buatCache(magma);
  const cacheGunung = env.buatCacheGunung(magma);
  const cacheLaporan = env.buatCacheLaporan(magma);
  const server = buatApp({ cacheStatus, cacheGunung, cacheLaporan }).listen(0, "127.0.0.1");
  await new Promise((selesai) => server.once("listening", selesai));
  t.after(() => new Promise((selesai) => {
    server.closeAllConnections();
    server.close(selesai);
  }));
  return { cacheStatus, cacheGunung, cacheLaporan, alamat: "http://127.0.0.1:" + server.address().port };
}

test("/api/status-gunung saat cache kosong: 503 dan tidak memanggil MAGMA", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const { alamat } = await jalankan(env, t);

  const res = await fetch(alamat + "/api/status-gunung");
  const body = await res.json();

  assert.equal(res.status, 503);
  assert.equal(body.sumber, "MAGMA Indonesia, PVMBG");
  assert.equal(body.diambil_pada, null);
  assert.equal(body.data, null);
  assert.equal(env.tiruan.hitLogin, 0);
  assert.equal(env.tiruan.hitData, 0);
});

test("/api/status-gunung membaca cache dan tidak memicu panggilan ke MAGMA", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const { cacheStatus, alamat } = await jalankan(env, t);
  await cacheStatus.perbarui();
  const hitLogin = env.tiruan.hitLogin;
  const hitData = env.tiruan.hitData;

  for (let i = 0; i < 5; i++) {
    const res = await fetch(alamat + "/api/status-gunung");
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.deepEqual(Object.keys(body), ["sumber", "diambil_pada", "data"]);
    assert.equal(body.sumber, "MAGMA Indonesia, PVMBG");
    assert.equal(body.diambil_pada, new Date(env.jam.t).toISOString());
    assert.deepEqual(body.data, DATA_CONTOH);
  }

  assert.equal(env.tiruan.hitLogin, hitLogin);
  assert.equal(env.tiruan.hitData, hitData);
});

test("/api/gunung saat cache kosong: 503 berisi sumber dan tidak memanggil MAGMA", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const { alamat } = await jalankan(env, t);

  const res = await fetch(alamat + "/api/gunung");
  const body = await res.json();

  assert.equal(res.status, 503);
  assert.equal(body.sumber, "MAGMA Indonesia, PVMBG");
  assert.equal(body.diambil_pada, null);
  assert.equal(body.data, null);
  assert.equal(env.tiruan.hitLogin, 0);
  assert.equal(env.tiruan.hitDaftar, 0);
});

test("/api/gunung membaca cache: sumber, diambil_pada, data, tanpa memicu MAGMA", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const { cacheGunung, alamat } = await jalankan(env, t);
  await cacheGunung.perbarui();
  const hitLogin = env.tiruan.hitLogin;
  const hitDaftar = env.tiruan.hitDaftar;

  for (let i = 0; i < 5; i++) {
    const res = await fetch(alamat + "/api/gunung");
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.deepEqual(Object.keys(body), ["sumber", "diambil_pada", "data"]);
    assert.equal(body.sumber, "MAGMA Indonesia, PVMBG");
    assert.equal(body.diambil_pada, new Date(env.jam.t).toISOString());
    assert.deepEqual(body.data, DAFTAR_CONTOH);
  }

  assert.equal(env.tiruan.hitLogin, hitLogin);
  assert.equal(env.tiruan.hitDaftar, hitDaftar);
});

test("/api/laporan-gunung saat cache kosong: 503 dan tidak memanggil MAGMA", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const { alamat } = await jalankan(env, t);

  const res = await fetch(alamat + "/api/laporan-gunung");
  const body = await res.json();

  assert.equal(res.status, 503);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal(body.sumber, "MAGMA Indonesia, PVMBG");
  assert.equal(body.diambil_pada, null);
  assert.equal(body.data, null);
  assert.equal(env.tiruan.hitLogin, 0);
  assert.equal(env.tiruan.hitLaporan, 0);
});

test("/api/laporan-gunung membaca cache: bentuk benar, tanpa memicu MAGMA", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const { cacheLaporan, alamat } = await jalankan(env, t);
  await cacheLaporan.perbarui();
  const hitLogin = env.tiruan.hitLogin;
  const hitLaporan = env.tiruan.hitLaporan;

  for (let i = 0; i < 5; i++) {
    const res = await fetch(alamat + "/api/laporan-gunung");
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.deepEqual(Object.keys(body), ["sumber", "diambil_pada", "data"]);
    assert.equal(body.sumber, "MAGMA Indonesia, PVMBG");
    assert.equal(body.diambil_pada, new Date(env.jam.t).toISOString());
    assert.deepEqual(body.data, LAPORAN_CONTOH);
  }

  assert.equal(env.tiruan.hitLogin, hitLogin);
  assert.equal(env.tiruan.hitLaporan, hitLaporan);
});

test("/api/health tetap membalas ok", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const { alamat } = await jalankan(env, t);

  const res = await fetch(alamat + "/api/health");

  assert.deepEqual(await res.json(), { ok: true });
});

test("favicon disajikan dan ditautkan di halaman awal", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const { alamat } = await jalankan(env, t);

  const favicon = await fetch(alamat + "/favicon.svg");
  assert.equal(favicon.status, 200);
  assert.match(favicon.headers.get("content-type"), /svg/);

  const halaman = await (await fetch(alamat + "/")).text();
  assert.match(halaman, /rel="icon"/);
});

test("Leaflet disajikan dari server sendiri", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const { alamat } = await jalankan(env, t);

  const js = await fetch(alamat + "/vendor/leaflet/leaflet.js");
  assert.equal(js.status, 200);
  assert.match(js.headers.get("content-type"), /javascript/);
  assert.match(await js.text(), /Leaflet 1\.9\.4/);

  const css = await fetch(alamat + "/vendor/leaflet/leaflet.css");
  assert.equal(css.status, 200);
  assert.match(css.headers.get("content-type"), /css/);
});

test("halaman awal memakai Leaflet lokal, tanpa CDN atau skrip dari luar", async () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8");

  assert.match(html, /\/vendor\/leaflet\/leaflet\.css/);
  assert.match(html, /\/vendor\/leaflet\/leaflet\.js/);
  const luar = [...html.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="(https?:)?\/\/[^"]*"/g)];
  assert.deepEqual(luar.map((m) => m[0]), [], "tidak boleh ada skrip atau stylesheet dari luar");
  assert.doesNotMatch(html, /unpkg|cdnjs|jsdelivr|googleapis/i);
});
