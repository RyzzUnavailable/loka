// Tes keadaan Detail di panel kiri PC (DESIGN v1.1, 21.2): isi sheet penuh dalam panel, tombol
// Daftar, Esc, pergantian gunung, sinkron marker dan baris. DOM palsu, tanpa peramban.
// Semua data berlabel sample.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Gunung = require("../public/gunung");
const Panel = require("../public/panel");
const Sheet = require("../public/sheet");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const PUBLIC = path.join(__dirname, "..", "public");
const baca = (nama) => fs.readFileSync(path.join(PUBLIC, nama), "utf8").replace(/\r/g, "");
const tanpaKomentarJs = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const css = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");
const app = tanpaKomentarJs(baca("app.js"));
const html = baca("index.html");

const KONDISI_PC = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";

const g = (kode, nama, level) => ({
  kode,
  nama,
  kabupaten: "Kabupaten Contoh (sample)",
  provinsi: "Provinsi Contoh (sample)",
  elevasi: 1000,
  lat: -7,
  lon: 110,
  level,
});
const DATA = [g("A1", "Gunung Contoh Bumi (sample)", 1), g("A2", "Gunung Contoh Api (sample)", 2), g("A3", "Gunung Contoh Laut (sample)", 3)];

function buatPanelDetail() {
  const dokumen = buatDokumenPalsu();
  const input = dokumen.createElement("input");
  input.value = "";
  const tombolHapus = dokumen.createElement("button");
  const daftar = dokumen.createElement("div");
  const kosong = dokumen.createElement("div");
  const jumlah = dokumen.createElement("span");
  const akarPanel = dokumen.createElement("aside");
  akarPanel.className = "panel-gunung";
  akarPanel.setAttribute("aria-label", "Daftar gunung api");
  const wadahGulir = dokumen.createElement("div");
  wadahGulir.scrollTop = 0;
  const wadahDetail = dokumen.createElement("div");
  wadahDetail.hidden = true;
  const kembaliDipanggil = [];
  const bagikan = [];
  ElemenPalsu.prototype.scrollIntoView = function () {};
  const panel = Panel.pasang({
    dokumen,
    input,
    tombolHapus,
    daftar,
    kosong,
    jumlah,
    saatPilih: () => {},
    gerakHalus: () => false,
    akarPanel,
    wadahGulir,
    wadahDetail,
    bangunDetail: (x, aksi) =>
      Sheet.buatIsiPenuh(dokumen, x, { waktuWib: "12 Des 2026 10.00 WIB" }, { kembali: aksi.kembali, tutup: aksi.tutup, bagikan: () => bagikan.push(x.kode) }, { panel: true }),
    saatKembali: (x) => kembaliDipanggil.push(x.kode),
  });
  panel.setData(DATA);
  const baris = (kode) => daftar.semua().find((e) => e.getAttribute("role") === "option" && e.getAttribute("id") && e.cariKelas("panel-baris__nama")[0].textContent === Panel.tanpaAwalan(DATA.find((x) => x.kode === kode).nama));
  const aksi = (nama) => wadahDetail.semua().find((e) => e.getAttribute("data-aksi") === nama);
  return { panel, dokumen, input, daftar, akarPanel, wadahGulir, wadahDetail, kembaliDipanggil, bagikan, baris, aksi };
}

test.afterEach(() => {
  delete ElemenPalsu.prototype.scrollIntoView;
});

test("Detail: panel berganti ke Detail, isi sheet penuh, label MAGMA persis, fokus ke judul, aria-label", () => {
  const p = buatPanelDetail();
  p.panel.tampilkanDetail(DATA[2]);
  assert.ok(p.panel.detailTerbuka());
  assert.ok(p.akarPanel.className.split(" ").includes("panel-gunung--detail"));
  assert.equal(p.wadahDetail.hidden, false);
  assert.equal(p.akarPanel.getAttribute("aria-label"), "Detail Gunung Contoh Laut (sample)");
  const judul = p.wadahDetail.cariTag("h2")[0];
  assert.equal(judul.textContent, "Gunung Contoh Laut (sample)");
  assert.equal(judul.getAttribute("id"), Sheet.ID_JUDUL_PANEL);
  assert.equal(ElemenPalsu.fokus, judul, "fokus pindah ke judul detail");
  const teks = p.wadahDetail.textContent;
  assert.ok(teks.includes(Gunung.labelLevel(3)), "label level persis MAGMA");
  assert.ok(teks.includes("Data 12 Des 2026 10.00 WIB"), "waktu data WIB");
  assert.ok(teks.includes("MAGMA Indonesia, PVMBG"));
  assert.ok(p.aksi("bagikan"), "tombol bagikan ada");
  assert.equal(p.wadahDetail.cariKelas("sheet-gunung__gulir").length, 1, "DATA digulir di dalam panel");
  assert.equal(p.wadahDetail.cariTag("div").filter((e) => e.getAttribute("aria-live")).length, 0, "tanpa live region");
  p.aksi("bagikan").picu("click");
  assert.deepEqual(p.bagikan, ["A3"]);
});

