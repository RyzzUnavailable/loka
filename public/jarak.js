// LOKA - jarak garis lurus dari lokasi pengguna ke titik gunung, dan hapus data lokal.
//
// Dua bagian:
//   1. Fungsi murni: hitungJarakKm (haversine) dan teksJarak (format Indonesia).
//   2. Pengendali: satu-satunya pemilik posisi pengguna, yang hanya hidup di variabel memori
//      halaman ini. Posisi TIDAK ditulis ke penyimpanan apa pun, TIDAK dikirim ke server, dan
//      hilang saat halaman dimuat ulang atau saat "Hapus data saya" dipilih.
//
// Lokasi diminta lewat getCurrentPosition, satu kali per permintaan (tanpa watchPosition), hanya:
//   - setelah peta tampil pertama kali (ditunda, jadwalkanOtomatis) DAN izin lokasi sudah "granted", atau
//   - saat pengguna mengetuk "Lihat jarak" atau tombol "Lokasiku" di peta.
// Izin "prompt", "denied", atau API permissions tidak ada: tidak ada permintaan apa pun saat halaman dibuka.
// Kalau lokasi ditolak atau gagal, pengguna bisa memilih titik sendiri di peta (asal "manual").
// Penanda di peta dan mode pilih titik digambar app.js lewat callback di bawah, bukan di sini.
// Jarak hanya angka dan catatan. Tidak diberi warna level, tidak dibandingkan dengan zona atau
// radius, dan tidak disertai penilaian apa pun. Semua teks lewat createElement dan textContent.
// Parameter "dokumen" dan "geolokasi" diberikan dari luar supaya bisa dites di Node.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./tampilan"));
  else akar.Jarak = pabrik(akar.Tampilan);
})(typeof self !== "undefined" ? self : this, function (Tampilan) {
  const { el, kosongkan } = Tampilan;

  const JARI_JARI_BUMI_KM = 6371;
  const OPSI_LOKASI = { enableHighAccuracy: false, timeout: 10000 };
  const AWALAN_KUNCI = "loka-";
  // Lokasi otomatis ditunda sampai peta tampil: lewat requestIdleCallback dengan batas ini (ms),
  // atau lewat setTimeout dengan jeda cadangan ini (ms) kalau browser tidak punya requestIdleCallback.
  const TUNDA_OTOMATIS_BATAS_MS = 2000;
  const TUNDA_OTOMATIS_CADANGAN_MS = 1500;

  const TEKS = {
    label: "Jarak dari lokasimu",
    tombol: "Lihat jarak",
    ulang: "Coba lagi",
    pilihTitik: "Pilih titik di peta",
    pilihManual: "Pilih titik manual",
    tips: "Titik kurang pas? Pilih titik manual.",
    petunjukGagal: "Lokasi tidak tersedia. Ketuk peta untuk menandai lokasimu",
    lokasiGps: "Lokasimu",
    ubahTitik: "Ubah titik",
    asalGps: "Titik dari GPS",
    asalManual: "Titik pilihanmu",
    memuat: "Mencari lokasi...",
    ditolak: "Izin lokasi ditolak. Aktifkan lewat pengaturan browser jika ingin melihat jarak.",
    tidakTersedia: "Lokasi tidak tersedia saat ini.",
    tidakDidukung: "Browser ini tidak mendukung lokasi.",
    tidakTerhitung: "Jarak tidak dapat dihitung.",
    catatan: "Jarak garis lurus dari titik lokasimu ke titik gunung. Bukan tingkat bahaya.",
    dihapus: "Data lokal LOKA di browser ini sudah dihapus. LOKA tidak menyimpan lokasi atau data pribadi di server.",
  };

  // ---- Fungsi murni ----

  const angka = (n) => typeof n === "number" && Number.isFinite(n);
  const lintangValid = (n) => angka(n) && n >= -90 && n <= 90;
  const bujurValid = (n) => angka(n) && n >= -180 && n <= 180;
  const radian = (derajat) => (derajat * Math.PI) / 180;

  // Haversine, jari-jari bumi 6371 km. Nilai tidak valid menghasilkan NaN.
  function hitungJarakKm(lat1, lon1, lat2, lon2) {
    if (!lintangValid(lat1) || !lintangValid(lat2) || !bujurValid(lon1) || !bujurValid(lon2)) return NaN;
    const dLat = radian(lat2 - lat1);
    const dLon = radian(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(radian(lat1)) * Math.cos(radian(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * JARI_JARI_BUMI_KM * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  const ribuan = (bulat) => String(bulat).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  // Di bawah 1 km: meter, dibulatkan ke 10 terdekat ("350 m"). 1 sampai 100 km: satu desimal
  // dengan koma ("12,3 km"). Di atas 100 km: tanpa desimal, ribuan bertitik ("1.250 km").
  // Nilai tidak valid atau negatif menghasilkan "".
  function teksJarak(km) {
    if (!angka(km) || km < 0) return "";
    const meter = Math.round((km * 1000) / 10) * 10;
    if (meter < 1000) return meter + " m";
    const satuDesimal = Math.round(km * 10) / 10;
    if (satuDesimal < 100) return satuDesimal.toFixed(1).replace(".", ",") + " km";
    return ribuan(Math.round(km)) + " km";
  }

  // Hapus kunci milik LOKA (awalan "loka-") dari satu penyimpanan browser. Mengembalikan jumlah
  // kunci yang dihapus. Penyimpanan yang tidak ada atau melempar error dilewati.
  function hapusPenyimpanan(penyimpanan) {
    if (!penyimpanan) return 0;
    let dihapus = 0;
    try {
      const kunci = [];
      for (let i = 0; i < penyimpanan.length; i++) {
        const k = penyimpanan.key(i);
        if (typeof k === "string" && k.startsWith(AWALAN_KUNCI)) kunci.push(k);
      }
      for (const k of kunci) {
        penyimpanan.removeItem(k);
        dihapus++;
      }
    } catch (e) {
      // Penyimpanan diblokir browser: tidak ada yang bisa dihapus.
    }
    return dihapus;
  }

  // ---- Pengendali ----
  // geolokasi: navigator.geolocation (boleh undefined kalau browser tidak mendukung).
  // saatPosisiBerubah(posisi, asal): posisi { lat, lon } atau null, asal "gps" | "manual" | null.
  //   Dipanggil saat posisi diketahui, diganti, atau dihapus.
  // saatGeser(posisi): hanya setelah "Lokasiku" berhasil; app.js menggeser peta ke titik itu.
  // saatLokasiGagal(): hanya setelah "Lokasiku" gagal atau ditolak; app.js membuka mode pilih titik.
  // saatPilihTitik(gunung): tombol "Pilih titik di peta" atau "Ubah titik" diketuk (app.js memulai mode pilih).
  // Keadaan: awal | memuat | berhasil | ditolak | tidak-tersedia | tidak-didukung.
  function buatPengendali({ geolokasi, saatPosisiBerubah, saatPilihTitik, saatGeser, saatLokasiGagal } = {}) {
    let posisi = null; // { lat, lon, asal, akurasi? }, hanya di memori
    let sudahOtomatis = false;
    let keadaan = "awal";
    let nomor = 0; // jawaban lokasi yang basi (sebelum hapus) diabaikan
    const baris = new Set(); // fungsi penyegar tiap baris yang sedang tampil

    function segarkan() {
      for (const b of Array.from(baris)) {
        // Baris yang sudah lepas dari halaman (detail dibangun ulang) dibuang.
        if (b.elemen.isConnected === false) baris.delete(b);
        else b.gambar();
      }
    }

    function atur(baru) {
      keadaan = baru;
      segarkan();
    }

    function kabari() {
      if (!saatPosisiBerubah) return;
      if (!posisi) {
        saatPosisiBerubah(null, null);
        return;
      }
      const p = { lat: posisi.lat, lon: posisi.lon };
      if (posisi.akurasi !== undefined) p.akurasi = posisi.akurasi;
      saatPosisiBerubah(p, posisi.asal);
    }

    // Satu permintaan lokasi (getCurrentPosition, sekali). lokasiku: dari tombol "Lokasiku" di peta.
    // Kalau sudah ada titik, tampilan baris tidak diganti oleh "memuat" atau pesan galat.
    function mintaGps(lokasiku) {
      if (keadaan === "memuat") return;
      if (!lokasiku && posisi) return;
      if (lokasiku && posisi && posisi.asal === "gps") {
        if (saatGeser) saatGeser({ lat: posisi.lat, lon: posisi.lon });
        return;
      }
      const adaTitik = posisi !== null;
      const gagalSemua = (keadaanBaru) => {
        if (!adaTitik) atur(keadaanBaru);
        if (lokasiku && saatLokasiGagal) saatLokasiGagal();
      };
      if (!geolokasi || typeof geolokasi.getCurrentPosition !== "function") {
        gagalSemua("tidak-didukung");
        return;
      }
      const saya = ++nomor;
      if (!adaTitik) atur("memuat");
      const berhasil = (hasil) => {
        if (saya !== nomor) return;
        const c = hasil && hasil.coords;
        if (!c || !lintangValid(c.latitude) || !bujurValid(c.longitude)) {
          gagalSemua("tidak-tersedia");
          return;
        }
        posisi = { lat: c.latitude, lon: c.longitude, asal: "gps" };
        if (angka(c.accuracy) && c.accuracy >= 0) posisi.akurasi = c.accuracy;
        atur("berhasil");
        kabari();
        if (lokasiku && saatGeser) saatGeser({ lat: posisi.lat, lon: posisi.lon });
      };
      const gagal = (galat) => {
        if (saya !== nomor) return;
        gagalSemua(galat && galat.code === 1 ? "ditolak" : "tidak-tersedia");
      };
      try {
        geolokasi.getCurrentPosition(berhasil, gagal, OPSI_LOKASI);
      } catch (e) {
        gagalSemua("tidak-tersedia");
      }
    }

    const minta = () => mintaGps(false);
    const lokasiku = () => mintaGps(true);

    // Saat halaman dibuka: hanya kalau izin lokasi sudah "granted", minta satu kali.
    // Status lain, atau API permissions tidak ada: tidak meminta apa pun.
    // Mengembalikan promise yang selesai setelah pemeriksaan (untuk tes).
    function mulaiOtomatis(izin) {
      if (sudahOtomatis) return Promise.resolve();
      sudahOtomatis = true;
      if (!izin || typeof izin.query !== "function") return Promise.resolve();
      try {
        return Promise.resolve(izin.query({ name: "geolocation" })).then(
          (status) => {
            if (status && status.state === "granted") minta();
          },
          () => {}
        );
      } catch (e) {
        return Promise.resolve();
      }
    }

    // Titik pilihan pengguna di peta. Mengganti posisi apa pun, juga membatalkan permintaan GPS yang masih jalan.
    // Mengembalikan false kalau koordinat tidak valid.
    function tetapkanManual(lat, lon) {
      if (!lintangValid(lat) || !bujurValid(lon)) return false;
      nomor++;
      posisi = { lat, lon, asal: "manual" };
      atur("berhasil");
      kabari();
      return true;
    }

    // Lupakan posisi dan kembalikan semua baris ke keadaan awal.
    function hapus() {
      nomor++;
      posisi = null;
      atur("awal");
      kabari();
    }

    // Tambah satu baris "Jarak dari lokasimu" ke <dl> bagian DATA (pola sama dengan baris lain).
    // g: gunung dengan lat dan lon.
    function pasangBaris(dokumen, dl, g) {
      const barisEl = el(dokumen, "div", "baris-data__baris");
      barisEl.appendChild(el(dokumen, "dt", "baris-data__label t-kecil", TEKS.label));
      const nilai = el(dokumen, "dd", "baris-data__nilai jarak__nilai");
      const status = el(dokumen, "div", "jarak__status");
      status.setAttribute("role", "status");
      status.setAttribute("tabindex", "-1");
      const tempatTombol = el(dokumen, "div", "jarak__aksi");
      nilai.appendChild(status);
      nilai.appendChild(tempatTombol);
      barisEl.appendChild(nilai);
      dl.appendChild(barisEl);

      function tombol(teks) {
        const b = el(dokumen, "button", "jarak__tombol tombol-sekunder dapat-ditekan t-isi-tebal", teks);
        b.setAttribute("type", "button");
        b.setAttribute("data-aksi", "jarak");
        b.addEventListener("click", () => {
          minta();
          // Tombol hilang saat mencari. Fokus dipindah ke pesan supaya tidak jatuh ke halaman.
          status.focus();
        });
        return b;
      }

      function tombolPilih(teks) {
        const b = el(dokumen, "button", "jarak__tombol tombol-sekunder dapat-ditekan t-isi-tebal", teks);
        b.setAttribute("type", "button");
        b.setAttribute("data-aksi", "pilih-titik");
        b.addEventListener("click", () => {
          if (saatPilihTitik) saatPilihTitik(g);
        });
        return b;
      }

      function gambar() {
        kosongkan(status);
        kosongkan(tempatTombol);
        status.setAttribute("data-keadaan", keadaan);
        if (keadaan === "memuat") {
          status.appendChild(el(dokumen, "p", "jarak__pesan t-isi", TEKS.memuat));
        } else if (keadaan === "berhasil") {
          const teks = posisi ? teksJarak(hitungJarakKm(posisi.lat, posisi.lon, g.lat, g.lon)) : "";
          if (teks) {
            status.appendChild(el(dokumen, "p", "jarak__angka t-isi-tebal", teks));
            status.appendChild(el(dokumen, "p", "jarak__asal t-kecil", posisi.asal === "manual" ? TEKS.asalManual : TEKS.asalGps));
            status.appendChild(el(dokumen, "p", "jarak__catatan t-kecil", TEKS.catatan));
            if (posisi.asal === "gps") {
              status.appendChild(el(dokumen, "p", "jarak__tips t-kecil", TEKS.tips));
              tempatTombol.appendChild(tombolPilih(TEKS.pilihManual));
            } else {
              tempatTombol.appendChild(tombolPilih(TEKS.ubahTitik));
            }
          } else {
            status.appendChild(el(dokumen, "p", "jarak__pesan t-isi", TEKS.tidakTerhitung));
          }
        } else if (keadaan === "ditolak" || keadaan === "tidak-tersedia") {
          status.appendChild(el(dokumen, "p", "jarak__pesan t-isi", keadaan === "ditolak" ? TEKS.ditolak : TEKS.tidakTersedia));
          tempatTombol.appendChild(tombol(TEKS.ulang));
          tempatTombol.appendChild(tombolPilih(TEKS.pilihTitik));
        } else if (keadaan === "tidak-didukung") {
          status.appendChild(el(dokumen, "p", "jarak__pesan t-isi", TEKS.tidakDidukung));
          tempatTombol.appendChild(tombolPilih(TEKS.pilihTitik));
        } else {
          tempatTombol.appendChild(tombol(TEKS.tombol));
        }
      }

      baris.add({ elemen: barisEl, gambar });
      gambar();
      return barisEl;
    }

    return { minta, lokasiku, mulaiOtomatis, hapus, tetapkanManual, pasangBaris, keadaan: () => keadaan, adaPosisi: () => posisi !== null };
  }

  // Jadwalkan mulaiOtomatis satu kali, tidak sinkron. Dipanggil app.js setelah peta tampil pertama kali.
  // lingkungan: { requestIdleCallback, setTimeout } (diberikan dari luar supaya bisa dites di Node).
  // Hanya menjadwalkan; izin tetap diperiksa di mulaiOtomatis (hanya "granted" yang meminta lokasi).
  function jadwalkanOtomatis(pengendali, izin, lingkungan = {}) {
    let sudah = false;
    const jalan = () => {
      if (sudah) return;
      sudah = true;
      pengendali.mulaiOtomatis(izin);
    };
    if (typeof lingkungan.requestIdleCallback === "function") {
      lingkungan.requestIdleCallback(jalan, { timeout: TUNDA_OTOMATIS_BATAS_MS });
    } else if (typeof lingkungan.setTimeout === "function") {
      lingkungan.setTimeout(jalan, TUNDA_OTOMATIS_CADANGAN_MS);
    }
  }

  // ---- Mode pilih titik ----
  // Logika mode ada di sini (bisa dites di Node); app.js hanya memasang tampilan dan peta lewat callback.
  //   pengendali  hasil buatPengendali (tetapkanManual dipanggil saat peta diketuk)
  //   saatMulai() tutup Detail sementara dan tampilkan petunjuk
  //   saatAkhir(kunci) sembunyikan petunjuk; kunci = gunung yang Detailnya dibuka lagi, atau null
  function buatModePilih({ pengendali, saatMulai, saatAkhir }) {
    let aktif = null; // { kunci } selama mode berjalan

    function akhiri(bukaLagi) {
      if (!aktif) return;
      const { kunci } = aktif;
      aktif = null;
      saatAkhir(bukaLagi ? kunci : null);
    }

    return {
      aktif: () => aktif !== null,
      mulai(kunci) {
        if (aktif) return;
        aktif = { kunci };
        saatMulai();
      },
      // Ketukan peta. Mengembalikan true kalau ketukan dipakai mode (pemanggil tidak boleh menutup sheet).
      pilih(lat, lon) {
        if (!aktif) return false;
        pengendali.tetapkanManual(lat, lon);
        akhiri(true);
        return true;
      },
      // Batal atau Esc: posisi tidak berubah. bukaLagi false dipakai "Hapus data saya" (tanpa membuka Detail).
      batal(bukaLagi = true) {
        akhiri(bukaLagi);
      },
    };
  }

  return { TEKS, OPSI_LOKASI, TUNDA_OTOMATIS_BATAS_MS, TUNDA_OTOMATIS_CADANGAN_MS, jadwalkanOtomatis, buatModePilih, hitungJarakKm, teksJarak, hapusPenyimpanan, buatPengendali };
});
