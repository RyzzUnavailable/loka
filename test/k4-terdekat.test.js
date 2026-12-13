// Tes gunung terdekat di Kata Siapa (K4). Daftar gunung di sini karangan (sample), tidak bergantung data lokal.
// Posisi uji selalu titik manual palsu atau geolokasi palsu. Tidak ada GPS asli.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const KataSiapa = require("../public/kata-siapa");
const Kabar = require("../public/kabar");
const Jarak = require("../public/jarak");
const Menu = require("../public/menu");
const Gunung = require("../public/gunung");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const PUBLIC = path.join(__dirname, "..", "public");
const baca = (n) => fs.readFileSync(path.join(PUBLIC, n), "utf8").replace(/\r/g, "");
const tanpaKomentar = (kode) => kode.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((b) => !b.trim().startsWith("//")).join("\n");
const css = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");
const TERLARANG = /\baman\b|bahaya|dibuka|ditutup|hoaks|palsu|\basli\b|\u2014/i;

const NAMA = ["Rinjani", "Merapi", "Marapi", "Semeru", "Bromo", "Lewotobi Laki-laki", "Lewotobi Perempuan", "Anak Krakatau", "Kerinci", "Batur"];
const DAFTAR = NAMA.map((nama, i) => ({
  kode: "SM" + i, nama, kabupaten: "Kabupaten Contoh", provinsi: "Provinsi Contoh", elevasi: 1000 + i, lat: -7 + i * 0.1, lon: 110 + i * 0.1, level: (i % 4) + 1,
}));
const KONTEKS = {
  waktuWib: "11 Des 2026, 10.05 WIB",
  pita: null,
  laporan: {
    daftar: DAFTAR.map((g) => ({ gunung_api: { code: g.kode }, laporan_terakhir: { rekomendasi: "Rekomendasi " + g.nama, noticenumber: "N-" + g.kode, tanggal: "2026-12-11", dibuat_oleh: "Pembuat Contoh" } })),
    waktuWib: "11 Des 2026, 10.00 WIB",
    kondisi: null,
  },
};
const TITIK_PENGGUNA = { lat: -7, lon: 110 }; // terdekat: Rinjani, Merapi, Marapi

// ---- Alat bantu ----

function buatGeolokasi() {
  const g = { panggilan: 0, menunggu: [], getCurrentPosition(ok, gagal) { g.panggilan++; g.menunggu.push({ ok, gagal }); } };
  return g;
}
function buatPenyimpanan(awal = {}) {
  const isi = new Map(Object.entries(awal));
  return { getItem: (k) => (isi.has(k) ? isi.get(k) : null), setItem: (k, v) => isi.set(k, String(v)), removeItem: (k) => isi.delete(k), key: (i) => [...isi.keys()][i] ?? null, get length() { return isi.size; }, isi };
}
// Pengendali jarak yang asli, dengan geolokasi dan penyimpanan palsu. Mencatat jumlah pengikut yang masih terpasang.
function buatJarak({ geolokasi = buatGeolokasi(), penyimpanan = buatPenyimpanan() } = {}) {
  const pengendali = Jarak.buatPengendali({ geolokasi, penyimpanan: () => penyimpanan });
  const aktif = new Set();
  const ikutiAsli = pengendali.ikuti;
  const bungkus = Object.assign({}, pengendali, {
    ikuti(f) {
      const lepas = ikutiAsli(f);
      aktif.add(f);
      return () => {
        aktif.delete(f);
        lepas();
      };
    },
  });
  return { pengendali: bungkus, aktif, geolokasi, penyimpanan };
}
function siapkan({ daftar = DAFTAR, konteks = KONTEKS, jarak = buatJarak() } = {}) {
  const dokumen = buatDokumenPalsu();
  ElemenPalsu.fokus = null;
  const catatan = { peta: [] };
  const isi = KataSiapa.buatIsi(dokumen, { tutup() {}, ambilDaftar: () => daftar, ambilKonteks: () => konteks, lihatDiPeta: (g) => catatan.peta.push(g), jarak: jarak.pengendali });
  const kolom = isi.akar.cariTag("textarea")[0];
  const [tombolTutup, , cek, hapus] = isi.fokusan;
  const blok = isi.akar.cariKelas("kabar-terdekat")[0];
  const tombolTerdekat = () => blok.cariTag("button").find((b) => b.atribut["data-aksi"] === "terdekat");
  const kartuTerdekat = () => blok.cariKelas("kabar-kartu");
  const namaTerdekat = () => kartuTerdekat().map((k) => k.cariTag("h4")[0].textContent);
  return { dokumen, isi, kolom, cek, hapus, tombolTutup, catatan, jarak, blok, tombolTerdekat, kartuTerdekat, namaTerdekat };
}
const berhasilGps = (geolokasi, titik = TITIK_PENGGUNA) => geolokasi.menunggu.shift().ok({ coords: { latitude: titik.lat, longitude: titik.lon, accuracy: 30 } });
const semuaTeks = (akar) => akar.semua().map((e) => e._teks || "").filter(Boolean);

