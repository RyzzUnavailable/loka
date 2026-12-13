"use strict";
// Fungsi murni skrip ukur tampilan (scripts/lib/ukur-murni.js). Tidak menjalankan Chrome.

const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../scripts/lib/ukur-murni");
const { periksa } = require("../scripts/ukur-tampilan");

test("irisan: beririsan, bersentuhan, terpisah, bersarang", () => {
  const a = { x: 0, y: 0, w: 100, h: 50 };
  assert.deepEqual(M.irisan(a, { x: 90, y: 40, w: 100, h: 50 }), { w: 10, h: 10 });
  assert.equal(M.irisan(a, { x: 100, y: 0, w: 10, h: 10 }), null, "sisi bersentuhan bukan tabrakan");
  assert.equal(M.irisan(a, { x: 200, y: 200, w: 10, h: 10 }), null);
  assert.equal(M.bertabrakan(a, { x: 10, y: 10, w: 5, h: 5 }), true);
  assert.equal(M.berisi(a, { x: 10, y: 10, w: 5, h: 5 }), true);
  assert.equal(M.berisi(a, { x: 98, y: 10, w: 5, h: 5 }), false);
});

test("kelipatan8: nilai pas, pecahan kecil, bukan kelipatan", () => {
  assert.equal(M.kelipatan8(0), true);
  assert.equal(M.kelipatan8(48), true);
  assert.equal(M.kelipatan8(48.004), true);
  assert.equal(M.kelipatan8(49), false);
  assert.equal(M.kelipatan8(35), false);
  assert.equal(M.kelipatan8(12, 4), true);
});

test("jarakAntar: sumbu y, sumbu x, beririsan, diagonal", () => {
  const a = { x: 0, y: 0, w: 48, h: 48 };
  assert.deepEqual(M.jarakAntar(a, { x: 0, y: 56, w: 48, h: 48 }), { sumbu: "y", jarak: 8 });
  assert.deepEqual(M.jarakAntar({ x: 64, y: 0, w: 8, h: 48 }, a), { sumbu: "x", jarak: 16 });
  assert.equal(M.jarakAntar(a, { x: 10, y: 10, w: 8, h: 8 }), null);
  assert.equal(M.jarakAntar(a, { x: 100, y: 100, w: 8, h: 8 }), null);
});

test("letakSesuai: menempel di bawah tidak disalahkan oleh tinggi layar ganjil", () => {
  // layar 844 tinggi, komponen 48 tinggi dengan jarak bawah 16 -> y = 780 (bukan kelipatan 8)
  const hasil = M.letakSesuai({ x: 16, y: 780, w: 100, h: 48 }, 390, 844);
  assert.deepEqual(hasil, { x: true, y: true });
  assert.deepEqual(M.letakSesuai({ x: 35, y: 659, w: 320, h: 48 }, 390, 844), { x: true, y: false }, "x dipusatkan, y tidak punya alasan");
});

test("letakSesuai (U18): dipusatkan, menempel ke tetangga, dan menempel di safe area tidak ditandai", () => {
  // menu fitur 320 lebar di layar 390: kiri 35 = kanan 35, tidak ditandai karena x absolut
  assert.equal(M.letakSesuai({ x: 35, y: 100, w: 320, h: 56 }, 390, 844).x, true);
  // kiri 35, kanan 36: tidak dipusatkan dan bukan kelipatan 8
  assert.equal(M.letakSesuai({ x: 35, y: 100, w: 319, h: 56 }, 390, 844).x, false);
  // menempel 16 di atas strip yang tingginya ganjil: y = 659 ditandai tanpa tetangga, lolos dengan tetangga
  const bar = { x: 35, y: 659, w: 320, h: 56 };
  const strip = { x: 0, y: 731, w: 390, h: 113 };
  assert.equal(M.letakSesuai(bar, 390, 844).y, false);
  assert.equal(M.letakSesuai(bar, 390, 844, {}, [strip]).y, true);
  // menempel di safe area atas 47
  assert.equal(M.letakSesuai({ x: 16, y: 47, w: 100, h: 48 }, 390, 844).y, false);
  assert.equal(M.letakSesuai({ x: 16, y: 47, w: 100, h: 48 }, 390, 844, { atas: 47 }).y, true);
});

test("ukuranSesuai (U18): ukuran kelipatan 8, garis 1px, dan membentang di antara dua jarak tepi 16", () => {
  assert.deepEqual(M.ukuranSesuai({ x: 16, y: 16, w: 48, h: 56 }, 390, 844), { w: true, h: true });
  assert.deepEqual(M.ukuranSesuai({ x: 16, y: 16, w: 358, h: 699 }, 390, 844), { w: true, h: false }, "lebar 358 = 390 - 16 - 16");
  assert.deepEqual(M.ukuranSesuai({ x: 17, y: 16, w: 357, h: 49 }, 390, 844), { w: false, h: true }, "49 = 48 + garis 1px");
});

