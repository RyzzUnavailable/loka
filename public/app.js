// LOKA - peta gunung api. Merangkai Leaflet dengan data dari /api/gunung.
//
// Halaman hanya membaca cache server LOKA. Tidak ada panggilan ke MAGMA dari sini.
// Semua teks dari API ditulis lewat Tampilan (createElement + textContent).

(function () {
  "use strict";

  const Gunung = window.Gunung;
  const Tampilan = window.Tampilan;

  const elWaktu = document.getElementById("info-waktu");
  const elPesan = document.getElementById("info-pesan");
  const elBarisPesan = document.getElementById("info-baris");
  const elMuatPesan = document.getElementById("info-muat");
  const elDilewati = document.getElementById("info-dilewati");
  const elLegenda = document.getElementById("legenda");
  const elChipLegenda = document.getElementById("legenda-chip");
  const elDaftarLegenda = document.getElementById("legenda-daftar");

  // Legenda terbuka dan menu atau sheet tidak boleh tampil bersamaan. Menu yang terbuka
  // menutup legenda (lewat saatUbah); legenda yang dibuka menutup menu dan sheet.
  let legenda = null;
  // Sheet gunung (8.8) juga tidak boleh bersamaan dengan menu, legenda terbuka, atau sheet
  // Segera dan lisensi. Dipasang setelah peta ada (bagian "Sheet gunung" di bawah).
  let kendaliSheet = null;
  const tutupSheetGunung = () => {
    if (kendaliSheet) kendaliSheet.tutup(false);
  };

  // Fasilitas terdekat di Pijak (fasilitas.js): permintaan ke Overpass hanya setelah tombol ditekan dan disetujui.
  const kendaliFasilitas = window.Fasilitas.buatPengendali({
    ambil: window.fetch.bind(window),
    mintaPersetujuan: (pilihan) => kendaliMenu.tanyaFasilitas(pilihan),
  });

  // Jarak ke gunung (jarak.js). Titik GPS hanya di memori halaman ini dan tidak pernah disimpan.
  // Titik manual disimpan di perangkat (kunci "loka-titik-manual") dan dipulihkan saat halaman dibuka.
  // Lokasi diminta saat
  // halaman dibuka hanya kalau izin sudah "granted" (satu kali), atau saat "Lihat jarak" dan
  // "Lokasiku" diketuk. Izin lain: tidak meminta apa pun.
  // Penanda di peta dan mode pilih titik ada di bagian "Titik lokasi pengguna" di bawah (fungsi hoisted).
  const kendaliJarak = window.Jarak.buatPengendali({
    geolokasi: navigator.geolocation,
    penyimpanan: () => ambilPenyimpanan("localStorage"),
    saatPosisiBerubah: (posisi, asal) => gambarTitikLokasi(posisi, asal),
    saatPilihTitik: (g) => modePilih.mulai(kunciGunung(g)),
    saatGeser: (posisi) => geserKeLokasi(posisi),
    saatLokasiGagal: () => {
      if (modePilih.aktif()) return;
      petunjukGagal = true;
      modePilih.mulai(null);
    },
    saatGpsGagal: () => toast.tampilkan(window.Jarak.TEKS.lokasiTidakAda),
    saatManualTersimpan: () => toast.tampilkan(window.Jarak.TEKS.manualTersimpan),
    // Penjelasan sebelum prompt izin lokasi (dialog di menu.js). "Nanti saja" dari Lokasiku menawarkan titik manual.
    mintaPersetujuan: (pilihan) => kendaliMenu.tanyaLokasi(pilihan),
    saatDitunda: () => {
      if (!modePilih.aktif()) modePilih.mulai(null);
    },
  });
  // Mode pilih titik (logika di jarak.js). Tampilannya ada di bagian "Titik lokasi pengguna" di bawah.
  const modePilih = window.Jarak.buatModePilih({
    pengendali: kendaliJarak,
    saatMulai: () => tampilkanPetunjukPilih(),
    saatAkhir: (kunci) => akhiriPetunjukPilih(kunci),
  });

  // Penyimpanan browser bisa melempar error (diblokir), jadi diambil lewat try.
  const ambilPenyimpanan = (nama) => {
    try {
      return window[nama];
    } catch (e) {
      return null;
    }
  };

  // Menu utilitas dari tombol hamburger di plakat atas. Isinya diatur di menu.js (ITEM_UTILITAS).
  const kendaliMenu = window.Menu.pasang({
    dokumen: document,
    tombol: document.getElementById("tombol-menu"),
    menu: document.getElementById("menu-utilitas"),
    scrimMenu: document.getElementById("menu-scrim"),
    sheet: document.getElementById("sheet-lisensi"),
    scrimSheet: document.getElementById("sheet-scrim"),
    // Bar fitur (8.6): ketuk Kata Siapa atau Pijak membuka sheet Segera.
    sheetSegera: document.getElementById("sheet-segera"),
    // Kata Siapa (K3): wadah bawah, bukan modal. Isi dibuat kata-siapa.js; teks pengguna tidak keluar dari modul itu.
    sheetKataSiapa: document.getElementById("sheet-kata-siapa"),
    buatIsiKataSiapa: (tutup) =>
      window.KataSiapa.buatIsi(document, {
        tutup,
        // Pijak di baris judul: sama dengan mengetuk segmen Pijak di bar (riwayat, sorotan, sheet Segera).
        pijak: () => document.querySelector('.bar-fitur__segmen[data-fitur="pijak"]').click(),
        ambilDaftar: () => titikGunung.map((t) => t.gunung),
        ambilKonteks: () => konteksSheet(),
        // Pengendali jarak yang sama dengan "Lihat jarak" di sheet gunung: posisi, permintaan lokasi, dan perubahan posisi.
        jarak: kendaliJarak,
        // Peta ikut menjawab (lapisan ada di bagian "Jawaban Kata Siapa di peta").
        aksiPeta: (perintah) => petaKabar.atur(perintah),
        // "Lihat di MDPL": morph balik ke bar dulu (sorotan kembali ke MDPL), lalu buka detail lengkap gunung itu lewat
        // jalur pilih yang sama dengan daftar.
        lihatDiPeta: (g) => kendaliMenu.tutupKataSiapa(() => pilihDariDaftar(g, true)),
      }),
    // Pengaturan Kinerja peta (tier.js): simpan lalu muat ulang, karena peta membaca tier sekali saat mulai.
    pengaturanKinerja: window.LokaTier ? { ambil: () => window.LokaTier.pilihan(), ubah: (v) => { window.LokaTier.simpan(v); window.location.reload(); } } : undefined,
    // Versi aplikasi dari package.json lewat server. Gagal atau offline: baris versi tidak tampil.
    ambilVersi: () => window.Menu.muatVersi(window.fetch.bind(window)),
    dialogHapus: document.getElementById("dialog-hapus"),
    scrimDialog: document.getElementById("dialog-scrim"),
    segmenFitur: Array.from(document.querySelectorAll(".bar-fitur__segmen")),
    // Pijak: isi dari pijak.js, data dan titik lokasi yang sama dengan fitur lain.
    sheetPijak: document.getElementById("sheet-pijak"),
    buatIsiPijak: (tutup) =>
      window.Pijak.buatIsi(document, {
        tombolTutup: window.Menu.buatTombolTutup(document, tutup),
        jarak: kendaliJarak,
        ambilDaftar: () => titikGunung.map((t) => t.gunung),
        ambilKonteks: () => konteksSheet(),
        krb: kendaliPijakKrb,
        fasilitas: kendaliFasilitas,
        gambar: (rencana) => gambarPijak(rencana),
      }),
    // Sheet Segera tertutup (X, scrim, Esc, Kembali ke MDPL, atau cara lain): yang tampil peta MDPL.
    saatTutupSegera: () => selaraskanSetelahTutupSegera(),
    // PC: jendela lisensi menempel di samping menu dan menu tetap terbuka (menu.js).
    diPc: () => layarPc.matches,
    // Di layar sempit legenda disembunyikan (lewat CSS) selama menu terbuka.
    saatUbah: (terbuka) => {
      document.body.classList.toggle("menu-terbuka", terbuka);
      if (terbuka && legenda) legenda.tutup(false);
      if (terbuka) tutupSheetGunung();
    },
    saatBukaSheet: tutupSheetGunung,
    // Kata Siapa memakai seluruh area peta: detail gunung di panel PC, legenda, layar cari, dan mode pilih titik ditutup.
    // Menu dan sheet sudah ditutup menu.js. Arah sebaliknya sudah ada di masing-masing pembuka.
    saatBukaKataSiapa: () => {
      modePilih.batal(false);
      legenda.tutup(false);
      cariHp.tutup(false);
      if (panel.detailTerbuka()) panel.kembali({ fokus: false });
    },
    // "Hapus data saya": lupakan posisi (termasuk titik manual yang tersimpan), hapus kunci LOKA
    // di penyimpanan browser, lalu beri tahu.
    // Cache shell dan cache API (data publik) dan service worker tidak disentuh.
    saatHapusData: () => {
      modePilih.batal(false);
      kendaliJarak.hapus();
      petaKabar.bersihkan();
      kendaliFasilitas.lupa();
      window.Jarak.hapusPenyimpanan(ambilPenyimpanan("localStorage"));
      window.Jarak.hapusPenyimpanan(ambilPenyimpanan("sessionStorage"));
      // Pilihan Kinerja peta ikut terhapus (kunci loka-tampilan): kembali ke Otomatis untuk gaya, sisanya berlaku saat dimuat ulang.
      if (window.LokaTier) window.LokaTier.terapkan("otomatis");
      toast.tampilkan(window.Jarak.TEKS.dihapus);
    },
  });

  // Tombol KRB di panel Pijak menekan tombol layer yang sama di peta, jadi keduanya selalu sejalan.
  const tombolKrbPeta = document.getElementById("krb-tombol");
  const kendaliPijakKrb = {
    tersedia: () => !document.getElementById("krb").hidden,
    aktif: () => tombolKrbPeta.getAttribute("aria-pressed") === "true",
    alih: () => tombolKrbPeta.click(),
    // Gambar legenda yang sama dengan yang dipasang krb.js selama layer menyala.
    legenda: () => (document.querySelector("#krb-legenda img") || {}).src || "",
  };

  // Keyboard virtual: angkat kolom ketik Kata Siapa di atasnya (CSS membaca --tumpang-keyboard).
  if (window.visualViewport) {
    const areaPeta = document.querySelector(".area-peta");
    const aturKeyboard = () => {
      const tumpang = window.KataSiapa.tumpangKeyboard(areaPeta.getBoundingClientRect().bottom, window.visualViewport);
      areaPeta.style.setProperty("--tumpang-keyboard", tumpang + "px");
      areaPeta.classList.toggle("ada-keyboard", tumpang > 0);
      const vv = window.visualViewport;
      areaPeta.style.setProperty("--geser-atas", ((vv.scale || 1) > 1.01 ? 0 : Math.max(0, Math.round(vv.offsetTop))) + "px");
    };
    window.visualViewport.addEventListener("resize", aturKeyboard);
    window.visualViewport.addEventListener("scroll", aturKeyboard);
  }

  // Legenda chip dan popover (8.4, 8.5). Perilaku di kontrol.js.
  legenda = window.Kontrol.pasangLegenda({
    dokumen: document,
    wadah: elLegenda,
    chip: elChipLegenda,
    panel: document.getElementById("legenda-panel"),
    tutupTombol: document.getElementById("legenda-tutup"),
    saatUbah: (terbuka) => aturKartuSaatLegenda(terbuka),
    sebelumBuka: () => {
      kendaliMenu.tutupMenu(false);
      kendaliMenu.tutupSheet(false);
      tutupSheetGunung();
    },
  });

  const JEDA_MUAT_MS = 60 * 1000; // ada data: perbarui tiap 60 detik
  const JEDA_MUAT_KOSONG_MS = 15 * 1000; // belum ada data: coba lebih sering
  const TIMEOUT_MS = 10 * 1000;
  const BATAS_INDONESIA = [[-11.5, 94.5], [6.5, 141.5]];
  // Batas geser (U6): Indonesia ditambah margin 10 derajat di tiap sisi, tetap berpusat di Indonesia.
  const BATAS_GESER = [[-25, 80], [20, 155]];
  // Zoom keluar sampai 3 (seluruh kepulauan plus sekitarnya di HP dan PC), zoom masuk sampai 19 (batas tile OSM).
  const ZOOM_MIN = 3;
  const ZOOM_MIN_AWAL = 4; // batas bawah hanya untuk penyesuaian tampilan awal, supaya zoom awal sama seperti sebelum U6
  const ZOOM_MAKS = 19;

  // Pesan di pita data (atas strip). denganMuat: tampilkan tombol "Muat ulang" di baris yang sama (U14).
  function tampilkanPesan(teks, denganMuat) {
    elPesan.textContent = teks;
    elBarisPesan.hidden = !teks;
    elMuatPesan.hidden = !(teks && denganMuat);
  }
  elMuatPesan.addEventListener("click", () => muat());

  // ---- Service worker (19.7) ----
  // Tidak didaftarkan di localhost, 127.0.0.1, dan [::1] kecuali URL memuat ?sw=aktif, supaya
  // pengembangan tidak terkena cache lama. Tanpa dukungan browser, dilewati diam-diam.
  const HOST_LOKAL = ["localhost", "127.0.0.1", "[::1]"];
  const bolehDaftarSw =
    !HOST_LOKAL.includes(location.hostname) || new URLSearchParams(location.search).get("sw") === "aktif";
  if (bolehDaftarSw && "serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    });
  }

  if (typeof L === "undefined") {
    elWaktu.textContent = "tidak tersedia";
    tampilkanPesan("Leaflet tidak termuat. Muat ulang halaman.");
    return;
  }

  // ---- Peta ----
  // "Kurangi gerakan": animasi zoom, pudar, dan geser peta digerakkan JavaScript Leaflet,
  // jadi CSS saja tidak cukup. Dimatikan lewat opsi peta.
  const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Tier tampilan ditulis tier.js di <html data-tier>. Kosong dianggap normal (DESIGN v1.1, 19.3).
  const tier = document.documentElement.dataset.tier || "normal";
  const hemat = tier === "hemat";
  const penuh = tier === "penuh";
  const animasiPeta = !hemat && !kurangiGerak;
  const peta = L.map("peta", {
    zoomControl: false,
    // Atribusi OSM ditulis di strip sumber (index.html), bukan di pojok peta.
    attributionControl: false,
    zoomAnimation: animasiPeta,
    fadeAnimation: animasiPeta,
    markerZoomAnimation: animasiPeta,
    // Zoom 3 sampai 19 (7.2). Batas bawah 4 hanya dipakai saat tampilan awal (fitBounds), lalu jadi 3.
    minZoom: ZOOM_MIN_AWAL,
    maxZoom: ZOOM_MAKS,
    // Indonesia dengan margin 10 derajat. Semua gunung harus di dalam batas ini (dites).
    // Viscosity 0.5: tepi terasa empuk, tidak mengunci keras.
    maxBounds: BATAS_GESER,
    maxBoundsViscosity: 0.5,
  }).fitBounds(BATAS_INDONESIA);
  peta.setMinZoom(ZOOM_MIN);
  if (kurangiGerak) {
    // Kurangi gerakan selalu menang, juga kalau tier dipilih manual (10.4): semua geser peta,
    // termasuk geser ke gunung terpilih, tanpa animasi.
    const panAsli = peta.panBy.bind(peta);
    peta.panBy = (offset, opsi) => panAsli(offset, Object.assign({}, opsi, { animate: false }));
  }
  // Kontrol zoom bawaan Leaflet mati (zoomControl: false). Gantinya tombol sendiri (8.3).
  window.Kontrol.pasangZoom({
    peta,
    masuk: document.getElementById("zoom-masuk"),
    keluar: document.getElementById("zoom-keluar"),
  });
  // Tile OSM standar. Hemat menyimpan lebih sedikit tile di luar layar (keepBuffer 1).
  // Penuh memuat tile selama geser, tier lain menunggu peta diam. Tile gagal diganti kotak zaitun-100.
  const lapisanTile = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    tileSize: 256,
    detectRetina: false,
    maxZoom: ZOOM_MAKS,
    updateWhenIdle: !penuh,
    updateWhenZooming: false,
    keepBuffer: hemat ? 1 : 2,
    errorTileUrl:
      "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22256%22 height=%22256%22%3E%3Crect width=%22256%22 height=%22256%22 fill=%22%23E9EDC9%22/%3E%3C/svg%3E",
  }).addTo(peta);
  const lapisanMarker = L.layerGroup().addTo(peta);

  // Layer KRB (WMS publik). Konfigurasi diambil sekali; tanpa konfigurasi tombol tidak tampil.
  // Layer baru dibuat saat tombol dinyalakan (krb.js).
  window.Krb.muatKonfigurasi(window.fetch.bind(window)).then((konfig) => {
    window.Krb.pasang({
      dokumen: document,
      peta,
      L,
      konfig,
      wadah: document.getElementById("krb"),
      tombol: document.getElementById("krb-tombol"),
      info: document.getElementById("krb-info"),
      tombolLegenda: document.getElementById("krb-legenda-tombol"),
      // HP: jendela legenda di tengah layar, komponen yang sama dengan jendela menu. Sheet detail ditutup dulu (saatBukaSheet).
      bukaLegenda: ({ asal, url }) => kendaliMenu.bukaIsi((tutup) => window.Menu.buatIsiLegendaKrb(document, url, tutup), asal),
      wadahLegenda: document.getElementById("krb-legenda"),
    });
  });

  // Ruang aman tampilan awal (fitBounds) bergantung lebar layar, ambang sama dengan CSS.
  const layarLebar = window.matchMedia("(min-width: 768px)");
  // PC (21): panel kiri 400 permanen. Kondisi sama dengan blok PC di style.css.
  const layarPc = window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)");
  // Panel kiri PC: satu kartu dengan kotak cari yang bisa ciut. Keadaannya hanya di memori halaman
  // (tidak ditulis ke storage apa pun), awalnya CIUT. Ciut berarti peta memakai lebar penuh untuk padding berikutnya.
  let panelTerbuka = false;
  const panelTampil = () => layarPc.matches && panelTerbuka;
  const paddingAwal = () => Tampilan.paddingTampilanAwal(layarLebar.matches, panelTampil());

  // ---- Keadaan ----
  let payload = null; // balasan /api/gunung terakhir yang valid
  let waktuWib = null;
  let keadaan = "memuat"; // memuat | ok | kosong | gagal
  let sudahMenyesuaikan = false;
  let sedangMemuat = false;

  // ---- Marker puncak dan klaster grid (DESIGN v1.1, 7.4 dan 7.5) ----
  // Marker dibuat sekali per data. Setiap zoomend dan moveend semua gunung diproyeksikan ke
  // piksel, dikelompokkan per sel (Klaster.kelompokkan), lalu peta diisi ulang hanya kalau
  // susunannya berubah. Geser tanpa zoom tidak mengubah susunan, jadi marker terpilih tetap di tempatnya.
  const { SEL_KLASTER, ZOOM_KLASTER_MAKS } = window.Klaster.pengaturanTier(tier);
  let titikGunung = []; // [{ id, gunung, marker }], urut level tertinggi lalu nama A-Z
  let kunciSusunan = "";
  let saringPeta = null; // Set kunci gunung yang cocok dengan jawaban Kata Siapa; null = semua tampil
  let pudarMasuk = false; // true sekali sesudah saringan berganti: penanda yang baru muncul memudar masuk
  const LAMA_PUDAR_MS = 160;
  const klasterTampil = new Map(); // kunci klaster -> layer, supaya klaster yang tetap tidak dibuat ulang (tanpa kedip)
  let isiPeta = []; // layer yang sedang ada di lapisanMarker, urut sama dengan DOM

  // Marker terpilih memakai visual 40x32 dan label nama di atasnya (7.4, 8.10).
  function ikonMarker(g, terpilih) {
    const isi = terpilih ? Tampilan.buatIsiMarkerTerpilih(document, g) : Tampilan.buatIsiMarkerGunung(document, g.level);
    return L.divIcon(
      Object.assign(
        { html: isi, className: Tampilan.kelasMarker(g.level, terpilih) },
        terpilih ? Tampilan.OPSI_IKON_MARKER_TERPILIH : Tampilan.OPSI_IKON_MARKER
      )
    );
  }

  // aria-label dipasang tiap kali ikon masuk peta (ikon dibuat ulang setelah keluar dari klaster).
  function pasangLabel(layer, label) {
    layer.on("add", () => {
      const e = layer.getElement();
      if (e) e.setAttribute("aria-label", label);
    });
  }

  // Ketuk marker (atau Enter saat marker difokus) membuka sheet gunung (8.8), pengganti popup.
  function buatMarker(t) {
    const g = t.gunung;
    const nama = g.nama + ", " + Gunung.labelLevel(g.level);
    const marker = L.marker([g.lat, g.lon], {
      icon: ikonMarker(g, false),
      title: nama,
      zIndexOffset: window.Klaster.zIndexGunung(g.level, false),
    });
    pasangLabel(marker, nama);
    marker.on("click", () => bukaGunung(t));
    return marker;
  }

  // ---- Sheet gunung (DESIGN v1.1, 8.8) ----
  // Keadaan terpilih (7.4) selama sheet gunung itu terbuka. Ikon lama dipakai ulang oleh Leaflet
  // (elemen sama), jadi fokus keyboard dan aria-label tidak hilang.
  let terpilih = null; // satu entri titikGunung atau null
  // Kunci gunung untuk menemukan marker dan baris yang sama setelah data diperbarui.
  const kunciGunung = window.Panel.kunciGunung;
  let panel = null; // daftar gunung di panel kiri PC (panel.js), dipasang setelah sheet gunung

  function aturTerpilih(t, pilih) {
    t.marker.setIcon(ikonMarker(t.gunung, pilih)).setZIndexOffset(window.Klaster.zIndexGunung(t.gunung.level, pilih));
  }

  function pilihMarker(t) {
    if (terpilih && terpilih !== t) aturTerpilih(terpilih, false);
    terpilih = t;
    if (t) aturTerpilih(t, true);
    // Baris di daftar ikut terpilih (dan digulir ke area terlihat), atau dilepas saat sheet ditutup.
    if (panel) panel.tandai(t ? kunciGunung(t.gunung) : null);
  }

  // Fokus kembali ke marker asal saat sheet ditutup. Kalau marker sedang di dalam klaster
  // (tidak ada di peta), fokus ke peta.
  const asalMarker = (t) => () => t.marker.getElement() || peta.getContainer();

  // Geser peta per tier (10.3, 19.3): Hemat langsung pindah, Normal dan Penuh 320ms.
  const opsiPan = hemat ? { animate: false } : { duration: 0.32, easeLinearity: 0.25 };
  const GESER_MINIMUM = 48; // 10.1: kalau geser kurang dari 48, pan dilewati
  const layarL3 = window.matchMedia("(max-height: 607px)"); // sama dengan L3 di style.css (20.2)
  // Landscape HP (20.5): detail gunung jadi panel di kiri. Sama dengan blok landscape di style.css.
  const layarLandscape = window.matchMedia("(max-height: 479px) and (orientation: landscape) and (max-width: 1023.98px)");
  const TEPI_LANDSCAPE = 16; // jarak tepi dan jarak ke panel; bar fitur dan zoom sedang tersembunyi
  const elPlakat = document.querySelector(".plakat");
  // Pusat visual marker terpilih (40x32) ada 16 di atas titik jangkar (alas puncak).
  const PUSAT_VISUAL_TERPILIH = 16;

  // Gunung terpilih ke tengah area peta yang terlihat: antara bawah chip legenda dan atas sheet
  // ringkas (7.6), bukan tengah layar. lanjut() dipanggil setelah peta berhenti (sheet naik
  // sesudahnya, 10.1), atau langsung kalau tidak perlu digeser.
  function geserKeGunung(lapis, lanjut) {
    let sekali = () => {};
    if (lanjut) {
      let sudah = false;
      sekali = () => {
        if (sudah) return;
        sudah = true;
        lanjut();
      };
    }
    if (!terpilih) return sekali();
    const kotakPeta = peta.getContainer().getBoundingClientRect();
    // L3 (20.2): legenda dan zoom disembunyikan selama sheet terbuka, batas atas jadi bawah plakat (y 64).
    let batasAtas = kotakPeta.top;
    if (layarL3.matches) batasAtas = elPlakat.getBoundingClientRect().bottom;
    // Chip (bukan wadah): tinggi wadah masih berubah selama legenda menciut.
    else if (!elLegenda.hidden) batasAtas = elChipLegenda.getBoundingClientRect().bottom;
    const atas = batasAtas - kotakPeta.top;
    // Tanpa lapis (Detail di panel PC): batas bawah adalah atas bar fitur.
    let bawah = (lapis ? lapis.getBoundingClientRect().top : elBar.getBoundingClientRect().top) - kotakPeta.top;
    // PC: area peta ada di kanan panel (dari 440 sampai lebar dikurangi 24), bukan seluruh lebar.
    let kiri = panelTampil() ? Tampilan.PADDING_KIRI_PANEL : 0;
    const kanan = layarPc.matches ? Tampilan.TEPI_PC : 0;
    // Landscape HP: panel ada di kiri dan bar fitur tersembunyi, jadi area terlihat adalah kolom di kanan
    // panel, dari bawah plakat sampai 16 di atas strip. Titik tengah kolom itu, bukan tengah di atas panel.
    if (lapis && layarLandscape.matches) {
      kiri = lapis.getBoundingClientRect().right - kotakPeta.left + TEPI_LANDSCAPE;
      bawah = kotakPeta.height - TEPI_LANDSCAPE;
    }
    const tujuan = L.point(kiri + (kotakPeta.width - kiri - kanan) / 2, (atas + bawah) / 2);
    const titik = peta.latLngToContainerPoint([terpilih.gunung.lat, terpilih.gunung.lon]).subtract([0, PUSAT_VISUAL_TERPILIH]);
    const geser = titik.subtract(tujuan);
    if (geser.distanceTo(L.point(0, 0)) < GESER_MINIMUM) return sekali();
    if (lanjut) {
      peta.once("moveend", sekali);
      // Cadangan kalau moveend tidak datang (misalnya geser dipotong): sheet tetap naik.
      setTimeout(sekali, 640);
    }
    peta.panBy(geser, opsiPan);
  }

  // ---- Pita offline dan data lama (8.19) ----
  // Pita di atas bar fitur. Kondisi dihitung dari data simpanan di halaman ini dan
  // navigator.onLine. Di layar pendek (20.2, L4) pita disembunyikan selama sheet terbuka dan
  // isinya pindah ke papan status sheet (konteks.pita).
  let kondisiPitaSekarang = null;
  let payloadDariCache = false; // true kalau /api/gunung terakhir dijawab service worker dari cache
  const pita = window.Sheet.buatPita(document, () => muat());
  const elBar = document.querySelector(".bar-fitur");
  // Menu fitur HP (U14): redup saat diam. Disentuh membuatnya penuh, lalu redup lagi 3 detik setelah sentuhan terakhir.
  // Hover dan fokus diurus CSS (:hover, :focus-within).
  const JEDA_BAR_REDUP_MS = 3000;
  let timerBarRedup = null;
  function aktifkanBar() {
    elBar.setAttribute("data-aktif", "true");
    clearTimeout(timerBarRedup);
    timerBarRedup = setTimeout(() => elBar.removeAttribute("data-aktif"), JEDA_BAR_REDUP_MS);
  }
  elBar.addEventListener("pointerdown", aktifkanBar);
  elBar.parentNode.insertBefore(pita.akar, elBar);

  // Konteks yang dibaca sheet: waktu data dan kondisi pita.
  // Laporan aktivitas terakhir (/api/laporan-gunung), dimuat terpisah dari data gunung.
  // Sheet dan panel hanya menerima daftar, waktu WIB, dan kondisi basi (pita yang sama).
  let payloadLaporan = null;
  let laporanDariCache = false;
  let sedangMemuatLaporan = false;
  function konteksLaporan() {
    if (!payloadLaporan) return { daftar: null, waktuWib: null, kondisi: null };
    return {
      daftar: payloadLaporan.data,
      waktuWib: Gunung.formatWaktuWib(payloadLaporan.diambil_pada),
      kondisi: window.Sheet.kondisiPita({
        online: navigator.onLine,
        ada: true,
        diambilPada: payloadLaporan.diambil_pada,
        sekarangMs: Date.now(),
        dariCache: laporanDariCache,
      }),
    };
  }
  const konteksSheet = () => ({ waktuWib, pita: kondisiPitaSekarang, laporan: konteksLaporan(), jarak: kendaliJarak });

  function perbaruiPita() {
    const baru = payload
      ? window.Sheet.kondisiPita({
          online: navigator.onLine,
          ada: true,
          diambilPada: payload.diambil_pada,
          sekarangMs: Date.now(),
          dariCache: payloadDariCache,
        })
      : null;
    // Data lama saja (tanpa offline) tidak lagi punya pita melayang: pesan "Data mungkin tertinggal" dan tombol
    // Muat ulang sudah ada di pita data atas strip (U14). Kondisi "lama" tetap dikirim ke sheet (baris papan status).
    const tampilPita = baru === "lama" ? null : baru;
    pita.tampilkan(tampilPita, waktuWib);
    document.body.classList.toggle("ada-pita", tampilPita !== null);
    if (baru === kondisiPitaSekarang) return;
    kondisiPitaSekarang = baru;
    if (terpilih && kendaliSheet.terbuka() && kendaliSheet.gunungAktif()) {
      kendaliSheet.perbarui(terpilih.gunung, konteksSheet(), asalMarker(terpilih));
    }
    kendaliMenu.segarkanPijak();
  }
  // Teks pita bisa 3 baris di lebar 320 (tinggi 64). Sheet duduk di atas tinggi sebenarnya.
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(() => {
      const tinggi = pita.akar.offsetHeight;
      if (tinggi > 0) document.documentElement.style.setProperty("--tinggi-pita", tinggi + "px");
    }).observe(pita.akar);
  }
  window.addEventListener("online", perbaruiPita);
  window.addEventListener("offline", perbaruiPita);

  const toast = window.Sheet.pasangToast({ elemen: document.getElementById("toast") });
  kendaliSheet = window.Sheet.pasang({
    dokumen: document,
    akar: document.getElementById("sheet-gunung"),
    sebelumBuka: () => {
      kendaliMenu.tutupMenu(false);
      kendaliMenu.tutupSheet(false);
      legenda.tutup(false);
    },
    saatTutup: () => pilihMarker(null),
    // Layar pendek (20.2): bar, legenda, zoom, dan pita disembunyikan lewat CSS selama kelas ini ada.
    saatUbahBuka: (terbuka) => document.body.classList.toggle("gunung-terbuka", terbuka),
    geserPeta: geserKeGunung,
    bagikan: (g, konteks) => window.Sheet.bagikanStatus(navigator, g, konteks.waktuWib, toast.tampilkan),
    muatUlang: () => muat(),
  });

  // Kembangkan atau ciutkan kartu panel kiri. Hanya mengubah kelas, inert isi, dan atribut tombol:
  // peta tidak di-zoom atau di-fit ulang, dan ukuran peta tidak berubah, jadi invalidateSize tidak perlu.
  const elAreaPeta = document.querySelector(".area-peta");
  const elPanelIsi = document.getElementById("panel-isi");
  const elPanelCiut = document.getElementById("panel-ciut");
  const elPanelCariBuka = document.getElementById("panel-cari-buka");
  const elPanelCariInput = document.getElementById("panel-cari-input");
  function aturPanelTerbuka(terbuka) {
    panelTerbuka = terbuka;
    elAreaPeta.classList.toggle("panel-terbuka", terbuka);
    elPanelIsi.toggleAttribute("inert", !terbuka);
    elPanelCiut.setAttribute("aria-expanded", String(terbuka));
    elPanelCiut.setAttribute("aria-label", terbuka ? "Ciutkan panel gunung" : "Buka panel gunung");
  }
  elPanelCiut.addEventListener("click", () => aturPanelTerbuka(!panelTerbuka));

  // PC: selama legenda terbuka, kartu gunung disembunyikan dan inert (rencana dari panel.js). Keadaan kartu
  // (ciut atau terbuka, gulir, teks cari) tidak disentuh, jadi kembali persis saat legenda ditutup.
  const elPanelGunung = document.getElementById("panel-gunung");
  function aturKartuSaatLegenda(legendaTerbuka) {
    const rencana = window.Panel.rencanaKartuSaatLegenda({
      pc: layarPc.matches,
      legendaTerbuka,
      panelTerbuka,
      fokusDiKartu: elPanelGunung.contains(document.activeElement),
    });
    elAreaPeta.classList.toggle("legenda-terbuka", rencana.sembunyi);
    elPanelGunung.toggleAttribute("inert", rencana.inert);
    if (rencana.lepasFokus && document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  // Kotak cari (ciut): ketuk, Enter, atau spasi membuka kartu, lalu kolom Cari langsung difokus.
  elPanelCariBuka.addEventListener("click", () => {
    aturPanelTerbuka(true);
    elPanelCariInput.focus();
  });

  // penuhDulu: Detail langsung berbentuk penuh (dipakai setelah mode pilih titik, supaya jarak terlihat).
  function bukaGunung(t, penuhDulu = false) {
    // Selama mode pilih titik, ketuk marker gunung diabaikan.
    if (modePilih.aktif()) return;
    pilihMarker(t);
    if (layarPc.matches) {
      // PC (21.2): detail tampil di dalam panel kiri, bukan sheet. Menu dan legenda ditutup seperti saat sheet buka.
      kendaliMenu.tutupMenu(false);
      kendaliMenu.tutupSheet(false);
      legenda.tutup(false);
      aturPanelTerbuka(true); // kartu ciut mengembang dulu supaya fokus ke detail bisa masuk
      panel.tampilkanDetail(t.gunung);
      geserKeGunung(null, null);
      return;
    }
    kendaliSheet.buka(t.gunung, konteksSheet(), asalMarker(t));
    if (penuhDulu) kendaliSheet.bukaPenuh();
  }

  // Pilih baris di daftar (21.2): memakai bukaGunung yang sama dengan ketuk marker. Kalau marker
  // masih di dalam klaster (tidak ada di peta), peta diperbesar sampai klaster tidak aktif lagi,
  // supaya marker terpilih terlihat, lalu sheet dibuka.
  function pilihDariDaftar(g, penuh = false) {
    const t = titikGunung.find((x) => kunciGunung(x.gunung) === kunciGunung(g));
    if (!t) return;
    if (!lapisanMarker.hasLayer(t.marker) && peta.getZoom() <= ZOOM_KLASTER_MAKS) {
      peta.once("moveend", () => bukaGunung(t, penuh));
      peta.setView([t.gunung.lat, t.gunung.lon], ZOOM_KLASTER_MAKS + 1, { animate: animasiPeta });
      return;
    }
    bukaGunung(t, penuh);
  }

  panel = window.Panel.pasang({
    dokumen: document,
    input: elPanelCariInput,
    tombolHapus: document.getElementById("panel-cari-hapus"),
    daftar: document.getElementById("daftar-gunung"),
    kosong: document.getElementById("panel-kosong"),
    jumlah: document.getElementById("panel-jumlah"),
    saatPilih: (g) => pilihDariDaftar(g),
    akarPanel: document.getElementById("panel-gunung"),
    wadahGulir: document.querySelector(".panel-gulir"),
    wadahDetail: document.getElementById("panel-detail"),
    // Isi detail memakai pembuat isi sheet penuh (sheet.js), dengan baris atas "Daftar" dan Bagikan (tanpa tombol tutup).
    bangunDetail: (g, aksi) =>
      window.Sheet.buatIsiPenuh(
        document,
        g,
        konteksSheet(),
        { kembali: aksi.kembali, bagikan: () => window.Sheet.bagikanStatus(navigator, g, waktuWib, toast.tampilkan) },
        { panel: true }
      ),
    // Kembali ke Daftar melepas marker terpilih. Baris tetap ditandai sampai gunung lain dipilih.
    saatKembali: () => {
      if (!terpilih) return;
      aturTerpilih(terpilih, false);
      terpilih = null;
    },
    // Gulir smooth hanya kalau bukan Hemat dan bukan "kurangi gerakan".
    gerakHalus: () => animasiPeta,
    // Esc kedua (kata cari sudah kosong, bukan di Detail): kartu menciut, fokus ke kotak cari.
    saatCiut: () => {
      aturPanelTerbuka(false);
      elPanelCariBuka.focus();
    },
  });

  // Pencarian layar penuh (HP dan tablet, di bawah kondisi PC). Daftarnya panel.js instans kedua tanpa Detail,
  // awalan id "cari-hp-" supaya tidak ada id ganda. Memilih baris menutup layar lalu memakai pilihDariDaftar
  // yang sama dengan panel PC (berujung di bukaGunung, seperti ketuk marker).
  const elCariHp = document.getElementById("cari-hp");
  const elCariHpInput = document.getElementById("cari-hp-input");
  const elAplikasi = document.querySelector(".aplikasi");
  const cariHp = window.CariHp.pasang({
    dokumen: document,
    dialog: elCariHp,
    tombolBuka: document.getElementById("cari-hp-buka"),
    tombolTutup: document.getElementById("cari-hp-tutup"),
    input: elCariHpInput,
    fokusan: () => [...elCariHp.querySelectorAll("button, input")].filter((e) => !e.closest("[hidden]")),
    // Semua bagian halaman selain dialog (isi peta dan strip sumber) inert selama dialog terbuka.
    lainnya: () => [...elAreaPeta.children, ...[...elAplikasi.children].filter((e) => e !== elAreaPeta)],
    kataSekarang: () => panelHp.kataSekarang(),
    hapusKata: () => panelHp.hapusPencarian(),
    bolehBuka: () => !modePilih.aktif(),
    saatBuka: () => {
      kendaliMenu.tutupMenu(false);
      kendaliMenu.tutupSheet(false);
      legenda.tutup(false);
    },
  });
  const panelHp = window.Panel.pasang({
    dokumen: document,
    input: elCariHpInput,
    tombolHapus: document.getElementById("cari-hp-hapus"),
    daftar: document.getElementById("cari-hp-daftar"),
    kosong: document.getElementById("cari-hp-kosong"),
    jumlah: document.getElementById("cari-hp-jumlah"),
    awalanId: "cari-hp-",
    saatPilih: (g) => {
      cariHp.tutup(false); // fokus diambil sheet gunung
      pilihDariDaftar(g);
    },
    gerakHalus: () => animasiPeta,
  });

  // Lebar layar berpindah antara PC dan bukan PC: Detail di panel dan sheet tidak boleh terbuka sekaligus.
  layarPc.addEventListener("change", () => {
    aturKartuSaatLegenda(legenda.terbuka());
    if (layarPc.matches) {
      cariHp.tutup(false); // layar pencarian HP tidak ada di PC
      if (kendaliSheet.terbuka()) kendaliSheet.tutup(false);
    } else if (panel.detailTerbuka()) {
      panel.kembali({ fokus: false });
    }
  });

  // Ketuk peta di luar sheet menutup sheet (cadangan satu tangan, 5.5). Ketuk marker tidak
  // sampai ke peta (Leaflet), jadi ganti gunung tidak menutup sheet.
  // Selama mode pilih titik, ketukan pertama menetapkan titik dan tidak menutup sheet.
  peta.on("click", (e) => {
    if (modePilih.pilih(e.latlng.wrap().lat, e.latlng.wrap().lng)) return;
    if (kendaliSheet.terbuka()) kendaliSheet.tutup(true);
    // Panel Pijak terbuka: ketukan peta menaruh titik (titik manual yang sama).
    if (kendaliMenu.pijakTerbuka()) kendaliJarak.tetapkanManual(e.latlng.wrap().lat, e.latlng.wrap().lng);
  });

  // ---- Titik lokasi pengguna (M5) ----
  // Posisi hidup di memori (jarak.js); hanya titik manual yang disimpan di perangkat. Penanda digambar di layerGroup sendiri supaya tidak ikut
  // terhapus saat klaster digambar ulang, dan tidak pernah menggeser atau memperbesar peta.
  const lapisanLokasi = L.layerGroup().addTo(peta);
  const warnaGaris = getComputedStyle(document.documentElement).getPropertyValue("--warna-zaitun-900").trim() || "#1D2114";

  // Titik GPS: bulatan tanpa huruf. Titik manual: bulatan sama dengan huruf "M". Warna zaitun
  // dengan cincin putih (css .titik-lokasi), bukan warna level. Huruf lewat textContent.
  function ikonLokasi(asal) {
    const isi = document.createElement("span");
    isi.className = asal === "manual" ? "titik-lokasi titik-lokasi--manual t-angka" : "titik-lokasi";
    if (asal === "manual") isi.textContent = "M";
    return L.divIcon({ html: isi, className: "titik-lokasi-ikon", iconSize: [24, 24], iconAnchor: [12, 12], popupAnchor: [0, -12] });
  }

  // Tooltip: satu baris, tidak interaktif, di samping titik (hover di PC, ketuk di HP). Tidak pernah
  // terbuka sendiri. Tips dan tombol ada di popup (isiPopupLokasi).
  const OFFSET_TOOLTIP = [16, 0];
  // Ruang aman autoPan popup: bar fitur dan plakat di atas, sheet dan kontrol di bawah.
  const PADDING_POPUP_ATAS_KIRI = [16, 96];
  const PADDING_POPUP_BAWAH_KANAN = [16, 96];

  // Isi popup titik: DOM dengan textContent. GPS: tips dan "Pilih titik manual". Manual: "Ubah titik" dan "Pakai GPS".
  function isiPopupLokasi(gps) {
    const wadah = document.createElement("div");
    wadah.className = "lokasi-tips__isi";
    const judul = document.createElement("h2");
    judul.className = "lokasi-tips__judul t-kapital";
    judul.textContent = window.Jarak.TEKS.judulTitik;
    wadah.appendChild(judul);
    if (gps) {
      const tips = document.createElement("p");
      tips.className = "lokasi-tips__teks t-kecil";
      tips.textContent = window.Jarak.TEKS.tips;
      wadah.appendChild(tips);
    }
    const tombol = document.createElement("button");
    tombol.type = "button";
    tombol.className = "lokasi-tips__tombol tombol-sekunder dapat-ditekan t-kecil";
    tombol.textContent = gps ? window.Jarak.TEKS.pilihManual : window.Jarak.TEKS.ubahTitik;
    tombol.addEventListener("click", () => {
      peta.closePopup();
      if (!modePilih.aktif()) modePilih.mulai(null);
    });
    wadah.appendChild(tombol);
    if (!gps) {
      const tombolGps = document.createElement("button");
      tombolGps.type = "button";
      tombolGps.className = "lokasi-tips__tombol tombol-sekunder dapat-ditekan t-kecil";
      tombolGps.textContent = window.Jarak.TEKS.pakaiGps;
      tombolGps.addEventListener("click", () => {
        peta.closePopup();
        kendaliJarak.pakaiGps();
      });
      wadah.appendChild(tombolGps);
    }
    return wadah;
  }

  function gambarTitikLokasi(posisi, asal) {
    // Popup dan tooltip ikut ditutup saat titik diganti atau dihapus ("Hapus data saya").
    peta.closePopup();
    lapisanLokasi.eachLayer((l) => {
      if (typeof l.closeTooltip === "function") l.closeTooltip();
    });
    lapisanLokasi.clearLayers();
    if (!posisi) return;
    const gps = asal !== "manual";
    // Lingkaran akurasi hanya untuk titik GPS; halus dan tidak menangkap klik peta.
    if (gps && typeof posisi.akurasi === "number") {
      L.circle([posisi.lat, posisi.lon], {
        radius: posisi.akurasi,
        color: warnaGaris,
        weight: 1,
        opacity: 0.3,
        fillColor: warnaGaris,
        fillOpacity: 0.08,
        interactive: false,
      }).addTo(lapisanLokasi);
    }
    const nama = gps ? window.Jarak.TEKS.lokasiGps : window.Jarak.TEKS.asalManual;
    const penanda = L.marker([posisi.lat, posisi.lon], { icon: ikonLokasi(asal), keyboard: true })
      .bindTooltip(nama, {
        direction: "auto",
        offset: OFFSET_TOOLTIP,
        interactive: false,
        className: "tooltip-lokasi t-kecil",
      })
      .bindPopup(isiPopupLokasi(gps), {
        maxWidth: 240,
        minWidth: 0,
        className: "lokasi-tips",
        closeButton: false,
        autoPan: true,
        autoPanPaddingTopLeft: PADDING_POPUP_ATAS_KIRI,
        autoPanPaddingBottomRight: PADDING_POPUP_BAWAH_KANAN,
        closeOnEscapeKey: true,
        closeOnClick: true,
      })
      .addTo(lapisanLokasi);
    // Popup yang terbuka menggantikan tooltip.
    penanda.on("popupopen", () => penanda.closeTooltip());
    const elemen = penanda.getElement();
    if (elemen) elemen.setAttribute("aria-label", nama);
  }

  // Tombol "Lokasiku": satu permintaan lokasi lewat jarak.js. Berhasil: peta digeser (saatGeser).
  // Gagal atau ditolak: mode pilih titik (saatLokasiGagal).
  document.getElementById("lokasiku-tombol").addEventListener("click", () => {
    if (!modePilih.aktif()) kendaliJarak.lokasiku();
  });

  // Geser ke titik tanpa zoom berlebihan: zoom sekarang dipertahankan, minimal 11.
  function geserKeLokasi(posisi) {
    peta.setView([posisi.lat, posisi.lon], Math.max(peta.getZoom(), 11), { animate: animasiPeta });
  }

  // ---- Jawaban Kata Siapa di peta ----
  // Satu layerGroup di pane sendiri: di atas tile dan lapisan lain, di bawah penanda gunung, tidak menangkap ketukan.
  // Rencananya dihitung peta-kabar.js. Warna hanya dari token, tanpa warna level.
  const PANE_KABAR = "kabar";
  const paneKabar = peta.createPane(PANE_KABAR);
  paneKabar.style.zIndex = 450;
  paneKabar.style.pointerEvents = "none";
  const perenderKabar = L.svg({ pane: PANE_KABAR });
  const lapisanKabar = L.layerGroup().addTo(peta);
  const token = (nama) => getComputedStyle(document.documentElement).getPropertyValue(nama).trim();
  const GARIS_PUTUS_PX = 8;
  const LAMA_GARIS_MS = 400;
  const LAMA_GESER_S = 0.8;
  let gambarGarisNanti = null; // pendengar moveend yang belum jalan
  // Gunung yang tersebar se-Indonesia harus muat di sisa peta. Selama jawaban tampil, batas geser dan zoom
  // minimum dilonggarkan; bersihkanKabar mengembalikannya.
  let batasDilonggarkan = false;
  function longgarkanBatas(longgar) {
    if (longgar === batasDilonggarkan) return;
    batasDilonggarkan = longgar;
    peta.setMaxBounds(longgar ? null : BATAS_GESER); // null: tanpa batas
    peta.setMinZoom(longgar ? ZOOM_MIN - 1 : ZOOM_MIN);
  }

  function labelKabar(posisi, teks) {
    const isi = document.createElement("span");
    isi.className = "kabar-peta-label t-catatan";
    isi.textContent = teks;
    const ikon = L.divIcon({ html: isi, className: "kabar-peta-ikon", iconSize: [0, 0] });
    L.marker(posisi, { icon: ikon, pane: PANE_KABAR, interactive: false, keyboard: false }).addTo(lapisanKabar);
  }

  function titikKabar(posisi, jenis) {
    const isi = document.createElement("span");
    isi.className = "kabar-peta-titik kabar-peta-titik--" + jenis;
    const ikon = L.divIcon({ html: isi, className: "kabar-peta-ikon", iconSize: [0, 0] });
    L.marker(posisi, { icon: ikon, pane: PANE_KABAR, interactive: false, keyboard: false }).addTo(lapisanKabar);
  }

  // Garis putus-putus "tergambar": pola putus sepanjang garis lalu jeda, offset dijalankan ke nol. Sesudahnya
  // pola dikembalikan ke atribut Leaflet, supaya tetap benar setelah zoom.
  function animasikanGaris(garis) {
    const jalur = garis.getElement();
    if (!jalur || typeof jalur.animate !== "function") return;
    const panjang = Math.ceil(jalur.getTotalLength());
    if (!panjang) return;
    const pola = new Array(Math.ceil(panjang / (2 * GARIS_PUTUS_PX))).fill(GARIS_PUTUS_PX + " " + GARIS_PUTUS_PX);
    jalur.style.strokeDasharray = pola.join(" ") + " 0 " + panjang;
    const animasi = jalur.animate([{ strokeDashoffset: panjang }, { strokeDashoffset: 0 }], { duration: LAMA_GARIS_MS, easing: "ease-out" });
    animasi.onfinish = () => {
      jalur.style.strokeDasharray = "";
    };
  }

  function bersihkanKabar() {
    if (gambarGarisNanti) peta.off("moveend", gambarGarisNanti);
    gambarGarisNanti = null;
    lapisanKabar.clearLayers();
    longgarkanBatas(false);
  }

  // geser false: gambar saja, posisi dan zoom peta tidak diubah.
  function gambarKabar(rencana, geser = true) {
    const sheet = document.getElementById(rencana.idSheet || "sheet-kata-siapa");
    if (sheet.hidden) return;
    const gelap = token("--warna-zaitun-900");
    const sedang = token("--warna-zaitun-700");
    for (const c of rencana.cincin) {
      L.circle(c.pusat || rencana.titik, { radius: c.km * 1000, pane: PANE_KABAR, renderer: perenderKabar, color: sedang, weight: 1, opacity: 0.8, fill: false, interactive: false }).addTo(lapisanKabar);
      labelKabar(c.posisiLabel, c.label);
    }
    const garis = rencana.ruas.map((r) =>
      L.polyline([r.dari, r.ke], { pane: PANE_KABAR, renderer: perenderKabar, color: gelap, weight: 2, dashArray: GARIS_PUTUS_PX + " " + GARIS_PUTUS_PX, interactive: false }).addTo(lapisanKabar)
    );
    for (const r of rencana.ruas) labelKabar(r.tengah, r.label);
    for (const t of rencana.tujuan || rencana.ruas.map((r) => r.ke)) titikKabar(t, "gunung");
    // Fasilitas (Pijak): garis ke penanda bernomor, tanpa label di garis supaya tidak bertumpuk.
    for (const f of rencana.fasilitas || []) {
      garis.push(L.polyline([rencana.titik, f.ke], { pane: PANE_KABAR, renderer: perenderKabar, color: sedang, weight: 2, dashArray: GARIS_PUTUS_PX + " " + GARIS_PUTUS_PX, interactive: false }).addTo(lapisanKabar));
      const isi = document.createElement("span");
      isi.className = "pijak-peta-nomor t-catatan";
      isi.textContent = String(f.nomor);
      L.marker(f.ke, { icon: L.divIcon({ html: isi, className: "kabar-peta-ikon", iconSize: [0, 0] }), pane: PANE_KABAR, interactive: false, keyboard: false }).addTo(lapisanKabar);
    }
    if (rencana.titik) titikKabar(rencana.titik, "pengguna");

    const plakat = document.querySelector(".plakat").getBoundingClientRect();
    const kotakPeta = peta.getContainer().getBoundingClientRect();
    const bawahKontrol = elLegenda.hidden ? plakat.bottom : Math.max(plakat.bottom, elChipLegenda.getBoundingClientRect().bottom);
    const kotakSheet = sheet.getBoundingClientRect();
    const p = window.PetaKabar.paddingSheet(kotakSheet, kotakPeta, bawahKontrol - kotakPeta.top + 16);
    // Pijak di HP: ruang di atas panel sempit, tetapi titik dan gunung terdekat tetap harus di bawah plakat.
    // Tambahan sampai 40 di bawah plakat karena ikon gunung menjulang di atas titiknya.
    const ruang = kotakSheet.top - bawahKontrol;
    if (rencana.idSheet === "sheet-pijak" && ruang >= 64 && kotakSheet.width > kotakPeta.width / 2) p.atas = bawahKontrol - kotakPeta.top + Math.min(40, ruang - 48);
    const opsi = { paddingTopLeft: [p.kiri, p.atas], paddingBottomRight: [p.kanan, p.bawah], maxZoom: rencana.zoomMaks };
    const gambarGaris = () => {
      gambarGarisNanti = null;
      if (!kurangiGerak) garis.forEach(animasikanGaris);
    };
    longgarkanBatas(true);
    if (!geser) return;
    // Pesan data di atas strip bisa muncul setelah peta dibuat: ukur ulang dulu, sebelum pendengar moveend dipasang.
    peta.invalidateSize({ pan: false });
    // Satu gunung yang sudah terlihat: zoom dan posisi peta tidak diubah.
    if (!rencana.titik && rencana.tujuan && rencana.tujuan.length === 1 && window.PetaKabar.sudahTerlihat(peta.latLngToContainerPoint(rencana.tujuan[0]), peta.getSize(), p)) return;
    gambarGarisNanti = gambarGaris;
    peta.once("moveend", gambarGaris);
    peta.fitBounds(rencana.batas, Object.assign({ animate: animasiPeta, duration: LAMA_GESER_S }, opsi));
  }

  // ---- Lapisan Pijak di peta ----
  // Garis dan cincin memakai penggambar yang sama dengan Kata Siapa. Digambar ulang hanya kalau rencananya berubah.
  // Peta disesuaikan saat panel dibuka, titik diganti, atau hasil fasilitas datang. Data yang diperbarui tidak menggeser
  // apa pun, dan geseran yang masih ditunda batal kalau pengguna sudah menggeser atau memperbesar peta sendiri.
  let kunciPijak = "";
  let sasaranPijak = "";
  let perluGeser = false;
  let tundaPijak = null;
  // Hanya gerakan pengguna. "zoomstart" tidak dipakai: animasi zoom awal Leaflet memicunya belakangan.
  const batalGeserPijak = () => {
    perluGeser = false;
  };
  peta.on("dragstart", batalGeserPijak);
  peta.getContainer().addEventListener("wheel", batalGeserPijak, { passive: true });
  peta.getContainer().addEventListener("touchstart", (e) => {
    if (e.touches.length > 1) batalGeserPijak(); // cubit
  }, { passive: true });
  for (const id of ["zoom-masuk", "zoom-keluar"]) document.getElementById(id).addEventListener("click", batalGeserPijak);
  function gambarPijak(rencana) {
    clearTimeout(tundaPijak);
    const baru = rencana ? JSON.stringify(rencana) : "";
    if (baru === kunciPijak) return;
    kunciPijak = baru;
    bersihkanKabar();
    if (!rencana) {
      sasaranPijak = "";
      perluGeser = false;
      return;
    }
    const sasaran = String(rencana.titik) + "|" + String((rencana.fasilitas || []).map((f) => f.ke));
    if (sasaran !== sasaranPijak) perluGeser = true;
    sasaranPijak = sasaran;
    // Jeda yang sama dengan Kata Siapa: sheet selesai naik dulu, supaya ruang peta terukur benar. perluGeser baru
    // dilepas setelah benar-benar digambar: laporan yang datang dalam jeda ini tidak boleh membatalkan geseran.
    const jalankan = () => {
      // Leaflet diam-diam membuang fitBounds selagi animasi zoom lain berjalan (misalnya zoom awal di perangkat lambat).
      if (perluGeser && peta._animatingZoom) {
        tundaPijak = setTimeout(jalankan, 100);
        return;
      }
      gambarKabar(rencana, perluGeser);
      perluGeser = false;
    };
    tundaPijak = setTimeout(jalankan, window.PetaKabar.JEDA_MS);
  }

  const petaKabar = window.PetaKabar.buatPengatur({ gambar: gambarKabar, bersihkan: bersihkanKabar, saring: saringMarker });

  // Tampilan mode pilih titik: petunjuk di dekat atas peta dan kursor silang.
  const elPetunjuk = document.getElementById("petunjuk-titik");
  const elPetunjukTeks = document.getElementById("petunjuk-titik-teks");
  const elPetunjukBatal = document.getElementById("petunjuk-titik-batal");

  // true kalau mode pilih titik dibuka karena "Lokasiku" gagal (petunjuknya memuat alasan).
  let petunjukGagal = false;

  function tampilkanPetunjukPilih() {
    // HP dan tablet: sheet ditutup sementara. Di PC panel tetap tampil.
    kendaliSheet.tutup(false);
    peta.getContainer().classList.add("mode-pilih-titik");
    elPetunjukTeks.textContent = petunjukGagal ? window.Jarak.TEKS.petunjukGagal : "Ketuk peta untuk menandai lokasimu";
    petunjukGagal = false;
    elPetunjuk.hidden = false;
    elPetunjukBatal.focus();
  }

  // kunci: gunung yang Detailnya dibuka lagi (titik terpilih, Batal, atau Esc), null kalau tidak.
  function akhiriPetunjukPilih(kunci) {
    peta.getContainer().classList.remove("mode-pilih-titik");
    elPetunjukTeks.textContent = "";
    elPetunjuk.hidden = true;
    if (!kunci) return;
    const t = titikGunung.find((x) => kunciGunung(x.gunung) === kunci);
    if (t && !(layarPc.matches && panel.detailTerbuka())) bukaGunung(t, true);
  }

  elPetunjukBatal.addEventListener("click", () => modePilih.batal());

  // Lokasi otomatis ditunda: setelah tile peta selesai dimuat pertama kali, lewat idle (jarak.js).
  // Hanya kalau izin lokasi sudah "granted", minta satu kali. Lainnya tidak meminta apa pun.
  // Titik manual yang tersimpan dipulihkan lebih dulu dan lebih diutamakan: lokasi otomatis tidak dijadwalkan.
  if (!kendaliJarak.pulihkan()) {
    lapisanTile.once("load", () => {
      window.Jarak.jadwalkanOtomatis(kendaliJarak, navigator.permissions, {
        requestIdleCallback: window.requestIdleCallback ? window.requestIdleCallback.bind(window) : undefined,
        setTimeout: window.setTimeout.bind(window),
      });
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modePilih.aktif()) modePilih.batal();
  });


  function buatKlaster(butir) {
    const jumlah = butir.anggota.length;
    const klaster = L.marker([butir.lat, butir.lon], {
      icon: L.divIcon(
        Object.assign(
          { html: Tampilan.buatIsiKlaster(document, jumlah, butir.levelTertinggi), className: "klaster" },
          Tampilan.OPSI_IKON_KLASTER
        )
      ),
      zIndexOffset: window.Klaster.zIndexGunung(butir.levelTertinggi, false),
    });
    pasangLabel(klaster, window.Klaster.labelKlaster(jumlah, butir.levelTertinggi));
    // Ketuk (atau Enter): perbesar sampai semua anggota terlihat, padding sama dengan tampilan awal (5.3).
    // Kasus langka belum ditangani: anggota di titik yang sama tetap bertumpuk setelah zoom maksimum klaster.
    const batas = L.latLngBounds(butir.anggota.map((a) => [a.gunung.lat, a.gunung.lon]));
    klaster.on("click", () => {
      peta.fitBounds(batas, Object.assign({ animate: animasiPeta }, paddingAwal()));
    });
    return klaster;
  }

  function susunMarker() {
    if (titikGunung.length === 0) return;
    const tampil = window.PetaKabar.saringTitik(titikGunung, saringPeta, kunciGunung);
    const titik = tampil.map((t) => {
      const p = peta.latLngToLayerPoint([t.gunung.lat, t.gunung.lon]);
      return { id: t.id, gunung: t.gunung, x: p.x, y: p.y };
    });
    const susunan = window.Klaster.kelompokkan(titik, { sel: SEL_KLASTER, zoom: peta.getZoom(), zoomMaks: ZOOM_KLASTER_MAKS });
    const kunci = susunan.map(window.Klaster.kunciButir).join("|");
    if (kunci === kunciSusunan) return;
    kunciSusunan = kunci;

    // Urutan tambah = urutan DOM = urutan Tab: level tertinggi dulu, lalu nama A-Z.
    // Semua diisi ulang supaya urutan DOM selalu benar; marker yang tetap tampil dipakai ulang.
    const baru = susunan.map((b) => {
      if (b.jenis === "gunung") return titikGunung[b.id].marker;
      return klasterTampil.get(b.kunci) || buatKlaster(b);
    });
    klasterTampil.clear();
    susunan.forEach((b, i) => {
      if (b.jenis !== "gunung") klasterTampil.set(b.kunci, baru[i]);
    });
    for (const layer of isiPeta) {
      if (!baru.includes(layer)) lapisanMarker.removeLayer(layer);
    }
    for (const layer of baru) {
      if (lapisanMarker.hasLayer(layer)) {
        const e = layer.getElement();
        if (e && e.parentNode) e.parentNode.appendChild(e); // pindah ke belakang, urutan DOM ikut susunan
      } else {
        lapisanMarker.addLayer(layer);
        const e = pudarMasuk && !kurangiGerak && !hemat ? layer.getElement() : null;
        if (e && typeof e.animate === "function") e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: LAMA_PUDAR_MS, easing: "ease-out" });
      }
    }
    isiPeta = baru;
  }

  function saringMarker(daftar) {
    saringPeta = daftar ? new Set(daftar.map(kunciGunung)) : null;
    pudarMasuk = true;
    susunMarker();
    pudarMasuk = false;
  }
  peta.on("zoomend moveend", susunMarker);

  function gambarMarker(hasil) {
    lapisanMarker.clearLayers();
    klasterTampil.clear();
    isiPeta = [];
    kunciSusunan = "";
    const urut = hasil.gunung.slice().sort(window.Klaster.bandingkanGunung);
    titikGunung = urut.map((g, id) => {
      const t = { id, gunung: g, marker: null };
      t.marker = buatMarker(t);
      return t;
    });
    susunMarker();
  }

  // Data baru saat sheet terbuka: gunung yang sama dipilih lagi di marker baru dan isi sheet
  // memakai data serta waktu terbaru. Kalau gunungnya tidak ada lagi di data, sheet ditutup.
  function pilihUlangSetelahDataBaru(kunciLama) {
    const diPanel = panel.detailTerbuka();
    if (!kunciLama || (!diPanel && !kendaliSheet.terbuka())) return;
    const t = titikGunung.find((x) => kunciGunung(x.gunung) === kunciLama);
    if (!t) {
      if (diPanel) panel.kembali({ fokus: false });
      else kendaliSheet.tutup(false);
      return;
    }
    pilihMarker(t);
    if (diPanel) panel.perbaruiDetail(t.gunung);
    else kendaliSheet.perbarui(t.gunung, konteksSheet(), asalMarker(t));
  }

  function sesuaikanTampilan(hasil) {
    if (sudahMenyesuaikan || hasil.gunung.length === 0) return;
    sudahMenyesuaikan = true;
    const titik = hasil.gunung.map((g) => [g.lat, g.lon]);
    peta.setMinZoom(ZOOM_MIN_AWAL);
    peta.fitBounds(
      L.latLngBounds(titik),
      Object.assign({ maxZoom: 8, animate: !kurangiGerak }, paddingAwal())
    );
    peta.setMinZoom(ZOOM_MIN);
  }

  // Gambar ulang hanya kalau data baru. Sheet yang sedang terbuka tetap terbuka dengan isi baru.
  function tampilkanData(baru) {
    const berubah = !payload || payload.diambil_pada !== baru.diambil_pada;
    payload = baru;
    waktuWib = Gunung.formatWaktuWib(baru.diambil_pada);
    if (!berubah) return;

    const hasil = Gunung.prosesDaftar(baru.data);
    const kunciLama = terpilih ? kunciGunung(terpilih.gunung) : null;
    terpilih = null; // marker lama dibuang bersama datanya
    gambarMarker(hasil);
    panel.setData(hasil.gunung); // daftar dari data yang sama dengan marker, tanpa panggilan API baru
    panelHp.setData(hasil.gunung); // daftar pencarian HP: data yang sama
    pilihUlangSetelahDataBaru(kunciLama);
    kendaliMenu.segarkanKataSiapa();
    sesuaikanTampilan(hasil);
    kendaliMenu.segarkanPijak();

    // Isi chip dan popover diganti, elemennya tetap (fokus dan aria-expanded tidak hilang).
    Tampilan.kosongkan(elChipLegenda);
    elChipLegenda.appendChild(Tampilan.buatIsiChipLegenda(document, hasil.hitung));
    elChipLegenda.setAttribute("aria-label", Tampilan.labelChipLegenda(hasil.hitung));
    Tampilan.kosongkan(elDaftarLegenda);
    for (const li of Array.from(Tampilan.buatDaftarLegenda(document, hasil.hitung).children)) {
      elDaftarLegenda.appendChild(li);
    }
    elLegenda.hidden = false;

    Tampilan.kosongkan(elDilewati);
    const catatan = Tampilan.buatCatatanDilewati(document, hasil.dilewati);
    if (catatan) elDilewati.appendChild(catatan);
  }

  // Waktu di strip sumber. Data dari cache selalu diberi waktu dan tidak ditampilkan seolah terkini.
  // Pesan lain (galat, data tertinggal) ditaruh di #info-pesan di atas strip, supaya tinggi strip tetap.
  function perbaruiBilahInfo() {
    perbaruiPita();
    if (!payload) {
      if (keadaan === "kosong") {
        elWaktu.textContent = "tidak tersedia";
        tampilkanPesan("Server LOKA belum berhasil mengambil data dari MAGMA. Peta tetap bisa dipakai, data dicoba lagi otomatis.", true);
      } else if (keadaan === "gagal") {
        elWaktu.textContent = "tidak tersedia";
        tampilkanPesan("Tidak bisa menghubungi server LOKA. Dicoba lagi otomatis.", true);
      } else {
        elWaktu.textContent = "memuat waktu data";
        tampilkanPesan("");
      }
      return;
    }

    if (waktuWib) {
      // Kata pengantar hanya untuk pembaca layar (tersembunyi secara visual lewat .info-label).
      // Waktu dibungkus <time datetime> dengan nilai ISO dari data.
      Tampilan.kosongkan(elWaktu);
      elWaktu.appendChild(Tampilan.el(document, "span", "info-label", "Diambil dari MAGMA: "));
      const elTime = Tampilan.el(document, "time", "", waktuWib);
      elTime.setAttribute("datetime", new Date(payload.diambil_pada).toISOString());
      elWaktu.appendChild(elTime);
    } else {
      elWaktu.textContent = "tidak tersedia";
    }

    const pesan = [];
    if (keadaan !== "ok") {
      pesan.push("Gagal memperbarui dari server LOKA. Yang tampil adalah data terakhir yang berhasil dimuat.");
    }
    const usia = Gunung.usiaData(payload.diambil_pada, Date.now());
    if (usia && usia.tertinggal) {
      pesan.push("Data mungkin tertinggal, diambil " + Gunung.teksUmur(usia.menit) + ".");
    }
    tampilkanPesan(pesan.join(" "), true);
  }

  // Isi Detail yang sedang terbuka dibangun ulang dengan laporan terbaru.
  function segarkanDetailTerbuka() {
    kendaliMenu.segarkanKataSiapa();
    kendaliMenu.segarkanPijak();
    if (!terpilih) return;
    if (panel.detailTerbuka()) panel.perbaruiDetail(terpilih.gunung);
    else if (kendaliSheet.terbuka() && kendaliSheet.gunungAktif()) {
      kendaliSheet.perbarui(terpilih.gunung, konteksSheet(), asalMarker(terpilih));
    }
  }

  // Sama dengan muat(): satu panggilan sekali jalan, batas waktu, label cache dari service worker.
  // Gagal atau 503 tidak menghapus laporan lama; tampilan menandainya lewat kondisi basi.
  async function muatLaporan() {
    if (sedangMemuatLaporan) return;
    sedangMemuatLaporan = true;
    try {
      const opsi = { cache: "no-store", headers: { "X-Loka-Tier": tier } };
      if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) {
        opsi.signal = AbortSignal.timeout(hemat ? TIMEOUT_MS + 4000 : TIMEOUT_MS);
      }
      const res = await fetch("/api/laporan-gunung", opsi);
      if (!res.ok) return;
      const isi = await res.json();
      if (!balasanValid(isi)) return;
      laporanDariCache = res.headers.get("X-Loka-Sumber") === "cache";
      const berubah = !payloadLaporan || payloadLaporan.diambil_pada !== isi.diambil_pada;
      payloadLaporan = isi;
      if (berubah) segarkanDetailTerbuka();
    } catch {
      // Tidak ada laporan baru: yang lama (kalau ada) tetap dipakai.
    } finally {
      sedangMemuatLaporan = false;
    }
  }

  function balasanValid(isi) {
    return isi && typeof isi === "object" && Array.isArray(isi.data) && typeof isi.diambil_pada === "string";
  }

  async function muat() {
    if (sedangMemuat) return;
    sedangMemuat = true;
    try {
      // Header tier dibaca service worker untuk batas waktu API (8 detik, Hemat 12 detik, 19.7).
      // Batas waktu halaman diberi tambahan supaya service worker sempat memakai cache lebih dulu.
      const opsi = { cache: "no-store", headers: { "X-Loka-Tier": tier } };
      if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) {
        opsi.signal = AbortSignal.timeout(hemat ? TIMEOUT_MS + 4000 : TIMEOUT_MS);
      }
      const res = await fetch("/api/gunung", opsi);
      if (res.status === 503) {
        keadaan = payload ? "gagal" : "kosong";
      } else if (!res.ok) {
        throw new Error("status");
      } else {
        const isi = await res.json();
        if (!balasanValid(isi)) throw new Error("bentuk");
        keadaan = "ok";
        payloadDariCache = res.headers.get("X-Loka-Sumber") === "cache";
        tampilkanData(isi);
      }
    } catch {
      keadaan = "gagal";
    } finally {
      sedangMemuat = false;
      perbaruiBilahInfo();
      muatLaporan();
    }
  }

  async function siklus() {
    if (document.visibilityState === "visible") await muat();
    setTimeout(siklus, payload ? JEDA_MUAT_MS : JEDA_MUAT_KOSONG_MS);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") muat();
  });

  // ---- Rute klien ----
  // Alamat kanonik tiap fitur. "/" dan "/mdpl" sama-sama peta. Jalur lain tidak sampai ke sini:
  // server menjawab 404 atau redirect sendiri.
  const JALUR_FITUR = { mdpl: "/mdpl", "kata-siapa": "/kata-siapa", pijak: "/pijak" };
  function fiturDariJalur(jalur) {
    for (const id of Object.keys(JALUR_FITUR)) {
      if (JALUR_FITUR[id] === jalur) return id;
    }
    return "mdpl";
  }
  // Segmen yang disorot mengikuti rute. Fitur Segera membuka sheet Segera, MDPL menutupnya.
  function sorotSegmen(id) {
    const segmenSemua = Array.from(document.querySelectorAll(".bar-fitur__segmen"));
    const status = window.Menu.statusSegmen(id, segmenSemua.map((b) => b.getAttribute("data-fitur")));
    segmenSemua.forEach((b, i) => {
      if (status[i].aktif) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
  }
  // Dari popstate alamat sudah benar (dibaca dari riwayat), jadi tidak boleh diganti lagi.
  let dariRiwayat = false;
  // Dipanggil menu.js tiap sheet Segera tertutup: sorot MDPL, lalu alamat jadi /mdpl tanpa riwayat baru.
  function selaraskanSetelahTutupSegera() {
    const rencana = window.Menu.rencanaTutupSegera(window.location.pathname);
    sorotSegmen(rencana.id);
    if (rencana.ganti && !dariRiwayat) window.history.replaceState({ fitur: rencana.id }, "", rencana.jalur);
  }
  function terapkanRute(id) {
    sorotSegmen(id);
    const segmen = document.querySelector('.bar-fitur__segmen[data-fitur="' + id + '"]');
    dariRiwayat = true;
    try {
      if (id === "mdpl") kendaliMenu.tutupSheet(false);
      else if (segmen) kendaliMenu.bukaFitur(id, segmen);
    } finally {
      dariRiwayat = false;
    }
  }
  // Ketuk segmen: sorot dan tambah riwayat ke jalur kanoniknya (sheet Segera dibuka oleh menu.js).
  for (const b of document.querySelectorAll(".bar-fitur__segmen")) {
    b.addEventListener("click", () => {
      const id = b.getAttribute("data-fitur");
      const jalur = JALUR_FITUR[id];
      if (!jalur) return;
      sorotSegmen(id);
      // Alamat dulu, baru sheet ditutup: kalau urutannya terbalik, penutupan mengganti alamat lama dan riwayatnya ganda.
      if (window.location.pathname !== jalur) window.history.pushState({ fitur: id }, "", jalur);
      if (id === "mdpl") kendaliMenu.tutupSheet(false);
    });
  }
  // Tombol Back dan Forward.
  window.addEventListener("popstate", () => terapkanRute(fiturDariJalur(window.location.pathname)));
  // Saat mulai: baca jalur sekarang.
  terapkanRute(fiturDariJalur(window.location.pathname));

  perbaruiBilahInfo();
  siklus();
})();
