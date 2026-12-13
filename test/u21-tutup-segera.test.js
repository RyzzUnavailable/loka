// U21: menutup sheet Segera mengembalikan alamat ke /mdpl dan menyorot MDPL. Tanpa jaringan.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Menu = require("../public/menu");

const baca = (n) => fs.readFileSync(path.join(__dirname, "..", "public", n), "utf8");
const IDS = ["mdpl", "kata-siapa", "pijak"];

test("rencanaTutupSegera: dari fitur Segera alamat diganti ke /mdpl", () => {
  for (const jalur of ["/kata-siapa", "/pijak", "/"]) {
    assert.deepEqual(Menu.rencanaTutupSegera(jalur), { id: "mdpl", jalur: "/mdpl", ganti: true }, jalur);
  }
});

test("rencanaTutupSegera: sudah di /mdpl tidak mengganti apa pun", () => {
  assert.deepEqual(Menu.rencanaTutupSegera("/mdpl"), { id: "mdpl", jalur: "/mdpl", ganti: false });
});

test("statusSegmen: tepat satu segmen disorot", () => {
  for (const id of IDS) {
    const s = Menu.statusSegmen(id, IDS);
    assert.equal(s.length, 3);
    assert.deepEqual(s.filter((x) => x.aktif).map((x) => x.id), [id]);
  }
  assert.deepEqual(Menu.statusSegmen("mdpl", IDS), [
    { id: "mdpl", aktif: true }, { id: "kata-siapa", aktif: false }, { id: "pijak", aktif: false },
  ]);
});

test("semua cara tutup sheet Segera lewat satu titik: tutupSheet di menu.js", () => {
  const js = baca("menu.js");
  // X dan Kembali ke MDPL: callback tutup yang diberikan ke buatIsiSegera.
  assert.match(kodeMenuTutup(), /if \(!saya \|\| saya\.wadah !== sheetKataSiapa\) return tutupSheet\(true\);/);
  assert.match(js, /buatIsiSegera\(dokumen, fitur, \(\) => tutupSheet\(true\)\)/);
  assert.match(js, /tombolTutup = buatTombolTutup\(dokumen, tutup\)/);
  assert.match(js, /kembali\.addEventListener\("click", tutupSheet\b|kembali\.addEventListener\("click", tutup\)/);
  // Scrim dan Esc.
  assert.match(js, /scrimSheet\.addEventListener\("click", \(\) => tutupSheet\(true\)\)/);
  assert.match(js, /if \(sheetTerbuka\(\)\) tutupKataSiapa\(\)/);
  // Hanya satu tempat yang mengabari app.js.
  assert.equal([...js.matchAll(/saatTutupSegera\(\)/g)].length, 1);
  assert.match(js, /if \(segera && !gantiSegera && saatTutupSegera\) saatTutupSegera\(\)/);
});

test("app.js: callback tutup memakai replaceState, bukan pushState, dan popstate tidak mengganti alamat", () => {
  const js = baca("app.js");
  assert.match(js, /saatTutupSegera: \(\) => selaraskanSetelahTutupSegera\(\)/);
  assert.equal([...js.matchAll(/history\.replaceState\(/g)].length, 1);
  assert.match(js, /replaceState\(\{ fitur: rencana\.id \}, "", rencana\.jalur\)/);
  assert.match(js, /rencana\.ganti && !dariRiwayat/);
  // terapkanRute (dipakai popstate) menandai dariRiwayat selama menutup atau membuka sheet.
  assert.match(js, /dariRiwayat = true;[\s\S]*?finally \{\s*dariRiwayat = false;/);
  assert.match(js, /addEventListener\("popstate", \(\) => terapkanRute\(/);
  // Ketuk segmen: alamat didorong sebelum sheet MDPL ditutup, supaya tidak ada riwayat ganda.
  assert.ok(js.indexOf("history.pushState") < js.indexOf('if (id === "mdpl") kendaliMenu.tutupSheet(false);', js.indexOf("history.pushState")));
});

test("sheet diganti sesama sheet Segera tidak mengabari penutupan", () => {
  const js = baca("menu.js");
  assert.match(js, /tutupSheet\(false, segera\)/);
  assert.match(js, /asal, false, true\)/);
});

function kodeMenuTutup() {
  return require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "public", "menu.js"), "utf8");
}
