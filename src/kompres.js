// LOKA - kompresi gzip untuk respons teks, memakai zlib bawaan Node (tanpa paket).
// Hanya pembungkus res.write/res.end: isi, status, ETag, dan header lain tidak diubah.
// Hasil kompresi disimpan di memori (kunci: path + ETag), dengan batas jumlah dan ukuran.

const zlib = require("node:zlib");

// html, css, js, json (termasuk /api), svg, webmanifest, xml. Selain itu tidak dikompres.
const TIPE_TEKS = /^text\/|[/+](json|javascript|xml)(\s*;|$)|^image\/svg\+xml/i;

// Ada token gzip (atau *) dengan q > 0 di Accept-Encoding.
function terimaGzip(nilai) {
  if (!nilai) return false;
  for (const bagian of String(nilai).split(",")) {
    const [nama, ...param] = bagian.trim().toLowerCase().split(";");
    if (nama !== "gzip" && nama !== "*") continue;
    const q = param.map((p) => p.trim()).find((p) => p.startsWith("q="));
    if (!q || Number(q.slice(2)) > 0) return true;
  }
  return false;
}

function buatKompresi({ minByte = 1024, maksEntri = 64, maksByte = 4 * 1024 * 1024 } = {}) {
  const simpanan = new Map(); // kunci -> Buffer terkompres, urutan masuk = urutan buang
  let totalByte = 0;

  function simpan(kunci, isi) {
    if (isi.length > maksByte) return;
    simpanan.set(kunci, isi);
    totalByte += isi.length;
    for (const [k, v] of simpanan) {
      if (simpanan.size <= maksEntri && totalByte <= maksByte) break;
      simpanan.delete(k);
      totalByte -= v.length;
    }
  }

  function middleware(req, res, next) {
    // Vary selalu ada, juga untuk respons yang tidak dikompres.
    res.vary("Accept-Encoding");
    if (req.method !== "GET" || !terimaGzip(req.headers["accept-encoding"])) return next();

    const tulisAsli = res.write;
    const akhiriAsli = res.end;
    let mode = null; // null = belum diputuskan, "lewat" = apa adanya, "tampung" = dikumpulkan
    const potongan = [];

    function putuskan() {
      const tipe = String(res.getHeader("Content-Type") || "");
      const cc = String(res.getHeader("Cache-Control") || "");
      const layak =
        res.statusCode === 200 &&
        !res.getHeader("Content-Encoding") &&
        !/no-transform/i.test(cc) &&
        TIPE_TEKS.test(tipe);
      mode = layak ? "tampung" : "lewat";
    }

    function ubah(bagian, pengodean) {
      return Buffer.isBuffer(bagian) ? bagian : Buffer.from(bagian, typeof pengodean === "string" ? pengodean : "utf8");
    }

    res.write = function (bagian, pengodean, cb) {
      if (mode === null) putuskan();
      if (mode === "lewat") return tulisAsli.call(res, bagian, pengodean, cb);
      if (bagian != null) potongan.push(ubah(bagian, pengodean));
      const panggil = typeof pengodean === "function" ? pengodean : cb;
      if (typeof panggil === "function") process.nextTick(panggil);
      return true;
    };

    res.end = function (bagian, pengodean, cb) {
      if (typeof bagian === "function") [bagian, pengodean, cb] = [undefined, undefined, bagian];
      else if (typeof pengodean === "function") [pengodean, cb] = [undefined, pengodean];
      if (mode === null) putuskan();
      if (mode === "lewat") return akhiriAsli.call(res, bagian, pengodean, cb);

      if (bagian != null) potongan.push(ubah(bagian, pengodean));
      const isi = Buffer.concat(potongan);
      res.write = tulisAsli;
      res.end = akhiriAsli;
      if (isi.length < minByte) return akhiriAsli.call(res, isi, cb);

      const etag = res.getHeader("ETag");
      const kunci = etag ? req.path + "|" + etag : null;
      const selesai = (terkompres) => {
        res.setHeader("Content-Encoding", "gzip");
        res.setHeader("Content-Length", terkompres.length);
        // ETag kuat tidak boleh dipakai untuk isi yang sudah berubah bentuk.
        if (etag && !String(etag).startsWith("W/")) res.setHeader("ETag", "W/" + etag);
        akhiriAsli.call(res, terkompres, cb);
      };
      const ada = kunci && simpanan.get(kunci);
      if (ada) {
        selesai(ada);
      } else {
        zlib.gzip(isi, { level: 9 }, (galat, hasil) => {
          if (galat) return akhiriAsli.call(res, isi, cb); // gagal kompres: kirim apa adanya
          if (kunci) simpan(kunci, hasil);
          selesai(hasil);
        });
      }
      return res;
    };

    next();
  }

  middleware.jumlahEntri = () => simpanan.size;
  middleware.totalByte = () => totalByte;
  return middleware;
}

module.exports = { buatKompresi, terimaGzip };
