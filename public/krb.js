// LOKA - layer KRB gunung api (WMS publik MAGMA) di atas peta.
//
// Layer ditampilkan apa adanya: tanpa klik-untuk-info, tanpa tafsiran, tanpa perbandingan
// dengan level gunung. Layer dan gambar legenda hanya dibuat saat tombol dinyalakan dan dilepas
// saat dimatikan. Tidak ada prefetch, polling, atau penyimpanan status. Alamat dan nama layer
// datang dari /api/konfigurasi, bukan dari kode ini.

(function (akar, pabrik) {
  if (typeof module === "object" && module.exports) module.exports = pabrik();
  else akar.Krb = pabrik();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const ATRIBUSI = "MAGMA Indonesia, PVMBG";

  const adaKrb = (konfig) =>
    Boolean(konfig && konfig.krb && typeof konfig.krb.url === "string" && typeof konfig.krb.layer === "string" && konfig.krb.url && konfig.krb.layer);

  // Opsi L.tileLayer.wms. Null kalau konfigurasi kosong.
  function buatOpsiWms(konfig) {
    if (!adaKrb(konfig)) return null;
    return {
      layers: konfig.krb.layer,
      format: "image/png",
      transparent: true,
      version: "1.1.1",
      tiled: true,
      opacity: 0.6,
      attribution: ATRIBUSI,
      keepBuffer: 1,
      updateWhenZooming: false,
    };
  }

  // Alamat gambar legenda (GetLegendGraphic) dari alamat WMS yang sama. Null kalau tidak ada konfigurasi.
  function buatUrlLegenda(konfig) {
    if (!adaKrb(konfig)) return null;
    const u = new URL(konfig.krb.url);
    u.searchParams.set("service", "WMS");
    u.searchParams.set("version", "1.1.1");
    u.searchParams.set("request", "GetLegendGraphic");
    u.searchParams.set("layer", konfig.krb.layer);
    u.searchParams.set("format", "image/png");
    return u.href;
  }

  // Memasang tombol. Tanpa konfigurasi, wadah tetap tersembunyi dan tidak ada yang dibuat.
  // Mengembalikan { aktif, nyalakan, matikan } atau null.
  function pasang({ dokumen, peta, L, konfig, wadah, tombol, info, wadahLegenda }) {
    const opsi = buatOpsiWms(konfig);
    if (!opsi) return null;
    let lapisan = null;
    wadah.hidden = false;

    function nyalakan() {
      if (lapisan) return;
      lapisan = L.tileLayer.wms(konfig.krb.url, opsi);
      lapisan.addTo(peta);
      tombol.setAttribute("aria-pressed", "true");
      info.hidden = false;
      const gambar = dokumen.createElement("img");
      gambar.alt = "Legenda layer KRB";
      // Gagal dimuat: legenda hilang tanpa pesan galat.
      gambar.addEventListener("error", () => {
        if (wadahLegenda.contains(gambar)) wadahLegenda.removeChild(gambar);
      });
      gambar.src = buatUrlLegenda(konfig);
      wadahLegenda.appendChild(gambar);
    }

    function matikan() {
      if (!lapisan) return;
      peta.removeLayer(lapisan);
      lapisan = null;
      tombol.setAttribute("aria-pressed", "false");
      info.hidden = true;
      while (wadahLegenda.firstChild) wadahLegenda.removeChild(wadahLegenda.firstChild);
    }

    tombol.addEventListener("click", () => (lapisan ? matikan() : nyalakan()));
    return { aktif: () => lapisan !== null, nyalakan, matikan };
  }

  // Ambil konfigurasi sekali. Gagal atau bentuk salah: null, tanpa pesan.
  async function muatKonfigurasi(ambil) {
    try {
      const res = await ambil("/api/konfigurasi", { cache: "no-store" });
      if (!res.ok) return null;
      const isi = await res.json();
      return adaKrb(isi) ? isi : null;
    } catch {
      return null;
    }
  }

  return { ATRIBUSI, buatOpsiWms, buatUrlLegenda, pasang, muatKonfigurasi };
});
