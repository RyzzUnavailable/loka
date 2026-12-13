// R14: menu tiga kelompok, Kontak Darurat, Syarat, Privasi, dan penjelasan sebelum izin lokasi.
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Menu = require("../public/menu");
const Jarak = require("../public/jarak");
const SW = require("../public/sw");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const ROOT = path.join(__dirname, "..");
const TERLARANG = /\u2014|\b(aman|bahaya|hoaks|palsu|asli|dibuka|ditutup|zona|radius)\b/i;

test("R14: kaki menu: tautan GitHub, keterangan pembuat, logo tersembunyi sampai termuat, dilepas bila tidak ada", () => {
  const { akar, fokusan } = Menu.buatKakiMenu(buatDokumenPalsu());
  const a = akar.cariTag("a")[0];
  assert.equal(a.atribut.href, "https://github.com/RyzzUnavailable/loka");
  assert.equal(a.atribut.rel, "noopener");
  assert.equal(a.atribut["aria-label"], "GitHub loka");
  assert.equal(a.atribut["data-tip"], "GitHub loka");
  assert.equal(a.textContent, "GitHub", "ikon dan tulisan dalam satu tautan");
  assert.equal(a.cariKelas("menu-kaki__label")[0].className, "menu-kaki__label t-isi", "gaya teks sama dengan item menu");
  assert.equal(a.cariKelas("menu-kaki__ikon").length, 1, "kelas sendiri, tidak ikut disembunyikan di layar pendek");
  assert.equal(a.cariKelas("menu-kaki__ikon")[0].atribut["aria-hidden"], "true");
  assert.ok(SW.ASET_SHELL.includes("/ikon/mark-github.svg"));
  assert.deepEqual(fokusan, [a]);
  assert.match(akar.textContent, /Tim Velography, Politeknik Sinar Mas Berau Coal\. Bukan layanan resmi PVMBG, Badan Geologi, atau Kementerian ESDM\./);
  const logo = akar.cariTag("img")[0];
  assert.equal(logo.alt, "Politeknik Sinar Mas Berau Coal");
  const wadah = akar.cariKelas("menu-kaki__logo-wadah")[0];
  assert.equal(wadah.hidden, true);
  logo.picu("error");
  assert.equal(logo.src, "/assets/logo-kampus.svg");
  const baris = akar.cariKelas("menu-kaki__baris")[0];
  wadah.parentNode = { removeChild: (a) => baris.removeChild(a) };
  logo.picu("error");
  assert.equal(akar.cariTag("img").length, 0, "tanpa placeholder");
});

test("R14: berkas logo ada, kecil, masuk ASET_SHELL, dan satu-satunya gambar di public/assets", () => {
  const berkas = path.join(ROOT, "public", "assets", "logo-kampus.png");
  assert.ok(fs.statSync(berkas).size <= 100 * 1024);
  assert.deepEqual(fs.readdirSync(path.join(ROOT, "public", "assets")), ["logo-kampus.png"]);
  assert.ok(SW.ASET_SHELL.includes("/assets/logo-kampus.png"));
});

test("R14: Kontak Darurat: tujuh tautan tel:, kalimat pengantar, tanpa tautan lain", () => {
  const { akar, fokusan } = Menu.buatIsiKontak(buatDokumenPalsu(), () => {});
  const tautan = akar.cariTag("a");
  assert.deepEqual(tautan.map((a) => a.atribut.href), ["112", "117", "115", "118", "119", "110", "113"].map((n) => "tel:" + n));
  assert.ok(tautan.every((a) => fokusan.includes(a)));
  assert.match(akar.textContent, /Nomor layanan umum\. Bukan kanal peringatan resmi PVMBG\./);
  assert.deepEqual(akar.cariKelas("kontak-kelompok__label").map((e) => e.textContent), ["Darurat umum", "Bencana dan pencarian", "Kesehatan, polisi, pemadam"]);
  assert.deepEqual(akar.cariKelas("kontak-nomor").map((a) => a.atribut["aria-label"]), ["Ambulans 118", "Ambulans 119"]);
});

test("R14: teks baru tanpa em-dash dan tanpa kata terlarang", () => {
  const d = buatDokumenPalsu();
  const semua = [
    Menu.buatIsiKontak(d, () => {}).akar,
    Menu.buatIsiTeks(d, "syarat-judul", Menu.SYARAT, () => {}).akar,
    Menu.buatIsiTeks(d, "privasi-judul", Menu.PRIVASI, () => {}, { hapus() {} }).akar,
    Menu.buatIsiLokasi(d, { nanti() {}, izinkan() {} }).akar,
    Menu.buatKakiMenu(d).akar,
  ].map((a) => a.textContent).concat(Menu.ITEM_UTILITAS.map((i) => i.label || ""), Jarak.TEKS.ditunda);
  for (const t of semua) assert.doesNotMatch(t, TERLARANG);
  assert.match(JSON.stringify(Menu.SYARAT), /13 Desember 2026/);
});

