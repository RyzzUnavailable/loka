// Menu utilitas (popover hamburger) dan sheet "Sumber data dan lisensi", tanpa innerHTML.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Menu = require("../public/menu");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

test("daftar fitur: tiga fitur berurutan, teks persis seperti yang disepakati (untuk bar fitur)", () => {
  assert.deepEqual(
    Menu.DAFTAR_FITUR.map((f) => [f.id, f.nama, f.aktif]),
    [
      ["mdpl", "MDPL", true],
      ["kata-siapa", "Kata Siapa", true],
      ["pijak", "Pijak", true],
    ]
  );
  const [mdpl, kataSiapa, pijak] = Menu.DAFTAR_FITUR;
  assert.equal(mdpl.subjudul, "Mendaki Dengan Perasaan Lega");
  assert.equal(mdpl.deskripsi, "Lega karena tahu, bukan karena dijamin aman.");
  assert.equal(kataSiapa.deskripsi, "Dari kata ke data.");
  assert.equal(pijak.deskripsi, "Bijak sebelum berpijak.");
});

test("item utilitas: tiga kelompok, Kontak Darurat dan Pengaturan dulu, 'Hapus data saya' tidak lagi di menu", () => {
  assert.deepEqual(Menu.ITEM_UTILITAS.map((i) => (i.pemisah ? "pemisah" : [i.id, i.label, i.ikon])), [
    ["kontak", "Kontak Darurat", "telepon"],
    ["pengaturan", "Pengaturan", "pengaturan"],
    "pemisah",
    ["tentang", "Tentang LOKA", "info"],
    ["syarat", "Syarat dan Ketentuan", "daftar"],
    ["privasi", "Privasi dan Penyimpanan", "kunci"],
    ["cara-pakai", "Cara Pakai", "bantuan"],
    ["lisensi", "Sumber data dan lisensi", "dokumen"],
    "pemisah",
  ]);
});

test("buatDaftarUtilitas: <ul> berisi <button> biasa (bukan role menu), ikon SVG, label .t-isi", () => {
  const dokumen = buatDokumenPalsu();
  const dipilih = [];
  const { akar, tombol } = Menu.buatDaftarUtilitas(dokumen, Menu.ITEM_UTILITAS, (id) => dipilih.push(id));

  assert.equal(akar.tag, "ul");
  assert.equal(tombol.length, 7);
  assert.equal(akar.cariKelas("menu-utilitas-pemisah").length, 2, "pemisah antar kelompok");
  const item = tombol[0];
  const akhir = tombol[tombol.length - 1];
  assert.equal(item.tag, "button");
  assert.equal(item.atribut.type, "button");
  assert.ok(akar.semua().every((e) => !("role" in e.atribut) || e.atribut.role === "separator"), "tanpa role menu atau menuitem");

  const svg = item.cariTag("svg")[0];
  assert.equal(svg.ns, "http://www.w3.org/2000/svg");
  assert.equal(svg.atribut["aria-hidden"], "true");
  assert.equal(svg.atribut.width, "24");
  assert.equal(item.cariKelas("menu-utilitas-label")[0].textContent, "Kontak Darurat");
  assert.ok(item.cariKelas("t-isi").length === 1);

  item.picu("click");
  akhir.picu("click");
  assert.deepEqual(dipilih, ["kontak", "lisensi"]);
});

test("buatDaftarUtilitas: pemisah dan nilai di kanan sudah didukung untuk item berikutnya", () => {
  const daftar = [
    { id: "tampilan", label: "Tampilan", ikon: "info", nilai: "Otomatis" },
    { pemisah: true },
    { id: "x", label: "<b>x</b>", ikon: "info" },
  ];
  const { akar, tombol } = Menu.buatDaftarUtilitas(buatDokumenPalsu(), daftar, () => {});
  assert.equal(tombol.length, 2, "pemisah bukan tombol");
  const pemisah = akar.cariKelas("menu-utilitas-pemisah")[0];
  assert.equal(pemisah.atribut.role, "separator");
  const nilai = tombol[0].cariKelas("menu-utilitas-nilai")[0];
  assert.equal(nilai.textContent, "Otomatis");
  assert.ok(nilai.className.includes("t-catatan"));
  assert.equal(tombol[1].cariKelas("menu-utilitas-label")[0].textContent, "<b>x</b>", "teks biasa, tanpa innerHTML");
  assert.equal(akar.cariTag("b").length, 0);
});

// ---- Sheet "Sumber data dan lisensi" ----

