// Panel kiri PC bisa disembunyikan: tombol toggle, keadaan hanya di memori, pill di tengah area peta.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const PUBLIC = path.join(__dirname, "..", "public");
const baca = (nama) => fs.readFileSync(path.join(PUBLIC, nama), "utf8").replace(/\r\n/g, "\n");
const tanpaKomentar = (k) => k.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((b) => !b.trim().startsWith("//")).join("\n");

const html = baca("index.html");
const css = tanpaKomentar(baca("style.css"));
const tokens = tanpaKomentar(baca("tokens.css"));
const app = tanpaKomentar(baca("app.js"));

// Isi blok { } pertama setelah selektor (di seluruh css, boleh bertingkat di dalam @media).
function isi(selektor, dari = 0) {
  const i = css.indexOf(selektor + " {", dari);
  assert.ok(i >= 0, `aturan ${selektor} harus ada`);
  return css.slice(i, css.indexOf("}", i));
}

test("toggle: tombol ada di luar aside, dengan aria-expanded, aria-controls, dan label", () => {
  const tombol = /<button id="panel-toggle"[^>]*>/.exec(html);
  assert.ok(tombol, "tombol toggle harus ada");
  assert.match(tombol[0], /aria-expanded="true"/, "awalnya terbuka");
  assert.match(tombol[0], /aria-controls="panel-gunung"/);
  assert.match(tombol[0], /aria-label="Sembunyikan panel gunung"/);
  assert.match(tombol[0], /type="button"/);
  const akhirAside = html.indexOf("</aside>");
  assert.ok(html.indexOf('id="panel-toggle"') > akhirAside, "di luar aside supaya tetap terlihat saat panel tersembunyi");
});

test("toggle: app.js mengubah aria-expanded, label, inert, dan kelas; tanpa storage dan tanpa fit ulang", () => {
  const mulai = app.indexOf("function aturPanelTerbuka");
  assert.ok(mulai > 0);
  const badan = app.slice(mulai, app.indexOf("\n  }\n", mulai));
  assert.match(badan, /setAttribute\("aria-expanded"/);
  assert.match(badan, /Sembunyikan panel gunung/);
  assert.match(badan, /Tampilkan panel gunung/);
  assert.match(badan, /toggleAttribute\("inert"/);
  assert.match(badan, /classList\.toggle\("panel-tersembunyi"/);
  assert.doesNotMatch(badan, /localStorage|sessionStorage|indexedDB|cookie|fitBounds|setView|panBy|setZoom/, "hanya memori, peta tidak digerakkan");
  assert.match(app, /let panelTerbuka = true/, "awalnya terbuka");
  assert.match(app, /panelToggle\.addEventListener\("click"|elPanelToggle\.addEventListener\("click"/);
  // Membuka gunung saat panel tersembunyi memunculkan panel.
  const pc = app.indexOf("if (layarPc.matches) {", app.indexOf("function bukaGunung"));
  assert.ok(app.indexOf("aturPanelTerbuka(true)", pc) > pc && app.indexOf("aturPanelTerbuka(true)", pc) < app.indexOf("panel.tampilkanDetail", pc));
  // Padding pembukaan gunung berikutnya mengikuti keadaan panel.
  assert.match(app, /panelTampil = \(\) => layarPc\.matches && panelTerbuka/);
});

test("toggle: tidak ada tulis storage di berkas yang berurusan dengan panel", () => {
  for (const nama of ["panel.js", "tampilan.js"]) {
    assert.doesNotMatch(tanpaKomentar(baca(nama)), /localStorage|sessionStorage/, nama);
  }
  assert.doesNotMatch(app, /(?:localStorage|sessionStorage)[^;]*panel/i);
});

test("CSS: tombol toggle hanya di blok PC, 48x48, fokus terlihat, bergeser dengan transform", () => {
  assert.match(isi(".panel-toggle"), /display:\s*none/, "di luar PC tidak tampil");
  const pc = css.slice(css.indexOf("(min-width: 1024px) and (hover: hover) and (pointer: fine)"));
  const t = pc.slice(pc.indexOf(".panel-toggle {"), pc.indexOf("}", pc.indexOf(".panel-toggle {")));
  assert.match(t, /width:\s*var\(--jarak-48\)/);
  assert.match(t, /height:\s*var\(--jarak-48\)/);
  assert.match(t, /transform:\s*translateX\(/);
  assert.match(pc, /\.panel-toggle:focus-visible\s*\{[^}]*outline:\s*2px solid/);
});

test("CSS: panel tersembunyi geser ke kiri, visibility hidden setelah transisi, tanpa animasi di reduced motion", () => {
  const sembunyi = isi(".panel-tersembunyi .panel-gunung");
  assert.match(sembunyi, /transform:\s*translateX\(calc\(-100% - var\(--jarak-tepi\)\)\)/);
  assert.match(sembunyi, /visibility:\s*hidden/);
  assert.match(isi(".panel-gunung", css.indexOf("(hover: hover) and (pointer: fine)")), /visibility var\(--gerak-panel\) linear/, "hidden baru berlaku setelah transisi");
  assert.match(tokens, /--gerak-panel:\s*240ms/);
  const reduced = tokens.slice(tokens.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(reduced, /--gerak-panel:\s*0ms/, "reduced motion mematikan gerak panel");
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{[^@]*transition:\s*none !important/);
});

test("CSS: pill fitur memakai satu variabel lebar panel terpakai (bukan angka berulang)", () => {
  const mulaiPc = css.indexOf("(min-width: 1024px) and (hover: hover) and (pointer: fine)");
  assert.match(isi(".area-peta", mulaiPc), /--lebar-panel-terpakai:\s*calc\(var\(--jarak-tepi\) \+ var\(--lebar-panel\) \+ var\(--jarak-16\)\)/);
  assert.match(isi(".area-peta.panel-tersembunyi"), /--lebar-panel-terpakai:\s*0px/);
  const pill = isi(".bar-fitur,\n  .pita-data", mulaiPc);
  assert.match(pill, /transform:\s*translateX\(calc\(var\(--lebar-panel-terpakai\) \/ 2\)\)/);
  assert.match(pill, /transform var\(--gerak-panel\)/, "pindahnya ikut transisi panel");
  // Dasar bar simetris (tengah layar penuh) di HP, tablet, dan PC.
  const dasar = isi(".bar-fitur");
  assert.match(dasar, /left:\s*var\(--jarak-tepi\);\s*right:\s*var\(--jarak-tepi\)/);
  assert.match(dasar, /margin:\s*0 auto/);
  // Tidak ada hitungan layout per frame di JS untuk pill.
  assert.doesNotMatch(app, /bar-fitur[^\n]*style\.(left|transform)/);
});
