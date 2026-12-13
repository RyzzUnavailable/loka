// Tes sheet gunung terpilih (public/sheet.js, DESIGN v1.1 8.8, 8.11, 8.12, 8.14, 8.15, 11)
// dengan DOM palsu. DOM palsu melempar error kalau innerHTML disentuh.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Sheet = require("../public/sheet");
const Gunung = require("../public/gunung");
const Menu = require("../public/menu");
const Kontrol = require("../public/kontrol");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");
// Sheet Segera tetap ada untuk fitur yang belum ada; di sini Pijak ditiru "belum ada" (tes pijak.test.js menguji yang asli).
Menu.DAFTAR_FITUR.find((x) => x.id === "pijak").aktif = false;

const WAKTU = "11 Des 2026, 10.05 WIB";

function gunungUji(ubah = {}) {
  return {
    kode: "UJ1",
    nama: "Gunung Uji (sample)",
    kabupaten: "Kabupaten Uji (sample)",
    provinsi: "Provinsi Uji (sample)",
    elevasi: 2968,
    lat: -7.5,
    lon: 110.4,
    level: 3,
    ...ubah,
  };
}

const aksiKosong = { tutup() {}, detail() {}, ciutkan() {}, bagikan() {} };
const kelas = (e) => e.className.split(" ");
const punyaKelas = (e, k) => kelas(e).includes(k);
const tombolAksi = (akar, nama) => akar.semua().find((e) => e.getAttribute("data-aksi") === nama);

// ---- Pembangun ----

test("ringkas: judul, wilayah dan ketinggian, papan status, langkah, Lihat detail, Bagikan (urutan 8.8)", () => {
  const dokumen = buatDokumenPalsu();
  const { akar, judul } = Sheet.buatIsiRingkas(dokumen, gunungUji(), { waktuWib: WAKTU }, aksiKosong);
  // Bagian atas dibungkus .sheet-gunung__atas (digulir di layar pendek, 20.2 L5); aksi tetap di luar.
  const [atas, aksi] = akar.children;
  assert.ok(punyaKelas(atas, "sheet-gunung__atas"));
  const [kepala, papan, langkah] = atas.children;

  assert.equal(judul.tag, "h2");
  assert.equal(judul.textContent, "Gunung Uji (sample)");
  assert.equal(judul.getAttribute("id"), "sheet-judul", "aria-labelledby dialog menunjuk ke judul");
  assert.equal(judul.getAttribute("tabindex"), "-1", "fokus lewat kode, tidak masuk urutan Tab");
  assert.ok(punyaKelas(judul, "t-judul"), "24/32");
  assert.equal(akar.cariKelas("sheet-gunung__wilayah")[0].textContent, "Kabupaten Uji (sample), Provinsi Uji (sample) · 2.968 mdpl");
  assert.ok(punyaKelas(akar.cariKelas("sheet-gunung__wilayah")[0], "t-catatan"));
  assert.equal(akar.cariKelas("sheet-gunung__ketinggian")[0].textContent, " · 2.968 mdpl", "ketinggian tidak terpecah (nowrap)");

  assert.ok(punyaKelas(kepala, "sheet-gunung__kepala"));
  assert.ok(punyaKelas(papan, "papan-status"));
  assert.equal(langkah.textContent, "Cek lagi sebelum berangkat.");
  assert.ok(punyaKelas(langkah, "t-kecil"));
  assert.ok(punyaKelas(aksi, "sheet-gunung__aksi"));

  // Tombol: Tegas "Lihat detail" lalu ikon garis "Bagikan". Tanpa tombol Utama oranye (8.11).
  const [detail, bagikan] = aksi.children;
  assert.equal(detail.textContent, "Lihat detail");
  assert.ok(punyaKelas(detail, "tombol-tegas"));
  assert.equal(detail.getAttribute("type"), "button");
  assert.equal(bagikan.getAttribute("aria-label"), "Bagikan status Gunung Uji (sample)");
  assert.ok(punyaKelas(bagikan, "sheet-gunung__ikon--garis"));
  const tutup = tombolAksi(akar, "tutup");
  assert.equal(tutup.getAttribute("aria-label"), "Tutup detail Gunung Uji (sample)");
  assert.ok(punyaKelas(tutup, "sheet-gunung__ikon"), "target 48 (CSS)");
  assert.doesNotMatch(akar.semua().map((e) => e.className).join(" "), /tombol-utama|aksen/);
  for (const svg of akar.cariTag("svg")) assert.equal(svg.atribut["aria-hidden"], "true");
});

