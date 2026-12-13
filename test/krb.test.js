// Layer KRB: opsi WMS, /api/konfigurasi, tombol, dan aturan yang tidak boleh dilanggar.
// Semua data karangan. Tidak ada panggilan jaringan.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Krb = require("../public/krb");
const SW = require("../public/sw");
const { buatApp, bacaKonfigurasi } = require("../src/app");
const { buatDokumenPalsu } = require("./pembantu/dom-palsu");

const ROOT = path.join(__dirname, "..");
const PUBLIC = path.join(ROOT, "public");
const baca = (n) => fs.readFileSync(path.join(PUBLIC, n), "utf8").replace(/\r/g, "");

const KONFIG = { krb: { url: "https://contoh.invalid/wms", layer: "ruang:contoh_layer" } };

// ---- buatOpsiWms ----

test("buatOpsiWms: null kalau konfigurasi kosong atau tidak lengkap", () => {
  assert.equal(Krb.buatOpsiWms(null), null);
  assert.equal(Krb.buatOpsiWms({ krb: null }), null);
  assert.equal(Krb.buatOpsiWms({ krb: { url: "", layer: "x" } }), null);
  assert.equal(Krb.buatOpsiWms({ krb: { url: "https://contoh.invalid/wms" } }), null);
});

test("buatOpsiWms: opsi lengkap sesuai ketentuan", () => {
  assert.deepEqual(Krb.buatOpsiWms(KONFIG), {
    layers: "ruang:contoh_layer",
    format: "image/png",
    transparent: true,
    version: "1.1.1",
    tiled: true,
    opacity: 1,
    pane: "krb",
    attribution: "MAGMA Indonesia, PVMBG",
    keepBuffer: 1,
    updateWhenZooming: false,
  });
});

test("buatUrlLegenda: GetLegendGraphic dari alamat WMS yang sama", () => {
  const u = new URL(Krb.buatUrlLegenda(KONFIG));
  assert.equal(u.origin + u.pathname, "https://contoh.invalid/wms");
  assert.equal(u.searchParams.get("service"), "WMS");
  assert.equal(u.searchParams.get("version"), "1.1.1");
  assert.equal(u.searchParams.get("request"), "GetLegendGraphic");
  assert.equal(u.searchParams.get("layer"), "ruang:contoh_layer");
  assert.equal(u.searchParams.get("format"), "image/png");
  assert.equal(Krb.buatUrlLegenda({ krb: null }), null);
});

// ---- /api/konfigurasi ----

const KUNCI_ENV = ["KRB_WMS_URL", "KRB_LAYER_NAMA", "MAGMA_SECRET_KEY"];

