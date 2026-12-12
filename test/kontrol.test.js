// Kontrol zoom sendiri (8.3) dan legenda chip + popover (8.4, 8.5): struktur dan perilaku.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Kontrol = require("../public/kontrol");
const Menu = require("../public/menu");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const PUBLIC = path.join(__dirname, "..", "public");
const baca = (n) => fs.readFileSync(path.join(PUBLIC, n), "utf8").replace(/\r/g, "");
const tanpaKomentar = (k) => k.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const html = baca("index.html");
const css = tanpaKomentar(baca("style.css"));
const aturan = (sel) => {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp(`(?:^|\\})\\s*${esc}\\s*\\{([^}]*)\\}`).exec(css);
  return m ? m[1] : null;
};

// ---- Peta palsu ----
function petaPalsu(zoom) {
  const peta = {
    zoom,
    panggilan: [],
    penangan: {},
    getZoom: () => peta.zoom,
    getMinZoom: () => 4,
    getMaxZoom: () => 16,
    zoomIn() {
      peta.panggilan.push("in");
      peta.zoom += 1;
      peta.picu("zoomend");
    },
    zoomOut() {
      peta.panggilan.push("out");
      peta.zoom -= 1;
      peta.picu("zoomend");
    },
    on(jenis, f) {
      (peta.penangan[jenis] = peta.penangan[jenis] || []).push(f);
    },
    picu(jenis) {
      for (const f of peta.penangan[jenis] || []) f();
    },
  };
  return peta;
}

function siapkanZoom(zoom) {
  const peta = petaPalsu(zoom);
  const masuk = new ElemenPalsu("button");
  const keluar = new ElemenPalsu("button");
  Kontrol.pasangZoom({ peta, masuk, keluar });
  return { peta, masuk, keluar };
}

// ---- Zoom: struktur ----

