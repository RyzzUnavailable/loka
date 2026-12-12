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
      ["kata-siapa", "Kata Siapa", false],
      ["pijak", "Pijak", false],
    ]
  );
  const [mdpl, kataSiapa, pijak] = Menu.DAFTAR_FITUR;
  assert.equal(mdpl.subjudul, "Mendaki Dengan Perasaan Lega");
  assert.equal(mdpl.deskripsi, "Lega karena tahu, bukan karena dijamin aman.");
  assert.equal(kataSiapa.deskripsi, "Dengar kabar soal gunung? Cek data resminya.");
  assert.equal(pijak.deskripsi, "Cek lokasi sebelum kamu menetap.");
});

test("item utilitas: untuk sekarang hanya 'Sumber data dan lisensi'", () => {
  assert.deepEqual(Menu.ITEM_UTILITAS.map((i) => [i.id, i.label, i.ikon]), [["lisensi", "Sumber data dan lisensi", "info"]]);
});

test("buatDaftarUtilitas: <ul> berisi <button> biasa (bukan role menu), ikon SVG, label .t-isi", () => {
  const dokumen = buatDokumenPalsu();
  const dipilih = [];
  const { akar, tombol } = Menu.buatDaftarUtilitas(dokumen, Menu.ITEM_UTILITAS, (id) => dipilih.push(id));

  assert.equal(akar.tag, "ul");
  assert.equal(tombol.length, 1);
  const [item] = tombol;
  assert.equal(item.tag, "button");
  assert.equal(item.atribut.type, "button");
  assert.ok(akar.semua().every((e) => !("role" in e.atribut) || e.atribut.role === "separator"), "tanpa role menu atau menuitem");

  const svg = item.cariTag("svg")[0];
  assert.equal(svg.ns, "http://www.w3.org/2000/svg");
  assert.equal(svg.atribut["aria-hidden"], "true");
  assert.equal(svg.atribut.width, "24");
  assert.equal(item.cariKelas("menu-utilitas-label")[0].textContent, "Sumber data dan lisensi");
  assert.ok(item.cariKelas("t-isi").length === 1);

  item.picu("click");
  assert.deepEqual(dipilih, ["lisensi"]);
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

const itemPertama = (menu) => menu.cariKelas("menu-utilitas-item")[0];

test("pasang: hamburger membuka, aria-expanded ikut, fokus ke item pertama, lalu X menutup dan fokus kembali", () => {
  const { tombol, menu, scrimMenu } = siapkan();
  tombol.picu("click");
  assert.equal(menu.hidden, false);
  assert.equal(scrimMenu.hidden, false);
  assert.equal(tombol.atribut["aria-expanded"], "true");
  assert.equal(ElemenPalsu.fokus, itemPertama(menu), "fokus pindah ke item pertama");

  tombol.picu("click");
  assert.equal(menu.hidden, true);
  assert.equal(scrimMenu.hidden, true);
  assert.equal(tombol.atribut["aria-expanded"], "false");
  assert.equal(ElemenPalsu.fokus, tombol, "fokus kembali ke hamburger");
});

test("pasang: membuka berulang kali tidak menumpuk item", () => {
  const { tombol, menu } = siapkan();
  for (let i = 0; i < 5; i++) tombol.picu("click");
  assert.equal(menu.cariKelas("menu-utilitas-item").length, 1);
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
  const item = itemPertama(menu);
  let dicegah = 0;
  const tab = (shiftKey) => dokumen.picu("keydown", { key: "Tab", shiftKey, preventDefault: () => dicegah++ });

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
