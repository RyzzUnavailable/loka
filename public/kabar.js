// LOKA - Kata Siapa: logika di sisi browser (tanpa DOM, tanpa jaringan, tanpa penyimpanan).
//
// Pengguna mengetik atau menempel kalimat bebas. Modul ini hanya mencari nama gunung di dalamnya,
// dan hanya di antara gunung yang sudah dimuat (data MAGMA). Tidak ada tebakan lewat data lain.
// Teks pengguna tidak dikirim ke server, tidak disimpan, dan tidak dikembalikan: yang keluar hanya
// objek gunung asli dari daftar (ejaan dari data, bukan potongan teks pengguna).
//
// Aturan data tetap berlaku: status tidak ditafsirkan dan tidak diprediksi. Penanda "prakiraan"
// hanya memberi tahu tampilan bahwa kalimatnya berbau masa depan, supaya tampilan bisa menulis
// bahwa LOKA tidak memprediksi.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./panel"), require("./jarak"));
  else akar.Kabar = pabrik(akar.Panel, akar.Jarak);
})(typeof self !== "undefined" ? self : this, function (Panel, Jarak) {
  const BATAS_TEKS = 500; // karakter; sisanya dibuang
  const BATAS_HASIL = 5;

  // Satu-satunya tempat kalimat tetap untuk tampilan Kata Siapa.
  // Aturan kata: tanpa em-dash; tanpa "aman", "bahaya", "dibuka", "ditutup", "hoaks", "palsu", "asli";
  // tanpa ajakan atau saran keselamatan buatan sendiri. {nama} diganti nama gunung dari data.
  const TEKS_KABAR = Object.freeze({
    judul: "Data resmi untuk kabar ini",
    catatan: "LOKA tidak menilai kabar itu benar atau salah. Yang ditampilkan hanya data resmi dari MAGMA Indonesia, PVMBG.",
    prakiraan: "LOKA tidak memprediksi kejadian. Ini status resmi saat ini.",
    mirip: "Maksudmu Gunung {nama}?",
    miripBanyak: "Maksudmu salah satu dari ini?",
    namaTakDikenal: "Nama gunung itu tidak ada di data MAGMA yang LOKA miliki.",
    tanpaNama: "Tidak ada nama gunung di kabar itu. Ini gunung dengan level tertinggi saat ini.",
    terdekat: "Gunung terdekat dari kamu",
    tombol: "Cek kabar",
    placeholder: "Tempel atau ketik kabar tentang gunung",
  });

  // Awalan yang menandai kata berikutnya sebagai nama gunung (setelah normalisasi: "g." jadi "g").
  const AWALAN = ["gunung", "gn", "g", "mt", "mount"];

  // Kata sehari-hari bahasa Indonesia yang tidak boleh dikoreksi menjadi nama gunung lewat toleransi
  // salah ketik. Dikumpulkan dari pemindaian terhadap SEMUA nama di data (lihat test/k1-kabar.test.js):
  // kata di bawah ini, atau salah ketiknya, bisa jatuh dalam ambang jarak sebuah nama gunung.
  const KATA_UMUM = new Set([
    // kata tanya, penghubung, penunjuk
    "akan", "apakah", "apa", "ini", "itu", "yang", "dan", "dari", "dengan", "untuk", "pada", "adalah", "ada", "tidak",
    "bukan", "sudah", "belum", "masih", "lagi", "juga", "saja", "kapan", "kenapa", "mengapa", "bagaimana", "siapa",
    "dimana", "mana", "sini", "sana", "situ", "nih", "dong", "sih", "deh", "kok", "kah", "tak", "jangan", "pasti",
    "mungkin", "hampir", "sangat", "sekali", "lebih", "kurang", "cukup", "terus", "lalu", "kemudian", "sebelum",
    "sesudah", "setelah", "ketika", "saat", "waktu", "benarkah", "benar", "salah", "katanya", "kata", "tolong", "mohon",
    // waktu
    "sore", "malam", "pagi", "siang", "besok", "lusa", "nanti", "bakal", "hari", "minggu", "bulan", "tahun", "kemarin",
    "sekarang", "tadi", "semalam", "tengah", "jam", "pukul", "menit", "detik",
    // sekitar kabar gunung
    "kabar", "berita", "gunung", "api", "status", "level", "naik", "turun", "aktif", "normal", "waspada", "siaga", "awas",
    "letusan", "meletus", "erupsi", "gempa", "abu", "lava", "asap", "lahar", "hujan", "banjir", "warga", "dekat", "jauh",
    "daerah", "desa", "kota", "terjadi", "kawah", "puncak", "lereng", "kaki", "bukit", "baru", "lama", "besar", "kecil",
    "tinggi", "rendah", "banyak", "sedikit", "orang", "semua", "sedang", "bisa", "boleh", "harus", "mau", "ingin",
    "tahu", "lihat", "dengar", "baca", "prediksi", "ramal", "ramalan",
    // kata yang ditemukan dekat dengan nama di data (pemindaian)
    // batu, batuk: dekat Batur (jarak 1). demo: dekat Dempo (1). ruang: dekat Raung (1, tukar huruf).
    // Sisanya nama ambigu (lihat NAMA_AMBIGU): kata biasa, jadi tidak ikut dikoreksi.
    "batu", "batuk", "demo", "ruang", "perempuan", "ibu", "iya", "gede", "salak", "guntur", "agung", "ambang", "talang", "slamet",
  ]);

  // Nama gunung yang sama dengan kata sehari-hari (periksa dari data MAGMA, bukan tebakan):
  //   ibu (orang tua), iya (ya), ruang (ruangan), gede (besar, bahasa gaul), salak (buah),
  //   guntur (petir), agung (besar), ambang (ambang batas), talang (saluran), slamet (selamat, nama orang),
  //   lamongan (nama kabupaten di Jawa Timur).
  // Aturan: cocok hanya kalau didahului awalan gunung (gunung, gn, g, mt, mount) dan tidak pernah
  // dikoreksi lewat toleransi salah ketik.
  // Tambahan: awu (abu, bahasa Jawa), kaba (kabar, bahasa Minang), colo (nama tempat). Kerinci tidak ambigu.
  const NAMA_AMBIGU = new Set(["ibu", "iya", "ruang", "gede", "salak", "guntur", "agung", "ambang", "talang", "slamet", "lamongan", "awu", "kaba", "colo"]);

  // Kata nama yang tidak boleh jadi alias: hanya nama penuh yang cocok.
  // "banda" juga nama laut dan kepulauan, jadi bukan alias dari Banda Api.
  const TANPA_ALIAS = new Set(["banda"]);

  // Kata yang menandai kalimat berbau masa depan atau prediksi. Salah ketik 1 huruf diterima untuk
  // kata sepanjang 5 huruf atau lebih; yang lebih pendek ditulis eksplisit termasuk variasi umumnya.
  const KATA_PRAKIRAAN = [
    "akan", "akn", "bakal", "bkal", "bakl", "nanti", "ntar", "entar", "besok", "besuk", "lusa", "sore", "malam",
    "prediksi", "prakiraan", "perkiraan", "ramal", "ramalan", "meletus", "letus", "erupsi",
  ];
  const PRAKIRAAN_TEPAT = new Set(KATA_PRAKIRAAN);
  const PRAKIRAAN_MIRIP = KATA_PRAKIRAAN.filter((k) => k.length >= 5);

  // ---- Normalisasi dan jarak edit ----

  // Huruf kecil, tanpa aksen dan tanda baca, spasi dirapikan, maksimal BATAS_TEKS karakter.
  // Teks HTML diperlakukan sebagai teks biasa: tanda "<" dan ">" hanya jadi pemisah kata.
  function normalisasi(teks) {
    if (typeof teks !== "string") return "";
    return teks
      .slice(0, BATAS_TEKS)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  const pecah = (teks) => {
    const n = normalisasi(teks);
    return n ? n.split(" ") : [];
  };

  // Jarak Damerau-Levenshtein (pertukaran dua huruf bersebelahan dihitung 1). Berhenti lebih awal
  // dan mengembalikan batas + 1 kalau pasti melebihi batas.
  function jarakEdit(a, b, batas = Infinity) {
    if (Math.abs(a.length - b.length) > batas) return batas + 1;
    const n = a.length;
    const m = b.length;
    let sebelumnya = null;
    let baris = Array.from({ length: m + 1 }, (_, j) => j);
    for (let i = 1; i <= n; i++) {
      const barisBaru = new Array(m + 1);
      barisBaru[0] = i;
      let terkecil = i;
      for (let j = 1; j <= m; j++) {
        const biaya = a[i - 1] === b[j - 1] ? 0 : 1;
        let nilai = Math.min(baris[j] + 1, barisBaru[j - 1] + 1, baris[j - 1] + biaya);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) nilai = Math.min(nilai, sebelumnya[j - 2] + 1);
        barisBaru[j] = nilai;
        if (nilai < terkecil) terkecil = nilai;
      }
      if (terkecil > batas) return batas + 1;
      sebelumnya = baris;
      baris = barisBaru;
    }
    return baris[m];
  }

  // Ambang salah ketik menurut panjang nama (huruf tanpa spasi): sampai 4 tepat, 5-7 satu, 8+ dua.
  const ambang = (panjang) => (panjang <= 4 ? 0 : panjang <= 7 ? 1 : 2);

  const tanpaAwalan = (nama) => String(nama).replace(/^gunung\s+/i, "");

  // ---- Indeks nama ----

  // Alias otomatis dari data: nama berkata banyak, tiap kata berhuruf 5 atau lebih jadi alias ke gunung itu
  // (contoh: "lewotobi" ke dua gunung Lewotobi, "krakatau" ke Anak Krakatau). Kata umum dan nama ambigu
  // tidak dijadikan alias. Mengembalikan Map alias -> daftar entri indeks.
  const PANJANG_ALIAS = 5;
  function bangunAlias(indeks) {
    const alias = new Map();
    for (const nama of indeks) {
      if (nama.token.length < 2) continue;
      for (const kata of new Set(nama.token)) {
        if (kata.length < PANJANG_ALIAS || !/^[a-z]+$/.test(kata) || KATA_UMUM.has(kata) || NAMA_AMBIGU.has(kata) || TANPA_ALIAS.has(kata) || AWALAN.includes(kata)) continue;
        if (!alias.has(kata)) alias.set(kata, []);
        alias.get(kata).push(nama);
      }
    }
    return alias;
  }

  // Daftar nama siap cocok: token tanpa awalan "gunung", nama panjang didahulukan.
  function bangunIndeks(daftar) {
    if (!Array.isArray(daftar)) return [];
    const indeks = [];
    for (const g of daftar) {
      if (!g || typeof g !== "object" || typeof g.nama !== "string") continue;
      const token = pecah(tanpaAwalan(g.nama));
      if (!token.length) continue;
      const gabung = token.join("");
      indeks.push({ gunung: g, token, gabung, ambigu: NAMA_AMBIGU.has(token.join(" ")) });
    }
    indeks.sort((a, b) => b.token.length - a.token.length || b.gabung.length - a.gabung.length || a.gabung.localeCompare(b.gabung));
    return indeks;
  }

  function cocokTepat(token, i, nama) {
    for (let k = 0; k < nama.token.length; k++) if (token[i + k] !== nama.token[k]) return false;
    return true;
  }

  const adaPrakiraan = (token) => {
    for (let i = 0; i < token.length; i++) {
      const t = token[i];
      if (PRAKIRAAN_TEPAT.has(t)) return true;
      if (t.length >= 5 && PRAKIRAAN_MIRIP.some((k) => jarakEdit(t, k, 1) <= 1)) return true;
      if (t === "naik" && (token[i + 1] === "status" || token[i + 1] === "level")) return true;
    }
    return false;
  };

  // ---- Fungsi utama ----

  // Mengembalikan { jenis, gunung, prakiraan }. Tidak pernah melempar error.
  function cariGunung(teks, daftarGunung, batasHasil = BATAS_HASIL) {
    const token = pecah(teks);
    const hasil = { jenis: "tanpa-nama", gunung: [], prakiraan: adaPrakiraan(token) };
    if (!token.length) return hasil;

    const indeks = bangunIndeks(daftarGunung);
    const dipakai = new Array(token.length).fill(false);
    const temuan = []; // { posisi, nama, kecocokan }

    // Tahap 1: kecocokan tepat, batas kata, nama panjang dulu.
    for (let i = 0; i < token.length; i++) {
      if (dipakai[i]) continue;
      for (const nama of indeks) {
        if (i + nama.token.length > token.length || !cocokTepat(token, i, nama)) continue;
        if (nama.ambigu && !AWALAN.includes(token[i - 1])) continue;
        for (let k = 0; k < nama.token.length; k++) dipakai[i + k] = true;
        temuan.push({ posisi: i, nama, kecocokan: "tepat" });
        break;
      }
    }

    // Tahap 1b: alias dari kata nama (kecocokan "sebagian"), hanya pada kata yang belum terpakai.
    // Alias tidak ikut koreksi salah ketik.
    const alias = bangunAlias(indeks);
    for (let i = 0; i < token.length; i++) {
      if (dipakai[i] || !alias.has(token[i])) continue;
      dipakai[i] = true;
      for (const nama of alias.get(token[i])) temuan.push({ posisi: i, nama, kecocokan: "sebagian" });
    }

    // Tahap 2: salah ketik. Satu token atau gabungan dua token lawan nama tanpa spasi.
    const kandidatNama = indeks.filter((n) => !n.ambigu && ambang(n.gabung.length) > 0);
    for (let i = 0; i < token.length; i++) {
      if (dipakai[i]) continue;
      let terbaik = null; // { jarak, rentang, nama[] }
      for (let rentang = 1; rentang <= 2 && i + rentang <= token.length; rentang++) {
        const bagian = token.slice(i, i + rentang);
        if (bagian.some((t, k) => dipakai[i + k] || !/^[a-z]+$/.test(t) || KATA_UMUM.has(t) || AWALAN.includes(t))) break;
        const gabung = bagian.join("");
        for (const nama of kandidatNama) {
          const batas = ambang(nama.gabung.length);
          const jarak = jarakEdit(gabung, nama.gabung, batas);
          if (jarak > batas) continue;
          if (!terbaik || jarak < terbaik.jarak) terbaik = { jarak, rentang, nama: [nama] };
          else if (jarak === terbaik.jarak) terbaik.nama.push(nama);
        }
      }
      if (!terbaik) continue;
      for (const nama of terbaik.nama) temuan.push({ posisi: i, nama, kecocokan: "mirip" });
      for (let k = 0; k < terbaik.rentang; k++) dipakai[i + k] = true;
    }

    if (temuan.length) {
      temuan.sort((a, b) => a.posisi - b.posisi || a.nama.gabung.localeCompare(b.nama.gabung));
      // Hasil alias tidak mengalahkan kecocokan nama penuh: gunung yang sama hanya muncul sekali, versi terbaik.
      const penuh = new Set(temuan.filter((t) => t.kecocokan !== "sebagian").map((t) => t.nama.gunung));
      const lihat = new Set();
      for (const t of temuan) {
        if (t.kecocokan === "sebagian" && penuh.has(t.nama.gunung)) continue;
        if (lihat.has(t.nama.gunung)) continue;
        lihat.add(t.nama.gunung);
        hasil.gunung.push({ gunung: t.nama.gunung, kecocokan: t.kecocokan });
        if (hasil.gunung.length >= batasHasil) break;
      }
      hasil.jenis = hasil.gunung.every((h) => h.kecocokan === "tepat") ? "cocok" : "mirip";
      return hasil;
    }

    // Tidak ada yang cocok: apakah ada awalan gunung diikuti kata yang bukan kata biasa?
    for (let i = 0; i + 1 < token.length; i++) {
      const berikut = token[i + 1];
      if (AWALAN.includes(token[i]) && /^[a-z]{3,}$/.test(berikut) && !KATA_UMUM.has(berikut) && !AWALAN.includes(berikut) && !PRAKIRAAN_TEPAT.has(berikut)) {
        hasil.jenis = "nama-tak-dikenal";
        break;
      }
    }
    return hasil;
  }

  // Titik { lat, lon } valid atau bukan, tanpa error. Gunung tanpa koordinat valid dilewati.
  function urutkanTerdekat(daftarGunung, titik, n) {
    if (!Array.isArray(daftarGunung) || !titik || typeof titik !== "object") return [];
    const jumlah = Math.floor(Number(n));
    if (!(jumlah > 0)) return [];
    const hasil = [];
    for (const g of daftarGunung) {
      if (!g || typeof g !== "object") continue;
      const jarakKm = Jarak.hitungJarakKm(titik.lat, titik.lon, g.lat, g.lon);
      if (Number.isFinite(jarakKm)) hasil.push({ gunung: g, jarakKm });
    }
    hasil.sort((a, b) => a.jarakKm - b.jarakKm || String(a.gunung.nama).localeCompare(String(b.gunung.nama), "id"));
    return hasil.slice(0, jumlah);
  }

  // Level tertinggi dulu, lalu nama A-Z (pembanding yang sama dengan daftar gunung di panel).
  function gunungTertinggi(daftarGunung, n) {
    if (!Array.isArray(daftarGunung)) return [];
    const jumlah = Math.floor(Number(n));
    if (!(jumlah > 0)) return [];
    return daftarGunung.filter((g) => g && typeof g === "object").sort(Panel.urut).slice(0, jumlah);
  }

  // Isi {nama} pada kalimat konfirmasi dengan nama dari data (tanpa awalan "Gunung").
  const teksMirip = (nama) => TEKS_KABAR.mirip.replace("{nama}", () => tanpaAwalan(nama));

  return { TEKS_KABAR, AWALAN, KATA_UMUM, NAMA_AMBIGU, TANPA_ALIAS, BATAS_TEKS, BATAS_HASIL, normalisasi, jarakEdit, cariGunung, urutkanTerdekat, gunungTertinggi, teksMirip };
});
