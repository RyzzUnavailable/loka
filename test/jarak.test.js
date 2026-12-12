// Tes jarak ke gunung dan "Hapus data saya" (public/jarak.js, menu.js, sheet.js, app.js).
// Data karangan, geolokasi palsu, tanpa jaringan.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Jarak = require("../public/jarak");
const Sheet = require("../public/sheet");
const Menu = require("../public/menu");
const SW = require("../public/sw");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const PUBLIC = path.join(__dirname, "..", "public");
const baca = (nama) => fs.readFileSync(path.join(PUBLIC, nama), "utf8");
const tanpaKomentar = (kode) => kode.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((b) => !b.trim().startsWith("//")).join("\n");

const GUNUNG = { kode: "UJ1", nama: "Gunung Uji (sample)", kabupaten: "Kab Uji (sample)", provinsi: "Prov Uji (sample)", elevasi: 2968, lat: -7.5, lon: 110.4, level: 2 };
const GUNUNG_2 = { ...GUNUNG, kode: "UJ2", nama: "Gunung Dua (sample)", lat: -8.0, lon: 112.0 };
const PENGGUNA = { latitude: -7.0, longitude: 110.0 };

// Geolokasi palsu: mencatat panggilan, hasilnya dikendalikan tes.
function geolokasiPalsu() {
  const g = { panggilan: [], getCurrentPosition(ok, gagal, opsi) { g.panggilan.push({ ok, gagal, opsi }); } };
  g.berhasil = (koordinat = PENGGUNA, i = g.panggilan.length - 1) => g.panggilan[i].ok({ coords: koordinat });
  g.galat = (code, i = g.panggilan.length - 1) => g.panggilan[i].gagal({ code });
  return g;
}

function siapkan(geolokasi = geolokasiPalsu()) {
  const dokumen = buatDokumenPalsu();
  const kendali = Jarak.buatPengendali({ geolokasi });
  const baru = (g = GUNUNG) => {
    const dl = new ElemenPalsu("dl");
    kendali.pasangBaris(dokumen, dl, g);
    return {
      dl,
      status: dl.cariKelas("jarak__status")[0],
      tombol: () => dl.cariTag("button")[0],
      teks: () => dl.cariKelas("jarak__status")[0].textContent,
    };
  };
  return { geolokasi, kendali, baru, dokumen };
}

// ---- Fungsi murni ----

test("hitungJarakKm: titik sama 0, satu derajat bujur di khatulistiwa sekitar 111,19 km", () => {
  assert.equal(Jarak.hitungJarakKm(-7.5, 110.4, -7.5, 110.4), 0);
  const km = Jarak.hitungJarakKm(0, 100, 0, 101);
  assert.ok(Math.abs(km - 111.19) < 0.01, "hasil " + km);
  assert.ok(Math.abs(Jarak.hitungJarakKm(0, 101, 0, 100) - km) < 1e-9, "simetris");
});

test("hitungJarakKm: nilai tidak valid menghasilkan NaN", () => {
  for (const salah of [NaN, Infinity, "1", null, undefined, 91, -91]) {
    assert.ok(Number.isNaN(Jarak.hitungJarakKm(salah, 100, 0, 100)), String(salah));
  }
  assert.ok(Number.isNaN(Jarak.hitungJarakKm(0, 181, 0, 100)));
  assert.ok(Number.isNaN(Jarak.hitungJarakKm(0, 100, 0, undefined)));
});

test("teksJarak: meter dibulatkan 10, satu desimal dengan koma, ribuan bertitik, tidak valid kosong", () => {
  assert.equal(Jarak.teksJarak(0), "0 m");
  assert.equal(Jarak.teksJarak(0.35), "350 m");
  assert.equal(Jarak.teksJarak(0.3524), "350 m");
  assert.equal(Jarak.teksJarak(0.3551), "360 m");
  assert.equal(Jarak.teksJarak(0.9996), "1,0 km", "pembulatan meter tidak menghasilkan 1000 m");
  assert.equal(Jarak.teksJarak(1), "1,0 km");
  assert.equal(Jarak.teksJarak(12.34), "12,3 km");
  assert.equal(Jarak.teksJarak(99.94), "99,9 km");
  assert.equal(Jarak.teksJarak(99.96), "100 km");
  assert.equal(Jarak.teksJarak(100.4), "100 km");
  assert.equal(Jarak.teksJarak(1250.4), "1.250 km");
  assert.equal(Jarak.teksJarak(1234567.2), "1.234.567 km");
  for (const salah of [NaN, Infinity, -1, "5", null, undefined]) assert.equal(Jarak.teksJarak(salah), "", String(salah));
});

// ---- Keadaan tombol ----

test("awal: tombol 'Lihat jarak', lokasi tidak diminta saat baris dibuat", () => {
  const { geolokasi, baru } = siapkan();
  const b = baru();
  assert.equal(geolokasi.panggilan.length, 0);
  assert.equal(b.dl.cariKelas("baris-data__label")[0].textContent, "Jarak dari lokasimu");
  assert.equal(b.tombol().textContent, "Lihat jarak");
  assert.equal(b.tombol().atribut.type, "button");
  assert.equal(b.status.atribut.role, "status");
  assert.equal(b.teks(), "");
});

test("tekan tombol: getCurrentPosition sekali, tanpa akurasi tinggi, timeout 10 detik, lalu 'Mencari lokasi...'", () => {
  const { geolokasi, baru } = siapkan();
  const b = baru();
  b.tombol().picu("click");
  assert.equal(geolokasi.panggilan.length, 1);
  assert.deepEqual(geolokasi.panggilan[0].opsi, { enableHighAccuracy: false, timeout: 10000 });
  assert.equal(b.teks(), "Mencari lokasi...");
  assert.equal(b.dl.cariTag("button").length, 0, "tombol hilang selama mencari");
  assert.equal(ElemenPalsu.fokus, b.status, "fokus pindah ke pesan, tidak jatuh ke halaman");
});

