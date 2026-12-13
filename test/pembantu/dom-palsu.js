// DOM palsu minimal untuk menguji pembangun elemen di Node tanpa dependensi.
// Menyentuh innerHTML, outerHTML, atau insertAdjacentHTML langsung melempar error.

class ElemenPalsu {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.atribut = {};
    this.className = "";
    this._teks = "";
  }

  get innerHTML() {
    throw new Error("innerHTML dilarang");
  }
  set innerHTML(_) {
    throw new Error("innerHTML dilarang");
  }
  get outerHTML() {
    throw new Error("outerHTML dilarang");
  }
  set outerHTML(_) {
    throw new Error("outerHTML dilarang");
  }
  insertAdjacentHTML() {
    throw new Error("insertAdjacentHTML dilarang");
  }

  set textContent(nilai) {
    this._teks = String(nilai);
    this.children = [];
  }
  get textContent() {
    return this._teks + this.children.map((c) => c.textContent).join("");
  }

  appendChild(anak) {
    this.children.push(anak);
    return anak;
  }
  insertBefore(anak, acuan) {
    this.children.splice(this.children.indexOf(acuan), 0, anak);
    return anak;
  }
  removeChild(anak) {
    this.children = this.children.filter((c) => c !== anak);
    return anak;
  }
  get firstChild() {
    return this.children[0] || null;
  }
  setAttribute(nama, nilai) {
    this.atribut[nama] = String(nilai);
  }
  getAttribute(nama) {
    return nama in this.atribut ? this.atribut[nama] : null;
  }
  removeAttribute(nama) {
    delete this.atribut[nama];
  }

  // Penangan peristiwa sederhana: addEventListener lalu picu("click") dari tes.
  addEventListener(jenis, fungsi) {
    (this.penangan = this.penangan || {})[jenis] = [...((this.penangan || {})[jenis] || []), fungsi];
  }
  picu(jenis, peristiwa = {}) {
    for (const f of (this.penangan || {})[jenis] || []) f(peristiwa);
  }

  // Fokus dicatat di ElemenPalsu.fokus supaya tes bisa memeriksanya.
  focus() {
    ElemenPalsu.fokus = this;
  }

  // Hanya selektor kelas sederhana (".nama").
  querySelector(selektor) {
    return this.cariKelas(selektor.replace(/^\./, ""))[0] || null;
  }

  // Sama seperti Node.contains: true untuk elemen ini sendiri dan semua keturunannya.
  contains(lain) {
    return this.semua().includes(lain);
  }

  // Elemen ini dan semua keturunannya.
  semua() {
    return [this, ...this.children.flatMap((c) => c.semua())];
  }
  cariKelas(kelas) {
    return this.semua().filter((e) => e.className.split(" ").includes(kelas));
  }
  cariTag(tag) {
    return this.semua().filter((e) => e.tag === tag);
  }
}

ElemenPalsu.fokus = null;

// Dokumen baru per tes supaya penangan peristiwa tidak saling bocor.
function buatDokumenPalsu() {
  return {
    penangan: {},
    createElement(tag) {
      return new ElemenPalsu(tag);
    },
    // Untuk ikon SVG. Namespace dicatat supaya tes bisa memeriksanya.
    createElementNS(ns, tag) {
      const e = new ElemenPalsu(tag);
      e.ns = ns;
      return e;
    },
    // Elemen yang sedang fokus (dipakai trap fokus).
    get activeElement() {
      return ElemenPalsu.fokus;
    },
    addEventListener(jenis, fungsi) {
      this.penangan[jenis] = [...(this.penangan[jenis] || []), fungsi];
    },
    picu(jenis, peristiwa = {}) {
      for (const f of this.penangan[jenis] || []) f(peristiwa);
    },
  };
}

const dokumenPalsu = buatDokumenPalsu();

module.exports = { ElemenPalsu, dokumenPalsu, buatDokumenPalsu };
