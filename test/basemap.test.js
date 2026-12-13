// Basemap dan opsi Leaflet per tier (DESIGN v1.1: 7.1, 7.2, 15.4, 19.3, 19.4).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const Gunung = require("../public/gunung.js");
const { DAFTAR_CONTOH, DAFTAR_DEMO } = require("./pembantu/data-contoh.js");

const AKAR = path.join(__dirname, "..");
const PUBLIC = path.join(AKAR, "public");
const baca = (nama) => fs.readFileSync(path.join(PUBLIC, nama), "utf8");

function tanpaKomentar(kode) {
  return kode.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((b) => !b.trim().startsWith("//")).join("\n");
}

// Pecah CSS jadi daftar { selector, isi } (cukup untuk aturan datar dan di dalam @media).
function aturanCss(kode) {
  const hasil = [];
  for (const m of tanpaKomentar(kode).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    hasil.push({ selector: m[1].trim(), isi: m[2] });
  }
  return hasil;
}

const BATAS = [[-25, 80], [20, 155]]; // maxBounds sejak U6: Indonesia + margin 10 derajat
const FILTER_71 = "grayscale(0.85) sepia(0.35) hue-rotate(15deg) contrast(0.92) brightness(1.02)";

test("basemap: filter 7.1 hanya di .leaflet-tile-pane, tidak di #peta, img, atau tempat lain", () => {
  const semua = ["style.css", "tokens.css", "tipografi.css"].flatMap((n) => aturanCss(baca(n)));
  const pakaiFilter = semua.filter((a) => /(^|;|\s)filter\s*:/.test(a.isi));
  const filterAktif = pakaiFilter.filter((a) => !/filter\s*:\s*none/.test(a.isi));

  assert.deepEqual(
    filterAktif.map((a) => a.selector),
    [".leaflet-tile-pane", ".leaflet-container.krb-aktif .leaflet-tile-pane"],
    "filter aktif hanya boleh di tile pane (biasa dan saat KRB menyala)"
  );
  assert.ok(filterAktif[0].isi.includes(FILTER_71), "nilai filter harus persis 7.1");
  assert.ok(filterAktif[1].isi.includes(FILTER_71), "KRB menyala: resep 7.1 tetap, lalu ditambah saturate dan brightness");
  assert.match(filterAktif[1].isi, /saturate\(var\(--basemap-krb-saturasi\)\)\s*brightness\(var\(--basemap-krb-cerah\)\)/);
  for (const a of pakaiFilter) {
    assert.match(a.selector, /\.leaflet-tile-pane$/, `${a.selector} memakai filter`);
  }
});

test("basemap: Hemat tanpa filter, tile pane opacity 0.85 (19.4)", () => {
  const hemat = aturanCss(baca("style.css")).find((a) => a.selector === '[data-tier="hemat"] .leaflet-tile-pane');
  assert.ok(hemat, "aturan Hemat untuk tile pane tidak ada");
  assert.match(hemat.isi, /filter\s*:\s*none/);
  assert.match(hemat.isi, /opacity\s*:\s*0?\.85\b/);
});

test("basemap: latar peta zaitun-100 lewat .leaflet-container, #peta tidak menimpanya", () => {
  const aturan = aturanCss(baca("style.css"));
  const wadah = aturan.find((a) => a.selector === ".leaflet-container");
  assert.ok(wadah, ".leaflet-container tidak punya aturan");
  assert.match(wadah.isi, /background\s*:\s*var\(--warna-permukaan-latar\)/);
  const peta = aturan.find((a) => a.selector === "#peta");
  assert.doesNotMatch(peta.isi, /background/, "#peta (id) akan mengalahkan latar .leaflet-container");
  assert.match(baca("tokens.css"), /--warna-permukaan-latar:\s*var\(--warna-zaitun-100\)/);
});

test("app.js: opsi peta per tier (19.3) dan batas zoom 4 sampai 16 (7.2)", () => {
  const app = tanpaKomentar(baca("app.js"));

  assert.match(app, /const tier = document\.documentElement\.dataset\.tier \|\| "normal";/);
  assert.match(app, /const hemat = tier === "hemat";/);
  assert.match(app, /const penuh = tier === "penuh";/);
  assert.match(app, /const animasiPeta = !hemat && !kurangiGerak;/, "reduced-motion tetap mematikan animasi");
  for (const opsi of ["zoomAnimation", "fadeAnimation", "markerZoomAnimation"]) {
    assert.match(app, new RegExp(opsi + ":\\s*animasiPeta,"), opsi);
  }
  assert.match(app, /const ZOOM_MIN = 3;/);
  assert.match(app, /const ZOOM_MAKS = 19;/, "batas tile OSM");
  assert.match(app, /const ZOOM_MIN_AWAL = 4;/);
  assert.match(app, /minZoom:\s*ZOOM_MIN_AWAL,/, "fitBounds awal tetap memakai batas bawah 4");
  assert.match(app, /maxZoom:\s*ZOOM_MAKS,/);
  assert.match(app, /\}\)\.fitBounds\(BATAS_INDONESIA\);\s*peta\.setMinZoom\(ZOOM_MIN\);/, "dilonggarkan ke 3 setelah fitBounds awal");
  assert.match(app, /peta\.setMinZoom\(ZOOM_MIN_AWAL\);\s*peta\.fitBounds\([\s\S]*?peta\.setMinZoom\(ZOOM_MIN\);/, "penyesuaian ke gunung tidak memperbesar cakupan awal");
  assert.match(app, /const BATAS_GESER = \[\[-25, 80\], \[20, 155\]\];/);
  assert.match(app, /maxBounds:\s*BATAS_GESER,/);
  assert.match(app, /maxBoundsViscosity:\s*0\.5,/, "tepi empuk, tidak mengunci keras");
  assert.doesNotMatch(app, /zoomSnap|zoomDelta/, "zoomSnap dan zoomDelta tetap bawaan Leaflet (1)");
});

