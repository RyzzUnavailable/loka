// Tes layar pendek, varian Padat, keadaan memuat, dan pita data lama untuk sheet gunung
// (DESIGN v1.1: 8.8, 8.14, 8.19, 20.2 sampai 20.4). CSS dibaca sebagai teks, perilaku dites
// dengan DOM palsu. Tidak ada peramban: tampilan dicek manual oleh Ryzz.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Sheet = require("../public/sheet");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const PUBLIC = path.join(__dirname, "..", "public");
const css = fs.readFileSync(path.join(PUBLIC, "style.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\r/g, "");
const app = fs.readFileSync(path.join(PUBLIC, "app.js"), "utf8").replace(/\r/g, "");
const sheetSrc = fs.readFileSync(path.join(PUBLIC, "sheet.js"), "utf8");

const WAKTU = "11 Des 2026, 10.05 WIB";
const gunungUji = (ubah = {}) => ({
  kode: "UJ1",
  nama: "Gunung Uji (sample)",
  kabupaten: "Kabupaten Uji (sample)",
  provinsi: "Provinsi Uji (sample)",
  elevasi: 2968,
  lat: -7.5,
  lon: 110.4,
  level: 2,
  ...ubah,
});
const punyaKelas = (e, k) => e.className.split(" ").includes(k);
const tombolAksi = (akar, nama) => akar.semua().find((e) => e.getAttribute("data-aksi") === nama);

// Isi blok @media dengan kondisi persis (kurung seimbang), atau null.
function blokMedia(kondisi) {
  const awal = css.indexOf(`@media ${kondisi} {`);
  if (awal < 0) return null;
  let dalam = 0;
  for (let i = css.indexOf("{", awal); i < css.length; i++) {
    if (css[i] === "{") dalam++;
    if (css[i] === "}" && --dalam === 0) return css.slice(css.indexOf("{", awal) + 1, i);
  }
  return null;
}

// Isi satu aturan untuk selektor persis di dalam sumber, atau null.
function aturan(selektor, sumber) {
  const aman = selektor.replace(/[.*+?^${}()|[\]\\:]/g, "\\$&");
  const m = new RegExp(`(?:^|[}\\n])\\s*${aman}\\s*\\{([^}]*)\\}`).exec(sumber);
  return m ? m[1] : null;
}

const L1 = "(max-height: 711px)";
const L2 = "(max-height: 679px)";
const L3 = "(max-height: 607px)";
const L5 = "(max-height: 551px) and (orientation: portrait)";
const LANDSCAPE = "(max-height: 479px) and (orientation: landscape) and (max-width: 1023.98px)";
const KRB_PENDEK = "(min-width: 640px) and (max-height: 719px)";

// ---- CSS: batas dan urutan pelepasan (20.2) ----

test("20.2: batas media query L1 711, L2 679, L3 607, L4 679 (pita aktif), L5 551 potret", () => {
  for (const k of [L1, L2, L3, L5]) assert.ok(blokMedia(k), `blok ${k} harus ada`);
  const tinggi = [...css.matchAll(/@media \(max-height: (\d+)px\)/g)].map((m) => Number(m[1]));
  assert.deepEqual([...new Set(tinggi)].sort((a, b) => b - a), [711, 679, 607, 551, 479], "tanpa batas tinggi lain (551 hanya bersama potret, 479 hanya bersama landscape)");
  // Hitung ulang batas dari kasus terburuk (strip 80, strip 20.3): H - 552 + hemat >= 160.
  assert.equal(552 + 160, 712);
  assert.equal(552 + 160 - 32, 680);
  assert.equal(552 + 160 - 104, 608);
  assert.equal(552 + 160 - 160, 552);
});

test("L1: papan Padat 72, kalimat langkah pindah ke baris 3 papan, sheet 264 jadi 232", () => {
  const b = blokMedia(L1);
  assert.match(aturan(".sheet-gunung__langkah", b), /display:\s*none/);
  assert.match(aturan(".papan-status--padat", b), /min-height:\s*72px/);
  assert.match(aturan(".papan-status--padat .papan-status__langkah", b), /display:\s*block/);
  // 8 + 24 (level) + 16 (waktu) + 16 (baris 3) + 8 = 72. Sheet: 16 + 48 + 16 + 72 + 16 + 48 + 16 = 232.
  assert.equal(8 + 24 + 16 + 16 + 8, 72);
  assert.equal(16 + 48 + 16 + 72 + 16 + 48 + 16, 232);
  assert.equal(264 - 232, 32, "hemat 32 (tabel 20.2)");
  // Di luar L1 baris 3 tersembunyi dan kalimat langkah lama tampil (tidak terbaca dua kali).
  assert.match(aturan(".papan-status__baris3,\n.sheet-gunung__muat-ulang", css) || "", /display:\s*none/);
});

test("L2: bar fitur disembunyikan selama sheet terbuka (transform + opacity + visibility), sheet 16 di atas strip", () => {
  const b = blokMedia(L2);
  const bar = aturan(".gunung-terbuka .bar-fitur", b);
  assert.match(bar, /transform:\s*translateY\(24px\)/);
  assert.match(bar, /opacity:\s*0/);
  assert.match(bar, /visibility:\s*hidden/);
  assert.match(bar, /pointer-events:\s*none/);
  assert.match(b, /\.sheet-gunung__lapis,\s*\.ada-pita \.sheet-gunung__lapis\s*\{[^}]*bottom:\s*var\(--jarak-tepi\)/);
});

test("L3: legenda dan zoom disembunyikan selama sheet terbuka, batas atas sheet penuh jadi y 64", () => {
  const b = blokMedia(L3);
  const lz = /\.gunung-terbuka \.legenda,\s*\.gunung-terbuka \.kontrol-zoom\s*\{([^}]*)\}/.exec(b);
  assert.ok(lz, "legenda dan zoom satu aturan");
  assert.match(lz[1], /transform:\s*translateY\(-24px\)/);
  assert.match(lz[1], /opacity:\s*0/);
  assert.match(lz[1], /visibility:\s*hidden/);
  // 16 (tepi) + 48 (plakat) = 64
  assert.match(aturan(".sheet-gunung__lapis--penuh", b), /top:\s*calc\(var\(--jarak-tepi\) \+ var\(--jarak-48\)\)/);
});

test("L4: pita disembunyikan selama sheet terbuka, isinya pindah ke baris 3 papan dan tombol Muat ulang ke baris aksi", () => {
  // L4 berbagi batas 679 dengan L2: cari blok kedua yang memuat pita.
  const kedua = [...css.matchAll(/@media \(max-height: 679px\) \{/g)].length;
  assert.equal(kedua, 2, "L2 dan L4 masing-masing satu blok");
  const awal = css.indexOf("@media (max-height: 679px) {", css.indexOf("@media (max-height: 679px) {") + 10);
  const b = css.slice(awal);
  const pita = aturan(".gunung-terbuka .pita-data", b);
  assert.match(pita, /opacity:\s*0/);
  assert.match(pita, /visibility:\s*hidden/);
  assert.match(pita, /transform:\s*translateY\(24px\)/);
  assert.match(b, /\.papan-status--padat:has\(\.papan-status__pita\) \.papan-status__langkah\s*\{[^}]*display:\s*none/);
  assert.match(aturan(".papan-status--padat .papan-status__pita", b), /display:\s*flex/);
  assert.match(aturan(".sheet-gunung__muat-ulang", b), /display:\s*inline-flex/);
});

test("L5: sheet ringkas ber-max-height, bagian atas digulir, baris aksi tetap; hanya potret", () => {
  const b = blokMedia(L5);
  assert.match(aturan(".sheet-gunung__lapis--ringkas", b), /max-height:\s*calc\(100% - var\(--jarak-64\) - var\(--jarak-16\)\)/);
  const atas = aturan(".sheet-gunung__lapis--ringkas .sheet-gunung__atas", b);
  assert.match(atas, /overflow-y:\s*auto/);
  assert.match(atas, /flex:\s*1 1 auto/);
  assert.doesNotMatch(b, /sheet-gunung__aksi/, "baris aksi tidak ikut digulir");
  // Di luar L5 bagian atas tidak menggulir sendiri.
  assert.doesNotMatch(aturan(".sheet-gunung__atas", css), /overflow/);
});

test("sembunyi: transisi transform, opacity, lalu visibility; bar, legenda, zoom, dan pita kembali saat sheet ditutup", () => {
  const m = /\.bar-fitur,\s*\.legenda,\s*\.kontrol-zoom,\s*\.pita-data\s*\{([^}]*)\}/.exec(css);
  assert.ok(m, "satu aturan transisi untuk keempatnya");
  assert.match(m[1], /transition:[\s\S]*transform var\(--gerak-popup\)[\s\S]*opacity var\(--gerak-popup\)[\s\S]*visibility var\(--gerak-popup\) linear/);
  // Menyembunyikan hanya lewat kelas body selama sheet terbuka, jadi tertutup berarti kembali.
  const sembunyi = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((x) => /visibility:\s*hidden/.test(x[2])).map((x) => x[1].trim());
  const gunungTerbuka = sembunyi.filter((x) => x.includes(".gunung-terbuka"));
  assert.equal(gunungTerbuka.length, 3, "bar, legenda dan zoom, pita");
  assert.match(app, /saatUbahBuka:\s*\(terbuka\)\s*=>\s*document\.body\.classList\.toggle\("gunung-terbuka", terbuka\)/);
});

test("20.4: strip sumber tidak pernah ikut disembunyikan atau digeser di layar pendek", () => {
  for (const k of [L1, L2, L3, L5]) {
    assert.doesNotMatch(blokMedia(k), /\.strip|info-pesan|info-dilewati/, `${k} tidak menyentuh strip`);
  }
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/visibility:\s*hidden/.test(m[2])) assert.doesNotMatch(m[1], /\.strip/, "tidak ada visibility hidden untuk strip");
  }
});

