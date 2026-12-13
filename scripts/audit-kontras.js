#!/usr/bin/env node
// LOKA - audit kontras WCAG 2.x. Membaca token dari public/tokens.css (dan blok :root lama di
// public/style.css untuk token galat), menghitung rasio tiap pasangan teks dan latar yang dipakai
// komponen, lalu mencetak tabel. Tanpa paket tambahan.
//
//   node scripts/audit-kontras.js          cetak tabel, keluar 1 kalau ada pasangan gagal
//
// Ambang: 4.5 untuk teks biasa, 3 untuk teks besar dan elemen UI (cincin fokus, ikon).

"use strict";

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const BERKAS = [path.join(ROOT, "public", "tokens.css"), path.join(ROOT, "public", "style.css")];

// ---- Baca token ----
// Ambil semua "--nama: nilai;" dari blok :root. Nilai berisi var(--lain) diselesaikan nanti.
function bacaToken(css) {
  const token = {};
  const tanpaKomentar = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const blok of tanpaKomentar.matchAll(/:root\s*\{([\s\S]*?)\n\}/g)) {
    for (const m of blok[1].matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
      if (!(m[1] in token)) token[m[1]] = m[2].trim();
    }
  }
  return token;
}

function muatToken(berkas = BERKAS) {
  const gabung = {};
  for (const b of berkas) {
    if (!fs.existsSync(b)) continue;
    // tokens.css didahulukan: kalau nama sama, nilainya yang dipakai.
    for (const [k, v] of Object.entries(bacaToken(fs.readFileSync(b, "utf8")))) {
      if (!(k in gabung)) gabung[k] = v;
    }
  }
  return gabung;
}

// ---- Warna ----
function selesaikan(nilai, token, tumpukan = []) {
  const m = /^var\((--[a-z0-9-]+)\)$/i.exec(nilai.trim());
  if (!m) return nilai.trim();
  if (tumpukan.includes(m[1])) throw new Error("var melingkar: " + m[1]);
  if (!(m[1] in token)) throw new Error("token tidak ada: " + m[1]);
  return selesaikan(token[m[1]], token, tumpukan.concat(m[1]));
}

