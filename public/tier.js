(function () {
  var html = document.documentElement;
  function cocok(q) { return !!(window.matchMedia && matchMedia(q).matches); }
  var pilihan = 'otomatis';
  try { pilihan = localStorage.getItem('loka-tampilan') || 'otomatis'; } catch (e) {}

  var tier = 'normal';
  if (pilihan === 'hemat' || pilihan === 'normal' || pilihan === 'penuh') {
    tier = pilihan;                                              // 1. manual
  } else {
    var c = navigator.connection || {};
    var mem = navigator.deviceMemory;                            // undefined di Safari/Firefox
    var cpu = navigator.hardwareConcurrency;
    var jaringan = c.effectiveType || '';
    if (c.saveData || cocok('(prefers-reduced-motion: reduce)') || cocok('(prefers-reduced-data: reduce)')) {
      tier = 'hemat';                                            // 2. sistem minta hemat
    // cpu hanya dihitung kalau mem diketahui: Safari iPhone tidak punya deviceMemory
    // dan melaporkan cpu kecil, jadi tanpa syarat ini iPhone salah masuk Hemat (19.2 minta Normal).
    } else if ((mem && mem <= 2) || (mem && cpu && cpu <= 4) || /2g|3g/.test(jaringan)) {
      tier = 'hemat';                                            // 3. perangkat/jaringan lemah
    } else if (mem && cocok('(min-width: 1024px) and (hover: hover) and (pointer: fine)')) {
      tier = 'penuh';                                            // 4. PC yang terbukti kuat
    }                                                            // 5. selain itu normal
  }
  html.setAttribute('data-tier', tier);
  html.setAttribute('data-tampilan', pilihan);
})();
