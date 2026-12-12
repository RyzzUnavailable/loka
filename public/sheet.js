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
  const SUMBER = "MAGMA Indonesia, PVMBG";
  const PENAFIAN = "Bukan kanal peringatan resmi PVMBG.";
  const LANGKAH = "Cek lagi sebelum berangkat.";
  // Swipe ke bawah minimal 48px (satu target sentuh) dan lebih tegak daripada mendatar.
  const AMBANG_GESER = 48;
  const LAMA_TOAST_MS = 4000; // 8.15: tampil 4 detik

  // Ikon 24, stroke 2, ujung bulat (sama dengan ikon plakat dan zoom).
  const IKON = {
    tutup: ["M6 6l12 12M18 6L6 18"],
    ciutkan: ["M6 9l6 6 6-6"],
    bagikan: ["M12 15V3", "M7 8l5-5 5 5", "M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"],
  };

  function buatIkon(dokumen, nama) {
    const svg = dokumen.createElementNS(NS_SVG, "svg");
    svg.setAttribute("class", "sheet-gunung__svg");
    svg.setAttribute("width", "24");
    svg.setAttribute("height", "24");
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
    b.setAttribute("data-aksi", nama);
    b.appendChild(buatIkon(dokumen, nama));
    return b;
  }

  // Baris wilayah. Ketinggian dibungkus supaya "· 1.639 mdpl" tidak terpecah saat baris turun.
  function buatWilayah(dokumen, g) {
    const p = el(dokumen, "p", "sheet-gunung__wilayah t-catatan", teksWilayah(g));
    if (g.elevasi !== null && g.elevasi !== undefined) {
      p.appendChild(el(dokumen, "span", "sheet-gunung__ketinggian", " · " + Gunung.teksElevasi(g.elevasi)));
    }
    return p;
  }

  function buatJudul(dokumen, g, kelasTeks) {
    const judul = el(dokumen, "h2", "sheet-gunung__judul " + kelasTeks, g.nama);
    judul.setAttribute("id", ID_JUDUL);
    // Bisa difokus lewat kode (saat sheet dibuka atau isi berganti), tidak masuk urutan Tab.
    judul.setAttribute("tabindex", "-1");
    return judul;
  }

  // Papan status (8.14): tile 48 warna level + romawi, label level persis MAGMA, waktu data.
  // Latar zaitun-100 (bukan warna level). Bukan tombol.
  function buatPapanStatus(dokumen, g, waktuWib) {
    const papan = el(dokumen, "div", "papan-status");
    const tile = el(dokumen, "span", "papan-status__tile papan-status__tile--" + g.level + " t-angka-besar", Tampilan.romawiLevel(g.level));
    tile.setAttribute("aria-hidden", "true");
    papan.appendChild(tile);
    const teks = el(dokumen, "div", "papan-status__teks");
    teks.appendChild(el(dokumen, "p", "papan-status__level t-subjudul", Gunung.labelLevel(g.level)));
    teks.appendChild(el(dokumen, "p", "papan-status__waktu t-catatan", teksWaktu(waktuWib)));
    papan.appendChild(teks);
    return papan;
  }

  // Sheet ringkas (8.8): 16 + kepala 48 + 16 + papan 64 + 16 + langkah 24 + 16 + tombol 48 + 16 = 264.
  // Judul 2 baris menambah 32 (296). aksi: { tutup, detail, bagikan }.
  function buatIsiRingkas(dokumen, g, konteks, aksi) {
    const akar = el(dokumen, "div", "sheet-gunung__isi");

    const kepala = el(dokumen, "div", "sheet-gunung__kepala");
    const teks = el(dokumen, "div", "sheet-gunung__kepala-teks");
    const judul = buatJudul(dokumen, g, "t-judul");
    teks.appendChild(judul);
    teks.appendChild(buatWilayah(dokumen, g));
    kepala.appendChild(teks);
    const tutup = tombolIkon(dokumen, "tutup", "Tutup detail " + g.nama);
    tutup.addEventListener("click", aksi.tutup);
    kepala.appendChild(tutup);
    akar.appendChild(kepala);

    akar.appendChild(buatPapanStatus(dokumen, g, konteks.waktuWib));
    akar.appendChild(el(dokumen, "p", "sheet-gunung__langkah t-kecil", LANGKAH));

    const baris = el(dokumen, "div", "sheet-gunung__aksi");
    const detail = el(dokumen, "button", "tombol-tegas dapat-ditekan dapat-ditekan--gelap t-isi-tebal", "Lihat detail");
    detail.setAttribute("type", "button");
    detail.setAttribute("data-aksi", "detail");
    detail.addEventListener("click", aksi.detail);
    baris.appendChild(detail);
    const bagikan = tombolIkon(dokumen, "bagikan", "Bagikan status " + g.nama, true);
    bagikan.addEventListener("click", aksi.bagikan);
    baris.appendChild(bagikan);
    akar.appendChild(baris);

    return { akar, judul };
  }

  // Satu baris data (8.12) di dalam <dl>: label kiri, nilai kanan.
  function barisData(dokumen, dl, label, nilai) {
    const baris = el(dokumen, "div", "baris-data__baris");
    baris.appendChild(el(dokumen, "dt", "baris-data__label t-kecil", label));
    baris.appendChild(el(dokumen, "dd", "baris-data__nilai t-isi-tebal", nilai));
    dl.appendChild(baris);
  }

  // Sheet penuh (8.8): kepala (ciutkan, judul, tutup), wilayah, papan status tetap di atas;
  // bagian DATA bergulir; baris aksi tetap di bawah.
  // Bagian "KETERANGAN RESMI" dan tombol "Sumber di MAGMA" belum ada: data /api/gunung tidak
  // memuat teks keterangan, dan belum ada alamat halaman publik per gunung. Tidak diisi karangan.
  function buatIsiPenuh(dokumen, g, konteks, aksi) {
    const akar = el(dokumen, "div", "sheet-gunung__isi sheet-gunung__isi--penuh");

    const kepala = el(dokumen, "div", "sheet-gunung__kepala");
    const ciutkan = tombolIkon(dokumen, "ciutkan", "Ciutkan detail");
    ciutkan.addEventListener("click", aksi.ciutkan);
    kepala.appendChild(ciutkan);
    const judul = buatJudul(dokumen, g, "t-tampilan");
    kepala.appendChild(judul);
    const tutup = tombolIkon(dokumen, "tutup", "Tutup detail " + g.nama);
    tutup.addEventListener("click", aksi.tutup);
    kepala.appendChild(tutup);
    akar.appendChild(kepala);
    akar.appendChild(buatWilayah(dokumen, g));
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
    gulir.appendChild(dl);
    akar.appendChild(gulir);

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

  // ---- Pengendali ----
  // akar       <div id="sheet-gunung" role="dialog" aria-modal="false" aria-labelledby="sheet-judul">
  // sebelumBuka dipanggil sebelum sheet dibuka dari keadaan tertutup (menutup menu, legenda, sheet lain)
  // saatTutup   dipanggil setelah sheet ditutup (melepas marker terpilih)
  // geserPeta(lapis, lanjut) menggeser peta supaya gunung di tengah area terlihat, lalu memanggil
  //             lanjut() (boleh null saat ganti gunung). Tanpa ini sheet langsung tampil.
  // bagikan(g, konteks) dipanggil tombol Bagikan.
  // jadwal      setTimeout (diganti di tes).
  function pasang({ dokumen, akar, sebelumBuka, saatTutup, geserPeta, bagikan, jadwal = setTimeout }) {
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
        if (aktif && bagikan) bagikan(aktif.gunung, aktif.konteks);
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

    // Data baru dari server saat sheet terbuka: isi diganti tanpa memindah fokus, kecuali fokus
    // sedang di dalam sheet (elemennya hilang, jadi fokus dipindah ke judul baru).
    function perbarui(gunung, konteks, asal) {
      if (!terbuka()) return;
      const lapis = mode === "penuh" ? penuh : ringkas;
      const fokusDiDalam = lapis.contains(dokumen.activeElement);
      aktif = { gunung, konteks: konteks || {}, asal: asal || aktif.asal };
      bangun(lapis, false);
      if (fokusDiDalam) fokusJudul();
    }

    // "Lihat detail": lapisan penuh naik dengan transform, ringkas memudar (tinggi tidak dianimasikan).
    function bukaPenuh() {
      if (!terbuka() || mode !== "ringkas") return;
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
    SUMBER,
    PENAFIAN,
    LANGKAH,
    AMBANG_GESER,
    LAMA_TOAST_MS,
    teksWilayah,
    teksSubjudul,
    teksWaktu,
    teksBagikan,
    buatPapanStatus,
    buatIsiRingkas,
    buatIsiPenuh,
    bagikanStatus,
    pasangToast,
    pasang,
  };
});
