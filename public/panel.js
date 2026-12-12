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

  // ---- Pembangun elemen ----

  function buatBaris(dokumen, g, id) {
    const baris = el(dokumen, "div", "panel-baris");
    baris.setAttribute("role", "option");
    baris.setAttribute("id", id);
    baris.setAttribute("aria-selected", "false");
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
  function pasang({ dokumen, input, tombolHapus, daftar, kosong, jumlah, saatPilih, gerakHalus }) {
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
        const idJudul = "judul-level-" + k.level;
        const grup = el(dokumen, "div", "panel-kelompok");
        grup.setAttribute("role", "group");
        grup.setAttribute("aria-labelledby", idJudul);
        const judul = el(dokumen, "div", "panel-kelompok__judul t-kapital", judulKelompok(k));
        judul.setAttribute("id", idJudul);
        grup.appendChild(judul);
        for (const g of k.gunung) {
          const b = { g, kunci: kunciGunung(g), el: buatBaris(dokumen, g, "gunung-baris-" + baris.length) };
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

    input.addEventListener("input", () => setKata(input.value));
    tombolHapus.addEventListener("click", hapusPencarian);
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (baris.length > 0) setAktif(aktif < 0 ? 0 : Math.min(aktif + 1, baris.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (baris.length > 0) setAktif(aktif < 0 ? 0 : Math.max(aktif - 1, 0));
      } else if (e.key === "Enter" && aktif >= 0) {
        e.preventDefault();
        saatPilih(baris[aktif].g);
      }
    });

    tombolHapus.hidden = true;

    return {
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

  return { urut, tanpaAwalan, saring, kelompokkan, judulKelompok, teksWilayah, kunciGunung, buatBaris, pasang };
});
