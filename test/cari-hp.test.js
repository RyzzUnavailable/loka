// Tes pencarian gunung layar penuh di HP dan tablet (public/cari-hp.js, panel.js instans kedua,
// index.html, style.css, app.js). Tanpa peramban: tampilan dicek manual oleh Ryzz. Data berlabel sample.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Panel = require("../public/panel");
const CariHp = require("../public/cari-hp");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const PUBLIC = path.join(__dirname, "..", "public");
const mentah = (nama) => fs.readFileSync(path.join(PUBLIC, nama), "utf8");
const baca = (nama) => mentah(nama).replace(/\r\n/g, "\n");
const tanpaKomentar = (k) => k.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((b) => !b.trim().startsWith("//")).join("\n");

const html = baca("index.html");
const css = tanpaKomentar(baca("style.css"));
const app = tanpaKomentar(baca("app.js"));
const KONDISI_PC = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";

// Isi blok @media persis (kurung seimbang).
function blokMedia(kondisi) {
  const awal = css.indexOf(`@media ${kondisi} {`);
  assert.ok(awal >= 0, "blok media harus ada");
  const buka = css.indexOf("{", awal);
  let dalam = 0;
  for (let i = buka; i < css.length; i++) {
    if (css[i] === "{") dalam++;
    if (css[i] === "}" && --dalam === 0) return css.slice(buka + 1, i);
  }
  return null;
}
const blokPc = blokMedia(KONDISI_PC);
const luarPc = css.replace(blokPc, "");
const aturan = (blok) => [...blok.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selektor: m[1].trim().replace(/\s+/g, " "), isi: m[2].replace(/\s+/g, " ") }));
const isiLuar = (selektor) => {
  const a = aturan(luarPc).find((x) => x.selektor === selektor);
  assert.ok(a, `aturan ${selektor} harus ada di luar blok PC`);
  return a.isi;
};
const isiPc = (selektor) => {
  const a = aturan(blokPc).find((x) => x.selektor === selektor);
  assert.ok(a, `aturan ${selektor} harus ada di blok PC`);
  return a.isi;
};

function g(kode, nama, level) {
  return { kode, nama, kabupaten: "Kabupaten Contoh (sample)", provinsi: "Provinsi Contoh (sample)", elevasi: 1000, lat: -7, lon: 110, level };
}

// ---- HTML ----

test("tombol pembuka: ikon 48, aria-label dan data-tip Cari gunung, tooltip di bawah, terhubung ke dialog", () => {
  const tombol = /<button id="cari-hp-buka"[^>]*>/.exec(html);
  assert.ok(tombol, "tombol pembuka ada");
  assert.match(tombol[0], /aria-label="Cari gunung"/);
  assert.match(tombol[0], /data-tip="Cari gunung"/);
  assert.match(tombol[0], /data-tip-sisi="bawah"/);
  assert.match(tombol[0], /aria-controls="cari-hp"/);
  assert.match(tombol[0], /aria-expanded="false"/);
  assert.match(tombol[0], /type="button"/);
  // Gaya kotak 48 x 48 dari tombol Lokasiku, posisi dari .cari-buka.
  assert.match(tombol[0], /class="cari-buka kontrol-lokasiku__tombol dapat-ditekan"/);
  assert.match(isiLuar(".kontrol-lokasiku__tombol"), /width: var\(--jarak-48\); height: var\(--jarak-48\)/);
});

test("dialog pencarian: role dialog, aria-modal true, aria-labelledby ke judul, tombol tutup 48", () => {
  const dialog = /<div id="cari-hp"[^>]*>/.exec(html)[0];
  assert.match(dialog, /role="dialog"/);
  assert.match(dialog, /aria-modal="true"/);
  assert.match(dialog, /aria-labelledby="cari-hp-judul"/);
  assert.match(html, /<h2 id="cari-hp-judul" class="panel-gunung__judul t-subjudul">Gunung api<\/h2>/);
  const tutup = /<button id="cari-hp-tutup"[^>]*>/.exec(html)[0];
  assert.match(tutup, /aria-label="Tutup pencarian"/);
  assert.match(tutup, /data-tip="Tutup pencarian"/);
  assert.match(isiLuar(".cari-hp__tutup"), /width: var\(--jarak-48\); height: var\(--jarak-48\)/);
  const input = /<input id="cari-hp-input"[^>]*>/.exec(html)[0];
  for (const a of ['type="search"', 'role="combobox"', 'aria-controls="cari-hp-daftar"', 'aria-autocomplete="list"']) assert.ok(input.includes(a), a);
  assert.match(html, /<label class="info-label" for="cari-hp-input">Cari gunung<\/label>/);
  assert.match(html, /id="cari-hp-daftar" class="panel-daftar" role="listbox"/);
});

