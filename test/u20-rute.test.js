// U20: routing, halaman 404 statis, 405, dan penguncian jalur private. Tanpa jaringan luar,
// tanpa membaca .env. Permintaan memakai http mentah supaya jalur tidak dirapikan klien.

const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { buatApp } = require("../src/app");

const PUBLIC = path.join(__dirname, "..", "public");
const CACHE_KOSONG = { ambil: () => null };
const baca = (n) => fs.readFileSync(path.join(PUBLIC, n), "utf8");

async function mulai(t, env = {}) {
  const app = buatApp({ cacheStatus: CACHE_KOSONG, cacheGunung: CACHE_KOSONG, cacheLaporan: CACHE_KOSONG, env });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((s) => server.once("listening", s));
  t.after(() => new Promise((s) => { server.closeAllConnections(); server.close(s); }));
  return server.address().port;
}

function mentah(port, method, jalur, header = {}) {
  return new Promise((selesai, gagal) => {
    const req = http.request({ host: "127.0.0.1", port, method, path: jalur, headers: header }, (res) => {
      const bagian = [];
      res.on("data", (d) => bagian.push(d));
      res.on("end", () => selesai({ status: res.statusCode, headers: res.headers, isi: Buffer.concat(bagian).toString("utf8") }));
    });
    req.on("error", gagal);
    req.end();
  });
}

// Header tanpa yang memang berbeda tiap permintaan.
function tanpaVariabel(h) {
  const { date, etag, ...sisa } = h;
  return sisa;
}

// ---- Rute dikenal ----

test("rute dikenal: GET dan HEAD menyajikan index.html dengan 200", async (t) => {
  const port = await mulai(t);
  for (const jalur of ["/", "/mdpl", "/kata-siapa", "/pijak"]) {
    const g = await mentah(port, "GET", jalur);
    assert.equal(g.status, 200, jalur);
    assert.equal(g.isi, baca("index.html"), jalur);
    const h = await mentah(port, "HEAD", jalur);
    assert.equal(h.status, 200, jalur);
    assert.equal(h.isi, "", jalur);
  }
});

test("rute dikenal dengan query string tetap 200", async (t) => {
  const port = await mulai(t);
  assert.equal((await mentah(port, "GET", "/pijak?a=1")).status, 200);
});

test("/index.html jadi 301 ke /", async (t) => {
  const port = await mulai(t);
  const res = await mentah(port, "GET", "/index.html");
  assert.equal(res.status, 301);
  assert.equal(res.headers.location, "/");
});

// ---- Redirect kanonik ----

test("redirect kanonik: tabel tetap, query dibuang", async (t) => {
  const port = await mulai(t);
  const tabel = {
    "/MDPL": "/mdpl", "/Mdpl": "/mdpl", "/mdpl/": "/mdpl",
    "/KataSiapa": "/kata-siapa", "/katasiapa": "/kata-siapa", "/kata_siapa": "/kata-siapa",
    "/Kata-Siapa": "/kata-siapa", "/kata-siapa/": "/kata-siapa",
    "/Pijak": "/pijak", "/PIJAK": "/pijak", "/pijak/": "/pijak",
  };
  for (const [dari, ke] of Object.entries(tabel)) {
    const res = await mentah(port, "GET", dari + "?x=https://jahat.test");
    assert.equal(res.status, 301, dari);
    assert.equal(res.headers.location, ke, dari);
  }
});

test("selain tabel tidak ada redirect: varian lain 404, tanpa open redirect", async (t) => {
  const port = await mulai(t);
  for (const jalur of ["/mDpL", "/kata-siapa//", "//jahat.test", "//jahat.test/", "/\\jahat.test", "/mdpl//", "/fonts", "/vendor/leaflet"]) {
    const res = await mentah(port, "GET", jalur);
    assert.equal(res.status, 404, jalur);
    assert.equal(res.headers.location, undefined, jalur);
  }
});

// ---- 404 ----

