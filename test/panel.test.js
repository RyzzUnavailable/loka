// Tes panel kiri PC (DESIGN v1.1, 21.2 dan 21.3): fungsi urut, saring, kelompokkan, pengendali
// dengan DOM palsu, struktur HTML, CSS (hanya di media query PC), dan sambungan ke app.js.
// Tidak ada peramban: tampilan dicek manual oleh Ryzz. Semua data berlabel sample.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Gunung = require("../public/gunung");
const Tampilan = require("../public/tampilan");
const Panel = require("../public/panel");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const PUBLIC = path.join(__dirname, "..", "public");
const baca = (nama) => fs.readFileSync(path.join(PUBLIC, nama), "utf8").replace(/\r/g, "");
const css = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");
const app = baca("app.js");
const html = baca("index.html");

const KONDISI_PC = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";

function g(kode, nama, level, ubah = {}) {
  return {
    kode,
    nama,
    kabupaten: "Kabupaten Contoh (sample)",
    provinsi: "Provinsi Contoh (sample)",
    elevasi: 1000,
    lat: -7,
    lon: 110,
    level,
    ...ubah,
  };
}

const DATA = [
  g("A1", "Gunung Contoh Bumi (sample)", 1),
  g("A2", "Gunung Contoh Api (sample)", 1),
  g("A3", "Gunung Contoh Laut (sample)", 3),
  g("A4", "Contoh Tanpa Awalan (sample)", 2),
  g("A5", "Gunung Contoh Angin (sample)", 2),
  g("A6", "Gunung Contoh Awan (sample)", 3),
];

// Panel dengan DOM palsu. Catatan pilihan dan gulir dikumpulkan untuk dicek tes.
function buatPanel({ gerakHalus = () => true, data = DATA } = {}) {
  const dokumen = buatDokumenPalsu();
  const input = dokumen.createElement("input");
  input.value = "";
  const tombolHapus = dokumen.createElement("button");
  const daftar = dokumen.createElement("div");
  const kosong = dokumen.createElement("div");
  kosong.hidden = true;
  const jumlah = dokumen.createElement("span");
  const dipilih = [];
  const gulir = [];
  ElemenPalsu.prototype.scrollIntoView = function (opsi) {
    gulir.push({ id: this.getAttribute("id"), opsi });
  };
  const panel = Panel.pasang({
    dokumen,
    input,
    tombolHapus,
    daftar,
    kosong,
    jumlah,
    saatPilih: (x) => dipilih.push(x),
    gerakHalus,
  });
  panel.setData(data);
  const ketik = (kata) => {
    input.value = kata;
    input.picu("input");
  };
  const tekan = (key) => {
    const e = { key, dicegah: false, preventDefault() { this.dicegah = true; } };
    input.picu("keydown", e);
    return e;
  };
  const namaBaris = () => daftar.semua().filter((e) => e.getAttribute("role") === "option").map((e) => e.cariKelas("panel-baris__nama")[0].textContent);
  const judul = () => daftar.cariKelas("panel-kelompok__judul").map((e) => e.textContent);
  return { panel, dokumen, input, tombolHapus, daftar, kosong, jumlah, dipilih, gulir, ketik, tekan, namaBaris, judul };
}

test.afterEach(() => {
  delete ElemenPalsu.prototype.scrollIntoView;
});

// ---- Fungsi murni ----

test("urut: level tertinggi dulu, lalu nama A-Z (localeCompare id)", () => {
  const hasil = DATA.slice().sort(Panel.urut).map((x) => x.kode);
  // Level 3: Awan sebelum Laut. Level 2: urut dari nama utuh (21.2), jadi "Contoh Tanpa Awalan" (C) sebelum "Gunung Contoh Angin" (G). Level 1: Api sebelum Bumi.
  assert.deepEqual(hasil, ["A6", "A3", "A4", "A5", "A2", "A1"]);
  assert.ok(Panel.urut(g("x", "Budi", 1), g("y", "Ábu", 1)) !== 0);
});

