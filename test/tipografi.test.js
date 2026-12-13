// Tes kelas tipografi (public/tipografi.css, DESIGN v1.1 bagian 4.3 dan 4.4).
// Nilai di bawah disalin dari tabel dokumen (dalam px), lalu dicocokkan
// dengan CSS yang memakai rem (1rem = 16px).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const PUBLIC = path.join(__dirname, "..", "public");
const CSS = fs.readFileSync(path.join(PUBLIC, "tipografi.css"), "utf8").replace(/\r/g, "");
const TOKENS = fs.readFileSync(path.join(PUBLIC, "tokens.css"), "utf8");
const bersih = CSS.replace(/\/\*[\s\S]*?\*\//g, "");

// Tabel 4.3 (basis 360): [ukuran, line-height, bobot, letter-spacing]
const TABEL_43 = {
  "t-tampilan": [32, 40, 800, "-0.02em"],
  "t-halaman": [32, 40, 800, "-0.02em"], // U9: judul detail, tetap 32/40 di semua lebar (tidak ada di tabel 4.4)
  "t-judul": [24, 32, 800, "-0.015em"],
  "t-subjudul": [18, 24, 800, "-0.005em"],
  "t-isi": [16, 24, 400, "0"],
  "t-isi-tebal": [16, 24, 600, "0"],
  "t-kecil": [14, 24, 400, "0"],
  "t-label": [14, 16, 600, "0.005em"],
  "t-catatan": [12, 16, 400, "0.01em"],
  "t-catatan-tebal": [12, 16, 600, "0.01em"],
  "t-catatan-tetap": [12, 16, 400, "0.01em"], // U6: tetap di 768+ (jumlah di legenda terbuka)
  "t-kapital": [12, 16, 800, "0.08em"],
  "t-angka": [12, 16, 800, "0"],
  "t-angka-tebal": [12, 16, 600, "0"],
  "t-angka-besar": [24, 32, 800, "-0.01em"],
};

// Tabel 4.4: hanya baris yang beda dari basis 360. [ukuran, line-height]
// t-catatan-tebal di 768 tidak ada di tabel 4.4 (celah dokumen), ditambah supaya baris 1
// strip sumber (8.7) sama besar dengan baris lain (14/24).
const TABEL_44 = {
  "max-width: 359.98px": { "t-tampilan": [28, 32], "t-judul": [20, 24], "t-subjudul": [16, 24] },
  "min-width: 768px": { "t-tampilan": [40, 48], "t-catatan": [14, 24], "t-catatan-tebal": [14, 24] },
  "min-width: 1280px": { "t-judul": [28, 32], "t-subjudul": [20, 24] },
};

// Pisahkan aturan di luar @media dan di dalam tiap @media.
function pisahMedia(teks) {
  const media = {};
  let dasar = teks;
  for (const m of teks.matchAll(/@media\s*\(([^)]+)\)\s*\{((?:[^{}]*\{[^}]*\})*)\s*\}/g)) {
    media[m[1].trim()] = m[2];
    dasar = dasar.replace(m[0], "");
  }
  return { dasar, media };
}

// Ambil deklarasi untuk satu kelas (gabungan semua blok yang menyebut kelas itu sendirian).
function aturan(teks, kelas) {
  const hasil = {};
  const re = new RegExp(`(?:^|\\})\\s*\\.${kelas}\\s*\\{([^}]*)\\}`, "g");
  for (const m of teks.matchAll(re)) {
    for (const d of m[1].split(";")) {
      const i = d.indexOf(":");
      if (i > 0) hasil[d.slice(0, i).trim()] = d.slice(i + 1).trim();
    }
  }
  return hasil;
}

const BOBOT = Object.fromEntries(
  [...TOKENS.matchAll(/--(bobot-[a-z]+):\s*(\d+)/g)].map((m) => [m[1], Number(m[2])]),
);
function bobot(nilai) {
  const v = /var\(--(bobot-[a-z]+)\)/.exec(nilai);
  return v ? BOBOT[v[1]] : Number(nilai);
}
function px(nilai) {
  const m = /^([\d.]+)rem$/.exec(nilai);
  assert.ok(m, `nilai ${nilai} harus dalam rem`);
  return Number(m[1]) * 16;
}

