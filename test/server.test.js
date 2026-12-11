// Tes server.js yang sungguhan, dijalankan sebagai proses terpisah.
// Proses anak dijalankan dari folder sementara yang tidak punya .env, dan semua
// pengaturannya diisi lewat environment (kredensial palsu, server MAGMA tiruan).
// Jadi file .env asli di folder proyek tidak pernah terbaca.

const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const net = require("node:net");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { buatLingkungan, DATA_CONTOH, tunggu, tungguSampai } = require("./pembantu/lingkungan");

const SERVER_JS = path.join(__dirname, "..", "server.js");

function portBebas() {
  return new Promise((selesai, gagal) => {
    const s = net.createServer();
    s.once("error", gagal);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => selesai(port));
    });
  });
}

async function jalankanServer(env, t, tambahan = {}) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "loka-cwd-"));
  assert.equal(fs.existsSync(path.join(cwd, ".env")), false);
  const port = await portBebas();
  const anak = spawn(process.execPath, [SERVER_JS], {
    cwd,
    env: {
      ...process.env,
      PORT: String(port),
      MAGMA_BASE_URL: env.baseUrl,
      MAGMA_APP_ID: "app-id-palsu",
      MAGMA_SECRET_KEY: "rahasia-palsu",
      DATA_DIR: env.dir,
      ...tambahan,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let keluaran = "";
  anak.stdout.on("data", (d) => (keluaran += d));
  anak.stderr.on("data", (d) => (keluaran += d));
  const berhenti = new Promise((selesai) => anak.once("exit", selesai));
  t.after(async () => {
    anak.kill();
    await berhenti;
    fs.rmSync(cwd, { recursive: true, force: true });
  });
  const alamat = "http://127.0.0.1:" + port;
  const hidup = await tungguSampai(() => keluaran.includes("LOKA jalan di"), 5000);
  assert.equal(hidup, true, "server harus hidup. Keluaran: " + keluaran);
  return { alamat, keluaran: () => keluaran };
}

test("server.js: mengambil data dari MAGMA tiruan dan melayani /api/status-gunung", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const server = await jalankanServer(env, t);

  const adaCache = await tungguSampai(() => env.baca("cache-status.json") !== null, 5000);
  assert.equal(adaCache, true);

  const res = await fetch(server.alamat + "/api/status-gunung");
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.sumber, "MAGMA Indonesia, PVMBG");
  assert.deepEqual(body.data, DATA_CONTOH);
  assert.equal(env.tiruan.hitLogin, 1);
  assert.equal(env.tiruan.hitData, 1);

  assert.deepEqual(await (await fetch(server.alamat + "/api/health")).json(), { ok: true });

  const keluaran = server.keluaran();
  for (const kata of ["token-palsu", "rahasia-palsu", "app-id-palsu", "127.0.0.1:" + env.baseUrl.split(":")[2], "/api/login"]) {
    assert.ok(!keluaran.includes(kata), `keluaran server memuat "${kata}"`);
  }
});

test("server.js: kredensial kosong, server hidup tapi tidak memanggil MAGMA", async (t) => {
  const env = await buatLingkungan();
  t.after(env.tutup);
  const server = await jalankanServer(env, t, { MAGMA_APP_ID: "", MAGMA_SECRET_KEY: "" });

  await tunggu(300);

  const res = await fetch(server.alamat + "/api/status-gunung");
  assert.equal(res.status, 503);
  assert.equal(env.tiruan.hitLogin, 0);
  assert.equal(env.tiruan.hitData, 0);
  assert.match(server.keluaran(), /kredensial belum diisi/);
});
