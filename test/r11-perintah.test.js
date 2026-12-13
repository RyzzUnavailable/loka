// R11 C: perintah tambahan Kata Siapa. Daftar gunung karangan (sample).

const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../public/perintah");
const KataSiapa = require("../public/kata-siapa");
const { buatDokumenPalsu } = require("./pembantu/dom-palsu");

const DAFTAR = [
  ["Semeru", "Jawa Timur", 3676, 3], ["Merapi", "Daerah Istimewa Yogyakarta dan Jawa Tengah", 2968, 3],
  ["Kerinci", "SUMATERA BARAT, JAMBI", 3805, 2], ["Sinabung", "Sumatera Utara", 2460, 2], ["Rinjani", "Nusa Tenggara Barat", 3726, 2],
  ["Agung", "Bali", 3142, 1], ["Lokon", "Sulawesi Utara", 1580, 2], ["Gamalama", "Maluku Utara", 1715, 2],
  ["Banda Api", "Maluku", 596, 1], ["Anak Krakatau", "Lampung", 157, 2], ["Tanpa", "Bali", null, 1],
].map(([nama, provinsi, elevasi, level], i) => ({ kode: "R" + i, nama, provinsi, elevasi, level, kabupaten: "Kabupaten Contoh", lat: -7, lon: 110 }));
const susun = (teks, daftar = DAFTAR) => KataSiapa.susunHasil(teks, daftar);
const nama = (h) => h.gunung.map((g) => g.nama);
const KONTEKS = { waktuWib: "13 Des 2026, 10.05 WIB", pita: null, laporan: { daftar: [], waktuWib: null, kondisi: null } };

function jawab(teks, daftar = DAFTAR) {
  const isi = KataSiapa.buatIsi(buatDokumenPalsu(), { tutup() {}, ambilDaftar: () => daftar, ambilKonteks: () => KONTEKS, lihatDiPeta() {} });
  isi.akar.cariKelas("kabar-kolom")[0].value = teks;
  isi.akar.cariKelas("kabar-kirim")[0].picu("click");
  const panel = isi.akar.cariKelas("kabar-hasil")[0];
  return { isi, panel, teks: panel.semua().map((e) => (e.children.length ? "" : e.textContent)).join("\n") };
}

test("elevasi: terendah, di atas, di bawah (angka bertitik), maksimal enam kartu dan sisanya dihitung", () => {
  const rendah = susun("gunung terendah");
  assert.deepEqual(nama(rendah), ["Anak Krakatau", "Banda Api", "Lokon", "Gamalama", "Sinabung", "Merapi"]);
  assert.equal(rendah.lainnya, 4);
  const atas = susun("elevasi di atas 3000");
  assert.deepEqual(nama(atas), ["Kerinci", "Rinjani", "Semeru", "Agung"]);
  assert.equal(atas.total, 4);
  for (const t of ["di bawah 1000 mdpl", "gunung di bawah 1.000 mdpl", "dibawah 1000"]) assert.deepEqual(nama(susun(t)), ["Anak Krakatau", "Banda Api"], t);
  assert.ok(susun("di atas 9000").kalimat);
  assert.equal(P.bacaPerintah("gunung level siaga di atas 3000", DAFTAR).jenis, "tak-dikenal", "tidak dijawab setengah");
  assert.match(jawab("elevasi di atas 3000").teks, /Gunung api di atas 3\.000 mdpl/);
  assert.deepEqual(nama(susun("gunung api tertinggi")), ["Kerinci", "Rinjani", "Semeru"]);
});

test("pulau: dari tabel provinsi, hanya kalau semua provinsi di data dikenal", () => {
  for (const [teks, pulau, jumlah] of [["gunung di Sumatera", "Sumatera", 3], ["gunung di sumatra", "Sumatera", 3], ["gunung di Jawa", "Jawa", 2], ["gunung di bali", "Bali", 2], ["gunung di Nusa Tenggara", "Nusa Tenggara", 1], ["gunung di Sulawesi", "Sulawesi", 1], ["berapa gunung di maluku", "Maluku", 2], ["gunung di Kalimantan", "Kalimantan", 0], ["gunung di pulau Papua", "Papua", 0]]) {
    const h = susun(teks);
    assert.equal(h.pulau, pulau, teks);
    assert.equal(h.total, jumlah, teks);
  }
  assert.equal(susun("gunung di maluku utara").jenis, "provinsi");
  const asing = [...DAFTAR, { kode: "X", nama: "Contoh", provinsi: "Provinsi Asing", level: 1, elevasi: 1 }];
  assert.notEqual(susun("gunung di sumatera", asing).jenis, "pulau");
  assert.match(jawab("gunung di Sumatera").teks, /Gunung di Sumatera[\s\S]*3 gunung di data\./);
});

test("bandingkan: dua kartu berisi level, elevasi, provinsi, dan waktu data, tanpa kesimpulan", () => {
  for (const t of ["bandingkan Merapi dan Semeru", "bandingkan merapi dan semeruu", "merapi vs semeru"]) assert.deepEqual(nama(susun(t)).sort(), ["Merapi", "Semeru"], t);
  const j = jawab("bandingkan Semeru dan Merapi");
  assert.equal(j.panel.cariKelas("kabar-banding__kartu").length, 2);
  assert.deepEqual(j.panel.cariTag("dd").slice(0, 4).map((e) => e.textContent), ["Level III (Siaga)", "3.676 mdpl", "Jawa Timur", "13 Des 2026, 10.05 WIB"]);
  assert.doesNotMatch(j.teks, /lebih (tinggi|rendah)|sebaiknya/i);
  assert.match(susun("bandingkan merapi").kalimat, /dua nama gunung/);
  assert.equal(susun("bandingkan merapi").gunung.length, 0);
});

