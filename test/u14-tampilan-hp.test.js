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

test("U14-2: layar cari: padding 8, kolom cari, tombol X, dan baris daftar rounded 8; judul dan jumlah satu token", () => {
  assert.match(css.match(/\n\.cari-hp\s*\{([^}]*)\}/)[1], /padding:\s*var\(--jarak-8\)/);
  assert.match(isi(css, ".cari-hp .panel-cari"), /border-radius:\s*var\(--radius-8\)/);
  assert.match(css.match(/\n\.cari-hp__tutup\s*\{([^}]*)\}/)[1], /border-radius:\s*var\(--radius-8\)/);
  assert.match(isi(css, ".cari-hp .panel-baris"), /border-radius:\s*var\(--radius-8\)/);
  assert.match(isi(css, ".panel-cari"), /height:\s*var\(--jarak-48\)/, "tinggi kolom cari tetap 48 di HP");
  assert.match(html, /<h2 id="cari-hp-judul" class="panel-gunung__judul t-subjudul">/);
  assert.match(html, /<span id="cari-hp-jumlah" class="panel-gunung__jumlah t-subjudul">/);
});

test("U14-3: pita data atas strip memuat tombol Muat ulang; pita melayang tidak lagi tampil untuk data lama saja", () => {
  assert.match(html, /<div id="info-baris" class="info-baris" hidden>\s*<p id="info-pesan" class="info-pesan t-catatan" role="status"><\/p>\s*<button id="info-muat"[^>]*>Muat ulang<\/button>/);
  assert.match(app, /elBarisPesan\.hidden = !teks/);
  assert.match(app, /elMuatPesan\.addEventListener\("click", \(\) => muat\(\)\)/);
  assert.match(app, /const tampilPita = baru === "lama" \? null : baru/);
  assert.match(app, /pesan\.push\("Data mungkin tertinggal, diambil "/, "pesan wajib tetap ada");
  const tombol = isi(css, ".info-muat");
  assert.match(tombol, /height:\s*var\(--jarak-32\)/);
  assert.match(isi(css, ".info-muat::before"), /inset:\s*calc\(-1 \* var\(--jarak-8\)\) 0/, "area ketuk 32 + 8 + 8 = 48");
  assert.match(isi(css, ".info-baris"), /display:\s*flex/);
  assert.match(isi(css, ".info-baris[hidden]"), /display:\s*none/);
  assert.doesNotMatch(css, /\.info-pesan\s*\{[^}]*font-size/, "ukuran dari kelas t-catatan (12/16)");
});

test("U14-4: menu fitur HP: kapsul 56, segmen 40, sudut 28 dan 20, lebar 320, latar diredupkan lewat ::before (teks tetap)", () => {
  const b = isi(hp, ".bar-fitur");
  assert.match(b, /height:\s*var\(--tinggi-menu-fitur\)/);
  assert.match(b, /max-width:\s*320px/);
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

test("U14-5: chevron legenda level digeser 4 supaya jarak visual kiri dan kanan chip sama (8)", () => {
  assert.match(isi(css, ".legenda__chevron"), /margin-left:\s*calc\(var\(--jarak-8\) \/ 2\)/);
  assert.match(isi(css, ".legenda__chip"), /padding:\s*0 var\(--jarak-8\)/);
  assert.match(isi(css, ".legenda__chip"), /width:\s*100%/, "seluruh chip adalah tombol 272 x 48 (area ketuk chevron >= 48)");
});

test("U14-6a: legenda KRB di HP: baris lipat 48 tertutup, lebar 200, isi maksimal 40% layar, teks wajib tetap di dalam isi", () => {
  assert.match(html, /<button id="krb-lipat" class="kontrol-krb__lipat dapat-ditekan" type="button" aria-expanded="false" aria-controls="krb-isi">/);
  const isiHtml = /<div id="krb-isi"[\s\S]*?<div id="krb-legenda"/.exec(html)[0];
  assert.match(isiHtml, /Arti kode dan warna mengikuti legenda resmi layer\. LOKA tidak menafsirkannya ulang\./);
  assert.match(isiHtml, /Layer KRB: MAGMA Indonesia, PVMBG\. Bukan kanal peringatan resmi PVMBG\./);
  assert.match(isi(hp, ".kontrol-krb__info"), /width:\s*200px/);
  assert.match(isi(hp, ".kontrol-krb__lipat"), /height:\s*var\(--jarak-48\)/);
  assert.match(isi(hp, ".kontrol-krb__isi"), /display:\s*none/);
  assert.match(isi(hp, ".kontrol-krb__info[data-terbuka] .kontrol-krb__isi"), /max-height:\s*40dvh/);
  assert.match(isi(hp, ".kontrol-krb__info[data-terbuka] .kontrol-krb__isi"), /overflow-y:\s*auto/);
  // Tablet dan PC: baris lipat tidak tampil, kartu seperti semula.
  assert.match(isi(css, ".kontrol-krb__lipat"), /display:\s*none/);
  // Lapis kontrol (di bawah sheet dan jendela), jadi tidak menimpa sheet detail.
  assert.match(isi(css, ".kontrol-krb"), /z-index:\s*var\(--z-atas\)/);
});

test("U14-6a: krb.js mengatur lipat: mulai tertutup saat layer menyala dan mati", () => {
  assert.match(krbJs, /function aturLipat\(terbuka\)/);
  assert.equal((krbJs.match(/aturLipat\(false\)/g) || []).length, 2);
  assert.match(app, /lipat: document\.getElementById\("krb-lipat"\)/);
});
