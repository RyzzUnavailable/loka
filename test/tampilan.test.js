// Tes pembangun elemen (public/tampilan.js) dengan DOM palsu.
// DOM palsu melempar error kalau innerHTML, outerHTML, atau insertAdjacentHTML disentuh.

const test = require("node:test");
const assert = require("node:assert/strict");
const Tampilan = require("../public/tampilan");
const Gunung = require("../public/gunung");
const { dokumenPalsu: dokumen } = require("./pembantu/dom-palsu");

const WAKTU = "11 Des 2026, 10.05 WIB";

function gunungUji(ubah = {}) {
  return {
    kode: "UJ1",
    nama: "Gunung Uji (sample)",
    kabupaten: "Kabupaten Uji (sample)",
    provinsi: "Provinsi Uji (sample)",
    elevasi: 2968,
    lat: -7.5,
    lon: 110.4,
    level: 3,
    ...ubah,
  };
}

test("popup berisi nama, kabupaten, provinsi, elevasi, label level, sumber, waktu, dan penafian", () => {
  const popup = Tampilan.buatPopup(dokumen, gunungUji(), { waktuWib: WAKTU });
  const teks = popup.textContent;

  assert.equal(popup.cariKelas("popup-nama")[0].textContent, "Gunung Uji (sample)");
  for (const harus of [
    "Kabupaten Uji (sample)",
    "Provinsi Uji (sample)",
    "2.968 mdpl",
    "Level III (Siaga)",
    "Sumber: MAGMA Indonesia, PVMBG",
    "Diambil: " + WAKTU,
    "Bukan kanal peringatan resmi PVMBG",
  ]) {
    assert.ok(teks.includes(harus), `popup harus memuat "${harus}"`);
  }
  const label = popup.cariTag("dt").map((e) => e.textContent);
  assert.deepEqual(label, ["Kabupaten", "Provinsi", "Elevasi", "Status"]);
});

test("popup: label tiap level persis seperti MAGMA dan angka level ikut tampil", () => {
  const harapan = { 1: "Level I (Normal)", 2: "Level II (Waspada)", 3: "Level III (Siaga)", 4: "Level IV (Awas)" };
  for (const level of [1, 2, 3, 4]) {
    const popup = Tampilan.buatPopup(dokumen, gunungUji({ level }), { waktuWib: WAKTU });
    assert.equal(popup.cariKelas("popup-status-teks")[0].textContent, harapan[level]);
    const penanda = popup.cariKelas("penanda")[0];
    assert.equal(penanda.textContent, String(level));
    assert.ok(penanda.className.split(" ").includes("penanda-" + level));
  }
});

test("popup: elevasi ditulis dengan satuan mdpl di baris Elevasi", () => {
  const popup = Tampilan.buatPopup(dokumen, gunungUji({ elevasi: 2968 }), { waktuWib: WAKTU });
  const label = popup.cariTag("dt").map((e) => e.textContent);
  const nilai = popup.cariTag("dd").map((e) => e.textContent);

  assert.equal(nilai[label.indexOf("Elevasi")], "2.968 mdpl");
});

test("popup: elevasi tidak ada tampil 'Tidak tersedia' tanpa satuan, waktu tidak ada tetap diberi keterangan", () => {
  const popup = Tampilan.buatPopup(dokumen, gunungUji({ elevasi: null }), { waktuWib: null });
  const label = popup.cariTag("dt").map((e) => e.textContent);
  const nilai = popup.cariTag("dd").map((e) => e.textContent);

  assert.equal(nilai[label.indexOf("Elevasi")], "Tidak tersedia");
  assert.ok(popup.textContent.includes("Diambil: tidak diketahui"));
});