test("papan status: tile romawi + label persis MAGMA + waktu data, tanpa tafsiran di semua level", () => {
  const dokumen = buatDokumenPalsu();
  const romawi = { 1: "I", 2: "II", 3: "III", 4: "IV" };
  for (const level of [1, 2, 3, 4]) {
    const papan = Sheet.buatPapanStatus(dokumen, gunungUji({ level }), WAKTU);
    const tile = papan.cariKelas("papan-status__tile")[0];
    assert.equal(tile.textContent, romawi[level]);
    assert.ok(punyaKelas(tile, "papan-status__tile--" + level));
    assert.ok(punyaKelas(tile, "t-angka-besar"));
    assert.equal(tile.atribut["aria-hidden"], "true", "label level sudah tertulis di sebelahnya");
    assert.equal(papan.cariKelas("papan-status__level")[0].textContent, Gunung.labelLevel(level));
    assert.ok(punyaKelas(papan.cariKelas("papan-status__level")[0], "t-subjudul"));
    assert.equal(papan.cariKelas("papan-status__waktu")[0].textContent, "Data " + WAKTU);
    // Hanya tile, label level, dan waktu. Tidak ada ikon peringatan atau kalimat tambahan.
    assert.equal(papan.cariTag("svg").length, 0);
    assert.equal(papan.textContent, romawi[level] + Gunung.labelLevel(level) + "Data " + WAKTU);
  }
});

test("tanpa tafsiran: tidak ada kata aman, bahaya, dibuka, ditutup, atau ajakan di sheet ringkas dan penuh", () => {
  const dokumen = buatDokumenPalsu();
  const terlarang = /\baman\b|bahaya|dibuka|ditutup|waspadai|hindari|jangan|segera|!/i;
  for (const level of [1, 2, 3, 4]) {
    for (const buat of [Sheet.buatIsiRingkas, Sheet.buatIsiPenuh]) {
      const { akar } = buat(dokumen, gunungUji({ level }), { waktuWib: WAKTU }, aksiKosong);
      const label = akar.semua().map((e) => e.getAttribute("aria-label") || "").join(" ");
      assert.doesNotMatch(akar.textContent + " " + label, terlarang);
    }
  }
});

test("penuh: judul 32/40, papan status, DATA dalam <dl> 5 baris, Bagikan sekunder, tanpa bagian karangan", () => {
  const dokumen = buatDokumenPalsu();
  const { akar, judul } = Sheet.buatIsiPenuh(dokumen, gunungUji({ level: 2 }), { waktuWib: WAKTU }, aksiKosong);

  assert.ok(punyaKelas(judul, "t-halaman"));
  assert.equal(judul.getAttribute("id"), "sheet-judul");
  assert.equal(judul.getAttribute("tabindex"), "-1");
  assert.equal(tombolAksi(akar, "ciutkan").getAttribute("aria-label"), "Ciutkan detail");
  assert.equal(tombolAksi(akar, "tutup").getAttribute("aria-label"), "Tutup detail Gunung Uji (sample)");
  assert.equal(akar.cariKelas("papan-status").length, 1);

  const gulir = akar.cariKelas("sheet-gunung__gulir")[0];
  assert.equal(gulir.getAttribute("tabindex"), "0", "bisa digulir dengan papan ketik");
  assert.equal(gulir.cariKelas("sheet-gunung__kelompok")[0].textContent, "Data");
  const dl = gulir.cariTag("dl")[0];
  assert.ok(dl, "baris data memakai <dl>");
  const label = dl.cariTag("dt").map((e) => e.textContent);
  const nilai = dl.cariTag("dd").map((e) => e.textContent);
  assert.deepEqual(label, ["Ketinggian", "Wilayah", "Status", "Waktu data", "Sumber"]);
  assert.deepEqual(nilai, ["2.968 mdpl", "Kabupaten Uji (sample), Provinsi Uji (sample)", "Level II (Waspada)", WAKTU, "MAGMA Indonesia, PVMBG"]);

  const bagikan = tombolAksi(akar, "bagikan");
  assert.ok(punyaKelas(bagikan, "tombol-sekunder"));
  assert.equal(bagikan.getAttribute("aria-label"), "Bagikan status Gunung Uji (sample)");
  assert.match(bagikan.textContent, /Bagikan/);
  // Data /api/gunung tidak memuat keterangan resmi atau alamat publik per gunung: tidak dikarang.
  assert.doesNotMatch(akar.textContent, /Keterangan|Sumber di MAGMA/i);
  assert.equal(akar.cariTag("a").length, 0);
});

