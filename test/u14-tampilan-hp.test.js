// U14 commit A: jendela menu di tengah (HP), layar cari rounded, pita data dengan tombol Muat ulang, menu fitur ringkas.
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const PUBLIC = path.join(__dirname, "..", "public");
const baca = (n) => fs.readFileSync(path.join(PUBLIC, n), "utf8").replace(/\r\n/g, "\n");
const css = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");
const html = baca("index.html");
const app = baca("app.js");

// Isi blok @media dengan kondisi persis ini (kurung kurawal seimbang).
function media(kondisi) {
  const hasil = [];
  let dari = 0;
  while ((dari = css.indexOf("@media " + kondisi + " {", dari)) !== -1) {
    let i = css.indexOf("{", dari) + 1;
    let dalam = 1;
    const awal = i;
    while (dalam > 0 && i < css.length) {
      if (css[i] === "{") dalam++;
      else if (css[i] === "}") dalam--;
      i++;
    }
    hasil.push(css.slice(awal, i - 1));
    dari = i;
  }
  assert.ok(hasil.length, "media tidak ada: " + kondisi);
  return hasil.join("\n");
}
const hp = media("(max-width: 767.98px)");
const isi = (sumber, selektor) => {
  const esc = selektor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = sumber.match(new RegExp("(?:^|[}\\s,{])" + esc + "\\s*\\{([^}]*)\\}"));
  assert.ok(m, "aturan tidak ada: " + selektor);
  return m[1];
};

test("U14-1: jendela menu di HP melayang di tengah: lebar 480, margin 16, tinggi 100dvh - 32, scrim di atas plakat", () => {
  const j = isi(hp, ".sheet.sheet-lisensi");
  assert.match(j, /inset:\s*var\(--jarak-16\)/);
  assert.match(j, /margin:\s*auto/);
  assert.match(j, /height:\s*fit-content/);
  assert.match(j, /max-width:\s*480px/);
  assert.match(j, /100dvh - var\(--jarak-32\)/);
  assert.match(j, /border-radius:\s*var\(--radius-wadah\)/);
  assert.match(j, /z-index:\s*calc\(var\(--z-dialog\) \+ 1\)/);
  assert.match(isi(hp, ".area-peta:has(.sheet-lisensi:not([hidden])) #sheet-scrim"), /z-index:\s*var\(--z-dialog\)/);
  // Kepala tetap, hanya daftar yang digulir; dialog hapus tidak lebih tinggi dari layar.
  assert.match(isi(css, ".sheet-daftar"), /overflow-y:\s*auto/);
  assert.match(isi(css, ".dialog-hapus"), /max-height:\s*calc\(100% - var\(--jarak-32\)\)/);
  assert.match(isi(css, ".dialog-hapus"), /overflow-y:\s*auto/);
});

test("U14-2 (U18): layar cari: padding 16, kolom cari, tombol X, dan baris daftar rounded 8; judul dan jumlah satu token", () => {
  assert.match(css.match(/\n\.cari-hp\s*\{([^}]*)\}/)[1], /padding:\s*var\(--jarak-16\)/);
  assert.match(isi(css, ".cari-hp .panel-gunung__kepala"), /padding:\s*0;/);
  assert.match(isi(css, ".cari-hp .panel-gulir"), /margin:\s*0 calc\(var\(--jarak-8\) \* -1\) calc\(var\(--jarak-8\) \* -1\)/, "daftar tetap 8 dari tepi kartu");
  assert.match(isi(css, ".cari-hp .panel-cari"), /border-radius:\s*var\(--radius-8\)/);
  assert.match(css.match(/\n\.cari-hp__tutup\s*\{([^}]*)\}/)[1], /border-radius:\s*var\(--radius-8\)/);
  assert.match(isi(css, ".cari-hp .panel-baris"), /border-radius:\s*var\(--radius-8\)/);
  assert.match(isi(css, ".panel-cari"), /height:\s*var\(--jarak-48\)/, "tinggi kolom cari tetap 48 di HP");
  assert.match(html, /<h2 id="cari-hp-judul" class="panel-gunung__judul t-subjudul">/);
  assert.match(html, /<span id="cari-hp-jumlah" class="panel-gunung__jumlah t-subjudul">/);
});

