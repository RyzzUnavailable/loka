// Tes berkas Docker: hanya membaca teks, tanpa menjalankan Docker.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const akar = path.join(__dirname, "..");
const dockerfile = fs.readFileSync(path.join(akar, "Dockerfile"), "utf8");
const dockerignore = fs.readFileSync(path.join(akar, ".dockerignore"), "utf8");
const entrypoint = fs.readFileSync(path.join(akar, "docker-entrypoint.sh"), "utf8");
const flyToml = fs.readFileSync(path.join(akar, "fly.toml"), "utf8");
const gitattributes = fs.readFileSync(path.join(akar, ".gitattributes"), "utf8");
const barisIgnore = dockerignore.split("\n").map((b) => b.trim());
const barisDocker = dockerfile.split("\n").map((b) => b.trim());

test(".dockerignore memuat rahasia dan folder yang tidak boleh masuk", () => {
  for (const wajib of [".env", ".env.*", "data/", "node_modules/", ".git/"]) {
    assert.ok(barisIgnore.includes(wajib), `kurang: ${wajib}`);
  }
  assert.ok(barisIgnore.includes("!.env.example"));
});

test(".dockerignore juga membuang .claude, test, docs, dan token login", () => {
  for (const wajib of [".claude/", "test/", "docs/", "scripts/"]) {
    assert.ok(barisIgnore.includes(wajib), `kurang: ${wajib}`);
  }
  // Dockerfile hanya menyalin server.js, src/, public/ (tidak ada data/ atau token).
  const salin = barisDocker.filter((b) => /^COPY\s/i.test(b));
  for (const b of salin) assert.doesNotMatch(b, /data|\.env|token|\.git|docs|test/i, b);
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

test("server tetap bukan root: entrypoint memakai runuser dan chown /data", () => {
  assert.ok(!barisDocker.some((b) => /^USER\s/i.test(b)), "tanpa USER eksplisit");
  assert.match(dockerfile, /ENTRYPOINT \["\/app\/docker-entrypoint\.sh"\]/);
  assert.match(dockerfile, /COPY docker-entrypoint\.sh/);
  assert.match(dockerfile, /chmod \+x/);
  assert.match(entrypoint, /^#!\/bin\/sh/);
  assert.match(entrypoint, /^set -e$/m);
  assert.match(entrypoint, /chown -R node:node \/data/);
  assert.match(entrypoint, /exec runuser -u node -- "\$@"/);
  assert.ok(!barisIgnore.includes("docker-entrypoint.sh"), "jangan dibuang dari image");
});

test("Dockerfile memakai tag node bookworm-slim, data di /data, port 8080", () => {
  assert.match(dockerfile, /^FROM node:26-bookworm-slim$/m);
  assert.match(dockerfile, /DATA_DIR=\/data/);
  assert.match(dockerfile, /PORT=8080/);
  assert.match(dockerfile, /EXPOSE 8080/);
  assert.match(dockerfile, /HEALTHCHECK/);
  assert.match(dockerfile, /CMD \["node", "server\.js"\]/);
});

test("fly.toml: satu volume di /data, port 8080, tanpa rahasia", () => {
  assert.match(flyToml, /\[mounts\][^[]*destination = "\/data"/);
  assert.match(flyToml, /internal_port = 8080/);
  assert.match(flyToml, /auto_stop_machines = "off"/);
  assert.match(flyToml, /force_https = true/);
  assert.match(flyToml, /min_machines_running = 1/);
  assert.match(flyToml, /path = "\/api\/health"/);
  assert.doesNotMatch(flyToml, /APP_ID|SECRET|TOKEN|KRB_WMS_URL|KRB_LAYER/);
});

test(".gitattributes memaksa LF untuk berkas deploy", () => {
  for (const aturan of [
    "Dockerfile text eol=lf",
    ".dockerignore text eol=lf",
    "fly.toml text eol=lf",
    "*.sh text eol=lf",
  ]) {
    assert.ok(gitattributes.includes(aturan), `kurang: ${aturan}`);
  }
});

test("berkas Docker memakai LF, tanpa em-dash, tanpa nama layer WMS", () => {
  for (const isi of [dockerfile, dockerignore, entrypoint, flyToml]) {
    assert.ok(!isi.includes("\r"), "harus LF");
    assert.ok(!isi.includes("\u2014"), "tanpa em-dash");
    assert.doesNotMatch(isi, /wms|layer/i);
  }
});
