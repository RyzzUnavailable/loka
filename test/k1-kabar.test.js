// Tes logika Kata Siapa (public/kabar.js). Tanpa jaringan. Nama gunung dibaca dari data/cache-gunung.json
// kalau ada (hanya nama, level, koordinat); kalau tidak ada, dipakai daftar karangan berlabel sample.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Kabar = require("../public/kabar");

const PUBLIC = path.join(__dirname, "..", "public");
const tanpaKomentar = (kode) => kode.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((b) => !b.trim().startsWith("//")).join("\n");

function muatDaftar() {
  try {
    const mentah = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "cache-gunung.json"), "utf8")).data;
    const daftar = mentah.map((x) => ({ nama: x.ga_nama_gapi, level: Number(x.ga_status), lat: Number(x.ga_lat_gapi), lon: Number(x.ga_lon_gapi) }));
    if (daftar.length > 30) return daftar;
  } catch (e) {
    // Tidak ada data lokal: pakai daftar karangan di bawah.
  }
  const nama = ["Agung", "Ambang", "Anak Krakatau", "Batur", "Bromo", "Dempo", "Gede", "Guntur", "Ibu", "Iya", "Kerinci", "Lewotobi Laki-laki", "Lewotobi Perempuan", "Marapi", "Merapi", "Raung", "Rinjani", "Ruang", "Salak", "Semeru", "Slamet", "Talang", "Tambora"];
  return nama.map((n, i) => ({ nama: n, level: (i % 4) + 1, lat: -7 + i * 0.1, lon: 110 + i * 0.1 }));
}
const DAFTAR = muatDaftar();
const nama = (hasil) => hasil.gunung.map((h) => h.gunung.nama);
const cari = (teks) => Kabar.cariGunung(teks, DAFTAR);

test("kalimat contoh: rinyani salah ketik terdeteksi Rinjani, mirip, prakiraan", () => {
  const r = cari("apakh gununh rinyani akan erupsi sore ni??");
  assert.equal(r.jenis, "mirip");
  assert.equal(r.prakiraan, true);
  assert.deepEqual(nama(r), ["Rinjani"]);
  assert.equal(r.gunung[0].kecocokan, "mirip");
  assert.equal(r.gunung[0].gunung, DAFTAR.find((g) => g.nama === "Rinjani"), "objek asli dari daftar, bukan salinan");
});

test("nama tunggal tepat, tanpa prakiraan", () => {
  const r = cari("rinjani");
  assert.equal(r.jenis, "cocok");
  assert.equal(r.prakiraan, false);
  assert.deepEqual(r.gunung.map((h) => h.kecocokan), ["tepat"]);
});

test("awalan Gunung, Gn., G., Mt, Mount dan huruf campur", () => {
  for (const t of ["Gunung Rinjani", "Gn. Rinjani", "G. Rinjani", "g.rinjani", "Mt Rinjani", "MOUNT rinjani", "gUnUnG rInJaNi", "Rínjani"]) {
    const r = cari(t);
    assert.equal(r.jenis, "cocok", t);
    assert.deepEqual(nama(r), ["Rinjani"], t);
  }
});

test("dua gunung: urutan kemunculan, tanpa duplikat, maksimal 5", () => {
  assert.deepEqual(nama(cari("semeru dan rinjani")), ["Semeru", "Rinjani"]);
  assert.deepEqual(nama(cari("rinjani, semeru, rinjani lagi")), ["Rinjani", "Semeru"]);
  const banyak = cari("rinjani semeru bromo kerinci tambora merapi marapi raung");
  assert.equal(banyak.gunung.length, Kabar.BATAS_HASIL);
  assert.deepEqual(nama(banyak).slice(0, 2), ["Rinjani", "Semeru"]);
});

test("nama dua kata tidak terpotong", () => {
  const r = cari("anak krakatau meletus");
  assert.deepEqual(nama(r), ["Anak Krakatau"]);
  assert.equal(r.jenis, "cocok");
  assert.deepEqual(nama(cari("Lewotobi Laki-laki")), ["Lewotobi Laki-laki"]);
  assert.deepEqual(nama(cari("lewotobi perempuan")), ["Lewotobi Perempuan"]);
});

