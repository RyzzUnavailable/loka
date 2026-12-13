// Tes keadaan Detail di panel kiri PC (DESIGN v1.1, 21.2): isi sheet penuh dalam panel, tombol
// Daftar, Esc, pergantian gunung, sinkron marker dan baris. DOM palsu, tanpa peramban.
// Semua data berlabel sample.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Gunung = require("../public/gunung");
const Panel = require("../public/panel");
const Sheet = require("../public/sheet");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const PUBLIC = path.join(__dirname, "..", "public");
const baca = (nama) => fs.readFileSync(path.join(PUBLIC, nama), "utf8").replace(/\r/g, "");
const tanpaKomentarJs = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const css = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");
const app = tanpaKomentarJs(baca("app.js"));
const html = baca("index.html");

const KONDISI_PC = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";

const g = (kode, nama, level) => ({
  kode,
  nama,
  kabupaten: "Kabupaten Contoh (sample)",
  provinsi: "Provinsi Contoh (sample)",
  elevasi: 1000,
  lat: -7,
  lon: 110,
  level,
});
const DATA = [g("A1", "Gunung Contoh Bumi (sample)", 1), g("A2", "Gunung Contoh Api (sample)", 2), g("A3", "Gunung Contoh Laut (sample)", 3)];

function buatPanelDetail() {
  const dokumen = buatDokumenPalsu();
  const input = dokumen.createElement("input");
  input.value = "";
  const tombolHapus = dokumen.createElement("button");
  const daftar = dokumen.createElement("div");
  const kosong = dokumen.createElement("div");
  const jumlah = dokumen.createElement("span");
  const akarPanel = dokumen.createElement("aside");
  akarPanel.className = "panel-gunung";
  akarPanel.setAttribute("aria-label", "Daftar gunung api");
  const wadahGulir = dokumen.createElement("div");
  wadahGulir.scrollTop = 0;
  const wadahDetail = dokumen.createElement("div");
  wadahDetail.hidden = true;
  const kembaliDipanggil = [];
  const bagikan = [];
  ElemenPalsu.prototype.scrollIntoView = function () {};
  const panel = Panel.pasang({
    dokumen,
    input,
    tombolHapus,
    daftar,
    kosong,
    jumlah,
    saatPilih: () => {},
    gerakHalus: () => false,
    akarPanel,
    wadahGulir,
    wadahDetail,
    bangunDetail: (x, aksi) =>
      Sheet.buatIsiPenuh(dokumen, x, { waktuWib: "12 Des 2026 10.00 WIB" }, { kembali: aksi.kembali, tutup: aksi.tutup, bagikan: () => bagikan.push(x.kode) }, { panel: true }),
    saatKembali: (x) => kembaliDipanggil.push(x.kode),
  });
  panel.setData(DATA);
  const baris = (kode) => daftar.semua().find((e) => e.getAttribute("role") === "option" && e.getAttribute("id") && e.cariKelas("panel-baris__nama")[0].textContent === Panel.tanpaAwalan(DATA.find((x) => x.kode === kode).nama));
  const aksi = (nama) => wadahDetail.semua().find((e) => e.getAttribute("data-aksi") === nama);
  return { panel, dokumen, input, daftar, akarPanel, wadahGulir, wadahDetail, kembaliDipanggil, bagikan, baris, aksi };
}

test.afterEach(() => {
  delete ElemenPalsu.prototype.scrollIntoView;
});