const { dasar, media } = pisahMedia(bersih);

test("tipografi: 12 kelas ada dengan nilai tabel 4.3 (basis 360)", () => {
  for (const [kelas, [ukuran, lh, b, ls]] of Object.entries(TABEL_43)) {
    const a = aturan(dasar, kelas);
    assert.equal(px(a["font-size"]), ukuran, `${kelas} font-size`);
    assert.equal(px(a["line-height"]), lh, `${kelas} line-height`);
    assert.equal(bobot(a["font-weight"]), b, `${kelas} font-weight`);
    assert.equal(a["letter-spacing"], ls, `${kelas} letter-spacing`);
  }
});

test("tipografi: penyesuaian lebar 320, 768, 1280 sesuai tabel 4.4", () => {
  assert.deepEqual(Object.keys(media).sort(), Object.keys(TABEL_44).sort());
  for (const [query, isi] of Object.entries(TABEL_44)) {
    for (const [kelas, [ukuran, lh]] of Object.entries(isi)) {
      const a = aturan(media[query], kelas);
      assert.equal(px(a["font-size"]), ukuran, `${kelas} font-size di ${query}`);
      assert.equal(px(a["line-height"]), lh, `${kelas} line-height di ${query}`);
    }
    const disebut = [...media[query].matchAll(/\.(t-[a-z-]+)\s*\{/g)].map((m) => m[1]).sort();
    assert.deepEqual(disebut, Object.keys(isi).sort(), `hanya kelas di tabel 4.4 yang berubah di ${query}`);
  }
});

test("tipografi: ukuran dan line-height dalam rem, letter-spacing dalam em atau 0", () => {
  for (const m of bersih.matchAll(/(font-size|line-height):\s*([^;]+);/g)) {
    assert.match(m[2].trim(), /^[\d.]+rem$/, `${m[1]} ${m[2]} harus rem`);
  }
  for (const m of bersih.matchAll(/letter-spacing:\s*([^;]+);/g)) {
    assert.match(m[1].trim(), /^(0|-?[\d.]+em)$/);
  }
});

test("tipografi: kapital memakai huruf besar, angka memakai tabular-nums, semua kelas margin 0", () => {
  assert.equal(aturan(dasar, "t-kapital")["text-transform"], "uppercase");
  assert.equal(aturan(dasar, "t-angka")["font-variant-numeric"], "tabular-nums");
  assert.equal(aturan(dasar, "t-angka-besar")["font-variant-numeric"], "tabular-nums");
  const grup = /((?:\.t-[a-z-]+\s*,\s*)+\.t-[a-z-]+)\s*\{\s*margin:\s*0;\s*\}/.exec(dasar);
  assert.ok(grup, "harus ada aturan margin 0 bersama");
  const kelasMargin = grup[1].split(",").map((s) => s.trim().slice(1)).sort();
  assert.deepEqual(kelasMargin, Object.keys(TABEL_43).sort());
});

test("tipografi: isi tidak pernah di bawah 16px di lebar mana pun", () => {
  for (const kelas of ["t-isi", "t-isi-tebal"]) {
    for (const teks of [dasar, ...Object.values(media)]) {
      const a = aturan(teks, kelas);
      if (a["font-size"]) assert.ok(px(a["font-size"]) >= 16, `${kelas} di bawah 16px`);
    }
  }
});

test("tipografi: tanpa em-dash, dimuat setelah tokens.css dan sebelum style.css", () => {
  assert.ok(!CSS.includes(String.fromCharCode(0x2014)), "tipografi.css memuat em-dash");
  const html = fs.readFileSync(path.join(PUBLIC, "index.html"), "utf8");
  const link = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);
  const i = (n) => link.findIndex((h) => h.endsWith(n));
  assert.ok(i("tokens.css") >= 0 && i("tipografi.css") >= 0 && i("style.css") >= 0);
  assert.ok(i("tokens.css") < i("tipografi.css") && i("tipografi.css") < i("style.css"));
});

// ---- Pemasangan kelas ke elemen (P0 langkah 4b) ----

