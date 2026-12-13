// LOKA - panel kiri PC: daftar gunung dan cari (DESIGN v1.1, 21.2 dan 21.3).
//
// Dua bagian:
//   1. Fungsi murni (urut, saring, kelompokkan) tanpa DOM, dites di Node.
//   2. pasang(): pengendali DOM. Elemen dan dokumen diberikan dari luar, jadi bisa dites dengan
//      DOM palsu. Semua teks dari data ditulis lewat createElement + textContent.
//
// Status dan level ditampilkan persis seperti MAGMA (Gunung.labelLevel). Daftar hanya diurut dan
// disaring, tidak ada penilaian atau urutan baru.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./gunung"), require("./tampilan"));
  else akar.Panel = pabrik(akar.Gunung, akar.Tampilan);
})(typeof self !== "undefined" ? self : this, function (Gunung, Tampilan) {
  const { el, kosongkan } = Tampilan;
  // Level tertinggi di atas (21.2).
  const URUTAN_LEVEL = [4, 3, 2, 1];

  // ---- Fungsi murni ----

  // Level tertinggi dulu, lalu nama A-Z (localeCompare 'id'). Persis 21.2.
  const urut = (a, b) => b.level - a.level || a.nama.localeCompare(b.nama, "id");

  // Nama tanpa awalan "Gunung" (daftar lebih ringkas, judul panel sudah "Gunung api").
  function tanpaAwalan(nama) {
    return String(nama).replace(/^gunung\s+/i, "");
  }

  // Saring: huruf besar-kecil diabaikan, awalan "gunung" diabaikan di kata cari dan di nama.
  function saring(daftar, kata) {
    const k = String(kata).trim().toLowerCase().replace(/^gunung\s+/, "");
    return k ? daftar.filter((g) => g.nama.toLowerCase().replace(/^gunung\s+/, "").includes(k)) : daftar;
  }

  // Kelompok per level dari tertinggi ke terendah. Level tanpa gunung tetap ada (skala lengkap),
  // kecuali sembunyiKosong (dipakai saat mencari, supaya hasil tidak dikelilingi judul kosong).
  function kelompokkan(daftar, opsi) {
    const sembunyiKosong = Boolean(opsi && opsi.sembunyiKosong);
    const terurut = daftar.slice().sort(urut);
    return URUTAN_LEVEL.map((level) => ({
      level,
      label: Gunung.labelLevel(level),
      gunung: terurut.filter((g) => g.level === level),
    })).filter((k) => !sembunyiKosong || k.gunung.length > 0);
  }

  // "Level III (Siaga) · 3": label persis MAGMA dan jumlah gunung di kelompok.
  function judulKelompok(kelompok) {
    return kelompok.label + " · " + kelompok.gunung.length;
  }

  // "Kabupaten, Provinsi". Bagian yang tidak tersedia tidak ditulis dua kali.
  function teksWilayah(g) {
    const ada = (t) => t && t !== Gunung.TIDAK_TERSEDIA;
    const bagian = [g.kabupaten, g.provinsi].filter(ada);
    return bagian.length > 0 ? bagian.join(", ") : Gunung.TIDAK_TERSEDIA;
  }

  // Kunci gunung untuk mencocokkan baris, marker, dan data baru.
  const kunciGunung = (g) => g.kode || g.nama + "|" + g.lat + "|" + g.lon;

  // Kartu gunung saat kartu legenda terbuka (hanya PC): legenda melayang di atas kolom kiri, jadi kartu gunung
  // (ciut maupun terbuka) disembunyikan sementara, dibuat inert, dan fokus tidak boleh tertinggal di dalamnya.
  // Fungsi ini hanya memutuskan; keadaan kartu (ciut atau terbuka, posisi gulir, teks cari) tidak diubah sama sekali,
  // jadi saat legenda ditutup kartu kembali persis seperti semula. Di luar PC tidak ada yang berubah.
  function rencanaKartuSaatLegenda({ pc, legendaTerbuka, panelTerbuka, fokusDiKartu }) {
    const sembunyi = Boolean(pc && legendaTerbuka);
    return {
      sembunyi,
      inert: sembunyi,
      lepasFokus: sembunyi && Boolean(fokusDiKartu),
      panelTerbuka: Boolean(panelTerbuka),
    };
  }

  // ---- Pembangun elemen ----

  function buatBaris(dokumen, g, id) {
    const baris = el(dokumen, "div", "panel-baris");
    baris.setAttribute("role", "option");
    baris.setAttribute("id", id);
    baris.setAttribute("aria-selected", "false");
    // Bisa difokus lewat kode (kembali dari Detail), tidak masuk urutan Tab: fokus Tab tetap di kolom Cari.
    baris.setAttribute("tabindex", "-1");
    const tile = el(dokumen, "span", "panel-tile panel-tile--" + g.level + " t-angka", Tampilan.romawiLevel(g.level));
    tile.setAttribute("aria-hidden", "true");
    baris.appendChild(tile);
    const teks = el(dokumen, "span", "panel-baris__teks");
    teks.appendChild(el(dokumen, "span", "panel-baris__nama t-isi-tebal", tanpaAwalan(g.nama)));
    teks.appendChild(el(dokumen, "span", "panel-baris__wilayah t-catatan", teksWilayah(g)));
    baris.appendChild(teks);
    return baris;
  }

  // ---- Pengendali ----
  // akar: { dokumen, input, tombolHapus, daftar, kosong, jumlah }
  // opsi: saatPilih(gunung) dipanggil saat baris dipilih (klik atau Enter);
  //       gerakHalus() true kalau gulir boleh smooth (bukan Hemat, bukan reduced motion).
  // Keadaan Detail (21.2): akarPanel = <aside>, wadahGulir = area gulir daftar, wadahDetail = tempat isi
  // detail. bangunDetail(g, aksi) mengembalikan { akar, judul } (isi sheet penuh dari sheet.js).
  // saatKembali(g) dipanggil setelah kembali ke Daftar.
  // awalanId: awalan untuk id baris dan judul kelompok, supaya instans kedua (pencarian HP, tanpa Detail)
  // tidak membuat id ganda. Kosong = id panel PC.
  // Esc di dalam kartu, tiga tahap: Detail kembali ke Daftar, lalu teks cari dihapus, lalu saatCiut().
  function pasang({ dokumen, input, tombolHapus, daftar, kosong, jumlah, saatPilih, gerakHalus, akarPanel, wadahGulir, wadahDetail, bangunDetail, saatKembali, saatCiut, awalanId = "" }) {
    let semua = [];
    let kata = "";
    let terpilihKunci = null;
    let baris = []; // [{ g, kunci, el }] urutan tampil
    let aktif = -1; // indeks baris aktif keyboard, -1 = tidak ada

    function gulirKeTerlihat(elemen) {
      if (typeof elemen.scrollIntoView !== "function") return;
      elemen.scrollIntoView({ block: "nearest", behavior: gerakHalus && gerakHalus() ? "smooth" : "auto" });
    }

    function terapkanKelas(b, indeks) {
      const sel = terpilihKunci !== null && b.kunci === terpilihKunci;
      b.el.className = "panel-baris" + (sel ? " panel-baris--terpilih" : "") + (indeks === aktif ? " panel-baris--aktif" : "");
      b.el.setAttribute("aria-selected", sel ? "true" : "false");
    }

    function segarkanKelas() {
      baris.forEach(terapkanKelas);
    }

    function setAktif(indeks) {
      aktif = indeks;
      segarkanKelas();
      if (indeks >= 0) {
        input.setAttribute("aria-activedescendant", baris[indeks].el.getAttribute("id"));
        gulirKeTerlihat(baris[indeks].el);
      } else {
        input.setAttribute("aria-activedescendant", "");
      }
    }

    function buatKosong(katakata) {
      kosongkan(kosong);
      kosong.appendChild(el(dokumen, "p", "panel-kosong__judul t-isi", 'Tidak ada gunung bernama "' + katakata + '".'));
      kosong.appendChild(el(dokumen, "p", "panel-kosong__saran t-kecil", "Coba nama lain atau hapus pencarian."));
      const tombol = el(dokumen, "button", "panel-kosong__hapus tombol-sekunder t-isi-tebal", "Hapus pencarian");
      tombol.setAttribute("type", "button");
      tombol.addEventListener("click", hapusPencarian);
      kosong.appendChild(tombol);
    }

    function render() {
      const hasil = saring(semua, kata);
      const mencari = kata.trim() !== "";
      kosongkan(daftar);
      baris = [];
      aktif = -1;
      input.setAttribute("aria-activedescendant", "");
      jumlah.textContent = semua.length > 0 ? String(hasil.length) : "";

      if (semua.length > 0 && hasil.length === 0) {
        buatKosong(kata.trim());
        kosong.hidden = false;
        daftar.hidden = true;
        return;
      }
      kosongkan(kosong);
      kosong.hidden = true;
      daftar.hidden = false;
      if (semua.length === 0) return;

      for (const k of kelompokkan(hasil, { sembunyiKosong: mencari })) {
        const idJudul = awalanId + "judul-level-" + k.level;
        const grup = el(dokumen, "div", "panel-kelompok");
        grup.setAttribute("role", "group");
        grup.setAttribute("aria-labelledby", idJudul);
        const judul = el(dokumen, "div", "panel-kelompok__judul t-kapital", judulKelompok(k));
        judul.setAttribute("id", idJudul);
        grup.appendChild(judul);
        for (const g of k.gunung) {
          const b = { g, kunci: kunciGunung(g), el: buatBaris(dokumen, g, awalanId + "gunung-baris-" + baris.length) };
          b.el.addEventListener("click", () => saatPilih(g));
          baris.push(b);
          grup.appendChild(b.el);
        }
        daftar.appendChild(grup);
      }
      segarkanKelas();
    }

    function setKata(baru) {
      kata = baru;
      tombolHapus.hidden = kata === "";
      render();
    }

    function hapusPencarian() {
      input.value = "";
      setKata("");
      input.focus();
    }

    // Mengetik, atau panah naik/turun, saat Detail terbuka: kembali ke Daftar dulu (fokus tetap di kolom Cari).
    function keluarDariDetail() {
      if (detailAktif !== null) kembali({ fokus: false });
    }
    input.addEventListener("input", () => {
      keluarDariDetail();
      setKata(input.value);
    });
    tombolHapus.addEventListener("click", hapusPencarian);
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        keluarDariDetail();
        if (baris.length > 0) setAktif(aktif < 0 ? 0 : Math.min(aktif + 1, baris.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        keluarDariDetail();
        if (baris.length > 0) setAktif(aktif < 0 ? 0 : Math.max(aktif - 1, 0));
      } else if (e.key === "Enter" && aktif >= 0) {
        e.preventDefault();
        saatPilih(baris[aktif].g);
      }
    });

    tombolHapus.hidden = true;

    // ---- Keadaan Detail ----
    const LABEL_DAFTAR = "Daftar gunung api";
    const KELAS_DETAIL = "panel-gunung--detail";
    let detailAktif = null; // gunung yang detailnya tampil, null = keadaan Daftar
    let gulirDaftar = 0; // posisi gulir daftar saat masuk Detail

    function setKelasDetail(nyala) {
      if (!akarPanel) return;
      const sisa = String(akarPanel.className || "").split(" ").filter((k) => k && k !== KELAS_DETAIL);
      if (nyala) sisa.push(KELAS_DETAIL);
      akarPanel.className = sisa.join(" ");
    }

    function fokusTanpaGulir(elemen) {
      if (elemen && typeof elemen.focus === "function") elemen.focus({ preventScroll: true });
    }

    function isiDetail(g, ganti) {
      const isi = bangunDetail(g, { kembali: () => kembali() });
      kosongkan(wadahDetail);
      if (ganti) isi.akar.className += " sheet-gunung__isi--ganti"; // fade 120ms saat gunung berganti
      wadahDetail.appendChild(isi.akar);
      akarPanel.setAttribute("aria-label", "Detail " + g.nama);
      return isi;
    }

    // Buka Detail, atau ganti isinya kalau Detail gunung lain sedang terbuka. Fokus ke judul.
    function tampilkanDetail(g) {
      const dariDaftar = detailAktif === null;
      if (dariDaftar) gulirDaftar = wadahGulir.scrollTop;
      detailAktif = g;
      const isi = isiDetail(g, !dariDaftar);
      if (dariDaftar) {
        setKelasDetail(true);
        wadahDetail.hidden = false;
      }
      fokusTanpaGulir(isi.judul);
    }

    // Data baru: isi diganti. Fokus pindah ke judul hanya kalau fokus tadi ada di dalam Detail.
    function perbaruiDetail(g) {
      if (detailAktif === null) return;
      const fokusDiDalam = typeof wadahDetail.contains === "function" && wadahDetail.contains(dokumen.activeElement);
      detailAktif = g;
      const isi = isiDetail(g, false);
      if (fokusDiDalam) fokusTanpaGulir(isi.judul);
    }

    // Kembali ke Daftar: kata cari tidak disentuh, gulir dikembalikan, baris tadi mendapat fokus.
    function kembali(opsi) {
      if (detailAktif === null) return;
      const g = detailAktif;
      detailAktif = null;
      kosongkan(wadahDetail);
      wadahDetail.hidden = true;
      setKelasDetail(false);
      akarPanel.setAttribute("aria-label", LABEL_DAFTAR);
      wadahGulir.scrollTop = gulirDaftar;
      if (!opsi || opsi.fokus !== false) {
        const b = baris.find((x) => x.kunci === kunciGunung(g));
        if (b) {
          fokusTanpaGulir(b.el);
          gulirKeTerlihat(b.el);
        } else {
          fokusTanpaGulir(input);
        }
      }
      if (saatKembali) saatKembali(g);
    }

    if (akarPanel && typeof akarPanel.addEventListener === "function") {
      akarPanel.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        const cegah = () => typeof e.preventDefault === "function" && e.preventDefault();
        if (detailAktif !== null) {
          cegah();
          kembali();
        } else if (kata !== "") {
          cegah();
          hapusPencarian(); // Esc pertama hanya menghapus teks cari
        } else if (saatCiut) {
          cegah();
          saatCiut();
        }
      });
    }

    return {
      tampilkanDetail,
      perbaruiDetail,
      kembali,
      detailTerbuka: () => detailAktif !== null,
      gunungDetail: () => detailAktif,
      // Data gunung yang sama dengan marker. Kata cari dan gunung terpilih dipertahankan.
      setData(daftarGunung) {
        semua = daftarGunung.slice();
        render();
      },
      // Tandai gunung terpilih (kunci) atau lepas (null), lalu gulir barisnya ke area terlihat.
      tandai(kunci) {
        terpilihKunci = kunci === undefined ? null : kunci;
        segarkanKelas();
        const b = baris.find((x) => x.kunci === terpilihKunci);
        if (b) gulirKeTerlihat(b.el);
      },
      hapusPencarian,
      kataSekarang: () => kata,
    };
  }

  return { urut, tanpaAwalan, saring, kelompokkan, judulKelompok, teksWilayah, kunciGunung, rencanaKartuSaatLegenda, buatBaris, pasang };
});
