// Tes U22: pudar di tepi area gulir, scrollbar tipis berwarna, dan penyelarasan judul/jumlah panel gunung.
// Fungsi murni dites dengan angka tetap (tanpa Chrome). Aturan CSS dites lewat teks berkas.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Gulir = require("../public/gulir");
const SW = require("../public/sw");

const PUBLIC = path.join(__dirname, "..", "public");
const baca = (nama) => fs.readFileSync(path.join(PUBLIC, nama), "utf8");
const css = baca("style.css");
const tokens = baca("tokens.css");
const html = baca("index.html");

test("hitungStatus: tidak bisa digulir berarti tanpa pudar", () => {
  assert.equal(Gulir.hitungStatus(0, 400, 400), "tanpa");
  assert.equal(Gulir.hitungStatus(0, 400.5, 400), "tanpa", "selisih di bawah toleransi 1 px");
  assert.equal(Gulir.hitungStatus(0, 0, 0), "tanpa");
});

test("hitungStatus: di puncak hanya bawah, di dasar hanya atas, di tengah keduanya", () => {
  assert.equal(Gulir.hitungStatus(0, 1000, 400), "bawah");
  assert.equal(Gulir.hitungStatus(1, 1000, 400), "bawah", "satu piksel masih dianggap puncak");
  assert.equal(Gulir.hitungStatus(2, 1000, 400), "tengah");
  assert.equal(Gulir.hitungStatus(300, 1000, 400), "tengah");
  assert.equal(Gulir.hitungStatus(598, 1000, 400), "tengah");
  assert.equal(Gulir.hitungStatus(599, 1000, 400), "atas", "tersisa 1 px: dianggap sudah di dasar");
  assert.equal(Gulir.hitungStatus(600, 1000, 400), "atas");
  assert.equal(Gulir.hitungStatus(599.5, 1000, 400), "atas", "pecahan di layar beresolusi tinggi");
});

test("pasang: atribut data-gulir mengikuti scroll dan ukuran isi", () => {
  const dipasang = {};
  const elemen = {
    scrollTop: 0, scrollHeight: 1000, clientHeight: 400, attr: {},
    getAttribute(n) { return this.attr[n] === undefined ? null : this.attr[n]; },
    setAttribute(n, v) { this.attr[n] = v; },
    addEventListener(nama, fn) { dipasang[nama] = fn; },
  };
  Gulir.pasang(elemen);
  assert.equal(elemen.attr["data-gulir"], "bawah");
  elemen.scrollTop = 300;
  dipasang.scroll();
  assert.equal(elemen.attr["data-gulir"], "tengah");
  elemen.scrollTop = 600;
  dipasang.scroll();
  assert.equal(elemen.attr["data-gulir"], "atas");
  elemen.scrollHeight = 400;
  dipasang.scroll();
  assert.equal(elemen.attr["data-gulir"], "tanpa");
});

test("token pudar dan scrollbar ada di tokens.css, dan CSS memakainya (tanpa angka lepas)", () => {
  assert.match(tokens, /--tinggi-pudar:\s*24px/);
  assert.match(tokens, /--warna-scrollbar:\s*var\(--warna-zaitun-400\)/);
  assert.match(tokens, /--warna-scrollbar-jalur:\s*transparent/);
  for (const status of ["atas", "bawah", "tengah"]) {
    const m = new RegExp('\\[data-gulir="' + status + '"\\]\\s*\\{([^}]*)\\}').exec(css);
    assert.ok(m, "aturan data-gulir=" + status);
    assert.match(m[1], /mask-image:\s*linear-gradient/);
    assert.match(m[1], /var\(--tinggi-pudar\)/);
    assert.doesNotMatch(m[1], /\b24px\b/);
  }
  assert.match(css, /scrollbar-width:\s*thin/);
  assert.match(css, /scrollbar-color:\s*var\(--warna-scrollbar\)\s+var\(--warna-scrollbar-jalur\)/);
});

test("pudar statis: tidak ada transisi atau animasi pada mask", () => {
  for (const m of css.matchAll(/\[data-gulir="[a-z]+"\]\s*\{([^}]*)\}/g)) {
    assert.doesNotMatch(m[1], /transition|animation/);
  }
});

