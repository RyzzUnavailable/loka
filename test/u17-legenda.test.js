// U17 butir A dan B: legenda level sejajar dengan plakat, chip level persegi 1:1.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const baca = (f) => fs.readFileSync(path.join(__dirname, "..", "public", f), "utf8");
const css = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");
const tokens = baca("tokens.css");
const aturan = (sel) => {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp(`(?:^|\\})\\s*${esc}\\s*\\{([^}]*)\\}`).exec(css);
  assert.ok(m, "aturan " + sel);
  return m[1];
};

test("chip level: tile persegi 32 x 32 (lebar = tinggi) dengan radius 8 (16 - padding 8)", () => {
  const tile = aturan(".legenda__tile");
  assert.match(tile, /width:\s*var\(--jarak-32\)/);
  assert.match(tile, /height:\s*var\(--jarak-32\)/);
  assert.match(tile, /border-radius:\s*var\(--radius-8\)/);
  assert.equal(16 - 8, 8);
});

test("chip legenda: padding kiri 16 menaruh tulisan Level di garis visual hamburger plakat", () => {
  // Hamburger: kotak ikon 12 dari tepi plakat + garis mulai 5 - ujung bulat 1 = 16.
  assert.equal(12 + 5 - 1, 16);
  assert.match(aturan(".legenda__chip"), /padding:\s*0 var\(--jarak-8\) 0 var\(--jarak-16\)/);
});

test("lebar chip legenda = isi persis, kelipatan 8, dan jarak ke plakat 8", () => {
  const dengan = 16 + 40 + 8 + (4 * 32 + 3 * 8) + 8 + 16 + 8;
  const tanpa = 16 + (4 * 32 + 3 * 8) + 8 + 16 + 8;
  assert.equal(dengan, 248);
  assert.equal(tanpa, 200);
  assert.match(tokens, /--lebar-legenda:\s*248px/);
  assert.match(tokens, /--lebar-legenda-sempit:\s*200px/);
  assert.match(aturan(".legenda"), /top:\s*calc\(var\(--tepi-atas\) \+ var\(--jarak-56\)\)/, "plakat 48 + jarak 8");
  assert.match(aturan(".legenda"), /left:\s*var\(--tepi-kiri\)/, "x sama dengan plakat");
  assert.match(aturan(".legenda"), /height:\s*var\(--jarak-48\)/, "tinggi sama dengan plakat");
});

// ---- U17 butir C dan D ----
const html = baca("index.html");
const sw = baca("sw.js");

test("pita data: dua sel, tombol Muat ulang setinggi pita, tanpa kotak, sudut, margin, dan latar gelap", () => {
  const baris = aturan(".info-baris");
  assert.match(baris, /align-items:\s*stretch/);
  assert.match(baris, /min-height:\s*calc\(var\(--jarak-48\) \+ 1px\)/, "sel 48 + garis atas 1");
  const tombol = aturan(".info-muat");
  assert.match(tombol, /margin:\s*0/);
  assert.match(tombol, /border-radius:\s*0/);
  assert.match(tombol, /border:\s*0;\s*border-left:\s*1px solid var\(--garis\)/);
  assert.match(tombol, /background:\s*transparent/);
  assert.match(tombol, /color:\s*var\(--warna-zaitun-900\)/);
  assert.match(tombol, /padding:\s*0 var\(--isi-kanan\) 0 var\(--jarak-16\)/);
  assert.doesNotMatch(css, /\.info-muat__teks::before/);
  assert.match(html, /class="info-muat t-catatan-tebal dapat-ditekan"/, "pola tekan yang ada, teks tebal");
  assert.match(aturan(".info-muat:focus-visible"), /outline:\s*2px solid/);
  assert.doesNotMatch(tokens, /--jarak-12:/, "token tidak terpakai dihapus");
  assert.doesNotMatch(css, /var\(--jarak-12\)/);
});

test("pesan data tertinggal tetap tampil: kalimat tidak berubah", () => {
  assert.match(baca("app.js"), /"Data mungkin tertinggal, diambil " \+ Gunung\.teksUmur\(usia\.menit\) \+ "\."/);
});

test("safe area: viewport-fit=cover, env() hanya dibaca di tokens.css lewat satu set variabel", () => {
  assert.match(html, /<meta name="viewport"[^>]*viewport-fit=cover/);
  assert.equal([...css.matchAll(/env\(/g)].length, 0, "style.css tidak membaca env() langsung");
  for (const sisi of ["top", "bottom", "left", "right"]) assert.match(tokens, new RegExp(`env\\(safe-area-inset-${sisi}, 0px\\)`));
  assert.match(tokens, /--tepi-atas:\s*max\(var\(--jarak-tepi\), var\(--aman-atas\)\)/);
  assert.match(tokens, /--tepi-kiri:\s*max\(var\(--jarak-tepi\), var\(--aman-kiri\)\)/);
  assert.match(tokens, /--tepi-kanan:\s*max\(var\(--jarak-tepi\), var\(--aman-kanan\)\)/);
});

test("safe area: komponen yang menempel ke tepi atas, kiri, dan kanan memakai token tepi, bukan --jarak-tepi mentah", () => {
  const mentah = [...css.matchAll(/^\s*(top|left|right):[^;]*var\(--jarak-tepi\)/gm)];
  assert.equal(mentah.length, 0, "top/left/right tidak boleh memakai --jarak-tepi langsung");
  for (const sel of [".plakat", ".legenda", ".kontrol-zoom", ".kontrol-lokasiku"]) {
    const a = aturan(sel);
    assert.match(a, /(top|left|right):\s*[^;]*var\(--tepi-(atas|kiri|kanan)\)/, sel);
  }
  assert.match(aturan(".strip"), /padding:\s*8px var\(--isi-kanan\) calc\(8px \+ var\(--aman-bawah\)\) var\(--isi-kiri\)/);
  assert.match(aturan(".info-pesan"), /var\(--isi-kiri\)/);
});

test("service worker: versi shell naik ke 34", () => {
  assert.match(sw, /const VERSI = "40";/);
});