test("404.html: berkas ada, tanpa skrip dan gaya inline, memakai gaya aplikasi", () => {
  const h = baca("404.html");
  assert.match(h, /<title>Halaman tidak ditemukan<\/title>/);
  assert.match(h, /<meta name="robots" content="noindex">/);
  assert.match(h, /Alamat yang kamu buka tidak ada di LOKA\./);
  assert.match(h, /<a [^>]*href="\/mdpl"[^>]*>Kembali ke peta<\/a>/);
  assert.doesNotMatch(h, /<script|style=|<style|\son\w+=/i);
  for (const css of ["/tokens.css", "/tipografi.css", "/style.css"]) assert.ok(h.includes(`href="${css}"`), css);
  assert.doesNotMatch(h, /—/);
  assert.equal((h.match(/<a /g) || []).length, 1, "satu tombol saja");
});

test("jalur tak dikenal: halaman 404 statis berstatus 404, tidak memantulkan jalur", async (t) => {
  const port = await mulai(t);
  const res = await mentah(port, "GET", "/jalur-aneh-xyz123?q=abc789");
  assert.equal(res.status, 404);
  assert.match(res.headers["content-type"], /text\/html/);
  assert.equal(res.isi, baca("404.html"));
  assert.ok(!res.isi.includes("xyz123") && !res.isi.includes("abc789"));
  assert.equal(res.headers["x-powered-by"], undefined);
});

test("/404.html langsung juga 404 dengan badan sama", async (t) => {
  const port = await mulai(t);
  for (const jalur of ["/404.html", "/404.HTML"]) {
    const res = await mentah(port, "GET", jalur);
    assert.equal(res.status, 404, jalur);
    assert.equal(res.isi, baca("404.html"), jalur);
  }
});

test("/api yang tak dikenal tetap JSON 404", async (t) => {
  const port = await mulai(t);
  const res = await mentah(port, "GET", "/api/tidak-ada");
  assert.equal(res.status, 404);
  assert.match(res.headers["content-type"], /application\/json/);
  assert.deepEqual(JSON.parse(res.isi), { galat: "Tidak ditemukan" });
});

// ---- 405 ----

test("405 dengan Allow: GET, HEAD untuk metode lain pada rute dikenal", async (t) => {
  const port = await mulai(t);
  for (const jalur of ["/", "/mdpl", "/kata-siapa", "/pijak"]) {
    for (const metode of ["POST", "PUT", "DELETE", "PATCH", "OPTIONS"]) {
      const res = await mentah(port, metode, jalur);
      assert.equal(res.status, 405, metode + " " + jalur);
      assert.equal(res.headers.allow, "GET, HEAD", metode + " " + jalur);
    }
  }
});

test("metode lain pada jalur lain: 404 halaman statis, bukan 405", async (t) => {
  const port = await mulai(t);
  const res = await mentah(port, "POST", "/jalur-lain");
  assert.equal(res.status, 404);
  assert.equal(res.headers.allow, undefined);
});

// ---- Jalur private ----

const JALUR_PRIVATE = [
  "/.env", "/.env.example", "/data/token.json", "/data/login-state.json", "/data/", "/src/app.js", "/src/",
  "/package.json", "/package-lock.json", "/Dockerfile", "/fly.toml", "/.git/config", "/.git/", "/.claude/",
  "/test/", "/docs/", "/scripts/", "/node_modules/", "/CLAUDE.md", "/README.md", "/public/app.js",
  // enkode
  "/%2e%65nv", "/data%2Ftoken.json", "/..%2f.env", "/%2e%2e/.env", "/%2e%2e%2f.env", "/..%2fpackage.json",
  // titik nol, enkode ganda, jalur mentah, titik akhir, huruf besar
  "/%00", "/.env%00", "/data/token.json%00.html", "/%252e%252e/.env", "/%252e%252e%252f.env",
  "/public/../.env", "/../.env", "/../../.env", "/.env.", "/package.json.", "/data/token.json.",
  "/.ENV", "/DATA/token.json", "/SRC/app.js", "/Package.json",
  // enkode rusak
  "/%E0%A4%A", "/%", "/.env%",
];

test("semua jalur private menjawab 404 yang sama dengan jalur acak", async (t) => {
  const port = await mulai(t);
  const acuan = await mentah(port, "GET", "/jalur-acak-qwertyuiop");
  assert.equal(acuan.status, 404);
  for (const jalur of JALUR_PRIVATE) {
    const res = await mentah(port, "GET", jalur);
    assert.equal(res.status, 404, jalur + " status " + res.status);
    assert.equal(res.isi, acuan.isi, jalur + " badan");
    assert.deepEqual(tanpaVariabel(res.headers), tanpaVariabel(acuan.headers), jalur + " header");
    assert.equal(res.headers["x-powered-by"], undefined, jalur);
    assert.equal(res.headers.location, undefined, jalur);
  }
});