test("R14: Privasi menyebut semua kunci penyimpanan yang ditulis kode, dan batas cache tile sama dengan sw.js", () => {
  const teks = JSON.stringify(Menu.PRIVASI);
  const kode = ["jarak.js", "tier.js"].map((f) => fs.readFileSync(path.join(ROOT, "public", f), "utf8")).join("");
  assert.deepEqual([...new Set(kode.match(/"loka-[a-z-]+"|'loka-[a-z-]+'/g).map((k) => k.slice(1, -1)))].sort(), ["loka-tampilan", "loka-titik-manual"]);
  assert.match(teks, new RegExp("paling banyak " + SW.TILE_MAKS + " potongan"));
  for (const f of fs.readdirSync(path.join(ROOT, "public")).filter((f) => f.endsWith(".js"))) {
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, "public", f), "utf8"), /document\.cookie|indexedDB|sendBeacon/, f);
  }
});

// ---- Penjelasan sebelum izin lokasi ----

function siapkan() {
  const panggilan = [];
  const tanya = [];
  let ditunda = 0;
  const kendali = Jarak.buatPengendali({
    geolokasi: { getCurrentPosition: (ok, gagal) => panggilan.push({ ok, gagal }) },
    mintaPersetujuan: (p) => tanya.push(p),
    saatDitunda: () => ditunda++,
  });
  return { kendali, panggilan, tanya, ditunda: () => ditunda };
}

test("R14 lokasi: setuju baru memanggil geolokasi, dan tidak ditanya lagi dalam sesi yang sama", () => {
  const s = siapkan();
  s.kendali.minta();
  assert.equal(s.tanya.length, 1);
  assert.equal(s.panggilan.length, 0, "belum memanggil browser");
  s.kendali.minta();
  assert.equal(s.tanya.length, 1, "tidak menumpuk dialog");
  s.tanya[0].izinkan();
  assert.equal(s.panggilan.length, 1);
  s.panggilan[0].gagal({ code: 1 });
  s.kendali.minta();
  assert.equal(s.tanya.length, 1, "Coba lagi langsung ke browser");
  assert.equal(s.panggilan.length, 2);
});

test("R14 lokasi: Nanti saja tidak memanggil apa pun; Lokasiku menawarkan titik manual", () => {
  const s = siapkan();
  s.kendali.lokasiku();
  s.tanya[0].nanti();
  assert.equal(s.panggilan.length, 0);
  assert.equal(s.ditunda(), 1);
  assert.equal(s.kendali.keadaan(), "ditunda");
  s.kendali.minta();
  assert.equal(s.tanya.length, 2, "belum setuju: penjelasan muncul lagi saat diminta lagi");
});

test("R14 lokasi: izin sudah granted tidak memunculkan penjelasan; Hapus data saya mengulang penjelasan", async () => {
  const s = siapkan();
  await s.kendali.mulaiOtomatis({ query: async () => ({ state: "granted" }) });
  assert.equal(s.tanya.length, 0);
  assert.equal(s.panggilan.length, 1);
  s.kendali.hapus();
  s.kendali.minta();
  assert.equal(s.tanya.length, 1);
});

test("R14 dialog lokasi: fokus, Esc, dan ketuk latar sama dengan Nanti saja; Izinkan memanggil sekali", () => {
  const dokumen = buatDokumenPalsu();
  const [tombol, menu, scrimMenu, sheet, scrimSheet, dialogHapus, scrimDialog] = ["button", "nav", "button", "div", "button", "div", "button"].map((t) => new ElemenPalsu(t));
  for (const e of [menu, scrimMenu, sheet, scrimSheet, dialogHapus, scrimDialog]) e.hidden = true;
  const kendali = Menu.pasang({ dokumen, tombol, menu, scrimMenu, sheet, scrimSheet, dialogHapus, scrimDialog });
  const hasil = { izinkan: 0, nanti: 0 };
  const buka = () => kendali.tanyaLokasi({ izinkan: () => hasil.izinkan++, nanti: () => hasil.nanti++ });
  buka();
  assert.equal(dialogHapus.hidden, false);
  assert.equal(dialogHapus.getAttribute("aria-labelledby"), "lokasi-judul");
  assert.equal(dialogHapus.getAttribute("aria-describedby"), "lokasi-isi");
  const [nanti] = dialogHapus.cariTag("button");
  assert.equal(nanti.textContent, "Nanti saja");
  assert.equal(ElemenPalsu.fokus, nanti);
  let dihentikan = 0;
  dokumen.picu("keydown", { key: "Escape", stopImmediatePropagation: () => dihentikan++ });
  assert.equal(dialogHapus.hidden, true);
  assert.equal(dihentikan, 1);
  buka();
  scrimDialog.picu("click");
  assert.deepEqual(hasil, { izinkan: 0, nanti: 2 });
  buka();
  dialogHapus.cariTag("button")[1].picu("click");
  assert.deepEqual(hasil, { izinkan: 1, nanti: 2 });
});
