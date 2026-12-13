// Tes rencana gambar peta Kata Siapa (public/peta-kabar.js) dan pembersihan lapisan. Data karangan (sample).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const PetaKabar = require("../public/peta-kabar");
const Jarak = require("../public/jarak");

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

