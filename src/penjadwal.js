// LOKA - penjadwal pembaruan cache.
// Satu putaran tiap 5 menit. Semua cache diperbarui BERURUTAN dengan jeda
// minimal 3 detik di antaranya (aturan: polling tidak kurang dari 3 detik).

const INTERVAL_BAWAAN = 5 * 60 * 1000; // 5 menit
const BATAS_MINIMAL = 3000; // 3 detik

function tungguBawaan(ms) {
  return new Promise((selesai) => setTimeout(selesai, ms));
}

function buatPenjadwal({
  daftarCache,
  now = Date.now,
  intervalMs = INTERVAL_BAWAAN,
  jedaAntarMs = BATAS_MINIMAL,
  tunggu = tungguBawaan,
}) {
  const interval = Math.max(intervalMs, BATAS_MINIMAL);
  const jeda = Math.max(jedaAntarMs, BATAS_MINIMAL);
  let sedangBerjalan = null;
  let timer = null;

  // Satu putaran: perbarui tiap cache berurutan. Tidak tumpang tindih.
  function putaran() {
    if (sedangBerjalan) return sedangBerjalan;
    sedangBerjalan = (async () => {
      try {
        for (let i = 0; i < daftarCache.length; i++) {
          if (i > 0) await tunggu(jeda);
          await daftarCache[i].perbarui();
        }
      } finally {
        sedangBerjalan = null;
      }
    })();
    return sedangBerjalan;
  }

  // Mulai penjadwal. Kalau semua cache masih segar, tunggu sisa waktunya dulu,
  // supaya restart berulang tidak membebani MAGMA.
  function mulai() {
    if (timer) return;
    const umurTertua = Math.max(...daftarCache.map((c) => c.umurMs()));
    const tunda = umurTertua >= interval ? 0 : interval - umurTertua;
    timer = setTimeout(() => {
      putaran();
      timer = setInterval(putaran, interval);
    }, tunda);
  }

  function berhenti() {
    clearTimeout(timer);
    clearInterval(timer);
    timer = null;
  }

  return { putaran, mulai, berhenti, intervalEfektif: interval, jedaAntarEfektif: jeda };
}

module.exports = { buatPenjadwal };
