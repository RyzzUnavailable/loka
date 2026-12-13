// Tes tampilan Kata Siapa (public/kata-siapa.js, K3). Daftar gunung di sini karangan (sample), tidak bergantung data lokal.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const KataSiapa = require("../public/kata-siapa");
const Kabar = require("../public/kabar");
const Menu = require("../public/menu");
const Gunung = require("../public/gunung");
const SW = require("../public/sw");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const PUBLIC = path.join(__dirname, "..", "public");
const baca = (n) => fs.readFileSync(path.join(PUBLIC, n), "utf8").replace(/\r/g, "");
const tanpaKomentar = (kode) => kode.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((b) => !b.trim().startsWith("//")).join("\n");
const css = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");
const TERLARANG = /\baman\b|bahaya|dibuka|ditutup|\u2014/i;

// Label sample: nama dikarang, level dan wilayah dikarang.
const NAMA_SAMPLE = ["Rinjani", "Merapi", "Marapi", "Semeru", "Bromo", "Lewotobi Laki-laki", "Lewotobi Perempuan", "Anak Krakatau", "Kerinci", "Batur"];
const DAFTAR = NAMA_SAMPLE.map((nama, i) => ({
  kode: "SM" + i, nama, kabupaten: "Kabupaten Contoh", provinsi: "Provinsi Contoh", elevasi: 1000 + i, lat: -7 + i * 0.1, lon: 110 + i * 0.1, level: (i % 4) + 1,
}));
const REKOMENDASI = "Baris satu rekomendasi.\nBaris dua rekomendasi, lengkap tanpa diringkas.";
const KONTEKS = {
  waktuWib: "11 Des 2026, 10.05 WIB",
  pita: null,
  laporan: {
    daftar: DAFTAR.map((g) => ({ gunung_api: { code: g.kode }, laporan_terakhir: { rekomendasi: REKOMENDASI, noticenumber: "N-" + g.kode, tanggal: "2026-12-11", dibuat_oleh: "Pembuat Contoh" } })),
    waktuWib: "11 Des 2026, 10.00 WIB",
    kondisi: null,
  },
};
const namaDari = (hasil) => hasil.gunung.map((g) => g.nama);

// ---- susunHasil (murni) ----

test("susunHasil: teks kosong dan daftar kosong dibedakan, tanpa error", () => {
  assert.equal(KataSiapa.susunHasil("", DAFTAR).status, "kosong");
  assert.equal(KataSiapa.susunHasil("   \n ", DAFTAR).status, "kosong");
  assert.equal(KataSiapa.susunHasil(null, DAFTAR).status, "kosong");
  assert.equal(KataSiapa.susunHasil("gunung rinjani", []).status, "belum-muat");
  assert.equal(KataSiapa.susunHasil("gunung rinjani", null).status, "belum-muat");
});

test("susunHasil: nama tepat menghasilkan satu gunung asli dari daftar, tanpa konfirmasi", () => {
  const h = KataSiapa.susunHasil("kabar gunung semeru hari ini", DAFTAR);
  assert.equal(h.status, "hasil");
  assert.deepEqual(namaDari(h), ["Semeru"]);
  assert.equal(h.gunung[0], DAFTAR[3], "objek yang sama dengan daftar, bukan salinan teks pengguna");
  assert.equal(h.konfirmasi, null);
  assert.equal(h.kalimat, null);
  assert.equal(h.prakiraan, null);
  assert.equal(h.catatan, Kabar.TEKS_KABAR.catatan);
});

test("susunHasil: contoh uji salah ketik menghasilkan Rinjani, konfirmasi, dan catatan prakiraan", () => {
  const h = KataSiapa.susunHasil("apakh gununh rinyani akan erupsi sore ni??", DAFTAR);
  assert.deepEqual(namaDari(h), ["Rinjani"]);
  assert.equal(h.konfirmasi, "Maksudmu Gunung Rinjani?");
  assert.equal(h.prakiraan, Kabar.TEKS_KABAR.prakiraan);
  assert.equal(h.kalimat, null);
});

test("susunHasil: beberapa kemungkinan memakai kalimat miripBanyak, data tidak diubah", () => {
  const h = KataSiapa.susunHasil("morapi", DAFTAR);
  assert.deepEqual(namaDari(h).sort(), ["Marapi", "Merapi"]);
  assert.equal(h.konfirmasi, Kabar.TEKS_KABAR.miripBanyak);
  const alias = KataSiapa.susunHasil("kabar lewotobi", DAFTAR);
  assert.deepEqual(namaDari(alias).sort(), ["Lewotobi Laki-laki", "Lewotobi Perempuan"]);
  assert.equal(alias.konfirmasi, Kabar.TEKS_KABAR.miripBanyak);
});

test("susunHasil: tanpa nama dan nama tak dikenal menampilkan bantuan netral, tanpa gunung", () => {
  const a = KataSiapa.susunHasil("katanya ada letusan besar kemarin", DAFTAR);
  assert.equal(a.jenis, "tak-dikenal");
  assert.equal(a.kalimat, KataSiapa.TEKS.bantuan);
  assert.deepEqual(a.gunung, []);
  const b = KataSiapa.susunHasil("gunung zzzqwx meletus", DAFTAR);
  assert.equal(b.kalimat, Kabar.TEKS_KABAR.namaTakDikenal + " " + KataSiapa.TEKS.bantuan);
  assert.equal(b.prakiraan, Kabar.TEKS_KABAR.prakiraan, "kata meletus berbau prakiraan");
});

test("susunHasil: maksimal 5 kartu", () => {
  const banyak = ["a", "b", "c", "d", "e", "f", "g"].map((n, i) => ({ kode: "X" + i, nama: "Wesi" + n + "ko", level: 1, lat: i, lon: i }));
  const h = KataSiapa.susunHasil("gunung " + banyak.map((g) => g.nama.toLowerCase()).join(" "), banyak);
  assert.ok(h.gunung.length <= 5);
});