test("index.html: tidak ada id ganda", () => {
  const id = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const ganda = id.filter((x, i) => id.indexOf(x) !== i);
  assert.deepEqual(ganda, []);
});

// ---- panel.js instans kedua ----

test("panel.js: awalanId membuat id baris dan judul kelompok berbeda dari instans PC (tanpa id ganda)", () => {
  const buat = (awalanId) => {
    const dokumen = buatDokumenPalsu();
    const daftar = dokumen.createElement("div");
    const p = Panel.pasang({
      dokumen,
      input: dokumen.createElement("input"),
      tombolHapus: dokumen.createElement("button"),
      daftar,
      kosong: dokumen.createElement("div"),
      jumlah: dokumen.createElement("span"),
      saatPilih: () => {},
      awalanId,
    });
    p.setData([g("A1", "Gunung Contoh Bumi (sample)", 1), g("A2", "Gunung Contoh Api (sample)", 3)]);
    return daftar.semua().map((e) => e.getAttribute("id")).filter(Boolean);
  };
  const pc = buat(undefined);
  const hp = buat("cari-hp-");
  assert.ok(pc.includes("gunung-baris-0") && pc.includes("judul-level-4"), "id PC tidak berubah");
  assert.ok(hp.every((x) => x.startsWith("cari-hp-")), "semua id instans HP berawalan");
  assert.equal(hp.filter((x) => pc.includes(x)).length, 0);
});

test("memilih baris di daftar memanggil saatPilih dengan gunungnya (tanpa Detail di instans HP)", () => {
  const dokumen = buatDokumenPalsu();
  const daftar = dokumen.createElement("div");
  const dipilih = [];
  const p = Panel.pasang({
    dokumen,
    input: dokumen.createElement("input"),
    tombolHapus: dokumen.createElement("button"),
    daftar,
    kosong: dokumen.createElement("div"),
    jumlah: dokumen.createElement("span"),
    saatPilih: (x) => dipilih.push(x),
    awalanId: "cari-hp-",
  });
  const data = [g("A1", "Gunung Contoh Bumi (sample)", 2)];
  p.setData(data);
  daftar.cariKelas("panel-baris")[0].picu("click");
  assert.deepEqual(dipilih, data);
  assert.equal(p.detailTerbuka(), false);
});

// ---- Pengendali dialog (cari-hp.js) ----

function buatDialog({ kata = "" } = {}) {
  const dokumen = buatDokumenPalsu();
  const el = (tag) => dokumen.createElement(tag);
  const dialog = el("div");
  const tombolBuka = el("button");
  const tombolTutup = el("button");
  const input = el("input");
  const hapus = el("button");
  const peta = el("div");
  const strip = el("footer");
  const catatan = { kata, dikosongkan: 0, saatBuka: 0 };
  const kendali = CariHp.pasang({
    dokumen,
    dialog,
    tombolBuka,
    tombolTutup,
    input,
    fokusan: () => [input, hapus, tombolTutup],
    lainnya: () => [peta, strip, dialog],
    kataSekarang: () => catatan.kata,
    hapusKata: () => {
      catatan.kata = "";
      catatan.dikosongkan++;
    },
    saatBuka: () => catatan.saatBuka++,
  });
  const tekan = (key, ubah = {}) => {
    const e = { key, dicegah: false, berhenti: false, preventDefault() { this.dicegah = true; }, stopPropagation() { this.berhenti = true; }, ...ubah };
    dialog.picu("keydown", e);
    return e;
  };
  return { dokumen, dialog, tombolBuka, tombolTutup, input, hapus, peta, strip, catatan, kendali, tekan };
}

test("buka: data-buka, aria-expanded, fokus ke kolom Cari, bagian lain inert, dialog sendiri tidak", () => {
  const d = buatDialog();
  ElemenPalsu.fokus = null;
  d.tombolBuka.picu("click");
  assert.equal(d.kendali.terbuka(), true);
  assert.equal(d.dialog.getAttribute("data-buka"), "true");
  assert.equal(d.tombolBuka.getAttribute("aria-expanded"), "true");
  assert.equal(ElemenPalsu.fokus, d.input);
  assert.equal(d.peta.getAttribute("inert"), "");
  assert.equal(d.strip.getAttribute("inert"), "");
  assert.equal(d.dialog.getAttribute("inert"), null);
  assert.equal(d.catatan.saatBuka, 1, "lapisan lain ditutup lewat saatBuka");
});

