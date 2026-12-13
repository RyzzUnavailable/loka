// Tes konfigurasi pre-live: mode arsip lewat variabel lingkungan dan fly.prelive.toml.
// Tanpa jaringan luar dan tanpa .env. Data di sini data contoh (sample).

const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const net = require("node:net");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { DATA_CONTOH, DAFTAR_CONTOH, LAPORAN_CONTOH, tungguSampai } = require("./pembantu/lingkungan");

const akar = path.join(__dirname, "..");
const SERVER_JS = path.join(akar, "server.js");
const toml = fs.readFileSync(path.join(akar, "fly.prelive.toml"), "utf8");
const tomlLive = fs.readFileSync(path.join(akar, "fly.toml"), "utf8");
const dockerignore = fs.readFileSync(path.join(akar, ".dockerignore"), "utf8");
const barisIgnore = dockerignore.split("\n").map((b) => b.trim());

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

async function buatPenghitung() {
  const hitung = { sambungan: 0 };
  const server = net.createServer((soket) => {
    hitung.sambungan++;
    soket.destroy();
  });
  await new Promise((selesai) => server.listen(0, "127.0.0.1", selesai));
  return { hitung, alamat: "http://127.0.0.1:" + server.address().port, tutup: () => new Promise((s) => server.close(s)) };
}

function siapkanFolder(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "loka-prelive-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const isi = {
    "cache-gunung.json": DAFTAR_CONTOH,
    "cache-status.json": DATA_CONTOH,
    "cache-laporan.json": LAPORAN_CONTOH,
  };
  for (const [nama, data] of Object.entries(isi)) {
    fs.writeFileSync(
      path.join(dir, nama),
      JSON.stringify({ sumber: "MAGMA Indonesia, PVMBG", diambil_pada: "2026-12-11T03:00:00.000Z", data })
    );
  }
  return dir;
}

// Menjalankan server tanpa argumen apa pun, hanya variabel lingkungan.
async function jalankan(t, { dir, baseUrl, lingkungan }) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "loka-cwd-"));
  const port = await portBebas();
  const anak = spawn(process.execPath, [SERVER_JS], {
    cwd,
    env: {
      ...process.env,
      LOKA_MODE: "",
      PORT: String(port),
      MAGMA_BASE_URL: baseUrl,
      MAGMA_APP_ID: "sentinel-app-id-prelive",
      MAGMA_SECRET_KEY: "sentinel-rahasia-prelive",
      DATA_DIR: dir,
      ...lingkungan,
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
  assert.equal(await tungguSampai(() => keluaran.includes("LOKA jalan di"), 5000), true, keluaran);
  return { alamat: "http://127.0.0.1:" + port, keluaran: () => keluaran };
}

test("LOKA_MODE=arsip: tidak memanggil MAGMA, data tetap disajikan, tidak membuat berkas", async (t) => {
  const penghitung = await buatPenghitung();
  t.after(penghitung.tutup);
  const dir = siapkanFolder(t);
  const sebelum = fs.readdirSync(dir).sort();
  const server = await jalankan(t, { dir, baseUrl: penghitung.alamat, lingkungan: { LOKA_MODE: "arsip" } });

  await new Promise((s) => setTimeout(s, 3000));
  assert.equal(penghitung.hitung.sambungan, 0);
  assert.match(server.keluaran(), /mode arsip: tidak memanggil MAGMA/);
  assert.ok(!server.keluaran().includes("sentinel-"));
  for (const jalur of ["/api/gunung", "/api/status-gunung", "/api/laporan-gunung"]) {
    const res = await fetch(server.alamat + jalur);
    assert.equal(res.status, 200, jalur);
    assert.equal((await res.json()).sumber, "MAGMA Indonesia, PVMBG");
  }
  assert.deepEqual(fs.readdirSync(dir).sort(), sebelum);
  assert.equal(fs.existsSync(path.join(dir, "token.json")), false);
  assert.equal(fs.existsSync(path.join(dir, "login-state.json")), false);
});

test("tanpa LOKA_MODE: perilaku live tetap, server mencoba menghubungi MAGMA", async (t) => {
  const penghitung = await buatPenghitung();
  t.after(penghitung.tutup);
  const dir = siapkanFolder(t);
  const server = await jalankan(t, { dir, baseUrl: penghitung.alamat, lingkungan: {} });
  assert.equal(await tungguSampai(() => penghitung.hitung.sambungan > 0, 5000), true);
  assert.ok(!server.keluaran().includes("mode arsip"));
});

test("fly.prelive.toml: app, region, mesin, volume, dan env pre-live", () => {
  assert.match(toml, /^app = "loka-velography-prelive"$/m);
  assert.match(toml, /^primary_region = "sin"$/m);
  assert.match(toml, /LOKA_MODE = "arsip"/);
  assert.match(toml, /TRUST_PROXY = "1"/);
  assert.match(toml, /source = "loka_prelive_data"/);
  assert.match(toml, /destination = "\/data"/);
  assert.match(toml, /force_https = true/);
  assert.match(toml, /auto_stop_machines = "stop"/);
  assert.match(toml, /min_machines_running = 0/);
  assert.equal((toml.match(/\[\[vm\]\]/g) || []).length, 1);
  assert.ok(!tomlLive.includes("LOKA_MODE"), "fly.toml live tidak boleh diubah ke arsip");
  assert.doesNotMatch(tomlLive, /loka_prelive_data|prelive/);
});

test("fly.prelive.toml: tanpa rahasia, tanpa nilai WMS, LF, tanpa em-dash", () => {
  assert.doesNotMatch(toml, /secret|token|APP_ID|SecretKey|SECRET_KEY|wms|layer|KRB_/i);
  assert.ok(!toml.includes("\r"));
  assert.ok(!toml.includes("\u2014"));
  assert.ok(fs.readFileSync(path.join(akar, ".gitattributes"), "utf8").includes("fly.prelive.toml text eol=lf"));
});

test(".dockerignore tetap membuang .env dan data/ (termasuk token dan status login)", () => {
  for (const wajib of [".env", ".env.*", "data/", "*.db"]) assert.ok(barisIgnore.includes(wajib), wajib);
  const dockerfile = fs.readFileSync(path.join(akar, "Dockerfile"), "utf8");
  assert.doesNotMatch(dockerfile, /LOKA_MODE/, "Dockerfile sama dengan live");
  assert.doesNotMatch(dockerfile, /COPY\s+\.\s|ADD\s+\.\s/);
});