test("susunHasil: HTML di teks hanya jadi pemisah kata, tidak pernah ikut keluar", () => {
  const h = KataSiapa.susunHasil('<img src=x onerror="alert(1)"> gunung semeru', DAFTAR);
  assert.deepEqual(namaDari(h), ["Semeru"]);
  assert.doesNotMatch(JSON.stringify(h), /onerror|<img/);
});

// ---- buatIsi (DOM palsu) ----

function siapkan(daftar = DAFTAR, konteks = KONTEKS) {
  const dokumen = buatDokumenPalsu();
  ElemenPalsu.fokus = null;
  const catatan = { tutup: 0, peta: [] };
  const isi = KataSiapa.buatIsi(dokumen, {
    tutup: () => catatan.tutup++,
    ambilDaftar: () => daftar,
    ambilKonteks: () => konteks,
    lihatDiPeta: (g) => catatan.peta.push(g),
  });
  const kolom = isi.akar.cariTag("textarea")[0];
  const cek = isi.akar.cariKelas("tombol-tegas").find((b) => b.atribut["aria-label"] === "Kirim");
  const hapus = { get el() { return isi.akar.cariKelas("kabar-hapus")[0]; }, picu: (j) => hapus.el.picu(j), get className() { return hapus.el.className; }, get atribut() { return hapus.el.atribut; } };
  const saran = isi.akar.cariKelas("kabar-saran__tombol");
  return { dokumen, isi, kolom, cek, hapus, saran, catatan };
}

test("kolom: textarea berlabel terhubung, maxlength 500, satu baris, menjadi tujuan fokus awal", () => {
  const { isi, kolom } = siapkan();
  const label = isi.akar.cariTag("label")[0];
  assert.equal(label.atribut.for, kolom.atribut.id);
  assert.equal(label.textContent, KataSiapa.TEKS.label);
  assert.equal(kolom.atribut.maxlength, "500");
  assert.equal(kolom.atribut.rows, "1");
  assert.equal(kolom.atribut.placeholder, KataSiapa.TEKS.placeholder);
  assert.equal(isi.awal, kolom);
  assert.equal(isi.akar.cariTag("h2")[0].textContent, "Kata Siapa");
  assert.equal(isi.idJudul, "kata-siapa-judul");
  assert.deepEqual(isi.akar.children.map((e) => e.className), ["kabar-judul t-subjudul", "kabar-bar", "kabar-saran", "kabar-hasil"], "urutan DOM = urutan Tab");
});

test("tombol: Kirim tombol-tegas, Hapus isi tombol-sekunder di kepala panel, baru ada setelah ada hasil", () => {
  const { cek, hapus, kolom } = siapkan();
  assert.match(cek.className, /\btombol-tegas\b/);
  assert.equal(hapus.el, undefined);
  kolom.value = "gunung semeru";
  cek.picu("click");
  assert.match(hapus.className, /\btombol-sekunder\b/);
  assert.equal(hapus.atribut["aria-label"], KataSiapa.TEKS.hapusLabel);
});

test("saran: lima perintah dan chip Contoh lain, mengetuk mengisi kolom lalu menjalankan", () => {
  const { isi, kolom, saran } = siapkan();
  assert.deepEqual(saran.map((b) => b.textContent), ["Gunung api terdekat", "Gunung level Siaga", "Gunung api tertinggi", "Gunung di Jawa Timur", "Cek kabar gunung", "Contoh lain"]);
  for (const b of saran) assert.match(b.className, /\btombol-sekunder\b/);
  saran[1].picu("click");
  assert.equal(kolom.value, "Gunung level Siaga");
  assert.equal(isi.akar.cariKelas("kabar-level__tombol").length, DAFTAR.filter((g) => g.level === 3).length);
  saran[4].picu("click");
  assert.ok(isi.akar.cariTag("p").some((p) => p.textContent === KataSiapa.TEKS.mintaKabar));
  assert.equal(isi.akar.cariKelas("kabar-level__tombol").length, 0);
});

test("perintah level: label persis MAGMA, waktu data, sumber, baris membuka gunung itu", () => {
  const { isi, kolom, cek, catatan } = siapkan();
  kolom.value = "gunung level siaga";
  cek.picu("click");
  assert.equal(isi.akar.cariKelas("kabar-hasil__judul")[0].textContent, "Gunung " + Gunung.labelLevel(3));
  const baris = isi.akar.cariKelas("kabar-level__tombol");
  assert.equal(baris.length, DAFTAR.filter((g) => g.level === 3).length);
  for (const b of baris) assert.ok(b.textContent.includes(Gunung.labelLevel(3)));
  const teks = isi.akar.cariTag("p").map((p) => p.textContent).join(" ");
  assert.ok(teks.includes("Data " + KONTEKS.waktuWib));
  assert.match(teks, /MAGMA Indonesia, PVMBG.*Bukan kanal peringatan resmi PVMBG/);
  baris[0].picu("click");
  assert.equal(catatan.peta[0].level, 3);
});

test("Enter mengirim, Shift+Enter tidak", () => {
  const { isi, kolom } = siapkan();
  kolom.value = "gunung semeru";
  let dicegah = 0;
  const tekan = (shiftKey) => kolom.picu("keydown", { key: "Enter", shiftKey, preventDefault: () => dicegah++ });
  tekan(true);
  assert.equal(isi.akar.cariKelas("kabar-kartu").length, 0);
  tekan(false);
  assert.equal(isi.akar.cariKelas("kabar-kartu").length, 1);
  assert.equal(dicegah, 1);
});

