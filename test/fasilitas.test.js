// Fasilitas terdekat di Pijak. Tanpa jaringan: semua respons Overpass di sini tiruan dan berlabel sample.
// Fitur dimatikan di v3.0.0 (public/fitur.js). Modul dan panelnya tetap diuji dengan pengendali yang diberikan langsung,
// dan teks serta CSP diuji dengan saklar true. Keadaan mati diuji di bagian akhir.

const test = require("node:test");
const assert = require("node:assert/strict");
const Fasilitas = require("../public/fasilitas");
const Pijak = require("../public/pijak");
const Menu = require("../public/menu");
const SW = require("../public/sw");
const keamanan = require("../src/keamanan");
const { buatDokumenPalsu, ElemenPalsu } = require("./pembantu/dom-palsu");

const TITIK = { lat: -7.123456, lon: 110.987654 };
const node = (id, dLat, tags) => ({ type: "node", id, lat: TITIK.lat + dLat, lon: TITIK.lon, tags });
const way = (id, dLat, tags) => ({ type: "way", id, center: { lat: TITIK.lat + dLat, lon: TITIK.lon }, tags });
const SAMPLE = [
  node(1, 0.05, { amenity: "hospital", name: "RS Jauh (sample)" }),
  way(2, 0.01, { amenity: "hospital", name: "RS Dekat (sample)" }),
  node(3, 0.02, { amenity: "clinic", name: "Puskesmas Contoh (sample)" }),
  node(4, 0.03, { amenity: "police", name: "Polsek Contoh (sample)" }),
  node(5, 0.015, { emergency: "assembly_point" }),
  node(6, 0.04, { amenity: "fire_station", name: "Damkar Contoh (sample)" }),
  node(7, 0.001, { amenity: "cafe", name: "Bukan fasilitas (sample)" }),
];
const jawab = (elements, tambahan) => Promise.resolve({ ok: true, json: async () => ({ elements, ...tambahan }) });
const tunggu = () => new Promise((r) => setImmediate(r));

// Pengendali dengan fetch tiruan; setuju() menjawab dialog yang terakhir diminta.
function buat(ambil, opsi) {
  const panggilan = [];
  const dialog = [];
  const p = Fasilitas.buatPengendali({
    ambil: (url, o) => {
      panggilan.push({ url, o });
      return ambil(url, o);
    },
    mintaPersetujuan: (d) => dialog.push(d),
    ...opsi,
  });
  return { p, panggilan, dialog, setuju: () => dialog.at(-1).lanjut() };
}

test("kueri hanya memuat titik yang dibulatkan ke 3 desimal", () => {
  assert.deepEqual(Fasilitas.bulatkan(TITIK), { lat: -7.123, lon: 110.988 });
  const q = Fasilitas.susunKueri(TITIK);
  assert.match(q, /around:5000,-7\.123,110\.988\)/);
  assert.match(q, /\[timeout:30\].*out center 300;.*out center 200;$/);
  assert.ok(!q.includes("~"), "tanpa regex");
  assert.equal(Fasilitas.BATAS_MS, 35000);
  assert.doesNotMatch(q, /7\.1234|110\.9876/);
});

test("ringkas: dua kelompok, terdekat dulu, maksimal 2 per kelompok, jarak dari titik persis", () => {
  const hasil = Fasilitas.ringkas(SAMPLE, TITIK);
  assert.deepEqual(hasil.map((k) => k.nama), ["Kesehatan", "Keselamatan"]);
  assert.deepEqual(hasil[0].butir.map((b) => b.nama), ["RS Dekat (sample)", "Puskesmas Contoh (sample)"]);
  assert.deepEqual(hasil[1].butir.map((b) => b.jenis), ["Titik kumpul", "Kantor polisi"]);
  assert.equal(hasil[1].butir[0].nama, Fasilitas.TANPA_NAMA);
  assert.deepEqual(hasil.flatMap((k) => k.butir.map((b) => b.nomor)), [1, 2, 3, 4]);
  assert.ok(Math.abs(hasil[0].butir[0].jarakKm - 1.112) < 0.01);
});

