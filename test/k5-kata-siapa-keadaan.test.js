// Keadaan awal dan dok Kata Siapa, saran tanpa overflow mendatar, dan animasi FLIP. Daftar gunung karangan (sample).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const KataSiapa = require("../public/kata-siapa");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const css = fs.readFileSync(path.join(__dirname, "..", "public", "style.css"), "utf8").replace(/\r/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
const DAFTAR = [{ kode: "SM1", nama: "Semeru", kabupaten: "Kabupaten Contoh", provinsi: "Provinsi Contoh", elevasi: 1000, lat: -7, lon: 110, level: 2 }];
const KONTEKS = { waktuWib: "11 Des 2026, 10.05 WIB", pita: null, laporan: { daftar: [], waktuWib: null, kondisi: null } };

function siapkan(dokumen = buatDokumenPalsu()) {
  ElemenPalsu.fokus = null;
  const isi = KataSiapa.buatIsi(dokumen, { tutup() {}, ambilDaftar: () => DAFTAR, ambilKonteks: () => KONTEKS, lihatDiPeta() {} });
  const cari = (kelas) => isi.akar.cariKelas(kelas)[0];
  return { isi, kolom: cari("kabar-kolom"), kirim: cari("kabar-kirim"), hapus: cari("kabar-hapus"), saran: cari("kabar-saran"), badan: cari("kabar-badan") };
}

test("keadaan: awal saat dibuka, dok setelah perintah, awal lagi setelah Hapus isi", () => {
  const s = siapkan();
  assert.equal(s.isi.akar.atribut["data-keadaan"], "awal");
  s.kirim.picu("click");
  assert.equal(s.isi.akar.atribut["data-keadaan"], "awal", "kolom kosong bukan perintah");
  s.kolom.value = "semeru";
  s.kirim.picu("click");
  assert.equal(s.isi.akar.atribut["data-keadaan"], "dok");
  s.hapus.picu("click");
  assert.equal(s.isi.akar.atribut["data-keadaan"], "awal");
  assert.equal(ElemenPalsu.fokus, s.kolom);
  assert.equal(s.isi.akar.atribut["aria-live"], undefined, "pergantian keadaan tidak diumumkan");
});

test("saran: disembunyikan utuh kalau isi tidak muat, dan keluar dari urutan Tab", () => {
  const s = siapkan();
  Object.assign(s.badan, { scrollHeight: 500, clientHeight: 100 });
  s.kolom.value = "semeru";
  s.kirim.picu("click");
  assert.equal(s.saran.hidden, true);
  assert.ok(!s.isi.fokusan.some((e) => e.className.includes("kabar-saran__tombol")));
  s.badan.scrollHeight = 100;
  s.hapus.picu("click");
  assert.equal(s.saran.hidden, false);
});

test("CSS saran: dibungkus, tanpa gulir mendatar, tombol minimal 48", () => {
  const aturan = css.match(/\n\.kabar-saran \{([^}]*)\}/)[1];
  assert.match(aturan, /flex-wrap:\s*wrap/);
  assert.doesNotMatch(aturan, /overflow/);
  const tombol = css.match(/\n\.kabar-saran__tombol \{([^}]*)\}/)[1];
  assert.match(tombol, /min-height:\s*var\(--jarak-48\)/);
  assert.doesNotMatch(tombol, /nowrap/);
});

test("CSS keadaan awal: di tengah, hanya untuk tinggi 480 ke atas, ikut keyboard", () => {
  const blok = css.slice(css.indexOf("@media (min-height: 480px) {\n  .area-peta .sheet-kabar:has"));
  assert.match(blok, /width:\s*min\(560px, 100% - var\(--jarak-32\)\)/);
  assert.match(blok, /margin:\s*auto/);
  assert.match(blok, /bottom:\s*calc\(var\(--tumpang-keyboard, 0px\)/);
});

// ---- Animasi ----

function siapkanGerak({ kurang = false } = {}) {
  const jalan = [];
  const pendengar = new Set();
  const dokumen = buatDokumenPalsu();
  dokumen.defaultView = { addEventListener: (j, f) => pendengar.add(f), removeEventListener: (j, f) => pendengar.delete(f) };
  const tampilan = {
    matchMedia: () => ({ matches: kurang }),
    getComputedStyle: () => ({ borderTopLeftRadius: "16px", getPropertyValue: (n) => (n === "--gerak-sheet" ? "320ms" : "ease") }),
  };
  const s = siapkan(dokumen);
  const wadah = new ElemenPalsu("div");
  const animasikan = (elemen) => {
    elemen.animate = (bingkai, opsi) => {
      const a = { bingkai, opsi, batal: false, cancel() { this.batal = true; } };
      jalan.push(a);
      return a;
    };
  };
  wadah.ownerDocument = { defaultView: tampilan };
  wadah.getBoundingClientRect = () => ({ left: 100, top: 100, width: 560, height: 320 });
  animasikan(wadah);
  animasikan(s.isi.akar);
  const bar = { offsetParent: { getBoundingClientRect: () => ({ left: 0, top: 0 }) }, offsetLeft: 16, offsetTop: 700 };
  const asal = { offsetParent: bar, offsetLeft: 8, offsetTop: 8, offsetWidth: 112, offsetHeight: 48 };
  return { ...s, wadah, asal, jalan, pendengar };
}

test("animasi buka: hanya transform, opacity, clip-path, paling lama 400ms, dibatalkan saat lepas", () => {
  const s = siapkanGerak();
  s.isi.masuk(s.wadah, s.asal);
  assert.equal(s.jalan.length, 2);
  for (const a of s.jalan) {
    assert.ok(a.opsi.duration <= 400);
    for (const b of a.bingkai) for (const k of Object.keys(b)) assert.ok(["transform", "transformOrigin", "opacity", "clipPath"].includes(k), k);
  }
  assert.ok(s.jalan[1].opsi.duration <= 240);
  assert.ok(s.jalan[1].opsi.delay >= 100, "isi muncul setelah sepertiga awal");
  s.isi.lepas();
  assert.ok(s.jalan.every((a) => a.batal));
});

test("reduced motion: tidak ada animasi sama sekali", () => {
  const s = siapkanGerak({ kurang: true });
  s.isi.masuk(s.wadah, s.asal);
  s.isi.keluar(s.wadah, s.asal);
  assert.equal(s.jalan.length, 0);
});

test("buka tutup 15 kali: tidak ada pendengar resize yang menumpuk", () => {
  const dokumen = buatDokumenPalsu();
  const pendengar = new Set();
  dokumen.defaultView = { addEventListener: (j, f) => pendengar.add(f), removeEventListener: (j, f) => pendengar.delete(f) };
  for (let i = 0; i < 15; i++) {
    const s = siapkan(dokumen);
    assert.equal(pendengar.size, 1);
    s.isi.lepas();
  }
  assert.equal(pendengar.size, 0);
});