test("kata di tengah kata tidak cocok", () => {
  for (const t of ["xrinjanix", "pamerapi", "terkerinci", "semerunya", "bromoku"]) assert.equal(cari(t).gunung.length, 0, t);
  assert.equal(cari("gunung xrinjanix").jenis, "nama-tak-dikenal");
});

test("salah ketik: jarak 1 untuk 5-7 huruf, jarak 2 untuk 8 huruf atau lebih", () => {
  assert.deepEqual(nama(cari("rinyani")), ["Rinjani"]); // 7 huruf, ganti 1
  assert.deepEqual(nama(cari("rnjani")), ["Rinjani"]); // hilang 1
  assert.deepEqual(nama(cari("rinjnai")), ["Rinjani"]); // tukar 2 huruf = 1
  assert.equal(cari("rinyanu").gunung.length, 0, "7 huruf, jarak 2 ditolak");
  assert.deepEqual(nama(cari("anak krakatu")), ["Anak Krakatau"]); // 12 huruf, jarak 1
  assert.deepEqual(nama(cari("anakkrakatao")), ["Anak Krakatau"]);
  assert.deepEqual(nama(cari("karangetong")), ["Karangetang"]); // 11 huruf, jarak 1 (diterima, batas 2)
  assert.deepEqual(nama(cari("sangeangaxx")), ["Sangeangapi"]); // 11 huruf, jarak 2
  assert.equal(cari("sangeangxxx").gunung.length, 0, "jarak 3 ditolak");
});

test("nama pendek (sampai 4 huruf) tidak dikoreksi", () => {
  const pendek = DAFTAR.map((g) => g.nama.toLowerCase().replace(/[^a-z]/g, "")).filter((n) => n.length >= 3 && n.length <= 4 && !Kabar.NAMA_AMBIGU.has(n));
  assert.ok(pendek.length > 0);
  for (const n of pendek) {
    assert.equal(cari(n + "x").gunung.length, 0, n + "x");
    assert.equal(cari(n.slice(1)).gunung.length, 0, n.slice(1));
    assert.deepEqual(nama(cari(n)).length, 1, n + " tepat tetap cocok");
  }
});

test("dua kandidat sama dekat: keduanya dikembalikan, mirip", () => {
  const r = cari("morapi");
  assert.equal(r.jenis, "mirip");
  assert.deepEqual(nama(r).sort(), ["Marapi", "Merapi"]);
  assert.ok(r.gunung.every((h) => h.kecocokan === "mirip"));
  assert.equal(cari("marapi").gunung.length, 1, "tepat: hanya satu");
});

test("kata umum tidak pernah menjadi gunung, diuji lawan SEMUA nama di data", () => {
  const umum = [...Kabar.KATA_UMUM].filter((k) => !Kabar.NAMA_AMBIGU.has(k));
  for (const k of Kabar.KATA_UMUM) {
    assert.equal(cari(k).gunung.length, 0, `kata umum "${k}" menjadi gunung`);
    assert.equal(cari("kabar " + k + " lagi").gunung.length, 0, k);
  }
  assert.ok(umum.length > 20);
  // Kata dekat nama di data yang wajib dilindungi.
  for (const k of ["akan", "apakah", "ini", "itu", "sore", "malam", "batu", "batuk", "demo", "ruang"]) {
    assert.ok(Kabar.KATA_UMUM.has(k), k);
    assert.equal(cari(k).gunung.length, 0, k);
  }
  // Pemindaian: tidak ada kata umum yang jatuh dalam ambang nama non-ambigu, kecuali yang dilindungi.
  const ambang = (p) => (p <= 4 ? 0 : p <= 7 ? 1 : 2);
  const dilindungi = [];
  for (const k of Kabar.KATA_UMUM) {
    for (const g of DAFTAR) {
      const n = g.nama.toLowerCase().replace(/[^a-z]/g, "");
      if (Kabar.NAMA_AMBIGU.has(n)) continue;
      if (ambang(n.length) > 0 && Kabar.jarakEdit(k, n, ambang(n.length)) <= ambang(n.length) && k !== n) dilindungi.push(k + "~" + n);
    }
  }
  for (const pasangan of dilindungi) {
    const kata = pasangan.split("~")[0];
    assert.equal(cari(kata).gunung.length, 0, pasangan);
  }
});

