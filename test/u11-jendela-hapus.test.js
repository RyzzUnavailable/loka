// U11 kelompok A: kepala jendela bersama, tombol tutup X seragam, item bahaya, dialog hapus, kontras bahaya, pita.
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Menu = require("../public/menu");
const Audit = require("../scripts/audit-kontras.js");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const PUBLIC = path.join(__dirname, "..", "public");
const baca = (n) => fs.readFileSync(path.join(PUBLIC, n), "utf8").replace(/\r\n/g, "\n");
const css = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");
const html = baca("index.html");
const tokens = baca("tokens.css");

function aturan(selektor) {
  const esc = selektor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp("(?:^|[}\\s])" + esc + "\\s*\\{([^}]*)\\}"));
  assert.ok(m, "aturan tidak ada: " + selektor);
  return m[1];
}

test("A1: kepala jendela bersama: ditarik 8 ke atas dan kanan, jadi judul 16 dari atas dan kiri, tutup 8 dari sudut", () => {
  const k = aturan(".sheet-kepala");
  assert.match(k, /margin:\s*calc\(-1 \* var\(--jarak-8\)\) calc\(-1 \* var\(--jarak-8\)\) 0 0/);
  assert.match(k, /min-height:\s*var\(--sentuh\)/);
  assert.match(aturan(".sheet"), /padding:\s*var\(--jarak-16\)/);
  // Judul "Segera" ikut 16 dari atas (kepala bersama sudah naik 8).
  assert.match(aturan(".segera-kepala-teks"), /padding-top:\s*var\(--jarak-8\)/);
});

test("A2: tombol tutup jendela memakai SVG X simetris (24, stroke 2), bukan huruf ×", () => {
  const dokumen = buatDokumenPalsu();
  const { akar } = Menu.buatIsiLisensi(dokumen, Menu.DAFTAR_LISENSI, () => {});
  const tutup = akar.cariKelas("sheet-tutup")[0];
  assert.equal(tutup.textContent, "", "tanpa glyph teks");
  const svg = tutup.cariTag("svg")[0];
  assert.ok(svg, "ikon SVG");
  assert.equal(svg.atribut.viewBox, "0 0 24 24");
  assert.equal(svg.atribut.width, "24");
  assert.equal(svg.atribut["aria-hidden"], "true");
  assert.equal(svg.cariTag("path")[0].atribut.d, "M6 6l12 12M18 6L6 18", "bentuk sama dengan ikon tutup lain (sheet.js)");
  assert.match(baca("sheet.js"), /tutup: \["M6 6l12 12M18 6L6 18"\]/);
  assert.match(baca("index.html"), /<path d="M6 6l12 12M18 6L6 18"\/>/);
  assert.doesNotMatch(baca("menu.js").replace(/\/\/.*$/gm, ""), /"×"|&times;/);
  const r = aturan(".sheet-tutup");
  assert.match(r, /display:\s*flex/);
  assert.match(r, /align-items:\s*center/);
  assert.match(r, /justify-content:\s*center/);
  assert.doesNotMatch(r, /font:|line-height/);
  assert.match(aturan(".sheet-tutup svg"), /stroke-width:\s*2/);
});

test("A3: aksi hapus memakai merah Level IV dan lolos kontras 4,5:1 di menu, hover, dan tombol", () => {
  const t = Audit.muatToken();
  assert.equal(Audit.selesaikan("var(--warna-hapus)", t).toLowerCase(), "#bb0916");
  for (const nama of ["Teks dan ikon hapus di krem", "Teks hapus di zaitun-100 (hover)", "Teks tombol hapus"]) {
    const h = Audit.hitung(t).find((x) => x.nama === nama);
    assert.ok(h, nama);
    assert.ok(h.rasio >= 4.5, `${nama}: ${h.rasio.toFixed(2)}`);
  }
  assert.doesNotMatch(css, /--warna-bahaya/);
});

