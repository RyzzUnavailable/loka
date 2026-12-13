// Tes logika data gunung (public/gunung.js). Semua data karangan (sample).

const test = require("node:test");
const assert = require("node:assert/strict");
const Gunung = require("../public/gunung");
const { DAFTAR_CONTOH, DAFTAR_DEMO } = require("./pembantu/data-contoh");

const MENIT = 60 * 1000;

test("label level persis seperti MAGMA", () => {
  assert.equal(Gunung.labelLevel(1), "Level I (Normal)");
  assert.equal(Gunung.labelLevel(2), "Level II (Waspada)");
  assert.equal(Gunung.labelLevel(3), "Level III (Siaga)");
  assert.equal(Gunung.labelLevel(4), "Level IV (Awas)");
  assert.equal(Gunung.labelLevel(0), null);
  assert.equal(Gunung.labelLevel(5), null);
  assert.deepEqual(Gunung.DAFTAR_LEVEL, [1, 2, 3, 4]);
});

test("nama pendek level diambil dari label MAGMA, tidak ditulis ulang", () => {
  assert.deepEqual(Gunung.DAFTAR_LEVEL.map(Gunung.namaPendek), ["Normal", "Waspada", "Siaga", "Awas"]);
  assert.equal(Gunung.namaPendek(0), null);
  assert.equal(Gunung.namaPendek(5), null);
});

test("ubahAngka: angka dan teks angka diterima, selain itu null", () => {
  assert.equal(Gunung.ubahAngka(5), 5);
  assert.equal(Gunung.ubahAngka(-7.54), -7.54);
  assert.equal(Gunung.ubahAngka(" -7.54 "), -7.54);
  assert.equal(Gunung.ubahAngka("-7,54"), -7.54);
  for (const buruk of ["", "  ", "abc", null, undefined, NaN, Infinity, true, [], {}]) {
    assert.equal(Gunung.ubahAngka(buruk), null, String(buruk));
  }
});

test("normalisasiLevel: hanya bilangan bulat 1 sampai 4", () => {
  for (const baik of [1, 2, 3, 4, "1", "4", " 3 "]) {
    assert.equal(Gunung.normalisasiLevel(baik), Number(baik));
  }
  for (const buruk of [0, 5, 9, -1, 2.5, "2.5", "x", "", null, undefined, true, NaN]) {
    assert.equal(Gunung.normalisasiLevel(buruk), null, String(buruk));
  }
});

test("normalisasiKoordinat: valid, tidak valid, dan batas", () => {
  assert.deepEqual(Gunung.normalisasiKoordinat(-7.5, 110.4), { lat: -7.5, lon: 110.4 });
  assert.deepEqual(Gunung.normalisasiKoordinat("-5.1", "105.3"), { lat: -5.1, lon: 105.3 });
  assert.deepEqual(Gunung.normalisasiKoordinat(0, 100), { lat: 0, lon: 100 }, "garis khatulistiwa itu valid");
  assert.deepEqual(Gunung.normalisasiKoordinat(90, 180), { lat: 90, lon: 180 });
  assert.deepEqual(Gunung.normalisasiKoordinat(-90, -180), { lat: -90, lon: -180 });

  const buruk = [
    [0, 0],
    ["0", "0"],
    [91, 100],
    [-91, 100],
    [10, 181],
    [10, -181],
    ["bukan angka", 100],
    [10, null],
    [undefined, 100],
    ["", ""],
    [NaN, 100],
    [10, Infinity],
  ];
  for (const [lat, lon] of buruk) {
    assert.equal(Gunung.normalisasiKoordinat(lat, lon), null, `${lat}, ${lon}`);
  }
});

test("normalisasiGunung: item lengkap", () => {
  const hasil = Gunung.normalisasiGunung(DAFTAR_CONTOH[0]);

  assert.equal(hasil.ok, true);
  assert.deepEqual(hasil.gunung, {
    kode: "CT1",
    nama: "Gunung Contoh A (sample)",
    kabupaten: "Kabupaten Contoh (sample)",
    provinsi: "Provinsi Contoh (sample)",
    elevasi: 2968,
    lat: -7.5,
    lon: 110.4,
    level: 1,
  });
});

