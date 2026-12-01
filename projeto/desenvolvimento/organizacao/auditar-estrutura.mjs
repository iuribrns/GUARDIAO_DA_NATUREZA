import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { extname } from "node:path";
const record = JSON.parse(
  readFileSync("projeto/desenvolvimento/organizacao/estrutura.json", "utf8"),
);
const manifest = JSON.parse(
  readFileSync("projeto/desenvolvimento/viva/publicacao.json", "utf8"),
);
const sha = (file) =>
  createHash("sha256").update(readFileSync(file)).digest("hex");
const media = new Set([
  ".webp",
  ".png",
  ".jpg",
  ".jpeg",
  ".svg",
  ".mp3",
  ".mp4",
  ".wav",
  ".ogg",
  ".ttf",
  ".woff",
  ".woff2",
  ".ico",
  ".aseprite",
  ".kra",
  ".tmj",
]);
let preserved = 0;
for (const entry of record.movidos) {
  assert.ok(
    existsSync(entry.arquivo),
    "destino da organização: " + entry.arquivo,
  );
  if (entry.recurso || entry.historico) {
    assert.equal(
      sha(entry.arquivo),
      entry.sha256,
      "conteúdo preservado: " + entry.original,
    );
    preserved++;
  }
}
for (const entry of record.duplicatas) {
  assert.equal(
    sha(entry.arquivo),
    entry.sha256,
    "a cópia consolidada tem os mesmos bytes: " + entry.original,
  );
}
const ignored = new Set([
  ".git",
  "node_modules",
  "dist",
  ".cache",
  "test-results",
  "playwright-report",
  "__pycache__",
]);
function visit(folder = ".") {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const file = folder === "." ? entry.name : folder + "/" + entry.name;
    if (entry.isDirectory()) visit(file);
    else if (media.has(extname(file).toLowerCase()))
      assert.ok(
        file.startsWith("assets/"),
        "mídia centralizada em assets/: " + file,
      );
  }
}
visit();
assert.equal(
  manifest.files.some((file) =>
    /^(?:projeto\/|assets\/historico\/|node_modules\/|test-results\/)/.test(
      file,
    ),
  ),
  false,
  "materiais de apoio e históricos não entram na publicação",
);
for (const file of manifest.files) {
  if (media.has(extname(file)))
    assert.ok(
      file.startsWith("assets/"),
      "recurso publicado na pasta assets/: " + file,
    );
}
console.log(
  `PASS organização: ${record.movidos.length} caminhos registrados; ${preserved} arquivos de mídia/histórico idênticos; ${record.duplicatas.length} duplicatas consolidadas (${(record.duplicatas.reduce((n, e) => n + e.bytes, 0) / 1048576).toFixed(2)} MiB).`,
);