// ---- susunTerdekat (murni) ----

test("susunTerdekat: tiga gunung terdekat urut dari yang paling dekat, dengan teks jarak dari Jarak.teksJarak", () => {
  const h = KataSiapa.susunTerdekat(DAFTAR, { ...TITIK_PENGGUNA, asal: "gps" }, "berhasil");
  assert.equal(h.status, "hasil");
  assert.equal(h.asal, "gps");
  assert.deepEqual(h.item.map((t) => t.gunung.nama), ["Rinjani", "Merapi", "Marapi"]);
  assert.equal(h.item.length, KataSiapa.JUMLAH_TERDEKAT);
  assert.equal(KataSiapa.JUMLAH_TERDEKAT, 3);
  for (const t of h.item) assert.equal(t.jarak, Jarak.teksJarak(t.jarakKm));
  assert.ok(h.item[0].jarakKm <= h.item[1].jarakKm && h.item[1].jarakKm <= h.item[2].jarakKm);
  assert.equal(h.item[0].gunung, DAFTAR[0], "objek gunung asli dari daftar");
  assert.deepEqual(h.item.map((t) => t.gunung), Kabar.urutkanTerdekat(DAFTAR, TITIK_PENGGUNA, 3).map((t) => t.gunung), "urutan sama dengan Kabar.urutkanTerdekat");
});

test("susunTerdekat: titik manual, urutan berubah mengikuti titik, gunung tanpa koordinat dilewati", () => {
  const jauh = { lat: -6.1, lon: 110.9, asal: "manual" };
  const h = KataSiapa.susunTerdekat([...DAFTAR, { nama: "Tanpa Titik", level: 1 }, null], jauh, "berhasil");
  assert.equal(h.asal, "manual");
  assert.equal(h.item[0].gunung.nama, "Batur");
  assert.ok(!h.item.some((t) => t.gunung.nama === "Tanpa Titik"));
});

test("susunTerdekat: keadaan izin dan posisi, posisi yang ada menang atas keadaan", () => {
  const status = (posisi, keadaan, daftar = DAFTAR) => KataSiapa.susunTerdekat(daftar, posisi, keadaan).status;
  assert.equal(status(null, "awal"), "awal");
  assert.equal(status(null, "memuat"), "memuat");
  assert.equal(status(null, "ditolak"), "ditolak");
  assert.equal(status(null, "tidak-tersedia"), "tidak-tersedia");
  assert.equal(status(null, "tidak-didukung"), "tidak-didukung");
  assert.equal(status(null, "berhasil"), "awal", "berhasil tanpa posisi dianggap belum ada");
  assert.equal(status(null, "aneh"), "awal");
  assert.equal(status({ ...TITIK_PENGGUNA, asal: "gps" }, "ditolak"), "hasil", "posisi menang");
  assert.equal(status({ ...TITIK_PENGGUNA, asal: "gps" }, "berhasil", []), "belum-muat");
  assert.equal(status({ ...TITIK_PENGGUNA, asal: "gps" }, "berhasil", null), "belum-muat");
  assert.equal(status({ lat: NaN, lon: 1 }, "berhasil"), "awal");
  assert.deepEqual(KataSiapa.susunTerdekat(DAFTAR, null, "awal").item, []);
});

