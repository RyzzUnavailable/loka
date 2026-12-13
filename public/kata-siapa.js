// LOKA - tampilan Kata Siapa ("Dari kata ke data."). Satu-satunya modul tampilan yang memanggil kabar.js.
//
// Pengguna menempel atau mengetik kabar, menekan "Cek kabar", lalu melihat data resmi MAGMA untuk gunung
// yang disebut. LOKA tidak menilai kabarnya. Teks pengguna hanya dibaca lewat .value saat tombol ditekan:
// tidak dikirim ke server, tidak disimpan (tanpa localStorage, cookie, atau log), dan tidak masuk DOM sebagai HTML.
// Semua teks dari data ditulis lewat createElement dan textContent.
//
// Bagian murni (susunHasil) tidak menyentuh DOM, jadi bisa dites di Node. Pembangun isi (buatIsi) menerima "dokumen"
// dari luar, sama seperti menu.js.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./tampilan"), require("./kabar"), require("./sheet"), require("./menu"), require("./panel"), require("./jarak"));
  else akar.KataSiapa = pabrik(akar.Tampilan, akar.Kabar, akar.Sheet, akar.Menu, akar.Panel, akar.Jarak);
})(typeof self !== "undefined" ? self : this, function (Tampilan, Kabar, Sheet, Menu, Panel, Jarak) {
  const el = Tampilan.el;
  const TEKS_KABAR = Kabar.TEKS_KABAR;
  const JUMLAH_TERTINGGI = 3;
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
    belumMuat: "Data gunung dari MAGMA belum termuat. Coba lagi sebentar lagi.",
    lihatDiPeta: "Lihat di peta",
    kartu: "Hasil per gunung",
    kartuTerdekat: "Tiga gunung terdekat",
    lihatRekomendasi: "Lihat rekomendasi resmi",
    tutupRekomendasi: "Tutup rekomendasi",
    jarakLabel: "Jarak garis lurus",
    jarakCatatan: "Jarak garis lurus ke titik gunung, bukan jarak tempuh.",
  });

  const adaNama = (g) => g && typeof g === "object" && typeof g.nama === "string";

  // Susun hasil dari teks dan daftar gunung (data MAGMA yang sudah dimuat). Murni: tanpa DOM, tanpa jaringan.
  // Mengembalikan { status, gunung, catatan[], prakiraan, konfirmasi, kalimat }:
  //   status      "kosong" (tanpa teks) | "belum-muat" (daftar kosong) | "hasil"
  //   gunung      objek gunung asli dari daftar (maksimal BATAS_HASIL), urutan kemunculan di kabar
  //   konfirmasi  kalimat "Maksudmu ..." untuk hasil mirip atau sebagian, atau null. Data tidak diubah.
  //   kalimat     kalimat nama tak dikenal atau tanpa nama, atau null (gunung = tiga level tertinggi)
  function susunHasil(teks, daftar) {
    const hasil = { status: "hasil", gunung: [], catatan: TEKS_KABAR.catatan, prakiraan: null, konfirmasi: null, kalimat: null };
    const bersih = Array.isArray(daftar) ? daftar.filter(adaNama) : [];
    if (typeof teks !== "string" || !Kabar.normalisasi(teks)) return Object.assign(hasil, { status: "kosong" });
    if (bersih.length === 0) return Object.assign(hasil, { status: "belum-muat" });

    const r = Kabar.cariGunung(teks, bersih);
    if (r.prakiraan) hasil.prakiraan = TEKS_KABAR.prakiraan;
    if (r.gunung.length > 0) {
      hasil.gunung = r.gunung.map((h) => h.gunung);
      const takTepat = r.gunung.filter((h) => h.kecocokan !== "tepat");
      if (takTepat.length === 1) hasil.konfirmasi = Kabar.teksMirip(takTepat[0].gunung.nama);
      else if (takTepat.length > 1) hasil.konfirmasi = TEKS_KABAR.miripBanyak;
      return hasil;
    }
    hasil.kalimat = r.jenis === "nama-tak-dikenal" ? TEKS_KABAR.namaTakDikenal : TEKS_KABAR.tanpaNama;
    hasil.gunung = Kabar.gunungTertinggi(bersih, JUMLAH_TERTINGGI);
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

  // Isi sheet Kata Siapa. opsi: { tutup, ambilDaftar(), ambilKonteks(), lihatDiPeta(gunung), jarak }.
  // jarak (opsional): pengendali jarak yang sama dengan "Lihat jarak" di sheet gunung (posisi, keadaan, minta, ikuti).
  // Tanpa jarak, blok "Gunung terdekat dari kamu" tidak dibuat. Membuka sheet tidak pernah meminta lokasi:
  // lokasi hanya diminta saat tombol di blok itu diketuk.
  // Mengembalikan { akar, fokusan, idJudul, segarkan, lepas }. fokusan diubah di tempat tiap hasil berganti, supaya
  // jebakan fokus di menu.js selalu memakai daftar yang benar. segarkan() membangun ulang kartu dari data terbaru
  // (waktu data dan laporan yang baru dimuat) tanpa menyentuh isi kolom. lepas() berhenti mengikuti perubahan posisi;
  // menu.js memanggilnya tiap sheet ditutup.
  function buatIsi(dokumen, opsi) {
    const k = Menu.buatKerangka(dokumen, ID_JUDUL, TEKS.judul, opsi.tutup);
    k.akar.className += " kabar-isi";
    // Badan berisi kolom isian dan tombol, jadi sudah punya tujuan fokus sendiri: tidak perlu jadi tujuan Tab.
    k.badan.removeAttribute("tabindex");
    k.badan.className += " kabar-badan";
    const badan = k.badan;
    const jarak = opsi.jarak && typeof opsi.jarak.posisi === "function" ? opsi.jarak : null;

    badan.appendChild(el(dokumen, "p", "kabar-tagline t-isi", TEKS.tagline));

    const label = el(dokumen, "label", "kabar-label t-label", TEKS.label);
    label.setAttribute("for", ID_KOLOM);
    badan.appendChild(label);
    const kolom = el(dokumen, "textarea", "kabar-kolom t-isi");
    kolom.setAttribute("id", ID_KOLOM);
    kolom.setAttribute("rows", "4");
    kolom.setAttribute("maxlength", String(Kabar.BATAS_TEKS));
    kolom.setAttribute("placeholder", TEKS_KABAR.placeholder);
    kolom.setAttribute("autocomplete", "off");
    kolom.setAttribute("autocapitalize", "none");
    kolom.setAttribute("spellcheck", "false");
    badan.appendChild(kolom);

    const aksi = el(dokumen, "div", "kabar-aksi");
    const cek = el(dokumen, "button", "tombol-tegas dapat-ditekan dapat-ditekan--gelap t-isi-tebal", TEKS_KABAR.tombol);
    cek.setAttribute("type", "button");
    const hapus = el(dokumen, "button", "tombol-sekunder dapat-ditekan t-isi-tebal kabar-hapus", TEKS.hapus);
    hapus.setAttribute("type", "button");
    hapus.setAttribute("aria-label", TEKS.hapusLabel);
    aksi.appendChild(cek);
    aksi.appendChild(hapus);
    badan.appendChild(aksi);

    const hasilWadah = el(dokumen, "section", "kabar-hasil");
    hasilWadah.hidden = true;
    badan.appendChild(hasilWadah);

    // Urutan Tab mengikuti urutan di layar: tutup, kolom, Cek kabar, Hapus isi, tombol kartu kabar, lalu blok terdekat.
    const fokusan = [k.tombolTutup, kolom, cek, hapus];
    const fokusKabar = [];
    const fokusTerdekat = [];
    const susunFokus = () => {
      fokusan.length = 4;
      fokusan.push(...fokusKabar, ...fokusTerdekat);
    };
    let terakhir = null; // { gunung[], ... } hasil susunHasil yang sedang tampil (tanpa teks pengguna)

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

    // Bangun hasil. pindahFokus: true saat tombol baru ditekan, false saat hanya menyegarkan data.
    function gambar(hasil, pindahFokus) {
      kosongkan(hasilWadah);
      fokusKabar.length = 0;
      const judul = el(dokumen, "h3", "kabar-hasil__judul t-subjudul", TEKS_KABAR.judul);
      judul.setAttribute("id", ID_HASIL);
      judul.setAttribute("tabindex", "-1");
      hasilWadah.setAttribute("aria-labelledby", ID_HASIL);
      hasilWadah.appendChild(judul);

      if (hasil.status !== "hasil") {
        hasilWadah.appendChild(catat("kabar-pesan", hasil.status === "kosong" ? TEKS.kosong : TEKS.belumMuat));
      } else {
        hasilWadah.appendChild(catat("kabar-pesan kabar-pesan--catatan", hasil.catatan));
        if (hasil.prakiraan) hasilWadah.appendChild(catat("kabar-pesan", hasil.prakiraan));
        if (hasil.konfirmasi) hasilWadah.appendChild(catat("kabar-pesan", hasil.konfirmasi));
        if (hasil.kalimat) hasilWadah.appendChild(catat("kabar-pesan", hasil.kalimat));
        const konteks = opsi.ambilKonteks();
        const pita = pitaDari(konteks);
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
          fokusKabar.push(...kartu.fokusan);
        }
        hasilWadah.appendChild(daftar);
      }
      kunciKabar = kunciPosisi();
      hasilWadah.hidden = false;
      susunFokus();
      if (pindahFokus) judul.focus();
    }

    // Pemrosesan hanya saat tombol ditekan, tidak per ketukan huruf. Teks dibaca lewat .value saja.
    cek.addEventListener("click", () => {
      const hasil = susunHasil(kolom.value, opsi.ambilDaftar());
      terakhir = hasil;
      gambar(hasil, true);
    });
    hapus.addEventListener("click", () => {
      kolom.value = "";
      terakhir = null;
      kosongkan(hasilWadah);
      hasilWadah.hidden = true;
      fokusKabar.length = 0;
      susunFokus();
      kolom.focus();
    });

    // ---- Gunung terdekat dari kamu ----
    // Blok terpisah dari hasil kabar, di bawahnya. Satu tombol memakai pengendali jarak yang sudah ada.
    // Posisi tidak disimpan di sini: dibaca dari pengendali tiap kali blok digambar.
    let gambarTerdekat = () => {};
    let berhenti = null;
    if (jarak) {
      const blok = el(dokumen, "section", "kabar-terdekat");
      blok.setAttribute("aria-labelledby", ID_TERDEKAT);
      const judulT = el(dokumen, "h3", "kabar-hasil__judul t-subjudul", TEKS_KABAR.terdekat);
      judulT.setAttribute("id", ID_TERDEKAT);
      judulT.setAttribute("tabindex", "-1");
      // Pesan keadaan. role status membuat perubahan dibacakan; tetap di tempat supaya fokus tidak hilang saat mencari.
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
      badan.appendChild(blok);

      const tombolMinta = (teks) => {
        const b = el(dokumen, "button", "tombol-sekunder dapat-ditekan t-isi-tebal kabar-terdekat__tombol", teks);
        b.setAttribute("type", "button");
        b.setAttribute("data-aksi", "terdekat");
        b.addEventListener("click", () => {
          // Fokus ke pesan dulu: tombol hilang saat mencari, jadi fokus tidak boleh jatuh ke halaman.
          status.focus();
          jarak.minta();
        });
        return b;
      };
      const pesan = (teks) => status.appendChild(el(dokumen, "p", "jarak__pesan t-isi", teks));

      gambarTerdekat = function () {
        const aktif = dokumen.activeElement;
        const fokusDiStatus = aktif === status;
        const fokusDiBagian = !!aktif && (aksiT.contains(aktif) || daftarT.contains(aktif));
        kosongkan(status);
        kosongkan(aksiT);
        kosongkan(daftarT);
        fokusTerdekat.length = 0;
        const h = susunTerdekat(opsi.ambilDaftar(), jarak.posisi(), jarak.keadaan());
        status.setAttribute("data-keadaan", h.status);
        aksiT.className = "kabar-terdekat__aksi";
        if (h.status === "hasil") {
          const konteks = opsi.ambilKonteks();
          const pita = pitaDari(konteks);
          status.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--catatan t-kecil", h.asal === "manual" ? Jarak.TEKS.asalManual : Jarak.TEKS.asalGps));
          status.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--catatan t-kecil", TEKS.jarakCatatan));
          if (pita) status.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--lama t-kecil", pita));
          for (const t of h.item) {
            const kartu = buatKartu(dokumen, t.gunung, konteks, opsi.lihatDiPeta, t.jarakKm);
            daftarT.appendChild(kartu.li);
            fokusTerdekat.push(...kartu.fokusan);
          }
        } else if (h.status === "memuat") {
          pesan(Jarak.TEKS.memuat);
        } else if (h.status === "belum-muat") {
          pesan(TEKS.belumMuat);
        } else if (h.status === "tidak-didukung") {
          pesan(Jarak.TEKS.tidakDidukung);
        } else if (h.status === "ditolak" || h.status === "tidak-tersedia") {
          pesan(h.status === "ditolak" ? Jarak.TEKS.ditolak : Jarak.TEKS.tidakTersedia);
          const b = tombolMinta(Jarak.TEKS.ulang);
          aksiT.appendChild(b);
          fokusTerdekat.push(b);
        } else {
          const b = tombolMinta(Jarak.TEKS.tombol);
          aksiT.appendChild(b);
          fokusTerdekat.push(b);
        }
        susunFokus();
        // Bagian yang dibangun ulang membuat fokusnya hilang: pindah ke judul blok. Pesan yang fokus tetap di tempat,
        // kecuali hasil sudah ada.
        if (fokusDiBagian || (fokusDiStatus && h.status === "hasil")) judulT.focus();
      };

      gambarTerdekat();
      // Posisi atau keadaan berubah (dari tombol ini, Lokasiku di peta, titik manual, atau Hapus data saya):
      // blok terdekat dibangun ulang. Kartu kabar hanya ikut kalau titiknya berubah, dan isi kolom tidak disentuh.
      berhenti = jarak.ikuti(() => {
        gambarTerdekat();
        if (terakhir && terakhir.status === "hasil" && kunciPosisi() !== kunciKabar) {
          gambar(terakhir, hasilWadah.contains(dokumen.activeElement));
        }
      });
    }

    // Data baru: cocokkan ulang gunung yang sama (kunci sama) dengan data terbaru, tanpa membaca kolom lagi.
    function segarkan() {
      if (terakhir && terakhir.status === "hasil") {
        const baru = opsi.ambilDaftar();
        const gunung = terakhir.gunung.map((g) => baru.find((b) => Panel.kunciGunung(b) === Panel.kunciGunung(g)) || g);
        terakhir = Object.assign({}, terakhir, { gunung });
        // Kartu dibangun ulang: kalau fokus ada di dalam hasil, fokus pindah ke judul hasil supaya tidak hilang.
        const fokusDiHasil = hasilWadah.contains(dokumen.activeElement);
        gambar(terakhir, fokusDiHasil);
      }
      gambarTerdekat();
    }

    function lepas() {
      if (berhenti) berhenti();
      berhenti = null;
    }

    return { akar: k.akar, fokusan, idJudul: ID_JUDUL, segarkan, lepas };
  }

  return { TEKS, ID_JUDUL, ID_HASIL, ID_KOLOM, ID_TERDEKAT, JUMLAH_TERTINGGI, JUMLAH_TERDEKAT, susunHasil, susunTerdekat, buatBarisJarak, buatKartu, buatIsi };
});
