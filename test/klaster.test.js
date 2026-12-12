// Tes klaster grid (public/klaster.js): fungsi murni, tanpa DOM dan tanpa Leaflet.
// Semua gunung di sini data contoh (sample), bukan data MAGMA.

const test = require("node:test");
const assert = require("node:assert/strict");
const Klaster = require("../public/klaster");

function gunung(nama, level, lat = -7, lon = 110) {
  return { kode: nama, nama: nama + " (sample)", level, lat, lon };
}

// Titik siap kelompok: id urut, x dan y piksel.
function titik(daftar) {
  return daftar.map(([g, x, y], id) => ({ id, gunung: g, x, y }));
}

const NORMAL = { sel: 48, zoomMaks: 9 };

test("nilai per tier (19.3): Hemat sel 64 sampai zoom 11, Normal dan Penuh sel 48 sampai zoom 9", () => {
  assert.deepEqual(Klaster.pengaturanTier("hemat"), { SEL_KLASTER: 64, ZOOM_KLASTER_MAKS: 11 });
  assert.deepEqual(Klaster.pengaturanTier("normal"), { SEL_KLASTER: 48, ZOOM_KLASTER_MAKS: 9 });
  assert.deepEqual(Klaster.pengaturanTier("penuh"), { SEL_KLASTER: 48, ZOOM_KLASTER_MAKS: 9 });
  assert.deepEqual(Klaster.pengaturanTier(undefined), Klaster.pengaturanTier("normal"), "tier kosong dianggap normal");
  assert.deepEqual(Klaster.pengaturanTier("aneh"), Klaster.pengaturanTier("normal"));
});

test("langkah 1, sel grid: Math.floor(x / sel) dan Math.floor(y / sel)", () => {
  const kelompok = Klaster.kelompokkanSel(
    titik([
      [gunung("A", 1), 0, 0],
      [gunung("B", 1), 47, 47], // sel sama dengan A
      [gunung("C", 1), 48, 0], // sel kanannya
      [gunung("D", 1), 0, 48], // sel bawahnya
      [gunung("E", 1), -1, 0], // sel kirinya (koordinat layer bisa negatif)
    ]),
    48
  );
  assert.deepEqual(kelompok.map((isi) => isi.map((t) => t.id)), [[0, 1], [2], [3], [4]]);
  assert.deepEqual(Klaster.kelompokkanSel(titik([[gunung("A", 1), 63, 0], [gunung("B", 1), 64, 0]]), 64).length, 2);
});

test("bertumpuk: visual beririsan, atau kotak sentuh beririsan lebih dari setengah", () => {
  const satu = (x, y) => [{ x, y }];
  const dua = (x, y) => [{ x, y }, { x, y }];
  // Marker: visual 32 lebar. Selisih 31 masih beririsan, 32 pas bersentuhan.
  assert.equal(Klaster.bertumpuk(satu(0, 0), satu(31, 0)), true);
  // Selisih 32: visual tidak beririsan, kotak sentuh 48 beririsan 16/48 = 1/3, tidak digabung.
  assert.equal(Klaster.bertumpuk(satu(0, 0), satu(32, 0)), false);
  // Selisih 23 ke kanan dan 24 ke bawah: visual tidak beririsan (tinggi 24),
  // kotak sentuh beririsan 25 x 24 = 600 dari 2304 (26%), tidak digabung.
  assert.equal(Klaster.bertumpuk(satu(0, 0), satu(23, 24)), false);
  // Klaster (visual 56x32) dan marker yang alasnya 40px di kanan: visual klaster sampai x 28,
  // visual marker mulai x 24, jadi beririsan.
  assert.equal(Klaster.bertumpuk(dua(0, 0), satu(40, 16)), true);
  // Klaster dengan klaster: selisih 56 bersentuhan saja (visual tidak beririsan), sentuh 8/64.
  assert.equal(Klaster.bertumpuk(dua(0, 0), dua(56, 0)), false);
  assert.equal(Klaster.bertumpuk(dua(0, 0), dua(55, 0)), true);
});

