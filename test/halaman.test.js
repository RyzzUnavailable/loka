// Pemindai berkas halaman: aturan yang tidak boleh dilanggar diam-diam.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const PUBLIC = path.join(__dirname, "..", "public");
const baca = (nama) => fs.readFileSync(path.join(PUBLIC, nama), "utf8");
const berkasJs = fs.readdirSync(PUBLIC).filter((n) => n.endsWith(".js"));

// Buang komentar (baris yang diawali // dan blok /* */) supaya tidak ikut terpindai.
function tanpaKomentar(kode) {
  return kode.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((b) => !b.trim().startsWith("//")).join("\n");
}

test("tidak ada innerHTML, outerHTML, insertAdjacentHTML, document.write, eval di public/*.js", () => {
  assert.ok(berkasJs.includes("app.js") && berkasJs.includes("tampilan.js") && berkasJs.includes("gunung.js"));
  const terlarang = /\binnerHTML\b|\bouterHTML\b|insertAdjacentHTML|document\.write|\beval\s*\(|new\s+Function\b/;
  for (const nama of berkasJs) {
    const kode = tanpaKomentar(baca(nama));
    assert.doesNotMatch(kode, terlarang, `${nama} memakai API yang dilarang`);
  }
});

test("index.html: skrip berurutan, tanpa skrip inline dan tanpa event handler inline", () => {
  const html = baca("index.html");
  const skrip = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>\s*<\/script>/g)].map((m) => m[1]);

  assert.deepEqual(skrip, ["/tier.js", "/vendor/leaflet/leaflet.js", "/gunung.js", "/tampilan.js", "/panel.js", "/cari-hp.js", "/klaster.js", "/menu.js", "/kontrol.js", "/krb.js", "/jarak.js", "/kabar.js", "/sheet.js", "/perintah.js", "/peta-kabar.js", "/kata-siapa.js", "/tooltip.js", "/gulir.js", "/app.js"]);
  assert.ok(
    html.indexOf('<script src="/tier.js">') < html.indexOf('<link rel="stylesheet"'),
    "tier.js harus jalan sebelum CSS pertama supaya tidak ada kedip",
  );
  assert.equal([...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>/g)].length, 0, "tidak boleh ada <script> inline");
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i, "tidak boleh ada onclick dan sejenisnya");
});

test("index.html: sumber, penafian, dan atribusi selalu ada di halaman", () => {
  const html = baca("index.html");
  const app = baca("app.js");

  assert.match(html, /MAGMA Indonesia, PVMBG/);
  assert.match(html, /Bukan kanal peringatan resmi PVMBG/);
  assert.match(html, /id="info-waktu"/);
  assert.match(html, /© OpenStreetMap contributors \(ODbL\)/);
  assert.match(app, /attributionControl:\s*false/, "atribusi pindah ke strip, bukan di pojok peta");
  assert.doesNotMatch(html, /logo|pvmbg\.png|esdm/i, "tidak memakai logo PVMBG, Badan Geologi, atau ESDM");
});

