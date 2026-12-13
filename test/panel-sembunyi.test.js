// Panel kiri PC: satu kartu dengan kotak cari yang bisa ciut. Awal ciut, tombol ciutkan di dalam kepala kartu,
// keadaan hanya di memori, pill di tengah area peta, Esc dua tahap, gerak mati di Hemat dan reduced motion.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Panel = require("../public/panel");
const { buatDokumenPalsu } = require("./pembantu/dom-palsu");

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
const MULAI_PC = css.indexOf("(min-width: 1024px) and (hover: hover) and (pointer: fine)");

// ---- Struktur HTML ----

test("kepala kartu: kotak cari dan tombol ciutkan ada di dalam aside, tombol beraria-expanded awal false", () => {
  const aside = /<aside id="panel-gunung"[\s\S]*?<\/aside>/.exec(html)[0];
  const kepala = /<div class="panel-kepala">[\s\S]*?<div id="panel-isi"/.exec(aside);
  assert.ok(kepala, "kepala kartu harus ada sebelum isi");
  assert.ok(kepala[0].includes('id="panel-cari-input"'), "kolom Cari di kepala");
  const tombol = /<button id="panel-ciut"[^>]*>/.exec(kepala[0]);
  assert.ok(tombol, "tombol ciutkan di dalam kepala");
  assert.match(tombol[0], /aria-expanded="false"/, "awalnya ciut");
  assert.match(tombol[0], /aria-controls="panel-isi"/);
  assert.match(tombol[0], /aria-label="Buka panel gunung"/);
  assert.match(tombol[0], /data-tip=""/, "teks tooltip ikut aria-label dinamis");
  assert.match(tombol[0], /data-tip-sisi="bawah"/);
  assert.match(tombol[0], /type="button"/);
  // Kotak cari ciut berupa tombol ikon + label.
  assert.match(kepala[0], /<button id="panel-cari-buka"[^>]*>Cari gunung<\/button>/);
});

test("tidak ada #panel-toggle di luar kartu (tombol melayang sudah dihapus)", () => {
  assert.doesNotMatch(html, /panel-toggle/);
  assert.doesNotMatch(css, /panel-toggle|panel-tersembunyi/);
  assert.doesNotMatch(app, /panel-toggle|panel-tersembunyi|elPanelToggle/);
  const akhirAside = html.indexOf("</aside>");
  assert.ok(html.indexOf('id="panel-ciut"') < akhirAside, "tombol ciutkan di dalam aside");
});

test("isi kartu: awalnya inert, memuat judul, daftar, dan Detail", () => {
  const isiKartu = /<div id="panel-isi" class="panel-isi" inert>([\s\S]*?)<\/aside>/.exec(html);
  assert.ok(isiKartu, "isi kartu inert sejak HTML (awal ciut)");
  for (const bagian of ['Gunung api</h2>', 'id="daftar-gunung"', 'id="panel-detail"']) assert.ok(isiKartu[1].includes(bagian), bagian);
});

// ---- app.js ----

