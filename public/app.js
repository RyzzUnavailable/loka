// LOKA - cek koneksi ke server lewat /api/health.

const elStatus = document.getElementById("status-server");

function tampilkan(teks, kelas) {
  elStatus.textContent = teks;
  elStatus.className = "status " + kelas;
}

async function cekServer() {
  try {
    const res = await fetch("/api/health");
    if (!res.ok) throw new Error("Respons " + res.status);
    const data = await res.json();
    if (data.ok === true) {
      tampilkan("Server aktif", "status-ok");
    } else {
      tampilkan("Server membalas, tapi tidak normal", "status-gagal");
    }
  } catch (err) {
    tampilkan("Server tidak terjangkau", "status-gagal");
  }
}

cekServer();