test("paddingTampilanAwal: ruang atas untuk plakat dan chip legenda, ruang bawah untuk bar fitur", () => {
  const sempit = Tampilan.paddingTampilanAwal(false);
  const lebar = Tampilan.paddingTampilanAwal(true);

  // Sejak chip legenda (P0 langkah 9): 176/128 jadi 136/144 (5.3).
  assert.deepEqual(sempit.paddingTopLeft, [16, 136]);
  assert.deepEqual(lebar.paddingTopLeft, [16, 144]);
  // Sejak bar fitur (P0 langkah 8) bawahnya bukan 16 lagi: bar menutup bagian bawah peta.
  assert.deepEqual(sempit.paddingBottomRight, [16, 96]);
  assert.deepEqual(lebar.paddingBottomRight, [16, 104]);
  assert.ok(sempit.paddingBottomRight[1] >= 16 + 64 + 16, "HP: jarak tepi 16, bar 64, jarak 16");
  assert.ok(lebar.paddingBottomRight[1] >= 24 + 64 + 16, "768+: jarak tepi 24, bar 64, jarak 16");
  assert.ok(sempit.paddingTopLeft[1] >= 16 + 48 + 8 + 48 + 16, "HP: tepi 16, plakat 48, jarak 8, chip 48, jarak 16");
  assert.ok(lebar.paddingTopLeft[1] >= 24 + 48 + 8 + 48 + 16, "768+: tepi 24, plakat 48, jarak 8, chip 48, jarak 16");
  assert.ok(sempit.paddingTopLeft[1] >= 16 + 96 && lebar.paddingTopLeft[1] >= 24 + 96, "zoom 48 x 96 juga tercakup");
  for (const angka of [...sempit.paddingTopLeft, ...lebar.paddingTopLeft, ...sempit.paddingBottomRight, ...lebar.paddingBottomRight]) {
    assert.equal(angka % 8, 0, `${angka} bukan kelipatan 8`);
  }
});

test("marker lingkaran lama dan penanda zoom jauh sudah dihapus (diganti marker puncak dan klaster)", () => {
  for (const nama of ["buatIsiMarker", "penandaKecil", "ZOOM_PENANDA_BESAR"]) {
    assert.equal(Tampilan[nama], undefined, nama + " harus sudah dihapus");
  }
});

test("paddingPopup: popup tidak mepet tepi, ruang atas menyesuaikan lebar layar, kelipatan 8", () => {
  const lebar = Tampilan.paddingPopup(true);
  const sempit = Tampilan.paddingPopup(false);

  assert.deepEqual(lebar.autoPanPaddingTopLeft, [16, 128], "layar lebar: legenda tetap tampil di atas");
  assert.deepEqual(sempit.autoPanPaddingTopLeft, [8, 56], "layar sempit: margin 8, legenda disembunyikan, sisa nama LOKA");
  assert.deepEqual(sempit.autoPanPaddingBottomRight, [64, 16], "kanan: 8 + zoom 48 + 8");
  assert.deepEqual(lebar.autoPanPaddingBottomRight, [80, 16], "kanan: 16 + zoom 48 + 16");
  for (const angka of [...lebar.autoPanPaddingTopLeft, ...lebar.autoPanPaddingBottomRight, ...sempit.autoPanPaddingTopLeft]) {
    assert.equal(angka % 8, 0, `${angka} bukan kelipatan 8`);
  }
});

test("data berisi HTML ditulis sebagai teks biasa, tidak jadi elemen", () => {
  const jahat = '<img src=x onerror=alert(1)> <script>alert(2)</script> "kutip" & <b>tebal</b>';
  const popup = Tampilan.buatPopup(
    dokumen,
    gunungUji({ nama: jahat, kabupaten: jahat, provinsi: "<svg onload=alert(3)>" }),
    { waktuWib: WAKTU }
  );

  assert.equal(popup.cariKelas("popup-nama")[0].textContent, jahat);
  assert.ok(popup.textContent.includes("<svg onload=alert(3)>"));
  const tagTerlarang = ["img", "script", "svg", "iframe", "b", "a", "style"];
  for (const e of popup.semua()) {
    assert.ok(!tagTerlarang.includes(e.tag), `tidak boleh ada elemen <${e.tag}> dari data`);
  }
});

test("catatan gunung dilewati: nama berisi HTML tetap teks biasa", () => {
  const catatan = Tampilan.buatCatatanDilewati(dokumen, [
    { nama: "<img src=x onerror=alert(1)>", alasan: "koordinat" },
  ]);

  assert.ok(catatan.textContent.includes("<img src=x onerror=alert(1)> (koordinat tidak valid)"));
  assert.equal(catatan.cariTag("img").length, 0);
});