test("susunTerdekat: tidak mengubah daftar dan tidak membawa teks pengguna", () => {
  const salinan = JSON.stringify(DAFTAR);
  KataSiapa.susunTerdekat(DAFTAR, { ...TITIK_PENGGUNA, asal: "gps" }, "berhasil");
  assert.equal(JSON.stringify(DAFTAR), salinan);
});

// ---- Jarak: ikuti dan posisi ----

test("Jarak.ikuti: dipanggil tiap keadaan atau posisi berubah, bisa dilepas, galat satu pengikut tidak menghentikan yang lain", () => {
  const { pengendali } = buatJarak();
  let a = 0;
  let b = 0;
  const lepasA = pengendali.ikuti(() => a++);
  pengendali.ikuti(() => {
    b++;
    throw new Error("pengikut rusak");
  });
  assert.equal(pengendali.posisi(), null);
  pengendali.tetapkanManual(-7, 110);
  assert.equal(a, 1);
  assert.equal(b, 1);
  assert.deepEqual(pengendali.posisi(), { lat: -7, lon: 110, asal: "manual" });
  pengendali.posisi().lat = 99;
  assert.equal(pengendali.posisi().lat, -7, "salinan, bukan objek asli");
  lepasA();
  pengendali.hapus();
  assert.equal(a, 1, "sudah dilepas");
  assert.equal(b, 2);
  assert.equal(pengendali.posisi(), null);
  assert.equal(typeof pengendali.ikuti("bukan fungsi"), "function");
});

// ---- Blok di panel ----

test("membuka panel: blok terdekat ada di bawah kabar, TIDAK ada permintaan lokasi, tombol memakai komponen yang ada", () => {
  const s = siapkan();
  assert.equal(s.jarak.geolokasi.panggilan, 0, "membuka panel tidak meminta lokasi");
  const badan = s.isi.akar.cariKelas("kabar-badan")[0];
  assert.ok(badan.children.indexOf(s.blok) > badan.children.indexOf(s.isi.akar.cariKelas("kabar-hasil")[0]), "terdekat di bawah blok kabar");
  assert.equal(s.blok.cariTag("h3")[0].textContent, Kabar.TEKS_KABAR.terdekat);
  assert.equal(s.blok.atribut["aria-labelledby"], KataSiapa.ID_TERDEKAT);
  const t = s.tombolTerdekat();
  assert.equal(t.textContent, Jarak.TEKS.tombol);
  assert.match(t.className, /\btombol-sekunder\b/);
  assert.match(t.className, /\bdapat-ditekan\b/);
  assert.equal(s.kartuTerdekat().length, 0);
  assert.deepEqual(s.isi.fokusan, [s.tombolTutup, s.kolom, s.cek, s.hapus, t], "tutup, kolom, cek, hapus, lalu tombol terdekat");
});

test("tanpa pengendali jarak, blok terdekat tidak dibuat dan Tab tetap empat tombol", () => {
  const dokumen = buatDokumenPalsu();
  const isi = KataSiapa.buatIsi(dokumen, { tutup() {}, ambilDaftar: () => DAFTAR, ambilKonteks: () => KONTEKS, lihatDiPeta() {} });
  assert.equal(isi.akar.cariKelas("kabar-terdekat").length, 0);
  assert.equal(isi.fokusan.length, 4);
  assert.doesNotThrow(() => isi.lepas());
  assert.doesNotThrow(() => isi.segarkan());
});

test("ketuk tombol: satu permintaan lokasi, pesan 'Mencari lokasi...', fokus ke pesan, tombol hilang", () => {
  const s = siapkan();
  s.tombolTerdekat().picu("click");
  assert.equal(s.jarak.geolokasi.panggilan, 1);
  const status = s.blok.cariKelas("kabar-terdekat__status")[0];
  assert.equal(status.atribut.role, "status");
  assert.equal(status.cariTag("p")[0].textContent, Jarak.TEKS.memuat);
  assert.equal(ElemenPalsu.fokus, status);
  assert.equal(s.tombolTerdekat(), undefined);
  assert.equal(s.isi.fokusan.length, 4);
});

