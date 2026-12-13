// LOKA - fungsi murni untuk scripts/ukur-tampilan.js. Tanpa Chrome, tanpa jaringan, mudah dites.
// Persegi panjang berbentuk { x, y, w, h } dalam piksel CSS.

"use strict";

const EPS = 0.01;

// Panjang irisan dua persegi panjang. Sisi yang hanya bersentuhan (irisan 0) tidak dihitung bertabrakan.
function irisan(a, b) {
  const lebar = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const tinggi = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (lebar > EPS && tinggi > EPS) return { w: lebar, h: tinggi };
  return null;
}

function bertabrakan(a, b) {
  return irisan(a, b) !== null;
}

// Salah satu persegi panjang berada sepenuhnya di dalam yang lain (bukan tabrakan, tapi bersarang).
function berisi(luar, dalam) {
  return dalam.x >= luar.x - EPS && dalam.y >= luar.y - EPS &&
    dalam.x + dalam.w <= luar.x + luar.w + EPS && dalam.y + dalam.h <= luar.y + luar.h + EPS;
}

function kelipatan8(n, kelipatan = 8) {
  const sisa = Math.abs(n) % kelipatan;
  return sisa < EPS || kelipatan - sisa < EPS;
}

// Jarak kosong antara dua persegi panjang yang tidak beririsan, dan sumbunya.
// Mengembalikan null kalau beririsan atau kedua sumbu tidak saling berhadapan (sudut ke sudut).
function jarakAntar(a, b) {
  const tumpangX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > EPS;
  const tumpangY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > EPS;
  if (tumpangX && tumpangY) return null;
  if (tumpangX) {
    const jarak = a.y < b.y ? b.y - (a.y + a.h) : a.y - (b.y + b.h);
    return { sumbu: "y", jarak };
  }
  if (tumpangY) {
    const jarak = a.x < b.x ? b.x - (a.x + a.w) : a.x - (b.x + b.w);
    return { sumbu: "x", jarak };
  }
  return null;
}

// Letak x atau y sebuah komponen dianggap benar kalau jarak ke tepi layar yang mana pun
// (kiri atau kanan, atas atau bawah) kelipatan 8. Komponen yang menempel di bawah tidak
// disalahkan hanya karena tinggi layar bukan kelipatan 8.
// Dua pengecualian lagi (U18): komponen yang dipusatkan (jarak kiri sama dengan jarak kanan, mis. margin auto
// atau max-width di tengah) tidak disalahkan karena x absolutnya, dan komponen yang menempel ke bawah
// tidak disalahkan karena y absolutnya (cukup jarak ke tepi bawah kelipatan 8, sudah dicek di atas).
// Komponen yang menempel tepat di safe area (mis. 47 di bawah poni) juga tidak disalahkan.
// Juga tidak disalahkan kalau jaraknya ke komponen tetangga (mis. strip sumber di bawah) kelipatan 8: komponen yang
// menempel ke strip memakai jarak itu, bukan tinggi layar.
function letakSesuai(r, lebarLayar, tinggiLayar, aman = {}, tetangga = []) {
  const kePemilik = (sumbu) => tetangga.some((o) => {
    const g = o !== r ? jarakAntar(r, o) : null;
    return g && g.sumbu === sumbu && g.jarak > EPS && kelipatan8(g.jarak);
  });
  const kiri = r.x, kanan = lebarLayar - (r.x + r.w);
  const atas = r.y, bawah = tinggiLayar - (r.y + r.h);
  const pas = (a, b) => b !== undefined && b > 0 && Math.abs(a - b) < EPS;
  const x = kelipatan8(kiri) || kelipatan8(kanan) || Math.abs(kiri - kanan) < EPS || pas(kiri, aman.kiri) || pas(kanan, aman.kanan) || kePemilik("x");
  const y = kelipatan8(atas) || kelipatan8(bawah) || Math.abs(atas - bawah) < EPS || pas(atas, aman.atas) || pas(bawah, aman.bawah) || kePemilik("y");
  return { x, y };
}

// Ukuran w atau h sesuai kalau kelipatan 8 (atau 8n + 1 untuk garis 1px), atau komponen membentang di antara dua
// jarak tepi yang sama-sama kelipatan 8 (mis. kartu margin 16 kiri dan kanan: lebarnya ikut layar).
function ukuranSesuai(r, lebarLayar, tinggiLayar) {
  const bentang = (awal, panjang, total) => kelipatan8(awal) && kelipatan8(total - (awal + panjang));
  const ok = (n, awal, total) => n <= 1.01 || kelipatan8(n) || kelipatan8(n - 1) || bentang(awal, n, total);
  return { w: ok(r.w, r.x, lebarLayar), h: ok(r.h, r.y, tinggiLayar) };
}

// Jarak-jarak di dalam layar cari HP (piksel CSS), dari kotak { x, y, w, h } tiap bagian.
function jarakCariHp(c) {
  const k = c.kartu;
  const j = {
    atas: c.kolom.y - k.y,
    kiri: c.kolom.x - k.x,
    kanan: (k.x + k.w) - (c.tutup.x + c.tutup.w),
    kolomKeJudul: c.kepala.y - (c.baris.y + c.baris.h),
    judulKeDaftar: c.daftar ? c.daftar.y - (c.kepala.y + c.kepala.h) : null,
    tinggiKolom: c.kolom.h,
    tinggiTutup: c.tutup.h,
  };
  for (const n of Object.keys(j)) if (j[n] !== null) j[n] = Math.round(j[n] * 100) / 100;
  return j;
}

