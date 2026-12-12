// Pembantu tes: server MAGMA tiruan lokal, folder data sementara, jam palsu.
// Semua data di sini karangan dan berlabel sample. Tidak ada kredensial asli.

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { buatMagma } = require("../../src/magma");
const { buatCache } = require("../../src/cache");
const { buatServerTiruan, DATA_CONTOH } = require("./magma-tiruan");
const { DAFTAR_CONTOH, LAPORAN_CONTOH } = require("./data-contoh");

const KREDENSIAL = { appId: "app-id-palsu", secretKey: "rahasia-palsu" };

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
  const serverTiruan = buatServerTiruan();
  const baseUrl = await serverTiruan.jalankan();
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

  // Cache status gunung (bawaan).
  function buatCacheTes(magma, opsi = {}) {
    return buatCache({
      dataDir: dir,
      namaFile: "cache-status.json",
      ambilData: magma.ambilStatus,
      label: "cache status",
      now: () => jam.t,
      log: (pesan) => catatan.push(pesan),
      ...opsi,
    });
  }

  // Cache daftar gunung.
  function buatCacheGunungTes(magma, opsi = {}) {
    return buatCache({
      dataDir: dir,
      namaFile: "cache-gunung.json",
      ambilData: magma.ambilDaftarGunung,
      label: "cache gunung",
      now: () => jam.t,
      log: (pesan) => catatan.push(pesan),
      ...opsi,
    });
  }

  // Cache laporan aktivitas terakhir.
  function buatCacheLaporanTes(magma, opsi = {}) {
    return buatCache({
      dataDir: dir,
      namaFile: "cache-laporan.json",
      ambilData: magma.ambilLaporan,
      label: "cache laporan",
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
    await serverTiruan.tutup();
    fs.rmSync(dir, { recursive: true, force: true });
  }

  return {
    tiruan: serverTiruan.tiruan,
    baseUrl,
    dir,
    jam,
    catatan,
    buatMagma: buatMagmaTes,
    buatCache: buatCacheTes,
    buatCacheGunung: buatCacheGunungTes,
    buatCacheLaporan: buatCacheLaporanTes,
    baca,
    tutup,
  };
}

module.exports = { buatLingkungan, KREDENSIAL, DATA_CONTOH, DAFTAR_CONTOH, LAPORAN_CONTOH, WAKTU_AWAL, tunggu, tungguSampai };
