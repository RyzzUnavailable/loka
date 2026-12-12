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

test("paddingTampilanAwal: ruang atas untuk nama LOKA dan legenda, ruang bawah untuk bar fitur", () => {
  const sempit = Tampilan.paddingTampilanAwal(false);
  const lebar = Tampilan.paddingTampilanAwal(true);

  assert.deepEqual(sempit.paddingTopLeft, [16, 176]);
  assert.deepEqual(lebar.paddingTopLeft, [16, 128]);
  // Sejak bar fitur (P0 langkah 8) bawahnya bukan 16 lagi: bar menutup bagian bawah peta.
  assert.deepEqual(sempit.paddingBottomRight, [16, 96]);
  assert.deepEqual(lebar.paddingBottomRight, [16, 104]);
  assert.ok(sempit.paddingBottomRight[1] >= 16 + 64 + 16, "HP: jarak tepi 16, bar 64, jarak 16");
  assert.ok(lebar.paddingBottomRight[1] >= 24 + 64 + 16, "768+: jarak tepi 24, bar 64, jarak 16");
  assert.ok(sempit.paddingTopLeft[1] >= 8 + 48 + 8 + 104 + 8, "harus cukup untuk nama LOKA (8+48), jarak 8, legenda 2x2 (2 x 48 + 8 = 104), dan 8");
  assert.ok(lebar.paddingTopLeft[1] >= 16 + 48 + 8 + 48, "harus cukup untuk nama LOKA (16+48), jarak 8, dan legenda 1 baris (48)");
  for (const angka of [...sempit.paddingTopLeft, ...lebar.paddingTopLeft, ...sempit.paddingBottomRight, ...lebar.paddingBottomRight]) {
    assert.equal(angka % 8, 0, `${angka} bukan kelipatan 8`);
  }
});

test("penandaKecil: mengecil di zoom jauh, ukuran penuh dari zoom 8", () => {
  assert.equal(Tampilan.ZOOM_PENANDA_BESAR, 8);
  for (const zoom of [3, 4, 5, 6, 7, 7.9]) assert.equal(Tampilan.penandaKecil(zoom), true, `zoom ${zoom} harus kecil`);
  for (const zoom of [8, 9, 12, 19]) assert.equal(Tampilan.penandaKecil(zoom), false, `zoom ${zoom} harus penuh`);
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

test("isi marker: angka level tertulis, kelas warna sesuai level", () => {
  for (const level of [1, 2, 3, 4]) {
    const marker = Tampilan.buatIsiMarker(dokumen, level);
    assert.equal(marker.textContent, String(level));
    assert.ok(marker.className.split(" ").includes("penanda-" + level));
  }
});

test("legenda: empat level lengkap, level tanpa gunung tampil dengan jumlah 0", () => {
  const legenda = Tampilan.buatLegenda(dokumen, { 1: 3, 2: 0, 3: 1, 4: 0 });
  const item = legenda.cariKelas("legenda-item");

  assert.equal(item.length, 4);
  assert.deepEqual(item.map((i) => i.cariKelas("legenda-label")[0].textContent), [
    "Level I (Normal)", "Level II (Waspada)", "Level III (Siaga)", "Level IV (Awas)",
  ]);
  assert.deepEqual(item.map((i) => i.cariKelas("legenda-jumlah")[0].textContent), ["3", "0", "1", "0"]);
  assert.deepEqual(item.map((i) => i.cariKelas("penanda")[0].textContent), ["1", "2", "3", "4"]);
  assert.deepEqual(item.map((i) => i.className.includes("legenda-kosong")), [false, true, false, true]);
});

test("legenda: nama pendek terlihat, label utuh MAGMA tetap ada untuk pembaca layar", () => {
  const legenda = Tampilan.buatLegenda(dokumen, { 1: 3, 2: 0, 3: 1, 4: 0 });
  const item = legenda.cariKelas("legenda-item");

  const pendek = item.map((i) => i.cariKelas("legenda-pendek")[0]);
  assert.deepEqual(pendek.map((p) => p.textContent), ["Normal", "Waspada", "Siaga", "Awas"]);
  assert.ok(pendek.every((p) => p.atribut["aria-hidden"] === "true"), "nama pendek disembunyikan dari pembaca layar supaya tidak terbaca dobel");
  assert.ok(item.every((i) => i.cariKelas("legenda-label")[0].atribut["aria-hidden"] === undefined), "label utuh tidak disembunyikan dari pembaca layar");
});

test("legenda: tanpa data hitung semuanya 0", () => {
  const legenda = Tampilan.buatLegenda(dokumen, undefined);

  assert.deepEqual(legenda.cariKelas("legenda-jumlah").map((e) => e.textContent), ["0", "0", "0", "0"]);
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
