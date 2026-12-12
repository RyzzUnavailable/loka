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

  function buatIsiMarker(dokumen, level) {
    return el(dokumen, "div", "penanda penanda-" + level + " t-angka", String(level));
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

  // Legenda: empat level, termasuk level yang tidak punya gunung (jumlah 0).
  // Isi tiap item: penanda, nama pendek (yang terlihat di layar < 960px, disembunyikan dari
  // pembaca layar), label utuh (terlihat di layar >= 960px, di bawah itu hanya untuk pembaca
  // layar), lalu jumlah. Pembaca layar selalu mendengar label utuh persis seperti MAGMA.
  function buatLegenda(dokumen, hitung) {
    const akar = el(dokumen, "div", "legenda");
    akar.setAttribute("role", "list");
    for (const level of Gunung.DAFTAR_LEVEL) {
      const jumlah = hitung && hitung[level] ? hitung[level] : 0;
      const item = el(dokumen, "div", "legenda-item t-label" + (jumlah === 0 ? " legenda-kosong" : ""));
      item.setAttribute("role", "listitem");
      item.appendChild(buatPenanda(dokumen, level, true));
      const pendek = el(dokumen, "span", "legenda-pendek", Gunung.namaPendek(level));
      pendek.setAttribute("aria-hidden", "true");
      item.appendChild(pendek);
      item.appendChild(el(dokumen, "span", "legenda-label", Gunung.labelLevel(level)));
      item.appendChild(el(dokumen, "span", "legenda-jumlah t-angka", String(jumlah)));
      akar.appendChild(item);
    }
    return akar;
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
  // tidak tertutup nama LOKA dan legenda. Legenda belum tersembunyi di sini
  // (tidak ada popup yang terbuka), jadi di layar sempit ruang atasnya lebih besar:
  // nama LOKA (8 + 48) + jarak 8 + legenda 2x2 (2 x 48 + 8 = 104) = 168, ditambah 8 = 176.
  // Layar lebar: 16 + 48 + jarak 8 + legenda 1 baris (48) = 120, dibulatkan 128.
  // Bawah: bar fitur (8.6) menutup peta. HP: jarak tepi 16 + bar 64 + jarak 16 = 96.
  // Layar lebar (768+): jarak tepi 24 + bar 64 + jarak 16 = 104.
  function paddingTampilanAwal(layarLebar) {
    return {
      paddingTopLeft: [16, layarLebar ? 128 : 176],
      paddingBottomRight: [16, layarLebar ? 104 : 96],
    };
  }

  // Penanda di peta mengecil (24px) saat zoom jauh, supaya angkanya tetap terbaca
  // ketika banyak gunung berdekatan. Dari zoom ini ke atas ukurannya penuh (32px).
  // Area ketuk tetap 48px. Warna level tidak berubah.
  const ZOOM_PENANDA_BESAR = 8;
  function penandaKecil(zoom) {
    return zoom < ZOOM_PENANDA_BESAR;
  }

  return {
    ZOOM_PENANDA_BESAR,
    penandaKecil,
    el,
    kosongkan,
    buatPenanda,
    buatIsiMarker,
    buatPopup,
    buatLegenda,
    buatCatatanDilewati,
    paddingPopup,
    paddingTampilanAwal,
  };
});
