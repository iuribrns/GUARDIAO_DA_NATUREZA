const assert = require("node:assert/strict"),
  http = require("http"),
  fs = require("fs"),
  path = require("path"),
  { chromium } = require("playwright-core");
const root = path.resolve("dist"),
  prefix = "/GUARDIAO_DA_NATUREZA/";
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".mp3": "audio/mpeg",
  ".json": "application/json",
  ".ttf": "font/ttf",
};
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://localhost");
  if (!u.pathname.startsWith(prefix)) {
    res.writeHead(404);
    return res.end();
  }
  const relative =
      decodeURIComponent(u.pathname.slice(prefix.length)) || "index.html",
    file = path.resolve(root, relative);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) {
    res.writeHead(404);
    return res.end();
  }
  const size = fs.statSync(file).size,
    type = types[path.extname(file)] || "application/octet-stream",
    range = req.headers.range?.match(/bytes=(\d+)-(\d*)/);
  if (range) {
    const start = Number(range[1]),
      end = range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
    res.writeHead(206, {
      "Content-Type": type,
      "Content-Length": end - start + 1,
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Accept-Ranges": "bytes",
    });
    fs.createReadStream(file, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { "Content-Type": type, "Content-Length": size });
    fs.createReadStream(file).pipe(res);
  }
});
(async () => {
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const base = "http://127.0.0.1:" + server.address().port + prefix,
    b = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
      args: ["--no-sandbox"],
    });
  try {
    const p = await b.newPage({
        viewport: { width: 844, height: 390 },
        isMobile: true,
        hasTouch: true,
      }),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.status() + " " + r.url());
    });
    await p.goto(base);
    await p.waitForSelector("#guardiao-game");
    const f = p.frame({ name: "guardiao-game" });
    await f.waitForFunction(() => document.body.dataset.uiReady === "true");
    await f.click("#play-game");
    await f.click('[data-phase="1"]');
    await f.click("#start-phase");
    await f.waitForFunction(() => document.body.dataset.gameReady === "true");
    assert.match(f.url(), /GUARDIAO_DA_NATUREZA\/jogo\/floresta-viva/);
    await f.click("#conversa-avancar");
    await f.click("#conversa-avancar");
    await p.waitForTimeout(1800);
    await f.click("#pausa");
    await f.click("[data-adjust]");
    await f.click('[data-setting-tab="controles"]');
    assert.equal(await f.locator("[name=controlMode]").isVisible(), true);
    for (const [route, view] of [
      ["tela-inicial/index.html", "inicio"],
      ["tela-inicial/nova-versao/configuracoes.html", "configuracoes"],
      ["tela-inicial/nova-versao/sobre.html", "sobre"],
      ["tela-inicial/nova-versao/aventura.html", "mapa"],
    ]) {
      await p.goto(base + route);
      await p.waitForSelector("#guardiao-game");
      const legacy = p.frame({ name: "guardiao-game" });
      await legacy.waitForFunction(
        (view) => document.body.dataset.view === view,
        view,
      );
      assert.ok(
        legacy.url().startsWith(base),
        "o redirecionamento mantém a subpasta do Pages",
      );
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS Pages em subpasta: entrada, menu, arte, fase, ajustes e links antigos sem 404.",
    );
  } finally {
    await b.close();
    await new Promise((ok) => server.close(ok));
  }
})().catch((e) => {
  console.error(e);
  server.close();
  process.exit(1);
});
