// LOKA - Pijak (v3.0.0 minimal): satu titik lokasi dan data resmi di sekitarnya, apa adanya.
//
// Tanpa jaringan dan tanpa penyimpanan sendiri: titik datang dari pengendali jarak (jarak.js), data gunung dan laporan
// dari app.js. LOKA tidak menilai lokasi.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./gunung"), require("./jarak"), require("./peta-kabar"), require("./sheet"));
  else akar.Pijak = pabrik(akar.Gunung, akar.Jarak, akar.PetaKabar, akar.Sheet);
})(typeof self !== "undefined" ? self : this, function (Gunung, Jarak, PetaKabar, Sheet) {
  const JUMLAH_GUNUNG = 3;
  const ID_JUDUL = "pijak-judul";
  const ID_SHEET = "sheet-pijak";

  const TEKS = Object.freeze({
    judul: "Pijak",
    tagline: "Bijak sebelum berpijak.",
    catatan:
      "Ini jarak lurus dan data resmi apa adanya, bukan penilaian layak atau tidaknya sebuah lokasi. Untuk keputusan, rujuk MAGMA Indonesia, PVMBG dan instansi setempat.",
    segera: "Segera: tsunami, retakan, dan fasilitas umum terdekat.",
    petunjuk: "Ketuk peta untuk menaruh titik, atau pakai lokasimu.",
    pindah: "Ketuk peta untuk memindahkan titik. Titik yang kamu pilih tersimpan di perangkat ini.",
    lokasiku: "Pakai lokasiku",
    krbNyalakan: "Tampilkan layer KRB",
    krbMatikan: "Matikan layer KRB",
    titikManual: "Titik pilihan di peta",
    titikGps: "Titik dari lokasi GPS",
    daftar: "3 gunung api terdekat",
    belumData: "Data gunung belum tersedia.",
    legendaKrb: "Layer KRB: MAGMA Indonesia, PVMBG. Arti kode dan warna mengikuti legenda resmi layer.",
    jarakLurus: "Jarak lurus",
    rekomendasi: "Rekomendasi resmi",
    belumRekomendasi: "Rekomendasi belum tersedia.",
    cincin: "Cincin di peta dari gunung ini: ",
    catatanCincin: "Cincin hanya digambar untuk jarak ke segala arah yang tertulis di kutipan. Jarak ke arah tertentu tidak digambar.",
    sumber: "Sumber: MAGMA Indonesia, PVMBG. Bukan kanal peringatan resmi PVMBG.",
  });

  // ---- Fungsi murni ----

  // Tiga gunung dengan jarak garis lurus terkecil dari posisi. Jarak sama: urut nama.
  function tigaTerdekat(posisi, daftar, jumlah = JUMLAH_GUNUNG) {
    if (!posisi || !Array.isArray(daftar)) return [];
    return daftar
      .map((gunung) => ({ gunung, jarakKm: Jarak.hitungJarakKm(posisi.lat, posisi.lon, gunung.lat, gunung.lon) }))
      .filter((t) => Number.isFinite(t.jarakKm))
      .sort((a, b) => a.jarakKm - b.jarakKm || String(a.gunung.nama).localeCompare(String(b.gunung.nama), "id"))
      .slice(0, jumlah);
  }

  // Angka jarak ke segala arah yang tertulis di rekomendasi resmi, dalam km. Sengaja ketat: hanya angka yang menempel
  // pada kata "radius". Angka sektoral atau berarah dilewati, karena lingkaran penuh akan mengubah arti kutipannya.
  const POLA_JARAK = /radius(?:(?!sektor)[^\d.;\n]){0,40}?(\d+(?:[.,]\d+)?)\s*(km|kilometer|meter|m)\b(?!\s*(?:(?:ke|pada|di)\s+)?(?:arah|sektor))/gi;
  function jarakResmi(teks) {
    if (typeof teks !== "string") return [];
    const hasil = new Set();
    for (const cocok of teks.matchAll(POLA_JARAK)) {
      const angka = Number(cocok[1].replace(",", "."));
      const km = /^k/i.test(cocok[2]) ? angka : angka / 1000;
      if (Number.isFinite(km) && km > 0) hasil.add(km);
    }
    return [...hasil].sort((a, b) => a - b);
  }

  // Garis dan kotak batas dari peta-kabar.js, tanpa cincin 10/25/50 miliknya: cincin Pijak hanya dari rekomendasi resmi,
  // berpusat di gunungnya.
  function rencanaPeta(posisi, terdekat, daftarLaporan) {
    const rencana = PetaKabar.rencanaTerdekat(posisi, terdekat.map((t) => t.gunung));
    if (!rencana) return null;
    rencana.idSheet = ID_SHEET;
    rencana.cincin = [];
    for (const { gunung } of terdekat) {
      const laporan = Sheet.cariLaporan(daftarLaporan, gunung.kode);
      for (const km of jarakResmi(laporan && laporan.rekomendasi)) {
        rencana.cincin.push({
          km,
          pusat: [gunung.lat, gunung.lon],
          label: gunung.nama + " " + Jarak.teksJarak(km),
          // Di selatan gunung: di utara label tertimpa penanda gunung.
          posisiLabel: [gunung.lat - km / 111.32, gunung.lon],
        });
      }
    }
    return rencana;
  }

  // ---- DOM ----
  // Semua teks dari data lewat textContent.
  function el(dokumen, tag, kelas, teks) {
    const e = dokumen.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks !== undefined) e.textContent = teks;
    return e;
  }

  function tombol(dokumen, teks, aksi) {
    const b = el(dokumen, "button", "tombol-sekunder pijak-tombol dapat-ditekan t-kecil", teks);
    b.setAttribute("type", "button");
    b.addEventListener("click", aksi);
    return b;
  }

  function buatRekomendasi(dokumen, gunung, laporan, terbuka) {
    const l = Sheet.cariLaporan(laporan.daftar, gunung.kode);
    if (!l || typeof l.rekomendasi !== "string") return el(dokumen, "p", "pijak-redup t-kecil", TEKS.belumRekomendasi);
    const rinci = el(dokumen, "details", "pijak-rekomendasi");
    rinci.setAttribute("data-kode", gunung.kode);
    if (terbuka) rinci.setAttribute("open", "");
    rinci.appendChild(el(dokumen, "summary", "pijak-rekomendasi__judul t-kecil dapat-ditekan", TEKS.rekomendasi));
    const nomor = l.noticenumber === null || l.noticenumber === undefined ? "tidak diketahui" : String(l.noticenumber);
    const tanggal = Sheet.teksTanggalLaporan(l.tanggal) || "tidak diketahui";
    rinci.appendChild(el(dokumen, "p", "pijak-redup t-kecil", "Nomor laporan " + nomor + ", tanggal " + tanggal + "."));
    rinci.appendChild(el(dokumen, "blockquote", "rekomendasi__teks pijak-kutipan t-kecil", l.rekomendasi));
    return rinci;
  }

  // opsi: { tombolTutup, jarak (pengendali jarak), ambilDaftar(), ambilKonteks(), krb: { tersedia(), aktif(), alih() },
  //         gambar(rencana | null) }.
  // Mengembalikan isi sheet untuk menu.js: { akar, fokusan, idJudul, segarkan, pasang, lepas }.
  function buatIsi(dokumen, opsi) {
    const akar = el(dokumen, "div", "sheet-isi pijak-isi");
    const kepala = el(dokumen, "div", "sheet-kepala");
    const judul = el(dokumen, "div", "pijak-judul");
    const h2 = el(dokumen, "h2", "sheet-judul t-judul", TEKS.judul);
    h2.setAttribute("id", ID_JUDUL);
    judul.appendChild(h2);
    judul.appendChild(el(dokumen, "p", "pijak-redup t-kecil", TEKS.tagline));
    kepala.appendChild(judul);
    kepala.appendChild(opsi.tombolTutup);
    akar.appendChild(kepala);

    const badan = el(dokumen, "div", "pijak-badan");
    badan.setAttribute("tabindex", "0");
    badan.setAttribute("role", "region");
    badan.setAttribute("aria-label", "Data Pijak");
    akar.appendChild(badan);

    let terpasang = false;
    let tombolKrb = null;
    const wadahLegenda = el(dokumen, "div", "pijak-legenda");

    function segarkanKrb() {
      if (!tombolKrb) return;
      const aktif = opsi.krb.aktif();
      tombolKrb.textContent = aktif ? TEKS.krbMatikan : TEKS.krbNyalakan;
      tombolKrb.setAttribute("aria-pressed", String(aktif));
      segarkanLegenda();
    }

    // Di HP tombol legenda peta tertutup panel ini, jadi legenda resminya ikut tampil di sini (CSS: hanya HP).
    function segarkanLegenda() {
      while (wadahLegenda.firstChild) wadahLegenda.removeChild(wadahLegenda.firstChild);
      const url = opsi.krb.aktif() ? opsi.krb.legenda() : "";
      if (!url) return;
      wadahLegenda.appendChild(el(dokumen, "p", "pijak-redup t-catatan", TEKS.legendaKrb));
      const gambar = el(dokumen, "img");
      gambar.setAttribute("alt", "Legenda layer KRB");
      gambar.setAttribute("src", url);
      gambar.addEventListener("error", () => gambar.setAttribute("hidden", ""));
      wadahLegenda.appendChild(gambar);
    }

    function segarkan() {
      const posisi = opsi.jarak.posisi();
      const konteks = opsi.ambilKonteks();
      const laporan = konteks.laporan || {};
      const gulir = badan.scrollTop;
      const terbuka = new Set(Array.from(badan.querySelectorAll ? badan.querySelectorAll("details[open]") : [], (d) => d.getAttribute("data-kode")));
      while (badan.firstChild) badan.removeChild(badan.firstChild);

      // Urutan: petunjuk dan tombol dulu (langsung terlihat di HP kecil), lalu catatan tetap, lalu data.
      const aksi = el(dokumen, "div", "pijak-aksi");
      aksi.appendChild(tombol(dokumen, TEKS.lokasiku, () => (opsi.jarak.posisi() ? opsi.jarak.pakaiGps() : opsi.jarak.lokasiku())));
      tombolKrb = null;
      if (opsi.krb.tersedia()) {
        tombolKrb = tombol(dokumen, "", () => {
          opsi.krb.alih();
          segarkanKrb();
        });
        segarkanKrb();
        aksi.appendChild(tombolKrb);
      }
      badan.appendChild(el(dokumen, "p", "pijak-redup t-catatan", posisi ? TEKS.pindah : TEKS.petunjuk));
      badan.appendChild(aksi);
      badan.appendChild(el(dokumen, "p", "pijak-catatan t-catatan", TEKS.catatan));
      badan.appendChild(el(dokumen, "p", "pijak-redup t-catatan", TEKS.segera));
      badan.appendChild(wadahLegenda);

      const terdekat = tigaTerdekat(posisi, opsi.ambilDaftar());
      if (posisi) {
        badan.appendChild(el(dokumen, "p", "pijak-redup t-kecil", posisi.asal === "manual" ? TEKS.titikManual : TEKS.titikGps));
        badan.appendChild(el(dokumen, "h3", "sheet-gunung__kelompok t-kapital", TEKS.daftar));
        if (!terdekat.length) badan.appendChild(el(dokumen, "p", "t-isi", TEKS.belumData));
        const daftar = el(dokumen, "ul", "pijak-daftar");
        let adaCincin = false;
        for (const { gunung, jarakKm } of terdekat) {
          const li = el(dokumen, "li", "pijak-gunung");
          li.appendChild(el(dokumen, "h4", "pijak-gunung__nama t-subjudul", gunung.nama));
          li.appendChild(el(dokumen, "p", "pijak-gunung__level t-kecil papan-status__tile--" + gunung.level, Gunung.labelLevel(gunung.level)));
          li.appendChild(el(dokumen, "p", "t-isi-tebal", TEKS.jarakLurus + " " + Jarak.teksJarak(jarakKm)));
          li.appendChild(buatRekomendasi(dokumen, gunung, laporan, terbuka.has(gunung.kode)));
          const l = Sheet.cariLaporan(laporan.daftar, gunung.kode);
          const angka = jarakResmi(l && l.rekomendasi);
          if (angka.length) {
            adaCincin = true;
            li.appendChild(el(dokumen, "p", "pijak-redup t-kecil", TEKS.cincin + angka.map((km) => Jarak.teksJarak(km)).join(", ")));
          }
          daftar.appendChild(li);
        }
        badan.appendChild(daftar);
        if (adaCincin) badan.appendChild(el(dokumen, "p", "pijak-redup t-kecil", TEKS.catatanCincin));
      }

      // Waktu data dan sumber selalu tampil. Data lama atau dari cache diberi label yang sama dengan sheet gunung.
      badan.appendChild(el(dokumen, "p", "pijak-redup t-kecil", konteks.waktuWib ? "Data " + konteks.waktuWib : "Waktu data tidak diketahui"));
      if (laporan.waktuWib) badan.appendChild(el(dokumen, "p", "pijak-redup t-kecil", "Laporan diambil " + laporan.waktuWib));
      const lama = konteks.pita ? Sheet.teksPita(konteks.pita, konteks.waktuWib) : "";
      if (lama) badan.appendChild(el(dokumen, "p", "rekomendasi__lama t-kecil", lama));
      badan.appendChild(el(dokumen, "p", "pijak-redup t-kecil", TEKS.sumber));
      badan.scrollTop = gulir;

      if (terpasang) opsi.gambar(rencanaPeta(posisi, terdekat, laporan.daftar));
    }

    let berhenti = () => {};
    segarkan();

    return {
      akar,
      fokusan: [opsi.tombolTutup],
      idJudul: ID_JUDUL,
      segarkan,
      segarkanKrb,
      // Dipanggil setelah wadah tampil: baru menggambar (ukuran sheet sudah ada) dan berlangganan posisi.
      pasang() {
        terpasang = true;
        berhenti = opsi.jarak.ikuti(segarkan);
        segarkan();
      },
      lepas() {
        terpasang = false;
        berhenti();
        opsi.gambar(null);
      },
    };
  }

  return { JUMLAH_GUNUNG, ID_JUDUL, ID_SHEET, TEKS, tigaTerdekat, jarakResmi, rencanaPeta, buatIsi };
});
