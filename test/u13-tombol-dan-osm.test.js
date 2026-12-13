// U13: tombol sekunder tidak mengecil di jendela pendek, baris radio seluruhnya area ketuk,
// area ketuk OSM 48 di landscape sempit, urutan z jendela di atas pita, pesan data lama tidak disembunyikan.
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Menu = require("../public/menu");
const { buatDokumenPalsu } = require("./pembantu/dom-palsu");

const PUBLIC = path.join(__dirname, "..", "public");
const baca = (n) => fs.readFileSync(path.join(PUBLIC, n), "utf8").replace(/\r\n/g, "\n");
const css = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");

function aturan(selektor) {
  const esc = selektor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp("(?:^|\\n)\\s*" + esc + "\\s*\\{([^}]*)\\}"));
  assert.ok(m, "aturan tidak ada: " + selektor);
  return m[1];
}

test("U13-1: tombol sekunder (Selesai) punya min-height 48, tidak bisa ditekan jadi 26 di kolom pendek", () => {
  const t = aturan(".tombol-sekunder");
  assert.match(t, /height:\s*var\(--jarak-48\)/);
  assert.match(t, /min-height:\s*var\(--jarak-48\)/);
});

test("U13-1: baris radio Pengaturan adalah label (seluruh baris area ketuk) setinggi minimal 48", () => {
  const dokumen = buatDokumenPalsu();
  const isi = Menu.buatIsiPengaturan(dokumen, () => {}, { nilai: "otomatis" });
  const label = isi.akar.cariTag("label");
  assert.equal(label.length, 4, "empat pilihan, tiap pilihan satu label");
  for (const l of label) {
    assert.equal(l.cariTag("input").length, 1, "radio ada di dalam label");
    assert.ok(l.cariKelas("pengaturan-opsi__teks").length === 1, "teks ada di dalam label yang sama");
  }
  assert.match(aturan(".pengaturan-opsi"), /min-height:\s*var\(--jarak-48\)/);
  assert.match(aturan(".pengaturan-opsi"), /cursor:\s*pointer/);
});

test("U13-4: area ketuk OSM 48 di landscape HP sempit lewat ::before yang hanya meluber ke atas", () => {
  const sumber = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const m = sumber.match(/@media \(max-height: 479px\) and \(orientation: landscape\) and \(max-width: 767\.98px\) \{\s*\.strip-osm::before \{([^}]*)\}/);
  assert.ok(m, "blok landscape sempit untuk .strip-osm::before ada");
  assert.match(m[1], /top:\s*-24px/, "16 tinggi baris + 24 atas + 8 bawah = 48");
  // Tidak meluber ke bawah lebih dari 8 di mana pun: itu yang dulu membuat dokumen bisa digulir (U10).
  for (const b of sumber.matchAll(/\.strip-osm::before \{([^}]*)\}/g)) {
    const bawah = b[1].match(/bottom:\s*(-?\d+)px/);
    if (bawah) assert.ok(Number(bawah[1]) >= -8, "bottom tidak lebih dari -8px: " + bawah[1]);
  }
  assert.match(aturan(".strip-osm::before"), /top:\s*-32px/, "dasar HP portrait tidak berubah");
});

test("U13-3: jendela menu (z-sheet atau z-popover) selalu di atas pita data (z-bar)", () => {
  const tokens = baca("style.css");
  const z = (n) => Number(tokens.match(new RegExp("--z-" + n + ":\\s*(\\d+)"))[1]);
  assert.match(aturan(".pita-data"), /z-index:\s*var\(--z-bar\)/);
  assert.match(aturan(".sheet"), /z-index:\s*var\(--z-sheet\)/);
  assert.match(aturan(".sheet-lisensi"), /z-index:\s*var\(--z-popover\)/);
  assert.ok(z("sheet") > z("bar") && z("popover") > z("bar"));
});

test("U13-2: pesan data lama (#info-pesan) tidak pernah disembunyikan atau dipotong lewat CSS, hanya saat kosong", () => {
  const semua = css.match(/[^{}]*\.info-pesan[^{}]*\{[^}]*\}/g) || [];
  for (const r of semua) {
    if (/display:\s*none/.test(r)) assert.match(r, /\.info-pesan:empty/, "display none hanya untuk :empty: " + r.trim().slice(0, 60));
    assert.doesNotMatch(r, /overflow:\s*hidden|text-overflow|line-clamp|visibility:\s*hidden/, "tidak dipotong: " + r.trim().slice(0, 60));
  }
});

test("U13: versi service worker 31 (U15)", () => {
  const sw = require("../public/sw.js");
  assert.ok(Number(sw.VERSI) >= 33, "versi service worker harus naik");
});