test("Detail: panel berganti ke Detail, isi sheet penuh, label MAGMA persis, fokus ke judul, aria-label", () => {
  const p = buatPanelDetail();
  p.panel.tampilkanDetail(DATA[2]);
  assert.ok(p.panel.detailTerbuka());
  assert.ok(p.akarPanel.className.split(" ").includes("panel-gunung--detail"));
  assert.equal(p.wadahDetail.hidden, false);
  assert.equal(p.akarPanel.getAttribute("aria-label"), "Detail Gunung Contoh Laut (sample)");
  const judul = p.wadahDetail.cariTag("h2")[0];
  assert.equal(judul.textContent, "Gunung Contoh Laut (sample)");
  assert.equal(judul.getAttribute("id"), Sheet.ID_JUDUL_PANEL);
  assert.equal(ElemenPalsu.fokus, judul, "fokus pindah ke judul detail");
  const teks = p.wadahDetail.textContent;
  assert.ok(teks.includes(Gunung.labelLevel(3)), "label level persis MAGMA");
  assert.ok(teks.includes("Data 12 Des 2026 10.00 WIB"), "waktu data WIB");
  assert.ok(teks.includes("MAGMA Indonesia, PVMBG"));
  assert.ok(p.aksi("bagikan"), "tombol bagikan ada");
  assert.equal(p.wadahDetail.cariKelas("sheet-gunung__gulir").length, 1, "DATA digulir di dalam panel");
  assert.equal(p.wadahDetail.cariTag("div").filter((e) => e.getAttribute("aria-live")).length, 0, "tanpa live region");
  p.aksi("bagikan").picu("click");
  assert.deepEqual(p.bagikan, ["A3"]);
});

test("Detail: baris atas berisi tombol Daftar (ikon panah + teks) dan Bagikan, tanpa tombol tutup", () => {
  const p = buatPanelDetail();
  p.panel.tampilkanDetail(DATA[0]);
  const kembali = p.aksi("kembali");
  assert.equal(kembali.getAttribute("type"), "button");
  assert.equal(kembali.getAttribute("aria-label"), "Kembali ke Daftar");
  assert.equal(kembali.cariTag("svg").length, 1);
  assert.equal(kembali.cariTag("span")[0].textContent, "Daftar");
  const kepala = p.wadahDetail.cariKelas("sheet-gunung__kepala")[0];
  assert.equal(kepala.children[0], kembali, "tombol kembali di kiri");
  const ikonBagikan = kepala.children[kepala.children.length - 1];
  assert.equal(ikonBagikan.getAttribute("data-aksi"), "bagikan", "Bagikan ikon 48 di kanan kepala");
  assert.equal(ikonBagikan.getAttribute("data-tip"), "Bagikan");
  assert.equal(kepala.children.length, 2, "hanya Daftar dan Bagikan");
  assert.equal(p.wadahDetail.cariKelas("sheet-gunung__aksi").length, 0, "tanpa baris aksi bawah, DATA lebih lega");
  assert.equal(kepala.cariTag("h2").length, 0, "judul di bawah baris atas");
});

test("kembali: kata cari dan gulir dipertahankan, baris tadi mendapat fokus, aria-label pulih", () => {
  const p = buatPanelDetail();
  p.input.value = "contoh";
  p.input.picu("input");
  p.wadahGulir.scrollTop = 120;
  p.panel.tampilkanDetail(DATA[1]);
  p.wadahGulir.scrollTop = 0; // peramban boleh mereset gulir elemen yang disembunyikan
  p.aksi("kembali").picu("click");
  assert.equal(p.panel.detailTerbuka(), false);
  assert.equal(p.panel.kataSekarang(), "contoh");
  assert.equal(p.input.value, "contoh");
  assert.equal(p.wadahGulir.scrollTop, 120);
  assert.equal(p.wadahDetail.hidden, true);
  assert.equal(p.wadahDetail.children.length, 0);
  assert.ok(!p.akarPanel.className.split(" ").includes("panel-gunung--detail"));
  assert.equal(p.akarPanel.getAttribute("aria-label"), "Daftar gunung api");
  assert.equal(ElemenPalsu.fokus, p.baris("A2"), "baris gunung tadi mendapat fokus");
  assert.equal(p.baris("A2").getAttribute("tabindex"), "-1");
  assert.deepEqual(p.kembaliDipanggil, ["A2"]);
});