test("langkah 2, gabung tumpuk: tetangga di sel sebelah yang bertumpuk ikut digabung, berulang", () => {
  const t = titik([
    [gunung("A", 1), 47, 10],
    [gunung("B", 1), 49, 10], // sel sebelah A, 2px saja
    [gunung("C", 1), 300, 10],
  ]);
  assert.equal(Klaster.kelompokkanSel(t, 48).length, 3, "grid saja memisahkan A dan B");
  const gabung = Klaster.gabungTumpuk(Klaster.kelompokkanSel(t, 48));
  assert.deepEqual(gabung.map((isi) => isi.map((x) => x.id).sort()), [[0, 1], [2]]);

  // Rantai: A+B jadi klaster, klaster baru bertumpuk dengan D, jadi D ikut masuk.
  const rantai = titik([
    [gunung("A", 1), 47, 10],
    [gunung("B", 1), 49, 10],
    [gunung("D", 1), 80, 48], // sel (1, 1); tidak bertumpuk dengan A atau B sendiri, tapi dengan klaster A+B
  ]);
  const [ka, kb, kd] = Klaster.kelompokkanSel(rantai, 48);
  assert.equal(Klaster.bertumpuk(ka, kd) || Klaster.bertumpuk(kb, kd), false);
  assert.equal(Klaster.gabungTumpuk(Klaster.kelompokkanSel(rantai, 48)).length, 1);
});

test("kelompokkan: hasil akhir tidak punya dua butir yang masih bertumpuk", () => {
  // 30 titik acak tapi tetap (pseudo-random sederhana), dicek semua pasangan.
  let benih = 7;
  const acak = () => ((benih = (benih * 9301 + 49297) % 233280) / 233280);
  const data = titik(Array.from({ length: 30 }, (_, i) => [gunung("G" + i, 1 + (i % 4)), acak() * 400, acak() * 400]));
  const hasil = Klaster.kelompokkan(data, { ...NORMAL, zoom: 6 });
  const isi = hasil.map((b) => (b.jenis === "gunung" ? [data[b.id]] : b.anggota));
  for (let i = 0; i < isi.length; i++) {
    for (let j = i + 1; j < isi.length; j++) assert.equal(Klaster.bertumpuk(isi[i], isi[j]), false);
  }
  assert.equal(isi.flat().length, 30, "tidak ada gunung yang hilang atau ganda");
});

test("sel 1 gunung jadi marker biasa, sel 2+ jadi satu klaster", () => {
  const hasil = Klaster.kelompokkan(
    titik([
      [gunung("A", 1), 10, 10],
      [gunung("B", 2), 20, 20],
      [gunung("C", 1), 30, 30],
      [gunung("D", 1), 500, 500],
    ]),
    { ...NORMAL, zoom: 6 }
  );
  assert.equal(hasil.length, 2);
  const k = hasil.find((b) => b.jenis === "klaster");
  assert.equal(k.anggota.length, 3);
  const g = hasil.find((b) => b.jenis === "gunung");
  assert.equal(g.gunung.nama, "D (sample)");
});

test("klaster di titik rata-rata anggota (lintang dan bujur)", () => {
  const [k] = Klaster.kelompokkan(
    titik([
      [gunung("A", 1, -7, 110), 1, 1],
      [gunung("B", 1, -8, 112), 2, 2],
      [gunung("C", 1, -9, 111), 3, 3],
    ]),
    { ...NORMAL, zoom: 5 }
  );
  assert.equal(k.jenis, "klaster");
  assert.equal(k.lat, -8);
  assert.equal(k.lon, 111);
});

test("klaster memakai level TERTINGGI anggota, tidak dirata-rata dan tidak diubah", () => {
  const [k] = Klaster.kelompokkan(
    titik([
      [gunung("A", 1), 1, 1],
      [gunung("B", 3), 2, 2],
      [gunung("C", 1), 3, 3],
      [gunung("D", 2), 4, 4],
    ]),
    { ...NORMAL, zoom: 5 }
  );
  assert.equal(k.levelTertinggi, 3);
  // Level tiap anggota tetap seperti data.
  assert.deepEqual(k.anggota.map((a) => a.gunung.level), [3, 2, 1, 1]);
});