test("normalisasiGunung: field teks kosong diganti 'Tidak tersedia', elevasi rusak jadi null", () => {
  const hasil = Gunung.normalisasiGunung({
    ga_lat_gapi: 1, ga_lon_gapi: 100, ga_status: 2, ga_elev_gapi: "tinggi",
  });

  assert.equal(hasil.ok, true);
  assert.equal(hasil.gunung.nama, "Nama tidak tersedia");
  assert.equal(hasil.gunung.kabupaten, "Tidak tersedia");
  assert.equal(hasil.gunung.provinsi, "Tidak tersedia");
  assert.equal(hasil.gunung.elevasi, null);
  assert.equal(Gunung.teksElevasi(hasil.gunung.elevasi), "Tidak tersedia");
});

test("normalisasiGunung: bukan objek dilewati dengan alasan 'bentuk'", () => {
  for (const buruk of [null, undefined, 5, "teks", [], [1, 2]]) {
    const hasil = Gunung.normalisasiGunung(buruk);
    assert.equal(hasil.ok, false);
    assert.equal(hasil.alasan, "bentuk");
  }
});

test("normalisasiGunung: koordinat atau level tidak valid dilewati dengan alasannya", () => {
  const dasar = { ga_nama_gapi: "Gunung Uji (sample)", ga_lat_gapi: 1, ga_lon_gapi: 100, ga_status: 1 };

  assert.deepEqual(Gunung.normalisasiGunung({ ...dasar, ga_lat_gapi: "x" }), {
    ok: false, nama: "Gunung Uji (sample)", alasan: "koordinat",
  });
  assert.deepEqual(Gunung.normalisasiGunung({ ...dasar, ga_status: 9 }), {
    ok: false, nama: "Gunung Uji (sample)", alasan: "level",
  });
  assert.equal(Gunung.normalisasiGunung({ ...dasar, ga_lat_gapi: "x", ga_status: 9 }).alasan, "koordinat");
  assert.equal(Gunung.normalisasiGunung({ ga_lat_gapi: "x" }).nama, "(tanpa nama)");
});

test("prosesDaftar: data campuran, hitung per level, data rusak dilaporkan", () => {
  const hasil = Gunung.prosesDaftar(DAFTAR_DEMO);

  assert.equal(hasil.gunung.length, 13);
  assert.deepEqual(hasil.hitung, { 1: 4, 2: 5, 3: 2, 4: 2 });
  assert.equal(hasil.dilewati.length, 4);
  assert.deepEqual(hasil.dilewati.map((d) => d.alasan).sort(), ["koordinat", "koordinat", "koordinat", "level"]);
  const teksAngka = hasil.gunung.find((g) => g.kode === "DM12");
  assert.equal(teksAngka.lat, -5.1);
  assert.equal(teksAngka.level, 2);
});

test("prosesDaftar: level tanpa gunung tetap ada dengan jumlah 0", () => {
  const hasil = Gunung.prosesDaftar(DAFTAR_CONTOH); // contoh ini tidak punya level 4

  assert.deepEqual(hasil.hitung, { 1: 2, 2: 1, 3: 1, 4: 0 });
  assert.deepEqual(hasil.dilewati, []);
});

test("prosesDaftar: masukan bukan array tidak melempar error dan hasilnya kosong", () => {
  for (const buruk of [null, undefined, {}, "teks", 42, { data: [] }]) {
    const hasil = Gunung.prosesDaftar(buruk);
    assert.deepEqual(hasil, { gunung: [], dilewati: [], hitung: { 1: 0, 2: 0, 3: 0, 4: 0 } });
  }
  assert.deepEqual(Gunung.prosesDaftar([]).hitung, { 1: 0, 2: 0, 3: 0, 4: 0 });
});