test("A3: 'Hapus data saya' ada di Pengaturan dan Privasi, warna hapus", () => {
  assert.ok(!Menu.ITEM_UTILITAS.some((i) => i.id === "hapus-data"));
  const dokumen = buatDokumenPalsu();
  for (const isi of [Menu.buatIsiPengaturan(dokumen, () => {}, { hapus() {} }), Menu.buatIsiTeks(dokumen, "privasi-judul", Menu.PRIVASI, () => {}, { hapus() {} })]) {
    const b = isi.akar.cariKelas("tombol-hapus-data");
    assert.equal(b.length, 1);
    assert.equal(b[0].textContent, "Hapus data saya");
    assert.equal(b[0].cariTag("svg").length, 1, "ikon tempat sampah");
    assert.ok(isi.fokusan.includes(b[0]));
  }
  assert.match(aturan(".tombol-sekunder.tombol-hapus-data"), /color:\s*var\(--warna-hapus\)/);
  assert.match(aturan(".tombol-sekunder.tombol-hapus-data"), /border-color:\s*var\(--warna-hapus\)/);
});

function siapkanDialog() {
  const dokumen = buatDokumenPalsu();
  const tombol = new ElemenPalsu("button");
  tombol.setAttribute("aria-expanded", "false");
  const menu = new ElemenPalsu("nav");
  const scrimMenu = new ElemenPalsu("button");
  const sheet = new ElemenPalsu("div");
  const scrimSheet = new ElemenPalsu("button");
  const dialogHapus = new ElemenPalsu("div");
  const scrimDialog = new ElemenPalsu("button");
  for (const e of [menu, scrimMenu, sheet, scrimSheet, dialogHapus, scrimDialog]) e.hidden = true;
  const catatan = { hapus: 0 };
  ElemenPalsu.fokus = null;
  const kendali = Menu.pasang({ dokumen, tombol, menu, scrimMenu, sheet, scrimSheet, dialogHapus, scrimDialog, saatHapusData: () => catatan.hapus++ });
  // Buka jendela Pengaturan lewat menu kalau belum terbuka, lalu kembalikan tombol hapus di dalamnya.
  const itemHapus = () => {
    if (sheet.hidden) {
      if (menu.hidden) tombol.picu("click");
      menu.cariKelas("menu-utilitas-item").find((b) => b.atribut["data-item"] === "pengaturan").picu("click");
    }
    return sheet.cariKelas("tombol-hapus-data")[0];
  };
  return { sheet, dokumen, tombol, menu, dialogHapus, scrimDialog, catatan, kendali, itemHapus };
}

test("A4: memilih Hapus data saya membuka dialog, fokus awal Batal, belum ada yang dihapus", () => {
  const { sheet, dialogHapus, scrimDialog, catatan, itemHapus } = siapkanDialog();
  itemHapus().picu("click");
  assert.equal(dialogHapus.hidden, false);
  assert.equal(scrimDialog.hidden, false);
  assert.equal(catatan.hapus, 0, "belum dihapus sebelum konfirmasi");
  assert.equal(sheet.hidden, false, "jendela tetap terbuka di belakang dialog");
  const [batal, hapus] = dialogHapus.cariTag("button");
  assert.equal(batal.textContent, "Batal");
  assert.equal(hapus.textContent, "Hapus");
  assert.equal(ElemenPalsu.fokus, batal);
  assert.ok(batal.className.includes("tombol-sekunder"));
  assert.ok(hapus.className.includes("tombol-bahaya"));
  assert.equal(dialogHapus.cariTag("h2")[0].atribut.id, "hapus-judul");
  assert.equal(dialogHapus.cariKelas("dialog-hapus__isi")[0].atribut.id, "hapus-isi");
});