test("U14-3: pita data atas strip memuat tombol Muat ulang; pita melayang tidak lagi tampil untuk data lama saja", () => {
  assert.match(html, /<div id="info-baris" class="info-baris" hidden>\s*<p id="info-pesan" class="info-pesan t-catatan" role="status"><\/p>\s*<button id="info-muat"[^>]*><span class="info-muat__teks">Muat ulang<\/span><\/button>/);
  assert.match(app, /elBarisPesan\.hidden = !teks/);
  assert.match(app, /elMuatPesan\.addEventListener\("click", \(\) => muat\(\)\)/);
  assert.match(app, /const tampilPita = baru === "lama" \? null : baru/);
  assert.match(app, /pesan\.push\("Data mungkin tertinggal, diambil "/, "pesan wajib tetap ada");
  const tombol = isi(css, ".info-muat");
  assert.match(tombol, /border-radius:\s*0/, "U17: sel footer, tanpa sudut");
  assert.match(tombol, /border-left:\s*1px solid var\(--garis\)/, "U17: garis pemisah di kiri, warna sama dengan garis pita");
  assert.doesNotMatch(css, /\.info-muat__teks::before/, "U17: area ketuk 48 dari tinggi sel, tanpa perluasan semu");
  assert.match(isi(css, ".info-baris"), /display:\s*flex/);
  assert.match(isi(css, ".info-baris[hidden]"), /display:\s*none/);
  assert.doesNotMatch(css, /\.info-pesan\s*\{[^}]*font-size/, "ukuran dari kelas t-catatan (12/16)");
});

test("U14-4: menu fitur HP: kapsul 56, segmen 40, sudut 28 dan 20, lebar tiga perempat layar, latar diredupkan lewat ::before (teks tetap)", () => {
  const b = isi(hp, ".bar-fitur");
  assert.match(b, /height:\s*var\(--tinggi-menu-fitur\)/);
  assert.match(b, /max-width:\s*clamp\(288px, 75vw, 320px\)/);
  assert.match(b, /border-radius:\s*var\(--radius-28\)/);
  assert.match(isi(hp, ".bar-fitur__segmen"), /height:\s*var\(--jarak-40\)/);
  assert.match(isi(hp, ".bar-fitur__segmen"), /border-radius:\s*var\(--radius-20\)/);
  const tokens = baca("tokens.css");
  assert.match(tokens, /--radius-28:\s*28px/);
  assert.match(tokens, /--radius-20:\s*20px/);
  assert.match(tokens, /--bar-alpha-diam:\s*0\.88/);
  assert.match(isi(hp, ".bar-fitur::before"), /opacity:\s*var\(--bar-alpha-diam\)/);
  assert.match(isi(hp, ".bar-fitur::before"), /transition:\s*opacity var\(--gerak-popup\)/);
  assert.match(isi(hp, ".bar-fitur[data-aktif]::before,\n  .bar-fitur:focus-within::before"), /opacity:\s*1/);
  assert.match(css, /@media \(max-width: 767\.98px\) and \(hover: hover\)\s*\{\s*\.bar-fitur:hover::before\s*\{\s*opacity:\s*1/);
  // Teks tidak ikut diredupkan: tidak ada opacity pada .bar-fitur atau segmennya.
  assert.doesNotMatch(b, /opacity/);
  assert.doesNotMatch(isi(hp, ".bar-fitur__segmen"), /opacity/);
  // PC tidak berubah: aturan dasar tetap 64 dan sudut 32.
  assert.match(isi(css, ".bar-fitur"), /height:\s*var\(--tinggi-menu-fitur\)/);
});

test("U14-4: app.js membuat menu fitur penuh saat disentuh dan redup lagi setelah 3 detik", () => {
  assert.match(app, /const JEDA_BAR_REDUP_MS = 3000/);
  assert.match(app, /elBar\.addEventListener\("pointerdown", aktifkanBar\)/);
  assert.match(app, /elBar\.setAttribute\("data-aktif", "true"\)/);
  assert.match(app, /elBar\.removeAttribute\("data-aktif"\)/);
});

test("U14: kontras teks menu fitur di latar 0,88 di atas peta putih tetap di atas 4,5:1", () => {
  const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const rasio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  const campur = (fg, bg, a) => fg.map((v, i) => v * a + bg[i] * (1 - a));
  const latar = campur([65, 72, 51], [255, 255, 255], 0.88);
  assert.ok(rasio([211, 216, 183], latar) >= 4.5, "Segera (zaitun-200)");
  assert.ok(rasio([252, 253, 245], latar) >= 4.5, "label (zaitun-50)");
});

// ---- Commit B ----
const krbJs = baca("krb.js");

test("U14-5 (diganti U16): chevron legenda level tanpa geseran, semua jarak chip satu nilai 8", () => {
  assert.doesNotMatch(isi(css, ".legenda__chevron"), /margin-left/);
  assert.match(isi(css, ".legenda__chip"), /padding:\s*0 var\(--jarak-8\)/);
  assert.match(isi(css, ".legenda__chip"), /width:\s*100%/, "seluruh chip adalah tombol 272 x 48 (area ketuk chevron >= 48)");
});

test("U16-E: legenda KRB di HP: kartu lipat dihapus, gantinya tombol ikon info 48 yang tampil hanya saat layer menyala", () => {
  assert.doesNotMatch(html, /krb-lipat/);
  assert.doesNotMatch(css, /kontrol-krb__lipat/);
  assert.doesNotMatch(krbJs, /aturLipat/);
  assert.match(html, /<button id="krb-legenda-tombol" class="kontrol-krb__info-tombol dapat-ditekan" type="button" aria-label="Legenda layer KRB" data-tip="Legenda KRB"[^>]* hidden>\s*<svg[^>]*>[\s\S]*?<\/svg>\s*<\/button>/);
  // Tombol ikon ada tepat setelah tombol layer di wadah yang sama (kolom kontrol kanan).
  assert.match(html, /id="krb-tombol"[\s\S]*?<\/button>\s*(?:<!--[\s\S]*?-->\s*)?<button id="krb-legenda-tombol"/);
  assert.match(isi(css, ".kontrol-krb__info-tombol"), /top:\s*calc\(var\(--jarak-48\) \+ var\(--jarak-8\)\)/, "8 di bawah tombol layer");
  assert.match(isi(css, ".kontrol-krb__info-tombol"), /display:\s*none/, "tablet dan PC: tidak tampil");
  assert.match(isi(hp, ".kontrol-krb__info-tombol:not([hidden])"), /display:\s*flex/);
  assert.match(isi(hp, ".kontrol-krb__info"), /display:\s*none/, "kartu lipat di HP dihapus");
  // Teks legenda tetap ada di kartu tablet dan PC.
  const isiHtml = /<div id="krb-isi"[\s\S]*?<div id="krb-legenda"/.exec(html)[0];
  assert.match(isiHtml, /Arti kode dan warna mengikuti legenda resmi layer\. LOKA tidak menafsirkannya ulang\./);
  assert.match(isiHtml, /Layer KRB: MAGMA Indonesia, PVMBG\. Bukan kanal peringatan resmi PVMBG\./);
  assert.match(isi(css, ".kontrol-krb"), /z-index:\s*var\(--z-atas\)/);
});

test("U16-E: krb.js menampilkan tombol ikon saat layer menyala dan menyembunyikannya saat mati; app.js membuka jendela lewat menu", () => {
  assert.match(krbJs, /tombolLegenda\.hidden = false/);
  assert.match(krbJs, /tombolLegenda\.hidden = true/);
  assert.match(krbJs, /bukaLegenda\(\{ asal: tombolLegenda, url \}\)/);
  assert.match(app, /tombolLegenda: document\.getElementById\("krb-legenda-tombol"\)/);
  assert.match(app, /kendaliMenu\.bukaIsi\(\(tutup\) => window\.Menu\.buatIsiLegendaKrb\(document, url, tutup\), asal\)/);
});

test("U16-E: jendela legenda KRB memakai kerangka jendela menu dan memuat teks wajib serta gambar legenda resmi", () => {
  const Menu = require(path.join(PUBLIC, "menu.js"));
  const menuJs = baca("menu.js");
  assert.match(menuJs, /function buatIsiLegendaKrb\(dokumen, url, tutup\)/);
  assert.match(menuJs, /buatKerangka\(dokumen, "legenda-krb-judul", "Kawasan Rawan Bencana gunung api", tutup\)/);
  assert.match(menuJs, /Arti kode dan warna mengikuti legenda resmi layer\. LOKA tidak menafsirkannya ulang\./);
  assert.match(menuJs, /Layer KRB: MAGMA Indonesia, PVMBG\. Bukan kanal peringatan resmi PVMBG\./);
  assert.match(menuJs, /function bukaIsi\(buatIsi, asal\)[\s\S]*?bukaSheet\(sheet, isi, asal, false\)/, "modal, scrim, fokus kembali ke asal; sheet gunung ditutup lewat saatBukaSheet");
  assert.equal(typeof Menu.buatIsiLegendaKrb, "function");
});

test("R19: header tidak disembunyikan saat kolom tanya fokus atau keyboard terbuka", () => {
  const css = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "public", "style.css"), "utf8");
  assert.doesNotMatch(css, /ada-keyboard[^{]*\.plakat/);
  assert.match(css, /:not\(:has\(\.kabar-kolom:focus\)\) \.plakat \{\s*visibility: hidden/);
  assert.match(css, /\.plakat \{\s*transform: translateY\(var\(--geser-atas, 0px\)\)/);
});
