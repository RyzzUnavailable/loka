// LOKA - pudar di tepi area gulir (U22).
//
// Dua bagian:
//   1. hitungStatus: fungsi murni. Dari scrollTop, scrollHeight, dan clientHeight menghasilkan
//      "tanpa" (tidak bisa digulir), "atas" (sudah tergulir, sudah di dasar), "tengah" (bisa ke dua arah),
//      atau "bawah" (di puncak, masih ada isi di bawah).
//   2. pasang: mengatur atribut data-gulir pada elemen lewat event scroll, ResizeObserver, dan MutationObserver.
//      Yang menggambar pudar adalah CSS (mask-image di style.css, token --tinggi-pudar). Tanpa gaya inline.
//
// Nama atribut menyebut sisi yang MASIH PUNYA isi tersembunyi di luar tepi: "atas" berarti pudar di tepi atas.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik();
  else akar.Gulir = pabrik();
})(typeof self !== "undefined" ? self : this, function () {
  // Semua area gulir vertikal yang bukan kartu itu sendiri. Kartu yang menggulir dirinya (menu utilitas, info KRB,
  // dialog hapus, lapis sheet gunung) tidak ikut: mask akan ikut memudarkan garis tepi dan bayangannya.
  const SELEKTOR = ".panel-gulir, .sheet-daftar, .sheet-gunung__gulir, .sheet-gunung__atas, .panel-detail, .legenda__panel, .kabar-hasil";
  // Selisih piksel yang dianggap sudah di ujung (pembulatan scrollTop di layar beresolusi pecahan).
  const TOLERANSI = 1;

  function hitungStatus(scrollTop, scrollHeight, clientHeight) {
    const sisa = scrollHeight - clientHeight;
    if (!(sisa > TOLERANSI)) return "tanpa";
    const adaAtas = scrollTop > TOLERANSI;
    const adaBawah = scrollTop < sisa - TOLERANSI;
    if (adaAtas && adaBawah) return "tengah";
    if (adaAtas) return "atas";
    if (adaBawah) return "bawah";
    return "tanpa";
  }

  function perbarui(elemen) {
    const status = hitungStatus(elemen.scrollTop, elemen.scrollHeight, elemen.clientHeight);
    if (elemen.getAttribute("data-gulir") !== status) elemen.setAttribute("data-gulir", status);
  }

  const sudahDipasang = typeof WeakSet === "function" ? new WeakSet() : null;

  function pasang(elemen) {
    if (!elemen || (sudahDipasang && sudahDipasang.has(elemen))) return;
    if (sudahDipasang) sudahDipasang.add(elemen);
    const jalan = () => perbarui(elemen);
    elemen.addEventListener("scroll", jalan, { passive: true });
    if (typeof ResizeObserver === "function") new ResizeObserver(jalan).observe(elemen);
    // Isi daftar dibuat belakangan (panel.js, sheet.js), jadi tinggi isi berubah tanpa ukuran elemen berubah.
    if (typeof MutationObserver === "function") new MutationObserver(jalan).observe(elemen, { childList: true, subtree: true, characterData: true });
    jalan();
  }

  function pasangSemua(dokumen) {
    if (!dokumen || !dokumen.querySelectorAll) return;
    dokumen.querySelectorAll(SELEKTOR).forEach(pasang);
    // Elemen yang dibuat setelahnya (isi sheet) ikut dipasang.
    if (typeof MutationObserver === "function" && dokumen.body) {
      new MutationObserver(() => dokumen.querySelectorAll(SELEKTOR).forEach(pasang)).observe(dokumen.body, { childList: true, subtree: true });
    }
  }

  return { SELEKTOR, hitungStatus, pasang, pasangSemua };
});

if (typeof document !== "undefined" && typeof module === "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => self.Gulir.pasangSemua(document));
  else self.Gulir.pasangSemua(document);
}