test("berhasil: angka jarak dan catatan, tanpa tombol", () => {
  const { geolokasi, baru } = siapkan();
  const b = baru();
  b.tombol().picu("click");
  geolokasi.berhasil();
  const km = Jarak.hitungJarakKm(PENGGUNA.latitude, PENGGUNA.longitude, GUNUNG.lat, GUNUNG.lon);
  assert.equal(b.dl.cariKelas("jarak__angka")[0].textContent, Jarak.teksJarak(km));
  assert.match(b.teks(), /^\d+(,\d)? km|^\d+ m/);
  assert.equal(b.dl.cariKelas("jarak__catatan")[0].textContent, "Jarak garis lurus dari titik lokasimu ke titik gunung. Bukan tingkat bahaya.");
  assert.deepEqual(b.dl.cariTag("button").map((x) => x.textContent), ["Pilih titik manual"], "hanya Pilih titik manual, tanpa Lihat jarak");
  assert.equal(b.status.atribut.role, "status");
});

test("ditolak, timeout, dan tidak tersedia: pesan role status, tombol 'Coba lagi' memanggil ulang", () => {
  const { geolokasi, baru } = siapkan();
  const b = baru();
  b.tombol().picu("click");
  geolokasi.galat(1);
  assert.equal(b.teks(), "Izin lokasi ditolak. Aktifkan lewat pengaturan browser jika ingin melihat jarak.");
  assert.equal(b.tombol().textContent, "Coba lagi");

  b.tombol().picu("click");
  assert.equal(geolokasi.panggilan.length, 2);
  geolokasi.galat(3); // timeout
  assert.equal(b.teks(), "Lokasi tidak tersedia saat ini.");

  b.tombol().picu("click");
  geolokasi.galat(2); // posisi tidak tersedia
  assert.equal(b.teks(), "Lokasi tidak tersedia saat ini.");

  b.tombol().picu("click");
  geolokasi.berhasil({ latitude: 999, longitude: 0 }); // koordinat tidak valid
  assert.equal(b.teks(), "Lokasi tidak tersedia saat ini.");
  assert.equal(b.status.atribut.role, "status");
});

test("getCurrentPosition melempar error: lokasi tidak tersedia", () => {
  const { baru } = siapkan({ getCurrentPosition() { throw new Error("diblokir"); } });
  const b = baru();
  b.tombol().picu("click");
  assert.equal(b.teks(), "Lokasi tidak tersedia saat ini.");
});

test("browser tidak mendukung: pesan, tanpa tombol", () => {
  for (const geo of [undefined, null, {}]) {
    const dokumen = buatDokumenPalsu();
    const kendali = Jarak.buatPengendali(geo === undefined ? {} : { geolokasi: geo });
    const dl = new ElemenPalsu("dl");
    kendali.pasangBaris(dokumen, dl, GUNUNG);
    const b = { dl, teks: () => dl.cariKelas("jarak__status")[0].textContent, status: dl.cariKelas("jarak__status")[0], tombol: () => dl.cariTag("button")[0] };
    b.tombol().picu("click");
    assert.equal(b.teks(), "Browser ini tidak mendukung lokasi.");
    assert.deepEqual(b.dl.cariTag("button").map((x) => x.textContent), ["Pilih titik di peta"], "hanya tombol pilih titik");
    assert.equal(b.status.atribut.role, "status");
  }
});

test("tekan berulang saat mencari tidak memanggil lokasi dua kali", () => {
  const { geolokasi, kendali, baru } = siapkan();
  baru().tombol().picu("click");
  kendali.minta();
  kendali.minta();
  assert.equal(geolokasi.panggilan.length, 1);
});

// ---- Posisi di memori saja ----

test("pindah gunung memakai posisi memori, lokasi tidak diminta lagi", () => {
  const { geolokasi, baru } = siapkan();
  const a = baru(GUNUNG);
  a.tombol().picu("click");
  geolokasi.berhasil();

  const b = baru(GUNUNG_2);
  assert.equal(geolokasi.panggilan.length, 1, "tidak meminta lagi");
  assert.deepEqual(b.dl.cariTag("button").map((x) => x.textContent), ["Pilih titik manual"]);
  const km = Jarak.hitungJarakKm(PENGGUNA.latitude, PENGGUNA.longitude, GUNUNG_2.lat, GUNUNG_2.lon);
  assert.equal(b.dl.cariKelas("jarak__angka")[0].textContent, Jarak.teksJarak(km));
  assert.notEqual(b.dl.cariKelas("jarak__angka")[0].textContent, a.dl.cariKelas("jarak__angka")[0].textContent);
});

test("posisi tidak pernah ditulis ke storage dan koordinat tidak dikirim lewat jaringan", () => {
  const dilarang = ["localStorage", "sessionStorage", "indexedDB", "caches", "XMLHttpRequest", "Image", "WebSocket"];
  const asli = new Map(dilarang.concat(["fetch"]).map((n) => [n, Object.getOwnPropertyDescriptor(globalThis, n)]));
  const jaringan = [];
  const jebakan = (nama) => () => { throw new Error("akses terlarang: " + nama); };
  for (const n of dilarang) Object.defineProperty(globalThis, n, { configurable: true, get: jebakan(n), set: jebakan(n) });
  Object.defineProperty(globalThis, "fetch", { configurable: true, writable: true, value: (...a) => { jaringan.push(a); return Promise.reject(new Error("tanpa jaringan")); } });
  try {
    const { geolokasi, kendali, baru } = siapkan();
    const b = baru();
    b.tombol().picu("click");
    geolokasi.berhasil();
    baru(GUNUNG_2);
    kendali.hapus();
    assert.deepEqual(jaringan, [], "tidak ada fetch");
  } finally {
    for (const [n, d] of asli) {
      if (d) Object.defineProperty(globalThis, n, d);
      else delete globalThis[n];
    }
  }
});

