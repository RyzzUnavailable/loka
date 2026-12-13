// LOKA - fasilitas umum terdekat untuk Pijak, dari data relawan OpenStreetMap lewat Overpass API publik.
//
// Permintaan hanya terjadi setelah tombol ditekan DAN dialog penjelasan disetujui (persetujuan hanya di memori).
// Yang dikirim hanya titik yang dibulatkan ke 3 desimal (sekitar 100 m). Jarak dihitung di perangkat dari titik yang
// dipilih pengguna. Satu penekanan tombol = satu permintaan, dengan batas waktu dan tanpa pengulangan otomatis.
// Tidak ada yang disimpan. Nama dari OpenStreetMap adalah data tak tepercaya: dibersihkan di sini, dan pijak.js hanya
// menampilkannya lewat textContent.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./jarak"));
  else akar.Fasilitas = pabrik(akar.Jarak);
})(typeof self !== "undefined" ? self : this, function (Jarak) {
  // Ubah bersama CSP (src/keamanan.js) dan Privasi (menu.js). Batas klien di atas timeout kueri (30 detik), karena server
  // publik bisa lambat.
  const SERVER = "https://overpass.private.coffee/api/interpreter";
  const BATAS_MS = 35 * 1000;
  const CARI_METER = 5000;
  const PER_KELOMPOK = 2;
  const PANJANG_NAMA = 80;
  const BUTIR_MAKS = 5000;
  // Dua catatan dengan jenis dan nama sama sedekat ini dianggap satu tempat (titik dan bangunan digambar terpisah).
  const KEMBAR_KM = 0.2;
  const TANPA_NAMA = "Tanpa nama di peta";

  const KELOMPOK = Object.freeze([
    { id: "kesehatan", nama: "Kesehatan" },
    { id: "keselamatan", nama: "Keselamatan" },
  ]);

  // ---- Fungsi murni ----

  const bulat3 = (n) => Math.round(n * 1000) / 1000;
  const bulatkan = (titik) => ({ lat: bulat3(titik.lat), lon: bulat3(titik.lon) });

  // Pembulatan terjadi di sini, jadi tidak ada jalan menyusun kueri dengan titik yang belum dibulatkan.
  function susunKueri(titik) {
    const t = bulatkan(titik);
    const sekitar = "(around:" + CARI_METER + "," + t.lat.toFixed(3) + "," + t.lon.toFixed(3) + ");";
    // Pencocokan persis (tanpa regex) supaya cepat. Batas jumlah per kelompok, jauh di atas isi wajar dalam 5 km.
    const cari = (kunci, nilai) => 'nwr["' + kunci + '"="' + nilai + '"]' + sekitar;
    return (
      "[out:json][timeout:30];(" + cari("amenity", "hospital") + cari("amenity", "clinic") + ");out center 300;(" +
      cari("amenity", "police") + cari("amenity", "fire_station") + cari("emergency", "assembly_point") + ");out center 200;"
    );
  }

  // Karakter kontrol, pemisah baris, dan pengatur arah teks (termasuk yang bisa membalik tampilan).
  const POLA_KONTROL = /[\u0000-\u001F\u007F-\u009F\u00AD\u061C\u180E\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/g;

  function bersihkanNama(nilai) {
    if (typeof nilai !== "string") return TANPA_NAMA;
    const rapi = nilai.slice(0, 1000).replace(POLA_KONTROL, " ").replace(/\s+/g, " ").trim();
    if (!rapi) return TANPA_NAMA;
    const huruf = Array.from(rapi);
    return huruf.length > PANJANG_NAMA ? huruf.slice(0, PANJANG_NAMA - 1).join("").trim() + "…" : rapi;
  }

  function jenisDari(tag) {
    const nama = typeof tag.name === "string" ? tag.name : "";
    if (tag.emergency === "assembly_point") return { kelompok: "keselamatan", jenis: "Titik kumpul" };
    if (/puskesmas/i.test(nama) && (tag.amenity === "clinic" || tag.amenity === "hospital")) return { kelompok: "kesehatan", jenis: "Puskesmas" };
    if (tag.amenity === "hospital") return { kelompok: "kesehatan", jenis: "Rumah sakit" };
    if (tag.amenity === "clinic") return { kelompok: "kesehatan", jenis: "Klinik" };
    if (tag.amenity === "police") return { kelompok: "keselamatan", jenis: "Kantor polisi" };
    if (tag.amenity === "fire_station") return { kelompok: "keselamatan", jenis: "Pemadam kebakaran" };
    return null;
  }

  // Per kelompok: maksimal PER_KELOMPOK yang terdekat. Kelompok kosong tidak ikut. nomor berurutan (dipakai di peta).
  function ringkas(elemen, titik) {
    if (!titik || !Array.isArray(elemen)) return [];
    const semua = [];
    for (const e of elemen.slice(0, BUTIR_MAKS)) {
      if (!e || !e.tags || typeof e.tags !== "object") continue;
      const jenis = jenisDari(e.tags);
      if (!jenis) continue;
      const pusat = e.center || e;
      const jarakKm = Jarak.hitungJarakKm(titik.lat, titik.lon, pusat.lat, pusat.lon);
      if (!Number.isFinite(jarakKm)) continue;
      semua.push({ kelompok: jenis.kelompok, jenis: jenis.jenis, nama: bersihkanNama(e.tags.name), lat: pusat.lat, lon: pusat.lon, jarakKm });
    }
    semua.sort((a, b) => a.jarakKm - b.jarakKm || a.nama.localeCompare(b.nama, "id"));
    let nomor = 0;
    const hasil = [];
    for (const k of KELOMPOK) {
      const butir = [];
      for (const f of semua) {
        if (butir.length === PER_KELOMPOK) break;
        if (f.kelompok !== k.id) continue;
        const kembar = butir.some((b) => b.jenis === f.jenis && b.nama === f.nama && Jarak.hitungJarakKm(b.lat, b.lon, f.lat, f.lon) < KEMBAR_KM);
        if (!kembar) butir.push({ nomor: ++nomor, jenis: f.jenis, nama: f.nama, lat: f.lat, lon: f.lon, jarakKm: f.jarakKm });
      }
      if (butir.length) hasil.push({ id: k.id, nama: k.nama, butir });
    }
    return hasil;
  }

  // ---- Permintaan ----

  async function ambilElemen(url, titik, ambil, signal) {
    const res = await ambil(url, {
      method: "POST",
      body: new URLSearchParams({ data: susunKueri(titik) }),
      signal,
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
    });
    if (!res.ok) throw new Error("status");
    const isi = await res.json();
    // Overpass bisa menjawab 200 dengan isi terpotong dan keterangan galat di "remark".
    if (!isi || !Array.isArray(isi.elements) || /error|timed out/i.test(String(isi.remark || ""))) throw new Error("isi");
    return isi.elements;
  }

  // ---- Pengendali ----
  // ambil: fetch. mintaPersetujuan({ lanjut, nanti }): tanpa fungsi ini tidak ada yang dikirim.
  // Keadaan: awal | memuat | selesai | gagal. Hasil hanya berlaku untuk titik yang dicari.
  function buatPengendali({ ambil, mintaPersetujuan, server = SERVER, batasMs = BATAS_MS } = {}) {
    let setuju = false;
    let bertanya = false;
    let status = "awal";
    let hasil = [];
    let kunci = "";
    let nomor = 0; // jawaban yang basi (titik sudah pindah atau dibatalkan) diabaikan
    let pembatal = null;
    const pengikut = new Set();

    const kunciTitik = (t) => (t ? t.lat + "," + t.lon : "");
    const kabari = () => {
      for (const f of Array.from(pengikut)) f();
    };

    function kosongkan() {
      nomor++;
      if (pembatal) pembatal.abort();
      pembatal = null;
      status = "awal";
      hasil = [];
    }

    // Titik berganti: hasil lama dibuang. Tidak mengabari (dipanggil saat panel sedang digambar).
    function sesuaikan(titik) {
      const k = kunciTitik(titik);
      if (k === kunci) return;
      kunci = k;
      kosongkan();
    }

    async function kirim(titik) {
      const saya = ++nomor;
      const kontrol = new AbortController();
      pembatal = kontrol;
      status = "memuat";
      kabari();
      let timer;
      const lewat = new Promise((_, tolak) => {
        timer = setTimeout(() => {
          kontrol.abort();
          tolak(new Error("lewat"));
        }, batasMs);
      });
      let elemen = null;
      try {
        elemen = await Promise.race([ambilElemen(server, titik, ambil, kontrol.signal), lewat]);
      } catch (e) {
        // Semua kegagalan diperlakukan sama: pesan umum dan tombol Coba lagi.
      }
      clearTimeout(timer);
      if (saya !== nomor) return;
      pembatal = null;
      if (elemen) {
        hasil = ringkas(elemen, titik);
        status = "selesai";
      } else {
        status = "gagal";
      }
      kabari();
    }

    function cari(titik) {
      sesuaikan(titik);
      if (!titik || status === "memuat" || bertanya) return;
      if (setuju) {
        kirim(titik);
        return;
      }
      if (!mintaPersetujuan) return;
      bertanya = true;
      mintaPersetujuan({
        lanjut: () => {
          bertanya = false;
          setuju = true;
          if (kunciTitik(titik) === kunci) kirim(titik);
        },
        nanti: () => {
          bertanya = false;
        },
      });
    }

    return {
      cari,
      sesuaikan,
      // Tombol Batal saat menunggu. Persetujuan sesi tetap.
      batal() {
        if (status !== "memuat") return;
        kosongkan();
        kabari();
      },
      status: () => status,
      hasil: () => hasil,
      ikuti(f) {
        pengikut.add(f);
        return () => pengikut.delete(f);
      },
      // "Hapus data saya": hasil dan persetujuan dilupakan.
      lupa() {
        setuju = false;
        kunci = "";
        kosongkan();
        kabari();
      },
    };
  }

  return { SERVER, BATAS_MS, CARI_METER, PER_KELOMPOK, PANJANG_NAMA, TANPA_NAMA, KELOMPOK, bulatkan, susunKueri, bersihkanNama, ringkas, buatPengendali };
});