test("sheet penuh: bagian DATA punya tinggi minimum 120 dan lapisan penuh menggulir kalau layar terlalu pendek", () => {
  const blokBaru = css.slice(css.indexOf(".sheet-gunung__isi--memuat"));
  assert.match(aturan(".sheet-gunung__gulir", blokBaru), /min-height:\s*120px/);
  assert.match(aturan(".sheet-gunung__lapis--penuh", blokBaru), /overflow-y:\s*auto/);
  assert.equal(24 + 48 * 2, 120, "judul DATA + dua baris data");
  // L3 memadatkan header penuh: wilayah (sudah ada di DATA) disembunyikan, jarak 16 dan 8.
  const b = blokMedia(L3);
  assert.match(aturan(".sheet-gunung__lapis--penuh .sheet-gunung__wilayah", b), /display:\s*none/);
  assert.match(aturan(".sheet-gunung__lapis--penuh .sheet-gunung__gulir", b), /margin-top:\s*var\(--jarak-16\)/);
  assert.match(aturan(".sheet-gunung__lapis--penuh .papan-status", b), /margin-top:\s*var\(--jarak-8\)/);
});

test("sheet bergeser naik 56 di atas pita (pita 48 + 8), tinggi pita dari --tinggi-pita", () => {
  const a = aturan(".ada-pita .sheet-gunung__lapis", css);
  assert.match(a, /calc\(var\(--jarak-tepi\) \+ var\(--tinggi-menu-fitur\) \+ var\(--jarak-8\) \+ var\(--tinggi-pita, 48px\) \+ var\(--jarak-8\)\)/);
  const pita = aturan(".pita-data", css);
  assert.match(pita, /min-height:\s*var\(--jarak-48\)/);
  assert.match(pita, /background:\s*var\(--warna-zaitun-800\)/);
  assert.match(pita, /border-radius:\s*var\(--radius-16\)/);
  assert.doesNotMatch(pita, /oranye|level/i);
  assert.match(aturan(".pita-data__muat", css), /width:\s*var\(--jarak-48\)[\s\S]*height:\s*var\(--jarak-48\)/);
});