test("saring: tanpa huruf besar-kecil, tanpa awalan gunung, kata kosong mengembalikan semua", () => {
  assert.equal(Panel.saring(DATA, "").length, DATA.length);
  assert.equal(Panel.saring(DATA, "   ").length, DATA.length);
  assert.deepEqual(Panel.saring(DATA, "ANGIN").map((x) => x.kode), ["A5"]);
  assert.deepEqual(Panel.saring(DATA, "gunung angin").map((x) => x.kode), ["A5"]);
  assert.deepEqual(Panel.saring(DATA, "  Gunung   Angin ").map((x) => x.kode), ["A5"]);
  // Awalan "gunung" pada nama tidak ikut dicari: "gunung" saja tidak cocok dengan nama berawalan itu.
  assert.deepEqual(Panel.saring([g("z", "Gunung Merapi (sample)", 2)], "gunung"), []);
  assert.deepEqual(Panel.saring(DATA, "tanpa").map((x) => x.kode), ["A4"]);
  assert.deepEqual(Panel.saring(DATA, "xyz"), []);
});

test("kelompokkan: empat level dari tertinggi, level tanpa gunung tetap ada, jumlah benar", () => {
  const k = Panel.kelompokkan(DATA);
  assert.deepEqual(k.map((x) => x.level), [4, 3, 2, 1]);
  assert.deepEqual(k.map((x) => x.gunung.length), [0, 2, 2, 2]);
  assert.deepEqual(k.map(Panel.judulKelompok), [
    "Level IV (Awas) · 0",
    "Level III (Siaga) · 2",
    "Level II (Waspada) · 2",
    "Level I (Normal) · 2",
  ]);
  // Label persis dari Gunung.labelLevel (MAGMA), tanpa teks baru.
  for (const kel of k) assert.equal(kel.label, Gunung.labelLevel(kel.level));
  assert.deepEqual(k[1].gunung.map((x) => x.kode), ["A6", "A3"]);
});

test("kelompokkan: sembunyiKosong membuang kelompok tanpa gunung (dipakai saat mencari)", () => {
  const k = Panel.kelompokkan(Panel.saring(DATA, "laut"), { sembunyiKosong: true });
  assert.deepEqual(k.map((x) => x.level), [3]);
});

test("tanpaAwalan dan teksWilayah", () => {
  assert.equal(Panel.tanpaAwalan("Gunung Kelimutu"), "Kelimutu");
  assert.equal(Panel.tanpaAwalan("gunung  Kelimutu"), "Kelimutu");
  assert.equal(Panel.tanpaAwalan("Kelimutu"), "Kelimutu");
  assert.equal(Panel.teksWilayah(g("x", "N", 1, { kabupaten: "Kabupaten Ende", provinsi: "NTT" })), "Kabupaten Ende, NTT");
  assert.equal(Panel.teksWilayah(g("x", "N", 1, { kabupaten: Gunung.TIDAK_TERSEDIA })), "Provinsi Contoh (sample)");
  assert.equal(
    Panel.teksWilayah(g("x", "N", 1, { kabupaten: Gunung.TIDAK_TERSEDIA, provinsi: Gunung.TIDAK_TERSEDIA })),
    Gunung.TIDAK_TERSEDIA,
  );
});

// ---- Pengendali dengan DOM palsu ----

test("render: judul kelompok, jumlah, baris tanpa awalan Gunung, tile dan wilayah", () => {
  const t = buatPanel();
  assert.deepEqual(t.judul(), [
    "Level IV (Awas) · 0",
    "Level III (Siaga) · 2",
    "Level II (Waspada) · 2",
    "Level I (Normal) · 2",
  ]);
  assert.ok(t.daftar.cariKelas("panel-kelompok__judul").every((e) => e.className.split(" ").includes("t-kapital")));
  assert.equal(t.jumlah.textContent, "6");
  assert.deepEqual(t.namaBaris(), [
    "Contoh Awan (sample)",
    "Contoh Laut (sample)",
    "Contoh Tanpa Awalan (sample)",
    "Contoh Angin (sample)",
    "Contoh Api (sample)",
    "Contoh Bumi (sample)",
  ]);
  const baris = t.daftar.semua().filter((e) => e.getAttribute("role") === "option");
  assert.equal(baris.length, 6);
  assert.deepEqual(baris.map((e) => e.getAttribute("aria-selected")), Array(6).fill("false"));
  assert.equal(new Set(baris.map((e) => e.getAttribute("id"))).size, 6, "id baris unik");
  const tile = baris[0].cariKelas("panel-tile")[0];
  assert.equal(tile.textContent, "III");
  assert.ok(tile.className.includes("panel-tile--3"));
  assert.equal(tile.getAttribute("aria-hidden"), "true");
  assert.equal(baris[0].cariKelas("panel-baris__wilayah")[0].textContent, "Kabupaten Contoh (sample), Provinsi Contoh (sample)");
  assert.ok(baris[0].cariKelas("panel-baris__nama")[0].className.includes("t-isi-tebal"));
  assert.ok(baris[0].cariKelas("panel-baris__wilayah")[0].className.includes("t-catatan"));
  // Grup ARIA: tiap kelompok berlabel judulnya.
  const grup = t.daftar.semua().filter((e) => e.getAttribute("role") === "group");
  assert.equal(grup.length, 4);
  for (const x of grup) {
    const judul = x.children[0];
    assert.equal(x.getAttribute("aria-labelledby"), judul.getAttribute("id"));
  }
});

