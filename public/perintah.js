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

  // Jumlah gunung pada jawaban "gunung api tertinggi" (elevasi).
  const JUMLAH_ELEVASI = 3;
  // Kata yang boleh ada sebelum "di" pada perintah "gunung di <provinsi>". Selain ini dianggap kalimat lain.
  const PENGISI_PROVINSI = new Set(["cek", "daftar", "lihat", "apa", "saja", "yang", "ada", "gunung", "api"]);
  const KATA_ELEVASI = ["elevasi", "mdpl"];
  const AWALAN_PROVINSI = /^(provinsi )?(daerah istimewa )?/;

  // Nama provinsi yang dipakai daftar gunung, kunci = bentuk normal. Satu nilai data bisa memuat dua provinsi
  // ("SUMATERA BARAT, JAMBI" atau "Daerah Istimewa Yogyakarta dan Jawa Tengah"), jadi dipecah dulu.
  function provinsiGunung(g) {
    return String((g && g.provinsi) || "")
      .split(/,|\/|&|\bdan\b/i)
      .map((s) => ({ kunci: Kabar.normalisasi(s).replace(AWALAN_PROVINSI, ""), tulisan: s.trim() }))
      .filter((p) => p.kunci);
  }

  // "gunung di jawa timur": cari provinsi yang paling mirip dengan kata setelah "di". Salah ketik 1 huruf
  // (nama panjang: 2 huruf) diterima. Mengembalikan { nama, gunung[] } atau null.
  function cariProvinsi(kata, daftar) {
    const di = kata.indexOf("di");
    if (di < 0 || !kata.slice(0, di).every((k) => PENGISI_PROVINSI.has(k))) return null;
    const dicari = kata.slice(di + 1).join(" ").replace(AWALAN_PROVINSI, "");
    if (!dicari) return null;
    const semua = new Map(); // kunci -> tulisan. Ejaan yang tidak huruf besar semua lebih diutamakan.
    for (const g of daftar) {
      for (const p of provinsiGunung(g)) {
        if (!semua.has(p.kunci) || semua.get(p.kunci) === p.tulisan.toUpperCase()) semua.set(p.kunci, p.tulisan);
      }
    }
    let terbaik = null;
    for (const [kunci, tulisan] of semua) {
      const batas = kunci.length >= 8 ? 2 : kunci.length >= 4 ? 1 : 0;
      const jarak = Kabar.jarakEdit(dicari, kunci, batas);
      if (jarak <= batas && (!terbaik || jarak < terbaik.jarak)) terbaik = { kunci, tulisan, jarak };
    }
    if (!terbaik) return null;
    const nama = terbaik.tulisan === terbaik.tulisan.toUpperCase() ? terbaik.kunci.replace(/\b\w/g, (h) => h.toUpperCase()) : terbaik.tulisan.replace(/^Daerah Istimewa /i, "");
    return { nama, gunung: daftar.filter((g) => provinsiGunung(g).some((p) => p.kunci === terbaik.kunci)) };
  }

  // Gunung dengan elevasi terbesar, urut menurun. Yang elevasinya tidak ada di data dilewati.
  function elevasiTertinggi(daftar) {
    return (Array.isArray(daftar) ? daftar : [])
      .filter((g) => Number.isFinite(g.elevasi))
      .sort((a, b) => b.elevasi - a.elevasi || String(a.nama).localeCompare(String(b.nama), "id"))
      .slice(0, JUMLAH_ELEVASI);
  }

  const mirip = (kata, sasaran) => Kabar.jarakEdit(kata, sasaran, 1) <= 1;
  const kataTerdekat = (k) => KATA_TERDEKAT.includes(k) || TERDEKAT_MIRIP.some((s) => mirip(k, s));
  const kataTertinggi = (k) => mirip(k, TERTINGGI);
  const kataPerintah = (k) => kataTerdekat(k) || kataTertinggi(k) || k === "ringkasan" || KATA_ELEVASI.includes(k) || Object.prototype.hasOwnProperty.call(KATA_LEVEL, k);

  // Mengembalikan { jenis, level, gunung[], prakiraan, namaTakDikenal, mintaKabar }.
  //   jenis   "elevasi" | "provinsi" (dengan provinsi: nama, gunung[]) | "ringkasan" |
  //           "kosong" | "belum-muat" | "terdekat" | "level" | "gunung" | "kabar" | "tak-dikenal"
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

    // "gunung di <provinsi>" diperiksa sebelum nama gunung: hanya berlaku bila sebelum "di" tidak ada nama apa pun.
    const provinsi = pendek && Array.isArray(daftar) ? cariProvinsi(kata, daftar) : null;
    if (provinsi) return Object.assign(hasil, { jenis: "provinsi", provinsi: provinsi.nama, gunung: provinsi.gunung });

    // Kata perintah tidak ikut dicocokkan sebagai nama, supaya tidak dikoreksi menjadi nama gunung.
    const tanpaPerintah = kata.filter((k) => !kataPerintah(k)).join(" ");
    const cari = Kabar.cariGunung(tanpaPerintah, Array.isArray(daftar) ? daftar : []);
    hasil.prakiraan = Kabar.cariGunung(bersih, []).prakiraan;

    let temuan = cari.gunung;
    if (temuan.some((t) => t.kecocokan === "tepat")) temuan = temuan.filter((t) => t.kecocokan !== "mirip");
    const adaDaftar = Array.isArray(daftar) && daftar.length > 0;

    if (temuan.length) return Object.assign(hasil, { jenis: pendek ? "gunung" : "kabar", gunung: temuan });

    if (pendek && kata.some(kataTerdekat)) return Object.assign(hasil, { jenis: "terdekat" });
    if (pendek && kata.includes("ringkasan")) return Object.assign(hasil, { jenis: adaDaftar ? "ringkasan" : "belum-muat" });
    // "gunung api tertinggi" = elevasi. "level tertinggi" atau "tertinggi" saja tetap level.
    const soalLevel = kata.some((k) => k === "level" || k === "status" || Object.prototype.hasOwnProperty.call(KATA_LEVEL, k));
    if (pendek && !soalLevel && (kata.some((k) => KATA_ELEVASI.includes(k)) || (kata.includes("gunung") && kata.some(kataTertinggi)))) {
      return Object.assign(hasil, { jenis: adaDaftar ? "elevasi" : "belum-muat" });
    }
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

  return { BATAS_KATA_PERINTAH, JUMLAH_ELEVASI, bacaPerintah, elevasiTertinggi };
});
