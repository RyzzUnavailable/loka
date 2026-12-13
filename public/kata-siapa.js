// LOKA - tampilan Kata Siapa ("Dari kata ke data."). Satu-satunya modul tampilan yang memanggil kabar.js.
//
// Satu kapsul di dasar layar (menggantikan bar fitur) berisi satu baris: MDPL, kolom ketik dengan Kirim, Pijak. Judul
// "Kata Siapa" jadi tab di tepi atasnya. Di atas tab: saran, lalu panel hasil (kepalanya memuat tombol Hapus isi). Bukan dialog modal: peta tetap bisa digeser. Perintah dibaca perintah.js (aturan kata, tanpa AI):
// gunung terdekat, gunung per level, nama gunung, atau kabar yang ditempel. Yang tampil data resmi MAGMA.
// LOKA tidak menilai kabarnya. Teks pengguna hanya dibaca lewat .value saat tombol ditekan:
// tidak dikirim ke server, tidak disimpan (tanpa localStorage, cookie, atau log), dan tidak masuk DOM sebagai HTML.
// Semua teks dari data ditulis lewat createElement dan textContent.
//
// Bagian murni (susunHasil) tidak menyentuh DOM, jadi bisa dites di Node. Pembangun isi (buatIsi) menerima "dokumen"
// dari luar, sama seperti menu.js.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./tampilan"), require("./kabar"), require("./sheet"), require("./menu"), require("./panel"), require("./jarak"), require("./perintah"), require("./gunung"), require("./peta-kabar"));
  else akar.KataSiapa = pabrik(akar.Tampilan, akar.Kabar, akar.Sheet, akar.Menu, akar.Panel, akar.Jarak, akar.Perintah, akar.Gunung, akar.PetaKabar);
})(typeof self !== "undefined" ? self : this, function (Tampilan, Kabar, Sheet, Menu, Panel, Jarak, Perintah, Gunung, PetaKabar) {
  const el = Tampilan.el;
  const TEKS_KABAR = Kabar.TEKS_KABAR;
  const JUMLAH_TERDEKAT = 3;
  const ID_JUDUL = "kata-siapa-judul";
  const ID_HASIL = "kata-siapa-hasil-judul";
  const ID_KOLOM = "kata-siapa-kolom";
  const ID_TERDEKAT = "kata-siapa-terdekat-judul";

  // Kalimat yang hanya dipakai tampilan ini. Kalimat Kabar (TEKS_KABAR) tidak diubah.
  // Aturan kata sama: tanpa em-dash, tanpa "aman", "bahaya", "dibuka", "ditutup", dan tanpa saran keselamatan buatan sendiri.
  const TEKS = Object.freeze({
    judul: "Kata Siapa",
    mdpl: "MDPL",
    mdplLabel: "Kembali ke MDPL",
    pijak: "Pijak",
    segera: "Segera",
    segeraLabel: "Segera hadir",
    label: "Kabar yang mau dicek",
    hapus: "Hapus isi",
    hapusLabel: "Hapus isi kolom kabar",
    kosong: "Tulis atau tempel kabar dulu.",
    placeholder: "Tanya atau tempel kabar",
    kirim: "Kirim",
    saran: "Contoh perintah",
    judulGunung: "Data resmi gunung",
    judulTertinggi: "Gunung level tertinggi",
    judulLevel: "Gunung",
    judulElevasi: "Gunung api dengan elevasi tertinggi (mdpl)",
    judulProvinsi: "Gunung di",
    judulRingkasan: "Jumlah gunung per level",
    elevasi: "Elevasi",
    lainnyaAwal: "dan",
    lainnyaAkhir: "gunung lainnya, ketik nama gunungnya",
    satuanGunung: "gunung",
    judulBantuan: "Yang bisa ditanyakan",
    bantuan: "Belum bisa menjawab itu.",
    contohDekat: "Perintah yang mirip",
    contohLain: "Contoh lain",
    judulTerendah: "Gunung api dengan elevasi terendah (mdpl)",
    judulAtas: "Gunung api di atas",
    judulBawah: "Gunung api di bawah",
    elevasiKosong: "Tidak ada gunung dengan elevasi ini di data.",
    pulauKosong: "Tidak ada gunung api di data untuk pulau ini.",
    diData: "gunung di data.",
    judulBanding: "Perbandingan data",
    bandingDua: "Sebutkan dua nama gunung, misalnya \"bandingkan Merapi dan Semeru\".",
    judulJumlah: "Jumlah gunung",
    judulWaktu: "Waktu data",
    waktu: "Data gunung diambil dari MAGMA pada",
    waktuKosong: "Waktu data tidak diketahui.",
    labelLevel: "Level",
    labelProvinsi: "Provinsi",
    labelWaktu: "Waktu data",
    mintaKabar: "Tempel atau ketik kabar yang menyebut nama gunung, lalu kirim.",
    levelKosong: "Tidak ada gunung dengan level ini di data.",
    sumber: "Sumber: MAGMA Indonesia, PVMBG. Bukan kanal peringatan resmi PVMBG.",
    belumMuat: "Data gunung dari MAGMA belum termuat. Coba lagi sebentar lagi.",
    lihatDiPeta: "Lihat di MDPL",
    kartu: "Hasil per gunung",
    kartuTerdekat: "Tiga gunung terdekat",
    jarakLabel: "Jarak garis lurus",
    ditunda: "Lokasi belum diminta. Kamu juga bisa memilih titik sendiri lewat detail gunung di peta.",
    cincinCatatan: "Cincin jarak diukur dari titikmu, bukan batas wilayah resmi.",
    petaTerdekat: "Peta menandai titikmu dan menarik garis lurus ke gunung di daftar ini.",
    jarakCatatan: "Jarak garis lurus ke titik gunung, bukan jarak tempuh.",
  });

  // Teks tombol saran. Mengetuk saran mengisi kolom lalu menjalankannya.
  const SARAN = Object.freeze(["Gunung api terdekat", "Gunung level Siaga", "Gunung api tertinggi", "Gunung di Jawa Timur", "Cek kabar gunung"]);
  // Selisih lebih kecil dari ini bukan keyboard virtual (misalnya bilah alamat browser).
  const BATAS_KEYBOARD = 80;

  // Berapa piksel keyboard virtual menutupi bagian bawah area peta, dibulatkan ke atas kelipatan 8.
  // bawahArea: tepi bawah area peta (getBoundingClientRect). vv: window.visualViewport. Cubit zoom diabaikan.
  function tumpangKeyboard(bawahArea, vv) {
    if (!vv || !Number.isFinite(bawahArea) || (vv.scale || 1) > 1.01) return 0;
    const selisih = bawahArea - (vv.offsetTop + vv.height);
    return selisih > BATAS_KEYBOARD ? Math.ceil(selisih / 8) * 8 : 0;
  }

  // Bagian panel hasil dari tinggi area peta: golden ratio, di layar pendek setengah.
  const BAGIAN_PANEL = 0.382;
  const BAGIAN_PANEL_PENDEK = 0.5;
  const LAYAR_PENDEK = 480;
  const PANEL_TERJEPIT = 240; // di bawah ini saran mengalah supaya hasil terbaca
  const PETA_PENDEK = 80; // di layar pendek, sisakan setinggi ini di atas wadah untuk jawaban di peta
  const PANEL_TERKECIL = 64;

  const KONTROL_PETA = ".kontrol-zoom, .kontrol-lokasiku, .kontrol-krb__tombol, .kontrol-krb__info-tombol";

  function tinggiMaksPanel(tinggiArea, tinggiJendela) {
    return Math.floor(tinggiArea * (tinggiJendela < LAYAR_PENDEK ? BAGIAN_PANEL_PENDEK : BAGIAN_PANEL));
  }

  // Lama transisi dari token di elemen, jadi tier hemat dan prefers-reduced-motion otomatis berlaku. 0 = tanpa animasi.
  function gerak(elemen) {
    const w = elemen && elemen.ownerDocument && elemen.ownerDocument.defaultView;
    if (!w || typeof elemen.animate !== "function") return null;
    if (w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
    const gaya = w.getComputedStyle(elemen);
    const t = gaya.getPropertyValue("--gerak-popup").trim();
    const durasi = Math.min(parseFloat(t) * (t.endsWith("ms") ? 1 : 1000) || 0, 320);
    return durasi ? { durasi, kurva: gaya.getPropertyValue("--kurva-keluar").trim() || "ease" } : null;
  }

  const BATAS_KARTU_PROVINSI = 6;

  const BATAS_KARTU_KABAR = 3;

  // Jumlah gunung per level apa adanya, level IV dulu. Level di luar 1 sampai 4 tidak dihitung.
  const hitungLevel = (daftar) => [4, 3, 2, 1].map((level) => ({ level, jumlah: daftar.filter((g) => g.level === level).length }));

  // Gunung satu provinsi: level tertinggi dulu lalu nama, maksimal enam kartu, sisanya hanya dihitung.
  function potongProvinsi(gunung) {
    const urut = Kabar.gunungTertinggi(gunung, gunung.length);
    return { gunung: urut.slice(0, BATAS_KARTU_PROVINSI), lainnya: Math.max(0, urut.length - BATAS_KARTU_PROVINSI) };
  }

  // ---- Morph dari pil bar fitur (R8) ----
  // FLIP pada elemen asli: transform, opacity, dan clip-path (tab judul juga mengubah ukuran aslinya), tanpa scale (teks tidak melar, radius tidak
  // terdistorsi) dan tanpa tiruan elemen. Semua gerak berbagi satu garis waktu (dua kali --gerak-panel: 480 ms), jadi menutup
  // tinggal memutarnya balik.
  const PEGAS = "cubic-bezier(0.3, 1.2, 0.4, 1)"; // lewat sedikit lalu kembali
  const LAMA_SARAN = 160;
  const JEDA_LAPIS = 40;
  const MULAI_PUDAR = 200; // dalam garis waktu 480 ms
  const LAMA_PUDAR_BUKA = 160;
  const LAMA_PUDAR_TUTUP = 120; // saat menutup: pudar dulu, baru morph balik
  const GESER_SARAN = 32;
  const piksel = (n) => Math.round(n * 100) / 100 + "px";
  const sisa = (n) => piksel(Math.max(0, n));
  const geser = (x, y) => "translate(" + piksel(x) + ", " + piksel(y) + ")";

  // Lama morph dalam ms; 0 = tanpa animasi (reduced motion, tier hemat, atau browser tanpa Web Animations).
  function lamaMorph(elemen) {
    const w = elemen && elemen.ownerDocument && elemen.ownerDocument.defaultView;
    if (!w || typeof elemen.animate !== "function") return 0;
    if (w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches) return 0;
    const t = w.getComputedStyle(elemen).getPropertyValue("--gerak-panel").trim();
    return Math.min(2 * (parseFloat(t) * (t.endsWith("ms") ? 1 : 1000) || 0), 480);
  }

  // Animasi dari bentuk pil ke kapsul. bagian: { akar, bar, mdpl, pijak, judul, aksi, isiKolom[], saran }.
  // Mengembalikan daftar Animation, atau [] kalau tidak bisa (tanpa bar fitur yang terukur).
  function animasiMorph(bagian) {
    const lama = lamaMorph(bagian.akar);
    const wadah = bagian.akar.parentElement;
    const area = wadah && wadah.parentElement;
    const pil = area && area.querySelector ? area.querySelector(".bar-fitur") : null;
    if (!lama || !pil) return [];
    const kotak = (e) => e.getBoundingClientRect();
    const segmen = (id) => kotak(pil.querySelector('[data-fitur="' + id + '"]'));
    const p = kotak(pil);
    const k = kotak(bagian.bar);
    if (!p.width || !k.width) return [];
    const gaya = (e) => bagian.akar.ownerDocument.defaultView.getComputedStyle(e).borderTopLeftRadius;
    const naik = p.bottom - k.bottom; // pita offline bisa membuat dasar keduanya berbeda
    const daftar = [];
    // Waktu dalam bagian dari lama total.
    const jalan = (elemen, dari, ke, mulai, selesai, tambahan) => {
      daftar.push(elemen.animate([dari, ke], Object.assign({ delay: mulai * lama, duration: (selesai - mulai) * lama, endDelay: (1 - selesai) * lama, easing: PEGAS, fill: "both" }, tambahan)));
    };
    // Kapsul tumbuh dari kotak pil.
    jalan(
      bagian.bar,
      { transform: geser(0, naik), clipPath: "inset(" + sisa(k.height - p.height) + " " + sisa(k.right - p.right) + " 0px " + sisa(p.left - k.left) + " round " + gaya(pil) + ")" },
      { transform: geser(0, 0), clipPath: "inset(0px 0px 0px 0px round " + gaya(bagian.bar) + ")" },
      0, 0.75
    );
    // Titik tengah elemen dipindah ke titik tengah segmennya (dikurangi geseran kapsul bila anak kapsul).
    const dariSegmen = (elemen, s, geserInduk) => {
      const e = kotak(elemen);
      return geser(s.left + s.width / 2 - (e.left + e.width / 2), s.top + s.height / 2 - (e.top + e.height / 2) - geserInduk);
    };
    // Pijak sudah tampak sebagai segmen, jadi tidak boleh hilang dulu; MDPL tertutup permukaan terang di awal.
    for (const [elemen, id, awal] of [[bagian.mdpl, "mdpl", 0], [bagian.pijak, "pijak", 0.7]]) {
      jalan(elemen, { transform: dariSegmen(elemen, segmen(id), naik), opacity: awal }, { transform: geser(0, 0), opacity: 1 }, 0, 0.75);
    }
    // Tab judul (R11) adalah segmen "Kata Siapa" itu sendiri yang terbang: mulai tepat di kotak segmen (posisi, ukuran,
    // sudut, huruf), berakhir sebagai tab di tepi atas kapsul, dengan waktu dan kurva kapsul. Tanpa scale dan tanpa
    // potongan: lebar dan tinggi asli yang berubah, margin atas mengimbangi tinggi supaya elemen lain tidak ikut bergeser.
    const t = kotak(bagian.judul);
    const sk = segmen("kata-siapa");
    const elemenSegmen = pil.querySelector('[data-fitur="kata-siapa"]');
    const gayaPenuh = (e) => bagian.akar.ownerDocument.defaultView.getComputedStyle(e);
    const labelSegmen = (elemenSegmen.querySelector && elemenSegmen.querySelector(".t-label")) || elemenSegmen;
    const huruf = (e) => {
      const g = gayaPenuh(e);
      return { fontSize: g.fontSize, fontWeight: g.fontWeight, letterSpacing: g.letterSpacing };
    };
    const akhirTab = gayaPenuh(bagian.judul);
    jalan(
      bagian.judul,
      Object.assign({
        transform: geser(sk.left - t.left, sk.bottom - t.bottom),
        width: piksel(sk.width),
        height: piksel(sk.height),
        marginTop: piksel(t.height - sk.height),
        paddingLeft: "0px",
        paddingRight: "0px",
        borderRadius: gaya(elemenSegmen),
      }, huruf(labelSegmen)),
      Object.assign({
        transform: geser(0, 0),
        width: piksel(t.width),
        height: piksel(t.height),
        marginTop: "0px",
        paddingLeft: akhirTab.paddingLeft,
        paddingRight: akhirTab.paddingRight,
        borderRadius: gaya(bagian.judul) + " " + gaya(bagian.judul) + " 0px 0px",
      }, huruf(bagian.judul)),
      0, 0.75
    );
    // Kaki melengkung baru tampak menjelang tab mendarat di tepi kapsul.
    for (const pseudoElement of ["::before", "::after"]) jalan(bagian.judul, { opacity: 0 }, { opacity: 1 }, 0.5, 0.75, { pseudoElement });
    // Permukaan terang (penanda aktif di segmen MDPL) meluncur dan melebar jadi kolom ketik.
    const a = kotak(bagian.aksi);
    const m = segmen("mdpl");
    jalan(
      bagian.aksi,
      { transform: geser(m.left - a.left, m.top - a.top - naik), clipPath: "inset(0px " + sisa(a.width - m.width) + " " + sisa(a.height - m.height) + " 0px round " + gaya(bagian.aksi) + ")" },
      { transform: geser(0, 0), clipPath: "inset(0px 0px 0px 0px round " + gaya(bagian.aksi) + ")" },
      0, 0.75
    );
    // Placeholder dan Kirim memudar masuk (R12) saat kapsul hampir penuh: mulai 200 ms, 160 ms.
    for (const e of bagian.isiKolom) jalan(e, { opacity: 0 }, { opacity: 1 }, MULAI_PUDAR / 480, (MULAI_PUDAR + LAMA_PUDAR_BUKA) / 480, { easing: "linear" });
    // Saran (R9): pudar dan geser mendatar per lapis (baris). Lapis ganjil dari kiri, genap dari kanan, bertahap 40 ms;
    // lapis terakhir selesai tepat di akhir garis waktu. Menutup memutar balik, jadi tiap lapis keluar ke sisi asalnya.
    const tombol = Array.from(bagian.saran.children);
    const atas = tombol.map((b) => Math.round(kotak(b).top));
    const lapis = [...new Set(atas)].sort((x, y) => x - y);
    tombol.forEach((b, i) => {
      const ke = lapis.indexOf(atas[i]);
      const mulai = lama - LAMA_SARAN - (lapis.length - 1 - ke) * JEDA_LAPIS;
      const dari = geser(ke % 2 === 0 ? -GESER_SARAN : GESER_SARAN, 0);
      jalan(b, { opacity: 0, transform: dari }, { opacity: 1, transform: geser(0, 0) }, Math.max(0, mulai) / lama, Math.min(lama, Math.max(0, mulai) + LAMA_SARAN) / lama);
    });
    return daftar;
  }

  const adaNama = (g) => g && typeof g === "object" && typeof g.nama === "string";

  // Susun hasil dari teks dan daftar gunung (data MAGMA yang sudah dimuat). Murni: tanpa DOM, tanpa jaringan.
  // Mengembalikan { status, jenis, level, gunung[], catatan, prakiraan, konfirmasi, kalimat }:
  //   status      "kosong" (tanpa teks) | "belum-muat" (daftar kosong) | "hasil"
  //   jenis       jenis perintah dari perintah.js
  //   gunung      objek gunung asli dari daftar, urutan kemunculan (level: level tertinggi dulu, lalu nama)
  //   konfirmasi  kalimat "Maksudmu ..." untuk hasil mirip atau sebagian, atau null
  //   kalimat     bantuan untuk perintah tak dikenal, atau keterangan daftar level kosong, atau null
  function susunHasil(teks, daftar) {
    const bersih = Array.isArray(daftar) ? daftar.filter(adaNama) : [];
    const p = Perintah.bacaPerintah(teks, bersih);
    const hasil = { status: "hasil", jenis: p.jenis, level: p.level, gunung: [], catatan: TEKS_KABAR.catatan, prakiraan: null, konfirmasi: null, kalimat: null, cocok: null };
    if (p.jenis === "kosong" || p.jenis === "belum-muat") return Object.assign(hasil, { status: p.jenis });
    if (p.prakiraan) hasil.prakiraan = TEKS_KABAR.prakiraan;
    if (p.jenis === "gunung" || p.jenis === "kabar") {
      const tampil = p.gunung.slice(0, BATAS_KARTU_KABAR);
      hasil.gunung = tampil.map((h) => h.gunung);
      hasil.lainnya = p.gunung.length - tampil.length;
      hasil.cocok = p.gunung.map((h) => h.gunung);
      const takTepat = tampil.filter((h) => h.kecocokan !== "tepat");
      if (takTepat.length === 1) hasil.konfirmasi = Kabar.teksMirip(takTepat[0].gunung.nama);
      else if (takTepat.length > 1) hasil.konfirmasi = TEKS_KABAR.miripBanyak;
    } else if (p.jenis === "provinsi") {
      Object.assign(hasil, potongProvinsi(p.gunung), { provinsi: p.provinsi, total: p.gunung.length, cocok: p.gunung });
    } else if (p.jenis === "pulau") {
      Object.assign(hasil, potongProvinsi(p.gunung), { pulau: p.pulau, total: p.gunung.length, cocok: p.gunung });
      if (!p.gunung.length) hasil.kalimat = TEKS.pulauKosong;
    } else if (p.jenis === "elevasi") {
      Object.assign(hasil, { urut: p.urut, batas: p.batas }, hitungElevasi(bersih, p.urut, p.batas));
      if (!hasil.gunung.length) hasil.kalimat = TEKS.elevasiKosong;
    } else if (p.jenis === "bandingkan") {
      if (p.gunung.length === 2) hasil.gunung = hasil.cocok = p.gunung.map((h) => h.gunung);
      else hasil.kalimat = TEKS.bandingDua;
    } else if (p.jenis === "jumlah") {
      Object.assign(hasil, { level: p.level }, hitungJumlah(bersih, p.level));
    } else if (p.jenis === "ringkasan") {
      hasil.ringkasan = hitungLevel(bersih);
    } else if (p.jenis === "level") {
      const urut = Kabar.gunungTertinggi(bersih, bersih.length);
      const level = p.level === null ? (urut[0] ? urut[0].level : null) : p.level;
      hasil.level = level;
      hasil.gunung = hasil.cocok = urut.filter((g) => g.level === level);
      if (!hasil.gunung.length) hasil.kalimat = TEKS.levelKosong;
    } else if (p.jenis === "tak-dikenal") {
      const awal = p.mintaKabar ? TEKS.mintaKabar : p.namaTakDikenal ? TEKS_KABAR.namaTakDikenal : "";
      hasil.kalimat = p.mintaKabar ? awal : (awal ? awal + " " : "") + TEKS.bantuan;
      if (!p.mintaKabar) hasil.contoh = Perintah.contohTerdekat(teks);
    }
    return hasil;
  }

  // Daftar elevasi: "tertinggi" tiga gunung; terendah dan rentang maksimal enam kartu, sisanya dihitung.
  function hitungElevasi(daftar, urut, batas) {
    if (!urut) {
      const tiga = Perintah.elevasiTertinggi(daftar);
      return { gunung: tiga, cocok: tiga };
    }
    const semua = Perintah.saringElevasi(daftar, urut, batas);
    return { cocok: semua, gunung: semua.slice(0, BATAS_KARTU_PROVINSI), lainnya: Math.max(0, semua.length - BATAS_KARTU_PROVINSI), total: urut === "terendah" ? undefined : semua.length };
  }

  const hitungJumlah = (daftar, level) =>
    level === null
      ? { total: daftar.length, ringkasan: hitungLevel(daftar), cocok: null }
      : { total: daftar.filter((g) => g.level === level).length, cocok: daftar.filter((g) => g.level === level) };

  const titikValid = (p) => !!p && typeof p === "object" && Number.isFinite(p.lat) && Number.isFinite(p.lon);

  // Susun blok "Gunung terdekat dari kamu". Murni: tanpa DOM, tanpa jaringan, tanpa meminta lokasi.
  //   daftar    gunung dari data MAGMA yang sudah dimuat
  //   posisi    { lat, lon, asal } dari pengendali jarak, atau null kalau belum diketahui
  //   keadaan   keadaan pengendali jarak (awal, memuat, berhasil, ditolak, tidak-tersedia, tidak-didukung)
  // Mengembalikan { status, asal, item[] }:
  //   status  "hasil" | "belum-muat" (posisi ada, daftar kosong) | "memuat" | "ditolak" | "tidak-tersedia" |
  //           "tidak-didukung" | "awal" (posisi belum ada dan belum diminta)
  //   item    maksimal JUMLAH_TERDEKAT, { gunung, jarakKm, jarak } urut dari yang terdekat; jarak = Jarak.teksJarak
  //   asal    "gps" | "manual" | null
  // Posisi yang ada selalu menang atas keadaan, sama seperti baris "Jarak dari lokasimu".
  function susunTerdekat(daftar, posisi, keadaan) {
    const hasil = { status: "awal", asal: null, item: [] };
    if (titikValid(posisi)) {
      hasil.asal = posisi.asal === "manual" ? "manual" : "gps";
      const bersih = Array.isArray(daftar) ? daftar.filter(adaNama) : [];
      for (const t of Kabar.urutkanTerdekat(bersih, posisi, JUMLAH_TERDEKAT)) {
        const jarak = Jarak.teksJarak(t.jarakKm);
        if (jarak) hasil.item.push({ gunung: t.gunung, jarakKm: t.jarakKm, jarak });
      }
      hasil.status = hasil.item.length > 0 ? "hasil" : "belum-muat";
      return hasil;
    }
    if (["ditunda", "memuat", "ditolak", "tidak-tersedia", "tidak-didukung"].includes(keadaan)) hasil.status = keadaan;
    return hasil;
  }

  // Satu baris "Jarak garis lurus" memakai komponen baris data yang sama dengan sheet gunung. Tanpa warna level,
  // tanpa perbandingan dengan radius atau zona. Mengembalikan null kalau jaraknya tidak bisa ditulis.
  function buatBarisJarak(dokumen, jarakKm) {
    const teks = Jarak.teksJarak(jarakKm);
    if (!teks) return null;
    const dl = el(dokumen, "dl", "baris-data kabar-jarak");
    const baris = el(dokumen, "div", "baris-data__baris");
    baris.appendChild(el(dokumen, "dt", "baris-data__label t-kecil", TEKS.jarakLabel));
    baris.appendChild(el(dokumen, "dd", "baris-data__nilai t-isi-tebal", teks));
    dl.appendChild(baris);
    return dl;
  }

  // Daftar baris label dan nilai, komponen yang sama dengan sheet gunung.
  function barisData(dokumen, kelas, pasangan) {
    const dl = el(dokumen, "dl", "baris-data " + kelas);
    for (const [label, nilai] of pasangan) {
      const baris = el(dokumen, "div", "baris-data__baris");
      baris.appendChild(el(dokumen, "dt", "baris-data__label t-kecil", label));
      baris.appendChild(el(dokumen, "dd", "baris-data__nilai t-isi-tebal", nilai));
      dl.appendChild(baris);
    }
    return dl;
  }

  // Kartu ringkasan satu gunung (R12): pita level persis MAGMA, nama, elevasi, provinsi, waktu data, jarak (bila ada),
  // lalu "Lihat di MDPL". Laporan dan rekomendasi resmi hanya ada di detail MDPL.
  function buatKartu(dokumen, g, konteks, lihatDiPeta, jarakKm) {
    const li = el(dokumen, "li", "kabar-kartu");
    const label = Gunung.labelLevel(g.level);
    li.appendChild(el(dokumen, "p", "kabar-kartu__level t-isi-tebal" + (label ? " papan-status__tile--" + g.level : ""), label || "Level tidak tersedia"));
    const badan = el(dokumen, "div", "kabar-kartu__badan");
    badan.appendChild(el(dokumen, "h4", "kabar-kartu__nama t-subjudul", g.nama));
    badan.appendChild(barisData(dokumen, "kabar-kartu__fakta", [
      [TEKS.elevasi, Gunung.teksElevasi(g.elevasi)],
      [TEKS.labelProvinsi, g.provinsi || "Tidak tersedia"],
      [TEKS.labelWaktu, konteks.waktuWib || "Tidak tersedia"],
    ]));
    const barisJarak = jarakKm === undefined ? null : buatBarisJarak(dokumen, jarakKm);
    if (barisJarak) badan.appendChild(barisJarak);
    li.appendChild(badan);
    const tombol = tombolLihat(dokumen, g, lihatDiPeta);
    li.appendChild(tombol);
    return { li, tombol };
  }

  function tombolLihat(dokumen, g, lihatDiPeta) {
    const tombol = el(dokumen, "button", "tombol-tegas dapat-ditekan dapat-ditekan--gelap t-isi-tebal kabar-kartu__peta", TEKS.lihatDiPeta);
    tombol.setAttribute("type", "button");
    tombol.setAttribute("aria-label", TEKS.lihatDiPeta + ": " + g.nama);
    tombol.addEventListener("click", () => lihatDiPeta(g));
    return tombol;
  }

  // Satu baris daftar level: nama, wilayah, dan label level persis MAGMA. Diketuk: sama dengan "Lihat di peta".
  function buatBarisLevel(dokumen, g, lihatDiPeta) {
    const li = el(dokumen, "li", "kabar-level__item");
    const tombol = el(dokumen, "button", "tombol-sekunder dapat-ditekan kabar-level__tombol");
    tombol.setAttribute("type", "button");
    tombol.appendChild(el(dokumen, "span", "t-isi-tebal", g.nama));
    tombol.appendChild(el(dokumen, "span", "kabar-level__rinci t-kecil", Gunung.labelLevel(g.level)));
    tombol.appendChild(el(dokumen, "span", "kabar-level__rinci t-kecil", Sheet.teksWilayah(g)));
    tombol.addEventListener("click", () => lihatDiPeta(g));
    li.appendChild(tombol);
    return { li, tombol };
  }

  // Ikon 24 (stroke 2, ujung bulat), sama gayanya dengan ikon lain di aplikasi.
  const IKON_KIRIM = ["M12 19V5", "M6 11l6-6 6 6"];
  const IKON_HAPUS = ["M5 7h14", "M9 7V4h6v3", "M7 7l1 13h8l1-13"];

  // Isi wadah Kata Siapa. opsi: { tutup, pijak(), ambilDaftar(), ambilKonteks(), lihatDiPeta(gunung), jarak, aksiPeta }.
  // jarak (opsional): pengendali jarak yang sama dengan "Lihat jarak" di sheet gunung (posisi, keadaan, minta, ikuti).
  // aksiPeta(perintah) (opsional): dipanggil tiap jawaban berganti dengan { jenis, posisi, gunung[] }, atau null untuk
  // membersihkan peta.
  // Membuka tidak pernah meminta lokasi: lokasi hanya diminta saat perintah terdekat dijalankan.
  // Mengembalikan { akar, awal, idJudul, pasang, segarkan, lepas, morph }. awal: kolom ketik, difokus saat dibuka.
  // Urutan DOM = urutan Tab: MDPL, kolom, Kirim, Pijak, saran, lalu panel (Hapus isi, tombol hasil). Saran dan panel
  // ditaruh di atas baris lewat CSS (order).
  function buatIsi(dokumen, opsi) {
    const akar = el(dokumen, "div", "kabar-isi");
    const jarak = opsi.jarak && typeof opsi.jarak.posisi === "function" ? opsi.jarak : null;

    const tombolPil = (kelas, teks, aksi) => {
      const b = el(dokumen, "button", "dapat-ditekan dapat-ditekan--gelap kabar-pil " + kelas);
      b.setAttribute("type", "button");
      b.appendChild(el(dokumen, "span", "t-label", teks));
      b.addEventListener("click", aksi);
      return b;
    };
    const bar = el(dokumen, "div", "kabar-bar");
    const mdpl = tombolPil("kabar-pil--mdpl", TEKS.mdpl, () => opsi.tutup());
    mdpl.setAttribute("aria-label", TEKS.mdplLabel);
    const judulUtama = el(dokumen, "h2", "kabar-judul t-subjudul", TEKS.judul);
    judulUtama.setAttribute("id", ID_JUDUL);
    judulUtama.setAttribute("aria-current", "page");
    akar.appendChild(judulUtama);
    const pijak = tombolPil("kabar-pil--pijak", TEKS.pijak, () => opsi.pijak && opsi.pijak());
    pijak.appendChild(el(dokumen, "span", "t-catatan", TEKS.segera));
    pijak.setAttribute("aria-label", TEKS.pijak + ", " + TEKS.segeraLabel);

    function tombolIkon(kelas, jalur) {
      const b = el(dokumen, "button", kelas);
      b.setAttribute("type", "button");
      const svg = dokumen.createElementNS("http://www.w3.org/2000/svg", "svg");
      for (const [n, v] of [["viewBox", "0 0 24 24"], ["width", "24"], ["height", "24"], ["aria-hidden", "true"], ["focusable", "false"]]) svg.setAttribute(n, v);
      for (const d of jalur) {
        const p = dokumen.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("d", d);
        svg.appendChild(p);
      }
      b.appendChild(svg);
      return b;
    }

    const saranWadah = el(dokumen, "div", "kabar-saran");
    saranWadah.setAttribute("role", "group");
    saranWadah.setAttribute("aria-label", TEKS.saran);
    const saran = SARAN.map((teks) => {
      const b = el(dokumen, "button", "tombol-sekunder dapat-ditekan t-isi-tebal kabar-saran__tombol", teks);
      b.setAttribute("type", "button");
      saranWadah.appendChild(b);
      return b;
    });
    // Chip keenam (R11): bukan perintah, hanya membuka daftar contoh.
    const chipContoh = el(dokumen, "button", "tombol-sekunder dapat-ditekan t-isi-tebal kabar-saran__tombol kabar-saran__lain", TEKS.contohLain);
    chipContoh.setAttribute("type", "button");
    saranWadah.appendChild(chipContoh);

    const hasilWadah = el(dokumen, "section", "kabar-hasil");
    hasilWadah.hidden = true;

    const aksi = el(dokumen, "div", "kabar-aksi");
    const label = el(dokumen, "label", "info-label", TEKS.label);
    label.setAttribute("for", ID_KOLOM);
    const kolom = el(dokumen, "textarea", "kabar-kolom t-isi");
    kolom.setAttribute("id", ID_KOLOM);
    kolom.setAttribute("rows", "1");
    kolom.setAttribute("maxlength", String(Kabar.BATAS_TEKS));
    kolom.setAttribute("placeholder", TEKS.placeholder);
    kolom.setAttribute("autocomplete", "off");
    kolom.setAttribute("autocapitalize", "none");
    kolom.setAttribute("spellcheck", "false");
    kolom.setAttribute("enterkeyhint", "send");
    const cek = tombolIkon("tombol-tegas dapat-ditekan dapat-ditekan--gelap kabar-kirim", IKON_KIRIM);
    cek.setAttribute("aria-label", TEKS.kirim);
    const hapus = tombolIkon("tombol-sekunder dapat-ditekan kabar-hapus", IKON_HAPUS);
    hapus.setAttribute("aria-label", TEKS.hapusLabel);
    aksi.appendChild(label);
    aksi.appendChild(kolom);
    aksi.appendChild(cek);
    bar.appendChild(mdpl);
    bar.appendChild(aksi);
    bar.appendChild(pijak);
    akar.appendChild(bar);
    // Kepala panel hasil: judul jawaban, lalu Hapus isi (tombol pertama di dalam panel). Diisi ulang tiap jawaban.
    const kepalaHasil = el(dokumen, "div", "kabar-hasil__kepala");
    akar.appendChild(saranWadah);
    akar.appendChild(hasilWadah);

    const jendela = dokumen.defaultView || null;
    // Tinggi panel: bagian dari area peta, dikurangi supaya tidak menutupi kontrol peta di kanan atas. Di layar pendek
    // kontrolnya disembunyikan CSS, yang dijaga hanya sepotong peta di atas wadah.
    function aturPanel() {
      const wadah = akar.parentElement;
      const area = wadah && wadah.parentElement;
      if (!area || !area.clientHeight || !hasilWadah.style) return;
      let maks = tinggiMaksPanel(area.clientHeight, jendela.innerHeight);
      if (!hasilWadah.hidden && area.querySelectorAll) {
        const pendek = jendela.innerHeight < LAYAR_PENDEK;
        let atas = PETA_PENDEK;
        if (!pendek) {
          // Hanya kontrol yang beririsan mendatar dengan wadah: di layar lebar wadah di tengah tidak menyentuh kolom kanan.
          const w = wadah.getBoundingClientRect ? wadah.getBoundingClientRect() : null;
          const bawah = Array.from(area.querySelectorAll(KONTROL_PETA), (e) => e.getBoundingClientRect())
            .filter((r) => r.height && (!w || (r.right > w.left && r.left < w.right)))
            .map((r) => r.bottom);
          atas = bawah.length ? Math.max(...bawah) - area.getBoundingClientRect().top + 8 : 0;
        }
        const ruang = wadah.offsetTop + wadah.offsetHeight - atas - (wadah.offsetHeight - hasilWadah.offsetHeight);
        maks = Math.min(maks, Math.max(PANEL_TERKECIL, ruang));
      }
      hasilWadah.style.maxHeight = maks + "px";
    }

    // Saran tampil hanya kalau wadah muat dan panel tidak terjepit. Di HP (di bawah 768) saran juga mengalah selama
    // panel menjawab isi kolom: tampil lagi di keadaan awal atau kalau kolom dikosongkan.
    function aturUkuran() {
      const menjawab = !hasilWadah.hidden && cek.getAttribute("data-kosong") === "false" && !!jendela && jendela.innerWidth < 768;
      saranWadah.hidden = menjawab;
      aturPanel();
      if (menjawab) return;
      const terjepit = !hasilWadah.hidden && hasilWadah.clientHeight < Math.min(hasilWadah.scrollHeight, PANEL_TERJEPIT);
      if (terjepit || akar.scrollHeight > akar.clientHeight + 1) {
        saranWadah.hidden = true;
        aturPanel();
      }
    }

    let terakhir = null; // hasil susunHasil yang sedang tampil (tanpa teks pengguna)

    const kosongkan = (wadah) => {
      while (wadah.firstChild) wadah.removeChild(wadah.firstChild);
    };
    const catat = (kelas, teks) => el(dokumen, "p", kelas + " t-kecil", teks);
    const pitaDari = (konteks) => (konteks.pita ? Sheet.teksPita(konteks.pita, konteks.waktuWib) : "");
    const kunciPosisi = () => {
      const p = jarak ? jarak.posisi() : null;
      return titikValid(p) ? p.lat + "," + p.lon : "";
    };
    let kunciKabar = "";

    const buatJudul = (teks, id) => {
      const judul = el(dokumen, "h3", "kabar-hasil__judul t-subjudul", teks);
      judul.setAttribute("id", id);
      judul.setAttribute("tabindex", "-1");
      return judul;
    };

    // ---- Blok gunung terdekat (hanya untuk perintah terdekat) ----
    // Dibuat sekali dan dipasang ke hasil saat dipakai, supaya pesan role=status tetap elemen yang sama.
    const blok = el(dokumen, "div", "kabar-terdekat");
    const judulT = buatJudul(TEKS_KABAR.terdekat, ID_TERDEKAT);
    const status = el(dokumen, "div", "kabar-terdekat__status");
    status.setAttribute("role", "status");
    status.setAttribute("tabindex", "-1");
    const aksiT = el(dokumen, "div", "kabar-terdekat__aksi");
    const daftarT = el(dokumen, "ul", "kabar-daftar");
    daftarT.setAttribute("aria-label", TEKS.kartuTerdekat);
    blok.appendChild(status);
    blok.appendChild(aksiT);
    blok.appendChild(daftarT);

    const aksiPeta = typeof opsi.aksiPeta === "function" ? opsi.aksiPeta : null;
    let diketik = false; // kolom diubah sesudah jawaban: peta kembali normal sampai perintah dikirim lagi
    function kabariPeta(perintah) {
      if (!aksiPeta) return;
      aturUkuran(); // sebelum peta diberi tahu, supaya peta mengukur tinggi wadah yang sudah tetap
      aksiPeta(diketik ? null : perintah);
    }
    // Kirim tampak lain saat kolom kosong (warna, transisi 120 ms di CSS). Tetap bisa diketuk.
    const tandaiKirim = () => cek.setAttribute("data-kosong", String(!String(kolom.value || "").trim()));
    tandaiKirim();

    const pesan = (teks) => status.appendChild(el(dokumen, "p", "jarak__pesan t-kecil", teks));
    const tombolMinta = (teks) => {
      const b = el(dokumen, "button", "tombol-sekunder dapat-ditekan t-isi-tebal kabar-terdekat__tombol", teks);
      b.setAttribute("type", "button");
      b.setAttribute("data-aksi", "terdekat");
      b.addEventListener("click", () => {
        status.focus();
        jarak.minta();
      });
      return b;
    };

    function gambarTerdekat() {
      const aktif = dokumen.activeElement;
      const fokusDiStatus = aktif === status;
      const fokusDiBagian = !!aktif && (aksiT.contains(aktif) || daftarT.contains(aktif));
      kosongkan(status);
      kosongkan(aksiT);
      kosongkan(daftarT);
      const h = jarak
        ? susunTerdekat(opsi.ambilDaftar(), jarak.posisi(), jarak.keadaan())
        : { status: "tidak-didukung", item: [] };
      status.setAttribute("data-keadaan", h.status);
      if (h.status === "hasil") {
        const konteks = opsi.ambilKonteks();
        const pita = pitaDari(konteks);
        status.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--catatan t-kecil", h.asal === "manual" ? Jarak.TEKS.asalManual : Jarak.TEKS.asalGps));
        status.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--catatan t-kecil", TEKS.jarakCatatan));
        status.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--catatan t-kecil", TEKS.sumber));
        if (pita) status.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--lama t-kecil", pita));
        for (const t of h.item) {
          const kartu = buatKartu(dokumen, t.gunung, konteks, opsi.lihatDiPeta, t.jarakKm);
          daftarT.appendChild(kartu.li);
        }
      } else if (h.status === "memuat") {
        pesan(Jarak.TEKS.memuat);
      } else if (h.status === "belum-muat") {
        pesan(TEKS.belumMuat);
      } else if (h.status === "tidak-didukung") {
        pesan(Jarak.TEKS.tidakDidukung);
      } else {
        const belumDiminta = h.status === "awal" || h.status === "ditunda";
        if (h.status === "ditunda") pesan(TEKS.ditunda);
        else if (!belumDiminta) pesan(h.status === "ditolak" ? Jarak.TEKS.ditolak : Jarak.TEKS.tidakTersedia);
        const b = tombolMinta(belumDiminta ? Jarak.TEKS.tombol : Jarak.TEKS.ulang);
        aksiT.appendChild(b);
      }
      const adaHasil = h.status === "hasil";
      const posisi = adaHasil ? jarak.posisi() : null;
      if (adaHasil && aksiPeta) {
        status.appendChild(el(dokumen, "p", "info-label", TEKS.petaTerdekat));
        if (PetaKabar.cincinJarak(h.item[0].jarakKm).length) status.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--catatan t-kecil", TEKS.cincinCatatan));
      }
      kabariPeta(adaHasil ? { jenis: "terdekat", posisi, gunung: h.item.map((t) => t.gunung) } : null);
      if (fokusDiBagian || (fokusDiStatus && h.status === "hasil")) judulT.focus();
    }

    const barisRingkasan = (ringkasan) => barisData(dokumen, "kabar-ringkasan", ringkasan.map((r) => [Gunung.labelLevel(r.level), r.jumlah + " " + TEKS.satuanGunung]));

    // Waktu data dan sumber untuk jawaban yang berupa data tanpa kartu status.
    function kepalaData(konteks, pita) {
      const data = konteks.waktuWib ? "Data " + konteks.waktuWib + ". " : TEKS.waktuKosong + " ";
      hasilWadah.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--catatan t-kecil", data + TEKS.sumber));
      if (pita) hasilWadah.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--lama t-kecil", pita));
    }

    // Dua kartu berdampingan: data apa adanya, tanpa urutan menang atau kesimpulan.
    function gambarBanding(gunung, konteks) {
      const daftar = el(dokumen, "ul", "kabar-banding");
      for (const g of gunung) {
        const li = el(dokumen, "li", "kabar-banding__kartu");
        li.appendChild(el(dokumen, "h4", "kabar-kartu__nama t-isi-tebal", g.nama));
        li.appendChild(barisData(dokumen, "kabar-banding__data", [
          [TEKS.labelLevel, Gunung.labelLevel(g.level) || "Tidak tersedia"],
          [TEKS.elevasi, Gunung.teksElevasi(g.elevasi)],
          [TEKS.labelProvinsi, g.provinsi || "Tidak tersedia"],
          [TEKS.labelWaktu, konteks.waktuWib || "Tidak tersedia"],
        ]));
        li.appendChild(tombolLihat(dokumen, g, opsi.lihatDiPeta));
        daftar.appendChild(li);
      }
      hasilWadah.appendChild(daftar);
    }

    const tombolContoh = (teks) => {
      const b = el(dokumen, "button", "tombol-sekunder dapat-ditekan t-isi-tebal kabar-contoh__tombol", teks);
      b.setAttribute("type", "button");
      b.addEventListener("click", () => jalankanContoh(teks));
      return b;
    };
    function jalankanContoh(teks) {
      kolom.value = teks;
      tandaiKirim();
      jalankan();
    }

    // Kartu gunung untuk perintah nama atau kabar, dan daftar ringkas untuk perintah level.
    function gambarGunung(hasil) {
      const konteks = opsi.ambilKonteks();
      const pita = pitaDari(konteks);
      if (hasil.jenis === "waktu") {
        hasilWadah.appendChild(catat("kabar-pesan", konteks.waktuWib ? TEKS.waktu + " " + konteks.waktuWib + "." : TEKS.waktuKosong));
        hasilWadah.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--catatan t-kecil", TEKS.sumber));
        if (pita) hasilWadah.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--lama t-kecil", pita));
        return;
      }
      if (hasil.jenis === "jumlah") {
        kepalaData(konteks, pita);
        const awal = hasil.level === null ? "" : Gunung.labelLevel(hasil.level) + ": ";
        hasilWadah.appendChild(catat("kabar-pesan", awal + hasil.total + " " + TEKS.diData));
        if (hasil.ringkasan) hasilWadah.appendChild(barisRingkasan(hasil.ringkasan));
        return;
      }
      if (hasil.jenis === "bandingkan" && hasil.gunung.length) {
        gambarBanding(hasil.gunung, konteks);
        kepalaData(konteks, pita); // di bawah kartu: di HP kedua kartu langsung terlihat
        return;
      }
      if (hasil.contoh) {
        hasilWadah.appendChild(catat("kabar-pesan", hasil.kalimat));
        const wadah = el(dokumen, "div", "kabar-contoh");
        wadah.setAttribute("role", "group");
        wadah.setAttribute("aria-label", TEKS.contohDekat);
        for (const c of hasil.contoh) wadah.appendChild(tombolContoh(c));
        const lain = el(dokumen, "button", "tombol-sekunder dapat-ditekan t-isi-tebal kabar-contoh__lain", TEKS.contohLain);
        lain.setAttribute("type", "button");
        lain.addEventListener("click", () => bukaContoh());
        wadah.appendChild(lain);
        hasilWadah.appendChild(wadah);
        return;
      }
      if (hasil.jenis === "level") {
        const data = konteks.waktuWib ? "Data " + konteks.waktuWib + ". " : "Waktu data tidak diketahui. ";
        hasilWadah.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--catatan t-kecil", data + TEKS.sumber));
        if (pita) hasilWadah.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--lama t-kecil", pita));
        if (hasil.kalimat) hasilWadah.appendChild(catat("kabar-pesan", hasil.kalimat));
        const daftar = el(dokumen, "ul", "kabar-level");
        for (const g of hasil.gunung) {
          const baris = buatBarisLevel(dokumen, g, opsi.lihatDiPeta);
          daftar.appendChild(baris.li);
        }
        hasilWadah.appendChild(daftar);
        return;
      }
      if (hasil.jenis === "ringkasan") {
        const data = konteks.waktuWib ? "Data " + konteks.waktuWib + ". " : "Waktu data tidak diketahui. ";
        hasilWadah.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--catatan t-kecil", data + TEKS.sumber));
        if (pita) hasilWadah.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--lama t-kecil", pita));
        hasilWadah.appendChild(barisRingkasan(hasil.ringkasan));
        return;
      }
      // Daftar elevasi dan provinsi bukan jawaban atas kabar, jadi tanpa kalimat "LOKA tidak menilai".
      const dariDaftar = hasil.jenis === "elevasi" || hasil.jenis === "provinsi" || hasil.jenis === "pulau" || hasil.jenis === "bandingkan";
      if (hasil.gunung.length && !dariDaftar) hasilWadah.appendChild(catat("kabar-pesan kabar-pesan--catatan", hasil.catatan));
      if (dariDaftar || hasil.gunung.length) hasilWadah.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--catatan t-kecil", TEKS.sumber));
      if (hasil.prakiraan) hasilWadah.appendChild(catat("kabar-pesan", hasil.prakiraan));
      if (hasil.konfirmasi) hasilWadah.appendChild(catat("kabar-pesan", hasil.konfirmasi));
      if (hasil.total) hasilWadah.appendChild(catat("kabar-pesan", hasil.total + " " + TEKS.diData));
      if (hasil.kalimat) hasilWadah.appendChild(catat("kabar-pesan", hasil.kalimat));
      if (!hasil.gunung.length) return;
      if (pita) hasilWadah.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--lama t-kecil", pita));
      // Posisi yang sudah diketahui menambah baris jarak di tiap kartu. Posisi tidak pernah diminta dari sini.
      const posisi = jarak ? jarak.posisi() : null;
      const kmKe = (g) => (titikValid(posisi) ? Jarak.hitungJarakKm(posisi.lat, posisi.lon, g.lat, g.lon) : undefined);
      if (hasil.gunung.some((g) => Number.isFinite(kmKe(g)))) hasilWadah.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--catatan t-kecil", TEKS.jarakCatatan));
      const daftar = el(dokumen, "ul", "kabar-daftar");
      daftar.setAttribute("aria-label", TEKS.kartu);
      for (const g of hasil.gunung) {
        const kartu = buatKartu(dokumen, g, konteks, opsi.lihatDiPeta, kmKe(g));
        daftar.appendChild(kartu.li);
      }
      hasilWadah.appendChild(daftar);
      const akhir = hasil.jenis === "gunung" || hasil.jenis === "kabar" ? "gunung lainnya" : TEKS.lainnyaAkhir;
      if (hasil.lainnya) hasilWadah.appendChild(catat("kabar-pesan", TEKS.lainnyaAwal + " " + hasil.lainnya + " " + akhir));
    }

    function judulHasil(hasil) {
      if (hasil.status !== "hasil" || hasil.jenis === "tak-dikenal") return TEKS.judulBantuan;
      if (hasil.jenis === "level") return hasil.level === null || hasil.tertinggi ? TEKS.judulTertinggi : TEKS.judulLevel + " " + Gunung.labelLevel(hasil.level);
      if (hasil.jenis === "elevasi") {
        if (hasil.urut === "terendah") return TEKS.judulTerendah;
        if (hasil.urut) return (hasil.urut === "atas" ? TEKS.judulAtas : TEKS.judulBawah) + " " + Gunung.teksElevasi(hasil.batas);
        return TEKS.judulElevasi;
      }
      if (hasil.jenis === "pulau") return TEKS.judulProvinsi + " " + hasil.pulau;
      if (hasil.jenis === "bandingkan") return TEKS.judulBanding;
      if (hasil.jenis === "jumlah") return TEKS.judulJumlah;
      if (hasil.jenis === "waktu") return TEKS.judulWaktu;
      if (hasil.jenis === "provinsi") return TEKS.judulProvinsi + " " + hasil.provinsi;
      if (hasil.jenis === "ringkasan") return TEKS.judulRingkasan;
      return hasil.jenis === "gunung" ? TEKS.judulGunung : TEKS_KABAR.judul;
    }

    // Bangun hasil. pindahFokus: true saat perintah baru dijalankan, false saat hanya menyegarkan data.
    function gambar(hasil, pindahFokus) {
      kosongkan(hasilWadah);
      kosongkan(kepalaHasil);
      const judul = hasil.jenis === "terdekat" ? judulT : buatJudul(judulHasil(hasil), ID_HASIL);
      kepalaHasil.appendChild(judul);
      kepalaHasil.appendChild(hapus);
      hasilWadah.appendChild(kepalaHasil);
      batalkanTurun();
      hasilWadah.hidden = false;
      if (hasil.jenis === "terdekat") {
        hasilWadah.setAttribute("aria-labelledby", ID_TERDEKAT);
        hasilWadah.appendChild(blok);
        gambarTerdekat();
      } else {
        hasilWadah.setAttribute("aria-labelledby", ID_HASIL);
        if (hasil.status === "hasil") gambarGunung(hasil);
        else hasilWadah.appendChild(catat("kabar-pesan", hasil.status === "kosong" ? TEKS.kosong : TEKS.belumMuat));
        kabariPeta(hasil.cocok ? { jenis: hasil.jenis, posisi: null, gunung: hasil.gunung, cocok: hasil.cocok } : null);
      }
      kunciKabar = kunciPosisi();
      aturUkuran();
      if (pindahFokus) judul.focus();
    }

    // Daftar contoh per kelompok di panel hasil. Mengetuk contoh mengisi kolom lalu menjalankannya.
    function bukaContoh() {
      terakhir = null;
      batalkanTurun();
      kosongkan(hasilWadah);
      kosongkan(kepalaHasil);
      const judul = buatJudul(TEKS.saran, ID_HASIL);
      kepalaHasil.appendChild(judul);
      kepalaHasil.appendChild(hapus);
      hasilWadah.appendChild(kepalaHasil);
      for (const k of Perintah.CONTOH) {
        const wadah = el(dokumen, "div", "kabar-contoh kabar-contoh--daftar");
        wadah.setAttribute("role", "group");
        wadah.setAttribute("aria-label", k.kelompok);
        wadah.appendChild(el(dokumen, "p", "kabar-contoh__kelompok t-kecil", k.kelompok));
        for (const c of k.contoh) wadah.appendChild(tombolContoh(c));
        hasilWadah.appendChild(wadah);
      }
      hasilWadah.setAttribute("aria-labelledby", ID_HASIL);
      hasilWadah.hidden = false;
      hasilWadah.scrollTop = 0;
      kabariPeta(null);
      aturUkuran();
      judul.focus();
    }
    chipContoh.addEventListener("click", bukaContoh);

    // Pemrosesan hanya saat perintah dikirim, tidak per ketukan huruf. Teks dibaca lewat .value saja.
    function jalankan() {
      const teks = kolom.value;
      diketik = false;
      tandaiKirim();
      const hasil = susunHasil(teks, opsi.ambilDaftar());
      // Judul "tertinggi" dibedakan dari level yang disebut pengguna.
      hasil.tertinggi = hasil.jenis === "level" && Perintah.bacaPerintah(teks, opsi.ambilDaftar()).level === null;
      terakhir = hasil;
      gambar(hasil, true);
      // Perintah terdekat: baru sekarang lokasi diminta, dan hanya kalau titik belum ada.
      if (hasil.jenis === "terdekat" && jarak && !titikValid(jarak.posisi())) jarak.minta();
    }

    cek.addEventListener("click", jalankan);
    kolom.addEventListener("input", () => {
      tandaiKirim();
      if (!hasilWadah.hidden && (!saranWadah.hidden || cek.getAttribute("data-kosong") === "true")) aturUkuran();
      if (!terakhir || diketik) return;
      diketik = true;
      kabariPeta(null);
    });
    // Enter mengirim, Shift+Enter baris baru.
    kolom.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
      e.preventDefault();
      jalankan();
    });
    for (const b of saran) {
      b.addEventListener("click", () => jalankanContoh(b.textContent));
    }
    // Panel turun lalu dikosongkan. Tanpa gerak (atau tes), langsung.
    let turun = null;
    function batalkanTurun() {
      if (!turun) return;
      turun.cancel();
      turun = null;
      hasilWadah.removeAttribute("inert");
    }
    function buangHasil() {
      batalkanTurun();
      kosongkan(hasilWadah);
      hasilWadah.hidden = true;
      aturUkuran();
    }
    hapus.addEventListener("click", () => {
      kolom.value = "";
      tandaiKirim();
      terakhir = null;
      batalkanTurun();
      const g = hasilWadah.hidden ? null : gerak(hasilWadah);
      if (g) {
        hasilWadah.setAttribute("inert", "");
        turun = hasilWadah.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(24px)" }], { duration: g.durasi, easing: g.kurva, fill: "forwards" });
        turun.onfinish = buangHasil;
      } else buangHasil();
      kabariPeta(null);
      kolom.focus();
    });

    // Ukuran layar berubah (putar HP): hitung ulang tinggi panel dan muat tidaknya saran. Dilepas di lepas().
    if (jendela) jendela.addEventListener("resize", aturUkuran);

    // Posisi atau keadaan berubah: hasil terdekat dibangun ulang; kartu lain hanya kalau titiknya berubah.
    const berhentiIkut = jarak
      ? jarak.ikuti(() => {
          if (!terakhir) return;
          if (terakhir.jenis === "terdekat") gambarTerdekat();
          else if (terakhir.jenis !== "level" && terakhir.jenis !== "bandingkan" && terakhir.gunung.length && kunciPosisi() !== kunciKabar) gambar(terakhir, hasilWadah.contains(dokumen.activeElement));
        })
      : null;
    let berhenti = berhentiIkut;

    // Data baru: cocokkan ulang gunung yang sama (kunci sama) dengan data terbaru, tanpa membaca kolom lagi.
    function segarkan() {
      if (!terakhir) return;
      if (terakhir.jenis === "terdekat") return gambarTerdekat();
      if (terakhir.status !== "hasil") return;
      const baru = opsi.ambilDaftar();
      const terbaru = (g) => baru.find((b) => Panel.kunciGunung(b) === Panel.kunciGunung(g)) || g;
      let gunung = terakhir.gunung.map(terbaru);
      let cocok = terakhir.cocok && terakhir.cocok.map(terbaru);
      let kalimat = terakhir.kalimat;
      let level = terakhir.level;
      if (terakhir.jenis === "level") {
        const urut = Kabar.gunungTertinggi(baru.filter(adaNama), baru.length);
        if (terakhir.tertinggi && urut[0]) level = urut[0].level;
        gunung = cocok = urut.filter((g) => g.level === level);
        kalimat = gunung.length ? null : TEKS.levelKosong;
      }
      terakhir = Object.assign({}, terakhir, { gunung, level, kalimat, cocok });
      // Daftar yang dihitung dari seluruh data dihitung ulang, bukan hanya disegarkan per gunung.
      const bersih = baru.filter(adaNama);
      if (terakhir.jenis === "elevasi") Object.assign(terakhir, hitungElevasi(bersih, terakhir.urut, terakhir.batas));
      if (terakhir.jenis === "jumlah") Object.assign(terakhir, hitungJumlah(bersih, terakhir.level));
      if (terakhir.jenis === "ringkasan") terakhir.ringkasan = hitungLevel(bersih);
      // Hasil dibangun ulang: kalau fokus ada di dalamnya, pindah ke judul supaya tidak hilang.
      gambar(terakhir, hasilWadah.contains(dokumen.activeElement));
    }

    // Morph dengan pil bar fitur. buka: putar maju. Tutup: putar balik, lalu selesai() membuang wadahnya.
    // Mengembalikan false kalau tanpa animasi (pemanggil langsung menutup).
    let morphJalan = [];
    function hentikanMorph() {
      for (const a of morphJalan) a.cancel();
      morphJalan = [];
    }
    // laju: pengali kecepatan saat menutup (R9: menuju sheet Segera dipercepat supaya total di bawah 700 ms).
    function morph(buka, selesai, laju = 1) {
      if (!buka && morphJalan.length && akar.getAttribute("data-morph") === "tutup") return true; // sedang menutup
      hentikanMorph();
      morphJalan = animasiMorph({ akar, bar, mdpl, pijak, judul: judulUtama, aksi, isiKolom: buka ? [kolom, cek] : [], saran: saranWadah });
      if (!morphJalan.length) return false;
      akar.setAttribute("data-morph", buka ? "buka" : "tutup");
      if (!buka) {
        const lama = lamaMorph(akar);
        // Bentuk ditahan dulu di keadaan terbuka, lalu diputar balik sesudah kolom dan Kirim memudar.
        const bentuk = morphJalan;
        for (const a of bentuk) {
          if (a.pause) a.pause();
          a.currentTime = lama;
        }
        const pudar = [kolom, cek].map((e) => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: LAMA_PUDAR_TUTUP / laju, easing: "linear", fill: "forwards" }));
        morphJalan = bentuk.concat(pudar);
        const ini = morphJalan;
        pudar[0].onfinish = () => {
          if (morphJalan !== ini) return;
          for (const a of bentuk) {
            a.reverse();
            a.playbackRate = -laju;
          }
        };
      }
      const saya = morphJalan;
      saya[0].onfinish = () => {
        if (morphJalan !== saya) return;
        if (selesai) {
          // Bar fitur muncul seketika di tempat kapsul terakhir, tanpa pudar.
          const pil = akar.parentElement.parentElement.querySelector(".bar-fitur");
          pil.style.transition = "none";
          selesai();
          void pil.offsetWidth;
          pil.style.transition = "";
        } else {
          hentikanMorph();
          akar.removeAttribute("data-morph");
        }
      };
      return true;
    }

    function lepas() {
      hentikanMorph();
      if (berhenti) berhenti();
      berhenti = null;
      if (jendela) jendela.removeEventListener("resize", aturUkuran);
      batalkanTurun();
      kabariPeta(null);
    }

    return { akar, awal: kolom, idJudul: ID_JUDUL, pasang: aturUkuran, segarkan, lepas, morph };
  }

  return { TEKS, SARAN, tumpangKeyboard, tinggiMaksPanel, ID_JUDUL, ID_HASIL, ID_KOLOM, ID_TERDEKAT, JUMLAH_TERDEKAT, susunHasil, susunTerdekat, buatBarisJarak, buatKartu, buatIsi };
});
