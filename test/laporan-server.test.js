// Tes sisi server untuk cache laporan aktivitas terakhir. Semua data karangan (sample).

const test = require("node:test");
const assert = require("node:assert/strict");
const { buatPenjadwal } = require("../src/penjadwal");
const { buatLingkungan, LAPORAN_CONTOH, tunggu, tungguSampai } = require("./pembantu/lingkungan");

const MENIT = 60 * 1000;

test("laporan sukses: tersimpan di cache-laporan.json beserta waktu ambil", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const cache = env.buatCacheLaporan(env.buatMagma());

  assert.equal(await cache.perbarui(), true);

  const tersimpan = env.baca("cache-laporan.json");
  assert.equal(tersimpan.sumber, "MAGMA Indonesia, PVMBG");
  assert.equal(tersimpan.diambil_pada, new Date(env.jam.t).toISOString());
  assert.deepEqual(tersimpan.data, LAPORAN_CONTOH);
  assert.equal(env.tiruan.authLaporan[0], "Bearer token-palsu-1");
});

test("laporan: balasan 200 yang bukan array tidak kosong dihitung gagal dan tidak menimpa cache", async (t) => {
  const kasus = [
    ["bukan JSON", "<html>bukan json"],
    ["badan kosong", ""],
    ["JSON null", "null"],
    ["array kosong", "[]"],
    ["objek kosong", {}],
    ["objek tunggal, bukan array", LAPORAN_CONTOH[0]],
    ["objek dengan field data", { data: LAPORAN_CONTOH }],
  ];
  for (const [nama, body] of kasus) {
    await t.test(nama, async (sub) => {
      const env = await buatLingkungan();
      sub.after(env.tutup);
      const cache = env.buatCacheLaporan(env.buatMagma());
      await cache.perbarui();
      const sebelumFile = env.baca("cache-laporan.json");
      const sebelumMemori = structuredClone(cache.ambil());

      env.tiruan.perilakuLaporan = () => ({ status: 200, body });
      env.jam.t += 5 * MENIT;

      assert.equal(await cache.perbarui(), false);
      assert.deepEqual(env.baca("cache-laporan.json"), sebelumFile);
      assert.deepEqual(cache.ambil(), sebelumMemori);
    });
  }
});

for (const kode of [401, 403]) {
  test(`laporan ${kode}: buang token, login ulang sekali kalau jeda lewat, kalau belum pakai cache`, async (t) => {
    const env = await buatLingkungan();
    t.after(env.tutup);
    const cache = env.buatCacheLaporan(env.buatMagma());
    await cache.perbarui();
    const sebelum = env.baca("cache-laporan.json");

    env.tiruan.perilakuLaporan = () => ({ status: kode, body: {} });
    env.jam.t += 10 * MENIT;
    assert.equal(await cache.perbarui(), false);
    assert.equal(env.tiruan.hitLogin, 1);
    assert.deepEqual(env.baca("cache-laporan.json"), sebelum);
    assert.equal(env.baca("token.json"), null, "token yang ditolak dibuang");

    env.tiruan.perilakuLaporan = () => ({ status: 200, body: LAPORAN_CONTOH });
    env.jam.t += 51 * MENIT;
    assert.equal(await cache.perbarui(), true);
    assert.equal(env.tiruan.hitLogin, 2);
    assert.equal(env.tiruan.authLaporan.at(-1), "Bearer token-palsu-2");
  });
}

test("laporan 429: tunggu sesuai Retry-After", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const cache = env.buatCacheLaporan(env.buatMagma());
  await cache.perbarui();

  env.tiruan.perilakuLaporan = () => ({ status: 429, headers: { "retry-after": "120" }, body: {} });
  assert.equal(await cache.perbarui(), false);
  const hit = env.tiruan.hitLaporan;

  env.jam.t += 119 * 1000;
  assert.equal(await cache.perbarui(), false);
  assert.equal(env.tiruan.hitLaporan, hit, "belum boleh memanggil lagi");

  env.tiruan.perilakuLaporan = () => ({ status: 200, body: LAPORAN_CONTOH });
  env.jam.t += 1000;
  assert.equal(await cache.perbarui(), true);
});

