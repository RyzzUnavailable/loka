// Menu fitur: tiga fitur, hanya MDPL yang aktif, tanpa innerHTML.

const test = require("node:test");
const assert = require("node:assert/strict");
const Menu = require("../public/menu");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

test("daftar menu: tiga fitur berurutan, teks persis seperti yang disepakati", () => {
  assert.deepEqual(
    Menu.DAFTAR_MENU.map((f) => [f.id, f.nama, f.aktif]),
    [
      ["mdpl", "MDPL", true],
      ["kata-siapa", "Kata Siapa", false],
      ["pijak", "Pijak", false],
    ]
  );
  const [mdpl, kataSiapa, pijak] = Menu.DAFTAR_MENU;
  assert.equal(mdpl.subjudul, "Mendaki Dengan Perasaan Lega");
  assert.equal(mdpl.deskripsi, "Lega karena tahu, bukan karena dijamin aman.");
  assert.equal(kataSiapa.deskripsi, "Dengar kabar soal gunung? Cek data resminya.");
  assert.equal(pijak.deskripsi, "Cek lokasi sebelum kamu menetap.");
});

test("buatMenu: MDPL bisa diketuk, dua lainnya berlabel Segera dan tidak memanggil apa pun", () => {
  const dokumen = buatDokumenPalsu();
  const dipilih = [];
  const isi = Menu.buatMenu(dokumen, Menu.DAFTAR_MENU, (id) => dipilih.push(id));
  const kartu = isi.cariKelas("menu-kartu");

  assert.equal(kartu.length, 3);
  assert.deepEqual(kartu.map((k) => k.atribut["data-fitur"]), ["mdpl", "kata-siapa", "pijak"]);

  // Label "Segera" hanya di dua fitur yang belum jadi.
  const segera = isi.cariKelas("chip-segera");
  assert.equal(segera.length, 2);
  assert.ok(segera.every((s) => s.textContent === "Segera"));
  assert.equal(kartu[0].cariKelas("chip-segera").length, 0);
  assert.equal(kartu[0].atribut["aria-disabled"], undefined);
  assert.equal(kartu[1].atribut["aria-disabled"], "true");
  assert.equal(kartu[2].atribut["aria-disabled"], "true");

  for (const k of kartu) k.picu("click");
  assert.deepEqual(dipilih, ["mdpl"], "hanya MDPL yang memanggil pilih");
});

test("buatMenu: judul berid menu-judul dan semua kartu bertipe button", () => {
  const isi = Menu.buatMenu(buatDokumenPalsu(), Menu.DAFTAR_MENU, () => {});
  assert.equal(isi.cariTag("h2")[0].atribut.id, "menu-judul");
  assert.ok(isi.cariTag("button").every((b) => b.atribut.type === "button"));
});

test("buatMenu: tombol tutup ada di kepala bersama judul, berlabel, dan memanggil tutup", () => {
  let ditutup = 0;
  const isi = Menu.buatMenu(buatDokumenPalsu(), Menu.DAFTAR_MENU, () => {}, () => ditutup++);
  const kepala = isi.cariKelas("sheet-kepala")[0];
  const tombol = kepala.cariKelas("sheet-tutup")[0];

  assert.ok(kepala.cariTag("h2").length === 1, "judul dan tombol tutup satu baris");
  assert.equal(tombol.atribut["aria-label"], "Tutup menu");
  assert.equal(tombol.atribut.type, "button");
  assert.equal(isi.cariKelas("menu-kartu").length, 3, "tombol tutup bukan kartu fitur");
  tombol.picu("click");
  assert.equal(ditutup, 1);
});

test("buatMenu: teks fitur ditulis sebagai teks biasa (tanpa innerHTML)", () => {
  const jahat = [{ id: "x", nama: "<img src=x onerror=alert(1)>", subjudul: "<b>tebal</b>", deskripsi: "a & b", aktif: false }];
  const isi = Menu.buatMenu(buatDokumenPalsu(), jahat, () => {});

  assert.equal(isi.cariKelas("menu-nama")[0].textContent, "<img src=x onerror=alert(1)>");
  assert.equal(isi.cariTag("img").length, 0);
});