test("batas geser: margin 8 sampai 10 derajat dari batas lama di tiap sisi, tetap berpusat di Indonesia", () => {
  const app = baca("app.js");
  const m = app.match(/const BATAS_INDONESIA = \[\[(-?[\d.]+), (-?[\d.]+)\], \[(-?[\d.]+), (-?[\d.]+)\]\];/).slice(1).map(Number);
  const g = app.match(/const BATAS_GESER = \[\[(-?[\d.]+), (-?[\d.]+)\], \[(-?[\d.]+), (-?[\d.]+)\]\];/).slice(1).map(Number);
  const lama = [-15, 90, 10, 145]; // maxBounds sebelum U6
  const margin = [lama[0] - g[0], lama[1] - g[1], g[2] - lama[2], g[3] - lama[3]];
  for (const x of margin) assert.ok(x >= 8 && x <= 10, `margin ${x} derajat di luar 8 sampai 10`);
  assert.ok(g[0] <= m[0] && g[1] <= m[1] && g[2] >= m[2] && g[3] >= m[3], "BATAS_INDONESIA di dalam batas geser");
  // Pusat batas geser dekat pusat Indonesia (selisih tidak lebih dari 5 derajat).
  const pusat = (a) => [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2];
  const [pg, pi] = [pusat(g), pusat(m)];
  assert.ok(Math.abs(pg[0] - pi[0]) <= 5 && Math.abs(pg[1] - pi[1]) <= 5, "berpusat di Indonesia");
  assert.deepEqual(g, [BATAS[0][0], BATAS[0][1], BATAS[1][0], BATAS[1][1]], "sama dengan BATAS di tes ini");
});

test("app.js: opsi tile OSM per tier (19.3), tanpa crossOrigin dan tanpa penyedia lain", () => {
  const app = tanpaKomentar(baca("app.js"));
  const blok = app.match(/L\.tileLayer\(([\s\S]*?)\)\.addTo\(peta\)/);
  assert.ok(blok, "L.tileLayer tidak ditemukan");
  const t = blok[1];

  assert.match(t, /^"https:\/\/tile\.openstreetmap\.org\/\{z\}\/\{x\}\/\{y\}\.png"/);
  assert.match(t, /tileSize:\s*256,/);
  assert.match(t, /detectRetina:\s*false,/);
  assert.match(t, /maxZoom:\s*ZOOM_MAKS,/);
  assert.match(t, /updateWhenIdle:\s*!penuh,/);
  assert.match(t, /updateWhenZooming:\s*false,/);
  assert.match(t, /keepBuffer:\s*hemat \? 1 : 2,/);
  assert.match(t, /errorTileUrl:\s*"data:image\/svg\+xml,[^"]*width=%22256%22 height=%22256%22[^"]*fill=%22%23E9EDC9%22/);

  assert.doesNotMatch(baca("app.js"), /crossOrigin/, "crossOrigin baru boleh dipasang di langkah service worker");
  assert.equal((app.match(/L\.tileLayer\(/g) || []).length, 1, "hanya satu lapisan tile");
  assert.doesNotMatch(app, /apikey|api_key|access_token/i);
});

test("tampilan awal: BATAS_INDONESIA di dalam maxBounds", () => {
  const m = baca("app.js").match(/const BATAS_INDONESIA = \[\[(-?[\d.]+), (-?[\d.]+)\], \[(-?[\d.]+), (-?[\d.]+)\]\];/);
  assert.ok(m, "BATAS_INDONESIA tidak ditemukan");
  const [s, w, n, e] = m.slice(1).map(Number);
  assert.ok(s >= BATAS[0][0] && w >= BATAS[0][1] && n <= BATAS[1][0] && e <= BATAS[1][1]);
});

function diLuarBatas(daftarMentah) {
  const { gunung } = Gunung.prosesDaftar(daftarMentah);
  return {
    jumlah: gunung.length,
    luar: gunung
      .filter((g) => g.lat < BATAS[0][0] || g.lat > BATAS[1][0] || g.lon < BATAS[0][1] || g.lon > BATAS[1][1])
      .map((g) => `${g.nama} (${g.lat}, ${g.lon})`),
  };
}

test("gunung: semua gunung valid di data contoh berada di dalam maxBounds", () => {
  const { jumlah, luar } = diLuarBatas([...DAFTAR_CONTOH, ...DAFTAR_DEMO]);
  assert.ok(jumlah > 0);
  assert.deepEqual(luar, [], "gunung di luar maxBounds");
});

// Cache lokal hanya ada di PC yang sudah menjalankan server. Tes ini dilewati kalau tidak ada,
// dan hanya melaporkan gunung yang di luar batas (isi cache tidak dicetak).
const CACHE = path.join(AKAR, "data", "cache-gunung.json");
test("gunung: semua gunung di cache lokal berada di dalam maxBounds", { skip: !fs.existsSync(CACHE) && "cache lokal tidak ada" }, () => {
  const c = JSON.parse(fs.readFileSync(CACHE, "utf8"));
  const daftar = Array.isArray(c.data) ? c.data : Object.values(c.data || {}).find(Array.isArray);
  assert.ok(Array.isArray(daftar), "bentuk cache tidak dikenal");
  const { jumlah, luar } = diLuarBatas(daftar);
  assert.ok(jumlah > 0, "cache tidak berisi gunung valid");
  assert.deepEqual(luar, [], "gunung di luar maxBounds");
});