test("tutup: inert dilepas, fokus kembali ke tombol pembuka, kata cari dikosongkan", () => {
  const d = buatDialog({ kata: "mer" });
  d.tombolBuka.picu("click");
  d.tombolTutup.picu("click");
  assert.equal(d.kendali.terbuka(), false);
  assert.equal(d.dialog.getAttribute("data-buka"), null);
  assert.equal(d.tombolBuka.getAttribute("aria-expanded"), "false");
  assert.equal(d.peta.getAttribute("inert"), null);
  assert.equal(d.strip.getAttribute("inert"), null);
  assert.equal(ElemenPalsu.fokus, d.tombolBuka);
  assert.equal(d.catatan.kata, "");
});

test("tutup tanpa fokus kembali (setelah memilih gunung) tidak mengambil fokus dari sheet gunung", () => {
  const d = buatDialog();
  d.tombolBuka.picu("click");
  ElemenPalsu.fokus = null;
  d.kendali.tutup(false);
  assert.equal(ElemenPalsu.fokus, null);
  assert.equal(d.peta.getAttribute("inert"), null);
});

test("inert yang sudah ada sebelum dialog dibuka tidak ikut dilepas saat ditutup", () => {
  const d = buatDialog();
  d.peta.setAttribute("inert", "");
  d.tombolBuka.picu("click");
  d.kendali.tutup(true);
  assert.equal(d.peta.getAttribute("inert"), "");
  assert.equal(d.strip.getAttribute("inert"), null);
});

test("Esc: hapus teks dulu, baru tutup; tidak diteruskan ke dokumen", () => {
  const d = buatDialog({ kata: "api" });
  d.tombolBuka.picu("click");
  const e1 = d.tekan("Escape");
  assert.equal(d.kendali.terbuka(), true, "Esc pertama hanya menghapus teks");
  assert.equal(d.catatan.kata, "");
  assert.equal(e1.berhenti, true);
  const e2 = d.tekan("Escape");
  assert.equal(d.kendali.terbuka(), false, "Esc kedua menutup");
  assert.equal(e2.dicegah, true);
  assert.equal(ElemenPalsu.fokus, d.tombolBuka);
});

test("fokus terkunci: Tab di elemen terakhir ke pertama, Shift+Tab di pertama ke terakhir, dari luar masuk", () => {
  const d = buatDialog();
  d.tombolBuka.picu("click");
  ElemenPalsu.fokus = d.tombolTutup;
  const e1 = d.tekan("Tab");
  assert.equal(e1.dicegah, true);
  assert.equal(ElemenPalsu.fokus, d.input);
  const e2 = d.tekan("Tab", { shiftKey: true });
  assert.equal(e2.dicegah, true);
  assert.equal(ElemenPalsu.fokus, d.tombolTutup);
  ElemenPalsu.fokus = d.peta; // fokus lolos ke luar
  d.tekan("Tab");
  assert.equal(ElemenPalsu.fokus, d.input);
  ElemenPalsu.fokus = d.hapus;
  const e3 = d.tekan("Tab");
  assert.equal(e3.dicegah, false, "di tengah dibiarkan ke urutan Tab biasa");
});

test("bolehBuka false menahan pembukaan (mode pilih titik)", () => {
  const dokumen = buatDokumenPalsu();
  const el = (t) => dokumen.createElement(t);
  const dialog = el("div");
  const tombolBuka = el("button");
  const kendali = CariHp.pasang({
    dokumen, dialog, tombolBuka, tombolTutup: el("button"), input: el("input"),
    fokusan: () => [], lainnya: () => [], kataSekarang: () => "", hapusKata: () => {}, bolehBuka: () => false,
  });
  tombolBuka.picu("click");
  assert.equal(kendali.terbuka(), false);
  assert.equal(dialog.getAttribute("data-buka"), null);
});

// ---- Sambungan ke app.js ----

