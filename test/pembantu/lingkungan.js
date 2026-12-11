// Pembantu tes: server MAGMA tiruan lokal, folder data sementara, jam palsu.
// Semua data di sini karangan dan berlabel sample. Tidak ada kredensial asli.

const http = require("node:http");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { buatMagma } = require("../../src/magma");
const { buatCache } = require("../../src/cache");

const KREDENSIAL = { appId: "app-id-palsu", secretKey: "rahasia-palsu" };
// Bentuk balasan status gunung (nilai karangan, semuanya berlabel sample).
const DATA_CONTOH = {
  url: "https://contoh.invalid/sample",
  latest: [
    { level: 1, status: "Normal (sample)", jumlah: 2, daftar_gunungapi: ["Gunung Contoh A (sample)", "Gunung Contoh B (sample)"] },
    { level: 2, status: "Waspada (sample)", jumlah: 1, daftar_gunungapi: ["Gunung Contoh C (sample)"] },
  ],
};

// 11 Desember 2026, 03:00 UTC
const WAKTU_AWAL = Date.UTC(2026, 11, 11, 3, 0, 0);

function tunggu(ms) {
  return new Promise((selesai) => setTimeout(selesai, ms));
}

async function tungguSampai(kondisi, batasMs = 3000) {
  const mulai = Date.now();
  while (Date.now() - mulai < batasMs) {
    if (kondisi()) return true;
    await tunggu(20);
  }
  return kondisi();
}

async function buatLingkungan() {
  const tiruan = {
    hitLogin: 0,
    hitData: 0,
    permintaanLogin: [],
    authData: [],
    saatLogin: null,
    // Token berurutan: token-palsu-1, token-palsu-2, ...
    perilakuLogin: () => ({
      status: 200,
      body: {
        token: "token-palsu-" + tiruan.hitLogin,
        type: "Bearer",
        days_remaining: 9,
        expired_at: "2026-12-20 23:59:59",
      },
    }),
    perilakuData: () => ({ status: 200, body: DATA_CONTOH }),
  };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://tiruan.lokal");
    let balasan;
    if (req.method === "POST" && url.pathname === "/api/login/stakeholder") {
      tiruan.hitLogin++;
      tiruan.permintaanLogin.push({
        app_id: url.searchParams.get("app_id"),
        secret_key: url.searchParams.get("secret_key"),
      });
      if (tiruan.saatLogin) tiruan.saatLogin();
      balasan = tiruan.perilakuLogin();
    } else if (req.method === "GET" && url.pathname === "/api/v2/volcano/list/status") {
      tiruan.hitData++;
      tiruan.authData.push(req.headers.authorization || null);
      balasan = tiruan.perilakuData();
    } else {
      balasan = { status: 404, body: {} };
    }
    if (balasan.tunda) await tunggu(balasan.tunda);
    res.writeHead(balasan.status, { "content-type": "application/json", ...(balasan.headers || {}) });
    res.end(typeof balasan.body === "string" ? balasan.body : JSON.stringify(balasan.body));
  });
  await new Promise((selesai) => server.listen(0, "127.0.0.1", selesai));

  const baseUrl = "http://127.0.0.1:" + server.address().port;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "loka-tes-"));
  const jam = { t: WAKTU_AWAL };
  const catatan = [];

  function buatMagmaTes(opsi = {}) {
    return buatMagma({
      baseUrl,
      ...KREDENSIAL,
      dataDir: dir,
      now: () => jam.t,
      timeoutMs: 2000,
      log: (pesan) => catatan.push(pesan),
      ...opsi,
    });
  }

  function buatCacheTes(magma, opsi = {}) {
    return buatCache({
      dataDir: dir,
      magma,
      now: () => jam.t,
      log: (pesan) => catatan.push(pesan),
      ...opsi,
    });
  }

  function baca(nama) {
    try {
      return JSON.parse(fs.readFileSync(path.join(dir, nama), "utf8"));
    } catch {
      return null;
    }
  }

  async function tutup() {
    server.closeAllConnections();
    await new Promise((selesai) => server.close(selesai));
    fs.rmSync(dir, { recursive: true, force: true });
  }

  return { tiruan, baseUrl, dir, jam, catatan, buatMagma: buatMagmaTes, buatCache: buatCacheTes, baca, tutup };
}

module.exports = { buatLingkungan, KREDENSIAL, DATA_CONTOH, WAKTU_AWAL, tunggu, tungguSampai };