test("jalur private lewat HEAD juga 404 dan tidak 500", async (t) => {
  const port = await mulai(t);
  for (const jalur of JALUR_PRIVATE) {
    const res = await mentah(port, "HEAD", jalur);
    assert.equal(res.status, 404, jalur);
  }
});

test("badan 404 tidak memantulkan jalur yang diminta", async (t) => {
  const port = await mulai(t);
  for (const jalur of ["/.env", "/data/token.json", "/%2e%2e/.env", "/src/app.js"]) {
    const res = await mentah(port, "GET", jalur);
    assert.ok(!res.isi.includes(jalur) && !res.isi.includes(decodeURIComponent(jalur.replace(/%(?![0-9a-f]{2})/gi, ""))), jalur);
  }
});

// ---- HSTS ----

test("HSTS: 6 bulan, tanpa includeSubDomains dan preload, hanya lewat HTTPS tepercaya", async (t) => {
  const port = await mulai(t, { TRUST_PROXY: "1" });
  const aman = await mentah(port, "GET", "/", { "X-Forwarded-Proto": "https" });
  assert.equal(aman.headers["strict-transport-security"], "max-age=15552000");
  const polos = await mentah(port, "GET", "/");
  assert.equal(polos.headers["strict-transport-security"], undefined);
  const a404 = await mentah(port, "GET", "/tidak-ada", { "X-Forwarded-Proto": "https" });
  assert.equal(a404.headers["strict-transport-security"], "max-age=15552000");
});

// ---- Klien, manifest, service worker ----

test("index.html dan css memakai URL absolut; manifest start_url dan scope /", () => {
  const html = baca("index.html");
  for (const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    assert.ok(/^(\/|https?:)/.test(m[1]), "bukan absolut: " + m[1]);
  }
  assert.doesNotMatch(baca("style.css"), /url\("(?!\/|data:)/);
  const man = JSON.parse(baca("manifest.webmanifest"));
  assert.equal(man.start_url, "/");
  assert.equal(man.scope, "/");
});

test("app.js: membaca location.pathname, pushState, dan popstate", () => {
  const js = baca("app.js");
  assert.match(js, /window\.location\.pathname/);
  assert.match(js, /history\.pushState/);
  assert.match(js, /addEventListener\("popstate"/);
  for (const jalur of ["/mdpl", "/kata-siapa", "/pijak"]) assert.ok(js.includes(`"${jalur}"`), jalur);
});

test("service worker: 404.html dipasang, navigasi tak dikenal offline dijawab 404 dari cache", async () => {
  const SW = require("../public/sw.js");
  assert.equal(SW.VERSI, "55");
  assert.equal(SW.HALAMAN_404, "/404.html");
  const isi = new Map();
  const cache = {
    async put(k, r) { isi.set(typeof k === "string" ? k : k.url, r); },
    async match(k) { const r = isi.get(typeof k === "string" ? k : k.url); return r ? r.clone() : undefined; },
  };
  const ASAL = "https://loka.test";
  await cache.put(ASAL + "/404.html", new Response("<h1>404</h1>", { status: 404 }));
  const mati = async () => { throw new TypeError("offline"); };
  const res = await SW.tanganiNavigasi({ url: ASAL + "/jalur-aneh", mode: "navigate" }, { cache, ambil: mati });
  assert.equal(res.status, 404);
  assert.equal(await res.text(), "<h1>404</h1>");
  // Online: jawaban jaringan diteruskan apa adanya.
  const ok = await SW.tanganiNavigasi({ url: ASAL + "/jalur-aneh", mode: "navigate" }, { cache, ambil: async () => new Response("dari jaringan", { status: 404 }) });
  assert.equal(await ok.text(), "dari jaringan");
  // Rute dikenal dijawab shell, bukan 404.
  for (const r of SW.RUTE_DIKENAL) {
    assert.equal(SW.pilihStrategi({ method: "GET", url: ASAL + r, mode: "navigate", asal: ASAL }), "shell", r);
  }
  assert.ok(!SW.ASET_SHELL.includes("/404.html"), "404.html dipasang terpisah (status 404 menggagalkan addAll)");
});