test("formatWaktuWib: UTC+7 dengan zona waktu tertulis", () => {
  assert.equal(Gunung.formatWaktuWib("2026-12-11T03:05:00.000Z"), "11 Des 2026, 10.05 WIB");
  assert.equal(Gunung.formatWaktuWib("2026-12-31T17:00:00.000Z"), "1 Jan 2027, 00.00 WIB");
  assert.equal(Gunung.formatWaktuWib("2026-05-09T16:59:00.000Z"), "9 Mei 2026, 23.59 WIB");
  for (const buruk of ["bukan tanggal", "", null, undefined, 123]) {
    assert.equal(Gunung.formatWaktuWib(buruk), null, String(buruk));
  }
});

test("teksUmur: menit, jam, dan hari dengan batas yang tepat", () => {
  assert.equal(Gunung.teksUmur(0), "0 menit lalu");
  assert.equal(Gunung.teksUmur(1), "1 menit lalu");
  assert.equal(Gunung.teksUmur(59), "59 menit lalu");
  assert.equal(Gunung.teksUmur(60), "1 jam lalu");
  assert.equal(Gunung.teksUmur(390), "6 jam lalu");
  assert.equal(Gunung.teksUmur(47 * 60 + 59), "47 jam lalu");
  assert.equal(Gunung.teksUmur(48 * 60), "2 hari lalu");
  assert.equal(Gunung.teksUmur(72 * 60 + 30), "3 hari lalu");
  assert.equal(Gunung.teksUmur(-5), "0 menit lalu");
  assert.equal(Gunung.teksUmur(NaN), "0 menit lalu");
});

test("usiaData: tertinggal hanya kalau lebih dari 15 menit", () => {
  const sekarang = Date.UTC(2026, 11, 11, 4, 0, 0);
  const iso = (menitLalu) => new Date(sekarang - menitLalu * MENIT).toISOString();

  assert.deepEqual(Gunung.usiaData(iso(5), sekarang), { menit: 5, tertinggal: false });
  assert.deepEqual(Gunung.usiaData(iso(15), sekarang), { menit: 15, tertinggal: false });
  assert.equal(Gunung.usiaData(new Date(sekarang - 15 * MENIT - 1).toISOString(), sekarang).tertinggal, true);
  assert.deepEqual(Gunung.usiaData(iso(62), sekarang), { menit: 62, tertinggal: true });
  assert.deepEqual(Gunung.usiaData(iso(-10), sekarang), { menit: 0, tertinggal: false }, "jam perangkat mundur");
  assert.equal(Gunung.usiaData("bukan tanggal", sekarang), null);
});

test("ringkasDilewati: kosong jadi null, campuran dirinci", () => {
  assert.equal(Gunung.ringkasDilewati([]), null);
  assert.equal(
    Gunung.ringkasDilewati([
      { nama: "a", alasan: "koordinat" },
      { nama: "b", alasan: "koordinat" },
      { nama: "c", alasan: "level" },
    ]),
    "3 gunung tidak ditampilkan (2 karena koordinat tidak valid, 1 karena level tidak dikenal)"
  );
});

test("teksElevasi: pemisah ribuan dan satuan mdpl, kosong tetap 'Tidak tersedia' tanpa satuan", () => {
  assert.equal(Gunung.teksElevasi(2968), "2.968 mdpl");
  assert.equal(Gunung.teksElevasi(640), "640 mdpl");
  assert.equal(Gunung.teksElevasi(0), "0 mdpl");
  assert.equal(Gunung.teksElevasi(null), "Tidak tersedia");
  assert.equal(Gunung.teksElevasi(undefined), "Tidak tersedia");
});

test("data contoh: tiap nama berlabel sample tepat satu kali", () => {
  for (const [nama, daftar] of [["DAFTAR_CONTOH", DAFTAR_CONTOH], ["DAFTAR_DEMO", DAFTAR_DEMO]]) {
    for (const g of daftar) {
      const label = g.ga_nama_gapi.match(/\(sample\)/g) || [];
      assert.equal(label.length, 1, `${nama} ${g.ga_code}: "${g.ga_nama_gapi}" harus berlabel (sample) tepat satu kali`);
      assert.ok(g.ga_nama_gapi.endsWith(" (sample)"), `${nama} ${g.ga_code}: label harus di akhir nama`);
    }
  }
});
