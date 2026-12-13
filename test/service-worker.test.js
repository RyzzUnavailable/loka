// Service worker (DESIGN v1.1, 19.7): logika keputusan dites dengan Cache palsu,
// Request dan Response asli milik Node. Tanpa jaringan, tanpa browser.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");

const SW = require("../public/sw.js");
const { buatApp } = require("../src/app");

const PUBLIC = path.join(__dirname, "..", "public");
const ASAL = "https://loka.test";
const HARI = 24 * 60 * 60 * 1000;
const NOL = 1_800_000_000_000;

// Cache palsu: Map dari alamat ke Response. Menjaga urutan masuk seperti Cache asli.
function buatCachePalsu() {
  const isi = new Map();
  const alamat = (k) => (typeof k === "string" ? k : k.url);
  return {
    isi,
    async match(k) {
      const r = isi.get(alamat(k));
      return r ? r.clone() : undefined;
    },
    async put(k, r) { isi.set(alamat(k), r); },
    async delete(k) { return isi.delete(alamat(k)); },
    async addAll(daftar) { for (const r of daftar) isi.set(r.url, new Response("x")); },
    async keys() { return [...isi.keys()]; },
  };
}

function kumpulTunggu() {
  const janji = [];
  return { tunggu: (p) => janji.push(p), selesai: () => Promise.all(janji) };
}

const reqApi = (path = "/api/gunung", tier) =>
  new Request(ASAL + path, tier ? { headers: { "X-Loka-Tier": tier } } : undefined);
const reqTile = (z, x, y) => new Request(`https://tile.openstreetmap.org/${z}/${x}/${y}.png`);
const jsonRes = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } });
const tundaTakTerbatas = () => new Promise(() => {});
const tundaSegera = () => Promise.resolve();

// ---- Pilihan strategi ----

test("pilihStrategi: shell, api, tile, dan sisanya dilewatkan", () => {
  const p = (url, ekstra = {}) => SW.pilihStrategi({ method: "GET", url, mode: "no-cors", asal: ASAL, ...ekstra });
  assert.equal(p(ASAL + "/api/gunung"), "api");
  assert.equal(p(ASAL + "/api/status-gunung"), "api");
  assert.equal(p(ASAL + "/api/laporan-gunung"), "api");
  assert.equal(p(ASAL + "/api/health"), null, "endpoint lain tidak disimpan");
  assert.equal(p("https://tile.openstreetmap.org/9/100/200.png"), "tile");
  assert.equal(p("https://tile.openstreetmap.org/"), null);
  assert.equal(p("https://contoh.org/api/gunung"), null, "asal lain dilewatkan");
  assert.equal(p(ASAL + "/app.js"), "shell");
  assert.equal(p(ASAL + "/fonts/pjs-400-latin.woff2"), "shell");
  assert.equal(p(ASAL + "/", { mode: "navigate" }), "shell");
  assert.equal(p(ASAL + "/mdpl", { mode: "navigate" }), "shell");
  assert.equal(p(ASAL + "/kata-siapa", { mode: "navigate" }), "shell");
  assert.equal(p(ASAL + "/pijak", { mode: "navigate" }), "shell");
  assert.equal(p(ASAL + "/index.html", { mode: "navigate" }), "navigasi", "index.html adalah redirect, bukan rute");
  assert.equal(p(ASAL + "/halaman-lain", { mode: "navigate" }), "navigasi");
  assert.equal(p(ASAL + "/api/gunung", { method: "POST" }), null);
  assert.equal(p(ASAL + "/sw.js"), null, "sw.js sendiri tidak masuk shell");
});

test("batas waktu API: 8 detik, Hemat 12 detik", () => {
  assert.equal(SW.batasApiMs(null), 8000);
  assert.equal(SW.batasApiMs("normal"), 8000);
  assert.equal(SW.batasApiMs("penuh"), 8000);
  assert.equal(SW.batasApiMs("hemat"), 12000);
});

// ---- API: jaringan dulu, lalu cache ----

