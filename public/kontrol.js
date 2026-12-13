// LOKA - kontrol peta: tombol zoom sendiri (DESIGN v1.1, 8.3) dan legenda chip yang membuka
// popover (8.4, 8.5).
//
// Tanpa innerHTML. Parameter dari luar (peta, dokumen, elemen) supaya bisa dites di Node
// dengan peta dan DOM palsu.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik();
  else akar.Kontrol = pabrik();
})(typeof self !== "undefined" ? self : this, function () {
  // ---- Zoom ----
  // Tombol nonaktif memakai aria-disabled (bukan atribut disabled) supaya tetap bisa difokus
  // dan dibacakan "tidak tersedia", sesuai 8.3. Ketukan pada tombol nonaktif diabaikan.
  // peta cukup punya: getZoom, getMinZoom, getMaxZoom, zoomIn, zoomOut, on.
  function pasangZoom({ peta, masuk, keluar }) {
    function perbarui() {
      const z = peta.getZoom();
      masuk.setAttribute("aria-disabled", z >= peta.getMaxZoom() ? "true" : "false");
      keluar.setAttribute("aria-disabled", z <= peta.getMinZoom() ? "true" : "false");
    }
    const nonaktif = (b) => b.getAttribute("aria-disabled") === "true";

    masuk.addEventListener("click", () => {
      if (!nonaktif(masuk)) peta.zoomIn();
    });
    keluar.addEventListener("click", () => {
      if (!nonaktif(keluar)) peta.zoomOut();
    });
    peta.on("zoomend", perbarui);
    perbarui();
    return { perbarui };
  }

  // ---- Legenda ----
  // Satu wadah yang mengembang dari chip (morph, CSS mengatur ukuran). Perilaku di sini:
  // chip memakai aria-expanded dan aria-controls; Esc, tombol tutup, dan ketuk di luar menutup;
  // isi yang tersembunyi tidak bisa difokus (atribut inert). Tanpa scrim, jadi peta tetap bisa digeser.
  //   wadah       elemen #legenda (CSS membaca atribut data-terbuka)
  //   chip        <button> chip legenda (tertutup)
  //   panel       isi legenda terbuka, role="dialog", di dalam wadah
  //   tutupTombol tombol ^ "Tutup legenda" di dalam panel
  //   sebelumBuka dipanggil sebelum membuka, untuk menutup menu dan sheet (tidak boleh bersamaan)
  const AMBANG_GESER = 8; // px: pointer yang bergeser lebih dari ini dianggap menggeser peta, bukan mengetuk

  //   saatUbah    (opsional) dipanggil dengan true saat legenda terbuka dan false saat tertutup
  function pasangLegenda({ dokumen, wadah, chip, panel, tutupTombol, sebelumBuka, saatUbah }) {
    const terbuka = () => wadah.getAttribute("data-terbuka") !== null;
    let awal = null; // posisi pointerdown terakhir di luar legenda

    function buka() {
      if (terbuka()) return;
      if (sebelumBuka) sebelumBuka();
      panel.removeAttribute("inert");
      chip.setAttribute("inert", "");
      wadah.setAttribute("data-terbuka", "");
      chip.setAttribute("aria-expanded", "true");
      if (saatUbah) saatUbah(true);
      tutupTombol.focus({ preventScroll: true });
    }

    // kembaliKeChip: true = fokus selalu ke chip (tombol tutup, Esc, ketuk chip).
    // Ketuk di luar memakai "adaptif": fokus ke chip kecuali fokus pindah ke kontrol lain yang baru diketuk
    // (tombol, tautan, isian). Kontainer peta (div) bukan kontrol, jadi ketuk peta tetap mengembalikan ke chip.
    function tutup(kembaliKeChip, adaptif) {
      if (!terbuka()) return;
      const aktif = dokumen.activeElement;
      const jenis = aktif ? String(aktif.tagName || aktif.tag || "").toLowerCase() : "";
      const kontrolLain = ["button", "a", "input", "select", "textarea"].includes(jenis) && !panel.contains(aktif);
      const fokusHilang = !kontrolLain;
      wadah.removeAttribute("data-terbuka");
      panel.setAttribute("inert", "");
      chip.removeAttribute("inert");
      chip.setAttribute("aria-expanded", "false");
      if (saatUbah) saatUbah(false);
      if (kembaliKeChip || (adaptif && fokusHilang)) chip.focus();
    }

    chip.addEventListener("click", () => (terbuka() ? tutup(true) : buka()));
    tutupTombol.addEventListener("click", () => tutup(true));

    dokumen.addEventListener("pointerdown", (e) => {
      awal = e && typeof e.clientX === "number" ? { x: e.clientX, y: e.clientY } : null;
    });

    // Ketuk di luar menutup. Pointer yang bergeser lebih dari 8 px (menggeser peta) tidak menutup.
    dokumen.addEventListener("click", (e) => {
      const dari = awal;
      awal = null;
      if (!terbuka() || !e.target) return;
      if (wadah.contains(e.target)) return;
      if (dari && typeof e.clientX === "number" && Math.hypot(e.clientX - dari.x, e.clientY - dari.y) > AMBANG_GESER) return;
      tutup(false, true);
    });

    dokumen.addEventListener("keydown", (e) => {
      if (!terbuka()) return;
      if (e.key === "Escape") {
        tutup(true);
      } else if (e.key === "Tab") {
        // Satu-satunya elemen yang bisa difokus di panel adalah tombol tutup.
        e.preventDefault();
        tutupTombol.focus();
      }
    });

    return { buka, tutup, terbuka };
  }

  return { pasangZoom, pasangLegenda };
});
