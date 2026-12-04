"use strict";
const assert = require("node:assert/strict"),
  { chromium } = require("playwright-core"),
  fs = require("node:fs");
const root = new URL(
    "../../",
    process.env.GUARDIAO_TEST_URL || "http://127.0.0.1:4193/jogo/viva/",
  ),
  out = "test-results/foco-cenario";
fs.mkdirSync(out, { recursive: true });
async function inspect(p, f, label) {
  const result = await f.locator("#cenario").evaluate((e) => {
    const s = getComputedStyle(e);
    return {
      outline: s.outlineStyle,
      shadow: s.boxShadow,
      border: parseFloat(s.borderTopWidth),
      tap: s.webkitTapHighlightColor,
      focused: document.activeElement === e,
    };
  });
  assert.ok(result.focused, label + ": cenário continua recebendo comandos");
  assert.equal(result.outline, "none", label);
  assert.equal(result.shadow, "none", label);
  assert.equal(result.border, 0, label);
  assert.equal(result.tap, "rgba(0, 0, 0, 0)", label);
  assert.equal(
    await p
      .locator("#guardiao-game")
      .evaluate((e) => getComputedStyle(e).outlineStyle),
    "none",
    label + ": sem moldura externa do iframe",
  );
}
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    for (const mobile of [false, true]) {
      const c = await b.newContext({
        viewport: mobile
          ? { width: 844, height: 390 }
          : { width: 1280, height: 720 },
        isMobile: mobile,
        hasTouch: mobile,
      });
      await c.addInitScript(() => {
        localStorage.setItem(
          "guardiao.mapa.progresso.v1",
          JSON.stringify({ completed: [1, 2, 3, 4, 5], current: 5 }),
        );
        localStorage.setItem("guardiao.viva.final.v1", "visto");
        localStorage.setItem(
          "guardiao.horizonte.preferences.v1",
          JSON.stringify({ reduceMotion: true, music: false }),
        );
        localStorage.setItem(
          "guardiao.floresta-viva.v2",
          JSON.stringify({
            version: 2,
            itemsGiven: true,
            released: true,
            water: 100,
            completed: false,
            fires: Array(8).fill(0),
            animals: [],
          }),
        );
        for (let id = 2; id <= 5; id++)
          localStorage.setItem(
            `guardiao.jornada.fase.${id}.v1`,
            JSON.stringify({
              version: 1,
              phase: id,
              itemsGiven: true,
              completed: false,
              protective: true,
              tasks: [],
            }),
          );
      });
      const p = await c.newPage(),
        errors = [];
      await p.clock.install();
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.status() + " " + r.url());
      });
      for (let id = 1; id <= 5; id++) {
        await p.goto(
          new URL(
            id === 1
              ? "jogo/floresta-viva/index.html"
              : `jogo/jornada/index.html?fase=${id}`,
            root,
          ).href,
        );
        await p.waitForSelector("#guardiao-game");
        const f = p.frame({ name: "guardiao-game" });
        await f.waitForFunction(
          () => document.body.dataset.gameReady === "true",
        );
        await p.clock.runFor(400);
        const canvas = f.locator("#cenario");
        for (const position of [
          { x: 420, y: 240 },
          { x: 600, y: 280 },
        ]) {
          if (mobile) await canvas.tap({ position });
          else await canvas.click({ position });
          await inspect(p, f, `fase ${id} ${mobile ? "toque" : "clique"}`);
        }
        const before = await f.evaluate(() =>
          window.GuardiaoJornada
            ? GuardiaoJornada.estado().player
            : GuardiaoFloresta.estado().player,
        );
        await p.keyboard.down("ArrowRight");
        await p.clock.runFor(300);
        await p.keyboard.up("ArrowRight");
        const after = await f.evaluate(() =>
          window.GuardiaoJornada
            ? GuardiaoJornada.estado().player
            : GuardiaoFloresta.estado().player,
        );
        assert.ok(
          Math.hypot(after.x - before.x, after.y - before.y) > 5,
          "movimento preservado na fase " + id,
        );
        await inspect(p, f, "teclado fase " + id);
        await f.locator("#app-fullscreen").click();
        await p.waitForFunction(() => !!document.fullscreenElement);
        if (mobile) await canvas.tap({ position: { x: 500, y: 230 } });
        else await canvas.click({ position: { x: 500, y: 230 } });
        await inspect(p, f, "tela cheia fase " + id);
        await p.screenshot({
          path: `${out}/fase-${id}-${mobile ? "celular" : "pc"}.png`,
        });
        await p.evaluate(() => document.exitFullscreen());
        console.log(
          "PASS sem borda, foco, movimento e tela cheia",
          id,
          mobile ? "celular" : "PC",
        );
      }
      assert.deepEqual(errors, []);
      await c.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