test("data tidak lengkap: ketinggian dan wilayah tidak ditebak, waktu tidak ada tetap diberi keterangan", () => {
  const dokumen = buatDokumenPalsu();
  const g = gunungUji({ elevasi: null, kabupaten: Gunung.TIDAK_TERSEDIA });
  const ringkas = Sheet.buatIsiRingkas(dokumen, g, { waktuWib: null }, aksiKosong).akar;
  assert.equal(ringkas.cariKelas("sheet-gunung__wilayah")[0].textContent, "Provinsi Uji (sample)");
  assert.equal(ringkas.cariKelas("papan-status__waktu")[0].textContent, "Waktu data tidak diketahui");
  const penuh = Sheet.buatIsiPenuh(dokumen, g, { waktuWib: null }, aksiKosong).akar;
  const nilai = penuh.cariTag("dd").map((e) => e.textContent);
  assert.equal(nilai[0], "Tidak tersedia");
  assert.equal(nilai[3], "Tidak diketahui");
  const kosong = gunungUji({ kabupaten: Gunung.TIDAK_TERSEDIA, provinsi: Gunung.TIDAK_TERSEDIA, elevasi: null });
  assert.equal(Sheet.teksSubjudul(kosong), "Wilayah tidak tersedia");
});

test("data berisi HTML ditulis sebagai teks biasa di sheet, tidak jadi elemen", () => {
  const dokumen = buatDokumenPalsu();
  const jahat = '<img src=x onerror=alert(1)> <script>alert(2)</script> "kutip" & <b>tebal</b>';
  for (const buat of [Sheet.buatIsiRingkas, Sheet.buatIsiPenuh]) {
    const { akar, judul } = buat(dokumen, gunungUji({ nama: jahat, kabupaten: jahat, provinsi: "<svg onload=alert(3)>" }), { waktuWib: WAKTU }, aksiKosong);
    assert.equal(judul.textContent, jahat);
    assert.ok(akar.textContent.includes("<svg onload=alert(3)>"));
    for (const e of akar.semua()) {
      assert.ok(!["img", "script", "iframe", "b", "a", "style"].includes(e.tag), `tidak boleh ada elemen <${e.tag}> dari data`);
    }
    // Satu-satunya svg adalah ikon tombol (namespace SVG, aria-hidden), bukan dari data.
    for (const svg of akar.cariTag("svg")) assert.equal(svg.atribut.class, "sheet-gunung__svg");
  }
});

// ---- Bagikan dan toast ----

test("teks bagikan: nama, level persis MAGMA, waktu WIB, sumber, penafian, tanpa tautan", () => {
  const teks = Sheet.teksBagikan(gunungUji({ level: 4 }), WAKTU);
  assert.equal(
    teks,
    "Gunung Uji (sample): Level IV (Awas)\nData 11 Des 2026, 10.05 WIB.\nSumber: MAGMA Indonesia, PVMBG.\nBukan kanal peringatan resmi PVMBG."
  );
  assert.doesNotMatch(teks, /https?:|www\./);
});