test("app.js: memilih baris menutup layar lalu memakai pilihDariDaftar (berujung di bukaGunung); instans id berbeda", () => {
  assert.match(app, /awalanId: "cari-hp-"/);
  assert.match(app, /saatPilih: \(g\) => \{\s*cariHp\.tutup\(false\);[^\n]*\s*pilihDariDaftar\(g\);\s*\}/);
  assert.match(app, /function pilihDariDaftar\(g, penuh = false\)[\s\S]*?bukaGunung\(t, penuh\);\s*\}/);
  // Data yang sama dengan marker, tanpa panggilan API baru.
  assert.match(app, /panelHp\.setData\(hasil\.gunung\)/);
  // Layar ditutup dan lapisan lain ditutup saat dibuka; di PC dialog tidak ada.
  assert.match(app, /cariHp\.tutup\(false\); \/\/ layar pencarian HP tidak ada di PC/);
  assert.match(app, /saatBuka: \(\) => \{\s*kendaliMenu\.tutupMenu\(false\);\s*kendaliMenu\.tutupSheet\(false\);\s*legenda\.tutup\(false\);/);
});

test("cari-hp.js dan sambungannya: tanpa storage, tanpa jaringan, tanpa innerHTML, tanpa em-dash, CRLF", () => {
  const kode = tanpaKomentar(mentah("cari-hp.js"));
  assert.doesNotMatch(kode, /localStorage|sessionStorage|indexedDB|document\.cookie|\bfetch\s*\(|XMLHttpRequest|sendBeacon/);
  assert.doesNotMatch(kode, /\binnerHTML\b|\bouterHTML\b|insertAdjacentHTML/);
  assert.ok(!mentah("cari-hp.js").includes(String.fromCharCode(0x2014)));
  assert.match(mentah("cari-hp.js"), /\r\n/);
  const bagianApp = app.slice(app.indexOf("const elCariHp"), app.indexOf("layarPc.addEventListener(\"change\""));
  assert.doesNotMatch(bagianApp, /localStorage|sessionStorage|fetch\s*\(/);
});

// ---- CSS ----

test("CSS: tombol pembuka di baris plakat (tepi + 144 + 8), hanya di bawah kondisi PC", () => {
  const b = isiLuar(".cari-buka");
  assert.match(b, /position: absolute/);
  assert.match(b, /top: var\(--tepi-atas\)/);
  assert.match(b, /left: calc\(var\(--tepi-kiri\) \+ var\(--lebar-plakat\) \+ var\(--jarak-8\)\)/);
  assert.match(isiPc(".cari-buka, .cari-hp"), /display: none/);
  assert.ok(!aturan(luarPc).some((a) => a.selektor === ".cari-buka, .cari-hp"), "display none hanya di blok PC");
});

test("CSS: dialog margin 16, radius 24, lapis dialog, tinggi dvh dengan cadangan vh", () => {
  const d = isiLuar(".cari-hp");
  assert.match(d, /top: var\(--tepi-atas\)/);
  assert.match(d, /right: var\(--tepi-kanan\)/);
  assert.match(d, /bottom: var\(--jarak-16\)/);
  assert.match(d, /left: var\(--tepi-kiri\)/);
  assert.match(d, /border-radius: var\(--radius-wadah\)/);
  assert.match(d, /background: var\(--warna-permukaan-dasar\)/);
  assert.match(d, /box-shadow: var\(--bayang-1\)/);
  assert.match(d, /z-index: var\(--z-dialog\)/);
  assert.match(d, /max-height: calc\(100vh - var\(--tepi-atas\) - var\(--jarak-16\)\); max-height: calc\(100dvh - var\(--tepi-atas\) - var\(--jarak-16\)\)/, "vh dulu, dvh menimpa");
  const z = (nama) => Number(css.match(new RegExp(`--z-${nama}:\\s*(\\d+)`))[1]);
  assert.ok(z("dialog") > z("popover") && z("popover") > z("sheet"), "di atas sheet gunung dan scrim");
  assert.match(isiLuar('[data-tier="penuh"] .cari-hp'), /var\(--bayang-2\)/);
  assert.match(isiLuar('[data-tier="hemat"] .cari-hp'), /var\(--bayang-hemat\)/);
});

test("CSS: animasi hanya transform (tanpa fade), token gerak sheet, mati di Hemat dan reduced motion", () => {
  const tutup = isiLuar(".cari-hp");
  const buka = isiLuar('.cari-hp[data-buka="true"]');
  assert.match(tutup, /translateY\(calc\(100% \+ var\(--jarak-16\)\)\)/, "tertutup: di bawah layar");
  assert.match(tutup, /visibility: hidden/);
  assert.match(tutup, /transition: transform var\(--gerak-sheet-tutup\) var\(--kurva-keluar\), visibility var\(--gerak-sheet-tutup\) step-end/);
  assert.match(buka, /transform: none/);
  assert.match(buka, /visibility: visible/);
  assert.match(buka, /transition: transform var\(--gerak-sheet\) var\(--kurva-standar\), visibility var\(--gerak-sheet\) step-start/);
  for (const isi of [tutup, buka]) {
    assert.doesNotMatch(isi, /opacity|animation/, "tanpa fade");
    const sifat = [...isi.matchAll(/transition:([^;]*);/g)][0][1].split(",").map((x) => x.trim().split(" ")[0]);
    assert.deepEqual(sifat, ["transform", "visibility"]);
  }
  // Hemat: tanpa animasi. Reduced motion: aturan sendiri dan aturan global.
  assert.match(isiLuar('[data-tier="hemat"] .cari-hp, [data-tier="hemat"] .cari-hp[data-buka="true"], [data-tier="hemat"] .cari-hp .cari-hp__tutup'), /transition: none/);
  const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(reduced, /\.cari-hp\[data-buka="true"\]\s*\{\s*transition: none/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{[^@]*transition:\s*none !important/);
  // Token gerak sheet: Hemat 200ms lewat token, reduced motion 0ms.
  const tokens = tanpaKomentar(baca("tokens.css"));
  assert.match(tokens, /--gerak-sheet-tutup:\s*200ms/);
  assert.match(tokens.slice(tokens.indexOf("@media (prefers-reduced-motion: reduce)")), /--gerak-sheet:\s*0ms[\s\S]*--gerak-sheet-tutup:\s*0ms/);
});

test("CSS: jarak dan ukuran aturan pencarian HP kelipatan 8 (kecuali garis 1px dan 2px)", () => {
  const dari = luarPc.indexOf(".cari-buka {");
  const sampai = luarPc.indexOf(".cari-hp__tutup:focus-visible");
  const aturanHp = aturan(luarPc.slice(dari, sampai)).filter((a) => /cari-/.test(a.selektor));
  assert.ok(aturanHp.length >= 5);
  for (const a of aturanHp) {
    for (const [, angka] of a.isi.matchAll(/(-?[\d.]+)px/g)) {
      const n = Math.abs(Number(angka));
      assert.ok(n === 0 || n === 1 || n === 2 || n % 8 === 0, `${a.selektor}: ${angka}px bukan kelipatan 8`);
    }
  }
});

test("CSS: toast dan petunjuk titik memakai variabel lebar panel terpakai (tidak lagi left 440 tetap)", () => {
  const aturanBlok = aturan(blokPc);
  const lapisan = aturanBlok.find((a) => a.selektor === ".toast, .petunjuk-titik");
  assert.ok(lapisan, "toast dan petunjuk satu aturan di blok PC");
  assert.match(lapisan.isi, /transform: translateX\(calc\(var\(--lebar-panel-terpakai\) \/ 2\)\)/);
  assert.match(lapisan.isi, /transition: transform var\(--gerak-panel\) var\(--kurva-standar\)/);
  assert.doesNotMatch(lapisan.isi, /opacity|left|right/);
  // Tidak ada lagi left 440 tetap untuk toast dan petunjuk di blok PC.
  for (const a of aturanBlok) {
    if (/\.toast|\.petunjuk-titik/.test(a.selektor)) assert.doesNotMatch(a.isi, /left:/, `${a.selektor} tidak boleh left tetap`);
  }
  // Dasarnya simetris (tengah layar penuh), sama dengan bar fitur.
  for (const s of [".toast", ".petunjuk-titik"]) {
    const dasar = isiLuar(s);
    assert.match(dasar, /left: var\(--tepi-kiri\); right: var\(--tepi-kanan\)/);
    assert.match(dasar, /margin: 0 auto/);
    assert.match(dasar, /max-width: var\(--lebar-panel\)/);
  }
  // Gerak panel 0ms di Hemat dan reduced motion (token), jadi toast ikut diam.
  const tokens = tanpaKomentar(baca("tokens.css"));
  assert.match(tokens, /--gerak-panel:\s*0ms/);
});

test("sw.js: cari-hp.js masuk app shell dan versi naik ke 14", () => {
  const sw = require("../public/sw");
  assert.ok(sw.ASET_SHELL.includes("/cari-hp.js"));
  assert.ok(Number(sw.VERSI) >= 14, "versi service worker harus naik");
});