test("Detail: baris atas berisi tombol Daftar (ikon panah + teks) dan tombol tutup", () => {
  const p = buatPanelDetail();
  p.panel.tampilkanDetail(DATA[0]);
  const kembali = p.aksi("kembali");
  assert.equal(kembali.getAttribute("type"), "button");
  assert.equal(kembali.getAttribute("aria-label"), "Kembali ke Daftar");
  assert.equal(kembali.cariTag("svg").length, 1);
  assert.equal(kembali.cariTag("span")[0].textContent, "Daftar");
  const kepala = p.wadahDetail.cariKelas("sheet-gunung__kepala")[0];
  assert.equal(kepala.children[0], kembali, "tombol kembali di kiri");
  assert.equal(kepala.children[kepala.children.length - 1].getAttribute("data-aksi"), "tutup");
  assert.equal(kepala.cariTag("h2").length, 0, "judul di bawah baris atas");
});

test("kembali: kata cari dan gulir dipertahankan, baris tadi mendapat fokus, aria-label pulih", () => {
  const p = buatPanelDetail();
  p.input.value = "contoh";
  p.input.picu("input");
  p.wadahGulir.scrollTop = 120;
  p.panel.tampilkanDetail(DATA[1]);
  p.wadahGulir.scrollTop = 0; // peramban boleh mereset gulir elemen yang disembunyikan
  p.aksi("kembali").picu("click");
  assert.equal(p.panel.detailTerbuka(), false);
  assert.equal(p.panel.kataSekarang(), "contoh");
  assert.equal(p.input.value, "contoh");
  assert.equal(p.wadahGulir.scrollTop, 120);
  assert.equal(p.wadahDetail.hidden, true);
  assert.equal(p.wadahDetail.children.length, 0);
  assert.ok(!p.akarPanel.className.split(" ").includes("panel-gunung--detail"));
  assert.equal(p.akarPanel.getAttribute("aria-label"), "Daftar gunung api");
  assert.equal(ElemenPalsu.fokus, p.baris("A2"), "baris gunung tadi mendapat fokus");
  assert.equal(p.baris("A2").getAttribute("tabindex"), "-1");
  assert.deepEqual(p.kembaliDipanggil, ["A2"]);
});

test("kembali: tombol tutup sama dengan kembali; tanpa Detail tidak melakukan apa-apa", () => {
  const p = buatPanelDetail();
  p.panel.kembali();
  assert.deepEqual(p.kembaliDipanggil, []);
  p.panel.tampilkanDetail(DATA[0]);
  p.aksi("tutup").picu("click");
  assert.equal(p.panel.detailTerbuka(), false);
  assert.deepEqual(p.kembaliDipanggil, ["A1"]);
});

test("kembali: opsi fokus false tidak memindah fokus", () => {
  const p = buatPanelDetail();
  p.panel.tampilkanDetail(DATA[0]);
  ElemenPalsu.fokus = null;
  p.panel.kembali({ fokus: false });
  assert.equal(ElemenPalsu.fokus, null);
});

test("kembali: gunung tersaring dari daftar, fokus ke kolom Cari", () => {
  const p = buatPanelDetail();
  p.panel.tampilkanDetail(DATA[0]);
  p.input.value = "laut";
  p.input.picu("input");
  p.panel.kembali();
  assert.equal(ElemenPalsu.fokus, p.input);
});

