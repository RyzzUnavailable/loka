const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { buatLingkungan, KREDENSIAL } = require("./pembantu/lingkungan");

const MENIT = 60 * 1000;

test("login sukses: kredensial lewat query, token tersimpan", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);

  const hasil = await env.buatMagma().login();

  assert.equal(hasil.ok, true);
  assert.deepEqual(env.tiruan.permintaanLogin, [
    { app_id: KREDENSIAL.appId, secret_key: KREDENSIAL.secretKey },
  ]);
  assert.equal(env.baca("token.json").token, "token-palsu-1");
  assert.equal(env.baca("login-state.json").hasil, "sukses");
});

test("token dipakai ulang setelah restart, tanpa login lagi", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);

  await env.buatMagma().ambilStatus();
  const setelahRestart = await env.buatMagma().ambilStatus();

  assert.equal(setelahRestart.ok, true);
  assert.equal(env.tiruan.hitLogin, 1);
  assert.equal(env.tiruan.hitData, 2);
  assert.deepEqual(env.tiruan.authData, ["Bearer token-palsu-1", "Bearer token-palsu-1"]);
});

test("token berlaku sampai 00:00 UTC sehari setelah expired_at", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  // expired_at bawaan tiruan: 2026-12-20, jadi berlaku sampai 2026-12-21 00:00 UTC
  await env.buatMagma().ambilStatus();
  assert.equal(env.tiruan.hitLogin, 1);

  env.jam.t = Date.UTC(2026, 11, 20, 23, 59, 59, 999);
  await env.buatMagma().ambilStatus();
  assert.equal(env.tiruan.hitLogin, 1, "sebelum 00:00 UTC token masih dipakai");

  env.jam.t = Date.UTC(2026, 11, 21, 0, 0, 0, 0);
  const hasil = await env.buatMagma().ambilStatus();
  assert.equal(hasil.ok, true);
  assert.equal(env.tiruan.hitLogin, 2, "tepat 00:00 UTC token dianggap habis");
});

test("expired_at yang tidak bisa dibaca: token dipakai sampai ditolak", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  env.tiruan.perilakuLogin = () => ({
    status: 200,
    body: { token: "token-palsu-x", type: "Bearer", expired_at: "format-aneh" },
  });

  await env.buatMagma().ambilStatus();
  env.jam.t += 400 * 24 * 60 * MENIT;
  await env.buatMagma().ambilStatus();

  assert.equal(env.baca("token.json").berlaku_sampai, null);
  assert.equal(env.tiruan.hitLogin, 1);
});

test("waktu percobaan dicatat SEBELUM login dipanggil", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  let saatDipanggil = null;
  env.tiruan.saatLogin = () => {
    saatDipanggil = env.baca("login-state.json");
  };

  await env.buatMagma().login();

  assert.deepEqual(saatDipanggil, { percobaan_terakhir: env.jam.t, hasil: "berjalan" });
  assert.equal(env.baca("login-state.json").hasil, "sukses");
});

test("setelah sukses: jeda 60 menit, juga setelah restart", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  await env.buatMagma().login();
  assert.equal(env.tiruan.hitLogin, 1);

  env.jam.t += 60 * MENIT - 1;
  const ditunda = await env.buatMagma().login(); // instance baru = restart
  assert.equal(ditunda.ok, false);
  assert.equal(ditunda.alasan, "jeda");
  assert.equal(env.tiruan.hitLogin, 1);

  env.jam.t += 1;
  const boleh = await env.buatMagma().login();
  assert.equal(boleh.ok, true);
  assert.equal(env.tiruan.hitLogin, 2);
});

test("setelah gagal: jeda 10 menit, juga setelah restart", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  env.tiruan.perilakuLogin = () => ({ status: 403, body: {} });
  const gagal = await env.buatMagma().login();
  assert.equal(gagal.ok, false);
  assert.equal(env.baca("login-state.json").hasil, "gagal");

  env.tiruan.perilakuLogin = () => ({ status: 200, body: { token: "token-palsu-b", expired_at: "2026-12-20" } });
  env.jam.t += 10 * MENIT - 1;
  const ditunda = await env.buatMagma().login();
  assert.equal(ditunda.alasan, "jeda");
  assert.equal(env.tiruan.hitLogin, 1);

  env.jam.t += 1;
  const boleh = await env.buatMagma().login();
  assert.equal(boleh.ok, true);
  assert.equal(env.tiruan.hitLogin, 2);
});

test("percobaan yang terpotong (server mati) dihitung gagal", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  fs.writeFileSync(
    path.join(env.dir, "login-state.json"),
    JSON.stringify({ percobaan_terakhir: env.jam.t, hasil: "berjalan" })
  );

  const ditunda = await env.buatMagma().login();
  assert.equal(ditunda.alasan, "jeda");
  assert.equal(env.tiruan.hitLogin, 0);

  env.jam.t += 10 * MENIT;
  const boleh = await env.buatMagma().login();
  assert.equal(boleh.ok, true);
});

test("login balasan 200 yang tidak valid dihitung gagal dan tidak menyimpan token", async (t) => {
  const kasus = [
    ["bukan JSON", "<html>bukan json"],
    ["badan kosong", ""],
    ["JSON tanpa token", { type: "Bearer", expired_at: "2026-12-20" }],
    ["token kosong", { token: "", expired_at: "2026-12-20" }],
    ["token bukan teks", { token: 12345, expired_at: "2026-12-20" }],
    ["null", "null"],
  ];
  for (const [nama, body] of kasus) {
    await t.test(nama, async (sub) => {
      const env = await buatLingkungan();
      sub.after(env.tutup);
      env.tiruan.perilakuLogin = () => ({ status: 200, body });

      const hasil = await env.buatMagma().login();

      assert.equal(hasil.ok, false);
      assert.equal(env.baca("token.json"), null);
      assert.equal(env.baca("login-state.json").hasil, "gagal");
    });
  }
});

test("login 429: ikut Retry-After kalau lebih lama dari 10 menit", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  env.tiruan.perilakuLogin = () => ({ status: 429, headers: { "retry-after": "1800" }, body: {} });
  await env.buatMagma().login();

  env.tiruan.perilakuLogin = () => ({ status: 200, body: { token: "token-palsu-b", expired_at: "2026-12-20" } });
  env.jam.t += 30 * MENIT - 1;
  assert.equal((await env.buatMagma().login()).alasan, "jeda");
  env.jam.t += 1;
  assert.equal((await env.buatMagma().login()).ok, true);
});

test("login timeout dihitung gagal", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  env.tiruan.perilakuLogin = () => ({ status: 200, tunda: 500, body: { token: "token-palsu-lambat" } });

  const hasil = await env.buatMagma({ timeoutMs: 50 }).login();

  assert.equal(hasil.ok, false);
  assert.equal(env.baca("token.json"), null);
  assert.equal(env.baca("login-state.json").hasil, "gagal");
});

test("dua login serentak hanya memanggil MAGMA satu kali", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  env.tiruan.perilakuLogin = () => ({ status: 200, tunda: 100, body: { token: "token-palsu-1", expired_at: "2026-12-20" } });
  const magma = env.buatMagma();

  const [a, b] = await Promise.all([magma.login(), magma.login()]);

  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  assert.equal(env.tiruan.hitLogin, 1);
});

test("tanpa kredensial: tidak ada panggilan sama sekali", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);

  const hasil = await env.buatMagma({ appId: "", secretKey: "" }).ambilStatus();

  assert.equal(hasil.ok, false);
  assert.equal(env.tiruan.hitLogin, 0);
  assert.equal(env.tiruan.hitData, 0);
});
