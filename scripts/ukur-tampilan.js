#!/usr/bin/env node
// LOKA - ukur tampilan: buka aplikasi di Chrome headless lewat CDP, ukur komponen utama (piksel CSS),
// lalu cek tabrakan, kelipatan 8, scroll dokumen, teks meluber, dan area ketuk di bawah 48.
//
//   node scripts/ukur-tampilan.js
//   node scripts/ukur-tampilan.js --viewports "390x844" --aksi krb-nyala --inset "47,0,34,0"
//   node scripts/ukur-tampilan.js --rinci                 (semua angka dalam JSON)
//   node scripts/ukur-tampilan.js --kontras "#414833,#fff" (rasio WCAG dua warna, tanpa Chrome)
//
// Aksi: default, krb-nyala, sheet-detail, menu-terbuka, legenda-terbuka, cari-hp-terbuka
// (cari-hp-terbuka juga mencetak jarak di dalam layar cari HP dan memeriksa jarak 16 ke tepi kartu).
// Kode keluar 1 kalau ada pelanggaran, 2 kalau alat gagal jalan.
//
// Hanya untuk pengembangan. Alat ini menyalakan server mode arsip sendiri (node server.js --arsip)
// di port bebas, bukan 3000, dan menghentikannya di akhir. Mode arsip tidak login dan tidak memanggil MAGMA.
// Perlu Chrome terpasang (atau set CHROME_PATH). Tanpa paket npm tambahan.

"use strict";

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const M = require("./lib/ukur-murni");

const ROOT = path.join(__dirname, "..");
const MAKS_BARIS = 40;

// Pasangan komponen yang memang boleh beririsan (isi sama-sama di dalam satu wadah morph, dsb).
// Tiap entri harus punya alasan.
const TABRAKAN_DIIZINKAN = [];
// Nilai yang sudah disepakati bukan kelipatan 8: [komponen, properti] -> alasan.
const KELIPATAN_DIIZINKAN = {
  "cari-hp.h": "tinggi mengikuti area peta (layar dikurangi strip sumber, margin 16 atas dan bawah), bukan angka tetap",
};
// Area ketuk di bawah 48 yang diizinkan desain: nama elemen -> alasan.
const KETUK_DIIZINKAN = {};

