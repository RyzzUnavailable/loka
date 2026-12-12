// Tes tooltip tombol ikon (public/tooltip.js, index.html, style.css, sw.js).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const Tooltip = require("../public/tooltip.js");
const SW = require("../public/sw.js");

const PUBLIC = path.join(__dirname, "..", "public");
const baca = (nama) => fs.readFileSync(path.join(PUBLIC, nama), "utf8");
const tanpaKomentar = (kode) => kode.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((b) => !b.trim().startsWith("//")).join("\n");

const VP = { width: 360, height: 800 };
const TIP = { width: 120, height: 32 };
const kotak = (left, top, width = 48, height = 48) => ({ left, top, width, height });

test("hitungPosisi: sisi utama dipakai kalau muat, jarak 8, terpusat", () => {
  const p = Tooltip.hitungPosisi(kotak(200, 400), TIP, VP, "atas");
  assert.equal(p.sisi, "atas");
  assert.equal(p.y, 400 - 8 - 32);
  assert.equal(p.x, 200 + 24 - 60);
  assert.equal(Tooltip.hitungPosisi(kotak(200, 400), TIP, VP, "bawah").y, 448 + 8);
  const kiri = Tooltip.hitungPosisi(kotak(200, 400), TIP, VP, "kiri");
  assert.deepEqual([kiri.sisi, kiri.x, kiri.y], ["kiri", 200 - 8 - 120, 400 + 24 - 16]);
  const kanan = Tooltip.hitungPosisi(kotak(100, 400), TIP, VP, "kanan");
  assert.deepEqual([kanan.sisi, kanan.x], ["kanan", 156]);
});

test("hitungPosisi: tidak muat, balik ke sisi seberang, lalu sisi lain", () => {
  assert.equal(Tooltip.hitungPosisi(kotak(100, 16), TIP, VP, "atas").sisi, "bawah");
  assert.equal(Tooltip.hitungPosisi(kotak(100, 740), TIP, VP, "bawah").sisi, "atas");
  assert.equal(Tooltip.hitungPosisi(kotak(16, 400), TIP, VP, "kiri").sisi, "kanan");
  // Utama dan seberang sama-sama tidak muat (viewport sempit): pindah ke sisi lain.
  const sempit = { width: 360, height: 60 };
  const p = Tooltip.hitungPosisi(kotak(150, 6, 48, 48), TIP, sempit, "atas");
  assert.ok(p.sisi === "kiri" || p.sisi === "kanan");
  // Tidak ada yang muat: tetap sisi utama.
  const kecil = { width: 100, height: 60 };
  assert.equal(Tooltip.hitungPosisi(kotak(26, 6, 48, 48), { width: 200, height: 56 }, kecil, "atas").sisi, "atas");
});

test("hitungPosisi: digeser supaya tidak keluar viewport (margin 8)", () => {
  const kiriLayar = Tooltip.hitungPosisi(kotak(0, 400), TIP, VP, "atas");
  assert.equal(kiriLayar.x, 8);
  const kananLayar = Tooltip.hitungPosisi(kotak(312, 400), TIP, VP, "bawah");
  assert.equal(kananLayar.x, 360 - 8 - 120);
  const atasLayar = Tooltip.hitungPosisi(kotak(300, 0), TIP, VP, "kiri");
  assert.equal(atasLayar.y, 8);
  const bawahLayar = Tooltip.hitungPosisi(kotak(300, 760), TIP, VP, "kiri");
  assert.equal(bawahLayar.y, 800 - 8 - 32);
  for (const p of [kiriLayar, kananLayar, atasLayar, bawahLayar]) {
    assert.ok(p.x >= 8 && p.y >= 8 && p.x + 120 <= 352 && p.y + 32 <= 792);
  }
  assert.equal(Tooltip.hitungPosisi(kotak(100, 400), TIP, VP, "ngawur").sisi, "atas", "sisi tidak dikenal jatuh ke atas");
});

test("teksTombol: data-tip, atau aria-label kalau kosong", () => {
  const el = (a) => ({ getAttribute: (k) => (k in a ? a[k] : null) });
  assert.equal(Tooltip.teksTombol(el({ "data-tip": "Menu", "aria-label": "Buka menu" })), "Menu");
  assert.equal(Tooltip.teksTombol(el({ "data-tip": "", "aria-label": "Tampilkan panel gunung" })), "Tampilkan panel gunung");
  assert.equal(Tooltip.teksTombol(el({})), "");
});

