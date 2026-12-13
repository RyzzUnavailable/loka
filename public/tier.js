(function () {
  var html = document.documentElement;
  function cocok(q) { return !!(window.matchMedia && matchMedia(q).matches); }
  var KUNCI = 'loka-tampilan';
  function baca() {
    var p = 'otomatis';
    try { p = localStorage.getItem(KUNCI) || 'otomatis'; } catch (e) {}
    return p;
  }

  // Aturan tier (tidak berubah). Mengembalikan 'hemat', 'normal', atau 'penuh' untuk satu pilihan.
  function hitung(pilihan) {
    var tier = 'normal';
    if (pilihan === 'hemat' || pilihan === 'normal' || pilihan === 'penuh') {
      tier = pilihan;                                            // 1. manual
    } else {
      var c = navigator.connection || {};
      var mem = navigator.deviceMemory;                          // undefined di Safari/Firefox
      var cpu = navigator.hardwareConcurrency;
      var jaringan = c.effectiveType || '';
      // Aturan 3: cpu hanya dihitung kalau mem diketahui. Safari iPhone tidak punya deviceMemory
      // dan melaporkan cpu kecil, jadi tanpa syarat ini iPhone salah masuk Hemat (19.2 minta Normal).
      if (c.saveData || cocok('(prefers-reduced-motion: reduce)') || cocok('(prefers-reduced-data: reduce)')) {
        tier = 'hemat';                                          // 2. sistem minta hemat
      } else if ((mem && mem <= 2) || (mem && cpu && cpu <= 4) || /2g|3g/.test(jaringan)) {
        tier = 'hemat';                                          // 3. perangkat/jaringan lemah
      } else if (mem && cocok('(min-width: 1024px) and (hover: hover) and (pointer: fine)')) {
        tier = 'penuh';                                          // 4. PC yang terbukti kuat
      }                                                          // 5. selain itu normal
    }
    return tier;
  }

  function terapkan(pilihan) {
    var tier = hitung(pilihan);
    html.setAttribute('data-tier', tier);
    html.setAttribute('data-tampilan', pilihan);
    return tier;
  }

  // Pengaturan "Kinerja peta" (menu.js): simpan di localStorage (kunci milik LOKA, ikut terhapus oleh "Hapus data saya").
  // 'otomatis' = hapus kunci. Halaman dimuat ulang oleh pemanggil karena peta membaca tier sekali saat mulai.
  function simpan(pilihan) {
    try {
      if (pilihan === 'otomatis') localStorage.removeItem(KUNCI);
      else localStorage.setItem(KUNCI, pilihan);
    } catch (e) {}
  }

  var pilihan = baca();
  var tier = terapkan(pilihan);
  if (typeof window !== 'undefined') window.LokaTier = { pilihan: baca, simpan: simpan, terapkan: terapkan };

  if (tier !== 'hemat') {                                        // preload font hanya di Normal/Penuh
    var l = document.createElement('link');
    l.rel = 'preload'; l.as = 'font'; l.type = 'font/woff2'; l.crossOrigin = '';
    l.href = '/fonts/pjs-400-latin.woff2';
    document.head.appendChild(l);
  }
})();