test("API sehat: jawaban jaringan dipakai, disimpan, tanpa header cache", async () => {
  const cache = buatCachePalsu();
  const { tunggu, selesai } = kumpulTunggu();
  const res = await SW.tanganiApi(reqApi(), {
    cache, tunggu, tunda: tundaTakTerbatas,
    ambil: async () => jsonRes({ diambil_pada: "2026-12-12T01:26:00Z", data: [1] }),
  });
  await selesai();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("X-Loka-Sumber"), null);
  assert.equal(cache.isi.size, 1);
  assert.ok(cache.isi.has(ASAL + "/api/gunung"));
});

test("API gagal lalu cache dipakai dengan header X-Loka-Sumber: cache, isi tidak diubah", async () => {
  const cache = buatCachePalsu();
  const isi = { sumber: "MAGMA Indonesia, PVMBG", diambil_pada: "2026-12-12T01:26:00Z", data: [{ a: 1 }] };
  await cache.put(ASAL + "/api/gunung", jsonRes(isi));
  const { tunggu } = kumpulTunggu();
  const res = await SW.tanganiApi(reqApi(), {
    cache, tunggu, tunda: tundaTakTerbatas,
    ambil: async () => { throw new TypeError("offline"); },
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("X-Loka-Sumber"), "cache");
  assert.equal(res.headers.get("Content-Type"), "application/json");
  assert.deepEqual(await res.json(), isi, "isi dan waktu data persis sama");
});

test("API lewat batas waktu: cache dipakai, jawaban jaringan yang telat tetap disimpan", async () => {
  const cache = buatCachePalsu();
  const lama = { diambil_pada: "2026-12-12T00:00:00Z", data: [] };
  const baru = { diambil_pada: "2026-12-12T02:00:00Z", data: [] };
  await cache.put(ASAL + "/api/gunung", jsonRes(lama));
  const { tunggu, selesai } = kumpulTunggu();
  let lepas;
  const lambat = new Promise((r) => { lepas = r; });
  const proses = SW.tanganiApi(reqApi("/api/gunung", "hemat"), {
    cache, tunggu, tunda: tundaSegera,
    ambil: () => lambat,
  });
  const res = await proses;
  assert.equal(res.headers.get("X-Loka-Sumber"), "cache");
  assert.deepEqual(await res.json(), lama);
  lepas(jsonRes(baru));
  await lambat;
  await selesai();
  assert.deepEqual(await (await cache.match(ASAL + "/api/gunung")).json(), baru);
});

test("API lewat batas waktu tanpa cache: menunggu jaringan, tanpa header cache", async () => {
  const cache = buatCachePalsu();
  const { tunggu } = kumpulTunggu();
  const res = await SW.tanganiApi(reqApi(), {
    cache, tunggu, tunda: tundaSegera,
    ambil: async () => { await Promise.resolve(); await Promise.resolve(); return jsonRes({ data: [] }); },
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("X-Loka-Sumber"), null);
});

test("API 503 dan non-200 tidak disimpan sebagai data", async () => {
  for (const status of [503, 500, 403, 204]) {
    const cache = buatCachePalsu();
    const { tunggu, selesai } = kumpulTunggu();
    const res = await SW.tanganiApi(reqApi(), {
      cache, tunggu, tunda: tundaTakTerbatas,
      ambil: async () => new Response(status === 204 ? null : "{}", { status }),
    });
    await selesai();
    assert.equal(res.status, status, "tanpa cache, respons jaringan diteruskan apa adanya");
    assert.equal(cache.isi.size, 0, `status ${status} tidak boleh disimpan`);
  }
});

test("API 503 dari server dengan cache lama: yang dipakai cache berlabel, bukan 503", async () => {
  const cache = buatCachePalsu();
  const isi = { diambil_pada: "2026-12-12T01:26:00Z", data: [] };
  await cache.put(ASAL + "/api/gunung", jsonRes(isi));
  const { tunggu, selesai } = kumpulTunggu();
  const res = await SW.tanganiApi(reqApi(), {
    cache, tunggu, tunda: tundaTakTerbatas,
    ambil: async () => jsonRes({ data: null }, 503),
  });
  await selesai();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("X-Loka-Sumber"), "cache");
  assert.deepEqual(await (await cache.match(ASAL + "/api/gunung")).json(), isi, "cache tidak ditimpa 503");
});

test("API: satu respons terakhir per endpoint, query diabaikan", async () => {
  const cache = buatCachePalsu();
  for (const n of [1, 2, 3]) {
    const { tunggu, selesai } = kumpulTunggu();
    await SW.tanganiApi(reqApi("/api/gunung?x=" + n), {
      cache, tunggu, tunda: tundaTakTerbatas, ambil: async () => jsonRes({ n }),
    });
    await selesai();
  }
  const { tunggu, selesai } = kumpulTunggu();
  await SW.tanganiApi(reqApi("/api/status-gunung"), {
    cache, tunggu, tunda: tundaTakTerbatas, ambil: async () => jsonRes({ s: 1 }),
  });
  await selesai();
  assert.deepEqual([...cache.isi.keys()].sort(), [ASAL + "/api/gunung", ASAL + "/api/status-gunung"]);
  assert.deepEqual(await (await cache.match(ASAL + "/api/gunung")).json(), { n: 3 });
});

test("API gagal dan tidak ada cache: galat jaringan, bukan data karangan", async () => {
  const cache = buatCachePalsu();
  const { tunggu } = kumpulTunggu();
  const res = await SW.tanganiApi(reqApi(), {
    cache, tunggu, tunda: tundaTakTerbatas,
    ambil: async () => { throw new TypeError("offline"); },
  });
  assert.equal(res.type, "error");
});

test("tambahHeaderCache: header lain dan status tetap", async () => {
  const asli = new Response("isi", { status: 200, statusText: "OK", headers: { "Content-Type": "text/plain", "X-Lain": "1" } });
  const baru = SW.tambahHeaderCache(asli);
  assert.equal(baru.headers.get("X-Loka-Sumber"), "cache");
  assert.equal(baru.headers.get("X-Lain"), "1");
  assert.equal(baru.status, 200);
  assert.equal(await baru.text(), "isi");
});

// ---- Tile ----

test("tileMasihSegar: kurang dari 7 hari segar, tepat 7 hari ditolak", () => {
  assert.equal(SW.tileMasihSegar(NOL, NOL + 7 * HARI - 1), true);
  assert.equal(SW.tileMasihSegar(NOL, NOL + 7 * HARI), false);
  assert.equal(SW.tileMasihSegar(NOL, NOL + 30 * HARI), false);
  assert.equal(SW.tileMasihSegar(undefined, NOL), false, "tanpa catatan waktu dianggap kedaluwarsa");
});

test("tile segar dibaca dari cache tanpa jaringan", async () => {
  const cache = buatCachePalsu();
  const t = reqTile(9, 1, 2);
  const { tunggu, selesai } = kumpulTunggu();
  await SW.tanganiTile(t, { cache, tunggu, sekarang: () => NOL, ambil: async () => new Response("png-1") });
  await selesai();
  let panggilan = 0;
  const res = await SW.tanganiTile(t, {
    cache, tunggu, sekarang: () => NOL + 6 * HARI,
    ambil: async () => { panggilan++; return new Response("png-2"); },
  });
  assert.equal(await res.text(), "png-1");
  assert.equal(panggilan, 0);
  assert.equal(res.headers.get("X-Loka-Sumber"), null, "tile tidak diberi label sumber");
});

test("tile umur 7 hari ditolak: diambil ulang dari jaringan lalu disimpan", async () => {
  const cache = buatCachePalsu();
  const t = reqTile(9, 1, 2);
  const { tunggu, selesai } = kumpulTunggu();
  await SW.tanganiTile(t, { cache, tunggu, sekarang: () => NOL, ambil: async () => new Response("lama") });
  await selesai();
  const res = await SW.tanganiTile(t, {
    cache, tunggu, sekarang: () => NOL + 7 * HARI, ambil: async () => new Response("baru"),
  });
  await selesai();
  assert.equal(await res.text(), "baru");
  assert.equal(await (await cache.match(t.url)).text(), "baru");
  const meta = await SW.bacaMeta(cache);
  assert.equal(meta[t.url], NOL + 7 * HARI, "waktu simpan diperbarui");
});

test("tile kedaluwarsa dan jaringan gagal: tile lama dipakai; tidak ada sama sekali: galat (errorTileUrl)", async () => {
  const cache = buatCachePalsu();
  const t = reqTile(9, 1, 2);
  const { tunggu, selesai } = kumpulTunggu();
  await SW.tanganiTile(t, { cache, tunggu, sekarang: () => NOL, ambil: async () => new Response("lama") });
  await selesai();
  const mati = async () => { throw new TypeError("offline"); };
  const res = await SW.tanganiTile(t, { cache, tunggu, sekarang: () => NOL + 9 * HARI, ambil: mati });
  assert.equal(await res.text(), "lama");
  const kosong = await SW.tanganiTile(reqTile(9, 5, 5), { cache, tunggu, sekarang: () => NOL, ambil: mati });
  assert.equal(kosong.type, "error", "Leaflet lalu memakai errorTileUrl");
});

test("tile opaque disimpan, respons non-200 tidak", async () => {
  const cache = buatCachePalsu();
  const { tunggu, selesai } = kumpulTunggu();
  const opaque = { type: "opaque", status: 0, clone() { return this; } };
  const res = await SW.tanganiTile(reqTile(5, 1, 1), { cache, tunggu, sekarang: () => NOL, ambil: async () => opaque });
  await selesai();
  assert.equal(res, opaque);
  assert.ok(cache.isi.has("https://tile.openstreetmap.org/5/1/1.png"));
  await SW.tanganiTile(reqTile(5, 1, 2), {
    cache, tunggu, sekarang: () => NOL, ambil: async () => new Response("x", { status: 429 }),
  });
  await selesai();
  assert.ok(!cache.isi.has("https://tile.openstreetmap.org/5/1/2.png"));
});

test("pangkasMeta: yang paling lama disimpan dibuang lebih dulu", () => {
  const { meta, buang } = SW.pangkasMeta({ a: 30, b: 10, c: 20 }, 2);
  assert.deepEqual(buang, ["b"]);
  assert.deepEqual(Object.keys(meta).sort(), ["a", "c"]);
  assert.deepEqual(SW.pangkasMeta({ a: 1 }, 2).buang, []);
});

test("tile ke-301 menggeser yang terlama, total tetap 300", async () => {
  const cache = buatCachePalsu();
  const { tunggu, selesai } = kumpulTunggu();
  let waktu = NOL;
  const opsi = { cache, tunggu, sekarang: () => waktu, ambil: async (r) => new Response("png " + r.url) };
  for (let i = 0; i < SW.TILE_MAKS; i++) {
    waktu = NOL + i;
    await SW.tanganiTile(reqTile(10, i, 0), opsi);
    await selesai();
  }
  const tiles = () => [...cache.isi.keys()].filter((k) => k !== SW.KUNCI_META_TILE);
  assert.equal(tiles().length, 300);
  waktu = NOL + 300;
  await SW.tanganiTile(reqTile(10, 300, 0), opsi);
  await selesai();
  assert.equal(tiles().length, 300);
  assert.ok(!cache.isi.has("https://tile.openstreetmap.org/10/0/0.png"), "tile terlama dibuang");
  assert.ok(cache.isi.has("https://tile.openstreetmap.org/10/1/0.png"));
  assert.ok(cache.isi.has("https://tile.openstreetmap.org/10/300/0.png"));
  assert.equal(Object.keys(await SW.bacaMeta(cache)).length, 300);
});

test("tanpa prefetch: satu permintaan tile hanya mengambil tile itu sendiri", async () => {
  const cache = buatCachePalsu();
  const { tunggu, selesai } = kumpulTunggu();
  const diambil = [];
  await SW.tanganiTile(reqTile(9, 100, 200), {
    cache, tunggu, sekarang: () => NOL, ambil: async (r) => { diambil.push(r.url); return new Response("png"); },
  });
  await selesai();
  assert.deepEqual(diambil, ["https://tile.openstreetmap.org/9/100/200.png"]);
  const kode = fs.readFileSync(path.join(PUBLIC, "sw.js"), "utf8");
  const tanpaKomentar = kode.replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(tanpaKomentar, /prefetch|unduh|download|navigator\.connection/i);
  assert.doesNotMatch(tanpaKomentar, /\{z\}|\{x\}|\{y\}/, "tidak membangun alamat tile sendiri");
  assert.ok(SW.ASET_SHELL.every((p) => !/tile/i.test(p)), "shell tidak memuat tile");
});

// ---- Shell ----

test("shell: versi satu konstanta, nama cache memuat versi", () => {
  assert.equal(SW.NAMA_SHELL, "loka-shell-v" + SW.VERSI);
  assert.equal(SW.NAMA_API, "loka-api");
  assert.equal(SW.NAMA_TILE, "loka-tile");
  const kode = fs.readFileSync(path.join(PUBLIC, "sw.js"), "utf8");
  assert.equal([...kode.matchAll(/const VERSI = /g)].length, 1);
});

test("activate: versi shell lama dihapus, loka-api dan loka-tile tidak disentuh", () => {
  const daftar = ["loka-shell-v0", "loka-shell-v1", "loka-shell-v2", "loka-api", "loka-tile", "cache-orang-lain"];
  assert.deepEqual(SW.namaCacheLama(daftar, "loka-shell-v2"), ["loka-shell-v0", "loka-shell-v1"]);
  assert.deepEqual(SW.namaCacheLama(["loka-shell-v2", "loka-api"], "loka-shell-v2"), []);
});

test("activate di pendengar sungguhan: hanya shell lama yang dihapus", async () => {
  const dihapus = [];
  const pendengar = {};
  const sw = {
    location: { origin: ASAL },
    addEventListener: (nama, fn) => { pendengar[nama] = fn; },
    caches: {
      keys: async () => ["loka-shell-v0", SW.NAMA_SHELL, "loka-api", "loka-tile"],
      delete: async (n) => { dihapus.push(n); return true; },
    },
    clients: { claim: async () => {} },
  };
  SW.pasangPendengar(sw);
  let janji;
  pendengar.activate({ waitUntil: (p) => { janji = p; } });
  await janji;
  assert.deepEqual(dihapus, ["loka-shell-v0"]);
});

test("install: semua aset shell di-precache dengan cache reload", async () => {
  const cache = buatCachePalsu();
  const dipasang = [];
  const asli = cache.addAll;
  cache.addAll = async (daftar) => { dipasang.push(...daftar); return asli.call(cache, daftar); };
  await SW.pasangShell(cache, ASAL);
  assert.equal(dipasang.length, SW.ASET_SHELL.length);
  assert.ok(dipasang.every((r) => r.cache === "reload"));
  assert.ok(dipasang.every((r) => r.url.startsWith(ASAL + "/")), "hanya dari asal sendiri");
});

test("daftar shell sama dengan isi public/: semua berkas ada, tidak ada yang terlewat", () => {
  const cari = (folder = "") => {
    const hasil = [];
    for (const e of fs.readdirSync(path.join(PUBLIC, folder), { withFileTypes: true })) {
      const rel = path.posix.join(folder, e.name);
      if (e.isDirectory()) hasil.push(...cari(rel));
      else hasil.push("/" + rel);
    }
    return hasil;
  };
  const aset = cari().filter((p) => /\.(css|js|woff2|svg)$/.test(p) && p !== "/sw.js");
  for (const p of aset) assert.ok(SW.ASET_SHELL.includes(p), `${p} belum masuk ASET_SHELL`);
  const leaflet = path.join(__dirname, "..", "node_modules", "leaflet", "dist");
  for (const p of SW.ASET_SHELL) {
    if (p === "/") continue;
    const berkas = p.startsWith("/vendor/leaflet/")
      ? path.join(leaflet, p.slice("/vendor/leaflet/".length))
      : path.join(PUBLIC, p);
    assert.ok(fs.existsSync(berkas), `${p} ada di ASET_SHELL tapi berkasnya tidak ada`);
  }
  const html = fs.readFileSync(path.join(PUBLIC, "index.html"), "utf8");
  for (const m of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)) {
    const p = m[1].startsWith("/") ? m[1] : "/" + m[1];
    assert.ok(SW.ASET_SHELL.includes(p), `${p} dipakai index.html tapi tidak di-precache`);
  }
});