test("ringkas: catatan kembar digabung, elemen rusak dilewati", () => {
  const hasil = Fasilitas.ringkas([
    node(1, 0.01, { amenity: "police", name: "Polsek A" }),
    way(2, 0.0101, { amenity: "police", name: "Polsek A" }),
    { type: "node", id: 4, tags: { amenity: "police", name: "Tanpa koordinat" } },
    null,
  ], TITIK);
  assert.deepEqual(hasil[0].butir.map((b) => b.jenis), ["Kantor polisi"]);
});

test("nama berbahaya: markup tetap teks biasa, kontrol dibuang, panjang dibatasi", () => {
  assert.equal(Fasilitas.bersihkanNama("<script>alert(1)</script>"), "<script>alert(1)</script>");
  assert.equal(Fasilitas.bersihkanNama("RS\u0000 \u202Eterbalik\u200B\n\tbaru\u007F"), "RS terbalik baru");
  assert.equal(Array.from(Fasilitas.bersihkanNama("x".repeat(100000))).length, Fasilitas.PANJANG_NAMA);
  assert.equal(Fasilitas.bersihkanNama("\u0001\u0002"), Fasilitas.TANPA_NAMA);
  assert.equal(Fasilitas.bersihkanNama(12), Fasilitas.TANPA_NAMA);
});

test("persetujuan: tidak ada kiriman sebelum Lanjutkan, Nanti saja tidak mengirim, berlaku selama sesi", async () => {
  const s = buat(() => jawab(SAMPLE));
  s.p.cari(TITIK);
  s.p.cari(TITIK);
  assert.equal(s.dialog.length, 1, "satu dialog saja");
  assert.equal(s.panggilan.length, 0);
  s.dialog[0].nanti();
  assert.equal(s.panggilan.length, 0);
  s.p.cari(TITIK);
  s.setuju();
  s.p.cari(TITIK);
  assert.equal(s.panggilan.length, 1, "selama menunggu tidak ada kiriman kedua");
  await tunggu();
  assert.equal(s.p.status(), "selesai");
  const { url, o } = s.panggilan[0];
  assert.equal(url, Fasilitas.SERVER);
  assert.equal(o.method, "POST");
  assert.equal(o.credentials, "omit");
  assert.doesNotMatch(o.body.get("data"), /7\.1234|110\.9876/);
  s.p.cari({ lat: -7.5, lon: 110.5 });
  assert.equal(s.dialog.length, 2, "tidak ditanya lagi");
  assert.equal(s.panggilan.length, 2);
  s.p.lupa();
  s.p.cari(TITIK);
  assert.equal(s.dialog.length, 3, "setelah Hapus data saya ditanya lagi");
});

test("tanpa fungsi persetujuan tidak ada yang dikirim", () => {
  let kirim = 0;
  Fasilitas.buatPengendali({ ambil: () => kirim++ }).cari(TITIK);
  assert.equal(kirim, 0);
});

test("Batal: permintaan diputus, kembali ke awal, jawaban lama diabaikan, persetujuan tetap", async () => {
  const s = buat(() => jawab(SAMPLE));
  s.p.cari(TITIK);
  s.setuju();
  s.p.batal();
  await tunggu();
  assert.equal(s.p.status(), "awal");
  assert.equal(s.panggilan[0].o.signal.aborted, true);
  s.p.cari(TITIK);
  assert.equal(s.dialog.length, 1);
  assert.equal(s.panggilan.length, 2);
});

