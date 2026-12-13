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
  const PENGISI_PROVINSI = new Set(["cek", "daftar", "lihat", "apa", "saja", "yang", "ada", "gunung", "api", "berapa", "jumlah", "total"]);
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

  // Pulau dari nama provinsi (tabel tetap). Kunci sama dengan provinsiGunung().
  const PULAU = Object.freeze({
    Sumatera: ["aceh", "sumatera utara", "sumatera barat", "riau", "kepulauan riau", "jambi", "sumatera selatan", "bengkulu", "lampung", "kepulauan bangka belitung"],
    Jawa: ["banten", "jakarta", "dki jakarta", "daerah khusus ibukota jakarta", "jawa barat", "jawa tengah", "yogyakarta", "jawa timur"],
    Bali: ["bali"],
    "Nusa Tenggara": ["nusa tenggara barat", "nusa tenggara timur"],
    Sulawesi: ["sulawesi utara", "gorontalo", "sulawesi tengah", "sulawesi barat", "sulawesi selatan", "sulawesi tenggara"],
    Maluku: ["maluku", "maluku utara"],
    Kalimantan: ["kalimantan barat", "kalimantan tengah", "kalimantan selatan", "kalimantan timur", "kalimantan utara"],
    Papua: ["papua", "papua barat", "papua barat daya", "papua pegunungan", "papua selatan", "papua tengah"],
  });
  const PROVINSI_DIKENAL = new Set(Object.values(PULAU).flat());

  // "gunung di sumatera": hanya kalau SEMUA provinsi di data ada di tabel, supaya hitungannya tidak diam-diam kurang.
  // Nama pulau harus tepat; yang 7 huruf atau lebih boleh salah 1 huruf ("sumatra").
  function cariPulau(kata, daftar) {
    const di = kata.indexOf("di");
    if (di < 0 || !kata.slice(0, di).every((k) => PENGISI_PROVINSI.has(k))) return null;
    const dicari = kata.slice(di + 1).join(" ").replace(/^pulau /, "");
    const pulau = Object.keys(PULAU).find((p) => Kabar.jarakEdit(dicari, p.toLowerCase(), 1) <= (p.length >= 7 ? 1 : 0));
    if (!pulau || !daftar.length) return null;
    if (!daftar.every((g) => provinsiGunung(g).every((p) => PROVINSI_DIKENAL.has(p.kunci)))) return null;
    return { pulau, gunung: daftar.filter((g) => provinsiGunung(g).some((p) => PULAU[pulau].includes(p.kunci))) };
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

  // Gunung berelevasi, disaring dan diurutkan. urut: "terendah" (naik), "atas" (turun), "bawah" (naik).
  function saringElevasi(daftar, urut, batas) {
    const arah = urut === "atas" ? -1 : 1;
    return (Array.isArray(daftar) ? daftar : [])
      .filter((g) => Number.isFinite(g.elevasi) && (urut === "atas" ? g.elevasi > batas : urut === "bawah" ? g.elevasi < batas : true))
      .sort((a, b) => arah * (a.elevasi - b.elevasi) || String(a.nama).localeCompare(String(b.nama), "id"));
  }

  const TERENDAH = "terendah";
  const RENTANG = /(?:^| )(di atas|diatas|lebih dari|di bawah|dibawah|kurang dari) (\d{1,3} \d{3}|\d+)(?: |$)/;
  const KATA_BANDING = ["bandingkan", "bandingin", "banding", "vs", "versus"];
  const KATA_PERBARUI = ["diperbarui", "diperbaharui", "update", "diupdate", "updated"];
  const KATA_JUMLAH = ["berapa", "jumlah"];
  // Kata milik perintah yang tidak boleh ikut dicocokkan sebagai nama gunung.
  const KATA_LAIN = new Set([...KATA_BANDING, ...KATA_PERBARUI, ...KATA_JUMLAH, "atas", "bawah", "diatas", "dibawah", "kapan", "data", "total"]);
  const BATAS_KATA_BANDING = 12;

  // Contoh yang bisa diketuk. Dipakai daftar "Contoh lain" dan saran saat perintah tidak dikenali.
  const CONTOH = Object.freeze([
    ["Dekat", ["Gunung api terdekat"]],
    ["Level", ["Gunung level Siaga", "Berapa gunung level Waspada"]],
    ["Wilayah", ["Gunung di Jawa Timur", "Gunung di Sumatera"]],
    ["Elevasi", ["Gunung api tertinggi", "Gunung terendah", "Elevasi di atas 3000"]],
    ["Nama", ["Merapi", "Semeru"]],
    ["Bandingkan", ["Bandingkan Merapi dan Semeru"]],
  ].map(([kelompok, contoh]) => Object.freeze({ kelompok, contoh: Object.freeze(contoh) })));

  // Contoh dengan kata paling mirip. Ini kemiripan kata, bukan tebakan isi: yang keluar hanya teks tetap di CONTOH.
  function contohTerdekat(teks, n = 3) {
    const kata = Kabar.normalisasi(teks).split(" ").filter(Boolean);
    const nilai = (contoh) =>
      Kabar.normalisasi(contoh).split(" ").reduce((jumlah, c) => jumlah + (kata.some((k) => k === c || (c.length >= 4 && mirip(k, c))) ? (c === "gunung" ? 1 : 2) : 0), 0);
    return CONTOH.flatMap((k) => k.contoh)
      .map((contoh, i) => ({ contoh, i, nilai: nilai(contoh) }))
      .sort((a, b) => b.nilai - a.nilai || a.i - b.i)
      .slice(0, n)
      .map((x) => x.contoh);
  }

  const mirip = (kata, sasaran) => Kabar.jarakEdit(kata, sasaran, 1) <= 1;
  const kataTerdekat = (k) => KATA_TERDEKAT.includes(k) || TERDEKAT_MIRIP.some((s) => mirip(k, s));
  const kataTertinggi = (k) => mirip(k, TERTINGGI);
  const kataTerendah = (k) => mirip(k, TERENDAH);
  const kataPerintah = (k) => kataTerdekat(k) || kataTertinggi(k) || kataTerendah(k) || k === "ringkasan" || KATA_LAIN.has(k) || KATA_ELEVASI.includes(k) || Object.prototype.hasOwnProperty.call(KATA_LEVEL, k);

  // Mengembalikan { jenis, level, gunung[], prakiraan, namaTakDikenal, mintaKabar }.
  //   jenis   "pulau" (pulau, gunung[]) | "bandingkan" | "jumlah" | "waktu" | "elevasi" (urut, batas) | "provinsi" (dengan provinsi: nama, gunung[]) | "ringkasan" |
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
    const pulau = pendek && Array.isArray(daftar) ? cariPulau(kata, daftar) : null;
    if (pulau) return Object.assign(hasil, { jenis: "pulau", pulau: pulau.pulau, gunung: pulau.gunung });
    const provinsi = pendek && Array.isArray(daftar) ? cariProvinsi(kata, daftar) : null;
    if (provinsi) return Object.assign(hasil, { jenis: "provinsi", provinsi: provinsi.nama, gunung: provinsi.gunung });

    // Kata perintah tidak ikut dicocokkan sebagai nama, supaya tidak dikoreksi menjadi nama gunung.
    const tanpaPerintah = kata.filter((k) => !kataPerintah(k)).join(" ");
    const cari = Kabar.cariGunung(tanpaPerintah, Array.isArray(daftar) ? daftar : [], Infinity);
    hasil.prakiraan = Kabar.cariGunung(bersih, []).prakiraan;

    let temuan = cari.gunung;
    if (temuan.some((t) => t.kecocokan === "tepat")) temuan = temuan.filter((t) => t.kecocokan !== "mirip");
    const adaDaftar = Array.isArray(daftar) && daftar.length > 0;

    // "bandingkan A dan B". Kalau satu nama tepat dan satu salah ketik, keduanya tetap dipakai.
    if (kata.length <= BATAS_KATA_BANDING && kata.some((k) => KATA_BANDING.includes(k))) {
      const dua = temuan.length !== 2 && cari.gunung.length === 2 ? cari.gunung : temuan;
      return Object.assign(hasil, { jenis: adaDaftar ? "bandingkan" : "belum-muat", gunung: dua });
    }

    if (temuan.length) return Object.assign(hasil, { jenis: pendek ? "gunung" : "kabar", gunung: temuan });

    if (pendek && kata.some(kataTerdekat)) return Object.assign(hasil, { jenis: "terdekat" });
    if (pendek && kata.includes("ringkasan")) return Object.assign(hasil, { jenis: adaDaftar ? "ringkasan" : "belum-muat" });
    const soalLevel = kata.some((k) => k === "level" || k === "status" || Object.prototype.hasOwnProperty.call(KATA_LEVEL, k));
    const jawab = (jenis, lain) => Object.assign(hasil, { jenis: adaDaftar ? jenis : "belum-muat" }, lain);
    if (pendek && (kata.some((k) => KATA_PERBARUI.includes(k)) || (kata.includes("kapan") && kata.includes("data")))) return jawab("waktu");
    // "elevasi di atas 3000", "di bawah 1.000 mdpl". Angka bertitik terpecah dua kata, jadi digabung lagi.
    const rentang = pendek ? RENTANG.exec(bersih) : null;
    if (rentang) {
      if (soalLevel) return hasil; // gabungan level dan elevasi belum didukung: jangan dijawab setengah
      return jawab("elevasi", { urut: /atas|lebih/.test(rentang[1]) ? "atas" : "bawah", batas: Number(rentang[2].replace(" ", "")) });
    }
    if (pendek && !soalLevel && kata.some(kataTerendah)) return jawab("elevasi", { urut: "terendah" });
    if (pendek && kata.some((k) => KATA_JUMLAH.includes(k)) && !kata.some(kataTertinggi)) {
      const level = kata.find((k) => Object.prototype.hasOwnProperty.call(KATA_LEVEL, k));
      if (level || kata.includes("gunung")) return jawab("jumlah", { level: level ? KATA_LEVEL[level] : null });
    }
    // "gunung api tertinggi" = elevasi. "level tertinggi" atau "tertinggi" saja tetap level.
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

  return { BATAS_KATA_PERINTAH, JUMLAH_ELEVASI, PULAU, CONTOH, bacaPerintah, elevasiTertinggi, saringElevasi, contohTerdekat };
});