test("kembali: Detail PC tidak punya tombol tutup kedua; tanpa Detail kembali tidak melakukan apa-apa", () => {
  const p = buatPanelDetail();
  p.panel.kembali();
  assert.deepEqual(p.kembaliDipanggil, []);
  p.panel.tampilkanDetail(DATA[0]);
  assert.equal(p.wadahDetail.semua().filter((e) => e.getAttribute("data-aksi") === "tutup").length, 0);
  assert.equal(p.wadahDetail.semua().filter((e) => /^Tutup/.test(e.getAttribute("aria-label") || "")).length, 0);
  p.aksi("kembali").picu("click");
  assert.equal(p.panel.detailTerbuka(), false);
  assert.deepEqual(p.kembaliDipanggil, ["A1"]);
});

test("Detail PC: judul memakai t-halaman 32/40 (bukan t-judul atau t-tampilan), subjudul t-kecil tanpa ketinggian", () => {
  const p = buatPanelDetail();
  p.panel.tampilkanDetail(DATA[0]);
  const judul = p.wadahDetail.cariTag("h2")[0];
  assert.ok(judul.className.split(" ").includes("t-halaman"));
  assert.ok(!judul.className.split(" ").includes("t-judul"));
  assert.ok(!judul.className.split(" ").includes("t-tampilan"));
  assert.equal(p.wadahDetail.cariKelas("sheet-gunung__ketinggian").length, 0, "ketinggian hanya di baris DATA");
  const wilayah = p.wadahDetail.cariKelas("sheet-gunung__wilayah")[0];
  assert.ok(wilayah.className.split(" ").includes("t-kecil"));
});

test("kembali: opsi fokus false tidak memindah fokus", () => {
  const p = buatPanelDetail();
  p.panel.tampilkanDetail(DATA[0]);
  ElemenPalsu.fokus = null;
  p.panel.kembali({ fokus: false });
  assert.equal(ElemenPalsu.fokus, null);
});

test("kembali: gunung tersaring dari daftar, fokus ke kolom Cari", () => {
  const p = buatPanelDetail();
  p.panel.tampilkanDetail(DATA[0]);
  p.input.value = "laut";
  p.input.picu("input");
  // Mengetik di kepala kartu saat Detail terbuka membawa kembali ke Daftar (fokus tetap di kolom Cari).
  assert.equal(p.panel.detailTerbuka(), false);
  p.panel.tampilkanDetail(DATA[0]);
  p.panel.kembali();
  assert.equal(ElemenPalsu.fokus, p.input);
});

test("Esc di dalam panel kembali ke Daftar; Esc di Daftar tidak melakukan apa-apa", () => {
  const p = buatPanelDetail();
  const e0 = { key: "Escape", dicegah: false, preventDefault() { this.dicegah = true; } };
  p.akarPanel.picu("keydown", e0);
  assert.equal(e0.dicegah, false);
  p.panel.tampilkanDetail(DATA[0]);
  const e = { key: "Escape", dicegah: false, preventDefault() { this.dicegah = true; } };
  p.akarPanel.picu("keydown", e);
  assert.equal(e.dicegah, true);
  assert.equal(p.panel.detailTerbuka(), false);
  assert.equal(ElemenPalsu.fokus, p.baris("A1"), "Esc mengembalikan fokus ke baris gunung yang dibuka");
  p.panel.tampilkanDetail(DATA[0]);
  p.akarPanel.picu("keydown", { key: "ArrowDown", preventDefault() {} });
  assert.ok(p.panel.detailTerbuka(), "tombol lain tidak menutup");
});

test("pilih gunung lain saat Detail terbuka: isi berganti langsung, gulir daftar tidak tertimpa", () => {
  const p = buatPanelDetail();
  p.wadahGulir.scrollTop = 64;
  p.panel.tampilkanDetail(DATA[0]);
  p.wadahGulir.scrollTop = 0;
  p.panel.tampilkanDetail(DATA[2]);
  assert.equal(p.wadahDetail.children.length, 1, "isi lama diganti, tidak menumpuk");
  assert.equal(p.wadahDetail.cariTag("h2")[0].textContent, DATA[2].nama);
  assert.equal(p.akarPanel.getAttribute("aria-label"), "Detail " + DATA[2].nama);
  assert.ok(p.wadahDetail.children[0].className.includes("sheet-gunung__isi--ganti"), "fade 120ms saat ganti");
  p.panel.kembali();
  assert.equal(p.wadahGulir.scrollTop, 64, "gulir daftar dari saat pertama masuk Detail");
  assert.deepEqual(p.kembaliDipanggil, ["A3"]);
});