test("shell: cache dulu, jaringan hanya kalau tidak ada; navigasi dengan query memakai halaman /", async () => {
  const cache = buatCachePalsu();
  await cache.put(ASAL + "/", new Response("<html>"));
  await cache.put(ASAL + "/app.js", new Response("kode"));
  const mati = async () => { throw new Error("tidak boleh ke jaringan"); };
  const nav = { url: ASAL + "/?sw=aktif", mode: "navigate" }; // Request mode navigate tidak bisa dibuat di Node
  assert.equal(await (await SW.tanganiShell(nav, { cache, ambil: mati })).text(), "<html>");
  assert.equal(await (await SW.tanganiShell(new Request(ASAL + "/app.js"), { cache, ambil: mati })).text(), "kode");
  const dari = await SW.tanganiShell(new Request(ASAL + "/tokens.css"), { cache, ambil: async () => new Response("css") });
  assert.equal(await dari.text(), "css");
});

// ---- Penyajian dan sambungan ke halaman ----

test("Express: /sw.js dari root, tanpa cache panjang, scope /", async (t) => {
  const kosong = { ambil: () => null };
  const app = buatApp({ cacheStatus: kosong, cacheGunung: kosong });
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => server.close());
  const { port } = server.address();
  const res = await fetch(`http://127.0.0.1:${port}/sw.js`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /javascript/);
  assert.equal(res.headers.get("cache-control"), "no-cache");
  assert.equal(res.headers.get("service-worker-allowed"), "/");
  assert.match(await res.text(), /loka-shell-v/);
});

