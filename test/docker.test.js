// Tes berkas Docker: hanya membaca teks, tanpa menjalankan Docker.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const akar = path.join(__dirname, "..");
const dockerfile = fs.readFileSync(path.join(akar, "Dockerfile"), "utf8");
const dockerignore = fs.readFileSync(path.join(akar, ".dockerignore"), "utf8");
const barisIgnore = dockerignore.split("\n").map((b) => b.trim());
const barisDocker = dockerfile.split("\n").map((b) => b.trim());

test(".dockerignore memuat rahasia dan folder yang tidak boleh masuk", () => {
  for (const wajib of [".env", ".env.*", "data/", "node_modules/", ".git/"]) {
    assert.ok(barisIgnore.includes(wajib), `kurang: ${wajib}`);
  }
  assert.ok(barisIgnore.includes("!.env.example"));
});

test("Dockerfile tidak menyalin seluruh folder", () => {
  assert.doesNotMatch(dockerfile, /COPY\s+\.\s/);
  assert.doesNotMatch(dockerfile, /ADD\s+\.\s/);
});

test("Dockerfile tidak menaruh rahasia lewat ENV atau ARG", () => {
  const baris = barisDocker.filter((b) => /^(ENV|ARG)\b/i.test(b));
  for (const b of baris) {
    assert.doesNotMatch(b, /APP_ID|SECRET|TOKEN|KRB_WMS_URL|KRB_LAYER/i, b);
  }
  assert.doesNotMatch(dockerfile, /APP_ID|SECRET|KRB_WMS_URL|KRB_LAYER/i);
});

test("Dockerfile memasang dependensi runtime saja dengan npm ci", () => {
  assert.match(dockerfile, /npm ci --omit=dev/);
});

test("Dockerfile jalan sebagai user non-root", () => {
  const user = barisDocker.filter((b) => /^USER\s/i.test(b));
  assert.ok(user.length > 0);
  const terakhir = user[user.length - 1].split(/\s+/)[1];
  assert.notEqual(terakhir, "root");
  assert.notEqual(terakhir, "0");
});

test("Dockerfile memakai tag node slim, data di /data, port 8080", () => {
  assert.match(dockerfile, /^FROM node:\d+-slim$/m);
  assert.match(dockerfile, /DATA_DIR=\/data/);
  assert.match(dockerfile, /PORT=8080/);
  assert.match(dockerfile, /EXPOSE 8080/);
  assert.match(dockerfile, /HEALTHCHECK/);
  assert.match(dockerfile, /CMD \["node", "server\.js"\]/);
});

test("berkas Docker memakai LF, tanpa em-dash, tanpa nama layer WMS", () => {
  for (const isi of [dockerfile, dockerignore]) {
    assert.ok(!isi.includes("\r"), "harus LF");
    assert.ok(!isi.includes("\u2014"), "tanpa em-dash");
    assert.doesNotMatch(isi, /wms|layer/i);
  }
});