test("lokasi berhasil: tiga kartu terdekat dengan baris jarak, label, catatan, asal titik, fokus ke judul blok", () => {
  const s = siapkan();
  s.tombolTerdekat().picu("click");
  berhasilGps(s.jarak.geolokasi);
  assert.deepEqual(s.namaTerdekat(), ["Rinjani", "Merapi", "Marapi"]);
  const teks = semuaTeks(s.blok);
  assert.ok(teks.includes(Jarak.TEKS.asalGps));
  assert.ok(teks.includes("Jarak garis lurus ke titik gunung, bukan jarak tempuh."));
  const kartu = s.kartuTerdekat()[0];
  const baris = kartu.cariKelas("kabar-jarak")[0];
  assert.equal(baris.cariKelas("baris-data__label")[0].textContent, "Jarak garis lurus");
  const nilai = baris.cariKelas("baris-data__nilai")[0].textContent;
  assert.equal(nilai, Jarak.teksJarak(Jarak.hitungJarakKm(-7, 110, DAFTAR[0].lat, DAFTAR[0].lon)));
  assert.equal(nilai, "0 m");
  assert.equal(s.kartuTerdekat()[1].cariKelas("baris-data__nilai")[0].textContent, Jarak.teksJarak(Jarak.hitungJarakKm(-7, 110, DAFTAR[1].lat, DAFTAR[1].lon)));
  assert.equal(ElemenPalsu.fokus, s.blok.cariTag("h3")[0]);
  assert.equal(s.tombolTerdekat(), undefined);
});

test("kartu terdekat sama bentuknya dengan kartu hasil kabar: status persis MAGMA, waktu WIB, rekomendasi utuh, Lihat di peta", () => {
  const s = siapkan();
  s.tombolTerdekat().picu("click");
  berhasilGps(s.jarak.geolokasi);
  const kartu = s.kartuTerdekat()[1];
  assert.equal(kartu.cariTag("h4")[0].textContent, "Merapi");
  assert.ok(kartu.cariKelas("kabar-kartu__wilayah")[0]);
  const papan = kartu.cariKelas("papan-status")[0];
  assert.equal(papan.cariKelas("papan-status__level")[0].textContent, Gunung.labelLevel(DAFTAR[1].level));
  assert.equal(papan.cariKelas("papan-status__waktu")[0].textContent, "Data " + KONTEKS.waktuWib);
  const rekom = kartu.cariKelas("rekomendasi")[0];
  assert.equal(rekom.cariKelas("rekomendasi__teks")[0].textContent, "Rekomendasi Merapi");
  assert.ok(rekom.cariKelas("baris-data__nilai").map((n) => n.textContent).includes("N-SM1"));
  assert.match(rekom.cariKelas("rekomendasi__sumber")[0].textContent, /MAGMA Indonesia, PVMBG.*Bukan kanal peringatan resmi PVMBG/);
  const lihat = kartu.cariKelas("kabar-kartu__peta")[0];
  assert.equal(lihat.textContent, "Lihat di peta");
  lihat.picu("click");
  assert.equal(s.catatan.peta[0], DAFTAR[1]);
  // Jarak ada di antara papan status dan rekomendasi, bukan di dalam papan status.
  const anak = kartu.children;
  assert.ok(anak.indexOf(kartu.cariKelas("kabar-jarak")[0]) > anak.indexOf(papan) && anak.indexOf(kartu.cariKelas("kabar-jarak")[0]) < anak.indexOf(rekom));
  assert.equal(papan.cariKelas("kabar-jarak").length, 0);
  assert.deepEqual(s.isi.fokusan.slice(4), s.kartuTerdekat().flatMap((k) => k.cariTag("button")), "Tab: kartu terdekat setelah empat tombol utama");
});

