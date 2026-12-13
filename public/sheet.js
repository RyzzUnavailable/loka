// LOKA - sheet gunung terpilih: ringkas dan penuh (DESIGN v1.1, 8.8, 8.11, 8.12, 8.14),
// toast kecil untuk "Bagikan" (8.15), fokus dan ARIA (11).
//
// Pengganti popup Leaflet. Semua teks ditulis lewat createElement dan textContent (tanpa
// innerHTML, dijaga tes). Parameter dari luar (dokumen, navigator, jadwal) supaya bisa dites
// di Node dengan DOM palsu.
//
// Status ditulis persis seperti label MAGMA (Gunung.labelLevel). Tidak ada ikon peringatan,
// kata sifat tambahan, atau tafsiran status.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./gunung"), require("./tampilan"));
  else akar.Sheet = pabrik(akar.Gunung, akar.Tampilan);
})(typeof self !== "undefined" ? self : this, function (Gunung, Tampilan) {
  const el = Tampilan.el;
  const NS_SVG = "http://www.w3.org/2000/svg";

  const ID_JUDUL = "sheet-judul";
  // Judul detail di panel kiri PC (21.2). Id berbeda supaya tetap satu id per halaman.
  const ID_JUDUL_PANEL = "panel-detail-judul";
  const SUMBER = "MAGMA Indonesia, PVMBG";
  const PENAFIAN = "Bukan kanal peringatan resmi PVMBG.";
  const LANGKAH = "Cek lagi sebelum berangkat.";
  // Swipe ke bawah minimal 48px (satu target sentuh) dan lebih tegak daripada mendatar.
  const AMBANG_GESER = 48;
  const LAMA_TOAST_MS = 4000; // 8.15: tampil 4 detik
  const BATAS_TUMPUK = 20; // nilai baris DATA lebih panjang dari ini ditumpuk di bawah label (Waktu data dan Sumber 22 tiga baris di 320)
  const BATAS_LAMA_MS = 6 * 60 * 60 * 1000; // 8.19: data lama kalau lebih dari 6 jam

  // Ikon 24, stroke 2, ujung bulat (sama dengan ikon plakat dan zoom).
  const IKON = {
    tutup: ["M6 6l12 12M18 6L6 18"],
    ciutkan: ["M6 9l6 6 6-6"],
    bagikan: ["M12 15V3", "M7 8l5-5 5 5", "M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"],
    muat: ["M20 12a8 8 0 1 1-2.34-5.66", "M20 4v5h-5"],
    jam: ["M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0", "M12 7v5l3 2"],
    kembali: ["M19 12H5", "M11 6l-6 6 6 6"],
  };

  // ukuran 24 (tombol) atau 16 (ikon jam di pita dan papan status, 8.19).
  function buatIkon(dokumen, nama, ukuran = 24) {
    const svg = dokumen.createElementNS(NS_SVG, "svg");
    svg.setAttribute("class", "sheet-gunung__svg" + (ukuran === 16 ? " sheet-gunung__svg--kecil" : ""));
    svg.setAttribute("width", String(ukuran));
    svg.setAttribute("height", String(ukuran));
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    for (const d of IKON[nama]) {
      const p = dokumen.createElementNS(NS_SVG, "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    }
    return svg;
  }

  // ---- Teks ----

  // "Kabupaten, Provinsi". Bagian yang tidak tersedia dibuang, bukan ditebak.
  function teksWilayah(g) {
    const bagian = [g.kabupaten, g.provinsi].filter((t) => t && t !== Gunung.TIDAK_TERSEDIA);
    return bagian.length > 0 ? bagian.join(", ") : "Wilayah tidak tersedia";
  }

  // Baris catatan di bawah judul: wilayah, lalu ketinggian kalau ada.
  function teksSubjudul(g) {
    const wilayah = teksWilayah(g);
    return g.elevasi === null || g.elevasi === undefined ? wilayah : wilayah + " · " + Gunung.teksElevasi(g.elevasi);
  }

  function teksWaktu(waktuWib) {
    return waktuWib ? "Data " + waktuWib : "Waktu data tidak diketahui";
  }

  // ---- Rekomendasi resmi ----
  // Laporan aktivitas terakhir dari /api/laporan-gunung. Isi ditampilkan apa adanya: tidak
  // dipotong, tidak ditafsirkan, tidak dibandingkan dengan level gunung.
  const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const TEKS_BELUM_ADA = "Rekomendasi belum tersedia.";

  // Cocokkan laporan ke gunung lewat kode (gunung_api.code = kode gunung). Hasil: laporan_terakhir
  // atau null kalau data belum termuat, kode kosong, atau tidak ada yang cocok.
  function cariLaporan(daftar, kode) {
    if (!Array.isArray(daftar) || kode === null || kode === undefined || kode === "") return null;
    const sasaran = String(kode);
    for (const butir of daftar) {
      if (!butir || typeof butir !== "object") continue;
      const api = butir.gunung_api;
      const l = butir.laporan_terakhir;
      if (api && api.code !== null && api.code !== undefined && String(api.code) === sasaran && l && typeof l === "object") return l;
    }
    return null;
  }

  // "2026-12-11" menjadi "11 Desember 2026". Bentuk lain dikembalikan apa adanya (tidak ditebak).
  function teksTanggalLaporan(tanggal) {
    if (typeof tanggal !== "string") return "";
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggal.trim());
    if (!m) return tanggal;
    const bulan = Number(m[2]);
    const hari = Number(m[3]);
    if (bulan < 1 || bulan > 12 || hari < 1 || hari > 31) return tanggal;
    return hari + " " + BULAN[bulan - 1] + " " + m[1];
  }

  // Pembuat kadang berisi nama ganda dipisah "#". Potongan yang sama persis jadi satu,
  // yang berbeda digabung dengan ", ". Selain itu isinya tidak diubah.
  function teksPembuat(nilai) {
    if (typeof nilai !== "string") return "";
    if (!nilai.includes("#")) return nilai;
    const potongan = nilai.split("#");
    return potongan.every((p) => p === potongan[0]) ? potongan[0] : potongan.join(", ");
  }

  // Bagian "Rekomendasi resmi" di dalam wilayah gulir Detail. konteks.laporan = { daftar, waktuWib, kondisi }.
  // Teks rekomendasi hanya lewat textContent (white-space: pre-line di CSS).
  function buatBagianRekomendasi(dokumen, g, konteks) {
    const info = konteks.laporan || {};
    const l = cariLaporan(info.daftar, g.kode);
    const bagian = el(dokumen, "section", "rekomendasi");
    bagian.appendChild(el(dokumen, "h3", "sheet-gunung__kelompok t-kapital", "Rekomendasi resmi"));
    if (!l || typeof l.rekomendasi !== "string") {
      bagian.appendChild(el(dokumen, "p", "rekomendasi__kosong t-isi", TEKS_BELUM_ADA));
    } else {
      const dl = el(dokumen, "dl", "baris-data");
      barisData(dokumen, dl, "Nomor laporan", l.noticenumber === null || l.noticenumber === undefined ? "Tidak diketahui" : String(l.noticenumber));
      barisData(dokumen, dl, "Tanggal laporan", teksTanggalLaporan(l.tanggal) || "Tidak diketahui");
      barisData(dokumen, dl, "Dibuat oleh", teksPembuat(l.dibuat_oleh) || "Tidak diketahui");
      bagian.appendChild(dl);
      bagian.appendChild(el(dokumen, "p", "rekomendasi__teks t-isi", l.rekomendasi));
    }
    const sumber = ["Sumber: " + SUMBER + "."];
    if (info.waktuWib) sumber.push("Laporan diambil " + info.waktuWib + ".");
    sumber.push(PENAFIAN);
    bagian.appendChild(el(dokumen, "p", "rekomendasi__sumber t-kecil", sumber.join(" ")));
    const lama = info.kondisi ? teksPita(info.kondisi, info.waktuWib) : "";
    if (lama) bagian.appendChild(el(dokumen, "p", "rekomendasi__lama t-kecil", lama));
    return bagian;
  }

  // ---- Pita offline dan data lama (8.19) ----
  // Kondisi: null | "offline" | "lama" | "offline-lama". Offline hanya kalau ada data simpanan
  // (payload), lama kalau waktu data lebih dari 6 jam dari sekarang. Tidak menafsirkan status.
  // Data yang dijawab service worker dari cache (header X-Loka-Sumber: cache) juga dihitung offline (19.7).
  function kondisiPita({ online, ada, diambilPada, sekarangMs, dariCache }) {
    if (!ada) return null;
    const offline = online === false || dariCache === true;
    const ms = typeof diambilPada === "string" ? Date.parse(diambilPada) : NaN;
    const lama = !Number.isNaN(ms) && sekarangMs - ms > BATAS_LAMA_MS;
    if (offline && lama) return "offline-lama";
    if (offline) return "offline";
    return lama ? "lama" : null;
  }

  // Teks persis tabel 8.19. Tanpa waktu data, kalimat waktunya dilewati, bukan ditebak.
  function teksPita(kondisi, waktuWib) {
    if (kondisi === "offline") {
      return waktuWib ? "Kamu sedang offline. Ini data simpanan " + waktuWib + "." : "Kamu sedang offline. Ini data simpanan.";
    }
    if (kondisi === "lama") {
      return "Data " + waktuWib + ", lebih dari 6 jam lalu. Muat ulang sebelum berangkat.";
    }
    if (kondisi === "offline-lama") {
      return "Kamu sedang offline. Data simpanan dari " + waktuWib + ", lebih dari 6 jam lalu.";
    }
    return "";
  }

  // Baris 3 papan status Padat saat pita dipindah ke sheet (20.2, L4).
  function teksBaris3Pita(kondisi) {
    if (kondisi === "offline" || kondisi === "offline-lama") return "Offline, data simpanan.";
    if (kondisi === "lama") return "Lebih dari 6 jam lalu.";
    return "";
  }

  // Isi yang dibagikan: nama, label persis MAGMA, waktu data, sumber, penafian. Tanpa tautan.
  function teksBagikan(g, waktuWib) {
    return [
      g.nama + ": " + Gunung.labelLevel(g.level),
      teksWaktu(waktuWib) + ".",
      "Sumber: " + SUMBER + ".",
      PENAFIAN,
    ].join("\n");
  }

  // ---- Pembangun ----

  function tombolIkon(dokumen, nama, label, garis) {
    const b = el(dokumen, "button", "sheet-gunung__ikon dapat-ditekan" + (garis ? " sheet-gunung__ikon--garis" : ""));
    b.setAttribute("type", "button");
    b.setAttribute("aria-label", label);
    b.setAttribute("data-tip", nama === "tutup" ? "Tutup" : "Bagikan status");
    b.setAttribute("data-aksi", nama);
    b.appendChild(buatIkon(dokumen, nama));
    return b;
  }

  // Baris wilayah. Ketinggian dibungkus supaya "· 1.639 mdpl" tidak terpecah saat baris turun.
  // opsi.tanpaKetinggian: detail penuh (sudah punya baris Ketinggian di DATA) hanya menulis wilayah.
  function buatWilayah(dokumen, g, kelasTeks = "t-catatan", opsi) {
    const p = el(dokumen, "p", "sheet-gunung__wilayah " + kelasTeks, teksWilayah(g));
    const tanpa = Boolean(opsi && opsi.tanpaKetinggian);
    if (!tanpa && g.elevasi !== null && g.elevasi !== undefined) {
      p.appendChild(el(dokumen, "span", "sheet-gunung__ketinggian", " · " + Gunung.teksElevasi(g.elevasi)));
    }
    return p;
  }

  function buatJudul(dokumen, g, kelasTeks, id = ID_JUDUL) {
    const judul = el(dokumen, "h2", "sheet-gunung__judul " + kelasTeks, g.nama);
    judul.setAttribute("id", id);
    // Bisa difokus lewat kode (saat sheet dibuka atau isi berganti), tidak masuk urutan Tab.
    judul.setAttribute("tabindex", "-1");
    return judul;
  }

  // Papan status (8.14): tile 48 warna level + romawi, label level persis MAGMA, waktu data.
  // Latar zaitun-100 (bukan warna level). Bukan tombol.
  // opsi.padat (sheet ringkas): menambah baris 3 untuk varian Padat 72 di layar pendek (20.2, L1).
  // Baris 3 ada di DOM tapi tersembunyi lewat CSS di luar layar pendek, jadi tidak terbaca dua kali
  // bersama kalimat langkah di bawah papan. opsi.pita: kondisi pita, untuk baris 3 saat L4.
  function buatPapanStatus(dokumen, g, waktuWib, opsi) {
    const padat = !!(opsi && opsi.padat);
    const papan = el(dokumen, "div", "papan-status" + (padat ? " papan-status--padat" : ""));
    const tile = el(dokumen, "span", "papan-status__tile papan-status__tile--" + g.level + " t-angka-besar", Tampilan.romawiLevel(g.level));
    tile.setAttribute("aria-hidden", "true");
    papan.appendChild(tile);
    const teks = el(dokumen, "div", "papan-status__teks");
    teks.appendChild(el(dokumen, "p", "papan-status__level t-subjudul", Gunung.labelLevel(g.level)));
    teks.appendChild(el(dokumen, "p", "papan-status__waktu t-catatan", teksWaktu(waktuWib)));
    if (padat) {
      teks.appendChild(el(dokumen, "p", "papan-status__baris3 papan-status__langkah t-catatan", LANGKAH));
      const kondisi = opsi.pita || null;
      if (kondisi) {
        const baris = el(dokumen, "p", "papan-status__baris3 papan-status__pita t-catatan");
        baris.appendChild(buatIkon(dokumen, "jam", 16));
        baris.appendChild(el(dokumen, "span", "", teksBaris3Pita(kondisi)));
        teks.appendChild(baris);
      }
    }
    papan.appendChild(teks);
    return papan;
  }

  // Sheet ringkas (8.8): 16 + kepala 48 + 16 + papan 64 + 16 + langkah 24 + 16 + tombol 48 + 16 = 264.
  // Judul 2 baris menambah 32 (296). aksi: { tutup, detail, bagikan }.
  function buatIsiRingkas(dokumen, g, konteks, aksi) {
    const akar = el(dokumen, "div", "sheet-gunung__isi");
    // Bagian atas (kepala, papan, langkah) dibungkus supaya di layar pendek (20.2, L5) bagian ini
    // yang digulir dan baris aksi tetap di bawah.
    const atas = el(dokumen, "div", "sheet-gunung__atas");

    const kepala = el(dokumen, "div", "sheet-gunung__kepala");
    const teks = el(dokumen, "div", "sheet-gunung__kepala-teks");
    const judul = buatJudul(dokumen, g, "t-judul");
    teks.appendChild(judul);
    teks.appendChild(buatWilayah(dokumen, g));
    kepala.appendChild(teks);
    const tutup = tombolIkon(dokumen, "tutup", "Tutup detail " + g.nama);
    tutup.addEventListener("click", aksi.tutup);
    kepala.appendChild(tutup);
    atas.appendChild(kepala);

    atas.appendChild(buatPapanStatus(dokumen, g, konteks.waktuWib, { padat: true, pita: konteks.pita }));
    atas.appendChild(el(dokumen, "p", "sheet-gunung__langkah t-kecil", LANGKAH));
    akar.appendChild(atas);

    const baris = el(dokumen, "div", "sheet-gunung__aksi");
    const detail = el(dokumen, "button", "tombol-tegas dapat-ditekan dapat-ditekan--gelap t-isi-tebal", "Lihat detail");
    detail.setAttribute("type", "button");
    detail.setAttribute("data-aksi", "detail");
    detail.addEventListener("click", aksi.detail);
    baris.appendChild(detail);
    // Tombol "Muat ulang" pindah ke sini saat pita disembunyikan di layar pendek (20.2, L4).
    // Di luar L4 tersembunyi lewat CSS (tidak terbaca dua kali bersama pita).
    if (konteks.pita) {
      const muat = tombolIkon(dokumen, "muat", "Muat ulang data", true);
      muat.className += " sheet-gunung__muat-ulang";
      if (aksi.muatUlang) muat.addEventListener("click", aksi.muatUlang);
      baris.appendChild(muat);
    }
    const bagikan = tombolIkon(dokumen, "bagikan", "Bagikan status " + g.nama, true);
    bagikan.addEventListener("click", aksi.bagikan);
    baris.appendChild(bagikan);
    akar.appendChild(baris);

    return { akar, judul };
  }

  // Keadaan memuat (8.8): judul skeleton 160x24 dan papan status skeleton, latar zaitun-100,
  // aria-busy. Tidak ada teks gunung atau status. Judul tetap h2 ber-id supaya aria-labelledby
  // dialog menunjuk ke sesuatu (teks tersembunyi visual).
  function buatIsiMemuat(dokumen, aksi) {
    const akar = el(dokumen, "div", "sheet-gunung__isi sheet-gunung__isi--memuat");
    akar.setAttribute("aria-busy", "true");
    const atas = el(dokumen, "div", "sheet-gunung__atas");

    const kepala = el(dokumen, "div", "sheet-gunung__kepala");
    const teks = el(dokumen, "div", "sheet-gunung__kepala-teks");
    const judul = el(dokumen, "h2", "sheet-gunung__judul sheet-gunung__skeleton-judul");
    judul.setAttribute("id", ID_JUDUL);
    judul.setAttribute("tabindex", "-1");
    judul.appendChild(el(dokumen, "span", "info-label", "Memuat data gunung"));
    teks.appendChild(judul);
    kepala.appendChild(teks);
    const tutup = tombolIkon(dokumen, "tutup", "Tutup detail");
    if (aksi && aksi.tutup) tutup.addEventListener("click", aksi.tutup);
    kepala.appendChild(tutup);
    atas.appendChild(kepala);

    const papan = el(dokumen, "div", "papan-status papan-status--memuat");
    papan.setAttribute("aria-hidden", "true");
    papan.appendChild(el(dokumen, "span", "papan-status__tile papan-status__skeleton"));
    const garis = el(dokumen, "div", "papan-status__teks");
    garis.appendChild(el(dokumen, "span", "papan-status__skeleton papan-status__skeleton-garis"));
    garis.appendChild(el(dokumen, "span", "papan-status__skeleton papan-status__skeleton-garis papan-status__skeleton-garis--pendek"));
    papan.appendChild(garis);
    atas.appendChild(papan);
    akar.appendChild(atas);

    return { akar, judul, memuat: true };
  }

  // Satu baris data (8.12) di dalam <dl>: label kiri (kolom lebar tetap), nilai kanan, rata atas.
  // Nilai lebih panjang dari BATAS_TUMPUK karakter akan lebih dari 2 baris di 320: baris itu
  // menumpuk label di atas nilai (nilai selebar penuh, rata kiri).
  function barisData(dokumen, dl, label, nilai) {
    const tumpuk = String(nilai).length > BATAS_TUMPUK;
    const baris = el(dokumen, "div", "baris-data__baris" + (tumpuk ? " baris-data__baris--tumpuk" : ""));
    baris.appendChild(el(dokumen, "dt", "baris-data__label t-kecil", label));
    baris.appendChild(el(dokumen, "dd", "baris-data__nilai t-isi-tebal", nilai));
    dl.appendChild(baris);
  }

  // Sheet penuh (8.8): kepala (ciutkan, judul, tutup), wilayah, papan status tetap di atas;
  // bagian DATA bergulir; baris aksi tetap di bawah.
  // Bagian "KETERANGAN RESMI" dan tombol "Sumber di MAGMA" belum ada: data /api/gunung tidak
  // memuat teks keterangan, dan belum ada alamat halaman publik per gunung. Tidak diisi karangan.
  // opsi.panel (21.2): dipakai di panel kiri PC. Baris atas 48 berisi tombol "Daftar" (aksi.kembali) di
  // kiri dan tombol ikon Bagikan di kanan. Tidak ada tombol tutup: satu cara kembali saja ("Daftar", atau Esc).
  // Judul (t-judul) dan subjudul turun ke bawahnya. Baris aksi bawah tidak ada, jadi area DATA lebih lega.
  // Isi lainnya sama persis dengan sheet.
  function buatIsiPenuh(dokumen, g, konteks, aksi, opsi) {
    const diPanel = Boolean(opsi && opsi.panel);
    const akar = el(dokumen, "div", "sheet-gunung__isi sheet-gunung__isi--penuh");

    const kepala = el(dokumen, "div", "sheet-gunung__kepala");
    if (diPanel) {
      const kembali = el(dokumen, "button", "panel-kembali dapat-ditekan");
      kembali.setAttribute("type", "button");
      kembali.setAttribute("aria-label", "Kembali ke Daftar");
      kembali.setAttribute("data-tip", "Kembali ke daftar");
      kembali.setAttribute("data-aksi", "kembali");
      kembali.appendChild(buatIkon(dokumen, "kembali"));
      kembali.appendChild(el(dokumen, "span", "t-isi-tebal", "Daftar"));
      kembali.addEventListener("click", aksi.kembali);
      kepala.appendChild(kembali);
    } else {
      const ciutkan = tombolIkon(dokumen, "ciutkan", "Ciutkan detail");
      ciutkan.addEventListener("click", aksi.ciutkan);
      kepala.appendChild(ciutkan);
    }
    // Judul halaman 32/40 (t-halaman) di HP dan PC. Di HP judul turun ke bawah baris tombol: di antara
    // dua tombol 48 hanya tersisa 136 sampai 184, kata terpanjang ("Sangeangapi") 199 di 32.
    const judul = buatJudul(dokumen, g, "t-halaman", diPanel ? ID_JUDUL_PANEL : ID_JUDUL);
    if (diPanel) {
      const bagikanIkon = tombolIkon(dokumen, "bagikan", "Bagikan status " + g.nama, true);
      bagikanIkon.setAttribute("data-tip", "Bagikan");
      bagikanIkon.addEventListener("click", aksi.bagikan);
      kepala.appendChild(bagikanIkon);
    } else {
      const tutup = tombolIkon(dokumen, "tutup", "Tutup detail " + g.nama);
      tutup.addEventListener("click", aksi.tutup);
      kepala.appendChild(tutup);
    }
    akar.appendChild(kepala);
    akar.appendChild(judul);
    akar.appendChild(buatWilayah(dokumen, g, "t-kecil", { tanpaKetinggian: true }));
    akar.appendChild(buatPapanStatus(dokumen, g, konteks.waktuWib));

    const gulir = el(dokumen, "div", "sheet-gunung__gulir");
    // Wilayah gulir bisa difokus supaya isinya bisa digulir dengan papan ketik.
    gulir.setAttribute("tabindex", "0");
    gulir.setAttribute("role", "region");
    gulir.setAttribute("aria-label", "Data " + g.nama);
    gulir.appendChild(el(dokumen, "h3", "sheet-gunung__kelompok t-kapital", "Data"));
    const dl = el(dokumen, "dl", "baris-data");
    barisData(dokumen, dl, "Ketinggian", Gunung.teksElevasi(g.elevasi));
    barisData(dokumen, dl, "Wilayah", teksWilayah(g));
    barisData(dokumen, dl, "Status", Gunung.labelLevel(g.level));
    barisData(dokumen, dl, "Waktu data", konteks.waktuWib || "Tidak diketahui");
    barisData(dokumen, dl, "Sumber", SUMBER);
    // Jarak dari lokasi pengguna (jarak.js). Hanya ada kalau pengendalinya diberikan lewat konteks.
    if (konteks.jarak) konteks.jarak.pasangBaris(dokumen, dl, g);
    gulir.appendChild(dl);
    gulir.appendChild(buatBagianRekomendasi(dokumen, g, konteks));
    akar.appendChild(gulir);

    if (!diPanel) {
      const baris = el(dokumen, "div", "sheet-gunung__aksi sheet-gunung__aksi--penuh");
      const bagikan = el(dokumen, "button", "tombol-sekunder dapat-ditekan t-isi-tebal");
      bagikan.setAttribute("type", "button");
      bagikan.setAttribute("aria-label", "Bagikan status " + g.nama);
      bagikan.setAttribute("data-aksi", "bagikan");
      bagikan.appendChild(buatIkon(dokumen, "bagikan"));
      bagikan.appendChild(el(dokumen, "span", "", "Bagikan"));
      bagikan.addEventListener("click", aksi.bagikan);
      baris.appendChild(bagikan);
      akar.appendChild(baris);
    }

    return { akar, judul };
  }

  // ---- Bagikan ----
  // navigator.share kalau ada. Kalau tidak ada (atau gagal selain dibatalkan), salin ke
  // clipboard lalu kabari lewat toast. Hasil: "dibagikan" | "batal" | "disalin" | "gagal".
  async function bagikanStatus(nav, g, waktuWib, kabar) {
    const teks = teksBagikan(g, waktuWib);
    if (nav && typeof nav.share === "function") {
      try {
        await nav.share({ title: g.nama, text: teks });
        return "dibagikan";
      } catch (e) {
        if (e && e.name === "AbortError") return "batal";
      }
    }
    if (nav && nav.clipboard && typeof nav.clipboard.writeText === "function") {
      try {
        await nav.clipboard.writeText(teks);
        if (kabar) kabar("Teks status disalin.");
        return "disalin";
      } catch {
        // lanjut ke pesan gagal
      }
    }
    if (kabar) kabar("Tidak bisa membagikan atau menyalin di peramban ini.");
    return "gagal";
  }

  // ---- Toast (8.15) ----
  // Satu toast sekaligus, tampil 4 detik. role="status" aria-live="polite" ada di HTML.
  // Tidak pernah dipakai untuk status gunung.
  function pasangToast({ elemen, jadwal = setTimeout, batal = clearTimeout }) {
    let pewaktu = null;
    function tampilkan(teks) {
      if (pewaktu !== null) batal(pewaktu);
      elemen.textContent = teks;
      elemen.hidden = false;
      pewaktu = jadwal(() => {
        pewaktu = null;
        elemen.hidden = true;
        elemen.textContent = "";
      }, LAMA_TOAST_MS);
    }
    return { tampilkan };
  }

  // ---- Pita offline dan data lama (8.19) ----
  // Elemen dibuat di sini, dipasang oleh app.js. role="status": diumumkan sekali saat muncul
  // (teks hanya ditulis ulang kalau berubah). Ikon jam, bukan segitiga peringatan.
  // tampilkan(kondisi, waktuWib) menampilkan, tampilkan(null) menyembunyikan. muatUlang: klik tombol kanan.
  function buatPita(dokumen, muatUlang) {
    const akar = el(dokumen, "div", "pita-data");
    akar.setAttribute("role", "status");
    akar.hidden = true;
    akar.appendChild(buatIkon(dokumen, "jam", 16));
    const teks = el(dokumen, "p", "pita-data__teks t-catatan");
    akar.appendChild(teks);
    const tombol = el(dokumen, "button", "pita-data__muat t-catatan-tebal dapat-ditekan dapat-ditekan--gelap", "Muat ulang");
    tombol.setAttribute("type", "button");
    tombol.setAttribute("aria-label", "Muat ulang data");
    if (muatUlang) tombol.addEventListener("click", muatUlang);
    akar.appendChild(tombol);

    let kondisiSekarang = null;
    function tampilkan(kondisi, waktuWib) {
      if (!kondisi) {
        kondisiSekarang = null;
        akar.hidden = true;
        teks.textContent = "";
        return;
      }
      const isi = teksPita(kondisi, waktuWib);
      if (teks.textContent !== isi) teks.textContent = isi;
      kondisiSekarang = kondisi;
      akar.hidden = false;
    }
    return { akar, teks, tombol, tampilkan, kondisi: () => kondisiSekarang };
  }

  // ---- Pengendali ----
  // akar       <div id="sheet-gunung" role="dialog" aria-modal="false" aria-labelledby="sheet-judul">
  // sebelumBuka dipanggil sebelum sheet dibuka dari keadaan tertutup (menutup menu, legenda, sheet lain)
  // saatTutup   dipanggil setelah sheet ditutup (melepas marker terpilih)
  // geserPeta(lapis, lanjut) menggeser peta supaya gunung di tengah area terlihat, lalu memanggil
  //             lanjut() (boleh null saat ganti gunung). Tanpa ini sheet langsung tampil.
  // bagikan(g, konteks) dipanggil tombol Bagikan.
  // muatUlang   dipanggil tombol "Muat ulang" di baris aksi (pita dipindah ke sheet, 20.2 L4).
  // saatUbahBuka(terbuka) dipanggil saat sheet terbuka dan tertutup (app.js memasang kelas di <body>
  //             untuk menyembunyikan bar, legenda, dan zoom di layar pendek).
  // jadwal      setTimeout (diganti di tes).
  function pasang({ dokumen, akar, sebelumBuka, saatTutup, saatUbahBuka, geserPeta, bagikan, muatUlang, jadwal = setTimeout }) {
    const ringkas = el(dokumen, "div", "sheet-gunung__lapis sheet-gunung__lapis--ringkas");
    const penuh = el(dokumen, "div", "sheet-gunung__lapis sheet-gunung__lapis--penuh");
    ringkas.hidden = true;
    penuh.hidden = true;
    akar.appendChild(ringkas);
    akar.appendChild(penuh);

    // aktif: { gunung, konteks, asal } selama sheet terbuka. asal = marker (atau fungsi yang
    // mengembalikan elemennya), tempat fokus kembali saat ditutup.
    let aktif = null;
    let mode = null; // null | "ringkas" | "penuh"
    let judulAktif = null;
    // Nomor urut per lapis: penundaan lama (animasi keluar, tunggu geser peta) tidak boleh
    // menyembunyikan atau menampilkan lapis yang sudah dibuka ulang.
    const urutan = new Map([[ringkas, 0], [penuh, 0]]);
    let urutanBuka = 0;

    const terbuka = () => aktif !== null;
    const kosongkan = Tampilan.kosongkan;

    const aksi = {
      tutup: () => tutup(true),
      detail: () => bukaPenuh(),
      ciutkan: () => ciutkan(),
      bagikan: () => {
        if (aktif && aktif.gunung && bagikan) bagikan(aktif.gunung, aktif.konteks);
      },
      muatUlang: () => {
        if (muatUlang) muatUlang();
      },
    };

    function setKelas(lapis, kelas, nyala) {
      const daftar = lapis.className.split(" ").filter((k) => k && k !== kelas);
      if (nyala) daftar.push(kelas);
      lapis.className = daftar.join(" ");
    }

    // Lama transisi keluar dari CSS (0 kalau kurangi gerakan atau tanpa CSS, misalnya di tes).
    function lamaTransisi(lapis) {
      const jendela = dokumen.defaultView;
      if (!jendela || typeof jendela.getComputedStyle !== "function") return 0;
      const nilai = jendela.getComputedStyle(lapis).transitionDuration || "0s";
      return Math.max(0, ...nilai.split(",").map((s) => {
        const angka = parseFloat(s);
        if (!Number.isFinite(angka)) return 0;
        return /ms\s*$/.test(s) ? angka : angka * 1000;
      }));
    }

    function tampilkanLapis(lapis, kelasMasuk) {
      urutan.set(lapis, urutan.get(lapis) + 1);
      setKelas(lapis, "sheet-gunung__lapis--keluar", false);
      setKelas(lapis, "sheet-gunung__lapis--pudar", false);
      setKelas(lapis, "sheet-gunung__lapis--menunggu", false);
      setKelas(lapis, "sheet-gunung__lapis--masuk", false);
      setKelas(lapis, "sheet-gunung__lapis--muncul", false);
      if (kelasMasuk) setKelas(lapis, kelasMasuk, true);
      lapis.hidden = false;
    }

    // Keluar dengan transisi (opacity dan transform), lalu disembunyikan dan dikosongkan.
    function sembunyikanLapis(lapis, kelasKeluar, lalu) {
      if (lapis.hidden) {
        if (lalu) lalu();
        return;
      }
      const nomor = urutan.get(lapis) + 1;
      urutan.set(lapis, nomor);
      setKelas(lapis, "sheet-gunung__lapis--masuk", false);
      setKelas(lapis, "sheet-gunung__lapis--muncul", false);
      setKelas(lapis, kelasKeluar, true);
      const selesai = () => {
        if (urutan.get(lapis) !== nomor) return;
        lapis.hidden = true;
        setKelas(lapis, kelasKeluar, false);
        kosongkan(lapis);
        if (lalu) lalu();
      };
      const lama = lamaTransisi(lapis);
      if (lama > 0) jadwal(selesai, lama);
      else selesai();
    }

    function isiLapis(lapis, isi, ganti) {
      kosongkan(lapis);
      // Ganti gunung saat sheet terbuka: isi baru memudar masuk 120ms (gerak/isi).
      if (ganti) setKelas(isi.akar, "sheet-gunung__isi--ganti", true);
      lapis.appendChild(isi.akar);
      judulAktif = isi.judul;
    }

    function bangun(lapis, ganti) {
      if (!aktif.gunung) return; // keadaan memuat: isinya dibangun memuat()
      const pembangun = lapis === penuh ? buatIsiPenuh : buatIsiRingkas;
      isiLapis(lapis, pembangun(dokumen, aktif.gunung, aktif.konteks, aksi), ganti);
    }

    // Pembaca layar mendengar judul baru (tanpa aria-live berulang).
    function fokusJudul() {
      if (judulAktif) judulAktif.focus();
    }

    function asalElemen(asal) {
      return typeof asal === "function" ? asal() : asal;
    }

    // Buka dari tertutup, atau ganti gunung kalau sudah terbuka.
    function buka(gunung, konteks, asal) {
      const dariTertutup = !terbuka();
      if (dariTertutup && sebelumBuka) sebelumBuka();
      aktif = { gunung, konteks: konteks || {}, asal };
      if (dariTertutup && saatUbahBuka) saatUbahBuka(true);

      if (!dariTertutup) {
        const lapis = mode === "penuh" ? penuh : ringkas;
        bangun(lapis, true);
        // Sheet tidak turun-naik. Peta ikut digeser hanya di ringkas (penuh menutup peta).
        if (mode === "ringkas" && geserPeta) geserPeta(ringkas, null);
        fokusJudul();
        return;
      }

      mode = "ringkas";
      akar.hidden = false;
      sembunyikanLapis(penuh, "sheet-gunung__lapis--keluar");
      bangun(ringkas, false);
      // Sheet sudah ada di tata letak tapi belum terlihat, supaya tingginya bisa diukur untuk
      // menggeser peta. Naik setelah peta selesai bergeser (10.1: pan dulu, lalu sheet).
      tampilkanLapis(ringkas, "sheet-gunung__lapis--menunggu");
      const nomor = ++urutanBuka;
      let sudah = false;
      const tampil = () => {
        if (sudah || nomor !== urutanBuka || mode !== "ringkas") return;
        sudah = true;
        setKelas(ringkas, "sheet-gunung__lapis--menunggu", false);
        setKelas(ringkas, "sheet-gunung__lapis--masuk", true);
        fokusJudul();
      };
      if (geserPeta) geserPeta(ringkas, tampil);
      else tampil();
    }

    // Keadaan memuat (8.8): sheet ringkas berisi skeleton sampai buka(gunung, ...) dipanggil, yang
    // menggantikan isinya dengan fade tanpa menaik-turunkan sheet. Hanya dari keadaan tertutup.
    function memuat(asal) {
      if (terbuka()) return;
      if (sebelumBuka) sebelumBuka();
      aktif = { gunung: null, konteks: {}, asal };
      mode = "ringkas";
      akar.hidden = false;
      if (saatUbahBuka) saatUbahBuka(true);
      sembunyikanLapis(penuh, "sheet-gunung__lapis--keluar");
      const isi = buatIsiMemuat(dokumen, aksi);
      isiLapis(ringkas, isi, false);
      tampilkanLapis(ringkas, "sheet-gunung__lapis--masuk");
      fokusJudul();
    }

    // Data baru dari server saat sheet terbuka: isi diganti tanpa memindah fokus, kecuali fokus
    // sedang di dalam sheet (elemennya hilang, jadi fokus dipindah ke judul baru).
    function perbarui(gunung, konteks, asal) {
      if (!terbuka() || !aktif.gunung) return;
      const lapis = mode === "penuh" ? penuh : ringkas;
      const fokusDiDalam = lapis.contains(dokumen.activeElement);
      aktif = { gunung, konteks: konteks || {}, asal: asal || aktif.asal };
      bangun(lapis, false);
      if (fokusDiDalam) fokusJudul();
    }

    // "Lihat detail": lapisan penuh naik dengan transform, ringkas memudar (tinggi tidak dianimasikan).
    function bukaPenuh() {
      if (!terbuka() || !aktif.gunung || mode !== "ringkas") return;
      mode = "penuh";
      urutanBuka += 1; // geser peta yang belum selesai tidak boleh memunculkan ringkas lagi
      // Hanya satu id="sheet-judul" di halaman: judul ringkas melepasnya.
      if (judulAktif && judulAktif.removeAttribute) judulAktif.removeAttribute("id");
      sembunyikanLapis(ringkas, "sheet-gunung__lapis--pudar");
      bangun(penuh, false);
      tampilkanLapis(penuh, "sheet-gunung__lapis--masuk");
      fokusJudul();
    }

    function ciutkan() {
      if (!terbuka() || mode !== "penuh") return;
      mode = "ringkas";
      if (judulAktif && judulAktif.removeAttribute) judulAktif.removeAttribute("id");
      sembunyikanLapis(penuh, "sheet-gunung__lapis--keluar");
      bangun(ringkas, false);
      tampilkanLapis(ringkas, "sheet-gunung__lapis--muncul");
      fokusJudul();
    }

    // kembaliKeAsal: fokus kembali ke marker asal (X, Esc, ketuk peta, swipe). false kalau
    // ditutup karena lapisan lain dibuka (menu, legenda, sheet Segera).
    function tutup(kembaliKeAsal) {
      if (!terbuka()) return;
      const { gunung, asal } = aktif;
      aktif = null;
      mode = null;
      judulAktif = null;
      urutanBuka += 1;
      let sisa = 2;
      const habis = () => {
        sisa -= 1;
        if (sisa === 0 && !terbuka()) akar.hidden = true;
      };
      sembunyikanLapis(ringkas, ringkas.className.includes("--pudar") ? "sheet-gunung__lapis--pudar" : "sheet-gunung__lapis--keluar", habis);
      sembunyikanLapis(penuh, "sheet-gunung__lapis--keluar", habis);
      if (saatUbahBuka) saatUbahBuka(false);
      if (saatTutup) saatTutup(gunung);
      if (kembaliKeAsal) {
        const e = asalElemen(asal);
        if (e && typeof e.focus === "function") e.focus();
      }
    }

    // Swipe ke bawah menutup sheet. Di sheet penuh, geser di dalam bagian DATA tetap menggulir.
    function pasangGeser(lapis) {
      let awal = null;
      lapis.addEventListener("pointerdown", (e) => {
        const t = e.target;
        if (lapis === penuh && t && typeof t.closest === "function" && t.closest(".sheet-gunung__gulir")) return;
        // Ringkas di layar pendek (L5): bagian atas bisa digulir. Kalau memang meluap, geser
        // vertikal di dalamnya menggulir, bukan menutup.
        if (lapis === ringkas && t && typeof t.closest === "function") {
          const atas = t.closest(".sheet-gunung__atas");
          if (atas && atas.scrollHeight > atas.clientHeight) return;
        }
        awal = { x: e.clientX, y: e.clientY };
      });
      lapis.addEventListener("pointerup", (e) => {
        if (!awal) return;
        const dx = e.clientX - awal.x;
        const dy = e.clientY - awal.y;
        awal = null;
        if (dy >= AMBANG_GESER && Math.abs(dy) > Math.abs(dx)) tutup(true);
      });
      lapis.addEventListener("pointercancel", () => {
        awal = null;
      });
    }
    pasangGeser(ringkas);
    pasangGeser(penuh);

    dokumen.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && terbuka()) tutup(true);
    });

    return {
      buka,
      memuat,
      perbarui,
      bukaPenuh,
      ciutkan,
      tutup,
      terbuka,
      mode: () => mode,
      gunungAktif: () => (aktif ? aktif.gunung : null),
      lapisRingkas: ringkas,
      lapisPenuh: penuh,
    };
  }

  return {
    ID_JUDUL,
    ID_JUDUL_PANEL,
    SUMBER,
    PENAFIAN,
    LANGKAH,
    AMBANG_GESER,
    BATAS_TUMPUK,
    LAMA_TOAST_MS,
    teksWilayah,
    teksSubjudul,
    teksWaktu,
    cariLaporan,
    teksTanggalLaporan,
    teksPembuat,
    buatBagianRekomendasi,
    TEKS_BELUM_ADA,
    teksBagikan,
    BATAS_LAMA_MS,
    kondisiPita,
    teksPita,
    teksBaris3Pita,
    buatPita,
    buatPapanStatus,
    buatIsiMemuat,
    buatIsiRingkas,
    buatIsiPenuh,
    bagikanStatus,
    pasangToast,
    pasang,
  };
});