test("jumlah: per level dan seluruhnya, dari data", () => {
  for (const t of ["berapa gunung level siaga", "jumlah gunung siaga", "ada berapa gunung yang statusnya siaga"]) {
    const h = susun(t);
    assert.equal(h.jenis, "jumlah", t);
    assert.equal(h.total, 2, t);
  }
  assert.equal(susun("berapa gunung level awas").total, 0);
  assert.equal(susun("berapa gunung api").total, DAFTAR.length);
  assert.match(jawab("berapa gunung level siaga").teks, /Level III \(Siaga\): 2 gunung di data\./);
});

test("waktu data: WIB dan sumber", () => {
  for (const t of ["data diperbarui kapan", "kapan data diperbarui", "update data", "data kapan"]) assert.equal(susun(t).jenis, "waktu", t);
  const t = jawab("data diperbarui kapan").teks;
  assert.match(t, /Data gunung diambil dari MAGMA pada 13 Des 2026, 10\.05 WIB\./);
  assert.match(t, /Sumber: MAGMA Indonesia, PVMBG\./);
  assert.equal(susun("kapan merapi meletus").jenis, "gunung", "nama gunung menang");
});

test("kabar berisi banyak nama: tiga kartu, sisanya dihitung tanpa terpotong lima", () => {
  const h = susun("katanya semeru, merapi, kerinci, sinabung, rinjani, agung, dan lokon sedang ramai dibicarakan");
  assert.deepEqual(nama(h), ["Semeru", "Merapi", "Kerinci"]);
  assert.equal(h.lainnya, 3, "agung tanpa awalan gunung dianggap kata biasa");
  assert.match(jawab("semeru merapi kerinci sinabung rinjani").teks, /dan 2 gunung lainnya/);
});

test("tak dikenal: kalimat tetap dan tiga contoh terdekat yang bisa diketuk", () => {
  const h = susun("tolong carikan yang terdekatnya volcano siaga sekali banget ya kawan");
  assert.equal(h.kalimat, "Belum bisa menjawab itu.");
  assert.equal(h.contoh.length, 3);
  assert.deepEqual(P.contohTerdekat("bandingkan semeru")[0], "Bandingkan Merapi dan Semeru");
  const semua = P.CONTOH.flatMap((k) => k.contoh);
  assert.ok(h.contoh.every((c) => semua.includes(c)), "hanya teks tetap");
  const j = jawab("halo selamat pagi");
  const tombol = j.panel.cariKelas("kabar-contoh__tombol");
  assert.equal(tombol.length, 3);
  tombol[0].picu("click");
  assert.equal(j.isi.akar.cariKelas("kabar-kolom")[0].value, tombol[0].textContent);
});

test("data belum termuat dan teks tetap tanpa kata terlarang", () => {
  for (const t of ["gunung terendah", "bandingkan a dan b", "berapa gunung api", "data diperbarui kapan"]) assert.equal(susun(t, []).status, "belum-muat", t);
  const terlarang = /—|\b(aman|bahaya|zona|radius|hoaks|palsu|asli|dibuka|ditutup)\b/i;
  for (const t of [...Object.values(KataSiapa.TEKS), ...P.CONTOH.flatMap((k) => [k.kelompok, ...k.contoh])]) assert.doesNotMatch(t, terlarang, t);
});

test("setiap contoh punya jawaban", () => {
  for (const c of P.CONTOH.flatMap((k) => k.contoh)) {
    const jenis = P.bacaPerintah(c, DAFTAR).jenis;
    assert.ok(!["tak-dikenal", "kosong"].includes(jenis), c);
  }
});

test("R11 B: chip keenam membuka daftar contoh per kelompok; mengetuk contoh mengisi kolom dan menjalankannya", () => {
  const isi = KataSiapa.buatIsi(buatDokumenPalsu(), { tutup() {}, ambilDaftar: () => DAFTAR, ambilKonteks: () => KONTEKS, lihatDiPeta() {} });
  const chip = isi.akar.cariKelas("kabar-saran__tombol");
  assert.equal(chip.length, 6);
  assert.equal(chip[5].textContent, "Contoh lain");
  const kolom = isi.akar.cariKelas("kabar-kolom")[0];
  chip[5].picu("click");
  assert.equal(kolom.value || "", "", "membuka daftar tidak mengisi kolom");
  const panel = isi.akar.cariKelas("kabar-hasil")[0];
  assert.equal(panel.hidden, false);
  assert.deepEqual(panel.cariKelas("kabar-contoh__kelompok").map((e) => e.textContent), ["Dekat", "Level", "Wilayah", "Elevasi", "Nama", "Bandingkan"]);
  const contoh = panel.cariKelas("kabar-contoh--daftar").flatMap((w) => w.cariTag("button"));
  assert.ok(contoh.length >= 10 && contoh.length <= 12, String(contoh.length));
  contoh.find((b) => b.textContent === "Gunung terendah").picu("click");
  assert.equal(kolom.value, "Gunung terendah");
  assert.ok(panel.cariKelas("kabar-kartu").length > 0);
  // Tombol "Contoh lain" pada jawaban tak dikenal membuka daftar yang sama.
  kolom.value = "halo selamat pagi";
  isi.akar.cariKelas("kabar-kirim")[0].picu("click");
  panel.cariKelas("kabar-contoh__lain")[0].picu("click");
  assert.equal(panel.cariKelas("kabar-contoh__kelompok").length, 6);
});