test("A4: Esc, klik di luar, dan Batal membatalkan; fokus kembali ke item menu; trap fokus berputar", () => {
  const { dokumen, tombol, dialogHapus, scrimDialog, catatan, itemHapus } = siapkanDialog();
  const buka = () => {
    if (dialogHapus.hidden) itemHapus().picu("click");
  };
  buka();
  dokumen.picu("keydown", { key: "Escape" });
  assert.equal(dialogHapus.hidden, true);
  assert.equal(ElemenPalsu.fokus, itemHapus());
  buka();
  scrimDialog.picu("click");
  assert.equal(dialogHapus.hidden, true);
  assert.equal(ElemenPalsu.fokus, itemHapus());
  buka();
  dialogHapus.cariTag("button")[0].picu("click");
  assert.equal(dialogHapus.hidden, true);
  assert.equal(catatan.hapus, 0, "batal tidak menghapus apa pun");

  buka();
  const [batal, hapus] = dialogHapus.cariTag("button");
  let dicegah = 0;
  const tab = (shiftKey) => dokumen.picu("keydown", { key: "Tab", shiftKey, preventDefault: () => dicegah++ });
  ElemenPalsu.fokus = hapus;
  tab(false);
  assert.equal(ElemenPalsu.fokus, batal, "Tab dari Hapus berputar ke Batal");
  tab(true);
  assert.equal(ElemenPalsu.fokus, hapus, "Shift+Tab dari Batal berputar ke Hapus");
});

test("A4: Hapus menjalankan penghapusan sekali, menutup dialog dan menu, fokus ke hamburger", () => {
  const { sheet, tombol, menu, dialogHapus, scrimDialog, catatan, itemHapus } = siapkanDialog();
  itemHapus().picu("click");
  dialogHapus.cariTag("button")[1].picu("click");
  assert.equal(catatan.hapus, 1);
  assert.equal(dialogHapus.hidden, true);
  assert.equal(scrimDialog.hidden, true);
  assert.equal(menu.hidden, true);
  assert.equal(sheet.hidden, true);
  assert.equal(ElemenPalsu.fokus, tombol);
});

test("A4: teks dialog sesuai kenyataan dan toast sesudah hapus", () => {
  assert.equal(Menu.TEKS_HAPUS.judul, "Hapus data di perangkat ini?");
  assert.match(Menu.TEKS_HAPUS.isi, /Titik lokasi manual/);
  assert.match(Menu.TEKS_HAPUS.isi, /Data gunung dari MAGMA tidak berubah\./);
  // Yang dihapus app.js: lokasi di memori, semua kunci loka- di localStorage dan sessionStorage.
  const app = baca("app.js");
  assert.match(app, /kendaliJarak\.hapus\(\)/);
  assert.match(app, /hapusPenyimpanan\(ambilPenyimpanan\("localStorage"\)\)/);
  assert.match(app, /hapusPenyimpanan\(ambilPenyimpanan\("sessionStorage"\)\)/);
  assert.equal(require("../public/jarak").TEKS.dihapus, "Data di perangkat ini sudah dihapus");
  assert.match(html, /id="dialog-hapus"[^>]*role="alertdialog"[^>]*aria-labelledby="hapus-judul"[^>]*aria-describedby="hapus-isi"/);
  assert.match(aturan(".dialog-hapus"), /border-radius:\s*var\(--radius-wadah\)/);
  assert.match(aturan(".dialog-hapus"), /padding:\s*var\(--jarak-16\)/);
});

test("A5: tombol Muat ulang di pita tidak pernah patah, tinggi sentuh 48", () => {
  const r = aturan(".pita-data__muat");
  assert.match(r, /white-space:\s*nowrap/);
  assert.match(r, /height:\s*var\(--jarak-48\)/);
  assert.match(r, /min-width:\s*var\(--jarak-48\)/);
  assert.doesNotMatch(r, /(?<!min-)width:\s*var\(--jarak-48\)/, "lebar mengikuti isi");
  assert.match(aturan(".pita-data__teks"), /min-width:\s*0/);
});
