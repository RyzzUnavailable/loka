// LOKA - fungsi murni untuk mengukur keseimbangan teks di dalam kotak (dipakai scripts/ukur-tampilan.js, aksi "tooltip").
// Tanpa Chrome, tanpa jaringan, mudah dites.
//
// Margin tinta = jarak dari tepi kotak ke tinta huruf kapital dan angka (bukan descender):
//   atas  = tinta atas - tepi atas kotak
//   bawah = tepi bawah kotak - tinta bawah
// Baseline = atas kotak teks + ascent font. Tinta atas = baseline - tinggi kapital. Tinta bawah = baseline + turun kapital (sekitar 0).

"use strict";

const BATAS_SELISIH_PX = 1;

// ukuran: { kotakAtas, kotakBawah, teksAtas, ascent, kapitalAtas, kapitalBawah }
function marginTinta(u) {
  const baseline = u.teksAtas + u.ascent;
  const tintaAtas = baseline - u.kapitalAtas;
  const tintaBawah = baseline + u.kapitalBawah;
  const atas = tintaAtas - u.kotakAtas;
  const bawah = u.kotakBawah - tintaBawah;
  return { atas, bawah, selisih: Math.abs(atas - bawah) };
}

// Beberapa teks dalam satu kotak (misalnya label dan "Segera"): tinta atas paling atas, tinta bawah paling bawah.
function gabungTinta(kotakAtas, kotakBawah, daftar) {
  if (!daftar.length) return null;
  let atasMin = Infinity, bawahMaks = -Infinity;
  for (const u of daftar) {
    const baseline = u.teksAtas + u.ascent;
    atasMin = Math.min(atasMin, baseline - u.kapitalAtas);
    bawahMaks = Math.max(bawahMaks, baseline + u.kapitalBawah);
  }
  const atas = atasMin - kotakAtas;
  const bawah = kotakBawah - bawahMaks;
  return { atas, bawah, selisih: Math.abs(atas - bawah) };
}

function seimbang(hasil, batas = BATAS_SELISIH_PX) {
  return hasil.selisih <= batas + 1e-9;
}

// Geser vertikal (px, positif = turun) yang menyamakan margin atas dan bawah. Dibagi ukuran font jadi em
// untuk token --koreksi-teks-vertikal.
function koreksiEm(hasil, ukuranFont) {
  return ukuranFont > 0 ? (hasil.bawah - hasil.atas) / 2 / ukuranFont : 0;
}

module.exports = { marginTinta, gabungTinta, seimbang, koreksiEm, BATAS_SELISIH_PX };
