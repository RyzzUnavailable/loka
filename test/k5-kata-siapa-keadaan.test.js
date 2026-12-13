// Wadah bawah Kata Siapa: keadaan, urutan Tab, saran, tinggi panel, tanpa scrim, dan buka tutup. Daftar gunung karangan (sample).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const KataSiapa = require("../public/kata-siapa");
const Menu = require("../public/menu");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const PUBLIC = path.join(__dirname, "..", "public");
const css = fs.readFileSync(path.join(PUBLIC, "style.css"), "utf8").replace(/\r/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
const DAFTAR = [{ kode: "SM1", nama: "Semeru", kabupaten: "Kabupaten Contoh", provinsi: "Provinsi Contoh", elevasi: 1000, lat: -7, lon: 110, level: 2 }];
const KONTEKS = { waktuWib: "11 Des 2026, 10.05 WIB", pita: null, laporan: { daftar: [], waktuWib: null, kondisi: null } };
const OPSI = { tutup() {}, ambilDaftar: () => DAFTAR, ambilKonteks: () => KONTEKS, lihatDiPeta() {} };
const aturan = (selektor) => css.match(new RegExp("\\n" + selektor.replace(/[.[\]]/g, "\\$&") + " \\{([^}]*)\\}"))[1];

function siapkan(dokumen = buatDokumenPalsu(), opsi = {}) {
  ElemenPalsu.fokus = null;
  const isi = KataSiapa.buatIsi(dokumen, { ...OPSI, ...opsi });
  const cari = (kelas) => isi.akar.cariKelas(kelas)[0];
  return { isi, kolom: cari("kabar-kolom"), kirim: cari("kabar-kirim"), get hapus() { return cari("kabar-hapus"); }, saran: cari("kabar-saran"), panel: cari("kabar-hasil") };
}

test("panel: tersembunyi sampai ada perintah, hilang lagi setelah Hapus isi, fokus ke kolom", () => {
  const s = siapkan();
  assert.equal(s.panel.hidden, true);
  assert.equal(s.isi.awal, s.kolom);
  s.kolom.value = "semeru";
  s.kirim.picu("click");
  assert.equal(s.panel.hidden, false);
  s.hapus.picu("click");
  assert.equal(s.panel.hidden, true);
  assert.equal(s.panel.children.length, 0);
  assert.equal(s.kolom.value, "");
  assert.equal(ElemenPalsu.fokus, s.kolom);
  assert.equal(s.isi.akar.atribut["aria-live"], undefined, "pergantian keadaan tidak diumumkan");
});

test("tab judul dan baris: MDPL menutup, judul bukan tombol dan aria-current, Pijak lewat jalur Segera", () => {
  const catatan = [];
  const s = siapkan(buatDokumenPalsu(), { tutup: () => catatan.push("tutup"), pijak: () => catatan.push("pijak") });
  const judul = s.isi.akar.cariKelas("kabar-judul")[0];
  assert.equal(judul.tag, "h2");
  assert.equal(judul.atribut["aria-current"], "page");
  s.isi.akar.cariKelas("kabar-pil--mdpl")[0].picu("click");
  s.isi.akar.cariKelas("kabar-pil--pijak")[0].picu("click");
  assert.deepEqual(catatan, ["tutup", "pijak"]);
  assert.equal(s.isi.akar.cariKelas("sheet-tutup").length, 0, "tanpa tombol X");
});

test("urutan Tab = urutan DOM: MDPL, kolom, Kirim, Pijak, saran, Hapus isi, tombol hasil", () => {
  const s = siapkan();
  s.kolom.value = "semeru";
  s.kirim.picu("click");
  const urut = s.isi.akar.semua().filter((e) => e.tag === "button" || e.tag === "textarea").map((e) => e.className);
  const posisi = ["kabar-pil--mdpl", "kabar-kolom", "kabar-kirim", "kabar-pil--pijak", "kabar-saran__tombol", "kabar-hapus", "kabar-kartu__peta"].map((k) => urut.findIndex((c) => c.split(" ").includes(k)));
  assert.ok(posisi.every((p) => p >= 0), String(posisi));
  assert.deepEqual(posisi, [...posisi].sort((a, b) => a - b));
});

test("tinggi panel: 38,2% area peta, 50% di layar pendek, dipasang saat hasil tampil", () => {
  assert.equal(KataSiapa.tinggiMaksPanel(1000, 800), 382);
  assert.equal(KataSiapa.tinggiMaksPanel(300, 360), 150);
  const dokumen = buatDokumenPalsu();
  dokumen.defaultView = { innerHeight: 800, addEventListener() {}, removeEventListener() {} };
  const s = siapkan(dokumen);
  s.panel.style = {};
  const wadah = new ElemenPalsu("div");
  s.isi.akar.parentElement = wadah;
  wadah.parentElement = { clientHeight: 670 };
  s.kolom.value = "semeru";
  s.kirim.picu("click");
  assert.equal(s.panel.style.maxHeight, "255px");
  assert.ok(255 <= 670 * 0.382 + 0.001);
});

test("saran: disembunyikan utuh kalau wadah tidak muat atau panel terjepit", () => {
  const s = siapkan();
  Object.assign(s.isi.akar, { scrollHeight: 500, clientHeight: 100 });
  s.isi.pasang();
  assert.equal(s.saran.hidden, true);
  Object.assign(s.isi.akar, { scrollHeight: 100, clientHeight: 100 });
  Object.assign(s.panel, { scrollHeight: 400, clientHeight: 40 });
  s.kolom.value = "semeru";
  s.kirim.picu("click");
  assert.equal(s.saran.hidden, true);
  s.hapus.picu("click");
  assert.equal(s.saran.hidden, false);
});

test("CSS: wadah di dasar selebar area, panel digulir di atas, saran dibungkus, tombol minimal 48", () => {
  const wadah = aturan(".sheet-kabar");
  for (const r of [/left: var\(--tepi-kiri\)/, /right: var\(--tepi-kanan\)/, /bottom: var\(--bawah-kabar\)/, /max-width: 880px/, /pointer-events: none/]) assert.match(wadah, r);
  assert.match(css, /--bawah-kabar: max\([^;]*--tumpang-keyboard/);
  assert.doesNotMatch(wadah, /(^|[^-])width:/);
  assert.match(aturan(".kabar-judul"), /margin: 0 0 calc\(-1 \* var\(--jarak-8\)\) calc\(var\(--lebar-pil\) \+ var\(--jarak-16\)\)/);
  assert.match(css, /\n\.kabar-hasil \{\s*order: -2;[^}]*overflow-y: auto/);
  assert.match(aturan(".kabar-saran"), /flex-wrap: wrap/);
  assert.doesNotMatch(aturan(".kabar-saran"), /overflow/);
  assert.match(aturan(".kabar-saran__tombol"), /min-height: var\(--jarak-48\)/);
  assert.match(aturan(".kabar-pil"), /height: var\(--jarak-64\)/);
  assert.match(css, /\.area-peta\.ada-keyboard \.kabar-saran \{\s*display: none/);
  assert.match(css, /@media \(max-height: 479px\) \{\s*\.kabar-saran \{\s*display: none/);
});

test("CSS dan JS: keadaan tengah, tiruan kartu, dan panel kiri sudah tidak ada", () => {
  const js = fs.readFileSync(path.join(PUBLIC, "kata-siapa.js"), "utf8");
  for (const lama of ["kabar-kepala", "data-keadaan=\"awal\"", "kabar-bayang", "data-peta", "sheet-kabar:has"]) assert.ok(!css.includes(lama), lama);
  assert.doesNotMatch(js, /cloneNode|kabar-bayang|getAnimations|clipPath/);
});

// ---- Menu: bukan modal, buka tutup berulang ----

function siapkanMenu({ animasi = false, kurang = false } = {}) {
  const dokumen = buatDokumenPalsu();
  const pendengar = new Set();
  const jalan = [];
  dokumen.defaultView = { innerHeight: 800, addEventListener: (j, f) => pendengar.add(f), removeEventListener: (j, f) => pendengar.delete(f) };
  const buat = (tag) => Object.assign(new ElemenPalsu(tag), { hidden: true });
  const [menu, scrimMenu, sheet, scrimSheet, sheetSegera, wadah] = ["nav", "button", "div", "button", "div", "div"].map(buat);
  const segmen = Menu.DAFTAR_FITUR.map((f) => {
    const b = new ElemenPalsu("button");
    b.setAttribute("data-fitur", f.id);
    return b;
  });
  const buatIsiKataSiapa = (tutup) => {
    const isi = KataSiapa.buatIsi(dokumen, { ...OPSI, tutup });
    if (animasi) {
      const panel = isi.akar.cariKelas("kabar-hasil")[0];
      panel.ownerDocument = { defaultView: { matchMedia: () => ({ matches: kurang }), getComputedStyle: () => ({ getPropertyValue: (n) => (n === "--gerak-popup" ? "200ms" : "ease") }) } };
      panel.animate = (bingkai, opsi) => {
        const a = { bingkai, opsi, batal: false, cancel() { this.batal = true; } };
        jalan.push(a);
        return a;
      };
    }
    return isi;
  };
  Menu.pasang({ dokumen, tombol: new ElemenPalsu("button"), menu, scrimMenu, sheet, scrimSheet, sheetSegera, sheetKataSiapa: wadah, segmenFitur: segmen, buatIsiKataSiapa });
  const kirim = () => {
    wadah.cariTag("textarea")[0].value = "semeru";
    wadah.cariKelas("kabar-kirim")[0].picu("click");
  };
  return { dokumen, segmen, wadah, scrimSheet, pendengar, jalan, kirim };
}

test("tanpa scrim dan tanpa jebakan Tab; Esc menutup", () => {
  const { dokumen, segmen, wadah, scrimSheet } = siapkanMenu();
  segmen[1].picu("click");
  assert.equal(scrimSheet.hidden, true);
  let dicegah = false;
  dokumen.picu("keydown", { key: "Tab", preventDefault: () => (dicegah = true) });
  assert.equal(dicegah, false);
  dokumen.picu("keydown", { key: "Escape" });
  assert.equal(wadah.hidden, true);
  assert.equal(ElemenPalsu.fokus, segmen[1]);
});

test("ketuk peta tidak menutup: app.js hanya menutup Kata Siapa lewat jalur yang disebut", () => {
  const app = fs.readFileSync(path.join(PUBLIC, "app.js"), "utf8");
  for (const m of app.matchAll(/peta\.on\("click"[\s\S]{0,300}?\}\)/g)) assert.doesNotMatch(m[0], /kendaliMenu\.tutupSheet/);
  const html = fs.readFileSync(path.join(PUBLIC, "index.html"), "utf8");
  assert.match(html, /<div id="sheet-kata-siapa" class="sheet-kabar" role="region" aria-labelledby="kata-siapa-judul" hidden><\/div>/);
});

test("animasi Hapus isi: hanya transform dan opacity, paling lama 320ms; reduced motion tanpa animasi", () => {
  for (const kurang of [false, true]) {
    const s = siapkanMenu({ animasi: true, kurang });
    s.segmen[1].picu("click");
    s.kirim();
    s.wadah.cariKelas("kabar-hapus")[0].picu("click");
    const panel = s.wadah.cariKelas("kabar-hasil")[0];
    if (kurang) {
      assert.equal(s.jalan.length, 0);
      assert.equal(panel.hidden, true);
      continue;
    }
    assert.ok(s.jalan[0].opsi.duration <= 320);
    for (const b of s.jalan[0].bingkai) for (const k of Object.keys(b)) assert.ok(["transform", "opacity"].includes(k), k);
    s.kirim(); // perintah baru saat panel masih turun
    assert.ok(s.jalan[0].batal);
    assert.equal(panel.hidden, false);
    assert.equal(panel.atribut.inert, undefined);
  }
});

test("buka tutup 15 kali, termasuk saat animasi: tidak ada pendengar atau elemen tertinggal", () => {
  const s = siapkanMenu({ animasi: true });
  for (let i = 0; i < 15; i++) {
    s.segmen[1].picu("click");
    assert.equal(s.wadah.children.length, 1);
    assert.equal(s.pendengar.size, 1);
    s.kirim();
    s.wadah.cariKelas("kabar-hapus")[0].picu("click");
    s.dokumen.picu("keydown", { key: "Escape" });
    assert.equal(s.wadah.children.length, 0);
    assert.equal(s.pendengar.size, 0);
  }
  assert.ok(s.jalan.every((a) => a.batal));
});

test("teks baris judul tanpa em-dash dan kata terlarang", () => {
  for (const t of Object.values(KataSiapa.TEKS)) assert.doesNotMatch(t, /—|\b(aman|bahaya|zona|radius|hoaks|palsu|asli|dibuka|ditutup)\b/i, t);
});
