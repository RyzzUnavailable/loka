// Tes skrip tier (public/tier.js, DESIGN v1.1 bagian 19.2).
// Skrip dijalankan apa adanya di node:vm dengan navigator, matchMedia,
// localStorage, dan document palsu, lalu atribut di <html> diperiksa.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const KODE = fs.readFileSync(path.join(__dirname, "../public/tier.js"), "utf8");

// mem/cpu/jaringan/saveData: isi navigator. media: daftar media query yang cocok.
// lebar + pointerHalus: untuk query PC di aturan 4. simpanan: isi localStorage.
function jalankanTier({
  mem,
  cpu,
  jaringan,
  saveData,
  media = [],
  lebar = 360,
  pointerHalus = false,
  simpanan = null,
  localStorageRusak = false,
} = {}) {
  const atribut = {};
  const navigator = { deviceMemory: mem, hardwareConcurrency: cpu };
  if (jaringan !== undefined || saveData !== undefined) {
    navigator.connection = { effectiveType: jaringan, saveData };
  }
  function matchMedia(q) {
    if (q.includes("min-width: 1024px")) {
      return { matches: lebar >= 1024 && pointerHalus };
    }
    return { matches: media.includes(q) };
  }
  const localStorage = {
    getItem() {
      if (localStorageRusak) throw new Error("akses ditolak");
      return simpanan;
    },
  };
  const window = { matchMedia };
  const preload = [];
  const document = {
    documentElement: { setAttribute: (k, v) => { atribut[k] = v; } },
    createElement: (tag) => ({ tag }),
    head: { appendChild: (el) => { preload.push(el); } },
  };
  vm.runInNewContext(KODE, { window, matchMedia, navigator, localStorage, document });
  // preload: elemen yang disisipkan skrip ke <head>, dicatat untuk tes preload font.
  Object.defineProperty(atribut, "preload", { value: preload, enumerable: false });
  return atribut;
}

test("tier: Safari iPhone (tanpa deviceMemory, cpu kecil) masuk normal, bukan hemat", () => {
  assert.equal(jalankanTier({ cpu: 4 })["data-tier"], "normal");
  assert.equal(jalankanTier({ cpu: 2 })["data-tier"], "normal");
});

test("tier: Firefox di PC lebar (tanpa deviceMemory) tetap normal", () => {
  const hasil = jalankanTier({ cpu: 16, lebar: 1280, pointerHalus: true });
  assert.equal(hasil["data-tier"], "normal");
});

test("tier: perangkat atau jaringan lemah masuk hemat", () => {
  assert.equal(jalankanTier({ mem: 2, cpu: 8 })["data-tier"], "hemat");
  assert.equal(jalankanTier({ mem: 8, cpu: 4 })["data-tier"], "hemat");
  assert.equal(jalankanTier({ mem: 8, cpu: 8, jaringan: "3g" })["data-tier"], "hemat");
  assert.equal(jalankanTier({ mem: 8, cpu: 8, jaringan: "slow-2g" })["data-tier"], "hemat");
});

test("tier: permintaan hemat dari sistem menang atas perangkat kuat", () => {
  const kuat = { mem: 8, cpu: 16, lebar: 1280, pointerHalus: true };
  assert.equal(jalankanTier({ ...kuat, saveData: true })["data-tier"], "hemat");
  assert.equal(
    jalankanTier({ ...kuat, media: ["(prefers-reduced-motion: reduce)"] })["data-tier"],
    "hemat",
  );
  assert.equal(
    jalankanTier({ ...kuat, media: ["(prefers-reduced-data: reduce)"] })["data-tier"],
    "hemat",
  );
});

test("tier: penuh hanya untuk PC lebar, pointer halus, dan deviceMemory diketahui", () => {
  assert.equal(
    jalankanTier({ mem: 8, cpu: 16, jaringan: "4g", lebar: 1280, pointerHalus: true })["data-tier"],
    "penuh",
  );
  assert.equal(jalankanTier({ mem: 8, cpu: 8, lebar: 1280 })["data-tier"], "normal");
  assert.equal(jalankanTier({ mem: 8, cpu: 8, lebar: 800, pointerHalus: true })["data-tier"], "normal");
});

test("tier: localStorage kosong berarti otomatis", () => {
  const hasil = jalankanTier({ mem: 8, cpu: 8 });
  assert.equal(hasil["data-tampilan"], "otomatis");
  assert.equal(hasil["data-tier"], "normal");
});

test("tier: pilihan manual di localStorage menang atas semua aturan", () => {
  const hasil = jalankanTier({ mem: 1, cpu: 2, jaringan: "2g", simpanan: "penuh" });
  assert.equal(hasil["data-tier"], "penuh");
  assert.equal(hasil["data-tampilan"], "penuh");
});

test("tier: preload font 400 hanya di Normal dan Penuh, tidak di Hemat", () => {
  const harap = {
    tag: "link",
    rel: "preload",
    as: "font",
    type: "font/woff2",
    crossOrigin: "",
    href: "/fonts/pjs-400-latin.woff2",
  };
  const normal = jalankanTier({ mem: 8, cpu: 8 });
  assert.equal(normal["data-tier"], "normal");
  assert.deepEqual(normal.preload, [harap]);

  const penuh = jalankanTier({ mem: 8, cpu: 16, lebar: 1280, pointerHalus: true });
  assert.equal(penuh["data-tier"], "penuh");
  assert.deepEqual(penuh.preload, [harap]);

  const hemat = jalankanTier({ mem: 2, cpu: 8 });
  assert.equal(hemat["data-tier"], "hemat");
  assert.deepEqual(hemat.preload, []);
});

test("tier: berkas yang di-preload memang ada dan sama dengan @font-face 400", () => {
  const css = fs.readFileSync(path.join(__dirname, "../public/style.css"), "utf8");
  assert.ok(fs.existsSync(path.join(__dirname, "../public/fonts/pjs-400-latin.woff2")));
  // style.css ada di akar public/, jadi url relatif fonts/... sama dengan /fonts/... di preload.
  assert.match(css, /url\("\/fonts\/pjs-400-latin\.woff2"\)/);
});

test("tier: localStorage yang melempar error tidak merusak halaman", () => {
  const hasil = jalankanTier({ mem: 8, cpu: 8, localStorageRusak: true });
  assert.equal(hasil["data-tampilan"], "otomatis");
  assert.equal(hasil["data-tier"], "normal");
});
