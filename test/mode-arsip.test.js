// Tes mode arsip: server tidak pernah login atau memanggil MAGMA.
// Data di sini data contoh (sample) dari pembantu tes, bukan data asli.

const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const net = require("node:net");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { bacaMode } = require("../src/mode");
const { DATA_CONTOH, DAFTAR_CONTOH, LAPORAN_CONTOH, tunggu, tungguSampai } = require("./pembantu/lingkungan");

const SERVER_JS = path.join(__dirname, "..", "server.js");
const SENTINEL_ID = "sentinel-app-id-arsip";
const SENTINEL_RAHASIA = "sentinel-rahasia-arsip";
const WAKTU = "2026-12-11T03:00:00.000Z";

test("bacaMode: argumen, environment, keduanya, tidak ada, nilai lain", () => {
  assert.equal(bacaMode(["--arsip"], {}), "arsip");
  assert.equal(bacaMode([], { LOKA_MODE: "arsip" }), "arsip");
  assert.equal(bacaMode(["--arsip"], { LOKA_MODE: "arsip" }), "arsip");
  assert.equal(bacaMode([], {}), "live");
  assert.equal(bacaMode(["--lain"], { LOKA_MODE: "live" }), "live");
  assert.equal(bacaMode([], { LOKA_MODE: "ARSIP" }), "live");
  assert.equal(bacaMode([], { LOKA_MODE: "apa-saja" }), "live");
  assert.equal(bacaMode(), "live");
});

test("package.json: ada script arsip", () => {
  const paket = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "package.json"), "utf8"));
  assert.equal(paket.scripts.arsip, "node server.js --arsip");
  assert.equal(paket.scripts.start, "node server.js");
});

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

// Listener yang hanya menghitung sambungan masuk.
async function buatPenghitung() {
  const hitung = { sambungan: 0 };
  const server = net.createServer((soket) => {
    hitung.sambungan++;
    soket.destroy();
  });
  await new Promise((selesai) => server.listen(0, "127.0.0.1", selesai));
  return {
    hitung,
    alamat: "http://127.0.0.1:" + server.address().port,
    tutup: () => new Promise((selesai) => server.close(selesai)),
  };
}

async function jalankanArsip(t, { dataDir, baseUrl, berkas }) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "loka-cwd-"));
  const port = await portBebas();
  const anak = spawn(process.execPath, [SERVER_JS, "--arsip"], {
    cwd,
    env: {
      ...process.env,
      PORT: String(port),
      MAGMA_BASE_URL: baseUrl,
      MAGMA_APP_ID: SENTINEL_ID,
      MAGMA_SECRET_KEY: SENTINEL_RAHASIA,
      DATA_DIR: dataDir,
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
  const hidup = await tungguSampai(() => keluaran.includes("LOKA jalan di"), 5000);
  assert.equal(hidup, true, "server harus hidup. Keluaran: " + keluaran);
  return { alamat: "http://127.0.0.1:" + port, keluaran: () => keluaran, cwd };
}

function siapkanFolder(t, isi) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "loka-arsip-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const [nama, data] of Object.entries(isi)) {
    fs.writeFileSync(
      path.join(dir, nama),
      JSON.stringify({ sumber: "MAGMA Indonesia, PVMBG", diambil_pada: WAKTU, data })
    );
  }
  return dir;
}

test("mode arsip: sambungan ke MAGMA tiruan nol, data tetap disajikan, tidak menulis berkas", async (t) => {
  const penghitung = await buatPenghitung();
  t.after(penghitung.tutup);
  const dir = siapkanFolder(t, {
    "cache-gunung.json": DAFTAR_CONTOH,
    "cache-status.json": DATA_CONTOH,
    "cache-laporan.json": LAPORAN_CONTOH,
  });
  const sebelum = fs.readdirSync(dir).sort();
  const server = await jalankanArsip(t, { dataDir: dir, baseUrl: penghitung.alamat });

  await tunggu(4000);

  assert.equal(penghitung.hitung.sambungan, 0);

  for (const [jalur, data] of [
    ["/api/gunung", DAFTAR_CONTOH],
    ["/api/status-gunung", DATA_CONTOH],
    ["/api/laporan-gunung", LAPORAN_CONTOH],
  ]) {
    const res = await fetch(server.alamat + jalur);
    assert.equal(res.status, 200, jalur);
    const body = await res.json();
    assert.equal(body.sumber, "MAGMA Indonesia, PVMBG");
    assert.equal(body.diambil_pada, WAKTU);
    assert.deepEqual(body.data, data);
  }

  const log = server.keluaran();
  assert.match(log, /\[LOKA\] mode arsip: tidak memanggil MAGMA/);
  for (const kata of [SENTINEL_ID, SENTINEL_RAHASIA, "127.0.0.1:" + penghitung.alamat.split(":")[2]]) {
    assert.ok(!log.includes(kata), `log memuat "${kata}"`);
  }

  // Tidak ada token, status login, atau folder data baru.
  assert.deepEqual(fs.readdirSync(dir).sort(), sebelum);
  assert.equal(fs.existsSync(path.join(dir, "token.json")), false);
  assert.equal(fs.existsSync(path.join(dir, "login-state.json")), false);
  assert.equal(fs.existsSync(path.join(server.cwd, "data")), false);
  assert.equal(penghitung.hitung.sambungan, 0);
});

test("mode arsip: berkas cache hilang, balas 503 dan tidak crash", async (t) => {
  const penghitung = await buatPenghitung();
  t.after(penghitung.tutup);
  const dir = siapkanFolder(t, { "cache-gunung.json": DAFTAR_CONTOH });
  const server = await jalankanArsip(t, { dataDir: dir, baseUrl: penghitung.alamat });

  assert.equal((await fetch(server.alamat + "/api/gunung")).status, 200);
  assert.equal((await fetch(server.alamat + "/api/status-gunung")).status, 503);
  assert.equal((await fetch(server.alamat + "/api/laporan-gunung")).status, 503);
  assert.deepEqual(await (await fetch(server.alamat + "/api/health")).json(), { ok: true });

  const log = server.keluaran();
  assert.match(log, /cache-status\.json/);
  assert.match(log, /cache-laporan\.json/);
  assert.ok(!log.includes("cache-gunung.json"));
  assert.equal(penghitung.hitung.sambungan, 0);
  assert.equal(fs.readdirSync(dir).length, 1);
});