test("bagikan: navigator.share kalau ada, batal diam, tanpa share salin ke clipboard + toast, gagal diberi kabar", async () => {
  const g = gunungUji();
  const kabar = [];
  const dibagi = [];
  assert.equal(await Sheet.bagikanStatus({ share: async (d) => dibagi.push(d) }, g, WAKTU, (t) => kabar.push(t)), "dibagikan");
  assert.deepEqual(dibagi, [{ title: g.nama, text: Sheet.teksBagikan(g, WAKTU) }]);
  assert.deepEqual(kabar, []);

  const batal = Object.assign(new Error("batal"), { name: "AbortError" });
  assert.equal(await Sheet.bagikanStatus({ share: async () => { throw batal; } }, g, WAKTU, (t) => kabar.push(t)), "batal");
  assert.deepEqual(kabar, [], "dibatalkan pengguna: tanpa toast");

  const disalin = [];
  const nav = { clipboard: { writeText: async (t) => disalin.push(t) } };
  assert.equal(await Sheet.bagikanStatus(nav, g, WAKTU, (t) => kabar.push(t)), "disalin");
  assert.deepEqual(disalin, [Sheet.teksBagikan(g, WAKTU)]);
  assert.deepEqual(kabar, ["Teks status disalin."]);

  assert.equal(await Sheet.bagikanStatus({}, g, WAKTU, (t) => kabar.push(t)), "gagal");
  assert.equal(kabar.length, 2);
});

test("toast: tampil dengan teks, hilang setelah 4 detik, toast baru mengganti yang lama", () => {
  const elemen = new ElemenPalsu("p");
  elemen.hidden = true;
  const antre = [];
  const dibatal = [];
  const toast = Sheet.pasangToast({ elemen, jadwal: (f, ms) => (antre.push({ f, ms }), antre.length), batal: (id) => dibatal.push(id) });
  toast.tampilkan("Teks status disalin.");
  assert.equal(elemen.hidden, false);
  assert.equal(elemen.textContent, "Teks status disalin.");
  assert.equal(antre[0].ms, 4000);
  toast.tampilkan("Lain");
  assert.deepEqual(dibatal, [1], "maksimal satu toast sekaligus");
  antre[1].f();
  assert.equal(elemen.hidden, true);
});

// ---- Pengendali: buka, tutup, ganti, fokus ----

function siapkan(opsi = {}) {
  const dokumen = buatDokumenPalsu();
  const akar = new ElemenPalsu("div");
  akar.hidden = true;
  const kabar = [];
  ElemenPalsu.fokus = null;
  const kendali = Sheet.pasang({
    dokumen,
    akar,
    sebelumBuka: () => kabar.push("sebelumBuka"),
    saatTutup: (g) => kabar.push("tutup " + g.nama),
    bagikan: (g, k) => kabar.push("bagikan " + g.nama + " " + k.waktuWib),
    ...opsi,
  });
  return { dokumen, akar, kabar, kendali };
}

const judulSheet = (akar) => akar.semua().filter((e) => e.getAttribute("id") === "sheet-judul");

test("buka: sheet ringkas tampil, lapisan lain ditutup dulu, fokus pindah ke judul", () => {
  const { akar, kabar, kendali } = siapkan();
  const marker = new ElemenPalsu("div");
  kendali.buka(gunungUji(), { waktuWib: WAKTU }, marker);

  assert.equal(akar.hidden, false);
  assert.equal(kendali.lapisRingkas.hidden, false);
  assert.equal(kendali.lapisPenuh.hidden, true);
  assert.ok(punyaKelas(kendali.lapisRingkas, "sheet-gunung__lapis--masuk"), "naik (animasi CSS)");
  assert.equal(kendali.mode(), "ringkas");
  assert.deepEqual(kabar, ["sebelumBuka"]);
  assert.equal(judulSheet(akar).length, 1);
  assert.equal(ElemenPalsu.fokus, judulSheet(akar)[0]);
  assert.equal(ElemenPalsu.fokus.textContent, "Gunung Uji (sample)");
});

