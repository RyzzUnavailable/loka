const test = require("node:test");
const assert = require("node:assert/strict");
const { buatApp } = require("../src/app");
const { buatLingkungan, DATA_CONTOH } = require("./pembantu/lingkungan");

async function jalankan(env, t) {
  const magma = env.buatMagma();
  const cache = env.buatCache(magma);
  const server = buatApp({ cache }).listen(0, "127.0.0.1");
  await new Promise((selesai) => server.once("listening", selesai));
  t.after(() => new Promise((selesai) => {
    server.closeAllConnections();
    server.close(selesai);
  }));
  return { cache, alamat: "http://127.0.0.1:" + server.address().port };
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
  const { cache, alamat } = await jalankan(env, t);
  await cache.perbarui();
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