test("blok layar pendek: semua ukuran piksel kelipatan 8 (batas media query dikecualikan), tanpa em-dash", () => {
  const bagian = css.slice(css.indexOf(".sheet-gunung__isi--memuat"));
  // Geser 4px pada tooltip (gerak muncul, bukan jarak tata letak) dikecualikan.
  const tanpaMedia = bagian.replace(/@media[^{]*\{/g, "{").replace(/transform:\s*translate\([^)]*\);/g, "");
  for (const m of tanpaMedia.matchAll(/(-?\d+)px/g)) {
    const n = Math.abs(Number(m[1]));
    assert.ok(n <= 2 || n % 8 === 0, `${m[0]} bukan kelipatan 8 (garis 1px dan cincin fokus 2px dikecualikan)`);
  }
  assert.doesNotMatch(bagian + sheetSrc + app, /\u2014/, "tanpa em-dash");
  assert.doesNotMatch(sheetSrc + app, /\.(innerHTML|outerHTML)\b|insertAdjacentHTML/, "tanpa innerHTML");
  assert.doesNotMatch(sheetSrc + app, /<script|onclick=/i, "tanpa skrip inline");
  assert.doesNotMatch(bagian, /font-size|line-height|font-weight/, "teks dari kelas .t-*, bukan style.css");
});

// ---- Papan status Padat (8.14, 20.2) ----

test("papan status ringkas: tiga baris (nama level, waktu, Cek lagi sebelum berangkat.), tanpa tafsiran", () => {
  const dokumen = buatDokumenPalsu();
  const papan = Sheet.buatPapanStatus(dokumen, gunungUji(), WAKTU, { padat: true });
  assert.ok(punyaKelas(papan, "papan-status--padat"));
  const teks = papan.cariKelas("papan-status__teks")[0];
  assert.deepEqual(teks.children.map((e) => e.textContent), ["Level II (Waspada)", "Data " + WAKTU, "Cek lagi sebelum berangkat."]);
  assert.ok(punyaKelas(teks.children[2], "papan-status__baris3"));
  assert.ok(punyaKelas(teks.children[2], "t-catatan"));
  assert.equal(papan.cariKelas("papan-status__pita").length, 0, "tanpa pita tidak ada baris pita");
});

test("papan status penuh tidak Padat: dua baris saja (tanpa langkah)", () => {
  const dokumen = buatDokumenPalsu();
  const papan = Sheet.buatPapanStatus(dokumen, gunungUji(), WAKTU);
  assert.equal(punyaKelas(papan, "papan-status--padat"), false);
  assert.equal(papan.cariKelas("papan-status__teks")[0].children.length, 2);
  const penuh = Sheet.buatIsiPenuh(dokumen, gunungUji(), { waktuWib: WAKTU, pita: "lama" }, {});
  assert.equal(penuh.akar.cariKelas("papan-status__baris3").length, 0);
});

test("L4: baris 3 pita ber-ikon jam 16 dan tombol Muat ulang ikon garis di baris aksi", () => {
  const dokumen = buatDokumenPalsu();
  let muat = 0;
  const aksi = { tutup() {}, detail() {}, ciutkan() {}, bagikan() {}, muatUlang: () => muat++ };
  const { akar } = Sheet.buatIsiRingkas(dokumen, gunungUji(), { waktuWib: WAKTU, pita: "offline-lama" }, aksi);
  const baris = akar.cariKelas("papan-status__pita")[0];
  assert.equal(baris.textContent, "Offline, data simpanan.");
  const ikon = baris.cariTag("svg")[0];
  assert.equal(ikon.atribut.width, "16");
  assert.equal(ikon.atribut["aria-hidden"], "true");
  assert.match(ikon.atribut.class, /sheet-gunung__svg--kecil/);
  const tombol = akar.cariKelas("sheet-gunung__muat-ulang")[0];
  assert.equal(tombol.getAttribute("aria-label"), "Muat ulang data");
  assert.ok(punyaKelas(tombol, "sheet-gunung__ikon--garis"));
  assert.ok(akar.cariKelas("sheet-gunung__aksi")[0].children.includes(tombol), "di baris aksi, bukan di bagian yang digulir");
  tombol.picu("click");
  assert.equal(muat, 1);

  const lama = Sheet.buatIsiRingkas(dokumen, gunungUji(), { waktuWib: WAKTU, pita: "lama" }, aksi);
  assert.equal(lama.akar.cariKelas("papan-status__pita")[0].textContent, "Lebih dari 6 jam lalu.");
  const tanpa = Sheet.buatIsiRingkas(dokumen, gunungUji(), { waktuWib: WAKTU }, aksi);
  assert.equal(tanpa.akar.cariKelas("sheet-gunung__muat-ulang").length, 0);
});

test("ringkas: baris aksi di luar bagian atas (yang digulir di L5), urutan kepala, papan, langkah", () => {
  const dokumen = buatDokumenPalsu();
  const { akar } = Sheet.buatIsiRingkas(dokumen, gunungUji(), { waktuWib: WAKTU }, {});
  const [atas, aksi] = akar.children;
  assert.ok(punyaKelas(atas, "sheet-gunung__atas"));
  assert.ok(punyaKelas(aksi, "sheet-gunung__aksi"));
  assert.deepEqual(atas.children.map((e) => e.className.split(" ")[0]), ["sheet-gunung__kepala", "papan-status", "sheet-gunung__langkah"]);
});

// ---- Pita (8.19) ----

const ISO_BARU = "2026-12-11T10:05:00.000Z";
const SEKARANG = Date.parse(ISO_BARU) + 60 * 60 * 1000;
const LEBIH_6_JAM = Date.parse(ISO_BARU) + 6 * 60 * 60 * 1000 + 1000;

test("kondisi pita: offline hanya dengan data simpanan, lama setelah lebih dari 6 jam, keduanya", () => {
  const k = (o) => Sheet.kondisiPita({ online: true, ada: true, diambilPada: ISO_BARU, sekarangMs: SEKARANG, ...o });
  assert.equal(k({}), null);
  assert.equal(k({ online: false }), "offline");
  assert.equal(k({ sekarangMs: LEBIH_6_JAM }), "lama");
  assert.equal(k({ sekarangMs: LEBIH_6_JAM, online: false }), "offline-lama");
  assert.equal(k({ sekarangMs: Date.parse(ISO_BARU) + 6 * 60 * 60 * 1000 }), null, "tepat 6 jam belum lama");
  assert.equal(k({ ada: false, online: false }), null, "tanpa data simpanan tidak ada pita");
  assert.equal(k({ diambilPada: "bukan tanggal", sekarangMs: LEBIH_6_JAM }), null, "waktu tidak valid tidak ditebak");
  assert.equal(k({ online: undefined }), null, "hanya onLine === false yang dianggap offline");
});

test("teks pita persis tabel 8.19, teks baris 3 persis 20.2", () => {
  const w = "12 Des 2026 01.26 WIB";
  assert.equal(Sheet.teksPita("offline", w), "Kamu sedang offline. Ini data simpanan 12 Des 2026 01.26 WIB.");
  assert.equal(Sheet.teksPita("lama", w), "Data 12 Des 2026 01.26 WIB, lebih dari 6 jam lalu. Muat ulang sebelum berangkat.");
  assert.equal(Sheet.teksPita("offline-lama", w), "Kamu sedang offline. Data simpanan dari 12 Des 2026 01.26 WIB, lebih dari 6 jam lalu.");
  assert.equal(Sheet.teksPita(null, w), "");
  assert.equal(Sheet.teksBaris3Pita("offline"), "Offline, data simpanan.");
  assert.equal(Sheet.teksBaris3Pita("offline-lama"), "Offline, data simpanan.");
  assert.equal(Sheet.teksBaris3Pita("lama"), "Lebih dari 6 jam lalu.");
  for (const kond of ["offline", "lama", "offline-lama"]) {
    assert.doesNotMatch(Sheet.teksPita(kond, w) + Sheet.teksBaris3Pita(kond), /aman|bahaya|dibuka|ditutup|waspada|awas/i, "tanpa tafsiran status");
  }
});

test("pita: role=status, tersembunyi sampai ada kondisi, ikon jam 16, tombol Muat ulang; teks tidak ditulis ulang kalau sama", () => {
  const dokumen = buatDokumenPalsu();
  let muat = 0;
  const pita = Sheet.buatPita(dokumen, () => muat++);
  assert.equal(pita.akar.getAttribute("role"), "status");
  assert.equal(pita.akar.hidden, true);
  assert.equal(pita.akar.cariTag("svg")[0].atribut.width, "16");
  assert.equal(pita.akar.cariTag("svg")[0].atribut["aria-hidden"], "true");

  pita.tampilkan("lama", "12 Des 2026 01.26 WIB");
  assert.equal(pita.akar.hidden, false);
  assert.equal(pita.teks.textContent, "Data 12 Des 2026 01.26 WIB, lebih dari 6 jam lalu. Muat ulang sebelum berangkat.");
  assert.equal(pita.kondisi(), "lama");
  pita.tombol.picu("click");
  assert.equal(muat, 1);
  assert.equal(pita.tombol.textContent, "Muat ulang");
  assert.equal(pita.tombol.getAttribute("type"), "button");

  pita.tampilkan(null);
  assert.equal(pita.akar.hidden, true);
  assert.equal(pita.teks.textContent, "");
  assert.equal(pita.kondisi(), null);
});

test("app.js: pita dipasang di atas bar, kondisi dari navigator.onLine dan data simpanan, sheet dapat konteks pita", () => {
  assert.match(app, /window\.Sheet\.buatPita\(document, \(\) => muat\(\)\)/);
  assert.match(app, /elBar\.parentNode\.insertBefore\(pita\.akar, elBar\)/);
  assert.match(app, /online: navigator\.onLine/);
  assert.match(app, /document\.body\.classList\.toggle\("ada-pita", tampilPita !== null\)/);
  assert.match(app, /window\.addEventListener\("offline", perbaruiPita\)/);
  assert.match(app, /const konteksSheet = \(\) => \(\{ waktuWib, pita: kondisiPitaSekarang, laporan: konteksLaporan\(\), jarak: kendaliJarak \}\)/);
  assert.match(app, /kendaliSheet\.buka\(t\.gunung, konteksSheet\(\), asalMarker\(t\)\)/);
  assert.match(app, /muatUlang:\s*\(\)\s*=>\s*muat\(\)/);
  // Batas atas geser peta di L3 = bawah plakat, sama dengan CSS.
  assert.match(app, /window\.matchMedia\("\(max-height: 607px\)"\)/);
  assert.match(app, /layarL3\.matches\) batasAtas = elPlakat\.getBoundingClientRect\(\)\.bottom/);
});