test("data peta tidak diambil dari MAGMA oleh halaman", () => {
  const app = tanpaKomentar(baca("app.js"));

  assert.match(app, /fetch\("\/api\/gunung"/);
  assert.doesNotMatch(app, /vsi\.esdm|magma\.esdm|\/api\/v2\//i);
});

// Semua berkas teks di public/ (termasuk subfolder). Font biner (.woff2) dilewati.
function berkasTeks(folder = "") {
  const hasil = [];
  for (const entri of fs.readdirSync(path.join(PUBLIC, folder), { withFileTypes: true })) {
    const rel = path.posix.join(folder, entri.name);
    if (entri.isDirectory()) hasil.push(...berkasTeks(rel));
    else if (/\.(html|css|js|svg|txt|json)$/.test(entri.name)) hasil.push(rel);
  }
  return hasil;
}

test("tidak ada em-dash di berkas teks halaman", () => {
  const daftar = berkasTeks();
  assert.ok(daftar.includes("index.html") && daftar.some((n) => n.startsWith("fonts/")), "pemindai harus menjangkau subfolder");
  for (const nama of daftar) {
    assert.ok(!baca(nama).includes(String.fromCharCode(0x2014)), `${nama} memuat em-dash`);
  }
});

// ---- style.css ----

const css = baca("style.css");

test("style.css: warna hanya OKLCH (tanpa hex, rgb, atau hsl)", () => {
  const tanpaKomentarCss = css.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(tanpaKomentarCss, /#[0-9a-fA-F]{3,8}\b/);
  assert.doesNotMatch(tanpaKomentarCss, /\b(?:rgb|rgba|hsl|hsla)\s*\(/);
});

test("style.css: jarak (margin, padding, gap) kelipatan 8px", () => {
  const tanpaKomentarCss = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const deklarasi = [...tanpaKomentarCss.matchAll(/(?:^|[;{\s])((?:margin|padding)(?:-[a-z]+)?|(?:row-|column-)?gap)\s*:\s*([^;}]+)/g)];
  assert.ok(deklarasi.length > 10, "pemindai harus menemukan deklarasi jarak");
  for (const [, properti, nilai] of deklarasi) {
    for (const [, angka] of nilai.matchAll(/(-?[\d.]+)px/g)) {
      assert.equal(Number(angka) % 8, 0, `${properti}: ${nilai.trim()} (${angka}px bukan kelipatan 8)`);
    }
  }
});

// OKLCH -> sRGB -> kontras WCAG
function oklchKeRgbLinear(L, C, H) {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
  ];
}
const luminansi = (rgb) => {
  const [r, g, b] = rgb.map((v) => Math.min(1, Math.max(0, v)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
function kontras(a, b) {
  const [terang, gelap] = [luminansi(oklchKeRgbLinear(...a)), luminansi(oklchKeRgbLinear(...b))].sort((x, y) => y - x);
  return (terang + 0.05) / (gelap + 0.05);
}
function ambilWarna(nama) {
  const cocok = new RegExp(`--${nama}:\\s*oklch\\(([\\d.]+)%\\s+([\\d.]+)\\s+([\\d.]+)\\)`).exec(css);
  assert.ok(cocok, `--${nama} harus ada di style.css dalam format oklch(L% C H)`);
  return [Number(cocok[1]) / 100, Number(cocok[2]), Number(cocok[3])];
}

test("warna level: angka terbaca di tiap warna (kontras minimal 4,5:1)", () => {
  for (const level of [1, 2, 3, 4]) {
    const latar = ambilWarna("level-" + level);
    const teks = ambilWarna("level-" + level + "-teks");
    const nilai = kontras(latar, teks);
    assert.ok(nilai >= 4.5, `level ${level}: kontras ${nilai.toFixed(2)} kurang dari 4,5`);
  }
});

test("warna level: urutan hijau, kuning, oranye, merah dan semuanya berbeda jelas", () => {
  const hue = [1, 2, 3, 4].map((n) => ambilWarna("level-" + n)[2]);
  // hijau (~150) > kuning (~95) > oranye (~55) > merah (~27)
  assert.ok(hue[0] > hue[1] && hue[1] > hue[2] && hue[2] > hue[3], "urutan hue: " + hue.join(", "));
  assert.ok(hue[0] >= 120 && hue[0] <= 170, "level 1 hijau");
  assert.ok(hue[1] >= 85 && hue[1] <= 110, "level 2 kuning");
  assert.ok(hue[2] >= 40 && hue[2] <= 70, "level 3 oranye");
  assert.ok(hue[3] >= 15 && hue[3] <= 35, "level 4 merah");
});

// Sejak P0 langkah 11a popup Leaflet diganti sheet gunung (8.8). Legenda tetap terlihat saat
// gunung terpilih (9.2), jadi aturan .popup-terbuka ikut dihapus.
test("layar sempit: legenda tidak lagi disembunyikan saat gunung terpilih (tanpa .popup-terbuka)", () => {
  const tanpaKomentarCss = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const blokSempit = /@media\s*\(max-width:\s*767\.98px\)\s*\{([\s\S]*?\n\})/.exec(tanpaKomentarCss);
  assert.ok(blokSempit, "harus ada @media (max-width: 767.98px)");
  assert.doesNotMatch(tanpaKomentarCss, /\.popup-terbuka/);
  assert.doesNotMatch(baca("app.js"), /popup-terbuka/);

  // Dua blok media saling melengkapi, tidak ada celah di lebar pecahan (misalnya 767.5px).
  assert.match(tanpaKomentarCss, /@media\s*\(min-width:\s*768px\)/);
});

test("app.js: popup Leaflet diganti sheet gunung, tampilan awal memakai padding sesuai lebar layar", () => {
  const app = tanpaKomentar(baca("app.js"));

  // Satu-satunya popup Leaflet yang sah: tips penanda lokasi pengguna (isiPopupLokasi).
  assert.doesNotMatch(app.replace(/\.bindPopup\(isiPopupLokasi\(gps\)/, "").replace(/penanda\.on\("popupopen"/, ""), /bindPopup|popupopen|popupclose|paddingPopup|opsiPopup|buatPopup/);
  assert.match(app, /marker\.on\("click",\s*\(\)\s*=>\s*bukaGunung\(t\)\)/, "ketuk marker membuka sheet");
  // Sejak panel kiri PC (15a): padding dibungkus paddingAwal() yang menambah panel di PC.
  assert.match(app, /fitBounds\([^;]*paddingAwal\(\)/, "tampilan awal memakai padding sesuai lebar layar dan panel");
  assert.match(app, /paddingAwal = \(\) => Tampilan\.paddingTampilanAwal\(layarLebar\.matches, panelTampil\(\)\)/);
  assert.doesNotMatch(app, /paddingTopLeft:\s*\[16,\s*120\]/, "tidak boleh kembali ke padding tetap 120px");
  assert.match(app, /matchMedia\("\(min-width: 768px\)"\)/, "ambang lebar harus sama dengan CSS");
});

// Lingkaran .penanda hanya dipakai popup lama, jadi ikut dihapus. Tile level di papan status
// sheet gunung (8.14) memakai token warna level.
test("style.css: tile papan status memakai token warna level", () => {
  for (const level of [1, 2, 3, 4]) {
    assert.match(css, new RegExp(`\\.papan-status__tile--${level}\\s*\\{[^}]*background:\\s*var\\(--warna-level-${level}-latar\\)[^}]*color:\\s*var\\(--warna-teks-di-level-${level}\\)`));
  }
});

// ---- Desain: token, kontras, font, menu ----

const DESAIN = path.join(__dirname, "..", "docs", "desain");
const token = JSON.parse(fs.readFileSync(path.join(DESAIN, "tokens.json"), "utf8"));
const cssTanpaKomentar = css.replace(/\/\*[\s\S]*?\*\//g, "");

// Samakan spasi dan penulisan angka (0.130 dan 0.13 dianggap sama).
const samakan = (s) => s.replace(/\s+/g, " ").replace(/-?\d*\.\d+|-?\d+/g, (n) => String(Number(n))).trim();
const nilaiCss = (nama) => {
  const cocok = new RegExp(`--${nama}:\\s*([^;]+);`).exec(cssTanpaKomentar);
  return cocok ? cocok[1].trim() : null;
};
const nilaiToken = (v) => (/^\{(.+)\}$/.test(v) ? `var(--${v.slice(1, -1)})` : v);

test("token: semua token di docs/desain/tokens.json ada di style.css dengan nilai yang sama", () => {
  const semua = [
    ...token.color.tokens,
    ...token.spacing.tokens,
    ...token.radius.tokens,
    ...token.shadow.tokens,
    ...token.ukuran.tokens,
    ...token.lapisan.tokens,
  ];
  assert.ok(semua.length >= 60, "pemindai harus menemukan semua token (41 warna, 6 jarak, 5 sudut, 2 bayangan, 3 ukuran, 3 lapisan)");
  for (const t of semua) {
    const nilai = nilaiCss(t.name);
    assert.ok(nilai !== null, `--${t.name} tidak ada di style.css`);
    assert.equal(samakan(nilai), samakan(nilaiToken(t.value)), `--${t.name} beda dari tokens.json`);
  }
  for (const [nama, nilai] of Object.entries(token.type.families)) {
    assert.equal(samakan(nilaiCss("font-" + nama)), samakan(nilai), `--font-${nama} beda dari tokens.json`);
  }
});

// Ikuti var(--x) sampai ketemu oklch(L% C H).
function warnaToken(nama) {
  const v = nilaiCss(nama);
  assert.ok(v, `--${nama} tidak ada`);
  const rujukan = /^var\(--([\w-]+)\)$/.exec(v);
  if (rujukan) return warnaToken(rujukan[1]);
  const m = /^oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)\)$/.exec(v);
  assert.ok(m, `--${nama} bukan oklch: ${v}`);
  return [Number(m[1]) / 100, Number(m[2]), Number(m[3])];
}

test("kontras desain: teks minimal 4,5:1 di pasangan yang dipakai", () => {
  const pasangan = [
    ["teks", "permukaan"],
    ["teks", "latar"],
    ["teks-redup", "permukaan"],
    ["teks-redup", "latar"],
    ["di-utama", "utama"],
    ["di-utama", "utama-tekan"],
    ["di-aksen", "aksen-tombol"],
    ["galat", "permukaan"],
    ["utama", "permukaan"],
    ["utama", "latar"],
  ];
  for (const [depan, belakang] of pasangan) {
    const nilai = kontras(warnaToken(depan), warnaToken(belakang));
    assert.ok(nilai >= 4.5, `${depan} di atas ${belakang}: ${nilai.toFixed(2)} kurang dari 4,5`);
  }
});

test("kontras desain: batas kontrol dan fokus minimal 3:1", () => {
  for (const [depan, belakang] of [["garis-tegas", "permukaan"], ["utama", "permukaan"], ["utama", "latar"]]) {
    const nilai = kontras(warnaToken(depan), warnaToken(belakang));
    assert.ok(nilai >= 3, `${depan} di atas ${belakang}: ${nilai.toFixed(2)} kurang dari 3`);
  }
});

// Daftar font mengikuti DESIGN v1.1 bagian 4.1 dan 4.6: Plus Jakarta Sans 400, 600, 800.
// League Spartan masih dimuat sementara untuk tulisan LOKA sampai wordmark SVG dibuat.
// (docs/desain/tokens.json masih mencatat daftar font v1.0, jadi tidak dipakai di sini.)
const FONT_V11 = [
  { family: "Plus Jakarta Sans", file: "fonts/pjs-400-latin.woff2", weight: "400" },
  { family: "Plus Jakarta Sans", file: "fonts/pjs-600-latin.woff2", weight: "600" },
  { family: "Plus Jakarta Sans", file: "fonts/pjs-800-latin.woff2", weight: "800" },
  { family: "League Spartan", file: "fonts/league-spartan-latin-700-normal.woff2", weight: "700" },
];

test("font: @font-face sesuai DESIGN v1.1, berkas ada, valid woff2, dan font-display swap", () => {
  const blok = [...cssTanpaKomentar.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]);
  assert.equal(blok.length, FONT_V11.length);
  for (const f of FONT_V11) {
    const ada = blok.find((b) => b.includes(`url("/${f.file}")`));
    assert.ok(ada, `${f.file} belum dideklarasikan`);
    assert.match(ada, new RegExp(`font-family:\\s*"${f.family}"`));
    assert.match(ada, new RegExp(`font-weight:\\s*${f.weight}\\b`));
    assert.match(ada, /font-display:\s*swap/);

    const berkas = fs.readFileSync(path.join(PUBLIC, f.file));
    assert.equal(berkas.subarray(0, 4).toString("latin1"), "wOF2", `${f.file} bukan woff2`);
  }
});

test("font: total Plus Jakarta Sans maksimal 60 KB dan berkas lama sudah tidak ada", () => {
  const total = FONT_V11.filter((f) => f.family === "Plus Jakarta Sans")
    .reduce((n, f) => n + fs.statSync(path.join(PUBLIC, f.file)).size, 0);
  assert.ok(total <= 60 * 1024, `total font ${total} B lewat 60 KB`);
  const isi = fs.readdirSync(path.join(PUBLIC, "fonts"));
  assert.deepEqual(isi.filter((n) => n.startsWith("plus-jakarta-sans-")), [], "berkas font lama masih ada");
  assert.doesNotMatch(css, /plus-jakarta-sans-latin/, "style.css masih menyebut berkas lama");
});

test("font: hanya bobot 400, 600, 800 untuk Plus Jakarta Sans (700 hanya untuk tulisan LOKA)", () => {
  const bobot = [...cssTanpaKomentar.matchAll(/([^{}]+)\{[^}]*font-weight:\s*(\d+)/g)]
    .map((m) => ({ selector: m[1].trim(), bobot: m[2] }))
    .filter((b) => b.selector !== "@font-face");
  for (const b of bobot) {
    if (b.selector === ".merek") assert.equal(b.bobot, "700");
    else assert.ok(["400", "600", "800"].includes(b.bobot), `${b.selector} memakai ${b.bobot}`);
  }
});

test("font: teks lisensi SIL OFL ikut disajikan untuk kedua keluarga huruf", () => {
  for (const nama of ["OFL-PlusJakartaSans.txt", "OFL-LeagueSpartan.txt"]) {
    const teks = baca("fonts/" + nama);
    assert.match(teks, /^Copyright .* Project Authors/);
    assert.match(teks, /SIL OPEN FONT LICENSE Version 1\.1/i);
  }
});

test("font: League Spartan hanya untuk tulisan LOKA, selain itu Plus Jakarta Sans", () => {
  const pemakai = [...cssTanpaKomentar.matchAll(/([^{}]+)\{[^}]*font(?:-family)?:[^;}]*var\(--font-logo\)/g)].map((m) => m[1].trim());
  assert.deepEqual(pemakai, [".merek"]);
});

test("plakat: header berisi hamburger berlabel, pembatas, dan LOKA teks (bukan tombol)", () => {
  const html = baca("index.html");
  const plakat = /<header class="plakat">([\s\S]*?)<\/header>/.exec(html);
  assert.ok(plakat, "harus ada <header class=\"plakat\">");
  const isi = plakat[1];
  assert.match(isi, /<button id="tombol-menu"[^>]*type="button"[^>]*aria-label="Buka menu"[^>]*aria-expanded="false"[^>]*aria-controls="menu-utilitas"/);
  assert.equal((isi.match(/<svg\b[^>]*width="24" height="24"[^>]*aria-hidden="true"/g) || []).length, 2, "ikon garis tiga dan X, 24px");
  assert.match(isi, /<path d="M5 6h14M5 12h14M5 18h14"\/>/, "tiga garis");
  assert.match(isi, /<span class="plakat-pembatas" aria-hidden="true"><\/span>/);
  assert.match(isi, /<h1 class="merek">LOKA<\/h1>/);
  assert.equal((isi.match(/<button\b/g) || []).length, 1, "hanya hamburger yang tombol, LOKA bukan");
  assert.doesNotMatch(html, /chip-menu|id="menu"|menu-tirai/, "chip Menu lama sudah tidak ada");
});

test("menu utilitas: nav berlabel tertutup di awal, scrim dan sheet di dalam <main>, strip di luar", () => {
  const html = baca("index.html");
  assert.match(html, /<nav id="menu-utilitas" class="menu-utilitas" aria-label="Menu utilitas" hidden><\/nav>/);
  assert.match(html, /<button id="menu-scrim"[^>]*\bhidden\b/);
  assert.match(html, /<button id="sheet-scrim"[^>]*\bhidden\b/);
  assert.match(html, /<div id="sheet-lisensi" class="sheet sheet-lisensi" role="dialog" aria-modal="true" aria-labelledby="lisensi-judul" hidden><\/div>/);
  assert.match(css, /\.sheet\[hidden\]/, "aturan [hidden] harus menang atas display flex");
  assert.match(css, /\.menu-utilitas\[hidden\]/);

  // Scrim absolut di dalam <main> sehingga tidak pernah menutupi strip sumber (footer di luar <main>).
  const main = /<main\b[\s\S]*?<\/main>/.exec(html)[0];
  for (const id of ["menu-scrim", "sheet-scrim", "menu-utilitas", "sheet-lisensi", "tombol-menu"]) {
    assert.ok(main.includes(`id="${id}"`), `${id} harus di dalam <main>`);
  }
  assert.ok(html.indexOf("</main>") < html.indexOf('<footer class="strip"'), "strip di luar <main>");
  assert.match(aturan(".scrim"), /position:\s*absolute;\s*inset:\s*0/);
  assert.match(aturan(".scrim"), /background:\s*var\(--warna-scrim\)/);
  assert.match(aturan(".area-peta"), /position:\s*relative/, "scrim terkurung di area peta");
});

// Isi satu aturan CSS (tanpa komentar) untuk selektor persis, atau null.
function aturan(selektor) {
  const aman = selektor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp(`(?:^|\\})\\s*${aman}\\s*\\{([^}]*)\\}`).exec(cssTanpaKomentar.replace(/\r/g, ""));
  return m ? m[1] : null;
}

test("plakat: 144 x 48 (hamburger 48, pembatas 4, LOKA sisanya), sudut 16, bayang-1, garis halus, di --jarak-tepi", () => {
  const p = aturan(".plakat");
  assert.match(p, /top:\s*var\(--tepi-atas\);\s*left:\s*var\(--tepi-kiri\)/);
  assert.match(p, /height:\s*var\(--jarak-48\)/);
  assert.match(p, /width:\s*var\(--lebar-plakat\)/);
  assert.match(p, /padding:\s*0;/, "padding kiri dan kanan sama (0)");
  assert.match(p, /background:\s*var\(--warna-permukaan-dasar\)/);
  assert.match(p, /border-radius:\s*var\(--radius-16\)/);
  assert.match(p, /box-shadow:\s*var\(--bayang-1\)/);
  assert.match(aturan(".plakat::after"), /border:\s*1px solid var\(--warna-garis-halus\)/);
  const tombol = aturan(".plakat-menu");
  assert.match(tombol, /width:\s*var\(--jarak-48\);\s*height:\s*var\(--jarak-48\)/, "area tekan 48x48");
  assert.match(tombol, /border-radius:\s*var\(--radius-16\) 0 0 var\(--radius-16\)/, "radius 16 di kiri, 0 di kanan");
  assert.match(aturan(".plakat-pembatas"), /width:\s*3px;\s*height:\s*var\(--jarak-24\)/);
  assert.match(aturan(".merek"), /flex:\s*1 1 auto/, "LOKA mengisi sisa dan dipusatkan");
  // Kapital League Spartan 0,672 em (diukur di Chrome): 24px -> tinggi kapital 16, lebar sekitar 64.
  assert.match(aturan(".merek"), /font-size:\s*24px/);
  assert.match(aturan(".merek"), /letter-spacing:\s*0\.04em/);
  assert.doesNotMatch(baca("index.html"), /<(?:button|a)\b[^>]*>\s*LOKA/, "LOKA bukan tombol atau link");
  // Fokus mengelilingi seluruh plakat. Tekan dan terbuka memakai lapis zaitun-100 (opacity), ikon 0.96.
  assert.match(aturan(".plakat:has(.plakat-menu:focus-visible)"), /outline:\s*2px solid var\(--warna-fokus-cincin\);\s*outline-offset:\s*2px/);
  assert.match(aturan(".dapat-ditekan::before"), /background:\s*var\(--warna-zaitun-100\)/);
  assert.match(aturan(".dapat-ditekan:active::before,\n.plakat-menu[aria-expanded=\"true\"]::before"), /opacity:\s*1/);
  assert.match(aturan(".plakat-menu:active .plakat-ikon"), /transform:\s*scale\(0\.96\)/);
  assert.match(aturan(".plakat-menu[aria-expanded=\"true\"] .plakat-ikon-tutup"), /display:\s*block/, "terbuka: ikon X");
});

test("menu utilitas: lebar 280 di bawah plakat, sudut 24, padding 8, bayang-1 (Penuh bayang-2), item 48 sudut 16", () => {
  const m = aturan(".menu-utilitas");
  assert.match(m, /top:\s*calc\(var\(--tepi-atas\) \+ var\(--jarak-56\)\);\s*left:\s*var\(--tepi-kiri\)/, "y 72 (HP) atau 80, x sama dengan plakat");
  assert.match(m, /width:\s*var\(--lebar-menu\)/);
  assert.match(aturan(".area-peta"), /--lebar-menu:\s*280px/);
  assert.match(m, /max-height:\s*calc\(100% - var\(--tepi-atas\) - var\(--jarak-56\) - var\(--jarak-16\)\)/, "berhenti 16 di atas strip");
  assert.match(m, /overflow-y:\s*auto/);
  assert.match(m, /padding:\s*var\(--jarak-8\)/);
  assert.match(m, /border-radius:\s*var\(--radius-wadah\)/);
  assert.match(m, /box-shadow:\s*var\(--bayang-1\)/, "Normal bayang-1 (15.4, 19.3)");
  assert.match(aturan('[data-tier="penuh"] .menu-utilitas'), /box-shadow:\s*var\(--bayang-2\)/);
  const item = aturan(".menu-utilitas-item");
  assert.match(item, /min-height:\s*var\(--jarak-48\)/);
  assert.match(item, /padding:\s*0 var\(--jarak-16\)/);
  assert.match(item, /gap:\s*var\(--jarak-16\)/);
  assert.match(item, /border-radius:\s*var\(--radius-8\)/, "16 - 8 = 8");
  assert.match(aturan(".menu-utilitas-item:focus-visible"), /outline-offset:\s*-2px/);
  assert.match(aturan(".menu-utilitas-ikon"), /color:\s*var\(--warna-zaitun-700\)/);
  assert.match(aturan(".menu-utilitas-nilai"), /color:\s*var\(--warna-zaitun-600\)/);
  assert.match(aturan(".menu-utilitas-pemisah"), /height:\s*var\(--jarak-16\)/);
  // Plakat dan menu di atas scrim.
  assert.match(aturan(".plakat"), /z-index:\s*var\(--z-popover\)/);
  assert.match(m, /z-index:\s*var\(--z-popover\)/);
  assert.match(aturan(".scrim"), /z-index:\s*var\(--z-sheet\)/);
  assert.ok(Number(nilaiCss("z-popover")) > Number(nilaiCss("z-sheet")));
  // Gerak 19.3: Normal dan Penuh opacity + scale 200ms, Hemat opacity 120ms.
  assert.match(aturan(".menu-utilitas:not([hidden])"), /animation:\s*popover-muncul var\(--gerak-popup\)/);
  assert.match(cssTanpaKomentar, /@keyframes popover-muncul\s*\{\s*from\s*\{\s*opacity:\s*0;\s*transform:\s*scale\(0\.96\)/);
  assert.match(aturan('[data-tier="hemat"] .menu-utilitas:not([hidden])'), /animation:\s*muncul var\(--gerak-isi\)/);
});

test("kontrol zoom: tombol 48px, sudut 16, bayangan bayang-1", () => {
  const wadah = aturan(".kontrol-zoom");
  const tombol = aturan(".kontrol-zoom__tombol");
  assert.match(wadah, /border-radius:\s*var\(--radius-16\)/);
  assert.match(wadah, /box-shadow:\s*var\(--bayang-1\)/);
  assert.match(tombol, /width:\s*var\(--jarak-48\)/);
  assert.match(tombol, /height:\s*var\(--jarak-48\)/);
  assert.doesNotMatch(cssTanpaKomentar, /\.leaflet-bar\b/, "gaya kontrol zoom Leaflet lama sudah dihapus");
});

test("marker lama dihapus: tanpa .zoom-jauh, .wadah-penanda, dan lingkaran .penanda popup", () => {
  assert.doesNotMatch(cssTanpaKomentar, /\.zoom-jauh|\.wadah-penanda|\.penanda\b/);
  const app = tanpaKomentar(baca("app.js"));
  assert.doesNotMatch(app, /zoom-jauh|penandaKecil|wadah-penanda|buatIsiMarker\(|buatPenanda/);
});

test("marker puncak CSS: visual 32x24, terpilih 40x32, warna dari token level, stroke zaitun-900", () => {
  assert.match(aturan(".marker-gunung__ikon"), /width:\s*var\(--jarak-32\)[\s\S]*height:\s*var\(--jarak-24\)/);
  assert.match(aturan(".marker-gunung--terpilih .marker-gunung__ikon"), /width:\s*var\(--jarak-40\)[\s\S]*height:\s*var\(--jarak-32\)/);
  assert.match(aturan(".marker-gunung__bentuk"), /stroke:\s*var\(--warna-garis-marker\)/);
  for (const level of [1, 2, 3, 4]) {
    assert.match(aturan(`.marker-gunung--level-${level} .marker-gunung__bentuk`), new RegExp(`fill:\\s*var\\(--warna-level-${level}-latar\\)`));
    assert.match(aturan(`.marker-gunung--level-${level} .marker-gunung__romawi`), new RegExp(`fill:\\s*var\\(--warna-teks-di-level-${level}\\)`));
    assert.match(aturan(`.klaster__tile--level-${level}`), new RegExp(`background:\\s*var\\(--warna-level-${level}-latar\\)`));
  }
  const cincin = aturan(".marker-gunung--terpilih::before");
  assert.match(cincin, /width:\s*var\(--jarak-40\)/);
  assert.match(cincin, /height:\s*var\(--jarak-8\)/);
  assert.match(cincin, /color-mix\(in oklch, var\(--warna-zaitun-900\) 24%, transparent\)/);
  assert.match(aturan('[data-tier="hemat"] .marker-gunung--terpilih::before'), /content:\s*none/, "Hemat tanpa elips");
  const fokus = aturan(".marker-gunung:focus-visible,\n.klaster:focus-visible");
  assert.match(fokus, /outline:\s*2px solid var\(--warna-fokus-cincin\)/);
  assert.match(fokus, /outline-offset:\s*2px/);
});

test("klaster CSS: visual 56x32, tile 32 + jumlah 24 zaitun-50, sudut 8, stroke 2px, bayang-1", () => {
  const isi = aturan(".klaster__isi");
  assert.match(isi, /width:\s*var\(--jarak-56\)/);
  assert.match(isi, /height:\s*var\(--jarak-32\)/);
  assert.match(isi, /background:\s*var\(--warna-permukaan-dasar\)/);
  assert.match(isi, /border-radius:\s*var\(--radius-8\)/);
  assert.match(isi, /box-shadow:\s*var\(--bayang-1\)/);
  assert.match(aturan(".klaster__isi::after"), /border:\s*2px solid var\(--warna-garis-marker\)/);
  assert.match(aturan(".klaster__tile"), /width:\s*var\(--jarak-32\)/);
  assert.match(aturan(".klaster__jumlah"), /width:\s*var\(--jarak-24\)/);
});

test("app.js: klaster grid tanpa plugin, dihitung ulang di zoomend dan moveend, nilai per tier", () => {
  const app = tanpaKomentar(baca("app.js"));
  assert.match(app, /window\.Klaster\.pengaturanTier\(tier\)/);
  assert.match(app, /peta\.on\("zoomend moveend",\s*susunMarker\)/);
  assert.match(app, /peta\.latLngToLayerPoint\(/);
  assert.match(app, /L\.divIcon\(/);
  assert.match(app, /className:\s*"klaster"/);
  assert.match(app, /peta\.fitBounds\(batas,[^)]*paddingAwal\(\)/);
  assert.match(app, /pasangLabel\(klaster,\s*window\.Klaster\.labelKlaster\(/);
  assert.doesNotMatch(app, /markercluster|MarkerCluster/i, "tanpa plugin");
  assert.doesNotMatch(baca("index.html"), /markercluster/i);
});

test("font: legenda memakai kelas .t-* (label 14, kapital, angka, catatan), gaya popup Leaflet sudah dihapus", () => {
  const tampilan = tanpaKomentar(baca("tampilan.js"));
  assert.match(tampilan, /"legenda__label t-kapital"/, "label Level di chip: kapital 12/16");
  assert.match(tampilan, /"legenda__romawi t-angka"/, "romawi di tile: w800 tabular");
  assert.match(tampilan, /"legenda__jumlah-tile t-angka-tebal"/, "jumlah di tile: w600");
  assert.match(tampilan, /"legenda__nama t-label"/, "nama level di popover: label 14/16");
  assert.match(tampilan, /"legenda__jumlah t-catatan-tetap"/, "jumlah di popover: catatan 12/16 tetap di semua lebar (U6)");
  for (const sel of [".legenda__label", ".legenda__tile", ".legenda__nama", ".legenda__jumlah"]) {
    assert.doesNotMatch(aturan(sel), /font-size|font-weight|line-height/, `${sel}: ukuran dan bobot dari kelas .t-*`);
  }

  assert.doesNotMatch(cssTanpaKomentar, /(?<!\.lokasi-tips )\.leaflet-popup|\.popup-/, "popup Leaflet diganti sheet gunung, kecuali tips lokasi");
  assert.doesNotMatch(cssTanpaKomentar, /\.leaflet-control-attribution/, "atribusi Leaflet sudah dimatikan");
});

test("gerak: satu set (tekan 120ms, popup 200ms, sheet 320ms) lewat token, tanpa durasi mentah", () => {
  // Token gerak ada di tokens.css (satu sumber, tier dan reduced motion mengaturnya di sana).
  const tokenGerak = (nama) => new RegExp(`--${nama}:\\s*([^;]+);`).exec(baca("tokens.css"))[1].trim();
  assert.equal(tokenGerak("gerak-tekan"), "120ms");
  assert.equal(tokenGerak("gerak-popup"), "200ms");
  assert.equal(tokenGerak("gerak-sheet"), "320ms");
  assert.equal(nilaiCss("gerak-tekan"), null, "tidak ada token gerak ganda di style.css");

  // Setiap transition dan animation memakai token, bukan angka sendiri.
  const semua = [...cssTanpaKomentar.matchAll(/(?:^|[;{\s])(?:transition|animation)\s*:\s*([^;]+);/g)].map((m) => m[1].trim());
  assert.ok(semua.length >= 8, "pemindai harus menemukan deklarasi gerak");
  for (const nilai of semua) {
    if (/^none\b/.test(nilai)) continue;
    assert.doesNotMatch(nilai, /\d+(?:\.\d+)?m?s\b/, `durasi mentah: ${nilai}`);
    assert.match(nilai, /var\(--gerak-(?:tekan|popup|sheet-tutup|sheet|isi|panel)\)/, `harus memakai token gerak: ${nilai}`);
  }

  // Legenda mengembang dengan durasi panel (sama dengan kartu PC), sheet memakai durasi sheet.
  assert.match(css, /\.legenda\s*\{\s*transition:[^;]*height var\(--gerak-panel\) var\(--kurva-standar\)/);
  assert.match(aturan(".sheet"), /animation:\s*sheet-naik var\(--gerak-sheet\)/);
  assert.match(aturan(".scrim:not([hidden])"), /var\(--gerak-popup\)/);
  assert.match(aturan(".plakat-ikon"), /var\(--gerak-tekan\)/, "durasi tekan");
  assert.match(aturan(".dapat-ditekan::before,\n.dapat-ditekan::after"), /transition:\s*opacity var\(--gerak-tekan\)/, "tekan: hanya opacity lapis");

  // Animasi yang digerakkan JavaScript Leaflet ikut mati lewat opsi peta.
  const app = tanpaKomentar(baca("app.js"));
  assert.match(app, /prefers-reduced-motion:\s*reduce/);
  // Sejak P0 langkah 6 opsi ini juga mati di tier Hemat (19.3), lewat animasiPeta.
  assert.match(app, /const animasiPeta = !hemat && !kurangiGerak;/, "kurangi gerakan tetap mematikan animasi peta");
  for (const opsi of ["zoomAnimation", "fadeAnimation", "markerZoomAnimation"]) {
    assert.match(app, new RegExp(`${opsi}:\\s*animasiPeta`), `${opsi} harus mati saat kurangi gerakan`);
  }
  assert.match(app, /peta\.panBy\s*=[\s\S]*animate:\s*false/, "geser ke gunung terpilih tanpa animasi");
  assert.match(app, /animate:\s*!kurangiGerak/, "fitBounds tanpa animasi");
});

test("sheet gunung CSS (8.8): ringkas 8 di atas bar, penuh dari bawah legenda, sudut 24, padding 16", () => {
  const wadah = aturan(".sheet-gunung");
  assert.match(wadah, /position:\s*absolute;\s*inset:\s*0/);
  assert.match(wadah, /pointer-events:\s*none/, "peta tetap bisa diketuk di luar sheet");
  assert.match(wadah, /overflow:\s*hidden/, "lapisan penuh yang naik tidak menutupi strip sumber");
  assert.match(wadah, /z-index:\s*var\(--z-sheet\)/);
  assert.match(cssTanpaKomentar, /\.sheet-gunung\[hidden\],\s*\.sheet-gunung__lapis\[hidden\]\s*\{\s*display:\s*none/);

  const lapis = aturan(".sheet-gunung__lapis");
  assert.match(lapis, /bottom:\s*calc\(var\(--jarak-tepi\) \+ var\(--tinggi-menu-fitur\) \+ var\(--jarak-8\)\)/, "8 di atas bar 64");
  assert.match(lapis, /left:\s*var\(--tepi-kiri\);\s*right:\s*var\(--tepi-kanan\)/);
  assert.match(lapis, /max-width:\s*var\(--lebar-panel\)/, "768+: 400 di tengah, sejajar bar (9.9)");
  assert.match(lapis, /padding:\s*var\(--jarak-16\)/);
  assert.match(lapis, /border-radius:\s*var\(--radius-wadah\)/);
  assert.match(lapis, /background:\s*var\(--warna-permukaan-dasar\)/);
  assert.match(lapis, /pointer-events:\s*auto/);
  assert.match(aturan(".sheet-gunung__lapis--penuh"), /top:\s*calc\(var\(--tepi-atas\) \+ var\(--jarak-56\) \+ var\(--jarak-56\)\)/, "y 128: 8 di bawah chip legenda");

  // Kepala 48, papan status 64 (8.14), tombol 48, baris data 48 (8.12).
  assert.match(aturan(".sheet-gunung__kepala"), /min-height:\s*var\(--jarak-48\)/);
  const papan = aturan(".papan-status");
  assert.match(papan, /min-height:\s*var\(--jarak-64\)/);
  assert.match(papan, /padding:\s*var\(--jarak-8\)/);
  assert.match(papan, /gap:\s*var\(--jarak-16\)/);
  assert.match(papan, /background:\s*var\(--warna-permukaan-latar\)/, "latar zaitun-100, bukan warna level");
  assert.match(papan, /border-radius:\s*0;/, "16 - 16 = 0");
  assert.match(aturan(".papan-status__tile"), /width:\s*var\(--jarak-48\);\s*height:\s*var\(--jarak-48\)/);
  assert.match(aturan(".papan-status__tile"), /border-radius:\s*0;/, "8 - padding 8");
  assert.match(aturan(".sheet-gunung__ikon"), /width:\s*var\(--jarak-48\);\s*height:\s*var\(--jarak-48\)/);
  assert.match(aturan(".sheet-gunung__ikon--garis"), /border:\s*1px solid var\(--warna-garis-kuat\)/);
  assert.match(aturan(".tombol-sekunder"), /height:\s*var\(--jarak-48\)/);
  assert.match(aturan(".tombol-sekunder"), /border:\s*1px solid var\(--warna-garis-kuat\)/);
  const baris = aturan(".baris-data__baris");
  assert.match(baris, /min-height:\s*var\(--jarak-48\)/);
  assert.match(baris, /border-bottom:\s*1px solid var\(--warna-garis-halus\)/);
  assert.match(aturan(".baris-data__baris:last-child"), /border-bottom:\s*0/);
  assert.match(aturan(".sheet-gunung__gulir"), /overflow-y:\s*auto/);
  assert.match(aturan(".sheet-gunung__gulir"), /min-height:\s*0/);
  for (const sel of [".sheet-gunung__judul", ".papan-status__level", ".baris-data__nilai"]) {
    assert.doesNotMatch(aturan(sel), /font-size|font-weight|line-height/, `${sel}: ukuran dari kelas .t-*`);
  }
});

test("sheet gunung CSS: gerak per tier hanya transform dan opacity, tinggi tidak dianimasikan", () => {
  assert.match(aturan(".sheet-gunung__lapis--masuk"), /animation:\s*sheet-gunung-naik var\(--gerak-sheet\)/, "Normal 320ms");
  assert.equal(aturan('[data-tier="hemat"] .sheet-gunung__lapis--masuk'), null, "Hemat 200ms dari token --gerak-sheet, bukan override");
  assert.match(aturan(".sheet-gunung__lapis--penuh.sheet-gunung__lapis--masuk"), /sheet-gunung-penuh-naik var\(--gerak-sheet\)/);
  assert.match(aturan(".sheet-gunung__isi--ganti"), /animation:\s*muncul var\(--gerak-isi\)/, "ganti gunung: fade 120ms");
  assert.match(aturan(".sheet-gunung__lapis--pudar"), /opacity:\s*0/, "ringkas memudar saat penuh naik");
  assert.match(cssTanpaKomentar, /@keyframes sheet-gunung-naik\s*\{\s*from\s*\{\s*opacity:\s*0;\s*transform:\s*translateY\(24px\)/);
  assert.match(cssTanpaKomentar, /@keyframes sheet-gunung-penuh-naik\s*\{\s*from\s*\{\s*transform:\s*translateY\(100%\)/);
  const bagian = cssTanpaKomentar.slice(cssTanpaKomentar.indexOf(".sheet-gunung {"), cssTanpaKomentar.indexOf(".baris-data {"));
  for (const m of bagian.matchAll(/transition:\s*([^;]+);/g)) {
    for (const p of m[1].split(",")) assert.match(p.trim(), /^(?:opacity|transform)\b/, `hanya transform dan opacity: ${p}`);
  }
  for (const m of bagian.matchAll(/@keyframes[^{]+\{([\s\S]*?\}\s*)\}/g)) {
    assert.doesNotMatch(m[1], /height|top|box-shadow/, "tinggi dan bayangan tidak dianimasikan");
  }
  assert.match(aturan('[data-tier="penuh"] .sheet-gunung__lapis'), /box-shadow:\s*var\(--bayang-2\)/);
});

test("label nama marker terpilih (8.10): 32 tinggi, sudut 8, zaitun-50 di zaitun-900, tidak bisa diketuk", () => {
  const label = aturan(".label-nama");
  assert.match(label, /height:\s*var\(--jarak-32\)/);
  assert.match(label, /padding:\s*var\(--jarak-8\)/);
  assert.match(label, /border-radius:\s*var\(--radius-8\)/);
  assert.match(label, /background:\s*var\(--warna-permukaan-terbalik\)/);
  assert.match(label, /color:\s*var\(--warna-teks-terbalik\)/);
  assert.match(label, /pointer-events:\s*none/);
  assert.match(label, /bottom:\s*100%/, "di atas kotak sentuh, ujung segitiga di puncak terpilih (y 8)");
  const ujung = aturan(".label-nama::after");
  assert.match(ujung, /width:\s*var\(--jarak-8\);\s*height:\s*var\(--jarak-8\)/);
  assert.match(aturan(".marker-gunung__isi"), /display:\s*contents/);
});

test("index.html: sheet gunung dialog non-modal setelah zoom dan sebelum bar fitur, toast status", () => {
  const html = baca("index.html");
  assert.match(html, /<div id="sheet-gunung" class="sheet-gunung" role="dialog" aria-modal="false" aria-labelledby="sheet-judul" hidden><\/div>/);
  // Urutan DOM = urutan Tab (11.3): marker (di #peta), sheet, bar fitur.
  assert.ok(html.indexOf('id="peta"') < html.indexOf('id="sheet-gunung"'));
  assert.ok(html.indexOf('class="kontrol-zoom"') < html.indexOf('id="sheet-gunung"'));
  assert.ok(html.indexOf('id="sheet-gunung"') < html.indexOf('<nav class="bar-fitur"'));
  assert.match(html, /<p id="toast" class="toast t-kecil" role="status" aria-live="polite" hidden><\/p>/);
  const main = /<main\b[\s\S]*?<\/main>/.exec(html)[0];
  assert.ok(main.includes('id="sheet-gunung"') && main.includes('id="toast"'), "di dalam <main>, strip tetap di luar");
});

test("strip sumber: footer contentinfo, tiga baris 8.7, sumber dan waktu, penafian, link OSM", () => {
  const html = baca("index.html");
  const footer = /<footer class="strip" role="contentinfo" aria-label="Sumber dan waktu data">([\s\S]*?)<\/footer>/.exec(html);
  assert.ok(footer, "strip memakai <footer role=contentinfo> dengan aria-label");
  const isi = footer[1];
  const baris = [...isi.matchAll(/<p class="strip-baris ([^"]+)">([\s\S]*?)<\/p>/g)];
  assert.equal(baris.length, 3, "tiga baris");
  assert.match(baris[0][1], /\bt-catatan-tebal\b/);
  assert.match(baris[0][1], /\bstrip-sumber\b/);
  assert.match(baris[0][2], /MAGMA Indonesia, PVMBG<span class="strip-titik" aria-hidden="true"> · <\/span><span id="info-waktu"[^>]*>memuat waktu data<\/span>/);
  assert.match(baris[1][1], /\bt-catatan\b/);
  assert.equal(baris[1][2], "Bukan kanal peringatan resmi PVMBG");
  assert.match(baris[2][1], /\bt-catatan\b/);
  assert.match(
    baris[2][2],
    /^<a class="strip-osm" href="https:\/\/www\.openstreetmap\.org\/copyright" rel="noopener">© OpenStreetMap contributors \(ODbL\)<\/a>$/
  );

  // Kata pengantar hanya untuk pembaca layar, tidak terlihat.
  assert.match(baris[0][2], /<span class="info-label">Sumber: <\/span>/);
  assert.doesNotMatch(isi.replace(/<span class="info-label">[^<]*<\/span>/g, ""), /Sumber:|Diambil dari MAGMA:/);
  assert.match(aturan(".info-label"), /clip-path:\s*inset\(50%\)/);
  assert.doesNotMatch(cssTanpaKomentar, /\.info-label\s*\{[^}]*position:\s*static/, "kata pengantar tidak pernah tampil");

  // Pesan galat dan catatan dilewati di luar strip (tepat di atasnya), supaya tinggi strip tetap.
  assert.ok(html.indexOf('id="info-pesan"') < html.indexOf("<footer"));
  assert.ok(html.indexOf('id="info-dilewati"') < html.indexOf("<footer"));
  assert.doesNotMatch(isi, /info-pesan|info-dilewati/);
  assert.match(aturan(".info-pesan:empty"), /display:\s*none/);
  assert.match(aturan(".info-dilewati:empty"), /display:\s*none/);
});

test("strip sumber: padding, garis, warna, tanpa bayangan, tanpa animasi, tidak disembunyikan", () => {
  const strip = aturan(".strip");
  assert.match(strip, /padding:\s*8px var\(--isi-kanan\) calc\(8px \+ var\(--aman-bawah\)\) var\(--isi-kiri\)/);
  assert.match(strip, /calc\(8px \+ var\(--aman-bawah\)\)/, "8 + safe area bawah, dijumlahkan");
  assert.match(strip, /var\(--warna-garis-halus\)\)\s*top\s*\/\s*100% 1px/, "garis atas 1px token garis halus");
  assert.match(strip, /var\(--warna-permukaan-dasar\)/);
  assert.doesNotMatch(strip, /box-shadow|animation|transition|display:\s*none|visibility/);
  assert.match(aturan(".strip-sumber"), /color:\s*var\(--warna-teks-utama\)/, "baris 1 zaitun-900");
  assert.match(aturan(".strip-redup"), /color:\s*var\(--warna-teks-redup\)/, "baris 2 dan 3 zaitun-600");
  assert.match(aturan(".strip-osm"), /text-decoration:\s*underline/);
  assert.match(aturan(".strip-osm"), /display:\s*inline-block/, "kotak link setinggi baris, jadi ::before tepat 48");
  assert.match(aturan(".strip-osm::before"), /top:\s*-32px/, "area sentuh 16 + 32 = 48, meluber ke atas");

  const bersih = cssTanpaKomentar.replace(/\r/g, "");
  const blok320 = /@media\s*\(max-width:\s*359\.98px\)\s*\{([\s\S]*?)\n\}/.exec(bersih);
  assert.ok(blok320, "harus ada @media (max-width: 359.98px)");
  assert.match(blok320[1], /\.strip-titik\s*\{\s*display:\s*none/, "320: baris 1 dipecah dua");
  assert.match(blok320[1], /\.strip-waktu\s*\{\s*display:\s*block/);
  const blok768 = [...bersih.matchAll(/@media\s*\(min-width:\s*768px\)\s*\{([\s\S]*?)\n\}/g)].map((m) => m[1]).join("\n");
  assert.match(blok768, /\.strip\s*\{[^}]*flex-direction:\s*row/, "768: satu baris");
  assert.match(blok768, /\.strip-baris:not\(:last-child\)::after\s*\{[^}]*·/, "768: dipisah titik tengah");
});

test("strip sumber: app.js menulis waktu dalam <time datetime> ISO dan keadaan memuat atau tidak tersedia", () => {
  const app = tanpaKomentar(baca("app.js"));
  assert.match(app, /Tampilan\.el\(document,\s*"span",\s*"info-label",\s*"Diambil dari MAGMA: "\)/);
  assert.match(app, /Tampilan\.el\(document,\s*"time"/);
  assert.match(app, /setAttribute\("datetime",\s*new Date\(payload\.diambil_pada\)\.toISOString\(\)\)/);
  assert.match(app, /elWaktu\.textContent = "memuat waktu data"/);
  assert.match(app, /elWaktu\.textContent = "tidak tersedia"/);
  assert.doesNotMatch(app, /attribution:/, "tidak ada atribusi Leaflet di pojok peta");
});

test("sheet: tinggi dibatasi supaya plakat tidak tertutup, isi bergulir di dalam, tombol tutup 48px", () => {
  const sheet = aturan(".sheet");
  assert.match(sheet, /max-height:\s*calc\(100% - 96px\)/, "HP: sisakan 96px di atas");
  assert.match(sheet, /overflow:\s*hidden/);
  assert.match(aturan(".sheet-daftar"), /overflow-y:\s*auto/);
  assert.match(aturan(".sheet-daftar"), /min-height:\s*0/, "tanpa min-height 0 daftar tidak bisa menyusut dan bergulir");
  assert.match(aturan(".sheet-tutup"), /width:\s*var\(--sentuh\)/);
  assert.match(aturan(".sheet-tutup"), /height:\s*var\(--sentuh\)/);

  // PC: sheet melayang 16px dari bawah, header berakhir di y=120, jadi sisakan 144.
  const blokLebar = /@media\s*\(min-width:\s*768px\)\s*\{([\s\S]*)$/.exec(cssTanpaKomentar.replace(/\r/g, ""));
  assert.ok(blokLebar, "harus ada blok 768px");
  assert.match(blokLebar[1], /\.sheet\s*\{[^}]*max-height:\s*calc\(100% - 144px\)/);
});

test("margin tepi layar: zoom dan legenda di --jarak-tepi (16 HP, 24 di 768+), legenda tepat di bawah plakat", () => {
  const css2 = cssTanpaKomentar.replace(/\r/g, "");
  // Zoom kanan atas di jarak tepi, sama dengan plakat di kiri atas.
  assert.match(aturan(".kontrol-zoom"), /top:\s*var\(--tepi-atas\);\s*right:\s*var\(--tepi-kanan\)/);
  // Chip dan popover legenda: tepi + plakat 48 + jarak 8 (72 di HP, 80 di 768+), x sama dengan plakat.
  for (const sel of [".legenda"]) {
    assert.match(aturan(sel), /top:\s*calc\(var\(--tepi-atas\) \+ var\(--jarak-56\)\);\s*left:\s*var\(--tepi-kiri\)/, sel);
  }
  assert.doesNotMatch(css2, /\.lapisan-atas|\.leaflet-top\.leaflet-right/, "posisi lama (margin 8 di HP) sudah dihapus");
  assert.doesNotMatch(css2, /\.chip\b|\.menu-kartu|\.chip-segera|\.menu-tirai/, "CSS chip Menu, kartu fitur, dan tirai lama sudah dihapus");
});

test("menu terbuka: legenda disembunyikan di layar sempit dan landscape HP, dan app.js mengatur kelasnya", () => {
  const css2 = cssTanpaKomentar.replace(/\r/g, "");
  const blok = /@media\s*\(max-width:\s*1023\.98px\)\s*\{\s*\.menu-terbuka\s+#legenda\s*\{\s*opacity:\s*0;\s*visibility:\s*hidden;\s*\}/;
  assert.match(css2, blok, "di bawah 1024 legenda memudar di tempat, tidak dipindah (R9)");
  assert.equal((css2.match(/\.menu-terbuka/g) || []).length, 4, "legenda: satu blok; bar cari: tiga selektor (R9)");
  assert.match(css2, /body\.menu-terbuka \.area-peta #cari-hp-buka,\s*body\.menu-terbuka \.area-peta #panel-gunung \{\s*opacity:\s*0;\s*visibility:\s*hidden;\s*pointer-events:\s*none;/, "bar cari memudar selama menu terbuka (R9)");

  const app = tanpaKomentar(baca("app.js"));
  assert.match(app, /saatUbah:\s*\(terbuka\)\s*=>\s*\{\s*document\.body\.classList\.toggle\("menu-terbuka",\s*terbuka\);/);
  assert.match(app, /if \(terbuka && legenda\) legenda\.tutup\(false\);/, "menu terbuka menutup legenda");
});

test("gerak: reduced-motion mematikan transisi dan animasi sheet, area ketuk 48px", () => {
  const blok = /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?\n\})/.exec(cssTanpaKomentar);
  assert.ok(blok, "harus ada blok prefers-reduced-motion");
  assert.match(blok[1], /animation:\s*none\s*!important/, "semua animasi mati");
  assert.match(blok[1], /transition:\s*none\s*!important/, "semua transisi mati");
  assert.match(blok[1], /\*,[\s\S]*\*::before,[\s\S]*\*::after/, "berlaku untuk semua elemen");
  assert.equal(nilaiCss("sentuh"), "48px");
  assert.match(aturan(".plakat-menu"), /height:\s*var\(--jarak-48\)/);
  assert.match(aturan(".menu-utilitas-item"), /min-height:\s*var\(--jarak-48\)/);
  assert.match(blok[1], /\.plakat-menu:active \.plakat-ikon\s*\{\s*transform:\s*none/, "tanpa scale saat kurangi gerakan");
});

// ---- PWA: manifest dan ikon ----

const bacaManifest = () => JSON.parse(baca("manifest.webmanifest"));

// Ukuran PNG dibaca dari kepala IHDR (lebar dan tinggi di byte 16 sampai 23).
function ukuranPng(rel) {
  const b = fs.readFileSync(path.join(PUBLIC, rel));
  assert.equal(b.subarray(1, 4).toString("ascii"), "PNG", `${rel} bukan PNG`);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

test("manifest: JSON valid dengan field wajib", () => {
  const m = bacaManifest();
  assert.equal(m.name, "LOKA");
  assert.equal(m.short_name, "LOKA");
  assert.equal(m.lang, "id");
  assert.equal(m.start_url, "/");
  assert.equal(m.scope, "/");
  assert.equal(m.display, "standalone");
  assert.ok(m.description && m.description.length > 10);
  assert.match(m.description, /Bukan kanal peringatan resmi PVMBG/, "deskripsi harus menyebut bukan kanal resmi");
  const tokens = baca("tokens.css");
  assert.match(m.background_color, /^#[0-9A-F]{6}$/i);
  assert.match(m.theme_color, /^#[0-9A-F]{6}$/i);
  assert.ok(tokens.toUpperCase().includes(m.background_color.toUpperCase()), "background_color harus dari tokens.css");
  assert.ok(tokens.toUpperCase().includes(m.theme_color.toUpperCase()), "theme_color harus dari tokens.css");
});

test("manifest: ikon 192, 512 (any) dan 512 maskable ada dengan ukuran benar", () => {
  const m = bacaManifest();
  const cari = (ukuran, tujuan) => m.icons.find((i) => i.sizes === ukuran && i.purpose === tujuan);
  for (const [ukuran, tujuan] of [["192x192", "any"], ["512x512", "any"], ["512x512", "maskable"]]) {
    const ikon = cari(ukuran, tujuan);
    assert.ok(ikon, `ikon ${ukuran} ${tujuan} belum ada`);
    assert.equal(ikon.type, "image/png");
    const [w, h] = ukuranPng(ikon.src.replace(/^\//, ""));
    assert.equal(`${w}x${h}`, ukuran, `${ikon.src} ukurannya tidak sesuai`);
  }
  assert.deepEqual(ukuranPng("ikon/apple-touch-180.png"), [180, 180]);
  assert.ok(baca("ikon/loka.svg").includes("<svg"));
});

test("index.html: head memuat manifest, theme-color, apple-touch-icon, dan favicon SVG", () => {
  const head = baca("index.html").split("</head>")[0];
  const m = bacaManifest();
  assert.match(head, /<link rel="manifest" href="\/manifest\.webmanifest">/);
  assert.match(head, new RegExp(`<meta name="theme-color" content="${m.theme_color}">`, "i"));
  assert.match(head, /<link rel="apple-touch-icon" href="\/ikon\/apple-touch-180\.png">/);
  assert.match(head, /<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml">/);
});

test("manifest dan ikon tidak memuat em-dash dan tidak memakai logo instansi", () => {
  const dash = String.fromCharCode(0x2014);
  assert.ok(!baca("manifest.webmanifest").includes(dash));
  assert.ok(!baca("ikon/loka.svg").includes(dash));
  assert.doesNotMatch(baca("ikon/loka.svg") + baca("manifest.webmanifest"), /pvmbg\.png|esdm|badan geologi/i);
});
