// LOKA - penentu mode server.
// "arsip": server tidak pernah login atau memanggil MAGMA, hanya menyajikan
// berkas cache di DATA_DIR. "live": perilaku biasa. Fungsi murni, mudah dites.

function bacaMode(argv = [], env = {}) {
  if (Array.isArray(argv) && argv.includes("--arsip")) return "arsip";
  if (env && env.LOKA_MODE === "arsip") return "arsip";
  return "live";
}

module.exports = { bacaMode };