// ---- pasang: buka dan tutup sheet ----

function siapkan() {
  const dokumen = buatDokumenPalsu();
  const tombol = new ElemenPalsu("button");
  const sheet = new ElemenPalsu("div");
  const tirai = new ElemenPalsu("button");
  sheet.hidden = true;
  tirai.hidden = true;
  tombol.setAttribute("aria-expanded", "false");
  const dipilih = [];
  const kendali = Menu.pasang({ dokumen, tombol, sheet, tirai, daftar: Menu.DAFTAR_MENU, pilih: (id) => dipilih.push(id) });
  return { dokumen, tombol, sheet, tirai, dipilih, kendali };
}

test("pasang: awalnya tertutup, tombol membuka lalu menutup, aria-expanded ikut berubah", () => {
  const { tombol, sheet, tirai } = siapkan();
  assert.equal(sheet.hidden, true);

  tombol.picu("click");
  assert.equal(sheet.hidden, false);
  assert.equal(tirai.hidden, false);
  assert.equal(tombol.atribut["aria-expanded"], "true");
  assert.equal(sheet.cariKelas("menu-kartu").length, 3);
  assert.equal(ElemenPalsu.fokus, sheet.cariKelas("menu-kartu")[0], "fokus pindah ke kartu pertama");

  tombol.picu("click");
  assert.equal(sheet.hidden, true);
  assert.equal(tirai.hidden, true);
  assert.equal(tombol.atribut["aria-expanded"], "false");
  assert.equal(ElemenPalsu.fokus, tombol, "fokus kembali ke tombol");
});

test("pasang: membuka dua kali tidak menumpuk isi menu", () => {
  const { tombol, sheet } = siapkan();
  tombol.picu("click");
  tombol.picu("click");
  tombol.picu("click");
  assert.equal(sheet.cariKelas("menu-kartu").length, 3);
});

test("pasang: Escape dan ketuk di luar menutup, tombol lain tidak", () => {
  const { dokumen, tombol, sheet, tirai } = siapkan();

  tombol.picu("click");
  dokumen.picu("keydown", { key: "a" });
  assert.equal(sheet.hidden, false, "tombol selain Escape tidak menutup");
  dokumen.picu("keydown", { key: "Escape" });
  assert.equal(sheet.hidden, true);

  tombol.picu("click");
  tirai.picu("click");
  assert.equal(sheet.hidden, true);
  assert.equal(tirai.hidden, true);
});

test("pasang: tombol tutup di sheet menutup menu, dan saatUbah dikabari tiap buka dan tutup", () => {
  const dokumen = buatDokumenPalsu();
  const tombol = new ElemenPalsu("button");
  const sheet = new ElemenPalsu("div");
  const tirai = new ElemenPalsu("button");
  sheet.hidden = true;
  tirai.hidden = true;
  const kabar = [];
  Menu.pasang({ dokumen, tombol, sheet, tirai, daftar: Menu.DAFTAR_MENU, saatUbah: (t) => kabar.push(t) });

  tombol.picu("click");
  sheet.cariKelas("sheet-tutup")[0].picu("click");
  assert.equal(sheet.hidden, true);
  assert.equal(ElemenPalsu.fokus, tombol, "fokus kembali ke tombol Menu");

  tombol.picu("click");
  dokumen.picu("keydown", { key: "Escape" });
  tombol.picu("click");
  tirai.picu("click");
  assert.deepEqual(kabar, [true, false, true, false, true, false]);
});

test("pasang: memilih MDPL memanggil pilih dan menutup menu, fitur Segera tidak berefek", () => {
  const { tombol, sheet, dipilih } = siapkan();
  tombol.picu("click");
  const [mdpl, kataSiapa] = sheet.cariKelas("menu-kartu");

  kataSiapa.picu("click");
  assert.equal(sheet.hidden, false, "menu tetap terbuka");
  assert.deepEqual(dipilih, []);

  mdpl.picu("click");
  assert.deepEqual(dipilih, ["mdpl"]);
  assert.equal(sheet.hidden, true);
});