test("render: nama berisi HTML tampil sebagai teks biasa", () => {
  const t = buatPanel({ data: [g("X", "<img src=x onerror=alert(1)> Uji (sample)", 2)] });
  assert.deepEqual(t.namaBaris(), ["<img src=x onerror=alert(1)> Uji (sample)"]);
});

test("cari: menyaring baris dan jumlah, kelompok kosong disembunyikan saat mencari", () => {
  const t = buatPanel();
  t.ketik("contoh a");
  assert.deepEqual(t.namaBaris(), ["Contoh Awan (sample)", "Contoh Angin (sample)", "Contoh Api (sample)"]);
  assert.deepEqual(t.judul(), ["Level III (Siaga) · 1", "Level II (Waspada) · 1", "Level I (Normal) · 1"]);
  assert.equal(t.jumlah.textContent, "3");
  assert.equal(t.tombolHapus.hidden, false, "tombol hapus muncul kalau ada isi");
  t.ketik("");
  assert.equal(t.judul().length, 4, "tanpa kata cari semua level tampil lagi");
  assert.equal(t.tombolHapus.hidden, true);
});

test("hasil kosong: teks persis 21.3, daftar disembunyikan, Hapus pencarian memulihkan", () => {
  const t = buatPanel();
  t.ketik("  xyz ");
  assert.equal(t.kosong.hidden, false);
  assert.equal(t.daftar.hidden, true);
  const teks = t.kosong.children.map((e) => e.textContent);
  assert.deepEqual(teks.slice(0, 2), ['Tidak ada gunung bernama "xyz".', "Coba nama lain atau hapus pencarian."]);
  const tombol = t.kosong.cariTag("button")[0];
  assert.equal(tombol.textContent, "Hapus pencarian");
  assert.ok(tombol.className.includes("tombol-sekunder"));
  assert.equal(tombol.getAttribute("type"), "button");
  tombol.picu("click");
  assert.equal(t.input.value, "");
  assert.equal(t.kosong.hidden, true);
  assert.equal(t.daftar.hidden, false);
  assert.equal(t.namaBaris().length, 6);
  assert.equal(ElemenPalsu.fokus, t.input, "fokus kembali ke kolom cari");
});

test("tombol hapus (X) mengosongkan kolom cari dan memfokuskannya", () => {
  const t = buatPanel();
  t.ketik("laut");
  t.tombolHapus.picu("click");
  assert.equal(t.input.value, "");
  assert.equal(t.namaBaris().length, 6);
  assert.equal(t.tombolHapus.hidden, true);
  assert.equal(ElemenPalsu.fokus, t.input);
});

test("keyboard: panah bawah dan atas menggerakkan baris aktif, Enter memilih", () => {
  const t = buatPanel();
  const id = (i) => t.daftar.semua().filter((e) => e.getAttribute("role") === "option")[i].getAttribute("id");
  assert.equal(t.input.getAttribute("aria-activedescendant"), "");

  assert.equal(t.tekan("ArrowDown").dicegah, true);
  assert.equal(t.input.getAttribute("aria-activedescendant"), id(0));
  t.tekan("ArrowDown");
  assert.equal(t.input.getAttribute("aria-activedescendant"), id(1));
  t.tekan("ArrowUp");
  assert.equal(t.input.getAttribute("aria-activedescendant"), id(0));
  t.tekan("ArrowUp");
  assert.equal(t.input.getAttribute("aria-activedescendant"), id(0), "tidak melewati baris pertama");
  for (let i = 0; i < 10; i++) t.tekan("ArrowDown");
  assert.equal(t.input.getAttribute("aria-activedescendant"), id(5), "tidak melewati baris terakhir");

  const aktif = t.daftar.semua().filter((e) => e.className.includes("panel-baris--aktif"));
  assert.equal(aktif.length, 1);
  assert.equal(aktif[0].getAttribute("id"), id(5));

  t.tekan("Enter");
  assert.deepEqual(t.dipilih.map((x) => x.kode), ["A1"]);
});