test("lisensi: isi diambil dari docs/KOMPONEN.md (nama, versi, lisensi)", () => {
  const komponen = fs.readFileSync(path.join(__dirname, "..", "docs", "KOMPONEN.md"), "utf8");
  const teks = Menu.DAFTAR_LISENSI.map((k) => k.nama + " " + k.rinci).join("\n");
  for (const wajib of ["MAGMA Indonesia, PVMBG", "OpenStreetMap contributors", "ODbL", "Leaflet", "BSD-2-Clause", "Plus Jakarta Sans", "League Spartan", "SIL Open Font License 1.1"]) {
    assert.ok(teks.includes(wajib), `sheet lisensi harus menyebut ${wajib}`);
  }
  // Versi dan lisensi paket sama dengan KOMPONEN.md.
  for (const [nama, versi, lisensi] of [["leaflet", "1.9.4", "BSD-2-Clause"], ["express", "5.3.0", "MIT"], ["dotenv", "18.0.10", "BSD-2-Clause"]]) {
    assert.match(komponen, new RegExp(`\\| ${nama} \\| ${versi.replace(/\./g, "\\.")} \\| ${lisensi} \\|`));
    assert.match(teks, new RegExp(`${nama} ${versi.replace(/\./g, "\\.")}[\\s\\S]*?${lisensi}`, "i"));
  }
  // Jumlah paket turunan sama dengan baris tabel di KOMPONEN.md.
  const bagian = komponen.split("## Dependensi turunan")[1].split("\n## ")[0];
  const baris = bagian.split("\n").filter((b) => /^\| [a-z]/.test(b));
  assert.ok(teks.includes(`${baris.length} paket turunan`), `harus ${baris.length} paket turunan`);
});

test("buatIsiLisensi: judul .t-judul, penafian PVMBG, isi .t-isi dan .t-kecil, tanpa logo", () => {
  let ditutup = 0;
  const { akar, fokusan } = Menu.buatIsiLisensi(buatDokumenPalsu(), Menu.DAFTAR_LISENSI, () => ditutup++);
  const judul = akar.cariTag("h2")[0];
  assert.equal(judul.textContent, "Sumber data dan lisensi");
  assert.equal(judul.atribut.id, "lisensi-judul");
  assert.ok(judul.className.includes("t-judul"));
  assert.equal(akar.cariKelas("lisensi-penafian")[0].textContent, "Bukan kanal peringatan resmi PVMBG");
  assert.equal(akar.cariKelas("lisensi-nama").length, Menu.DAFTAR_LISENSI.length);
  assert.ok(akar.cariKelas("lisensi-nama").every((e) => e.className.includes("t-isi")));
  assert.ok(akar.cariKelas("lisensi-rinci").every((e) => e.className.includes("t-kecil")));
  assert.equal(akar.cariTag("img").length, 0, "tanpa logo");
  assert.doesNotMatch(akar.textContent, /logo|esdm|\baman\b|dibuka|ditutup/i);

  const tutup = akar.cariKelas("sheet-tutup")[0];
  assert.equal(tutup.atribut["aria-label"], "Tutup");
  assert.equal(fokusan[0], tutup);
  tutup.picu("click");
  assert.equal(ditutup, 1);
});

// ---- pasang: perilaku popover dan sheet ----

function siapkan() {
  const dokumen = buatDokumenPalsu();
  const tombol = new ElemenPalsu("button");
  const menu = new ElemenPalsu("nav");
  const scrimMenu = new ElemenPalsu("button");
  const sheet = new ElemenPalsu("div");
  const scrimSheet = new ElemenPalsu("button");
  for (const e of [menu, scrimMenu, sheet, scrimSheet]) e.hidden = true;
  tombol.setAttribute("aria-expanded", "false");
  const kabar = [];
  ElemenPalsu.fokus = null;
  const kendali = Menu.pasang({ dokumen, tombol, menu, scrimMenu, sheet, scrimSheet, saatUbah: (t) => kabar.push(t) });
  return { dokumen, tombol, menu, scrimMenu, sheet, scrimSheet, kabar, kendali };
}

// Item 'Sumber data dan lisensi' (sekarang keempat).
const itemPertama = (menu) => menu.cariKelas("menu-utilitas-item").find((b) => b.atribut["data-item"] === "lisensi");