test("marker puncak: SVG viewBox 0 0 32 24, path 7.4, stroke 2, romawi di tengah alas, dekoratif", () => {
  const ROMAWI = { 1: "I", 2: "II", 3: "III", 4: "IV" };
  for (const level of [1, 2, 3, 4]) {
    const svg = Tampilan.buatIsiMarkerGunung(dokumen, level);
    assert.equal(svg.tag, "svg");
    assert.equal(svg.ns, "http://www.w3.org/2000/svg");
    assert.equal(svg.atribut.viewBox, "0 0 32 24");
    assert.equal(svg.atribut.preserveAspectRatio, "xMidYMax meet", "alas tetap di jangkar saat terpilih 40x32");
    assert.equal(svg.atribut["aria-hidden"], "true");
    assert.equal(svg.atribut.focusable, "false");

    const [path, teks] = svg.children;
    assert.equal(path.tag, "path");
    assert.equal(path.ns, "http://www.w3.org/2000/svg");
    assert.equal(path.atribut.d, "M1 23 L12 1 H14 L16 4 L18 1 H20 L31 23 Z");
    assert.equal(path.atribut["stroke-width"], "2");
    assert.equal(path.atribut["stroke-linejoin"], "round");
    assert.equal(path.atribut.fill, undefined, "warna isi dari CSS kelas level, bukan atribut");

    assert.equal(teks.tag, "text");
    assert.equal(teks.atribut.x, "16");
    assert.equal(teks.atribut.y, "20");
    assert.equal(teks.atribut["text-anchor"], "middle");
    assert.equal(teks.atribut.class, "marker-gunung__romawi t-angka");
    assert.equal(teks.textContent, ROMAWI[level]);
  }
});

test("marker puncak: kelas level dan terpilih, ukuran dan jangkar per keadaan (7.4)", () => {
  assert.equal(Tampilan.kelasMarker(2, false), "marker-gunung marker-gunung--level-2");
  assert.equal(Tampilan.kelasMarker(4, true), "marker-gunung marker-gunung--level-4 marker-gunung--terpilih");
  assert.deepEqual(Tampilan.OPSI_IKON_MARKER.iconSize, [48, 48]);
  assert.deepEqual(Tampilan.OPSI_IKON_MARKER.iconAnchor, [24, 36]);
  assert.deepEqual(Tampilan.OPSI_IKON_MARKER_TERPILIH.iconSize, [48, 48]);
  assert.deepEqual(Tampilan.OPSI_IKON_MARKER_TERPILIH.iconAnchor, [24, 40]);
  assert.deepEqual(Tampilan.OPSI_IKON_KLASTER.iconSize, [64, 48]);
  assert.deepEqual(Tampilan.OPSI_IKON_KLASTER.iconAnchor, [32, 24]);
});

test("klaster: tile romawi level tertinggi lalu jumlah anggota, isi dekoratif", () => {
  const isi = Tampilan.buatIsiKlaster(dokumen, 12, 2);
  assert.equal(isi.className, "klaster__isi");
  assert.equal(isi.atribut["aria-hidden"], "true", "pembaca layar memakai aria-label klaster");
  const [tile, jumlah] = isi.children;
  assert.equal(tile.className, "klaster__tile klaster__tile--level-2 t-angka");
  assert.equal(tile.textContent, "II");
  assert.equal(jumlah.className, "klaster__jumlah t-angka");
  assert.equal(jumlah.textContent, "12");
  assert.equal(isi.children.length, 2);
});

const LABEL_MAGMA = ["Level I (Normal)", "Level II (Waspada)", "Level III (Siaga)", "Level IV (Awas)"];