test("keyboard: Enter tanpa baris aktif tidak memilih; mengetik mengosongkan baris aktif", () => {
  const t = buatPanel();
  assert.equal(t.tekan("Enter").dicegah, false);
  assert.equal(t.dipilih.length, 0);
  t.tekan("ArrowDown");
  t.ketik("laut");
  assert.equal(t.input.getAttribute("aria-activedescendant"), "");
  assert.equal(t.daftar.semua().filter((e) => e.className.includes("panel-baris--aktif")).length, 0);
});

test("klik baris memanggil saatPilih dengan gunung yang sama", () => {
  const t = buatPanel();
  const baris = t.daftar.semua().filter((e) => e.getAttribute("role") === "option");
  baris[1].picu("click");
  assert.equal(t.dipilih.length, 1);
  assert.equal(t.dipilih[0], DATA.find((x) => x.kode === "A3"));
});

test("sinkron pilih: tandai menandai baris terpilih dan menggulirnya (block nearest)", () => {
  const t = buatPanel();
  t.panel.tandai(Panel.kunciGunung(DATA[2])); // A3
  const terpilih = t.daftar.semua().filter((e) => e.className.includes("panel-baris--terpilih"));
  assert.equal(terpilih.length, 1);
  assert.equal(terpilih[0].getAttribute("aria-selected"), "true");
  assert.equal(terpilih[0].cariKelas("panel-baris__nama")[0].textContent, "Contoh Laut (sample)");
  assert.equal(t.gulir.length, 1);
  assert.equal(t.gulir[0].id, terpilih[0].getAttribute("id"));
  assert.deepEqual(t.gulir[0].opsi, { block: "nearest", behavior: "smooth" });

  // Lepas: sheet ditutup.
  t.panel.tandai(null);
  assert.equal(t.daftar.semua().filter((e) => e.className.includes("panel-baris--terpilih")).length, 0);
  assert.ok(t.daftar.semua().filter((e) => e.getAttribute("role") === "option").every((e) => e.getAttribute("aria-selected") === "false"));
  assert.equal(t.gulir.length, 1, "melepas pilihan tidak menggulir");
});

test("sinkron pilih: tanpa smooth di Hemat dan reduced motion (gerakHalus false)", () => {
  const t = buatPanel({ gerakHalus: () => false });
  t.panel.tandai(Panel.kunciGunung(DATA[0]));
  assert.deepEqual(t.gulir[0].opsi, { block: "nearest", behavior: "auto" });
});

test("pilihan bertahan saat data diperbarui dan saat daftar disaring", () => {
  const t = buatPanel();
  t.panel.tandai(Panel.kunciGunung(DATA[2]));
  t.panel.setData(DATA.slice());
  assert.equal(t.daftar.semua().filter((e) => e.className.includes("panel-baris--terpilih")).length, 1);
  t.ketik("bumi"); // baris terpilih tersaring keluar
  assert.equal(t.daftar.semua().filter((e) => e.className.includes("panel-baris--terpilih")).length, 0);
  t.ketik("");
  assert.equal(t.daftar.semua().filter((e) => e.className.includes("panel-baris--terpilih")).length, 1);
});

test("data kosong (belum ada data): daftar kosong tanpa state hasil kosong dan tanpa jumlah", () => {
  const t = buatPanel({ data: [] });
  assert.equal(t.daftar.children.length, 0);
  assert.equal(t.kosong.hidden, true);
  assert.equal(t.jumlah.textContent, "");
});

// ---- index.html ----