test("klaster mati di atas zoom maksimum, aktif tepat di zoom maksimum", () => {
  const data = titik([
    [gunung("A", 1), 1, 1],
    [gunung("B", 1), 2, 2],
  ]);
  assert.equal(Klaster.kelompokkan(data, { ...NORMAL, zoom: 9 }).length, 1, "Normal zoom 9 masih klaster");
  const mati = Klaster.kelompokkan(data, { ...NORMAL, zoom: 10 });
  assert.equal(mati.length, 2, "Normal zoom 10 semua jadi marker");
  assert.ok(mati.every((b) => b.jenis === "gunung"));

  const hemat = { sel: 64, zoomMaks: 11 };
  assert.equal(Klaster.kelompokkan(data, { ...hemat, zoom: 11 }).length, 1, "Hemat zoom 11 masih klaster");
  assert.equal(Klaster.kelompokkan(data, { ...hemat, zoom: 12 }).length, 2, "Hemat zoom 12 semua jadi marker");
});

test("sel per tier: jarak 56px terpisah di Normal (48), menyatu di Hemat (64)", () => {
  const data = titik([
    [gunung("A", 1), 8, 8],
    [gunung("B", 1), 56, 8],
  ]);
  assert.equal(Klaster.kelompokkan(data, { sel: 48, zoomMaks: 9, zoom: 5 }).length, 2);
  assert.equal(Klaster.kelompokkan(data, { sel: 64, zoomMaks: 11, zoom: 5 }).length, 1);
});

test("urutan hasil (urutan tambah dan Tab): level tertinggi dulu, lalu nama A-Z", () => {
  const hasil = Klaster.kelompokkan(
    titik([
      [gunung("Bromo", 2), 0, 0],
      [gunung("Agung", 1), 100, 0],
      [gunung("Merapi", 3), 200, 0],
      [gunung("Awu", 2), 300, 0],
      [gunung("Kelud", 1), 400, 0],
      [gunung("Lewotobi", 4), 410, 10], // klaster bersama Kelud, level tertinggi 4
    ]),
    { ...NORMAL, zoom: 5 }
  );
  const nama = hasil.map((b) => (b.jenis === "gunung" ? b.gunung.nama : "klaster:" + b.anggota[0].gunung.nama));
  assert.deepEqual(nama, [
    "klaster:Lewotobi (sample)",
    "Merapi (sample)",
    "Awu (sample)",
    "Bromo (sample)",
    "Agung (sample)",
  ]);
});

test("bandingkanGunung: level turun, lalu nama A-Z", () => {
  const daftar = [gunung("Lokon", 1), gunung("Dempo", 2), gunung("Ibu", 1), gunung("Semeru", 3)];
  assert.deepEqual(daftar.sort(Klaster.bandingkanGunung).map((g) => g.kode), ["Semeru", "Dempo", "Ibu", "Lokon"]);
});

test("zIndex: level x 100, terpilih 1000", () => {
  assert.equal(Klaster.zIndexGunung(1, false), 100);
  assert.equal(Klaster.zIndexGunung(4, false), 400);
  assert.equal(Klaster.zIndexGunung(1, true), 1000);
  assert.equal(Klaster.zIndexGunung(4, true), 1000);
});

test("kunci susunan: berubah kalau anggota berubah, sama kalau susunan sama", () => {
  const data = titik([
    [gunung("A", 1), 1, 1],
    [gunung("B", 1), 2, 2],
    [gunung("C", 1), 300, 300],
  ]);
  const kunci = (hasil) => hasil.map(Klaster.kunciButir).join("|");
  const a = kunci(Klaster.kelompokkan(data, { ...NORMAL, zoom: 5 }));
  assert.equal(a, kunci(Klaster.kelompokkan(data, { ...NORMAL, zoom: 5 })));
  assert.equal(a, "k:0,1|g:2");
  assert.notEqual(a, kunci(Klaster.kelompokkan(data, { ...NORMAL, zoom: 10 })));
});

test("ARIA klaster (11.2): jumlah dan label level dinamis dari Gunung.labelLevel", () => {
  assert.equal(Klaster.labelKlaster(12, 2), "12 gunung, level tertinggi Level II (Waspada). Ketuk untuk memperbesar.");
  assert.equal(Klaster.labelKlaster(3, 4), "3 gunung, level tertinggi Level IV (Awas). Ketuk untuk memperbesar.");
  assert.equal(Klaster.labelKlaster(2, 1), "2 gunung, level tertinggi Level I (Normal). Ketuk untuk memperbesar.");
});

test("daftar kosong menghasilkan susunan kosong", () => {
  assert.deepEqual(Klaster.kelompokkan([], { ...NORMAL, zoom: 5 }), []);
});