test("tumpangKeyboard: kelipatan 8, abaikan selisih kecil dan cubit zoom", () => {
  assert.equal(KataSiapa.tumpangKeyboard(700, { offsetTop: 0, height: 500, scale: 1 }), 200);
  assert.equal(KataSiapa.tumpangKeyboard(701, { offsetTop: 0, height: 500, scale: 1 }), 208);
  assert.equal(KataSiapa.tumpangKeyboard(700, { offsetTop: 0, height: 660, scale: 1 }), 0);
  assert.equal(KataSiapa.tumpangKeyboard(700, { offsetTop: 0, height: 300, scale: 2 }), 0);
  assert.equal(KataSiapa.tumpangKeyboard(700, null), 0);
  assert.match(baca("app.js"), /--tumpang-keyboard/);
});

test("bar pill: hilang seketika dan tidak bisa difokus selama Kata Siapa terbuka", () => {
  const aturan = css.match(/\.area-peta:has\(\.sheet-kabar:not\(\[hidden\]\)\) \.bar-fitur \{([^}]*)\}/)[1];
  assert.match(aturan, /transition:\s*none/);
  assert.doesNotMatch(aturan, /transform/, "posisinya tetap supaya morph bisa mengukur");
  assert.match(aturan, /opacity:\s*0/);
  assert.match(aturan, /visibility:\s*hidden/);
});

test("hasil tidak ada sebelum Cek kabar ditekan, dan mengetik tidak memprosesnya", () => {
  const { isi, kolom } = siapkan();
  kolom.value = "gunung semeru";
  assert.equal(isi.akar.cariKelas("kabar-hasil")[0].hidden, true);
  assert.equal(isi.akar.cariKelas("kabar-kartu").length, 0);
});

test("Cek kabar: judul hasil, catatan, kartu per gunung, fokus pindah ke judul hasil (tabindex -1)", () => {
  const { isi, kolom, cek } = siapkan();
  kolom.value = "apakh gununh rinyani akan erupsi sore ni??";
  cek.picu("click");
  const hasil = isi.akar.cariKelas("kabar-hasil")[0];
  assert.equal(hasil.hidden, false);
  const judul = hasil.cariKelas("kabar-hasil__judul")[0];
  assert.equal(judul.textContent, "Data resmi untuk kabar ini");
  assert.equal(judul.atribut.tabindex, "-1");
  assert.equal(ElemenPalsu.fokus, judul);
  assert.equal(hasil.atribut["aria-labelledby"], judul.atribut.id);
  const teks = hasil.cariTag("p").map((p) => p.textContent);
  assert.ok(teks.includes(Kabar.TEKS_KABAR.catatan));
  assert.ok(teks.includes(Kabar.TEKS_KABAR.prakiraan));
  assert.ok(teks.includes("Maksudmu Gunung Rinjani?"));
  const kartu = hasil.cariKelas("kabar-kartu");
  assert.equal(kartu.length, 1);
  assert.equal(kartu[0].cariTag("h4")[0].textContent, "Rinjani");
});

test("kartu: papan status persis MAGMA, waktu data, rekomendasi utuh dengan nomor dan tanggal, sumber, tombol", () => {
  const { isi, kolom, cek } = siapkan();
  kolom.value = "gunung semeru";
  cek.picu("click");
  const kartu = isi.akar.cariKelas("kabar-kartu")[0];
  const papan = kartu.cariKelas("papan-status")[0];
  assert.ok(papan, "komponen papan status yang sama dengan sheet gunung");
  assert.equal(papan.cariKelas("papan-status__level")[0].textContent, Gunung.labelLevel(DAFTAR[3].level));
  assert.equal(papan.cariKelas("papan-status__waktu")[0].textContent, "Data " + KONTEKS.waktuWib);
  const rekom = kartu.cariKelas("rekomendasi")[0];
  assert.equal(rekom.cariKelas("rekomendasi__teks")[0].textContent, REKOMENDASI, "rekomendasi utuh, tanpa diringkas");
  const nilai = rekom.cariKelas("baris-data__nilai").map((n) => n.textContent);
  assert.ok(nilai.includes("N-SM3"), "nomor laporan");
  assert.ok(nilai.includes("11 Desember 2026"), "tanggal laporan");
  assert.match(rekom.cariKelas("rekomendasi__sumber")[0].textContent, /MAGMA Indonesia, PVMBG.*Bukan kanal peringatan resmi PVMBG/);
  const tombol = kartu.cariKelas("kabar-kartu__peta")[0];
  assert.equal(tombol.textContent, "Lihat di peta");
  assert.match(tombol.className, /\btombol-tegas\b/, "tinggi 48 dari komponen tombol-tegas");
});

test("laporan belum dimuat: kartu tetap tampil dengan 'Rekomendasi belum tersedia.'", () => {
  const { isi, kolom, cek } = siapkan(DAFTAR, { waktuWib: null, pita: null, laporan: { daftar: null, waktuWib: null, kondisi: null } });
  kolom.value = "gunung semeru";
  cek.picu("click");
  const kartu = isi.akar.cariKelas("kabar-kartu")[0];
  assert.equal(kartu.cariKelas("rekomendasi__kosong")[0].textContent, "Rekomendasi belum tersedia.");
  assert.equal(kartu.cariKelas("papan-status__waktu")[0].textContent, "Waktu data tidak diketahui");
});

test("data lama atau offline: kalimat kondisi tampil di hasil, waktu data tetap di kartu", () => {
  const { isi, kolom, cek } = siapkan(DAFTAR, { ...KONTEKS, pita: "offline-lama" });
  kolom.value = "gunung semeru";
  cek.picu("click");
  const lama = isi.akar.cariKelas("kabar-pesan--lama")[0];
  assert.match(lama.textContent, /offline/i);
  assert.ok(lama.textContent.includes(KONTEKS.waktuWib));
});

test("Lihat di peta memanggil lihatDiPeta dengan gunung asli kartu itu", () => {
  const { isi, kolom, cek, catatan } = siapkan();
  kolom.value = "kabar lewotobi";
  cek.picu("click");
  const tombol = isi.akar.cariKelas("kabar-kartu").map((k) => k.cariKelas("kabar-kartu__peta")[0]);
  assert.equal(tombol.length, 2);
  tombol[1].picu("click");
  assert.equal(catatan.peta.length, 1);
  assert.ok(DAFTAR.includes(catatan.peta[0]));
  assert.match(tombol[0].atribut["aria-label"], /^Lihat di peta: Lewotobi/);
});