test("nama ambigu: tanpa awalan tidak cocok, dengan awalan cocok, tidak pernah dikoreksi", () => {
  for (const a of Kabar.NAMA_AMBIGU) {
    const ada = DAFTAR.find((g) => g.nama.toLowerCase() === a);
    if (!ada) continue;
    assert.equal(cari(`ini ${a} itu`).gunung.length, 0, a + " tanpa awalan");
    assert.equal(cari(a).gunung.length, 0, a);
    for (const aw of ["gunung", "gn.", "g.", "mt", "mount"]) {
      const r = cari(`${aw} ${a}`);
      assert.deepEqual(nama(r), [ada.nama], `${aw} ${a}`);
      assert.equal(r.jenis, "cocok");
    }
    assert.equal(cari(`gunung ${a}x`).gunung.length, 0, a + "x tidak dikoreksi");
  }
  // Ruang bukan dikoreksi menjadi Raung, dan Raung tetap bisa dicari.
  assert.equal(cari("ruang").gunung.length, 0);
  assert.deepEqual(nama(cari("raung")), ["Raung"]);
});

test("nama-tak-dikenal tidak mengembalikan kata pengguna", () => {
  const r = cari("gunung zzqwerty meletus?");
  assert.equal(r.jenis, "nama-tak-dikenal");
  assert.deepEqual(r.gunung, []);
  assert.doesNotMatch(JSON.stringify(r), /zzqwerty/);
  assert.equal(cari("mt xyzabc").jenis, "nama-tak-dikenal");
  assert.equal(cari("gunung itu meletus").jenis, "tanpa-nama", "kata biasa setelah awalan bukan nama");
  assert.equal(cari("g 20").jenis, "tanpa-nama");
});

test("tanpa-nama dan prakiraan", () => {
  const r = cari("katanya akan ada kejadian besok");
  assert.equal(r.jenis, "tanpa-nama");
  assert.equal(r.prakiraan, true);
  for (const t of ["akan", "bakal", "nanti", "besok", "sore", "malam", "lusa", "prediksi", "ramal", "meletus", "erupsi", "naik status", "erupsy", "prediski", "ramalan"]) {
    assert.equal(cari(t).prakiraan, true, t);
  }
  assert.equal(cari("status gunung sekarang").prakiraan, false);
  assert.equal(cari("Rinjani").prakiraan, false);
});

test("masukan aneh tidak melempar error", () => {
  const kosong = { jenis: "tanpa-nama", gunung: [], prakiraan: false };
  for (const t of ["", "   ", "\n\t", null, undefined, 42, {}, [], true]) assert.deepEqual(Kabar.cariGunung(t, DAFTAR), kosong, String(t));
  for (const d of [[], null, undefined, "rinjani", 5, {}, [null, 1, "x", {}, { nama: 5 }]]) {
    assert.doesNotThrow(() => Kabar.cariGunung("rinjani", d));
    assert.equal(Kabar.cariGunung("rinjani", d).gunung.length, 0);
  }
});

test("teks 10.000 karakter dipotong dan cepat", () => {
  const panjang = "rinjani ".repeat(1500).slice(0, 10000);
  const mulai = Date.now();
  const r = cari(panjang);
  assert.ok(Date.now() - mulai < 500);
  assert.deepEqual(nama(r), ["Rinjani"]);
  assert.equal(Kabar.normalisasi(panjang).length <= Kabar.BATAS_TEKS, true);
  const lewat = "x".repeat(Kabar.BATAS_TEKS) + " rinjani";
  assert.equal(cari(lewat).gunung.length, 0, "yang melewati batas dibuang");
  const acak = ("rinyani semrus brmo kerinsi ").repeat(400);
  const t0 = Date.now();
  cari(acak);
  assert.ok(Date.now() - t0 < 1000);
});

test("teks berisi HTML diperlakukan sebagai teks biasa", () => {
  const r = cari('<img src=x onerror="alert(1)"><b>Gunung Semeru</b> <script>akan</script>');
  assert.deepEqual(nama(r), ["Semeru"]);
  assert.ok(!JSON.stringify(r).includes("<"));
  assert.equal(Kabar.normalisasi("<b>Rínjani</b>"), "b rinjani b");
});