test("lokasi ditolak, tidak tersedia, dan tidak didukung memakai teks Jarak.TEKS; Coba lagi memakai pengendali yang sama", () => {
  const s = siapkan();
  s.tombolTerdekat().picu("click");
  s.jarak.geolokasi.menunggu.shift().gagal({ code: 1 });
  const status = s.blok.cariKelas("kabar-terdekat__status")[0];
  assert.equal(status.cariTag("p")[0].textContent, Jarak.TEKS.ditolak);
  const ulang = s.tombolTerdekat();
  assert.equal(ulang.textContent, Jarak.TEKS.ulang);
  assert.equal(s.kartuTerdekat().length, 0);
  ulang.picu("click");
  assert.equal(s.jarak.geolokasi.panggilan, 2);
  s.jarak.geolokasi.menunggu.shift().gagal({ code: 2 });
  assert.equal(status.cariTag("p")[0].textContent, Jarak.TEKS.tidakTersedia);
  assert.equal(s.tombolTerdekat().textContent, Jarak.TEKS.ulang);
  assert.equal(ElemenPalsu.fokus, status, "fokus tetap di pesan, pembaca layar mendengar perubahannya");

  const tanpa = siapkan({ jarak: buatJarak({ geolokasi: null }) });
  tanpa.tombolTerdekat().picu("click");
  assert.equal(tanpa.blok.cariKelas("kabar-terdekat__status")[0].cariTag("p")[0].textContent, Jarak.TEKS.tidakDidukung);
  assert.equal(tanpa.tombolTerdekat(), undefined);
});

test("titik manual yang tersimpan langsung dipakai tanpa meminta lokasi, dan hilang saat Hapus data saya", () => {
  const penyimpanan = buatPenyimpanan({ "loka-titik-manual": JSON.stringify({ v: 1, lat: -7, lon: 110 }) });
  const jarak = buatJarak({ penyimpanan });
  assert.equal(jarak.pengendali.pulihkan(), true);
  const s = siapkan({ jarak });
  assert.equal(jarak.geolokasi.panggilan, 0);
  assert.deepEqual(s.namaTerdekat(), ["Rinjani", "Merapi", "Marapi"]);
  assert.ok(semuaTeks(s.blok).includes(Jarak.TEKS.asalManual));
  assert.equal(s.tombolTerdekat(), undefined);
  // "Hapus data saya": pengendali.hapus() menghapus kunci, blok kembali ke keadaan awal.
  jarak.pengendali.hapus();
  Jarak.hapusPenyimpanan(penyimpanan);
  assert.equal(penyimpanan.isi.size, 0);
  assert.equal(s.kartuTerdekat().length, 0);
  assert.equal(s.tombolTerdekat().textContent, Jarak.TEKS.tombol);
  assert.equal(jarak.geolokasi.panggilan, 0);
});

test("posisi berubah dari luar panel: blok dibangun ulang, isi kolom kabar tidak tersentuh", () => {
  const s = siapkan();
  s.kolom.value = "kabar penting yang sedang diketik";
  s.jarak.pengendali.tetapkanManual(-6.1, 110.9);
  assert.equal(s.namaTerdekat()[0], "Batur");
  assert.equal(s.kolom.value, "kabar penting yang sedang diketik");
  s.jarak.pengendali.tetapkanManual(-7, 110);
  assert.deepEqual(s.namaTerdekat(), ["Rinjani", "Merapi", "Marapi"]);
  assert.equal(s.kolom.value, "kabar penting yang sedang diketik");
});

test("data baru: segarkan membangun ulang blok terdekat dengan data dan waktu terbaru", () => {
  const konteks = { ...KONTEKS };
  let daftar = DAFTAR;
  const s = siapkan({ konteks, daftar });
  const isi = KataSiapa.buatIsi(buatDokumenPalsu(), { tutup() {}, ambilDaftar: () => daftar, ambilKonteks: () => konteks, lihatDiPeta() {}, jarak: s.jarak.pengendali });
  s.jarak.pengendali.tetapkanManual(-7, 110);
  assert.equal(isi.akar.cariKelas("papan-status__waktu")[0].textContent, "Data " + KONTEKS.waktuWib);
  konteks.waktuWib = "11 Des 2026, 11.05 WIB";
  daftar = DAFTAR.map((g) => (g.nama === "Rinjani" ? { ...g, level: 4 } : g));
  isi.segarkan();
  assert.equal(isi.akar.cariKelas("papan-status__waktu")[0].textContent, "Data 11 Des 2026, 11.05 WIB");
  assert.equal(isi.akar.cariKelas("papan-status__level")[0].textContent, Gunung.labelLevel(4));
  isi.lepas();
});

test("daftar gunung belum termuat: pesan 'belum termuat', bukan kartu kosong", () => {
  const s = siapkan({ daftar: [] });
  s.jarak.pengendali.tetapkanManual(-7, 110);
  assert.equal(s.kartuTerdekat().length, 0);
  assert.ok(semuaTeks(s.blok).includes(KataSiapa.TEKS.belumMuat));
});