test("gagal: status, remark galat, isi bukan JSON, dan waktu habis; satu kiriman per tekan, server yang sama", async () => {
  const gagal = [
    () => Promise.resolve({ ok: false, json: async () => ({}) }),
    () => jawab([], { remark: "runtime error: Query timed out" }),
    () => Promise.resolve({ ok: true, json: async () => JSON.parse("<html>") }),
    () => Promise.reject(new TypeError("jaringan")),
    () => new Promise(() => {}),
  ];
  for (const ambil of gagal) {
    const s = buat(ambil, { batasMs: 5 });
    s.p.cari(TITIK);
    s.setuju();
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(s.p.status(), "gagal");
    assert.equal(s.panggilan.length, 1, "tanpa pengulangan otomatis");
    s.p.cari(TITIK);
    assert.equal(s.panggilan[1].url, Fasilitas.SERVER);
  }
});

test("titik pindah saat menunggu: jawaban lama diabaikan", async () => {
  const s = buat(() => jawab(SAMPLE));
  s.p.cari(TITIK);
  s.setuju();
  s.p.sesuaikan({ lat: 0, lon: 100 });
  await tunggu();
  assert.equal(s.p.status(), "awal");
  assert.deepEqual(s.p.hasil(), []);
  assert.equal(s.panggilan[0].o.signal.aborted, true);
});

function panel(posisi, fasilitas) {
  const gambar = [];
  const isi = Pijak.buatIsi(buatDokumenPalsu(), {
    tombolTutup: new ElemenPalsu("button"),
    jarak: { posisi: () => posisi, ikuti: () => () => {}, minta() {}, pakaiGps() {} },
    ambilDaftar: () => [{ nama: "Sample A", kode: "A", lat: -8, lon: 111, level: 1 }],
    ambilKonteks: () => ({ waktuWib: "11 Des 2026, 10.00 WIB", pita: null, laporan: { daftar: [], waktuWib: null } }),
    krb: { tersedia: () => false, aktif: () => false, alih() {}, legenda: () => "" },
    fasilitas,
    gambar: (r) => gambar.push(r),
  });
  const semua = () => {
    const hasil = [];
    const jalan = (e) => {
      hasil.push(e);
      for (const a of e.children) jalan(a);
    };
    jalan(isi.akar);
    return hasil;
  };
  const teks = () => semua().filter((e) => e.textContent && !e.children.length).map((e) => e.textContent);
  const tombol = (t) => semua().find((e) => e.textContent === t);
  return { isi, gambar, teks, tombol, semua };
}

test("panel: tombol mati tanpa titik, mati saat memuat, hasil dan catatan, kosong, gagal", async () => {
  const tanpa = panel(null, buat(() => jawab([])).p);
  assert.equal(tanpa.tombol(Pijak.TEKS.lihatFasilitas).disabled, true);

  const jahat = [node(1, 0.01, { amenity: "police", name: "<script>x</script>" })];
  const s = buat(() => jawab(jahat));
  const a = panel({ ...TITIK, asal: "manual" }, s.p);
  a.isi.pasang();
  assert.equal(s.panggilan.length, 0, "tidak jalan otomatis");
  a.tombol(Pijak.TEKS.lihatFasilitas).picu("click");
  s.setuju();
  assert.ok(a.teks().includes(Pijak.TEKS.memuatFasilitas));
  assert.ok(a.tombol(Pijak.TEKS.batalFasilitas));
  await tunggu();
  const teks = a.teks();
  for (const t of ["<script>x</script>", "Kantor polisi. Jarak lurus 1,1 km", Pijak.TEKS.catatanFasilitas, Pijak.TEKS.atribusiFasilitas]) assert.ok(teks.includes(t), t);
  assert.ok(!a.semua().some((e) => e.tagName === "SCRIPT"));
  assert.doesNotMatch(teks.join(" "), /jarak tempuh \d/i);
  const rencana = a.gambar.at(-1);
  assert.equal(rencana.fasilitas.length, 1);
  assert.equal(rencana.batas.length, 2, "peta ke titik dan fasilitas");
  a.isi.lepas();

  for (const [ambil, pesan] of [[() => jawab([]), Pijak.TEKS.kosongFasilitas], [() => Promise.reject(new Error("x")), Pijak.TEKS.gagalFasilitas]]) {
    const u = buat(ambil);
    const b = panel({ ...TITIK, asal: "manual" }, u.p);
    b.isi.pasang();
    u.p.cari(TITIK);
    u.setuju();
    await tunggu();
    assert.ok(b.teks().includes(pesan), pesan);
    b.isi.lepas();
  }
});

