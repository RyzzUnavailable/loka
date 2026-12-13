// Aturan sudut bersarang: radius dalam = radius luar - padding (DESIGN v1.1).
// Tes ini membaca public/style.css dan memastikan tidak ada elemen di dalam wadah besar
// yang radiusnya lebih besar dari yang diizinkan rumus.
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const css = fs.readFileSync(path.join(__dirname, "..", "public", "style.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = fs.readFileSync(path.join(__dirname, "..", "public", "tokens.css"), "utf8");

function tokenPx(nama) {
  const m = tokens.match(new RegExp("--" + nama + ":\\s*(\\d+)px"));
  assert.ok(m, "token tidak ada: " + nama);
  return Number(m[1]);
}

function nilaiPx(teks) {
  const t = teks.trim();
  if (t === "0") return 0;
  const m = t.match(/^var\(--(radius-[\w]+|jarak-\d+)\)$/);
  assert.ok(m, "nilai tidak dikenal: " + t);
  if (m[1] === "radius-wadah") {
    const w = tokens.match(/--radius-wadah:\s*([^;]+);/);
    assert.ok(w, "token tidak ada: radius-wadah");
    return nilaiPx(w[1].replace(/\/\*.*$/, ""));
  }
  return tokenPx(m[1]);
}

// Semua blok dengan selector persis ini (boleh ada di dalam @media). Mengembalikan isi blok.
function blok(selector) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp("(?:^|[}\\s,{])" + esc + "\\s*\\{([^}]*)\\}", "g");
  const hasil = [];
  let m;
  while ((m = re.exec(css))) hasil.push(m[1]);
  return hasil;
}

// Radius sudut pertama dari blok pertama yang mengaturnya (inherit = ikut induk).
function radius(selector, induk) {
  for (const b of blok(selector)) {
    const m = b.match(/border-radius:\s*([^;]+);/);
    if (!m) continue;
    const pertama = m[1].trim().split(/\s+/)[0];
    return pertama === "inherit" ? induk : nilaiPx(pertama);
  }
  assert.fail("radius tidak ditemukan: " + selector);
}

function padding(selector) {
  for (const b of blok(selector)) {
    const m = b.match(/(?:^|[;\s])padding:\s*([^;]+);/);
    if (m) return nilaiPx(m[1].trim().split(/\s+/)[0]);
  }
  assert.fail("padding tidak ditemukan: " + selector);
}

// Satu keluarga wadah melayang: semua memakai token --radius-wadah (16). Padding wadah dibaca dari CSS.
const WADAH = {
  "kartu PC": { selector: ".panel-gunung", padding: 16 },
  "layar cari HP": { selector: ".cari-hp", padding: 16 },
  "sheet gunung": { selector: ".sheet-gunung__lapis", padding: 16 },
  "sheet lisensi (bottom sheet HP, kartu PC)": { selector: ".sheet", padding: 16 },
  "sheet Segera": { selector: ".sheet-segera", padding: 16 },
  "menu utilitas": { selector: ".menu-utilitas", padding: 8 },
  "popup titik lokasi": { selector: ".lokasi-tips .leaflet-popup-content-wrapper", padding: 8 },
};

test("token --radius-wadah bernilai 16 dan dipakai semua wadah melayang", () => {
  assert.equal(nilaiPx("var(--radius-wadah)"), 16);
  for (const [nama, w] of Object.entries(WADAH)) {
    let ada = false;
    for (const b of blok(w.selector)) {
      const m = b.match(/border-radius:\s*([^;]+);/);
      if (!m) continue;
      ada = true;
      // Sheet HP hanya membulatkan dua sudut atas: ambil nilai pertama.
      assert.equal(m[1].trim().split(/\s+/)[0], "var(--radius-wadah)", nama);
    }
    assert.ok(ada, "border-radius tidak ditemukan: " + nama);
  }
  // Radius 24 hanya di dalam keluarga kapsul (wadah 32, padding 8): segmen bar fitur dan isi wadah Kata Siapa.
  for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{[^{}]*var\(--radius-24\)[^{}]*\}/g)) assert.match(m[1], /\.bar-fitur__segmen|\.kabar-/);
  assert.match(blok(".bar-fitur__segmen").join(""), /var\(--radius-24\)/);
});