test("urutkanTerdekat: urutan benar, n dibatasi, titik tidak valid kosong", () => {
  const g = [
    { nama: "Jauh", level: 1, lat: -8.0, lon: 115.0 },
    { nama: "Dekat", level: 1, lat: -7.01, lon: 110.01 },
    { nama: "Sedang", level: 1, lat: -7.5, lon: 111.0 },
    { nama: "Rusak", level: 1, lat: "x", lon: null },
  ];
  const r = Kabar.urutkanTerdekat(g, { lat: -7.0, lon: 110.0 }, 2);
  assert.deepEqual(r.map((x) => x.gunung.nama), ["Dekat", "Sedang"]);
  assert.ok(r[0].jarakKm < r[1].jarakKm && Number.isFinite(r[0].jarakKm));
  assert.equal(r[0].gunung, g[1]);
  assert.equal(Kabar.urutkanTerdekat(g, { lat: -7.0, lon: 110.0 }, 99).length, 3, "gunung rusak dilewati");
  for (const titik of [null, undefined, {}, { lat: 99, lon: 0 }, { lat: "a", lon: 1 }, { lat: NaN, lon: 1 }, 5, "x"]) assert.deepEqual(Kabar.urutkanTerdekat(g, titik, 3), [], String(titik));
  assert.deepEqual(Kabar.urutkanTerdekat(null, { lat: 0, lon: 0 }, 3), []);
  assert.deepEqual(Kabar.urutkanTerdekat(g, { lat: -7, lon: 110 }, 0), []);
});

test("gunungTertinggi: level tertinggi dulu, lalu A-Z", () => {
  const g = [
    { nama: "Cindai", level: 2 },
    { nama: "Beta", level: 4 },
    { nama: "Alfa", level: 4 },
    { nama: "Delta", level: 1 },
  ];
  assert.deepEqual(Kabar.gunungTertinggi(g, 3).map((x) => x.nama), ["Alfa", "Beta", "Cindai"]);
  assert.deepEqual(g.map((x) => x.nama), ["Cindai", "Beta", "Alfa", "Delta"], "daftar asli tidak berubah");
  assert.deepEqual(Kabar.gunungTertinggi(null, 3), []);
  assert.deepEqual(Kabar.gunungTertinggi(g, 0), []);
  assert.equal(Kabar.gunungTertinggi(DAFTAR, 5).length, 5);
});

test("jarakEdit: Damerau, batas, simetris", () => {
  assert.equal(Kabar.jarakEdit("rinjani", "rinjani"), 0);
  assert.equal(Kabar.jarakEdit("rinjnai", "rinjani"), 1);
  assert.equal(Kabar.jarakEdit("rinyani", "rinjani"), 1);
  assert.equal(Kabar.jarakEdit("abc", "xyz"), 3);
  assert.equal(Kabar.jarakEdit("abcdef", "a", 1), 2, "melewati batas dilaporkan batas + 1");
  assert.equal(Kabar.jarakEdit("semeru", "semrue"), Kabar.jarakEdit("semrue", "semeru"));
});

test("kabar.js: tanpa innerHTML, fetch, storage, cookie, log, em-dash", () => {
  const mentah = fs.readFileSync(path.join(PUBLIC, "kabar.js"), "utf8");
  const kode = tanpaKomentar(mentah);
  assert.doesNotMatch(kode, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\b|new Function/);
  assert.doesNotMatch(kode, /\bfetch\b|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|document\.cookie|console\.|navigator\./);
  assert.doesNotMatch(kode, /\bdocument\b|\bwindow\b/, "modul murni, tanpa DOM");
  assert.ok(!mentah.includes("\u2014"), "tanpa em-dash");
});

