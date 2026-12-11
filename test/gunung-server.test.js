// Tes sisi server untuk daftar gunung dan penjadwal. Semua data karangan (sample).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { buatPenjadwal } = require("../src/penjadwal");
const { buatLingkungan, DAFTAR_CONTOH, tunggu, tungguSampai } = require("./pembantu/lingkungan");

const MENIT = 60 * 1000;

test("daftar gunung sukses: tersimpan di cache-gunung.json beserta waktu ambil", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const cache = env.buatCacheGunung(env.buatMagma());

  assert.equal(await cache.perbarui(), true);

  const tersimpan = env.baca("cache-gunung.json");
  assert.equal(tersimpan.sumber, "MAGMA Indonesia, PVMBG");
  assert.equal(tersimpan.diambil_pada, new Date(env.jam.t).toISOString());
  assert.deepEqual(tersimpan.data, DAFTAR_CONTOH);
  assert.equal(env.tiruan.authDaftar[0], "Bearer token-palsu-1");
});

test("daftar gunung: balasan 200 yang bukan array tidak kosong dihitung gagal dan tidak menimpa cache", async (t) => {
  const butir = DAFTAR_CONTOH[0];
  const kasus = [
    ["bukan JSON", "<html>bukan json"],
    ["badan kosong", ""],
    ["JSON null", "null"],
    ["JSON berupa teks", '"teks"'],
    ["array kosong", "[]"],
    ["objek kosong", {}],
    ["objek tunggal, bukan array", butir],
    ["objek dengan field data", { data: [butir] }],
    ["objek bentuk status (latest)", { url: "https://contoh.invalid/sample", latest: [butir] }],
  ];
  for (const [nama, body] of kasus) {
    await t.test(nama, async (sub) => {
      const env = await buatLingkungan();
      sub.after(env.tutup);
      const cache = env.buatCacheGunung(env.buatMagma());
      await cache.perbarui();
      const sebelumFile = env.baca("cache-gunung.json");
      const sebelumMemori = structuredClone(cache.ambil());

      env.tiruan.perilakuDaftar = () => ({ status: 200, body });
      env.jam.t += 5 * MENIT;
      const hasil = await cache.perbarui();

      assert.equal(hasil, false);
      assert.deepEqual(env.baca("cache-gunung.json"), sebelumFile);
      assert.deepEqual(cache.ambil(), sebelumMemori);
    });
  }
});

test("daftar gunung: cache kosong dan balasan tidak valid, cache tetap kosong", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  env.tiruan.perilakuDaftar = () => ({ status: 200, body: [] });
  const cache = env.buatCacheGunung(env.buatMagma());

  assert.equal(await cache.perbarui(), false);

  assert.equal(cache.ambil(), null);
  assert.equal(env.baca("cache-gunung.json"), null);
});

for (const kode of [401, 403]) {
  test(`daftar gunung ${kode}: login ulang sekali kalau jeda lewat, kalau belum pakai cache`, async (t) => {
    const env = await buatLingkungan();
    t.after(env.tutup);
    const magma = env.buatMagma();
    const cache = env.buatCacheGunung(magma);
    await cache.perbarui();
    const sebelum = env.baca("cache-gunung.json");

    // Jeda belum lewat: cache dipakai, tidak login.
    env.tiruan.perilakuDaftar = () => ({ status: kode, body: {} });
    env.jam.t += 10 * MENIT;
    assert.equal(await cache.perbarui(), false);
    assert.equal(env.tiruan.hitLogin, 1);
    assert.deepEqual(env.baca("cache-gunung.json"), sebelum);

    // Jeda sudah lewat: login sekali, lalu berhasil.
    env.tiruan.perilakuDaftar = () => ({ status: 200, body: DAFTAR_CONTOH });
    env.jam.t += 51 * MENIT;
    assert.equal(await cache.perbarui(), true);
    assert.equal(env.tiruan.hitLogin, 2);
    assert.equal(env.tiruan.authDaftar.at(-1), "Bearer token-palsu-2");
  });
}

test("daftar gunung 429: tunggu sesuai Retry-After, berlaku juga untuk status gunung", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const magma = env.buatMagma();
  const cacheGunung = env.buatCacheGunung(magma);
  const cacheStatus = env.buatCache(magma);
  await cacheGunung.perbarui();

  env.tiruan.perilakuDaftar = () => ({ status: 429, headers: { "retry-after": "120" }, body: {} });
  assert.equal(await cacheGunung.perbarui(), false);
  const hitDaftar = env.tiruan.hitDaftar;
  const hitData = env.tiruan.hitData;

  env.jam.t += 119 * 1000;
  assert.equal(await cacheStatus.perbarui(), false, "batas 429 dipakai bersama");
  assert.equal(env.tiruan.hitData, hitData);
  assert.equal(await cacheGunung.perbarui(), false);
  assert.equal(env.tiruan.hitDaftar, hitDaftar);

  env.tiruan.perilakuDaftar = () => ({ status: 200, body: DAFTAR_CONTOH });
  env.jam.t += 1000;
  assert.equal(await cacheGunung.perbarui(), true);
});

