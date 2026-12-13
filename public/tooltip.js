// LOKA - tooltip bersama untuk tombol yang hanya berisi ikon.
//
// Satu elemen tooltip (role="tooltip") dibuat sekali dan dipakai semua tombol. Tombol cukup memberi
// atribut data-tip (teks) dan, kalau perlu, data-tip-sisi (atas, bawah, kiri, kanan). Kalau data-tip
// kosong, teks diambil dari aria-label saat tooltip ditampilkan, jadi label dinamis ikut berganti.
// Satu set listener di document (event delegation), tidak ada listener per tombol.
//
// PC (mouse atau pena): muncul 500 ms setelah pointer masuk, atau langsung kalau tooltip lain baru saja
// tampil (dalam 300 ms). Fokus keyboard (focus-visible) memunculkan setelah 300 ms. Hilang saat pointer
// keluar, blur, klik, scroll, Esc, atau peta digeser.
// HP (sentuh): tekan-tahan 500 ms memunculkan tooltip sekitar 2 detik. Gerak jari lebih dari 10 px
// membatalkan. Ketukan biasa tidak terpengaruh. Kalau tekan-tahan berhasil, click sesudahnya diabaikan sekali.
//
// Tidak ada fetch dan tidak ada storage. Teks hanya lewat textContent. Timer selalu dibersihkan saat
// tooltip disembunyikan. hitungPosisi adalah fungsi murni supaya bisa dites di Node.