test("tanpa nama: bantuan tanpa kartu; kolom kosong dan data belum termuat memakai pesan sendiri", () => {
  const { isi, kolom, cek } = siapkan();
  kolom.value = "katanya ada kabar baru";
  cek.picu("click");
  assert.equal(isi.akar.cariKelas("kabar-kartu").length, 0);
  assert.ok(isi.akar.cariTag("p").some((p) => p.textContent === KataSiapa.TEKS.bantuan));
  kolom.value = "";
  cek.picu("click");
  assert.ok(isi.akar.cariTag("p").some((p) => p.textContent === KataSiapa.TEKS.kosong));
  const lain = siapkan([]);
  lain.kolom.value = "gunung semeru";
  lain.cek.picu("click");
  assert.ok(lain.isi.akar.cariTag("p").some((p) => p.textContent === KataSiapa.TEKS.belumMuat));
});

test("Hapus isi: kolom dan hasil dikosongkan, fokus ke kolom", () => {
  const { isi, kolom, cek, hapus } = siapkan();
  kolom.value = "gunung semeru";
  cek.picu("click");
  hapus.picu("click");
  assert.equal(kolom.value, "");
  assert.equal(isi.akar.cariKelas("kabar-hasil")[0].hidden, true);
  assert.equal(isi.akar.cariKelas("kabar-kartu").length, 0);
  assert.equal(ElemenPalsu.fokus, kolom);
});

test("segarkan: kartu memakai data dan waktu terbaru tanpa membaca kolom, fokus tidak hilang", () => {
  const konteks = { ...KONTEKS };
  let daftar = DAFTAR;
  const dokumen = buatDokumenPalsu();
  const isi = KataSiapa.buatIsi(dokumen, { tutup() {}, ambilDaftar: () => daftar, ambilKonteks: () => konteks, lihatDiPeta() {} });
  const kolom = isi.akar.cariTag("textarea")[0];
  kolom.value = "gunung semeru";
  isi.akar.cariKelas("tombol-tegas")[0].picu("click");
  assert.equal(isi.akar.cariKelas("papan-status__waktu")[0].textContent, "Data " + KONTEKS.waktuWib);
  kolom.value = "teks yang tidak boleh dibaca ulang";
  konteks.waktuWib = "11 Des 2026, 11.05 WIB";
  daftar = DAFTAR.map((g) => (g.nama === "Semeru" ? { ...g, level: 1 } : g));
  ElemenPalsu.fokus = isi.akar.cariKelas("kabar-kartu__peta")[0]; // fokus di tombol kartu yang akan dibangun ulang
  isi.segarkan();
  const papan = isi.akar.cariKelas("papan-status")[0];
  assert.equal(papan.cariKelas("papan-status__waktu")[0].textContent, "Data 11 Des 2026, 11.05 WIB");
  assert.equal(papan.cariKelas("papan-status__level")[0].textContent, Gunung.labelLevel(1));
  assert.equal(isi.akar.cariKelas("kabar-kartu").length, 1);
  assert.equal(ElemenPalsu.fokus, isi.akar.cariKelas("kabar-hasil__judul")[0]);
});

// ---- Lipatan rekomendasi resmi ----

test("rekomendasi: default tertutup, teks utuh sama persis saat dibuka, aria-expanded berganti", () => {
  const { isi, kolom, cek } = siapkan();
  kolom.value = "kabar lewotobi";
  cek.picu("click");
  const [a, b] = isi.akar.cariKelas("kabar-kartu");
  const teks = a.cariKelas("rekomendasi__teks")[0];
  const tombol = a.cariKelas("kabar-rekomendasi__tombol")[0];
  assert.equal(teks.hidden, true);
  assert.equal(tombol.textContent, "Lihat rekomendasi resmi");
  assert.equal(tombol.atribut["aria-expanded"], "false");
  assert.equal(tombol.atribut["aria-controls"], teks.atribut.id);
  assert.notEqual(teks.atribut.id, b.cariKelas("rekomendasi__teks")[0].atribut.id, "id unik per kartu");
  assert.equal(tombol.tag, "button", "tombol asli: bisa dengan Enter dan Spasi");
  assert.equal(tombol.atribut.type, "button");
  assert.match(tombol.className, /\btombol-sekunder\b/);
  // Yang lain selalu terlihat.
  for (const k of ["papan-status", "baris-data", "rekomendasi__sumber"]) assert.ok(!a.cariKelas(k)[0].hidden, k);

  tombol.picu("click");
  assert.equal(teks.hidden, false);
  assert.equal(teks.textContent, REKOMENDASI, "tidak diringkas, dipotong, atau diubah");
  assert.equal(tombol.textContent, "Tutup rekomendasi");
  assert.equal(tombol.atribut["aria-expanded"], "true");
  assert.match(tombol.atribut["aria-label"], /^Tutup rekomendasi: Lewotobi/);
  assert.equal(b.cariKelas("rekomendasi__teks")[0].hidden, true, "kartu lain tidak ikut terbuka");
  for (const e of a.semua()) assert.doesNotMatch(e._teks || "", TERLARANG, e._teks);

  tombol.picu("click");
  assert.equal(teks.hidden, true);
  assert.equal(tombol.atribut["aria-expanded"], "false");
});

test("rekomendasi: tanpa laporan tidak ada tombol; CSS tombol minimal 48", () => {
  const { isi, kolom, cek } = siapkan(DAFTAR, { waktuWib: null, pita: null, laporan: { daftar: null, waktuWib: null, kondisi: null } });
  kolom.value = "gunung semeru";
  cek.picu("click");
  assert.equal(isi.akar.cariKelas("kabar-rekomendasi__tombol").length, 0);
  assert.match(blok(".tombol-sekunder"), /min-height:\s*var\(--jarak-48\)/);
  assert.match(blok(".kabar-rekomendasi__tombol"), /height:\s*auto/);
  assert.doesNotMatch(blok(".kabar-rekomendasi__tombol"), /min-height/);
});