function ringkasCariHp(c) {
  const j = jarakCariHp(c);
  return "atas " + j.atas + ", kiri " + j.kiri + ", kanan(X) " + j.kanan + ", kolom-judul " + j.kolomKeJudul +
    ", judul-daftar " + j.judulKeDaftar + ", tinggi kolom " + j.tinggiKolom + ", tinggi X " + j.tinggiTutup;
}

// Aturan layar cari HP: atas, kiri, dan kanan baris cari ke tepi kartu sama (16), kolom ke judul 16,
// tinggi kolom dan tombol X tetap 48. Mengembalikan daftar pesan pelanggaran.
function periksaCariHp(c, ukuran = 16) {
  const j = jarakCariHp(c);
  const salah = [];
  const sama = (a, b) => Math.abs(a - b) < EPS;
  for (const [n, v] of [["atas", j.atas], ["kiri", j.kiri], ["kanan", j.kanan], ["kolom ke judul", j.kolomKeJudul]]) {
    if (!sama(v, ukuran)) salah.push("jarak " + n + " = " + v + " (harus " + ukuran + ")");
  }
  if (!sama(j.tinggiKolom, 48)) salah.push("tinggi kolom cari = " + j.tinggiKolom + " (harus 48)");
  if (!sama(j.tinggiTutup, 48)) salah.push("tinggi tombol X = " + j.tinggiTutup + " (harus 48)");
  return salah;
}

// ---- Warna dan kontras (WCAG 2.x) ----

function hexKeRgb(teks) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(teks.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

function oklchKeRgb(L, C, hDeg) {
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
  return lin.map((v) => {
    const c = Math.min(1, Math.max(0, v));
    const g = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
    return Math.round(g * 255);
  });
}

// Menerima "#rrggbb", "#rgb", "rgb(r, g, b)", "oklch(L C H)" (L boleh persen). Selain itu null.
function bacaWarna(teks) {
  if (typeof teks !== "string") return null;
  const t = teks.trim();
  const hex = hexKeRgb(t);
  if (hex) return hex;
  let m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(t);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  m = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)/i.exec(t);
  if (m) return oklchKeRgb(m[2] ? Number(m[1]) / 100 : Number(m[1]), Number(m[3]), Number(m[4]));
  return null;
}

function luminans([r, g, b]) {
  const lin = (v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function rasioKontras(a, b) {
  const la = luminans(a);
  const lb = luminans(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// ---- Argumen ----

const VIEWPORT_BAWAAN = "320x568,360x640,390x844,640x360";
const AKSI = ["default", "krb-nyala", "sheet-detail", "menu-terbuka", "legenda-terbuka", "cari-hp-terbuka", "panel-pc", "panel-tablet", "legenda-pc", "legenda-pc-panel", "dialog-menu", "tooltip", "halaman-404", "kata-siapa", "kata-siapa-awal-pc", "kata-siapa-hasil", "kata-siapa-pc", "kata-siapa-terdekat", "kata-siapa-terdekat-pc", "kata-siapa-level", "kata-siapa-nama", "kata-siapa-elevasi", "kata-siapa-provinsi", "kata-siapa-menu", "kata-siapa-banding", "kata-siapa-terendah", "kata-siapa-pulau", "kata-siapa-jumlah", "kata-siapa-waktu", "kata-siapa-takdikenal", "kata-siapa-contoh", "kata-siapa-kosong", "kata-siapa-tanpatitik", "segera-pijak", "pijak", "pijak-kata-siapa"];

function bacaViewport(teks) {
  const hasil = [];
  for (const bagian of String(teks).split(",")) {
    const m = /^\s*(\d{2,5})x(\d{2,5})\s*$/.exec(bagian);
    if (!m) throw new Error('viewport tidak valid: "' + bagian.trim() + '" (contoh: 390x844)');
    hasil.push({ w: Number(m[1]), h: Number(m[2]) });
  }
  return hasil;
}

function bacaInset(teks) {
  const bagian = String(teks).split(",").map((s) => s.trim());
  if (bagian.length !== 4 || bagian.some((s) => !/^\d+(\.\d+)?$/.test(s))) {
    throw new Error('--inset harus "atas,kanan,bawah,kiri" berisi angka, contoh 47,0,34,0');
  }
  const [atas, kanan, bawah, kiri] = bagian.map(Number);
  return { atas, kanan, bawah, kiri };
}

function bacaArgumen(argv) {
  const opsi = { viewports: bacaViewport(VIEWPORT_BAWAAN), aksi: "default", inset: { atas: 0, kanan: 0, bawah: 0, kiri: 0 }, rinci: false, kontras: null };
  const nilai = (i, nama) => {
    if (i + 1 >= argv.length) throw new Error(nama + " butuh nilai");
    return argv[i + 1];
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--viewports") opsi.viewports = bacaViewport(nilai(i++, a));
    else if (a === "--aksi") {
      opsi.aksi = nilai(i++, a);
      if (!AKSI.includes(opsi.aksi)) throw new Error("aksi tidak dikenal: " + opsi.aksi + " (pilihan: " + AKSI.join(", ") + ")");
    } else if (a === "--inset") opsi.inset = bacaInset(nilai(i++, a));
    else if (a === "--rinci") opsi.rinci = true;
    else if (a === "--kontras") opsi.kontras = nilai(i++, a);
    else throw new Error("argumen tidak dikenal: " + a);
  }
  return opsi;
}

module.exports = {
  irisan, bertabrakan, berisi, kelipatan8, jarakAntar, letakSesuai, ukuranSesuai, jarakCariHp, ringkasCariHp, periksaCariHp,
  bacaWarna, rasioKontras, bacaArgumen, bacaViewport, bacaInset, AKSI, VIEWPORT_BAWAAN,
};