test("mode luring: pesan data lama tampil di blok terdekat bersama waktu data di kartu", () => {
  const s = siapkan({ konteks: { ...KONTEKS, pita: "offline-lama" } });
  s.jarak.pengendali.tetapkanManual(-7, 110);
  const lama = s.blok.cariKelas("kabar-pesan--lama")[0];
  assert.match(lama.textContent, /offline/i);
  assert.ok(lama.textContent.includes(KONTEKS.waktuWib));
  assert.equal(s.kartuTerdekat().length, 3);
});

// ---- Jarak di kartu hasil kabar ----

test("kartu hasil kabar: tanpa posisi tidak ada baris jarak dan tidak ada permintaan lokasi", () => {
  const s = siapkan();
  s.kolom.value = "gunung semeru";
  s.cek.picu("click");
  const hasil = s.isi.akar.cariKelas("kabar-hasil")[0];
  assert.equal(hasil.cariKelas("kabar-kartu").length, 1);
  assert.equal(hasil.cariKelas("kabar-jarak").length, 0);
  assert.ok(!semuaTeks(hasil).includes(KataSiapa.TEKS.jarakCatatan));
  assert.equal(s.jarak.geolokasi.panggilan, 0, "Cek kabar tidak meminta lokasi");
});

test("kartu hasil kabar: posisi sudah ada menambah baris jarak, posisi berubah memperbarui tanpa menyentuh kolom", () => {
  const s = siapkan();
  s.jarak.pengendali.tetapkanManual(-7, 110);
  s.kolom.value = "gunung semeru";
  s.cek.picu("click");
  const hasil = s.isi.akar.cariKelas("kabar-hasil")[0];
  const baris = hasil.cariKelas("kabar-jarak");
  assert.equal(baris.length, 1);
  assert.equal(baris[0].cariKelas("baris-data__label")[0].textContent, "Jarak garis lurus");
  assert.equal(baris[0].cariKelas("baris-data__nilai")[0].textContent, Jarak.teksJarak(Jarak.hitungJarakKm(-7, 110, DAFTAR[3].lat, DAFTAR[3].lon)));
  assert.ok(semuaTeks(hasil).includes(KataSiapa.TEKS.jarakCatatan));
  s.kolom.value = "diubah setelah cek";
  s.jarak.pengendali.tetapkanManual(-6.1, 110.9);
  const baru = s.isi.akar.cariKelas("kabar-hasil")[0].cariKelas("kabar-jarak")[0].cariKelas("baris-data__nilai")[0].textContent;
  assert.equal(baru, Jarak.teksJarak(Jarak.hitungJarakKm(-6.1, 110.9, DAFTAR[3].lat, DAFTAR[3].lon)));
  assert.equal(s.kolom.value, "diubah setelah cek", "isi kolom tidak dibaca ulang dan tidak ditimpa");
  s.jarak.pengendali.hapus();
  assert.equal(s.isi.akar.cariKelas("kabar-hasil")[0].cariKelas("kabar-jarak").length, 0);
});

test("posisi berubah tanpa titik berubah (hanya keadaan): hasil kabar tidak digambar ulang", () => {
  const s = siapkan();
  s.kolom.value = "gunung semeru";
  s.cek.picu("click");
  const kartuSebelum = s.isi.akar.cariKelas("kabar-kartu")[0];
  s.tombolTerdekat().picu("click"); // keadaan memuat, posisi belum ada
  assert.equal(s.isi.akar.cariKelas("kabar-kartu")[0], kartuSebelum);
});

