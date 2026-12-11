// LOKA - titik masuk server.
// Memuat .env, merakit modul, lalu membuka port.

require("dotenv").config();

const path = require("path");
const { buatMagma } = require("./src/magma");
const { buatCache } = require("./src/cache");
const { buatApp } = require("./src/app");

const PORT = process.env.PORT || 3000;
const BASE_URL = process.env.MAGMA_BASE_URL || "https://vsi.esdm.go.id/data";
const DATA_DIR = path.resolve(process.env.DATA_DIR || "data");
const APP_ID = process.env.MAGMA_APP_ID || "";
const SECRET_KEY = process.env.MAGMA_SECRET_KEY || "";

const magma = buatMagma({
  baseUrl: BASE_URL,
  appId: APP_ID,
  secretKey: SECRET_KEY,
  dataDir: DATA_DIR,
});
const cache = buatCache({ dataDir: DATA_DIR, magma });
const app = buatApp({ cache });

if (APP_ID && SECRET_KEY) {
  cache.mulai();
} else {
  console.log("[LOKA] kredensial belum diisi, pengambilan data MAGMA tidak dijalankan");
}

app.listen(PORT, () => {
  console.log(`LOKA jalan di http://localhost:${PORT}`);
});
