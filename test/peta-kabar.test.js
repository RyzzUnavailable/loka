// Tes rencana gambar peta Kata Siapa (public/peta-kabar.js) dan pembersihan lapisan. Data karangan (sample).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const PetaKabar = require("../public/peta-kabar");
const KataSiapa = require("../public/kata-siapa");
const Jarak = require("../public/jarak");
const { buatDokumenPalsu } = require("./pembantu/dom-palsu");

const baca = (n) => fs.readFileSync(path.join(__dirname, "..", "public", n), "utf8").replace(/\r/g, "");
const TERLARANG = /\baman\b|bahaya|zona|radius|hoaks|palsu|\basli\b|\u2014/i;
const POSISI = { lat: -7.5, lon: 110.4 };
const GUNUNG = [
  { kode: "A", nama: "Merapi", lat: -7.54, lon: 110.446, level: 3 },
  { kode: "B", nama: "Merbabu", lat: -7.45, lon: 110.43, level: 1 },
  { kode: "C", nama: "Sumbing", lat: -7.384, lon: 110.07, level: 1 },
];

test("rencanaTerdekat: tiga ruas dari titik pengguna, jarak dari jarak.js, batas memuat semuanya", () => {
  const r = PetaKabar.rencanaTerdekat(POSISI, GUNUNG);
  assert.equal(r.ruas.length, 3);
  r.ruas.forEach((s, i) => {
    assert.deepEqual(s.dari, [POSISI.lat, POSISI.lon]);
    assert.deepEqual(s.ke, [GUNUNG[i].lat, GUNUNG[i].lon]);
    assert.equal(s.jarakKm, Jarak.hitungJarakKm(POSISI.lat, POSISI.lon, GUNUNG[i].lat, GUNUNG[i].lon));
    assert.equal(s.label, Jarak.teksJarak(s.jarakKm));
    assert.deepEqual(s.tengah, [(POSISI.lat + GUNUNG[i].lat) / 2, (POSISI.lon + GUNUNG[i].lon) / 2]);
  });
  assert.deepEqual(r.batas, [[-7.54, 110.07], [-7.384, 110.446]]);
  assert.deepEqual(r.cincin.map((c) => c.label), ["10 km", "25 km", "50 km"]);
  assert.equal(PetaKabar.rencanaTerdekat(null, GUNUNG), null);
  assert.equal(PetaKabar.rencanaTerdekat(POSISI, []), null);
});

test("cincinJarak: 10, 25, 50 km hanya bila gunung terdekat paling jauh 100 km", () => {
  for (const km of [0, 6.6, 99.9, 100]) assert.deepEqual(PetaKabar.cincinJarak(km), [10, 25, 50], String(km));
  for (const km of [100.1, 500, -1, NaN, undefined]) assert.deepEqual(PetaKabar.cincinJarak(km), [], String(km));
  assert.deepEqual(PetaKabar.rencanaTerdekat({ lat: 0, lon: 100 }, GUNUNG).cincin, []);
});

test("rencanaGunung: satu gunung berpusat di gunung dengan zoom 11, banyak gunung memakai kotak batas", () => {
  const satu = PetaKabar.rencanaGunung([GUNUNG[0]]);
  assert.deepEqual(satu.batas, [[-7.54, 110.446], [-7.54, 110.446]]);
  assert.equal(satu.zoomMaks, 11);
  assert.deepEqual(PetaKabar.rencanaGunung(GUNUNG).batas, [[-7.54, 110.07], [-7.384, 110.446]]);
  assert.equal(PetaKabar.rencanaGunung([]), null);
  assert.equal(PetaKabar.rencanaGunung([{ nama: "Tanpa Titik" }]), null);
});

test("rencanaJawaban: level lebih dari 10 gunung tidak menggerakkan peta", () => {
  const banyak = Array.from({ length: 11 }, (_, i) => ({ lat: -7 - i * 0.1, lon: 110 }));
  assert.equal(PetaKabar.rencanaJawaban({ jenis: "level", gunung: banyak }), null);
  assert.ok(PetaKabar.rencanaJawaban({ jenis: "level", gunung: banyak.slice(0, 10) }));
  assert.equal(PetaKabar.rencanaJawaban(null), null);
});

const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });

test("paddingSheet: sheet di bawah (HP) mengisi padding bawah, di kiri (PC dan landscape) padding kiri", () => {
  const hp = PetaKabar.paddingSheet(rect(16, 280, 328, 331), rect(0, 0, 360, 627), 144);
  assert.equal(hp.bawah, 368);
  assert.equal(hp.atas, 144);
  assert.ok(hp.kiri <= 24);
  const pc = PetaKabar.paddingSheet(rect(24, 88, 400, 607), rect(0, 0, 1280, 711), 88);
  assert.equal(pc.kiri, 440);
  assert.ok(pc.bawah <= 24);
  const tidur = PetaKabar.paddingSheet(rect(16, 16, 400, 239), rect(0, 0, 640, 263), 64);
  assert.equal(tidur.kiri, 432);
  for (const p of [hp, pc, tidur]) for (const n of Object.values(p)) assert.equal(n % 8, 0);
});

test("paddingSheet: selalu menyisakan ruang peta", () => {
  const p = PetaKabar.paddingSheet(rect(16, 80, 328, 531), rect(0, 0, 360, 627), 144);
  assert.ok(p.atas + p.bawah <= 627 - 48);
  const s = PetaKabar.paddingSheet(rect(16, 16, 400, 199), rect(0, 0, 480, 223));
  assert.ok(s.kiri + s.kanan <= 480 - 48);
});

