// Bar fitur (DESIGN v1.1, 8.6) dan sheet Segera (8.9): struktur HTML, aksesibilitas, dan CSS.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Menu = require("../public/menu");

const PUBLIC = path.join(__dirname, "..", "public");
const html = fs.readFileSync(path.join(PUBLIC, "index.html"), "utf8");
const css = fs.readFileSync(path.join(PUBLIC, "style.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\r/g, "");
const app = fs.readFileSync(path.join(PUBLIC, "app.js"), "utf8");

const nav = /<nav class="bar-fitur" aria-label="Fitur LOKA">([\s\S]*?)<\/nav>/.exec(html);
const tombol = nav ? [...nav[1].matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map((m) => ({ atribut: m[1], isi: m[2] })) : [];

// Isi satu aturan CSS untuk selektor persis (di luar atau di dalam @media), atau null.
function aturan(selektor, sumber = css) {
  const aman = selektor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp(`(?:^|[}\\n])\\s*${aman}\\s*\\{([^}]*)\\}`).exec(sumber);
  return m ? m[1] : null;
}

test("bar fitur: <nav aria-label='Fitur LOKA'> di dalam <main> berisi 3 <button type=button>", () => {
  assert.ok(nav, "nav bar fitur harus ada");
  const main = /<main\b[\s\S]*?<\/main>/.exec(html)[0];
  assert.ok(main.includes('class="bar-fitur"'), "bar di dalam <main>");
  assert.equal(tombol.length, 3);
  for (const b of tombol) {
    assert.match(b.atribut, /type="button"/);
    assert.match(b.atribut, /class="bar-fitur__segmen\b/);
    assert.doesNotMatch(b.atribut, /\bdisabled\b/, "tanpa disabled supaya tetap bisa difokus dan diketuk");
    assert.doesNotMatch(b.atribut, /tabindex/, "urutan tab alami");
    assert.doesNotMatch(b.isi, /<svg|<img/, "tanpa ikon di segmen");
  }
});

test("bar fitur: label dan urutan sama dengan DAFTAR_FITUR, sublabel Segera hanya di fitur yang belum ada", () => {
  Menu.DAFTAR_FITUR.forEach((f, i) => {
    const b = tombol[i];
    assert.match(b.atribut, new RegExp(`data-fitur="${f.id}"`));
    assert.match(b.isi, new RegExp(`^<span class="t-label">${f.nama}</span>`));
    const sublabel = /<span class="t-catatan" aria-hidden="true">Segera<\/span>/.test(b.isi);
    assert.equal(sublabel, !f.aktif, `${f.nama}: sublabel Segera hanya kalau belum aktif`);
    assert.equal(/bar-fitur__segmen--segera/.test(b.atribut), !f.aktif);
  });
});

test("bar fitur: MDPL aria-current=page, Pijak aria-describedby ke 'Segera hadir' tersembunyi visual", () => {
  const [mdpl, kataSiapa, ...segera] = tombol;
  assert.match(mdpl.atribut, /aria-current="page"/);
  assert.doesNotMatch(mdpl.atribut, /aria-describedby/);
  // Kata Siapa sudah aktif (K3): bukan Segera, jadi tanpa deskripsi "Segera hadir" dan tanpa aria-current di awal.
  assert.doesNotMatch(kataSiapa.atribut, /aria-describedby|aria-current/);
  assert.equal(segera.length, 1, "hanya Pijak yang masih Segera");
  for (const b of segera) {
    assert.match(b.atribut, /aria-describedby="label-segera"/);
    assert.doesNotMatch(b.atribut, /aria-current/);
  }
  assert.equal((html.match(/aria-current=/g) || []).length, 1);
  assert.match(html, /<span id="label-segera" class="info-label">Segera hadir<\/span>/);
  assert.match(aturan(".info-label"), /clip-path:\s*inset\(50%\)/, "tersembunyi visual, tetap terbaca");
});

test("bar fitur: urutan tab setelah marker dan hamburger, sebelum link strip", () => {
  const peta = html.indexOf('id="peta"');
  const hamburger = html.indexOf('id="tombol-menu"');
  const bar = html.indexOf('class="bar-fitur"');
  const osm = html.indexOf('class="strip-osm"');
  assert.ok(peta < hamburger && hamburger < bar && bar < osm);
});

test("sheet Segera: dialog modal berlabel, tertutup di awal, di dalam <main>", () => {
  assert.match(html, /<div id="sheet-segera" class="sheet sheet-segera" role="dialog" aria-modal="true" aria-labelledby="segera-judul" hidden><\/div>/);
  const main = /<main\b[\s\S]*?<\/main>/.exec(html)[0];
  assert.ok(main.includes('id="sheet-segera"'));
  assert.match(app, /sheetSegera:\s*document\.getElementById\("sheet-segera"\)/);
  assert.match(app, /segmenFitur:\s*Array\.from\(document\.querySelectorAll\("\.bar-fitur__segmen"\)\)/);
});

test("bar fitur CSS: 64 tinggi, padding 8, sudut 32, latar gelap, lebar ikut tepi maksimal 400, tanpa border", () => {
  const bar = aturan(".bar-fitur");
  assert.match(bar, /position:\s*absolute/);
  for (const [sisi, token] of [["left", "--tepi-kiri"], ["right", "--tepi-kanan"], ["bottom", "--jarak-tepi"]]) assert.match(bar, new RegExp(`${sisi}:\\s*var\\(${token}\\)`));
  assert.match(bar, /height:\s*var\(--tinggi-menu-fitur\)/);
  assert.match(bar, /padding:\s*var\(--jarak-8\)/);
  assert.match(bar, /border-radius:\s*var\(--radius-32\)/);
  assert.match(bar, /max-width:\s*var\(--lebar-panel\)/);
  assert.match(bar, /margin:\s*0 auto/);
  assert.match(bar, /background:\s*var\(--warna-permukaan-gelap\)/);
  assert.match(bar, /box-shadow:\s*var\(--bayang-1\)/);
  assert.doesNotMatch(bar, /border:/);
  assert.match(aturan('[data-tier="penuh"] .bar-fitur'), /box-shadow:\s*var\(--bayang-2\)/);
  const hemat = aturan('[data-tier="hemat"] .bar-fitur');
  assert.match(hemat, /box-shadow:\s*var\(--bayang-hemat\)/);
  assert.doesNotMatch(hemat, /border/, "Hemat: bar tanpa border");
});

test("bar fitur CSS: lapisan di atas legenda dan di bawah scrim dan sheet", () => {
  const angka = (nama) => Number(new RegExp(`--${nama}:\\s*(\\d+)`).exec(css)[1]);
  assert.match(aturan(".bar-fitur"), /z-index:\s*var\(--z-bar\)/);
  assert.ok(angka("z-atas") < angka("z-bar") && angka("z-bar") < angka("z-sheet"));
  assert.match(aturan(".legenda"), /z-index:\s*var\(--z-atas\)/);
  assert.match(aturan(".kontrol-zoom"), /z-index:\s*var\(--z-atas\)/);
  assert.match(aturan(".scrim"), /z-index:\s*var\(--z-sheet\)/);
});

test("segmen CSS: tinggi 48, sudut 24 (32 - 8), sama rata, state aktif, segera, dan fokus", () => {
  const seg = aturan(".bar-fitur__segmen");
  assert.match(seg, /height:\s*var\(--jarak-48\)/);
  assert.match(seg, /border-radius:\s*var\(--radius-24\)/);
  assert.match(seg, /flex:\s*1 1 0/);
  assert.match(seg, /color:\s*var\(--warna-teks-terbalik\)/);
  const aktif = aturan('.bar-fitur__segmen[aria-current="page"]');
  assert.match(aktif, /background:\s*var\(--warna-permukaan-dasar\)/);
  assert.match(aktif, /color:\s*var\(--warna-teks-utama\)/);
  assert.match(aturan(".bar-fitur__segmen--segera"), /color:\s*var\(--warna-teks-terbalik-redup\)/);
  const fokus = aturan(".bar-fitur__segmen:focus-visible");
  assert.match(fokus, /outline:\s*2px solid var\(--warna-fokus-cincin-terbalik\)/);
  assert.match(fokus, /outline-offset:\s*-2px/);
});

test("pola tekan gelap (15.4): overlay 0.24 hover dan 0.40 tekan, hover hanya di perangkat hover, scale kecuali Hemat", () => {
  assert.match(css, /@media \(hover: hover\) \{\s*\.dapat-ditekan--gelap:hover::after \{\s*opacity: var\(--lapis-hover-gelap\);/);
  assert.match(aturan(".dapat-ditekan--gelap:active::after"), /opacity:\s*var\(--lapis-tekan-gelap\)/);
  assert.match(aturan(".dapat-ditekan--gelap:active"), /transform:\s*scale\(0\.96\)/);
  assert.match(aturan('[data-tier="hemat"] .dapat-ditekan--gelap:active'), /transform:\s*none/);
  assert.match(aturan(".dapat-ditekan--gelap::before"), /content:\s*none/, "tanpa latar tekan terang");
  const tokens = fs.readFileSync(path.join(PUBLIC, "tokens.css"), "utf8");
  assert.match(tokens, /--lapis-hover-gelap:\s*0\.24/);
  assert.match(tokens, /--lapis-tekan-gelap:\s*0\.40/);
});

test("sheet Segera CSS: selebar bar, 8 di atas bar, sudut 24, bayangan per tier, Hemat 200ms", () => {
  const s = aturan(".sheet-segera");
  assert.match(s, /left:\s*var\(--tepi-kiri\)/);
  assert.match(s, /right:\s*var\(--tepi-kanan\)/);
  assert.match(s, /bottom:\s*calc\(var\(--jarak-tepi\) \+ var\(--tinggi-menu-fitur\) \+ var\(--jarak-8\)\)/, "16 + 64 + 8");
  assert.match(s, /max-width:\s*var\(--lebar-panel\)/);
  assert.match(s, /border-radius:\s*var\(--radius-wadah\)/);
  assert.match(aturan('[data-tier="penuh"] .sheet-segera'), /var\(--bayang-2\)/);
  // Hemat 200ms datang dari token (tokens.css), bukan override per komponen (P0 langkah 12).
  assert.doesNotMatch(aturan('[data-tier="hemat"] .sheet-segera'), /animation/);
  assert.match(fs.readFileSync(path.join(PUBLIC, "tokens.css"), "utf8"), /\[data-tier="hemat"\]\s*\{[^}]*--gerak-sheet:\s*200ms/);
  assert.match(aturan(".sheet"), /animation:\s*sheet-naik var\(--gerak-sheet\)/, "Normal dan Penuh 320ms");
  const t = aturan(".tombol-tegas");
  assert.match(t, /height:\s*var\(--jarak-48\)/);
  assert.match(t, /width:\s*100%/);
  assert.match(t, /border-radius:\s*0;/, "16 - padding sheet 16 = 0");
  assert.match(t, /background:\s*var\(--warna-aksi-tegas\)/);
  assert.match(t, /color:\s*var\(--warna-teks-terbalik\)/);
});

test("U18: segmen menu fitur HP: tampil 40, area ketuk 48 lewat ::after meluber 4 atas dan bawah", () => {
  const css = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "public", "style.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const hp = css.slice(css.indexOf("@media (max-width: 767.98px)"));
  const seg = /\.bar-fitur__segmen\s*\{([^}]*)\}/.exec(hp)[1];
  assert.match(seg, /position: relative/);
  assert.match(seg, /height: var\(--jarak-40\)/);
  const po = /\.bar-fitur__segmen::after\s*\{([^}]*)\}/.exec(hp)[1];
  assert.match(po, /position: absolute/);
  assert.match(po, /top: -4px/);
  assert.match(po, /bottom: -4px/);
  assert.match(po, /left: 0/);
  assert.match(po, /right: 0/);
});
