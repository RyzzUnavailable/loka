// Menu utilitas di PC: jendela "Sumber data dan lisensi" menempel di samping menu, menu tetap terbuka,
// item aktif ditandai. HP tidak berubah. Juga hitungan pusat tooltip di piksel perangkat.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Menu = require("../public/menu");
const Tooltip = require("../public/tooltip");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const css = fs.readFileSync(path.join(__dirname, "..", "public", "style.css"), "utf8").replace(/\r/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
const isiAturan = (selektor) => {
  const aman = selektor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp(`(?:^|[\\s}])${aman}\\s*\\{([^}]*)\\}`).exec(css);
  return m ? m[1] : null;
};

function siapkan(pc) {
  const dokumen = buatDokumenPalsu();
  const tombol = new ElemenPalsu("button");
  const menu = new ElemenPalsu("nav");
  const scrimMenu = new ElemenPalsu("button");
  const sheet = new ElemenPalsu("div");
  const scrimSheet = new ElemenPalsu("button");
  for (const e of [menu, scrimMenu, sheet, scrimSheet]) e.hidden = true;
  sheet.setAttribute("aria-modal", "true");
  tombol.setAttribute("aria-expanded", "false");
  ElemenPalsu.fokus = null;
  Menu.pasang({ dokumen, tombol, menu, scrimMenu, sheet, scrimSheet, diPc: () => pc });
  const item = (id) => menu.cariTag("button").find((b) => b.getAttribute("data-item") === id);
  return { dokumen, tombol, menu, scrimMenu, sheet, scrimSheet, item };
}

test("PC: memilih lisensi membuka jendela, menu TETAP terbuka, item ditandai aria-current", () => {
  const { tombol, menu, scrimMenu, sheet, scrimSheet, item } = siapkan(true);
  tombol.picu("click");
  item("lisensi").picu("click");
  assert.equal(menu.hidden, false, "menu tetap tampil");
  assert.equal(scrimMenu.hidden, false, "scrim menu tetap menangkap ketuk di luar");
  assert.equal(scrimSheet.hidden, true, "tanpa scrim kedua di PC");
  assert.equal(sheet.hidden, false);
  assert.equal(sheet.getAttribute("aria-modal"), "false", "bukan modal: menu di sampingnya tetap bisa dipakai");
  assert.equal(tombol.getAttribute("aria-expanded"), "true");
  assert.equal(item("lisensi").getAttribute("aria-current"), "true");
  assert.ok(item("lisensi").className.split(" ").includes("menu-utilitas-item--aktif"));
  assert.ok(item("lisensi").cariKelas("t-isi-tebal").length === 1, "teks tebal lewat kelas tipografi");
  assert.equal(item("hapus-data").getAttribute("aria-current"), null, "item lain tidak ditandai");
  assert.equal(ElemenPalsu.fokus, sheet.cariKelas("sheet-tutup")[0]);
});

test("PC: 'Hapus data saya' bukan jendela, tidak pernah ditandai, dan menutup jendela bersama menu", () => {
  let dihapus = 0;
  const dokumen = buatDokumenPalsu();
  const [tombol, menu, scrimMenu, sheet, scrimSheet] = ["button", "nav", "button", "div", "button"].map((t) => new ElemenPalsu(t));
  for (const e of [menu, scrimMenu, sheet, scrimSheet]) e.hidden = true;
  Menu.pasang({ dokumen, tombol, menu, scrimMenu, sheet, scrimSheet, diPc: () => true, saatHapusData: () => dihapus++ });
  tombol.picu("click");
  const hapus = menu.cariTag("button").find((b) => b.getAttribute("data-item") === "hapus-data");
  hapus.picu("click");
  assert.equal(hapus.getAttribute("aria-current"), null);
  assert.equal(dihapus, 1);
  assert.equal(menu.hidden, true);

  tombol.picu("click");
  menu.cariTag("button").find((b) => b.getAttribute("data-item") === "lisensi").picu("click");
  const hapus2 = menu.cariTag("button").find((b) => b.getAttribute("data-item") === "hapus-data");
  hapus2.picu("click");
  assert.equal(sheet.hidden, true, "item lain dipilih: jendela tutup");
  assert.equal(menu.hidden, true);
  assert.equal(ElemenPalsu.fokus, tombol, "fokus kembali ke hamburger");
});

test("PC: Esc dan X menutup jendela saja, penanda hilang, fokus kembali ke item menu; Esc kedua menutup menu", () => {
  const { dokumen, tombol, menu, sheet, item } = siapkan(true);
  tombol.picu("click");
  item("lisensi").picu("click");
  dokumen.picu("keydown", { key: "Escape" });
  assert.equal(sheet.hidden, true);
  assert.equal(menu.hidden, false, "menu tetap terbuka");
  assert.equal(item("lisensi").getAttribute("aria-current"), null, "penanda hilang");
  assert.ok(!item("lisensi").className.includes("aktif"));
  assert.equal(ElemenPalsu.fokus, item("lisensi"), "fokus kembali ke item aktif");
  assert.equal(sheet.getAttribute("aria-modal"), "true", "dikembalikan untuk pemakaian berikutnya");

  item("lisensi").picu("click");
  sheet.cariKelas("sheet-tutup")[0].picu("click");
  assert.equal(sheet.hidden, true);
  assert.equal(menu.hidden, false, "X menutup jendela saja");
  assert.equal(ElemenPalsu.fokus, item("lisensi"));

  dokumen.picu("keydown", { key: "Escape" });
  assert.equal(menu.hidden, true);
  assert.equal(ElemenPalsu.fokus, tombol);
});

test("PC: ketuk di luar (scrim menu) dan hamburger menutup menu dan jendela, fokus ke hamburger", () => {
  const { tombol, menu, scrimMenu, sheet, item } = siapkan(true);
  tombol.picu("click");
  item("lisensi").picu("click");
  scrimMenu.picu("click");
  assert.equal(menu.hidden, true);
  assert.equal(sheet.hidden, true);
  assert.equal(ElemenPalsu.fokus, tombol);
  assert.equal(tombol.getAttribute("aria-expanded"), "false");

  tombol.picu("click");
  item("lisensi").picu("click");
  tombol.picu("click");
  assert.equal(menu.hidden, true);
  assert.equal(sheet.hidden, true, "menu ditutup: jendela ikut tutup");
  assert.equal(ElemenPalsu.fokus, tombol);
  tombol.picu("click");
  assert.equal(item("lisensi").getAttribute("aria-current"), null, "menu dibuka lagi tanpa penanda sisa");
});

test("PC: Tab berputar di hamburger, item menu, dan jendela sekaligus", () => {
  const { dokumen, tombol, menu, sheet, item } = siapkan(true);
  tombol.picu("click");
  item("lisensi").picu("click");
  const fokusan = [tombol, ...menu.cariTag("button"), ...sheet.cariKelas("sheet-tutup"), ...sheet.cariKelas("sheet-daftar")];
  ElemenPalsu.fokus = fokusan[fokusan.length - 1];
  let dicegah = 0;
  dokumen.picu("keydown", { key: "Tab", shiftKey: false, preventDefault: () => dicegah++ });
  assert.equal(ElemenPalsu.fokus, tombol);
  assert.equal(dicegah, 1);
});

test("HP: tidak berubah (menu menutup, sheet modal dengan scrim, fokus kembali ke hamburger)", () => {
  const { dokumen, tombol, menu, scrimMenu, sheet, scrimSheet, item } = siapkan(false);
  tombol.picu("click");
  item("lisensi").picu("click");
  assert.equal(menu.hidden, true);
  assert.equal(scrimMenu.hidden, true);
  assert.equal(scrimSheet.hidden, false);
  assert.equal(sheet.getAttribute("aria-modal"), "true");
  assert.equal(menu.cariTag("button").filter((b) => b.getAttribute("aria-current")).length, 0);
  dokumen.picu("keydown", { key: "Escape" });
  assert.equal(sheet.hidden, true);
  assert.equal(ElemenPalsu.fokus, tombol);
});

test("CSS PC: jendela lisensi di kanan menu (16 dari tepinya), sisi atas sejajar menu, di atas panel, tinggi dibatasi", () => {
  const menu = isiAturan(".menu-utilitas");
  const jendela = isiAturan(".sheet-lisensi");
  assert.ok(jendela, "aturan .sheet-lisensi ada");
  const top = /top:\s*([^;]+);/.exec(menu)[1];
  assert.equal(/top:\s*([^;]+);/.exec(jendela)[1], top, "sisi atas sama dengan menu");
  assert.match(jendela, /left:\s*calc\(var\(--jarak-tepi\)\s*\+\s*var\(--lebar-menu\)\s*\+\s*var\(--jarak-16\)\)/);
  assert.match(jendela, /bottom:\s*auto/);
  assert.match(jendela, /z-index:\s*var\(--z-popover\)/, "di atas kartu panel kiri (z-sheet)");
  assert.match(jendela, /max-height:\s*calc\(100%\s*-\s*var\(--jarak-tepi\)\s*-\s*var\(--jarak-56\)\s*-\s*var\(--jarak-16\)\)/, "sampai 16 di atas strip");
  assert.doesNotMatch(jendela, /margin:\s*0 auto/, "tidak di tengah");
  // Aturan hanya hidup di blok media PC yang sudah ada.
  const blokPc = css.slice(css.lastIndexOf("@media (min-width: 1024px) and (hover: hover) and (pointer: fine)"));
  assert.ok(blokPc.includes(".sheet-lisensi {"), "di blok PC");
  assert.match(blokPc, /\[data-tier="hemat"\] \.sheet-lisensi/);
  assert.match(isiAturan(".sheet"), /padding:\s*var\(--jarak-16\)/);
  assert.match(css, /\.scrim-menu\s*\{\s*background:\s*transparent/, "scrim menu tidak terlihat di PC");
});

test("CSS: penanda item aktif (latar zaitun-100 plus blok kiri 4px zaitun-700, tanpa ::before dan tanpa bobot font)", () => {
  const blok = isiAturan('.menu-utilitas-item[aria-current="true"]');
  assert.match(blok, /linear-gradient\(var\(--warna-zaitun-700\),\s*var\(--warna-zaitun-700\)\)\s*left center\s*\/\s*4px/);
  assert.match(blok, /var\(--warna-zaitun-100\)/);
  assert.equal(isiAturan('.menu-utilitas-item[aria-current="true"]::before'), null, ".dapat-ditekan sudah memakai ::before");
  assert.doesNotMatch(blok, /font-weight/);
});

// ---- Tooltip: pusat di piksel perangkat ----

const SKALA = [1, 1.25, 1.5, 2, 0.9, 0.8, 0.75, 0.67, 0.5];
const LEBAR_PECAHAN = [57, 68.359, 93.4, 101, 106.734375, 113.422, 143.1, 171.46875];

test("hitungPosisi: pusat tidak meleset lebih dari 0,5 piksel perangkat, lebar pecahan dan ganjil, semua zoom", () => {
  let terburuk = 0;
  for (const dpr of SKALA) {
    for (const lebar of LEBAR_PECAHAN) {
      for (const kiri of [200, 200.4, 333.37, 517.5, 640.123]) {
        for (const sisi of ["atas", "bawah"]) {
          const kotak = { left: kiri, top: 400, width: 48, height: 48 };
          const p = Tooltip.hitungPosisi(kotak, { width: lebar, height: 32 }, { width: 1600, height: 900 }, sisi, dpr);
          assert.equal(p.sisi, sisi);
          const meleset = Math.abs(p.x + p.width / 2 - (kotak.left + 24)) * dpr;
          terburuk = Math.max(terburuk, meleset);
          assert.ok(meleset <= 0.5 + 1e-6, `dpr ${dpr} lebar ${lebar} kiri ${kiri}: meleset ${meleset} piksel perangkat`);
          assert.ok(p.width >= lebar - 1e-9 && p.width * dpr - lebar * dpr < 2 + 1e-6, "lebar naik paling banyak 2 piksel perangkat");
          const genap = Math.round(p.width * dpr);
          assert.ok(Math.abs(p.width * dpr - genap) < 1e-6 && genap % 2 === 0, "lebar genap di piksel perangkat");
          assert.ok(Math.abs(p.x * dpr - Math.round(p.x * dpr)) < 1e-6, "x tepat di piksel perangkat");
        }
      }
    }
  }
  assert.ok(terburuk <= 0.5 + 1e-6);
});

test("hitungPosisi: sisi kiri dan kanan memusatkan vertikal dengan tinggi pecahan", () => {
  for (const dpr of SKALA) {
    for (const sisi of ["kiri", "kanan"]) {
      const kotak = { left: 400.3, top: 300.7, width: 48, height: 48 };
      const p = Tooltip.hitungPosisi(kotak, { width: 90.2, height: 31.99 }, { width: 1600, height: 900 }, sisi, dpr);
      assert.ok(Math.abs(p.y + p.height / 2 - (kotak.top + 24)) * dpr <= 0.5 + 1e-6, `dpr ${dpr} ${sisi}`);
    }
  }
});

test("hitungPosisi: tanpa dpr sama dengan dpr 1, dan clamp tetap di dalam margin 8 pada zoom pecahan", () => {
  const a = Tooltip.hitungPosisi({ left: 200, top: 400, width: 48, height: 48 }, { width: 120, height: 32 }, { width: 360, height: 800 }, "atas");
  const b = Tooltip.hitungPosisi({ left: 200, top: 400, width: 48, height: 48 }, { width: 120, height: 32 }, { width: 360, height: 800 }, "atas", 1);
  assert.deepEqual(a, b);
  for (const dpr of [0.8, 0.67, 1.25]) {
    const kiri = Tooltip.hitungPosisi({ left: 0, top: 400, width: 48, height: 48 }, { width: 106.7, height: 32 }, { width: 360, height: 800 }, "atas", dpr);
    const kanan = Tooltip.hitungPosisi({ left: 312, top: 400, width: 48, height: 48 }, { width: 106.7, height: 32 }, { width: 360, height: 800 }, "atas", dpr);
    assert.ok(kiri.x >= 8 - 1e-9, `dpr ${dpr}`);
    assert.ok(kanan.x + kanan.width <= 352 + 1e-9, `dpr ${dpr}`);
  }
});