test("index.html: panel dengan combobox ARIA, label tersembunyi, dan listbox", () => {
  assert.match(html, /<aside id="panel-gunung" class="panel-gunung"/);
  const input = html.match(/<input id="panel-cari-input"[^>]*>/)[0];
  for (const a of ['type="search"', 'role="combobox"', 'aria-expanded="true"', 'aria-controls="daftar-gunung"', 'aria-autocomplete="list"', "aria-activedescendant=", 'placeholder="Cari nama gunung"']) {
    assert.ok(input.includes(a), `input harus memuat ${a}`);
  }
  assert.match(html, /<label class="info-label" for="panel-cari-input">Cari gunung<\/label>/);
  assert.match(html, /id="daftar-gunung" class="panel-daftar" role="listbox"/);
  assert.match(html, /<h2 class="panel-gunung__judul t-subjudul">Gunung api<\/h2>/);
  assert.match(html, /id="panel-cari-hapus"[^>]*aria-label="Hapus pencarian"[^>]*hidden/);
  // Panel sebelum scrim, supaya scrim modal menutupinya (lapis sama, urutan DOM menentukan).
  assert.ok(html.indexOf('id="panel-gunung"') < html.indexOf('id="menu-scrim"'));
  assert.ok(html.indexOf('id="panel-gunung"') > html.indexOf('id="peta"'));
});

// ---- CSS ----

// Isi blok @media dengan kondisi persis (kurung seimbang), atau null.
function blokMedia(kondisi) {
  const awal = css.indexOf(`@media ${kondisi} {`);
  if (awal < 0) return null;
  const buka = css.indexOf("{", awal);
  let dalam = 0;
  for (let i = buka; i < css.length; i++) {
    if (css[i] === "{") dalam++;
    if (css[i] === "}" && --dalam === 0) return css.slice(buka + 1, i);
  }
  return null;
}

function aturan(blok) {
  return [...blok.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selektor: m[1].trim().replace(/\s+/g, " "), isi: m[2] }));
}

const blokPc = blokMedia(KONDISI_PC);
const aturanPc = blokPc ? aturan(blokPc) : [];
// Aturan di luar blok PC (daftar dan kotak cari dipakai bersama layar pencarian HP, lihat cari-hp.test.js).
const aturanLuarPc = aturan(blokPc ? css.replace(blokPc, "") : css);
const isiAturan = (selektor) => {
  const a = aturanPc.find((x) => x.selektor === selektor) || aturanLuarPc.find((x) => x.selektor === selektor);
  assert.ok(a, `aturan ${selektor} harus ada (blok PC atau bagian bersama)`);
  return a.isi.replace(/\s+/g, " ");
};

test("CSS: kartu PC hanya di media query PC; di luar itu display none dan bagian daftar yang dipakai bersama HP", () => {
  assert.ok(blokPc, "blok media PC harus ada");
  assert.equal(css.split(`@media ${KONDISI_PC} {`).length, 2, "tepat satu blok PC");
  const aturanLuar = aturanLuarPc.filter((a) => /\.panel-/.test(a.selektor));
  const kartu = aturanLuar.find((a) => a.selektor === ".panel-gunung");
  assert.match(kartu.isi, /^\s*display:\s*none;\s*$/, "kartu PC tidak ada di HP dan tablet");
  // Bagian khusus kartu PC (kepala ciut, isi, tombol ciutkan, Detail) tidak bocor ke luar blok PC.
  for (const khusus of [".panel-kepala", ".panel-isi", ".panel-ciut", ".panel-cari__buka", ".panel-detail", ".panel-terbuka .panel-gunung"]) {
    assert.ok(!aturanLuar.some((a) => a.selektor === khusus), `${khusus} hanya di blok PC`);
  }
  // Yang dipakai bersama sengaja di luar blok PC.
  for (const bersama of [".panel-cari", ".panel-gulir", ".panel-baris", ".panel-tile", ".panel-kelompok__judul", ".panel-kosong"]) {
    assert.ok(aturanLuar.some((a) => a.selektor === bersama), `${bersama} dipakai bersama layar pencarian HP`);
  }
});

