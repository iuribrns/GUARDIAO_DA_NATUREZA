import { spawn } from "node:child_process";
import { resolve } from "node:path";
const production = process.argv.includes("--production"),
  port = production ? 4187 : 5187,
  origin = `http://127.0.0.1:${port}`,
  root = resolve(".");
const server = spawn(
  process.execPath,
  [
    "node_modules/vite/bin/vite.js",
    ...(production ? ["preview"] : []),
    "--config",
    "projeto/desenvolvimento/vite.config.mjs",
    "--host",
    "127.0.0.1",
    "--port",
    String(port),
  ],
  { cwd: root, stdio: ["ignore", "pipe", "pipe"] },
);
let log = "";
server.stdout.on("data", (d) => (log += d));
server.stderr.on("data", (d) => (log += d));
try {
  let ready = false;
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw Error(log);
    try {
      if ((await fetch(origin + "/jogo/viva/index.html")).ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!ready) throw Error("Servidor indisponível: " + log);
  const cases = [
    "projeto/desenvolvimento/validacao/jogo/vida-natural/validacao/fisica.cjs",
    "projeto/desenvolvimento/trilhas-vivas/colisoes.cjs",
    "projeto/desenvolvimento/trilhas-vivas/passagens-fauna.cjs",
    "projeto/desenvolvimento/reencontro/flora.cjs",
    "projeto/desenvolvimento/brisa-suave/transicoes.cjs",
    "projeto/desenvolvimento/brisa-suave/carregamento.cjs",
    "projeto/desenvolvimento/brisa-suave/portal.cjs",
    "projeto/desenvolvimento/arte-viva/personagens.cjs",
    "projeto/desenvolvimento/validacao/jogo/viva/validacao/interface.cjs",
    "projeto/desenvolvimento/trilhas-vivas/interface.cjs",
    "projeto/desenvolvimento/trilhas-vivas/nativo.cjs",
    "projeto/desenvolvimento/trilhas-vivas/rotas.cjs",
    "projeto/desenvolvimento/trilhas-vivas/transicoes.cjs",
    ...(production
      ? ["projeto/desenvolvimento/validacao/jogo/viva/validacao/subpasta.cjs"]
      : []),
    "projeto/desenvolvimento/arte-viva/interface.cjs",
    "projeto/desenvolvimento/mapa-ferido/verificar.cjs",
    "projeto/desenvolvimento/mapa-hud/verificar.cjs",
    "projeto/desenvolvimento/ilha-renascendo/verificar.cjs",
    "projeto/desenvolvimento/ilha-renascendo/encerramento.cjs",
    "projeto/desenvolvimento/rio-claro/verificar.cjs",
    "projeto/desenvolvimento/correnteza/verificar.cjs",
    "projeto/desenvolvimento/encontros-vivos/verificar.cjs",
    "projeto/desenvolvimento/clareira/verificar.cjs",
    "projeto/desenvolvimento/gire-o-celular/verificar.cjs",
    "projeto/desenvolvimento/mochila-ilustrada/verificar.cjs",
    "projeto/desenvolvimento/cinco-missoes/verificar.cjs",
    "projeto/desenvolvimento/recomeco/verificar.cjs",
    "projeto/desenvolvimento/conquista-viva/verificar.cjs",
    "projeto/desenvolvimento/conquista-viva/agua.cjs",
    "projeto/desenvolvimento/conquista-viva/passagem.cjs",
    "projeto/desenvolvimento/trilhas-vivas/campanha.cjs",
    "projeto/desenvolvimento/tela-fixa/verificar.cjs",
    "projeto/desenvolvimento/cinematica/verificar.cjs",
    "projeto/desenvolvimento/reencontros-finais/verificar.cjs",
    "projeto/desenvolvimento/remodelacao/verificar.cjs",
    "projeto/desenvolvimento/revisao-total/controles.cjs",
    "projeto/desenvolvimento/revisao-total/foco-cenario.cjs",
    "projeto/desenvolvimento/conclusao-fauna/verificar.cjs",
  ];
  const resume = process.argv
    .find((arg) => arg.startsWith("--from="))
    ?.slice(7);
  const start = resume
    ? cases.findIndex(
        (file) => file === resume || file.endsWith("/" + resume + ".cjs"),
      )
    : 0;
  if (start < 0) throw Error("Teste desconhecido: " + resume);
  const until = process.argv.find((arg) => arg.startsWith("--to="))?.slice(5),
    end = until
      ? cases.findIndex(
          (file) => file === until || file.endsWith("/" + until + ".cjs"),
        )
      : cases.length - 1;
  if (end < start) throw Error("Fim do intervalo de testes inválido: " + until);
  for (const file of cases.slice(start, end + 1))
    await new Promise((ok, bad) => {
      const child = spawn(
        process.execPath,
        file.endsWith("tela-fixa/verificar.cjs") ||
          file.endsWith("trilhas-vivas/passagens-fauna.cjs") ||
          file.endsWith("brisa-suave/carregamento.cjs") ||
          file.endsWith("brisa-suave/portal.cjs") ||
          file.endsWith("mapa-hud/verificar.cjs") ||
          file.endsWith("cinematica/verificar.cjs") ||
          file.endsWith("reencontros-finais/verificar.cjs") ||
          file.endsWith("validacao/subpasta.cjs") ||
          file.endsWith("remodelacao/verificar.cjs") ||
          file.endsWith("revisao-total/controles.cjs") ||
          file.endsWith("revisao-total/foco-cenario.cjs") ||
          file.endsWith("conclusao-fauna/verificar.cjs")
          ? [file]
          : [
              "--require",
              resolve("projeto/desenvolvimento/tela-fixa/isolado.cjs"),
              file,
            ],
        {
          cwd: root,
          stdio: "inherit",
          env: {
            ...process.env,
            GUARDIAO_TEST_URL: origin + "/jogo/viva/",
            GUARDIAO_PRODUCTION: String(production),
          },
        },
      );
      child.on("error", bad);
      child.on("exit", (code) =>
        code === 0 ? ok() : bad(Error(file + " falhou: " + code)),
      );
    });
  console.log(
    until
      ? "PASS intervalo de testes: " + cases[start] + " até " + cases[end]
      : resume
        ? "PASS testes retomados a partir de " +
          resume +
          "; cinco fases com teclado e toque."
        : "PASS fluxo atual: colisões, interface, configurações na fase, reinício, encerramento no mapa e cinco fases com teclado e toque.",
  );
} finally {
  server.kill("SIGTERM");
}