// ---- Pengukuran di dalam halaman (dijalankan Chrome) ----
const UKUR_DI_HALAMAN = `(() => {
  const DAFTAR = [
    ["plakat", ".plakat"], ["tombol-cari", "#cari-hp-buka"], ["legenda", "#legenda"],
    ["zoom", ".kontrol-zoom"], ["lokasiku", ".kontrol-lokasiku"], ["krb-tombol", "#krb-tombol"],
    ["krb-info-tombol", "#krb-legenda-tombol"], ["krb-kartu", "#krb-info"], ["menu-utilitas", "#menu-utilitas"],
    ["menu-fitur", ".bar-fitur"], ["pita-data", "#info-baris"], ["strip", ".strip"],
    ["sheet-gunung", "#sheet-gunung"], ["sheet-lisensi", "#sheet-lisensi"], ["sheet-segera", "#sheet-segera"],
    ["dialog-hapus", "#dialog-hapus"], ["petunjuk-titik", "#petunjuk-titik"], ["toast", "#toast"],
  ];
  // Layar cari HP terbuka menutupi semua yang lain (jendela modal): hanya kartunya yang diukur.
  const cariTerbuka = !!document.querySelector('#cari-hp[data-buka="true"]');
  if (cariTerbuka) DAFTAR.splice(0, DAFTAR.length, ["cari-hp", "#cari-hp"]);
  const nyata = (el) => {
    if (!el || el.hidden || el.closest("[hidden]")) return null;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return null;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? r : null;
  };
  const nama = (el) => el.id ? "#" + el.id : el.tagName.toLowerCase() + "." + String(el.className || "").split(" ")[0];
  const kotakKetuk = (el, r) => {
    let x1 = r.left, y1 = r.top, x2 = r.right, y2 = r.bottom;
    for (const p of ["::before", "::after"]) {
      const c = getComputedStyle(el, p);
      if (c.content === "none" || c.position !== "absolute") continue;
      const w = parseFloat(c.width), h = parseFloat(c.height), t = parseFloat(c.top), l = parseFloat(c.left);
      if (![w, h, t, l].every(Number.isFinite)) continue;
      const bx = r.left + (parseFloat(getComputedStyle(el).borderLeftWidth) || 0) + l;
      const by = r.top + (parseFloat(getComputedStyle(el).borderTopWidth) || 0) + t;
      x1 = Math.min(x1, bx); y1 = Math.min(y1, by); x2 = Math.max(x2, bx + w); y2 = Math.max(y2, by + h);
    }
    return { w: x2 - x1, h: y2 - y1 };
  };
  const hasil = [];
  const sudah = new Set();
  for (const [n, sel] of DAFTAR) {
    const el = document.querySelector(sel);
    const r = nyata(el);
    if (!r) continue;
    const ketuk = [], luber = [];
    const kandidat = [el, ...el.querySelectorAll("*")];
    for (const k of kandidat) {
      const rk = k === el ? r : nyata(k);
      if (!rk) continue;
      if (k.matches("button, a[href], [role=button], input, select, textarea, [role=option]") && !sudah.has(k) && !k.closest("[inert]")) {
        sudah.add(k);
        const kt = kotakKetuk(k, rk);
        ketuk.push({ el: nama(k), w: Math.round(kt.w * 100) / 100, h: Math.round(kt.h * 100) / 100 });
      }
      const ox = getComputedStyle(k).overflowX;
      if (k.scrollWidth > k.clientWidth + 1 && k.clientWidth > 1 && !k.querySelector("[inert]") && ox !== "auto" && ox !== "scroll" && getComputedStyle(k).textOverflow !== "ellipsis" && k.textContent.trim() && !k.closest("svg")) {
        luber.push({ el: nama(k), scroll: k.scrollWidth, klien: k.clientWidth });
      }
    }
    hasil.push({ nama: n, x: r.left, y: r.top, w: r.width, h: r.height, ketuk, luber: luber.slice(0, 5) });
  }
  let cariHp = null;
  if (cariTerbuka) {
    const kotak = (sel) => {
      const e = document.querySelector(sel);
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height };
    };
    cariHp = {
      kartu: kotak("#cari-hp"), baris: kotak(".cari-hp__baris"), kolom: kotak("#cari-hp .panel-cari"),
      tutup: kotak("#cari-hp-tutup"), kepala: kotak("#cari-hp .panel-gunung__kepala"),
      judul: kotak("#cari-hp-judul"), jumlah: kotak("#cari-hp-jumlah"), daftar: kotak("#cari-hp-daftar"),
    };
  }
  return {
    cariHp,
    innerW: innerWidth, innerH: innerHeight,
    scrollH: document.documentElement.scrollHeight, scrollW: document.documentElement.scrollWidth,
    komponen: hasil,
  };
})()`;