// ---- Keadaan memuat (8.8) ----

test("memuat: judul skeleton, papan status skeleton, aria-busy, tanpa teks gunung atau status", () => {
  const dokumen = buatDokumenPalsu();
  const { akar, judul, memuat } = Sheet.buatIsiMemuat(dokumen, { tutup() {} });
  assert.equal(memuat, true);
  assert.equal(akar.getAttribute("aria-busy"), "true");
  assert.ok(punyaKelas(judul, "sheet-gunung__skeleton-judul"));
  assert.equal(judul.getAttribute("id"), "sheet-judul", "aria-labelledby dialog tetap menunjuk judul");
  assert.equal(judul.getAttribute("tabindex"), "-1");
  assert.equal(judul.textContent, "Memuat data gunung");
  assert.ok(punyaKelas(judul.children[0], "info-label"), "teks tersembunyi visual");
  const papan = akar.cariKelas("papan-status--memuat")[0];
  assert.ok(papan && punyaKelas(papan, "papan-status"), "papan status skeleton");
  assert.equal(papan.getAttribute("aria-hidden"), "true");
  assert.doesNotMatch(akar.textContent, /Level|Normal|Waspada|Siaga|Awas|Data /);
  assert.equal(tombolAksi(akar, "tutup").getAttribute("aria-label"), "Tutup detail", "bisa ditutup saat memuat");

  // CSS: judul 160 x 24, latar zaitun-100 (papan status memang zaitun-100).
  const j = aturan(".sheet-gunung__skeleton-judul", css);
  assert.match(j, /width:\s*160px/);
  assert.match(j, /height:\s*var\(--jarak-24\)/);
  assert.match(j, /background:\s*var\(--warna-permukaan-latar\)/);
  assert.equal(/--warna-permukaan-latar:\s*var\(--warna-zaitun-100\)/.test(fs.readFileSync(path.join(PUBLIC, "tokens.css"), "utf8")), true);
});

