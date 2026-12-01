"use strict";
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  { chromium } = require("playwright-core");
const base =
    process.env.GUARDIAO_TEST_URL || "http://127.0.0.1:4193/jogo/viva/",
  out = "test-results/portal-floresta";
fs.mkdirSync(out, { recursive: true });
async function idle(f) {
  await f.waitForFunction(
    () => window.VivaTransicao && !VivaTransicao.state().busy,
  );
}
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    for (const [w, h, phase] of [
      [1280, 720, 1],
      [844, 390, 2],
      [740, 320, 5],
    ]) {
      const c = await b.newContext({
        viewport: { width: w, height: h },
        hasTouch: w < 1000,
        isMobile: w < 1000,
      });
      await c.addInitScript(() => {
        localStorage.setItem(
          "guardiao.mapa.progresso.v1",
          JSON.stringify({ completed: [1, 2, 3, 4, 5], current: 5 }),
        );
        localStorage.setItem("guardiao.viva.final.v1", "visto");
        document.addEventListener("DOMContentLoaded", () => {
          new MutationObserver(() => {
            const el = document.getElementById("gn");
            if (!el) return;
            const trace = JSON.parse(
              sessionStorage.getItem("test.portal") || "[]",
            );
            trace.push({
              path: location.pathname,
              state: document.body.dataset.transition,
              ox: el.style.getPropertyValue("--ox"),
              oy: el.style.getPropertyValue("--oy"),
              tip: el.querySelector(".gn-tip").textContent,
              arriving: window.VivaTransicao?.state().arriving,
            });
            sessionStorage.setItem("test.portal", JSON.stringify(trace));
          }).observe(document.body, {
            attributes: true,
            attributeFilter: ["data-transition"],
          });
        });
      });
      let release;
      const held = new Promise((r) => (release = r));
      if (phase === 2)
        await c.route(
          "**/assets/jogo/rio-claro/kai-nado.webp",
          async (route) => {
            await held;
            await route.continue();
          },
        );
      const p = await c.newPage(),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.status() + " " + r.url());
      });
      await p.goto(base);
      await p.waitForSelector("#guardiao-game");
      let f = p.frame({ name: "guardiao-game" });
      await f.waitForFunction(() => document.body.dataset.uiReady === "true");
      await idle(f);
      assert.equal(await f.locator("#leaf-transition").count(), 0);
      assert.equal(await f.locator("#gn .gn-leaf").count(), 16);
      if (w === 1280) {
        await f.locator("[data-fullscreen]").first().click();
        await p.waitForFunction(() => !!document.fullscreenElement);
      }
      // Mantém o portal fechado para examinar a composição e depois o libera.
      await f
        .locator(".game-logo")
        .dispatchEvent("pointerdown", { clientX: 91, clientY: 73 });
      await f.evaluate(() => {
        window.portalPreview = VivaTransicao.run(
          () => new Promise((r) => (window.releasePortalPreview = r)),
        );
      });
      await f.waitForFunction(() => !!window.releasePortalPreview);
      await f.evaluate(async () =>
        Promise.all(
          [...document.querySelectorAll("#gn img")].map((i) => i.decode()),
        ),
      );
      const closed = await f.locator("#gn").evaluate((el) => ({
        origin: [
          el.style.getPropertyValue("--ox"),
          el.style.getPropertyValue("--oy"),
        ],
        visible: getComputedStyle(el).visibility,
        rect: [el.clientWidth, el.clientHeight],
        core: +getComputedStyle(el.querySelector(".gn-core")).opacity,
        text: el.querySelector(".gn-core").getBoundingClientRect().width,
      }));
      assert.deepEqual(closed.origin, ["91px", "73px"]);
      assert.equal(closed.visible, "visible");
      assert.deepEqual(closed.rect, [w, h]);
      assert.equal(closed.core, 1);
      await p.screenshot({ path: `${out}/portal-${w}x${h}.png` });
      await f.evaluate(async () => {
        releasePortalPreview();
        await portalPreview;
      });
      await idle(f);
      // O teclado limpa o toque anterior e faz a transição nascer no centro.
      await f.locator("#play-game").focus();
      await p.keyboard.press("Enter");
      await f.waitForFunction(() => document.body.dataset.view === "mapa");
      await idle(f);
      const centered = await f.evaluate(() =>
        JSON.parse(sessionStorage.getItem("test.portal"))
          .filter((t) => t.state === "fechando")
          .at(-1),
      );
      assert.equal(centered.ox, "50%");
      assert.equal(centered.oy, "50%");
      await f.locator(`[data-phase="${phase}"]`).click();
      if (w < 1000) await f.locator("#start-phase").tap();
      else await f.locator("#start-phase").click();
      await f.waitForURL(
        phase === 1
          ? "**/floresta-viva/index.html"
          : "**/jornada/index.html?fase=" + phase,
        { waitUntil: "domcontentloaded" },
      );
      if (phase === 2) {
        await f.waitForFunction(
          () => document.body.dataset.loadingState === "loading",
        );
        await idle(f);
        assert.equal(
          await f.locator("#loading").isVisible(),
          true,
          "portal abre para o progresso real dos arquivos lentos",
        );
        release();
      }
      await f.waitForFunction(() => document.body.dataset.gameReady === "true");
      await idle(f);
      const trace = await f.evaluate(() =>
        JSON.parse(sessionStorage.getItem("test.portal")),
      );
      const departure = trace
          .filter((t) => t.path.includes("/viva/") && t.state === "fechando")
          .at(-1),
        arrival = trace.find(
          (t) =>
            !t.path.includes("/viva/") && t.arriving && t.state === "fechando",
        );
      assert.ok(departure && arrival, JSON.stringify(trace));
      assert.ok(
        departure.ox.endsWith("px"),
        "entrada da fase usa o toque no botão",
      );
      assert.deepEqual(
        [arrival.ox, arrival.oy, arrival.tip],
        [departure.ox, departure.oy, departure.tip],
        "a mesma cena atravessa a navegação",
      );
      assert.equal(
        await f
          .locator("#gn")
          .evaluate((el) => getComputedStyle(el).visibility),
        "hidden",
      );
      assert.equal(
        await f
          .locator("#gn .ring")
          .evaluate((el) => getComputedStyle(el).animationPlayState),
        "paused",
      );
      assert.equal(await f.locator("#leaf-transition").count(), 0);
      await f.waitForFunction(
        () =>
          [...document.querySelectorAll("dialog[open]")].every(
            (d) => +getComputedStyle(d).opacity === 1,
          ),
        null,
        { timeout: 2000 },
      );
      if (w === 1280)
        assert.equal(
          await p.evaluate(() => !!document.fullscreenElement),
          true,
          "navegação preserva tela cheia",
        );
      await p.screenshot({ path: `${out}/fase-${phase}-${w}x${h}.png` });
      assert.deepEqual(errors, []);
      release();
      await c.close();
      console.log(
        "PASS portal, origem, teclado, chegada, diálogo e tela cheia",
        w,
        h,
        phase,
      );
    }
    for (const pref of ["reduceMotion", "screenTransitions"]) {
      const c = await b.newContext({
        viewport: { width: 740, height: 320 },
        hasTouch: true,
        isMobile: true,
      });
      await c.addInitScript(
        (pref) =>
          localStorage.setItem(
            "guardiao.horizonte.preferences.v1",
            JSON.stringify({ [pref]: pref === "reduceMotion" }),
          ),
        pref,
      );
      const p = await c.newPage();
      await p.goto(base);
      await p.waitForSelector("#guardiao-game");
      const f = p.frame({ name: "guardiao-game" });
      await f.waitForFunction(() => document.body.dataset.uiReady === "true");
      await f.locator("#play-game").tap();
      await f.waitForFunction(() => document.body.dataset.view === "mapa");
      assert.equal(await f.evaluate(() => VivaTransicao.state().count), 0);
      assert.equal(await f.evaluate(() => VivaTransicao.state().busy), false);
      assert.equal(
        await f
          .locator("#gn")
          .evaluate((el) => getComputedStyle(el).visibility),
        "hidden",
      );
      await c.close();
      console.log("PASS preferência de transição", pref);
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
