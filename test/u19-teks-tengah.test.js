// U19: keseimbangan teks vertikal. Angka dari fungsi murni (tanpa Chrome) dan token koreksi satu sumber.
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const T = require("../scripts/lib/ukur-teks");

const publik = path.join(__dirname, "..", "public");
const baca = (n) => fs.readFileSync(path.join(publik, n), "utf8");

test("marginTinta: teks tepat di tengah selisih 0", () => {
  // kotak 32, baris teks 16 di y 8, ascent 12, kapital 9 di atas baseline: tinta 11..20, margin 11 dan 12
  const m = T.marginTinta({ kotakAtas: 0, kotakBawah: 32, teksAtas: 8, ascent: 12, kapitalAtas: 9, kapitalBawah: 0 });
  assert.equal(m.atas, 11);
  assert.equal(m.bawah, 12);
  assert.equal(m.selisih, 1);
  assert.ok(T.seimbang(m));
});

test("marginTinta: line-height 24 di isi 16 (kasus tooltip PC) menggeser teks ke bawah dan gagal", () => {
  const m = T.marginTinta({ kotakAtas: 0, kotakBawah: 32, teksAtas: 12, ascent: 12, kapitalAtas: 9, kapitalBawah: 0 });
  assert.equal(m.atas, 15);
  assert.equal(m.bawah, 8);
  assert.ok(!T.seimbang(m));
});

test("gabungTinta: blok dua baris memakai kapital baris pertama dan baseline baris terakhir", () => {
  const m = T.gabungTinta(0, 56, [
    { teksAtas: 8, ascent: 16, kapitalAtas: 12, kapitalBawah: 0 },
    { teksAtas: 32, ascent: 12, kapitalAtas: 9, kapitalBawah: 0 },
  ]);
  assert.equal(m.atas, 12);
  assert.equal(m.bawah, 12);
  assert.equal(m.selisih, 0);
  assert.equal(T.gabungTinta(0, 10, []), null);
});

test("koreksiEm: selisih 2 px pada font 24 px jadi sekitar 0,0417em", () => {
  const m = { atas: 16, bawah: 14, selisih: 2 };
  assert.ok(Math.abs(T.koreksiEm(m, 24) + 1 / 24) < 1e-9);
});

test("token --koreksi-teks-vertikal hanya didefinisikan di tokens.css", () => {
  assert.match(baca("tokens.css"), /--koreksi-teks-vertikal:\s*[\d.]+em;/);
  for (const f of fs.readdirSync(publik).filter((n) => /\.(css|js|html)$/.test(n) && n !== "tokens.css")) {
    assert.doesNotMatch(baca(f), /--koreksi-teks-vertikal\s*:/, f + " tidak boleh mendefinisikan token koreksi");
  }
});

test("label-nama: flex dengan align-items center (line-height tetap milik .t-*)", () => {
  const css = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const blok = css.match(/\.label-nama\s*\{[^}]*\}/)[0];
  assert.match(blok, /display:\s*flex/);
  assert.match(blok, /align-items:\s*center/);
  assert.doesNotMatch(blok, /line-height/);
});
