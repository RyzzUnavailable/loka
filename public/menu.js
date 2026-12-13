// LOKA - menu utilitas (popover dari tombol hamburger di plakat atas), sheet "Sumber data
// dan lisensi", bar fitur, dan sheet Segera. DESIGN v1.1 bagian 8.1, 8.2, 7.7, 8.6, 8.9.
//
// Semua teks ditulis lewat createElement dan textContent (tanpa innerHTML, dijaga tes).
// Parameter "dokumen" diberikan dari luar supaya pembangun bisa dites di Node.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./tampilan"), require("./fitur"));
  else akar.Menu = pabrik(akar.Tampilan, akar.Fitur);
})(typeof self !== "undefined" ? self : this, function (Tampilan, Fitur) {
  const el = Tampilan.el;
  const NS_SVG = "http://www.w3.org/2000/svg";

  // Tiga fitur LOKA, urutan sama dengan bar fitur di index.html (dikunci tes). Nama dipakai label
  // segmen dan judul sheet Segera, deskripsi jadi tagline di sheet Segera.
  const DAFTAR_FITUR = [
    { id: "mdpl", nama: "MDPL", subjudul: "Mendaki Dengan Perasaan Lega", deskripsi: "Lega karena tahu, bukan karena dijamin aman.", aktif: true },
    { id: "kata-siapa", nama: "Kata Siapa", subjudul: null, deskripsi: "Dari kata ke data.", aktif: true },
    { id: "pijak", nama: "Pijak", subjudul: null, deskripsi: "Bijak sebelum berpijak.", aktif: true },
  ];

  // Keadaan setelah sheet Segera tertutup (fungsi murni, tanpa DOM): yang tampil peta MDPL, jadi
  // segmen MDPL disorot dan alamat kembali ke /mdpl. ganti = alamat perlu diganti (replaceState).
  function rencanaTutupSegera(jalurSekarang) {
    return { id: "mdpl", jalur: "/mdpl", ganti: jalurSekarang !== "/mdpl" };
  }

  // Segmen mana yang disorot (aria-current=page) untuk satu fitur aktif. Tepat satu yang true.
  function statusSegmen(idAktif, daftarId) {
    return daftarId.map((id) => ({ id, aktif: id === idAktif }));
  }

  // Ikon 24 (stroke 2, ujung bulat). Satu ikon = daftar path SVG.
  const IKON = {
    telepon: ["M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"],
    daftar: ["M9 6h11M9 12h11M9 18h11", "M4 6h.01M4 12h.01M4 18h.01"],
    kunci: ["M6 11h12v9H6z", "M9 11V8a3 3 0 0 1 6 0v3"],
    info: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z", "M12 11v5", "M12 8h.01"],
    bantuan: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z", "M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5", "M12 17h.01"],
    pengaturan: ["M4 7h9", "M17 7h3", "M13 5v4", "M4 17h3", "M11 17h9", "M7 15v4"],
    dokumen: ["M7 3h7l4 4v14H7z", "M14 3v4h4", "M10 12h5", "M10 16h5"],
    hapus: ["M4 7h16", "M10 11v6", "M14 11v6", "M6 7l1 13h10l1-13", "M9 7V4h6v3"],
    // X simetris di sekitar (12, 12): satu bentuk untuk semua tombol tutup (sama dengan ikon tutup di sheet.js).
    tutup: ["M6 6l12 12M18 6L6 18"],
  };

  // Isi menu, urutan di sini = urutan di layar, dalam tiga kelompok yang dipisah garis. Kelompok ketiga (kaki menu:
  // GitHub, logo kampus, keterangan pembuat) dibuat buatKakiMenu. "Hapus data saya" ada di dalam Pengaturan. Bentuk:
  //   { id, label, ikon }              item biasa
  //   { id, label, ikon, nilai }       dengan nilai sekarang di kanan (misalnya "Otomatis")
  //   { pemisah: true }                garis pemisah
  const ITEM_UTILITAS = [
    { id: "kontak", label: "Kontak Darurat", ikon: "telepon" },
    { id: "pengaturan", label: "Pengaturan", ikon: "pengaturan" },
    { pemisah: true },
    { id: "tentang", label: "Tentang LOKA", ikon: "info" },
    { id: "syarat", label: "Syarat dan Ketentuan", ikon: "daftar" },
    { id: "privasi", label: "Privasi dan Penyimpanan", ikon: "kunci" },
    { id: "cara-pakai", label: "Cara Pakai", ikon: "bantuan" },
    { id: "lisensi", label: "Sumber data dan lisensi", ikon: "dokumen" },
    { pemisah: true },
  ];

  const KAKI_MENU = {
    github: "GitHub loka",
    alamatGithub: "https://github.com/RyzzUnavailable/loka",
    altLogo: "Politeknik Sinar Mas Berau Coal",
    // Dicoba berurutan. Tidak ada satu pun: gambar dilepas tanpa pengganti.
    berkasLogo: ["/assets/logo-kampus.png", "/assets/logo-kampus.svg"],
    keterangan: "Dibuat oleh Tim Velography, Politeknik Sinar Mas Berau Coal. Bukan layanan resmi PVMBG, Badan Geologi, atau Kementerian ESDM.",
  };

  // Nomor layanan umum per kelompok, semuanya tautan tel:. Layanan dengan dua nomor memakai dua tombol.
  const KONTAK_DARURAT = {
    judul: "Kontak Darurat",
    pengantar: "Nomor layanan umum. Bukan kanal peringatan resmi PVMBG.",
    kelompok: [
      { label: "Darurat umum", layanan: [
        { nomor: ["112"], nama: "Panggilan darurat nasional", ket: "Semua jenis keadaan darurat" },
      ] },
      { label: "Bencana dan pencarian", layanan: [
        { nomor: ["117"], nama: "BNPB", ket: "Penanggulangan bencana" },
        { nomor: ["115"], nama: "Basarnas", ket: "Pencarian dan pertolongan" },
      ] },
      { label: "Kesehatan, polisi, pemadam", layanan: [
        { nomor: ["118", "119"], nama: "Ambulans", ket: "Layanan gawat darurat medis" },
        { nomor: ["110"], nama: "Kepolisian", ket: "Laporan dan bantuan polisi" },
        { nomor: ["113"], nama: "Pemadam kebakaran", ket: "Kebakaran dan penyelamatan" },
      ] },
    ],
  };

  const susunSyarat = (fasilitas) => ({
    judul: "Syarat dan Ketentuan",
    bagian: [
      { judul: "Apa itu LOKA", isi: ["LOKA adalah aplikasi informasi. LOKA bukan kanal peringatan resmi PVMBG."] },
      { judul: "Data status gunung", isi: ["Status gunung diambil dari MAGMA Indonesia, PVMBG dan ditampilkan apa adanya. Data bisa tertunda. Selalu cek MAGMA Indonesia untuk kabar terbaru."] },
      { judul: "Batas LOKA", isi: ["LOKA tidak menilai sebuah kabar benar atau salah, dan tidak memprediksi.", "Tidak ada jaminan LOKA selalu tersedia atau selalu lengkap."] },
      { judul: "Tanggung jawab", isi: ["Pembuat (Tim Velography) tidak bertanggung jawab atas keputusan yang diambil hanya dari aplikasi ini."] },
      { judul: "Keadaan darurat", isi: ["Hubungi nomor di menu Kontak Darurat."] },
      { judul: "Sumber dan lisensi", isi: ["Peta dasar memakai data OpenStreetMap (ODbL). Daftar lengkapnya ada di menu Sumber data dan lisensi."] },
      ...(fasilitas ? [{ judul: "Fasilitas terdekat", isi: ["Daftar fasilitas di Pijak berasal dari data relawan OpenStreetMap (OpenStreetMap contributors, ODbL), bukan data PVMBG, dan belum tentu lengkap atau terbaru.", "Pencarian memakai server Overpass milik pihak lain yang sewaktu-waktu bisa tidak tersedia."] }] : []),
      { judul: "Berlaku", isi: ["Mulai 13 Desember 2026."] },
      { judul: "Kontak", isi: ["Sampaikan pertanyaan lewat halaman GitHub proyek."] },
    ],
  });
  const SYARAT = susunSyarat(Fitur.FASILITAS_AKTIF);

  // Ditulis dari audit kode (docs/desain/DESIGN-v1.1.md, R14). Ubah bersama kalau penyimpanan atau permintaan jaringan berubah.
  const susunPrivasi = (fasilitas) => ({
    judul: "Privasi dan Penyimpanan",
    bagian: [
      { judul: "Ringkasnya", isi: ["Tanpa akun dan tanpa login. Kode LOKA tidak membuat cookie dan tidak memuat skrip analitik atau iklan."] },
      { judul: "Disimpan di perangkatmu", isi: [
        "Titik lokasi manual, kalau kamu memilihnya di peta. Tersimpan sampai diganti lokasi GPS atau dihapus.",
        "Pilihan Kinerja peta, kalau bukan Otomatis. Tersimpan sampai diubah atau dihapus.",
      ] },
      { judul: "Cadangan untuk sinyal lemah", isi: [
        "Berkas aplikasi (diganti saat versi baru), data gunung terakhir (diganti data baru), dan paling banyak 300 potongan peta yang pernah tampil.",
        "Hapus data saya tidak menghapus cadangan ini. Untuk menghapusnya, hapus data situs lewat pengaturan browser.",
      ] },
      { judul: "Kata Siapa", isi: ["Teks yang kamu ketik tidak dikirim dan tidak disimpan."] },
      { judul: "Lokasi", isi: [
        "Diminta hanya kalau kamu memakai fitur jarak. Kalau izin browser sudah pernah kamu berikan, lokasi dibaca lagi saat LOKA mulai.",
        "Jarak dihitung di perangkatmu. Titik GPS tidak dikirim ke server LOKA dan tidak disimpan.",
      ] },
      ...(fasilitas ? [{ judul: "Fasilitas terdekat (Pijak)", isi: [
        "Hanya kalau kamu menekan Lihat fasilitas terdekat lalu memilih Lanjutkan. Titik dibulatkan ke 3 desimal (sekitar 100 m) dan dikirim langsung dari perangkatmu ke server Overpass di luar LOKA: overpass.private.coffee. Server itu juga bisa melihat alamat IP kamu.",
        "Titik persisnya tidak dikirim. Persetujuan hanya berlaku selama halaman terbuka, dan hasilnya tidak disimpan. Data dari OpenStreetMap contributors (ODbL).",
      ] }] : []),
      { judul: "Yang keluar dari perangkatmu", isi: [
        "Gambar peta diminta langsung dari OpenStreetMap. Kalau layer KRB dinyalakan, gambarnya diminta dari MAGMA Indonesia. Kedua layanan itu bisa melihat alamat IP kamu dan daerah peta yang tampil, termasuk daerah di sekitar lokasimu kalau peta digeser ke sana.",
        "Server LOKA menerima permintaan halaman dan data. Kode server memakai alamat IP sebentar di memori untuk membatasi jumlah permintaan, dan tidak menulis catatan kunjungan.",
      ] },
    ],
  });
  const PRIVASI = susunPrivasi(Fitur.FASILITAS_AKTIF);

  // Isi jendela "Cara pakai". Hanya fitur yang ada di aplikasi: penanda dan klaster, legenda level, pencarian, detail dengan
  // jarak dan rekomendasi resmi, titik manual, layer KRB. Tidak menafsirkan status dan tidak memberi saran keselamatan.
  const susunCaraPakai = (fasilitas) => ({
    judul: "Cara Pakai",
    langkah: [
      { judul: "Baca peta", isi: "Satu penanda adalah satu gunung api. Penanda dengan angka berisi beberapa gunung yang berdekatan. Ketuk atau perbesar peta untuk melihatnya satu per satu." },
      { judul: "Baca level", isi: "Warna dan angka romawi di penanda sama dengan level dari MAGMA Indonesia. Ketuk kotak Level di kiri atas untuk melihat nama level dan jumlah gunung tiap level." },
      { judul: "Cari gunung", isi: "Ketik nama gunung di kotak cari, lalu pilih dari daftar. Di HP, ketuk ikon kaca pembesar di samping LOKA." },
      { judul: "Buka detail dan jarak", isi: "Ketuk gunung untuk melihat detail dan rekomendasi resmi. Ketuk Lihat jarak untuk jarak dari lokasimu. Kalau izin lokasi ditolak, pilih titik di peta. Titik itu hanya tersimpan di perangkatmu." },
      { judul: "Nyalakan layer KRB", isi: "Tombol berikon peta lipat di sisi kanan menyalakan peta Kawasan Rawan Bencana gunung api. Arti warnanya mengikuti legenda resmi." },
      { judul: "Pakai Pijak", isi: "Buka Pijak, lalu ketuk peta atau pakai lokasimu untuk melihat 3 gunung api terdekat. Ketuk gunung untuk rekomendasi resmi." + (fasilitas ? " Lihat fasilitas terdekat mengirim titik yang dibulatkan ke server di luar LOKA, hanya setelah kamu setuju." : "") },
    ],
    penutup: ["Bukan kanal peringatan resmi PVMBG.", "Untuk keputusan keselamatan, rujuk MAGMA Indonesia, PVMBG."],
  });
  const CARA_PAKAI = susunCaraPakai(Fitur.FASILITAS_AKTIF);

  // Pilihan "Kinerja peta" (tier.js, kunci "loka-tampilan"). Satu kalimat penjelasan per pilihan.
  const PENGATURAN = {
    judul: "Pengaturan",
    kelompok: "Kinerja peta",
    opsi: [
      { nilai: "otomatis", nama: "Otomatis", rinci: "LOKA memilih sesuai perangkat dan jaringanmu." },
      { nilai: "hemat", nama: "Hemat", rinci: "Tanpa animasi dan efek peta, paling ringan." },
      { nilai: "normal", nama: "Normal", rinci: "Seimbang antara tampilan dan kinerja." },
      { nilai: "penuh", nama: "Penuh", rinci: "Semua animasi dan bayangan." },
    ],
    catatan: "Halaman dimuat ulang saat pilihan diganti. Pilihan tersimpan di perangkat ini dan terhapus lewat Hapus data saya.",
    selesai: "Selesai",
  };

  // Isi jendela "Tentang LOKA". Versi dari package.json lewat /api/versi (app.js), tidak ditulis di sini.
  const TENTANG = {
    judul: "Tentang LOKA",
    deskripsi: "Info bahaya geologi untuk masyarakat, memakai data MAGMA Indonesia.",
    tim: "Dibuat oleh tim Velography untuk MAGMA API Hackathon 2026.",
    sumber: "Sumber data: MAGMA Indonesia, PVMBG.",
    penafian: "Bukan kanal peringatan resmi PVMBG.",
    lisensi: "Sumber data dan lisensi",
    syarat: "Syarat dan Ketentuan",
    privasi: "Privasi",
  };

  // Isi sheet "Sumber data dan lisensi". Nama, versi, dan lisensi diambil dari docs/KOMPONEN.md.
  const susunLisensi = (fasilitas) => [
    { nama: "MAGMA Indonesia, PVMBG", rinci: "Sumber data status gunung api." },
    { nama: "OpenStreetMap contributors", rinci: fasilitas ? "Tile peta dasar dan fasilitas di Pijak (lewat Overpass API). Lisensi data ODbL 1.0." : "Tile peta dasar. Lisensi data ODbL 1.0." },
    { nama: "Leaflet 1.9.4", rinci: "Pustaka peta. Lisensi BSD-2-Clause." },
    { nama: "Plus Jakarta Sans", rinci: "Font semua teks. SIL Open Font License 1.1." },
    { nama: "League Spartan", rinci: "Font tulisan LOKA. SIL Open Font License 1.1." },
    { nama: "Node.js", rinci: "Lingkungan server. Lisensi MIT." },
    { nama: "express 5.3.0", rinci: "Server web. Lisensi MIT." },
    { nama: "dotenv 18.0.10", rinci: "Pengaturan server. Lisensi BSD-2-Clause." },
    { nama: "64 paket turunan", rinci: "Dibawa express dan dotenv. Lisensi MIT, ISC, dan BSD-3-Clause. Daftar lengkap di docs/KOMPONEN.md." },
  ];
  const DAFTAR_LISENSI = susunLisensi(Fitur.FASILITAS_AKTIF);

  // Teks dialog hapus. Sesuai isi saatHapusData (app.js): lokasi yang sedang dipakai di aplikasi, titik manual,
  // dan semua kunci "loka-" di penyimpanan browser (sekarang: titik manual dan pilihan Kinerja peta). Cache data
  // publik dan data MAGMA tidak disentuh. Server tidak menyimpan data pengguna.
  const TEKS_HAPUS = {
    judul: "Hapus data di perangkat ini?",
    isi: "Titik lokasi manual, lokasi yang sedang dipakai, dan pilihan Kinerja peta akan dihapus dari perangkat ini. Data gunung dari MAGMA tidak berubah.",
    batal: "Batal",
    hapus: "Hapus",
  };

  function buatIkon(dokumen, nama, kelas = "menu-utilitas-ikon") {
    const svg = dokumen.createElementNS(NS_SVG, "svg");
    // Di SVG, className bukan string biasa, jadi kelas dipasang lewat setAttribute.
    svg.setAttribute("class", kelas);
    svg.setAttribute("width", "24");
    svg.setAttribute("height", "24");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    for (const d of IKON[nama] || []) {
      const p = dokumen.createElementNS(NS_SVG, "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    }
    return svg;
  }

  // Daftar item menu. Mengembalikan { akar: <ul>, tombol: [<button> tiap item] }.
  // pilih(id) dipanggil saat item diketuk.
  function buatDaftarUtilitas(dokumen, daftar, pilih) {
    const ul = el(dokumen, "ul", "menu-utilitas-daftar");
    const tombol = [];
    for (const item of daftar) {
      if (item.pemisah) {
        const li = el(dokumen, "li", "menu-utilitas-pemisah");
        li.setAttribute("role", "separator");
        ul.appendChild(li);
        continue;
      }
      const li = el(dokumen, "li", "");
      const b = el(dokumen, "button", "menu-utilitas-item dapat-ditekan" + (item.bahaya ? " menu-utilitas-item--bahaya" : ""));
      b.setAttribute("type", "button");
      b.setAttribute("data-item", item.id);
      b.appendChild(buatIkon(dokumen, item.ikon));
      b.appendChild(el(dokumen, "span", "menu-utilitas-label t-isi", item.label));
      if (item.nilai) b.appendChild(el(dokumen, "span", "menu-utilitas-nilai t-catatan", item.nilai));
      b.addEventListener("click", () => pilih(item.id));
      li.appendChild(b);
      ul.appendChild(li);
      tombol.push(b);
    }
    return { akar: ul, tombol };
  }

  // Kelompok ketiga menu: tautan GitHub, slot logo kampus, dan keterangan pembuat.
  function buatKakiMenu(dokumen) {
    const akar = el(dokumen, "div", "menu-kaki");
    const baris = el(dokumen, "div", "menu-kaki__baris");
    const tautan = el(dokumen, "a", "menu-kaki__tautan dapat-ditekan");
    tautan.setAttribute("href", KAKI_MENU.alamatGithub);
    tautan.setAttribute("rel", "noopener");
    tautan.setAttribute("aria-label", KAKI_MENU.github);
    tautan.setAttribute("data-tip", KAKI_MENU.github);
    // Ikon GitHub (Octicons "mark-github", berkas /ikon/mark-github.svg) digambar lewat CSS mask. Kelas sendiri:
    // ikon item menu disembunyikan di layar pendek, ikon ini tidak boleh ikut hilang.
    const ikon = el(dokumen, "span", "menu-kaki__ikon");
    ikon.setAttribute("aria-hidden", "true");
    tautan.appendChild(ikon);
    tautan.appendChild(el(dokumen, "span", "menu-kaki__label t-isi", "GitHub"));
    baris.appendChild(tautan);
    // Logo asli berwarna putih. Wadahnya mewarnai ulang lewat CSS mask; <img> tembus pandang di dalamnya memberi
    // ukuran (rasio asli) dan teks alt. Berkasnya tidak diubah.
    const wadah = el(dokumen, "span", "menu-kaki__logo-wadah");
    wadah.hidden = true;
    const logo = dokumen.createElement("img");
    logo.className = "menu-kaki__logo";
    logo.alt = KAKI_MENU.altLogo;
    let ke = 0;
    logo.addEventListener("load", () => {
      if (wadah.style) wadah.style.setProperty("--logo-kampus", 'url("' + KAKI_MENU.berkasLogo[ke] + '")');
      wadah.hidden = false;
    });
    logo.addEventListener("error", () => {
      if (++ke < KAKI_MENU.berkasLogo.length) logo.src = KAKI_MENU.berkasLogo[ke];
      else if (wadah.parentNode) wadah.parentNode.removeChild(wadah);
    });
    logo.src = KAKI_MENU.berkasLogo[0];
    wadah.appendChild(logo);
    baris.appendChild(wadah);
    akar.appendChild(baris);
    akar.appendChild(el(dokumen, "p", "menu-kaki__teks t-catatan-tetap", KAKI_MENU.keterangan));
    return { akar, fokusan: [tautan] };
  }

  function buatTombol(dokumen, kelas, teks, aksi) {
    const b = el(dokumen, "button", kelas + " dapat-ditekan t-isi-tebal", teks);
    b.setAttribute("type", "button");
    b.addEventListener("click", () => aksi(b));
    return b;
  }

  // "Hapus data saya" di dalam sheet (Pengaturan dan Privasi). hapus(tombol) membuka dialog konfirmasi.
  const tombolHapusData = (dokumen, hapus) => {
    const b = buatTombol(dokumen, "tombol-sekunder tombol-hapus-data", "", hapus);
    b.appendChild(buatIkon(dokumen, "hapus", "tombol-hapus-data__ikon"));
    b.appendChild(el(dokumen, "span", "", "Hapus data saya"));
    return b;
  };

  function buatIsiKontak(dokumen, tutup) {
    const k = buatKerangka(dokumen, "kontak-judul", KONTAK_DARURAT.judul, tutup);
    k.badan.appendChild(el(dokumen, "p", "jendela-catatan t-isi", KONTAK_DARURAT.pengantar));
    const tautan = [];
    const tautanTel = (nomor, kelas) => {
      const a = el(dokumen, "a", kelas + " dapat-ditekan");
      a.setAttribute("href", "tel:" + nomor);
      tautan.push(a);
      return a;
    };
    const teksLayanan = (s) => {
      const t = el(dokumen, "span", "kontak-teks");
      t.appendChild(el(dokumen, "span", "kontak-teks__nama t-isi-tebal", s.nama));
      t.appendChild(el(dokumen, "span", "kontak-teks__ket t-kecil", s.ket));
      return t;
    };
    for (const kel of KONTAK_DARURAT.kelompok) {
      const bagian = el(dokumen, "section", "kontak-kelompok");
      bagian.appendChild(el(dokumen, "h3", "kontak-kelompok__label t-catatan-tebal", kel.label));
      const ul = el(dokumen, "ul", "kontak-daftar");
      for (const s of kel.layanan) {
        const li = el(dokumen, "li", "kontak-baris");
        if (s.nomor.length === 1) {
          const a = tautanTel(s.nomor[0], "kontak-tautan");
          a.appendChild(el(dokumen, "span", "kontak-tautan__nomor t-subjudul", s.nomor[0]));
          a.appendChild(teksLayanan(s));
          const ikon = el(dokumen, "span", "kontak-tautan__ikon");
          ikon.appendChild(buatIkon(dokumen, "telepon", "kontak-ikon"));
          a.appendChild(ikon);
          li.appendChild(a);
        } else {
          const baris = el(dokumen, "div", "kontak-ganda");
          baris.appendChild(teksLayanan(s));
          for (const n of s.nomor) {
            const a = tautanTel(n, "kontak-nomor");
            a.setAttribute("aria-label", s.nama + " " + n);
            a.appendChild(el(dokumen, "span", "t-subjudul", n));
            baris.appendChild(a);
          }
          li.appendChild(baris);
        }
        ul.appendChild(li);
      }
      bagian.appendChild(ul);
      k.badan.appendChild(bagian);
    }
    return { akar: k.akar, fokusan: [k.tombolTutup, k.badan, ...tautan], idJudul: k.idJudul };
  }

  // Sheet teks berbagian (Syarat, Privasi). hapus (opsional): tombol "Hapus data saya" di akhir.
  function buatIsiTeks(dokumen, idJudul, teks, tutup, { hapus } = {}) {
    const k = buatKerangka(dokumen, idJudul, teks.judul, tutup);
    for (const b of teks.bagian) {
      const bagian = el(dokumen, "section", "jendela-langkah");
      bagian.appendChild(el(dokumen, "h3", "jendela-langkah__judul t-isi-tebal", b.judul));
      for (const p of b.isi) bagian.appendChild(el(dokumen, "p", "jendela-langkah__isi t-isi", p));
      k.badan.appendChild(bagian);
    }
    const fokusan = [k.tombolTutup, k.badan];
    if (hapus) {
      const t = tombolHapusData(dokumen, hapus);
      k.badan.appendChild(t);
      fokusan.push(t);
    }
    return { akar: k.akar, fokusan, idJudul: k.idJudul };
  }

  // Tombol X 48 di pojok kanan atas sheet. Dipakai sheet lisensi dan sheet Segera.
  function buatTombolTutup(dokumen, tutup) {
    const b = el(dokumen, "button", "sheet-tutup dapat-ditekan");
    b.appendChild(buatIkon(dokumen, "tutup", "sheet-tutup-ikon"));
    b.setAttribute("type", "button");
    b.setAttribute("aria-label", "Tutup");
    b.setAttribute("data-tip", "Tutup");
    b.setAttribute("data-tip-sisi", "bawah");
    b.addEventListener("click", tutup);
    return b;
  }

  // Kerangka semua jendela item menu: kepala (judul + tombol X) dan badan yang bisa digulir. Aturan kepala bersama di CSS
  // (.sheet-kepala). idJudul dipakai aria-labelledby wadah. Mengembalikan { akar, badan, tombolTutup, idJudul }.
  function buatKerangka(dokumen, idJudul, judulTeks, tutup) {
    const akar = el(dokumen, "div", "sheet-isi");
    const kepala = el(dokumen, "div", "sheet-kepala");
    const judul = el(dokumen, "h2", "sheet-judul t-judul", judulTeks);
    judul.setAttribute("id", idJudul);
    kepala.appendChild(judul);
    const tombolTutup = buatTombolTutup(dokumen, tutup);
    kepala.appendChild(tombolTutup);
    akar.appendChild(kepala);
    const badan = el(dokumen, "div", "sheet-daftar");
    badan.setAttribute("tabindex", "0");
    akar.appendChild(badan);
    return { akar, badan, tombolTutup, idJudul };
  }

  // Isi sheet lisensi. Mengembalikan { akar, fokusan }: fokusan = elemen yang bisa difokus,
  // berurutan, untuk trap fokus. Daftar diberi tabindex 0 supaya bisa digulir dengan papan ketik.
  function buatIsiLisensi(dokumen, daftar, tutup) {
    const k = buatKerangka(dokumen, "lisensi-judul", "Sumber data dan lisensi", tutup);
    k.badan.appendChild(el(dokumen, "p", "lisensi-penafian t-isi", "Bukan kanal peringatan resmi PVMBG"));
    const ul = el(dokumen, "ul", "lisensi-daftar");
    for (const item of daftar) {
      const li = el(dokumen, "li", "lisensi-item");
      li.appendChild(el(dokumen, "span", "lisensi-nama t-isi", item.nama));
      li.appendChild(el(dokumen, "span", "lisensi-rinci t-kecil", item.rinci));
      ul.appendChild(li);
    }
    k.badan.appendChild(ul);
    return { akar: k.akar, fokusan: [k.tombolTutup, k.badan], idJudul: k.idJudul };
  }

  // Isi jendela legenda KRB di HP (U16). Teks sama dengan kartu legenda di tablet dan PC; gambar legenda resmi ditampilkan
  // apa adanya (url dari krb.js), tidak dipecah dan tidak ditafsirkan. Gagal dimuat: gambar dilepas tanpa pesan galat.
  function buatIsiLegendaKrb(dokumen, url, tutup) {
    const k = buatKerangka(dokumen, "legenda-krb-judul", "Kawasan Rawan Bencana gunung api", tutup);
    k.badan.appendChild(el(dokumen, "p", "jendela-catatan t-isi", "Arti kode dan warna mengikuti legenda resmi layer. LOKA tidak menafsirkannya ulang."));
    k.badan.appendChild(el(dokumen, "p", "jendela-catatan t-isi", "Layer KRB: MAGMA Indonesia, PVMBG. Bukan kanal peringatan resmi PVMBG."));
    const gambar = dokumen.createElement("img");
    gambar.className = "legenda-krb-gambar";
    gambar.alt = "Legenda layer KRB";
    gambar.addEventListener("error", () => { if (gambar.parentNode) gambar.parentNode.removeChild(gambar); });
    gambar.src = url;
    k.badan.appendChild(gambar);
    return { akar: k.akar, fokusan: [k.tombolTutup, k.badan], idJudul: k.idJudul };
  }

  // Isi "Cara pakai": daftar bernomor, lalu dua kalimat tetap.
  function buatIsiCaraPakai(dokumen, tutup) {
    const k = buatKerangka(dokumen, "cara-pakai-judul", CARA_PAKAI.judul, tutup);
    const ol = el(dokumen, "ol", "jendela-langkah-daftar");
    for (const l of CARA_PAKAI.langkah) {
      const li = el(dokumen, "li", "jendela-langkah");
      li.appendChild(el(dokumen, "span", "jendela-langkah__judul t-isi-tebal", l.judul));
      li.appendChild(el(dokumen, "span", "jendela-langkah__isi t-isi", l.isi));
      ol.appendChild(li);
    }
    k.badan.appendChild(ol);
    CARA_PAKAI.penutup.forEach((teks, i) => k.badan.appendChild(el(dokumen, "p", "jendela-catatan t-isi" + (i === 0 ? "-tebal" : ""), teks)));
    return { akar: k.akar, fokusan: [k.tombolTutup, k.badan], idJudul: k.idJudul };
  }

  // Isi "Pengaturan": satu kelompok radio "Kinerja peta". nilai = pilihan sekarang, ubah(nilai) dipanggil saat diganti.
  // Tombol Selesai di akhir menjadi tab terakhir, jadi trap fokus tetap berputar dengan benar.
  function buatIsiPengaturan(dokumen, tutup, { nilai = "otomatis", ubah, hapus } = {}) {
    const k = buatKerangka(dokumen, "pengaturan-judul", PENGATURAN.judul, tutup);
    const tombolHapus = hapus ? tombolHapusData(dokumen, hapus) : null;
    if (tombolHapus) {
      k.badan.appendChild(tombolHapus);
      const garis = el(dokumen, "hr", "jendela-pemisah");
      k.badan.appendChild(garis);
    }
    const grup = el(dokumen, "div", "pengaturan-grup");
    grup.setAttribute("role", "radiogroup");
    grup.setAttribute("aria-labelledby", "pengaturan-kelompok");
    const judulGrup = el(dokumen, "h3", "pengaturan-kelompok t-label", PENGATURAN.kelompok);
    judulGrup.setAttribute("id", "pengaturan-kelompok");
    grup.appendChild(judulGrup);
    const radio = [];
    for (const o of PENGATURAN.opsi) {
      const label = el(dokumen, "label", "pengaturan-opsi");
      const input = el(dokumen, "input", "pengaturan-opsi__radio");
      input.setAttribute("type", "radio");
      input.setAttribute("name", "kinerja-peta");
      input.setAttribute("value", o.nilai);
      input.checked = o.nilai === nilai;
      input.addEventListener("change", () => {
        if (ubah) ubah(o.nilai);
      });
      const teks = el(dokumen, "span", "pengaturan-opsi__teks");
      teks.appendChild(el(dokumen, "span", "pengaturan-opsi__nama t-isi-tebal", o.nama));
      teks.appendChild(el(dokumen, "span", "pengaturan-opsi__rinci t-kecil", o.rinci));
      label.appendChild(input);
      label.appendChild(teks);
      grup.appendChild(label);
      radio.push(input);
    }
    k.badan.appendChild(grup);
    k.badan.appendChild(el(dokumen, "p", "jendela-catatan t-kecil", PENGATURAN.catatan));
    const selesai = el(dokumen, "button", "tombol-sekunder dapat-ditekan t-isi-tebal", PENGATURAN.selesai);
    selesai.setAttribute("type", "button");
    selesai.addEventListener("click", tutup);
    k.badan.appendChild(selesai);
    return { akar: k.akar, fokusan: [k.tombolTutup, ...(tombolHapus ? [tombolHapus] : []), ...radio, selesai], idJudul: k.idJudul, radio };
  }

  // Isi "Tentang LOKA". ambilVersi: fungsi yang mengembalikan janji berisi teks versi (atau gagal). bukaLisensi: tautan ke
  // jendela lisensi. Baris versi baru tampil setelah versi diterima.
  function buatIsiTentang(dokumen, tutup, { ambilVersi, bukaLisensi, bukaSyarat, bukaPrivasi } = {}) {
    const k = buatKerangka(dokumen, "tentang-judul", TENTANG.judul, tutup);
    k.badan.appendChild(el(dokumen, "p", "jendela-catatan t-isi", TENTANG.deskripsi));
    k.badan.appendChild(el(dokumen, "p", "jendela-catatan t-isi", TENTANG.tim));
    const versi = el(dokumen, "p", "tentang-versi t-isi", "");
    versi.hidden = true;
    k.badan.appendChild(versi);
    k.badan.appendChild(el(dokumen, "p", "jendela-catatan t-isi", TENTANG.sumber));
    k.badan.appendChild(el(dokumen, "p", "jendela-catatan t-isi-tebal", TENTANG.penafian));
    const tautan = el(dokumen, "button", "tombol-sekunder dapat-ditekan t-isi-tebal", TENTANG.lisensi);
    tautan.setAttribute("type", "button");
    tautan.addEventListener("click", () => {
      if (bukaLisensi) bukaLisensi();
    });
    k.badan.appendChild(tautan);
    const hukum = el(dokumen, "div", "tentang-hukum");
    const tSyarat = buatTombol(dokumen, "tombol-sekunder", TENTANG.syarat, () => { if (bukaSyarat) bukaSyarat(); });
    const tPrivasi = buatTombol(dokumen, "tombol-sekunder", TENTANG.privasi, () => { if (bukaPrivasi) bukaPrivasi(); });
    hukum.appendChild(tSyarat);
    hukum.appendChild(tPrivasi);
    k.badan.appendChild(hukum);
    if (ambilVersi) {
      Promise.resolve()
        .then(ambilVersi)
        .then((v) => {
          if (!v) return;
          versi.textContent = "Versi " + v;
          versi.hidden = false;
        })
        .catch(() => {});
    }
    return { akar: k.akar, fokusan: [k.tombolTutup, k.badan, tautan, tSyarat, tPrivasi], idJudul: k.idJudul };
  }

  // Isi sheet Segera (8.9, R9) untuk satu fitur dari DAFTAR_FITUR: chip status, judul, satu kalimat (tagline), tombol.
  // Mengembalikan { akar, fokusan }. Tombol "Kembali ke MDPL" menutup sheet seperti tombol X.
  function buatIsiSegera(dokumen, fitur, tutup) {
    const akar = el(dokumen, "div", "sheet-isi segera-isi");

    const kepala = el(dokumen, "div", "sheet-kepala");
    const teks = el(dokumen, "div", "segera-kepala-teks");
    // Ditulis "Segera"; .t-kapital yang membuatnya huruf besar.
    teks.appendChild(el(dokumen, "p", "segera-kapital t-kapital", "Segera"));
    const judul = el(dokumen, "h2", "sheet-judul segera-judul t-judul", "LOKA: " + fitur.nama);
    judul.setAttribute("id", "segera-judul");
    teks.appendChild(judul);
    kepala.appendChild(teks);
    const tombolTutup = buatTombolTutup(dokumen, tutup);
    kepala.appendChild(tombolTutup);
    akar.appendChild(kepala);

    akar.appendChild(el(dokumen, "p", "segera-tagline t-isi", fitur.deskripsi));

    const kembali = el(dokumen, "button", "tombol-tegas dapat-ditekan dapat-ditekan--gelap t-isi-tebal", "Kembali ke MDPL");
    kembali.setAttribute("type", "button");
    kembali.addEventListener("click", tutup);
    akar.appendChild(kembali);
    return { akar, fokusan: [tombolTutup, kembali] };
  }

  // Isi dialog konfirmasi hapus data. Mengembalikan { akar, fokusan }: Batal dulu (fokus awal), lalu Hapus.
  function buatIsiHapus(dokumen, { batal, hapus }) {
    const akar = el(dokumen, "div", "dialog-hapus__isi-wadah");
    const judul = el(dokumen, "h2", "dialog-hapus__judul t-subjudul", TEKS_HAPUS.judul);
    judul.setAttribute("id", "hapus-judul");
    akar.appendChild(judul);
    const isi = el(dokumen, "p", "dialog-hapus__isi t-isi", TEKS_HAPUS.isi);
    isi.setAttribute("id", "hapus-isi");
    akar.appendChild(isi);
    const aksi = el(dokumen, "div", "dialog-hapus__aksi");
    const tBatal = el(dokumen, "button", "tombol-sekunder dapat-ditekan t-isi-tebal", TEKS_HAPUS.batal);
    tBatal.setAttribute("type", "button");
    tBatal.addEventListener("click", batal);
    const tHapus = el(dokumen, "button", "tombol-bahaya dapat-ditekan dapat-ditekan--gelap t-isi-tebal", TEKS_HAPUS.hapus);
    tHapus.setAttribute("type", "button");
    tHapus.addEventListener("click", hapus);
    aksi.appendChild(tBatal);
    aksi.appendChild(tHapus);
    akar.appendChild(aksi);
    return { akar, fokusan: [tBatal, tHapus] };
  }

  // Penjelasan sebelum prompt izin lokasi browser (A4). Ditulis dari audit: jarak dihitung di perangkat, tetapi gambar
  // peta di sekitar titik yang digeser diminta dari OpenStreetMap.
  const TEKS_LOKASI = {
    judul: "Pakai lokasimu?",
    isi: "LOKA memakai lokasimu di perangkatmu untuk menghitung jarak ke gunung. Titik GPS tidak dikirim ke server LOKA dan tidak disimpan. Kalau peta digeser ke lokasimu, gambar peta daerah itu diminta dari OpenStreetMap.",
    lain: "Kamu juga bisa memilih titik sendiri di peta.",
    nanti: "Nanti saja",
    izinkan: "Izinkan lokasi",
  };

  // Penjelasan sebelum titik yang dibulatkan dikirim ke server Overpass (Pijak, fasilitas terdekat).
  const TEKS_FASILITAS = {
    judul: "Cari fasilitas terdekat?",
    isi: "Titikmu dibulatkan (sekitar 100 m) lalu dikirim ke server OpenStreetMap (Overpass) di luar LOKA. Titik persisnya tidak dikirim, dan hasilnya tidak disimpan.",
    lain: "Server itu juga bisa melihat alamat IP kamu.",
    nanti: "Nanti saja",
    lanjut: "Lanjutkan",
  };

  function buatIsiPersetujuan(dokumen, awalanId, teks, teksYa, { nanti, ya }) {
    const akar = el(dokumen, "div", "dialog-hapus__isi-wadah");
    const judul = el(dokumen, "h2", "dialog-hapus__judul t-subjudul", teks.judul);
    judul.setAttribute("id", awalanId + "-judul");
    akar.appendChild(judul);
    const isi = el(dokumen, "div", "dialog-hapus__isi");
    isi.setAttribute("id", awalanId + "-isi");
    isi.appendChild(el(dokumen, "p", "jendela-catatan t-isi", teks.isi));
    isi.appendChild(el(dokumen, "p", "jendela-catatan t-isi", teks.lain));
    akar.appendChild(isi);
    const aksi = el(dokumen, "div", "dialog-hapus__aksi");
    const tNanti = buatTombol(dokumen, "tombol-sekunder", teks.nanti, nanti);
    const tYa = buatTombol(dokumen, "tombol-tegas dapat-ditekan--gelap", teksYa, ya);
    aksi.appendChild(tNanti);
    aksi.appendChild(tYa);
    akar.appendChild(aksi);
    return { akar, fokusan: [tNanti, tYa] };
  }

  const buatIsiLokasi = (dokumen, { nanti, izinkan }) => buatIsiPersetujuan(dokumen, "lokasi", TEKS_LOKASI, TEKS_LOKASI.izinkan, { nanti, ya: izinkan });
  const buatIsiFasilitas = (dokumen, { nanti, lanjut }) => buatIsiPersetujuan(dokumen, "fasilitas", TEKS_FASILITAS, TEKS_FASILITAS.lanjut, { nanti, ya: lanjut });

  // Versi aplikasi dari server (package.json). Mengembalikan teks versi, atau null kalau gagal (misalnya offline).
  function muatVersi(ambil) {
    return ambil("/api/versi", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => (j && j.versi ? String(j.versi) : null))
      .catch(() => null);
  }

  // Trap fokus: Tab dan Shift+Tab berputar di dalam daftar elemen.
  function jebakFokus(dokumen, e, daftar) {
    if (e.key !== "Tab" || daftar.length === 0) return;
    const aktif = dokumen.activeElement;
    const pertama = daftar[0];
    const terakhir = daftar[daftar.length - 1];
    const diLuar = !daftar.includes(aktif);
    if (e.shiftKey && (aktif === pertama || diLuar)) {
      e.preventDefault();
      terakhir.focus();
    } else if (!e.shiftKey && (aktif === terakhir || diLuar)) {
      e.preventDefault();
      pertama.focus();
    }
  }

  // Penanda item menu yang jendelanya sedang terbuka (hanya di PC): aria-current dan kelas untuk CSS.
  // Item yang bukan jendela (misalnya "Hapus data saya") tidak pernah ditandai.
  const KELAS_AKTIF = "menu-utilitas-item--aktif";
  function aturAktif(tombol, aktif) {
    const kelas = String(tombol.className).split(" ").filter((k) => k && k !== KELAS_AKTIF);
    if (aktif) kelas.push(KELAS_AKTIF);
    tombol.className = kelas.join(" ");
    if (aktif) tombol.setAttribute("aria-current", "true");
    else tombol.removeAttribute("aria-current");
    // Teks tebal lewat kelas tipografi (bobot tidak diatur di CSS komponen).
    for (const anak of tombol.children) {
      if (!String(anak.className).includes("menu-utilitas-label")) continue;
      const k = String(anak.className).split(" ").filter((n) => n && n !== "t-isi" && n !== "t-isi-tebal");
      k.push(aktif ? "t-isi-tebal" : "t-isi");
      anak.className = k.join(" ");
    }
  }

  // Pasang perilaku ke halaman.
  //   tombol     hamburger di plakat
  //   menu       <nav id="menu-utilitas">
  //   scrimMenu  scrim di bawah menu
  //   sheet       <div class="sheet"> untuk isi item menu (sekarang hanya lisensi)
  //   scrimSheet  scrim di bawah sheet (dipakai bersama semua sheet)
  //   sheetSegera <div class="sheet sheet-segera"> untuk fitur yang belum ada (opsional)
  //   segmenFitur tombol segmen bar fitur, masing-masing ber-data-fitur = id di DAFTAR_FITUR
  //   diPc        fungsi: true kalau layar PC. Di PC jendela lisensi menempel di samping menu dan
  //               menu tetap terbuka; selain PC menu menutup dan jendela naik seperti sheet biasa.
  // saatUbah(terbuka) dikabari tiap menu membuka atau menutup.
  // saatBukaSheet() dikabari sebelum sheet lisensi atau Segera dibuka (menutup sheet gunung).
  // saatBukaKataSiapa() dikabari sebelum Kata Siapa dibuka.
  // saatHapusData() dipanggil saat "Hapus data saya" dipilih (menu sudah tertutup).
  function pasang({ dokumen, tombol, menu, scrimMenu, sheet, scrimSheet, sheetSegera, sheetKataSiapa, buatIsiKataSiapa, sheetPijak, buatIsiPijak, dialogHapus, scrimDialog, segmenFitur = [], pengaturanKinerja, ambilVersi, daftar = ITEM_UTILITAS, diPc = () => false, saatUbah, saatBukaSheet, saatBukaKataSiapa, saatTutupSegera, saatHapusData }) {
    let fokusMenu = [];
    let tombolItem = []; // tombol item menu yang sedang tampil, untuk penanda aktif
    // Sheet yang sedang terbuka: { wadah, fokusan, asal, melekat }. asal = tombol yang membukanya,
    // tempat fokus kembali saat sheet ditutup. melekat = jendela di samping menu (PC), menu tetap
    // terbuka. Hanya satu sheet yang boleh terbuka.
    let sheetAktif = null;
    // Dialog konfirmasi hapus: { fokusan, asal } selagi terbuka. Modal: Tab berputar di dalamnya, Esc atau klik di luar membatalkan.
    let dialogAktif = null;

    const menuTerbuka = () => !menu.hidden;
    const sheetTerbuka = () => sheetAktif !== null;

    function kosongkan(wadah) {
      while (wadah.firstChild) wadah.removeChild(wadah.firstChild);
    }

    function tutupMenu(kembaliKeTombol) {
      if (!menuTerbuka()) return;
      // Jendela yang menempel pada menu ikut tertutup, penandanya hilang bersama menu.
      if (sheetAktif && sheetAktif.melekat) tutupSheet(false);
      menu.hidden = true;
      scrimMenu.hidden = true;
      tombol.setAttribute("aria-expanded", "false");
      if (saatUbah) saatUbah(false);
      if (kembaliKeTombol) tombol.focus();
    }

    // Satu-satunya titik tutup sheet. Tombol X, ketuk scrim, Esc, dan "Kembali ke MDPL" semuanya lewat sini.
    // gantiSegera = ditutup karena diganti sheet Segera lain, jadi tidak mengabari saatTutupSegera.
    function tutupSheet(kembaliKeAsal, gantiSegera = false) {
      if (!sheetAktif) return;
      const { wadah, asal, melekat, segera, isi } = sheetAktif;
      sheetAktif = null;
      // Isi yang berlangganan sesuatu (misalnya perubahan posisi) melepasnya di sini, supaya buka tutup berulang tidak menumpuk.
      if (isi && typeof isi.lepas === "function") isi.lepas();
      wadah.hidden = true;
      scrimSheet.hidden = true;
      kosongkan(wadah);
      if (melekat) {
        wadah.setAttribute("aria-modal", "true");
        for (const b of tombolItem) aturAktif(b, false);
      }
      if (kembaliKeAsal) asal.focus();
      if (segera && !gantiSegera && saatTutupSegera) saatTutupSegera();
    }

    // Satu jalan untuk semua sheet: tutup lapisan lain dulu, isi, tampilkan, fokus ke tombol tutup.
    // melekat: menu dibiarkan terbuka, tanpa scrim sheet (scrim menu yang menangkap ketuk di luar),
    // dan jendela tidak modal karena menu di sampingnya tetap bisa dipakai.
    function bukaSheet(wadah, isi, asal, melekat = false, segera = false, bebas = false) {
      if (saatBukaSheet) saatBukaSheet();
      if (!melekat) tutupMenu(false);
      tutupSheet(false, segera);
      kosongkan(wadah);
      wadah.appendChild(isi.akar);
      sheetAktif = { wadah, fokusan: isi.fokusan, asal, melekat, segera, bebas, isi };
      wadah.hidden = false;
      if (melekat) wadah.setAttribute("aria-modal", "false");
      else if (!bebas) scrimSheet.hidden = false;
      (isi.awal || isi.fokusan[0]).focus();
    }

    // Di PC dengan menu terbuka: jendela menempel di samping menu, item "lisensi" ditandai, dan X
    // atau Esc mengembalikan fokus ke item itu. Selain itu: sheet biasa, fokus kembali ke hamburger.
    // Satu jalan untuk semua jendela item menu (cara pakai, pengaturan, tentang, lisensi).
    const JENDELA = {
      "cara-pakai": (tutup) => buatIsiCaraPakai(dokumen, tutup),
      kontak: (tutup) => buatIsiKontak(dokumen, tutup),
      pengaturan: (tutup) => buatIsiPengaturan(dokumen, tutup, { nilai: pengaturanKinerja ? pengaturanKinerja.ambil() : "otomatis", ubah: pengaturanKinerja ? pengaturanKinerja.ubah : undefined, hapus: bukaDialogHapus }),
      tentang: (tutup) => buatIsiTentang(dokumen, tutup, { ambilVersi, bukaLisensi: () => bukaJendela("lisensi"), bukaSyarat: () => bukaJendela("syarat"), bukaPrivasi: () => bukaJendela("privasi") }),
      syarat: (tutup) => buatIsiTeks(dokumen, "syarat-judul", SYARAT, tutup),
      privasi: (tutup) => buatIsiTeks(dokumen, "privasi-judul", PRIVASI, tutup, { hapus: bukaDialogHapus }),
      lisensi: (tutup) => buatIsiLisensi(dokumen, DAFTAR_LISENSI, tutup),
    };

    function bukaJendela(id) {
      const melekat = diPc() && menuTerbuka();
      const item = melekat ? tombolItem.find((b) => b.getAttribute("data-item") === id) : null;
      const isi = JENDELA[id](() => tutupSheet(true));
      bukaSheet(sheet, isi, item || tombol, !!item);
      if (isi.idJudul) sheet.setAttribute("aria-labelledby", isi.idJudul);
      if (item) for (const b of tombolItem) aturAktif(b, b === item);
    }

    const bukaSheetLisensi = () => bukaJendela("lisensi");

    // Jendela dengan isi buatan pemanggil (legenda KRB di HP): jalur sama dengan jendela item menu. Sheet gunung ditutup
    // dulu (saatBukaSheet), fokus kembali ke asal saat X, Esc, atau ketuk latar menutup.
    function bukaIsi(buatIsi, asal) {
      const isi = buatIsi(() => tutupSheet(true));
      bukaSheet(sheet, isi, asal, false);
      if (isi.idJudul) sheet.setAttribute("aria-labelledby", isi.idJudul);
    }

    function bukaSheetSegera(id, asal) {
      const fitur = DAFTAR_FITUR.find((f) => f.id === id);
      if (!fitur || fitur.aktif || !sheetSegera) return;
      bukaSheet(sheetSegera, buatIsiSegera(dokumen, fitur, () => tutupSheet(true)), asal, false, true);
    }

    // Pijak: wadah bawah bukan modal (peta tetap bisa diketuk), penutupan mengembalikan sorotan ke MDPL.
    function bukaPijak(asal) {
      if (sheetAktif && sheetAktif.wadah === sheetPijak) return;
      // Detail gunung, legenda, dan layar cari ditutup oleh pemanggil, sama seperti Kata Siapa.
      if (saatBukaKataSiapa) saatBukaKataSiapa();
      bukaSheet(sheetPijak, buatIsiPijak(() => tutupSheet(true)), asal, false, true, true);
      sheetPijak.setAttribute("aria-labelledby", sheetAktif.isi.idJudul);
      if (sheetAktif.isi.pasang) sheetAktif.isi.pasang();
    }

    const pijakTerbuka = () => sheetAktif !== null && sheetAktif.wadah === sheetPijak;
    // Data baru: isi Pijak dibangun ulang.
    function segarkanPijak() {
      if (pijakTerbuka()) sheetAktif.isi.segarkan();
    }

    // Kata Siapa (K3): wadah bawah sendiri, dikelola seperti sheet Segera supaya penutupan mengembalikan sorotan ke MDPL.
    // Bebas (bukan modal): tanpa scrim dan tanpa jebakan Tab, peta tetap bisa dipakai. Fokus kembali ke segmen fitur.
    // Tutup Kata Siapa dengan morph balik ke pil (tombol MDPL, X, Esc). Tanpa animasi: langsung tutup.
    // lalu (opsional): dijalankan sesudah tertutup; fokus diurus pemanggil, bukan kembali ke segmen.
    function tutupKataSiapa(lalu) {
      const saya = sheetAktif;
      if (!saya || saya.wadah !== sheetKataSiapa) {
        tutupSheet(!lalu);
        if (lalu) lalu();
        return;
      }
      const lanjut = () => {
        if (sheetAktif !== saya) return;
        tutupSheet(!lalu);
        if (lalu) lalu();
      };
      if (!(saya.isi.morph && saya.isi.morph(false, lanjut))) lanjut();
    }

    // halus: dibuka lewat ketukan, jadi pil bar mengembang. Dari alamat atau riwayat: tanpa animasi.
    function bukaKataSiapa(asal, halus = false) {
      if (!sheetKataSiapa || !buatIsiKataSiapa) return;
      // Lapisan lain di atas peta (detail gunung, legenda, layar cari, mode pilih titik) ditutup oleh pemanggil.
      if (saatBukaKataSiapa) saatBukaKataSiapa();
      bukaSheet(sheetKataSiapa, buatIsiKataSiapa(() => tutupKataSiapa()), asal, false, true, true);
      if (sheetAktif && sheetAktif.isi.idJudul) sheetKataSiapa.setAttribute("aria-labelledby", sheetAktif.isi.idJudul);
      if (sheetAktif && sheetAktif.isi.pasang) sheetAktif.isi.pasang();
      if (halus && sheetAktif && sheetAktif.isi.morph) sheetAktif.isi.morph(true);
    }

    // Satu pintu bar fitur dan rute: fitur aktif selain MDPL membuka sheetnya, fitur Segera membuka sheet Segera.
    const LAJU_KE_SEGERA = 2; // pudar 60 ms, morph 480 ms jadi 240 ms, ditambah sheet naik 320 ms
    function bukaFitur(id, asal, halus = false) {
      if (id === "kata-siapa" && sheetKataSiapa) return bukaKataSiapa(asal, halus);
      const buka = () => (id === "pijak" && sheetPijak ? bukaPijak(asal) : bukaSheetSegera(id, asal));
      // Dari Kata Siapa: kapsul morph balik ke pil dulu, baru sheet Segera dibuka (R9). Sorotan segmen tidak kembali ke MDPL.
      const saya = sheetAktif;
      if (halus && saya && saya.wadah === sheetKataSiapa && saya.isi.morph) {
        const lanjut = () => {
          if (sheetAktif !== saya) return;
          tutupSheet(false, true);
          buka();
        };
        if (saya.isi.morph(false, lanjut, LAJU_KE_SEGERA)) return;
      }
      buka();
    }

    // Data baru (waktu data atau laporan): kartu Kata Siapa yang tampil dibangun ulang tanpa menyentuh isi kolom.
    function segarkanKataSiapa() {
      if (sheetAktif && sheetAktif.wadah === sheetKataSiapa && sheetAktif.isi.segarkan) sheetAktif.isi.segarkan();
    }

    // Memilih item selalu menutup menu dulu, lalu membuka isinya.
    function pilih(id) {
      // Di PC jendela membuka tanpa menutup menu (bukaJendela memutuskan sendiri).
      if (JENDELA[id] && diPc()) return bukaJendela(id);
      tutupMenu(false);
      if (JENDELA[id]) bukaJendela(id);
      else tombol.focus();
    }

    // Hapus data saya (dari Pengaturan atau Privasi): selalu lewat dialog konfirmasi. Sheet tetap terbuka di belakang scrim
    // dialog; Batal mengembalikan fokus ke tombol asal, Hapus menutup semuanya lalu menjalankan saatHapusData.
    function bukaDialogHapus(asal) {
      if (!dialogHapus) {
        tutupSheet(false);
        tutupMenu(false);
        tombol.focus();
        if (saatHapusData) saatHapusData();
        return;
      }
      bukaDialog(buatIsiHapus(dokumen, { batal: () => tutupDialog(true), hapus: konfirmasiHapus }), "hapus", asal || tombol);
    }

    function bukaDialog(isi, awalanId, asal, saatBatal) {
      kosongkan(dialogHapus);
      dialogHapus.appendChild(isi.akar);
      dialogHapus.setAttribute("aria-labelledby", awalanId + "-judul");
      dialogHapus.setAttribute("aria-describedby", awalanId + "-isi");
      dialogHapus.hidden = false;
      if (scrimDialog) scrimDialog.hidden = false;
      dialogAktif = { fokusan: isi.fokusan, asal, saatBatal };
      isi.fokusan[0].focus();
    }

    // Penjelasan sebelum izin lokasi. "Izinkan lokasi" memanggil izinkan(); Nanti saja, Esc, dan ketuk latar memanggil nanti().
    // Pola bersama dialog persetujuan: "ya" menjalankan lanjut(); Nanti saja, Esc, dan ketuk latar memanggil nanti().
    function tanya(awalanId, buat, lanjut, nanti) {
      tutupDialog(false);
      const isi = buat({
        nanti: () => tutupDialog(true),
        lanjut: () => {
          if (dialogAktif) dialogAktif.saatBatal = null;
          tutupDialog(true);
          lanjut();
        },
      });
      bukaDialog(isi, awalanId, dokumen.activeElement || tombol, nanti);
    }

    function tanyaLokasi({ izinkan, nanti }) {
      if (!dialogHapus) return izinkan();
      tanya("lokasi", (a) => buatIsiLokasi(dokumen, { nanti: a.nanti, izinkan: a.lanjut }), izinkan, nanti);
    }

    // Tanpa wadah dialog tidak ada persetujuan, jadi tidak ada yang dikirim.
    function tanyaFasilitas({ lanjut, nanti }) {
      if (!dialogHapus) return nanti();
      tanya("fasilitas", (a) => buatIsiFasilitas(dokumen, a), lanjut, nanti);
    }

    function tutupDialog(kembaliKeAsal) {
      if (!dialogAktif) return;
      const { asal, saatBatal } = dialogAktif;
      dialogAktif = null;
      dialogHapus.hidden = true;
      if (scrimDialog) scrimDialog.hidden = true;
      kosongkan(dialogHapus);
      if (kembaliKeAsal && asal && asal.focus) asal.focus();
      if (saatBatal) saatBatal();
    }

    function konfirmasiHapus() {
      tutupDialog(false);
      tutupSheet(false);
      tutupMenu(false);
      tombol.focus();
      if (saatHapusData) saatHapusData();
    }

    function bukaMenu() {
      // Kata Siapa (wadah bebas, bukan modal) tetap terbuka di belakang menu (R9). Jendela lain ditutup dulu.
      if (!(sheetTerbuka() && sheetAktif.bebas && sheetAktif.wadah === sheetKataSiapa)) tutupSheet(false);
      kosongkan(menu);
      const isi = buatDaftarUtilitas(dokumen, daftar, pilih);
      menu.appendChild(isi.akar);
      const kaki = buatKakiMenu(dokumen);
      menu.appendChild(kaki.akar);
      tombolItem = isi.tombol;
      // Tombol hamburger (sekarang X) ikut dalam trap supaya menu bisa ditutup dari papan ketik.
      fokusMenu = [tombol, ...isi.tombol, ...kaki.fokusan];
      menu.hidden = false;
      scrimMenu.hidden = false;
      tombol.setAttribute("aria-expanded", "true");
      if (saatUbah) saatUbah(true);
      if (isi.tombol[0]) isi.tombol[0].focus();
    }

    // Bar fitur: fitur aktif (MDPL) tidak melakukan apa pun, fitur lain membuka sheet Segera.
    // Segmen aktif tidak berpindah karena fiturnya belum ada.
    for (const b of segmenFitur) {
      const id = b.getAttribute("data-fitur");
      b.addEventListener("click", () => bukaFitur(id, b, true));
    }

    tombol.addEventListener("click", () => (menuTerbuka() ? tutupMenu(true) : bukaMenu()));
    scrimMenu.addEventListener("click", () => tutupMenu(true));
    scrimSheet.addEventListener("click", () => tutupSheet(true));
    if (scrimDialog) scrimDialog.addEventListener("click", () => tutupDialog(true));
    dokumen.addEventListener("keydown", (e) => {
      if (dialogAktif) {
        // Dialog modal menang atas menu dan sheet: Esc membatalkan, Tab berputar di dalamnya.
        if (e.key === "Escape") {
          // Pendengar Esc lain (sheet gunung, mode pilih titik) tidak ikut bereaksi.
          if (e.stopImmediatePropagation) e.stopImmediatePropagation();
          tutupDialog(true);
        }
        else jebakFokus(dokumen, e, dialogAktif.fokusan);
        return;
      }
      if (e.key === "Escape") {
        if (menuTerbuka() && (!sheetTerbuka() || sheetAktif.bebas)) tutupMenu(true); // menu di atas Kata Siapa ditutup dulu
        else if (sheetTerbuka()) tutupKataSiapa(); // jendela lain langsung ditutup
      } else if (sheetTerbuka() && !sheetAktif.bebas) {
        // Jendela yang menempel pada menu tidak modal: Tab berputar di menu dan jendela sekaligus.
        const jebak = sheetAktif.melekat ? [...fokusMenu, ...sheetAktif.fokusan] : sheetAktif.fokusan;
        jebakFokus(dokumen, e, jebak);
      } else if (menuTerbuka()) {
        jebakFokus(dokumen, e, fokusMenu);
      }
    });

    return { bukaMenu, tutupMenu, menuTerbuka, bukaJendela, bukaIsi, bukaSheetLisensi, bukaSheetSegera, bukaFitur, pijakTerbuka, segarkanPijak, segarkanKataSiapa, tutupKataSiapa, tutupSheet, sheetTerbuka, bukaDialogHapus, tanyaLokasi, tanyaFasilitas, tutupDialog, dialogTerbuka: () => dialogAktif !== null };
  }

  return { DAFTAR_FITUR, ITEM_UTILITAS, KAKI_MENU, KONTAK_DARURAT, SYARAT, PRIVASI, TEKS_LOKASI, TEKS_FASILITAS, susunSyarat, susunPrivasi, susunCaraPakai, susunLisensi, buatKakiMenu, buatIsiKontak, buatIsiTeks, buatIsiLokasi, buatIsiFasilitas, DAFTAR_LISENSI, TEKS_HAPUS, CARA_PAKAI, PENGATURAN, TENTANG, buatDaftarUtilitas, buatIsiLisensi, buatIsiLegendaKrb, buatIsiCaraPakai, buatIsiPengaturan, buatIsiTentang, buatIsiSegera, buatIsiHapus, buatKerangka, buatTombolTutup, rencanaTutupSegera, statusSegmen, muatVersi, pasang };
});