test("Esc di dalam panel kembali ke Daftar; Esc di Daftar tidak melakukan apa-apa", () => {
  const p = buatPanelDetail();
  const e0 = { key: "Escape", dicegah: false, preventDefault() { this.dicegah = true; } };
  p.akarPanel.picu("keydown", e0);
  assert.equal(e0.dicegah, false);
  p.panel.tampilkanDetail(DATA[0]);
  const e = { key: "Escape", dicegah: false, preventDefault() { this.dicegah = true; } };
  p.akarPanel.picu("keydown", e);
  assert.equal(e.dicegah, true);
  assert.equal(p.panel.detailTerbuka(), false);
  p.panel.tampilkanDetail(DATA[0]);
  p.akarPanel.picu("keydown", { key: "ArrowDown", preventDefault() {} });
  assert.ok(p.panel.detailTerbuka(), "tombol lain tidak menutup");
});

test("pilih gunung lain saat Detail terbuka: isi berganti langsung, gulir daftar tidak tertimpa", () => {
  const p = buatPanelDetail();
  p.wadahGulir.scrollTop = 64;
  p.panel.tampilkanDetail(DATA[0]);
  p.wadahGulir.scrollTop = 0;
  p.panel.tampilkanDetail(DATA[2]);
  assert.equal(p.wadahDetail.children.length, 1, "isi lama diganti, tidak menumpuk");
  assert.equal(p.wadahDetail.cariTag("h2")[0].textContent, DATA[2].nama);
  assert.equal(p.akarPanel.getAttribute("aria-label"), "Detail " + DATA[2].nama);
  assert.ok(p.wadahDetail.children[0].className.includes("sheet-gunung__isi--ganti"), "fade 120ms saat ganti");
  p.panel.kembali();
  assert.equal(p.wadahGulir.scrollTop, 64, "gulir daftar dari saat pertama masuk Detail");
  assert.deepEqual(p.kembaliDipanggil, ["A3"]);
});

test("perbaruiDetail: isi diganti dengan data baru; fokus pindah ke judul hanya kalau fokus di dalam Detail", () => {
  const p = buatPanelDetail();
  p.panel.tampilkanDetail(DATA[0]);
  ElemenPalsu.fokus = null;
  p.panel.perbaruiDetail({ ...DATA[0], level: 2 });
  assert.equal(ElemenPalsu.fokus, null, "fokus tidak dicuri");
  assert.ok(p.wadahDetail.textContent.includes(Gunung.labelLevel(2)));
  ElemenPalsu.fokus = p.aksi("bagikan");
  p.panel.perbaruiDetail(DATA[0]);
  assert.equal(ElemenPalsu.fokus, p.wadahDetail.cariTag("h2")[0]);
  p.panel.kembali({ fokus: false });
  p.panel.perbaruiDetail(DATA[0]); // tanpa Detail: diam
  assert.equal(p.wadahDetail.children.length, 0);
});

test("baris tetap terpilih setelah kembali, sampai pilihan dilepas (tandai null)", () => {
  const p = buatPanelDetail();
  p.panel.tandai(Panel.kunciGunung(DATA[1]));
  p.panel.tampilkanDetail(DATA[1]);
  p.panel.kembali();
  assert.ok(p.baris("A2").className.includes("panel-baris--terpilih"));
  assert.equal(p.baris("A2").getAttribute("aria-selected"), "true");
  p.panel.tandai(null);
  assert.ok(!p.baris("A2").className.includes("panel-baris--terpilih"));
});

test("panel.js dan sheet.js: tanpa innerHTML, isi detail tidak mengarang status", () => {
  for (const nama of ["panel.js", "sheet.js", "app.js"]) {
    assert.doesNotMatch(tanpaKomentarJs(baca(nama)), /innerHTML|outerHTML|insertAdjacentHTML/, nama);
  }
  assert.doesNotMatch(baca("index.html"), /<script(?![^>]*\ssrc=)[^>]*>/, "tanpa skrip inline");
});

test("index.html: wadah Detail ada di dalam panel, tersembunyi, tanpa live region", () => {
  assert.match(html, /<div id="panel-detail" class="panel-detail" hidden><\/div>/);
  const aside = html.match(/<aside id="panel-gunung"[\s\S]*?<\/aside>/)[0];
  assert.ok(aside.includes('id="panel-detail"'));
  assert.doesNotMatch(aside, /aria-live/);
});