test("jarakCariHp dan periksaCariHp (U18): atas, kiri, kanan, kolom ke judul semua 16", () => {
  const c = {
    kartu: { x: 16, y: 16, w: 358, h: 400 }, baris: { x: 32, y: 32, w: 326, h: 48 }, kolom: { x: 32, y: 32, w: 270, h: 48 },
    tutup: { x: 310, y: 32, w: 48, h: 48 }, kepala: { x: 32, y: 96, w: 326, h: 48 }, judul: { x: 32, y: 108, w: 90, h: 24 },
    jumlah: { x: 330, y: 108, w: 28, h: 24 }, daftar: { x: 24, y: 160, w: 342, h: 200 },
  };
  assert.deepEqual(M.jarakCariHp(c), { atas: 16, kiri: 16, kanan: 16, kolomKeJudul: 16, judulKeDaftar: 16, tinggiKolom: 48, tinggiTutup: 48 });
  assert.deepEqual(M.periksaCariHp(c), []);
  assert.match(M.ringkasCariHp(c), /atas 16, kiri 16, kanan\(X\) 16, kolom-judul 16, judul-daftar 16/);
  const rapat = { ...c, kolom: { ...c.kolom, y: 24 }, kartu: { ...c.kartu, y: 16 } };
  assert.match(M.periksaCariHp(rapat).join(), /jarak atas = 8 \(harus 16\)/);
  assert.match(M.periksaCariHp({ ...c, kolom: { ...c.kolom, h: 40 } }).join(), /tinggi kolom cari = 40/);
  assert.ok(M.AKSI.includes("cari-hp-terbuka"));
});

test("rasioKontras: hitam putih 21, sama 1, hex pendek, oklch, rgb", () => {
  assert.ok(Math.abs(M.rasioKontras([0, 0, 0], [255, 255, 255]) - 21) < 0.01);
  assert.equal(M.rasioKontras([10, 20, 30], [10, 20, 30]), 1);
  assert.deepEqual(M.bacaWarna("#fff"), [255, 255, 255]);
  assert.deepEqual(M.bacaWarna("#414833"), [65, 72, 51]);
  assert.deepEqual(M.bacaWarna("rgb(1, 2, 3)"), [1, 2, 3]);
  const putih = M.bacaWarna("oklch(100% 0 0)");
  assert.deepEqual(putih, [255, 255, 255]);
  assert.equal(M.bacaWarna("bukan warna"), null);
  assert.equal(M.bacaWarna(42), null);
});

test("bacaArgumen: bawaan, nilai khusus, dan galat", () => {
  const b = M.bacaArgumen([]);
  assert.equal(b.viewports.length, 4);
  assert.equal(b.aksi, "default");
  assert.equal(b.rinci, false);
  const o = M.bacaArgumen(["--viewports", "390x844", "--aksi", "krb-nyala", "--inset", "47,0,34,0", "--rinci"]);
  assert.deepEqual(o.viewports, [{ w: 390, h: 844 }]);
  assert.equal(o.aksi, "krb-nyala");
  assert.deepEqual(o.inset, { atas: 47, kanan: 0, bawah: 34, kiri: 0 });
  assert.equal(o.rinci, true);
  assert.throws(() => M.bacaArgumen(["--aksi", "ngawur"]));
  assert.throws(() => M.bacaArgumen(["--viewports", "390"]));
  assert.throws(() => M.bacaArgumen(["--inset", "1,2,3"]));
  assert.throws(() => M.bacaArgumen(["--apa"]));
  assert.throws(() => M.bacaArgumen(["--aksi"]));
});

test("periksa: tabrakan, scroll, luber, ketuk, dan data bersih", () => {
  const dasar = { innerW: 400, innerH: 800, scrollH: 800, scrollW: 400 };
  const bersih = periksa({ ...dasar, komponen: [
    { nama: "a", x: 16, y: 16, w: 48, h: 48, ketuk: [{ el: "#a", w: 48, h: 48 }], luber: [] },
    { nama: "b", x: 16, y: 72, w: 48, h: 48, ketuk: [], luber: [] },
  ] });
  assert.deepEqual(bersih, []);
  const kotor = periksa({ ...dasar, scrollH: 900, komponen: [
    { nama: "a", x: 16, y: 16, w: 48, h: 48, ketuk: [{ el: "#a", w: 40, h: 48 }], luber: [{ el: "x", scroll: 90, klien: 80 }] },
    { nama: "b", x: 40, y: 40, w: 48, h: 48, ketuk: [], luber: [] },
  ] });
  const jenis = new Set(kotor.map((m) => m.jenis));
  for (const j of ["tabrakan", "scroll", "luber", "ketuk"]) assert.ok(jenis.has(j), "harus ada " + j);
});