test("tutup lewat X: sheet tersembunyi, marker dilepas, fokus kembali ke marker asal", () => {
  const { akar, kabar, kendali } = siapkan();
  const marker = new ElemenPalsu("div");
  kendali.buka(gunungUji(), { waktuWib: WAKTU }, marker);
  tombolAksi(kendali.lapisRingkas, "tutup").picu("click");

  assert.equal(kendali.terbuka(), false);
  assert.equal(akar.hidden, true);
  assert.equal(kendali.lapisRingkas.hidden, true);
  assert.equal(kendali.lapisRingkas.children.length, 0, "isi dikosongkan");
  assert.deepEqual(kabar, ["sebelumBuka", "tutup Gunung Uji (sample)"]);
  assert.equal(ElemenPalsu.fokus, marker);
});

test("tutup lewat Esc dan lewat ketuk peta (tutup(true)); asal boleh fungsi yang mengembalikan elemen marker", () => {
  const { dokumen, kendali } = siapkan();
  const marker = new ElemenPalsu("div");
  kendali.buka(gunungUji(), { waktuWib: WAKTU }, () => marker);
  dokumen.picu("keydown", { key: "Escape" });
  assert.equal(kendali.terbuka(), false);
  assert.equal(ElemenPalsu.fokus, marker);

  // Tombol lain tidak menutup.
  kendali.buka(gunungUji(), { waktuWib: WAKTU }, marker);
  dokumen.picu("keydown", { key: "Enter" });
  assert.equal(kendali.terbuka(), true);

  // app.js memanggil tutup(true) saat peta diketuk.
  ElemenPalsu.fokus = null;
  kendali.tutup(true);
  assert.equal(ElemenPalsu.fokus, marker);
  // Esc saat tertutup tidak melakukan apa-apa.
  dokumen.picu("keydown", { key: "Escape" });
  assert.equal(kendali.terbuka(), false);
});

test("swipe ke bawah (48px atau lebih, lebih tegak dari mendatar) menutup; geser kecil atau mendatar tidak", () => {
  const { kendali } = siapkan();
  const marker = new ElemenPalsu("div");
  kendali.buka(gunungUji(), { waktuWib: WAKTU }, marker);
  const lapis = kendali.lapisRingkas;

  lapis.picu("pointerdown", { clientX: 100, clientY: 400 });
  lapis.picu("pointerup", { clientX: 100, clientY: 430 });
  assert.equal(kendali.terbuka(), true, "30px belum cukup");
  lapis.picu("pointerdown", { clientX: 100, clientY: 400 });
  lapis.picu("pointerup", { clientX: 200, clientY: 460 });
  assert.equal(kendali.terbuka(), true, "lebih mendatar daripada tegak");
  lapis.picu("pointerdown", { clientX: 100, clientY: 400 });
  lapis.picu("pointercancel", {});
  lapis.picu("pointerup", { clientX: 100, clientY: 500 });
  assert.equal(kendali.terbuka(), true, "dibatalkan peramban");
  lapis.picu("pointerdown", { clientX: 100, clientY: 400 });
  lapis.picu("pointerup", { clientX: 110, clientY: 448 });
  assert.equal(kendali.terbuka(), false);
  assert.equal(ElemenPalsu.fokus, marker);
});

