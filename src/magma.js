// LOKA - semua panggilan ke MAGMA lewat file ini.
//
// ATURAN KERAS: jangan pernah mencetak URL, token, secret, App ID,
// atau pesan error mentah ke log. URL login memuat secret di query,
// dan pesan error bisa memuat URL. Log hanya boleh berisi kalimat tetap
// dan kode status.

const { baca, tulis, hapus } = require("./simpan");

const JEDA_SETELAH_SUKSES = 60 * 60 * 1000; // 60 menit
const JEDA_SETELAH_GAGAL = 10 * 60 * 1000; // 10 menit
const RETRY_AFTER_BAWAAN = 60 * 1000; // dipakai kalau header tidak ada atau tidak valid

function logBawaan(pesan) {
  console.log("[LOKA] " + pesan);
}

// Ubah teks jadi objek JSON. Kalau bukan JSON valid, hasilnya null.
function urai(teks) {
  try {
    return JSON.parse(teks);
  } catch {
    return null;
  }
}

// Respons status gunung hanya valid kalau berupa objek yang field "latest"-nya
// array tidak kosong. Selain itu dihitung gagal dan cache tidak boleh ditimpa.
function punyaIsi(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return false;
  return Array.isArray(body.latest) && body.latest.length > 0;
}

// Respons daftar gunung hanya valid kalau berupa array tidak kosong.
function daftarValid(body) {
  return Array.isArray(body) && body.length > 0;
}

// Token berlaku sampai 00:00 UTC sehari setelah tanggal expired_at.
// Kalau tanggalnya tidak bisa dibaca, hasilnya null (token dipakai sampai ditolak).
function hitungBerlakuSampai(expiredAt) {
  const cocok = /(\d{4})-(\d{2})-(\d{2})/.exec(String(expiredAt));
  if (!cocok) return null;
  const [tahun, bulan, hari] = [Number(cocok[1]), Number(cocok[2]), Number(cocok[3])];
  if (bulan < 1 || bulan > 12 || hari < 1 || hari > 31) return null;
  return Date.UTC(tahun, bulan - 1, hari + 1);
}

