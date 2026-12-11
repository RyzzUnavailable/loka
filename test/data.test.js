const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { buatLingkungan, DATA_CONTOH, tunggu, tungguSampai } = require("./pembantu/lingkungan");

const MENIT = 60 * 1000;

test("pembaruan sukses menulis cache beserta waktu ambil", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const cache = env.buatCache(env.buatMagma());
  assert.equal(cache.ambil(), null);

  assert.equal(await cache.perbarui(), true);

  const tersimpan = env.baca("cache-status.json");
  assert.equal(tersimpan.sumber, "MAGMA Indonesia, PVMBG");
  assert.equal(tersimpan.diambil_pada, new Date(env.jam.t).toISOString());
  assert.deepEqual(tersimpan.data, DATA_CONTOH);
  assert.deepEqual(cache.ambil(), tersimpan);
  assert.equal(env.tiruan.authData[0], "Bearer token-palsu-1");
});

test("cache dimuat dari file setelah restart", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  await env.buatCache(env.buatMagma()).perbarui();

  const setelahRestart = env.buatCache(env.buatMagma());

  assert.deepEqual(setelahRestart.ambil().data, DATA_CONTOH);
});

test("balasan 200 tidak valid atau tanpa isi dihitung gagal dan tidak menimpa cache", async (t) => {
  const url = "https://contoh.invalid/sample";
  const butir = { level: 1, status: "Normal (sample)", jumlah: 1, daftar_gunungapi: ["Gunung Contoh A (sample)"] };
  const kasus = [
    ["bukan JSON", "<html>bukan json"],
    ["badan kosong", ""],
    ["JSON null", "null"],
    ["JSON berupa teks", '"teks"'],
    ["objek kosong", {}],
    ["tanpa field latest", { url }],
    ["latest array kosong", { url, latest: [] }],
    ["latest null", { url, latest: null }],
    ["latest berupa objek, bukan array", { url, latest: butir }],
    ["latest berupa teks", { url, latest: "Normal (sample)" }],
    ["array di tingkat atas, bukan objek", [butir]],
    ["array kosong di tingkat atas", "[]"],
    ["bentuk lama: field data berisi, tanpa latest", { data: [butir] }],
  ];
  for (const [nama, body] of kasus) {
    await t.test(nama, async (sub) => {
      const env = await buatLingkungan();
      sub.after(env.tutup);
      const cache = env.buatCache(env.buatMagma());
      await cache.perbarui();
      const sebelumFile = env.baca("cache-status.json");
      const sebelumMemori = structuredClone(cache.ambil());

      env.tiruan.perilakuData = () => ({ status: 200, body });
      env.jam.t += 5 * MENIT;
      const hasil = await cache.perbarui();

      assert.equal(hasil, false);
      assert.deepEqual(env.baca("cache-status.json"), sebelumFile);
      assert.deepEqual(cache.ambil(), sebelumMemori);
    });
  }
});

test("balasan 200 tidak valid saat cache masih kosong: cache tetap kosong", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  env.tiruan.perilakuData = () => ({ status: 200, body: { url: "https://contoh.invalid/sample", latest: [] } });
  const cache = env.buatCache(env.buatMagma());

  assert.equal(await cache.perbarui(), false);

  assert.equal(cache.ambil(), null);
  assert.equal(env.baca("cache-status.json"), null);
});

test("5xx dan timeout tidak menimpa cache", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const magma = env.buatMagma({ timeoutMs: 50 });
  const cache = env.buatCache(magma);
  await cache.perbarui();
  const sebelum = env.baca("cache-status.json");

  env.tiruan.perilakuData = () => ({ status: 503, body: {} });
  env.jam.t += 5 * MENIT;
  assert.equal(await cache.perbarui(), false);

  env.tiruan.perilakuData = () => ({ status: 200, tunda: 500, body: { ...DATA_CONTOH, url: "https://contoh.invalid/terlambat-sample" } });
  env.jam.t += 5 * MENIT;
  assert.equal(await cache.perbarui(), false);

  assert.deepEqual(env.baca("cache-status.json"), sebelum);
  assert.deepEqual(cache.ambil(), sebelum);
  assert.equal(env.tiruan.hitLogin, 1, "5xx dan timeout tidak memicu login");
});

for (const kode of [401, 403]) {
  test(`${kode}: login ulang sekali kalau jeda sudah lewat, lalu coba lagi`, async (t) => {
    const env = await buatLingkungan();
    t.after(env.tutup);
    const magma = env.buatMagma();
    await magma.ambilStatus();

    let panggilan = 0;
    env.tiruan.perilakuData = () =>
      ++panggilan === 1 ? { status: kode, body: {} } : { status: 200, body: DATA_CONTOH };
    env.jam.t += 61 * MENIT;
    const hasil = await magma.ambilStatus();

    assert.equal(hasil.ok, true);
    assert.equal(env.tiruan.hitLogin, 2);
    assert.equal(env.tiruan.hitData, 3);
    assert.equal(env.tiruan.authData[2], "Bearer token-palsu-2");
  });

  test(`${kode}: jeda belum lewat, pakai cache dan tidak login`, async (t) => {
    const env = await buatLingkungan();
    t.after(env.tutup);
    const magma = env.buatMagma();
    const cache = env.buatCache(magma);
    await cache.perbarui();
    const sebelum = env.baca("cache-status.json");

    env.tiruan.perilakuData = () => ({ status: kode, body: {} });
    env.jam.t += 10 * MENIT;
    assert.equal(await cache.perbarui(), false);

    assert.equal(env.tiruan.hitLogin, 1);
    assert.equal(env.tiruan.hitData, 2);
    assert.equal(env.baca("token.json"), null, "token yang ditolak dibuang");
    assert.deepEqual(env.baca("cache-status.json"), sebelum);

    // Token sudah dibuang dan jeda belum lewat: tidak ada panggilan sama sekali.
    env.tiruan.perilakuData = () => ({ status: 200, body: DATA_CONTOH });
    assert.equal(await cache.perbarui(), false);
    assert.equal(env.tiruan.hitLogin, 1);
    assert.equal(env.tiruan.hitData, 2);

    // Setelah jeda 60 menit lewat, login lagi dan data masuk.
    env.jam.t += 51 * MENIT;
    assert.equal(await cache.perbarui(), true);
    assert.equal(env.tiruan.hitLogin, 2);
  });

  test(`${kode}: login ulang hanya satu kali walau token baru juga ditolak`, async (t) => {
    const env = await buatLingkungan();
    t.after(env.tutup);
    const magma = env.buatMagma();
    await magma.ambilStatus();

    env.tiruan.perilakuData = () => ({ status: kode, body: {} });
    env.jam.t += 61 * MENIT;
    const hasil = await magma.ambilStatus();

    assert.equal(hasil.ok, false);
    assert.equal(env.tiruan.hitLogin, 2);
    assert.equal(env.tiruan.hitData, 3);

    await magma.ambilStatus();
    assert.equal(env.tiruan.hitLogin, 2, "tidak ada login ketiga");
    assert.equal(env.tiruan.hitData, 3);
  });
}

