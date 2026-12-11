// LOKA - jalankan aplikasi dengan DATA CONTOH untuk dilihat di browser.
//
//   npm run contoh                 data contoh lengkap (semua level, data rusak, nama berisi HTML)
//   npm run contoh -- kosong       server tidak pernah berhasil mengambil data (uji tampilan "belum tersedia")
//   npm run contoh -- --port=3200  ganti port (bawaan 3100)
//
// Yang terjadi: server MAGMA TIRUAN dinyalakan di komputer ini, lalu server.js
// dijalankan dari folder sementara tanpa .env, dengan kredensial palsu dan folder
// data terpisah. Jadi .env asli tidak terbaca, MAGMA asli tidak dipanggil, dan
// folder data/ asli tidak tersentuh. Semua data karangan dan berlabel "sample".

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { buatServerTiruan } = require("../test/pembantu/magma-tiruan");
const { DAFTAR_DEMO } = require("../test/pembantu/data-contoh");

const argumen = process.argv.slice(2);
const modeKosong = argumen.includes("kosong");
const port = Number((argumen.find((a) => a.startsWith("--port=")) || "--port=3100").split("=")[1]) || 3100;
const batasDetik = Number((argumen.find((a) => a.startsWith("--detik=")) || "--detik=0").split("=")[1]) || 0;

async function utama() {
  const { tiruan, jalankan, tutup } = buatServerTiruan();
  tiruan.perilakuDaftar = modeKosong
    ? () => ({ status: 200, body: [] }) // array kosong dianggap gagal, cache tidak pernah terisi
    : () => ({ status: 200, body: DAFTAR_DEMO });
  const baseUrl = await jalankan();

  const folderKerja = fs.mkdtempSync(path.join(os.tmpdir(), "loka-contoh-cwd-"));
  const folderData = fs.mkdtempSync(path.join(os.tmpdir(), "loka-contoh-data-"));
  if (fs.existsSync(path.join(folderKerja, ".env"))) throw new Error("folder kerja sementara tidak boleh punya .env");

  const anak = spawn(process.execPath, [path.join(__dirname, "..", "server.js")], {
    cwd: folderKerja, // tanpa .env, jadi dotenv tidak menemukan apa-apa
    env: {
      ...process.env,
      PORT: String(port),
      MAGMA_BASE_URL: baseUrl,
      MAGMA_APP_ID: "app-id-palsu",
      MAGMA_SECRET_KEY: "rahasia-palsu",
      DATA_DIR: folderData,
    },
    stdio: "inherit",
  });

  console.log("");
  console.log("=== MODE CONTOH: data karangan berlabel sample, BUKAN data MAGMA ===");
  console.log(modeKosong ? "Mode kosong: data tidak akan pernah tersedia." : "Data contoh: " + DAFTAR_DEMO.length + " item, termasuk data rusak untuk uji.");
  console.log("Buka http://localhost:" + port + "  (data muncul sekitar 5 detik setelah server hidup)");
  console.log("Tekan Ctrl+C untuk berhenti.");
  console.log("");

  let selesai = false;
  async function bersihkan() {
    if (selesai) return;
    selesai = true;
    anak.kill();
    await new Promise((lanjut) => (anak.exitCode !== null ? lanjut() : anak.once("exit", lanjut)));
    await tutup();
    fs.rmSync(folderKerja, { recursive: true, force: true });
    fs.rmSync(folderData, { recursive: true, force: true });
    process.exit(0);
  }
  process.on("SIGINT", bersihkan);
  process.on("SIGTERM", bersihkan);
  anak.once("exit", bersihkan);
  if (batasDetik) setTimeout(bersihkan, batasDetik * 1000);
}

utama().catch((err) => {
  console.error("Gagal menjalankan mode contoh:", err.message);
  process.exit(1);
});