test("perbaruiDetail: isi diganti dengan data baru; fokus pindah ke judul hanya kalau fokus di dalam Detail", () => {
  const p = buatPanelDetail();
  p.panel.tampilkanDetail(DATA[0]);
  ElemenPalsu.fokus = null;
  p.panel.perbaruiDetail({ ...DATA[0], level: 2 });
  assert.equal(ElemenPalsu.fokus, null, "fokus tidak dicuri");
  assert.ok(p.wadahDetail.textContent.includes(Gunung.labelLevel(2)));
  ElemenPalsu.fokus = p.aksi("bagikan");
  p.panel.perbaruiDetail(DATA[0]);
  assert.equal(ElemenPalsu.fokus, p.wadahDetail.cariTag("h2")[0]);
  p.panel.kembali({ fokus: false });
  p.panel.perbaruiDetail(DATA[0]); // tanpa Detail: diam
  assert.equal(p.wadahDetail.children.length, 0);
});

test("baris tetap terpilih setelah kembali, sampai pilihan dilepas (tandai null)", () => {
  const p = buatPanelDetail();
  p.panel.tandai(Panel.kunciGunung(DATA[1]));
  p.panel.tampilkanDetail(DATA[1]);
  p.panel.kembali();
  assert.ok(p.baris("A2").className.includes("panel-baris--terpilih"));
  assert.equal(p.baris("A2").getAttribute("aria-selected"), "true");
  p.panel.tandai(null);
  assert.ok(!p.baris("A2").className.includes("panel-baris--terpilih"));
});

test("panel.js dan sheet.js: tanpa innerHTML, isi detail tidak mengarang status", () => {
  for (const nama of ["panel.js", "sheet.js", "app.js"]) {
    assert.doesNotMatch(tanpaKomentarJs(baca(nama)), /innerHTML|outerHTML|insertAdjacentHTML/, nama);
  }
  assert.doesNotMatch(baca("index.html"), /<script(?![^>]*\ssrc=)[^>]*>/, "tanpa skrip inline");
});

test("index.html: wadah Detail ada di dalam panel, tersembunyi, tanpa live region", () => {
  assert.match(html, /<div id="panel-detail" class="panel-detail" hidden><\/div>/);
  const aside = html.match(/<aside id="panel-gunung"[\s\S]*?<\/aside>/)[0];
  assert.ok(aside.includes('id="panel-detail"'));
  assert.doesNotMatch(aside, /aria-live/);
});

test("app.js: di PC bukaGunung membuka Detail di panel dan bukan sheet; di bawah PC tetap sheet", () => {
  const badan = app.match(/function bukaGunung\(t, penuhDulu = false\) \{([\s\S]*?)\n  \}/)[1];
  const iPc = badan.indexOf("if (layarPc.matches)");
  const iDetail = badan.indexOf("panel.tampilkanDetail(t.gunung)");
  const iSheet = badan.indexOf("kendaliSheet.buka(");
  assert.ok(iPc >= 0 && iDetail > iPc && iSheet > iDetail, "cabang PC lebih dulu dan return sebelum sheet");
  assert.match(badan.slice(iPc, iSheet), /return;/);
  assert.doesNotMatch(badan.slice(iPc, iSheet), /kendaliSheet\.buka/);
  assert.match(app, /geserKeGunung\(null, null\)/, "peta digeser ke area kanan panel");
  assert.match(app, /let kiri = panelTampil\(\) \? Tampilan\.PADDING_KIRI_PANEL : 0;/);
});

