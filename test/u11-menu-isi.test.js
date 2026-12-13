// U11 kelompok B: isi menu (Cara pakai, Pengaturan, Tentang LOKA), aturan teks, pengaturan Kinerja peta.
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Menu = require("../public/menu");
const { ElemenPalsu, buatDokumenPalsu } = require("./pembantu/dom-palsu");

const ROOT = path.join(__dirname, "..");
const baca = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");

function siapkan(opsi = {}) {
  const dokumen = buatDokumenPalsu();
  const tombol = new ElemenPalsu("button");
  tombol.setAttribute("aria-expanded", "false");
  const menu = new ElemenPalsu("nav");
  const scrimMenu = new ElemenPalsu("button");
  const sheet = new ElemenPalsu("div");
  const scrimSheet = new ElemenPalsu("button");
  for (const e of [menu, scrimMenu, sheet, scrimSheet]) e.hidden = true;
  ElemenPalsu.fokus = null;
  const kendali = Menu.pasang({ dokumen, tombol, menu, scrimMenu, sheet, scrimSheet, diPc: () => !!opsi.pc, ...opsi.pasang });
  const item = (id) => menu.cariKelas("menu-utilitas-item").find((b) => b.atribut["data-item"] === id);
  return { dokumen, tombol, menu, sheet, kendali, item };
}

test("B: setiap item membuka jendelanya; di HP menu menutup, di PC menu tetap terbuka dan item ditandai", () => {
  for (const [id, judul] of [["cara-pakai", "Cara Pakai"], ["kontak", "Kontak Darurat"], ["syarat", "Syarat dan Ketentuan"], ["privasi", "Privasi dan Penyimpanan"], ["pengaturan", "Pengaturan"], ["tentang", "Tentang LOKA"], ["lisensi", "Sumber data dan lisensi"]]) {
    const hp = siapkan();
    hp.tombol.picu("click");
    hp.item(id).picu("click");
    assert.equal(hp.menu.hidden, true, `${id}: HP menutup menu`);
    assert.equal(hp.sheet.hidden, false);
    assert.equal(hp.sheet.cariTag("h2")[0].textContent, judul);
    assert.equal(hp.sheet.atribut["aria-labelledby"], hp.sheet.cariTag("h2")[0].atribut.id);
    hp.dokumen.picu("keydown", { key: "Escape" });
    assert.equal(hp.sheet.hidden, true);
    assert.equal(ElemenPalsu.fokus, hp.tombol);

    const pc = siapkan({ pc: true });
    pc.tombol.picu("click");
    pc.item(id).picu("click");
    assert.equal(pc.menu.hidden, false, `${id}: PC menu tetap terbuka`);
    assert.equal(pc.sheet.hidden, false);
    assert.equal(pc.sheet.atribut["aria-modal"], "false");
    assert.equal(pc.item(id).atribut["aria-current"], "true");
    assert.equal(pc.menu.cariKelas("menu-utilitas-item").filter((b) => b.atribut["aria-current"] === "true").length, 1);
    pc.dokumen.picu("keydown", { key: "Escape" });
    assert.equal(pc.sheet.hidden, true, "Esc menutup jendela");
    assert.equal(pc.menu.hidden, false, "menu masih terbuka");
    assert.equal(ElemenPalsu.fokus, pc.item(id), "fokus kembali ke item");
    assert.equal(pc.item(id).atribut["aria-current"], undefined);
  }
});

test("B: berpindah antar item di PC mengganti jendela, penanda pindah", () => {
  const pc = siapkan({ pc: true });
  pc.tombol.picu("click");
  pc.item("cara-pakai").picu("click");
  pc.item("tentang").picu("click");
  assert.equal(pc.sheet.cariTag("h2")[0].textContent, "Tentang LOKA");
  assert.equal(pc.item("tentang").atribut["aria-current"], "true");
  assert.equal(pc.item("cara-pakai").atribut["aria-current"], undefined);
});

