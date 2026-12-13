// LOKA - menu utilitas (popover dari tombol hamburger di plakat atas), sheet "Sumber data
// dan lisensi", bar fitur, dan sheet Segera. DESIGN v1.1 bagian 8.1, 8.2, 7.7, 8.6, 8.9.
//
// Semua teks ditulis lewat createElement dan textContent (tanpa innerHTML, dijaga tes).
// Parameter "dokumen" diberikan dari luar supaya pembangun bisa dites di Node.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./tampilan"));
  else akar.Menu = pabrik(akar.Tampilan);
})(typeof self !== "undefined" ? self : this, function (Tampilan) {
  const el = Tampilan.el;
  const NS_SVG = "http://www.w3.org/2000/svg";

  // Tiga fitur LOKA, urutan sama dengan bar fitur di index.html (dikunci tes). Nama dipakai label
  // segmen dan judul sheet Segera, deskripsi jadi tagline di sheet Segera.
  const DAFTAR_FITUR = [
    { id: "mdpl", nama: "MDPL", subjudul: "Mendaki Dengan Perasaan Lega", deskripsi: "Lega karena tahu, bukan karena dijamin aman.", aktif: true },
    { id: "kata-siapa", nama: "Kata Siapa", subjudul: null, deskripsi: "Dari kata ke data.", aktif: false },
    { id: "pijak", nama: "Pijak", subjudul: null, deskripsi: "Bijak sebelum berpijak.", aktif: false },
  ];

  // Ikon 24 (stroke 2, ujung bulat). Satu ikon = daftar path SVG.
  const IKON = {
    info: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z", "M12 11v5", "M12 8h.01"],
    hapus: ["M4 7h16", "M10 11v6", "M14 11v6", "M6 7l1 13h10l1-13", "M9 7V4h6v3"],
    // X simetris di sekitar (12, 12): satu bentuk untuk semua tombol tutup (sama dengan ikon tutup di sheet.js).
    tutup: ["M6 6l12 12M18 6L6 18"],
  };

  // Isi menu, urutan di sini = urutan di layar. Item lain (Panduan, Tampilan, Lokasi dan
  // notifikasi, Hapus data saya, Cari gunung) ditambah di sini saat fiturnya ada. Bentuk:
  //   { id, label, ikon }              item biasa
  //   { id, label, ikon, nilai }       dengan nilai sekarang di kanan (misalnya "Otomatis")
  //   { pemisah: true }                garis pemisah (sebelum "Hapus data saya")
  const ITEM_UTILITAS = [
    { id: "lisensi", label: "Sumber data dan lisensi", ikon: "info" },
    { pemisah: true },
    { id: "hapus-data", label: "Hapus data saya", ikon: "hapus", bahaya: true },
  ];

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

  // Isi sheet lisensi. Mengembalikan { akar, fokusan }: fokusan = elemen yang bisa difokus,
  // berurutan, untuk trap fokus. Daftar diberi tabindex 0 supaya bisa digulir dengan papan ketik.
  function buatIsiLisensi(dokumen, daftar, tutup) {
    const akar = el(dokumen, "div", "sheet-isi");

    const kepala = el(dokumen, "div", "sheet-kepala");
    const judul = el(dokumen, "h2", "sheet-judul t-judul", "Sumber data dan lisensi");
    judul.setAttribute("id", "lisensi-judul");
    kepala.appendChild(judul);
    const tombolTutup = buatTombolTutup(dokumen, tutup);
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

  // Isi sheet Segera (8.9) untuk satu fitur dari DAFTAR_FITUR. Tinggi 240:
  // padding 16 + kepala 48 (SEGERA 16 di atas judul 32, tombol X 48 di kanan) + 8 + tagline 48
  // + 16 + catatan 24 + 16 + tombol 48 + padding 16.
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
    akar.appendChild(el(dokumen, "p", "segera-catatan t-kecil", "Untuk sekarang, pakai MDPL dulu."));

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
  // saatHapusData() dipanggil saat "Hapus data saya" dipilih (menu sudah tertutup).
  function pasang({ dokumen, tombol, menu, scrimMenu, sheet, scrimSheet, sheetSegera, dialogHapus, scrimDialog, segmenFitur = [], daftar = ITEM_UTILITAS, diPc = () => false, saatUbah, saatBukaSheet, saatHapusData }) {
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

    function tutupSheet(kembaliKeAsal) {
      if (!sheetAktif) return;
      const { wadah, asal, melekat } = sheetAktif;
      sheetAktif = null;
      wadah.hidden = true;
      scrimSheet.hidden = true;
      kosongkan(wadah);
      if (melekat) {
        wadah.setAttribute("aria-modal", "true");
        for (const b of tombolItem) aturAktif(b, false);
      }
      if (kembaliKeAsal) asal.focus();
    }

    // Satu jalan untuk semua sheet: tutup lapisan lain dulu, isi, tampilkan, fokus ke tombol tutup.
    // melekat: menu dibiarkan terbuka, tanpa scrim sheet (scrim menu yang menangkap ketuk di luar),
    // dan jendela tidak modal karena menu di sampingnya tetap bisa dipakai.
    function bukaSheet(wadah, isi, asal, melekat = false) {
      if (saatBukaSheet) saatBukaSheet();
      if (!melekat) tutupMenu(false);
      tutupSheet(false);
      kosongkan(wadah);
      wadah.appendChild(isi.akar);
      sheetAktif = { wadah, fokusan: isi.fokusan, asal, melekat };
      wadah.hidden = false;
      if (melekat) wadah.setAttribute("aria-modal", "false");
      else scrimSheet.hidden = false;
      isi.fokusan[0].focus();
    }

    // Di PC dengan menu terbuka: jendela menempel di samping menu, item "lisensi" ditandai, dan X
    // atau Esc mengembalikan fokus ke item itu. Selain itu: sheet biasa, fokus kembali ke hamburger.
    function bukaSheetLisensi() {
      const melekat = diPc() && menuTerbuka();
      const item = melekat ? tombolItem.find((b) => b.getAttribute("data-item") === "lisensi") : null;
      const isi = buatIsiLisensi(dokumen, DAFTAR_LISENSI, () => tutupSheet(true));
      bukaSheet(sheet, isi, item || tombol, !!item);
      if (item) for (const b of tombolItem) aturAktif(b, b === item);
    }

    function bukaSheetSegera(id, asal) {
      const fitur = DAFTAR_FITUR.find((f) => f.id === id);
      if (!fitur || fitur.aktif || !sheetSegera) return;
      bukaSheet(sheetSegera, buatIsiSegera(dokumen, fitur, () => tutupSheet(true)), asal);
    }

    // Memilih item selalu menutup menu dulu, lalu membuka isinya.
    function pilih(id) {
      // Di PC jendela lisensi membuka tanpa menutup menu (bukaSheetLisensi memutuskan sendiri).
      if (id === "hapus-data") return bukaDialogHapus();
      if (id === "lisensi" && diPc()) return bukaSheetLisensi();
      tutupMenu(false);
      if (id === "lisensi") bukaSheetLisensi();
      else tombol.focus();
    }

    // Hapus data saya: selalu lewat dialog konfirmasi. Menu tetap terbuka di belakang scrim dialog; Batal mengembalikan
    // fokus ke item menu, Hapus menutup semuanya lalu menjalankan saatHapusData (app.js menampilkan toast).
    function bukaDialogHapus() {
      if (!dialogHapus) {
        tutupMenu(false);
        tombol.focus();
        if (saatHapusData) saatHapusData();
        return;
      }
      const item = tombolItem.find((b) => b.getAttribute("data-item") === "hapus-data");
      const isi = buatIsiHapus(dokumen, { batal: () => tutupDialog(true), hapus: konfirmasiHapus });
      kosongkan(dialogHapus);
      dialogHapus.appendChild(isi.akar);
      dialogHapus.hidden = false;
      if (scrimDialog) scrimDialog.hidden = false;
      dialogAktif = { fokusan: isi.fokusan, asal: item || tombol };
      isi.fokusan[0].focus();
    }

    function tutupDialog(kembaliKeAsal) {
      if (!dialogAktif) return;
      const { asal } = dialogAktif;
      dialogAktif = null;
      dialogHapus.hidden = true;
      if (scrimDialog) scrimDialog.hidden = true;
      kosongkan(dialogHapus);
      if (kembaliKeAsal) asal.focus();
    }

    function konfirmasiHapus() {
      tutupDialog(false);
      tutupSheet(false);
      tutupMenu(false);
      tombol.focus();
      if (saatHapusData) saatHapusData();
    }

    function bukaMenu() {
      tutupSheet(false);
      kosongkan(menu);
      const isi = buatDaftarUtilitas(dokumen, daftar, pilih);
      menu.appendChild(isi.akar);
      tombolItem = isi.tombol;
      // Tombol hamburger (sekarang X) ikut dalam trap supaya menu bisa ditutup dari papan ketik.
      fokusMenu = [tombol, ...isi.tombol];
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
      b.addEventListener("click", () => bukaSheetSegera(id, b));
    }

    tombol.addEventListener("click", () => (menuTerbuka() ? tutupMenu(true) : bukaMenu()));
    scrimMenu.addEventListener("click", () => tutupMenu(true));
    scrimSheet.addEventListener("click", () => tutupSheet(true));
    if (scrimDialog) scrimDialog.addEventListener("click", () => tutupDialog(true));
    dokumen.addEventListener("keydown", (e) => {
      if (dialogAktif) {
        // Dialog modal menang atas menu dan sheet: Esc membatalkan, Tab berputar di dalamnya.
        if (e.key === "Escape") tutupDialog(true);
        else jebakFokus(dokumen, e, dialogAktif.fokusan);
        return;
      }
      if (e.key === "Escape") {
        if (sheetTerbuka()) tutupSheet(true);
        else tutupMenu(true);
      } else if (sheetTerbuka()) {
        // Jendela yang menempel pada menu tidak modal: Tab berputar di menu dan jendela sekaligus.
        const jebak = sheetAktif.melekat ? [...fokusMenu, ...sheetAktif.fokusan] : sheetAktif.fokusan;
        jebakFokus(dokumen, e, jebak);
      } else if (menuTerbuka()) {
        jebakFokus(dokumen, e, fokusMenu);
      }
    });

    return { bukaMenu, tutupMenu, menuTerbuka, bukaSheetLisensi, bukaSheetSegera, tutupSheet, sheetTerbuka, bukaDialogHapus, tutupDialog, dialogTerbuka: () => dialogAktif !== null };
  }

  return { DAFTAR_FITUR, ITEM_UTILITAS, DAFTAR_LISENSI, TEKS_HAPUS, buatDaftarUtilitas, buatIsiLisensi, buatIsiSegera, buatIsiHapus, pasang };
});
