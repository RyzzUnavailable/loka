// LOKA - layar pencarian gunung untuk HP dan tablet (DESIGN v1.1, bagian pencarian HP).
//
// Pengendali dialog saja: buka, tutup, bagian lain inert, fokus terkunci, Esc dua tahap.
// Daftar, saring, dan baris dibuat panel.js (instans kedua dengan awalan id berbeda), jadi tidak
// ada logika daftar yang disalin di sini. Elemen diberikan dari luar supaya bisa dites di Node.
//
// Keadaan buka hanya atribut data-buka di elemen dialog (CSS yang menggeser dan menampilkannya).
// Tidak ada storage dan tidak ada jaringan.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik();
  else akar.CariHp = pabrik();
})(typeof self !== "undefined" ? self : this, function () {
  // dialog        elemen role="dialog"
  // tombolBuka    tombol kaca pembesar di peta (tempat fokus kembali)
  // tombolTutup   tombol "Tutup pencarian" di dalam dialog
  // input         kolom Cari (fokus awal)
  // fokusan()     elemen yang bisa difokus di dalam dialog, berurutan (untuk kunci fokus)
  // lainnya()     elemen di luar dialog yang dijadikan inert selama dialog terbuka
  // kataSekarang() dan hapusKata()  kata cari milik panel.js
  // saatBuka()    dipanggil sebelum dibuka (menutup menu, legenda, dan sheet lain)
  // bolehBuka()   opsional; false menahan pembukaan (misalnya saat mode pilih titik)
  function pasang({ dokumen, dialog, tombolBuka, tombolTutup, input, fokusan, lainnya, kataSekarang, hapusKata, saatBuka, bolehBuka }) {
    let terbuka = false;
    let diinertkan = [];

    function buka() {
      if (terbuka || (bolehBuka && !bolehBuka())) return;
      if (saatBuka) saatBuka();
      terbuka = true;
      diinertkan = lainnya().filter((e) => e !== dialog && e.getAttribute("inert") === null);
      for (const e of diinertkan) e.setAttribute("inert", "");
      dialog.setAttribute("data-buka", "true");
      tombolBuka.setAttribute("aria-expanded", "true");
      // preventScroll: dialog baru mulai bergeser dari bawah, fokus tidak boleh menggulir wadahnya.
      input.focus({ preventScroll: true });
    }

    // fokusKembali false dipakai saat gunung dipilih: sheet gunung yang mengambil fokus.
    function tutup(fokusKembali = true) {
      if (!terbuka) return;
      terbuka = false;
      // Kata cari dikosongkan saat ditutup. Dilakukan sebelum dialog disembunyikan (hapusKata memfokus kolom Cari).
      if (kataSekarang() !== "") hapusKata();
      dialog.removeAttribute("data-buka");
      tombolBuka.setAttribute("aria-expanded", "false");
      for (const e of diinertkan) e.removeAttribute("inert");
      diinertkan = [];
      if (fokusKembali) tombolBuka.focus();
    }

    tombolBuka.addEventListener("click", buka);
    tombolTutup.addEventListener("click", () => tutup(true));

    // Esc: hapus teks dulu, lalu tutup. stopPropagation supaya penangan Esc milik dokumen (sheet gunung,
    // menu) tidak ikut menutup lapisan di bawah dialog.
    // Tab: berputar di dalam dialog.
    dialog.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
        if (kataSekarang() !== "") hapusKata();
        else tutup(true);
        return;
      }
      if (e.key !== "Tab") return;
      const daftar = fokusan();
      if (daftar.length === 0) return;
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
    });

    return { buka, tutup, terbuka: () => terbuka };
  }

  return { pasang };
});