// ---- Pemeriksaan (fungsi murni di atas data ukur) ----
function periksa(ukur, rinciKelipatan = true) {
  const masalah = [];
  const k = ukur.komponen;
  const bulat = (n) => Math.round(n * 100) / 100;

  for (let i = 0; i < k.length; i++) {
    for (let j = i + 1; j < k.length; j++) {
      const a = k[i], b = k[j];
      const ir = M.irisan(a, b);
      if (ir && !TABRAKAN_DIIZINKAN.some(([p, q]) => (p === a.nama && q === b.nama) || (p === b.nama && q === a.nama))) {
        masalah.push({ jenis: "tabrakan", teks: a.nama + " x " + b.nama + ": irisan " + bulat(ir.w) + "x" + bulat(ir.h) });
      }
    }
  }
  if (rinciKelipatan) {
    for (const c of k) {
      const letak = M.letakSesuai(c, ukur.innerW, ukur.innerH, ukur.inset, k);
      const cek = [["x", letak.x, c.x], ["y", letak.y, c.y]];
      for (const [p, ok, v] of cek) if (!ok && !KELIPATAN_DIIZINKAN[c.nama + "." + p]) masalah.push({ jenis: "kelipatan8", teks: c.nama + "." + p + " = " + bulat(v) + " (jarak ke tepi bukan kelipatan 8)" });
      const ukuran = M.ukuranSesuai(c, ukur.innerW, ukur.innerH);
      for (const p of ["w", "h"]) {
        // Pengecualian: garis 1px (tinggi 49 = 48 + 1), lebar penuh layar, dan komponen yang membentang di antara jarak tepi kelipatan 8.
        if (ukuran[p] || KELIPATAN_DIIZINKAN[c.nama + "." + p]) continue;
        if (p === "w" && Math.abs(c.w - ukur.innerW) < 0.01) continue;
        masalah.push({ jenis: "kelipatan8", teks: c.nama + "." + p + " = " + bulat(c[p]) });
      }
    }
    for (let i = 0; i < k.length; i++) {
      for (let j = i + 1; j < k.length; j++) {
        const g = M.jarakAntar(k[i], k[j]);
        if (g && g.jarak > 0.01 && g.jarak < 48 && !M.kelipatan8(g.jarak)) {
          masalah.push({ jenis: "jarak", teks: "jarak " + k[i].nama + " ke " + k[j].nama + " (" + g.sumbu + ") = " + bulat(g.jarak) });
        }
      }
    }
  }
  if (ukur.cariHp) {
    for (const m of M.periksaCariHp(ukur.cariHp)) masalah.push({ jenis: "cari-hp", teks: m });
  }
  if (ukur.scrollH > ukur.innerH) masalah.push({ jenis: "scroll", teks: "scrollHeight " + ukur.scrollH + " > innerHeight " + ukur.innerH });
  if (ukur.scrollW > ukur.innerW) masalah.push({ jenis: "scroll", teks: "scrollWidth " + ukur.scrollW + " > innerWidth " + ukur.innerW });
  for (const c of k) {
    for (const l of c.luber) masalah.push({ jenis: "luber", teks: c.nama + " " + l.el + ": scrollWidth " + l.scroll + " > clientWidth " + l.klien });
    for (const t of c.ketuk) {
      if ((t.w < 47.99 || t.h < 47.99) && !KETUK_DIIZINKAN[t.el]) masalah.push({ jenis: "ketuk", teks: c.nama + " " + t.el + ": area ketuk " + bulat(t.w) + "x" + bulat(t.h) });
    }
  }
  return masalah;
}

// ---- Server arsip ----
function portBebas() {
  return new Promise((ok, gagal) => {
    const s = net.createServer();
    s.once("error", gagal);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => ok(port));
    });
  });
}

async function nyalakanServer() {
  const port = await portBebas();
  const anak = spawn(process.execPath, ["server.js", "--arsip"], {
    cwd: ROOT, env: { ...process.env, PORT: String(port) }, stdio: ["ignore", "pipe", "pipe"],
  });
  await new Promise((ok, gagal) => {
    const timer = setTimeout(() => gagal(new Error("server arsip tidak siap dalam 15 detik")), 15000);
    anak.stdout.on("data", (d) => { if (String(d).includes("LOKA jalan di")) { clearTimeout(timer); ok(); } });
    anak.once("exit", (kode) => { clearTimeout(timer); gagal(new Error("server arsip berhenti (kode " + kode + ")")); });
  });
  return { port, anak };
}

// ---- Chrome dan CDP ----
function cariChrome() {
  const calon = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);
  const ada = calon.find((p) => fs.existsSync(p));
  if (!ada) throw new Error("Chrome tidak ditemukan. Set CHROME_PATH ke chrome.exe.");
  return ada;
}