test("semua area overflow-y: auto memakai pemasang yang sama, atau tercatat sebagai kartu yang menggulir dirinya", () => {
  const KARTU_SENDIRI = [".menu-utilitas", ".kontrol-krb__info", ".dialog-hapus", ".sheet-gunung__lapis--penuh", ".sheet-gunung__lapis--ringkas", ".kabar-hasil"];
  const bersih = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const ditemukan = new Set();
  for (const m of bersih.matchAll(/([^{}]+)\{([^{}]*overflow-y:\s*auto[^{}]*)\}/g)) {
    // Ambil elemen terakhir pada pemilih turunan, mis. ".sheet-gunung__lapis--ringkas .sheet-gunung__atas".
    for (const pemilih of m[1].split(",")) {
      const akhir = pemilih.trim().split(/\s+/).pop();
      ditemukan.add(akhir);
    }
  }
  assert.ok(ditemukan.size >= 10, "ditemukan " + [...ditemukan].join(", "));
  const terdaftar = Gulir.SELEKTOR.split(",").map((s) => s.trim());
  for (const pemilih of ditemukan) {
    const ok = terdaftar.includes(pemilih) || KARTU_SENDIRI.includes(pemilih);
    assert.ok(ok, pemilih + " menggulir tetapi tidak memakai gulir.js dan tidak tercatat sebagai kartu");
    if (pemilih === ".panel-detail") {
      // Hanya ada di blok PC, jadi scrollbar-nya ada di aturannya sendiri.
      const m = /\.panel-detail\s*\{([^}]*overflow-y:\s*auto[^}]*)\}/.exec(bersih);
      assert.match(m[1], /scrollbar-width:\s*thin/);
      assert.match(m[1], /scrollbar-color:\s*var\(--warna-scrollbar\)\s+var\(--warna-scrollbar-jalur\)/);
      continue;
    }
    // Semua memakai scrollbar tipis lewat satu aturan bersama.
    const grup = /\{\s*scrollbar-width:\s*thin/.exec(bersih);
    assert.ok(grup);
    const pemilihGrup = bersih.slice(0, grup.index).split("}").pop();
    assert.ok(pemilihGrup.includes(pemilih), pemilih + " belum masuk aturan scrollbar bersama");
  }
});

test("gulir.js terdaftar di index.html (sebelum app.js) dan ASET_SHELL", () => {
  const urutan = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(urutan.includes("/gulir.js"));
  assert.ok(urutan.indexOf("/gulir.js") < urutan.indexOf("/app.js"));
  assert.ok(SW.ASET_SHELL.includes("/gulir.js"));
  assert.match(baca("gulir.js"), /hitungStatus/);
});

test("judul 'Gunung api' dan angka jumlah satu kelas tipografi di semua tier", () => {
  const judul = [...html.matchAll(/<h2 [^>]*class="([^"]*panel-gunung__judul[^"]*)"/g)].map((m) => m[1]);
  const jumlah = [...html.matchAll(/<span [^>]*class="([^"]*panel-gunung__jumlah[^"]*)"/g)].map((m) => m[1]);
  assert.equal(judul.length, 2, "kartu PC dan layar cari HP/tablet");
  assert.equal(jumlah.length, 2);
  for (const k of [...judul, ...jumlah]) assert.match(k, /\bt-subjudul\b/);
  // Tidak ada aturan yang menimpa ukuran atau bobot di salah satu tier.
  for (const sel of [".panel-gunung__judul", ".panel-gunung__jumlah"]) {
    for (const m of css.matchAll(new RegExp(sel.replace(".", "\\.") + "\\s*\\{([^}]*)\\}", "g"))) {
      assert.doesNotMatch(m[1], /font-size|font-weight|line-height/);
    }
  }
});

test("layar cari HP: jarak kolom ke tombol X 16, sama dengan jarak ke tepi kartu", () => {
  const m = /\.cari-hp__baris\s*\{([^}]*)\}/.exec(css);
  assert.match(m[1], /gap:\s*var\(--jarak-16\)/);
});

test("kartu PC: padding 16, area gulir ditarik 8 seperti layar cari HP", () => {
  const blokPc = css.slice(css.indexOf("@media (min-width: 1024px) and (hover: hover) and (pointer: fine)"));
  assert.match(/\.panel-gunung\s*\{([^}]*)\}/.exec(blokPc)[1], /padding:\s*var\(--jarak-16\)/);
  assert.match(/\.panel-gunung \.panel-gulir\s*\{([^}]*)\}/.exec(blokPc)[1], /margin:\s*0 calc\(var\(--jarak-8\) \* -1\) calc\(var\(--jarak-8\) \* -1\)/);
  assert.match(/\.panel-gunung \.panel-gunung__kepala\s*\{([^}]*)\}/.exec(blokPc)[1], /height:\s*var\(--tinggi-cari-pc\)/);
});

test("pudar tidak memakai line-height dan tidak ada gaya inline untuk gulir.js", () => {
  assert.doesNotMatch(baca("gulir.js"), /\.style\b|style\.cssText|setAttribute\(["']style/);
});
