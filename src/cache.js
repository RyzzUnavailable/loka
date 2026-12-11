// LOKA - cache data dari MAGMA, satu instance per jenis data
// (misalnya status gunung dan daftar gunung). Disimpan di data/.
// Permintaan user hanya membaca cache dan tidak memicu panggilan ke MAGMA.

const { baca, tulis } = require("./simpan");

const SUMBER = "MAGMA Indonesia, PVMBG";

function logBawaan(pesan) {
  console.log("[LOKA] " + pesan);
}

// ambilData: fungsi async yang mengembalikan { ok: true, body } atau { ok: false }.
function buatCache({ dataDir, namaFile, ambilData, label = "cache", now = Date.now, log = logBawaan }) {
  let cache = muat();
  let sedangBerjalan = null;

  // Muat cache dari file. File yang rusak atau tidak lengkap diabaikan.
  function muat() {
    const c = baca(dataDir, namaFile);
    const waktuValid = c && typeof c.diambil_pada === "string" && !Number.isNaN(Date.parse(c.diambil_pada));
    if (waktuValid && c.data !== undefined && c.data !== null) {
      return { sumber: SUMBER, diambil_pada: c.diambil_pada, data: c.data };
    }
    return null;
  }

  function ambil() {
    return cache;
  }

  // Umur cache dalam milidetik. Infinity kalau belum ada cache.
  function umurMs() {
    if (!cache) return Infinity;
    return Math.max(0, now() - Date.parse(cache.diambil_pada));
  }

  // Ambil data baru. Cache lama tidak ditimpa kalau pengambilan gagal.
  function perbarui() {
    if (sedangBerjalan) return sedangBerjalan;
    sedangBerjalan = (async () => {
      try {
        const hasil = await ambilData();
        if (!hasil.ok) {
          log(label + ": tidak diperbarui");
          return false;
        }
        const baru = { sumber: SUMBER, diambil_pada: new Date(now()).toISOString(), data: hasil.body };
        tulis(dataDir, namaFile, baru);
        cache = baru;
        log(label + ": diperbarui");
        return true;
      } catch {
        log(label + ": kesalahan saat memperbarui");
        return false;
      } finally {
        sedangBerjalan = null;
      }
    })();
    return sedangBerjalan;
  }

  return { ambil, perbarui, umurMs };
}

module.exports = { buatCache, SUMBER };