test("zoom: kontrol bawaan Leaflet mati, diganti dua tombol berlabel bahasa Indonesia", () => {
  const app = tanpaKomentar(baca("app.js"));
  assert.match(app, /zoomControl:\s*false/);
  assert.doesNotMatch(app, /L\.control\.zoom/, "kontrol zoom Leaflet tidak dipasang lagi");
  assert.match(app, /Kontrol\.pasangZoom\(/);

  const blok = /<div class="kontrol-zoom" role="group" aria-label="Zoom peta">([\s\S]*?)<\/div>/.exec(html);
  assert.ok(blok, "harus ada grup kontrol zoom");
  const tombol = [...blok[1].matchAll(/<button\b([^>]*)>/g)].map((m) => m[1]);
  assert.equal(tombol.length, 2);
  assert.match(tombol[0], /id="zoom-masuk"[^>]*type="button"[^>]*aria-label="Perbesar peta"/);
  assert.match(tombol[1], /id="zoom-keluar"[^>]*type="button"[^>]*aria-label="Perkecil peta"/);
  assert.ok(tombol.every((t) => !/\sdisabled\b/.test(t)), "pakai aria-disabled, bukan disabled, supaya tetap bisa difokus");
  assert.equal((blok[1].match(/<svg\b[^>]*aria-hidden="true"/g) || []).length, 2, "ikon + dan - dekoratif");
});

test("zoom CSS: 48 x 96 di kanan atas, sudut 16 luar dan 0 tengah, pemisah 24, nonaktif zaitun-500", () => {
  const w = aturan(".kontrol-zoom");
  assert.match(w, /top:\s*var\(--jarak-tepi\);\s*right:\s*var\(--jarak-tepi\)/);
  assert.match(w, /width:\s*var\(--jarak-48\)/);
  assert.match(w, /center \/ var\(--jarak-24\) 1px no-repeat/, "garis pemisah 1px selebar 24 di tengah");
  assert.match(aturan(".kontrol-zoom__tombol:first-child"), /border-radius:\s*var\(--radius-16\) var\(--radius-16\) 0 0/);
  assert.match(aturan(".kontrol-zoom__tombol:last-child"), /border-radius:\s*0 0 var\(--radius-16\) var\(--radius-16\)/);
  assert.match(aturan(".kontrol-zoom__tombol:focus-visible"), /outline:\s*2px solid/);
  assert.match(aturan('.kontrol-zoom__tombol[aria-disabled="true"]'), /color:\s*var\(--warna-zaitun-500\)/);
});

// ---- Zoom: perilaku ----

test("zoom: satu ketukan satu level lewat zoomIn dan zoomOut", () => {
  const { peta, masuk, keluar } = siapkanZoom(8);
  masuk.picu("click");
  keluar.picu("click");
  keluar.picu("click");
  assert.deepEqual(peta.panggilan, ["in", "out", "out"]);
  assert.equal(peta.zoom, 7);
});

test("zoom: nonaktif di minZoom 4 dan maxZoom 16 (aria-disabled), ketukan diabaikan", () => {
  const bawah = siapkanZoom(4);
  assert.equal(bawah.keluar.getAttribute("aria-disabled"), "true");
  assert.equal(bawah.masuk.getAttribute("aria-disabled"), "false");
  bawah.keluar.picu("click");
  assert.deepEqual(bawah.peta.panggilan, [], "di zoom 4 tombol - tidak memanggil zoomOut");

  const atas = siapkanZoom(15);
  assert.equal(atas.masuk.getAttribute("aria-disabled"), "false");
  atas.masuk.picu("click");
  assert.equal(atas.peta.zoom, 16);
  assert.equal(atas.masuk.getAttribute("aria-disabled"), "true", "status diperbarui setelah zoomend");
  atas.masuk.picu("click");
  assert.deepEqual(atas.peta.panggilan, ["in"]);
  atas.keluar.picu("click");
  assert.equal(atas.masuk.getAttribute("aria-disabled"), "false", "kembali aktif setelah turun dari 16");
});

// ---- Legenda: struktur ----

test("legenda: chip <button> dengan aria-expanded dan aria-controls, popover role dialog berjudul", () => {
  assert.match(html, /<div id="legenda" class="legenda" hidden>/, "tersembunyi sampai data pertama masuk");
  assert.match(html, /<button id="legenda-chip" class="legenda__chip dapat-ditekan" type="button" aria-expanded="false" aria-controls="legenda-panel"/);
  assert.match(html, /<div id="legenda-panel" class="legenda__panel" role="dialog" aria-labelledby="legenda-judul" hidden>/);
  assert.match(html, /<h2 id="legenda-judul" class="legenda__judul t-kapital">Level aktivitas<\/h2>/);
  assert.match(html, /<button id="legenda-tutup"[^>]*type="button"[^>]*aria-label="Tutup legenda"/);
  assert.match(html, /<ul id="legenda-daftar" class="legenda__daftar"><\/ul>/);
  assert.match(html, /<button id="legenda-scrim" class="scrim scrim-legenda"[^>]*tabindex="-1" hidden>/);

  // Scrim dan popover di dalam <main>, jadi strip sumber tidak pernah tertutup.
  const main = /<main\b[\s\S]*?<\/main>/.exec(html)[0];
  for (const id of ["legenda", "legenda-panel", "legenda-scrim", "zoom-masuk"]) assert.ok(main.includes(`id="${id}"`), id);

  // Urutan tab 11.3: hamburger, chip legenda, zoom +, zoom -, lalu bar fitur.
  const urut = ['id="tombol-menu"', 'id="legenda-chip"', 'id="zoom-masuk"', 'id="zoom-keluar"', 'class="bar-fitur"'].map((s) => html.indexOf(s));
  assert.deepEqual([...urut].sort((a, b) => a - b), urut);
});

test("legenda CSS: chip 272 x 48 (224 di bawah 360), x sama dengan plakat, tile 40 x 32 sudut 8", () => {
  const w = aturan(".legenda");
  assert.match(w, /top:\s*calc\(var\(--jarak-tepi\) \+ var\(--jarak-56\)\);\s*left:\s*var\(--jarak-tepi\)/);
  assert.match(w, /height:\s*var\(--jarak-48\)/);
  assert.match(w, /border-radius:\s*var\(--radius-16\)/);
  assert.match(w, /box-shadow:\s*var\(--bayang-1\)/);
  assert.match(aturan(".legenda__chip"), /padding:\s*0 var\(--jarak-8\)/);
  assert.match(aturan(".legenda__isi"), /gap:\s*var\(--jarak-8\)/);
  assert.match(aturan(".legenda__label"), /width:\s*var\(--jarak-40\)/);
  const tile = aturan(".legenda__tile");
  assert.match(tile, /width:\s*var\(--jarak-40\);\s*height:\s*var\(--jarak-32\)/);
  assert.match(tile, /border-radius:\s*var\(--radius-8\)/, "16 - padding 8 = 8");
  // 8 + 40 + 5 x 8 + 4 x 40 + 16 + 8 = 272. Tanpa label: 8 + 4 x 8 + 4 x 40 + 16 + 8 = 224.
  assert.equal(8 + 40 + 5 * 8 + 4 * 40 + 16 + 8, 272);
  assert.equal(8 + 4 * 8 + 4 * 40 + 16 + 8, 224);
  const blok320 = [...css.matchAll(/@media\s*\(max-width:\s*359\.98px\)\s*\{([\s\S]*?)\n\}/g)].map((m) => m[1]).join("\n");
  assert.match(blok320, /\.legenda__label\s*\{\s*display:\s*none/);
  for (const level of [1, 2, 3, 4]) {
    assert.match(css, new RegExp(`\\.legenda__tile--${level}\\s*\\{\\s*background:\\s*var\\(--warna-level-${level}-latar\\);\\s*color:\\s*var\\(--warna-level-${level}-teks\\)`));
  }
});

test("legenda CSS: popover 272, sudut 24, padding 8, baris 48 sudut 16, di atas scrim, gerak popup", () => {
  const p = aturan(".legenda__panel");
  assert.match(p, /width:\s*272px/);
  assert.match(p, /padding:\s*var\(--jarak-8\)/);
  assert.match(p, /border-radius:\s*var\(--radius-24\)/);
  assert.match(p, /z-index:\s*var\(--z-popover\)/);
  assert.match(aturan(".legenda__baris"), /height:\s*var\(--jarak-48\)/);
  assert.match(aturan(".legenda__baris"), /border-radius:\s*var\(--radius-16\)/, "24 - 8 = 16");
  assert.match(aturan(".legenda__tutup"), /width:\s*var\(--jarak-48\);\s*height:\s*var\(--jarak-48\)/);
  assert.match(aturan(".legenda__nama"), /margin-left:\s*var\(--jarak-16\)/, "tile ke nama 16");
  assert.match(aturan(".legenda__panel:not([hidden])"), /animation:\s*popover-muncul var\(--gerak-popup\)/);
  assert.match(aturan('[data-tier="hemat"] .legenda__panel:not([hidden])'), /animation:\s*muncul var\(--gerak-isi\)/);
  assert.match(css, /\.legenda__panel\[hidden\]\s*\{\s*display:\s*none/);
});

test("legenda: tanpa nilai 4, 12, atau 20px (aturan kelipatan 8)", () => {
  // Batas akhir dulu ".penanda {" (lingkaran popup, dihapus di P0 langkah 11a); sekarang marker.
  const bagian = css.slice(css.indexOf(".legenda {"), css.indexOf(".marker-gunung,"));
  assert.ok(bagian.length > 0);
  assert.doesNotMatch(bagian, /(?<![\d.])(?:4|12|20)px/);
});

// ---- Legenda: perilaku ----

function siapkanLegenda() {
  const dokumen = buatDokumenPalsu();
  const chip = new ElemenPalsu("button");
  chip.setAttribute("aria-expanded", "false");
  const panel = new ElemenPalsu("div");
  const tutupTombol = new ElemenPalsu("button");
  panel.appendChild(tutupTombol);
  const scrim = new ElemenPalsu("button");
  panel.hidden = true;
  scrim.hidden = true;
  const kabar = [];
  ElemenPalsu.fokus = null;
  const kendali = Kontrol.pasangLegenda({ dokumen, chip, panel, scrim, tutupTombol, sebelumBuka: () => kabar.push("tutup lain") });
  return { dokumen, chip, panel, scrim, tutupTombol, kabar, kendali };
}

test("legenda: ketuk chip membuka, aria-expanded true, fokus ke tombol tutup, lapisan lain ditutup dulu", () => {
  const { chip, panel, scrim, tutupTombol, kabar } = siapkanLegenda();
  chip.picu("click");
  assert.equal(panel.hidden, false);
  assert.equal(scrim.hidden, false);
  assert.equal(chip.getAttribute("aria-expanded"), "true");
  assert.equal(ElemenPalsu.fokus, tutupTombol);
  assert.deepEqual(kabar, ["tutup lain"]);
});

test("legenda: tombol tutup, ketuk chip lagi, dan scrim menutup, fokus kembali ke chip", () => {
  for (const cara of ["tutup", "chip", "scrim"]) {
    const s = siapkanLegenda();
    s.chip.picu("click");
    ({ tutup: s.tutupTombol, chip: s.chip, scrim: s.scrim })[cara].picu("click");
    assert.equal(s.panel.hidden, true, cara);
    assert.equal(s.scrim.hidden, true, cara);
    assert.equal(s.chip.getAttribute("aria-expanded"), "false", cara);
    assert.equal(ElemenPalsu.fokus, s.chip, `${cara}: fokus kembali ke chip`);
  }
});

test("legenda: Esc menutup dan fokus kembali ke chip; Tab tetap di dalam popover", () => {
  const { dokumen, chip, panel, tutupTombol } = siapkanLegenda();
  chip.picu("click");
  let dicegah = false;
  ElemenPalsu.fokus = null;
  dokumen.picu("keydown", { key: "Tab", preventDefault: () => (dicegah = true) });
  assert.ok(dicegah);
  assert.equal(ElemenPalsu.fokus, tutupTombol);
  dokumen.picu("keydown", { key: "Escape" });
  assert.equal(panel.hidden, true);
  assert.equal(ElemenPalsu.fokus, chip);
});

test("legenda: ketuk di luar (misalnya strip sumber) menutup, ketuk di dalam popover tidak", () => {
  const { dokumen, chip, panel, tutupTombol } = siapkanLegenda();
  chip.picu("click");
  dokumen.picu("click", { target: panel });
  assert.equal(panel.hidden, false, "ketuk di dalam tidak menutup");
  dokumen.picu("click", { target: new ElemenPalsu("p") });
  assert.equal(panel.hidden, true);
  assert.equal(chip.getAttribute("aria-expanded"), "false");
  assert.ok(tutupTombol);
});

test("legenda dan menu utilitas tidak pernah terbuka bersamaan (dirangkai seperti di app.js)", () => {
  const dokumen = buatDokumenPalsu();
  const tombol = new ElemenPalsu("button");
  tombol.setAttribute("aria-expanded", "false");
  const [menu, scrimMenu, sheet, scrimSheet, panel, scrim] = ["nav", "button", "div", "button", "div", "button"].map((t) => {
    const e = new ElemenPalsu(t);
    e.hidden = true;
    return e;
  });
  const chip = new ElemenPalsu("button");
  const tutupTombol = new ElemenPalsu("button");
  panel.appendChild(tutupTombol);

  let legenda = null;
  const kendaliMenu = Menu.pasang({
    dokumen, tombol, menu, scrimMenu, sheet, scrimSheet,
    saatUbah: (terbuka) => {
      if (terbuka && legenda) legenda.tutup(false);
    },
  });
  legenda = Kontrol.pasangLegenda({
    dokumen, chip, panel, scrim, tutupTombol,
    sebelumBuka: () => {
      kendaliMenu.tutupMenu(false);
      kendaliMenu.tutupSheet(false);
    },
  });

  // Menu terbuka lalu legenda dibuka: menu tertutup.
  tombol.picu("click");
  assert.equal(menu.hidden, false);
  chip.picu("click");
  assert.equal(menu.hidden, true);
  assert.equal(panel.hidden, false);

  // Legenda terbuka lalu menu dibuka: legenda tertutup.
  tombol.picu("click");
  assert.equal(menu.hidden, false);
  assert.equal(panel.hidden, true);

  // Sheet lisensi terbuka lalu legenda dibuka: sheet tertutup.
  kendaliMenu.bukaSheetLisensi();
  assert.equal(sheet.hidden, false);
  chip.picu("click");
  assert.equal(sheet.hidden, true);
  assert.equal(panel.hidden, false);

  const app = tanpaKomentar(baca("app.js"));
  assert.match(app, /sebelumBuka:\s*\(\)\s*=>\s*\{\s*kendaliMenu\.tutupMenu\(false\);\s*kendaliMenu\.tutupSheet\(false\);/);
});
