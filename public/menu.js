// LOKA - menu fitur: MDPL, Kata Siapa, Pijak.
//
// MDPL sudah aktif. Dua lainnya tampil dengan label "Segera" dan tidak bisa dibuka.
// Semua teks ditulis lewat createElement dan textContent (tanpa innerHTML, dijaga tes).
// Parameter "dokumen" diberikan dari luar supaya pembangun bisa dites di Node.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./tampilan"));
  else akar.Menu = pabrik(akar.Tampilan);
})(typeof self !== "undefined" ? self : this, function (Tampilan) {
  const el = Tampilan.el;

  // Urutan di sini = urutan di layar.
  const DAFTAR_MENU = [
    {
      id: "mdpl",
      nama: "MDPL",
      subjudul: "Mendaki Dengan Perasaan Lega",
      deskripsi: "Lega karena tahu, bukan karena dijamin aman.",
      aktif: true,
    },
    {
      id: "kata-siapa",
      nama: "Kata Siapa",
      subjudul: null,
      deskripsi: "Dengar kabar soal gunung? Cek data resminya.",
      aktif: false,
    },
    {
      id: "pijak",
      nama: "Pijak",
      subjudul: null,
      deskripsi: "Cek lokasi sebelum kamu menetap.",
      aktif: false,
    },
  ];

  // Isi sheet menu. pilih(id) dipanggil hanya untuk fitur yang aktif.
  // tutup() dipanggil oleh tombol tutup 48px di pojok kanan atas sheet.
  function buatMenu(dokumen, daftar, pilih, tutup) {
    const akar = el(dokumen, "div", "menu-isi");

    // Kepala tidak ikut bergulir: judul di kiri, tombol tutup di kanan.
    const kepala = el(dokumen, "div", "sheet-kepala");
    const judul = el(dokumen, "h2", "sheet-judul t-judul", "Menu");
    judul.setAttribute("id", "menu-judul");
    kepala.appendChild(judul);
    const tombolTutup = el(dokumen, "button", "sheet-tutup", "×");
    tombolTutup.setAttribute("type", "button");
    tombolTutup.setAttribute("aria-label", "Tutup menu");
    if (tutup) tombolTutup.addEventListener("click", tutup);
    kepala.appendChild(tombolTutup);
    akar.appendChild(kepala);

    const ul = el(dokumen, "ul", "menu-daftar");
    for (const fitur of daftar) {
      const li = el(dokumen, "li", "");
      const kartu = el(dokumen, "button", "menu-kartu");
      kartu.setAttribute("type", "button");
      kartu.setAttribute("data-fitur", fitur.id);
      kartu.appendChild(el(dokumen, "span", "menu-nama t-subjudul", fitur.nama));
      if (fitur.subjudul) kartu.appendChild(el(dokumen, "span", "menu-sub t-kecil", fitur.subjudul));
      kartu.appendChild(el(dokumen, "span", "menu-desk t-kecil", fitur.deskripsi));

      if (fitur.aktif) {
        kartu.addEventListener("click", () => pilih(fitur.id));
      } else {
        // aria-disabled (bukan disabled): tetap bisa difokuskan dan terbaca "Segera".
        kartu.setAttribute("aria-disabled", "true");
        kartu.appendChild(el(dokumen, "span", "chip-segera t-catatan", "Segera"));
      }
      li.appendChild(kartu);
      ul.appendChild(li);
    }
    akar.appendChild(ul);
    return akar;
  }

  // Pasang menu ke halaman: tombol membuka, ketuk di luar atau Escape menutup.
  // saatUbah(terbuka) dipanggil tiap menu membuka atau menutup (dipakai app.js untuk
  // menyembunyikan legenda di layar sempit selama menu terbuka).
  function pasang({ dokumen, tombol, sheet, tirai, daftar, pilih, saatUbah }) {
    function kosongkan() {
      while (sheet.firstChild) sheet.removeChild(sheet.firstChild);
    }

    function terbuka() {
      return !sheet.hidden;
    }

    function tutup(kembaliKeTombol) {
      if (!terbuka()) return;
      sheet.hidden = true;
      tirai.hidden = true;
      tombol.setAttribute("aria-expanded", "false");
      if (saatUbah) saatUbah(false);
      if (kembaliKeTombol) tombol.focus();
    }

    function buka() {
      kosongkan();
      sheet.appendChild(
        buatMenu(
          dokumen,
          daftar,
          (id) => {
            if (pilih) pilih(id);
            tutup(true);
          },
          () => tutup(true)
        )
      );
      sheet.hidden = false;
      tirai.hidden = false;
      tombol.setAttribute("aria-expanded", "true");
      if (saatUbah) saatUbah(true);
      const pertama = sheet.querySelector(".menu-kartu");
      if (pertama) pertama.focus();
    }

    tombol.addEventListener("click", () => (terbuka() ? tutup(true) : buka()));
    tirai.addEventListener("click", () => tutup(true));
    dokumen.addEventListener("keydown", (e) => {
      if (e.key === "Escape") tutup(true);
    });

    return { buka, tutup, terbuka };
  }

  return { DAFTAR_MENU, buatMenu, pasang };
});
