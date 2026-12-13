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
    getMinZoom: () => 3,
    getMaxZoom: () => 19,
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

test("zoom: nonaktif di minZoom 3 dan maxZoom 19 (aria-disabled), ketukan diabaikan", () => {
  const bawah = siapkanZoom(3);
  assert.equal(bawah.keluar.getAttribute("aria-disabled"), "true");
  assert.equal(bawah.masuk.getAttribute("aria-disabled"), "false");
  bawah.keluar.picu("click");
  assert.deepEqual(bawah.peta.panggilan, [], "di zoom 3 tombol - tidak memanggil zoomOut");

  const atas = siapkanZoom(18);
  assert.equal(atas.masuk.getAttribute("aria-disabled"), "false");
  atas.masuk.picu("click");
  assert.equal(atas.peta.zoom, 19);
  assert.equal(atas.masuk.getAttribute("aria-disabled"), "true", "status diperbarui setelah zoomend");
  atas.masuk.picu("click");
  assert.deepEqual(atas.peta.panggilan, ["in"]);
  atas.keluar.picu("click");
  assert.equal(atas.masuk.getAttribute("aria-disabled"), "false", "kembali aktif setelah turun dari 19");
});

// ---- Legenda: struktur ----

test("legenda: satu wadah berisi chip <button> (aria-expanded, aria-controls) dan panel role dialog berjudul, tanpa scrim", () => {
  assert.match(html, /<div id="legenda" class="legenda" hidden>/, "tersembunyi sampai data pertama masuk");
  assert.match(html, /<button id="legenda-chip" class="legenda__chip dapat-ditekan" type="button" aria-expanded="false" aria-controls="legenda-panel"/);
  assert.match(html, /<div id="legenda-panel" class="legenda__panel" role="dialog" aria-labelledby="legenda-judul" inert>/, "tertutup: isi panel inert");
  const wadah = /<div id="legenda"[\s\S]*?<ul id="legenda-daftar"[^>]*><\/ul>\s*<\/div>\s*<\/div>/.exec(html);
  assert.ok(wadah, "chip dan panel di dalam satu wadah #legenda (morph)");
  assert.ok(wadah[0].includes('id="legenda-chip"') && wadah[0].includes('id="legenda-panel"'));
  assert.doesNotMatch(html, /legenda-scrim|scrim-legenda/, "scrim legenda dihapus, klik di luar ditangani kontrol.js");
  assert.match(html, /<h2 id="legenda-judul" class="legenda__judul t-kapital">Level aktivitas<\/h2>/);
  assert.match(html, /<button id="legenda-tutup"[^>]*type="button"[^>]*aria-label="Tutup legenda"/);
  assert.match(html, /<ul id="legenda-daftar" class="legenda__daftar"><\/ul>/);

  // Legenda di dalam <main>, jadi strip sumber tidak pernah tertutup.
  const main = /<main\b[\s\S]*?<\/main>/.exec(html)[0];
  for (const id of ["legenda", "legenda-panel", "zoom-masuk"]) assert.ok(main.includes(`id="${id}"`), id);

  // Urutan tab 11.3: hamburger, chip legenda, zoom +, zoom -, lalu bar fitur.
  const urut = ['id="tombol-menu"', 'id="legenda-chip"', 'id="zoom-masuk"', 'id="zoom-keluar"', 'class="bar-fitur"'].map((s) => html.indexOf(s));
  assert.deepEqual([...urut].sort((a, b) => a - b), urut);
});