test("pasang: hamburger membuka, aria-expanded ikut, fokus ke item pertama, lalu X menutup dan fokus kembali", () => {
  const { tombol, menu, scrimMenu } = siapkan();
  tombol.picu("click");
  assert.equal(menu.hidden, false);
  assert.equal(scrimMenu.hidden, false);
  assert.equal(tombol.atribut["aria-expanded"], "true");
  assert.equal(ElemenPalsu.fokus, menu.cariKelas("menu-utilitas-item")[0], "fokus pindah ke item pertama");

  tombol.picu("click");
  assert.equal(menu.hidden, true);
  assert.equal(scrimMenu.hidden, true);
  assert.equal(tombol.atribut["aria-expanded"], "false");
  assert.equal(ElemenPalsu.fokus, tombol, "fokus kembali ke hamburger");
});

test("pasang: membuka berulang kali tidak menumpuk item", () => {
  const { tombol, menu } = siapkan();
  for (let i = 0; i < 5; i++) tombol.picu("click");
  assert.equal(menu.cariKelas("menu-utilitas-item").length, 7);
});

test("pasang: Esc menutup menu dan fokus kembali ke hamburger, tombol lain tidak", () => {
  const { dokumen, tombol, menu } = siapkan();
  tombol.picu("click");
  dokumen.picu("keydown", { key: "a" });
  assert.equal(menu.hidden, false);
  dokumen.picu("keydown", { key: "Escape" });
  assert.equal(menu.hidden, true);
  assert.equal(tombol.atribut["aria-expanded"], "false");
  assert.equal(ElemenPalsu.fokus, tombol);
});

test("pasang: ketuk scrim menutup menu dan fokus kembali ke hamburger", () => {
  const { tombol, menu, scrimMenu, kabar } = siapkan();
  tombol.picu("click");
  ElemenPalsu.fokus = null;
  scrimMenu.picu("click");
  assert.equal(menu.hidden, true);
  assert.equal(scrimMenu.hidden, true);
  assert.equal(ElemenPalsu.fokus, tombol);
  assert.deepEqual(kabar, [true, false]);
});

test("pasang: trap fokus berputar antara hamburger dan item selama menu terbuka", () => {
  const { dokumen, tombol, menu } = siapkan();
  tombol.picu("click");
  const item = menu.cariKelas("menu-kaki__tautan")[0]; // elemen terakhir: tautan di kaki menu
  let dicegah = 0;
  const tab = (shiftKey) => dokumen.picu("keydown", { key: "Tab", shiftKey, preventDefault: () => dicegah++ });

  ElemenPalsu.fokus = item;
  tab(false); // item terakhir -> kembali ke awal (hamburger)
  assert.equal(ElemenPalsu.fokus, tombol);
  tab(true); // Shift+Tab dari hamburger -> item terakhir
  assert.equal(ElemenPalsu.fokus, item);
  assert.equal(dicegah, 2);

  ElemenPalsu.fokus = null; // fokus lepas ke luar (misalnya ke peta): Tab menariknya kembali
  tab(false);
  assert.equal(ElemenPalsu.fokus, tombol);
});

test("pasang: memilih 'Sumber data dan lisensi' menutup menu dan membuka sheet, Esc dan scrim menutup sheet", () => {
  const { dokumen, tombol, menu, sheet, scrimSheet, kabar } = siapkan();
  tombol.picu("click");
  itemPertama(menu).picu("click");
  assert.equal(menu.hidden, true, "memilih item menutup menu");
  assert.equal(tombol.atribut["aria-expanded"], "false");
  assert.equal(sheet.hidden, false);
  assert.equal(scrimSheet.hidden, false);
  assert.equal(sheet.cariTag("h2")[0].textContent, "Sumber data dan lisensi");
  assert.equal(ElemenPalsu.fokus, sheet.cariKelas("sheet-tutup")[0], "fokus ke tombol tutup sheet");

  dokumen.picu("keydown", { key: "Escape" });
  assert.equal(sheet.hidden, true);
  assert.equal(scrimSheet.hidden, true);
  assert.equal(ElemenPalsu.fokus, tombol, "fokus kembali ke hamburger");

  tombol.picu("click");
  itemPertama(menu).picu("click");
  scrimSheet.picu("click");
  assert.equal(sheet.hidden, true);
  assert.equal(ElemenPalsu.fokus, tombol);

  tombol.picu("click");
  itemPertama(menu).picu("click");
  sheet.cariKelas("sheet-tutup")[0].picu("click");
  assert.equal(sheet.hidden, true);
  assert.deepEqual(kabar, [true, false, true, false, true, false]);
});

test("pasang: membuka menu saat sheet terbuka menutup sheet dulu", () => {
  const { tombol, menu, sheet } = siapkan();
  tombol.picu("click");
  itemPertama(menu).picu("click");
  tombol.picu("click");
  assert.equal(sheet.hidden, true);
  assert.equal(menu.hidden, false);
});