test("padding wadah sesuai tabel (radius isi = radius wadah - padding)", () => {
  for (const [nama, w] of Object.entries(WADAH)) {
    if (w.selector === ".sheet-segera") continue; // padding diwarisi dari .sheet
    // Popup titik: wadah Leaflet tanpa padding, isinya (.lokasi-tips__isi) yang berpadding 8.
    const pemilik = w.selector.startsWith(".lokasi-tips") ? ".lokasi-tips__isi" : w.selector;
    assert.equal(padding(pemilik), w.padding, nama);
  }
});

test("legenda terbuka dan kartu KRB: radius 16, padding 8 dan 16", () => {
  assert.equal(radius(".legenda"), 16);
  assert.equal(radius(".kontrol-krb__info"), 16);
  assert.equal(padding(".kontrol-krb__info"), 16);
  assert.equal(radius(".legenda__tile"), 16 - 8, "tile di baris/chip: 16 - padding 8");
  assert.equal(radius(".legenda__baris"), 16 - 8);
});

test("kolom cari: radius = wadah - padding wadah", () => {
  const kartu = radius(".panel-gunung") - padding(".panel-gunung");
  const layarCari = radius(".cari-hp") - padding(".cari-hp");
  assert.equal(kartu, 0, "kartu PC (U22): 16 - 16 = 0 menurut rumus, sama dengan layar cari HP");
  assert.equal(layarCari, 0, "layar cari HP (U18): 16 - 16 = 0 menurut rumus");
  assert.equal(radius(".panel-cari"), 8, "pengecualian sengaja: kolom cari tetap rounded 8 di kartu PC dan layar cari HP");
  assert.equal(radius(".cari-hp .panel-cari"), 8, "pengecualian sengaja: tetap 8 (jarak 16), satu keluarga dengan kartu PC");

  // Tombol hapus dan tombol buka ikut sudut kolom cari (padding 0), jadi tidak boleh punya nilai sendiri.
  assert.match(blok(".panel-cari__hapus").join(""), /border-radius:\s*inherit/);
  assert.match(blok(".panel-cari__buka").join(""), /border-radius:\s*inherit/);
  assert.equal(radius(".panel-ciut"), radius(".panel-cari"), "tombol ciutkan sejajar kolom cari");
});

test("isi wadah tidak melebihi radius wadah - padding", () => {
  const menu = radius(".menu-utilitas") - padding(".menu-utilitas"); // 8
  assert.equal(radius(".menu-utilitas-item"), menu);
  const popup = radius(".lokasi-tips .leaflet-popup-content-wrapper") - padding(".lokasi-tips__isi");
  assert.equal(popup, 8);
  assert.equal(radius(".lokasi-tips__isi .tombol-sekunder"), popup);

  // Sheet dan lapis gunung (padding 16) dan kartu PC (padding 8 + isi 8): isi langsung = 0.
  for (const s of [".tombol-tegas", ".tombol-sekunder", ".sheet-gunung__ikon", ".papan-status"]) {
    assert.equal(radius(s), 0, s);
  }

  // Layar cari HP (padding 8): tombol tutup 8, baris daftar 8 (isinya, tile 32 di baris padding 8, tetap 0).
  assert.equal(radius(".cari-hp__tutup"), 8);
  assert.equal(radius(".cari-hp .panel-baris"), 8);
  assert.equal(radius(".panel-tile"), 0);

  // Tombol tutup sheet duduk 8 dari tepi wadah (kepala ditarik 8 ke dalam padding 16): 16 - 8 = 8.
  assert.equal(radius(".sheet-tutup"), 8);
  assert.equal(radius(".dialog-hapus"), 16);
  assert.equal(radius(".tombol-bahaya"), 0, "dialog: wadah 16 - padding 16");

  // Pita data dan petunjuk titik: wadah 16, padding 8, jadi tombol di dalamnya 8.
  assert.equal(radius(".pita-data__muat"), radius(".pita-data") - 8);
  assert.equal(radius(".petunjuk-titik__batal"), radius(".petunjuk-titik") - 8);

  // Baris atas Detail PC sejajar kolom cari (tepi padding kartu 8): radius = 16 - 8 = 8.
  assert.equal(radius(".panel-kembali"), radius(".panel-cari"), "sejajar kolom cari (rounded 8, pengecualian sengaja)");
});