function oklchKeSrgb(L, C, hDeg) {
  const h = (hDeg * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return lin.map((v) => Math.min(1, Math.max(0, v)));
}

// Hasil: [r, g, b] linear (0..1), siap dipakai untuk luminans.
function keLinear(nilai) {
  const hex = /^#([0-9a-f]{6})$/i.exec(nilai);
  if (hex) {
    return [0, 2, 4].map((i) => {
      const v = parseInt(hex[1].slice(i, i + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
  }
  const ok = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)\s*\)$/i.exec(nilai);
  if (ok) {
    const L = ok[2] ? parseFloat(ok[1]) / 100 : parseFloat(ok[1]);
    return oklchKeSrgb(L, parseFloat(ok[3]), parseFloat(ok[4]));
  }
  throw new Error("format warna tidak dikenal: " + nilai);
}

function luminans([r, g, b]) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function rasio(a, b) {
  const x = luminans(keLinear(a));
  const y = luminans(keLinear(b));
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// Warna tembus pandang "rgb(r g b / a)" di atas dasar heksa: hasil campurannya dalam heksa.
function campur(atas, dasar) {
  const m = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/.exec(atas);
  const h = /^#([0-9a-f]{6})$/i.exec(dasar);
  if (!m || !h) throw new Error("tidak bisa dicampur: " + atas + " di " + dasar);
  const a = Number(m[4]);
  return "#" + [0, 1, 2].map((i) => Math.round(a * Number(m[i + 1]) + (1 - a) * parseInt(h[1].slice(i * 2, i * 2 + 2), 16)).toString(16).padStart(2, "0")).join("");
}

// ---- Pasangan yang dipakai komponen ----
// [nama, token teks, token latar, ambang, token dasar bila latarnya tembus pandang]. Ambang 4.5 teks biasa, 3 teks besar dan elemen UI.
const TEKS = 4.5;
const UI = 3;
const PASANGAN = [
  ["Teks utama di permukaan", "--warna-teks-utama", "--warna-permukaan-dasar", TEKS],
  ["Teks utama di zaitun-100", "--warna-teks-utama", "--warna-permukaan-latar", TEKS],
  ["Teks redup di permukaan", "--warna-teks-redup", "--warna-permukaan-dasar", TEKS],
  ["Teks redup di zaitun-100", "--warna-teks-redup", "--warna-permukaan-latar", TEKS],
  ["Placeholder cari", "--warna-teks-redup", "--warna-permukaan-dasar", TEKS],
  ["Label legenda (Level)", "--warna-teks-redup", "--warna-permukaan-dasar", TEKS],
  ["Teks tombol tegas", "--warna-teks-terbalik", "--warna-aksi-tegas", TEKS],
  ["Teks tombol aksi utama", "--warna-teks-di-aksi", "--warna-aksi-utama", TEKS],
  ["Bar fitur tidak aktif", "--warna-teks-terbalik", "--warna-permukaan-gelap", TEKS],
  ["Bar fitur Segera (redup)", "--warna-teks-terbalik-redup", "--warna-permukaan-gelap", TEKS],
  ["Bar fitur aktif", "--warna-teks-utama", "--warna-permukaan-dasar", TEKS],
  ["Kata Siapa pil", "--warna-teks-terbalik", "--warna-permukaan-gelap-tekan", TEKS],
  ["Kata Siapa pil Segera (redup)", "--warna-teks-terbalik-redup", "--warna-permukaan-gelap-tekan", TEKS],
  ["Pita data usang", "--warna-teks-terbalik", "--warna-zaitun-800", TEKS],
  ["Pesan galat (merah)", "--galat", "--permukaan", TEKS],
  ["Tautan sumber di strip", "--warna-teks-utama", "--warna-permukaan-dasar", TEKS],
  ["Tooltip", "--warna-zaitun-50", "--warna-zaitun-900", TEKS],
  ["Toast", "--warna-teks-terbalik", "--warna-permukaan-terbalik", TEKS],
  ["Baris panel terpilih", "--warna-zaitun-50", "--warna-zaitun-700", TEKS],
  ["Penanda item menu aktif di zaitun-100", "--warna-zaitun-700", "--warna-zaitun-100", UI],
  ["Penanda item menu aktif di permukaan menu", "--warna-zaitun-700", "--warna-permukaan-dasar", UI],
  ["Level 1 (teks di level)", "--warna-teks-di-level-1", "--warna-level-1-latar", TEKS],
  ["Level 2 (teks di level)", "--warna-teks-di-level-2", "--warna-level-2-latar", TEKS],
  ["Level 3 (teks di level)", "--warna-teks-di-level-3", "--warna-level-3-latar", TEKS],
  ["Level 4 (teks di level)", "--warna-teks-di-level-4", "--warna-level-4-latar", TEKS],
  ["Logo kampus (mask) di menu", "--warna-zaitun-700", "--warna-permukaan-dasar", TEKS],
  ["Teks dan ikon hapus di krem", "--warna-hapus", "--warna-permukaan-dasar", TEKS],
  ["Teks hapus di zaitun-100 (hover)", "--warna-hapus", "--warna-permukaan-latar", TEKS],
  ["Hapus data saya saat hover/tekan", "--warna-hapus", "--warna-hapus-tekan", TEKS, "--warna-permukaan-dasar"],
  ["Teks tombol hapus", "--warna-teks-di-hapus", "--warna-hapus", TEKS],
  ["Cincin fokus di permukaan", "--warna-fokus-cincin", "--warna-permukaan-dasar", UI],
  ["Cincin fokus di zaitun-100", "--warna-fokus-cincin", "--warna-permukaan-latar", UI],
  ["Cincin fokus terbalik di bar", "--warna-fokus-cincin-terbalik", "--warna-permukaan-gelap", UI],
  ["Cincin fokus terbalik di pita", "--warna-fokus-cincin-terbalik", "--warna-zaitun-800", UI],
];

function hitung(token = muatToken()) {
  return PASANGAN.map(([nama, teks, latar, ambang, dasar]) => {
    const t = selesaikan("var(" + teks + ")", token);
    let l = selesaikan("var(" + latar + ")", token);
    if (dasar) l = campur(l, selesaikan("var(" + dasar + ")", token));
    const r = rasio(t, l);
    return { nama, teks, latar, ambang, rasio: r, lolos: r >= ambang };
  });
}

// Pilih teks terang atau gelap untuk satu latar: yang rasionya lebih tinggi.
function pilihTeks(latar, terang, gelap) {
  return rasio(terang, latar) >= rasio(gelap, latar) ? "terang" : "gelap";
}

function cetak(hasil) {
  const lebar = Math.max(...hasil.map((h) => h.nama.length));
  console.log("Pasangan".padEnd(lebar), " Rasio  Ambang  Hasil");
  for (const h of hasil) {
    console.log(h.nama.padEnd(lebar), String(h.rasio.toFixed(2)).padStart(6), String(h.ambang).padStart(6), " ", h.lolos ? "lolos" : "GAGAL");
  }
}

module.exports = { bacaToken, muatToken, selesaikan, rasio, hitung, pilihTeks, PASANGAN };

if (require.main === module) {
  const token = muatToken();
  const hasil = hitung(token);
  cetak(hasil);
  console.log("\nAturan teks di atas level (terang = zaitun-50, gelap = zaitun-900):");
  for (const n of [1, 2, 3, 4]) {
    const latar = selesaikan("var(--warna-level-" + n + "-latar)", token);
    const terang = selesaikan("var(--warna-zaitun-50)", token);
    const gelap = selesaikan("var(--warna-zaitun-900)", token);
    console.log("  Level " + n + ": terang " + rasio(terang, latar).toFixed(2) + ", gelap " + rasio(gelap, latar).toFixed(2) + " -> " + pilihTeks(latar, terang, gelap));
  }
  const gagal = hasil.filter((h) => !h.lolos);
  process.exit(gagal.length ? 1 : 0);
}
