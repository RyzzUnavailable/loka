// U23: dialog Pengaturan. Cincin fokus radio tidak terpotong, tombol mengikuti rumus radius.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const baca = (n) => fs.readFileSync(path.join(__dirname, "..", "public", n), "utf8").replace(/\r/g, "");
const css = baca("style.css").replace(/\/\*[\s\S]*?\*\//g, "");
const blok = (sel) => {
  const esc = sel.replace(/[.*+?^${}()|[\]\\:]/g, "\\$&");
  const m = new RegExp(`(?:^|\\})\\s*${esc}\\s*\\{([^}]*)\\}`).exec(css);
  return m ? m[1] : null;
};

test("cincin fokus radio ada di baris dengan offset negatif, bukan di luar radio yang menempel di tepi klip", () => {
  assert.match(blok(".pengaturan-opsi__radio:focus-visible"), /outline:\s*none/);
  const baris = blok(".pengaturan-opsi:has(.pengaturan-opsi__radio:focus-visible)");
  assert.ok(baris, "aturan cincin di baris ada");
  assert.match(baris, /outline:\s*2px solid var\(--warna-fokus-cincin\)/);
  assert.match(baris, /outline-offset:\s*-2px/);
});

test("kontainer radio tetap memotong (overflow-y auto), jadi cincin tidak boleh di luar kotak baris", () => {
  assert.match(blok(".sheet-daftar"), /overflow-y:\s*auto/);
  // Tata letak radio tidak berubah: ukuran 24, jarak 16, tinggi minimum baris 48.
  assert.match(blok(".pengaturan-opsi__radio"), /width:\s*var\(--jarak-24\)/);
  assert.match(blok(".pengaturan-opsi"), /gap:\s*var\(--jarak-16\)/);
  assert.match(blok(".pengaturan-opsi"), /min-height:\s*var\(--jarak-48\)/);
});

test("tombol Selesai dan tombol dialog Hapus mengikuti rumus: wadah 16 - padding 16 = radius 0", () => {
  assert.match(blok(".tombol-sekunder"), /border-radius:\s*0;/);
  assert.match(blok(".tombol-bahaya"), /border-radius:\s*0;/);
  assert.match(blok(".sheet"), /padding:\s*var\(--jarak-16\)/);
  assert.match(blok(".dialog-hapus"), /padding:\s*var\(--jarak-16\)/);
});