test("app.js: marker terpilih selama Detail, dilepas saat kembali, baris tetap ditandai", () => {
  assert.match(app, /saatKembali:\s*\(\)\s*=>\s*\{\s*if \(!terpilih\) return;\s*aturTerpilih\(terpilih, false\);\s*terpilih = null;\s*\}/);
  assert.doesNotMatch(app.match(/saatKembali:[\s\S]*?\n    \},/)[0], /panel\.tandai/, "baris tidak dilepas");
  assert.match(app, /if \(diPanel\) panel\.perbaruiDetail\(t\.gunung\)/, "data baru memperbarui Detail");
  assert.match(app, /layarPc\.addEventListener\("change"/, "pindah lebar layar tidak membuat sheet dan Detail terbuka bersamaan");
});

function blokMedia(kondisi) {
  const mulai = css.indexOf(`@media ${kondisi} {`);
  let dalam = 0;
  for (let i = css.indexOf("{", mulai); i < css.length; i++) {
    if (css[i] === "{") dalam++;
    if (css[i] === "}" && --dalam === 0) return css.slice(mulai, i + 1);
  }
  return null;
}

test("CSS Detail: hanya di media query PC, jarak kelipatan 8", () => {
  const blok = blokMedia(KONDISI_PC);
  const luar = css.replace(blok, "");
  assert.doesNotMatch(luar, /panel-detail|panel-kembali|panel-gunung--detail/);
  for (const sel of [".panel-gunung--detail .panel-isi > .panel-gunung__kepala", ".panel-detail", ".panel-kembali", ".panel-kembali:focus-visible"]) {
    assert.ok(blok.includes(sel), sel + " di blok PC");
  }
  const kembali = blok.match(/\.panel-kembali \{([^}]*)\}/)[1];
  assert.match(kembali, /height: var\(--jarak-48\)/, "target sentuh 48");
  const fokus = blok.match(/\.panel-kembali:focus-visible \{([^}]*)\}/)[1];
  assert.match(fokus, /outline: 2px solid var\(--warna-fokus-cincin\)/);
  assert.match(fokus, /outline-offset: 2px/);
  const aturanDetail = [...blok.matchAll(/([^{}]*panel-(?:detail|kembali)[^{}]*)\{([^{}]*)\}/g)];
  assert.ok(aturanDetail.length >= 5);
  for (const [, sel, isi] of aturanDetail) {
    for (const [, angka] of isi.matchAll(/(-?[\d.]+)px/g)) {
      const n = Math.abs(Number(angka));
      assert.ok(n === 0 || n === 1 || n === 2 || n % 8 === 0, `${sel.trim()}: ${angka}px`);
    }
    assert.doesNotMatch(isi, /(?<!-)\b(?:margin|padding)[^;]*\b(?:[1-9]\d*(?:\.\d+)?px)/, "jarak lewat token, bukan angka");
  }
});

test("CSS Detail: bar fitur, legenda, dan zoom tidak disembunyikan saat Detail terbuka", () => {
  assert.doesNotMatch(css, /panel-gunung--detail[^{}]*(bar-fitur|legenda|kontrol-zoom)/);
  const detail = app.match(/function bukaGunung\(t, penuhDulu = false\) \{([\s\S]*?)\n  \}/)[1].split("kendaliSheet.buka(")[0];
  assert.doesNotMatch(detail, /gunung-terbuka/, "kelas penyembunyi bar hanya milik sheet");
});

// ---- Rekomendasi resmi (MDPL M2). Semua data karangan (sample). ----

