// Bayangan dan gerak per tier (DESIGN v1.1: 10.0 sampai 10.5, 15.4, 19.3, 19.5).
// Tes ini hanya mengunci celah yang ditutup di P0 langkah 12. CSS dibaca sebagai teks.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const PUBLIC = path.join(__dirname, "..", "public");
const hapusKomentar = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\r/g, "");
const css = hapusKomentar(fs.readFileSync(path.join(PUBLIC, "style.css"), "utf8"));
const tokens = hapusKomentar(fs.readFileSync(path.join(PUBLIC, "tokens.css"), "utf8"));

// Isi aturan untuk selektor persis (boleh di dalam @media), atau null.
function aturan(selektor, sumber = css) {
  const aman = selektor.replace(/[.*+?^${}()|[\]\\:]/g, "\\$&");
  const m = new RegExp(`(?:^|[}\\n])\\s*${aman}\\s*\\{([^}]*)\\}`).exec(sumber);
  return m ? m[1] : null;
}

// ---- Bayangan (15.4, 19.3) ----

test("bayangan: Normal bayang-1, Penuh bayang-2 untuk menu, sheet, dan toast (legenda memakai bayang-1 tetap karena morph)", () => {
  for (const sel of [".menu-utilitas", ".sheet", ".toast"]) {
    assert.match(aturan(sel), /box-shadow:\s*var\(--bayang-1\)/, `${sel} Normal`);
    assert.match(aturan(`[data-tier="penuh"] ${sel}`), /box-shadow:\s*var\(--bayang-2\)/, `${sel} Penuh`);
  }
});

test("bayangan Hemat: sheet lisensi bergaris kuat 1px + bayang-hemat, toast dan pita hanya bayang-hemat", () => {
  const sheet = aturan('[data-tier="hemat"] .sheet');
  assert.match(sheet, /border:\s*1px solid var\(--warna-garis-kuat\)/);
  assert.match(sheet, /box-shadow:\s*var\(--bayang-hemat\)/);
  const gelap = aturan('[data-tier="hemat"] .toast,\n[data-tier="hemat"] .pita-data');
  assert.match(gelap, /box-shadow:\s*var\(--bayang-hemat\)/);
  assert.doesNotMatch(gelap, /border/, "permukaan gelap tanpa border (19.3)");
});

// ---- Token gerak per tier (15.4, 19.3, 10.4) ----

test("token gerak: satu sumber di tokens.css, tanpa duplikat atau kurva ease-out di style.css", () => {
  assert.doesNotMatch(css, /--gerak-(tekan|popup|sheet|isi|khas)[a-z-]*\s*:/, "tidak ada definisi token gerak di style.css");
  assert.doesNotMatch(css, /gerak-ease|ease-out|ease-in/, "kurva hanya dari --kurva-*");
  for (const k of ["standar", "keluar", "tekan"]) assert.match(tokens, new RegExp(`--kurva-${k}:\\s*cubic-bezier`));
});

test("Hemat: tekan 0, popup 120, sheet 200, pan dan khas 0; Normal: khas 0", () => {
  const hemat = aturan('[data-tier="hemat"]', tokens);
  for (const [n, v] of [["tekan", "0ms"], ["popup", "120ms"], ["sheet", "200ms"], ["khas-pan", "0ms"], ["khas", "0ms"]]) {
    assert.match(hemat, new RegExp(`--gerak-${n}:\\s*${v}`), `hemat ${n}`);
  }
  assert.match(aturan('[data-tier="normal"]', tokens), /--gerak-khas:\s*0ms/);
});

test("reduced motion menang atas semua tier: token 0ms setelah blok tier, dan semua animasi dimatikan", () => {
  const i = tokens.indexOf("@media (prefers-reduced-motion: reduce)");
  assert.ok(i > tokens.indexOf('[data-tier="hemat"]'), "setelah blok tier supaya menang");
  const blok = tokens.slice(i);
  for (const n of ["tekan", "popup", "sheet", "sheet-tutup", "khas-pan", "khas"]) {
    assert.match(blok, new RegExp(`--gerak-${n}:\\s*0ms`), `reduced ${n}`);
  }
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{[^@]*animation:\s*none !important;[^@]*transition:\s*none !important/);
  // Tidak ada tier yang menggeser pilihan gerak kembali di luar blok reduced.
  assert.doesNotMatch(css, /data-tier[^{]*\{[^}]*--gerak-[a-z-]+\s*:/, "style.css tidak mengatur token gerak per tier");
});

test("sheet: Hemat 200ms lewat token (tanpa override per komponen), sheet turun pakai --gerak-sheet-tutup", () => {
  for (const sel of ['[data-tier="hemat"] .sheet-gunung__lapis--masuk', '[data-tier="hemat"] .sheet-gunung__lapis--penuh.sheet-gunung__lapis--masuk', '[data-tier="hemat"] .sheet-gunung__lapis--pudar']) {
    assert.equal(aturan(sel), null, `${sel} tidak perlu override`);
  }
  assert.match(aturan(".sheet-gunung__lapis--keluar"), /opacity var\(--gerak-sheet-tutup\) var\(--kurva-keluar\),\s*transform var\(--gerak-sheet-tutup\) var\(--kurva-keluar\)/);
});

// ---- Hanya transform dan opacity (19.5) ----

test("transisi hanya transform, opacity, atau visibility (diskret); tanpa background-color, box-shadow; height hanya untuk kartu panel", () => {
  for (const m of css.matchAll(/transition:\s*([^;]+);/g)) {
    if (/^none\b/.test(m[1].trim())) continue;
    for (const bagian of m[1].split(",")) {
      // Pengecualian: kartu panel kiri PC dan legenda mengembang lewat ukuran (token gerak-panel, kurva-standar).
      if (/^(?:height|width) var\(--gerak-panel\) var\(--kurva-standar\)$/.test(bagian.trim())) continue;
      assert.match(bagian.trim(), /^(?:transform|opacity|visibility)\b/, `dilarang dianimasikan: ${bagian.trim()}`);
    }
  }
  assert.equal([...css.matchAll(/transition:\s*height\b/g)].length, 1, "height sebagai transisi tunggal hanya di .panel-gunung");
  assert.equal([...css.matchAll(/(?:^|[\s,])(?:height|width) var\(--gerak-panel\)/gm)].length, 3, "ukuran dianimasikan hanya di .panel-gunung dan .legenda (height, width)");
  assert.doesNotMatch(css, /will-change/, "will-change hanya saat animasi berjalan (19.5 butir 5)");
});

// ---- Respons ketukan (10.2, 15.4) ----

test("ketukan: permukaan terang ikut scale 0.96, kecuali plakat dan zoom nonaktif; Hemat dan reduced motion tanpa scale", () => {
  assert.match(aturan(".dapat-ditekan:not(.plakat-menu)"), /transition:\s*transform var\(--gerak-tekan\) var\(--kurva-tekan\)/);
  assert.match(aturan('.dapat-ditekan:not(.plakat-menu, [aria-disabled="true"]):active'), /transform:\s*scale\(0\.96\)/);
  assert.match(aturan('[data-tier="hemat"] .dapat-ditekan:active'), /transform:\s*none/);
  const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(reduced, /\.dapat-ditekan:active,[^{]*\.dapat-ditekan--gelap:active\s*\{\s*transform:\s*none/);
  // Hemat dan reduced motion ditaruh setelah aturan scale, jadi menang pada kekhususan sama.
  assert.ok(css.indexOf('[data-tier="hemat"] .dapat-ditekan:active') > css.indexOf(".dapat-ditekan:not(.plakat-menu, [aria-disabled=\"true\"]):active"));
});