function siapkan(opsi = {}) {
  const dokumen = buatDokumenPalsu();
  const akar = new ElemenPalsu("div");
  akar.hidden = true;
  const kabar = [];
  ElemenPalsu.fokus = null;
  const kendali = Sheet.pasang({
    dokumen,
    akar,
    sebelumBuka: () => kabar.push("sebelumBuka"),
    saatTutup: () => kabar.push("tutup"),
    saatUbahBuka: (b) => kabar.push("ubah " + b),
    bagikan: () => kabar.push("bagikan"),
    ...opsi,
  });
  return { dokumen, akar, kabar, kendali };
}

test("memuat: sheet ringkas berisi skeleton, lalu buka(gunung) menggantikan isinya tanpa menutup", () => {
  const { akar, kabar, kendali } = siapkan();
  kendali.memuat(new ElemenPalsu("div"));
  assert.equal(kendali.terbuka(), true);
  assert.equal(kendali.mode(), "ringkas");
  assert.equal(kendali.gunungAktif(), null);
  assert.equal(kendali.lapisRingkas.cariKelas("sheet-gunung__isi--memuat").length, 1);
  assert.equal(akar.semua().filter((e) => e.getAttribute("aria-busy") === "true").length, 1);
  assert.equal(ElemenPalsu.fokus.getAttribute("id"), "sheet-judul");

  // Tidak melakukan apa-apa saat belum ada gunung.
  kendali.perbarui(gunungUji(), { waktuWib: WAKTU });
  kendali.bukaPenuh();
  assert.equal(kendali.mode(), "ringkas");
  assert.equal(kendali.lapisRingkas.cariKelas("sheet-gunung__isi--memuat").length, 1);

  kendali.buka(gunungUji(), { waktuWib: WAKTU }, new ElemenPalsu("div"));
  assert.equal(kendali.lapisRingkas.cariKelas("sheet-gunung__isi--memuat").length, 0);
  assert.equal(akar.semua().filter((e) => e.getAttribute("aria-busy") === "true").length, 0, "aria-busy hilang");
  assert.equal(kendali.gunungAktif().nama, "Gunung Uji (sample)");
  assert.deepEqual(kabar, ["sebelumBuka", "ubah true"], "tidak dibuka dua kali");
  assert.equal(akar.cariTag("h2").filter((e) => e.getAttribute("id") === "sheet-judul").length, 1);
});

