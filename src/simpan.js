// LOKA - baca dan tulis file JSON di folder data.
// Tulis lewat file sementara lalu rename, supaya file tidak rusak
// kalau server mati di tengah menulis.

const fs = require("fs");
const path = require("path");

function baca(folder, nama) {
  try {
    return JSON.parse(fs.readFileSync(path.join(folder, nama), "utf8"));
  } catch {
    return null;
  }
}

function tulis(folder, nama, isi) {
  fs.mkdirSync(folder, { recursive: true });
  const tujuan = path.join(folder, nama);
  const sementara = tujuan + ".tmp";
  fs.writeFileSync(sementara, JSON.stringify(isi));
  fs.renameSync(sementara, tujuan);
}

function hapus(folder, nama) {
  fs.rmSync(path.join(folder, nama), { force: true });
}

module.exports = { baca, tulis, hapus };