const STYLE = fs.readFileSync(path.join(PUBLIC, "style.css"), "utf8").replace(/\r/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
const bacaPublik = (n) => fs.readFileSync(path.join(PUBLIC, n), "utf8");

// Kelas elemen -> kelas .t-* yang dipasang (sumber markup).
const PASANGAN = [
  ["tampilan.js", "legenda__nama", "t-label"],
  ["tampilan.js", "legenda__jumlah", "t-catatan-tetap"],
  ["tampilan.js", "legenda__label", "t-kapital"],
  ["tampilan.js", "legenda__romawi", "t-angka"],
  // Sejak P0 langkah 11a popup diganti sheet gunung (sheet.js).
  ["sheet.js", "papan-status__level", "t-subjudul"],
  ["sheet.js", "papan-status__waktu", "t-catatan"],
  ["sheet.js", "sheet-gunung__langkah", "t-kecil"],
  ["sheet.js", "sheet-gunung__kelompok", "t-kapital"],
  ["sheet.js", "baris-data__label", "t-kecil"],
  ["sheet.js", "baris-data__nilai", "t-isi-tebal"],
  ["tampilan.js", "label-nama", "t-catatan-tebal"],
  ["menu.js", "sheet-judul", "t-judul"],
  ["menu.js", "menu-utilitas-label", "t-isi"],
  ["menu.js", "menu-utilitas-nilai", "t-catatan"],
  ["menu.js", "lisensi-penafian", "t-isi"],
  ["menu.js", "lisensi-nama", "t-isi"],
  ["menu.js", "lisensi-rinci", "t-kecil"],
];

test("tipografi: elemen memakai kelas .t-* dan style.css tidak lagi mengatur ukuran atau bobotnya", () => {
  for (const [berkas, kelas, t] of PASANGAN) {
    assert.ok(bacaPublik(berkas).includes(`${kelas} ${t}`), `${kelas} di ${berkas} harus memakai ${t}`);
    const utama = kelas.split(" ").pop();
    for (const m of STYLE.matchAll(new RegExp(`(?:^|\\})([^{}]*\\.${utama}\\b[^{}]*)\\{([^}]*)\\}`, "g"))) {
      assert.doesNotMatch(m[2], /font-size|font-weight|line-height|letter-spacing|font:\s*\d/, `${m[1].trim()} masih mengatur teks`);
    }
  }
  // Judul sheet: ringkas 24/32 (8.8), penuh 32/40 (4.3). Tile papan status: angka besar 24/32.
  const sheet = bacaPublik("sheet.js");
  assert.match(sheet, /buatJudul\(dokumen, g, "t-judul"\)/);
  // Detail penuh (U9): judul t-halaman 32/40 di HP dan di panel PC (id judul beda), subjudul t-kecil di keduanya.
  assert.match(sheet, /buatJudul\(dokumen, g, "t-halaman", diPanel \? ID_JUDUL_PANEL : ID_JUDUL\)/);
  assert.doesNotMatch(sheet, /buatJudul\(dokumen, g, "t-tampilan"/);
  assert.match(sheet, /buatWilayah\(dokumen, g, kelasTeks = "t-catatan", opsi\)/);
  assert.match(sheet, /buatWilayah\(dokumen, g, "t-kecil", \{ tanpaKetinggian: true \}\)/);
  assert.match(sheet, /"papan-status__tile papan-status__tile--" \+ g\.level \+ " t-angka-besar"/);
});

test("tipografi: angka di marker dan klaster memakai .t-angka, tanpa bobot 500 atau 700 selain tulisan LOKA", () => {
  const tampilan = bacaPublik("tampilan.js");
  assert.doesNotMatch(tampilan, /"penanda /, "lingkaran penanda popup sudah dihapus (P0 langkah 11a)");
  assert.match(tampilan, /"marker-gunung__romawi t-angka"/, "romawi di marker puncak");
  assert.match(tampilan, /"klaster__jumlah t-angka"/, "jumlah di klaster");
  const tanpaPengecualian = STYLE.replace(/\.merek\s*\{[^}]*\}/, "").replace(/@font-face\s*\{[^}]*\}/g, "");
  assert.doesNotMatch(tanpaPengecualian, /font(?:-weight)?:\s*(?:500|700)\b/);
  assert.doesNotMatch(STYLE, /\.penanda[^{]*\{[^}]*font-size/, "ukuran angka penanda dari .t-angka");
});