test("memuat: ditutup lewat X, saatUbahBuka(false), marker tidak ada jadi tidak error", () => {
  const { kabar, kendali } = siapkan();
  kendali.memuat(new ElemenPalsu("div"));
  tombolAksi(kendali.lapisRingkas, "tutup").picu("click");
  assert.equal(kendali.terbuka(), false);
  assert.deepEqual(kabar, ["sebelumBuka", "ubah true", "ubah false", "tutup"]);
});

// ---- Pengendali: saatUbahBuka, muatUlang, swipe ----

test("saatUbahBuka: true saat dibuka dari tertutup, tidak berulang saat ganti gunung, false saat ditutup", () => {
  const { kabar, kendali } = siapkan();
  kendali.buka(gunungUji(), { waktuWib: WAKTU }, new ElemenPalsu("div"));
  kendali.buka(gunungUji({ kode: "UJ2", nama: "Gunung Dua (sample)" }), { waktuWib: WAKTU }, new ElemenPalsu("div"));
  kendali.bukaPenuh();
  assert.deepEqual(kabar, ["sebelumBuka", "ubah true"]);
  kendali.tutup(false);
  assert.deepEqual(kabar, ["sebelumBuka", "ubah true", "ubah false", "tutup"]);
  kendali.tutup(false);
  assert.equal(kabar.length, 4, "tutup dua kali tidak memanggil lagi");
});

