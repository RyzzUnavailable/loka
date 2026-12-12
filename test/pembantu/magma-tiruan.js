// Server MAGMA tiruan lokal, hanya dipakai tes otomatis.
// Semua data karangan. Tidak ada kredensial atau respons asli di sini.

const http = require("node:http");
const { DAFTAR_CONTOH, LAPORAN_CONTOH } = require("./data-contoh");

// Bentuk balasan status gunung (nilai karangan, semuanya berlabel sample).
const DATA_CONTOH = {
  url: "https://contoh.invalid/sample",
  latest: [
    { level: 1, status: "Normal (sample)", jumlah: 2, daftar_gunungapi: ["Gunung Contoh A (sample)", "Gunung Contoh B (sample)"] },
    { level: 2, status: "Waspada (sample)", jumlah: 1, daftar_gunungapi: ["Gunung Contoh C (sample)"] },
  ],
};

function tunggu(ms) {
  return new Promise((selesai) => setTimeout(selesai, ms));
}

// Buat server tiruan. Perilakunya bisa diganti tes lewat properti "tiruan".
function buatServerTiruan() {
  const tiruan = {
    hitLogin: 0,
    hitData: 0, // status gunung
    hitDaftar: 0, // daftar gunung
    hitLaporan: 0, // laporan aktivitas terakhir
    authLaporan: [],
    permintaanLogin: [],
    authData: [],
    authDaftar: [],
    urutan: [], // urutan panggilan: "login", "status", "daftar", "laporan"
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
    perilakuDaftar: () => ({ status: 200, body: DAFTAR_CONTOH }),
    perilakuLaporan: () => ({ status: 200, body: LAPORAN_CONTOH }),
  };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://tiruan.lokal");
    let balasan;
    if (req.method === "POST" && url.pathname === "/api/login/stakeholder") {
      tiruan.hitLogin++;
      tiruan.urutan.push("login");
      tiruan.permintaanLogin.push({
        app_id: url.searchParams.get("app_id"),
        secret_key: url.searchParams.get("secret_key"),
      });
      if (tiruan.saatLogin) tiruan.saatLogin();
      balasan = tiruan.perilakuLogin();
    } else if (req.method === "GET" && url.pathname === "/api/v2/volcano/list/status") {
      tiruan.hitData++;
      tiruan.urutan.push("status");
      tiruan.authData.push(req.headers.authorization || null);
      balasan = tiruan.perilakuData();
    } else if (req.method === "GET" && url.pathname === "/api/v2/volcano/list") {
      tiruan.hitDaftar++;
      tiruan.urutan.push("daftar");
      tiruan.authDaftar.push(req.headers.authorization || null);
      balasan = tiruan.perilakuDaftar();
    } else if (req.method === "GET" && url.pathname === "/api/v2/volcano/var") {
      tiruan.hitLaporan++;
      tiruan.urutan.push("laporan");
      tiruan.authLaporan.push(req.headers.authorization || null);
      balasan = tiruan.perilakuLaporan();
    } else {
      balasan = { status: 404, body: {} };
    }
    if (balasan.tunda) await tunggu(balasan.tunda);
    res.writeHead(balasan.status, { "content-type": "application/json", ...(balasan.headers || {}) });
    res.end(typeof balasan.body === "string" ? balasan.body : JSON.stringify(balasan.body));
  });

  async function jalankan(port = 0) {
    await new Promise((selesai) => server.listen(port, "127.0.0.1", selesai));
    return "http://127.0.0.1:" + server.address().port;
  }

  async function tutup() {
    server.closeAllConnections();
    await new Promise((selesai) => server.close(selesai));
  }

  return { tiruan, jalankan, tutup };
}

module.exports = { buatServerTiruan, DATA_CONTOH };