// ---- Bar fitur dan sheet Segera (8.6, 8.9) ----

const EM_DASH = String.fromCharCode(0x2014);
const [MDPL, KATA_SIAPA, PIJAK] = Menu.DAFTAR_FITUR;

test("buatIsiSegera: kapital Segera, judul 'LOKA: nama', tagline persis DAFTAR_FITUR, tombol Kembali", () => {
  for (const fitur of [KATA_SIAPA, PIJAK]) {
    let ditutup = 0;
    const { akar, fokusan } = Menu.buatIsiSegera(buatDokumenPalsu(), fitur, () => ditutup++);

    const kapital = akar.cariKelas("segera-kapital")[0];
    assert.equal(kapital.textContent, "Segera");
    assert.ok(kapital.className.includes("t-kapital"));
    const judul = akar.cariTag("h2")[0];
    assert.equal(judul.textContent, "LOKA: " + fitur.nama);
    assert.equal(judul.atribut.id, "segera-judul");
    assert.ok(judul.className.includes("t-judul"));
    const tagline = akar.cariKelas("segera-tagline")[0];
    assert.equal(tagline.textContent, fitur.deskripsi, "tagline identik dengan DAFTAR_FITUR");
    assert.ok(tagline.className.includes("t-isi"));
    assert.equal(akar.cariKelas("segera-catatan").length, 0, "satu kalimat saja (R9)");

    const [tutup, kembali] = fokusan;
    assert.equal(fokusan.length, 2);
    assert.equal(tutup.atribut["aria-label"], "Tutup");
    assert.equal(kembali.textContent, "Kembali ke MDPL");
    assert.equal(kembali.atribut.type, "button");
    for (const k of ["tombol-tegas", "dapat-ditekan", "dapat-ditekan--gelap"]) assert.ok(kembali.className.includes(k), k);
    tutup.picu("click");
    kembali.picu("click");
    assert.equal(ditutup, 2, "X dan Kembali sama-sama menutup");

    assert.ok(!akar.textContent.includes(EM_DASH), "tanpa em-dash");
    assert.doesNotMatch(akar.textContent, /\baman\b|dibuka|ditutup/i);
    assert.equal(akar.cariTag("img").length, 0, "tanpa logo");
    assert.equal(akar.cariTag("svg").length, 1, "hanya ikon X di tombol tutup");
  }
});

test("buatIsiSegera: judul dan nama fitur di HTML bar sama dengan DAFTAR_FITUR", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8");
  const segmen = [...html.matchAll(/<button[^>]*data-fitur="([^"]+)"[^>]*><span class="t-label">([^<]+)<\/span>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(segmen, Menu.DAFTAR_FITUR.map((f) => [f.id, f.nama]));
});

function siapkanBar() {
  // Sheet Segera tetap ada untuk fitur yang belum ada; di sini Pijak ditiru "belum ada" (tes pijak.test.js menguji yang asli).
  Menu.DAFTAR_FITUR.find((x) => x.id === "pijak").aktif = false;
  const dokumen = buatDokumenPalsu();
  const tombol = new ElemenPalsu("button");
  tombol.setAttribute("aria-expanded", "false");
  const menu = new ElemenPalsu("nav");
  const scrimMenu = new ElemenPalsu("button");
  const sheet = new ElemenPalsu("div");
  const scrimSheet = new ElemenPalsu("button");
  const sheetSegera = new ElemenPalsu("div");
  for (const e of [menu, scrimMenu, sheet, scrimSheet, sheetSegera]) e.hidden = true;
  const segmen = Menu.DAFTAR_FITUR.map((f) => {
    const b = new ElemenPalsu("button");
    b.setAttribute("data-fitur", f.id);
    if (f.aktif) b.setAttribute("aria-current", "page");
    return b;
  });
  ElemenPalsu.fokus = null;
  const kendali = Menu.pasang({ dokumen, tombol, menu, scrimMenu, sheet, scrimSheet, sheetSegera, segmenFitur: segmen });
  return { dokumen, tombol, menu, sheet, scrimSheet, sheetSegera, segmen, kendali };
}