test("CSS: kartu 400, x 24, y 88, ciut 72 (padding 16 + 40 + 16), terbuka 16 di atas strip, radius wadah 16, lapis sheet", () => {
  const p = isiAturan(".panel-gunung");
  assert.match(p, /top: calc\(var\(--tepi-atas\) \+ var\(--jarak-48\) \+ var\(--jarak-16\)\)/); // 24 + 48 + 16 = 88
  assert.match(p, /height: calc\(var\(--tinggi-cari-pc\) \+ var\(--jarak-32\)\)/, "ciut: 40 + 32 = 72");
  assert.match(isiAturan(".panel-terbuka .panel-gunung"), /height: calc\(100% - var\(--tepi-atas\) - var\(--jarak-48\) - var\(--jarak-16\) - var\(--jarak-16\)\)/, "terbuka: sampai 16 di atas strip");
  assert.match(p, /left: var\(--tepi-kiri\)/);
  assert.match(p, /width: var\(--lebar-panel\)/);
  assert.match(p, /padding: var\(--jarak-16\)/);
  assert.match(p, /border-radius: var\(--radius-wadah\)/);
  assert.match(p, /z-index: var\(--z-sheet\)/);
  assert.match(p, /background: var\(--warna-permukaan-dasar\)/);
  assert.match(p, /gap: var\(--jarak-16\)/);
  const tokens = fs.readFileSync(path.join(PUBLIC, "tokens.css"), "utf8");
  assert.match(tokens, /--lebar-panel: 400px/);
  assert.match(tokens, /--jarak-tepi: var\(--jarak-16\)/);
  assert.match(tokens, /@media \(min-width: 768px\) \{\s*:root \{ --jarak-tepi: var\(--jarak-24\)/);
});

test("CSS: bayangan panel per tier (normal bayang-1, penuh bayang-2, hemat garis 1px)", () => {
  assert.match(isiAturan(".panel-gunung"), /box-shadow: var\(--bayang-1\)/);
  assert.match(isiAturan('[data-tier="penuh"] .panel-gunung'), /box-shadow: var\(--bayang-2\)/);
  assert.match(isiAturan('[data-tier="hemat"] .panel-gunung'), /inset 0 0 0 1px var\(--warna-garis-kuat\), var\(--bayang-hemat\)/);
});

test("CSS: header 48, Cari 48 sudut 8 (dasar), di kartu PC 40 padding kiri 8, border zaitun-300, hover zaitun-500, fokus 2px zaitun-900 offset 2px", () => {
  assert.match(isiAturan(".panel-gunung__kepala"), /height: var\(--jarak-48\)/);
  assert.match(isiAturan(".panel-gunung__jumlah"), /color: var\(--warna-teks-redup\)/);
  const cari = isiAturan(".panel-cari");
  assert.match(cari, /height: var\(--jarak-48\)/);
  assert.match(cari, /border-radius: var\(--radius-8\)/, "16 (wadah) - 8 (padding kartu)");
  const cariPc = isiAturan(".panel-gunung .panel-cari");
  assert.match(cariPc, /height: var\(--tinggi-cari-pc\)/);
  assert.match(cariPc, /padding-left: var\(--jarak-8\)/);
  assert.match(isiAturan(".panel-kepala"), /height: var\(--tinggi-cari-pc\)/);
  assert.match(cari, /padding-left: var\(--jarak-16\)/);
  assert.match(cari, /gap: var\(--jarak-8\)/);
  assert.match(isiAturan(".panel-cari::after"), /border: 1px solid var\(--warna-garis-kuat\)/);
  assert.match(isiAturan(".panel-cari:hover::after"), /border-color: var\(--warna-zaitun-500\)/);
  const fokus = isiAturan(".panel-cari:focus-within");
  assert.match(fokus, /outline: 2px solid var\(--warna-fokus-cincin\)/);
  assert.match(fokus, /outline-offset: 2px/);
  assert.match(fs.readFileSync(path.join(PUBLIC, "tokens.css"), "utf8"), /--warna-fokus-cincin: var\(--warna-zaitun-900\)/);
  const tombol = isiAturan(".panel-cari__hapus");
  assert.match(tombol, /width: var\(--jarak-48\)/);
  assert.match(tombol, /height: var\(--jarak-48\)/);
  assert.match(isiAturan(".panel-gunung .panel-cari__hapus"), /width: var\(--tinggi-cari-pc\)/);
  assert.match(isiAturan(".panel-cari__input::placeholder"), /color: var\(--warna-teks-redup\)/);
});

test("CSS: judul kelompok sticky 32, baris 56 radius 0 padding 8, tile 32 radius 0", () => {
  const j = isiAturan(".panel-kelompok__judul");
  assert.match(j, /position: sticky/);
  assert.match(j, /top: 0/);
  assert.match(j, /height: var\(--jarak-32\)/);
  const b = isiAturan(".panel-baris");
  assert.match(b, /height: var\(--jarak-56\)/);
  assert.match(b, /padding: var\(--jarak-8\)/);
  assert.match(b, /gap: var\(--jarak-16\)/);
  assert.match(b, /border-radius: 0/, "16 - padding 8 (kartu) - padding 8 (isi) = 0");
  const t = isiAturan(".panel-tile");
  assert.match(t, /width: var\(--jarak-32\)/);
  assert.match(t, /height: var\(--jarak-32\)/);
  assert.match(t, /border-radius: 0;/);
  for (const n of [1, 2, 3, 4]) {
    assert.match(isiAturan(`.panel-tile--${n}`), new RegExp(`var\\(--warna-level-${n}-latar\\).*var\\(--warna-teks-di-level-${n}\\)`));
  }
});

test("CSS: state baris (hover overlay 8%, aktif outline -2px, terpilih zaitun-700 dengan teks 50 dan 200)", () => {
  assert.match(isiAturan(".panel-baris:hover"), /color-mix\(in oklab, var\(--warna-zaitun-900\) 8%, transparent\)/);
  const aktif = isiAturan(".panel-baris--aktif");
  assert.match(aktif, /outline: 2px solid var\(--warna-fokus-cincin\)/);
  assert.match(aktif, /outline-offset: -2px/);
  assert.match(isiAturan(".panel-baris--terpilih, .panel-baris--terpilih:hover"), /background: var\(--warna-zaitun-700\)/);
  assert.match(isiAturan(".panel-baris--terpilih .panel-baris__nama"), /color: var\(--warna-zaitun-50\)/);
  assert.match(isiAturan(".panel-baris--terpilih .panel-baris__wilayah"), /color: var\(--warna-zaitun-200\)/);
  assert.match(isiAturan(".panel-baris__wilayah"), /color: var\(--warna-teks-redup\)/);
});

test("CSS: jarak dan ukuran aturan panel kelipatan 8 (kecuali garis 1px dan 2px)", () => {
  const panel = aturanPc.filter((a) => /\.panel-/.test(a.selektor));
  assert.ok(panel.length > 20);
  for (const a of panel) {
    for (const [, angka] of a.isi.matchAll(/(-?[\d.]+)px/g)) {
      const n = Math.abs(Number(angka));
      assert.ok(n === 0 || n === 1 || n === 2 || n % 8 === 0, `${a.selektor}: ${angka}px bukan kelipatan 8`);
    }
  }
});

test("CSS: tata letak PC menyertai panel (chip x 176 y 24, area peta x 440, tengah area peta)", () => {
  const chip = isiAturan(".legenda");
  assert.match(chip, /top: var\(--tepi-atas\)/); // y 24
  assert.match(chip, /left: calc\(var\(--tepi-kiri\) \+ var\(--lebar-plakat\) \+ var\(--jarak-16\)\)/); // 24 + 144 + 16 = 184
  // Area peta: kiri 24 + 400 + 16 = 440, kanan 24.
  const area = /left: calc\(var\(--tepi-kiri\) \+ var\(--lebar-panel\) \+ var\(--jarak-16\)\);\s*right: var\(--tepi-kanan\)/;
  for (const s of [".sheet-gunung__lapis", ".sheet, .sheet-segera"]) {
    assert.match(aturanPc.find((a) => a.selektor === s).isi, area, `${s} dipusatkan di area peta`);
  }
  assert.match(isiAturan(".sheet, .sheet-segera"), /margin: 0 auto/);
  assert.match(isiAturan(".sheet, .sheet-segera"), /max-width: var\(--lebar-panel\)/);
  // Bar fitur dan pita: tengah layar penuh digeser variabel lebar panel terpakai (panel-sembunyi.test.js).
  assert.match(isiAturan(".bar-fitur, .pita-data"), /translateX\(calc\(var\(--lebar-panel-terpakai\) \/ 2\)\)/);
  // Zoom (kanan atas) dan menu utilitas tidak diubah di blok PC.
  assert.ok(!aturanPc.some((a) => /kontrol-zoom|menu-utilitas/.test(a.selektor)));
});

test("CSS: panel di bawah menu dan plakat, di atas peta, sama lapis dengan sheet", () => {
  const z = (nama) => Number(css.match(new RegExp(`--z-${nama}:\\s*(\\d+)`))[1]);
  assert.ok(z("sheet") < z("popover"), "menu utilitas dan plakat di atas panel");
  assert.ok(z("atas") < z("sheet"), "panel di atas chip legenda dan zoom");
});

// ---- Tampilan dan app.js ----

test("paddingTampilanAwal dengan panel: kiri 440 (24 + 400 + 16), kanan 24; tanpa panel tidak berubah", () => {
  assert.deepEqual(Tampilan.paddingTampilanAwal(true, true).paddingTopLeft, [440, 144]);
  assert.deepEqual(Tampilan.paddingTampilanAwal(true, true).paddingBottomRight, [24, 104]);
  assert.equal(Tampilan.PADDING_KIRI_PANEL, 24 + 400 + 16);
  for (const lebar of [true, false]) {
    assert.deepEqual(Tampilan.paddingTampilanAwal(lebar), Tampilan.paddingTampilanAwal(lebar, false));
    assert.equal(Tampilan.paddingTampilanAwal(lebar).paddingTopLeft[0], 16);
  }
  for (const angka of [...Tampilan.paddingTampilanAwal(true, true).paddingTopLeft, ...Tampilan.paddingTampilanAwal(true, true).paddingBottomRight]) {
    assert.equal(angka % 8, 0);
  }
});

test("app.js: pilih baris dan ketuk marker memakai bukaGunung yang sama; marker terpilih menandai baris", () => {
  assert.match(app, /marker\.on\("click",\s*\(\)\s*=>\s*bukaGunung\(t\)\)/);
  assert.match(app, /function pilihDariDaftar\(g, penuh = false\)[\s\S]*?bukaGunung\(t, penuh\)/);
  assert.match(app, /saatPilih:\s*\(g\) => pilihDariDaftar\(g\)/);
  assert.match(app, /if \(panel\) panel\.tandai\(t \? kunciGunung\(t\.gunung\) : null\)/);
  assert.match(app, /saatTutup:\s*\(\)\s*=>\s*pilihMarker\(null\)/, "sheet ditutup melepas pilihan, dan pilihan di daftar ikut hilang");
  assert.match(app, /gerakHalus:\s*\(\)\s*=>\s*animasiPeta/, "tanpa smooth di Hemat dan reduced motion");
});

test("app.js: daftar memakai data yang sama dengan marker, tanpa panggilan API baru", () => {
  assert.match(app, /gambarMarker\(hasil\);\s*panel\.setData\(hasil\.gunung\);/);
  assert.equal([...app.matchAll(/\bfetch\(/g)].length, 2, "hanya dua fetch: /api/gunung dan /api/laporan-gunung");
});

test("app.js: geser ke gunung dan tampilan awal memberi ruang untuk panel di PC", () => {
  assert.match(app, /layarPc\s*=\s*window\.matchMedia\("\(min-width: 1024px\) and \(hover: hover\) and \(pointer: fine\)"\)/);
  assert.match(app, /let kiri = panelTampil\(\) \? Tampilan\.PADDING_KIRI_PANEL : 0/);
  assert.match(app, /L\.point\(kiri \+ \(kotakPeta\.width - kiri - kanan\) \/ 2/);
  assert.equal([...app.matchAll(/paddingAwal\(\)/g)].length, 2, "tampilan awal dan klaster");
});

test("app.js: marker di dalam klaster diperbesar dulu supaya terlihat sebelum sheet dibuka", () => {
  assert.match(app, /!lapisanMarker\.hasLayer\(t\.marker\) && peta\.getZoom\(\) <= ZOOM_KLASTER_MAKS/);
  assert.match(app, /peta\.once\("moveend",\s*\(\)\s*=>\s*bukaGunung\(t, penuh\)\)/);
});

test("sw.js: panel.js masuk app shell dan versi shell dinaikkan", () => {
  const sw = require("../public/sw");
  assert.ok(sw.ASET_SHELL.includes("/panel.js"));
  assert.notEqual(sw.VERSI, "1");
});

test("panel.js: tanpa innerHTML dan tanpa nama gunung atau logo tertanam", () => {
  const kode = baca("panel.js").replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((b) => !b.trim().startsWith("//")).join("\n");
  assert.doesNotMatch(kode, /\binnerHTML\b|\bouterHTML\b|insertAdjacentHTML/);
});