const LAPORAN = [
  {
    gunung_api: { code: "A1" },
    laporan_terakhir: { noticenumber: "SAMPLE-001", tanggal: "2026-12-11", dibuat_oleh: "Petugas Contoh (sample)#Petugas Contoh (sample)", rekomendasi: "Baris satu.\nBaris dua <b>tebal</b> & \"kutip\" > 1." },
  },
  {
    gunung_api: { code: "A2" },
    laporan_terakhir: { noticenumber: "SAMPLE-002", tanggal: "2026-01-05", dibuat_oleh: "Ani (sample)#Budi (sample)", rekomendasi: "Teks kedua." },
  },
];
const kons = (laporan) => ({ waktuWib: "12 Des 2026 10.00 WIB", laporan });
const adaTeks = (akar, teks) => akar.semua().some((e) => e.textContent === teks);

test("cariLaporan: cocok lewat kode, null kalau tidak ada, belum termuat, atau bentuk rusak", () => {
  assert.equal(Sheet.cariLaporan(LAPORAN, "A1").noticenumber, "SAMPLE-001");
  assert.equal(Sheet.cariLaporan(LAPORAN, "A2").noticenumber, "SAMPLE-002");
  assert.equal(Sheet.cariLaporan(LAPORAN, "A3"), null);
  assert.equal(Sheet.cariLaporan(null, "A1"), null);
  assert.equal(Sheet.cariLaporan(LAPORAN, ""), null);
  assert.equal(Sheet.cariLaporan([null, 3, {}, { gunung_api: {} }, { gunung_api: { code: "A1" } }], "A1"), null);
});

test("teksTanggalLaporan: bahasa Indonesia, bentuk asing apa adanya", () => {
  assert.equal(Sheet.teksTanggalLaporan("2026-12-11"), "11 Desember 2026");
  assert.equal(Sheet.teksTanggalLaporan("2026-01-05"), "5 Januari 2026");
  assert.equal(Sheet.teksTanggalLaporan("2026-13-01"), "2026-13-01");
  assert.equal(Sheet.teksTanggalLaporan("kemarin"), "kemarin");
  assert.equal(Sheet.teksTanggalLaporan(undefined), "");
});

test("teksPembuat: nama ganda sama jadi satu, beda digabung koma, lainnya tidak diubah", () => {
  assert.equal(Sheet.teksPembuat("Ani#Ani"), "Ani");
  assert.equal(Sheet.teksPembuat("Ani#Ani#Ani"), "Ani");
  assert.equal(Sheet.teksPembuat("Ani#Budi"), "Ani, Budi");
  assert.equal(Sheet.teksPembuat("Ani Budi"), "Ani Budi");
  assert.equal(Sheet.teksPembuat(null), "");
});

test("Rekomendasi di sheet penuh: nomor, tanggal, pembuat, teks apa adanya lewat textContent, sumber dan penafian", () => {
  const dokumen = buatDokumenPalsu();
  const { akar } = Sheet.buatIsiPenuh(dokumen, DATA[0], kons({ daftar: LAPORAN, waktuWib: "12 Des 2026 09.55 WIB", kondisi: null }), {}, undefined);
  const bagian = akar.cariTag("section")[0];
  assert.ok(bagian, "bagian ada");
  assert.equal(bagian.cariTag("h3")[0].textContent, "Rekomendasi resmi");
  const teks = bagian.textContent;
  for (const s of ["SAMPLE-001", "11 Desember 2026", "Petugas Contoh (sample)", "MAGMA Indonesia, PVMBG", "12 Des 2026 09.55 WIB", "Bukan kanal peringatan resmi PVMBG."]) {
    assert.ok(teks.includes(s), "memuat " + s);
  }
  assert.ok(!teks.includes("#"), "nama ganda dibersihkan");
  const isi = bagian.cariKelas("rekomendasi__teks")[0];
  assert.equal(isi.textContent, "Baris satu.\nBaris dua <b>tebal</b> & \"kutip\" > 1.", "teks utuh, < dan > tetap teks");
  assert.equal(bagian.cariTag("b").length, 0, "tidak ada elemen b hasil parsing HTML");
  assert.ok(!teks.includes("Rekomendasi belum tersedia."));
  assert.equal(bagian.cariKelas("rekomendasi__lama").length, 0);
});

