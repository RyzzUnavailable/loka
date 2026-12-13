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

test("B1: tombol KRB memakai ikon layer SVG sendiri, bukan tulisan; aria-label menjelaskan, tooltip 'Layer KRB'", () => {
  const m = html.match(/<button id="krb-tombol"[^>]*>([\s\S]*?)<\/button>/);
  assert.ok(m, "tombol KRB tidak ada");
  assert.match(m[0], /aria-label="Layer KRB gunung api"/);
  assert.match(m[0], /data-tip="Layer KRB"/);
  assert.match(m[0], /aria-pressed="false"/);
  assert.match(m[1], /<svg class="krb-ikon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"/);
  assert.equal(m[1].replace(/<svg[\s\S]*?<\/svg>/g, "").trim(), "", "tidak ada teks KRB di dalam tombol");
  const ikon = aturan(".krb-ikon");
  assert.match(ikon, /stroke-width:\s*2/);
  assert.match(ikon, /stroke-linecap:\s*round/);
  // Keadaan nyala tetap jelas: latar dan garis berubah, lapis atas terisi (bukan hanya warna).
  assert.match(aturan('.kontrol-krb__tombol[aria-pressed="true"]'), /border-color:\s*var\(--warna-garis-kuat\)/);
  assert.match(aturan('.kontrol-krb__tombol[aria-pressed="true"] .krb-ikon__atas'), /fill:\s*currentColor/);
});

test("B2: di jendela pendek isi Detail PC jadi satu area gulir, baris atas menempel, DATA tidak bersarang", () => {
  assert.match(aturan(".panel-detail"), /overflow-y:\s*auto/);
  const m = css.match(/@media \(max-height: 719\.98px\)\s*\{([\s\S]*?)\n  \}\n/);
  assert.ok(m, "blok tinggi pendek ada di dalam blok PC");
  const pendek = m[1];
  assert.match(pendek, /\.panel-detail \.sheet-gunung__kepala\s*\{[^}]*position:\s*sticky/);
  assert.match(pendek, /\.panel-detail \.sheet-gunung__gulir\s*\{[^}]*overflow:\s*visible/);
  assert.match(pendek, /\.panel-detail \.sheet-gunung__isi > \.sheet-gunung__wilayah\s*\{[^}]*display:\s*none/);
  // Kolom cari tetap tampil di kepala kartu (tidak disembunyikan selama Detail).
  assert.doesNotMatch(css, /panel-gunung--detail[^{]*\.panel-kepala\s*\{[^}]*display:\s*none/);
});
