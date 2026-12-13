// LOKA - Pijak (v3.0.0 minimal): satu titik lokasi dan data resmi di sekitarnya, apa adanya.
//
// Tanpa jaringan dan tanpa penyimpanan sendiri: titik datang dari pengendali jarak (jarak.js), data gunung dan laporan
// dari app.js, fasilitas terdekat dari pengendali fasilitas.js. LOKA tidak menilai lokasi.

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
      "Ini data resmi apa adanya, bukan penilaian layak atau tidaknya sebuah lokasi. Untuk keputusan, rujuk MAGMA Indonesia, PVMBG dan instansi setempat.",
    segera: "Rencana berikutnya: fasilitas terdekat, tsunami, retakan.",
    segeraDenganFasilitas: "Rencana berikutnya: tsunami, retakan.",
    ketukGunung: "Ketuk gunung untuk rekomendasi resmi.",
    fasilitas: "Fasilitas terdekat",
    lihatFasilitas: "Lihat fasilitas terdekat",
    memuatFasilitas: "Mencari fasilitas terdekat...",
    batalFasilitas: "Batal",
    cobaLagi: "Coba lagi",
    gagalFasilitas: "Data fasilitas belum bisa dimuat. Coba lagi nanti.",
    kosongFasilitas: "Tidak ada fasilitas tercatat di sekitar titik ini di OpenStreetMap.",
    cakupanFasilitas: "Dicari sampai sekitar 5 km dari titik. Nomor sama dengan penanda di peta.",
    catatanFasilitas: "Data relawan peta OpenStreetMap, belum tentu lengkap atau terbaru. Jarak lurus, bukan jarak tempuh. Bukan data PVMBG.",
    atribusiFasilitas: "OpenStreetMap contributors (ODbL)",
    petunjuk: "Ketuk peta untuk menaruh titik, atau pakai lokasimu.",
    pindahGps: "Titik dari lokasi GPS. Ketuk peta untuk memindahkan titik.",
    pindah: "Ketuk peta untuk memindahkan titik. Titik yang kamu pilih tersimpan di perangkat ini.",
    lokasiku: "Pakai lokasiku",
    krbNyalakan: "Tampilkan layer KRB",
    krbMatikan: "Matikan layer KRB",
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
  // berpusat di gunungnya. Peta disesuaikan ke titik dan gunung terdekat, atau ke titik dan fasilitas kalau sudah dicari.
  function rencanaPeta(posisi, terdekat, daftarLaporan, kelompok = []) {
    const rencana = PetaKabar.rencanaTerdekat(posisi, terdekat.map((t) => t.gunung));
    if (!rencana) return null;
    rencana.idSheet = ID_SHEET;
    rencana.cincin = [];
    rencana.batas = [rencana.titik, rencana.ruas[0].ke];
    rencana.fasilitas = kelompok.flatMap((k) => k.butir).map((f) => ({ nomor: f.nomor, ke: [f.lat, f.lon] }));
    if (rencana.fasilitas.length) {
      rencana.batas = [rencana.titik, ...rencana.fasilitas.map((f) => f.ke)];
      rencana.zoomMaks = 15;
    }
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

  // Satu gunung = satu baris ringkas (nama, level, jarak) yang bisa dibuka untuk rekomendasi resmi. Ringkas supaya tiga
  // gunung terlihat tanpa digulir di HP kecil.
  function buatGunung(dokumen, gunung, jarakKm, laporan, terbuka) {
    const rinci = el(dokumen, "details", "pijak-rekomendasi");
    rinci.setAttribute("data-kode", gunung.kode);
    if (terbuka) rinci.setAttribute("open", "");
    const baris = el(dokumen, "summary", "pijak-baris dapat-ditekan");
    baris.appendChild(el(dokumen, "span", "pijak-gunung__nama t-isi-tebal", gunung.nama));
    baris.appendChild(el(dokumen, "span", "pijak-gunung__level t-catatan papan-status__tile--" + gunung.level, Gunung.labelLevel(gunung.level)));
    baris.appendChild(el(dokumen, "span", "pijak-gunung__jarak t-kecil", TEKS.jarakLurus + " " + Jarak.teksJarak(jarakKm)));
    rinci.appendChild(baris);
    const l = Sheet.cariLaporan(laporan.daftar, gunung.kode);
    if (!l || typeof l.rekomendasi !== "string") {
      rinci.appendChild(el(dokumen, "p", "pijak-redup t-kecil", TEKS.belumRekomendasi));
      return rinci;
    }
    const nomor = l.noticenumber === null || l.noticenumber === undefined ? "tidak diketahui" : String(l.noticenumber);
    const tanggal = Sheet.teksTanggalLaporan(l.tanggal) || "tidak diketahui";
    rinci.appendChild(el(dokumen, "p", "t-kecil", TEKS.rekomendasi));
    rinci.appendChild(el(dokumen, "p", "pijak-redup t-kecil", "Nomor laporan " + nomor + ", tanggal " + tanggal + "."));
    rinci.appendChild(el(dokumen, "blockquote", "rekomendasi__teks pijak-kutipan t-kecil", l.rekomendasi));
    return rinci;
  }

  // Bagian fasilitas. Nama dari OpenStreetMap hanya masuk lewat textContent (el).
  function buatFasilitas(dokumen, titik, pengendali) {
    const bagian = el(dokumen, "section", "pijak-fasilitas");
    bagian.appendChild(el(dokumen, "h3", "sheet-gunung__kelompok t-kapital", TEKS.fasilitas));
    const status = titik ? pengendali.status() : "awal";
    let t = null;
    if (status === "gagal") {
      const pesan = el(dokumen, "p", "t-kecil", TEKS.gagalFasilitas);
      pesan.setAttribute("role", "status");
      bagian.appendChild(pesan);
    }
    if (status === "memuat") {
      const pesan = el(dokumen, "p", "t-kecil", TEKS.memuatFasilitas);
      pesan.setAttribute("role", "status");
      bagian.appendChild(pesan);
      t = tombol(dokumen, TEKS.batalFasilitas, () => pengendali.batal());
      t.setAttribute("data-aksi", "fasilitas");
      bagian.appendChild(t);
    } else if (status !== "selesai") {
      t = tombol(dokumen, status === "gagal" ? TEKS.cobaLagi : TEKS.lihatFasilitas, () => pengendali.cari(titik));
      t.setAttribute("data-aksi", "fasilitas");
      if (!titik) {
        t.setAttribute("disabled", "");
        t.disabled = true;
      }
      bagian.appendChild(t);
    } else {
      const kelompok = pengendali.hasil();
      if (!kelompok.length) bagian.appendChild(el(dokumen, "p", "t-kecil", TEKS.kosongFasilitas));
      for (const k of kelompok) {
        bagian.appendChild(el(dokumen, "h4", "t-isi-tebal", k.nama));
        const ul = el(dokumen, "ul", "pijak-tempat");
        for (const f of k.butir) {
          const li = el(dokumen, "li", "pijak-tempat__butir");
          li.appendChild(el(dokumen, "span", "pijak-tempat__nomor t-catatan", String(f.nomor)));
          li.appendChild(el(dokumen, "span", "pijak-tempat__nama t-isi", f.nama));
          li.appendChild(el(dokumen, "span", "pijak-tempat__rinci pijak-redup t-kecil", f.jenis + ". " + TEKS.jarakLurus + " " + Jarak.teksJarak(f.jarakKm)));
          ul.appendChild(li);
        }
        bagian.appendChild(ul);
      }
      bagian.appendChild(el(dokumen, "p", "pijak-redup t-catatan", TEKS.cakupanFasilitas));
    }
    bagian.appendChild(el(dokumen, "p", "pijak-redup t-catatan", TEKS.catatanFasilitas));
    bagian.appendChild(el(dokumen, "p", "pijak-redup t-catatan", TEKS.atribusiFasilitas));
    return { bagian, tombol: t };
  }

  // opsi: { tombolTutup, jarak (pengendali jarak), ambilDaftar(), ambilKonteks(), krb: { tersedia(), aktif(), alih() },
  //         gambar(rencana | null), fasilitas (pengendali fasilitas.js, opsional) }.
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
    let titikGulir = "";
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
      // Titik baru: gulir mulai dari atas supaya hasil tidak terpotong. Titik sama: posisi gulir dipertahankan.
      const titikSekarang = posisi ? posisi.lat + "," + posisi.lon : "";
      const gulir = titikSekarang === titikGulir ? badan.scrollTop : 0;
      titikGulir = titikSekarang;
      const terbuka = new Set(Array.from(badan.querySelectorAll ? badan.querySelectorAll("details[open]") : [], (d) => d.getAttribute("data-kode")));
      const fokusAksi = dokumen.activeElement && dokumen.activeElement.getAttribute ? dokumen.activeElement.getAttribute("data-aksi") : null;
      while (badan.firstChild) badan.removeChild(badan.firstChild);

      // Urutan: hasil gunung, tombol, fasilitas, lalu satu blok catatan (catatan tetap, waktu data, sumber, rencana).
      const aksi = el(dokumen, "div", "pijak-aksi");
      // Tanpa titik memakai minta(): dialog izin yang sama, menghormati ditunda dan ditolak, tanpa menggeser peta sendiri.
      const tLokasi = tombol(dokumen, TEKS.lokasiku, () => (opsi.jarak.posisi() ? opsi.jarak.pakaiGps() : opsi.jarak.minta()));
      tLokasi.setAttribute("data-aksi", "lokasi");
      const keadaanLokasi = opsi.jarak.keadaan ? opsi.jarak.keadaan() : "awal";
      if (keadaanLokasi === "memuat") {
        tLokasi.setAttribute("disabled", "");
        tLokasi.disabled = true;
      }
      aksi.appendChild(tLokasi);
      tombolKrb = null;
      if (opsi.krb.tersedia()) {
        tombolKrb = tombol(dokumen, "", () => {
          opsi.krb.alih();
          segarkanKrb();
        });
        segarkanKrb();
        aksi.appendChild(tombolKrb);
      }
      const titik = posisi ? { lat: posisi.lat, lon: posisi.lon } : null;
      if (opsi.fasilitas) opsi.fasilitas.sesuaikan(titik);
      const pesanLokasi = { memuat: Jarak.TEKS.memuat, ditunda: Jarak.TEKS.ditunda, ditolak: Jarak.TEKS.ditolak, "tidak-tersedia": Jarak.TEKS.tidakTersedia, "tidak-didukung": Jarak.TEKS.tidakDidukung }[keadaanLokasi];
      const tambahAksi = () => {
        badan.appendChild(aksi);
        badan.appendChild(el(dokumen, "p", "pijak-redup t-catatan", !posisi ? TEKS.petunjuk : posisi.asal === "manual" ? TEKS.pindah : TEKS.pindahGps));
        if (pesanLokasi && !posisi) {
          const p = el(dokumen, "p", "t-kecil", pesanLokasi);
          p.setAttribute("role", "status");
          badan.appendChild(p);
        }
        badan.appendChild(wadahLegenda);
      };
      // Satu baris waktu. Data lama atau simpanan memakai kalimat peringatan yang sama dengan sheet gunung.
      const lama = konteks.pita ? Sheet.teksPita(konteks.pita, konteks.waktuWib) : "";
      const waktuData = lama || (konteks.waktuWib ? "Data " + konteks.waktuWib + "." : "Waktu data tidak diketahui.");
      const barisWaktu = waktuData + (laporan.waktuWib ? " Laporan diambil " + laporan.waktuWib + "." : "");

      const terdekat = tigaTerdekat(posisi, opsi.ambilDaftar());
      if (posisi) {
        badan.appendChild(el(dokumen, "h3", "sheet-gunung__kelompok t-kapital", TEKS.daftar));
        if (!terdekat.length) badan.appendChild(el(dokumen, "p", "t-isi", TEKS.belumData));
        const daftar = el(dokumen, "ul", "pijak-daftar");
        let adaCincin = false;
        for (const { gunung, jarakKm } of terdekat) {
          const li = el(dokumen, "li", "pijak-gunung");
          const rinci = buatGunung(dokumen, gunung, jarakKm, laporan, terbuka.has(gunung.kode));
          const l = Sheet.cariLaporan(laporan.daftar, gunung.kode);
          const angka = jarakResmi(l && l.rekomendasi);
          if (angka.length) {
            adaCincin = true;
            rinci.appendChild(el(dokumen, "p", "pijak-redup t-kecil", TEKS.cincin + angka.map((km) => Jarak.teksJarak(km)).join(", ")));
          }
          li.appendChild(rinci);
          daftar.appendChild(li);
        }
        badan.appendChild(daftar);
        if (terdekat.length) badan.appendChild(el(dokumen, "p", "pijak-redup t-catatan", TEKS.ketukGunung));
        if (adaCincin) badan.appendChild(el(dokumen, "p", "pijak-redup t-catatan", TEKS.catatanCincin));
      }
      tambahAksi();
      let fasilitas = null;
      if (opsi.fasilitas) {
        fasilitas = buatFasilitas(dokumen, titik, opsi.fasilitas);
        badan.appendChild(fasilitas.bagian);
      }
      const blok = el(dokumen, "div", "pijak-catatan-blok");
      blok.appendChild(el(dokumen, "p", "pijak-catatan t-catatan", TEKS.catatan));
      blok.appendChild(el(dokumen, "p", (lama ? "rekomendasi__lama" : "pijak-redup") + " t-catatan", barisWaktu));
      blok.appendChild(el(dokumen, "p", "pijak-redup t-catatan", TEKS.sumber));
      blok.appendChild(el(dokumen, "p", "pijak-redup t-catatan", opsi.fasilitas ? TEKS.segeraDenganFasilitas : TEKS.segera));
      badan.appendChild(blok);
      badan.scrollTop = gulir;
      // Tombol yang difokus ikut dibangun ulang: fokus dikembalikan, atau ke badan panel kalau tombolnya hilang.
      if (fokusAksi) {
        const t = fokusAksi === "lokasi" ? tLokasi : fokusAksi === "fasilitas" ? fasilitas && fasilitas.tombol : null;
        const tujuan = t && !t.disabled ? t : badan;
        if (tujuan.focus) tujuan.focus({ preventScroll: true });
      }

      if (terpasang) opsi.gambar(rencanaPeta(posisi, terdekat, laporan.daftar, titik && opsi.fasilitas ? opsi.fasilitas.hasil() : []));
    }

    let berhenti = () => {};
    let berhentiFasilitas = () => {};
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
        if (opsi.fasilitas) berhentiFasilitas = opsi.fasilitas.ikuti(segarkan);
        segarkan();
      },
      lepas() {
        terpasang = false;
        berhenti();
        berhentiFasilitas();
        opsi.gambar(null);
      },
    };
  }

  return { JUMLAH_GUNUNG, ID_JUDUL, ID_SHEET, TEKS, tigaTerdekat, jarakResmi, rencanaPeta, buatIsi };
});
