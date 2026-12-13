// LOKA - service worker (DESIGN v1.1, 19.7). Ditulis manual, tanpa library.
//
// Tiga cache:
//   loka-shell-v{VERSI}  app shell, cache dulu, versi lama dihapus saat activate
//   loka-api             jaringan dulu (batas waktu), lalu cache, satu respons terakhir per endpoint
//   loka-tile            cache dulu untuk tile < 7 hari, maksimal 300 tile
//
// Logika keputusan ditulis sebagai fungsi yang menerima Cache dan fungsi ambil dari luar,
// jadi bisa dites di Node dengan Cache palsu. Bagian yang menyentuh `self` ada di paling bawah.
//
// Ganti VERSI setiap kali berkas shell berubah, supaya pengguna mendapat berkas baru.

(function (akar, pabrik) {
  const api = pabrik();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof ServiceWorkerGlobalScope !== "undefined" && akar instanceof ServiceWorkerGlobalScope) {
    api.pasangPendengar(akar);
  }
})(typeof self !== "undefined" ? self : globalThis, function () {
  "use strict";

  const VERSI = "63";
  const AWALAN_SHELL = "loka-shell-v";
  const NAMA_SHELL = AWALAN_SHELL + VERSI;
  const NAMA_API = "loka-api";
  const NAMA_TILE = "loka-tile";

  const HEADER_SUMBER = "X-Loka-Sumber";
  const HEADER_TIER = "X-Loka-Tier";
  const NILAI_CACHE = "cache";

  const BATAS_API_MS = { normal: 8 * 1000, hemat: 12 * 1000 };
  const UMUR_TILE_MAKS_MS = 7 * 24 * 60 * 60 * 1000;
  const TILE_MAKS = 300;
  const HOST_TILE = "tile.openstreetmap.org";
  const POLA_TILE = /^\/\d+\/\d+\/\d+\.png$/;
  const ENDPOINT_API = ["/api/gunung", "/api/status-gunung", "/api/laporan-gunung"];
  // Catatan metadata tile (waktu simpan tiap tile) disimpan di dalam loka-tile sendiri,
  // karena respons tile bisa opaque dan headernya tidak terbaca.
  const KUNCI_META_TILE = "/__loka-tile-meta";
  // Rute halaman yang dikenal (sama dengan server). Hanya ini yang dijawab shell saat offline.
  const RUTE_DIKENAL = ["/", "/mdpl", "/kata-siapa", "/pijak"];
  // Halaman 404 statis. Dipasang ke cache shell terpisah dari addAll, karena jawabannya berstatus 404.
  const HALAMAN_404 = "/404.html";

  // App shell. Termasuk manifest dan ikon aplikasi (apple-touch dipakai iOS saat dipasang).
  const ASET_SHELL = [
    "/",
    "/style.css",
    "/tokens.css",
    "/tipografi.css",
    "/vendor/leaflet/leaflet.css",
    "/vendor/leaflet/leaflet.js",
    "/tier.js",
    "/fitur.js",
    "/gunung.js",
    "/tampilan.js",
    "/panel.js",
    "/cari-hp.js",
    "/klaster.js",
    "/menu.js",
    "/kontrol.js",
    "/krb.js",
    "/jarak.js",
    "/kabar.js",
    "/sheet.js",
    "/perintah.js",
    "/peta-kabar.js",
    "/kata-siapa.js",
    "/fasilitas.js",
    "/pijak.js",
    "/tooltip.js",
    "/gulir.js",
    "/app.js",
    "/fonts/pjs-400-latin.woff2",
    "/fonts/pjs-600-latin.woff2",
    "/fonts/pjs-800-latin.woff2",
    "/fonts/league-spartan-latin-700-normal.woff2",
    "/favicon.svg",
    "/manifest.webmanifest",
    "/ikon/loka.svg",
    "/ikon/loka-192.png",
    "/ikon/loka-512.png",
    "/ikon/mark-github.svg",
    "/assets/logo-kampus.png",
    "/ikon/loka-512-maskable.png",
    "/ikon/apple-touch-180.png",
  ];

  // ---- Fungsi murni ----

  // Pilih strategi per permintaan: "tile" | "api" | "shell" | "navigasi" | null (biarkan lewat ke jaringan).
  function pilihStrategi({ method, url, mode, asal }) {
    if (method !== "GET") return null;
    let u;
    try { u = new URL(url); } catch { return null; }
    if (u.hostname === HOST_TILE) return POLA_TILE.test(u.pathname) ? "tile" : null;
    if (u.origin !== asal) return null;
    if (ENDPOINT_API.includes(u.pathname)) return "api";
    if (mode === "navigate") return RUTE_DIKENAL.includes(u.pathname) ? "shell" : "navigasi";
    return ASET_SHELL.includes(u.pathname) ? "shell" : null;
  }

  // Batas waktu API: 8 detik, Hemat 12 detik. Tier dikirim halaman lewat header X-Loka-Tier.
  function batasApiMs(tier) {
    return tier === "hemat" ? BATAS_API_MS.hemat : BATAS_API_MS.normal;
  }

  // Tile segar kalau umurnya kurang dari 7 hari. Tepat 7 hari sudah dianggap kedaluwarsa.
  function tileMasihSegar(disimpanMs, sekarangMs) {
    if (typeof disimpanMs !== "number" || Number.isNaN(disimpanMs)) return false;
    return sekarangMs - disimpanMs < UMUR_TILE_MAKS_MS;
  }

  // Pangkas catatan tile sampai paling banyak `maks`. Yang paling lama disimpan dibuang dulu
  // (waktu sama: urutan masuk). Mengembalikan catatan baru dan daftar alamat yang dibuang.
  function pangkasMeta(meta, maks) {
    const urut = Object.keys(meta)
      .map((url, i) => ({ url, waktu: meta[url], i }))
      .sort((a, b) => a.waktu - b.waktu || a.i - b.i);
    const lebih = Math.max(0, urut.length - maks);
    const buang = urut.slice(0, lebih).map((x) => x.url);
    const baru = {};
    for (const x of urut.slice(lebih)) baru[x.url] = x.waktu;
    return { meta: baru, buang };
  }

  // Respons dari cache diberi header X-Loka-Sumber: cache. Isi, status, dan header lain tetap.
  function tambahHeaderCache(res) {
    const h = new Headers(res.headers);
    h.set(HEADER_SUMBER, NILAI_CACHE);
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  }

  // Nama cache shell versi lama yang harus dihapus saat activate. loka-api dan loka-tile tidak disentuh.
  function namaCacheLama(daftar, aktif) {
    return daftar.filter((n) => n.startsWith(AWALAN_SHELL) && n !== aktif);
  }

  function kunciApi(url) {
    const u = new URL(url);
    u.search = "";
    u.hash = "";
    return u.href;
  }

  // Hanya respons 200 yang boleh disimpan sebagai data API (503 dan lainnya tidak).
  function bolehSimpanApi(res) {
    return res.status === 200;
  }

  // Tile boleh disimpan kalau 200, atau opaque (tanpa crossOrigin respons tile bertipe opaque).
  function bolehSimpanTile(res) {
    return res.type === "opaque" || res.status === 200;
  }

  // ---- Strategi ----

  async function pasangShell(cache, asal, daftar = ASET_SHELL) {
    await cache.addAll(daftar.map((p) => new Request(new URL(p, asal).href, { cache: "reload" })));
  }

  // 404.html disimpan apa adanya (status 404) di cache shell.
  async function pasang404(cache, asal) {
    const res = await fetch(new URL(HALAMAN_404, asal).href, { cache: "reload" });
    if (res.status === 404) await cache.put(new URL(HALAMAN_404, asal).href, res);
  }

  // Navigasi ke jalur tak dikenal: jaringan dulu. Kalau jaringan gagal (offline), sajikan 404.html
  // dari cache dengan status 404. Tidak pernah menyajikan shell untuk jalur yang tidak dikenal.
  async function tanganiNavigasi(request, { cache, ambil }) {
    try {
      return await ambil(request);
    } catch {
      const ada = await cache.match(new URL(HALAMAN_404, request.url).href);
      return ada || Response.error();
    }
  }

  // Shell: cache dulu. Navigasi ke rute yang dikenal memakai halaman "/" (query diabaikan).
  async function tanganiShell(request, { cache, ambil }) {
    const u = new URL(request.url);
    const kunci = request.mode === "navigate" ? new URL("/", u).href : request.url;
    const ada = await cache.match(kunci, { ignoreSearch: true });
    return ada || ambil(request);
  }

  async function bacaMeta(cache) {
    const ada = await cache.match(KUNCI_META_TILE);
    if (!ada) return {};
    try {
      const isi = await ada.json();
      return isi && typeof isi === "object" ? isi : {};
    } catch {
      return {};
    }
  }

  async function tulisMeta(cache, meta) {
    await cache.put(
      KUNCI_META_TILE,
      new Response(JSON.stringify(meta), { headers: { "Content-Type": "application/json" } }),
    );
  }

  // Penulisan catatan tile dibuat berurutan supaya dua tile yang tiba bersamaan tidak saling menimpa.
  let rantaiTile = Promise.resolve();

  function simpanTile(cache, url, res, sekarangMs) {
    const kerja = rantaiTile.then(async () => {
      await cache.put(url, res);
      const meta = await bacaMeta(cache);
      delete meta[url]; // simpan ulang = jadi yang terbaru
      meta[url] = sekarangMs;
      const { meta: baru, buang } = pangkasMeta(meta, TILE_MAKS);
      for (const u of buang) await cache.delete(u);
      await tulisMeta(cache, baru);
    });
    rantaiTile = kerja.catch(() => {});
    return kerja;
  }

  // Tile: cache dulu kalau umur < 7 hari, selain itu jaringan lalu simpan. Hanya mengambil
  // tile yang diminta (request.url). Tidak ada prefetch. Kalau jaringan gagal dan ada tile
  // lama di cache, tile lama itu dipakai (peta bukan data bahaya).
  async function tanganiTile(request, { cache, ambil, sekarang, tunggu }) {
    const url = request.url;
    const meta = await bacaMeta(cache);
    const ada = await cache.match(url);
    if (ada && tileMasihSegar(meta[url], sekarang())) return ada;
    let res;
    try {
      res = await ambil(request);
    } catch {
      return ada || Response.error();
    }
    if (bolehSimpanTile(res)) {
      tunggu(simpanTile(cache, url, res.clone(), sekarang()).catch(() => {}));
    }
    return res;
  }

  const tundaBiasa = (ms) => new Promise((selesai) => setTimeout(selesai, ms));

  // API: jaringan dulu. Kalau gagal, melewati batas waktu, atau bukan 200, pakai cache
  // (diberi header X-Loka-Sumber: cache). Tanpa cache, respons jaringan diteruskan apa adanya.
  async function tanganiApi(request, { cache, ambil, tunggu, tunda = tundaBiasa }) {
    const kunci = kunciApi(request.url);
    const batas = batasApiMs(request.headers.get(HEADER_TIER));
    // Cadangan diambil sebelum jaringan mulai. Kalau diambil sesudah batas waktu, jawaban jaringan
    // yang telat bisa sudah menimpa cache dan jawaban segar itu keliru diberi label cache.
    const cadangan = await cache.match(kunci);

    const jaringan = ambil(request).then((res) => {
      if (bolehSimpanApi(res)) tunggu(cache.put(kunci, res.clone()).catch(() => {}));
      return res;
    });
    jaringan.catch(() => {}); // galat ditangani di bawah, jangan jadi unhandled rejection

    let hasil;
    try {
      hasil = await Promise.race([jaringan.then((res) => ({ res })), tunda(batas).then(() => ({ lewat: true }))]);
    } catch {
      hasil = { galat: true };
    }
    if (hasil.res && bolehSimpanApi(hasil.res)) return hasil.res;

    if (cadangan) return tambahHeaderCache(cadangan);
    if (hasil.res) return hasil.res;
    if (hasil.lewat) {
      try { return await jaringan; } catch { return Response.error(); }
    }
    return Response.error();
  }

  // ---- Sambungan ke service worker ----

  function pasangPendengar(sw) {
    sw.addEventListener("install", (e) => {
      e.waitUntil(
        sw.caches.open(NAMA_SHELL)
          .then((c) => pasangShell(c, sw.location.origin).then(() => pasang404(c, sw.location.origin)))
          .then(() => sw.skipWaiting()),
      );
    });

    sw.addEventListener("activate", (e) => {
      e.waitUntil(
        sw.caches.keys()
          .then((daftar) => Promise.all(namaCacheLama(daftar, NAMA_SHELL).map((n) => sw.caches.delete(n))))
          .then(() => sw.clients.claim()),
      );
    });

    sw.addEventListener("fetch", (e) => {
      const req = e.request;
      const strategi = pilihStrategi({ method: req.method, url: req.url, mode: req.mode, asal: sw.location.origin });
      if (!strategi) return;
      const ambil = (r) => sw.fetch(r);
      const tunggu = (p) => e.waitUntil(p);
      const sekarang = () => Date.now();
      if (strategi === "shell") {
        e.respondWith(sw.caches.open(NAMA_SHELL).then((cache) => tanganiShell(req, { cache, ambil })));
      } else if (strategi === "navigasi") {
        e.respondWith(sw.caches.open(NAMA_SHELL).then((cache) => tanganiNavigasi(req, { cache, ambil })));
      } else if (strategi === "api") {
        e.respondWith(sw.caches.open(NAMA_API).then((cache) => tanganiApi(req, { cache, ambil, tunggu })));
      } else {
        e.respondWith(sw.caches.open(NAMA_TILE).then((cache) => tanganiTile(req, { cache, ambil, sekarang, tunggu })));
      }
    });
  }

  return {
    VERSI, NAMA_SHELL, NAMA_API, NAMA_TILE, AWALAN_SHELL,
    HEADER_SUMBER, HEADER_TIER, NILAI_CACHE,
    TILE_MAKS, UMUR_TILE_MAKS_MS, KUNCI_META_TILE, ASET_SHELL,
    pilihStrategi, batasApiMs, tileMasihSegar, pangkasMeta, tambahHeaderCache, namaCacheLama,
    kunciApi, bolehSimpanApi, bolehSimpanTile,
    RUTE_DIKENAL, HALAMAN_404,
    pasangShell, pasang404, tanganiNavigasi, tanganiShell, tanganiTile, tanganiApi, bacaMeta, pasangPendengar,
  };
});
