// LOKA - Kata Siapa: rencana gambar di peta (tanpa DOM, tanpa Leaflet, tanpa jaringan, tanpa penyimpanan).
//
// Modul ini hanya menghitung: ruas garis lurus, cincin jarak, kotak batas, dan ruang aman di sekitar sheet.
// Penggambaran Leaflet ada di app.js. Cincin dan garis adalah jarak, bukan penilaian apa pun.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./jarak"));
  else akar.PetaKabar = pabrik(akar.Jarak);
})(typeof self !== "undefined" ? self : this, function (Jarak) {
  const CINCIN_KM = Object.freeze([10, 25, 50]);
  const BATAS_CINCIN_KM = 100; // cincin hanya bila gunung terdekat sedekat ini
  const ZOOM_GUNUNG = 11; // satu gunung, dan batas perbesaran untuk kotak batas
  const BATAS_LEVEL = 10; // hasil lebih banyak dari ini tanpa titik penanda tambahan (penanda gunungnya sudah disaring)
  const KM_PER_DERAJAT = 111.32;
  const TEPI = 16;
  const KOLOM_KANAN = 72; // tombol zoom dan lapisan: 16 + 48 + 8
  const SISA_MINIMUM = 48; // Leaflet butuh ruang tersisa setelah padding

  const titikValid = (p) => !!p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180;
  const keAtas8 = (n) => Math.ceil(n / 8) * 8;

  // [[selatan, barat], [utara, timur]] atau null.
  function kotakBatas(titik) {
    const sah = titik.filter(titikValid);
    if (!sah.length) return null;
    const lat = sah.map((t) => t.lat);
    const lon = sah.map((t) => t.lon);
    return [[Math.min(...lat), Math.min(...lon)], [Math.max(...lat), Math.max(...lon)]];
  }

  function cincinJarak(jarakTerdekatKm) {
    return Number.isFinite(jarakTerdekatKm) && jarakTerdekatKm >= 0 && jarakTerdekatKm <= BATAS_CINCIN_KM ? CINCIN_KM.slice() : [];
  }

  // Titik di utara pusat sejauh km, untuk menaruh label cincin.
  const titikUtara = (pusat, km) => ({ lat: pusat.lat + km / KM_PER_DERAJAT, lon: pusat.lon });

  // Garis lurus dari titik pengguna ke tiap gunung (maksimal tiga), urutan sama dengan masukan.
  function rencanaTerdekat(posisi, tigaGunung) {
    if (!titikValid(posisi)) return null;
    const gunung = (Array.isArray(tigaGunung) ? tigaGunung : []).filter(titikValid).slice(0, 3);
    if (!gunung.length) return null;
    const ruas = gunung.map((g) => {
      const jarakKm = Jarak.hitungJarakKm(posisi.lat, posisi.lon, g.lat, g.lon);
      return {
        dari: [posisi.lat, posisi.lon],
        ke: [g.lat, g.lon],
        tengah: [(posisi.lat + g.lat) / 2, (posisi.lon + g.lon) / 2],
        jarakKm,
        label: Jarak.teksJarak(jarakKm),
      };
    });
    return {
      titik: [posisi.lat, posisi.lon],
      ruas,
      cincin: cincinJarak(Math.min(...ruas.map((r) => r.jarakKm))).map((km) => {
        const u = titikUtara(posisi, km);
        return { km, label: km + " km", posisiLabel: [u.lat, u.lon] };
      }),
      batas: kotakBatas([posisi, ...gunung]),
      zoomMaks: ZOOM_GUNUNG,
    };
  }

  // Kotak batas untuk hasil nama atau level. Satu gunung: kotak sebesar titik, jadi peta berhenti di zoom 11.
  function rencanaGunung(daftarGunung) {
    const gunung = (Array.isArray(daftarGunung) ? daftarGunung : []).filter(titikValid);
    if (!gunung.length) return null;
    return { titik: null, ruas: [], cincin: [], tujuan: gunung.map((g) => [g.lat, g.lon]), batas: kotakBatas(gunung), zoomMaks: ZOOM_GUNUNG };
  }

  // Padding Leaflet supaya isi berada di area peta yang tidak tertutup sheet. rect: getBoundingClientRect.
  // Sheet di bawah (HP, tablet) atau di kiri (PC, landscape pendek) dibaca dari ruang kosong yang lebih luas.
  // atasKontrol (opsional): tinggi plakat dan legenda di atas peta, dipakai hanya kalau sisa ruangnya cukup.
  function paddingSheet(rectSheet, rectPeta, atasKontrol = TEPI) {
    const lebar = rectPeta.width;
    const tinggi = rectPeta.height;
    const diAtas = Math.max(0, rectSheet.top - rectPeta.top);
    const diKanan = Math.max(0, rectPeta.right - rectSheet.right);
    let p;
    if (diAtas * lebar >= diKanan * tinggi) {
      const bawah = rectPeta.bottom - rectSheet.top + TEPI;
      const atas = tinggi - bawah - atasKontrol >= 2 * SISA_MINIMUM ? atasKontrol : TEPI;
      p = { atas, bawah, kiri: TEPI + 8, kanan: KOLOM_KANAN };
    } else {
      p = { atas: TEPI + 8, bawah: TEPI + 8, kiri: rectSheet.right - rectPeta.left + TEPI, kanan: KOLOM_KANAN };
    }
    for (const k of Object.keys(p)) p[k] = keAtas8(Math.max(0, p[k]));
    // Padding tidak boleh menghabiskan peta: sisi di seberang sheet yang dikurangi.
    const kurangi = (ukuran, a, b) => {
      const lebih = p[a] + p[b] - (ukuran - SISA_MINIMUM);
      if (lebih > 0) p[a] = Math.max(0, p[a] - keAtas8(lebih));
    };
    kurangi(tinggi, "atas", "bawah");
    kurangi(lebar, "kanan", "kiri");
    return p;
  }

  // Apa yang digambar untuk satu jawaban. perintah: null | { jenis, posisi, gunung[], cocok? }. null berarti bersihkan.
  // gunung = yang tampil sebagai kartu; cocok = semua gunung yang cocok (dipakai peta).
  function rencanaJawaban(perintah) {
    if (!perintah) return null;
    if (perintah.jenis === "terdekat") return rencanaTerdekat(perintah.posisi, perintah.gunung);
    const rencana = rencanaGunung(perintah.cocok || perintah.gunung);
    if (rencana && rencana.tujuan.length > BATAS_LEVEL) rencana.tujuan = [];
    return rencana;
  }

  // Penyaring penanda: kunci = Set kunci gunung yang cocok, atau null (tanpa saringan, semua tampil).
  const saringTitik = (titik, kunci, kunciDari) => (kunci ? titik.filter((t) => kunci.has(kunciDari(t.gunung))) : titik);

  // true kalau satu titik (piksel wadah peta) sudah berada di area yang tidak tertutup: zoom tidak perlu diubah.
  function sudahTerlihat(titik, ukuran, p) {
    return titik.x >= p.kiri && titik.x <= ukuran.x - p.kanan && titik.y >= p.atas && titik.y <= ukuran.y - p.bawah;
  }

  // Siklus lapisan: satu rencana pada satu waktu, digambar setelah jeda (tata letak dan keyboard sudah tenang).
  // gambar(rencana) dan bersihkan() milik app.js. Jawaban yang sama tidak digambar ulang, jadi penyegaran data
  // tidak menggeser peta. jadwal dan batal bisa diganti di tes.
  const JEDA_MS = 320;
  // saring(daftarGunung | null) menyembunyikan penanda yang tidak cocok; dipanggil seketika, hanya saat himpunannya berganti.
  function buatPengatur({ gambar, bersihkan, saring, jadwal = (f, ms) => setTimeout(f, ms), batal = (t) => clearTimeout(t) }) {
    let kunci = "";
    let tunda = null;
    let kunciSaring = "";
    function pasangSaring(daftar) {
      const baru = daftar ? "=" + daftar.map((g) => g.nama + "@" + g.lat + "," + g.lon).join("|") : "";
      if (baru === kunciSaring) return;
      kunciSaring = baru;
      if (saring) saring(daftar);
    }
    function kosongkan() {
      if (tunda !== null) batal(tunda);
      tunda = null;
      if (!kunci) return;
      kunci = "";
      bersihkan();
    }
    function atur(perintah) {
      pasangSaring(perintah ? perintah.cocok || perintah.gunung : null);
      const rencana = rencanaJawaban(perintah);
      if (!rencana) return kosongkan();
      const baru = JSON.stringify(rencana);
      if (baru === kunci) return;
      kosongkan();
      kunci = baru;
      tunda = jadwal(() => {
        tunda = null;
        gambar(rencana);
      }, JEDA_MS);
    }
    return { atur, bersihkan: () => { pasangSaring(null); kosongkan(); } };
  }

  return { CINCIN_KM, BATAS_CINCIN_KM, ZOOM_GUNUNG, BATAS_LEVEL, JEDA_MS, cincinJarak, rencanaTerdekat, rencanaGunung, rencanaJawaban, saringTitik, sudahTerlihat, paddingSheet, buatPengatur };
});
