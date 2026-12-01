// As páginas antigas continuam abrindo o jogo sem manter fontes duplicadas.
import { readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { dirname, posix } from "node:path";
const manifestFile = "projeto/desenvolvimento/viva/publicacao.json";
const manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
const changes = JSON.parse(
  readFileSync("projeto/desenvolvimento/organizacao/estrutura.json", "utf8"),
);
let aliases = 0;
for (const entry of changes.movidos) {
  if (
    !entry.original.startsWith("tela-inicial/") ||
    !entry.original.endsWith(".html")
  )
    continue;
  const href = posix.relative(posix.dirname(entry.original), entry.arquivo);
  const code = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Guardião da Natureza</title><script>const next=new URL(${JSON.stringify(href)},location.href);next.search=location.search;next.hash=location.hash;location.replace(next);</script></head><body><a href="${href}">Abrir Guardião da Natureza</a></body></html>\n`;
  const file = "dist/" + entry.original;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, code);
  manifest.generated.push(entry.original);
  manifest.files.push(entry.original);
  aliases++;
}
manifest.files = [...new Set(manifest.files)].sort();
manifest.generated = [...new Set(manifest.generated)];
manifest.bytes = manifest.files.reduce(
  (n, file) => n + statSync("dist/" + file).size,
  0,
);
writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + "\n");
console.log(`${aliases} entradas antigas preservadas com redirecionamento.`);