test("ganti gunung saat terbuka: isi berganti dengan fade, sheet tidak turun-naik, fokus ke judul baru, asal ikut baru", () => {
  const { kabar, kendali } = siapkan();
  const markerA = new ElemenPalsu("div");
  const markerB = new ElemenPalsu("div");
  kendali.buka(gunungUji({ nama: "A (sample)" }), { waktuWib: WAKTU }, markerA);
  const lapis = kendali.lapisRingkas;
  kendali.buka(gunungUji({ nama: "B (sample)", level: 1 }), { waktuWib: WAKTU }, markerB);

  assert.deepEqual(kabar, ["sebelumBuka"], "lapisan lain ditutup sekali saja, sheet tidak ditutup");
  assert.equal(lapis.hidden, false);
  const isi = lapis.children[0];
  assert.equal(lapis.children.length, 1);
  assert.ok(punyaKelas(isi, "sheet-gunung__isi--ganti"), "fade 120ms");
  assert.equal(isi.cariKelas("sheet-gunung__judul")[0].textContent, "B (sample)");
  assert.equal(isi.cariKelas("papan-status__level")[0].textContent, "Level I (Normal)");
  assert.equal(ElemenPalsu.fokus.textContent, "B (sample)", "pembaca layar mendengar judul baru");
  kendali.tutup(true);
  assert.equal(ElemenPalsu.fokus, markerB);
  assert.deepEqual(kabar, ["sebelumBuka", "tutup B (sample)"]);
});

test("geser peta dulu (10.1): sheet menunggu tak terlihat, naik setelah peta berhenti; ditutup sebelumnya tidak muncul", () => {
  const tunggu = [];
  const { kendali } = siapkan({ geserPeta: (lapis, lanjut) => tunggu.push({ lapis, lanjut }) });
  kendali.buka(gunungUji(), { waktuWib: WAKTU }, new ElemenPalsu("div"));

  assert.equal(tunggu.length, 1);
  assert.equal(tunggu[0].lapis, kendali.lapisRingkas, "tinggi sheet diukur dari lapis ringkas");
  assert.ok(punyaKelas(kendali.lapisRingkas, "sheet-gunung__lapis--menunggu"));
  assert.equal(ElemenPalsu.fokus, null, "fokus pindah setelah sheet terlihat");
  tunggu[0].lanjut();
  assert.ok(!punyaKelas(kendali.lapisRingkas, "sheet-gunung__lapis--menunggu"));
  assert.ok(punyaKelas(kendali.lapisRingkas, "sheet-gunung__lapis--masuk"));
  assert.equal(ElemenPalsu.fokus.getAttribute("id"), "sheet-judul");

  // Ganti gunung: peta digeser tanpa menunggu.
  kendali.buka(gunungUji({ nama: "Lain (sample)" }), { waktuWib: WAKTU }, new ElemenPalsu("div"));
  assert.equal(tunggu[1].lanjut, null);

  kendali.tutup(false);
  kendali.buka(gunungUji(), { waktuWib: WAKTU }, new ElemenPalsu("div"));
  kendali.tutup(false);
  tunggu[2].lanjut();
  assert.equal(kendali.lapisRingkas.hidden, true, "geser lama tidak memunculkan sheet yang sudah ditutup");
});

test("Lihat detail: lapisan penuh naik, ringkas memudar, satu judul ber-id, Ciutkan kembali ke ringkas", () => {
  const { akar, kendali } = siapkan();
  kendali.buka(gunungUji(), { waktuWib: WAKTU }, new ElemenPalsu("div"));
  tombolAksi(kendali.lapisRingkas, "detail").picu("click");

  assert.equal(kendali.mode(), "penuh");
  assert.equal(kendali.lapisPenuh.hidden, false);
  assert.ok(punyaKelas(kendali.lapisPenuh, "sheet-gunung__lapis--masuk"));
  assert.equal(kendali.lapisRingkas.hidden, true, "tanpa CSS (tes) pudar selesai langsung");
  assert.equal(judulSheet(akar).length, 1);
  assert.ok(kendali.lapisPenuh.contains(judulSheet(akar)[0]));
  assert.equal(ElemenPalsu.fokus, judulSheet(akar)[0]);

  tombolAksi(kendali.lapisPenuh, "ciutkan").picu("click");
  assert.equal(kendali.mode(), "ringkas");
  assert.equal(kendali.lapisPenuh.hidden, true);
  assert.equal(kendali.lapisRingkas.hidden, false);
  assert.equal(judulSheet(akar).length, 1);
  assert.ok(kendali.lapisRingkas.contains(ElemenPalsu.fokus));
});