test("muatUlang di baris aksi sheet memanggil callback dari app", () => {
  let dipanggil = 0;
  const { kendali } = siapkan({ muatUlang: () => dipanggil++ });
  kendali.buka(gunungUji(), { waktuWib: WAKTU, pita: "lama" }, new ElemenPalsu("div"));
  tombolAksi(kendali.lapisRingkas, "muat").picu("click");
  assert.equal(dipanggil, 1);
});

test("swipe di L5: bagian atas yang meluap menggulir (tidak menutup), yang tidak meluap tetap menutup", () => {
  const { kendali } = siapkan();
  kendali.buka(gunungUji(), { waktuWib: WAKTU }, new ElemenPalsu("div"));
  const lapis = kendali.lapisRingkas;
  const sasaran = (scrollHeight, clientHeight) => ({
    closest: (s) => (s === ".sheet-gunung__atas" ? { scrollHeight, clientHeight } : null),
  });
  lapis.picu("pointerdown", { clientX: 100, clientY: 400, target: sasaran(400, 200) });
  lapis.picu("pointerup", { clientX: 100, clientY: 480 });
  assert.equal(kendali.terbuka(), true, "meluap: geser menggulir");
  lapis.picu("pointerdown", { clientX: 100, clientY: 400, target: sasaran(200, 200) });
  lapis.picu("pointerup", { clientX: 100, clientY: 480 });
  assert.equal(kendali.terbuka(), false, "tidak meluap: swipe menutup");
});

test("sheet penuh: geser di dalam bagian DATA tetap menggulir", () => {
  const { kendali } = siapkan();
  kendali.buka(gunungUji(), { waktuWib: WAKTU }, new ElemenPalsu("div"));
  kendali.bukaPenuh();
  const lapis = kendali.lapisPenuh;
  lapis.picu("pointerdown", { clientX: 100, clientY: 400, target: { closest: (s) => (s === ".sheet-gunung__gulir" ? {} : null) } });
  lapis.picu("pointerup", { clientX: 100, clientY: 500 });
  assert.equal(kendali.terbuka(), true);
});

// ---- Landscape HP dan kartu KRB di layar pendek (U7, 20.5) ----

test("U7 landscape: blok ada, tidak berlaku di PC (lebar < 1024) dan sama dengan app.js", () => {
  assert.ok(blokMedia(LANDSCAPE), "blok landscape harus ada");
  assert.ok(app.includes(`window.matchMedia("${LANDSCAPE}")`), "app.js memakai kondisi yang sama dengan CSS");
});

test("U7 landscape: panel gunung di kiri selebar --lebar-panel-landscape, bawah 8, atas y 72", () => {
  const b = blokMedia(LANDSCAPE);
  const lapis = /\.sheet-gunung__lapis,\s*\.ada-pita \.sheet-gunung__lapis\s*\{([^}]*)\}/.exec(b);
  assert.ok(lapis, "aturan kotak panel");
  assert.match(lapis[1], /left:\s*var\(--jarak-tepi\)/);
  assert.match(lapis[1], /right:\s*auto/);
  assert.match(lapis[1], /bottom:\s*var\(--jarak-8\)/);
  assert.match(lapis[1], /width:\s*var\(--lebar-panel-landscape\)/);
  assert.match(lapis[1], /max-width:\s*none/);
  const ringkas = aturan(".sheet-gunung__lapis--ringkas", b);
  assert.match(ringkas, /max-height:\s*calc\(100% - var\(--jarak-tepi\) - var\(--jarak-48\) - var\(--jarak-8\) - var\(--jarak-8\)\)/);
  assert.match(ringkas, /overflow-y:\s*auto/, "isi yang meluap digulir, bukan keluar layar");
  assert.match(aturan(".sheet-gunung__lapis--penuh", b), /top:\s*calc\(var\(--jarak-tepi\) \+ var\(--jarak-48\) \+ var\(--jarak-8\)\)/);
});