async function ambilKonfigurasi(env) {
  const asal = Object.fromEntries(KUNCI_ENV.map((k) => [k, process.env[k]]));
  for (const k of KUNCI_ENV) delete process.env[k];
  Object.assign(process.env, env);
  const server = buatApp({}).listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/konfigurasi`);
    return { res, teks: await res.text() };
  } finally {
    await new Promise((r) => server.close(r));
    for (const k of KUNCI_ENV) {
      if (asal[k] === undefined) delete process.env[k];
      else process.env[k] = asal[k];
    }
  }
}

test("/api/konfigurasi: krb null kalau env kosong atau salah satu kosong", async () => {
  for (const env of [{}, { KRB_WMS_URL: "https://contoh.invalid/wms" }, { KRB_LAYER_NAMA: "ruang:contoh_layer" }, { KRB_WMS_URL: "bukan-url", KRB_LAYER_NAMA: "a:b" }]) {
    const { res, teks } = await ambilKonfigurasi(env);
    assert.equal(res.status, 200);
    assert.deepEqual(JSON.parse(teks), { krb: null });
  }
});

test("/api/konfigurasi: terisi kalau ada, no-store, tanpa variabel lain", async () => {
  const { res, teks } = await ambilKonfigurasi({
    KRB_WMS_URL: "https://contoh.invalid/wms",
    KRB_LAYER_NAMA: "ruang:contoh_layer",
    MAGMA_SECRET_KEY: "rahasia-karangan",
  });
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(JSON.parse(teks), KONFIG);
  assert.ok(!teks.includes("rahasia-karangan"));
  assert.deepEqual(Object.keys(JSON.parse(teks)), ["krb"]);
});

test("bacaKonfigurasi: hanya membaca dua variabel KRB", () => {
  assert.deepEqual(bacaKonfigurasi({ KRB_WMS_URL: "https://contoh.invalid/wms", KRB_LAYER_NAMA: "a:b", LAIN: "x" }), {
    krb: { url: "https://contoh.invalid/wms", layer: "a:b" },
  });
});

// ---- tombol dan layer ----

function rakit(konfig) {
  const dokumen = buatDokumenPalsu();
  const wadah = dokumen.createElement("div");
  wadah.hidden = true;
  const tombol = dokumen.createElement("button");
  tombol.setAttribute("aria-pressed", "false");
  const info = dokumen.createElement("div");
  info.hidden = true;
  const wadahLegenda = dokumen.createElement("div");
  const dibuat = [];
  const dipasang = new Set();
  const L = {
    tileLayer: {
      wms: (url, opsi) => {
        const l = { url, opsi, addTo: (p) => (p.tambah(l), l) };
        dibuat.push(l);
        return l;
      },
    },
  };
  const kelas = new Set();
  const pane = { style: {} };
  const panes = {};
  const wadahPeta = { classList: { add: (k) => kelas.add(k), remove: (k) => kelas.delete(k) } };
  const peta = {
    tambah: (l) => dipasang.add(l),
    removeLayer: (l) => dipasang.delete(l),
    getPane: (n) => panes[n],
    createPane: (n) => (panes[n] = pane),
    getContainer: () => wadahPeta,
  };
  const kendali = Krb.pasang({ dokumen, peta, L, konfig, wadah, tombol, info, wadahLegenda });
  return { kendali, wadah, tombol, info, wadahLegenda, dibuat, dipasang, kelas, pane, panes };
}

test("tombol tidak muncul dan tidak ada layer kalau krb null", () => {
  const r = rakit({ krb: null });
  assert.equal(r.kendali, null);
  assert.equal(r.wadah.hidden, true);
  assert.equal(r.dibuat.length, 0);
  assert.equal(Krb.pasang({ konfig: null }), null);
});

test("layer tidak dibuat sebelum tombol dinyalakan; nyala membuat layer, keterangan, dan legenda", () => {
  const r = rakit(KONFIG);
  assert.equal(r.wadah.hidden, false, "tombol tampil");
  assert.equal(r.dibuat.length, 0, "belum ada layer");
  assert.equal(r.wadahLegenda.children.length, 0, "belum ada legenda");
  assert.equal(r.info.hidden, true);
  assert.equal(r.tombol.getAttribute("aria-pressed"), "false");

  r.tombol.picu("click");
  assert.equal(r.dibuat.length, 1);
  assert.equal(r.dibuat[0].url, KONFIG.krb.url);
  assert.deepEqual(r.dibuat[0].opsi, Krb.buatOpsiWms(KONFIG));
  assert.equal(r.dipasang.size, 1);
  assert.equal(r.tombol.getAttribute("aria-pressed"), "true");
  assert.equal(r.info.hidden, false);
  const [img] = r.wadahLegenda.children;
  assert.equal(img.tag, "img");
  assert.equal(img.alt, "Legenda layer KRB");
  assert.equal(img.src, Krb.buatUrlLegenda(KONFIG));
});

test("dimatikan: layer dilepas, legenda dan keterangan hilang; nyala lagi membuat layer baru", () => {
  const r = rakit(KONFIG);
  r.tombol.picu("click");
  r.tombol.picu("click");
  assert.equal(r.dipasang.size, 0);
  assert.equal(r.tombol.getAttribute("aria-pressed"), "false");
  assert.equal(r.info.hidden, true);
  assert.equal(r.wadahLegenda.children.length, 0);
  r.tombol.picu("click");
  assert.equal(r.dibuat.length, 2);
  assert.equal(r.dipasang.size, 1);
});

test("KRB: pane sendiri di atas tile pane, opasitas penuh, kelas peredup basemap menyala dan mati bersama layer", () => {
  const r = rakit(KONFIG);
  assert.equal(r.kelas.has("krb-aktif"), false);
  r.tombol.picu("click");
  assert.equal(r.panes.krb, r.pane, "pane krb dibuat");
  assert.equal(r.pane.style.zIndex, "250", "di atas tile pane (200), di bawah overlay dan marker");
  assert.equal(r.dibuat[0].opsi.pane, "krb");
  assert.equal(r.dibuat[0].opsi.opacity, 1, "opasitas penuh");
  assert.equal(r.kelas.has("krb-aktif"), true);
  r.tombol.picu("click");
  assert.equal(r.kelas.has("krb-aktif"), false);
  r.tombol.picu("click");
  assert.equal(r.dibuat.length, 2);
  assert.equal(r.kelas.has("krb-aktif"), true, "pane dipakai ulang, kelas menyala lagi");
});

test("KRB: tidak ada filter, hue, atau opasitas yang diterapkan ke pane KRB (warna layer = legenda resmi)", () => {
  const semua = ["style.css", "tokens.css", "tipografi.css"].map(baca).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of semua.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim();
    if (/leaflet-krb-pane|#krb\b|\.kontrol-krb__legenda/.test(sel)) {
      assert.doesNotMatch(m[2], /filter|hue-rotate|opacity|mix-blend|backdrop/, `${sel} tidak boleh mengubah warna KRB`);
    }
    // Filter yang melibatkan .krb-aktif hanya boleh di tile pane (basemap), tidak di pane atau layer KRB.
    if (/krb-aktif/.test(sel) && /filter|opacity/.test(m[2])) {
      assert.match(sel, /\.leaflet-tile-pane$/, `${sel} harus berakhir di tile pane`);
    }
  }
  const kode = baca("krb.js").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(kode, /hue|filter|setOpacity|style\.opacity|mixBlend/i);
  assert.ok(!Krb.buatOpsiWms(KONFIG).className, "tanpa className pada layer");
});

test("legenda KRB: berjudul, satu kalimat pengantar jujur, atribusi satu kali, tanpa arti kode", () => {
  const html = baca("index.html");
  const kartu = /<div id="krb-info"[\s\S]*?<div id="krb-legenda"[^>]*><\/div>/.exec(html);
  assert.ok(kartu, "kartu KRB tidak ditemukan");
  assert.match(kartu[0], /<h2 id="krb-judul" class="kontrol-krb__judul t-label">Kawasan Rawan Bencana gunung api<\/h2>/);
  assert.match(kartu[0], /role="group" aria-labelledby="krb-judul"/);
  assert.match(kartu[0], /Arti kode dan warna mengikuti legenda resmi layer\. LOKA tidak menafsirkannya ulang\./);
  assert.equal((kartu[0].match(/MAGMA Indonesia, PVMBG/g) || []).length, 1, "atribusi tidak diduplikasi");
  assert.doesNotMatch(kartu[0], /\b0[67]0[1-3]\b/, "arti tiap kode tidak ditulis: arti resminya belum kita miliki");
  const css = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const info = /\.kontrol-krb__info \{([^}]*)\}/.exec(css)[1];
  assert.match(info, /padding:\s*var\(--jarak-16\)/);
  assert.match(info, /gap:\s*var\(--jarak-8\)/, "jarak antar isi konsisten");
  assert.match(info, /border-radius:\s*var\(--radius-16\)/);
  assert.match(css, /\.kontrol-krb__legenda img \{[^}]*max-width:\s*100%/, "gambar legenda tidak meluber");
  assert.doesNotMatch(css.match(/\.kontrol-krb__legenda img \{[^}]*\}/)[0], /(?<![-\w])width:/, "gambar legenda tidak diperbesar");
});

test("label legenda level tidak terpecah: nowrap, jumlah 12/16 tetap, lebar nama cukup", () => {
  const css = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(/\.legenda__nama \{([^}]*)\}/.exec(css)[1], /white-space:\s*nowrap/);
  assert.match(/\.legenda__jumlah \{([^}]*)\}/.exec(css)[1], /white-space:\s*nowrap/);
  const tipo = baca("tipografi.css").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(/\.t-catatan-tetap \{([^}]*)\}/.exec(tipo)[1], /font-size:\s*0\.75rem;\s*line-height:\s*1rem/);
  assert.doesNotMatch(tipo.slice(tipo.indexOf("@media (min-width: 768px)")), /\.t-catatan-tetap/, "tidak ikut membesar di 768+");
  // Anggaran lebar di popover 272 (diukur di Edge: "Level II (Waspada)" 14/16 w600 = 123 px, "127 gunung" 12/16 = sekitar 64 px).
  // 272 - padding panel 16 - padding baris 16 - tile 32 - jarak 8 - jarak 8 = 192, tersisa 192 - 64 = 128 >= 123.
  const tersedia = 272 - 2 * 8 - 2 * 8 - 32 - 8 - 8 - 64;
  assert.ok(tersedia >= 123, `lebar nama ${tersedia} harus muat 123`);
  assert.match(/\.legenda__panel \{([^}]*)\}/.exec(css)[1], /width:\s*272px/);
});

test("legenda gagal dimuat: gambar dibuang tanpa pesan", () => {
  const r = rakit(KONFIG);
  r.tombol.picu("click");
  r.wadahLegenda.children[0].picu("error");
  assert.equal(r.wadahLegenda.children.length, 0);
  assert.equal(r.dipasang.size, 1, "layer tetap menyala");
});

test("muatKonfigurasi: gagal atau bentuk salah menghasilkan null tanpa error", async () => {
  const jawab = (ok, isi) => async () => ({ ok, json: async () => isi });
  assert.deepEqual(await Krb.muatKonfigurasi(jawab(true, KONFIG)), KONFIG);
  assert.equal(await Krb.muatKonfigurasi(jawab(true, { krb: null })), null);
  assert.equal(await Krb.muatKonfigurasi(jawab(false, KONFIG)), null);
  assert.equal(await Krb.muatKonfigurasi(async () => { throw new Error("putus"); }), null);
});

// ---- aturan berkas ----

test("krb.js dimuat dari index.html tanpa skrip inline, tanpa innerHTML, tanpa localStorage", () => {
  const html = baca("index.html");
  assert.match(html, /<script src="\/krb\.js"><\/script>/);
  assert.equal([...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>/g)].length, 0);
  const kode = baca("krb.js").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(kode, /innerHTML|outerHTML|insertAdjacentHTML|localStorage|sessionStorage|setInterval|GetFeatureInfo/);
  assert.match(html, /id="krb-tombol"[^>]*aria-pressed="false"[^>]*aria-label="Layer KRB gunung api"/);
  assert.match(html, /Layer KRB: MAGMA Indonesia, PVMBG\. Bukan kanal peringatan resmi PVMBG\./);
});

test("sw.js: krb.js di shell, versi 14, tile WMS dan /api/konfigurasi tidak di-cache", () => {
  assert.ok(Number(SW.VERSI) >= 14, "versi service worker harus naik");
  assert.ok(SW.ASET_SHELL.includes("/krb.js"));
  const asal = "https://loka.contoh.invalid";
  const p = (url) => SW.pilihStrategi({ method: "GET", url, mode: "no-cors", asal });
  assert.equal(p(asal + "/api/konfigurasi"), null);
  assert.equal(p("https://contoh.invalid/wms?service=WMS&request=GetMap"), null);
});

test("nama layer asli tidak ada di repo: .env.example hanya placeholder, tidak ada nilai lain di berkas", () => {
  assert.match(fs.readFileSync(path.join(ROOT, ".env.example"), "utf8"), /^KRB_LAYER_NAMA=workspace:nama_layer\r?$/m);
  const boleh = new Set(["", "workspace:nama_layer"]);
  const periksa = (folder) => {
    for (const e of fs.readdirSync(folder, { withFileTypes: true })) {
      if (["node_modules", ".git", "data", "fonts"].includes(e.name)) continue;
      const p = path.join(folder, e.name);
      if (e.isDirectory()) periksa(p);
      else if (/\.(js|html|css|md|json|example)$/.test(e.name) && p !== __filename) {
        const isi = fs.readFileSync(p, "utf8");
        for (const m of isi.matchAll(/KRB_LAYER_NAMA\s*=\s*([^\s"'`]*)/g)) {
          assert.ok(boleh.has(m[1]), `${path.relative(ROOT, p)} memuat nilai KRB_LAYER_NAMA selain placeholder`);
        }
      }
    }
  };
  for (const f of ["public", "src", "test", "docs"]) if (fs.existsSync(path.join(ROOT, f))) periksa(path.join(ROOT, f));
});