test("daftar gunung: timeout dan 5xx tidak menimpa cache", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const cache = env.buatCacheGunung(env.buatMagma({ timeoutMs: 50 }));
  await cache.perbarui();
  const sebelum = env.baca("cache-gunung.json");

  env.tiruan.perilakuDaftar = () => ({ status: 503, body: {} });
  assert.equal(await cache.perbarui(), false);
  env.tiruan.perilakuDaftar = () => ({ status: 200, tunda: 500, body: DAFTAR_CONTOH.slice(0, 1) });
  assert.equal(await cache.perbarui(), false);

  assert.deepEqual(env.baca("cache-gunung.json"), sebelum);
});

test("penjadwal: dua cache diperbarui berurutan dengan satu kali login", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const magma = env.buatMagma();
  const jeda = [];
  const penjadwal = buatPenjadwal({
    daftarCache: [env.buatCacheGunung(magma), env.buatCache(magma)],
    now: () => env.jam.t,
    tunggu: async (ms) => jeda.push(ms),
  });

  await penjadwal.putaran();

  assert.deepEqual(env.tiruan.urutan, ["login", "daftar", "status"]);
  assert.equal(env.tiruan.hitLogin, 1);
  assert.deepEqual(jeda, [3000], "ada jeda 3 detik di antara dua panggilan, tidak setelah yang terakhir");
  assert.ok(env.baca("cache-gunung.json"));
  assert.ok(env.baca("cache-status.json"));
});

test("penjadwal: jeda antar panggilan nyata minimal 3 detik", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const magma = env.buatMagma();
  const penjadwal = buatPenjadwal({
    daftarCache: [env.buatCacheGunung(magma), env.buatCache(magma)],
    jedaAntarMs: 1,
  });

  assert.equal(penjadwal.jedaAntarEfektif, 3000);
});

test("penjadwal: dua putaran serentak tidak tumpang tindih", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const magma = env.buatMagma();
  const penjadwal = buatPenjadwal({
    daftarCache: [env.buatCacheGunung(magma), env.buatCache(magma)],
    now: () => env.jam.t,
    tunggu: async () => {},
  });

  await Promise.all([penjadwal.putaran(), penjadwal.putaran()]);

  assert.equal(env.tiruan.hitDaftar, 1);
  assert.equal(env.tiruan.hitData, 1);
});

test("penjadwal: interval tidak kurang dari 3 detik, bawaan 5 menit", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const magma = env.buatMagma();
  const daftarCache = [env.buatCacheGunung(magma)];

  assert.equal(buatPenjadwal({ daftarCache, intervalMs: 1 }).intervalEfektif, 3000);
  assert.equal(buatPenjadwal({ daftarCache }).intervalEfektif, 5 * MENIT);
});

function tulisCache(env, nama, umurMs) {
  fs.writeFileSync(
    path.join(env.dir, nama),
    JSON.stringify({ sumber: "x", diambil_pada: new Date(env.jam.t - umurMs).toISOString(), data: [{ contoh: "sample" }] })
  );
}

test("penjadwal mulai(): semua cache segar, tidak langsung memanggil MAGMA", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  tulisCache(env, "cache-gunung.json", 1 * MENIT);
  tulisCache(env, "cache-status.json", 2 * MENIT);
  const magma = env.buatMagma();
  const penjadwal = buatPenjadwal({
    daftarCache: [env.buatCacheGunung(magma), env.buatCache(magma)],
    now: () => env.jam.t,
    tunggu: async () => {},
  });
  t.after(() => penjadwal.berhenti());

  penjadwal.mulai();
  await tunggu(150);

  assert.equal(env.tiruan.hitLogin, 0);
  assert.equal(env.tiruan.hitDaftar, 0);
  assert.equal(env.tiruan.hitData, 0);
});

test("penjadwal mulai(): ada cache lebih tua dari 5 menit, langsung memperbarui", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  tulisCache(env, "cache-gunung.json", 1 * MENIT);
  tulisCache(env, "cache-status.json", 10 * MENIT);
  const magma = env.buatMagma();
  const penjadwal = buatPenjadwal({
    daftarCache: [env.buatCacheGunung(magma), env.buatCache(magma)],
    now: () => env.jam.t,
    tunggu: async () => {},
  });
  t.after(() => penjadwal.berhenti());

  penjadwal.mulai();

  assert.equal(await tungguSampai(() => env.tiruan.hitDaftar === 1 && env.tiruan.hitData === 1), true);
});