test("app.js: di PC bukaGunung membuka Detail di panel dan bukan sheet; di bawah PC tetap sheet", () => {
  const badan = app.match(/function bukaGunung\(t\) \{([\s\S]*?)\n  \}/)[1];
  const iPc = badan.indexOf("if (layarPc.matches)");
  const iDetail = badan.indexOf("panel.tampilkanDetail(t.gunung)");
  const iSheet = badan.indexOf("kendaliSheet.buka(");
  assert.ok(iPc >= 0 && iDetail > iPc && iSheet > iDetail, "cabang PC lebih dulu dan return sebelum sheet");
  assert.match(badan.slice(iPc, iSheet), /return;/);
  assert.doesNotMatch(badan.slice(iPc, iSheet), /kendaliSheet\.buka/);
  assert.match(app, /geserKeGunung\(null, null\)/, "peta digeser ke area kanan panel");
  assert.match(app, /const kiri = layarPc\.matches \? Tampilan\.PADDING_KIRI_PANEL : 0;/);
});

test("app.js: marker terpilih selama Detail, dilepas saat kembali, baris tetap ditandai", () => {
  assert.match(app, /saatKembali:\s*\(\)\s*=>\s*\{\s*if \(!terpilih\) return;\s*aturTerpilih\(terpilih, false\);\s*terpilih = null;\s*\}/);
  assert.doesNotMatch(app.match(/saatKembali:[\s\S]*?\n    \},/)[0], /panel\.tandai/, "baris tidak dilepas");
  assert.match(app, /if \(diPanel\) panel\.perbaruiDetail\(t\.gunung\)/, "data baru memperbarui Detail");
  assert.match(app, /layarPc\.addEventListener\("change"/, "pindah lebar layar tidak membuat sheet dan Detail terbuka bersamaan");
});

function blokMedia(kondisi) {
  const mulai = css.indexOf(`@media ${kondisi} {`);
  let dalam = 0;
  for (let i = css.indexOf("{", mulai); i < css.length; i++) {
    if (css[i] === "{") dalam++;
    if (css[i] === "}" && --dalam === 0) return css.slice(mulai, i + 1);
  }
  return null;
}

test("CSS Detail: hanya di media query PC, jarak kelipatan 8", () => {
  const blok = blokMedia(KONDISI_PC);
  const luar = css.replace(blok, "");
  assert.doesNotMatch(luar, /panel-detail|panel-kembali|panel-gunung--detail/);
  for (const sel of [".panel-gunung--detail > .panel-gunung__kepala", ".panel-detail", ".panel-kembali", ".panel-kembali:focus-visible"]) {
    assert.ok(blok.includes(sel), sel + " di blok PC");
  }
  const kembali = blok.match(/\.panel-kembali \{([^}]*)\}/)[1];
  assert.match(kembali, /height: var\(--jarak-48\)/, "target sentuh 48");
  const fokus = blok.match(/\.panel-kembali:focus-visible \{([^}]*)\}/)[1];
  assert.match(fokus, /outline: 2px solid var\(--warna-fokus-cincin\)/);
  assert.match(fokus, /outline-offset: 2px/);
  const aturanDetail = [...blok.matchAll(/([^{}]*panel-(?:detail|kembali)[^{}]*)\{([^{}]*)\}/g)];
  assert.ok(aturanDetail.length >= 5);
  for (const [, sel, isi] of aturanDetail) {
    for (const [, angka] of isi.matchAll(/(-?[\d.]+)px/g)) {
      const n = Math.abs(Number(angka));
      assert.ok(n === 0 || n === 1 || n === 2 || n % 8 === 0, `${sel.trim()}: ${angka}px`);
    }
    assert.doesNotMatch(isi, /(?<!-)\b(?:margin|padding)[^;]*\b(?:[1-9]\d*(?:\.\d+)?px)/, "jarak lewat token, bukan angka");
  }
});

test("CSS Detail: bar fitur, legenda, dan zoom tidak disembunyikan saat Detail terbuka", () => {
  assert.doesNotMatch(css, /panel-gunung--detail[^{}]*(bar-fitur|legenda|kontrol-zoom)/);
  const detail = app.match(/function bukaGunung\(t\) \{([\s\S]*?)\n  \}/)[1].split("kendaliSheet.buka(")[0];
  assert.doesNotMatch(detail, /gunung-terbuka/, "kelas penyembunyi bar hanya milik sheet");
});
