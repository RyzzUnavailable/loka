// LOKA - logika data gunung (tanpa DOM, tanpa Leaflet).
// Dipakai halaman di browser dan dites di Node (lihat test/gunung.test.js).
//
// Status ditampilkan persis seperti MAGMA: tidak ditafsirkan ulang dan tidak
// diprediksi. Data yang tidak bisa ditampilkan dihitung dan dilaporkan, bukan
// ditebak atau diperbaiki diam-diam.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik();
  else akar.Gunung = pabrik();
})(typeof self !== "undefined" ? self : this, function () {
  const LABEL_LEVEL = {
    1: "Level I (Normal)",
    2: "Level II (Waspada)",
    3: "Level III (Siaga)",
    4: "Level IV (Awas)",
  };
  const DAFTAR_LEVEL = [1, 2, 3, 4];
  const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const BATAS_TERTINGGAL_MS = 15 * 60 * 1000; // 15 menit
  const TIDAK_TERSEDIA = "Tidak tersedia";

  // Angka atau teks angka jadi angka. Selain itu null.
  // (Dokumentasi tidak menyebut tipe field, jadi dua-duanya diterima.)
  function ubahAngka(nilai) {
    if (typeof nilai === "number") return Number.isFinite(nilai) ? nilai : null;
    if (typeof nilai === "string" && nilai.trim() !== "") {
      const angka = Number(nilai.trim().replace(",", "."));
      return Number.isFinite(angka) ? angka : null;
    }
    return null;
  }

  // Level hanya 1 sampai 4 (bilangan bulat). Selain itu null.
  function normalisasiLevel(nilai) {
    const angka = ubahAngka(nilai);
    return Number.isInteger(angka) && angka >= 1 && angka <= 4 ? angka : null;
  }

  function labelLevel(level) {
    return LABEL_LEVEL[level] || null;
  }

  // Nama di dalam kurung pada label ("Level II (Waspada)" jadi "Waspada"). Dipakai legenda
  // ringkas. Tidak menulis nama baru: tetap satu sumber, yaitu LABEL_LEVEL.
  function namaPendek(level) {
    const label = LABEL_LEVEL[level];
    const cocok = label && /\(([^)]+)\)$/.exec(label);
    return cocok ? cocok[1] : null;
  }

  // Koordinat valid: angka hingga, lintang -90..90, bujur -180..180.
  // Pasangan tepat (0, 0) dianggap tidak valid (biasanya pengisi kosong).
  function normalisasiKoordinat(lat, lon) {
    const y = ubahAngka(lat);
    const x = ubahAngka(lon);
    if (y === null || x === null) return null;
    if (y < -90 || y > 90 || x < -180 || x > 180) return null;
    if (y === 0 && x === 0) return null;
    return { lat: y, lon: x };
  }

  function ubahTeks(nilai) {
    if (typeof nilai === "string") return nilai.trim();
    if (typeof nilai === "number" && Number.isFinite(nilai)) return String(nilai);
    return "";
  }

  function namaUntukCatatan(item) {
    const nama = item && typeof item === "object" ? ubahTeks(item.ga_nama_gapi) : "";
    return nama || "(tanpa nama)";
  }

  // Satu item dari API jadi objek siap tampil, atau alasan kenapa tidak bisa.
  // alasan: "bentuk" | "koordinat" | "level"
  function normalisasiGunung(item) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return { ok: false, nama: "(tanpa nama)", alasan: "bentuk" };
    }
    const nama = namaUntukCatatan(item);
    const koordinat = normalisasiKoordinat(item.ga_lat_gapi, item.ga_lon_gapi);
    if (!koordinat) return { ok: false, nama, alasan: "koordinat" };
    const level = normalisasiLevel(item.ga_status);
    if (level === null) return { ok: false, nama, alasan: "level" };

    const elevasi = ubahAngka(item.ga_elev_gapi);
    return {
      ok: true,
      gunung: {
        kode: ubahTeks(item.ga_code),
        nama: nama === "(tanpa nama)" ? "Nama tidak tersedia" : nama,
        kabupaten: ubahTeks(item.ga_kab_gapi) || TIDAK_TERSEDIA,
        provinsi: ubahTeks(item.ga_prov_gapi) || TIDAK_TERSEDIA,
        elevasi,
        lat: koordinat.lat,
        lon: koordinat.lon,
        level,
      },
    };
  }

  // Seluruh daftar dari API. Tidak pernah melempar error.
  // hitung: jumlah gunung yang tampil per level (level tanpa gunung = 0).
  function prosesDaftar(daftar) {
    const gunung = [];
    const dilewati = [];
    const hitung = { 1: 0, 2: 0, 3: 0, 4: 0 };
    if (Array.isArray(daftar)) {
      for (const item of daftar) {
        const hasil = normalisasiGunung(item);
        if (hasil.ok) {
          gunung.push(hasil.gunung);
          hitung[hasil.gunung.level] += 1;
        } else {
          dilewati.push({ nama: hasil.nama, alasan: hasil.alasan });
        }
      }
    }
    return { gunung, dilewati, hitung };
  }

  function teksElevasi(elevasi) {
    if (elevasi === null || elevasi === undefined) return TIDAK_TERSEDIA;
    // Satuan: meter di atas permukaan laut (mdpl), sesuai dokumentasi resmi.
    return elevasi.toLocaleString("id-ID") + " mdpl";
  }

  // "2026-12-11T03:05:00.000Z" jadi "11 Des 2026, 10.05 WIB".
  // WIB = UTC+7 tanpa perubahan musim, jadi cukup tambah 7 jam.
  function formatWaktuWib(iso) {
    const ms = typeof iso === "string" ? Date.parse(iso) : NaN;
    if (Number.isNaN(ms)) return null;
    const w = new Date(ms + 7 * 60 * 60 * 1000);
    const dua = (n) => String(n).padStart(2, "0");
    return (
      w.getUTCDate() + " " + BULAN[w.getUTCMonth()] + " " + w.getUTCFullYear() +
      ", " + dua(w.getUTCHours()) + "." + dua(w.getUTCMinutes()) + " WIB"
    );
  }

  // Usia data. tertinggal = true kalau lebih tua dari 15 menit.
  // Ini soal usia data saja, bukan penilaian bahaya.
  function usiaData(iso, sekarangMs, batasMs) {
    const ms = typeof iso === "string" ? Date.parse(iso) : NaN;
    if (Number.isNaN(ms)) return null;
    const umur = Math.max(0, sekarangMs - ms);
    return {
      menit: Math.floor(umur / 60000),
      tertinggal: umur > (batasMs === undefined ? BATAS_TERTINGGAL_MS : batasMs),
    };
  }

  // Umur data sebagai teks yang mudah dibaca. Hanya format: di bawah 60 menit "N menit lalu",
  // 1 sampai 47 jam "N jam lalu", 48 jam ke atas "N hari lalu". Dibulatkan ke bawah.
  function teksUmur(menit) {
    const m = Number.isFinite(menit) ? Math.max(0, Math.floor(menit)) : 0;
    if (m < 60) return m + " menit lalu";
    if (m < 48 * 60) return Math.floor(m / 60) + " jam lalu";
    return Math.floor(m / (24 * 60)) + " hari lalu";
  }

  // Ringkasan data yang tidak ditampilkan, untuk catatan di halaman.
  function ringkasDilewati(dilewati) {
    const jumlah = { koordinat: 0, level: 0, bentuk: 0 };
    for (const d of dilewati) jumlah[d.alasan] += 1;
    const bagian = [];
    if (jumlah.koordinat) bagian.push(jumlah.koordinat + " karena koordinat tidak valid");
    if (jumlah.level) bagian.push(jumlah.level + " karena level tidak dikenal");
    if (jumlah.bentuk) bagian.push(jumlah.bentuk + " karena bentuk data tidak dikenal");
    if (dilewati.length === 0) return null;
    return dilewati.length + " gunung tidak ditampilkan (" + bagian.join(", ") + ")";
  }

  return {
    LABEL_LEVEL,
    DAFTAR_LEVEL,
    BATAS_TERTINGGAL_MS,
    TIDAK_TERSEDIA,
    ubahAngka,
    normalisasiLevel,
    labelLevel,
    namaPendek,
    normalisasiKoordinat,
    normalisasiGunung,
    prosesDaftar,
    teksElevasi,
    formatWaktuWib,
    usiaData,
    teksUmur,
    ringkasDilewati,
  };
});
