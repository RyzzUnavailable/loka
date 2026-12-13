// LOKA - tampilan Kata Siapa ("Dari kata ke data."). Satu-satunya modul tampilan yang memanggil kabar.js.
//
// Gaya "tanya LOKA": kolom ketik di bawah, hasil di atasnya. Perintah dibaca perintah.js (aturan kata, tanpa AI):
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
    tagline: "Dari kata ke data.",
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
    judulBantuan: "Yang bisa ditanyakan",
    bantuan: "Coba: \"gunung api terdekat\", \"level Siaga\", \"Merapi\", atau tempel kabar yang menyebut nama gunung.",
    mintaKabar: "Tempel atau ketik kabar yang menyebut nama gunung, lalu kirim.",
    levelKosong: "Tidak ada gunung dengan level ini di data.",
    sumber: "Sumber: MAGMA Indonesia, PVMBG. Bukan kanal peringatan resmi PVMBG.",
    belumMuat: "Data gunung dari MAGMA belum termuat. Coba lagi sebentar lagi.",
    lihatDiPeta: "Lihat di peta",
    kartu: "Hasil per gunung",
    kartuTerdekat: "Tiga gunung terdekat",
    lihatRekomendasi: "Lihat rekomendasi resmi",
    tutupRekomendasi: "Tutup rekomendasi",
    jarakLabel: "Jarak garis lurus",
    cincinCatatan: "Cincin jarak diukur dari titikmu, bukan batas wilayah resmi.",
    petaTerdekat: "Peta menandai titikmu dan menarik garis lurus ke gunung di daftar ini.",
    jarakCatatan: "Jarak garis lurus ke titik gunung, bukan jarak tempuh.",
  });

  // Teks tombol saran. Mengetuk saran mengisi kolom lalu menjalankannya.
  const SARAN = Object.freeze(["Gunung api terdekat", "Gunung level tertinggi", "Gunung level Siaga", "Cek kabar gunung"]);
  // Selisih lebih kecil dari ini bukan keyboard virtual (misalnya bilah alamat browser).
  const BATAS_KEYBOARD = 80;

  // Berapa piksel keyboard virtual menutupi bagian bawah area peta, dibulatkan ke atas kelipatan 8.
  // bawahArea: tepi bawah area peta (getBoundingClientRect). vv: window.visualViewport. Cubit zoom diabaikan.
  function tumpangKeyboard(bawahArea, vv) {
    if (!vv || !Number.isFinite(bawahArea) || (vv.scale || 1) > 1.01) return 0;
    const selisih = bawahArea - (vv.offsetTop + vv.height);
    return selisih > BATAS_KEYBOARD ? Math.ceil(selisih / 8) * 8 : 0;
  }

  // ---- Animasi (FLIP) ----
  // Hanya transform, opacity, dan clip-path. Durasi dan kurva dibaca dari token di elemen, jadi tier hemat dan
  // prefers-reduced-motion (durasi 0ms) otomatis berlaku: tanpa animasi, langsung keadaan akhir.
  const BATAS_GERAK = 400;
  const BATAS_GERAK_ISI = 240;
  let bayang = null; // tiruan kartu selama animasi tutup, paling banyak satu

  function keMs(teks) {
    const t = String(teks || "").trim();
    const n = parseFloat(t);
    if (!Number.isFinite(n)) return 0;
    return t.endsWith("ms") ? n : n * 1000;
  }

  function gerak(elemen) {
    const w = elemen && elemen.ownerDocument && elemen.ownerDocument.defaultView;
    if (!w || typeof elemen.animate !== "function") return null;
    if (w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
    const gaya = w.getComputedStyle(elemen);
    const durasi = Math.min(keMs(gaya.getPropertyValue("--gerak-sheet")), BATAS_GERAK);
    if (!durasi) return null;
    return { durasi, kurva: gaya.getPropertyValue("--kurva-standar").trim() || "ease", radius: parseFloat(gaya.borderTopLeftRadius) || 0 };
  }

  // Keyframe "kotak b tampil di tempat dan seukuran kotak a". Radius dibagi skala supaya sudutnya tetap bulat.
  function bingkai(a, b, radius) {
    const sx = a.width / b.width;
    const sy = a.height / b.height;
    return {
      transformOrigin: "0 0",
      transform: "translate(" + (a.left - b.left) + "px, " + (a.top - b.top) + "px) scale(" + sx + ", " + sy + ")",
      clipPath: "inset(0 round " + radius / sx + "px / " + radius / sy + "px)",
    };
  }
  const bingkaiDiam = (radius) => ({ transformOrigin: "0 0", transform: "none", clipPath: "inset(0 round " + radius + "px / " + radius + "px)" });

  // Kotak segmen bar di posisi diamnya. Bar diturunkan dengan transform selama sheet terbuka, jadi dipakai offset.
  function kotakSegmen(segmen) {
    const bar = segmen && segmen.offsetParent;
    const induk = bar && bar.offsetParent;
    if (!induk) return null;
    const r = induk.getBoundingClientRect();
    return { left: r.left + bar.offsetLeft + segmen.offsetLeft, top: r.top + bar.offsetTop + segmen.offsetTop, width: segmen.offsetWidth, height: segmen.offsetHeight };
  }

  function buangBayang() {
    if (!bayang) return;
    const lama = bayang;
    bayang = null;
    for (const a of lama.getAnimations({ subtree: true })) a.cancel();
    lama.remove();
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
    const hasil = { status: "hasil", jenis: p.jenis, level: p.level, gunung: [], catatan: TEKS_KABAR.catatan, prakiraan: null, konfirmasi: null, kalimat: null };
    if (p.jenis === "kosong" || p.jenis === "belum-muat") return Object.assign(hasil, { status: p.jenis });
    if (p.prakiraan) hasil.prakiraan = TEKS_KABAR.prakiraan;
    if (p.jenis === "gunung" || p.jenis === "kabar") {
      hasil.gunung = p.gunung.map((h) => h.gunung);
      const takTepat = p.gunung.filter((h) => h.kecocokan !== "tepat");
      if (takTepat.length === 1) hasil.konfirmasi = Kabar.teksMirip(takTepat[0].gunung.nama);
      else if (takTepat.length > 1) hasil.konfirmasi = TEKS_KABAR.miripBanyak;
    } else if (p.jenis === "level") {
      const urut = Kabar.gunungTertinggi(bersih, bersih.length);
      const level = p.level === null ? (urut[0] ? urut[0].level : null) : p.level;
      hasil.level = level;
      hasil.gunung = urut.filter((g) => g.level === level);
      if (!hasil.gunung.length) hasil.kalimat = TEKS.levelKosong;
    } else if (p.jenis === "tak-dikenal") {
      const awal = p.mintaKabar ? TEKS.mintaKabar : p.namaTakDikenal ? TEKS_KABAR.namaTakDikenal : "";
      hasil.kalimat = p.mintaKabar ? awal : (awal ? awal + " " : "") + TEKS.bantuan;
    }
    return hasil;
  }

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
    if (["memuat", "ditolak", "tidak-tersedia", "tidak-didukung"].includes(keadaan)) hasil.status = keadaan;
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

  // Teks rekomendasi resmi disembunyikan di balik satu tombol, khusus kartu Kata Siapa (bagian dari Sheet tidak diubah).
  // Teksnya tetap utuh di DOM; hanya hidden yang berganti. Nomor, tanggal, pembuat, dan sumber selalu tampil.
  // Mengembalikan tombolnya, atau null kalau laporannya belum ada.
  let nomorTeks = 0;
  function pasangLipatan(dokumen, bagian, namaGunung) {
    const teks = Array.from(bagian.children).find((e) => e.className.split(" ").includes("rekomendasi__teks"));
    if (!teks) return null;
    const id = "kata-siapa-rekomendasi-" + ++nomorTeks;
    teks.setAttribute("id", id);
    const tombol = el(dokumen, "button", "tombol-sekunder dapat-ditekan t-isi-tebal kabar-rekomendasi__tombol");
    tombol.setAttribute("type", "button");
    tombol.setAttribute("aria-controls", id);
    const atur = (buka) => {
      const label = buka ? TEKS.tutupRekomendasi : TEKS.lihatRekomendasi;
      teks.hidden = !buka;
      tombol.textContent = label;
      tombol.setAttribute("aria-expanded", String(buka));
      tombol.setAttribute("aria-label", label + ": " + namaGunung);
    };
    atur(false);
    tombol.addEventListener("click", () => atur(teks.hidden));
    bagian.insertBefore(tombol, teks);
    return tombol;
  }

  // Kartu satu gunung: nama dan wilayah, papan status (level persis MAGMA, waktu data), rekomendasi resmi
  // (nomor, tanggal, pembuat, tombol buka teks, sumber), lalu tombol "Lihat di peta". Komponen sama dengan sheet gunung.
  // jarakKm (opsional): bila ada, baris "Jarak garis lurus" tampil di bawah papan status.
  function buatKartu(dokumen, g, konteks, lihatDiPeta, jarakKm) {
    const li = el(dokumen, "li", "kabar-kartu");
    li.appendChild(el(dokumen, "h4", "kabar-kartu__nama t-judul", g.nama));
    li.appendChild(el(dokumen, "p", "kabar-kartu__wilayah t-kecil", Sheet.teksWilayah(g)));
    li.appendChild(Sheet.buatPapanStatus(dokumen, g, konteks.waktuWib));
    const barisJarak = jarakKm === undefined ? null : buatBarisJarak(dokumen, jarakKm);
    if (barisJarak) li.appendChild(barisJarak);
    const rekomendasi = Sheet.buatBagianRekomendasi(dokumen, g, konteks);
    const tombolRekomendasi = pasangLipatan(dokumen, rekomendasi, g.nama);
    li.appendChild(rekomendasi);
    const tombol = el(dokumen, "button", "tombol-tegas dapat-ditekan dapat-ditekan--gelap t-isi-tebal kabar-kartu__peta", TEKS.lihatDiPeta);
    tombol.setAttribute("type", "button");
    tombol.setAttribute("aria-label", TEKS.lihatDiPeta + ": " + g.nama);
    tombol.addEventListener("click", () => lihatDiPeta(g));
    li.appendChild(tombol);
    // fokusan: tombol kartu dalam urutan Tab.
    return { li, tombol, fokusan: tombolRekomendasi ? [tombolRekomendasi, tombol] : [tombol] };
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

  // Isi sheet Kata Siapa. opsi: { tutup, ambilDaftar(), ambilKonteks(), lihatDiPeta(gunung), jarak, aksiPeta }.
  // jarak (opsional): pengendali jarak yang sama dengan "Lihat jarak" di sheet gunung (posisi, keadaan, minta, ikuti).
  // aksiPeta(perintah) (opsional): dipanggil tiap jawaban berganti dengan { jenis, posisi, gunung[] }, atau null untuk
  // membersihkan peta. Atribut data-peta di akar menandai jawaban yang tampil di peta (CSS merendahkan sheet).
  // Membuka sheet tidak pernah meminta lokasi: lokasi hanya diminta saat perintah terdekat dijalankan.
  // Mengembalikan { akar, fokusan, awal, idJudul, segarkan, lepas }. awal: kolom ketik, difokus saat dibuka.
  // fokusan diubah di tempat tiap hasil berganti, supaya jebakan fokus di menu.js selalu memakai daftar yang benar.
  function buatIsi(dokumen, opsi) {
    const k = Menu.buatKerangka(dokumen, ID_JUDUL, TEKS.judul, opsi.tutup);
    k.akar.className += " kabar-isi";
    k.badan.removeAttribute("tabindex");
    k.badan.className += " kabar-badan";
    const badan = k.badan;
    const jarak = opsi.jarak && typeof opsi.jarak.posisi === "function" ? opsi.jarak : null;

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

    const tagline = el(dokumen, "p", "kabar-tagline t-isi", TEKS.tagline);
    badan.appendChild(tagline);
    const hasilWadah = el(dokumen, "section", "kabar-hasil");
    hasilWadah.hidden = true;
    badan.appendChild(hasilWadah);

    // Di bawah badan: kolom ketik, lalu saran (dibungkus ke beberapa baris). Urutan DOM = urutan layar = urutan Tab.
    const saranWadah = el(dokumen, "div", "kabar-saran");
    saranWadah.setAttribute("role", "group");
    saranWadah.setAttribute("aria-label", TEKS.saran);
    const saran = SARAN.map((teks) => {
      const b = el(dokumen, "button", "tombol-sekunder dapat-ditekan t-isi-tebal kabar-saran__tombol", teks);
      b.setAttribute("type", "button");
      saranWadah.appendChild(b);
      return b;
    });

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
    hapus.hidden = true;
    aksi.appendChild(label);
    aksi.appendChild(kolom);
    aksi.appendChild(cek);
    aksi.appendChild(hapus);
    k.akar.appendChild(aksi);
    k.akar.appendChild(saranWadah);
    // Keadaan sheet: "awal" (kartu di tengah, belum ada jawaban) atau "dok" (panel). CSS membaca atribut ini.
    k.akar.setAttribute("data-keadaan", "awal");

    // Urutan Tab mengikuti urutan di layar: tutup, tombol hasil, kolom, Kirim, Hapus isi, saran (kalau tampil).
    const fokusan = [];
    const fokusHasil = [];
    const susunFokus = () => {
      fokusan.length = 0;
      fokusan.push(k.tombolTutup, ...fokusHasil, kolom, cek);
      if (!hapus.hidden) fokusan.push(hapus);
      if (!saranWadah.hidden) fokusan.push(...saran);
    };

    // Saran tampil hanya kalau seluruhnya muat: kalau isi badan jadi harus digulir, saran disembunyikan utuh.
    function aturSaran() {
      saranWadah.hidden = false;
      if (badan.scrollHeight > badan.clientHeight + 1 || k.akar.scrollHeight > k.akar.clientHeight + 1) saranWadah.hidden = true;
      susunFokus();
    }

    // Ganti keadaan dan luncurkan sheet dari kotak lama ke kotak baru. ubahIsi mengubah DOM di antaranya.
    let animasi = [];
    const hentikan = () => {
      for (const a of animasi) a.cancel();
      animasi = [];
    };
    function denganGerak(ubahIsi) {
      const wadah = k.akar.parentElement;
      const sebelum = wadah && gerak(wadah) ? wadah.getBoundingClientRect() : null;
      const keadaan = k.akar.getAttribute("data-keadaan");
      ubahIsi();
      if (!sebelum || k.akar.getAttribute("data-keadaan") === keadaan) return;
      hentikan();
      const g = gerak(wadah);
      const sesudah = wadah.getBoundingClientRect();
      if (!g || !sesudah.width || !sesudah.height) return;
      animasi.push(wadah.animate([bingkai(sebelum, sesudah, g.radius), bingkaiDiam(g.radius)], { duration: g.durasi, easing: g.kurva }));
    }

    // Buka: segmen bar berubah bentuk menjadi kartu, isinya memudar masuk setelah sepertiga awal.
    function masuk(wadah, asal) {
      buangBayang();
      aturSaran();
      const g = gerak(wadah);
      const dari = g && kotakSegmen(asal);
      if (!dari) return;
      const ke = wadah.getBoundingClientRect();
      if (!ke.width || !ke.height) return;
      animasi.push(wadah.animate([bingkai(dari, ke, g.radius), bingkaiDiam(g.radius)], { duration: g.durasi, easing: g.kurva }));
      animasi.push(k.akar.animate([{ opacity: 0 }, { opacity: 1 }], { duration: Math.min((g.durasi * 2) / 3, BATAS_GERAK_ISI), delay: g.durasi / 3, easing: g.kurva, fill: "backwards" }));
    }

    // Tutup: tiruan kartu (tanpa id, tidak bisa difokus) menyusut kembali ke segmen bar, lalu dibuang.
    function keluar(wadah, asal) {
      buangBayang();
      const g = gerak(wadah);
      const ke = g && kotakSegmen(asal);
      const dari = ke && wadah.getBoundingClientRect(); // diukur sebelum dibatalkan: mulai dari posisi yang terlihat
      hentikan();
      if (!dari || !dari.width || !dari.height) return;
      const induk = wadah.parentElement;
      const r = induk.getBoundingClientRect();
      bayang = dokumen.createElement("div");
      bayang.className = "kabar-bayang";
      bayang.setAttribute("aria-hidden", "true");
      bayang.setAttribute("inert", "");
      const tiruan = k.akar.cloneNode(true);
      for (const e of [tiruan, ...tiruan.querySelectorAll("*")]) {
        for (const n of ["id", "for", "data-peta", "data-hasil", "data-keadaan", "role", "aria-live"]) e.removeAttribute(n);
      }
      bayang.appendChild(tiruan);
      Object.assign(bayang.style, { left: dari.left - r.left + "px", top: dari.top - r.top + "px", width: dari.width + "px", height: dari.height + "px" });
      induk.appendChild(bayang);
      tiruan.animate([{ opacity: 1 }, { opacity: 0 }], { duration: g.durasi / 3, fill: "forwards" });
      const ini = bayang;
      const susut = ini.animate([bingkaiDiam(g.radius), bingkai(ke, dari, g.radius)], { duration: g.durasi, easing: g.kurva, fill: "forwards" });
      susut.onfinish = () => {
        if (bayang === ini) buangBayang();
      };
    }
    let terakhir = null; // hasil susunHasil yang sedang tampil (tanpa teks pengguna)

    const kosongkan = (wadah) => {
      while (wadah.firstChild) wadah.removeChild(wadah.firstChild);
    };
    const catat = (kelas, teks) => el(dokumen, "p", kelas + " t-isi", teks);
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
    blok.appendChild(judulT);
    blok.appendChild(status);
    blok.appendChild(aksiT);
    blok.appendChild(daftarT);

    const aksiPeta = typeof opsi.aksiPeta === "function" ? opsi.aksiPeta : null;
    function kabariPeta(perintah) {
      if (!aksiPeta) return;
      if (PetaKabar.rencanaJawaban(perintah)) k.akar.setAttribute("data-peta", "");
      else k.akar.removeAttribute("data-peta");
      aturSaran(); // sebelum peta diberi tahu, supaya peta mengukur tinggi sheet yang sudah tetap
      aksiPeta(perintah);
    }

    const pesan = (teks) => status.appendChild(el(dokumen, "p", "jarak__pesan t-isi", teks));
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
      fokusHasil.length = 0;
      const h = jarak
        ? susunTerdekat(opsi.ambilDaftar(), jarak.posisi(), jarak.keadaan())
        : { status: "tidak-didukung", item: [] };
      status.setAttribute("data-keadaan", h.status);
      if (h.status === "hasil") {
        const konteks = opsi.ambilKonteks();
        const pita = pitaDari(konteks);
        status.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--catatan t-kecil", h.asal === "manual" ? Jarak.TEKS.asalManual : Jarak.TEKS.asalGps));
        status.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--catatan t-kecil", TEKS.jarakCatatan));
        if (pita) status.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--lama t-kecil", pita));
        for (const t of h.item) {
          const kartu = buatKartu(dokumen, t.gunung, konteks, opsi.lihatDiPeta, t.jarakKm);
          daftarT.appendChild(kartu.li);
          fokusHasil.push(...kartu.fokusan);
        }
      } else if (h.status === "memuat") {
        pesan(Jarak.TEKS.memuat);
      } else if (h.status === "belum-muat") {
        pesan(TEKS.belumMuat);
      } else if (h.status === "tidak-didukung") {
        pesan(Jarak.TEKS.tidakDidukung);
      } else {
        if (h.status !== "awal") pesan(h.status === "ditolak" ? Jarak.TEKS.ditolak : Jarak.TEKS.tidakTersedia);
        const b = tombolMinta(h.status === "awal" ? Jarak.TEKS.tombol : Jarak.TEKS.ulang);
        aksiT.appendChild(b);
        fokusHasil.push(b);
      }
      const adaHasil = h.status === "hasil";
      const posisi = adaHasil ? jarak.posisi() : null;
      if (adaHasil && aksiPeta) {
        status.appendChild(el(dokumen, "p", "info-label", TEKS.petaTerdekat));
        if (PetaKabar.cincinJarak(h.item[0].jarakKm).length) status.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--catatan t-kecil", TEKS.cincinCatatan));
      }
      kabariPeta(adaHasil ? { jenis: "terdekat", posisi, gunung: h.item.map((t) => t.gunung) } : null);
      susunFokus();
      if (fokusDiBagian || (fokusDiStatus && h.status === "hasil")) judulT.focus();
    }

    // Kartu gunung untuk perintah nama atau kabar, dan daftar ringkas untuk perintah level.
    function gambarGunung(hasil) {
      const konteks = opsi.ambilKonteks();
      const pita = pitaDari(konteks);
      if (hasil.jenis === "level") {
        const data = konteks.waktuWib ? "Data " + konteks.waktuWib + ". " : "Waktu data tidak diketahui. ";
        hasilWadah.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--catatan t-kecil", data + TEKS.sumber));
        if (pita) hasilWadah.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--lama t-kecil", pita));
        if (hasil.kalimat) hasilWadah.appendChild(catat("kabar-pesan", hasil.kalimat));
        const daftar = el(dokumen, "ul", "kabar-level");
        for (const g of hasil.gunung) {
          const baris = buatBarisLevel(dokumen, g, opsi.lihatDiPeta);
          daftar.appendChild(baris.li);
          fokusHasil.push(baris.tombol);
        }
        hasilWadah.appendChild(daftar);
        return;
      }
      if (hasil.gunung.length) hasilWadah.appendChild(catat("kabar-pesan kabar-pesan--catatan", hasil.catatan));
      if (hasil.prakiraan) hasilWadah.appendChild(catat("kabar-pesan", hasil.prakiraan));
      if (hasil.konfirmasi) hasilWadah.appendChild(catat("kabar-pesan", hasil.konfirmasi));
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
        fokusHasil.push(...kartu.fokusan);
      }
      hasilWadah.appendChild(daftar);
    }

    function judulHasil(hasil) {
      if (hasil.status !== "hasil" || hasil.jenis === "tak-dikenal") return TEKS.judulBantuan;
      if (hasil.jenis === "level") return hasil.level === null || hasil.tertinggi ? TEKS.judulTertinggi : TEKS.judulLevel + " " + Gunung.labelLevel(hasil.level);
      return hasil.jenis === "gunung" ? TEKS.judulGunung : TEKS_KABAR.judul;
    }

    // Bangun hasil. pindahFokus: true saat perintah baru dijalankan, false saat hanya menyegarkan data.
    function gambar(hasil, pindahFokus) {
      kosongkan(hasilWadah);
      fokusHasil.length = 0;
      let judul = judulT;
      tagline.hidden = true;
      hasilWadah.hidden = false;
      k.akar.setAttribute("data-hasil", hasil.jenis);
      hapus.hidden = false;
      if (hasil.jenis === "terdekat") {
        hasilWadah.setAttribute("aria-labelledby", ID_TERDEKAT);
        hasilWadah.appendChild(blok);
        gambarTerdekat();
      } else {
        judul = buatJudul(judulHasil(hasil), ID_HASIL);
        hasilWadah.setAttribute("aria-labelledby", ID_HASIL);
        hasilWadah.appendChild(judul);
        if (hasil.status === "hasil") gambarGunung(hasil);
        else hasilWadah.appendChild(catat("kabar-pesan", hasil.status === "kosong" ? TEKS.kosong : TEKS.belumMuat));
        kabariPeta(hasil.gunung.length ? { jenis: hasil.jenis, posisi: null, gunung: hasil.gunung } : null);
      }
      kunciKabar = kunciPosisi();
      susunFokus();
      if (pindahFokus) judul.focus();
    }

    // Pemrosesan hanya saat perintah dikirim, tidak per ketukan huruf. Teks dibaca lewat .value saja.
    function jalankan() {
      const teks = kolom.value;
      const hasil = susunHasil(teks, opsi.ambilDaftar());
      // Judul "tertinggi" dibedakan dari level yang disebut pengguna.
      hasil.tertinggi = hasil.jenis === "level" && Perintah.bacaPerintah(teks, opsi.ambilDaftar()).level === null;
      terakhir = hasil;
      denganGerak(() => {
        // Kolom kosong bukan perintah: kartu tetap di tengah dengan pesannya.
        if (hasil.status !== "kosong") k.akar.setAttribute("data-keadaan", "dok");
        gambar(hasil, true);
        aturSaran();
      });
      // Perintah terdekat: baru sekarang lokasi diminta, dan hanya kalau titik belum ada.
      if (hasil.jenis === "terdekat" && jarak && !titikValid(jarak.posisi())) jarak.minta();
    }

    cek.addEventListener("click", jalankan);
    // Enter mengirim, Shift+Enter baris baru.
    kolom.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
      e.preventDefault();
      jalankan();
    });
    for (const b of saran) {
      b.addEventListener("click", () => {
        kolom.value = b.textContent;
        jalankan();
      });
    }
    hapus.addEventListener("click", () => denganGerak(() => {
      k.akar.setAttribute("data-keadaan", "awal");
      kolom.value = "";
      terakhir = null;
      kosongkan(hasilWadah);
      hasilWadah.hidden = true;
      tagline.hidden = false;
      k.akar.removeAttribute("data-hasil");
      hapus.hidden = true;
      kabariPeta(null);
      fokusHasil.length = 0;
      aturSaran();
      kolom.focus();
    }));

    // Ukuran layar berubah (putar HP, keyboard): cek ulang muat tidaknya saran. Dilepas di lepas().
    const jendela = dokumen.defaultView || null;
    if (jendela) jendela.addEventListener("resize", aturSaran);

    // Posisi atau keadaan berubah: hasil terdekat dibangun ulang; kartu lain hanya kalau titiknya berubah.
    const berhentiIkut = jarak
      ? jarak.ikuti(() => {
          if (!terakhir) return;
          if (terakhir.jenis === "terdekat") gambarTerdekat();
          else if (terakhir.jenis !== "level" && terakhir.gunung.length && kunciPosisi() !== kunciKabar) gambar(terakhir, hasilWadah.contains(dokumen.activeElement));
        })
      : null;
    let berhenti = berhentiIkut;

    // Data baru: cocokkan ulang gunung yang sama (kunci sama) dengan data terbaru, tanpa membaca kolom lagi.
    function segarkan() {
      if (!terakhir) return;
      if (terakhir.jenis === "terdekat") return gambarTerdekat();
      if (terakhir.status !== "hasil") return;
      const baru = opsi.ambilDaftar();
      let gunung = terakhir.gunung.map((g) => baru.find((b) => Panel.kunciGunung(b) === Panel.kunciGunung(g)) || g);
      let kalimat = terakhir.kalimat;
      let level = terakhir.level;
      if (terakhir.jenis === "level") {
        const urut = Kabar.gunungTertinggi(baru.filter(adaNama), baru.length);
        if (terakhir.tertinggi && urut[0]) level = urut[0].level;
        gunung = urut.filter((g) => g.level === level);
        kalimat = gunung.length ? null : TEKS.levelKosong;
      }
      terakhir = Object.assign({}, terakhir, { gunung, level, kalimat });
      // Hasil dibangun ulang: kalau fokus ada di dalamnya, pindah ke judul supaya tidak hilang.
      gambar(terakhir, hasilWadah.contains(dokumen.activeElement));
    }

    function lepas() {
      if (berhenti) berhenti();
      berhenti = null;
      if (jendela) jendela.removeEventListener("resize", aturSaran);
      hentikan();
      kabariPeta(null);
    }

    susunFokus();
    return { akar: k.akar, fokusan, awal: kolom, idJudul: ID_JUDUL, segarkan, lepas, masuk, keluar };
  }

  return { TEKS, SARAN, tumpangKeyboard, ID_JUDUL, ID_HASIL, ID_KOLOM, ID_TERDEKAT, JUMLAH_TERDEKAT, susunHasil, susunTerdekat, buatBarisJarak, buatKartu, buatIsi };
});