function buatMagma({
  baseUrl,
  appId,
  secretKey,
  dataDir,
  now = Date.now,
  timeoutMs = 15000,
  log = logBawaan,
}) {
  const dasar = String(baseUrl).replace(/\/+$/, "");
  let loginBerjalan = null;

  // Retry-After boleh berupa angka detik atau tanggal HTTP. Hasil dalam milidetik.
  function hitungRetryAfter(header) {
    if (!header) return RETRY_AFTER_BAWAAN;
    const detik = Number(header);
    if (Number.isFinite(detik) && detik >= 0) return detik * 1000;
    const tanggal = Date.parse(header);
    if (!Number.isNaN(tanggal)) return Math.max(0, tanggal - now());
    return RETRY_AFTER_BAWAAN;
  }

  function tokenTersimpan() {
    const t = baca(dataDir, "token.json");
    if (!t || typeof t.token !== "string" || t.token === "") return null;
    if (t.berlaku_sampai !== null && t.berlaku_sampai !== undefined) {
      if (!(now() < t.berlaku_sampai)) return null;
    }
    return t.token;
  }

  // Kapan login berikutnya boleh dicoba (milidetik, 0 = boleh sekarang).
  function batasLogin() {
    const s = baca(dataDir, "login-state.json");
    if (!s || !Number.isFinite(s.percobaan_terakhir)) return 0;
    // "berjalan" berarti percobaan terpotong (server mati), dihitung gagal.
    const jeda = s.hasil === "sukses" ? JEDA_SETELAH_SUKSES : JEDA_SETELAH_GAGAL;
    const tambahan = Number.isFinite(s.tunggu_sampai) ? s.tunggu_sampai : 0;
    return Math.max(s.percobaan_terakhir + jeda, tambahan);
  }

  function loginGagal(mulai, alasan, tungguSampai) {
    const state = { percobaan_terakhir: mulai, hasil: "gagal" };
    if (tungguSampai) state.tunggu_sampai = tungguSampai;
    tulis(dataDir, "login-state.json", state);
    log("login: gagal (" + alasan + ")");
    return { ok: false, alasan: "gagal" };
  }

  async function lakukanLogin() {
    if (!appId || !secretKey) return { ok: false, alasan: "tanpa-kredensial" };

    if (now() < batasLogin()) {
      log("login: ditunda, masih dalam jeda");
      return { ok: false, alasan: "jeda" };
    }

    // Catat waktu percobaan SEBELUM memanggil.
    const mulai = now();
    tulis(dataDir, "login-state.json", { percobaan_terakhir: mulai, hasil: "berjalan" });

    let res;
    let teks;
    try {
      const query = new URLSearchParams({ app_id: appId, secret_key: secretKey });
      res = await fetch(dasar + "/api/login/stakeholder?" + query, {
        method: "POST",
        signal: AbortSignal.timeout(timeoutMs),
      });
      teks = await res.text();
    } catch {
      return loginGagal(mulai, "tidak terjangkau atau timeout");
    }

    if (res.status === 429) {
      const tunggu = now() + hitungRetryAfter(res.headers.get("retry-after"));
      return loginGagal(mulai, "status 429", tunggu);
    }
    if (!res.ok) return loginGagal(mulai, "status " + res.status);

    const data = urai(teks);
    if (!data || typeof data.token !== "string" || data.token.trim() === "") {
      return loginGagal(mulai, "respons tidak valid");
    }

    tulis(dataDir, "token.json", {
      token: data.token,
      type: data.type ?? null,
      days_remaining: data.days_remaining ?? null,
      expired_at: data.expired_at ?? null,
      berlaku_sampai: hitungBerlakuSampai(data.expired_at),
    });
    tulis(dataDir, "login-state.json", { percobaan_terakhir: mulai, hasil: "sukses" });
    log("login: sukses");
    return { ok: true, token: data.token };
  }

  // Hanya satu login boleh berjalan pada satu waktu.
  function login() {
    if (loginBerjalan) return loginBerjalan;
    loginBerjalan = (async () => {
      try {
        return await lakukanLogin();
      } catch {
        log("login: kesalahan internal");
        return { ok: false, alasan: "error" };
      } finally {
        loginBerjalan = null;
      }
    })();
    return loginBerjalan;
  }

  // Satu panggilan GET ke MAGMA dengan token. "sebutan" hanya untuk log.
  async function panggilData(token, jalur, sebutan, valid) {
    let res;
    let teks;
    try {
      res = await fetch(dasar + jalur, {
        headers: { Authorization: "Bearer " + token, Accept: "application/json" },
        signal: AbortSignal.timeout(timeoutMs),
      });
      teks = await res.text();
    } catch {
      log(sebutan + ": gagal (tidak terjangkau atau timeout)");
      return { ok: false, alasan: "jaringan" };
    }

    if (res.status === 401 || res.status === 403) {
      return { ok: false, alasan: "token-ditolak" };
    }
    if (res.status === 429) {
      // Batas dari MAGMA berlaku untuk semua jenis data, jadi disimpan bersama.
      const tunggu = now() + hitungRetryAfter(res.headers.get("retry-after"));
      tulis(dataDir, "data-state.json", { tunggu_sampai: tunggu });
      log(sebutan + ": status 429, menunggu sesuai Retry-After");
      return { ok: false, alasan: "429" };
    }
    if (!res.ok) {
      log(sebutan + ": gagal (status " + res.status + ")");
      return { ok: false, alasan: "status" };
    }

    const body = urai(teks);
    if (!valid(body)) {
      log(sebutan + ": respons tidak valid atau kosong");
      return { ok: false, alasan: "tidak-valid" };
    }
    return { ok: true, body };
  }

  // Ambil satu jenis data. Tidak pernah melempar error.
  async function ambil(jalur, sebutan, valid) {
    try {
      const tunggu = baca(dataDir, "data-state.json");
      if (tunggu && now() < tunggu.tunggu_sampai) {
        log(sebutan + ": menunggu Retry-After");
        return { ok: false, alasan: "menunggu" };
      }

      let token = tokenTersimpan();
      if (!token) {
        const hasilLogin = await login();
        if (!hasilLogin.ok) return { ok: false, alasan: "tanpa-token" };
        token = hasilLogin.token;
      }

      let hasil = await panggilData(token, jalur, sebutan, valid);

      if (!hasil.ok && hasil.alasan === "token-ditolak") {
        // Login ulang paling banyak satu kali, kalau jeda sudah lewat.
        hapus(dataDir, "token.json");
        log(sebutan + ": token ditolak");
        const hasilLogin = await login();
        if (!hasilLogin.ok) return { ok: false, alasan: "token-ditolak" };
        hasil = await panggilData(hasilLogin.token, jalur, sebutan, valid);
        if (!hasil.ok && hasil.alasan === "token-ditolak") {
          hapus(dataDir, "token.json");
          log(sebutan + ": token baru juga ditolak");
        }
      }
      return hasil;
    } catch {
      log(sebutan + ": kesalahan internal");
      return { ok: false, alasan: "error" };
    }
  }

  function ambilStatus() {
    return ambil("/api/v2/volcano/list/status", "ambil status", punyaIsi);
  }

  function ambilDaftarGunung() {
    return ambil("/api/v2/volcano/list", "ambil daftar gunung", daftarValid);
  }

  // Laporan aktivitas terakhir per gunung (dipakai untuk rekomendasi resmi).
  // Valid kalau array tidak kosong. Isi disimpan apa adanya.
  function ambilLaporan() {
    return ambil("/api/v2/volcano/var", "ambil laporan", daftarValid);
  }

  return { login, ambilStatus, ambilDaftarGunung, ambilLaporan };
}

module.exports = { buatMagma, punyaIsi, daftarValid, hitungBerlakuSampai };
