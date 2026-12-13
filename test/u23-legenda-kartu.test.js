// U23: saat kartu legenda terbuka di PC, kartu gunung disembunyikan sementara. Tanpa DOM sungguhan.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Panel = require("../public/panel");
const Kontrol = require("../public/kontrol");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const baca = (n) => fs.readFileSync(path.join(__dirname, "..", "public", n), "utf8").replace(/\r/g, "");

test("rencanaKartuSaatLegenda: PC dan legenda terbuka menyembunyikan kartu dan membuatnya inert", () => {
  for (const panelTerbuka of [false, true]) {
    const r = Panel.rencanaKartuSaatLegenda({ pc: true, legendaTerbuka: true, panelTerbuka, fokusDiKartu: false });
    assert.deepEqual(r, { sembunyi: true, inert: true, lepasFokus: false, panelTerbuka });
  }
});

test("rencanaKartuSaatLegenda: fokus di dalam kartu dilepas, fokus di luar dibiarkan", () => {
  assert.equal(Panel.rencanaKartuSaatLegenda({ pc: true, legendaTerbuka: true, panelTerbuka: true, fokusDiKartu: true }).lepasFokus, true);
  assert.equal(Panel.rencanaKartuSaatLegenda({ pc: true, legendaTerbuka: true, panelTerbuka: true, fokusDiKartu: false }).lepasFokus, false);
});

test("rencanaKartuSaatLegenda: legenda tertutup mengembalikan kartu, keadaan ciut atau terbuka tidak berubah", () => {
  for (const panelTerbuka of [false, true]) {
    const r = Panel.rencanaKartuSaatLegenda({ pc: true, legendaTerbuka: false, panelTerbuka, fokusDiKartu: true });
    assert.deepEqual(r, { sembunyi: false, inert: false, lepasFokus: false, panelTerbuka });
  }
});

test("rencanaKartuSaatLegenda: bukan PC (HP, tablet sentuh) tidak mengubah apa pun", () => {
  const r = Panel.rencanaKartuSaatLegenda({ pc: false, legendaTerbuka: true, panelTerbuka: true, fokusDiKartu: true });
  assert.deepEqual(r, { sembunyi: false, inert: false, lepasFokus: false, panelTerbuka: true });
});

test("pasangLegenda: saatUbah dipanggil true saat buka dan false saat tutup, tanpa saatUbah tetap jalan", () => {
  const buat = (saatUbah) => {
    const dokumen = buatDokumenPalsu();
    const wadah = new ElemenPalsu("div");
    const chip = new ElemenPalsu("button");
    const panel = new ElemenPalsu("div");
    const tutupTombol = new ElemenPalsu("button");
    panel.appendChild(tutupTombol);
    wadah.appendChild(chip);
    wadah.appendChild(panel);
    ElemenPalsu.fokus = null;
    Kontrol.pasangLegenda({ dokumen, wadah, chip, panel, tutupTombol, saatUbah });
    return { chip, tutupTombol, wadah };
  };
  const kabar = [];
  const a = buat((t) => kabar.push(t));
  a.chip.picu("click");
  a.tutupTombol.picu("click");
  assert.deepEqual(kabar, [true, false]);
  const b = buat(undefined);
  b.chip.picu("click");
  assert.equal(b.wadah.getAttribute("data-terbuka"), "");
});

test("CSS: menyembunyikan kartu hanya di blok PC, memakai token gerak, tanpa display none", () => {
  const css = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const mulaiPc = css.indexOf("@media (min-width: 1024px) and (hover: hover) and (pointer: fine) {", css.indexOf(".panel-gunung {"));
  const aturan = ".legenda-terbuka .panel-gunung";
  assert.equal(css.split(aturan).length - 1, 1, "satu aturan saja");
  assert.ok(css.indexOf(aturan) > mulaiPc, "aturan ada di dalam blok PC");
  const blok = css.slice(css.indexOf(aturan), css.indexOf("}", css.indexOf(aturan)));
  assert.match(blok, /visibility:\s*hidden/);
  assert.match(blok, /opacity:\s*0/);
  assert.doesNotMatch(blok, /display:\s*none/, "display none membuang posisi gulir");
  assert.match(css, /transition-property:\s*height, opacity, visibility;\s*transition-duration:\s*var\(--gerak-panel\), var\(--gerak-popup\), var\(--gerak-popup\)/);
});

test("app.js: keadaan kartu (panelTerbuka, gulir, teks cari) tidak ditulis oleh aturKartuSaatLegenda", () => {
  const js = baca("app.js");
  const awal = js.indexOf("function aturKartuSaatLegenda");
  const fungsi = js.slice(awal, js.indexOf("\n  }\n", awal));
  assert.ok(awal > 0);
  assert.doesNotMatch(fungsi, /aturPanelTerbuka|scrollTop|\.value\s*=|panelTerbuka\s*=/);
  assert.match(fungsi, /inert/);
  assert.match(js, /saatUbah: \(terbuka\) => aturKartuSaatLegenda\(terbuka\)/);
});