test("sheet penuh: X dan Esc menutup semuanya, fokus kembali ke marker; Bagikan memakai gunung dan waktu aktif", () => {
  const { akar, kabar, dokumen, kendali } = siapkan();
  const marker = new ElemenPalsu("div");
  kendali.buka(gunungUji(), { waktuWib: WAKTU }, marker);
  kendali.bukaPenuh();
  tombolAksi(kendali.lapisPenuh, "bagikan").picu("click");
  assert.equal(kabar[1], "bagikan Gunung Uji (sample) " + WAKTU);
  dokumen.picu("keydown", { key: "Escape" });
  assert.equal(akar.hidden, true);
  assert.equal(kendali.lapisPenuh.hidden, true);
  assert.equal(ElemenPalsu.fokus, marker);
});

test("perbarui (data baru dari server): isi diganti tanpa mencuri fokus dari luar sheet", () => {
  const { kendali } = siapkan();
  kendali.buka(gunungUji(), { waktuWib: WAKTU }, new ElemenPalsu("div"));
  const luar = new ElemenPalsu("button");
  luar.focus();
  kendali.perbarui(gunungUji({ level: 4 }), { waktuWib: "11 Des 2026, 11.05 WIB" });
  const isi = kendali.lapisRingkas.children[0];
  assert.equal(isi.cariKelas("papan-status__level")[0].textContent, "Level IV (Awas)");
  assert.equal(isi.cariKelas("papan-status__waktu")[0].textContent, "Data 11 Des 2026, 11.05 WIB");
  assert.equal(ElemenPalsu.fokus, luar);
});

// ---- Tidak bersamaan dengan menu, legenda terbuka, dan sheet Segera ----
// Kabel yang sama dengan app.js: menu (saatUbah, saatBukaSheet), legenda (sebelumBuka), dan
// sheet gunung (sebelumBuka) saling menutup.

function siapkanSemua() {
  const dokumen = buatDokumenPalsu();
  const el = (tag) => {
    const e = new ElemenPalsu(tag);
    e.hidden = true;
    return e;
  };
  const tombol = new ElemenPalsu("button");
  tombol.setAttribute("aria-expanded", "false");
  const menu = el("nav");
  const sheetSegera = el("div");
  const segmen = new ElemenPalsu("button");
  segmen.setAttribute("data-fitur", "pijak");
  const chip = new ElemenPalsu("button");
  chip.setAttribute("aria-expanded", "false");
  const wadah = new ElemenPalsu("div");
  const panel = new ElemenPalsu("div");
  const tutupLegenda = new ElemenPalsu("button");
  panel.appendChild(tutupLegenda);
  wadah.appendChild(chip);
  wadah.appendChild(panel);
  const akar = el("div");

  let sheetGunung = null;
  let legenda = null;
  const tutupSheetGunung = () => sheetGunung && sheetGunung.tutup(false);
  const kendaliMenu = Menu.pasang({
    dokumen, tombol, menu, scrimMenu: el("button"), sheet: el("div"), scrimSheet: el("button"), sheetSegera, segmenFitur: [segmen],
    saatUbah: (t) => {
      if (t && legenda) legenda.tutup(false);
      if (t) tutupSheetGunung();
    },
    saatBukaSheet: tutupSheetGunung,
  });
  legenda = Kontrol.pasangLegenda({
    dokumen, wadah, chip, panel, tutupTombol: tutupLegenda,
    sebelumBuka: () => {
      kendaliMenu.tutupMenu(false);
      kendaliMenu.tutupSheet(false);
      tutupSheetGunung();
    },
  });
  sheetGunung = Sheet.pasang({
    dokumen, akar,
    sebelumBuka: () => {
      kendaliMenu.tutupMenu(false);
      kendaliMenu.tutupSheet(false);
      legenda.tutup(false);
    },
  });
  return { tombol, menu, sheetSegera, segmen, chip, wadah, panel, akar, kendaliMenu, legenda, sheetGunung };
}