function buatPengaturPalsu() {
  const catatan = { digambar: [], bersih: 0 };
  const antre = new Map();
  let nomor = 0;
  const pengatur = PetaKabar.buatPengatur({
    gambar: (r) => catatan.digambar.push(r),
    bersihkan: () => catatan.bersih++,
    jadwal: (f) => (antre.set(++nomor, f), nomor),
    batal: (t) => antre.delete(t),
  });
  const jalankan = () => {
    for (const [t, f] of [...antre]) {
      antre.delete(t);
      f();
    }
  };
  return { pengatur, catatan, antre, jalankan };
}

test("pengatur: jawaban sama tidak digambar ulang, jawaban baru membersihkan dulu, batal sebelum digambar", () => {
  const p = buatPengaturPalsu();
  const a = { jenis: "gunung", gunung: [GUNUNG[0]] };
  p.pengatur.atur(a);
  p.jalankan();
  p.pengatur.atur(a);
  p.jalankan();
  assert.equal(p.catatan.digambar.length, 1);
  p.pengatur.atur({ jenis: "gunung", gunung: [GUNUNG[1]] });
  assert.equal(p.catatan.bersih, 1);
  p.pengatur.bersihkan();
  assert.equal(p.antre.size, 0, "tidak ada gambar tertunda");
  assert.equal(p.catatan.digambar.length, 1);
  p.pengatur.bersihkan();
  assert.equal(p.catatan.bersih, 2, "membersihkan yang sudah bersih tidak melakukan apa-apa");
});

test("15 kali buka, tanya, tutup: peta selalu bersih, tanpa antrean atau pendengar menumpuk", () => {
  const p = buatPengaturPalsu();
  const jarak = Jarak.buatPengendali({ geolokasi: null, penyimpanan: () => null });
  let pengikut = 0;
  const ikuti = jarak.ikuti;
  const bungkus = Object.assign({}, jarak, { ikuti: (f) => (pengikut++, ((l) => () => (pengikut--, l()))(ikuti(f))) });
  jarak.tetapkanManual(POSISI.lat, POSISI.lon);
  const panggilan = [];
  for (let i = 0; i < 15; i++) {
    const isi = KataSiapa.buatIsi(buatDokumenPalsu(), {
      tutup() {}, ambilDaftar: () => GUNUNG, ambilKonteks: () => ({ waktuWib: null, pita: null, laporan: {} }), lihatDiPeta() {}, jarak: bungkus,
      aksiPeta: (x) => (panggilan.push(x), p.pengatur.atur(x)),
    });
    isi.akar.cariKelas("kabar-saran__tombol")[0].picu("click");
    p.jalankan();
    assert.ok("data-peta" in isi.akar.atribut);
    isi.segarkan();
    if (i % 2) isi.akar.cariKelas("kabar-hapus")[0].picu("click");
    isi.lepas();
    assert.equal(p.antre.size, 0);
    assert.equal(pengikut, 0);
    assert.equal(panggilan.at(-1), null);
  }
  assert.equal(p.catatan.digambar.length, 15, "satu gambar per putaran, penyegaran data tidak menggambar ulang");
  assert.equal(p.catatan.bersih, 15);
});

test("catatan cincin hanya bila cincin tampil; Hapus data saya membersihkan peta", () => {
  const jarak = Jarak.buatPengendali({ geolokasi: null, penyimpanan: () => null });
  const panggilan = [];
  const isi = KataSiapa.buatIsi(buatDokumenPalsu(), {
    tutup() {}, ambilDaftar: () => GUNUNG, ambilKonteks: () => ({ waktuWib: null, pita: null, laporan: {} }), lihatDiPeta() {}, jarak,
    aksiPeta: (x) => panggilan.push(x),
  });
  const teks = () => isi.akar.semua().map((e) => e._teks).join(" ");
  jarak.tetapkanManual(POSISI.lat, POSISI.lon);
  isi.akar.cariKelas("kabar-saran__tombol")[0].picu("click");
  assert.ok(teks().includes(KataSiapa.TEKS.cincinCatatan));
  jarak.tetapkanManual(0, 100);
  assert.ok(!teks().includes(KataSiapa.TEKS.cincinCatatan));
  assert.equal(panggilan.at(-1).jenis, "terdekat");
  jarak.hapus();
  assert.equal(panggilan.at(-1), null);
  assert.ok(!("data-peta" in isi.akar.atribut));
  assert.match(baca("app.js"), /kendaliJarak\.hapus\(\);\s*petaKabar\.bersihkan\(\);/);
});

test("tanpa jaringan dan tanpa kata terlarang; lapisan peta tidak interaktif dan tanpa warna level", () => {
  const modul = baca("peta-kabar.js");
  assert.doesNotMatch(modul, /\bfetch\b|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|document\.|\bL\./);
  const app = baca("app.js");
  const bagian = app.slice(app.indexOf("// ---- Jawaban Kata Siapa di peta ----"), app.indexOf("const petaKabar ="));
  assert.ok(bagian.length > 0);
  assert.doesNotMatch(bagian, /\bfetch\b|warna-level|#[0-9a-fA-F]{6}|interactive: true|lapisanMarker|Krb/);
  for (const t of Object.values(KataSiapa.TEKS)) assert.doesNotMatch(t, TERLARANG, t);
});
