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
  // Pola sama dengan menu utilitas (menu.js): chip memakai aria-expanded dan aria-controls,
  // scrim sendiri di bawah popover, Esc dan ketuk di luar menutup, fokus kembali ke chip.
  // Popover role="dialog" (8.5). Saat terbuka, fokus ke tombol tutup dan Tab tetap di dalam.
  //   chip        <button> chip legenda
  //   panel       popover legenda terbuka
  //   scrim       scrim di bawah popover
  //   tutupTombol tombol ^ "Tutup legenda" di dalam panel
  //   sebelumBuka dipanggil sebelum membuka, untuk menutup menu dan sheet (tidak boleh bersamaan)
  function pasangLegenda({ dokumen, chip, panel, scrim, tutupTombol, sebelumBuka }) {
    const terbuka = () => !panel.hidden;

    function buka() {
      if (terbuka()) return;
      if (sebelumBuka) sebelumBuka();
      panel.hidden = false;
      scrim.hidden = false;
      chip.setAttribute("aria-expanded", "true");
      tutupTombol.focus();
    }

    function tutup(kembaliKeChip) {
      if (!terbuka()) return;
      panel.hidden = true;
      scrim.hidden = true;
      chip.setAttribute("aria-expanded", "false");
      if (kembaliKeChip) chip.focus();
    }

    chip.addEventListener("click", () => (terbuka() ? tutup(true) : buka()));
    tutupTombol.addEventListener("click", () => tutup(true));
    scrim.addEventListener("click", () => tutup(true));

    // Ketuk di luar yang tidak kena scrim (misalnya strip sumber, di luar <main>).
    dokumen.addEventListener("click", (e) => {
      if (!terbuka() || !e.target) return;
      if (panel.contains(e.target) || chip.contains(e.target) || e.target === scrim) return;
      tutup(false);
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