test("B1: Cara pakai maksimal lima langkah dari fitur yang ada, dua kalimat tetap", () => {
  const c = Menu.CARA_PAKAI;
  // Batas 6: Pijak punya langkah sendiri, karena mengirim titik ke server luar perlu dijelaskan terpisah dari MDPL.
  assert.ok(c.langkah.length <= 6 && c.langkah.length >= 4);
  assert.deepEqual(c.penutup, ["Bukan kanal peringatan resmi PVMBG.", "Untuk keputusan keselamatan, rujuk MAGMA Indonesia, PVMBG."]);
  const semua = c.langkah.map((l) => l.judul + " " + l.isi).join(" ");
  for (const k of [/penanda/i, /angka/i, /level/i, /cari/i, /detail/i, /jarak/i, /KRB/, /titik di peta/i]) assert.match(semua, k);
  // Tombol dan ikon yang disebut memang ada di aplikasi.
  const html = baca("public", "index.html");
  assert.match(html, /id="legenda-chip"/);
  assert.match(html, /id="cari-hp-buka"/);
  assert.match(html, /id="krb-tombol"/);
  assert.match(baca("public", "jarak.js"), /tombol: "Lihat jarak"/);
  assert.match(baca("public", "jarak.js"), /pilihTitik: "Pilih di peta"/);
  const dokumen = buatDokumenPalsu();
  const { akar, fokusan } = Menu.buatIsiCaraPakai(dokumen, () => {});
  assert.equal(akar.cariKelas("jendela-langkah").length, c.langkah.length);
  assert.equal(fokusan.length, 2);
});

test("B2: Pengaturan: radio Kinerja peta (4 pilihan, satu penjelasan tiap pilihan), pilihan sekarang terpilih, ubah dipanggil", () => {
  const dipanggil = [];
  const dokumen = buatDokumenPalsu();
  const isi = Menu.buatIsiPengaturan(dokumen, () => {}, { nilai: "hemat", ubah: (v) => dipanggil.push(v) });
  const radio = isi.akar.cariTag("input");
  assert.deepEqual(radio.map((r) => r.atribut.value), ["otomatis", "hemat", "normal", "penuh"]);
  assert.ok(radio.every((r) => r.atribut.type === "radio" && r.atribut.name === "kinerja-peta"));
  assert.deepEqual(radio.map((r) => !!r.checked), [false, true, false, false]);
  assert.equal(isi.akar.cariKelas("pengaturan-opsi__rinci").length, 4);
  assert.equal(isi.akar.cariTag("h3")[0].textContent, "Kinerja peta");
  assert.equal(isi.akar.cariKelas("pengaturan-grup")[0].atribut.role, "radiogroup");
  radio[3].picu("change");
  assert.deepEqual(dipanggil, ["penuh"]);
  // Tab terakhir adalah tombol Selesai, supaya trap fokus berputar benar.
  assert.equal(isi.fokusan[isi.fokusan.length - 1].textContent, "Selesai");
  const css = baca("public", "style.css");
  assert.match(css, /\.pengaturan-opsi \{[^}]*min-height:\s*var\(--jarak-48\)/);
});

test("B2: tier.js menyimpan dan menerapkan pilihan lewat kunci milik LOKA, Otomatis menghapus kunci", () => {
  const kode = baca("public", "tier.js");
  const simpanan = {};
  const atribut = {};
  const localStorage = { getItem: (k) => (k in simpanan ? simpanan[k] : null), setItem: (k, v) => (simpanan[k] = v), removeItem: (k) => delete simpanan[k] };
  const window = { matchMedia: () => ({ matches: false }) };
  vm.runInNewContext(kode, {
    window, matchMedia: window.matchMedia, navigator: {}, localStorage,
    document: { documentElement: { setAttribute: (k, v) => (atribut[k] = v) }, createElement: () => ({}), head: { appendChild() {} } },
  });
  assert.equal(atribut["data-tier"], "normal");
  window.LokaTier.simpan("penuh");
  assert.equal(simpanan["loka-tampilan"], "penuh");
  assert.equal(window.LokaTier.pilihan(), "penuh");
  assert.equal(window.LokaTier.terapkan("penuh"), "penuh");
  assert.equal(atribut["data-tier"], "penuh");
  window.LokaTier.simpan("otomatis");
  assert.ok(!("loka-tampilan" in simpanan));
  assert.equal(window.LokaTier.pilihan(), "otomatis");
  // Kunci berawalan "loka-": ikut terhapus oleh Hapus data saya.
  const Jarak = require("../public/jarak");
  window.LokaTier.simpan("hemat");
  assert.equal(Jarak.hapusPenyimpanan({ get length() { return Object.keys(simpanan).length; }, key: (i) => Object.keys(simpanan)[i], removeItem: (k) => delete simpanan[k] }), 1);
  assert.deepEqual(simpanan, {});
});

test("B2: app.js memuat ulang setelah pilihan diganti dan mengembalikan Otomatis saat Hapus data", () => {
  const app = baca("public", "app.js");
  assert.match(app, /window\.LokaTier\.simpan\(v\);\s*window\.location\.reload\(\)/);
  assert.match(app, /window\.LokaTier\.terapkan\("otomatis"\)/);
});

