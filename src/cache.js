// LOKA - cache status gunung.
// Server yang mengambil data dari MAGMA tiap 5 menit, disimpan di data/.
// Permintaan user hanya membaca cache dan tidak memicu panggilan ke MAGMA.

const { baca, tulis } = require("./simpan");

const SUMBER = "MAGMA Indonesia, PVMBG";
const INTERVAL_BAWAAN = 5 * 60 * 1000; // 5 menit
const INTERVAL_MINIMAL = 3000; // aturan: polling tidak kurang dari 3 detik

function logBawaan(pesan) {
  console.log("[LOKA] " + pesan);
}

function buatCache({ dataDir, magma, now = Date.now, intervalMs = INTERVAL_BAWAAN, log = logBawaan }) {
  const interval = Math.max(intervalMs, INTERVAL_MINIMAL);
  let cache = muat();
  let sedangBerjalan = null;
  let timer = null;

  // Muat cache dari file. File yang rusak atau tidak lengkap diabaikan.
  function muat() {
    const c = baca(dataDir, "cache-status.json");
    const waktuValid = c && typeof c.diambil_pada === "string" && !Number.isNaN(Date.parse(c.diambil_pada));
    if (waktuValid && c.data !== undefined && c.data !== null) {
      return { sumber: SUMBER, diambil_pada: c.diambil_pada, data: c.data };
    }
    return null;
  }

  function ambil() {
    return cache;
  }

  // Ambil data baru. Cache lama tidak ditimpa kalau pengambilan gagal.
  function perbarui() {
    if (sedangBerjalan) return sedangBerjalan;
    sedangBerjalan = (async () => {
      try {
        const hasil = await magma.ambilStatus();
        if (!hasil.ok) {
          log("cache: tidak diperbarui");
          return false;
        }
        const baru = { sumber: SUMBER, diambil_pada: new Date(now()).toISOString(), data: hasil.body };
        tulis(dataDir, "cache-status.json", baru);
        cache = baru;
        log("cache: diperbarui");
        return true;
      } catch {
        log("cache: kesalahan saat memperbarui");
        return false;
      } finally {
        sedangBerjalan = null;
      }
    })();
    return sedangBerjalan;
  }

  // Mulai penjadwal. Kalau cache masih segar, tunggu sisa waktunya dulu,
  // supaya restart berulang tidak membebani MAGMA.
  function mulai() {
    if (timer) return;
    const umur = cache ? Math.max(0, now() - Date.parse(cache.diambil_pada)) : Infinity;
    const tunda = umur >= interval ? 0 : interval - umur;
    timer = setTimeout(() => {
      perbarui();
      timer = setInterval(perbarui, interval);
    }, tunda);
  }

  function berhenti() {
    clearTimeout(timer);
    clearInterval(timer);
    timer = null;
  }

  return { ambil, perbarui, mulai, berhenti, intervalEfektif: interval };
}

module.exports = { buatCache, SUMBER };