(function (akar, pabrik) {
  const api = pabrik();
  if (typeof module === "object" && module.exports) module.exports = api;
  else {
    akar.Tooltip = api;
    if (akar.document) api.pasang({ dokumen: akar.document, jendela: akar });
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const JARAK = 8;
  const MARGIN = 8;
  const TUNDA_HOVER_MS = 500;
  const TUNDA_FOKUS_MS = 300;
  const JENDELA_PINDAH_MS = 300;
  const TEKAN_TAHAN_MS = 500;
  const TAMPIL_SENTUH_MS = 2000;
  const GERAK_BATAL_PX = 10;
  const SISI = ["atas", "bawah", "kiri", "kanan"];
  const SEBERANG = { atas: "bawah", bawah: "atas", kiri: "kanan", kanan: "kiri" };

  function jepit(nilai, min, maks) {
    return Math.max(min, Math.min(nilai, Math.max(min, maks)));
  }

  // Semua hitungan memakai piksel perangkat (dpr = devicePixelRatio, 0,8 saat zoom browser 80%).
  // Browser memaku tepi kotak ke piksel perangkat satu per satu. Kalau lebar tooltip pecahan atau
  // ganjil di piksel perangkat, tepi kiri dan kanan dipaku ke arah berbeda dan pusat meleset.
  // Jadi ukuran dibulatkan ke atas sampai kelipatan 2 piksel perangkat (setengahnya bulat), dan
  // posisi dibulatkan ke piksel perangkat, bukan ke piksel CSS. Pusat meleset paling jauh 0,5
  // piksel perangkat, yaitu batas fisik layar.
  function genapPerangkat(nilai, dpr) {
    return (Math.ceil((nilai * dpr) / 2 - 1e-6) * 2) / dpr;
  }
  function kePerangkat(nilai, dpr) {
    return Math.round(nilai * dpr) / dpr;
  }

  // kotakTombol {left, top, width, height}, ukuranTooltip {width, height}, ukuranViewport {width, height}.
  // Urutan sisi: utama, seberangnya, lalu dua sisi lain. Yang pertama muat (dengan margin) dipakai.
  // Kalau tidak ada yang muat, sisi utama dipakai. Hasil digeser (clamp) supaya tidak keluar viewport.
  // dpr (opsional, 1) = devicePixelRatio. Hasil {x, y, width, height, sisi}: width dan height adalah
  // ukuran yang harus dipasang ke elemen supaya pusatnya tepat (genap di piksel perangkat).
  function hitungPosisi(kotakTombol, ukuranTooltip, ukuranViewport, sisiUtama, dpr) {
    const d = dpr > 0 ? dpr : 1;
    const utama = SISI.includes(sisiUtama) ? sisiUtama : "atas";
    const k = kotakTombol;
    const w = genapPerangkat(ukuranTooltip.width, d);
    const h = genapPerangkat(ukuranTooltip.height, d);
    const vw = ukuranViewport.width;
    const vh = ukuranViewport.height;
    const kanan = k.left + k.width;
    const bawah = k.top + k.height;

    function titik(sisi) {
      if (sisi === "atas") return { x: k.left + k.width / 2 - w / 2, y: k.top - JARAK - h };
      if (sisi === "bawah") return { x: k.left + k.width / 2 - w / 2, y: bawah + JARAK };
      if (sisi === "kiri") return { x: k.left - JARAK - w, y: k.top + k.height / 2 - h / 2 };
      return { x: kanan + JARAK, y: k.top + k.height / 2 - h / 2 };
    }
    function muat(sisi) {
      const t = titik(sisi);
      if (sisi === "atas") return t.y >= MARGIN;
      if (sisi === "bawah") return t.y + h <= vh - MARGIN;
      if (sisi === "kiri") return t.x >= MARGIN;
      return t.x + w <= vw - MARGIN;
    }

    const lain = utama === "atas" || utama === "bawah" ? ["kiri", "kanan"] : ["atas", "bawah"];
    const urutan = [utama, SEBERANG[utama], ...lain];
    const sisi = urutan.find(muat) || utama;
    const t = titik(sisi);
    // Batas margin juga di piksel perangkat supaya hasil clamp tidak keluar dari margin.
    const batasMin = Math.ceil(MARGIN * d - 1e-9) / d;
    const batasX = Math.floor((vw - MARGIN - w) * d + 1e-9) / d;
    const batasY = Math.floor((vh - MARGIN - h) * d + 1e-9) / d;
    return {
      x: jepit(kePerangkat(t.x, d), batasMin, batasX),
      y: jepit(kePerangkat(t.y, d), batasMin, batasY),
      width: w,
      height: h,
      sisi,
    };
  }

  // Teks tooltip: data-tip, atau aria-label kalau data-tip kosong.
  function teksTombol(elemen) {
    return (elemen.getAttribute("data-tip") || elemen.getAttribute("aria-label") || "").trim();
  }

  // opsi: dokumen, jendela, jadwal/batal (timer), sekarang (jam). Semua bisa diganti untuk tes.
  function pasang({ dokumen, jendela, jadwal = setTimeout, batal = clearTimeout, sekarang = Date.now }) {
    let elemen = null;
    let sasaran = null;       // tombol yang sedang ditunggu atau ditampilkan
    let terlihat = false;
    let waktuSembunyi = -Infinity;
    let timerTampil = null;   // jeda sebelum tampil (hover, fokus, tekan-tahan)
    let timerSentuh = null;   // penutup otomatis di HP
    let abaikanKlik = false;  // true setelah tekan-tahan berhasil
    let awalSentuh = null;    // {x, y} untuk membatalkan kalau jari bergerak

    function bersihkanTimer() {
      if (timerTampil !== null) { batal(timerTampil); timerTampil = null; }
      if (timerSentuh !== null) { batal(timerSentuh); timerSentuh = null; }
    }

    function pastikanElemen() {
      if (elemen) return elemen;
      elemen = dokumen.createElement("div");
      elemen.className = "tooltip-tombol t-kecil";
      elemen.setAttribute("role", "tooltip");
      elemen.id = "tooltip-tombol";
      dokumen.body.appendChild(elemen);
      return elemen;
    }

    function sembunyi() {
      bersihkanTimer();
      awalSentuh = null;
      if (terlihat) {
        terlihat = false;
        waktuSembunyi = sekarang();
        if (elemen) elemen.classList.remove("tooltip-tombol--tampil");
      }
      sasaran = null;
    }

    function tampil(tombol) {
      const teks = teksTombol(tombol);
      if (!teks || !tombol.isConnected || tombol.closest("[hidden]")) return;
      const el = pastikanElemen();
      // Ukuran lama dilepas dulu supaya yang diukur adalah ukuran alami teks yang baru.
      el.style.width = "";
      el.style.height = "";
      el.textContent = teks;
      const kotak = tombol.getBoundingClientRect();
      const ukuran = el.getBoundingClientRect();
      const pos = hitungPosisi(
        kotak,
        { width: ukuran.width, height: ukuran.height },
        { width: jendela.innerWidth, height: jendela.innerHeight },
        tombol.getAttribute("data-tip-sisi") || "atas",
        jendela.devicePixelRatio || 1,
      );
      el.style.width = pos.width + "px";
      el.style.height = pos.height + "px";
      el.style.left = pos.x + "px";
      el.style.top = pos.y + "px";
      el.setAttribute("data-sisi", pos.sisi);
      el.classList.add("tooltip-tombol--tampil");
      terlihat = true;
      sasaran = tombol;
    }

    function jadwalkan(tombol, ms) {
      if (tombol === sasaran) return;
      sembunyi();
      sasaran = tombol;
      if (ms <= 0) { tampil(tombol); return; }
      timerTampil = jadwal(() => {
        timerTampil = null;
        tampil(tombol);
      }, ms);
    }

    const tombolDari = (n) => (n && n.closest ? n.closest("[data-tip]") : null);

    dokumen.addEventListener("pointerover", (e) => {
      if (e.pointerType === "touch") return;
      const tombol = tombolDari(e.target);
      if (!tombol || (e.relatedTarget && tombol.contains(e.relatedTarget))) return;
      const baruSaja = terlihat || sekarang() - waktuSembunyi < JENDELA_PINDAH_MS;
      jadwalkan(tombol, baruSaja ? 0 : TUNDA_HOVER_MS);
    });

    dokumen.addEventListener("pointerout", (e) => {
      if (e.pointerType === "touch") return;
      const tombol = tombolDari(e.target);
      if (!tombol || tombol !== sasaran) return;
      if (e.relatedTarget && tombol.contains(e.relatedTarget)) return;
      sembunyi();
    });

    dokumen.addEventListener("focusin", (e) => {
      const tombol = tombolDari(e.target);
      if (!tombol) return;
      let keyboard = false;
      try { keyboard = tombol.matches(":focus-visible"); } catch (galat) { keyboard = false; }
      if (keyboard) jadwalkan(tombol, TUNDA_FOKUS_MS);
    });

    dokumen.addEventListener("focusout", (e) => {
      if (tombolDari(e.target) && tombolDari(e.target) === sasaran) sembunyi();
    });

    dokumen.addEventListener("pointerdown", (e) => {
      sembunyi();
      abaikanKlik = false;
      if (e.pointerType !== "touch") return;
      const tombol = tombolDari(e.target);
      if (!tombol) return;
      awalSentuh = { x: e.clientX, y: e.clientY };
      sasaran = tombol;
      timerTampil = jadwal(() => {
        timerTampil = null;
        tampil(tombol);
        if (!terlihat) return;
        abaikanKlik = true;
        timerSentuh = jadwal(() => { timerSentuh = null; sembunyi(); }, TAMPIL_SENTUH_MS);
      }, TEKAN_TAHAN_MS);
    });

    dokumen.addEventListener("pointermove", (e) => {
      if (!awalSentuh || terlihat) return;
      if (Math.hypot(e.clientX - awalSentuh.x, e.clientY - awalSentuh.y) > GERAK_BATAL_PX) sembunyi();
    });

    function lepasSentuh() {
      // Tekan-tahan yang belum jadi dibatalkan. Yang sudah tampil dibiarkan sampai timer 2 detik.
      if (timerTampil !== null && !terlihat) sembunyi();
      awalSentuh = null;
    }
    dokumen.addEventListener("pointerup", lepasSentuh);
    dokumen.addEventListener("pointercancel", lepasSentuh);

    // Fase tangkap: ketukan yang mengikuti tekan-tahan tidak boleh sampai ke tombol.
    dokumen.addEventListener("click", (e) => {
      if (abaikanKlik && tombolDari(e.target)) {
        abaikanKlik = false;
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      abaikanKlik = false;
      sembunyi();
    }, true);

    // Menu konteks browser dicegah hanya untuk elemen bertanda data-tip.
    dokumen.addEventListener("contextmenu", (e) => {
      if (e.pointerType === "touch" || abaikanKlik || terlihat) {
        if (tombolDari(e.target)) e.preventDefault();
      }
    });

    dokumen.addEventListener("scroll", sembunyi, { capture: true, passive: true });
    dokumen.addEventListener("wheel", sembunyi, { passive: true });
    dokumen.addEventListener("keydown", (e) => {
      if (e.key !== "Tab" && e.key !== "Shift") sembunyi();
    });

    return { sembunyi, tampil, elemenSaatIni: () => elemen };
  }

  return { JARAK, MARGIN, TUNDA_HOVER_MS, TUNDA_FOKUS_MS, JENDELA_PINDAH_MS, TEKAN_TAHAN_MS, TAMPIL_SENTUH_MS, GERAK_BATAL_PX, hitungPosisi, teksTombol, pasang };
});