test("U7 landscape: bar fitur 272 di kolom kanan, strip dua baris, legenda terbuka dibatasi dan digulir", () => {
  const b = blokMedia(LANDSCAPE);
  const bar = aturan(".bar-fitur", b);
  assert.match(bar, /right:\s*calc\(var\(--jarak-tepi\) \+ var\(--jarak-48\) \+ var\(--jarak-8\)\)/);
  assert.match(bar, /left:\s*auto/);
  assert.match(bar, /width:\s*272px/);
  assert.match(aturan(".pita-data", b), /width:\s*272px/);
  assert.match(aturan(".strip", b), /flex-wrap:\s*wrap/);
  assert.match(aturan(".legenda[data-terbuka]", b), /max-height:\s*calc\(100% - var\(--jarak-tepi\) - var\(--jarak-56\) - var\(--jarak-16\)\)/);
  assert.match(aturan(".legenda[data-terbuka] .legenda__panel", b), /overflow-y:\s*auto/);
});

test("U7 landscape: sheet Segera turun ke 8 di atas strip dan atasnya dibatasi y 72 (tidak menimpa plakat)", () => {
  assert.match(aturan(".menu-terbuka #legenda", blokMedia(LANDSCAPE)), /display:\s*none/, "menu terbuka menyembunyikan chip legenda di landscape");
  const segera = aturan(".sheet-segera", blokMedia(LANDSCAPE));
  assert.match(segera, /bottom:\s*var\(--jarak-8\)/);
  assert.match(segera, /max-height:\s*calc\(100% - var\(--jarak-tepi\) - var\(--jarak-48\) - var\(--jarak-8\) - var\(--jarak-8\)\)/);
});

test("U7 landscape: tidak menyembunyikan strip sumber dan tidak mengubah teks wajib", () => {
  const b = blokMedia(LANDSCAPE);
  assert.doesNotMatch(b, /\.strip[^{]*\{[^}]*(display:\s*none|visibility:\s*hidden|opacity:\s*0)/);
  assert.doesNotMatch(b, /content:\s*"[^"]*(MAGMA|PVMBG|WIB|OpenStreetMap)/);
});

test("U7 KRB: kartu dibatasi sampai 8 di atas bar dan digulir di dalamnya, tidak menangkap ketukan di wadah", () => {
  const wadah = aturan(".kontrol-krb", css);
  assert.match(wadah, /bottom:\s*calc\(var\(--jarak-tepi\) \+ var\(--tinggi-menu-fitur\) \+ var\(--jarak-8\) \+ var\(--jarak-8\)\)/);
  assert.match(wadah, /pointer-events:\s*none/);
  assert.match(aturan(".kontrol-krb__tombol", css), /pointer-events:\s*auto/);
  const kartu = aturan(".kontrol-krb__info", css);
  assert.match(kartu, /max-height:\s*max\(calc\(100% - var\(--jarak-48\) - var\(--jarak-8\)\), 96px\)/);
  assert.match(kartu, /overflow-y:\s*auto/);
  assert.match(kartu, /pointer-events:\s*auto/);
  assert.match(aturan(".ada-pita .kontrol-krb", css), /var\(--tinggi-pita, 48px\)/, "pita data di atas bar ikut dihitung");
});

test("U7 KRB: layar lebar pendek menaruh kartu di kiri tombol, rata atas dengan zoom", () => {
  const b = blokMedia(KRB_PENDEK);
  assert.ok(b, "blok ada");
  assert.match(aturan(".kontrol-krb", b), /top:\s*var\(--jarak-tepi\)/);
  assert.match(aturan(".kontrol-krb__tombol", b), /top:\s*calc\(var\(--jarak-48\) \+ var\(--jarak-48\) \+ var\(--jarak-8\) \+ var\(--jarak-48\) \+ var\(--jarak-8\)\)/);
  const kartu = aturan(".kontrol-krb__info", b);
  assert.match(kartu, /right:\s*calc\(100% \+ var\(--jarak-8\)\)/);
  assert.match(kartu, /max-height:\s*100%/);
});

test("U7 app.js: geser ke gunung di landscape memakai kolom di kanan panel dan bawah tanpa bar", () => {
  const badan = app.match(/function geserKeGunung\(lapis, lanjut\) \{([\s\S]*?)\n  \}\n/)[1];
  assert.match(badan, /if \(lapis && layarLandscape\.matches\) \{[\s\S]*?kiri = lapis\.getBoundingClientRect\(\)\.right - kotakPeta\.left \+ TEPI_LANDSCAPE;[\s\S]*?bawah = kotakPeta\.height - TEPI_LANDSCAPE;/);
});