test("urutan Tab: tutup, kolom, cek, hapus, tombol kartu kabar, lalu blok terdekat", () => {
  const s = siapkan();
  s.kolom.value = "gunung semeru";
  s.cek.picu("click");
  const kabar = s.isi.akar.cariKelas("kabar-hasil")[0].cariKelas("kabar-kartu")[0].cariTag("button");
  assert.deepEqual(s.isi.fokusan, [s.tombolTutup, s.kolom, s.cek, s.hapus, ...kabar, s.tombolTerdekat()]);
  s.jarak.pengendali.tetapkanManual(-7, 110);
  const nanti = s.isi.fokusan.slice(6);
  assert.deepEqual(s.isi.fokusan.slice(4, 6), s.isi.akar.cariKelas("kabar-hasil")[0].cariKelas("kabar-kartu")[0].cariTag("button"));
  assert.deepEqual(nanti, s.kartuTerdekat().flatMap((k) => k.cariTag("button")));
  s.hapus.picu("click");
  assert.deepEqual(s.isi.fokusan.slice(0, 4), [s.tombolTutup, s.kolom, s.cek, s.hapus]);
  assert.equal(s.isi.fokusan.length, 10, "Hapus isi hanya mengosongkan kabar, terdekat tetap");
});

// ---- Buka tutup berulang ----

function siapkanMenu(jarak) {
  const dokumen = buatDokumenPalsu();
  const el = (tag) => {
    const e = new ElemenPalsu(tag);
    e.hidden = true;
    return e;
  };
  const tombol = new ElemenPalsu("button");
  tombol.setAttribute("aria-expanded", "false");
  const [menu, scrimMenu, sheet, scrimSheet, sheetSegera, sheetKataSiapa] = ["nav", "button", "div", "button", "div", "div"].map(el);
  const segmen = Menu.DAFTAR_FITUR.map((f) => {
    const b = new ElemenPalsu("button");
    b.setAttribute("data-fitur", f.id);
    return b;
  });
  ElemenPalsu.fokus = null;
  const kendali = Menu.pasang({
    dokumen, tombol, menu, scrimMenu, sheet, scrimSheet, sheetSegera, sheetKataSiapa, segmenFitur: segmen,
    buatIsiKataSiapa: (tutup) => KataSiapa.buatIsi(dokumen, { tutup, ambilDaftar: () => DAFTAR, ambilKonteks: () => KONTEKS, lihatDiPeta() {}, jarak: jarak.pengendali }),
  });
  return { dokumen, segmen, sheetSegera, sheetKataSiapa, scrimSheet, kendali };
}

test("buka tutup berulang: pengikut tidak menumpuk, kolom tidak bocor, tanpa permintaan lokasi", () => {
  const jarak = buatJarak();
  const m = siapkanMenu(jarak);
  const cara = [
    () => m.dokumen.picu("keydown", { key: "Escape" }),
    () => m.sheetKataSiapa.cariKelas("sheet-tutup")[0].picu("click"),
    () => m.scrimSheet.picu("click"),
    () => m.segmen[0].picu("click") || m.kendali.tutupSheet(false),
    () => m.segmen[2].picu("click"),
  ];
  for (let i = 0; i < 15; i++) {
    m.segmen[1].picu("click");
    assert.equal(jarak.aktif.size, 1, "satu pengikut selama terbuka");
    const kolom = m.sheetKataSiapa.cariTag("textarea")[0];
    assert.ok(!kolom.value, "kolom baru kosong, tidak membawa isi putaran sebelumnya");
    kolom.value = "rahasia putaran " + i;
    cara[i % cara.length]();
    assert.equal(jarak.aktif.size, 0, "semua pengikut dilepas saat panel ditutup (cara " + (i % cara.length) + ")");
    assert.equal(m.sheetKataSiapa.children.length, 0);
  }
  jarak.pengendali.tetapkanManual(-7, 110); // tidak ada panel yang menerima kabar ini, tidak melempar
  assert.equal(jarak.geolokasi.panggilan, 0);
  m.segmen[1].picu("click");
  assert.ok(!m.sheetKataSiapa.cariTag("textarea")[0].value, "tidak ada isi dari panel sebelumnya");
  assert.equal(m.sheetKataSiapa.cariKelas("kabar-kartu").length, 3, "titik manual tersimpan langsung dipakai panel baru");
  m.kendali.bukaSheetSegera("pijak", m.segmen[2]);
  assert.equal(jarak.aktif.size, 0, "pindah ke Pijak menutup panel dan melepas pengikut");
  assert.equal(m.sheetKataSiapa.hidden, true);
});

test("menu.js: tutupSheet memanggil isi.lepas hanya bila ada, sheet lain tidak terganggu", () => {
  const kode = tanpaKomentar(baca("menu.js"));
  assert.match(kode, /typeof isi\.lepas === "function"\) isi\.lepas\(\)/);
});

