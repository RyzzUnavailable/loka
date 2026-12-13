// LOKA - jarak garis lurus dari lokasi pengguna ke titik gunung, dan hapus data lokal.
//
// Dua bagian:
//   1. Fungsi murni: hitungJarakKm (haversine) dan teksJarak (format Indonesia).
//   2. Pengendali: satu-satunya pemilik posisi pengguna, yang hidup di variabel memori halaman.
//      Titik GPS TIDAK PERNAH disimpan. Titik manual disimpan hanya di perangkat (satu kunci,
//      KUNCI_MANUAL, berisi {v, lat, lon}) dan dihapus saat titik diganti titik GPS atau saat
//      "Hapus data saya" dipilih. Posisi apa pun TIDAK dikirim ke server dan tidak dicatat.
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
  const KUNCI_MANUAL = "loka-titik-manual";
  // Lokasi otomatis ditunda sampai peta tampil: lewat requestIdleCallback dengan batas ini (ms),
  // atau lewat setTimeout dengan jeda cadangan ini (ms) kalau browser tidak punya requestIdleCallback.
  const TUNDA_OTOMATIS_BATAS_MS = 2000;
  const TUNDA_OTOMATIS_CADANGAN_MS = 1500;

  const TEKS = {
    label: "Jarak dari lokasimu",
    tombol: "Lihat jarak",
    ulang: "Coba lagi",
    ditunda: "Lokasi belum diminta. Kamu bisa memilih titik sendiri di peta.",
    pilihTitik: "Pilih di peta",
    pilihManual: "Pilih titik manual",
    tips: "Titik kurang pas? Pilih titik manual.",
    petunjukGagal: "Lokasi tidak tersedia. Ketuk peta untuk menandai lokasimu",
    lokasiGps: "Lokasimu",
    judulTitik: "Titik lokasi",
    ubahTitik: "Ubah titik",
    pakaiGps: "Pakai GPS",
    lokasiTidakAda: "Lokasi tidak tersedia",
    manualTersimpan: "Titik manualmu disimpan di perangkat ini. Hapus lewat Menu, Hapus data saya.",
    asalGps: "Titik dari GPS",
    asalManual: "Titik pilihanmu",
    memuat: "Mencari lokasi...",
    ditolak: "Izin lokasi ditolak. Aktifkan lewat pengaturan browser jika ingin melihat jarak.",
    tidakTersedia: "Lokasi tidak tersedia saat ini.",
    tidakDidukung: "Browser ini tidak mendukung lokasi.",
    tidakTerhitung: "Jarak tidak dapat dihitung.",
    catatan: "Jarak garis lurus dari titik lokasimu ke titik gunung. Bukan tingkat bahaya.",
    dihapus: "Data di perangkat ini sudah dihapus",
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

  // Isi simpanan titik manual: hanya {v:1, lat, lon}. Mengembalikan { lat, lon } atau null kalau tidak valid.
  function bacaTitikManual(mentah) {
    let data;
    try {
      data = JSON.parse(mentah);
    } catch (e) {
      return null;
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    if (Object.keys(data).sort().join(",") !== "lat,lon,v") return null;
    if (data.v !== 1 || !lintangValid(data.lat) || !bujurValid(data.lon)) return null;
    return { lat: data.lat, lon: data.lon };
  }

  // ---- Pengendali ----
  // geolokasi: navigator.geolocation (boleh undefined kalau browser tidak mendukung).
  // saatPosisiBerubah(posisi, asal): posisi { lat, lon } atau null, asal "gps" | "manual" | null.
  //   Dipanggil saat posisi diketahui, diganti, atau dihapus.
  // saatGeser(posisi): hanya setelah "Lokasiku" berhasil; app.js menggeser peta ke titik itu.
  // saatLokasiGagal(): hanya setelah "Lokasiku" gagal atau ditolak; app.js membuka mode pilih titik.
  // saatGpsGagal(): hanya setelah "Pakai GPS" gagal (titik manual tetap); app.js menampilkan pesan singkat.
  // saatManualTersimpan(): setiap kali titik manual ditetapkan atau diubah (bukan saat dipulihkan); app.js menampilkan toast.
  // penyimpanan: fungsi yang mengembalikan localStorage (atau null). Hanya KUNCI_MANUAL yang disentuh.
  // saatPilihTitik(gunung): tombol "Pilih di peta" atau "Ubah titik" diketuk (app.js memulai mode pilih).
  // mintaPersetujuan({ izinkan, nanti }) (opsional): tampilkan penjelasan sebelum lokasi diminta pertama kali.
  // saatDitunda(): "Nanti saja" dipilih dari tombol "Lokasiku".
  // Keadaan: awal | ditunda | memuat | berhasil | ditolak | tidak-tersedia | tidak-didukung.
  function buatPengendali({ geolokasi, penyimpanan, saatPosisiBerubah, saatPilihTitik, saatGeser, saatLokasiGagal, saatGpsGagal, saatManualTersimpan, mintaPersetujuan, saatDitunda } = {}) {
    // Penjelasan sebelum izin lokasi: hanya diingat selama halaman ini terbuka, tidak disimpan.
    let sudahDijelaskan = false;
    let bertanya = false;
    let posisi = null; // { lat, lon, asal, akurasi? }, hanya di memori
    let sudahOtomatis = false;
    let keadaan = "awal";
    let nomor = 0; // jawaban lokasi yang basi (sebelum hapus) diabaikan
    let menunggu = 0; // nomor permintaan GPS yang masih jalan, 0 kalau tidak ada
    const baris = new Set(); // fungsi penyegar tiap baris yang sedang tampil
    const pengikut = new Set(); // fungsi pendengar perubahan keadaan atau posisi (ikuti)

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
      // Pengikut dikabari tiap keadaan atau posisi berubah. Satu pengikut yang gagal tidak menghentikan yang lain.
      for (const f of Array.from(pengikut)) {
        try {
          f();
        } catch (e) {
          // Pengikut bermasalah dilewati.
        }
      }
    }

    // Daftarkan fungsi yang dipanggil tiap keadaan atau posisi berubah (tanpa argumen; baca keadaan() dan posisi()).
    // Mengembalikan fungsi untuk berhenti mengikuti. Dipakai panel yang dibuka lalu ditutup, jadi harus dilepas.
    function ikuti(fungsi) {
      if (typeof fungsi !== "function") return () => {};
      pengikut.add(fungsi);
      return () => pengikut.delete(fungsi);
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

    // Penyimpanan bisa null atau melempar error (mode privat, diblokir, penuh): semua akses lewat try.
    function ambilSimpanan() {
      try {
        return typeof penyimpanan === "function" ? penyimpanan() : null;
      } catch (e) {
        return null;
      }
    }

    function simpanManual(lat, lon) {
      try {
        const s = ambilSimpanan();
        if (s) s.setItem(KUNCI_MANUAL, JSON.stringify({ v: 1, lat, lon }));
      } catch (e) {
        // Gagal menyimpan: titik tetap bekerja di memori.
      }
    }

    function hapusManual() {
      try {
        const s = ambilSimpanan();
        if (s) s.removeItem(KUNCI_MANUAL);
      } catch (e) {
        // Tidak ada yang bisa dihapus.
      }
    }

    // Satu permintaan lokasi (getCurrentPosition, sekali).
    // lokasiku: dari tombol "Lokasiku" di peta (hanya dipanggil kalau belum ada titik).
    // ganti: dari "Pakai GPS"; titik manual diganti kalau berhasil, tetap kalau gagal.
    // Kalau sudah ada titik, tampilan baris tidak diganti oleh "memuat" atau pesan galat.
    function mintaGps(lokasiku, ganti = false, otomatis = false) {
      if (keadaan === "memuat" || menunggu || bertanya) return;
      if (!lokasiku && !ganti && posisi) return;
      const adaTitik = posisi !== null;
      const gagalSemua = (keadaanBaru) => {
        if (!adaTitik) atur(keadaanBaru);
        if (lokasiku && saatLokasiGagal) saatLokasiGagal();
        if (ganti && saatGpsGagal) saatGpsGagal();
      };
      if (!geolokasi || typeof geolokasi.getCurrentPosition !== "function") {
        gagalSemua("tidak-didukung");
        return;
      }
      // Permintaan otomatis hanya terjadi saat izin sudah "granted": tidak ada prompt browser yang perlu didahului.
      if (mintaPersetujuan && !sudahDijelaskan && !otomatis) {
        bertanya = true;
        mintaPersetujuan({
          izinkan: () => {
            bertanya = false;
            sudahDijelaskan = true;
            mintaGps(lokasiku, ganti);
          },
          nanti: () => {
            bertanya = false;
            if (!posisi) atur("ditunda");
            if (lokasiku && saatDitunda) saatDitunda();
          },
        });
        return;
      }
      const saya = ++nomor;
      menunggu = saya;
      if (!adaTitik) atur("memuat");
      const berhasil = (hasil) => {
        if (menunggu === saya) menunggu = 0;
        if (saya !== nomor) return;
        const c = hasil && hasil.coords;
        if (!c || !lintangValid(c.latitude) || !bujurValid(c.longitude)) {
          gagalSemua("tidak-tersedia");
          return;
        }
        posisi = { lat: c.latitude, lon: c.longitude, asal: "gps" };
        if (angka(c.accuracy) && c.accuracy >= 0) posisi.akurasi = c.accuracy;
        hapusManual(); // titik GPS menggantikan titik manual, dan GPS sendiri tidak pernah disimpan
        atur("berhasil");
        kabari();
        if (lokasiku && saatGeser) saatGeser({ lat: posisi.lat, lon: posisi.lon });
      };
      const gagal = (galat) => {
        if (menunggu === saya) menunggu = 0;
        if (saya !== nomor) return;
        gagalSemua(galat && galat.code === 1 ? "ditolak" : "tidak-tersedia");
      };
      try {
        geolokasi.getCurrentPosition(berhasil, gagal, OPSI_LOKASI);
      } catch (e) {
        if (menunggu === saya) menunggu = 0;
        gagalSemua("tidak-tersedia");
      }
    }

    const minta = () => mintaGps(false);
    // Sudah ada titik (asal apa pun): hanya geser peta, tanpa GPS dan tanpa mengubah titik. Belum ada: minta GPS.
    const lokasiku = () => {
      if (posisi) {
        if (saatGeser) saatGeser({ lat: posisi.lat, lon: posisi.lon });
        return;
      }
      mintaGps(true);
    };
    const pakaiGps = () => mintaGps(false, true);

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
            if (status && status.state === "granted") mintaGps(false, false, true);
          },
          () => {}
        );
      } catch (e) {
        return Promise.resolve();
      }
    }

    // Titik pilihan pengguna di peta. Mengganti posisi apa pun, juga membatalkan permintaan GPS yang masih jalan.
    // Mengembalikan false kalau koordinat tidak valid.
    function setManual(lat, lon) {
      nomor++;
      menunggu = 0;
      posisi = { lat, lon, asal: "manual" };
      atur("berhasil");
      kabari();
    }

    function tetapkanManual(lat, lon) {
      if (!lintangValid(lat) || !bujurValid(lon)) return false;
      setManual(lat, lon);
      simpanManual(lat, lon);
      if (saatManualTersimpan) saatManualTersimpan();
      return true;
    }

    // Saat halaman dimuat: pulihkan titik manual yang tersimpan. Isi tidak valid diabaikan dan kuncinya dihapus.
    // Tanpa toast dan tanpa menulis ulang. Mengembalikan true kalau titik dipulihkan.
    function pulihkan() {
      let mentah = null;
      try {
        const s = ambilSimpanan();
        if (s) mentah = s.getItem(KUNCI_MANUAL);
      } catch (e) {
        return false;
      }
      if (mentah === null || mentah === undefined) return false;
      const titik = bacaTitikManual(mentah);
      if (!titik) {
        hapusManual();
        return false;
      }
      setManual(titik.lat, titik.lon);
      return true;
    }

    // Lupakan posisi dan kembalikan semua baris ke keadaan awal.
    function hapus() {
      nomor++;
      menunggu = 0;
      posisi = null;
      sudahDijelaskan = false;
      hapusManual();
      atur("awal");
      kabari();
    }

    // Tambah satu baris "Jarak dari lokasimu" ke <dl> bagian DATA. Komponen baris yang sama dengan baris
    // lain: label di kiri, nilai (angka jarak dan asal titik) di kanan. Di bawah baris, selebar penuh dan
    // rata kiri: catatan, pesan, lalu tombol. g: gunung dengan lat dan lon.
    function pasangBaris(dokumen, dl, g) {
      const barisEl = el(dokumen, "div", "baris-data__baris baris-data__baris--jarak");
      barisEl.appendChild(el(dokumen, "dt", "baris-data__label t-kecil", TEKS.label));
      const nilai = el(dokumen, "dd", "baris-data__nilai jarak__nilai");
      nilai.setAttribute("aria-live", "polite");
      const bawah = el(dokumen, "dd", "jarak__bawah");
      const status = el(dokumen, "div", "jarak__status");
      status.setAttribute("role", "status");
      status.setAttribute("tabindex", "-1");
      const tempatTombol = el(dokumen, "div", "jarak__aksi");
      bawah.appendChild(status);
      bawah.appendChild(tempatTombol);
      barisEl.appendChild(nilai);
      barisEl.appendChild(bawah);
      dl.appendChild(barisEl);

      function tombol(teks) {
        const b = el(dokumen, "button", "jarak__tombol tombol-sekunder dapat-ditekan t-isi-tebal", teks);
        b.setAttribute("type", "button");
        b.setAttribute("data-aksi", "jarak");
        b.addEventListener("click", () => {
          // Tombol hilang saat mencari. Fokus dipindah ke pesan supaya tidak jatuh ke halaman.
          // Dipindah sebelum meminta, supaya dialog penjelasan lokasi (kalau muncul) memegang fokus.
          status.focus();
          minta();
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

      function tombolGps() {
        const b = el(dokumen, "button", "jarak__tombol tombol-sekunder dapat-ditekan t-isi-tebal", TEKS.pakaiGps);
        b.setAttribute("type", "button");
        b.setAttribute("data-aksi", "pakai-gps");
        b.addEventListener("click", () => pakaiGps());
        return b;
      }

      // Satu tombol selebar penuh, dua tombol sama lebar dalam satu baris (grid 2 kolom). Teks "Pilih di peta"
      // sengaja pendek supaya dua tombol selalu muat sebaris, juga di 320.
      function aturAksi() {
        const tombolAda = Array.from(tempatTombol.children);
        tempatTombol.className = "jarak__aksi" + (tombolAda.length === 1 ? " jarak__aksi--satu" : "");
      }

      function gambar() {
        kosongkan(nilai);
        kosongkan(status);
        kosongkan(tempatTombol);
        status.setAttribute("data-keadaan", keadaan);
        if (keadaan === "memuat") {
          status.appendChild(el(dokumen, "p", "jarak__pesan t-isi", TEKS.memuat));
        } else if (keadaan === "berhasil") {
          const teks = posisi ? teksJarak(hitungJarakKm(posisi.lat, posisi.lon, g.lat, g.lon)) : "";
          if (teks) {
            nilai.appendChild(el(dokumen, "p", "jarak__angka t-isi-tebal", teks));
            nilai.appendChild(el(dokumen, "p", "jarak__asal t-kecil", posisi.asal === "manual" ? TEKS.asalManual : TEKS.asalGps));
            status.appendChild(el(dokumen, "p", "jarak__catatan t-kecil", TEKS.catatan));
            if (posisi.asal === "gps") {
              status.appendChild(el(dokumen, "p", "jarak__tips t-kecil", TEKS.tips));
              tempatTombol.appendChild(tombolPilih(TEKS.pilihManual));
            } else {
              tempatTombol.appendChild(tombolPilih(TEKS.ubahTitik));
              tempatTombol.appendChild(tombolGps());
            }
          } else {
            status.appendChild(el(dokumen, "p", "jarak__pesan t-isi", TEKS.tidakTerhitung));
          }
        } else if (keadaan === "ditolak" || keadaan === "tidak-tersedia") {
          status.appendChild(el(dokumen, "p", "jarak__pesan t-isi", keadaan === "ditolak" ? TEKS.ditolak : TEKS.tidakTersedia));
          tempatTombol.appendChild(tombol(TEKS.ulang));
          tempatTombol.appendChild(tombolPilih(TEKS.pilihTitik));
        } else if (keadaan === "ditunda") {
          status.appendChild(el(dokumen, "p", "jarak__pesan t-isi", TEKS.ditunda));
          tempatTombol.appendChild(tombol(TEKS.tombol));
          tempatTombol.appendChild(tombolPilih(TEKS.pilihTitik));
        } else if (keadaan === "tidak-didukung") {
          status.appendChild(el(dokumen, "p", "jarak__pesan t-isi", TEKS.tidakDidukung));
          tempatTombol.appendChild(tombolPilih(TEKS.pilihTitik));
        } else {
          tempatTombol.appendChild(tombol(TEKS.tombol));
        }
        aturAksi();
      }

      baris.add({ elemen: barisEl, gambar });
      gambar();
      return barisEl;
    }

    return { minta, lokasiku, pakaiGps, pulihkan, mulaiOtomatis, hapus, tetapkanManual, pasangBaris, keadaan: () => keadaan, adaPosisi: () => posisi !== null, posisi: () => (posisi ? { lat: posisi.lat, lon: posisi.lon, asal: posisi.asal } : null), ikuti };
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
