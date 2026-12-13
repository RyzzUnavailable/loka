// Tes pembaca perintah Kata Siapa (public/perintah.js). Daftar gunung karangan (sample).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { bacaPerintah } = require("../public/perintah");

const DAFTAR = ["Merapi", "Marapi", "Semeru", "Rinjani", "Lewotobi Laki-laki", "Lewotobi Perempuan"].map((nama, i) => ({ kode: "SM" + i, nama, level: (i % 4) + 1, lat: -7, lon: 110 }));
const jenis = (teks) => bacaPerintah(teks, DAFTAR).jenis;
const nama = (teks) => bacaPerintah(teks, DAFTAR).gunung.map((h) => h.gunung.nama);

test("terdekat: kata terdekat, dekat, sekitar, jarak, near, dan salah ketik ringan", () => {
  for (const t of ["Gunung api terdekat", "gunung dekat sini", "gunung sekitar", "jarak gunung", "volcano near me", "gunung terdkat", "gunung trdekat", "gunung skitar"]) assert.equal(jenis(t), "terdekat", t);
});

test("level: awas, siaga, waspada, normal, tertinggi", () => {
  for (const [t, level] of [["level awas", 4], ["Gunung level Siaga", 3], ["waspada", 2], ["gunung normal", 1], ["Gunung level tertinggi", null], ["tertingi", null]]) {
    const h = bacaPerintah(t, DAFTAR);
    assert.equal(h.jenis, "level", t);
    assert.equal(h.level, level, t);
    assert.deepEqual(h.gunung, []);
  }
});

test("gunung: nama tepat, salah ketik, dan alias", () => {
  assert.equal(jenis("Semeru"), "gunung");
  assert.deepEqual(nama("rinyani"), ["Rinjani"]);
  assert.deepEqual(nama("lewotobi").sort(), ["Lewotobi Laki-laki", "Lewotobi Perempuan"]);
});

test("tepat mengalahkan mirip: Merapi tidak memunculkan gunung lain", () => {
  assert.deepEqual(nama("Merapi"), ["Merapi"]);
  assert.deepEqual(nama("status siaga merapi"), ["Merapi"]);
  assert.deepEqual(nama("merapi dan semeruu"), ["Merapi"]);
});

test("kabar: kalimat panjang bernama gunung tetap kabar walau memuat kata perintah", () => {
  const h = bacaPerintah("katanya warga dekat merapi harus siaga karena akan meletus malam ini", DAFTAR);
  assert.equal(h.jenis, "kabar");
  assert.equal(h.prakiraan, true);
  assert.deepEqual(h.gunung.map((g) => g.gunung.nama), ["Merapi"]);
});

test("tak-dikenal: tidak cocok apa pun, termasuk kalimat panjang dengan kata dekat (lokasi tidak diminta)", () => {
  for (const t of ["halo apa kabar", "kata tetangga ada asap tebal dekat rumah saya tadi pagi", "gunung zzzqwx"]) assert.equal(jenis(t), "tak-dikenal", t);
  assert.equal(bacaPerintah("Cek kabar gunung", DAFTAR).mintaKabar, true);
  assert.equal(bacaPerintah("gunung zzzqwx", DAFTAR).namaTakDikenal, true);
});

test("kosong dan data belum termuat", () => {
  assert.equal(jenis("  "), "kosong");
  assert.equal(bacaPerintah("merapi", []).jenis, "belum-muat");
  assert.equal(bacaPerintah("level siaga", null).jenis, "belum-muat");
});

test("perintah.js: tanpa DOM, jaringan, penyimpanan, atau em-dash", () => {
  const kode = fs.readFileSync(path.join(__dirname, "..", "public", "perintah.js"), "utf8");
  assert.doesNotMatch(kode, /document\.|window\.|\bfetch\b|XMLHttpRequest|localStorage|innerHTML|console\.|\u2014/);
});

const { elevasiTertinggi } = require("../public/perintah");
const WILAYAH = [
  ["Semeru", "Jawa Timur", 3676], ["Raung", "Jawa Timur", 3332], ["Merapi", "Daerah Istimewa Yogyakarta dan Jawa Tengah", 2968],
  ["Kerinci", "SUMATERA BARAT, JAMBI", 3805], ["Rinjani", "Nusa Tenggara Barat", 3726], ["Tanpa", "Bali", null],
].map(([nama, provinsi, elevasi], i) => ({ kode: "P" + i, nama, provinsi, elevasi, level: (i % 4) + 1, lat: -7, lon: 110 }));

test("elevasi: 'gunung api tertinggi' urut menurun, 'level tertinggi' tetap level", () => {
  for (const t of ["Gunung api tertinggi", "gunung tertingi", "elevasi tertinggi", "gunung mdpl"]) assert.equal(bacaPerintah(t, WILAYAH).jenis, "elevasi", t);
  for (const t of ["level tertinggi", "tertinggi", "gunung level tertinggi", "status gunung tertinggi"]) assert.equal(bacaPerintah(t, WILAYAH).jenis, "level", t);
  assert.deepEqual(elevasiTertinggi(WILAYAH).map((g) => g.nama), ["Kerinci", "Rinjani", "Semeru"]);
});

test("provinsi: cocok walau salah ketik, huruf besar semua, atau dua provinsi dalam satu nilai", () => {
  const cek = (teks, provinsi, gunung) => {
    const h = bacaPerintah(teks, WILAYAH);
    assert.equal(h.jenis, "provinsi", teks);
    assert.equal(h.provinsi, provinsi, teks);
    assert.deepEqual(h.gunung.map((g) => g.nama), gunung, teks);
  };
  cek("Gunung di Jawa Timur", "Jawa Timur", ["Semeru", "Raung"]);
  cek("gunung api di jawa timr", "Jawa Timur", ["Semeru", "Raung"]);
  cek("gunung di jawa tengah", "Jawa Tengah", ["Merapi"]);
  cek("gunung di yogyakarta", "Yogyakarta", ["Merapi"]);
  cek("gunung di jambi", "Jambi", ["Kerinci"]);
  cek("gunung di sumatera barat", "Sumatera Barat", ["Kerinci"]);
  assert.equal(bacaPerintah("gunung di mars", WILAYAH).jenis, "tak-dikenal");
  assert.equal(bacaPerintah("merapi di jawa tengah", WILAYAH).jenis, "gunung", "nama gunung menang");
});

test("ringkasan level dan data belum termuat", () => {
  assert.equal(bacaPerintah("ringkasan level", WILAYAH).jenis, "ringkasan");
  for (const t of ["ringkasan level", "gunung api tertinggi", "gunung di bali"]) assert.equal(bacaPerintah(t, []).jenis, "belum-muat", t);
});