test("app.js: awal ciut; aturPanelTerbuka mengubah kelas, inert, aria-expanded, dan label; tanpa storage dan tanpa fit ulang", () => {
  assert.match(app, /let panelTerbuka = false/, "awalnya ciut");
  const mulai = app.indexOf("function aturPanelTerbuka");
  assert.ok(mulai > 0);
  const badan = app.slice(mulai, app.indexOf("\n  }\n", mulai));
  assert.match(badan, /setAttribute\("aria-expanded"/);
  assert.match(badan, /Ciutkan panel gunung/);
  assert.match(badan, /Buka panel gunung/);
  assert.match(badan, /elPanelIsi\.toggleAttribute\("inert", !terbuka\)/);
  assert.match(badan, /classList\.toggle\("panel-terbuka", terbuka\)/);
  assert.doesNotMatch(badan, /localStorage|sessionStorage|indexedDB|cookie|fitBounds|setView|panBy|setZoom|invalidateSize/, "hanya memori, peta tidak digerakkan");
  assert.match(app, /elPanelCiut\.addEventListener\("click", \(\) => aturPanelTerbuka\(!panelTerbuka\)\)/);
  // Kotak cari membuka kartu lalu memfokuskan kolom Cari.
  assert.match(app, /elPanelCariBuka\.addEventListener\("click", \(\) => \{\s*aturPanelTerbuka\(true\);\s*elPanelCariInput\.focus\(\);/);
  // Membuka gunung saat ciut mengembangkan kartu dulu, sebelum Detail.
  const pc = app.indexOf("if (layarPc.matches) {", app.indexOf("function bukaGunung"));
  assert.ok(app.indexOf("aturPanelTerbuka(true)", pc) > pc && app.indexOf("aturPanelTerbuka(true)", pc) < app.indexOf("panel.tampilkanDetail", pc));
  // Ciut berarti tanpa padding kiri.
  assert.match(app, /panelTampil = \(\) => layarPc\.matches && panelTerbuka/);
  // Esc kedua menciutkan dan memindah fokus ke kotak cari.
  assert.match(app, /saatCiut:\s*\(\)\s*=>\s*\{\s*aturPanelTerbuka\(false\);\s*elPanelCariBuka\.focus\(\);/);
});

test("tidak menulis ke storage di berkas yang berurusan dengan panel", () => {
  for (const nama of ["panel.js", "tampilan.js"]) {
    assert.doesNotMatch(tanpaKomentar(baca(nama)), /localStorage|sessionStorage/, nama);
  }
  assert.doesNotMatch(app, /(?:localStorage|sessionStorage)[^;]*panel/i);
});

// ---- Esc dua tahap (panel.js dengan DOM palsu) ----

function buatPanelEsc() {
  const dokumen = buatDokumenPalsu();
  const input = dokumen.createElement("input");
  input.value = "";
  const tombolHapus = dokumen.createElement("button");
  const akarPanel = dokumen.createElement("aside");
  let ciut = 0;
  const panel = Panel.pasang({
    dokumen,
    input,
    tombolHapus,
    daftar: dokumen.createElement("div"),
    kosong: dokumen.createElement("div"),
    jumlah: dokumen.createElement("span"),
    saatPilih: () => {},
    gerakHalus: () => false,
    akarPanel,
    wadahGulir: dokumen.createElement("div"),
    wadahDetail: dokumen.createElement("div"),
    bangunDetail: () => ({ akar: dokumen.createElement("div"), judul: dokumen.createElement("h2") }),
    saatCiut: () => ciut++,
  });
  panel.setData([{ kode: "A1", nama: "Gunung Contoh Bumi (sample)", level: 1, lat: 0, lon: 0 }]);
  const esc = () => {
    const e = { key: "Escape", dicegah: false, preventDefault() { this.dicegah = true; } };
    akarPanel.picu("keydown", e);
    return e;
  };
  return { panel, input, akarPanel, esc, jumlahCiut: () => ciut };
}

test("Esc dua tahap: Esc pertama menghapus teks cari, Esc kedua (cari kosong) menciutkan kartu", () => {
  const t = buatPanelEsc();
  t.input.value = "bumi";
  t.input.picu("input");
  assert.equal(t.panel.kataSekarang(), "bumi");
  const e1 = t.esc();
  assert.equal(e1.dicegah, true);
  assert.equal(t.panel.kataSekarang(), "", "teks cari terhapus");
  assert.equal(t.input.value, "");
  assert.equal(t.jumlahCiut(), 0, "belum menciut pada Esc pertama");
  const e2 = t.esc();
  assert.equal(e2.dicegah, true);
  assert.equal(t.jumlahCiut(), 1, "Esc kedua menciutkan");
});

test("Esc di Detail kembali ke Daftar lebih dulu, baru Esc berikutnya menciutkan", () => {
  const t = buatPanelEsc();
  t.panel.tampilkanDetail({ kode: "A1", nama: "Gunung Contoh Bumi (sample)", level: 1, lat: 0, lon: 0 });
  t.esc();
  assert.equal(t.panel.detailTerbuka(), false);
  assert.equal(t.jumlahCiut(), 0);
  t.esc();
  assert.equal(t.jumlahCiut(), 1);
});

test("Esc tidak menciutkan lewat ketuk peta: tidak ada penanganan ketuk peta yang menyentuh kartu", () => {
  const klikPeta = app.match(/peta\.on\("click", \(e\) => \{[\s\S]*?\n  \}\);/)[0];
  assert.doesNotMatch(klikPeta, /aturPanelTerbuka/);
});

// ---- CSS ----

test("CSS: tombol ciutkan 40x40 (--tinggi-cari-pc) di blok PC, fokus terlihat; isi dan kepala di blok PC saja", () => {
  const t = isi(".panel-ciut", MULAI_PC);
  assert.match(t, /width:\s*var\(--tinggi-cari-pc\)/);
  assert.match(t, /height:\s*var\(--tinggi-cari-pc\)/);
  assert.match(css.slice(MULAI_PC), /\.panel-ciut:focus-visible\s*\{[^}]*outline:\s*2px solid/);
  assert.match(isi(".panel-kepala", MULAI_PC), /height:\s*var\(--tinggi-cari-pc\)/);
  assert.match(isi(".panel-cari__buka", MULAI_PC), /inset:\s*0/);
  for (const s of [".panel-ciut", ".panel-kepala", ".panel-isi", ".panel-cari__buka"]) {
    assert.ok(css.indexOf(s + " {") > MULAI_PC, `${s} hanya di blok PC`);
  }
});

test("CSS: kartu mengembang lewat tinggi dengan token gerak-panel; isi tidak di-fade; isi ciut tidak bisa difokus", () => {
  const kartu = isi(".panel-gunung", MULAI_PC);
  assert.match(kartu, /transition:\s*height var\(--gerak-panel\) var\(--kurva-standar\)/);
  assert.doesNotMatch(kartu, /opacity/);
  const pc = css.slice(MULAI_PC);
  assert.doesNotMatch(pc.slice(pc.indexOf(".panel-isi {"), pc.indexOf(".panel-ciut {")), /opacity/, "isi tidak di-fade");
  // Ciut: visibility hidden berlaku setelah transisi (step-end); terbuka: visible seketika.
  assert.match(isi(".panel-isi", MULAI_PC), /visibility:\s*hidden/);
  assert.match(isi(".panel-isi", MULAI_PC), /transition:\s*visibility var\(--gerak-panel\) step-end/);
  assert.match(isi(".panel-terbuka .panel-isi", MULAI_PC), /visibility:\s*visible/);
  // Input dan tombol hapus tidak tampil saat ciut.
  assert.match(isi(".area-peta:not(.panel-terbuka) .panel-cari .info-label,\n  .area-peta:not(.panel-terbuka) .panel-cari__input,\n  .area-peta:not(.panel-terbuka) .panel-cari__hapus", MULAI_PC), /display:\s*none/);
});

test("CSS: ada aturan prefers-reduced-motion dan tier Hemat yang mematikan gerak panel (0ms)", () => {
  assert.match(tokens, /--gerak-panel:\s*240ms/);
  const reduced = tokens.slice(tokens.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(reduced, /--gerak-panel:\s*0ms/, "reduced motion mematikan gerak panel");
  const hemat = tokens.slice(tokens.indexOf('[data-tier="hemat"] {'), tokens.indexOf('[data-tier="normal"]'));
  assert.match(hemat, /--gerak-panel:\s*0ms/, "Hemat tanpa animasi panel");
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{[^@]*transition:\s*none !important/);
});

test("CSS: pill fitur memakai satu variabel lebar panel terpakai: 440 saat terbuka, 0 saat ciut", () => {
  assert.match(isi(".area-peta", MULAI_PC), /--lebar-panel-terpakai:\s*0px/, "ciut = 0");
  assert.match(isi(".area-peta.panel-terbuka", MULAI_PC), /--lebar-panel-terpakai:\s*calc\(var\(--jarak-tepi\) \+ var\(--jarak-16\) \+ var\(--lebar-panel\)\)|--lebar-panel-terpakai:\s*calc\(var\(--jarak-tepi\) \+ var\(--lebar-panel\) \+ var\(--jarak-16\)\)/);
  const pill = isi(".bar-fitur,\n  .pita-data", MULAI_PC);
  assert.match(pill, /transform:\s*translateX\(calc\(var\(--lebar-panel-terpakai\) \/ 2\)\)/);
  assert.match(pill, /transform var\(--gerak-panel\)/, "pindahnya ikut transisi panel");
  // Dasar bar simetris (tengah layar penuh) di HP, tablet, dan PC.
  const dasar = isi(".bar-fitur");
  assert.match(dasar, /left:\s*var\(--jarak-tepi\);\s*right:\s*var\(--jarak-tepi\)/);
  assert.match(dasar, /margin:\s*0 auto/);
  // Tidak ada hitungan layout per frame di JS untuk pill.
  assert.doesNotMatch(app, /bar-fitur[^\n]*style\.(left|transform)/);
});
