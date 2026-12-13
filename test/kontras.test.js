"use strict";
// Kontras warna (WCAG 2.x). Semua angka dibaca dari tokens.css lewat scripts/audit-kontras.js,
// ambang saja yang ditulis di sini: 4.5 teks biasa, 3 teks besar dan elemen UI.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Audit = require("../scripts/audit-kontras.js");

const css = fs.readFileSync(path.join(__dirname, "..", "public", "style.css"), "utf8");
const token = Audit.muatToken();

test("kontras: semua pasangan teks dan latar komponen lolos ambangnya", () => {
  const hasil = Audit.hitung(token);
  assert.ok(hasil.length >= 20, "pasangan penting tercakup");
  const gagal = hasil.filter((h) => !h.lolos).map((h) => `${h.nama}: ${h.rasio.toFixed(2)} < ${h.ambang}`);
  assert.deepEqual(gagal, []);
});

test("kontras: empat latar level resmi tidak berubah", () => {
  assert.equal(token["--warna-level-1-latar"], "#137738");
  assert.equal(token["--warna-level-2-latar"], "#FBD530");
  assert.equal(token["--warna-level-3-latar"], "#EC7C0E");
  assert.equal(token["--warna-level-4-latar"], "#BB0916");
});

test("teks di level: satu aturan, pilih terang atau gelap yang kontrasnya lebih tinggi", () => {
  const terang = Audit.selesaikan("var(--warna-zaitun-50)", token);
  const gelap = Audit.selesaikan("var(--warna-zaitun-900)", token);
  for (const n of [1, 2, 3, 4]) {
    const latar = Audit.selesaikan(`var(--warna-level-${n}-latar)`, token);
    const dipakai = Audit.selesaikan(`var(--warna-teks-di-level-${n})`, token);
    const terbaik = Audit.rasio(terang, latar) >= Audit.rasio(gelap, latar) ? terang : gelap;
    assert.equal(dipakai, terbaik, `level ${n}`);
    assert.ok(Audit.rasio(dipakai, latar) >= 4.5, `level ${n} lolos 4.5`);
  }
});

test("teks di level: semua tempat memakai token --warna-teks-di-level-N, tanpa warna teks lepas", () => {
  assert.doesNotMatch(css, /--warna-level-\d-teks/);
  for (const n of [1, 2, 3, 4]) {
    assert.match(css, new RegExp(`\\.legenda__tile--${n}\\s*\\{[^}]*color:\\s*var\\(--warna-teks-di-level-${n}\\)`));
    assert.match(css, new RegExp(`\\.klaster__tile--level-${n}\\s*\\{[^}]*color:\\s*var\\(--warna-teks-di-level-${n}\\)`));
    assert.match(css, new RegExp(`\\.papan-status__tile--${n}\\s*\\{[^}]*color:\\s*var\\(--warna-teks-di-level-${n}\\)`));
    assert.match(css, new RegExp(`\\.panel-tile--${n}\\s*\\{[^}]*color:\\s*var\\(--warna-teks-di-level-${n}\\)`));
    assert.match(css, new RegExp(`\\.marker-gunung--level-${n} \\.marker-gunung__romawi\\s*\\{\\s*fill:\\s*var\\(--warna-teks-di-level-${n}\\)`));
  }
});

test("chip legenda: romawi dan jumlah bertumpuk dengan garis pemisah, ukuran tile sama", () => {
  const tile = /\.legenda__tile\s*\{([^}]*)\}/.exec(css)[1];
  assert.match(tile, /flex-direction:\s*column/);
  assert.match(tile, /width:\s*var\(--jarak-32\)/, "persegi 1:1");
  assert.match(tile, /height:\s*var\(--jarak-32\)/);
  assert.match(css, /\.legenda__tile:has\(\.legenda__jumlah-tile\)::after\s*\{[^}]*height:\s*1px/);
});
