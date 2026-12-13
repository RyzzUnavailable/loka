#!/usr/bin/env node
// LOKA - ukur tampilan: buka aplikasi di Chrome headless lewat CDP, ukur komponen utama (piksel CSS),
// lalu cek tabrakan, kelipatan 8, scroll dokumen, teks meluber, dan area ketuk di bawah 48.
//
//   node scripts/ukur-tampilan.js
//   node scripts/ukur-tampilan.js --viewports "390x844" --aksi krb-nyala --inset "47,0,34,0"
//   node scripts/ukur-tampilan.js --rinci                 (semua angka dalam JSON)
//   node scripts/ukur-tampilan.js --kontras "#414833,#fff" (rasio WCAG dua warna, tanpa Chrome)
//
// Aksi: pijak, pijak-kata-siapa, segera-pijak, kata-siapa-menu, kata-siapa, kata-siapa-awal-pc (keadaan awal dengan mouse), kata-siapa-hasil, kata-siapa-pc, kata-siapa-level, kata-siapa-nama, kata-siapa-elevasi, kata-siapa-provinsi, kata-siapa-terdekat, kata-siapa-terdekat-pc (titik manual palsu), kata-siapa-banding, -terendah, -pulau, -jumlah, -waktu, -takdikenal, -contoh, -kosong, -tanpatitik (terdekat tanpa titik lokasi), default, krb-nyala, sheet-detail, menu-terbuka, legenda-terbuka, cari-hp-terbuka, panel-pc, panel-tablet,
// legenda-pc dan legenda-pc-panel (mouse; legenda dibuka saat kartu gunung ciut atau terbuka, mencetak irisannya)
// (panel-pc dan panel-tablet membuka panel gunung dan mencetak tabel letak kolom cari, judul, jumlah, grup, tile,
// scrollbar, dan margin tinta judul/jumlah. panel-pc memakai mouse, panel-tablet memakai sentuh.)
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
const T = require("./lib/ukur-teks");

const ROOT = path.join(__dirname, "..");
const MAKS_BARIS = 40;

