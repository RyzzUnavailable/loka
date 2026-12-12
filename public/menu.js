// LOKA - menu utilitas (popover dari tombol hamburger di plakat atas) dan sheet "Sumber data
// dan lisensi". DESIGN v1.1 bagian 8.1, 8.2, 7.7.
//
// Semua teks ditulis lewat createElement dan textContent (tanpa innerHTML, dijaga tes).
// Parameter "dokumen" diberikan dari luar supaya pembangun bisa dites di Node.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./tampilan"));
  else akar.Menu = pabrik(akar.Tampilan);
})(typeof self !== "undefined" ? self : this, function (Tampilan) {
  const el = Tampilan.el;
  const NS_SVG = "http://www.w3.org/2000/svg";

  // Tiga fitur LOKA. Belum tampil di mana pun sejak menu jadi menu utilitas: dipakai bar fitur
  // (P0 langkah 8). Teksnya dikunci tes.
  const DAFTAR_FITUR = [
    { id: "mdpl", nama: "MDPL", subjudul: "Mendaki Dengan Perasaan Lega", deskripsi: "Lega karena tahu, bukan karena dijamin aman.", aktif: true },
    { id: "kata-siapa", nama: "Kata Siapa", subjudul: null, deskripsi: "Dengar kabar soal gunung? Cek data resminya.", aktif: false },
    { id: "pijak", nama: "Pijak", subjudul: null, deskripsi: "Cek lokasi sebelum kamu menetap.", aktif: false },
  ];

  // Ikon 24 (stroke 2, ujung bulat). Satu ikon = daftar path SVG.
  const IKON = {
    info: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z", "M12 11v5", "M12 8h.01"],
  };

  // Isi menu, urutan di sini = urutan di layar. Item lain (Panduan, Tampilan, Lokasi dan
  // notifikasi, Hapus data saya, Cari gunung) ditambah di sini saat fiturnya ada. Bentuk:
  //   { id, label, ikon }              item biasa
  //   { id, label, ikon, nilai }       dengan nilai sekarang di kanan (misalnya "Otomatis")
  //   { pemisah: true }                garis pemisah (sebelum "Hapus data saya")
  const ITEM_UTILITAS = [{ id: "lisensi", label: "Sumber data dan lisensi", ikon: "info" }];

  // Isi sheet "Sumber data dan lisensi". Nama, versi, dan lisensi diambil dari docs/KOMPONEN.md.
  const DAFTAR_LISENSI = [
    { nama: "MAGMA Indonesia, PVMBG", rinci: "Sumber data status gunung api." },
    { nama: "OpenStreetMap contributors", rinci: "Tile peta dasar. Lisensi data ODbL 1.0." },
    { nama: "Leaflet 1.9.4", rinci: "Pustaka peta. Lisensi BSD-2-Clause." },
    { nama: "Plus Jakarta Sans", rinci: "Font semua teks. SIL Open Font License 1.1." },
    { nama: "League Spartan", rinci: "Font tulisan LOKA. SIL Open Font License 1.1." },
    { nama: "Node.js", rinci: "Lingkungan server. Lisensi MIT." },
    { nama: "express 5.3.0", rinci: "Server web. Lisensi MIT." },
    { nama: "dotenv 18.0.10", rinci: "Pengaturan server. Lisensi BSD-2-Clause." },
    { nama: "64 paket turunan", rinci: "Dibawa express dan dotenv. Lisensi MIT, ISC, dan BSD-3-Clause. Daftar lengkap di docs/KOMPONEN.md." },
  ];

  function buatIkon(dokumen, nama) {
    const svg = dokumen.createElementNS(NS_SVG, "svg");
    // Di SVG, className bukan string biasa, jadi kelas dipasang lewat setAttribute.
    svg.setAttribute("class", "menu-utilitas-ikon");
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
      const b = el(dokumen, "button", "menu-utilitas-item dapat-ditekan");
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

  // Isi sheet lisensi. Mengembalikan { akar, fokusan }: fokusan = elemen yang bisa difokus,
  // berurutan, untuk trap fokus. Daftar diberi tabindex 0 supaya bisa digulir dengan papan ketik.
  function buatIsiLisensi(dokumen, daftar, tutup) {
    const akar = el(dokumen, "div", "sheet-isi");

    const kepala = el(dokumen, "div", "sheet-kepala");
    const judul = el(dokumen, "h2", "sheet-judul t-judul", "Sumber data dan lisensi");
    judul.setAttribute("id", "lisensi-judul");
    kepala.appendChild(judul);
    const tombolTutup = el(dokumen, "button", "sheet-tutup", "×");
    tombolTutup.setAttribute("type", "button");
    tombolTutup.setAttribute("aria-label", "Tutup");
    tombolTutup.addEventListener("click", tutup);
    kepala.appendChild(tombolTutup);
    akar.appendChild(kepala);

    const badan = el(dokumen, "div", "sheet-daftar");
    badan.setAttribute("tabindex", "0");
    badan.appendChild(el(dokumen, "p", "lisensi-penafian t-isi", "Bukan kanal peringatan resmi PVMBG"));
    const ul = el(dokumen, "ul", "lisensi-daftar");
    for (const k of daftar) {
      const li = el(dokumen, "li", "lisensi-item");
      li.appendChild(el(dokumen, "span", "lisensi-nama t-isi", k.nama));
      li.appendChild(el(dokumen, "span", "lisensi-rinci t-kecil", k.rinci));
      ul.appendChild(li);
    }
    badan.appendChild(ul);
    akar.appendChild(badan);
    return { akar, fokusan: [tombolTutup, badan] };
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

  // Pasang perilaku ke halaman.
  //   tombol     hamburger di plakat
  //   menu       <nav id="menu-utilitas">
  //   scrimMenu  scrim di bawah menu
  //   sheet      <div class="sheet"> untuk isi item (sekarang hanya lisensi)
  //   scrimSheet scrim di bawah sheet
  // saatUbah(terbuka) dikabari tiap menu membuka atau menutup.
  function pasang({ dokumen, tombol, menu, scrimMenu, sheet, scrimSheet, daftar = ITEM_UTILITAS, saatUbah }) {
    let fokusMenu = [];
    let fokusSheet = [];

    const menuTerbuka = () => !menu.hidden;
    const sheetTerbuka = () => !sheet.hidden;

    function kosongkan(wadah) {
      while (wadah.firstChild) wadah.removeChild(wadah.firstChild);
    }

    function tutupMenu(kembaliKeTombol) {
      if (!menuTerbuka()) return;
      menu.hidden = true;
      scrimMenu.hidden = true;
      tombol.setAttribute("aria-expanded", "false");
      if (saatUbah) saatUbah(false);
      if (kembaliKeTombol) tombol.focus();
    }

    function tutupSheet(kembaliKeTombol) {
      if (!sheetTerbuka()) return;
      sheet.hidden = true;
      scrimSheet.hidden = true;
      kosongkan(sheet);
      if (kembaliKeTombol) tombol.focus();
    }

    function bukaSheetLisensi() {
      const isi = buatIsiLisensi(dokumen, DAFTAR_LISENSI, () => tutupSheet(true));
      kosongkan(sheet);
      sheet.appendChild(isi.akar);
      fokusSheet = isi.fokusan;
      sheet.hidden = false;
      scrimSheet.hidden = false;
      fokusSheet[0].focus();
    }

    // Memilih item selalu menutup menu dulu, lalu membuka isinya.
    function pilih(id) {
      tutupMenu(false);
      if (id === "lisensi") bukaSheetLisensi();
      else tombol.focus();
    }

    function bukaMenu() {
      tutupSheet(false);
      kosongkan(menu);
      const isi = buatDaftarUtilitas(dokumen, daftar, pilih);
      menu.appendChild(isi.akar);
      // Tombol hamburger (sekarang X) ikut dalam trap supaya menu bisa ditutup dari papan ketik.
      fokusMenu = [tombol, ...isi.tombol];
      menu.hidden = false;
      scrimMenu.hidden = false;
      tombol.setAttribute("aria-expanded", "true");
      if (saatUbah) saatUbah(true);
      if (isi.tombol[0]) isi.tombol[0].focus();
    }

    tombol.addEventListener("click", () => (menuTerbuka() ? tutupMenu(true) : bukaMenu()));
    scrimMenu.addEventListener("click", () => tutupMenu(true));
    scrimSheet.addEventListener("click", () => tutupSheet(true));
    dokumen.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (sheetTerbuka()) tutupSheet(true);
        else tutupMenu(true);
      } else if (sheetTerbuka()) {
        jebakFokus(dokumen, e, fokusSheet);
      } else if (menuTerbuka()) {
        jebakFokus(dokumen, e, fokusMenu);
      }
    });

    return { bukaMenu, tutupMenu, menuTerbuka, bukaSheetLisensi, tutupSheet, sheetTerbuka };
  }

  return { DAFTAR_FITUR, ITEM_UTILITAS, DAFTAR_LISENSI, buatDaftarUtilitas, buatIsiLisensi, pasang };
});