test("legenda CSS: chip 248 x 48 (200 di bawah 360), x sama dengan plakat, tile 32 x 32 sudut 8", () => {
  const w = aturan(".legenda");
  assert.match(w, /top:\s*calc\(var\(--jarak-tepi\) \+ var\(--jarak-56\)\);\s*left:\s*var\(--jarak-tepi\)/);
  assert.match(w, /height:\s*var\(--jarak-48\)/);
  assert.match(w, /border-radius:\s*var\(--radius-16\)/);
  assert.match(w, /box-shadow:\s*var\(--bayang-1\)/);
  assert.match(aturan(".legenda__chip"), /padding:\s*0 var\(--jarak-8\)/);
  assert.match(aturan(".legenda__isi"), /gap:\s*var\(--jarak-8\)/);
  assert.match(aturan(".legenda__label"), /width:\s*var\(--jarak-40\)/);
  const tile = aturan(".legenda__tile");
  assert.match(tile, /width:\s*var\(--jarak-32\);\s*height:\s*var\(--jarak-32\)/);
  assert.match(tile, /border-radius:\s*var\(--radius-8\)/, "16 - padding 8 = 8");
  // 16 + 40 + 8 + (4 x 32 + 3 x 8) + 8 + 16 + 8 = 248. Tanpa label: 16 + (4 x 32 + 3 x 8) + 8 + 16 + 8 = 200.
  assert.equal(16 + 40 + 8 + (4 * 32 + 3 * 8) + 8 + 16 + 8, 248);
  assert.equal(16 + (4 * 32 + 3 * 8) + 8 + 16 + 8, 200);
  const blok320 = [...css.matchAll(/@media\s*\(max-width:\s*359\.98px\)\s*\{([\s\S]*?)\n\}/g)].map((m) => m[1]).join("\n");
  assert.match(blok320, /\.legenda__label\s*\{\s*display:\s*none/);
  for (const level of [1, 2, 3, 4]) {
    assert.match(css, new RegExp(`\\.legenda__tile--${level}\\s*\\{\\s*background:\\s*var\\(--warna-level-${level}-latar\\);\\s*color:\\s*var\\(--warna-teks-di-level-${level}\\)`));
  }
});

test("legenda CSS: morph satu wadah 248 x 48 ke 272 x 256, sudut 16, hanya ukuran yang bergerak", () => {
  const w = aturan(".legenda");
  assert.match(w, /overflow:\s*hidden/, "isi terpotong mengikuti ukuran wadah");
  assert.match(w, /width:\s*var\(--lebar-legenda\)/);
  const t = aturan(".legenda[data-terbuka]");
  assert.match(t, /width:\s*272px/);
  assert.match(t, /height:\s*256px/, "8 + 48 + 4 x 48 + 8");
  assert.match(t, /z-index:\s*var\(--z-popover\)/);
  assert.equal(8 + 48 + 4 * 48 + 8, 256);
  const p = aturan(".legenda__panel");
  assert.match(p, /width:\s*272px/);
  assert.match(p, /padding:\s*var\(--jarak-8\)/);
  assert.match(p, /visibility:\s*hidden/, "tertutup: isi panel tidak terlihat");
  assert.match(aturan(".legenda[data-terbuka] .legenda__panel"), /visibility:\s*visible/);
  assert.match(aturan(".legenda[data-terbuka] .legenda__chip"), /visibility:\s*hidden/, "terbuka: isi chip hilang");
  assert.match(aturan(".legenda__baris"), /height:\s*var\(--jarak-48\)/);
  assert.match(aturan(".legenda__baris"), /border-radius:\s*var\(--radius-8\)/, "16 - 8 = 8");
  assert.match(aturan(".legenda__tutup"), /width:\s*var\(--jarak-48\);\s*height:\s*var\(--jarak-48\)/);
  assert.match(aturan(".legenda__nama"), /margin-left:\s*var\(--jarak-8\)/, "tile ke nama 8 (U6, supaya Level II (Waspada) satu baris)");
  // Panel tidak memakai animasi popover lama dan tidak ada opacity yang dianimasikan untuk isinya.
  assert.doesNotMatch(css, /\.legenda__panel:not\(\[hidden\]\)|\.legenda__panel\[hidden\]/);
  assert.doesNotMatch(p, /opacity|transition|animation/);
  assert.match(css, /@media\s*\(max-width:\s*359\.98px\)\s*\{\s*\.legenda\s*\{\s*width:\s*var\(--lebar-legenda-sempit\)/, "di bawah 360 chip 200, melebar ke 272 saat terbuka");
});

test("legenda CSS: transisi memakai token gerak dan kurva yang sama dengan kartu PC (gerak-panel, kurva-standar)", () => {
  const semua = [...css.matchAll(/(?:^|\})\s*\.legenda\s*\{([^}]*)\}/g)].map((m) => m[1]);
  const trans = semua.map((b) => /transition:\s*([^;]+);/.exec(b)).filter(Boolean).map((m) => m[1]);
  assert.equal(trans.length, 1, "satu deklarasi transition di .legenda");
  const daftar = trans[0].split(",").map((x) => x.trim());
  const ukuran = daftar.filter((x) => /^(height|width)\b/.test(x));
  assert.equal(ukuran.length, 2, "height dan width");
  for (const x of ukuran) assert.match(x, /^(height|width) var\(--gerak-panel\) var\(--kurva-standar\)$/, x);
  // Kartu PC memakai token dan kurva yang sama.
  assert.match(css, /transition:\s*height var\(--gerak-panel\) var\(--kurva-standar\)/);
  // Isi tidak di-fade: opacity pada .legenda hanya milik sembunyi layar pendek (dengan durasi popup), bukan morph.
  assert.doesNotMatch(trans[0], /opacity var\(--gerak-panel\)/);
  // Hemat dan kurangi gerakan: token gerak-panel 0ms, jadi morph jadi seketika.
  const tokens = baca("tokens.css");
  assert.match(tokens, /\[data-tier="hemat"\][^{]*\{[^}]*--gerak-panel:\s*0ms/);
  assert.match(tokens, /prefers-reduced-motion:\s*reduce[\s\S]*?--gerak-panel:\s*0ms/);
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
  const wadah = new ElemenPalsu("div");
  const chip = new ElemenPalsu("button");
  chip.setAttribute("aria-expanded", "false");
  const panel = new ElemenPalsu("div");
  panel.setAttribute("inert", "");
  const tutupTombol = new ElemenPalsu("button");
  panel.appendChild(tutupTombol);
  wadah.appendChild(chip);
  wadah.appendChild(panel);
  const kabar = [];
  ElemenPalsu.fokus = null;
  const kendali = Kontrol.pasangLegenda({ dokumen, wadah, chip, panel, tutupTombol, sebelumBuka: () => kabar.push("tutup lain") });
  return { dokumen, wadah, chip, panel, tutupTombol, kabar, kendali };
}
const terbuka = (w) => w.getAttribute("data-terbuka") !== null;

test("legenda: ketuk chip membuka, aria-expanded true, panel tidak inert, fokus ke tombol tutup, lapisan lain ditutup dulu", () => {
  const { wadah, chip, panel, tutupTombol, kabar } = siapkanLegenda();
  assert.equal(panel.getAttribute("inert"), "", "tertutup: panel inert");
  chip.picu("click");
  assert.equal(terbuka(wadah), true);
  assert.equal(panel.getAttribute("inert"), null);
  assert.equal(chip.getAttribute("aria-expanded"), "true");
  assert.equal(ElemenPalsu.fokus, tutupTombol);
  assert.deepEqual(kabar, ["tutup lain"]);
});

test("legenda: tombol tutup dan ketuk chip lagi menutup, panel inert lagi, fokus kembali ke chip", () => {
  for (const cara of ["tutup", "chip"]) {
    const s = siapkanLegenda();
    s.chip.picu("click");
    ({ tutup: s.tutupTombol, chip: s.chip })[cara].picu("click");
    assert.equal(terbuka(s.wadah), false, cara);
    assert.equal(s.panel.getAttribute("inert"), "", `${cara}: isi tersembunyi tidak bisa difokus`);
    assert.equal(s.chip.getAttribute("aria-expanded"), "false", cara);
    assert.equal(ElemenPalsu.fokus, s.chip, `${cara}: fokus kembali ke chip`);
  }
});

test("legenda: Esc menutup dan fokus kembali ke chip; Tab tetap di dalam panel", () => {
  const { dokumen, wadah, chip, tutupTombol } = siapkanLegenda();
  chip.picu("click");
  let dicegah = false;
  ElemenPalsu.fokus = null;
  dokumen.picu("keydown", { key: "Tab", preventDefault: () => (dicegah = true) });
  assert.ok(dicegah);
  assert.equal(ElemenPalsu.fokus, tutupTombol);
  dokumen.picu("keydown", { key: "Escape" });
  assert.equal(terbuka(wadah), false);
  assert.equal(chip.getAttribute("aria-expanded"), "false");
  assert.equal(ElemenPalsu.fokus, chip);
});

test("legenda: klik di luar (peta, kartu, strip sumber) menutup dan fokus kembali ke chip", () => {
  const { dokumen, wadah, chip, panel } = siapkanLegenda();
  chip.picu("click");
  assert.equal(ElemenPalsu.fokus !== chip, true);
  dokumen.picu("click", { target: new ElemenPalsu("p") });
  assert.equal(terbuka(wadah), false);
  assert.equal(chip.getAttribute("aria-expanded"), "false");
  assert.equal(panel.getAttribute("inert"), "");
  assert.equal(ElemenPalsu.fokus, chip, "fokus tadinya di dalam legenda, kembali ke chip");
});

test("legenda: klik di peta (kontainer div yang bisa difokus) mengembalikan fokus ke chip", () => {
  const { dokumen, wadah, chip } = siapkanLegenda();
  chip.picu("click");
  const peta = new ElemenPalsu("div");
  peta.focus();
  dokumen.picu("click", { target: peta });
  assert.equal(terbuka(wadah), false);
  assert.equal(ElemenPalsu.fokus, chip);
});

test("legenda: klik di luar tidak merebut fokus dari kontrol lain yang baru diketuk", () => {
  const { dokumen, wadah, chip } = siapkanLegenda();
  chip.picu("click");
  const lain = new ElemenPalsu("button");
  lain.focus();
  dokumen.picu("click", { target: lain });
  assert.equal(terbuka(wadah), false);
  assert.equal(ElemenPalsu.fokus, lain);
});

test("legenda: klik di dalam legenda (panel, judul, baris, tombol di dalam) tidak menutup", () => {
  const { dokumen, wadah, chip, panel } = siapkanLegenda();
  chip.picu("click");
  const baris = new ElemenPalsu("li");
  panel.appendChild(baris);
  for (const target of [panel, baris, wadah]) {
    dokumen.picu("click", { target });
    assert.equal(terbuka(wadah), true);
  }
});

test("legenda: pointer yang bergeser lebih dari 8 px (menggeser peta) tidak menutup, 8 px atau kurang menutup", () => {
  const { dokumen, wadah, chip } = siapkanLegenda();
  const peta = new ElemenPalsu("div");
  chip.picu("click");
  dokumen.picu("pointerdown", { target: peta, clientX: 200, clientY: 300 });
  dokumen.picu("click", { target: peta, clientX: 260, clientY: 300 });
  assert.equal(terbuka(wadah), true, "geser 60 px: tetap terbuka");
  dokumen.picu("pointerdown", { target: peta, clientX: 200, clientY: 300 });
  dokumen.picu("click", { target: peta, clientX: 209, clientY: 300 });
  assert.equal(terbuka(wadah), true, "geser 9 px: tetap terbuka");
  dokumen.picu("pointerdown", { target: peta, clientX: 200, clientY: 300 });
  dokumen.picu("click", { target: peta, clientX: 205, clientY: 306 });
  assert.equal(terbuka(wadah), false, "geser 7,8 px: dihitung ketukan");
});

test("legenda dan menu utilitas tidak pernah terbuka bersamaan (dirangkai seperti di app.js)", () => {
  const dokumen = buatDokumenPalsu();
  const tombol = new ElemenPalsu("button");
  tombol.setAttribute("aria-expanded", "false");
  const [menu, scrimMenu, sheet, scrimSheet] = ["nav", "button", "div", "button"].map((t) => {
    const e = new ElemenPalsu(t);
    e.hidden = true;
    return e;
  });
  const wadah = new ElemenPalsu("div");
  const chip = new ElemenPalsu("button");
  const panel = new ElemenPalsu("div");
  const tutupTombol = new ElemenPalsu("button");
  panel.appendChild(tutupTombol);
  wadah.appendChild(chip);
  wadah.appendChild(panel);

  let legenda = null;
  const kendaliMenu = Menu.pasang({
    dokumen, tombol, menu, scrimMenu, sheet, scrimSheet,
    saatUbah: (terbuka) => {
      if (terbuka && legenda) legenda.tutup(false);
    },
  });
  legenda = Kontrol.pasangLegenda({
    dokumen, wadah, chip, panel, tutupTombol,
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
  assert.equal(terbuka(wadah), true);

  // Legenda terbuka lalu menu dibuka: legenda tertutup.
  tombol.picu("click");
  assert.equal(menu.hidden, false);
  assert.equal(terbuka(wadah), false);

  // Sheet lisensi terbuka lalu legenda dibuka: sheet tertutup.
  kendaliMenu.bukaSheetLisensi();
  assert.equal(sheet.hidden, false);
  chip.picu("click");
  assert.equal(sheet.hidden, true);
  assert.equal(terbuka(wadah), true);

  const app = tanpaKomentar(baca("app.js"));
  assert.match(app, /sebelumBuka:\s*\(\)\s*=>\s*\{\s*kendaliMenu\.tutupMenu\(false\);\s*kendaliMenu\.tutupSheet\(false\);/);
});