test("TEKS_KABAR: kalimat persis dan tanpa kata terlarang", () => {
  const T = Kabar.TEKS_KABAR;
  assert.equal(T.judul, "Data resmi untuk kabar ini");
  assert.equal(T.catatan, "LOKA tidak menilai kabar itu benar atau salah. Yang ditampilkan hanya data resmi dari MAGMA Indonesia, PVMBG.");
  assert.equal(T.prakiraan, "LOKA tidak memprediksi kejadian. Ini status resmi saat ini.");
  assert.equal(T.mirip, "Maksudmu Gunung {nama}?");
  assert.equal(T.namaTakDikenal, "Nama gunung itu tidak ada di data MAGMA yang LOKA miliki.");
  assert.equal(T.tanpaNama, "Tidak ada nama gunung di kabar itu. Ini gunung dengan level tertinggi saat ini.");
  assert.equal(T.terdekat, "Gunung terdekat dari kamu");
  assert.equal(T.tombol, "Cek kabar");
  assert.equal(T.placeholder, "Tempel atau ketik kabar tentang gunung");
  assert.ok(Object.isFrozen(T));
  for (const [kunci, nilai] of Object.entries(T)) {
    assert.doesNotMatch(nilai, /\b(aman|bahaya|dibuka|ditutup|hoaks|hoax|palsu|asli)\b/i, kunci);
    assert.ok(!nilai.includes("\u2014"), kunci);
  }
  assert.equal(Kabar.teksMirip("Rinjani"), "Maksudmu Gunung Rinjani?");
  assert.equal(Kabar.teksMirip("Gunung Rinjani"), "Maksudmu Gunung Rinjani?");
});

test("kabar.js dipasang: index.html sebelum app.js, ada di shell, belum dipanggil app.js", () => {
  const SW = require("../public/sw");
  const html = fs.readFileSync(path.join(PUBLIC, "index.html"), "utf8");
  assert.ok(html.indexOf('src="/kabar.js"') > html.indexOf('src="/jarak.js"'));
  assert.ok(html.indexOf('src="/kabar.js"') < html.indexOf('src="/app.js"'));
  assert.ok(SW.ASET_SHELL.includes("/kabar.js"));
  assert.doesNotMatch(fs.readFileSync(path.join(PUBLIC, "app.js"), "utf8"), /\bKabar\b/);
});

// ---- Alias nama sebagian dan nama ambigu (daftar karangan berlabel sample, tidak bergantung data lokal) ----

const SAMPLE_ALIAS = ["Lewotobi Laki-laki", "Lewotobi Perempuan", "Anak Krakatau", "Anak Ranakah", "Tangkuban Parahu", "Banda Api", "Lamongan", "Rinjani", "Ibu"]
  .map((n, i) => ({ nama: n, level: 1, lat: -7 + i * 0.1, lon: 110 + i * 0.1 }));
const cariAlias = (teks) => Kabar.cariGunung(teks, SAMPLE_ALIAS);

test("alias: Lewotobi menghasilkan dua gunung, sebagian, jenis mirip", () => {
  const r = cariAlias("kabar lewotobi hari ini");
  assert.deepEqual(nama(r).sort(), ["Lewotobi Laki-laki", "Lewotobi Perempuan"]);
  assert.ok(r.gunung.every((h) => h.kecocokan === "sebagian"));
  assert.equal(r.jenis, "mirip");
});

test("alias: Krakatau menghasilkan Anak Krakatau, sebagian", () => {
  const r = cariAlias("krakatau");
  assert.deepEqual(nama(r), ["Anak Krakatau"]);
  assert.equal(r.gunung[0].kecocokan, "sebagian");
  assert.equal(r.jenis, "mirip");
});

test("alias: nama penuh tetap cocok tepat, alias tidak menggandakan atau mengalahkannya", () => {
  const r = cariAlias("lewotobi perempuan");
  assert.deepEqual(nama(r), ["Lewotobi Perempuan"]);
  assert.equal(r.jenis, "cocok");
  const campur = cariAlias("lewotobi perempuan dan krakatau");
  assert.deepEqual(nama(campur), ["Lewotobi Perempuan", "Anak Krakatau"]);
  assert.deepEqual(campur.gunung.map((h) => h.kecocokan), ["tepat", "sebagian"]);
  const sama = cariAlias("lewotobi lalu lewotobi perempuan");
  assert.equal(sama.gunung.filter((h) => h.gunung.nama === "Lewotobi Perempuan").length, 1);
  assert.equal(sama.gunung.find((h) => h.gunung.nama === "Lewotobi Perempuan").kecocokan, "tepat");
});