test("jarak.js: tanpa innerHTML, storage, cookie, jaringan, watchPosition, log; hanya getCurrentPosition", () => {
  const kode = tanpaKomentar(baca("jarak.js"));
  assert.doesNotMatch(kode, /innerHTML|outerHTML|insertAdjacentHTML|localStorage|sessionStorage|cookie|indexedDB|\bcaches\b|fetch|XMLHttpRequest|sendBeacon|\bImage\b|WebSocket|watchPosition|console\./);
  assert.match(kode, /getCurrentPosition/);
  assert.doesNotMatch(kode, /my-location|\/api\//);
});

test("teks yang dibuat jarak.js tanpa 'aman', 'dekat', 'jauh', 'bahaya' (selain catatan wajib)", () => {
  const { geolokasi, baru } = siapkan();
  const b = baru();
  const semua = [b.dl.textContent];
  b.tombol().picu("click");
  semua.push(b.teks());
  geolokasi.galat(1);
  semua.push(b.teks());
  b.tombol().picu("click");
  geolokasi.berhasil();
  semua.push(b.dl.textContent.replace(Jarak.TEKS.catatan, ""));
  for (const [kunci, nilai] of Object.entries(Jarak.TEKS)) {
    if (kunci !== "catatan") semua.push(nilai);
  }
  assert.doesNotMatch(semua.join("\n"), /\baman\b|\bdekat\b|\bjauh\b|bahaya/i);
  assert.match(Jarak.TEKS.catatan, /^Jarak garis lurus .* Bukan tingkat bahaya\.$/);
});

test("jarak tidak diberi kelas warna level", () => {
  const { geolokasi, baru } = siapkan();
  const b = baru();
  b.tombol().picu("click");
  geolokasi.berhasil();
  assert.doesNotMatch(b.dl.semua().map((e) => e.className).join(" "), /level|panel-tile|papan-status/);
  assert.doesNotMatch(baca("style.css").split("\n").filter((x) => /\.jarak__/.test(x)).join("\n"), /level/);
});

// ---- Hapus data saya ----

test("hapus: posisi dilupakan dan semua baris kembali ke 'Lihat jarak'; jawaban basi diabaikan", () => {
  const { geolokasi, kendali, baru } = siapkan();
  const a = baru(GUNUNG);
  const b = baru(GUNUNG_2);
  a.tombol().picu("click");
  geolokasi.berhasil();
  assert.equal(kendali.adaPosisi(), true);
  kendali.hapus();
  assert.equal(kendali.adaPosisi(), false);
  assert.equal(kendali.keadaan(), "awal");
  for (const x of [a, b]) {
    assert.equal(x.tombol().textContent, "Lihat jarak");
    assert.equal(x.teks(), "");
  }
  // Setelah hapus, tombol meminta lokasi lagi.
  a.tombol().picu("click");
  assert.equal(geolokasi.panggilan.length, 2);

  // Jawaban lokasi yang datang setelah hapus tidak boleh menyimpan posisi lagi.
  kendali.hapus();
  geolokasi.berhasil(PENGGUNA, 1);
  assert.equal(kendali.adaPosisi(), false);
  assert.equal(a.tombol().textContent, "Lihat jarak");
});

test("hapusPenyimpanan: hanya kunci 'loka-' dihapus, penyimpanan rusak atau kosong dilewati", () => {
  const data = new Map([["loka-tampilan", "hemat"], ["loka-lain", "1"], ["milik-situs-lain", "x"]]);
  const penyimpanan = {
    get length() { return data.size; },
    key: (i) => Array.from(data.keys())[i] ?? null,
    removeItem: (k) => data.delete(k),
  };
  assert.equal(Jarak.hapusPenyimpanan(penyimpanan), 2);
  assert.deepEqual(Array.from(data.keys()), ["milik-situs-lain"]);
  assert.equal(Jarak.hapusPenyimpanan(null), 0);
  assert.equal(Jarak.hapusPenyimpanan(undefined), 0);
  assert.equal(Jarak.hapusPenyimpanan({ get length() { throw new Error("diblokir"); } }), 0);
});

test("pesan setelah hapus data", () => {
  assert.equal(Jarak.TEKS.dihapus, "Data lokal LOKA di browser ini sudah dihapus. LOKA tidak menyimpan lokasi atau data pribadi di server.");
});

test("menu: 'Hapus data saya' menutup menu lalu memanggil saatHapusData sekali", () => {
  const dokumen = buatDokumenPalsu();
  const tombol = new ElemenPalsu("button");
  const menu = new ElemenPalsu("nav");
  const scrimMenu = new ElemenPalsu("button");
  const sheet = new ElemenPalsu("div");
  const scrimSheet = new ElemenPalsu("button");
  for (const e of [menu, scrimMenu, sheet, scrimSheet]) e.hidden = true;
  tombol.setAttribute("aria-expanded", "false");
  let hapus = 0;
  Menu.pasang({ dokumen, tombol, menu, scrimMenu, sheet, scrimSheet, saatHapusData: () => { hapus++; assert.equal(menu.hidden, true, "menu sudah tertutup"); } });
  tombol.picu("click");
  const item = menu.cariKelas("menu-utilitas-item").find((e) => e.cariKelas("menu-utilitas-label")[0].textContent === "Hapus data saya");
  item.picu("click");
  assert.equal(hapus, 1);
  assert.equal(sheet.hidden, true, "tidak membuka sheet");
  assert.equal(ElemenPalsu.fokus, tombol);
});

// ---- Pemasangan ----

test("sheet penuh: baris jarak di bagian DATA hanya kalau pengendali ada di konteks", () => {
  const { kendali, dokumen } = siapkan();
  const aksi = { tutup() {}, detail() {}, ciutkan() {}, bagikan() {}, kembali() {} };
  const dengan = Sheet.buatIsiPenuh(dokumen, GUNUNG, { waktuWib: "11 Des 2026, 10.05 WIB", jarak: kendali }, aksi, {}).akar;
  const label = (akar) => akar.cariKelas("baris-data__label").map((e) => e.textContent);
  assert.deepEqual(label(dengan).slice(-2), ["Sumber", "Jarak dari lokasimu"]);
  const panel = Sheet.buatIsiPenuh(dokumen, GUNUNG, { waktuWib: "x", jarak: kendali }, aksi, { panel: true }).akar;
  assert.ok(label(panel).includes("Jarak dari lokasimu"));
  const tanpa = Sheet.buatIsiPenuh(dokumen, GUNUNG, { waktuWib: "x" }, aksi, {}).akar;
  assert.ok(!label(tanpa).includes("Jarak dari lokasimu"));
});

test("app.js: lokasi tidak diminta otomatis, 'Hapus data saya' tersambung, tanpa endpoint baru", () => {
  const app = tanpaKomentar(baca("app.js"));
  assert.doesNotMatch(app, /getCurrentPosition|watchPosition/, "lokasi hanya diminta lewat jarak.js dari tombol");
  assert.match(app, /Jarak\.buatPengendali\(\{\s*geolokasi: navigator\.geolocation,/);
  assert.match(app, /saatHapusData:/);
  assert.match(app, /Jarak\.hapusPenyimpanan\(ambilPenyimpanan\("localStorage"\)\)/);
  assert.match(app, /Jarak\.hapusPenyimpanan\(ambilPenyimpanan\("sessionStorage"\)\)/);
  assert.doesNotMatch(app, /unregister|caches\.delete/, "service worker dan cache tidak disentuh");
  assert.match(app, /jarak: kendaliJarak/);
  assert.ok(!fs.existsSync(path.join(__dirname, "..", "src", "jarak.js")));
});

test("index.html dan sw.js: jarak.js dimuat sebelum sheet.js, ada di shell, versi 10", () => {
  const html = baca("index.html");
  assert.ok(html.indexOf('src="jarak.js"') > -1 && html.indexOf('src="jarak.js"') < html.indexOf('src="sheet.js"'));
  assert.ok(SW.ASET_SHELL.includes("/jarak.js"));
  assert.equal(SW.VERSI, "10");
});

test("css jarak: kelipatan 8px dan fokus terlihat", () => {
  const css = baca("style.css").replace(/\r\n/g, "\n");
  const blok = css.slice(css.indexOf('/* Baris "Jarak dari lokasimu"'), css.indexOf("/* Label nama di atas marker terpilih"));
  assert.ok(blok.includes(".jarak__tombol"));
  for (const baris of blok.split("\n").filter((x) => !/outline/.test(x))) {
    for (const m of baris.matchAll(/(-?\d+)px/g)) assert.equal(Number(m[1]) % 8, 0, m[0]);
  }
  assert.match(blok, /\.jarak__status:focus-visible/);
});

// ---- M5: penanda titik lokasi dan pilih titik manual ----

// Pengendali dengan penanda dan mode pilih palsu, dirangkai seperti app.js.
function siapkanM5() {
  const geolokasi = geolokasiPalsu();
  const penanda = []; // riwayat [posisi, asal] yang diterima penggambar
  const catatan = { mulai: 0, akhir: [], detailDitutup: 0 };
  const kendali = Jarak.buatPengendali({
    geolokasi,
    saatPosisiBerubah: (p, asal) => penanda.push([p, asal]),
    saatPilihTitik: (g) => mode.mulai("kunci-" + g.kode),
  });
  const mode = Jarak.buatModePilih({
    pengendali: kendali,
    saatMulai: () => { catatan.mulai++; catatan.detailDitutup++; },
    saatAkhir: (kunci) => catatan.akhir.push(kunci),
  });
  const dokumen = buatDokumenPalsu();
  const baru = (g = GUNUNG) => {
    const dl = new ElemenPalsu("dl");
    kendali.pasangBaris(dokumen, dl, g);
    return { dl, teks: () => dl.cariKelas("jarak__status")[0].textContent, tombol: (nama) => dl.cariTag("button").find((x) => x.textContent === nama) };
  };
  return { geolokasi, penanda, catatan, kendali, mode, baru };
}

test("posisi GPS memanggil penanda dengan asal 'gps'; hapus memanggilnya dengan null", () => {
  const { geolokasi, penanda, kendali, baru } = siapkanM5();
  const b = baru();
  b.tombol("Lihat jarak").picu("click");
  assert.deepEqual(penanda, [], "belum ada posisi, belum ada penanda");
  geolokasi.berhasil();
  assert.deepEqual(penanda, [[{ lat: PENGGUNA.latitude, lon: PENGGUNA.longitude }, "gps"]]);
  assert.match(b.dl.cariKelas("jarak__asal")[0].textContent, /^Titik dari GPS$/);
  kendali.hapus();
  assert.deepEqual(penanda[1], [null, null]);
});

test("tombol 'Pilih titik di peta' muncul pada ditolak, tidak tersedia, dan tidak didukung; 'Pilih titik manual' setelah GPS berhasil, 'Ubah titik' untuk titik manual", () => {
  const { geolokasi, baru } = siapkanM5();
  const b = baru();
  b.tombol("Lihat jarak").picu("click");
  geolokasi.galat(1);
  assert.deepEqual(b.dl.cariTag("button").map((x) => x.textContent), ["Coba lagi", "Pilih titik di peta"]);
  b.tombol("Coba lagi").picu("click");
  geolokasi.galat(2);
  assert.deepEqual(b.dl.cariTag("button").map((x) => x.textContent), ["Coba lagi", "Pilih titik di peta"]);
  b.tombol("Coba lagi").picu("click");
  geolokasi.berhasil();
  assert.deepEqual(b.dl.cariTag("button").map((x) => x.textContent), ["Pilih titik manual"]);
  for (const x of b.dl.cariTag("button")) assert.ok(x.className.includes("tombol-sekunder"));

  const sem = Jarak.buatPengendali({});
  const dl = new ElemenPalsu("dl");
  sem.pasangBaris(buatDokumenPalsu(), dl, GUNUNG);
  sem.minta();
  assert.deepEqual(dl.cariTag("button").map((x) => x.textContent), ["Pilih titik di peta"]);
});

test("pilih titik manual: mode mulai, ketukan peta menetapkan posisi, jarak dihitung dari titik contoh", () => {
  const { penanda, catatan, mode, kendali } = siapkanM5();
  assert.equal(mode.aktif(), false);
  mode.mulai("kunci-UJ1");
  assert.equal(mode.aktif(), true);
  assert.equal(catatan.mulai, 1);
  assert.equal(mode.pilih(-7.0, 110.0), true, "ketukan dipakai mode");
  assert.equal(mode.aktif(), false);
  assert.deepEqual(catatan.akhir, ["kunci-UJ1"], "Detail gunung tadi dibuka lagi");
  assert.deepEqual(penanda[penanda.length - 1], [{ lat: -7.0, lon: 110.0 }, "manual"]);
  const km = Jarak.hitungJarakKm(-7.0, 110.0, GUNUNG.lat, GUNUNG.lon);
  const dl = new ElemenPalsu("dl");
  kendali.pasangBaris(buatDokumenPalsu(), dl, GUNUNG);
  assert.equal(dl.cariKelas("jarak__angka")[0].textContent, Jarak.teksJarak(km));
  assert.equal(dl.cariKelas("jarak__asal")[0].textContent, "Titik pilihanmu");
  assert.equal(dl.cariTag("button")[0].textContent, "Ubah titik");
  // Setelah mode selesai, ketukan peta biasa tidak dipakai mode.
  assert.equal(mode.pilih(-1, 100), false);
});

test("tombol 'Pilih titik di peta' di baris memulai mode dengan kunci gunungnya", () => {
  const { geolokasi, catatan, mode, baru } = siapkanM5();
  const b = baru(GUNUNG_2);
  b.tombol("Lihat jarak").picu("click");
  geolokasi.galat(1);
  b.tombol("Pilih titik di peta").picu("click");
  assert.equal(mode.aktif(), true);
  assert.equal(catatan.mulai, 1);
  mode.batal();
  assert.deepEqual(catatan.akhir, ["kunci-UJ2"]);
});

test("Batal dan Esc tidak mengubah posisi dan membuka lagi Detail yang sama", () => {
  const { geolokasi, penanda, catatan, kendali, mode, baru } = siapkanM5();
  const b = baru();
  b.tombol("Lihat jarak").picu("click");
  geolokasi.berhasil();
  const sebelum = penanda.length;
  mode.mulai("kunci-UJ1");
  mode.batal(); // Batal atau Esc: app.js memanggil batal() yang sama
  assert.equal(penanda.length, sebelum, "penanda tidak dipanggil lagi");
  assert.equal(kendali.adaPosisi(), true);
  assert.deepEqual(catatan.akhir, ["kunci-UJ1"]);
  assert.equal(mode.aktif(), false);
  const km = Jarak.hitungJarakKm(PENGGUNA.latitude, PENGGUNA.longitude, GUNUNG.lat, GUNUNG.lon);
  assert.equal(b.dl.cariKelas("jarak__angka")[0].textContent, Jarak.teksJarak(km));
});

test("selama mode pilih, ketukan peta dipakai mode (tidak menutup sheet atau memilih gunung); mode ganda diabaikan", () => {
  const app = tanpaKomentar(baca("app.js"));
  // bukaGunung langsung keluar saat mode aktif, ketukan peta bertanya ke mode lebih dulu.
  assert.match(app, /function bukaGunung\(t, penuhDulu = false\) \{\s*[^\n]*\n\s*if \(modePilih\.aktif\(\)\) return;\s*pilihMarker\(t\);/);
  assert.match(app, /peta\.on\("click",\s*\(e\)\s*=>\s*\{\s*if \(modePilih\.pilih\([^\n]*\)\) return;\s*if \(kendaliSheet\.terbuka\(\)\) kendaliSheet\.tutup\(true\);/);
  const { catatan, mode } = siapkanM5();
  mode.mulai("a");
  mode.mulai("b");
  assert.equal(catatan.mulai, 1);
  assert.equal(mode.pilih(-7, 110), true);
  assert.deepEqual(catatan.akhir, ["a"]);
});

test("Hapus data saya: penanda dibuang, mode pilih dibatalkan tanpa membuka Detail, baris kembali 'Lihat jarak'", () => {
  const { geolokasi, penanda, catatan, kendali, mode, baru } = siapkanM5();
  const b = baru();
  mode.mulai("kunci-UJ1");
  mode.pilih(-7.1, 110.1);
  assert.equal(kendali.adaPosisi(), true);
  mode.mulai("kunci-UJ1"); // mode aktif lagi ("Ubah titik")
  // Urutan sama dengan saatHapusData di app.js.
  mode.batal(false);
  kendali.hapus();
  assert.equal(mode.aktif(), false);
  assert.equal(catatan.akhir[catatan.akhir.length - 1], null, "Detail tidak dibuka lagi");
  assert.deepEqual(penanda[penanda.length - 1], [null, null]);
  assert.equal(kendali.adaPosisi(), false);
  assert.equal(b.tombol("Lihat jarak").textContent, "Lihat jarak");
  void geolokasi;
  const app = tanpaKomentar(baca("app.js"));
  assert.match(app, /saatHapusData: \(\) => \{\s*modePilih\.batal\(false\);\s*kendaliJarak\.hapus\(\);/);
});

test("titik manual tidak pernah masuk storage atau fetch; koordinat tidak valid ditolak", () => {
  const dilarang = ["localStorage", "sessionStorage", "indexedDB", "caches", "XMLHttpRequest", "Image", "WebSocket"];
  const asli = new Map(dilarang.concat(["fetch"]).map((n) => [n, Object.getOwnPropertyDescriptor(globalThis, n)]));
  const jaringan = [];
  const jebakan = (nama) => () => { throw new Error("akses terlarang: " + nama); };
  for (const n of dilarang) Object.defineProperty(globalThis, n, { configurable: true, get: jebakan(n), set: jebakan(n) });
  Object.defineProperty(globalThis, "fetch", { configurable: true, writable: true, value: (...a) => { jaringan.push(a); return Promise.reject(new Error("tanpa jaringan")); } });
  try {
    const { kendali, mode, baru } = siapkanM5();
    baru();
    mode.mulai("kunci-UJ1");
    mode.pilih(-7.2, 110.2);
    mode.mulai("kunci-UJ1");
    mode.batal();
    assert.equal(kendali.tetapkanManual(91, 0), false);
    assert.equal(kendali.tetapkanManual(0, NaN), false);
    kendali.hapus();
    assert.deepEqual(jaringan, []);
  } finally {
    for (const [n, d] of asli) {
      if (d) Object.defineProperty(globalThis, n, d);
      else delete globalThis[n];
    }
  }
});

test("app.js: penanda divIcon di layerGroup terpisah, M hanya titik manual, lingkaran akurasi, tanpa warna level", () => {
  const app = tanpaKomentar(baca("app.js"));
  const blok = app.slice(app.indexOf("const lapisanLokasi"), app.indexOf("document.getElementById(\"lokasiku-tombol\")"));
  assert.match(blok, /const lapisanLokasi = L\.layerGroup\(\)\.addTo\(peta\)/);
  assert.match(blok, /L\.divIcon\(/);
  assert.doesNotMatch(blok, /circleMarker/);
  assert.match(blok, /if \(asal === "manual"\) isi\.textContent = "M"/, "huruf M hanya untuk titik manual, lewat textContent");
  assert.match(blok, /L\.circle\(\[posisi\.lat, posisi\.lon\]/);
  assert.match(blok, /radius: posisi\.akurasi/);
  assert.match(blok, /interactive: false/);
  assert.doesNotMatch(blok, /permanent/, "tooltip tidak pernah terbuka sendiri");
  assert.match(blok, /TEKS\.asalManual/);
  assert.match(blok, /TEKS\.lokasiGps/);
  assert.doesNotMatch(blok, /level|setView|panTo|fitBounds|flyTo|lapisanMarker|innerHTML/);
  assert.doesNotMatch(blok, /localStorage|sessionStorage|fetch|console\./);
  assert.match(blok, /--warna-zaitun-900/);
  const css = baca("style.css");
  assert.match(css, /\.titik-lokasi \{[^}]*var\(--warna-zaitun-700\)[^}]*outline: 2px solid/);
  assert.doesNotMatch(css.slice(css.indexOf(".titik-lokasi {")), /warna-level/);
});

test("app.js: tombol Lokasiku, geser tanpa zoom berlebihan, gagal membuka mode pilih titik", () => {
  const app = tanpaKomentar(baca("app.js"));
  assert.match(app, /getElementById\("lokasiku-tombol"\)\.addEventListener\("click"/);
  assert.match(app, /kendaliJarak\.lokasiku\(\)/);
  assert.match(app, /Math\.max\(peta\.getZoom\(\), 11\)/);
  assert.match(app, /saatLokasiGagal: \(\) => \{[^}]*petunjukGagal = true;[^}]*modePilih\.mulai\(null\)/);
  assert.match(app, /Jarak\.jadwalkanOtomatis\(kendaliJarak, navigator\.permissions/);
  assert.doesNotMatch(app, /kendaliJarak\.mulaiOtomatis/, "tidak dipanggil langsung saat inisialisasi");
  assert.match(app, /lapisanTile\.once\("load"/, "setelah peta tampil pertama kali");
  assert.doesNotMatch(app, /getCurrentPosition|watchPosition/);
  assert.equal(Jarak.TEKS.petunjukGagal, "Lokasi tidak tersedia. Ketuk peta untuk menandai lokasimu");
  const html = baca("index.html");
  assert.match(html, /id="lokasiku-tombol"[^>]*type="button" aria-label="Tampilkan lokasiku"/);
  assert.ok(html.indexOf("lokasiku-tombol") < html.indexOf('id="krb-tombol"'), "satu kolom, di atas KRB");
  const css = baca("style.css").replace(/\r\n/g, "\n");
  assert.match(css, /\.kontrol-lokasiku \{[^}]*width: var\(--jarak-48\);[^}]*height: var\(--jarak-48\)/);
});

test("index.html dan css: petunjuk pilih titik role status, tombol Batal, kelipatan 8, tanpa innerHTML", () => {
  const html = baca("index.html");
  assert.match(html, /<div id="petunjuk-titik" class="petunjuk-titik" hidden>/);
  assert.match(html, /<p id="petunjuk-titik-teks"[^>]*role="status"><\/p>/);
  assert.match(html, /id="petunjuk-titik-batal"[^>]*type="button">Batal<\/button>/);
  const css = baca("style.css").replace(/\r\n/g, "\n");
  const blok = css.slice(css.indexOf(".petunjuk-titik {"));
  assert.match(blok, /\.petunjuk-titik__batal \{[^}]*flex: none/);
  assert.match(css, /\.petunjuk-titik \{[^}]*min-height: var\(--jarak-48\)/);
  const kode = tanpaKomentar(baca("jarak.js"));
  assert.doesNotMatch(kode, /innerHTML/);
});

test("app.js: tooltip satu baris tanpa tombol, popup tips dengan DOM, lingkaran halus", () => {
  const app = tanpaKomentar(baca("app.js"));
  const blok = app.slice(app.indexOf("const OFFSET_TOOLTIP"), app.indexOf("document.getElementById(\"lokasiku-tombol\")"));
  const tooltip = blok.slice(blok.indexOf(".bindTooltip("), blok.indexOf(".bindPopup("));
  assert.match(tooltip, /direction: "auto"/);
  assert.match(tooltip, /interactive: false/);
  assert.doesNotMatch(tooltip, /button|tombol|tips|permanent/);
  assert.doesNotMatch(app, /isiTooltipGps/);
  const popup = blok.slice(blok.indexOf(".bindPopup("), blok.indexOf(".addTo(lapisanLokasi);", blok.indexOf(".bindPopup(")));
  assert.match(popup, /maxWidth: 240/);
  assert.match(popup, /autoPan: true/);
  assert.match(popup, /autoPanPaddingTopLeft/);
  assert.match(popup, /closeOnEscapeKey: true/);
  assert.match(popup, /closeOnClick: true/);
  const isi = blok.slice(blok.indexOf("function isiPopupLokasi"), blok.indexOf("function gambarTitikLokasi"));
  assert.match(isi, /TEKS\.tips/);
  assert.match(isi, /TEKS\.pilihManual/);
  assert.match(isi, /TEKS\.ubahTitik/);
  assert.match(isi, /textContent/);
  assert.doesNotMatch(blok, /innerHTML/);
  assert.match(blok, /keyboard: true/, "penanda bisa difokus, Enter membuka popup");
  assert.match(blok, /fillOpacity: 0\.08/);
  assert.match(blok, /weight: 1,/);
  assert.match(blok, /peta\.closePopup\(\);\s*lapisanLokasi\.eachLayer/, "ganti atau hapus titik menutup popup dan tooltip");
  const css = baca("style.css").replace(/\r\n/g, "\n");
  assert.match(css, /\.lokasi-tips__tombol \{[^}]*white-space: nowrap/);
  assert.match(css, /\.lokasi-tips__isi \{[^}]*padding: var\(--jarak-16\)/);
  assert.doesNotMatch(css, /tooltip-lokasi__/);
});

test("teks popup: tips dan dua label tombol", () => {
  assert.equal(Jarak.TEKS.tips, "Titik kurang pas? Pilih titik manual.");
  assert.equal(Jarak.TEKS.pilihManual, "Pilih titik manual");
  assert.equal(Jarak.TEKS.ubahTitik, "Ubah titik");
});

test("otomatis ditunda: jadwalkanOtomatis tidak memanggil mulaiOtomatis sinkron, idle dengan batas 2000", () => {
  assert.equal(Jarak.TUNDA_OTOMATIS_BATAS_MS, 2000);
  assert.equal(Jarak.TUNDA_OTOMATIS_CADANGAN_MS, 1500);
  const dipanggil = [];
  const pengendali = { mulaiOtomatis: (izin) => dipanggil.push(izin) };
  let tugas = null;
  let opsi = null;
  Jarak.jadwalkanOtomatis(pengendali, "IZIN", { requestIdleCallback: (f, o) => { tugas = f; opsi = o; }, setTimeout: () => assert.fail("tidak dipakai") });
  assert.deepEqual(dipanggil, [], "belum dipanggil saat inisialisasi");
  assert.deepEqual(opsi, { timeout: 2000 });
  tugas();
  tugas();
  assert.deepEqual(dipanggil, ["IZIN"], "tepat satu kali");
});

test("otomatis ditunda: tanpa requestIdleCallback memakai setTimeout 1500, tanpa keduanya tidak melakukan apa pun", () => {
  const dipanggil = [];
  const pengendali = { mulaiOtomatis: () => dipanggil.push(1) };
  let jeda = null;
  let tugas = null;
  Jarak.jadwalkanOtomatis(pengendali, null, { setTimeout: (f, ms) => { tugas = f; jeda = ms; } });
  assert.equal(jeda, 1500);
  assert.deepEqual(dipanggil, []);
  tugas();
  assert.equal(dipanggil.length, 1);
  Jarak.jadwalkanOtomatis(pengendali, null, {});
  Jarak.jadwalkanOtomatis(pengendali, null);
  assert.equal(dipanggil.length, 1);
});

// ---- Detail penuh terbuka lagi setelah mode pilih titik (sheet HP dan tablet) ----

// Rangkaian sama dengan app.js: akhiri mode membuka Detail lagi lewat sheet; layar sheet memakai bukaPenuh.
function siapkanSheetM5(layarPc) {
  const dokumen = buatDokumenPalsu();
  const akar = new ElemenPalsu("div");
  akar.hidden = true;
  ElemenPalsu.fokus = null;
  const sheet = Sheet.pasang({ dokumen, akar });
  const kendali = Jarak.buatPengendali({ saatPilihTitik: (g) => mode.mulai(g.kode) });
  const marker = new ElemenPalsu("div");
  const bukaGunung = (g, penuhDulu = false) => {
    if (mode.aktif()) return;
    if (layarPc) return; // PC: Detail di panel kiri, sheet tidak dipakai
    sheet.buka(g, { waktuWib: null, jarak: kendali }, marker);
    if (penuhDulu) sheet.bukaPenuh();
  };
  const mode = Jarak.buatModePilih({
    pengendali: kendali,
    saatMulai: () => sheet.tutup(false),
    saatAkhir: (kunci) => { if (kunci) bukaGunung(GUNUNG, true); },
  });
  return { sheet, mode, bukaGunung, dokumen };
}

test("sheet: titik ditetapkan, Detail gunung yang sama terbuka penuh dengan baris jarak, fokus ke judul", () => {
  const { sheet, mode, bukaGunung } = siapkanSheetM5(false);
  bukaGunung(GUNUNG);
  assert.equal(sheet.mode(), "ringkas");
  mode.mulai(GUNUNG.kode);
  assert.equal(sheet.terbuka(), false, "Detail ditutup selama mode pilih");
  mode.pilih(-7.0, 110.0);
  assert.equal(sheet.mode(), "penuh");
  assert.equal(sheet.gunungAktif().kode, "UJ1");
  assert.equal(sheet.lapisPenuh.cariKelas("jarak__angka").length, 1, "jarak langsung terlihat");
  assert.equal(ElemenPalsu.fokus, sheet.lapisPenuh.cariTag("h2")[0]);
  assert.equal(sheet.lapisRingkas.hidden, true);
});

test("sheet: Batal dan Esc (batal) juga membuka Detail penuh; buka biasa tetap ringkas", () => {
  const { sheet, mode, bukaGunung } = siapkanSheetM5(false);
  bukaGunung(GUNUNG);
  mode.mulai(GUNUNG.kode);
  mode.batal();
  assert.equal(sheet.mode(), "penuh");
  sheet.tutup(false);
  bukaGunung(GUNUNG);
  assert.equal(sheet.mode(), "ringkas", "ketuk marker biasa tidak berubah");
});

test("PC: perilaku lama tidak berubah, sheet tidak dibuka setelah mode pilih", () => {
  const { sheet, mode } = siapkanSheetM5(true);
  mode.mulai(GUNUNG.kode);
  mode.pilih(-7.0, 110.0);
  assert.equal(sheet.terbuka(), false);
});

test("app.js: akhiri mode pilih membuka Detail penuh lewat bukaPenuh sheet yang sudah ada", () => {
  const app = tanpaKomentar(baca("app.js"));
  assert.match(app, /bukaGunung\(t, true\);/);
  assert.match(app, /kendaliSheet\.buka\(t\.gunung, konteksSheet\(\), asalMarker\(t\)\);\s*if \(penuhDulu\) kendaliSheet\.bukaPenuh\(\);/);
  assert.match(app, /marker\.on\("click", \(\) => bukaGunung\(t\)\)/, "ketuk marker tetap ringkas");
});

// ---- Lokasi otomatis, tombol Lokasiku, tips titik manual ----

function izinPalsu(state) {
  const i = { dipanggil: [], query(arg) { i.dipanggil.push(arg); return state === "galat" ? Promise.reject(new Error("x")) : Promise.resolve({ state }); } };
  return i;
}

test("otomatis: izin bukan granted atau API permissions tidak ada, lokasi tidak diminta", async () => {
  for (const state of ["prompt", "denied", "galat"]) {
    const { geolokasi, kendali } = siapkanM5();
    await kendali.mulaiOtomatis(izinPalsu(state));
    assert.equal(geolokasi.panggilan.length, 0, state);
    assert.equal(kendali.keadaan(), "awal");
  }
  for (const tanpaApi of [undefined, null, {}]) {
    const { geolokasi, kendali } = siapkanM5();
    await kendali.mulaiOtomatis(tanpaApi);
    assert.equal(geolokasi.panggilan.length, 0);
  }
});

test("otomatis: izin granted memanggil getCurrentPosition satu kali, titik dan jarak langsung tampil", async () => {
  const { geolokasi, penanda, kendali, baru } = siapkanM5();
  const b = baru();
  const izin = izinPalsu("granted");
  await kendali.mulaiOtomatis(izin);
  await kendali.mulaiOtomatis(izin);
  assert.deepEqual(izin.dipanggil, [{ name: "geolocation" }], "izin hanya ditanya sekali");
  assert.equal(geolokasi.panggilan.length, 1);
  assert.equal(geolokasi.panggilan[0].opsi.enableHighAccuracy, false);
  geolokasi.berhasil({ ...PENGGUNA, accuracy: 35 });
  assert.deepEqual(penanda, [[{ lat: PENGGUNA.latitude, lon: PENGGUNA.longitude, akurasi: 35 }, "gps"]]);
  assert.ok(b.dl.cariKelas("jarak__angka")[0].textContent.length > 0, "jarak tanpa ketukan");
  const baris2 = baru(GUNUNG_2);
  assert.equal(geolokasi.panggilan.length, 1, "baris baru memakai posisi memori");
  assert.ok(baris2.dl.cariKelas("jarak__angka")[0]);
});

test("Lokasiku: berhasil menggeser, gagal atau ditolak memicu mode pilih titik, titik GPS tidak diminta ulang", () => {
  const geolokasi = geolokasiPalsu();
  const catatan = { geser: [], gagal: 0 };
  const kendali = Jarak.buatPengendali({ geolokasi, saatGeser: (p) => catatan.geser.push(p), saatLokasiGagal: () => catatan.gagal++ });
  kendali.lokasiku();
  kendali.lokasiku();
  assert.equal(geolokasi.panggilan.length, 1, "satu kali selama mencari");
  geolokasi.galat(1);
  assert.equal(catatan.gagal, 1);
  kendali.lokasiku();
  geolokasi.berhasil();
  assert.deepEqual(catatan.geser, [{ lat: PENGGUNA.latitude, lon: PENGGUNA.longitude }]);
  kendali.lokasiku();
  assert.equal(geolokasi.panggilan.length, 2, "titik GPS sudah ada: hanya menggeser");
  assert.equal(catatan.geser.length, 2);
  // Tanpa dukungan lokasi: juga dianggap gagal.
  const k2 = Jarak.buatPengendali({ saatLokasiGagal: () => catatan.gagal++ });
  k2.lokasiku();
  assert.equal(catatan.gagal, 2);
});

test("Lokasiku gagal saat titik manual ada: titik manual dan baris jarak tidak berubah", () => {
  const { geolokasi, kendali, baru } = siapkanM5();
  const b = baru();
  kendali.tetapkanManual(-7.2, 110.2);
  const sebelum = b.dl.textContent;
  kendali.lokasiku();
  assert.equal(b.dl.textContent, sebelum);
  geolokasi.galat(2);
  assert.equal(b.dl.textContent, sebelum);
  assert.equal(kendali.keadaan(), "berhasil");
});

test("tips 'Titik kurang pas?' dan tombol 'Pilih titik manual' hanya untuk titik GPS", () => {
  const { geolokasi, kendali, mode, baru } = siapkanM5();
  const b = baru();
  b.tombol("Lihat jarak").picu("click");
  geolokasi.berhasil();
  assert.equal(b.dl.cariKelas("jarak__tips")[0].textContent, "Titik kurang pas? Pilih titik manual.");
  b.tombol("Pilih titik manual").picu("click");
  assert.equal(mode.aktif(), true);
  mode.pilih(-7.2, 110.2);
  assert.equal(b.dl.cariKelas("jarak__tips").length, 0);
  assert.deepEqual(b.dl.cariTag("button").map((x) => x.textContent), ["Ubah titik"]);
  kendali.hapus();
});

test("hapus data: titik dan akurasi dilupakan (penanda menerima null)", () => {
  const { geolokasi, penanda, kendali } = siapkanM5();
  kendali.minta();
  geolokasi.berhasil({ ...PENGGUNA, accuracy: 20 });
  kendali.hapus();
  assert.deepEqual(penanda[penanda.length - 1], [null, null]);
  assert.equal(kendali.adaPosisi(), false);
});
