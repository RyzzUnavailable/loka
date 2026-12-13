// Pijak (v3.0.0 minimal): jarak lurus, tiga gunung terdekat, cincin dari rekomendasi resmi, dan panelnya. Tanpa
// jaringan; semua data di sini karangan dan berlabel sample.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Pijak = require("../public/pijak");
const Jarak = require("../public/jarak");
const Menu = require("../public/menu");
const SW = require("../public/sw");
const { buatDokumenPalsu, ElemenPalsu } = require("./pembantu/dom-palsu");

const gunung = (nama, lat, lon, level = 1) => ({ nama, kode: nama.slice(-1), lat, lon, level });
const DAFTAR = [
  gunung("Sample D", -10, 110),
  gunung("Sample B", -8, 110, 2),
  gunung("Sample A", -7.5, 110, 3),
  gunung("Sample C", -9, 110),
];
const TITIK = { lat: -7, lon: 110, asal: "manual" };
const laporan = (kode, rekomendasi) => ({
  gunung_api: { code: kode },
  laporan_terakhir: { rekomendasi, noticenumber: "001-sample", tanggal: "2026-12-11" },
});

test("jarak lurus: satu derajat lintang sekitar 111,2 km", () => {
  const km = Jarak.hitungJarakKm(-7, 110, -8, 110);
  assert.ok(Math.abs(km - 111.19) < 0.1, String(km));
});

test("tigaTerdekat: tiga teratas, urut dari yang terdekat, daftar asal tidak diubah", () => {
  const salinan = DAFTAR.slice();
  const hasil = Pijak.tigaTerdekat(TITIK, DAFTAR);
  assert.deepEqual(hasil.map((t) => t.gunung.nama), ["Sample A", "Sample B", "Sample C"]);
  assert.ok(hasil[0].jarakKm < hasil[1].jarakKm && hasil[1].jarakKm < hasil[2].jarakKm);
  assert.deepEqual(DAFTAR, salinan);
});

test("tigaTerdekat: tanpa titik kosong, koordinat rusak dilewati, jarak sama urut nama", () => {
  assert.deepEqual(Pijak.tigaTerdekat(null, DAFTAR), []);
  assert.deepEqual(Pijak.tigaTerdekat(TITIK, undefined), []);
  const hasil = Pijak.tigaTerdekat(TITIK, [gunung("Rusak", NaN, 110), gunung("Zulu", -8, 110), gunung("Alfa", -8, 110)]);
  assert.deepEqual(hasil.map((t) => t.gunung.nama), ["Alfa", "Zulu"]);
});

test("jarakResmi: hanya angka yang menempel pada radius, sektoral dan jarak tepi sungai dilewati", () => {
  assert.deepEqual(Pijak.jarakResmi("tidak beraktivitas dalam radius 3 km dari kawah"), [3]);
  assert.deepEqual(Pijak.jarakResmi("radius 1,5 km dari kawah dan sektoral 5 km ke arah tenggara"), [1.5]);
  assert.deepEqual(Pijak.jarakResmi("radius 500 meter dari kawah aktif"), [0.5]);
  assert.deepEqual(Pijak.jarakResmi("radius sektoral 4 km; radius 4 km ke arah selatan"), []);
  assert.deepEqual(Pijak.jarakResmi("500 meter dari tepi sungai sejauh 13 km dari puncak"), []);
  assert.deepEqual(Pijak.jarakResmi("tidak mendekati kawah"), []);
  assert.deepEqual(Pijak.jarakResmi(undefined), []);
});

test("rencanaPeta: tiga garis, cincin hanya dari rekomendasi dan berpusat di gunungnya", () => {
  const terdekat = Pijak.tigaTerdekat(TITIK, DAFTAR);
  const tanpa = Pijak.rencanaPeta(TITIK, terdekat, []);
  assert.equal(tanpa.ruas.length, 3);
  assert.deepEqual(tanpa.cincin, [], "tidak ada cincin 10/25/50 bawaan");
  assert.equal(tanpa.idSheet, "sheet-pijak");
  const ada = Pijak.rencanaPeta(TITIK, terdekat, [laporan("B", "dalam radius 2 km dari kawah")]);
  assert.equal(ada.cincin.length, 1);
  assert.equal(ada.cincin[0].km, 2);
  assert.deepEqual(ada.cincin[0].pusat, [-8, 110]);
  assert.equal(Pijak.rencanaPeta(null, [], []), null);
});

