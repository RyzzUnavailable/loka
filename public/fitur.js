// LOKA - saklar fitur, satu tempat. Dibaca halaman (app.js, menu.js) dan server (CSP di src/keamanan.js).
//
// FASILITAS_AKTIF: fasilitas terdekat di Pijak. Dimatikan di v3.0.0 karena server Overpass publik lambat atau gagal saat
// tes nyata; dijadwalkan v3.1.0. Selama false: tanpa tombol, tanpa dialog, tanpa panggilan, dan host Overpass tidak ada
// di CSP. Setelah diubah, server perlu dijalankan ulang dan VERSI di sw.js dinaikkan.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik();
  else akar.Fitur = pabrik();
})(typeof self !== "undefined" ? self : this, function () {
  return Object.freeze({ FASILITAS_AKTIF: false });
});
