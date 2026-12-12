// LOKA - klaster grid marker gunung (DESIGN v1.1, 7.4, 7.5, 19.3). Tanpa DOM, tanpa Leaflet.
// Dipakai halaman di browser dan dites di Node (lihat test/klaster.test.js).
//
// Dua langkah: (1) grid per sel seperti 7.5, (2) kelompok yang masih bertumpuk di layar digabung.
//
// Klaster hanya ringkasan data: jumlah gunung dan level TERTINGGI di antara anggotanya, persis
// seperti MAGMA. Tidak ada status baru, tidak ada tafsiran, tidak ada rata-rata level.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik(require("./gunung"));
  else akar.Klaster = pabrik(akar.Gunung);
})(typeof self !== "undefined" ? self : this, function (Gunung) {
  // Ukuran sel grid (px layar) dan zoom terakhir klaster masih aktif, per tier (19.3).
  // Hemat: sel lebih besar dan aktif lebih lama, supaya elemen di DOM lebih sedikit.
  const PENGATURAN_TIER = {
    hemat: { SEL_KLASTER: 64, ZOOM_KLASTER_MAKS: 11 },
    normal: { SEL_KLASTER: 48, ZOOM_KLASTER_MAKS: 9 },
    penuh: { SEL_KLASTER: 48, ZOOM_KLASTER_MAKS: 9 },
  };

  // Tier tidak dikenal dianggap normal (sama dengan app.js dan tier.js).
  function pengaturanTier(tier) {
    return PENGATURAN_TIER[tier] || PENGATURAN_TIER.normal;
  }

  // Urutan tumpuk (7.4): level x 100, marker terpilih 1000.
  function zIndexGunung(level, terpilih) {
    return terpilih ? 1000 : level * 100;
  }

  // Level tertinggi dulu, lalu nama A-Z (urutan tambah ke peta dan urutan Tab, 7.4 dan 11.3).
  function bandingkanGunung(a, b) {
    if (a.level !== b.level) return b.level - a.level;
    return a.nama.localeCompare(b.nama, "id");
  }

  // Satu butir hasil pengelompokan: { jenis: "gunung", id, gunung }
  // atau { jenis: "klaster", kunci, anggota, lat, lon, levelTertinggi }.
  // Anggota klaster sudah terurut, jadi anggota pertama punya level tertinggi di klaster itu.
  function gunungPertama(b) {
    return b.jenis === "gunung" ? b.gunung : b.anggota[0].gunung;
  }
  function bandingkanButir(a, b) {
    return bandingkanGunung(gunungPertama(a), gunungPertama(b));
  }

  // Langkah 1, grid (7.5): kelompokkan titik per sel Math.floor(x / sel), Math.floor(y / sel).
  // Hasil: daftar kelompok, tiap kelompok = daftar titik.
  function kelompokkanSel(titik, sel) {
    const isiSel = new Map();
    for (const t of titik) {
      const kunci = Math.floor(t.x / sel) + ":" + Math.floor(t.y / sel);
      if (!isiSel.has(kunci)) isiSel.set(kunci, []);
      isiSel.get(kunci).push(t);
    }
    return Array.from(isiSel.values());
  }

  // Kotak visual dan kotak sentuh relatif ke titik jangkar (px), dari 7.4 dan 7.5:
  // marker visual 32x24 dengan alas di jangkar, kotak sentuh 48x48 dengan jangkar [24, 36];
  // klaster visual 56x32 dan kotak sentuh 64x48, jangkar di tengah. Format [kiri, atas, lebar, tinggi].
  const KOTAK = {
    gunung: { visual: [-16, -24, 32, 24], sentuh: [-24, -36, 48, 48] },
    klaster: { visual: [-28, -16, 56, 32], sentuh: [-32, -24, 64, 48] },
  };

  function rataRata(isi) {
    let x = 0;
    let y = 0;
    for (const t of isi) {
      x += t.x;
      y += t.y;
    }
    return { x: x / isi.length, y: y / isi.length };
  }

  function kotakKelompok(isi, bagian) {
    const p = rataRata(isi);
    const [kiri, atas, lebar, tinggi] = KOTAK[isi.length === 1 ? "gunung" : "klaster"][bagian];
    return { x1: p.x + kiri, y1: p.y + atas, x2: p.x + kiri + lebar, y2: p.y + atas + tinggi, luas: lebar * tinggi };
  }

  function luasIrisan(a, b) {
    return Math.max(0, Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1)) * Math.max(0, Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1));
  }

  // Dua kelompok dianggap bertumpuk kalau visualnya beririsan (angka romawi atau jumlah bisa
  // tertutup) atau kotak sentuhnya beririsan lebih dari setengah kotak yang lebih kecil
  // (ketukan bisa kena gunung yang salah, risiko ke-4 di DESIGN v1.1).
  function bertumpuk(a, b) {
    if (luasIrisan(kotakKelompok(a, "visual"), kotakKelompok(b, "visual")) > 0) return true;
    const sa = kotakKelompok(a, "sentuh");
    const sb = kotakKelompok(b, "sentuh");
    return luasIrisan(sa, sb) > 0.5 * Math.min(sa.luas, sb.luas);
  }

  // Langkah 2: grid saja tidak cukup, karena dua gunung yang berdekatan bisa jatuh di sel
  // bersebelahan. Kelompok yang bertumpuk digabung, diulang sampai tidak ada yang bertumpuk.
  function gabungTumpuk(kelompok) {
    const hasil = kelompok.map((isi) => isi.slice());
    let ada = true;
    while (ada) {
      ada = false;
      for (let i = 0; i < hasil.length && !ada; i++) {
        for (let j = i + 1; j < hasil.length; j++) {
          if (bertumpuk(hasil[i], hasil[j])) {
            hasil[i] = hasil[i].concat(hasil[j]);
            hasil.splice(j, 1);
            ada = true;
            break;
          }
        }
      }
    }
    return hasil;
  }

  // titik: [{ id, gunung, x, y }] dengan x, y = posisi piksel (map.latLngToLayerPoint).
  // opsi: { sel, zoom, zoomMaks }. Di atas zoomMaks klaster mati: semua gunung jadi marker biasa.
  // Kelompok berisi 1 gunung = marker biasa. 2+ = satu klaster di titik rata-rata anggota.
  // Hasil sudah terurut: level tertinggi dulu, lalu nama A-Z (nama anggota pertama untuk klaster).
  function kelompokkan(titik, opsi) {
    const aktif = opsi.zoom <= opsi.zoomMaks;
    const kelompok = aktif ? gabungTumpuk(kelompokkanSel(titik, opsi.sel)) : titik.map((t) => [t]);

    const hasil = [];
    for (const isi of kelompok) {
      if (isi.length === 1) {
        hasil.push({ jenis: "gunung", id: isi[0].id, gunung: isi[0].gunung });
        continue;
      }
      const anggota = isi.slice().sort((a, b) => bandingkanGunung(a.gunung, b.gunung));
      let lat = 0;
      let lon = 0;
      for (const a of anggota) {
        lat += a.gunung.lat;
        lon += a.gunung.lon;
      }
      hasil.push({
        jenis: "klaster",
        kunci: "k:" + anggota.map((a) => a.id).join(","),
        anggota,
        lat: lat / anggota.length,
        lon: lon / anggota.length,
        levelTertinggi: Math.max(...anggota.map((a) => a.gunung.level)),
      });
    }
    return hasil.sort(bandingkanButir);
  }

  // Kunci satu butir, dipakai app.js untuk tahu apakah susunan peta berubah.
  function kunciButir(b) {
    return b.jenis === "gunung" ? "g:" + b.id : b.kunci;
  }

  // aria-label klaster (11.2): "12 gunung, level tertinggi Level II (Waspada). Ketuk untuk memperbesar."
  function labelKlaster(jumlah, levelTertinggi) {
    return jumlah + " gunung, level tertinggi " + Gunung.labelLevel(levelTertinggi) + ". Ketuk untuk memperbesar.";
  }

  return {
    PENGATURAN_TIER,
    pengaturanTier,
    zIndexGunung,
    bandingkanGunung,
    KOTAK,
    kelompokkanSel,
    bertumpuk,
    gabungTumpuk,
    kelompokkan,
    kunciButir,
    labelKlaster,
  };
});
