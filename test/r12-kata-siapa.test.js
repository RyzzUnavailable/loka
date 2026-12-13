// R12: penyaring penanda peta mengikuti jawaban, dan pudar placeholder serta tombol Kirim.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const KataSiapa = require("../public/kata-siapa");
const PetaKabar = require("../public/peta-kabar");
const { buatDokumenPalsu } = require("./pembantu/dom-palsu");

const g = (nama, level, elevasi, provinsi, lon) => ({ nama, level, elevasi, provinsi, lat: -7.5, lon });
const DAFTAR = [
  g("Semeru", 3, 3676, "Jawa Timur", 112.9),
  g("Merapi", 2, 2968, "Jawa Tengah", 110.4),
  g("Kerinci", 2, 3805, "Jambi", 101.3),
  g("Ijen", 1, 2386, "Jawa Timur", 114.2),
];

// Kata Siapa (DOM palsu) tersambung ke pengatur peta yang asli; "tampil" = nama gunung yang penandanya ada di peta.
function siapkan() {
  const titik = DAFTAR.map((gunung) => ({ gunung }));
  let tampil = DAFTAR.map((x) => x.nama);
  let panggilan = 0;
  const pengatur = PetaKabar.buatPengatur({
    gambar() {}, bersihkan() {}, jadwal: (f) => f(), batal() {},
    saring: (daftar) => {
      panggilan++;
      const kunci = daftar && new Set(daftar.map((x) => x.nama));
      tampil = PetaKabar.saringTitik(titik, kunci, (x) => x.nama).map((t) => t.gunung.nama);
    },
  });
  const isi = KataSiapa.buatIsi(buatDokumenPalsu(), {
    tutup() {}, ambilDaftar: () => DAFTAR, ambilKonteks: () => ({ waktuWib: "13 Des 2026, 10.00 WIB", pita: null }), lihatDiPeta() {}, aksiPeta: (p) => pengatur.atur(p),
  });
  const kolom = isi.akar.cariTag("textarea")[0];
  const kirim = isi.akar.cariKelas("kabar-kirim")[0];
  const jalankan = (teks) => {
    kolom.value = teks;
    kirim.picu("click");
  };
  return { isi, kolom, kirim, jalankan, tampil: () => tampil.slice().sort(), panggilan: () => panggilan };
}
const SEMUA = ["Ijen", "Kerinci", "Merapi", "Semeru"];

test("R12 C: tiap jawaban berupa himpunan hanya menyisakan penanda yang cocok", () => {
  const s = siapkan();
  for (const [perintah, harap] of [
    ["gunung level waspada", ["Kerinci", "Merapi"]],
    ["berapa gunung level siaga", ["Semeru"]],
    ["gunung di jawa timur", ["Ijen", "Semeru"]],
    ["gunung di sumatera", ["Kerinci"]],
    ["elevasi di atas 3000", ["Kerinci", "Semeru"]],
    ["elevasi di bawah 3000", ["Ijen", "Merapi"]],
    ["gunung api tertinggi", ["Kerinci", "Merapi", "Semeru"]],
    ["bandingkan merapi dan semeru", ["Merapi", "Semeru"]],
    ["merapi", ["Merapi"]],
    ["kemarin saya dengar kabar gunung semeru erupsi besar sekali di sana", ["Semeru"]],
  ]) {
    s.jalankan(perintah);
    assert.deepEqual(s.tampil(), harap, perintah);
  }
});

test("R12 C: hasil kosong tanpa penanda dan dijelaskan; bukan himpunan berarti semua tampil", () => {
  const s = siapkan();
  s.jalankan("gunung level awas");
  assert.deepEqual(s.tampil(), []);
  assert.ok(s.isi.akar.textContent.includes("di data"));
  s.jalankan("ringkasan level");
  assert.deepEqual(s.tampil(), SEMUA);
  s.jalankan("merapi");
  s.jalankan("halo selamat pagi");
  assert.deepEqual(s.tampil(), SEMUA);
});

test("R12 C: hapus, ketik ulang, dan tutup mengembalikan semua penanda, 15 kali tanpa sisa", () => {
  const s = siapkan();
  for (let i = 0; i < 15; i++) {
    s.jalankan("merapi");
    assert.deepEqual(s.tampil(), ["Merapi"]);
    s.isi.akar.cariKelas("kabar-hapus")[0].picu("click");
    assert.deepEqual(s.tampil(), SEMUA);
    s.jalankan("merapi");
    s.kolom.value = "merap";
    s.kolom.picu("input");
    assert.deepEqual(s.tampil(), SEMUA);
    s.isi.segarkan();
    assert.deepEqual(s.tampil(), SEMUA, "penyegaran data tidak menyaring lagi setelah diketik ulang");
    s.jalankan("merapi");
    s.isi.lepas();
    assert.deepEqual(s.tampil(), SEMUA);
  }
});

test("R12 C: penyaring hanya dipanggil saat himpunan berganti; satu gunung yang terlihat tidak mengubah zoom", () => {
  const s = siapkan();
  s.jalankan("merapi");
  const n = s.panggilan();
  s.isi.segarkan();
  assert.equal(s.panggilan(), n, "tanpa kedip saat data disegarkan");
  const p = { atas: 80, bawah: 300, kiri: 24, kanan: 72 };
  assert.ok(PetaKabar.sudahTerlihat({ x: 180, y: 200 }, { x: 360, y: 640 }, p));
  assert.ok(!PetaKabar.sudahTerlihat({ x: 180, y: 500 }, { x: 360, y: 640 }, p), "tertutup panel");
  const app = fs.readFileSync(path.join(__dirname, "..", "public", "app.js"), "utf8");
  assert.match(app, /saring: saringMarker/);
  assert.match(app, /const tampil = window\.PetaKabar\.saringTitik\(titikGunung, saringPeta, kunciGunung\)/);
});

test("R12 E: tombol Kirim menandai kosong atau berisi; CSS tanpa animasi saat reduced motion", () => {
  const s = siapkan();
  assert.equal(s.kirim.getAttribute("data-kosong"), "true");
  s.kolom.value = "m";
  s.kolom.picu("input");
  assert.equal(s.kirim.getAttribute("data-kosong"), "false");
  s.kolom.value = "  ";
  s.kolom.picu("input");
  assert.equal(s.kirim.getAttribute("data-kosong"), "true");
  const css = fs.readFileSync(path.join(__dirname, "..", "public", "style.css"), "utf8").replace(/\r/g, "");
  assert.match(css, /\.kabar-kirim svg \{\n  transition: opacity var\(--gerak-isi\)/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{\n  \.kabar-kirim svg \{\n    transition: none;/);
});