test("chip legenda: label Level, empat tile romawi + jumlah, chevron, semua isi visual aria-hidden", () => {
  const isi = Tampilan.buatIsiChipLegenda(dokumen, { 1: 42, 2: 24, 3: 3, 4: 0 });
  assert.equal(isi.atribut["aria-hidden"], "true", "pembaca layar memakai aria-label chip");
  assert.equal(isi.cariKelas("legenda__label")[0].textContent, "Level");
  const tile = isi.cariKelas("legenda__tile");
  assert.equal(tile.length, 4);
  assert.deepEqual(tile.map((t) => t.cariKelas("legenda__romawi")[0].textContent), ["I", "II", "III", "IV"]);
  assert.deepEqual(tile.map((t) => t.cariKelas("legenda__jumlah-tile")[0].textContent), ["42", "24", "3", "0"]);
  assert.ok(tile.every((t, i) => t.className.split(" ").includes("legenda__tile--" + (i + 1))), "warna dari kelas level");
  assert.ok(isi.cariTag("svg")[0].atribut["aria-hidden"] === "true", "chevron dekoratif");
});

test("chip legenda: aria-label menyebut keempat level dengan kata dari label MAGMA dan jumlahnya", () => {
  assert.equal(
    Tampilan.labelChipLegenda({ 1: 42, 2: 24, 3: 3, 4: 0 }),
    "Legenda level. Level I Normal 42 gunung, Level II Waspada 24 gunung, Level III Siaga 3 gunung, Level IV Awas 0 gunung. Ketuk untuk detail."
  );
  assert.match(Tampilan.labelChipLegenda(undefined), /Level I Normal 0 gunung/);
});

test("legenda terbuka: empat baris, label utuh persis seperti MAGMA, jumlah, level 0 tidak diredupkan", () => {
  const ul = Tampilan.buatDaftarLegenda(dokumen, { 1: 3, 2: 0, 3: 1, 4: 0 });
  assert.equal(ul.tag, "ul");
  const baris = ul.cariKelas("legenda__baris");
  assert.equal(baris.length, 4);
  assert.ok(baris.every((b) => b.tag === "li" && !("role" in b.atribut)), "<li> biasa, bukan tombol");
  assert.deepEqual(baris.map((b) => b.cariKelas("legenda__nama")[0].textContent), LABEL_MAGMA);
  assert.deepEqual(baris.map((b) => b.cariKelas("legenda__jumlah")[0].textContent), ["3 gunung", "0 gunung", "1 gunung", "0 gunung"]);
  const tile = baris.map((b) => b.cariKelas("legenda__tile")[0]);
  assert.deepEqual(tile.map((t) => t.textContent), ["I", "II", "III", "IV"]);
  assert.ok(tile.every((t) => t.atribut["aria-hidden"] === "true"), "romawi tidak dibaca dobel");
  assert.ok(ul.semua().every((e) => !/kosong|redup/.test(e.className)), "jumlah 0 tetap warna penuh (8.4)");
});

test("legenda: tanpa data hitung semuanya 0", () => {
  const ul = Tampilan.buatDaftarLegenda(dokumen, undefined);
  assert.deepEqual(ul.cariKelas("legenda__jumlah").map((e) => e.textContent), ["0 gunung", "0 gunung", "0 gunung", "0 gunung"]);
});

test("catatan gunung dilewati: kosong jadi null, banyak dipotong 50 baris", () => {
  assert.equal(Tampilan.buatCatatanDilewati(dokumen, []), null);

  const banyak = Array.from({ length: 60 }, (_, i) => ({ nama: "Gunung " + i + " (sample)", alasan: "level" }));
  const catatan = Tampilan.buatCatatanDilewati(dokumen, banyak);
  const baris = catatan.cariTag("li");

  assert.equal(baris.length, 51);
  assert.equal(baris[50].textContent, "dan 10 lainnya");
  assert.equal(catatan.cariTag("summary")[0].textContent, Gunung.ringkasDilewati(banyak));
});

test("kosongkan menghapus semua anak tanpa innerHTML", () => {
  const induk = dokumen.createElement("div");
  induk.appendChild(dokumen.createElement("p"));
  induk.appendChild(dokumen.createElement("p"));

  Tampilan.kosongkan(induk);

  assert.equal(induk.children.length, 0);
});

test("DOM palsu benar-benar menolak innerHTML (tes ini menjaga tesnya sendiri)", () => {
  const e = dokumen.createElement("div");
  assert.throws(() => { e.innerHTML = "<b>x</b>"; }, /innerHTML dilarang/);
  assert.throws(() => e.insertAdjacentHTML("beforeend", "<b>x</b>"), /dilarang/);
});
