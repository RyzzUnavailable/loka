// U15 kelompok 1: kontras layer KRB (kecerahan basemap) dan satu token tinggi menu fitur.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const baca = (n) => fs.readFileSync(path.join(__dirname, "..", "public", n), "utf8");
const tokens = baca("tokens.css");
const css = baca("style.css");

test("tinggi menu fitur satu token: 64 dasar, 56 di HP", () => {
  assert.match(tokens, /--tinggi-menu-fitur:\s*var\(--jarak-64\)/);
  assert.match(tokens, /@media \(max-width: 767\.98px\)\s*\{\s*:root\s*\{\s*--tinggi-menu-fitur:\s*var\(--jarak-56\)/);
});

test("offset di atas menu fitur memakai token, bukan 64 mentah", () => {
  const mentah = css.match(/var\(--jarak-tepi\) \+ var\(--jarak-64\) \+ var\(--jarak-8\)/g);
  assert.equal(mentah, null, "semua offset bar lewat --tinggi-menu-fitur");
  assert.ok(css.match(/var\(--jarak-tepi\) \+ var\(--tinggi-menu-fitur\) \+ var\(--jarak-8\)/g).length >= 5);
});

test("basemap saat KRB menyala diredupkan (kecerahan 0,3) dan warna KRB tidak difilter", () => {
  assert.match(tokens, /--basemap-krb-cerah:\s*0\.3;/);
  assert.doesNotMatch(css, /\.leaflet-krb-pane[^{]*\{[^}]*filter/);
});
