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
  const elDilewati = document.getElementById("info-dilewati");
  const elLegenda = document.getElementById("legenda");
  const elChipLegenda = document.getElementById("legenda-chip");
  const elDaftarLegenda = document.getElementById("legenda-daftar");

  // Legenda terbuka dan menu atau sheet tidak boleh tampil bersamaan. Menu yang terbuka
  // menutup legenda (lewat saatUbah); legenda yang dibuka menutup menu dan sheet.
  let legenda = null;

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
    segmenFitur: Array.from(document.querySelectorAll(".bar-fitur__segmen")),
    // Di layar sempit legenda disembunyikan (lewat CSS) selama menu terbuka.
    saatUbah: (terbuka) => {
      document.body.classList.toggle("menu-terbuka", terbuka);
      if (terbuka && legenda) legenda.tutup(false);
    },
  });

  // Legenda chip dan popover (8.4, 8.5). Perilaku di kontrol.js.
  legenda = window.Kontrol.pasangLegenda({
    dokumen: document,
    chip: elChipLegenda,
    panel: document.getElementById("legenda-panel"),
    scrim: document.getElementById("legenda-scrim"),
    tutupTombol: document.getElementById("legenda-tutup"),
    sebelumBuka: () => {
      kendaliMenu.tutupMenu(false);
      kendaliMenu.tutupSheet(false);
    },
  });

  const JEDA_MUAT_MS = 60 * 1000; // ada data: perbarui tiap 60 detik
  const JEDA_MUAT_KOSONG_MS = 15 * 1000; // belum ada data: coba lebih sering
  const TIMEOUT_MS = 10 * 1000;
  const BATAS_INDONESIA = [[-11.5, 94.5], [6.5, 141.5]];

  function tampilkanPesan(teks) {
    elPesan.textContent = teks;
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
    // Zoom 4 sampai 16 (7.2): di atas 16 jalan dan bangunan terlalu ramai untuk cek gunung.
    minZoom: 4,
    maxZoom: 16,
    // Indonesia dengan sedikit ruang. Semua gunung harus di dalam batas ini (dites).
    maxBounds: [[-15, 90], [10, 145]],
    maxBoundsViscosity: 0.8,
  }).fitBounds(BATAS_INDONESIA);
  if (kurangiGerak) {
    // Geser otomatis popup (autoPan) memanggil panBy tanpa opsi, jadi dibuat tanpa animasi.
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
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    tileSize: 256,
    detectRetina: false,
    maxZoom: 16,
    updateWhenIdle: !penuh,
    updateWhenZooming: false,
    keepBuffer: hemat ? 1 : 2,
    errorTileUrl:
      "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22256%22 height=%22256%22%3E%3Crect width=%22256%22 height=%22256%22 fill=%22%23E9EDC9%22/%3E%3C/svg%3E",
  }).addTo(peta);
  const lapisanMarker = L.layerGroup().addTo(peta);

  // Popup tidak boleh mepet tepi atau tertutup legenda. Jarak aman bergantung lebar layar.
  const layarLebar = window.matchMedia("(min-width: 768px)");
  function opsiPopup() {
    // maxWidth adalah lebar ISI, dan Leaflet menambah 1px. Ditambah padding kartu 16px kiri dan
    // kanan, popup selebar 288px (255 + 1 + 32).
    return Object.assign({ maxWidth: 255, minWidth: 192 }, Tampilan.paddingPopup(layarLebar.matches));
  }
  if (layarLebar.addEventListener) {
    layarLebar.addEventListener("change", () => {
      // Hanya marker gunung yang punya popup (klaster tidak), termasuk yang sedang di dalam klaster.
      for (const t of titikGunung) Object.assign(t.marker.getPopup().options, Tampilan.paddingPopup(layarLebar.matches));
    });
  }

  // Di layar sempit, legenda disembunyikan (lewat CSS) selama popup terbuka.
  peta.on("popupopen", () => document.body.classList.add("popup-terbuka"));
  peta.on("popupclose", () => document.body.classList.remove("popup-terbuka"));

  // ---- Keadaan ----
  let payload = null; // balasan /api/gunung terakhir yang valid
  let waktuWib = null;
  let keadaan = "memuat"; // memuat | ok | kosong | gagal
  let sudahMenyesuaikan = false;
  let sedangMemuat = false;

  // ---- Marker puncak dan klaster grid (DESIGN v1.1, 7.4 dan 7.5) ----
  // Marker dibuat sekali per data. Setiap zoomend dan moveend semua gunung diproyeksikan ke
  // piksel, dikelompokkan per sel (Klaster.kelompokkan), lalu peta diisi ulang hanya kalau
  // susunannya berubah. Geser tanpa zoom tidak mengubah susunan, jadi popup tetap terbuka.
  const { SEL_KLASTER, ZOOM_KLASTER_MAKS } = window.Klaster.pengaturanTier(tier);
  let titikGunung = []; // [{ id, gunung, marker }], urut level tertinggi lalu nama A-Z
  let kunciSusunan = "";
  let isiPeta = []; // layer yang sedang ada di lapisanMarker, urut sama dengan DOM

  function ikonMarker(level, terpilih) {
    return L.divIcon(
      Object.assign(
        { html: Tampilan.buatIsiMarkerGunung(document, level), className: Tampilan.kelasMarker(level, terpilih) },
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

  function buatMarker(g) {
    const nama = g.nama + ", " + Gunung.labelLevel(g.level);
    const marker = L.marker([g.lat, g.lon], {
      icon: ikonMarker(g.level, false),
      title: nama,
      zIndexOffset: window.Klaster.zIndexGunung(g.level, false),
    });
    // Isi popup dibuat saat dibuka, jadi selalu memakai waktu terbaru.
    marker.bindPopup(() => Tampilan.buatPopup(document, g, { waktuWib }), opsiPopup());
    pasangLabel(marker, nama);
    // Keadaan terpilih (7.4) selama popup gunung ini terbuka. Ikon lama dipakai ulang oleh
    // Leaflet (elemen sama), jadi fokus keyboard dan aria-label tidak hilang.
    marker.on("popupopen", () => {
      marker.setIcon(ikonMarker(g.level, true)).setZIndexOffset(window.Klaster.zIndexGunung(g.level, true));
      marker.getPopup().update();
    });
    marker.on("popupclose", () => {
      marker.setIcon(ikonMarker(g.level, false)).setZIndexOffset(window.Klaster.zIndexGunung(g.level, false));
    });
    return marker;
  }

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
      peta.fitBounds(batas, Object.assign({ animate: animasiPeta }, Tampilan.paddingTampilanAwal(layarLebar.matches)));
    });
    return klaster;
  }

  function susunMarker() {
    if (titikGunung.length === 0) return;
    const titik = titikGunung.map((t) => {
      const p = peta.latLngToLayerPoint([t.gunung.lat, t.gunung.lon]);
      return { id: t.id, gunung: t.gunung, x: p.x, y: p.y };
    });
    const susunan = window.Klaster.kelompokkan(titik, { sel: SEL_KLASTER, zoom: peta.getZoom(), zoomMaks: ZOOM_KLASTER_MAKS });
    const kunci = susunan.map(window.Klaster.kunciButir).join("|");
    if (kunci === kunciSusunan) return;
    kunciSusunan = kunci;

    // Urutan tambah = urutan DOM = urutan Tab: level tertinggi dulu, lalu nama A-Z.
    // Semua diisi ulang supaya urutan DOM selalu benar; marker yang tetap tampil dipakai ulang.
    const baru = susunan.map((b) => (b.jenis === "gunung" ? titikGunung[b.id].marker : buatKlaster(b)));
    for (const layer of isiPeta) {
      if (!baru.includes(layer)) lapisanMarker.removeLayer(layer);
    }
    for (const layer of baru) {
      if (lapisanMarker.hasLayer(layer)) {
        const e = layer.getElement();
        if (e && e.parentNode) e.parentNode.appendChild(e); // pindah ke belakang, urutan DOM ikut susunan
      } else {
        lapisanMarker.addLayer(layer);
      }
    }
    isiPeta = baru;
  }
  peta.on("zoomend moveend", susunMarker);

  function gambarMarker(hasil) {
    lapisanMarker.clearLayers();
    isiPeta = [];
    kunciSusunan = "";
    const urut = hasil.gunung.slice().sort(window.Klaster.bandingkanGunung);
    titikGunung = urut.map((g, id) => ({ id, gunung: g, marker: buatMarker(g) }));
    susunMarker();
  }

  function sesuaikanTampilan(hasil) {
    if (sudahMenyesuaikan || hasil.gunung.length === 0) return;
    sudahMenyesuaikan = true;
    const titik = hasil.gunung.map((g) => [g.lat, g.lon]);
    peta.fitBounds(
      L.latLngBounds(titik),
      Object.assign({ maxZoom: 8, animate: !kurangiGerak }, Tampilan.paddingTampilanAwal(layarLebar.matches))
    );
  }

  // Gambar ulang hanya kalau data baru, supaya popup yang sedang terbuka tidak tertutup.
  function tampilkanData(baru) {
    const berubah = !payload || payload.diambil_pada !== baru.diambil_pada;
    payload = baru;
    waktuWib = Gunung.formatWaktuWib(baru.diambil_pada);
    if (!berubah) return;

    const hasil = Gunung.prosesDaftar(baru.data);
    gambarMarker(hasil);
    sesuaikanTampilan(hasil);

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
    if (!payload) {
      if (keadaan === "kosong") {
        elWaktu.textContent = "tidak tersedia";
        tampilkanPesan("Server LOKA belum berhasil mengambil data dari MAGMA. Peta tetap bisa dipakai, data dicoba lagi otomatis.");
      } else if (keadaan === "gagal") {
        elWaktu.textContent = "tidak tersedia";
        tampilkanPesan("Tidak bisa menghubungi server LOKA. Dicoba lagi otomatis.");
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
      pesan.push("Data mungkin tertinggal, diambil " + usia.menit + " menit lalu.");
    }
    tampilkanPesan(pesan.join(" "));
  }

  function balasanValid(isi) {
    return isi && typeof isi === "object" && Array.isArray(isi.data) && typeof isi.diambil_pada === "string";
  }

  async function muat() {
    if (sedangMemuat) return;
    sedangMemuat = true;
    try {
      const opsi = { cache: "no-store" };
      if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) opsi.signal = AbortSignal.timeout(TIMEOUT_MS);
      const res = await fetch("/api/gunung", opsi);
      if (res.status === 503) {
        keadaan = payload ? "gagal" : "kosong";
      } else if (!res.ok) {
        throw new Error("status");
      } else {
        const isi = await res.json();
        if (!balasanValid(isi)) throw new Error("bentuk");
        keadaan = "ok";
        tampilkanData(isi);
      }
    } catch {
      keadaan = "gagal";
    } finally {
      sedangMemuat = false;
      perbaruiBilahInfo();
    }
  }

  async function siklus() {
    if (document.visibilityState === "visible") await muat();
    setTimeout(siklus, payload ? JEDA_MUAT_MS : JEDA_MUAT_KOSONG_MS);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") muat();
  });

  perbaruiBilahInfo();
  siklus();
})();
