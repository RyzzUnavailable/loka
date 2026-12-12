// LOKA - pembuat ikon aplikasi. Jalankan sekali: node scripts/buat-ikon.js
//
// Tanpa paket tambahan. Bentuknya sederhana (kotak bersudut, trapesium gunung, titik penanda),
// jadi digambar sendiri dengan pengambilan sampel 4x4 per piksel lalu disimpan sebagai PNG
// memakai zlib bawaan Node. Geometri SVG dan PNG berasal dari satu tempat (BENTUK di bawah),
// jadi keduanya tidak bisa berbeda.
//
// Hasil (di public/ikon/): loka.svg, loka-192.png, loka-512.png, loka-512-maskable.png,
// apple-touch-180.png. Warna dari public/tokens.css.

const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const FOLDER = path.join(__dirname, "..", "public", "ikon");

// Warna dari tokens.css: zaitun-700, zaitun-50, aksen-dekor.
const LATAR = "#414833";
const GUNUNG = "#FCFDF5";
const TITIK = "#BC6C25";

// Kanvas 512. Gunung berupa trapesium dan titik penanda di atasnya (sama dengan favicon, skala 8).
const GUNUNG_TITIK = [[64, 416], [192, 192], [320, 192], [448, 416]];
const TITIK_PUSAT = [256, 128];
const TITIK_JARI = 32;
const SUDUT_KOTAK = 112; // 22 persen, untuk ikon "any"

// Isi diperkecil terhadap pusat. Maskable: harus muat di lingkaran aman (jari 40 persen = 204).
// Sudut terjauh gunung berjarak 250 dari pusat, jadi skala 0.78 -> 195.
const SKALA_ANY = 1;
const SKALA_MASKABLE = 0.78;
const SKALA_APPLE = 0.9;

function skalakan([x, y], s) {
  return [256 + (x - 256) * s, 256 + (y - 256) * s];
}

function bentuk(s) {
  return {
    gunung: GUNUNG_TITIK.map((p) => skalakan(p, s)),
    titik: skalakan(TITIK_PUSAT, s),
    jari: TITIK_JARI * s,
  };
}

const bulat = (n) => Math.round(n * 100) / 100;

function buatSvg() {
  const b = bentuk(SKALA_ANY);
  const poligon = b.gunung.map((p) => p.map(bulat).join(" ")).join(" ");
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">',
    `  <rect width="512" height="512" rx="${SUDUT_KOTAK}" fill="${LATAR}"/>`,
    `  <polygon points="${poligon}" fill="${GUNUNG}"/>`,
    `  <circle cx="${bulat(b.titik[0])}" cy="${bulat(b.titik[1])}" r="${bulat(b.jari)}" fill="${TITIK}"/>`,
    "</svg>",
    "",
  ].join("\r\n");
}

// ---- Rasterizer ----

function hex(h) {
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
}

// Titik (x, y) ada di dalam poligon cembung (titik sudut berurutan).
function didalamPoligon(x, y, poli) {
  let tanda = 0;
  for (let i = 0; i < poli.length; i++) {
    const [ax, ay] = poli[i];
    const [bx, by] = poli[(i + 1) % poli.length];
    const silang = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (silang === 0) continue;
    const t = silang > 0 ? 1 : -1;
    if (tanda === 0) tanda = t;
    else if (t !== tanda) return false;
  }
  return true;
}

function didalamKotak(x, y, ukuran, r) {
  if (x < 0 || y < 0 || x > ukuran || y > ukuran) return false;
  const cx = x < r ? r : x > ukuran - r ? ukuran - r : x;
  const cy = y < r ? r : y > ukuran - r ? ukuran - r : y;
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

// Gambar ikon `px` x `px`. bulatan: sudut kotak membulat dan tembus pandang di luarnya.
// Tanpa bulatan: kotak penuh dan buram (maskable dan apple-touch).
function gambar(px, skala, bulatan) {
  const b = bentuk(skala);
  const [rL, gL, bL] = hex(LATAR);
  const [rG, gG, bG] = hex(GUNUNG);
  const [rT, gT, bT] = hex(TITIK);
  const f = 512 / px; // piksel -> koordinat kanvas 512
  const N = 4;
  const data = Buffer.alloc(px * px * 4);

  for (let py = 0; py < px; py++) {
    for (let pxl = 0; pxl < px; pxl++) {
      let a = 0, r = 0, g = 0, bb = 0;
      for (let sy = 0; sy < N; sy++) {
        for (let sx = 0; sx < N; sx++) {
          const x = (pxl + (sx + 0.5) / N) * f;
          const y = (py + (sy + 0.5) / N) * f;
          if (bulatan && !didalamKotak(x, y, 512, SUDUT_KOTAK)) continue;
          let w;
          if ((x - b.titik[0]) ** 2 + (y - b.titik[1]) ** 2 <= b.jari ** 2) w = [rT, gT, bT];
          else if (didalamPoligon(x, y, b.gunung)) w = [rG, gG, bG];
          else w = [rL, gL, bL];
          a += 1; r += w[0]; g += w[1]; bb += w[2];
        }
      }
      const o = (py * px + pxl) * 4;
      if (a > 0) {
        data[o] = Math.round(r / a);
        data[o + 1] = Math.round(g / a);
        data[o + 2] = Math.round(bb / a);
      }
      data[o + 3] = Math.round((a / (N * N)) * 255);
    }
  }
  return data;
}

// ---- Penulis PNG (RGBA 8 bit) ----

const TABEL_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = TABEL_CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function potongan(jenis, isi) {
  const panjang = Buffer.alloc(4);
  panjang.writeUInt32BE(isi.length);
  const badan = Buffer.concat([Buffer.from(jenis, "ascii"), isi]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(badan));
  return Buffer.concat([panjang, badan, crc]);
}

function buatPng(px, rgba) {
  const kepala = Buffer.alloc(13);
  kepala.writeUInt32BE(px, 0);
  kepala.writeUInt32BE(px, 4);
  kepala[8] = 8; // kedalaman bit
  kepala[9] = 6; // RGBA
  const baris = Buffer.alloc((px * 4 + 1) * px);
  for (let y = 0; y < px; y++) {
    baris[y * (px * 4 + 1)] = 0; // filter: none
    rgba.copy(baris, y * (px * 4 + 1) + 1, y * px * 4, (y + 1) * px * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    potongan("IHDR", kepala),
    potongan("IDAT", zlib.deflateSync(baris, { level: 9 })),
    potongan("IEND", Buffer.alloc(0)),
  ]);
}

// ---- Jalankan ----

fs.mkdirSync(FOLDER, { recursive: true });
fs.writeFileSync(path.join(FOLDER, "loka.svg"), buatSvg());

const DAFTAR = [
  ["loka-192.png", 192, SKALA_ANY, true],
  ["loka-512.png", 512, SKALA_ANY, true],
  ["loka-512-maskable.png", 512, SKALA_MASKABLE, false],
  ["apple-touch-180.png", 180, SKALA_APPLE, false],
];
for (const [nama, px, skala, bulatan] of DAFTAR) {
  fs.writeFileSync(path.join(FOLDER, nama), buatPng(px, gambar(px, skala, bulatan)));
  console.log("dibuat: public/ikon/" + nama);
}
console.log("dibuat: public/ikon/loka.svg");
