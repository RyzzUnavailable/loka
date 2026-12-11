// LOKA - kerangka server.
// Belum ada panggilan ke API MAGMA di versi ini.

require("dotenv").config();

const path = require("path");
const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

// Sajikan isi folder public/ (index.html, style.css, app.js)
app.use(express.static(path.join(__dirname, "public")));

// Cek apakah server hidup
app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`LOKA jalan di http://localhost:${PORT}`);
});
