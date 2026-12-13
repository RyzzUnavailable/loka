// Tes halaman detail gunung (U9): baris DATA, baris Jarak, subjudul, tombol Jarak, judul.
// Struktur dites dengan DOM palsu, aturan tampilan dengan membaca CSS. Ukuran di layar nyata
// (320x640, 360x800, 1280x720) diukur terpisah di peramban. Semua data berlabel sample.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Sheet = require("../public/sheet");
const Jarak = require("../public/jarak");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const PUBLIC = path.join(__dirname, "..", "public");
const baca = (nama) => fs.readFileSync(path.join(PUBLIC, nama), "utf8").replace(/\r/g, "");
const CSS = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");
const TOKEN = baca("tokens.css");
const TIPOGRAFI = baca("tipografi.css").replace(/\/\*[\s\S]*?\*\//g, "");

const WAKTU = "11 Des 2026, 10.05 WIB";
const GUNUNG = { kode: "UJ1", nama: "Gunung Uji (sample)", kabupaten: "Kabupaten Uji (sample)", provinsi: "Provinsi Uji (sample)", elevasi: 2968, lat: -7.5, lon: 110.4, level: 2 };
const aksiKosong = { tutup() {}, detail() {}, ciutkan() {}, bagikan() {}, kembali() {} };
const PENGGUNA = { latitude: -7.0, longitude: 110.0 };

const kelas = (e) => e.className.split(" ");
const punyaKelas = (e, k) => kelas(e).includes(k);

// Isi cuma blok CSS dari selektor persis (di luar @media). null kalau tidak ada.
function aturan(selektor) {
  const aman = selektor.replace(/[.*+?^${}()|[\]\\>]/g, "\\$&");
  const m = new RegExp(`(?:^|\\})\\s*${aman}\\s*\\{([^}]*)\\}`).exec(CSS);
  return m ? m[1] : null;
}

function geolokasiPalsu() {
  const g = { panggilan: [], getCurrentPosition(ok, gagal) { g.panggilan.push({ ok, gagal }); } };
  g.berhasil = () => g.panggilan[g.panggilan.length - 1].ok({ coords: PENGGUNA });
  g.galat = (code) => g.panggilan[g.panggilan.length - 1].gagal({ code });
  return g;
}

// Detail penuh lengkap dengan baris Jarak. opsi.panel = tampilan panel PC.
function detail({ gunung = GUNUNG, kendali = Jarak.buatPengendali({ geolokasi: geolokasiPalsu() }), panel = false } = {}) {
  const dokumen = buatDokumenPalsu();
  const hasil = Sheet.buatIsiPenuh(dokumen, gunung, { waktuWib: WAKTU, jarak: kendali }, aksiKosong, panel ? { panel: true } : undefined);
  const dl = hasil.akar.cariKelas("sheet-gunung__gulir")[0].cariTag("dl")[0];
  const barisJarak = dl.children.find((b) => b.cariTag("dt")[0].textContent === "Jarak dari lokasimu");
  return { ...hasil, dokumen, dl, barisJarak, kendali };
}

// Baris Jarak sendiri dalam keadaan tertentu.
function jarakDalam(keadaan) {
  const geolokasi = geolokasiPalsu();
  const kendali = Jarak.buatPengendali(keadaan === "tidak-didukung" ? {} : { geolokasi });
  const dokumen = buatDokumenPalsu();
  const dl = new ElemenPalsu("dl");
  const baris = kendali.pasangBaris(dokumen, dl, GUNUNG);
  const tombol = (teks) => baris.cariTag("button").find((b) => b.textContent === teks);
  if (keadaan === "gps") {
    tombol("Lihat jarak").picu("click");
    geolokasi.berhasil();
  } else if (keadaan === "manual") {
    kendali.tetapkanManual(-7.2, 110.2);
  } else if (keadaan === "ditolak") {
    tombol("Lihat jarak").picu("click");
    geolokasi.galat(1);
  } else if (keadaan === "tidak-didukung") {
    tombol("Lihat jarak").picu("click");
  }
  const aksi = baris.cariKelas("jarak__aksi")[0];
  return { baris, aksi, teksTombol: baris.cariTag("button").map((b) => b.textContent) };
}

// ---- Temuan 1: baris DATA ----

test("baris DATA: nilai lebih dari BATAS_TUMPUK karakter menumpuk di bawah label, yang pendek tetap di samping", () => {
  assert.equal(Sheet.BATAS_TUMPUK, 20);
  const { dl } = detail({ gunung: { ...GUNUNG, kabupaten: "Bumiayu, Purwokerto, Purbalingga", provinsi: "Jawa Tengah" } });
  const tumpuk = {};
  for (const b of dl.children) tumpuk[b.cariTag("dt")[0].textContent] = punyaKelas(b, "baris-data__baris--tumpuk");
  assert.deepEqual(tumpuk, {
    Ketinggian: false,
    Wilayah: true,
    Status: false,
    "Waktu data": true, // 22 karakter: tiga baris di 320 kalau di samping label
    Sumber: true,
    "Jarak dari lokasimu": false,
  });
  // Tepat 20 karakter masih di samping, 21 sudah ditumpuk.
  const baris = (nilai) => {
    const d = Sheet.buatIsiPenuh(buatDokumenPalsu(), { ...GUNUNG, kabupaten: nilai, provinsi: null }, { waktuWib: WAKTU }, aksiKosong);
    return d.akar.cariKelas("baris-data__baris").find((b) => b.cariTag("dt")[0].textContent === "Wilayah");
  };
  assert.equal(punyaKelas(baris("A".repeat(20)), "baris-data__baris--tumpuk"), false, "20 karakter: di samping");
  assert.equal(punyaKelas(baris("A".repeat(21)), "baris-data__baris--tumpuk"), true, "21 karakter: ditumpuk");
});

test("baris DATA: komponen yang sama (dt label, dd nilai) dan CSS: label rata atas, kolom label tetap, nilai rata kanan balance", () => {
  const { dl } = detail();
  for (const b of dl.children) {
    assert.ok(punyaKelas(b, "baris-data__baris"));
    assert.ok(punyaKelas(b.cariTag("dt")[0], "baris-data__label"));
    assert.ok(punyaKelas(b.cariTag("dd")[0], "baris-data__nilai"));
  }
  const baris = aturan(".baris-data__baris");
  assert.match(baris, /display:\s*grid/);
  assert.match(baris, /grid-template-columns:\s*var\(--lebar-label-data\) minmax\(0, 1fr\)/);
  assert.match(baris, /align-items:\s*start/, "label rata atas, bukan tengah");
  assert.doesNotMatch(baris, /align-items:\s*center/);
  assert.match(baris, /column-gap:\s*var\(--jarak-16\)/);
  assert.match(baris, /padding:\s*var\(--jarak-8\) 0/);
  const lebar = /--lebar-label-data:\s*(\d+)px/.exec(TOKEN);
  assert.ok(lebar, "token lebar kolom label ada");
  assert.equal(Number(lebar[1]) % 8, 0, "kelipatan 8");
  const nilai = aturan(".baris-data__nilai");
  assert.match(nilai, /text-align:\s*right/);
  assert.match(nilai, /text-wrap:\s*balance/);
  const tumpuk = aturan(".baris-data__baris--tumpuk");
  assert.match(tumpuk, /grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.match(aturan(".baris-data__baris--tumpuk .baris-data__nilai"), /text-align:\s*left/);
});

// ---- Temuan 2: baris Jarak ----

test("baris Jarak: label kiri dan angka kanan di baris yang sama, catatan di bawah baris (urutan: dt, nilai, bawah)", () => {
  const km = Jarak.teksJarak(Jarak.hitungJarakKm(-7.2, 110.2, GUNUNG.lat, GUNUNG.lon));
  const kendali = Jarak.buatPengendali({ geolokasi: geolokasiPalsu() });
  kendali.tetapkanManual(-7.2, 110.2);
  const { barisJarak } = detail({ kendali });
  assert.ok(punyaKelas(barisJarak, "baris-data__baris"), "komponen baris yang sama dengan baris DATA lain");
  const [dt, nilai, bawah] = barisJarak.children;
  assert.equal(barisJarak.children.length, 3);
  assert.ok(punyaKelas(dt, "baris-data__label"));
  assert.equal(dt.textContent, "Jarak dari lokasimu");
  assert.ok(punyaKelas(nilai, "baris-data__nilai"));
  assert.equal(nilai.cariKelas("jarak__angka")[0].textContent, km);
  assert.equal(nilai.cariKelas("jarak__asal")[0].textContent, "Titik pilihanmu");
  assert.equal(nilai.cariKelas("jarak__catatan").length, 0, "catatan tidak di kolom kanan");
  assert.ok(punyaKelas(bawah, "jarak__bawah"));
  const catatan = bawah.cariKelas("jarak__catatan")[0];
  assert.equal(catatan.textContent, "Jarak garis lurus dari titik lokasimu ke titik gunung. Bukan tingkat bahaya.", "isi catatan tidak berubah");
  assert.ok(punyaKelas(catatan, "t-kecil"));
  assert.equal(bawah.cariKelas("jarak__angka").length, 0);
});

test("CSS baris Jarak: bawah selebar penuh (semua kolom) dan rata kiri", () => {
  const bawah = aturan(".jarak__bawah");
  assert.match(bawah, /grid-column:\s*1 \/ -1/);
  assert.match(bawah, /text-align:\s*left/);
  assert.match(aturan(".jarak__catatan"), /margin-top:\s*var\(--jarak-8\)/);
});

// ---- Temuan 3: ketinggian tidak dobel ----

test("detail penuh (HP dan panel PC): subjudul hanya wilayah, ketinggian hanya di baris DATA", () => {
  for (const panel of [false, true]) {
    const { akar, dl } = detail({ panel });
    const sub = akar.cariKelas("sheet-gunung__wilayah")[0];
    assert.equal(sub.textContent, "Kabupaten Uji (sample), Provinsi Uji (sample)", panel ? "panel PC" : "HP");
    assert.doesNotMatch(sub.textContent, /mdpl|·/);
    assert.equal(akar.cariKelas("sheet-gunung__ketinggian").length, 0);
    assert.ok(punyaKelas(sub, "t-kecil"), "subjudul t-kecil di HP dan PC");
    const ketinggian = dl.children.find((b) => b.cariTag("dt")[0].textContent === "Ketinggian");
    assert.equal(ketinggian.cariTag("dd")[0].textContent, "2.968 mdpl");
  }
});

test("sheet ringkas (kartu kecil tanpa baris DATA) tetap menampilkan ketinggian di wilayah", () => {
  const { akar } = Sheet.buatIsiRingkas(buatDokumenPalsu(), GUNUNG, { waktuWib: WAKTU }, aksiKosong);
  assert.equal(akar.cariKelas("sheet-gunung__ketinggian")[0].textContent, " · 2.968 mdpl");
});

test("CSS: subjudul detail paling banyak dua baris; di tinggi 679 ke bawah disembunyikan (wilayah ada di DATA)", () => {
  assert.match(aturan(".sheet-gunung__isi--penuh > .sheet-gunung__wilayah"), /line-clamp:\s*2/);
  const m = /@media \(max-height: 679px\)\s*\{[^@]*?\.sheet-gunung__lapis--penuh \.sheet-gunung__wilayah\s*\{\s*display:\s*none;/.exec(CSS);
  assert.ok(m, "aturan sembunyi di max-height 679px ada");
});

// ---- Temuan 4: tombol di bagian Jarak ----

test("tombol Jarak, empat keadaan: titik manual = dua tombol sama lebar sebaris, GPS = satu tombol penuh, ditolak, belum ada lokasi", () => {
  const awal = jarakDalam("awal");
  assert.deepEqual(awal.teksTombol, ["Lihat jarak"]);
  assert.ok(punyaKelas(awal.aksi, "jarak__aksi--satu"), "belum ada lokasi: satu tombol selebar penuh");

  const gps = jarakDalam("gps");
  assert.deepEqual(gps.teksTombol, ["Pilih titik manual"], "GPS aktif: hanya satu tombol, teks yang sudah ada di kode");
  assert.ok(punyaKelas(gps.aksi, "jarak__aksi--satu"));
  assert.equal(gps.baris.cariKelas("jarak__tips")[0].textContent, "Titik kurang pas? Pilih titik manual.");

  const manual = jarakDalam("manual");
  assert.deepEqual(manual.teksTombol, ["Ubah titik", "Pakai GPS"], "titik manual: dua tombol, urutan tetap");
  assert.ok(!punyaKelas(manual.aksi, "jarak__aksi--satu"), "dua tombol: grid 2 kolom");

  const ditolak = jarakDalam("ditolak");
  assert.deepEqual(ditolak.teksTombol, ["Coba lagi", "Pilih titik di peta"], "izin ditolak: tidak ada tombol yang hilang");
  assert.ok(!punyaKelas(ditolak.aksi, "jarak__aksi--satu"));
  assert.ok(punyaKelas(ditolak.aksi, "jarak__aksi--panjang"), "teks panjang: ditumpuk di HP");
  assert.ok(!punyaKelas(manual.aksi, "jarak__aksi--panjang"), "Ubah titik dan Pakai GPS tetap satu baris");

  const takDidukung = jarakDalam("tidak-didukung");
  assert.deepEqual(takDidukung.teksTombol, ["Pilih titik di peta"]);
  assert.ok(punyaKelas(takDidukung.aksi, "jarak__aksi--satu"));
});

test("tombol Jarak berpindah keadaan: dari titik manual ke GPS menjadi satu tombol, kembali ke manual jadi dua", () => {
  const geolokasi = geolokasiPalsu();
  const kendali = Jarak.buatPengendali({ geolokasi });
  const dl = new ElemenPalsu("dl");
  const baris = kendali.pasangBaris(buatDokumenPalsu(), dl, GUNUNG);
  const aksi = baris.cariKelas("jarak__aksi")[0];
  const teks = () => baris.cariTag("button").map((b) => b.textContent);
  kendali.tetapkanManual(-7.2, 110.2);
  assert.deepEqual(teks(), ["Ubah titik", "Pakai GPS"]);
  baris.cariTag("button").find((b) => b.textContent === "Pakai GPS").picu("click");
  geolokasi.berhasil();
  assert.deepEqual(teks(), ["Pilih titik manual"]);
  assert.ok(punyaKelas(aksi, "jarak__aksi--satu"));
  kendali.tetapkanManual(-7.3, 110.3);
  assert.deepEqual(teks(), ["Ubah titik", "Pakai GPS"]);
  assert.ok(!punyaKelas(aksi, "jarak__aksi--satu"));
});

test("CSS tombol Jarak: grid 2 kolom sama lebar, gap 8, tinggi 48; satu tombol 1 kolom", () => {
  const aksi = aturan(".jarak__aksi");
  assert.match(aksi, /display:\s*grid/);
  assert.match(aksi, /grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/, "dua kolom sama lebar");
  assert.match(aksi, /gap:\s*var\(--jarak-8\)/);
  assert.match(aturan(".jarak__aksi--satu"), /grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.match(aturan(".tombol-sekunder"), /height:\s*var\(--jarak-48\)/);
  assert.match(aturan(".jarak__tombol"), /min-width:\s*0/);
  assert.match(CSS, /@media \(max-width: 767\.98px\)\s*\{\s*\.jarak__aksi--panjang\s*\{\s*grid-template-columns:\s*minmax\(0, 1fr\);/);
});

// ---- Temuan 5: judul ----

test("judul detail: t-halaman 32/40 di HP dan PC, di bawah baris tombol (bukan di antara dua tombol)", () => {
  for (const panel of [false, true]) {
    const { akar, judul } = detail({ panel });
    assert.ok(punyaKelas(judul, "t-halaman"));
    const kepala = akar.cariKelas("sheet-gunung__kepala")[0];
    assert.ok(!kepala.semua().includes(judul), "judul di luar baris tombol");
    const urutan = akar.children.map((c) => (punyaKelas(c, "sheet-gunung__kepala") ? "kepala" : c === judul ? "judul" : punyaKelas(c, "sheet-gunung__wilayah") ? "wilayah" : "lain"));
    assert.deepEqual(urutan.slice(0, 3), ["kepala", "judul", "wilayah"], "baris tombol, judul, subjudul");
    const aksiKepala = kepala.cariTag("button").map((b) => b.getAttribute("data-aksi"));
    assert.deepEqual(aksiKepala, panel ? ["kembali", "bagikan"] : ["ciutkan", "tutup"], "tombol tidak berkurang");
  }
});

test("CSS judul: t-halaman 32/40 tetap di semua lebar, paling banyak dua baris, tidak ada di aturan media", () => {
  const dasar = /\.t-halaman\s*\{([^}]*)\}/.exec(TIPOGRAFI);
  assert.ok(dasar, ".t-halaman ada di tipografi.css");
  assert.match(dasar[1], /font-size:\s*2rem/);
  assert.match(dasar[1], /line-height:\s*2\.5rem/);
  assert.match(dasar[1], /font-weight:\s*var\(--bobot-pekat\)/);
  for (const m of TIPOGRAFI.matchAll(/@media[^{]+\{((?:[^{}]*\{[^}]*\})*)\s*\}/g)) {
    assert.doesNotMatch(m[1], /t-halaman/, "tidak turun di 320 dan tidak naik di 768+");
  }
  const judul = aturan(".sheet-gunung__isi--penuh > .sheet-gunung__judul");
  assert.match(judul, /line-clamp:\s*2/);
  assert.match(judul, /margin-top:\s*var\(--jarak-8\)/);
  assert.match(judul, /flex:\s*none/);
  assert.match(aturan(".sheet-gunung__lapis--penuh .sheet-gunung__kepala"), /justify-content:\s*space-between/);
});
