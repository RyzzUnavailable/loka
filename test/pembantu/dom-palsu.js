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

const dokumenPalsu = {
  createElement(tag) {
    return new ElemenPalsu(tag);
  },
};

module.exports = { ElemenPalsu, dokumenPalsu };