test("laporan: jaringan putus dan 5xx memakai cache lama", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const cache = env.buatCacheLaporan(env.buatMagma({ timeoutMs: 50 }));
  await cache.perbarui();
  const sebelum = env.baca("cache-laporan.json");

  env.tiruan.perilakuLaporan = () => ({ status: 503, body: {} });
  assert.equal(await cache.perbarui(), false);
  env.tiruan.perilakuLaporan = () => ({ status: 200, tunda: 500, body: LAPORAN_CONTOH });
  assert.equal(await cache.perbarui(), false);

  const mati = env.buatCacheLaporan(env.buatMagma({ baseUrl: "http://127.0.0.1:1" }));
  assert.equal(await mati.perbarui(), false);

  assert.deepEqual(env.baca("cache-laporan.json"), sebelum);
  assert.deepEqual(mati.ambil().data, LAPORAN_CONTOH, "cache lama dari file tetap dipakai");
});

test("penjadwal: urutan gunung, status, laporan, jeda 3 detik, satu login", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const magma = env.buatMagma();
  const jeda = [];
  const penjadwal = buatPenjadwal({
    daftarCache: [env.buatCacheGunung(magma), env.buatCache(magma), env.buatCacheLaporan(magma)],
    now: () => env.jam.t,
    tunggu: async (ms) => jeda.push(ms),
  });

  await penjadwal.putaran();

  assert.deepEqual(env.tiruan.urutan, ["login", "daftar", "status", "laporan"]);
  assert.equal(env.tiruan.hitLogin, 1);
  assert.deepEqual(jeda, [3000, 3000]);
  assert.ok(env.baca("cache-laporan.json"));
});

test("penjadwal: laporan tidak valid tidak menimpa cache laporan, dua cache lain tetap jalan", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const magma = env.buatMagma();
  const penjadwal = buatPenjadwal({
    daftarCache: [env.buatCacheGunung(magma), env.buatCache(magma), env.buatCacheLaporan(magma)],
    now: () => env.jam.t,
    tunggu: async () => {},
  });
  await penjadwal.putaran();
  const sebelum = env.baca("cache-laporan.json");

  env.tiruan.perilakuLaporan = () => ({ status: 200, body: [] });
  env.jam.t += 5 * MENIT;
  await penjadwal.putaran();

  assert.deepEqual(env.baca("cache-laporan.json"), sebelum);
  assert.equal(env.baca("cache-gunung.json").diambil_pada, new Date(env.jam.t).toISOString());
});

test("penjadwal mulai(): laporan lebih tua dari 5 menit memicu pembaruan, semua segar tidak", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const magma = env.buatMagma();
  const buat = () =>
    buatPenjadwal({
      daftarCache: [env.buatCacheGunung(magma), env.buatCache(magma), env.buatCacheLaporan(magma)],
      now: () => env.jam.t,
      tunggu: async () => {},
    });
  const tulis = (nama, umur) =>
    require("node:fs").writeFileSync(
      require("node:path").join(env.dir, nama),
      JSON.stringify({ sumber: "x", diambil_pada: new Date(env.jam.t - umur).toISOString(), data: [{ contoh: "sample" }] })
    );

  tulis("cache-gunung.json", 1 * MENIT);
  tulis("cache-status.json", 1 * MENIT);
  tulis("cache-laporan.json", 1 * MENIT);
  const segar = buat();
  t.after(() => segar.berhenti());
  segar.mulai();
  await tunggu(150);
  assert.equal(env.tiruan.hitLaporan, 0);
  segar.berhenti();

  tulis("cache-laporan.json", 10 * MENIT);
  const lama = buat();
  t.after(() => lama.berhenti());
  lama.mulai();
  assert.equal(await tungguSampai(() => env.tiruan.hitLaporan === 1), true);
});

test("log pembaruan laporan tidak memuat URL, token, atau isi laporan", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const cache = env.buatCacheLaporan(env.buatMagma());
  await cache.perbarui();
  env.tiruan.perilakuLaporan = () => ({ status: 200, body: [] });
  await cache.perbarui();
  env.tiruan.perilakuLaporan = () => ({ status: 500, body: {} });
  await cache.perbarui();
  env.tiruan.perilakuLaporan = () => ({ status: 429, headers: { "retry-after": "5" }, body: {} });
  await cache.perbarui();

  assert.ok(env.catatan.length >= 4);
  for (const baris of env.catatan) {
    for (const kata of ["token-palsu", "rahasia-palsu", "app-id-palsu", "127.0.0.1", "http", "/api/", "Bearer", "SAMPLE-001", "Rekomendasi"]) {
      assert.ok(!baris.includes(kata), `log memuat "${kata}": ${baris}`);
    }
  }
});