test("Rekomendasi: gunung tanpa laporan atau data belum termuat menampilkan 'belum tersedia'", () => {
  for (const laporan of [{ daftar: LAPORAN, waktuWib: null, kondisi: null }, { daftar: null, waktuWib: null, kondisi: null }, undefined]) {
    const { akar } = Sheet.buatIsiPenuh(buatDokumenPalsu(), DATA[2], kons(laporan), {}, undefined);
    const bagian = akar.cariTag("section")[0];
    assert.ok(adaTeks(bagian, "Rekomendasi belum tersedia."));
    assert.equal(bagian.cariKelas("rekomendasi__teks").length, 0);
    assert.ok(bagian.textContent.includes("Bukan kanal peringatan resmi PVMBG."));
    assert.ok(!/aman/i.test(bagian.textContent));
  }
});

test("Rekomendasi: data basi diberi penanda yang sama dengan pita", () => {
  const { akar } = Sheet.buatIsiPenuh(buatDokumenPalsu(), DATA[1], kons({ daftar: LAPORAN, waktuWib: "1 Des 2026 01.00 WIB", kondisi: "offline-lama" }), {}, undefined);
  const lama = akar.cariKelas("rekomendasi__lama")[0];
  assert.equal(lama.textContent, Sheet.teksPita("offline-lama", "1 Des 2026 01.00 WIB"));
});

test("Rekomendasi muncul di panel PC dan ikut diperbarui saat laporan baru datang", () => {
  const dokumen = buatDokumenPalsu();
  let laporan = { daftar: null, waktuWib: null, kondisi: null };
  const p = (() => {
    const wadahDetail = dokumen.createElement("div");
    wadahDetail.hidden = true;
    const akarPanel = dokumen.createElement("aside");
    ElemenPalsu.prototype.scrollIntoView = function () {};
    const panel = Panel.pasang({
      dokumen,
      input: Object.assign(dokumen.createElement("input"), { value: "" }),
      tombolHapus: dokumen.createElement("button"),
      daftar: dokumen.createElement("div"),
      kosong: dokumen.createElement("div"),
      jumlah: dokumen.createElement("span"),
      saatPilih: () => {},
      gerakHalus: () => false,
      akarPanel,
      wadahGulir: dokumen.createElement("div"),
      wadahDetail,
      bangunDetail: (x, aksi) => Sheet.buatIsiPenuh(dokumen, x, kons(laporan), { kembali: aksi.kembali, tutup: aksi.tutup, bagikan: () => {} }, { panel: true }),
      saatKembali: () => {},
    });
    panel.setData(DATA);
    return { panel, wadahDetail };
  })();
  p.panel.tampilkanDetail(DATA[0]);
  assert.ok(adaTeks(p.wadahDetail, "Rekomendasi belum tersedia."));
  laporan = { daftar: LAPORAN, waktuWib: "12 Des 2026 10.00 WIB", kondisi: null };
  p.panel.perbaruiDetail(DATA[0]);
  assert.ok(p.wadahDetail.textContent.includes("SAMPLE-001"));
  assert.ok(!adaTeks(p.wadahDetail, "Rekomendasi belum tersedia."));
});

test("Rekomendasi: CSS pre-line tanpa warna level, sheet.js tanpa innerHTML, app.js memuat /api/laporan-gunung", () => {
  assert.match(css, /\.rekomendasi__teks\s*\{[^}]*white-space:\s*pre-line/);
  const blok = css.slice(css.indexOf(".rekomendasi {"));
  assert.ok(!/--level-|--warna-l[1-4]|--l[1-4]\b/.test(blok), "tanpa warna level");
  assert.ok(!/innerHTML|insertAdjacentHTML/.test(tanpaKomentarJs(baca("sheet.js"))));
  assert.match(app, /fetch\("\/api\/laporan-gunung"/);
  assert.match(baca("sw.js"), /"\/api\/laporan-gunung"/);
  assert.ok(!/<script>/.test(html.replace(/<script[^>]*src=/g, "")), "tanpa script inline");
});