function buatPanel(posisi, daftarLaporan) {
  const dokumen = buatDokumenPalsu();
  const catatan = { gambar: [], pengikut: 0 };
  const isi = Pijak.buatIsi(dokumen, {
    tombolTutup: new ElemenPalsu("button"),
    jarak: { posisi: () => posisi, ikuti: () => (catatan.pengikut++, () => catatan.pengikut--), lokasiku() {}, pakaiGps() {} },
    ambilDaftar: () => DAFTAR,
    ambilKonteks: () => ({ waktuWib: "11 Des 2026, 10.00 WIB", pita: null, laporan: { daftar: daftarLaporan, waktuWib: null } }),
    krb: { tersedia: () => false, aktif: () => false, alih() {}, legenda: () => "" },
    gambar: (r) => catatan.gambar.push(r),
  });
  const teks = () => {
    const semua = [];
    const jalan = (e) => {
      if (e.textContent && !e.children.length) semua.push(e.textContent);
      for (const a of e.children) jalan(a);
    };
    jalan(isi.akar);
    return semua.join("\n");
  };
  return { isi, catatan, teks };
}

test("panel: tiga gunung dengan level persis MAGMA, waktu data, sumber, catatan tetap, dan kutipan resmi utuh", () => {
  const rekomendasi = "Baris satu.\nDalam radius 3 km dari kawah.";
  const { teks } = buatPanel(TITIK, [laporan("A", rekomendasi)]);
  const semua = teks();
  for (const t of ["Level III (Siaga)", "Level II (Waspada)", "Level I (Normal)", "Data 11 Des 2026, 10.00 WIB", Pijak.TEKS.sumber, Pijak.TEKS.catatan, Pijak.TEKS.segera, rekomendasi, "Nomor laporan 001-sample, tanggal 11 Desember 2026."]) {
    assert.ok(semua.includes(t), t);
  }
  assert.ok(!semua.includes("Sample D"), "hanya tiga terdekat");
});

test("panel: tanpa titik hanya petunjuk dan catatan; menggambar setelah dipasang, lepas membersihkan", () => {
  const kosong = buatPanel(null, []);
  assert.ok(kosong.teks().includes(Pijak.TEKS.petunjuk));
  assert.ok(!kosong.teks().includes("Sample A"));

  const p = buatPanel(TITIK, []);
  assert.equal(p.catatan.gambar.length, 0, "belum menggambar sebelum wadah tampil");
  p.isi.pasang();
  assert.equal(p.catatan.gambar.at(-1).ruas.length, 3);
  assert.equal(p.catatan.pengikut, 1);
  p.isi.lepas();
  assert.equal(p.catatan.gambar.at(-1), null);
  assert.equal(p.catatan.pengikut, 0);
});

test("aturan kata: teks LOKA di Pijak tanpa kata terlarang dan tanpa em-dash; tanpa jaringan dan penyimpanan", () => {
  const semua = Object.values(Pijak.TEKS).join(" ");
  assert.doesNotMatch(semua, /\baman\b|bahaya|zona|radius|dibuka|ditutup|hoaks|palsu|\basli\b|—/i);
  const kode = fs.readFileSync(path.join(__dirname, "..", "public", "pijak.js"), "utf8").replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(kode, /fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|innerHTML/);
});

test("Pijak aktif di daftar fitur, tanpa label Segera, dan pijak.js masuk ASET_SHELL", () => {
  assert.equal(Menu.DAFTAR_FITUR.find((f) => f.id === "pijak").aktif, true);
  assert.ok(SW.ASET_SHELL.includes("/pijak.js"));
  assert.equal(SW.VERSI, "62");
});

test("menu: tab Pijak membuka wadahnya sendiri (bukan sheet Segera), tutup mengembalikan ke MDPL dan melepas isi", () => {
  const dokumen = buatDokumenPalsu();
  const [menu, scrimMenu, sheet, scrimSheet, sheetSegera, sheetPijak] = Array.from({ length: 6 }, () => new ElemenPalsu("div"));
  for (const e of [menu, scrimMenu, sheet, scrimSheet, sheetSegera, sheetPijak]) e.hidden = true;
  const segmen = new ElemenPalsu("button");
  segmen.setAttribute("data-fitur", "pijak");
  const catatan = { tutup: 0, lepas: 0 };
  Menu.pasang({
    dokumen, tombol: new ElemenPalsu("button"), menu, scrimMenu, sheet, scrimSheet, sheetSegera, sheetPijak,
    buatIsiPijak: (tutup) => {
      const x = new ElemenPalsu("button");
      x.addEventListener("click", tutup);
      return { akar: x, fokusan: [x], idJudul: Pijak.ID_JUDUL, lepas: () => catatan.lepas++ };
    },
    segmenFitur: [segmen],
    saatTutupSegera: () => catatan.tutup++,
  });
  segmen.picu("click");
  assert.equal(sheetPijak.hidden, false);
  assert.equal(sheetSegera.hidden, true);
  assert.equal(scrimSheet.hidden, true, "bukan modal: peta tetap bisa diketuk");
  segmen.picu("click");
  assert.equal(catatan.lepas, 0, "ketuk ulang tidak membuka ulang");
  sheetPijak.children[0].picu("click");
  assert.equal(sheetPijak.hidden, true);
  assert.deepEqual(catatan, { tutup: 1, lepas: 1 });
});