test("tidak bersamaan: membuka sheet gunung menutup menu, legenda terbuka, dan sheet Segera", () => {
  const s = siapkanSemua();
  const marker = new ElemenPalsu("div");

  s.tombol.picu("click");
  assert.equal(s.menu.hidden, false);
  s.sheetGunung.buka(gunungUji(), { waktuWib: WAKTU }, marker);
  assert.equal(s.menu.hidden, true);

  s.sheetGunung.tutup(false);
  s.chip.picu("click");
  assert.equal(s.legenda.terbuka(), true);
  s.sheetGunung.buka(gunungUji(), { waktuWib: WAKTU }, marker);
  assert.equal(s.legenda.terbuka(), false);

  s.sheetGunung.tutup(false);
  s.segmen.picu("click");
  assert.equal(s.sheetSegera.hidden, false);
  s.sheetGunung.buka(gunungUji(), { waktuWib: WAKTU }, marker);
  assert.equal(s.sheetSegera.hidden, true);
  assert.equal(s.sheetGunung.terbuka(), true);
});

test("tidak bersamaan: membuka menu, legenda, atau sheet Segera menutup sheet gunung", () => {
  const s = siapkanSemua();
  const marker = new ElemenPalsu("div");
  for (const buka of [() => s.tombol.picu("click"), () => s.chip.picu("click"), () => s.segmen.picu("click")]) {
    s.kendaliMenu.tutupMenu(false);
    s.kendaliMenu.tutupSheet(false);
    s.legenda.tutup(false);
    s.sheetGunung.buka(gunungUji(), { waktuWib: WAKTU }, marker);
    assert.equal(s.akar.hidden, false);
    buka();
    assert.equal(s.sheetGunung.terbuka(), false);
    assert.equal(s.akar.hidden, true);
  }
});

// ---- Kabel di app.js ----

const app = fs.readFileSync(path.join(__dirname, "..", "public", "app.js"), "utf8").replace(/\r/g, "");

test("app.js: ketuk marker membuka sheet, ketuk peta menutup, marker terpilih selama sheet terbuka", () => {
  assert.match(app, /marker\.on\("click",\s*\(\)\s*=>\s*bukaGunung\(t\)\)/);
  assert.match(app, /peta\.on\("click",\s*\(e\)\s*=>\s*\{[\s\S]*?if \(kendaliSheet\.terbuka\(\)\) kendaliSheet\.tutup\(true\);/);
  assert.match(app, /saatTutup:\s*\(\)\s*=>\s*pilihMarker\(null\)/, "marker dilepas saat sheet ditutup");
  assert.match(app, /Tampilan\.buatIsiMarkerTerpilih\(document, g\)/, "label nama di marker terpilih");
  assert.match(app, /saatBukaSheet:\s*tutupSheetGunung/);
  assert.match(app, /if \(terbuka\) tutupSheetGunung\(\);/, "menu terbuka menutup sheet gunung");
  assert.match(app, /navigator/, "Bagikan memakai navigator.share atau clipboard");
});

test("app.js: geser ke tengah area terlihat (bawah legenda sampai atas sheet), pan per tier, lewati kalau < 48", () => {
  assert.match(app, /elChipLegenda\.getBoundingClientRect\(\)\.bottom/);
  assert.match(app, /lapis\.getBoundingClientRect\(\)\.top/);
  assert.match(app, /\(atas \+ bawah\) \/ 2/);
  assert.match(app, /const opsiPan = hemat \? \{ animate: false \} : \{ duration: 0\.32, easeLinearity: 0\.25 \};/);
  assert.match(app, /const GESER_MINIMUM = 48;/);
  assert.match(app, /peta\.once\("moveend", sekali\)/, "sheet naik setelah peta berhenti (10.1)");
  assert.doesNotMatch(app, /flyTo/, "tanpa flyTo (10.3)");
});