test("429 pada data: tunggu sesuai Retry-After (detik), juga setelah restart", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const cache = env.buatCache(env.buatMagma());
  await cache.perbarui();
  const sebelum = env.baca("cache-status.json");

  env.tiruan.perilakuData = () => ({ status: 429, headers: { "retry-after": "120" }, body: {} });
  assert.equal(await cache.perbarui(), false);
  const hitSetelah429 = env.tiruan.hitData;

  env.tiruan.perilakuData = () => ({ status: 200, body: DATA_CONTOH });
  env.jam.t += 119 * 1000;
  assert.equal(await env.buatCache(env.buatMagma()).perbarui(), false);
  assert.equal(env.tiruan.hitData, hitSetelah429, "belum waktunya, tidak ada panggilan");
  assert.deepEqual(env.baca("cache-status.json"), sebelum);

  env.jam.t += 1000;
  assert.equal(await env.buatCache(env.buatMagma()).perbarui(), true);
  assert.equal(env.tiruan.hitData, hitSetelah429 + 1);
});

test("429 pada data: Retry-After berupa tanggal HTTP", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const magma = env.buatMagma();
  await magma.ambilStatus();

  const tanggal = new Date(env.jam.t + 90 * 1000).toUTCString();
  env.tiruan.perilakuData = () => ({ status: 429, headers: { "retry-after": tanggal }, body: {} });
  await magma.ambilStatus();
  const hit = env.tiruan.hitData;

  env.tiruan.perilakuData = () => ({ status: 200, body: DATA_CONTOH });
  env.jam.t += 89 * 1000;
  await magma.ambilStatus();
  assert.equal(env.tiruan.hitData, hit);
  env.jam.t += 1000;
  assert.equal((await magma.ambilStatus()).ok, true);
});

test("429 tanpa Retry-After: tunggu 60 detik", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const magma = env.buatMagma();
  await magma.ambilStatus();

  env.tiruan.perilakuData = () => ({ status: 429, body: {} });
  await magma.ambilStatus();
  const hit = env.tiruan.hitData;

  env.tiruan.perilakuData = () => ({ status: 200, body: DATA_CONTOH });
  env.jam.t += 59 * 1000;
  await magma.ambilStatus();
  assert.equal(env.tiruan.hitData, hit);
  env.jam.t += 1000;
  assert.equal((await magma.ambilStatus()).ok, true);
});

test("dua pembaruan serentak hanya memanggil MAGMA satu kali", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  env.tiruan.perilakuData = () => ({ status: 200, tunda: 100, body: DATA_CONTOH });
  const cache = env.buatCache(env.buatMagma());

  await Promise.all([cache.perbarui(), cache.perbarui()]);

  assert.equal(env.tiruan.hitData, 1);
});

test("interval polling tidak kurang dari 3 detik, bawaan 5 menit", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const magma = env.buatMagma();

  assert.equal(env.buatCache(magma, { intervalMs: 1 }).intervalEfektif, 3000);
  assert.equal(env.buatCache(magma).intervalEfektif, 5 * MENIT);
});

test("mulai(): cache masih segar, tidak langsung memanggil MAGMA", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  fs.writeFileSync(
    path.join(env.dir, "cache-status.json"),
    JSON.stringify({ sumber: "x", diambil_pada: new Date(env.jam.t - MENIT).toISOString(), data: DATA_CONTOH })
  );
  const cache = env.buatCache(env.buatMagma());
  t.after(() => cache.berhenti());

  cache.mulai();
  await tunggu(150);

  assert.equal(env.tiruan.hitLogin, 0);
  assert.equal(env.tiruan.hitData, 0);
});

test("mulai(): cache sudah lebih tua dari 5 menit, langsung memperbarui", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  fs.writeFileSync(
    path.join(env.dir, "cache-status.json"),
    JSON.stringify({ sumber: "x", diambil_pada: new Date(env.jam.t - 10 * MENIT).toISOString(), data: DATA_CONTOH })
  );
  const cache = env.buatCache(env.buatMagma());
  t.after(() => cache.berhenti());

  cache.mulai();

  assert.equal(await tungguSampai(() => env.tiruan.hitData === 1), true);
  assert.equal(await tungguSampai(() => env.baca("cache-status.json")?.diambil_pada === new Date(env.jam.t).toISOString()), true);
});
