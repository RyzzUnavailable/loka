// LOKA - Kata Siapa: pembaca perintah (tanpa DOM, tanpa jaringan, tanpa penyimpanan, tanpa AI).
//
// Aturan kata sederhana di sisi browser. Teks pengguna tidak dikembalikan: yang keluar hanya jenis
// perintah, angka level, dan objek gunung asli dari daftar (data MAGMA).

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./kabar"));
  else akar.Perintah = pabrik(akar.Kabar);
})(typeof self !== "undefined" ? self : this, function (Kabar) {
  // Lebih dari ini dianggap kalimat kabar, bukan perintah pendek.
  const BATAS_KATA_PERINTAH = 6;

  const KATA_TERDEKAT = ["terdekat", "dekat", "sekitar", "jarak", "near"];
  // Hanya kata ini yang menerima salah ketik 1 huruf. Kata pendek terlalu mirip kata lain.
  const TERDEKAT_MIRIP = ["terdekat", "sekitar"];
  const KATA_LEVEL = Object.freeze({ normal: 1, waspada: 2, siaga: 3, awas: 4 });
  const TERTINGGI = "tertinggi";
  const PENGISI_KABAR = new Set(["cek", "kabar", "gunung", "api"]);

  const mirip = (kata, sasaran) => Kabar.jarakEdit(kata, sasaran, 1) <= 1;
  const kataTerdekat = (k) => KATA_TERDEKAT.includes(k) || TERDEKAT_MIRIP.some((s) => mirip(k, s));
  const kataTertinggi = (k) => mirip(k, TERTINGGI);
  const kataPerintah = (k) => kataTerdekat(k) || kataTertinggi(k) || Object.prototype.hasOwnProperty.call(KATA_LEVEL, k);

  // Mengembalikan { jenis, level, gunung[], prakiraan, namaTakDikenal, mintaKabar }.
  //   jenis   "kosong" | "belum-muat" | "terdekat" | "level" | "gunung" | "kabar" | "tak-dikenal"
  //   level   1 sampai 4 untuk perintah level; null untuk "tertinggi" dan jenis lain
  //   gunung  [{ gunung, kecocokan }] untuk "gunung" dan "kabar". Kalau ada nama yang tepat,
  //           yang hanya mirip dibuang.
  // Nama gunung selalu menang atas kata perintah, supaya kabar yang menyebut "dekat" tetap kabar.
  function bacaPerintah(teks, daftar) {
    const hasil = { jenis: "tak-dikenal", level: null, gunung: [], prakiraan: false, namaTakDikenal: false, mintaKabar: false };
    const bersih = Kabar.normalisasi(teks);
    if (!bersih) return Object.assign(hasil, { jenis: "kosong" });
    const kata = bersih.split(" ");
    const pendek = kata.length <= BATAS_KATA_PERINTAH;

    // Kata perintah tidak ikut dicocokkan sebagai nama, supaya tidak dikoreksi menjadi nama gunung.
    const tanpaPerintah = kata.filter((k) => !kataPerintah(k)).join(" ");
    const cari = Kabar.cariGunung(tanpaPerintah, Array.isArray(daftar) ? daftar : []);
    hasil.prakiraan = Kabar.cariGunung(bersih, []).prakiraan;

    let temuan = cari.gunung;
    if (temuan.some((t) => t.kecocokan === "tepat")) temuan = temuan.filter((t) => t.kecocokan !== "mirip");
    const adaDaftar = Array.isArray(daftar) && daftar.length > 0;

    if (temuan.length) return Object.assign(hasil, { jenis: pendek ? "gunung" : "kabar", gunung: temuan });

    if (pendek && kata.some(kataTerdekat)) return Object.assign(hasil, { jenis: "terdekat" });
    if (pendek) {
      const level = kata.find((k) => Object.prototype.hasOwnProperty.call(KATA_LEVEL, k));
      if (level || kata.some(kataTertinggi)) {
        return Object.assign(hasil, { jenis: adaDaftar ? "level" : "belum-muat", level: level ? KATA_LEVEL[level] : null });
      }
    }
    if (!adaDaftar) return Object.assign(hasil, { jenis: "belum-muat" });
    hasil.namaTakDikenal = cari.jenis === "nama-tak-dikenal";
    hasil.mintaKabar = kata.includes("kabar") && kata.every((k) => PENGISI_KABAR.has(k));
    return hasil;
  }

  return { BATAS_KATA_PERINTAH, bacaPerintah };
});
