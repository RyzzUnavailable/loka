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
  const m = t.match(/^var\(--(radius-\d+|jarak-\d+)\)$/);
  assert.ok(m, "nilai tidak dikenal: " + t);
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

const WADAH = {
  "kartu PC": { selector: ".panel-gunung" },
  "layar cari HP": { selector: ".cari-hp" },
  "sheet gunung": { selector: ".sheet-gunung__lapis" },
  "sheet lisensi dan Segera": { selector: ".sheet" },
  "sheet Segera": { selector: ".sheet-segera" },
};

test("semua wadah besar berradius 24 (satu keluarga)", () => {
  for (const [nama, w] of Object.entries(WADAH)) {
    for (const b of blok(w.selector)) {
      const m = b.match(/border-radius:\s*([^;]+);/);
      if (!m) continue;
      // Sheet HP hanya membulatkan dua sudut atas: ambil nilai pertama.
      assert.equal(nilaiPx(m[1].trim().split(/\s+/)[0]), 24, nama);
    }
  }
});

test("kolom cari tidak berradius lebih besar dari wadah - padding wadah", () => {
  const kartu = radius(".panel-gunung") - padding(".panel-gunung");
  const layarCari = radius(".cari-hp") - padding(".cari-hp");
  assert.equal(kartu, 16, "kartu PC: 24 - 8");
  assert.equal(layarCari, 8, "layar cari HP: 24 - 16");

  assert.ok(radius(".panel-cari") <= kartu, "kolom cari di kartu PC");
  assert.ok(radius(".cari-hp .panel-cari") <= layarCari, "kolom cari di layar cari HP");
  assert.equal(radius(".panel-cari"), kartu);
  assert.equal(radius(".cari-hp .panel-cari"), layarCari);

  // Tombol hapus dan tombol buka ikut sudut kolom cari (padding 0), jadi tidak boleh punya nilai sendiri.
  const hapus = blok(".panel-cari__hapus").join("");
  const buka = blok(".panel-cari__buka").join("");
  assert.match(hapus, /border-radius:\s*inherit/);
  assert.match(buka, /border-radius:\s*inherit/);
});

test("isi wadah besar tidak melebihi radius wadah - padding", () => {
  const sheet = radius(".sheet-gunung__lapis") - padding(".sheet-gunung__lapis"); // 8
  const layarCari = radius(".cari-hp") - padding(".cari-hp"); // 8
  // Kartu PC: padding kartu 8 + padding .panel-isi 8, jadi isi langsung di dalamnya 24 - 16 = 8.
  const kartuIsi = radius(".panel-gunung") - padding(".panel-gunung") - 8;
  const batas = Math.min(sheet, layarCari, kartuIsi);
  assert.equal(batas, 8);

  for (const s of [".tombol-tegas", ".tombol-sekunder", ".sheet-gunung__ikon", ".papan-status", ".sheet-tutup", ".cari-hp__tutup", ".panel-baris"]) {
    assert.ok(radius(s) <= batas, `${s} berradius ${radius(s)}, batas ${batas}`);
  }

  // Baris atas Detail PC sejajar kolom cari (tepi padding kartu 8): radius = 24 - 8 = 16.
  assert.equal(radius(".panel-kembali"), radius(".panel-gunung") - padding(".panel-gunung"));

  // Anak papan status dan baris daftar (padding 8): batas = 8 - 8 = 0.
  for (const [anak, induk] of [[".papan-status__tile", ".papan-status"], [".papan-status__skeleton-garis", ".papan-status"], [".panel-tile", ".panel-baris"]]) {
    assert.ok(radius(anak) <= radius(induk) - padding(induk), `${anak} di dalam ${induk}`);
  }
});

test("popup titik lokasi: wadah 24, padding 8, tombol di dalamnya 16", () => {
  const dalam = radius(".lokasi-tips .leaflet-popup-content-wrapper") - padding(".lokasi-tips__isi");
  assert.equal(dalam, 16);
  assert.ok(radius(".lokasi-tips__isi .tombol-sekunder") <= dalam);
});
