// Pastikan log tidak pernah memuat URL, token, secret, App ID, atau pesan error mentah.

const test = require("node:test");
const assert = require("node:assert/strict");
const { buatLingkungan, DATA_CONTOH } = require("./pembantu/lingkungan");

const MENIT = 60 * 1000;
const TERLARANG = [
  "token-palsu",
  "rahasia-palsu",
  "app-id-palsu",
  "127.0.0.1",
  "http",
  "/api/",
  "Bearer",
  "ECONNREFUSED",
  "fetch failed",
  "AbortError",
  "TimeoutError",
  "secret_key",
];

function tangkapKonsol() {
  const asli = {};
  const baris = [];
  for (const nama of ["log", "info", "warn", "error", "debug"]) {
    asli[nama] = console[nama];
    console[nama] = (...argumen) => baris.push(argumen.map(String).join(" "));
  }
  return {
    baris,
    pulihkan() {
      for (const nama of Object.keys(asli)) console[nama] = asli[nama];
    },
  };
}

test("log tidak memuat URL, token, secret, atau error mentah di semua alur", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const tangkap = tangkapKonsol();

  try {
    // Pakai pencatat bawaan (console), bukan pencatat tes.
    const magma = env.buatMagma({ log: undefined, timeoutMs: 100 });
    const cache = env.buatCache(magma, { log: undefined });

    await cache.perbarui(); // sukses
    env.tiruan.perilakuData = () => ({ status: 403, body: {} });
    env.jam.t += 61 * MENIT;
    await cache.perbarui(); // 403 lalu login ulang lalu 403 lagi
    await cache.perbarui(); // login ditunda karena jeda
    env.tiruan.perilakuLogin = () => ({ status: 429, headers: { "retry-after": "5" }, body: {} });
    env.jam.t += 61 * MENIT;
    await cache.perbarui(); // login 429
    env.tiruan.perilakuLogin = () => ({ status: 200, body: "<html>bukan json" });
    env.jam.t += 61 * MENIT;
    await cache.perbarui(); // login tidak valid
    env.tiruan.perilakuLogin = () => ({ status: 200, tunda: 500, body: {} });
    env.jam.t += 61 * MENIT;
    await cache.perbarui(); // login timeout
    env.tiruan.perilakuLogin = () => ({ status: 200, body: { token: "token-palsu-z", expired_at: "2026-12-30" } });
    env.tiruan.perilakuData = () => ({ status: 429, headers: { "retry-after": "5" }, body: {} });
    env.jam.t += 61 * MENIT;
    await cache.perbarui(); // data 429
    env.tiruan.perilakuData = () => ({ status: 200, body: "<html>bukan json" });
    env.jam.t += 61 * MENIT;
    await cache.perbarui(); // data tidak valid
    env.tiruan.perilakuData = () => ({ status: 200, tunda: 500, body: DATA_CONTOH });
    env.jam.t += 61 * MENIT;
    await cache.perbarui(); // data timeout
    env.tiruan.perilakuData = () => ({ status: 500, body: {} });
    env.jam.t += 61 * MENIT;
    await cache.perbarui(); // data 500

    // Server tidak terjangkau sama sekali (port tertutup)
    const mati = env.buatMagma({ log: undefined, baseUrl: "http://127.0.0.1:1" });
    env.jam.t += 61 * MENIT;
    await mati.ambilStatus();
  } finally {
    tangkap.pulihkan();
  }

  assert.ok(tangkap.baris.length >= 10, "log harus terisi, kalau kosong tesnya tidak berarti");
  for (const baris of tangkap.baris) {
    for (const kata of TERLARANG) {
      assert.ok(!baris.includes(kata), `log memuat "${kata}": ${baris}`);
    }
  }
});
