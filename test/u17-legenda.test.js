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
  assert.match(aturan(".legenda"), /top:\s*calc\(var\(--jarak-tepi\) \+ var\(--jarak-56\)\)/, "plakat 48 + jarak 8");
  assert.match(aturan(".legenda"), /left:\s*var\(--jarak-tepi\)/, "x sama dengan plakat");
  assert.match(aturan(".legenda"), /height:\s*var\(--jarak-48\)/, "tinggi sama dengan plakat");
});