test("alias: kata umum dan kata pendek tidak jadi alias, alias tidak dikoreksi salah ketik", () => {
  assert.ok(Kabar.KATA_UMUM.has("perempuan"));
  assert.equal(cariAlias("perempuan").gunung.length, 0, "perempuan kata umum");
  assert.equal(cariAlias("anak").gunung.length, 0, "anak hanya 4 huruf");
  assert.equal(cariAlias("api").gunung.length, 0);
  assert.equal(cariAlias("laki").gunung.length, 0);
  assert.equal(cariAlias("krakatao").gunung.length, 0, "alias tidak ikut koreksi");
  assert.equal(cariAlias("lewotobii").gunung.length, 0);
});

test("alias: seluruh nama di data, tiap alias menunjuk gunung yang benar dan maksimal 5", () => {
  const jumlah = new Map();
  for (const g of DAFTAR) {
    const token = Kabar.normalisasi(g.nama.replace(/^gunung\s+/i, "")).split(" ");
    if (token.length < 2) continue;
    for (const kata of token) {
      if (kata.length < 5 || Kabar.KATA_UMUM.has(kata) || Kabar.NAMA_AMBIGU.has(kata) || Kabar.TANPA_ALIAS.has(kata)) continue;
      const r = Kabar.cariGunung(kata, DAFTAR);
      assert.ok(r.gunung.some((h) => h.gunung === g), `${kata} harus menunjuk ${g.nama}`);
      assert.ok(r.gunung.length <= Kabar.BATAS_HASIL);
      assert.ok(r.gunung.every((h) => h.kecocokan === "sebagian" || h.kecocokan === "tepat"), kata);
      jumlah.set(kata, r.gunung.length);
    }
  }
  assert.ok(jumlah.size > 0);
});

test("nama ambigu Lamongan: tanpa awalan tidak cocok, dengan awalan cocok", () => {
  assert.ok(Kabar.NAMA_AMBIGU.has("lamongan"));
  assert.equal(cariAlias("banjir di lamongan").gunung.length, 0);
  assert.equal(cariAlias("lamongan").gunung.length, 0);
  assert.equal(cariAlias("lamogan").gunung.length, 0, "tanpa koreksi salah ketik");
  for (const aw of ["gunung", "gn.", "g.", "mt", "mount"]) {
    const r = cariAlias(`${aw} lamongan`);
    assert.deepEqual(nama(r), ["Lamongan"], aw);
    assert.equal(r.jenis, "cocok");
  }
});

test("TEKS_KABAR.miripBanyak: kalimat persis, tanpa kata terlarang dan em-dash", () => {
  assert.equal(Kabar.TEKS_KABAR.miripBanyak, "Maksudmu salah satu dari ini?");
  assert.doesNotMatch(Kabar.TEKS_KABAR.miripBanyak, /\b(aman|bahaya|dibuka|ditutup|hoaks|hoax|palsu|asli)\b/i);
  assert.ok(!Kabar.TEKS_KABAR.miripBanyak.includes("\u2014"));
});

test("nama ambigu Awu, Kaba, Colo: wajib berawalan, tanpa koreksi", () => {
  const sample = ["Awu", "Kaba", "Colo", "Kerinci", "Banda Api"].map((n, i) => ({ nama: n, level: 1, lat: -3 + i * 0.1, lon: 100 + i * 0.1 }));
  for (const a of ["awu", "kaba", "colo"]) {
    assert.ok(Kabar.NAMA_AMBIGU.has(a), a);
    assert.equal(Kabar.cariGunung(`kata ${a} itu`, sample).gunung.length, 0, a + " tanpa awalan");
    assert.equal(Kabar.cariGunung(`gunung ${a}`, sample).gunung.length, 1, a + " dengan awalan");
  }
  assert.deepEqual(Kabar.cariGunung("kerinci", sample).gunung.map((h) => h.gunung.nama), ["Kerinci"]);
});

test("Banda bukan alias Banda Api, hanya nama penuh", () => {
  const sample = ["Banda Api", "Rinjani"].map((n, i) => ({ nama: n, level: 1, lat: -3 + i, lon: 100 + i }));
  assert.ok(Kabar.TANPA_ALIAS.has("banda"));
  assert.equal(Kabar.cariGunung("banda", sample).gunung.length, 0);
  assert.equal(Kabar.cariGunung("laut banda", sample).gunung.length, 0);
  const penuh = Kabar.cariGunung("banda api", sample);
  assert.deepEqual(penuh.gunung.map((h) => h.gunung.nama), ["Banda Api"]);
  assert.equal(penuh.jenis, "cocok");
});
