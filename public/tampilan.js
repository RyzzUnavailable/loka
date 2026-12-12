// LOKA - pembangun elemen tampilan (marker, popup, legenda, catatan).
//
// ATURAN KERAS: semua teks dari API ditulis lewat createElement dan
// textContent. Dilarang memakai innerHTML, outerHTML, insertAdjacentHTML,
// atau document.write (dijaga oleh tes). Parameter "dokumen" diberikan dari luar
// supaya bisa dites dengan DOM palsu di Node.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./gunung"));
  else akar.Tampilan = pabrik(akar.Gunung);
})(typeof self !== "undefined" ? self : this, function (Gunung) {
  const BATAS_DAFTAR_DILEWATI = 50;
  const TEKS_ALASAN = {
    koordinat: "koordinat tidak valid",
    level: "level tidak dikenal",
    bentuk: "bentuk data tidak dikenal",
  };

  // Buat elemen dengan kelas dan teks (teks selalu lewat textContent).
  function el(dokumen, tag, kelas, teks) {
    const e = dokumen.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks !== undefined) e.textContent = teks;
    return e;
  }

  function kosongkan(induk) {
    while (induk.firstChild) induk.removeChild(induk.firstChild);
  }

  // Lingkaran angka level. Warna dari kelas CSS, angka selalu tertulis.
  function buatPenanda(dokumen, level, kecil) {
    return el(dokumen, "span", "penanda penanda-" + level + " t-angka" + (kecil ? " penanda-kecil" : ""), String(level));
  }

  function tambahBaris(dokumen, dl, label, nilai) {
    dl.appendChild(el(dokumen, "dt", "t-kecil", label));
    const dd = el(dokumen, "dd", "t-isi-tebal");
    if (typeof nilai === "string") dd.textContent = nilai;
    else dd.appendChild(nilai);
    dl.appendChild(dd);
  }

  // Isi popup satu gunung. konteks: { waktuWib: string | null }
  function buatPopup(dokumen, gunung, konteks) {
    const akar = el(dokumen, "div", "popup");
    akar.appendChild(el(dokumen, "h2", "popup-nama t-judul", gunung.nama));

    const dl = el(dokumen, "dl", "popup-rinci");
    tambahBaris(dokumen, dl, "Kabupaten", gunung.kabupaten);
    tambahBaris(dokumen, dl, "Provinsi", gunung.provinsi);
    tambahBaris(dokumen, dl, "Elevasi", Gunung.teksElevasi(gunung.elevasi));

    const status = el(dokumen, "span", "popup-status");
    status.appendChild(buatPenanda(dokumen, gunung.level, true));
    status.appendChild(el(dokumen, "span", "popup-status-teks", Gunung.labelLevel(gunung.level)));
    tambahBaris(dokumen, dl, "Status", status);
    akar.appendChild(dl);

    const waktu = konteks && konteks.waktuWib ? konteks.waktuWib : "tidak diketahui";
    akar.appendChild(
      el(
        dokumen,
        "p",
        "popup-sumber t-catatan",
        "Sumber: MAGMA Indonesia, PVMBG. Diambil: " + waktu + ". Bukan kanal peringatan resmi PVMBG."
      )
    );
    return akar;
  }

  // ---- Legenda (DESIGN v1.1, 8.4 dan 8.5) ----
  // Semua teks level diambil dari Gunung.labelLevel ("Level I (Normal)"), tidak ada nama baru.
  // Angka romawi = kata kedua label ("Level I (Normal)" jadi "I"). Level dengan jumlah 0 tetap
  // tampil dengan warna penuh supaya skala level selalu utuh (8.4).

  function jumlahLevel(hitung, level) {
    return hitung && hitung[level] ? hitung[level] : 0;
  }

  function romawiLevel(level) {
    return Gunung.labelLevel(level).split(" ")[1];
  }

  const NS_SVG = "http://www.w3.org/2000/svg";

  // Chevron (ke bawah di chip, ke atas di tombol tutup). Ikon dekoratif, aria-hidden.
  function buatChevron(dokumen, kelas, ukuran, arah) {
    const svg = dokumen.createElementNS(NS_SVG, "svg");
    svg.setAttribute("class", kelas);
    svg.setAttribute("width", String(ukuran));
    svg.setAttribute("height", String(ukuran));
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const p = dokumen.createElementNS(NS_SVG, "path");
    p.setAttribute("d", arah === "atas" ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6");
    svg.appendChild(p);
    return svg;
  }

  // Isi chip legenda tertutup (8.4): label "Level", empat tile "I 42", chevron.
  // Semua isi visual aria-hidden; pembaca layar mendengar aria-label chip (labelChipLegenda).
  function buatIsiChipLegenda(dokumen, hitung) {
    const akar = el(dokumen, "span", "legenda__isi");
    akar.setAttribute("aria-hidden", "true");
    // Ditulis "Level"; .t-kapital yang membuatnya huruf besar.
    akar.appendChild(el(dokumen, "span", "legenda__label t-kapital", "Level"));
    for (const level of Gunung.DAFTAR_LEVEL) {
      const tile = el(dokumen, "span", "legenda__tile legenda__tile--" + level);
      tile.appendChild(el(dokumen, "span", "legenda__romawi t-angka", romawiLevel(level)));
      tile.appendChild(el(dokumen, "span", "legenda__jumlah-tile t-catatan-tebal", String(jumlahLevel(hitung, level))));
      akar.appendChild(tile);
    }
    akar.appendChild(buatChevron(dokumen, "legenda__chevron", 16, "bawah"));
    return akar;
  }

  // aria-label chip (11.2): "Legenda level. Level I Normal 42 gunung, ... Ketuk untuk detail."
  // Tanda kurung dari label dibuang supaya enak dibacakan, kata-katanya tetap sama.
  function labelChipLegenda(hitung) {
    const bagian = Gunung.DAFTAR_LEVEL.map(
      (level) => Gunung.labelLevel(level).replace(/[()]/g, "") + " " + jumlahLevel(hitung, level) + " gunung"
    );
    return "Legenda level. " + bagian.join(", ") + ". Ketuk untuk detail.";
  }

  // Daftar di legenda terbuka (8.5): tile romawi 32, label utuh persis seperti MAGMA, jumlah.
  // Baris tidak bisa diketuk (info saja).
  function buatDaftarLegenda(dokumen, hitung) {
    const ul = el(dokumen, "ul", "legenda__daftar");
    for (const level of Gunung.DAFTAR_LEVEL) {
      const li = el(dokumen, "li", "legenda__baris");
      const tile = el(dokumen, "span", "legenda__tile legenda__tile--baris legenda__tile--" + level + " t-angka", romawiLevel(level));
      tile.setAttribute("aria-hidden", "true");
      li.appendChild(tile);
      li.appendChild(el(dokumen, "span", "legenda__nama t-label", Gunung.labelLevel(level)));
      li.appendChild(el(dokumen, "span", "legenda__jumlah t-catatan", jumlahLevel(hitung, level) + " gunung"));
      ul.appendChild(li);
    }
    return ul;
  }

  // Catatan gunung yang tidak ditampilkan. null kalau semuanya tampil.
  function buatCatatanDilewati(dokumen, dilewati) {
    const ringkas = Gunung.ringkasDilewati(dilewati);
    if (!ringkas) return null;
    const akar = el(dokumen, "details", "catatan-dilewati");
    akar.appendChild(el(dokumen, "summary", "", ringkas));
    const daftar = el(dokumen, "ul", "");
    for (const d of dilewati.slice(0, BATAS_DAFTAR_DILEWATI)) {
      daftar.appendChild(el(dokumen, "li", "", d.nama + " (" + TEKS_ALASAN[d.alasan] + ")"));
    }
    if (dilewati.length > BATAS_DAFTAR_DILEWATI) {
      daftar.appendChild(el(dokumen, "li", "", "dan " + (dilewati.length - BATAS_DAFTAR_DILEWATI) + " lainnya"));
    }
    akar.appendChild(daftar);
    return akar;
  }

  // Jarak aman popup dari tepi peta saat peta bergeser otomatis (px).
  // Margin tepi layar seragam: 8px di HP, 16px di PC.
  // Layar lebar: legenda tetap tampil di atas, jadi ruang atas lebih besar.
  // Layar sempit: legenda disembunyikan selama popup terbuka, hanya tersisa nama LOKA.
  // Sisi kanan disisakan untuk tombol zoom: margin + 48 + margin (64 di HP, 80 di PC).
  function paddingPopup(layarLebar) {
    const tepi = layarLebar ? 16 : 8;
    return {
      autoPanPaddingTopLeft: [tepi, layarLebar ? 128 : 56],
      autoPanPaddingBottomRight: [tepi + 48 + tepi, 16],
    };
  }

  // Jarak aman untuk tampilan awal peta (fitBounds), supaya gunung paling utara
  // tidak tertutup plakat, chip legenda, dan zoom (DESIGN v1.1, 5.3).
  // Atas HP: tepi 16 + plakat 48 + jarak 8 + chip legenda 48 + jarak 16 = 136.
  // Layar lebar (768+): tepi 24 + 48 + 8 + 48 + 16 = 144. Zoom (tepi + 96) berakhir lebih
  // tinggi dari chip, jadi sudah tercakup.
  // Bawah: bar fitur (8.6) menutup peta. HP: jarak tepi 16 + bar 64 + jarak 16 = 96.
  // Layar lebar (768+): jarak tepi 24 + bar 64 + jarak 16 = 104.
  function paddingTampilanAwal(layarLebar) {
    return {
      paddingTopLeft: [16, layarLebar ? 144 : 136],
      paddingBottomRight: [16, layarLebar ? 104 : 96],
    };
  }

  // ---- Marker puncak dan klaster (DESIGN v1.1, 7.4 dan 7.5) ----
  // Kotak sentuh Leaflet (iconSize) 48x48, visual di tengahnya. Titik jangkar = tengah alas puncak:
  // normal visual 32x24 di y 12..36 (jangkar y 36), terpilih 40x32 di y 8..40 (jangkar y 40).
  // popupAnchor relatif ke jangkar: ujung popup di puncak visual.
  const OPSI_IKON_MARKER = { iconSize: [48, 48], iconAnchor: [24, 36], popupAnchor: [0, -24] };
  const OPSI_IKON_MARKER_TERPILIH = { iconSize: [48, 48], iconAnchor: [24, 40], popupAnchor: [0, -32] };
  // Klaster: kotak sentuh 64x48, visual 56x32 di tengah, jangkar di tengah.
  const OPSI_IKON_KLASTER = { iconSize: [64, 48], iconAnchor: [32, 24] };

  // Path puncak dengan takik kawah, persis 7.4 (viewBox 0 0 32 24, koordinat bagian dalam ikon, E3).
  const PATH_PUNCAK = "M1 23 L12 1 H14 L16 4 L18 1 H20 L31 23 Z";

  function kelasMarker(level, terpilih) {
    return "marker-gunung marker-gunung--level-" + level + (terpilih ? " marker-gunung--terpilih" : "");
  }

  // Isi marker: SVG puncak + angka romawi level. Warna isi dan teks dari kelas level di CSS
  // (token --warna-level-N-latar dan -teks). Dekoratif: label ada di aria-label kotak sentuh.
  function buatIsiMarkerGunung(dokumen, level) {
    const svg = dokumen.createElementNS(NS_SVG, "svg");
    svg.setAttribute("class", "marker-gunung__ikon");
    svg.setAttribute("viewBox", "0 0 32 24");
    // Saat terpilih (40x32) bentuk tetap proporsional dan alasnya tetap di bawah (di jangkar).
    svg.setAttribute("preserveAspectRatio", "xMidYMax meet");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const p = dokumen.createElementNS(NS_SVG, "path");
    p.setAttribute("class", "marker-gunung__bentuk");
    p.setAttribute("d", PATH_PUNCAK);
    p.setAttribute("stroke-width", "2");
    p.setAttribute("stroke-linejoin", "round");
    svg.appendChild(p);
    const t = dokumen.createElementNS(NS_SVG, "text");
    t.setAttribute("class", "marker-gunung__romawi t-angka");
    t.setAttribute("x", "16");
    t.setAttribute("y", "20");
    t.setAttribute("text-anchor", "middle");
    t.textContent = romawiLevel(level);
    svg.appendChild(t);
    return svg;
  }

  // Isi klaster: tile 32x32 warna level tertinggi + romawi, lalu kotak 24x32 berisi jumlah anggota.
  // Hanya ringkasan data. Dekoratif: label ada di aria-label kotak sentuh (Klaster.labelKlaster).
  function buatIsiKlaster(dokumen, jumlah, levelTertinggi) {
    const akar = el(dokumen, "span", "klaster__isi");
    akar.setAttribute("aria-hidden", "true");
    akar.appendChild(el(dokumen, "span", "klaster__tile klaster__tile--level-" + levelTertinggi + " t-angka", romawiLevel(levelTertinggi)));
    akar.appendChild(el(dokumen, "span", "klaster__jumlah t-angka", String(jumlah)));
    return akar;
  }

  return {
    OPSI_IKON_MARKER,
    OPSI_IKON_MARKER_TERPILIH,
    OPSI_IKON_KLASTER,
    PATH_PUNCAK,
    kelasMarker,
    buatIsiMarkerGunung,
    buatIsiKlaster,
    romawiLevel,
    el,
    kosongkan,
    buatPenanda,
    buatPopup,
    buatIsiChipLegenda,
    labelChipLegenda,
    buatDaftarLegenda,
    buatCatatanDilewati,
    paddingPopup,
    paddingTampilanAwal,
  };
});