// ---- Struktur dan teks ----

test("kata-siapa.js: tidak menyentuh lokasi, jaringan, atau penyimpanan; hanya lewat pengendali jarak", () => {
  const kode = tanpaKomentar(baca("kata-siapa.js"));
  assert.doesNotMatch(kode, /geolocation|getCurrentPosition|watchPosition|navigator\b|permissions/);
  assert.doesNotMatch(kode, /\bfetch\b|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|document\.cookie|indexedDB|\bcaches\b/);
  assert.doesNotMatch(kode, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(/);
  assert.doesNotMatch(kode, /console\./);
  assert.equal((kode.match(/jarak\.minta\(\)/g) || []).length, 1, "satu tempat meminta lokasi: tombol di blok terdekat");
  assert.equal((kode.match(/kolom\.value/g) || []).length, 2, "kolom hanya dibaca saat Cek kabar dan dikosongkan saat Hapus isi");
});

test("app.js: panel Kata Siapa menerima kendaliJarak yang sama, tanpa penyimpanan baru", () => {
  const app = tanpaKomentar(baca("app.js"));
  assert.match(app, /jarak:\s*kendaliJarak,/);
  assert.equal((app.match(/loka-titik-manual/g) || []).length, 0, "kunci hanya ada di jarak.js");
  assert.equal((tanpaKomentar(baca("jarak.js")).match(/"loka-titik-manual"/g) || []).length, 1);
});

test("teks blok terdekat: tanpa kata terlarang, em-dash, radius, zona, dan tidak ditulis seolah jarak tempuh atau tingkat", () => {
  for (const t of [...Object.values(KataSiapa.TEKS), Kabar.TEKS_KABAR.terdekat]) assert.doesNotMatch(t, TERLARANG, t);
  assert.equal(KataSiapa.TEKS.jarakLabel, "Jarak garis lurus");
  assert.equal(KataSiapa.TEKS.jarakCatatan, "Jarak garis lurus ke titik gunung, bukan jarak tempuh.");
  const s = siapkan();
  const lihat = () => {
    for (const e of s.isi.akar.semua()) {
      assert.doesNotMatch(e._teks || "", TERLARANG, e._teks);
      assert.doesNotMatch(e._teks || "", /radius|zona|di dalam|di luar|tingkat/i, e._teks);
    }
  };
  lihat();
  s.tombolTerdekat().picu("click");
  lihat();
  s.jarak.geolokasi.menunggu.shift().gagal({ code: 1 });
  lihat();
  s.tombolTerdekat().picu("click");
  berhasilGps(s.jarak.geolokasi);
  lihat();
  // Jarak tidak diberi warna level: baris jarak tidak memakai kelas level atau tile.
  for (const e of s.blok.cariKelas("kabar-jarak")) for (const d of e.semua()) assert.doesNotMatch(d.className, /level|tile/);
});

test("CSS blok terdekat: tanpa warna baru, tanpa radius, tanpa line-height, jarak kelipatan 8, tombol 48 dari komponen", () => {
  const awal = css.indexOf(".kabar-terdekat {");
  assert.ok(awal > 0);
  const akhir = css.indexOf(".kabar-jarak {", awal);
  const potong = css.slice(awal, css.indexOf("}", akhir) + 1);
  assert.doesNotMatch(potong, /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(|oklch\(/, "warna hanya dari token");
  assert.doesNotMatch(potong, /border-radius|line-height|!important/);
  for (const m of potong.matchAll(/(?:margin|padding)[a-z-]*:\s*([^;]+);/g)) {
    for (const nilai of m[1].match(/-?\d+(?:\.\d+)?px/g) || []) assert.equal(parseFloat(nilai) % 8, 0, m[0]);
  }
  assert.match(potong, /\.kabar-terdekat \{[^}]*border-top:\s*1px solid var\(--warna-garis-halus\)/);
  assert.match(potong, /\.kabar-terdekat__tombol/);
  assert.doesNotMatch(potong, /\.kabar-terdekat__tombol \{[^}]*height/, "tinggi 48 datang dari .tombol-sekunder");
});