test("app.js: pendaftaran SW di app.js, bukan di index.html, dengan pengecualian localhost", () => {
  const app = fs.readFileSync(path.join(PUBLIC, "app.js"), "utf8");
  const html = fs.readFileSync(path.join(PUBLIC, "index.html"), "utf8");
  assert.match(app, /serviceWorker\.register\("\/sw\.js",\s*\{\s*scope:\s*"\/"\s*\}\)/);
  assert.match(app, /\["localhost",\s*"127\.0\.0\.1",\s*"\[::1\]"\]/);
  assert.match(app, /get\("sw"\)\s*===\s*"aktif"/);
  assert.match(app, /"serviceWorker" in navigator/, "tanpa dukungan: dilewati diam-diam");
  assert.doesNotMatch(html, /serviceWorker|sw\.js/, "tanpa skrip inline di index.html");
});

test("app.js: header tier dikirim dan pita membaca X-Loka-Sumber", () => {
  const app = fs.readFileSync(path.join(PUBLIC, "app.js"), "utf8");
  assert.match(app, /headers:\s*\{\s*"X-Loka-Tier":\s*tier\s*\}/);
  assert.match(app, /res\.headers\.get\("X-Loka-Sumber"\)\s*===\s*"cache"/);
  assert.match(app, /dariCache:\s*payloadDariCache/);
});