// ---- Teks: tanpa kata terlarang dan tanpa em-dash ----

test("teks Kata Siapa dan Kabar tidak memuat kata terlarang atau em-dash", () => {
  for (const t of [...Object.values(KataSiapa.TEKS), ...Object.values(Kabar.TEKS_KABAR)]) assert.doesNotMatch(t, TERLARANG, t);
  const { isi, kolom, cek } = siapkan();
  for (const teks of ["gunung semeru", "apakh gununh rinyani akan erupsi sore ni??", "kabar lewotobi", "tidak ada nama", "gunung zzzqwx", ""]) {
    kolom.value = teks;
    cek.picu("click");
    for (const e of isi.akar.semua()) assert.doesNotMatch(e._teks || "", TERLARANG, e._teks);
  }
  // Tanpa radius, zona, atau jawaban dalam atau luar.
  for (const e of isi.akar.semua()) assert.doesNotMatch(e._teks || "", /radius|zona|di dalam|di luar|\d+\s*km/i, e._teks);
});

// ---- Struktur: kode, HTML, CSS, shell ----

test("kata-siapa.js: tanpa innerHTML, tanpa fetch, tanpa penyimpanan, tanpa log, tanpa teks pengguna ke luar", () => {
  const kode = tanpaKomentar(baca("kata-siapa.js"));
  assert.doesNotMatch(kode, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(/);
  assert.doesNotMatch(kode, /\bfetch\b|XMLHttpRequest|sendBeacon|WebSocket/);
  assert.doesNotMatch(kode, /localStorage|sessionStorage|document\.cookie|indexedDB|\bcaches\b|history\.|location\./);
  assert.doesNotMatch(kode, /console\./);
  // Teks pengguna hanya dibaca lewat .value di penangan klik tombol, tidak per ketukan huruf.
  assert.equal((kode.match(/kolom\.value/g) || []).length, 3, "satu baca saat kirim, isi dari saran, pengosongan di Hapus isi");
  assert.doesNotMatch(kode, /addEventListener\("(input|keyup|change)"/);
  assert.equal((kode.match(/addEventListener\("keydown"/g) || []).length, 1, "hanya Enter untuk mengirim");
});

test("kabar.js hanya dipanggil lewat modul tampilan: app.js tidak menyentuh Kabar", () => {
  const app = tanpaKomentar(baca("app.js"));
  assert.doesNotMatch(app, /\bKabar\b/);
  assert.match(app, /window\.KataSiapa\.buatIsi\(/);
  for (const nama of fs.readdirSync(PUBLIC).filter((n) => n.endsWith(".js") && !["kabar.js", "kata-siapa.js", "perintah.js"].includes(n))) {
    assert.doesNotMatch(tanpaKomentar(baca(nama)), /\bKabar\b|require\("\.\/kabar"\)/, nama);
  }
});

test("index.html: skrip kata-siapa.js setelah kabar, sheet, menu dan sebelum app; wadah dialog ada; segmen aktif bukan Segera", () => {
  const html = baca("index.html");
  const skrip = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
  const i = skrip.indexOf("/kata-siapa.js");
  assert.ok(i > skrip.indexOf("/kabar.js") && i > skrip.indexOf("/sheet.js") && i > skrip.indexOf("/menu.js") && i > skrip.indexOf("/panel.js") && i < skrip.indexOf("/app.js"));
  assert.match(html, /<div id="sheet-kata-siapa" class="sheet-kabar" role="region" aria-labelledby="kata-siapa-judul" hidden><\/div>/);
  const segmen = html.match(/<button[^>]*data-fitur="kata-siapa"[^>]*>[\s\S]*?<\/button>/)[0];
  assert.doesNotMatch(segmen, /--segera|aria-describedby|Segera/);
  const pijak = html.match(/<button[^>]*data-fitur="pijak"[^>]*>[\s\S]*?<\/button>/)[0];
  assert.match(pijak, /--segera/);
});

test("sw.js: versi 50 dan kata-siapa.js masuk ASET_SHELL", () => {
  assert.equal(SW.VERSI, "51");
  assert.ok(SW.ASET_SHELL.includes("/kata-siapa.js"));
  assert.ok(SW.ASET_SHELL.includes("/perintah.js"));
  for (const a of SW.ASET_SHELL.filter((x) => x.endsWith(".js") && !x.startsWith("/vendor"))) assert.ok(fs.existsSync(path.join(PUBLIC, a)), a);
});

function blok(selektor) {
  const hasil = [];
  const re = new RegExp("(^|\\n)\\s*" + selektor.replace(/[.*+?^${}()|[\]\\:]/g, "\\$&") + "\\s*\\{([^}]*)\\}", "g");
  let m;
  while ((m = re.exec(css))) hasil.push(m[2]);
  return hasil.join("\n");
}

test("CSS Kata Siapa: radius bersarang 40/32/24, kolom 64 bergaris zaitun-300, tanpa line-height dan warna baru", () => {
  assert.match(blok(".kabar-bar"), /border-radius:\s*calc\(var\(--radius-32\) \+ var\(--jarak-8\)\)/);
  assert.match(blok(".kabar-bar"), /padding:\s*var\(--jarak-8\)/);
  assert.match(blok(".kabar-aksi"), /border-radius:\s*var\(--radius-32\)/);
  assert.match(blok(".kabar-aksi"), /min-height:\s*var\(--jarak-64\)/);
  assert.match(blok(".kabar-kolom"), /border-radius:\s*var\(--radius-24\)/);
  assert.match(blok(".kabar-kolom"), /height:\s*var\(--jarak-48\)/);
  assert.match(blok(".kabar-kolom"), /border:\s*0/);
  assert.match(blok(".kabar-aksi"), /box-shadow:\s*inset 0 0 0 1px var\(--warna-garis-kuat\)/);
  assert.match(css, /\.kabar-aksi:has\(\.kabar-kolom:focus-visible\) \{\s*outline:\s*2px solid var\(--warna-fokus-cincin-terbalik\)/);
  assert.match(blok(".kabar-hasil__judul:focus-visible"), /outline:\s*2px solid/);
  const blokKabar = css.slice(css.indexOf(".sheet-kabar"));
  assert.doesNotMatch(blokKabar, /line-height/);
  assert.doesNotMatch(blokKabar, /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/, "warna hanya dari token");
});

// ---- menu.js: bar fitur, fokus, Esc ----

function siapkanMenu(daftar = DAFTAR) {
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
  const catatan = { tutupSegera: 0, peta: [] };
  ElemenPalsu.fokus = null;
  const kendali = Menu.pasang({
    dokumen, tombol, menu, scrimMenu, sheet, scrimSheet, sheetSegera, sheetKataSiapa, segmenFitur: segmen,
    buatIsiKataSiapa: (tutup) => KataSiapa.buatIsi(dokumen, { tutup, ambilDaftar: () => daftar, ambilKonteks: () => KONTEKS, lihatDiPeta: (g) => catatan.peta.push(g) }),
    saatTutupSegera: () => catatan.tutupSegera++,
  });
  return { dokumen, segmen, sheetSegera, sheetKataSiapa, scrimSheet, kendali, catatan };
}

test("bar: Kata Siapa aktif membuka sheetnya sendiri, bukan sheet Segera; Pijak tetap sheet Segera", () => {
  assert.equal(Menu.DAFTAR_FITUR.find((f) => f.id === "kata-siapa").aktif, true);
  const { segmen, sheetSegera, sheetKataSiapa, scrimSheet } = siapkanMenu();
  segmen[1].picu("click");
  assert.equal(sheetKataSiapa.hidden, false);
  assert.equal(sheetSegera.hidden, true);
  assert.equal(scrimSheet.hidden, true);
  assert.equal(sheetKataSiapa.atribut["aria-labelledby"], "kata-siapa-judul");
  assert.equal(ElemenPalsu.fokus, sheetKataSiapa.cariTag("textarea")[0], "fokus langsung ke kolom saat dibuka");
  segmen[2].picu("click");
  assert.equal(sheetKataSiapa.hidden, true, "satu sheet saja");
  assert.equal(sheetSegera.hidden, false);
  assert.equal(sheetSegera.cariTag("h2")[0].textContent, "LOKA: Pijak");
});

test("Esc dan tombol MDPL menutup Kata Siapa, fokus kembali ke segmen fitur, sorotan MDPL dikabari", () => {
  const { dokumen, segmen, sheetKataSiapa, catatan } = siapkanMenu();
  const cara = {
    esc: () => dokumen.picu("keydown", { key: "Escape" }),
    mdpl: () => sheetKataSiapa.cariKelas("kabar-pil--mdpl")[0].picu("click"),
  };
  let n = 0;
  for (const [nama, tutup] of Object.entries(cara)) {
    segmen[1].picu("click");
    ElemenPalsu.fokus = sheetKataSiapa.cariTag("textarea")[0];
    tutup();
    n++;
    assert.equal(sheetKataSiapa.hidden, true, nama);
    assert.equal(sheetKataSiapa.children.length, 0, "isi dikosongkan, teks pengguna tidak tertinggal");
    assert.equal(ElemenPalsu.fokus, segmen[1], nama + ": fokus ke segmen Kata Siapa");
    assert.equal(catatan.tutupSegera, n);
  }
});

test("Lihat di peta dari sheet: callback dipanggil dengan gunung asli", () => {
  const { segmen, sheetKataSiapa, catatan } = siapkanMenu();
  segmen[1].picu("click");
  sheetKataSiapa.cariTag("textarea")[0].value = "gunung kerinci";
  sheetKataSiapa.cariTag("button").find((b) => b.atribut["aria-label"] === "Kirim").picu("click");
  sheetKataSiapa.cariKelas("kabar-kartu__peta")[0].picu("click");
  assert.equal(catatan.peta.length, 1);
  assert.equal(catatan.peta[0].nama, "Kerinci");
});

test("segarkanKataSiapa: hanya bekerja saat sheet terbuka, tidak error saat tertutup", () => {
  const { segmen, kendali, sheetKataSiapa } = siapkanMenu();
  kendali.segarkanKataSiapa();
  segmen[1].picu("click");
  sheetKataSiapa.cariTag("textarea")[0].value = "gunung semeru";
  sheetKataSiapa.cariTag("button").find((b) => b.atribut["aria-label"] === "Kirim").picu("click");
  kendali.segarkanKataSiapa();
  assert.equal(sheetKataSiapa.cariKelas("kabar-kartu").length, 1);
});

test("app.js: rute dan segmen memakai bukaFitur; Lihat di peta menutup lalu memilih lewat pilihDariDaftar; data baru menyegarkan", () => {
  const app = tanpaKomentar(baca("app.js"));
  assert.match(app, /kendaliMenu\.bukaFitur\(id, segmen\)/);
  assert.match(app, /sheetKataSiapa:\s*document\.getElementById\("sheet-kata-siapa"\)/);
  assert.match(app, /kendaliMenu\.tutupSheet\(false\);\s*pilihDariDaftar\(g\);/);
  assert.equal((app.match(/kendaliMenu\.segarkanKataSiapa\(\)/g) || []).length, 2);
  assert.match(baca("menu.js"), /if \(id === "kata-siapa" && sheetKataSiapa\) return bukaKataSiapa\(asal, halus\)/);
});

test("R8 A1: membuka Kata Siapa mengabari pemanggil lebih dulu, supaya lapisan lain ditutup", () => {
  const catatan = [];
  const dokumen = buatDokumenPalsu();
  const el = (tag) => Object.assign(new ElemenPalsu(tag), { hidden: true });
  const [menu, scrimMenu, sheet, scrimSheet, sheetSegera, sheetKataSiapa] = ["nav", "button", "div", "button", "div", "div"].map(el);
  const segmen = new ElemenPalsu("button");
  segmen.setAttribute("data-fitur", "kata-siapa");
  Menu.pasang({
    dokumen, tombol: new ElemenPalsu("button"), menu, scrimMenu, sheet, scrimSheet, sheetSegera, sheetKataSiapa, segmenFitur: [segmen],
    buatIsiKataSiapa: (tutup) => KataSiapa.buatIsi(dokumen, { tutup, ambilDaftar: () => DAFTAR, ambilKonteks: () => KONTEKS, lihatDiPeta: () => {} }),
    saatBukaKataSiapa: () => catatan.push(sheetKataSiapa.hidden),
  });
  segmen.picu("click");
  assert.deepEqual(catatan, [true], "dikabari sekali, sebelum wadah tampil");
  assert.equal(sheetKataSiapa.hidden, false);
});

test("R8 A1: app.js menutup detail panel, legenda, layar cari, dan mode pilih; CSS menyembunyikan seluruh isi kartu panel", () => {
  const app = fs.readFileSync(path.join(__dirname, "..", "public", "app.js"), "utf8");
  const blok = app.slice(app.indexOf("saatBukaKataSiapa:"), app.indexOf("// \"Hapus data saya\""));
  for (const t of ["modePilih.batal(false)", "legenda.tutup(false)", "cariHp.tutup(false)", "panel.kembali({ fokus: false })"]) assert.ok(blok.includes(t), t);
  const css = fs.readFileSync(path.join(__dirname, "..", "public", "style.css"), "utf8");
  assert.match(css, /:has\(\.sheet-kabar:not\(\[hidden\]\) \.kabar-isi:not\(\[data-morph="tutup"\]\)\) \.panel-gunung \*\s*\{\s*visibility: hidden;/);
});

test("R8 A2: jawaban gunung menggantikan jawaban terdekat, garisnya dibuang dan tidak ada garis baru", () => {
  const PetaKabar = require("../public/peta-kabar");
  const gambar = [];
  let bersih = 0;
  const p = PetaKabar.buatPengatur({ gambar: (r) => gambar.push(r), bersihkan: () => bersih++, jadwal: (f) => f(), batal: () => {} });
  const g = { nama: "Iya", lat: -8.9, lon: 121.6 };
  p.atur({ jenis: "terdekat", posisi: { lat: -7.5, lon: 110.4 }, gunung: [g] });
  p.atur({ jenis: "gunung", posisi: null, gunung: [g] });
  assert.equal(bersih, 1, "lapisan lama dibersihkan sebelum jawaban baru");
  assert.equal(gambar.at(-1).ruas.length, 0);
});

test("R8 B: elevasi, provinsi, dan ringkasan tampil dengan data apa adanya", () => {
  const daftar = Array.from({ length: 9 }, (_, i) => Object.assign({}, DAFTAR[0], { kode: "J" + i, nama: "Contoh " + i, provinsi: "Jawa Timur", elevasi: 1000 + i, level: (i % 3) + 1 }));
  const { isi, kolom, cek } = siapkan(daftar);
  const jalankan = (t) => { kolom.value = t; cek.picu("click"); };
  const judul = () => isi.akar.cariKelas("kabar-hasil__judul")[0].textContent;
  jalankan("gunung api tertinggi");
  assert.equal(judul(), "Gunung api dengan elevasi tertinggi (mdpl)");
  assert.deepEqual(isi.akar.cariKelas("kabar-kartu__elevasi").map((p) => p.textContent), ["Elevasi 1.008 mdpl", "Elevasi 1.007 mdpl", "Elevasi 1.006 mdpl"]);
  jalankan("gunung di jawa timur");
  assert.equal(judul(), "Gunung di Jawa Timur");
  assert.equal(isi.akar.cariKelas("kabar-kartu").length, 6);
  assert.ok(isi.akar.cariTag("p").some((p) => p.textContent === "dan 3 gunung lainnya, ketik nama gunungnya"));
  jalankan("ringkasan level");
  assert.equal(judul(), "Jumlah gunung per level");
  assert.deepEqual(isi.akar.cariTag("dd").map((e) => e.textContent), ["0 gunung", "3 gunung", "3 gunung", "3 gunung"]);
});

// Morph R8 di DOM palsu: bar fitur dan elemen.animate tiruan dengan ukuran karangan.
function siapkanMorph({ kurang = false } = {}) {
  const dokumen = buatDokumenPalsu();
  const anim = [];
  dokumen.defaultView = {
    innerHeight: 800, addEventListener() {}, removeEventListener() {},
    matchMedia: () => ({ matches: kurang }),
    getComputedStyle: () => ({ getPropertyValue: () => "240ms", borderTopLeftRadius: "32px" }),
  };
  const buat = (tag) => Object.assign(new ElemenPalsu(tag), { hidden: true });
  const [menu, scrimMenu, sheet, scrimSheet, sheetSegera, wadah] = ["nav", "button", "div", "button", "div", "div"].map(buat);
  const rect = (left, top, width, height) => () => ({ left, top, width, height, right: left + width, bottom: top + height });
  const pasangPalsu = (e) => {
    e.ownerDocument = dokumen;
    e.getBoundingClientRect = rect(0, 700, 400, 80);
    e.animate = (bingkai, opsi) => {
      const a = { bingkai, opsi, batal: false, balik: false, cancel() { this.batal = true; }, reverse() { this.balik = true; } };
      anim.push(a);
      return a;
    };
    for (const c of e.children || []) pasangPalsu(c);
  };
  const bar = { style: {}, offsetWidth: 0, getBoundingClientRect: rect(8, 716, 384, 64), querySelector: () => ({ getBoundingClientRect: rect(16, 724, 120, 48) }) };
  wadah.parentElement = { clientHeight: 0, querySelector: () => bar };
  const segmen = new ElemenPalsu("button");
  segmen.setAttribute("data-fitur", "kata-siapa");
  Menu.pasang({
    dokumen, tombol: new ElemenPalsu("button"), menu, scrimMenu, sheet, scrimSheet, sheetSegera, sheetKataSiapa: wadah, segmenFitur: [segmen],
    buatIsiKataSiapa: (tutup) => {
      const isi = KataSiapa.buatIsi(dokumen, { tutup, ambilDaftar: () => DAFTAR, ambilKonteks: () => KONTEKS, lihatDiPeta: () => {} });
      pasangPalsu(isi.akar);
      isi.akar.parentElement = wadah;
      return isi;
    },
  });
  return { dokumen, segmen, wadah, anim };
}

test("R8 C: morph hanya transform, opacity, clip-path, total 480 ms, dan 15 kali buka tutup tanpa sisa", () => {
  const { dokumen, segmen, wadah, anim } = siapkanMorph();
  for (let i = 0; i < 15; i++) {
    anim.length = 0;
    segmen.picu("click");
    assert.ok(anim.length >= 7, "buka dianimasikan");
    for (const a of anim) {
      assert.equal(a.opsi.delay + a.opsi.duration + a.opsi.endDelay, 480);
      // R11: hanya tab (bingkainya punya width) yang boleh mengubah ukuran dan huruf aslinya.
      const boleh = ["transform", "opacity", "clipPath"];
      if (a.bingkai[0].width) boleh.push("width", "height", "marginTop", "paddingLeft", "paddingRight", "borderRadius", "fontSize", "fontWeight", "letterSpacing");
      for (const f of a.bingkai) for (const k of Object.keys(f)) assert.ok(boleh.includes(k), k);
      assert.ok(!a.bingkai.some((f) => /scale/.test(f.transform || "")), "tanpa scale");
    }
    const buka = anim.slice();
    buka[0].onfinish();
    assert.ok(buka.every((a) => a.batal), "selesai: tidak ada efek tertinggal");
    anim.length = 0;
    dokumen.picu("keydown", { key: "Escape" });
    assert.equal(wadah.hidden, false, "wadah bertahan selama animasi tutup");
    assert.ok(anim.every((a) => a.balik && a.currentTime === 480));
    anim[0].onfinish();
    assert.equal(wadah.hidden, true);
    assert.equal(wadah.children.length, 0);
    assert.ok(anim.every((a) => a.batal));
  }
});

test("R11 A: tab judul berangkat dari kotak segmen Kata Siapa, tanpa clip-path, seiring kapsul", () => {
  const { segmen, anim } = siapkanMorph();
  segmen.picu("click");
  const tab = anim.filter((a) => a.bingkai[0].width);
  assert.equal(tab.length, 1);
  const [dari, ke] = tab[0].bingkai;
  // Segmen tiruan 120x48 di (16, 724), tab tiruan 400x80 di (0, 700).
  assert.equal(dari.width, "120px");
  assert.equal(dari.height, "48px");
  assert.equal(dari.transform, "translate(16px, -8px)");
  assert.equal(ke.transform, "translate(0px, 0px)");
  assert.ok(!("clipPath" in dari));
  assert.deepEqual([tab[0].opsi.delay, tab[0].opsi.duration, tab[0].opsi.easing], [0, 360, anim[0].opsi.easing]);
});

test("R8 C: reduced motion tanpa animasi; dibuka dari alamat juga tanpa animasi", () => {
  const { dokumen, segmen, wadah, anim } = siapkanMorph({ kurang: true });
  segmen.picu("click");
  dokumen.picu("keydown", { key: "Escape" });
  assert.equal(anim.length, 0);
  assert.equal(wadah.hidden, true);
  const app = fs.readFileSync(path.join(__dirname, "..", "public", "app.js"), "utf8");
  assert.match(app, /kendaliMenu\.bukaFitur\(id, segmen\);/, "rute memanggil tanpa penanda halus");
});

test("R9: membuka menu tidak menutup Kata Siapa, Esc menutup menu lebih dulu", () => {
  const sumber = baca("menu.js");
  assert.match(sumber, /if \(!\(sheetTerbuka\(\) && sheetAktif\.bebas && sheetAktif\.wadah === sheetKataSiapa\)\) tutupSheet\(false\);/);
  assert.match(sumber, /if \(menuTerbuka\(\) && \(!sheetTerbuka\(\) \|\| sheetAktif\.bebas\)\) tutupMenu\(true\);/);
});

test("R9: ketuk Pijak saat Kata Siapa terbuka: morph balik dipercepat dulu, baru sheet Segera", () => {
  assert.match(baca("menu.js"), /if \(saya\.isi\.morph\(false, lanjut, LAJU_KE_SEGERA\)\) return;/);
  assert.match(baca("menu.js"), /const LAJU_KE_SEGERA = 1\.5;/);
  assert.match(baca("kata-siapa.js"), /a\.playbackRate = -laju;/);
});

test("R9: saran masuk dengan pudar dan geser mendatar, selesai tepat di 480 ms", () => {
  const { segmen, anim } = siapkanMorph();
  segmen.picu("click");
  const saran = anim.filter((a) => /translate\(-?32px, 0px\)/.test(a.bingkai[0].transform || ""));
  assert.equal(saran.length, 6);
  for (const a of saran) assert.equal(a.opsi.delay + a.opsi.duration, 480);
  assert.match(baca("kata-siapa.js"), /ke % 2 === 0 \? -GESER_SARAN : GESER_SARAN/);
  assert.match(baca("kata-siapa.js"), /const JEDA_LAPIS = 40;/);
});