test("tooltip.js: tanpa innerHTML, tanpa storage, tanpa jaringan, tanpa em-dash", () => {
  const mentah = baca("tooltip.js");
  const kode = tanpaKomentar(mentah);
  assert.doesNotMatch(kode, /\binnerHTML\b|\bouterHTML\b|insertAdjacentHTML|document\.write|\beval\s*\(/);
  assert.doesNotMatch(kode, /localStorage|sessionStorage|indexedDB|document\.cookie|\bfetch\s*\(|XMLHttpRequest|sendBeacon/);
  assert.ok(!mentah.includes(String.fromCharCode(0x2014)));
  assert.match(kode, /role.{0,6}tooltip/);
  assert.match(mentah, /\r\n/, "CRLF");
});

test("index.html: setiap tombol ikon punya data-tip atau aria-label, tooltip.js dimuat sebelum app.js", () => {
  const html = baca("index.html");
  // Tombol ikon = tombol tanpa teks kelihatan (setelah <svg> dan tag dibuang). Scrim tidak terlihat.
  const tombol = [...html.matchAll(/(<button\b[^>]*>)([\s\S]*?)<\/button>/g)]
    .filter((m) => !/scrim/.test(m[1]))
    .filter((m) => m[2].replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]*>/g, "").trim() === "");
  assert.ok(tombol.length >= 8, "pemindai harus menemukan tombol ikon");
  for (const m of tombol) {
    assert.match(m[1], /aria-label="[^"]+"/, `tombol ikon tanpa aria-label: ${m[1]}`);
    assert.match(m[1], /data-tip="/, `tombol ikon tanpa data-tip: ${m[1]}`);
  }
  const tip = (id) => new RegExp(`<button id="${id}"[^>]*data-tip="([^"]*)"`).exec(html);
  assert.equal(tip("zoom-masuk")[1], "Perbesar peta");
  assert.equal(tip("zoom-keluar")[1], "Perkecil peta");
  assert.equal(tip("lokasiku-tombol")[1], "Lokasi kamu");
  assert.equal(tip("krb-tombol")[1], "Layer KRB gunung api: nyalakan atau matikan");
  assert.equal(tip("tombol-menu")[1], "Menu");
  assert.equal(tip("legenda-chip")[1], "Legenda level aktivitas");
  assert.equal(tip("legenda-tutup")[1], "Tutup");
  assert.equal(tip("panel-ciut")[1], "", "tombol ciutkan panel ikut aria-label dinamis");
  assert.doesNotMatch(html, /id="panel-toggle"/, "tombol melayang lama sudah tidak ada");
  assert.ok(html.indexOf('src="tooltip.js"') > html.indexOf('src="sheet.js"') && html.indexOf('src="tooltip.js"') < html.indexOf('src="app.js"'));
  assert.doesNotMatch(html, /aria-describedby="tooltip/, "tidak ada pembacaan ganda");
});

test("sheet.js dan menu.js: tombol tutup, bagikan, kembali punya data-tip", () => {
  const sheet = baca("sheet.js");
  assert.match(sheet, /setAttribute\("data-tip", nama === "tutup" \? "Tutup" : "Bagikan status"\)/);
  assert.match(sheet, /setAttribute\("data-tip", "Kembali ke daftar"\)/);
  assert.match(baca("menu.js"), /setAttribute\("data-tip", "Tutup"\)/);
});

test("style.css: gaya tooltip satu sumber, reduced motion, tanpa panah, token layer", () => {
  const css = baca("style.css");
  const blok = css.slice(css.indexOf(".tooltip-tombol,"));
  assert.match(blok, /\.tooltip-tombol,\s*\.tooltip-lokasi\s*\{[^}]*min-height:\s*var\(--jarak-32\)[^}]*max-width:\s*240px[^}]*background:\s*var\(--warna-zaitun-900\)[^}]*color:\s*var\(--warna-zaitun-50\)[^}]*border-radius:\s*var\(--radius-8\)[^}]*box-shadow:\s*var\(--bayang-1\)/);
  assert.match(blok, /padding:\s*0 var\(--jarak-16\)/);
  assert.match(blok, /\.tooltip-lokasi::before\s*\{\s*display:\s*none/);
  assert.match(blok, /z-index:\s*var\(--z-dialog\)/);
  assert.match(blok, /transition:\s*opacity var\(--gerak-tekan\)[^;]*transform var\(--gerak-tekan\)/);
  assert.match(blok, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.tooltip-tombol\s*\{\s*transition:\s*none/);
  assert.match(blok, /-webkit-touch-callout:\s*none/);
  assert.equal(css.match(/\.tooltip-lokasi\s*\{/g).length, 1 + 1, "gaya dasar bersama + satu tambahan Leaflet");
  assert.match(baca("app.js"), /className: "tooltip-lokasi t-kecil"/);
});

test("sw.js: tooltip.js ada di shell dan versi naik ke 14", () => {
  assert.ok(SW.ASET_SHELL.includes("/tooltip.js"));
  assert.ok(Number(SW.VERSI) >= 14, "versi service worker harus naik");
});