test("pita: data dari cache dihitung offline walau navigator.onLine true; data lama tetap dari waktunya", () => {
  const Sheet = require("../public/sheet.js");
  const sekarangMs = Date.parse("2026-12-12T03:00:00Z");
  const k = (o) => Sheet.kondisiPita({ online: true, ada: true, diambilPada: "2026-12-12T02:00:00Z", sekarangMs, ...o });
  assert.equal(k({}), null);
  assert.equal(k({ dariCache: true }), "offline");
  assert.equal(k({ dariCache: false }), null);
  const lama = { diambilPada: "2026-12-12T01:00:00Z", sekarangMs: Date.parse("2026-12-12T09:00:00Z") };
  assert.equal(k({ ...lama }), "lama", "data lama dari jaringan");
  assert.equal(k({ ...lama, dariCache: true }), "offline-lama");
  assert.equal(k({ online: false, dariCache: true }), "offline");
  assert.equal(Sheet.kondisiPita({ online: true, ada: false, dariCache: true }), null, "tanpa data tidak ada pita");
});

test("peta: errorTileUrl SVG, tanpa crossOrigin, tile dari cache tidak memunculkan pita", () => {
  const app = fs.readFileSync(path.join(PUBLIC, "app.js"), "utf8");
  assert.match(app, /errorTileUrl:\s*\n?\s*"data:image\/svg\+xml,/);
  assert.doesNotMatch(app, /crossOrigin/, "ACAO tile OSM belum terbukti di kode, jadi opsi tidak dipasang");
  assert.doesNotMatch(app, /tileload|tileerror/, "kejadian tile tidak mengubah pita");
});