// Pasangan komponen yang memang boleh beririsan (isi sama-sama di dalam satu wadah morph, dsb).
// Tiap entri harus punya alasan.
const TABRAKAN_DIIZINKAN = [
];
// Nilai yang sudah disepakati bukan kelipatan 8: [komponen, properti] -> alasan.
const KELIPATAN_DIIZINKAN = {
  "sheet-kata-siapa.h": "tinggi mengikuti isi (panel paling tinggi 38,2% area peta), bukan angka tetap",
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
    ["sheet-gunung", "#sheet-gunung"], ["sheet-lisensi", "#sheet-lisensi"], ["sheet-segera", "#sheet-segera"], ["sheet-kata-siapa", "#sheet-kata-siapa"],
    ["dialog-hapus", "#dialog-hapus"], ["petunjuk-titik", "#petunjuk-titik"], ["toast", "#toast"],
    ["tombol-404", ".laman-404__tombol"],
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
      // Tab judul Kata Siapa punya lengkung kaki 8 di luar kotaknya (::before/::after, R9): bukan teks yang meluber.
      if (k.id === "kata-siapa-judul") continue;
      if (k.scrollWidth > k.clientWidth + 1 && k.clientWidth > 1 && !k.querySelector("[inert]") && ox !== "auto" && ox !== "scroll" && !k.classList.contains("sheet-isi") && getComputedStyle(k).textOverflow !== "ellipsis" && k.textContent.trim() && !k.closest("svg")) {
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
  // Titik jawaban Kata Siapa harus di area peta dan di luar kotak sheet.
  const titikPeta = [...document.querySelectorAll(".kabar-peta-titik")].map((t) => {
    const r = t.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const s = document.getElementById("sheet-kata-siapa").getBoundingClientRect();
    const a = document.querySelector(".area-peta").getBoundingClientRect();
    return { x: Math.round(x), y: Math.round(y), diSheet: x >= s.left && x <= s.right && y >= s.top && y <= s.bottom, diLuarPeta: x < a.left || x > a.right || y < a.top || y > a.bottom };
  });
  return {
    titikPeta,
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
        // Tepi atas wadah Kata Siapa mengikuti tinggi isinya, jadi jaraknya ke kontrol di atasnya bukan angka kisi.
        const tepiIsi = g && g.sumbu === "y" && [k[i].nama, k[j].nama].includes("sheet-kata-siapa");
        if (g && !tepiIsi && g.jarak > 0.01 && g.jarak < 48 && !M.kelipatan8(g.jarak)) {
          masalah.push({ jenis: "jarak", teks: "jarak " + k[i].nama + " ke " + k[j].nama + " (" + g.sumbu + ") = " + bulat(g.jarak) });
        }
      }
    }
  }
  for (const t of ukur.titikPeta || []) {
    if (t.diSheet || t.diLuarPeta) masalah.push({ jenis: "titik", teks: "titik peta " + t.x + "," + t.y + (t.diSheet ? " tertutup sheet" : " di luar area peta") });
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

async function nyalakanChrome(sembunyiScrollbar = true) {
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), "loka-ukur-"));
  const anak = spawn(cariChrome(), [
    "--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + profil,
    "--no-first-run", "--no-default-browser-check", "--disable-gpu", ...(sembunyiScrollbar ? ["--hide-scrollbars"] : []), "about:blank",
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

// Ekspresi keadaan kartu gunung (dibaca di halaman): ciut atau terbuka, teks cari, posisi gulir, inert.
const KEADAAN_KARTU = `(() => { const g = document.querySelector('.panel-gulir'); return { terbuka: document.getElementById('panel-ciut').getAttribute('aria-expanded'), kata: document.getElementById('panel-cari-input').value, gulir: g.scrollTop, inertKartu: document.getElementById('panel-gunung').hasAttribute('inert'), inertIsi: document.getElementById('panel-isi').hasAttribute('inert'), tampil: getComputedStyle(document.getElementById('panel-gunung')).visibility, opasitas: getComputedStyle(document.getElementById('panel-gunung')).opacity }; })()`;

// ---- Aksi "dialog-menu": radio dan tombol di jendela menu (Pengaturan, Tentang, Hapus data) ----
// Per radio: kotak, kotak klip kontainer (overflow dan padding), dan cincin fokus (outline + offset). Per tombol: radius dan padding
// dibandingkan dengan radius dan padding wadahnya (rumus: radius dalam = radius luar - padding).
const UKUR_JENDELA_DI_HALAMAN = `(() => {
  const pecah = (n) => Math.round(n * 100) / 100;
  const radio = [...document.querySelectorAll(".pengaturan-opsi__radio")].map((e, i) => {
    e.focus();
    const r = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    // Cincin fokus bisa ada di radio sendiri atau di barisnya (label). Yang diukur: tepi kiri cincin terhadap tepi klip.
    const pemilik = cs.outlineStyle !== "none" ? e : e.closest("label") || e;
    const cp = getComputedStyle(pemilik);
    const cincin = cp.outlineStyle === "none" ? 0 : (parseFloat(cp.outlineWidth) || 0) + (parseFloat(cp.outlineOffset) || 0);
    const kiriCincin = pemilik.getBoundingClientRect().left - cincin;
    let klip = null;
    for (let p = e.parentElement; p; p = p.parentElement) {
      const c = getComputedStyle(p);
      if (c.overflowX !== "visible" || c.overflowY !== "visible") {
        const pr = p.getBoundingClientRect();
        klip = { kelas: String(p.className).split(" ")[0], ox: c.overflowX, oy: c.overflowY, kiri: pr.left + parseFloat(c.borderLeftWidth), kanan: pr.right - parseFloat(c.borderRightWidth), padKiri: parseFloat(c.paddingLeft) };
        break;
      }
    }
    return { i, kiri: pecah(r.left), w: r.width, h: r.height, tebalCincin: cincin, fokusTampak: e.matches(":focus-visible"), terpilih: e.checked,
      klip, radioTerpotong: klip ? pecah(Math.max(0, klip.kiri - r.left)) : 0, cincinTerpotong: klip ? pecah(Math.max(0, klip.kiri - kiriCincin)) : 0, cincinDi: pemilik === e ? "radio" : "baris" };
  });
  const tombol = [...document.querySelectorAll(".tombol-sekunder, .tombol-bahaya, .tombol-primer, .sheet-tutup, .sheet-gunung__ikon, .laman-404__tombol")].filter((e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && !e.closest("[hidden]") && !e.closest("[inert]");
  }).map((e) => {
    const cs = getComputedStyle(e);
    let wadah = e.parentElement;
    while (wadah && wadah !== document.body && getComputedStyle(wadah).borderRadius === "0px") wadah = wadah.parentElement;
    const wc = wadah ? getComputedStyle(wadah) : null;
    return { kelas: String(e.className).split(" ").filter((k) => /^tombol|^sheet|^laman/.test(k)).join("."), teks: e.textContent.trim().slice(0, 16), h: e.getBoundingClientRect().height,
      radius: cs.borderRadius, padding: cs.paddingTop + " " + cs.paddingRight, wadah: wadah ? String(wadah.className).split(" ")[0] : "-", radiusWadah: wc ? wc.borderRadius : "-", paddingWadah: wc ? wc.paddingTop : "-" };
  });
  return { radio, tombol };
})()`;

async function ukurJendelaMenu(evalJs, tidur) {
  const klikTeks = (teks) => evalJs("(() => { const e = [...document.querySelectorAll('#menu-utilitas button')].find((b) => b.textContent.trim().startsWith(" + JSON.stringify(teks) + ")); if (!e) return false; e.click(); return true; })()");
  const tutup = () => evalJs("(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); })()");
  const hasil = [];
  for (const teks of ["Kontak Darurat", "Pengaturan", "Tentang", "Privasi"]) {
    await evalJs("(() => { const t = document.getElementById('tombol-menu'); if (t.getAttribute('aria-expanded') !== 'true') t.click(); })()");
    await tidur(500);
    if (!(await klikTeks(teks))) { hasil.push({ jendela: teks, galat: "item menu tidak ketemu" }); continue; }
    await tidur(700);
    hasil.push({ jendela: teks, ...(await evalJs(UKUR_JENDELA_DI_HALAMAN)) });
    await tutup();
    await tidur(500);
  }
  return hasil;
}

function ringkasJendelaMenu(hasil) {
  const baris = [];
  for (const j of hasil) {
    if (j.galat) { baris.push(j.jendela + ": " + j.galat); continue; }
    for (const r of j.radio) baris.push(j.jendela + " radio" + r.i + (r.terpilih ? "*" : "") + ": kiri " + r.kiri + ", klip kiri " + (r.klip ? r.klip.kiri + " (" + r.klip.kelas + " overflow " + r.klip.ox + "/" + r.klip.oy + ", padding kiri " + r.klip.padKiri + ")" : "-") + ", cincin " + r.tebalCincin + ", radio terpotong " + r.radioTerpotong + ", cincin terpotong " + r.cincinTerpotong + ", cincin di " + r.cincinDi + ", fokus-visible " + r.fokusTampak);
    for (const b of j.tombol) baris.push(j.jendela + " tombol [" + b.kelas + "] \"" + b.teks + "\" h " + b.h + ", radius " + b.radius + ", padding " + b.padding + " | wadah " + b.wadah + " radius " + b.radiusWadah + " padding " + b.paddingWadah);
  }
  return baris;
}

// R11: aksi jawaban baru dan perintah yang diketik. "-contoh" hanya mengetuk chip "Contoh lain".
const PERINTAH_R11 = {
  "kata-siapa-banding": "bandingkan merapi dan semeru",
  "kata-siapa-terendah": "gunung terendah",
  "kata-siapa-pulau": "gunung di sumatera",
  "kata-siapa-jumlah": "berapa gunung api",
  "kata-siapa-waktu": "data diperbarui kapan",
  "kata-siapa-takdikenal": "halo selamat pagi",
  "kata-siapa-contoh": "halo selamat pagi",
  "kata-siapa-kosong": "",
  "kata-siapa-tanpatitik": "gunung api terdekat",
};

async function jalankanAksi(evalJs, aksi) {
  const klik = (sel) => evalJs("(() => { const e = document.querySelector(" + JSON.stringify(sel) + "); if (!e || e.hidden || e.closest('[hidden]')) return false; e.click(); return true; })()");
  if (aksi === "default") return null;
  if (aksi === "krb-nyala") {
    if (!(await klik("#krb-tombol"))) return "layer KRB tidak tersedia (alamat WMS belum ada di konfigurasi), aksi dilewati";
    await tidur(900);
  } else if (aksi === "menu-terbuka") {
    if (!(await klik("#tombol-menu"))) return "tombol menu tidak ada, aksi dilewati";
    await tidur(600);
  } else if (aksi === "segera-pijak") {
    if (!(await klik('.bar-fitur__segmen[data-fitur="pijak"]'))) return "segmen Pijak tidak ada, aksi dilewati";
    await tidur(700);
  } else if (aksi === "kata-siapa-menu") {
    // R9: menu dibuka saat Kata Siapa terbuka. Keduanya harus tetap ada.
    if (!(await klik('.bar-fitur__segmen[data-fitur="kata-siapa"]'))) return "segmen Kata Siapa tidak ada, aksi dilewati";
    await tidur(700);
    if (!(await klik("#tombol-menu"))) return "tombol menu tidak ada, aksi dilewati";
    await tidur(600);
  } else if (aksi === "legenda-terbuka") {
    if (!(await klik("#legenda-chip"))) return "legenda belum tampil, aksi dilewati";
    await tidur(600);
  } else if (aksi === "legenda-pc" || aksi === "legenda-pc-panel") {
    // legenda-pc: kartu gunung ciut. legenda-pc-panel: kartu gunung dibuka dulu. Keduanya memakai mouse.
    if (aksi === "legenda-pc-panel" && !(await klik("#panel-cari-buka"))) return "tombol buka panel gunung tidak ada (bukan tampilan PC?), aksi dilewati";
    await tidur(700);
    // Catat keadaan kartu sebelum legenda dibuka (teks cari dan posisi gulir) untuk dibandingkan setelah legenda ditutup.
    if (aksi === "legenda-pc-panel") {
      await evalJs("(() => { const i = document.getElementById('panel-cari-input'); i.value = 'g'; i.dispatchEvent(new Event('input', { bubbles: true })); const g = document.querySelector('.panel-gulir'); g.scrollTop = 40; window.__sebelum = KEADAAN_KARTU; })()".replace("KEADAAN_KARTU", KEADAAN_KARTU));
      await tidur(300);
      await evalJs("window.__sebelum = " + KEADAAN_KARTU);
    }
    if (!(await klik("#legenda-chip"))) return "legenda belum tampil, aksi dilewati";
    await tidur(700);
  } else if (aksi === "cari-hp-terbuka") {
    if (!(await klik("#cari-hp-buka"))) return "tombol cari HP tidak ada, aksi dilewati";
    await tidur(800);
  } else if (aksi === "panel-pc") {
    if (!(await klik("#panel-cari-buka"))) return "tombol buka panel gunung tidak ada (bukan tampilan PC?), aksi dilewati";
    await tidur(900);
  } else if (aksi === "panel-tablet") {
    if (!(await klik("#cari-hp-buka"))) return "tombol cari HP tidak ada, aksi dilewati";
    await tidur(800);
  } else if (aksi === "kata-siapa" || aksi === "kata-siapa-awal-pc" || aksi === "kata-siapa-hasil" || aksi === "kata-siapa-pc" || aksi === "kata-siapa-level" || aksi === "kata-siapa-nama" || aksi === "kata-siapa-elevasi" || aksi === "kata-siapa-provinsi" || /^kata-siapa-terdekat/.test(aksi) || aksi in PERINTAH_R11) {
    // Buka Kata Siapa lewat segmen bar fitur. "-hasil" dan "-pc" juga mengisi contoh kabar dan menekan Cek kabar.
    if (!(await klik('.bar-fitur__segmen[data-fitur="kata-siapa"]'))) return "segmen Kata Siapa tidak ada, aksi dilewati";
    await tidur(700);
    if (aksi !== "kata-siapa" && aksi !== "kata-siapa-awal-pc") {
      const perintah = aksi in PERINTAH_R11 ? PERINTAH_R11[aksi] : /terdekat/.test(aksi) ? "gunung api terdekat" : /level/.test(aksi) ? "gunung level siaga" : /nama/.test(aksi) ? "merapi" : /elevasi/.test(aksi) ? "gunung api tertinggi" : /provinsi/.test(aksi) ? "gunung di jawa timur" : "apakh gununh rinyani akan erupsi sore ni??";
      await evalJs("(() => { document.getElementById('kata-siapa-kolom').value = " + JSON.stringify(perintah) + "; })()");
      // Chip bisa disembunyikan (layar pendek), jadi "-contoh" lewat jawaban tak dikenal lalu tombol "Contoh lain".
      await klik("#sheet-kata-siapa .kabar-aksi .tombol-tegas");
      if (aksi === "kata-siapa-contoh") await klik("#sheet-kata-siapa .kabar-contoh__lain");
      await tidur(2200); // jeda gambar, terbang peta, lalu garis
    }
    // Ukuran penting Kata Siapa dicetak sebagai catatan.
    return "KATA-SIAPA " + JSON.stringify(await evalJs(`(() => {
      const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), bawah: Math.round(b.bottom) }; };
      const q = (s) => document.querySelector(s);
      const sheet = q('#sheet-kata-siapa');
      const kartu = sheet.querySelector('.kabar-kartu');
      const gulir = sheet.querySelector('.kabar-hasil');
      const tombol = [...sheet.querySelectorAll('button')].map((b) => ({ t: (b.textContent || b.getAttribute('aria-label')).slice(0, 18), h: Math.round(b.getBoundingClientRect().height), w: Math.round(b.getBoundingClientRect().width) }));
      const pesan = q('#info-baris');
      // R7: kapsul satu baris, tab judul terhadap kolom, dan chip terhadap tab.
      const kotakKolom = q('#sheet-kata-siapa .kabar-aksi').getBoundingClientRect();
      const tab = q('#kata-siapa-judul').getBoundingClientRect();
      const kapsul = q('#sheet-kata-siapa .kabar-bar').getBoundingClientRect();
      const pil = [...sheet.querySelectorAll('.kabar-pil')].map((b) => b.getBoundingClientRect());
      const teksKolom = q('#kata-siapa-kolom');
      return {
        susunan: { kapsul: r(q('#sheet-kata-siapa .kabar-bar')), tab: r(q('#kata-siapa-judul')), kolomKotak: r(q('#sheet-kata-siapa .kabar-aksi')),
          tabKiriMinusKolom: Math.round((tab.left - kotakKolom.left) * 10) / 10, tabBawahMinusKapsul: Math.round((tab.bottom - kapsul.top) * 10) / 10,
          satuBaris: pil.every((b) => Math.abs(b.bottom - kotakKolom.bottom) < 0.5), lebarTeksKolom: Math.round(teksKolom.clientWidth), tinggiTeksKolom: Math.round(teksKolom.clientHeight),
          pil: pil.map((b) => Math.round(b.width) + 'x' + Math.round(b.height)) },
        barTurun: Number(getComputedStyle(q('.bar-fitur')).opacity) === 0 && q('.bar-fitur').getBoundingClientRect().top >= q('.area-peta').getBoundingClientRect().bottom,
        panel: (() => { const p = sheet.querySelector('.kabar-hasil'); return p.hidden ? 'tersembunyi' : { h: Math.round(p.getBoundingClientRect().height), persenArea: Math.round(p.getBoundingClientRect().height / q('.area-peta').clientHeight * 1000) / 10 }; })(),
        fokusKolom: document.activeElement.id === 'kata-siapa-kolom',
        sheet: r(sheet), kolom: r(q('#kata-siapa-kolom')), badanTampil: gulir ? gulir.clientHeight : null, strip: r(q('.strip')), pesanData: pesan && !pesan.hidden ? r(pesan) : 'tidak tampil', bar: r(q('.bar-fitur')), plakat: r(q('.plakat')),
        hasilJudul: r(sheet.querySelector('.kabar-hasil__judul')), kartuPertama: r(kartu), tombolKecil: tombol.filter((b) => b.h < 48),
        fokusDiJudulHasil: document.activeElement && document.activeElement.className.includes('kabar-hasil__judul'),
        gulirDalam: gulir ? gulir.scrollHeight > gulir.clientHeight : null,
        segmenAria: q('.bar-fitur__segmen[data-fitur="kata-siapa"]').getAttribute('aria-current'),
        teksKartu: kartu ? kartu.querySelector('h4').textContent : null,
        konfirmasi: [...sheet.querySelectorAll('.kabar-pesan')].map((p) => p.textContent),
        terdekat: (() => {
          const b = q('#sheet-kata-siapa .kabar-terdekat'); if (!b) return null;
          const kartuT = [...b.querySelectorAll('.kabar-kartu')];
          const badan = sheet.querySelector('.kabar-hasil');
          const tampilDiBadan = (e) => { const a = e.getBoundingClientRect(), z = badan.getBoundingClientRect(); return a.top >= z.top - 1 && a.bottom <= z.bottom + 1; };
          const hasil = { blok: r(b), jumlahKartu: kartuT.length, status: b.querySelector('.kabar-terdekat__status').textContent.slice(0, 60), jarak: [...b.querySelectorAll('.kabar-jarak')].map((e) => ({ r: r(e), teks: e.textContent })), tombolBlok: [...b.querySelectorAll('button')].map((x) => ({ t: x.textContent.slice(0, 18), h: Math.round(x.getBoundingClientRect().height), w: Math.round(x.getBoundingClientRect().width) })) };
          badan.scrollTop = badan.scrollHeight;
          hasil.setelahGulirKeBawah = { badanScrollTop: Math.round(badan.scrollTop), tombolTerakhirTampil: kartuT.length ? tampilDiBadan(kartuT[kartuT.length - 1].querySelector('button')) : null, blokBawah: r(b).bawah, badanBawah: Math.round(badan.getBoundingClientRect().bottom), sheetBawah: Math.round(sheet.getBoundingClientRect().bottom) };
          badan.scrollTop = 0;
          hasil.kolomTerhadapJarak = kartuT.length ? { jarakKeTepiKanan: Math.round(sheet.getBoundingClientRect().right - kartuT[0].getBoundingClientRect().right) } : null;
          return hasil;
        })(),
        saran: (() => { const w = sheet.querySelector('.kabar-saran'); if (getComputedStyle(w).display === 'none') return 'disembunyikan'; const s = sheet.getBoundingClientRect(); const t = [...w.children].map((b) => b.getBoundingClientRect()); return { baris: new Set(t.map((b) => Math.round(b.top))).size, meluberMendatar: w.scrollWidth > w.clientWidth, terpotong: t.filter((b) => b.left < s.left || b.right > s.right + 0.5 || b.bottom > s.bottom + 0.5).length }; })(),
        // R12: penanda yang tersisa di peta, gaya tombol hapus, ukuran kartu ringkasan, keadaan Kirim.
        r12: (() => {
          const hapus = sheet.querySelector('.kabar-hapus'), kirim = sheet.querySelector('.kabar-kirim');
          return {
            penanda: document.querySelectorAll('.leaflet-marker-icon.marker-gunung, .leaflet-marker-icon.klaster').length,
            penandaSemua: document.querySelectorAll('.leaflet-marker-icon').length,
            hapus: hapus ? [getComputedStyle(hapus).color, getComputedStyle(hapus).borderTopColor, Math.round(hapus.getBoundingClientRect().height)] : null,
            kartu: kartu ? { w: Math.round(kartu.getBoundingClientRect().width), h: Math.round(kartu.getBoundingClientRect().height), tombol: Math.round(kartu.querySelector('.kabar-kartu__peta').getBoundingClientRect().height), luber: kartu.scrollWidth > kartu.clientWidth } : null,
            kirim: [kirim.getAttribute('data-kosong'), getComputedStyle(kirim.querySelector('svg')).opacity],
          };
        })(),
        // R13: jarak vertikal antar blok di panel hasil, dari atas ke bawah: [kelas, font-size, jarak ke blok sebelumnya].
        r13: (() => {
          if (gulir.hidden) return null;
          gulir.scrollTop = 0;
          const blok = [...gulir.querySelectorAll('.kabar-hasil__judul, .kabar-pesan, .jarak__pesan, .kabar-daftar, .kabar-level, .kabar-banding, .kabar-ringkasan, .kabar-contoh, .kabar-terdekat__aksi')]
            .filter((e) => e.getBoundingClientRect().height > 0);
          let bawah = null;
          const jarak = blok.map((e) => { const a = e.getBoundingClientRect(); const g = bawah === null ? null : Math.round(a.top - bawah); bawah = Math.max(a.bottom, bawah || 0); return [e.className.split(' ')[0], parseFloat(getComputedStyle(e).fontSize), g]; });
          const judul = gulir.querySelector('.kabar-hasil__judul').getBoundingClientRect(), hapus = gulir.querySelector('.kabar-hapus').getBoundingClientRect(), p = gulir.getBoundingClientRect();
          return { jarak, judulDariAtas: Math.round(judul.top - p.top), tengah: Math.round((judul.top + judul.bottom - hapus.top - hapus.bottom) / 2 * 10) / 10, hapus: Math.round(hapus.height), h: Math.round(p.height), scrollH: gulir.scrollHeight };
        })(),
        alamat: location.pathname,
        lebarDokumen: document.documentElement.scrollWidth, tinggiDokumen: document.documentElement.scrollHeight, tinggiJendela: innerHeight,
        sheetMenimpaStrip: (() => { const a = sheet.getBoundingClientRect(), b = q('.strip').getBoundingClientRect(); return a.bottom > b.top; })(),
        sheetMenimpaPesan: (() => { const m = q('#info-baris'); if (!m || m.hidden) return false; const a = sheet.getBoundingClientRect(), b = m.getBoundingClientRect(); return a.bottom > b.top && a.top < b.bottom; })(),
        tertutupSheet: ['.plakat', '#cari-hp-buka'].map((s) => { const b = q(s).getBoundingClientRect(); return sheet.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)); }),
        sheetMenimpaPlakat: (() => { const a = sheet.getBoundingClientRect(), b = q('.plakat').getBoundingClientRect(); return a.top < b.bottom; })(),
      };
    })()`));
  } else if (aksi === "pijak" || aksi === "pijak-kata-siapa") {
    // R12 A: letak judul dan subteks tombol Pijak (bar fitur, atau pil di kapsul Kata Siapa).
    if (aksi === "pijak-kata-siapa") {
      if (!(await klik('.bar-fitur__segmen[data-fitur="kata-siapa"]'))) return "segmen Kata Siapa tidak ada, aksi dilewati";
      await tidur(900);
    }
    return "PIJAK " + JSON.stringify(await evalJs(`(() => {
      const b = document.querySelector(${JSON.stringify(aksi === "pijak" ? '.bar-fitur__segmen[data-fitur="pijak"]' : ".kabar-pil--pijak")});
      const k = b.getBoundingClientRect();
      const teks = [...b.children].map((e) => { const r = e.getBoundingClientRect(), g = getComputedStyle(e); return { atas: r.top - k.top, bawah: k.bottom - r.bottom, t: r.height, ukuran: g.fontSize, baris: g.lineHeight, bobot: g.fontWeight }; });
      return { tombol: [k.width, k.height], radius: getComputedStyle(b).borderTopLeftRadius, teks, jarakBaris: teks[1] ? teks[1].atas - (teks[0].atas + teks[0].t) : 0, luber: b.scrollWidth > b.clientWidth };
    })()`));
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

// Irisan kartu legenda dengan kartu gunung (.panel-gunung). Kartu yang tidak tampil dilaporkan "tidak tampil".
function ringkasIrisanLegenda(ukur) {
  const l = ukur.komponen.find((k) => k.nama === "legenda"), p = ukur.kartuGunung;
  const kotak = (k) => k ? "x" + Math.round(k.x) + " y" + Math.round(k.y) + " " + Math.round(k.w) + "x" + Math.round(k.h) : "tidak tampil";
  if (!l || !p) return "legenda " + kotak(l) + ", kartu gunung " + kotak(p) + ", irisan 0";
  const i = M.irisan(l, p);
  return "legenda " + kotak(l) + ", kartu gunung " + kotak(p) + ", irisan " + (i ? Math.round(i.w) + "x" + Math.round(i.h) : "0");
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
    // panel-pc: mouse (hover dan pointer halus), bukan emulasi ponsel. panel-tablet: sentuh (pointer kasar).
    const pakaiMouse = aksi === "kata-siapa-awal-pc" || aksi === "kata-siapa-pc" || aksi === "kata-siapa-terdekat-pc" || aksi === "panel-pc" || aksi === "legenda-pc" || aksi === "legenda-pc-panel";
    await kirim("Emulation.setDeviceMetricsOverride", { width: vp.w, height: vp.h, deviceScaleFactor: 1, mobile: !pakaiMouse });
    if (aksi === "panel-tablet") await kirim("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    if (inset.atas || inset.kanan || inset.bawah || inset.kiri) {
      await kirim("Emulation.setSafeAreaInsetsOverride", { insets: { top: inset.atas, right: inset.kanan, bottom: inset.bawah, left: inset.kiri } });
    }
    // Aksi kata-siapa-terdekat(-pc): titik manual PALSU (Jawa Tengah) ditaruh di localStorage sebelum halaman dimuat,
    // jadi app.js memulihkannya lewat jalur titik manual yang ada. Tidak ada GPS dan tidak ada permintaan lokasi.
    if (/^kata-siapa-terdekat/.test(aksi)) {
      await kirim("Page.addScriptToEvaluateOnNewDocument", { source: "try { localStorage.setItem('loka-titik-manual', JSON.stringify({ v: 1, lat: -7.5, lon: 110.4 })); } catch (e) {}" });
    }
    // Aksi halaman-404: buka jalur yang tidak ada, jadi yang diukur halaman 404 statis (tanpa peta).
    const ke404 = aksi === "halaman-404";
    await kirim("Page.navigate", { url: "http://127.0.0.1:" + port + (ke404 ? "/halaman-tidak-ada" : "/") });
    let siap = false;
    const cekSiap = ke404
      ? "document.readyState === 'complete' && !!document.querySelector('.laman-404__tombol')"
      : "document.readyState === 'complete' && !!document.getElementById('legenda') && !document.getElementById('legenda').hidden";
    for (let i = 0; i < 100 && !siap; i++) {
      await tidur(150);
      try { siap = await evalJs(cekSiap); } catch { /* halaman belum siap */ }
    }
    await tidur(500);
    const catatan = [];
    if (!siap) catatan.push("data gunung belum tampil dalam 15 detik, ukuran bisa belum lengkap");
    const lewat = await jalankanAksi(evalJs, aksi);
    if (lewat) catatan.push(lewat);
    const ukur = await evalJs(UKUR_DI_HALAMAN);
    ukur.inset = inset;
    if (aksi === "legenda-pc" || aksi === "legenda-pc-panel") {
      ukur.legendaSaatBuka = await evalJs(KEADAAN_KARTU);
      ukur.kartuGunung = await evalJs("(() => { const e = document.querySelector('.panel-gunung'); if (!e || e.hidden || getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden' || Number(getComputedStyle(e).opacity) === 0) return null; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; })()");
    }
    if (aksi === "panel-pc" || aksi === "panel-tablet") {
      ukur.panel = await ukurPanel(kirim, evalJs);
      if (!ukur.panel) catatan.push("kartu panel gunung tidak tampil, tabel panel dilewati");
    }
    if (aksi === "dialog-menu") ukur.jendelaMenu = await ukurJendelaMenu(evalJs, tidur);
    if (aksi === "legenda-pc-panel") {
      // Tutup legenda lalu bandingkan keadaan kartu dengan sebelum legenda dibuka.
      await evalJs("document.getElementById('legenda-tutup').click()");
      await tidur(600);
      const sebelum = await evalJs("window.__sebelum");
      const sesudah = await evalJs(KEADAAN_KARTU);
      const sama = ["terbuka", "kata", "gulir", "inertKartu", "inertIsi"].every((k) => sebelum[k] === sesudah[k]) && sesudah.tampil === "visible" && sesudah.opasitas === "1";
      catatan.push("pulih " + (sama ? "SAMA" : "BEDA") + ": sebelum " + JSON.stringify(sebelum) + ", saat legenda " + JSON.stringify({ tampil: ukur.legendaSaatBuka.tampil, inert: ukur.legendaSaatBuka.inertKartu }) + ", sesudah " + JSON.stringify(sesudah));
    }
    return { ukur, catatan };
  } finally {
    try { await chrome.kirim("Target.closeTarget", { targetId }); } catch { /* abaikan */ }
  }
}

// ---- Aksi "panel-pc" dan "panel-tablet": letak isi kartu panel gunung (PC) atau layar cari (HP, tablet) ----
const UKUR_PANEL_DI_HALAMAN = `(() => {
  const nyata = (el) => {
    if (!el || el.hidden || el.closest("[hidden]")) return null;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return null;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? r : null;
  };
  const kartu = [...document.querySelectorAll(".panel-gunung, .cari-hp")].find((e) => nyata(e));
  if (!kartu) return null;
  const kotak = (sel) => {
    const e = [...kartu.querySelectorAll(sel)].find((x) => nyata(x));
    if (!e) return null;
    const r = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    return { x: r.left, y: r.top, w: r.width, h: r.height, tx: r.left + (parseFloat(cs.paddingLeft) || 0), fs: cs.fontSize, bobot: cs.fontWeight, kelas: String(e.className).split(" ").filter((k) => k.startsWith("t-")).join(" ") };
  };
  const kr = kartu.getBoundingClientRect();
  const gulir = [...kartu.querySelectorAll(".panel-gulir")].find((x) => nyata(x));
  const luarKartu = kartu.classList.contains("cari-hp") ? "layar-cari" : "kartu-pc";
  return {
    jenis: luarKartu,
    innerW: innerWidth, innerH: innerHeight,
    pointer: matchMedia("(pointer: fine)").matches ? "halus" : "kasar",
    kartu: { x: kr.left, y: kr.top, w: kr.width, h: kr.height },
    kolom: kotak(".panel-cari"),
    ciut: kotak(".panel-ciut, .cari-hp__tutup"),
    judul: kotak(".panel-gunung__judul"),
    jumlah: kotak(".panel-gunung__jumlah"),
    grup: kotak(".panel-kelompok__judul"),
    tile: kotak(".panel-tile"),
    nama: kotak(".panel-baris__nama"),
    baris: kotak(".panel-baris"),
    gulir: kotak(".panel-gulir"),
    lebarScrollbar: gulir ? gulir.offsetWidth - gulir.clientWidth : null,
    gulirBisa: gulir ? gulir.scrollHeight > gulir.clientHeight + 1 : null,
  };
})()`;

const TARGET_PANEL = [
  ["judul", ".panel-gunung__kepala", ".panel-gunung__judul", "panel"],
  ["jumlah", ".panel-gunung__kepala", ".panel-gunung__jumlah", "panel"],
];

async function ukurPanel(kirim, evalJs) {
  const p = await evalJs(UKUR_PANEL_DI_HALAMAN);
  if (!p) return null;
  const margin = {};
  const baris = await evalJs(UKUR_TEKS_DI_HALAMAN("panel", TARGET_PANEL));
  for (const b of baris) {
    if (b.hilang || !b.bagian.length) continue;
    const hitung = b.bagian.map((q) => ({ teksAtas: q.teksAtas, ascent: q.ascent, kapitalAtas: q.kapitalAtas, kapitalBawah: q.kapitalBawah }));
    margin[b.nama] = T.gabungTinta(b.kotakAtas, b.kotakBawah, hitung);
  }
  p.margin = margin;
  return p;
}

// Satu tabel ringkas (tepi kiri/kanan, ukuran, margin tinta) untuk laporan sebelum dan sesudah.
function tabelPanel(p) {
  const r = (n) => (n === null || n === undefined ? "-" : String(Math.round(n * 100) / 100));
  const kiri = (b) => (b ? r(b.x) : "-");
  const kanan = (b) => (b ? r(b.x + b.w) : "-");
  const baris = [];
  baris.push("panel (" + p.jenis + ", pointer " + p.pointer + ", layar " + p.innerW + "x" + p.innerH + "): kartu x" + r(p.kartu.x) + " y" + r(p.kartu.y) + " " + r(p.kartu.w) + "x" + r(p.kartu.h));
  const itemKiri = [["kolom cari", p.kolom], ["judul Gunung api", p.judul], ["grup LEVEL (teks)", p.grup && { x: p.grup.tx }], ["tile baris 1", p.tile]];
  baris.push("  tepi kiri : " + itemKiri.map(([n, b]) => n + " " + kiri(b)).join(", "));
  baris.push("  tepi kanan: jumlah " + kanan(p.jumlah) + ", tombol ciutkan/X " + kanan(p.ciut));
  baris.push("  kolom cari " + (p.kolom ? r(p.kolom.w) + "x" + r(p.kolom.h) : "-") + ", ciutkan " + (p.ciut ? r(p.ciut.w) + "x" + r(p.ciut.h) : "-") +
    (p.kolom && p.ciut ? ", jarak kolom ke tombol " + r(p.ciut.x - (p.kolom.x + p.kolom.w)) : ""));
  baris.push("  judul y " + (p.judul ? r(p.judul.y) + " tinggi " + r(p.judul.h) + " font " + p.judul.fs + "/" + p.judul.bobot + " [" + p.judul.kelas + "]" : "-") +
    "; jumlah " + (p.jumlah ? "y " + r(p.jumlah.y) + " tinggi " + r(p.jumlah.h) + " font " + p.jumlah.fs + "/" + p.jumlah.bobot + " [" + p.jumlah.kelas + "]" : "-"));
  if (p.kolom && p.judul) baris.push("  jarak kolom cari ke judul " + r(p.judul.y - (p.kolom.y + p.kolom.h)) + "; judul ke area gulir " + (p.gulir ? r(p.gulir.y - (p.judul.y + p.judul.h)) : "-"));
  baris.push("  tile baris 1 " + (p.tile ? "x" + r(p.tile.x) + " " + r(p.tile.w) + "x" + r(p.tile.h) : "-") + ", baris 1 " + (p.baris ? "x" + r(p.baris.x) + " lebar " + r(p.baris.w) : "-") + ", teks nama x " + (p.nama ? r(p.nama.x) : "-"));
  baris.push("  area gulir " + (p.gulir ? "x" + r(p.gulir.x) + " lebar " + r(p.gulir.w) + " tinggi " + r(p.gulir.h) : "-") + ", lebar scrollbar " + r(p.lebarScrollbar) + ", bisa digulir " + p.gulirBisa);
  for (const [n, m] of Object.entries(p.margin || {})) {
    baris.push("  margin tinta " + n + ": atas " + r(m.atas) + ", bawah " + r(m.bawah) + ", selisih " + r(m.selisih));
  }
  return baris;
}

// ---- Aksi "tooltip": margin tinta teks di dalam kotaknya ----
// Tiap target: [nama, selektor kotak, selektor teks (kosong = kotak itu sendiri), tahap].
const TARGET_TEKS = [
  ["plakat", ".plakat", ".merek", "awal"],
  ["legenda-label", ".legenda__chip", ".legenda__label", "awal"],
  ["legenda-chip-romawi-dan-angka", ".legenda__tile", ".legenda__romawi, .legenda__jumlah-tile", "awal"],
  ["muat-ulang", "#info-muat", ".info-muat__teks", "awal"],
  ["bar-fitur-mdpl", '.bar-fitur__segmen[data-fitur="mdpl"]', ".t-label", "awal"],
  ["bar-fitur-kata-siapa", '.bar-fitur__segmen[data-fitur="kata-siapa"]', ".t-label, .t-catatan", "awal"],
  ["bar-fitur-pijak", '.bar-fitur__segmen[data-fitur="pijak"]', ".t-label, .t-catatan", "awal"],
  ["judul-gunung-api", ".panel-gunung__kepala", ".panel-gunung__judul, .panel-gunung__jumlah", "daftar"],
  ["baris-gunung", ".panel-baris", ".panel-baris__nama, .panel-baris__wilayah", "daftar"],
  ["baris-gunung-tile", ".panel-tile", "", "daftar"],
  ["tooltip-marker", ".label-nama", "", "detail"],
  ["sheet-chip-level", ".papan-status__tile", "", "detail"],
];

const UKUR_TEKS_DI_HALAMAN = (tahap, daftar) => `(async () => {
  await document.fonts.ready;
  const daftar = ${JSON.stringify(daftar)}.filter((d) => d[3] === ${JSON.stringify(tahap)});
  const nyata = (el) => {
    if (!el || el.hidden || el.closest("[hidden]")) return null;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return null;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? r : null;
  };
  const kanvas = document.createElement("canvas").getContext("2d");
  const hasil = [];
  daftar.forEach(([nama, kotakSel, teksSel], i) => {
    const kotakEl = [...document.querySelectorAll(kotakSel)].find((e) => nyata(e));
    if (!kotakEl) { hasil.push({ nama, hilang: true }); return; }
    const kr = kotakEl.getBoundingClientRect();
    const ckotak = getComputedStyle(kotakEl);
    const teksEls = teksSel ? [...kotakEl.querySelectorAll(teksSel)].filter((e) => nyata(e)) : [kotakEl];
    const bagian = [];
    teksEls.forEach((te, j) => {
      const w = document.createTreeWalker(te, NodeFilter.SHOW_TEXT);
      let node = null;
      while ((node = w.nextNode())) if (node.nodeValue.trim()) break;
      if (!node) return;
      const rg = document.createRange();
      rg.selectNodeContents(node);
      const rr = rg.getClientRects()[0];
      if (!rr) return;
      const cs = getComputedStyle(te);
      let teks = node.nodeValue.trim();
      if (cs.textTransform === "uppercase") teks = teks.toUpperCase();
      const acuan = (teks.match(/[A-Z0-9]/g) || ["H"]).join("");
      kanvas.font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
      kanvas.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
      const m = kanvas.measureText(acuan);
      const asc = Math.round(m.fontBoundingBoxAscent), desc = Math.round(m.fontBoundingBoxDescent);
      te.setAttribute("data-ukur-teks", nama + "-" + j);
      bagian.push({
        teks, acuan, teksAtas: rr.top, teksTinggi: rr.height, ascent: asc, descent: desc,
        kapitalAtas: m.actualBoundingBoxAscent, kapitalBawah: m.actualBoundingBoxDescent,
        ukuranFont: parseFloat(cs.fontSize), lineHeight: cs.lineHeight, keluarga: cs.fontFamily, bobot: cs.fontWeight,
        penanda: nama + "-" + j,
      });
    });
    hasil.push({
      nama, kotakAtas: kr.top, kotakBawah: kr.bottom, kotakTinggi: kr.height, kotakLebar: kr.width,
      padding: ckotak.paddingTop + " " + ckotak.paddingRight + " " + ckotak.paddingBottom + " " + ckotak.paddingLeft,
      bagian,
    });
  });
  return hasil;
})()`;

// Font sebenarnya yang dipakai untuk satu elemen (CDP CSS.getPlatformFontsForNode).
async function fontDipakai(kirim, penanda) {
  try {
    const { root } = await kirim("DOM.getDocument", { depth: 0 });
    const { nodeId } = await kirim("DOM.querySelector", { nodeId: root.nodeId, selector: '[data-ukur-teks="' + penanda + '"]' });
    if (!nodeId) return "?";
    const { fonts } = await kirim("CSS.getPlatformFontsForNode", { nodeId });
    return fonts.map((f) => f.familyName + (f.isCustomFont ? " (font bawaan aplikasi)" : " (font sistem)")).join(", ") || "?";
  } catch (e) { return "gagal: " + e.message; }
}

async function ukurTeksSatu(chrome, port, vp, dsf) {
  const { targetId } = await chrome.kirim("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await chrome.kirim("Target.attachToTarget", { targetId, flatten: true });
  const kirim = (m, p) => chrome.kirim(m, p, sessionId);
  const evalJs = async (ekspresi) => {
    const r = await kirim("Runtime.evaluate", { expression: ekspresi, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error("galat di halaman: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };
  const klik = (sel) => evalJs("(() => { const e = [...document.querySelectorAll(" + JSON.stringify(sel) + ")].find((x) => !x.hidden && !x.closest('[hidden]') && x.getBoundingClientRect().width > 0); if (!e) return false; e.click(); return true; })()");
  try {
    await kirim("Page.enable");
    await kirim("DOM.enable");
    await kirim("CSS.enable");
    await kirim("Emulation.setDeviceMetricsOverride", { width: vp.w, height: vp.h, deviceScaleFactor: dsf, mobile: vp.w < 700 });
    await kirim("Page.navigate", { url: "http://127.0.0.1:" + port + "/" });
    let siap = false;
    for (let i = 0; i < 100 && !siap; i++) {
      await tidur(150);
      try { siap = await evalJs("document.readyState === 'complete' && !!document.getElementById('legenda') && !document.getElementById('legenda').hidden"); } catch { /* belum siap */ }
    }
    await tidur(500);
    const semua = [];
    const catatan = [];
    if (!siap) catatan.push("data gunung belum tampil dalam 15 detik");
    const ambil = async (tahap) => {
      const baris = await evalJs(UKUR_TEKS_DI_HALAMAN(tahap, TARGET_TEKS));
      for (const b of baris) {
        if (b.hilang) { semua.push({ nama: b.nama, hilang: true }); continue; }
        const hitung = b.bagian.map((p) => ({ teksAtas: p.teksAtas, ascent: p.ascent, kapitalAtas: p.kapitalAtas, kapitalBawah: p.kapitalBawah }));
        const m = T.gabungTinta(b.kotakAtas, b.kotakBawah, hitung);
        const pertama = b.bagian[0];
        b.font = pertama ? await fontDipakai(kirim, pertama.penanda) : "?";
        b.margin = m;
        semua.push(b);
      }
    };
    await ambil("awal");
    if (await klik("#cari-hp-buka")) await tidur(800);
    await ambil("daftar");
    const bukaBaris = (await klik("#cari-hp-daftar [role=option]")) || (await klik(".panel-baris"));
    if (bukaBaris) await tidur(1000); else catatan.push("tidak ada baris gunung untuk dibuka");
    await ambil("detail");
    return { semua, catatan };
  } finally {
    try { await chrome.kirim("Target.closeTarget", { targetId }); } catch { /* abaikan */ }
  }
}

const DSF_TEKS = [1, 2, 1.25];
const VIEWPORT_TEKS = [{ w: 390, h: 844 }, { w: 1044, h: 542 }];

async function jalankanUkurTeks(chrome, port, rinci) {
  let kode = 0;
  const f = (n) => (Math.round(n * 100) / 100).toFixed(2);
  const fontLapor = new Map();
  const tabel = [];
  for (const vp of VIEWPORT_TEKS) {
    for (const dsf of DSF_TEKS) {
      const label = vp.w + "x" + vp.h + " dsf" + dsf;
      let r;
      try { r = await ukurTeksSatu(chrome, port, vp, dsf); } catch (e) { console.log(label + ": GAGAL UKUR, " + e.message); kode = 2; continue; }
      let terburuk = 0;
      for (const c of r.catatan) console.log(label + " catatan: " + c);
      for (const b of r.semua) {
        if (b.hilang) { if (rinci) console.log(label + " " + b.nama + ": tidak tampil"); continue; }
        if (!b.margin) continue;
        terburuk = Math.max(terburuk, b.margin.selisih);
        const salah = !T.seimbang(b.margin);
        if (salah) kode = kode || 1;
        const fontCatat = b.font + " | " + (b.bagian[0] ? b.bagian[0].keluarga : "");
        fontLapor.set(b.nama, fontCatat);
        if (rinci || salah) {
          console.log(label + " " + b.nama + ": kotak " + f(b.kotakLebar) + "x" + f(b.kotakTinggi) + " padding " + b.padding + " lh " + (b.bagian[0] && b.bagian[0].lineHeight) + " atas " + f(b.margin.atas) + " bawah " + f(b.margin.bawah) + " selisih " + f(b.margin.selisih) + (salah ? " <<<" : "") + " teks \"" + (b.bagian[0] && b.bagian[0].teks) + "\"");
        }
        tabel.push({ label, nama: b.nama, atas: b.margin.atas, bawah: b.margin.bawah, selisih: b.margin.selisih });
      }
      console.log(label + ": selisih terburuk " + f(terburuk) + " px " + (terburuk <= T.BATAS_SELISIH_PX ? "OK" : "MASALAH"));
    }
  }
  for (const [nama, ft] of fontLapor) console.log("font " + nama + ": " + ft);
  return kode;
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
    chrome = await nyalakanChrome(!/^panel-/.test(opsi.aksi));
    if (opsi.aksi === "tooltip") {
      kode = await jalankanUkurTeks(chrome, server.port, opsi.rinci);
      opsi.viewports = [];
      opsi.rinci = false;
    }
    for (const vp of opsi.viewports) {
      const label = vp.w + "x" + vp.h + " " + opsi.aksi;
      let r;
      try { r = await ukurSatu(chrome, server.port, vp, opsi.aksi, opsi.inset); } catch (e) { baris.push(label + ": GAGAL UKUR, " + e.message); kode = 2; continue; }
      const masalah = periksa(r.ukur);
      hasilSemua.push({ viewport: vp, aksi: opsi.aksi, inset: opsi.inset, catatan: r.catatan, ukur: r.ukur, masalah });
      for (const c of r.catatan) baris.push(label + " catatan: " + c);
      if (r.ukur.cariHp) baris.push(label + " jarak: " + M.ringkasCariHp(r.ukur.cariHp));
      if (r.ukur.panel) for (const b of tabelPanel(r.ukur.panel)) baris.push(label + " " + b);
      if (r.ukur.jendelaMenu) for (const b of ringkasJendelaMenu(r.ukur.jendelaMenu)) baris.push(label + " " + b);
      if (/^legenda-pc/.test(opsi.aksi)) {
        baris.push(label + " irisan: " + ringkasIrisanLegenda(r.ukur));
        const l = r.ukur.komponen.find((k) => k.nama === "legenda");
        if (l && r.ukur.kartuGunung && M.irisan(l, r.ukur.kartuGunung)) masalah.push({ jenis: "tabrakan", teks: "legenda x kartu gunung beririsan" });
      }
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