test("bar: ketuk MDPL saat aktif tidak membuka apa pun dan tidak memindah fokus", () => {
  const { segmen, sheet, sheetSegera, scrimSheet, menu } = siapkanBar();
  ElemenPalsu.fokus = segmen[0];
  segmen[0].picu("click");
  assert.equal(sheetSegera.hidden, true);
  assert.equal(sheet.hidden, true);
  assert.equal(scrimSheet.hidden, true);
  assert.equal(menu.hidden, true);
  assert.equal(sheetSegera.children.length, 0);
  assert.equal(ElemenPalsu.fokus, segmen[0]);
});

test("bar: ketuk Pijak membuka sheet Segera yang benar, MDPL tetap aktif", () => {
  const { segmen, sheetSegera, scrimSheet, kendali } = siapkanBar();
  for (const [i, fitur] of [[2, PIJAK]]) {
    segmen[i].picu("click");
    assert.equal(sheetSegera.hidden, false);
    assert.equal(scrimSheet.hidden, false);
    assert.equal(sheetSegera.cariTag("h2")[0].textContent, "LOKA: " + fitur.nama);
    assert.equal(sheetSegera.cariKelas("segera-tagline")[0].textContent, fitur.deskripsi);
    assert.equal(sheetSegera.cariKelas("segera-judul").length, 1, "isi tidak menumpuk");
    assert.equal(ElemenPalsu.fokus, sheetSegera.cariKelas("sheet-tutup")[0], "fokus ke tombol tutup");
    assert.equal(segmen[0].atribut["aria-current"], "page", "MDPL tetap aktif");
    assert.ok(!("aria-current" in segmen[i].atribut), "pil aktif tidak pindah");
    kendali.tutupSheet(false);
  }
});

test("sheet Segera: tombol Kembali, X, Esc, dan scrim menutup, fokus kembali ke segmen pembuka", () => {
  const { dokumen, segmen, sheetSegera, scrimSheet } = siapkanBar();
  const tutupLewat = {
    kembali: () => sheetSegera.cariKelas("tombol-tegas")[0].picu("click"),
    x: () => sheetSegera.cariKelas("sheet-tutup")[0].picu("click"),
    esc: () => dokumen.picu("keydown", { key: "Escape" }),
    scrim: () => scrimSheet.picu("click"),
  };
  for (const [cara, tutup] of Object.entries(tutupLewat)) {
    for (const i of [2]) {
      segmen[i].picu("click");
      ElemenPalsu.fokus = sheetSegera.cariKelas("tombol-tegas")[0];
      tutup();
      assert.equal(sheetSegera.hidden, true, `${cara} menutup sheet`);
      assert.equal(scrimSheet.hidden, true, `${cara} menutup scrim`);
      assert.equal(sheetSegera.children.length, 0);
      assert.equal(ElemenPalsu.fokus, segmen[i], `${cara}: fokus kembali ke segmen ${i}`);
    }
  }
});

test("sheet Segera: trap fokus berputar antara X dan Kembali", () => {
  const { dokumen, segmen, sheetSegera } = siapkanBar();
  segmen[2].picu("click");
  const tutup = sheetSegera.cariKelas("sheet-tutup")[0];
  const kembali = sheetSegera.cariKelas("tombol-tegas")[0];
  const tab = (shiftKey) => dokumen.picu("keydown", { key: "Tab", shiftKey, preventDefault() {} });
  tab(true);
  assert.equal(ElemenPalsu.fokus, kembali);
  tab(false);
  assert.equal(ElemenPalsu.fokus, tutup);
  ElemenPalsu.fokus = segmen[0]; // fokus lepas ke bar di belakang scrim: ditarik kembali
  tab(false);
  assert.equal(ElemenPalsu.fokus, tutup);
});

test("sheet Segera dan menu utilitas tidak pernah terbuka bersamaan", () => {
  const { tombol, menu, segmen, sheet, sheetSegera, scrimSheet } = siapkanBar();
  tombol.picu("click");
  assert.equal(menu.hidden, false);
  segmen[2].picu("click");
  assert.equal(menu.hidden, true, "sheet Segera menutup menu");
  assert.equal(tombol.atribut["aria-expanded"], "false");
  assert.equal(sheetSegera.hidden, false);

  tombol.picu("click");
  assert.equal(sheetSegera.hidden, true, "menu menutup sheet Segera");
  assert.equal(scrimSheet.hidden, true);
  assert.equal(menu.hidden, false);

  // Lisensi lalu Segera: hanya satu sheet, fokus lisensi tetap kembali ke hamburger.
  menu.cariKelas("menu-utilitas-item")[0].picu("click");
  assert.equal(sheet.hidden, false);
  segmen[2].picu("click");
  assert.equal(sheet.hidden, true);
  assert.equal(sheetSegera.hidden, false);
});