test("peta: tanpa fasilitas, batasnya titik dan gunung terdekat saja", () => {
  const terdekat = Pijak.tigaTerdekat(TITIK, [-8, -9, -10].map((lat, i) => ({ nama: "S" + i, kode: String(i), lat, lon: 111, level: 1 })));
  const rencana = Pijak.rencanaPeta(TITIK, terdekat, []);
  assert.deepEqual(rencana.batas, [[TITIK.lat, TITIK.lon], [-8, 111]]);
});

test("dialog persetujuan: menyebut server luar dan pembulatan, dua pilihan", () => {
  const catatan = [];
  const d = Menu.buatIsiFasilitas(buatDokumenPalsu(), { nanti: () => catatan.push("nanti"), lanjut: () => catatan.push("lanjut") });
  assert.match(Menu.TEKS_FASILITAS.isi, /dibulatkan \(sekitar 100 m\).*server OpenStreetMap.*di luar LOKA/);
  assert.deepEqual(d.fokusan.map((b) => b.textContent), ["Nanti saja", "Lanjutkan"]);
  d.fokusan.forEach((b) => b.picu("click"));
  assert.deepEqual(catatan, ["nanti", "lanjut"]);
});

test("aturan kata, CSP, Privasi, dan service worker", () => {
  const teks = [...Object.values(Pijak.TEKS), ...Object.values(Menu.TEKS_FASILITAS)].join(" ");
  assert.doesNotMatch(teks, /\baman\b|bahaya|zona|radius|dibuka|ditutup|hoaks|palsu|\basli\b|—/i);
  const csp = keamanan.susunCsp({}, true);
  const privasi = JSON.stringify(Menu.susunPrivasi(true));
  assert.ok(!csp.includes("overpass-api.de") && !privasi.includes("overpass-api.de"));
  for (const url of [Fasilitas.SERVER]) {
    const u = new URL(url);
    assert.equal(u.protocol, "https:");
    assert.ok(csp.includes(u.origin), u.origin);
    assert.ok(privasi.includes(u.hostname), u.hostname);
    // Balasan lintas-asal tidak ditangani service worker, jadi tidak pernah disimpan.
    for (const method of ["POST", "GET"]) assert.equal(SW.pilihStrategi({ method, url, mode: "cors", asal: "https://contoh.test" }), null);
  }
  assert.ok(SW.ASET_SHELL.includes("/fasilitas.js"));
});

test("saklar mati: tanpa tombol, dialog, panggilan, host Overpass, atau klaim di teks pengguna", () => {
  assert.equal(require("../public/fitur").FASILITAS_AKTIF, false);
  const app = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "public", "app.js"), "utf8");
  assert.match(app, /window\.Fitur\.FASILITAS_AKTIF\s*\?\s*window\.Fasilitas\.buatPengendali/);

  const p = panel({ ...TITIK, asal: "manual" }, null);
  p.isi.pasang();
  assert.ok(!p.tombol(Pijak.TEKS.lihatFasilitas));
  assert.ok(!p.teks().includes(Pijak.TEKS.fasilitas));
  assert.ok(p.teks().includes("Rencana berikutnya: fasilitas terdekat, tsunami, retakan."));
  assert.deepEqual(p.gambar.at(-1).fasilitas, []);
  p.isi.lepas();

  assert.ok(!keamanan.susunCsp({}).includes("overpass"));
  const tampil = JSON.stringify([Menu.SYARAT, Menu.PRIVASI, Menu.CARA_PAKAI, Menu.DAFTAR_LISENSI]);
  assert.doesNotMatch(tampil, /fasilitas|overpass/i);
  assert.match(JSON.stringify(Menu.susunCaraPakai(true)), /fasilitas terdekat/);
});