async function nyalakanChrome() {
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), "loka-ukur-"));
  const anak = spawn(cariChrome(), [
    "--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + profil,
    "--no-first-run", "--no-default-browser-check", "--disable-gpu", "--hide-scrollbars", "about:blank",
  ], { stdio: "ignore" });
  const berkasPort = path.join(profil, "DevToolsActivePort");
  const mulai = Date.now();
  while (!fs.existsSync(berkasPort)) {
    if (Date.now() - mulai > 15000) throw new Error("Chrome tidak siap dalam 15 detik");
    await new Promise((r) => setTimeout(r, 100));
  }
  const [port, jalur] = fs.readFileSync(berkasPort, "utf8").trim().split(/\r?\n/);
  const ws = new WebSocket("ws://127.0.0.1:" + port + jalur);
  await new Promise((ok, gagal) => { ws.onopen = ok; ws.onerror = () => gagal(new Error("gagal tersambung ke Chrome")); });
  let nomor = 0;
  const menunggu = new Map();
  ws.onmessage = (e) => {
    const p = JSON.parse(e.data);
    if (p.id && menunggu.has(p.id)) {
      const { ok, gagal } = menunggu.get(p.id);
      menunggu.delete(p.id);
      p.error ? gagal(new Error(p.error.message)) : ok(p.result);
    }
  };
  const kirim = (method, params = {}, sessionId) => new Promise((ok, gagal) => {
    const id = ++nomor;
    menunggu.set(id, { ok, gagal });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
  const tutup = async () => {
    try { await kirim("Browser.close"); } catch { /* sudah tutup */ }
    try { ws.close(); } catch { /* abaikan */ }
    await new Promise((r) => setTimeout(r, 300));
    if (anak.exitCode === null) anak.kill();
    try { fs.rmSync(profil, { recursive: true, force: true }); } catch { /* profil masih dikunci, biarkan di temp */ }
  };
  return { kirim, tutup };
}

const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

async function jalankanAksi(evalJs, aksi) {
  const klik = (sel) => evalJs("(() => { const e = document.querySelector(" + JSON.stringify(sel) + "); if (!e || e.hidden || e.closest('[hidden]')) return false; e.click(); return true; })()");
  if (aksi === "default") return null;
  if (aksi === "krb-nyala") {
    if (!(await klik("#krb-tombol"))) return "layer KRB tidak tersedia (alamat WMS belum ada di konfigurasi), aksi dilewati";
    await tidur(900);
  } else if (aksi === "menu-terbuka") {
    if (!(await klik("#tombol-menu"))) return "tombol menu tidak ada, aksi dilewati";
    await tidur(600);
  } else if (aksi === "legenda-terbuka") {
    if (!(await klik("#legenda-chip"))) return "legenda belum tampil, aksi dilewati";
    await tidur(600);
  } else if (aksi === "cari-hp-terbuka") {
    if (!(await klik("#cari-hp-buka"))) return "tombol cari HP tidak ada, aksi dilewati";
    await tidur(800);
  } else if (aksi === "sheet-detail") {
    await klik("#cari-hp-buka");
    await tidur(500);
    let ok = await klik("#cari-hp-daftar [role=option]");
    if (!ok) ok = await klik(".panel-baris");
    if (!ok) return "tidak ada baris gunung untuk dibuka, aksi dilewati";
    await tidur(1000);
  }
  return null;
}

async function ukurSatu(chrome, port, vp, aksi, inset) {
  const { targetId } = await chrome.kirim("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await chrome.kirim("Target.attachToTarget", { targetId, flatten: true });
  const kirim = (m, p) => chrome.kirim(m, p, sessionId);
  const evalJs = async (ekspresi) => {
    const r = await kirim("Runtime.evaluate", { expression: ekspresi, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error("galat di halaman: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };
  try {
    await kirim("Page.enable");
    await kirim("Emulation.setDeviceMetricsOverride", { width: vp.w, height: vp.h, deviceScaleFactor: 1, mobile: true });
    if (inset.atas || inset.kanan || inset.bawah || inset.kiri) {
      await kirim("Emulation.setSafeAreaInsetsOverride", { insets: { top: inset.atas, right: inset.kanan, bottom: inset.bawah, left: inset.kiri } });
    }
    await kirim("Page.navigate", { url: "http://127.0.0.1:" + port + "/" });
    let siap = false;
    for (let i = 0; i < 100 && !siap; i++) {
      await tidur(150);
      try { siap = await evalJs("document.readyState === 'complete' && !!document.getElementById('legenda') && !document.getElementById('legenda').hidden"); } catch { /* halaman belum siap */ }
    }
    await tidur(500);
    const catatan = [];
    if (!siap) catatan.push("data gunung belum tampil dalam 15 detik, ukuran bisa belum lengkap");
    const lewat = await jalankanAksi(evalJs, aksi);
    if (lewat) catatan.push(lewat);
    const ukur = await evalJs(UKUR_DI_HALAMAN);
    ukur.inset = inset;
    return { ukur, catatan };
  } finally {
    try { await chrome.kirim("Target.closeTarget", { targetId }); } catch { /* abaikan */ }
  }
}

// ---- Utama ----
async function utama() {
  let opsi;
  try { opsi = M.bacaArgumen(process.argv.slice(2)); } catch (e) { console.error(e.message); return 2; }

  if (opsi.kontras) {
    const [a, b] = opsi.kontras.split(",").map((s) => M.bacaWarna(s));
    if (!a || !b) { console.error('--kontras butuh dua warna, contoh "#414833,#fff" atau "oklch(40% 0.05 120),#fff"'); return 2; }
    const r = M.rasioKontras(a, b);
    console.log("rasio " + r.toFixed(2) + ":1  teks biasa 4.5 " + (r >= 4.5 ? "lolos" : "gagal") + ", elemen UI dan teks besar 3 " + (r >= 3 ? "lolos" : "gagal"));
    return r >= 3 ? 0 : 1;
  }

  let server = null, chrome = null, kode = 0;
  const hasilSemua = [];
  const baris = [];
  try {
    server = await nyalakanServer();
    chrome = await nyalakanChrome();
    for (const vp of opsi.viewports) {
      const label = vp.w + "x" + vp.h + " " + opsi.aksi;
      let r;
      try { r = await ukurSatu(chrome, server.port, vp, opsi.aksi, opsi.inset); } catch (e) { baris.push(label + ": GAGAL UKUR, " + e.message); kode = 2; continue; }
      const masalah = periksa(r.ukur);
      hasilSemua.push({ viewport: vp, aksi: opsi.aksi, inset: opsi.inset, catatan: r.catatan, ukur: r.ukur, masalah });
      for (const c of r.catatan) baris.push(label + " catatan: " + c);
      if (r.ukur.cariHp) baris.push(label + " jarak: " + M.ringkasCariHp(r.ukur.cariHp));
      for (const m of masalah) baris.push(label + " [" + m.jenis + "] " + m.teks);
      baris.push(label + ": " + (masalah.length ? masalah.length + " masalah" : "OK") + " (" + r.ukur.komponen.length + " komponen)");
      if (masalah.length && kode === 0) kode = 1;
    }
  } catch (e) {
    console.error("ukur-tampilan gagal: " + e.message);
    kode = 2;
  } finally {
    if (chrome) await chrome.tutup();
    if (server && server.anak.exitCode === null) server.anak.kill();
  }

  if (opsi.rinci) {
    console.log(JSON.stringify(hasilSemua, null, 2));
  } else {
    // Ringkasan viewport (baris yang diakhiri "OK" atau "N masalah") selalu dicetak, baris masalah dipangkas.
    const ringkasan = baris.filter((b) => /: (OK|\d+ masalah) \(|GAGAL UKUR/.test(b));
    const rinciMasalah = baris.filter((b) => !ringkasan.includes(b));
    const jatah = Math.max(0, MAKS_BARIS - ringkasan.length - 1);
    const tampil = rinciMasalah.slice(0, jatah);
    for (const b of tampil) console.log(b);
    if (rinciMasalah.length > tampil.length) console.log("... " + (rinciMasalah.length - tampil.length) + " baris lagi, pakai --rinci atau persempit --viewports");
    for (const b of ringkasan) console.log(b);
  }
  return kode;
}

if (require.main === module) {
  utama().then((k) => process.exit(k), (e) => { console.error(e); process.exit(2); });
}

module.exports = { periksa };
