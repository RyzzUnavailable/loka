// U10: pembetulan bentuk dan ukuran komponen dan gulir halaman. Tes membaca CSS, HTML, dan JS sebagai teks.
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const PUBLIC = path.join(__dirname, "..", "public");
const baca = (nama) => fs.readFileSync(path.join(PUBLIC, nama), "utf8").replace(/\r\n/g, "\n");
const css = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = baca("tokens.css");
const html = baca("index.html");
const kontrolJs = baca("kontrol.js");

function aturan(selektor) {
  const esc = selektor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp("(?:^|[}\\s])" + esc + "\\s*\\{([^}]*)\\}"));
  assert.ok(m, "aturan tidak ada: " + selektor);
  return m[1];
}

test("A3: plakat simetris, hamburger 5..19 (tinta 16), pembatas 3 dengan garis 1px di tengah", () => {
  assert.match(html, /<path d="M5 6h14M5 12h14M5 18h14"\/>/);
  assert.match(aturan(".plakat-pembatas"), /width:\s*3px/);
  assert.match(aturan(".plakat-pembatas"), /center \/ 1px 100% no-repeat/);
  assert.match(tokens, /--lebar-plakat:\s*144px/);
});

test("A5: wadah legenda tidak bisa digulir (clip) dan fokus buka tidak menggulir", () => {
  assert.match(aturan(".legenda"), /overflow:\s*clip/);
  assert.match(kontrolJs, /tutupTombol\.focus\(\{ preventScroll: true \}\)/);
});

test("A5: legenda dianimasikan hanya ukurannya, tanpa top/transform di keadaan terbuka", () => {
  const buka = aturan(".legenda[data-terbuka]");
  assert.doesNotMatch(buka, /\btop\s*:/);
  assert.doesNotMatch(buka, /transform/);
  assert.match(aturan(".legenda__panel"), /top:\s*0/);
});

test("A2: kolom cari kartu PC memakai --tinggi-cari-pc (40, kelipatan 8)", () => {
  assert.match(tokens, /--tinggi-cari-pc:\s*var\(--jarak-40\)/);
  assert.match(css, /\.panel-gunung \.panel-cari__input,\s*\.panel-gunung \.panel-cari__hapus\s*\{[^}]*height:\s*var\(--tinggi-cari-pc\)/);
  assert.match(css, /\n\s*\.panel-gunung \.panel-cari__hapus\s*\{\s*width:\s*var\(--tinggi-cari-pc\)/);
  for (const s of [".panel-kepala", ".panel-gunung .panel-cari", ".panel-ciut"]) {
    assert.match(aturan(s), /height:\s*var\(--tinggi-cari-pc\)/, s);
  }
  assert.match(aturan(".panel-ciut"), /width:\s*var\(--tinggi-cari-pc\)/);
  // Layar cari HP tetap 48.
  assert.match(aturan(".panel-cari"), /height:\s*var\(--jarak-48\)/);
});

test("B3: aplikasi layar penuh tidak pernah lebih tinggi dari layar", () => {
  assert.match(aturan(".aplikasi"), /overflow:\s*clip/);
  assert.match(aturan(".aplikasi"), /height:\s*100dvh/);
  // Area sentuh tautan OSM tidak meluber ke bawah strip (itu yang membuat dokumen 8px lebih tinggi).
  const bawah = [...css.matchAll(/\.strip-osm::before\s*\{([^}]*)\}/g)].map((m) => m[1]);
  for (const b of bawah) {
    const m = b.match(/bottom:\s*(-?\d+)px/);
    if (m) assert.ok(Number(m[1]) >= -8, "bottom tidak boleh lebih dari -8 (padding bawah strip 8): " + m[1]);
  }
});
