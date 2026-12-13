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
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./tampilan"), require("./kabar"), require("./sheet"), require("./menu"), require("./panel"));
  else akar.KataSiapa = pabrik(akar.Tampilan, akar.Kabar, akar.Sheet, akar.Menu, akar.Panel);
})(typeof self !== "undefined" ? self : this, function (Tampilan, Kabar, Sheet, Menu, Panel) {
  const el = Tampilan.el;
  const TEKS_KABAR = Kabar.TEKS_KABAR;
  const JUMLAH_TERTINGGI = 3;
  const ID_JUDUL = "kata-siapa-judul";
  const ID_HASIL = "kata-siapa-hasil-judul";
  const ID_KOLOM = "kata-siapa-kolom";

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

  // Kartu satu gunung: nama dan wilayah, papan status (level persis MAGMA, waktu data), rekomendasi resmi utuh
  // (nomor, tanggal, pembuat, teks, sumber), lalu tombol "Lihat di peta". Komponen sama dengan sheet gunung.
  function buatKartu(dokumen, g, konteks, lihatDiPeta) {
    const li = el(dokumen, "li", "kabar-kartu");
    li.appendChild(el(dokumen, "h4", "kabar-kartu__nama t-judul", g.nama));
    li.appendChild(el(dokumen, "p", "kabar-kartu__wilayah t-kecil", Sheet.teksWilayah(g)));
    li.appendChild(Sheet.buatPapanStatus(dokumen, g, konteks.waktuWib));
    li.appendChild(Sheet.buatBagianRekomendasi(dokumen, g, konteks));
    const tombol = el(dokumen, "button", "tombol-tegas dapat-ditekan dapat-ditekan--gelap t-isi-tebal kabar-kartu__peta", TEKS.lihatDiPeta);
    tombol.setAttribute("type", "button");
    tombol.setAttribute("aria-label", TEKS.lihatDiPeta + ": " + g.nama);
    tombol.addEventListener("click", () => lihatDiPeta(g));
    li.appendChild(tombol);
    return { li, tombol };
  }

  // Isi sheet Kata Siapa. opsi: { tutup, ambilDaftar(), ambilKonteks(), lihatDiPeta(gunung) }.
  // Mengembalikan { akar, fokusan, idJudul, segarkan }. fokusan diubah di tempat tiap hasil berganti, supaya
  // jebakan fokus di menu.js selalu memakai daftar yang benar. segarkan() membangun ulang kartu dari data terbaru
  // (waktu data dan laporan yang baru dimuat) tanpa menyentuh isi kolom.
  function buatIsi(dokumen, opsi) {
    const k = Menu.buatKerangka(dokumen, ID_JUDUL, TEKS.judul, opsi.tutup);
    k.akar.className += " kabar-isi";
    // Badan berisi kolom isian dan tombol, jadi sudah punya tujuan fokus sendiri: tidak perlu jadi tujuan Tab.
    k.badan.removeAttribute("tabindex");
    k.badan.className += " kabar-badan";
    const badan = k.badan;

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

    const fokusan = [k.tombolTutup, kolom, cek, hapus];
    let terakhir = null; // { gunung[], ... } hasil susunHasil yang sedang tampil (tanpa teks pengguna)

    const kosongkan = (wadah) => {
      while (wadah.firstChild) wadah.removeChild(wadah.firstChild);
    };
    const catat = (kelas, teks) => el(dokumen, "p", kelas + " t-isi", teks);

    // Bangun hasil. pindahFokus: true saat tombol baru ditekan, false saat hanya menyegarkan data.
    function gambar(hasil, pindahFokus) {
      kosongkan(hasilWadah);
      fokusan.length = 4;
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
        const pita = konteks.pita ? Sheet.teksPita(konteks.pita, konteks.waktuWib) : "";
        if (pita) hasilWadah.appendChild(el(dokumen, "p", "kabar-pesan kabar-pesan--lama t-kecil", pita));
        const daftar = el(dokumen, "ul", "kabar-daftar");
        daftar.setAttribute("aria-label", TEKS.kartu);
        for (const g of hasil.gunung) {
          const kartu = buatKartu(dokumen, g, konteks, opsi.lihatDiPeta);
          daftar.appendChild(kartu.li);
          fokusan.push(kartu.tombol);
        }
        hasilWadah.appendChild(daftar);
      }
      hasilWadah.hidden = false;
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
      fokusan.length = 4;
      kolom.focus();
    });

    // Data baru: cocokkan ulang gunung yang sama (kunci sama) dengan data terbaru, tanpa membaca kolom lagi.
    function segarkan() {
      if (!terakhir || terakhir.status !== "hasil") return;
      const baru = opsi.ambilDaftar();
      const gunung = terakhir.gunung.map((g) => baru.find((b) => Panel.kunciGunung(b) === Panel.kunciGunung(g)) || g);
      terakhir = Object.assign({}, terakhir, { gunung });
      // Kartu dibangun ulang: kalau fokus ada di dalam hasil, fokus pindah ke judul hasil supaya tidak hilang.
      const fokusDiHasil = hasilWadah.contains(dokumen.activeElement);
      gambar(terakhir, fokusDiHasil);
    }

    return { akar: k.akar, fokusan, idJudul: ID_JUDUL, segarkan };
  }

  return { TEKS, ID_JUDUL, ID_HASIL, ID_KOLOM, JUMLAH_TERTINGGI, susunHasil, buatKartu, buatIsi };
});