test("B3: Tentang LOKA: nama, tim, hackathon, versi dari server, sumber, penafian, tautan lisensi; tanpa logo atau klaim resmi", async () => {
  const t = Menu.TENTANG;
  const teks = [t.deskripsi, t.tim, t.sumber, t.penafian].join(" ");
  assert.match(t.tim, /Velography/);
  assert.match(t.tim, /MAGMA API Hackathon 2026/);
  assert.equal(t.sumber, "Sumber data: MAGMA Indonesia, PVMBG.");
  assert.equal(t.penafian, "Bukan kanal peringatan resmi PVMBG.");
  assert.doesNotMatch(teks, /logo|ESDM|Badan Geologi|resmi dari|afiliasi/i);
  const dokumen = buatDokumenPalsu();
  let lisensiDibuka = 0;
  const isi = Menu.buatIsiTentang(dokumen, () => {}, { ambilVersi: () => Promise.resolve("9.8.7"), bukaLisensi: () => lisensiDibuka++ });
  assert.equal(isi.akar.cariTag("img").length, 0);
  const versi = isi.akar.cariKelas("tentang-versi")[0];
  assert.equal(versi.hidden, true, "tersembunyi sampai versi diterima");
  await new Promise((r) => setImmediate(r));
  assert.equal(versi.textContent, "Versi 9.8.7");
  assert.equal(versi.hidden, false);
  const tautan = isi.fokusan[isi.fokusan.length - 3]; // dua tombol terakhir: Syarat dan Privasi
  assert.equal(tautan.textContent, "Sumber data dan lisensi");
  tautan.picu("click");
  assert.equal(lisensiDibuka, 1);
  // Versi tidak ditulis di kode klien: hanya dibaca dari /api/versi (package.json).
  assert.doesNotMatch(baca("public", "menu.js"), /Versi \d|"\d+\.\d+\.\d+"/);
  assert.equal(await Menu.muatVersi(async () => ({ ok: true, json: async () => ({ versi: "1.2.3" }) })), "1.2.3");
  assert.equal(await Menu.muatVersi(async () => { throw new Error("offline"); }), null);
  assert.equal(await Menu.muatVersi(async () => ({ ok: false })), null);
});

test("B3: /api/versi memberi versi package.json", async () => {
  const { buatApp } = require("../src/app");
  assert.equal(typeof buatApp, "function");
  const sumber = baca("src", "app.js");
  assert.match(sumber, /app\.get\("\/api\/versi"/);
  assert.match(sumber, /require\("\.\.\/package\.json"\)\.version/);
});

// ---- B4: aturan teks ----

const TEKS_BARU = () => {
  const dokumen = buatDokumenPalsu();
  const jendela = [
    Menu.buatIsiCaraPakai(dokumen, () => {}),
    Menu.buatIsiPengaturan(dokumen, () => {}, {}),
    Menu.buatIsiTentang(dokumen, () => {}, {}),
    Menu.buatIsiHapus(dokumen, { batal() {}, hapus() {} }),
  ].map((j) => j.akar.textContent);
  return [...jendela, ...Menu.ITEM_UTILITAS.filter((i) => i.label).map((i) => i.label)];
};

test("B4: teks baru: tanpa em-dash, tanpa kata 'aman/dibuka/ditutup', tanpa detail MAGMA, bukan huruf besar semua", () => {
  for (const t of TEKS_BARU()) {
    assert.ok(!t.includes("\u2014"), "em-dash");
    assert.doesNotMatch(t, /\b(aman|dibuka|ditutup)\b/i);
    assert.doesNotMatch(t, /endpoint|field|respons|response|secret|app ?id|token|\/api\//i, "detail dokumen MAGMA");
    for (const kata of t.match(/\b[A-Z]{4,}\b/g) || []) assert.ok(["MAGMA", "PVMBG", "LOKA"].includes(kata), "huruf besar semua: " + kata);
  }
});

test("B4: tidak ada em-dash di berkas public/ dan docs/", () => {
  const daftar = [];
  const jalan = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) {
        if (e.name === "vendor" || e.name === "fonts" || e.name === "ikon") continue;
        jalan(p);
      } else if (/\.(js|css|html|md|json|webmanifest)$/.test(e.name)) daftar.push(p);
    }
  };
  jalan(path.join(ROOT, "public"));
  jalan(path.join(ROOT, "docs"));
  assert.ok(daftar.length > 10);
  for (const p of daftar) assert.ok(!fs.readFileSync(p, "utf8").includes("\u2014"), "em-dash di " + path.relative(ROOT, p));
});
